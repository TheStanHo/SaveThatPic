const $=s=>document.querySelector(s);
 $('#choose').onclick=()=>{
   $('#customField').hidden=false;
   $('#choose').setAttribute('aria-expanded','true');
   $('#limit').focus();
   $('#limit').select();
   selectLimit();
 };
$('#zoom').onclick=()=>{
 const close=$('.frame').classList.toggle('zoom');
 $('#zoom').textContent=close?'Show full photo':'Zoom in';
};
$('#slide').oninput=e=>{
 const x=e.target.value;
 $('.frame').style.setProperty('--x',x+'%');
 e.target.setAttribute('aria-valuetext',x+'% original');
};
$('#slide').oninput({target:$('#slide')});
$('#name').oninput=()=>$('#entry').textContent=$('#name').value.trim()||'Untitled preset';
$('#name').oninput();
const source=$('#original'),limit=$('#limit'),download=$('#download');
let revision=0,timer,url,originalBytes;
const label=size=>Math.ceil(size/1000)+' KB';
const results=new Map();
let activeWidth;
const encodings=new Map();
async function compress(w,kb,id){
 if(activeWidth!==w){encodings.clear();activeWidth=w}
 const canvas=new OffscreenCanvas(w,Math.round(w*source.naturalHeight/source.naturalWidth));
 const ctx=canvas.getContext('2d');
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(source,0,0,w,canvas.height);
 async function encode(q){
  if(id!==revision)throw Error('Superseded');
  if(encodings.has(q))return encodings.get(q);
  const blob=await canvas.convertToBlob({type:'image/jpeg',quality:q/100});
  if(blob.type!=='image/jpeg')throw Error();
  if(id===revision)encodings.set(q,blob);
  return blob;
 }
 let quality=92,file=await encode(quality);
 if(file.size>kb*1000){
  let low=15,high=91,best;
  while(low<=high){
   const q=Math.floor((low+high)/2),candidate=await encode(q);
   if(candidate.size<=kb*1000){best=candidate;quality=q;low=q+1}
   else high=q-1;
  }
  if(!best)return null;
  file=best;
 }
 return {file,quality};
}
function selectLimit(){
 const custom=!$('#customField').hidden;
 $('#choose').setAttribute('aria-pressed',String(custom));
 for(const b of document.querySelectorAll('[data-kb]'))b.setAttribute('aria-pressed',String(!custom&&+b.dataset.kb===limit.valueAsNumber));
}
function comparison(enabled){
 $('.frame').classList.toggle('unavailable',!enabled);
 $('#slide').disabled=!enabled;
 $('#zoom').disabled=!enabled;
 $('#zoom').hidden=!enabled;
 $('figcaption span').textContent=enabled?'Drag to compare':'Original photo';
 if(!enabled){
  $('.frame').classList.remove('zoom');
  $('#zoom').textContent='Zoom in';
  $('#after').hidden=true;
 }
}
comparison(false);
function update(delay=0){
 const id=++revision,kb=limit.valueAsNumber,w=Number($('#width').value);
 clearTimeout(timer);
 download.disabled=true;
 $('#spec').textContent='';
 $('.rail').hidden=true;
 $('#recipe p').textContent='Menu preview · '+w+' px max';
 $('#cap').textContent=limit.validity.valid?'JPG · '+kb+' KB max':'JPG';
 selectLimit();
 limit.setAttribute('aria-invalid',String(!limit.validity.valid));
 if(!limit.validity.valid){
  comparison(false);
  $('#result').textContent='Check the size limit';
  $('#spec').textContent='Enter a whole number from 1 to 100,000 KB.';
  return;
 }
 $('#result').textContent='Preparing sample…';
 timer=setTimeout(async()=>{
  try{
   await ready;
   if(id!==revision)return;
   const tag=w+'-'+kb;
   const result=results.get(tag)||await compress(w,kb,id);
   if(id!==revision)return;
   if(!result){
    comparison(false);
    $('#result').textContent='Over '+kb+' KB';
    $('#spec').textContent=w>400?'Lower Max width or raise the size limit.':'Try a higher size limit.';
    $('#afterSize').textContent='Over limit';
    return;
   }
   if(results.size>=10)results.clear();
   results.set(tag,result);
   const {file,quality}=result;
   const next=URL.createObjectURL(file);
   const img=new Image();
   img.src=next;
   try{await img.decode()}finally{if(id!==revision||!img.naturalWidth)URL.revokeObjectURL(next)}
   if(id!==revision)return;
   if(url)URL.revokeObjectURL(url);
   url=next;
   $('#after').src=url;
   comparison(true);
   $('#after').hidden=false;
   $('#afterSize').textContent='JPG · '+label(file.size);
   const change=Math.round(100*(1-file.size/originalBytes));
   $('#result').textContent=label(file.size)+' · '+(change>0?change+'% smaller':change<0?-change+'% larger':'Same size');
   $('#spec').textContent=w+' px wide · '+quality+'% quality · Fits '+kb+' KB';
   if(change<0)$('#spec').textContent='Your original already fits. Keep it to avoid a larger JPG.';
   $('.rail').hidden=false;
   $('.rail div').style.width=100*file.size/Math.max(kb*1000,originalBytes)+'%';
   $('.rail i').style.left=100*kb*1000/Math.max(kb*1000,originalBytes)+'%';
   download.disabled=false;
   download.onclick=()=>{
    const a=document.createElement('a');
    a.href=url;a.download='lago-di-braies-'+w+'px-'+Math.ceil(file.size/1000)+'kb.jpg';a.click();
   };
  }catch{
   if(id===revision){comparison(false);$('#result').textContent='Couldn’t prepare the sample.';$('#spec').textContent='Reload the page to try again.'}
  }
 },delay);
}
for(const b of document.querySelectorAll('[data-kb]'))b.onclick=()=>{
 $('#customField').hidden=true;
 $('#choose').setAttribute('aria-expanded','false');
 limit.value=b.dataset.kb;
 update();
};
limit.oninput=()=>update(250);
$('#width').onchange=()=>update();
const ready=(async()=>{
 const response=await fetch('../../lake.jpg');
 if(!response.ok)throw Error('Sample unavailable');
 const photo=await response.blob();
 originalBytes=photo.size;
 source.src=URL.createObjectURL(photo);
 await source.decode();
 $('#beforeSize').textContent='Original · '+label(originalBytes);
})();
update();
