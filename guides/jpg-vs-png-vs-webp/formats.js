const $=selector=>document.querySelector(selector);
const all=selector=>document.querySelectorAll(selector);
const sample='../../lake.jpg';
const forms=$('#formats'),stage=$('#stage'),picture=$('#picture'),save=$('#save');
const formats={jpg:'JPG',png:'PNG',webp:'WebP'};
const inputs={
 photo:{name:'lago-di-braies',format:'jpg',alt:'A wooden cabin on Lago di Braies, Italy'},
 art:{name:'lighthouse',format:'webp',alt:'A striped lighthouse with transparent edges'}
};
const goals={
 jpg:['photo','JPG is widely accepted by upload forms and works well for photos.'],
 png:['art','PNG keeps the edges transparent. Try JPG to see the white background it adds.'],
 webp:['photo','WebP can reduce file size. Check that the website accepts it before uploading.']
};
let type='photo',format='jpg',goal='jpg';
let revision=0,current;
const sizes=n=>Math.ceil(n/1000).toLocaleString('en-GB')+' KB';
const cache=new Map();
function pressed(group,attr,value){
 for(const b of all(group))b.setAttribute('aria-pressed',String(b.dataset[attr]===value));
}
async function encode(kind,f){
 const key=kind+f;
 if(cache.has(key))return cache.get(key);
 const job=(async()=>{
  const response=await fetch(kind==='art'?lighthouse:sample);
  if(!response.ok)throw Error('Sample unavailable');
  const original=await response.blob();
  let file=original;
  if(inputs[kind].format!==f){
   const image=await createImageBitmap(original);
   const canvas=new OffscreenCanvas(image.width,image.height);
   const ctx=canvas.getContext('2d');
   if(f==='jpg'){ctx.fillStyle='white';ctx.fillRect(0,0,image.width,image.height)}
   ctx.drawImage(image,0,0);
   image.close();
   const mime='image/'+(f==='jpg'?'jpeg':f);
   file=await canvas.convertToBlob({type:mime,quality:.92});
   if(file.type!==mime)throw Error('Unsupported format');
  }
  const url=URL.createObjectURL(file);
  const img=new Image();
  img.src=url;
  await img.decode();
  return {url,size:file.size,original:original.size,name:inputs[kind].name+'.'+f};
 })();
 cache.set(key,job);
 try{return await job}catch(error){cache.delete(key);throw error}
}
function explain(kind,f){
 if(kind==='art'&&f==='png')return 'Use PNG if your app needs it. The original WebP keeps transparency too.';
 if(goal===f)return goals[goal][1];
 if(kind==='art')return {
 jpg:'JPG fills the transparent areas with white.',
 png:'PNG keeps the background transparent. The checks show where it’s clear.',
 webp:'The original WebP already has a transparent background.'
 }[f];
 return {
 jpg:'This photo is already a JPG. The original file is kept.',
 png:'PNG adds no new detail to a JPG and usually takes more space.',
 webp:'WebP often makes photos smaller. Check that your upload form accepts it.'
 }[f];
}
// Each format can finish or fail independently of the selected download.
function compareFiles(kind,id){
 const rows=[...all('[data-format]')];
 const bytes=new Map();
 for(const row of rows){
  const fmt=row.dataset.format;
  const size=row.querySelector('small');
  // Only retry a failed format when it is requested again.
  if(forms.dataset.sample===kind&&row.dataset.failed&&fmt!==format)continue;
  if(forms.dataset.sample!==kind||row.dataset.failed){
   size.textContent='…';
   row.style.setProperty('--size','0%');
   delete row.dataset.failed;
  }
  encode(kind,fmt).then(file=>{
   if(id!==revision)return;
   size.textContent=sizes(file.size);
   bytes.set(row,file.size);
   const max=Math.max(...bytes.values());
   for(const [button,n] of bytes)button.style.setProperty('--size',100*n/max+'%');
  },()=>{
   if(id!==revision)return;
   row.dataset.failed='true';
   size.textContent='Unavailable';
   row.style.setProperty('--size','0%');
  });
 }
 forms.dataset.sample=kind;
}
async function render(){
 const id=++revision,kind=type,f=format;
 pressed('[data-format]','format',f);
 pressed('[data-goal]','goal',goal);
 current=null;
 save.disabled=true;
 $('#retry').hidden=true;
 save.hidden=false;
 $('#file').textContent='Preparing '+formats[f]+'…';
 $('#reason').textContent='';
 $('#save span').textContent='Download sample '+formats[f];
 for(const b of all('[data-format]'))b.querySelector('b').hidden=b.dataset.format!==goal;
 compareFiles(kind,id);
 try{
  const output=await encode(kind,f);
  if(id!==revision)return;
  picture.src=output.url;
  picture.alt=inputs[kind].alt;
  stage.classList.toggle('art',kind==='art');
  stage.classList.toggle('opaque',f==='jpg');
  $('#credit').hidden=kind==='art';
  $('#artCredit').hidden=kind!=='art';
  $('#original').textContent='Original '+formats[inputs[kind].format]+' · '+sizes(output.original);
  $('#file').textContent=output.name+' · '+sizes(output.size);
  $('#reason').textContent=explain(kind,f);
  if(goal==='webp'&&f==='webp'){
   const saving=Math.round(100*(1-output.size/output.original));
   $('#reason').textContent=saving>0?'WebP makes this photo '+saving+'% smaller. Check that your site accepts WebP.':'WebP didn’t shrink this photo. Keep the original JPG.';
  }
  current=output;
  save.disabled=false;
 }catch{
  if(id!==revision)return;
  save.disabled=true;
  $('#file').textContent=formats[f]+' unavailable';
  $('#reason').textContent='Try again or choose another format.';
  save.hidden=true;
  $('#retry').textContent='Retry '+formats[f];
  picture.src=kind==='art'?lighthouse:sample;
  picture.alt=inputs[kind].alt;
  stage.classList.toggle('art',kind==='art');
  stage.classList.remove('opaque');
  $('#credit').hidden=kind==='art';
  $('#artCredit').hidden=kind!=='art';
  $('#original').textContent='Showing original '+formats[inputs[kind].format];
  $('#retry').hidden=false;
 }
}
for(const b of all('[data-format]'))b.onclick=()=>{format=b.dataset.format;render()};
for(const b of all('[data-goal]'))b.onclick=()=>{goal=format=b.dataset.goal;type=goals[goal][0];render()};
save.onclick=()=>{
 if(!current)return;
 const link=document.createElement('a');
 link.href=current.url;link.download=current.name;link.click();
};
$('#retry').onclick=async()=>{
 await render();
 (current?save:$('#retry')).focus({preventScroll:true});
};
render();