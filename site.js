const $=s=>document.querySelector(s);
const photo=new Image();
async function originalPhoto(){
  const response=await fetch('lake.jpg',{priority:'high'});
  if(!response.ok)throw Error('Sample unavailable');
  return response.blob();
}
let original;
let returnTo='#more', opened=false;

const icon=(path)=>'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+path+'"/></svg>';
const down=icon('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5');
const title={jpg:'JPG',png:'PNG',webp:'WebP'};
const formats=(menu=false)=>Object.keys(title).map(f=>'<button data-fmt="'+f+'" aria-pressed="false">'+(menu?'Save as ':'')+title[f]+'</button>').join('');
const save='<div class="result"><output aria-live="polite">Preparing sample…</output><button type="button" id="download" aria-disabled="true">'+down+'<span>Save sample</span></button></div>';
const picture='<img class="pic" alt="Wooden boathouse on a mountain lake in the Dolomites">';
const menu='<div class="menu"><div><img src="mark.png" alt="">SaveThatPic</div>'+formats(true)+'<button id="preset">Thumbnail · JPG · 400 px max</button><button id="more">More options…'+icon('M9 5l7 7-7 7')+'</button></div>';

let rev=0,url,timer,fmt='jpg',thumb=false,width=2000,quality=92,split=50;
function build(a,focus=false){
 clearTimeout(timer);
 document.body.className=a?'v1':'v3';
 $('#surface').innerHTML=a?
 '<div class="stage">'+picture+menu+'</div><div class="under"><button id="edit">'+icon('M4 7h4m4 0h8M4 17h9m4 0h3M8 4h4v6H8zM13 14h4v6h-4z')+'Resize & compare</button>'+save+'</div>':
 '<div class="editor"><div class="compare">'+picture+'<canvas></canvas><div class="split">'+icon('M9 7l-5 5 5 5m6-10 5 5-5 5')+'</div><input aria-label="Compare images, original on the left" id="slide" type="range" value="50"><span>Original · '+Math.ceil(original.size/1000)+' KB</span><span id="after">WebP</span></div><div class="settings"><button id="back">'+icon('M19 12H5m6-6-6 6 6 6')+'Sample menu</button><b>Save as</b><div class="tabs">'+formats()+'</div><label>Maximum width<select id="width"><option value="2000">Original · 2000 px</option><option selected value="1200">1200 px</option><option value="800">800 px</option><option value="400">400 px</option></select></label><label id="quality">Quality <strong aria-hidden="true"></strong><input id="q" type="range" min="10" max="100" value="75"></label><p id="png" hidden>PNG uses lossless compression. Adjust the width to reduce file size.</p>'+save+'</div></div>';
 $('.pic').src=photo.src;

 if(!a){
  $('#width').value=width;
  $('#q').value=quality;
  $('#slide').value=split;
 }

 const button=$('#download');
 const status=$('output');
 const label=button.querySelector('span');
 let filename;
 button.onclick=()=>{
  if(button.getAttribute('aria-disabled')==='true')return;
  const link=document.createElement('a');
  link.href=url;
  link.download=filename;
  link.click();
  // A website can observe the request, not whether Chrome completed the download.
  const invite=$('#invite');
  if(invite.hidden){
   invite.hidden=false;
   invite.scrollIntoView({block:'nearest'});
  }
 };

 function render(delay=0){
  clearTimeout(timer);
  const id=++rev, f=fmt, w=width, q=quality;
  const unchanged=!opened && f==='jpg' && w===2000 && q===92;
  for(const el of document.querySelectorAll('[data-fmt]')){
   el.setAttribute('aria-pressed',String((!a||!thumb)&&f===el.dataset.fmt));
  }
  $('#choice').textContent=title[f];
  if(a)$('#preset').setAttribute('aria-pressed',String(thumb));
  else{
   $('#quality').hidden=f==='png';
   $('#png').hidden=f!=='png';
   $('#quality strong').textContent=q+'%';
   $('#q').setAttribute('aria-valuetext',q+'%');
   $('#after').textContent='Preparing…';
   $('canvas').hidden=true;
  }
  button.setAttribute('aria-disabled','true');
  label.textContent='Save sample '+title[f];
  status.textContent='Preparing '+title[f]+'…';
  timer=setTimeout(async()=>{
   try{
    let blob=original;
    const h=Math.round(w*photo.naturalHeight/photo.naturalWidth);
    if(!unchanged){
     const c=document.createElement('canvas');
     c.width=w;
     c.height=h;
     c.getContext('2d').drawImage(photo,0,0,w,h);
     const mime='image/'+(f==='jpg'?'jpeg':f);
     blob=await new Promise(resolve=>c.toBlob(resolve,mime,q/100));
     if(id!==rev)return;
     if(!blob||blob.type!==mime)throw Error('Unsupported format');
    }
    if(!a){
     const bitmap=await createImageBitmap(blob);
     if(id!==rev){bitmap.close();return}
     const out=$('canvas');
     out.width=w;
     out.height=h;
     out.getContext('2d').drawImage(bitmap,0,0);
     bitmap.close();
     out.hidden=false;
     $('#after').textContent=unchanged?'Original JPG':title[f]+' · '+w+' px';
    }
    if(url)URL.revokeObjectURL(url);
    filename='lago-di-braies'+(w<2000?'-'+w:'')+'.'+f;
    url=URL.createObjectURL(blob);
    status.textContent=w+' × '+h+' · '+(blob.size>=1e6?(blob.size/1e6).toFixed(2)+' MB':Math.ceil(blob.size/1000)+' KB');
    button.setAttribute('aria-disabled','false');
   }catch{
    if(id!==rev)return;
    if(!a)$('#after').textContent='Unavailable';
    status.textContent='Try a smaller width or another format.';
   }
  },delay);
 }
 for(const item of document.querySelectorAll('[data-fmt]')){
  item.onclick=()=>{
   if(item.dataset.fmt===fmt&&!thumb&&button.getAttribute('aria-disabled')==='false')return;
   fmt=item.dataset.fmt;
   thumb=false;
   render();
  };
 }
 if(a){
  $('#more').onclick=$('#edit').onclick=event=>{
   returnTo='#'+event.currentTarget.id;
   // Start with a meaningful comparison, but respect a selected thumbnail.
   if(!opened&&!thumb){width=1200;quality=75}
   opened=true;
   build(false,true);
  };
  $('#preset').onclick=()=>{fmt='jpg';thumb=true;width=400;quality=92;render()};
  $('.pic').oncontextmenu=e=>{e.preventDefault();$('.menu button').focus()};
 }else{
  $('#back').onclick=()=>build(true,true);
  const slider=$('#slide');
  slider.oninput=()=>{
   split=slider.value;
   $('.compare').style.setProperty('--split',split+'%');
   slider.setAttribute('aria-valuetext',split+'% original');
  };
  slider.oninput();
  $('#width').onchange=e=>{width=Number(e.target.value);thumb=false;render()};
  $('#q').oninput=e=>{quality=Number(e.target.value);thumb=false;render(90)};
 }
 render();
 if(focus){
  $(a?returnTo:'#slide').focus({preventScroll:true});
  const target=$(a?returnTo:'#slide');
  if(target.getBoundingClientRect().top<0 || target.getBoundingClientRect().bottom>innerHeight){
   target.scrollIntoView({block:'nearest'});
  }
 }
}
$('#up').onclick=e=>{e.preventDefault();$('.brand').focus();window.scrollTo(0,0)};
async function start(){
 try{
  original=await originalPhoto();
  photo.src=URL.createObjectURL(original);
  await photo.decode();
  build(true);
 }catch{
  $('#surface').innerHTML='<p role="alert">The sample photo couldn’t load. <button id="retry">Try again</button></p>';
  $('#retry').onclick=()=>location.reload();
 }
}
start();
