const $ = selector => document.querySelector(selector);
const canvas = document.createElement('canvas');
const context = canvas.getContext('2d');
const original = $('#original'), result = $('#result'), statusLine = $('#status');
const quality = $('#quality'), download = $('#download');
const kb = bytes => Math.ceil(bytes/1000)+' KB';
let manualWidth=0;
const resize=$('#resize'), widthButton=$('#width');
let src, output, version=0, limit=0;
function encode(type,q){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(blob?.type===type) resolve(blob);
    else reject(new Error('Format unavailable'));
  },type,q/100));
}
function draw(img,w){
  canvas.width=w;
  canvas.height=Math.round(w*img.naturalHeight/img.naturalWidth);
  context.imageSmoothingQuality='high';
  context.drawImage(img,0,0,w,canvas.height);
}
const split=$('#split');
const controls=[split,quality,$('#cap')];
function setReady(ready){
  for(const control of controls) control.disabled=!ready;
}
function fail(){
  version++;
  resize.hidden=true;
  setReady(false);
  statusLine.removeAttribute('aria-busy');
  statusLine.textContent='Couldn’t prepare the sample. Refresh to try again.';
  download.disabled=true;
}
async function render(){
  const id=++version;
  statusLine.setAttribute('aria-busy','true');
  const cap=limit*1000;
  widthButton.disabled=true;
  download.disabled=true;
  const constrained=limit>0;
  let q=Number(quality.value);
  $('#qualityLabel').textContent=constrained?'Max quality':'JPG quality';
  draw(original,manualWidth||original.naturalWidth);
  $('#percent').textContent=q+'%';
  const maximum=q;
  let jpg;
  if(constrained){
    statusLine.textContent='Checking file size…';
    jpg=await encode('image/jpeg',maximum);
    if(id!==version)return;
    if(jpg.size>cap){
      let low=15,high=maximum-1;
      while(low<=high){
        const mid=Math.floor((low+high)/2);
        const candidate=await encode('image/jpeg',mid);
        if(id!==version)return;
        if(candidate.size<=cap){jpg=candidate;q=mid;low=mid+1}
        else high=mid-1;
      }
    }
  }else jpg=await encode('image/jpeg',q);
  if(id!==version)return;
  if(!jpg)throw new Error('Unable to fit');
  const over=constrained && jpg.size>cap;
  if(output)URL.revokeObjectURL(output);
  output=URL.createObjectURL(jpg);
  result.src=output;
  $('.right').textContent='JPG · '+kb(jpg.size);
  $('#size').textContent=kb(jpg.size)+(constrained?' of '+limit+' KB':'');
  $('#detail').textContent=canvas.width+' × '+canvas.height+' px · '+q+'% quality';
  resize.hidden=!over && !manualWidth;
  if(!resize.hidden){
    const next=Math.floor(canvas.width*.8);
    const canShrink=over && next>=150;
    $('#reason').textContent=canShrink?'Quality alone won’t meet this limit. Try a smaller width.':
      over?'Raise the size limit to save this photo.':'Width set to '+canvas.width+' px.';
    widthButton.dataset.width=canShrink?next:0;
    widthButton.textContent=canShrink?'Try '+next+' px':'Restore original width';
    widthButton.disabled=false;
  }
  const reduced=q<maximum;
  let message='Sample only · Converted locally';
  if(!over && constrained){
    const changes=[];
    if(reduced)changes.push('quality to '+q+'%');
    if(manualWidth)changes.push('width to '+canvas.width+' px');
    message=changes.length?'Reduced '+changes.join(' and ')+' to fit '+limit+' KB.':'Fits '+limit+' KB without changes.';
  }
  const summary=document.createElement('span');
  summary.className='srOnly';
  summary.textContent=(over?' Over the '+limit+' KB limit. Choose a smaller width or raise the limit.':'')+' JPG · '+kb(jpg.size)+' · '+$('#detail').textContent;
  statusLine.replaceChildren(message,summary);
  statusLine.removeAttribute('aria-busy');
  download.disabled=over;
}
download.onclick=()=>{
  if(!output||download.disabled)return;
  const link=document.createElement('a');
  link.href=output;
  link.download='lago-di-braies.jpg';
  link.click();
  statusLine.textContent='Download requested · '+$('.right').textContent;
};
function updateSplit(){
  const value=Number(split.value);
  $('.photo').style.setProperty('--cut',value+'%');
  $('.left').hidden=value===0;
  $('.right').hidden=value===100;
  split.setAttribute('aria-valuetext',value+'% WebP, '+(100-value)+'% JPG');
}
split.oninput=updateSplit;
async function prepare(){
  src=new Image();
  src.src='../../lake.jpg';
  await src.decode();
  draw(src,1200);
  const webp=await encode('image/webp',92);
  original.src=URL.createObjectURL(webp);
  await original.decode();
  $('.left').textContent='WebP · '+kb(webp.size);
  draw(original,original.naturalWidth);
  widthButton.onclick=async()=>{
    manualWidth=Number(widthButton.dataset.width);
    await render().catch(fail);
    if(!download.disabled)download.focus({preventScroll:true});
    else if(!resize.hidden)widthButton.focus({preventScroll:true});
  };
  $('#cap').onchange=event=>{
    manualWidth=0;
    limit=Number(event.target.value);
    render().catch(fail);
  };
  quality.oninput=()=>render().catch(fail);
  await render();
  updateSplit();
  setReady(true);
}
setReady(false);
prepare().catch(fail);
