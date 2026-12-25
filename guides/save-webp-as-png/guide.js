const $ = selector => document.querySelector(selector);
const art = $('.art');
const stage = $('.example');
const statusLine = $('.status');
const trigger = $('#sampleTrigger');
let png;
if (trigger) {
  const menu = $('#sampleActions');
  const save = menu.querySelector('button');
  let initialView;
  const view = () => [innerWidth, innerHeight, scrollX, scrollY].join();
  function closeMenu(restore = false) {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded','false');
    if (restore) trigger.focus({preventScroll:true});
  }
  function openMenu(event) {
    event.preventDefault();
    if (!png) return;
    const rect = trigger.getBoundingClientRect();
    const pointer = event.clientX || event.clientY;
    const x = pointer ? event.clientX : rect.left + rect.width / 2;
    const y = pointer ? event.clientY : rect.top + rect.height / 2;
    initialView = view();
    menu.hidden = false;
    menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 16)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + 'px';
    trigger.setAttribute('aria-expanded','true');
    save.focus({preventScroll:true});
  }
  trigger.onclick = trigger.oncontextmenu = openMenu;
  trigger.onkeydown = event => {
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) openMenu(event);
  };
  save.onclick = () => {
    closeMenu(true);
    download();
  };
  save.onkeydown = event => {
    if (event.key === 'Escape') closeMenu(true);
  };
  menu.addEventListener('focusout', () => closeMenu());
  document.addEventListener('pointerdown', event => {
    if (!menu.hidden && !menu.contains(event.target)) closeMenu();
  });
  function dismissOnMove() {
    if (!menu.hidden && initialView !== view()) closeMenu(true);
  }
  window.addEventListener('resize', dismissOnMove);
  window.addEventListener('scroll', dismissOnMove);
}
function select(button) {
  for (const item of button.parentElement.querySelectorAll('button')) {
    item.setAttribute('aria-pressed',item === button);
  }
}
for (const button of document.querySelectorAll('.paint')) {
  button.onclick = () => {
    select(button);
    stage.dataset.bg = button.dataset.bg;
  };
}
function download() {
  if (!png) return;
  const link = document.createElement('a');
  link.href = png;
  link.download = 'lighthouse.png';
  link.click();
  statusLine.textContent = 'Download requested · lighthouse.png';
}
$('#png').onclick = download;
async function prepare() {
  const sample = new Image();
  sample.src = lighthouse;
  await sample.decode();
  const canvas = document.createElement('canvas');
  canvas.width = sample.naturalWidth;
  canvas.height = sample.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(sample,0,0);
  const encode = type => new Promise((resolve,reject) => {
    canvas.toBlob(blob => blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('Encoding failed')),type,.92);
  });
  png = await encode('image/png');
  art.src = png;
  statusLine.textContent = '1200 × 900 px · Transparent PNG';
  $('#png').disabled = false;
  trigger.disabled = false;
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const sources = [lighthouse,png,await encode('image/jpeg')];
  const notes = ['Original image with transparency.','Keeps transparency and image detail.','Replaces transparency with white.'];
  for (const button of document.querySelectorAll('[data-type]')) {
    button.onclick = () => {
      select(button);
      art.src = sources[button.dataset.type];
      $('#formatNote').textContent = notes[button.dataset.type];
    };
  }
  $('[data-type="1"]').click();
}
prepare().catch(() => {
  statusLine.hidden = false;
  statusLine.textContent = 'The sample couldn’t load. Refresh the page to try again.';
});
