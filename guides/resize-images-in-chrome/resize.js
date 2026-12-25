const $ = id => document.getElementById(id);
const photo = $('photo'), width = $('width'), range = $('range');
const choices = [...$('choices').children];
const source = new Image();
const canvas = document.createElement('canvas');
let revision = 0, url;
const size = bytes => (bytes/1000).toLocaleString('en-GB',{maximumFractionDigits:1})+' KB';
const filename = () => $('name').value.trim() || 'My photo';

$('reuse').append($('nameRow'),$('menu'));
$('reuse').hidden = $('menu').hidden = $('nameRow').hidden = false;
$('name').oninput = ()=>{
  if(!$('shortcut').disabled) refreshShortcut();
};
$('reuse').addEventListener('keydown', e=>{
  if(e.key==='Escape'){
    $('reuse').open=false;
    $('reuse').querySelector('summary').focus();
  }
});
range.hidden = $('measure').hidden = false;

function refreshShortcut(){
  $('shortcut').textContent = filename()+' · '+width.value+' px';
}
let timer;
function report(message){
  $('result').textContent = message;
  $('feedback').textContent = message;
}
function update(delay=0){
  clearTimeout(timer);
  const ticket = ++revision;
  const w = width.valueAsNumber;
  $('action').disabled = true;
  $('shortcut').disabled = true;
  $('shortcut').textContent = 'Updating…';
  choices.forEach(b => b.setAttribute('aria-pressed',String(+b.textContent === w)));
  const invalid = !width.validity.valid || !Number.isInteger(w);
  width.setAttribute('aria-invalid', String(invalid));
  if(invalid){
    $('shortcut').textContent = 'Enter a valid width first';
    report('Enter a whole width from 1 to 2000 px.');
    return;
  }
  range.value = w;
  const h = Math.max(1,Math.round(w*source.height/source.width));
  document.body.style.setProperty('--ratio',100*w/source.width+'%');
  $('measure').firstElementChild.textContent = w+' px';
  $('result').textContent = w+' × '+h+' px · Preparing JPG…';
  // Resize the visible photo immediately. Only encode a settled width.
  timer = setTimeout(()=>{
    if(ticket !== revision)return;
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(source,0,0,w,h);
    canvas.toBlob(blob=>{
      if(ticket !== revision)return;
      if(!blob){report('Couldn’t resize. Try a smaller width.');return}
      URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      report(w+' × '+h+' px · '+size(blob.size)+' JPG');
      $('action').disabled = false;
      refreshShortcut();
      $('shortcut').disabled = false;
    },'image/jpeg',.92);
  },delay);
}
function download(){
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lago-di-braies-'+width.value+'px.jpg';
  link.click();
}
$('action').onclick = $('shortcut').onclick = download;
$('retry').onclick = ()=>location.reload();
function unavailable(){
  document.querySelector('.demo').classList.add('failed');
  for(const el of document.querySelectorAll('figure,#try,#choices,#adjust,#hint,#nameRow,#reuse,#action')) el.hidden=true;
  report('The sample photo couldn’t load. You can still follow the guide below.');
  $('retry').hidden=false;
}
source.onload = ()=>{
  photo.src = source.src;
  photo.hidden = false;
  $('original').textContent = 'Original '+source.width+' × '+source.height+' · '+size(bytes);
  choices.forEach(b=>b.onclick=()=>{width.value=b.textContent;update()});
  range.oninput=()=>{width.value=range.value;update(200)};
  width.oninput=()=>update(200);
  update();
};
source.onerror=unavailable;
let bytes;
async function loadPhoto(){
  try{
    const response=await fetch('../../lake.jpg');
    if(!response.ok)throw Error('Photo unavailable');
    const blob=await response.blob();
    bytes=blob.size;
    source.src=URL.createObjectURL(blob);
  }catch{unavailable()}
}
loadPhoto();
