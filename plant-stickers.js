/* Photo-derived greenhouse stickers. Originals remain in the garden archive.
 * Derived masks/miniatures live only in this device's profile-scoped cache.
 */
const PlantStickers=(()=>{
 'use strict';
 const VERSION=2,MAX_SOURCE=320,MODEL_SIZE=320;
 const entries=new Map();let ownerNow='',listKey='',queue=Promise.resolve(),worker=null,workerId=0,modelUnavailable=false;
 const valid=value=>typeof value==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(value);
 const prefix=owner=>'sticker:'+encodeURIComponent(owner)+':';
 const key=(owner,id)=>prefix(owner)+encodeURIComponent(id);
 function current(owner,p){return activeAccount?.id===owner&&state.plants.some(x=>x.id===p.id&&x.photo===p.photo)}
 async function digest(photo){
  if(crypto.subtle){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(photo));return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')}
  // Fallback when SubtleCrypto is unavailable; include the length and two hashes.
  let a=2166136261,b=5381;for(let i=0;i<photo.length;i++){a=Math.imul(a^photo.charCodeAt(i),16777619);b=Math.imul(b,33)^photo.charCodeAt(i)}
  return photo.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16);
 }
 function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 async function sourceCanvas(photo){
  if(!valid(photo))throw Error('Foto personale non disponibile.');
  const img=new Image();
  await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('Foto non leggibile.'));img.src=photo});
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Foto non leggibile.');
  const s=Math.min(1,MAX_SOURCE/Math.max(img.naturalWidth,img.naturalHeight));
  const c=canvas(Math.max(2,Math.round(img.naturalWidth*s)),Math.max(2,Math.round(img.naturalHeight*s)));
  c.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0,c.width,c.height);return c;
 }
 async function runSegmentation(rgba,w,h,retry=false){
  if(retry)modelUnavailable=false;
  if(modelUnavailable||typeof Worker!=='function')return null;
  try{
   if(!worker)worker=new Worker('plant-sticker-worker.js');
   const localWorker=worker,id=++workerId;
   return await new Promise((resolve,reject)=>{
    const clean=()=>{clearTimeout(timer);localWorker.removeEventListener('message',onMessage);localWorker.removeEventListener('error',onError)};
    const onMessage=({data})=>{if(data.id!==id)return;clean();data.error?reject(Error(data.error)):resolve({mask:new Uint8Array(data.mask),accepted:data.accepted===true})};
    const onError=()=>{clean();reject(Error('Ritaglio non disponibile'))};
    // First request may need the engine and model downloads; UI keeps showing
    // the real photo during the wait.
    const timer=setTimeout(()=>{clean();reject(Error('Ritaglio interrotto'))},60000);
    localWorker.addEventListener('message',onMessage);localWorker.addEventListener('error',onError);
    localWorker.postMessage({id,rgba,w,h},[rgba.buffer]);
   });
  }catch(e){worker?.terminate();worker=null;modelUnavailable=true;return null}
 }
 function maskCanvas(mask,w,h){
  const c=canvas(w,h),ctx=c.getContext('2d'),im=ctx.createImageData(w,h);
  for(let i=0;i<mask.length;i++)im.data[i*4+3]=mask[i];
  ctx.putImageData(im,0,0);return c;
 }
 async function autoMask(source,retry=false){
  // Preserve the full original alpha if the photo is already a cutout.
  const sourcePixels=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,source.width,source.height).data;
  let transparent=0,opaque=0;for(let i=3;i<sourcePixels.length;i+=4){if(sourcePixels[i]<10)transparent++;if(sourcePixels[i]>200)opaque++}
  if(transparent>source.width*source.height*.03&&opaque>source.width*source.height*.01)
   return {mask:Uint8Array.from({length:source.width*source.height},(_,i)=>sourcePixels[i*4+3]),accepted:true};
  const c=canvas(MODEL_SIZE,MODEL_SIZE),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,MODEL_SIZE,MODEL_SIZE);
  const result=await runSegmentation(ctx.getImageData(0,0,MODEL_SIZE,MODEL_SIZE).data,MODEL_SIZE,MODEL_SIZE,retry);
  if(!result)return null;
  const scaled=canvas(source.width,source.height),sc=scaled.getContext('2d',{willReadFrequently:true});
  sc.drawImage(maskCanvas(result.mask,MODEL_SIZE,MODEL_SIZE),0,0,scaled.width,scaled.height);
  const alpha=sc.getImageData(0,0,scaled.width,scaled.height).data;
  return {mask:Uint8Array.from({length:scaled.width*scaled.height},(_,i)=>alpha[i*4+3]),accepted:result.accepted};
 }
 function cutCanvas(source,mask){
  const c=canvas(source.width,source.height),ctx=c.getContext('2d');
  ctx.drawImage(source,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(maskCanvas(mask,c.width,c.height),0,0);return c;
 }
 function makeSticker(source,mask){
  const b=PlantStickerCore.bounds(mask,source.width,source.height);
  if(!b)return '';
  const c=canvas(192,192),ctx=c.getContext('2d'),s=Math.min(184/b.w,184/b.h);
  ctx.drawImage(cutCanvas(source,mask),b.x,b.y,b.w,b.h,(192-b.w*s)/2,188-b.h*s,b.w*s,b.h*s);
  const webp=c.toDataURL('image/webp',.86);
  return /^data:image\/webp;/.test(webp)?webp:c.toDataURL('image/png');
 }
 function isCached(row,hash){
  // Preserve deliberately approved photo stickers from v69/v70; never trust
  // their old automatic color-cut drafts.
  return (row?.version===VERSION||(row?.version===1&&row.manual===true))&&row.hash===hash&&row.mask instanceof Uint8Array&&row.mask.length===row.w*row.h&&row.w<=MAX_SOURCE&&row.h<=MAX_SOURCE&&row.w>0&&row.h>0&&(!row.sticker||valid(row.sticker));
 }
 async function calculate(owner,p,entry){
  const hash=await digest(p.photo),id=key(owner,p.id);
  try{const row=await plantReq('settings','get',id);if(isCached(row,hash))return row}catch(e){}
  if(!current(owner,p)||entries.get(id)!==entry)return null;
  const source=await sourceCanvas(p.photo),result=await autoMask(source);
  if(!result)return null; // No bad or invented fallback, retry on a later launch.
  const {mask,accepted}=result,ratio=PlantStickerCore.coverage(mask);
  const record={id,version:VERSION,hash,w:source.width,h:source.height,mask,sticker:accepted&&ratio>.02&&ratio<.90?makeSticker(source,mask):'',manual:false,engine:'u2netp'};
  if(current(owner,p)&&entries.get(id)===entry)try{await plantReq('settings','put',record)}catch(e){}
  return record;
 }
 function ensure(owner,p){
  const id=key(owner,p.id),entry=entries.get(id);
  if(entry&&entry.photo===p.photo)return entry.promise;
  const job={photo:p.photo,promise:null};entries.set(id,job);
  // One photo at a time: foreground detection runs away from the UI thread.
  job.promise=queue.then(()=>calculate(owner,p,job)).catch(()=>null);
  queue=job.promise.then(()=>{},()=>{});
  return job.promise;
 }
 function apply(img,row){
  if(!img.isConnected)return;
  img.classList.remove('sticker-pending');
  if(!row?.sticker){img.title='Fotografia originale';return}
  img.src=row.sticker;img.classList.add('photo-sticker');img.classList.remove('real-photo');
  img.title='Sticker ottenuto dalla fotografia originale';
 }
 // Cache keys are scoped to the logged-in profile. Delete derived data when
 // a plant/photo disappears; leave other profiles' data completely alone.
 function prune(owner,plants){
  const ids=new Set(plants.filter(p=>valid(p.photo)).map(p=>key(owner,p.id)));
  for(const id of entries.keys())if(id.startsWith(prefix(owner))&&!ids.has(id))entries.delete(id);
  const signature=JSON.stringify([...ids].sort());if(ownerNow===owner&&listKey===signature)return;
  ownerNow=owner;listKey=signature;
  try{
   const range=IDBKeyRange.bound(prefix(owner),prefix(owner)+'\uffff'),tx=archiveDB.transaction('settings','readwrite'),os=tx.objectStore('settings'),req=os.openKeyCursor(range);
   req.onsuccess=()=>{const cursor=req.result;if(cursor){if(!ids.has(cursor.primaryKey))os.delete(cursor.primaryKey);cursor.continue()}};
  }catch(e){}
 }
 function deleteInTransaction(tx,owner){
  for(const id of entries.keys())if(id.startsWith(prefix(owner)))entries.delete(id);
  const os=tx.objectStore('settings'),req=os.openKeyCursor(IDBKeyRange.bound(prefix(owner),prefix(owner)+'\uffff'));
  req.onsuccess=()=>{const cursor=req.result;if(cursor){os.delete(cursor.primaryKey);cursor.continue()}};
 }
 function hydrate(root,plants,owner){
  if(!owner)return;
  if(owner!==ownerNow){entries.clear();listKey=''}
  prune(owner,plants);
  const byId=new Map(plants.map(p=>[p.id,p]));
  for(const img of root.querySelectorAll('img[data-sticker-id]')){
   const p=byId.get(img.dataset.stickerId);if(!p||!valid(p.photo))continue;
   ensure(owner,p).then(row=>{if(current(owner,p)&&img.isConnected)apply(img,row)});
  }
 }
 async function edit(p,owner,d){
  if(!valid(p.photo)||!current(owner,p))return;
  d.innerHTML='<button class="ghost close" data-close="stickerDialog" aria-label="Chiudi">✕</button><h2 id="stickerTitle">✂️ Sticker della serra</h2><p class="muted">Usa solo la tua fotografia. Puoi correggere lo sfondo o mantenere la foto intera; il file originale resta intatto.</p><div class="sticker-editor" aria-busy="true"><p role="status">Preparo il ritaglio…</p></div>';
  showAppModal(d);const panel=d.querySelector('.sticker-editor'),alive=()=>d.open&&d.contains(panel)&&current(owner,p);
  try{
   const row=await ensure(owner,p);if(!alive())return;
   const source=await sourceCanvas(p.photo);if(!alive())return;
   const w=source.width,h=source.height;
   let mask=row?.mask.length===w*h?new Uint8Array(row.mask):new Uint8Array(w*h).fill(255);
   if(!alive())return;
   if(PlantStickerCore.coverage(mask)<.02)mask.fill(255);
   const initial=new Uint8Array(mask),history=[],sourcePixels=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;let mode='region',last=null,busy=false;
   panel.setAttribute('aria-busy','false');
   panel.innerHTML='<div class="sticker-stage"><canvas aria-label="Ritaglio della tua fotografia"></canvas></div><div class="sticker-tools" aria-label="Strumenti ritaglio"><button type="button" class="secondary" data-sticker-mode="region" aria-pressed="true">Sfondo</button><button type="button" class="secondary" data-sticker-mode="erase" aria-pressed="false">✂️ Togli</button><button type="button" class="secondary" data-sticker-mode="restore" aria-pressed="false">🌿 Ripristina</button><button type="button" class="ghost" data-sticker-undo>↶ Annulla</button></div><label class="sticker-size">Pennello <input type="range" min="3" max="35" value="10" aria-label="Dimensione pennello"></label><label class="sticker-preview-switch"><input type="checkbox"> Solo sticker</label><small class="muted">Tocca lo sfondo per rimuovere un’area simile. Usa il pennello per togliere o ripristinare i dettagli.</small><div class="sticker-tools"><button type="button" class="ghost" data-sticker-reset>Ripristina ritaglio</button><button type="button" class="ghost" data-sticker-auto>✨ Ricalcola</button><button type="button" class="ghost" data-sticker-full>Foto intera</button></div><p class="sticker-status" role="status"></p><button type="button" data-sticker-save>Usa il mio ritaglio</button><button type="button" class="secondary" data-sticker-original>Usa la foto intera</button>';
   const view=panel.querySelector('canvas'),ctx=view.getContext('2d'),range=panel.querySelector('input[type=range]'),preview=panel.querySelector('input[type=checkbox]'),status=panel.querySelector('.sticker-status'),save=panel.querySelector('[data-sticker-save]'),undo=panel.querySelector('[data-sticker-undo]'),original=panel.querySelector('[data-sticker-original]'),auto=panel.querySelector('[data-sticker-auto]');
   view.width=w;view.height=h;
   function paint(){
    ctx.clearRect(0,0,w,h);if(!preview.checked){ctx.globalAlpha=.22;ctx.drawImage(source,0,0);ctx.globalAlpha=1}
    ctx.drawImage(cutCanvas(source,mask),0,0);undo.disabled=!history.length||busy;
   }
   function snapshot(){history.push(new Uint8Array(mask));if(history.length>18)history.shift()}
   function point(e){const r=view.getBoundingClientRect();return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height}}
   function draw(p0,p1){PlantStickerCore.brush(mask,w,h,p0.x,p0.y,p1.x,p1.y,Number(range.value),mode==='restore'?255:0);paint()}
   view.addEventListener('pointerdown',e=>{if(busy||preview.checked||last||e.button!==0)return;e.preventDefault();snapshot();const p0=point(e);if(mode==='region'){PlantStickerCore.eraseRegion(mask,sourcePixels,w,h,p0.x,p0.y);paint();return}last=p0;view.setPointerCapture(e.pointerId);draw(last,last)});
   view.addEventListener('pointermove',e=>{if(!last||!view.hasPointerCapture(e.pointerId))return;const p1=point(e);draw(last,p1);last=p1});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,()=>{last=null});
   for(const b of panel.querySelectorAll('[data-sticker-mode]'))b.onclick=()=>{mode=b.dataset.stickerMode;preview.checked=false;for(const x of panel.querySelectorAll('[data-sticker-mode]'))x.setAttribute('aria-pressed',String(x===b));paint()};
   preview.onchange=paint;
   undo.onclick=()=>{if(history.length&&!busy){mask=history.pop();paint()}};
   panel.querySelector('[data-sticker-reset]').onclick=()=>{if(!busy){snapshot();mask=new Uint8Array(initial);paint()}};
   panel.querySelector('[data-sticker-full]').onclick=()=>{if(!busy){snapshot();mask.fill(255);paint()}};
   async function choose(usePhoto){
    if(busy||!alive())return;
    if(usePhoto&&PlantStickerCore.coverage(mask)<.008){status.textContent='Ripristina almeno una parte della pianta.';return}
    busy=true;save.disabled=true;original.disabled=true;auto.disabled=true;paint();
    try{
     const hash=await digest(p.photo);if(!alive())return;
     const record={id:key(owner,p.id),version:VERSION,hash,w,h,mask:new Uint8Array(mask),sticker:usePhoto?makeSticker(source,mask):'',manual:true,engine:'manual'};
     await plantReq('settings','put',record);if(!alive())return;
     entries.set(record.id,{photo:p.photo,promise:Promise.resolve(record)});
     renderPlants();closeAppModal(d);toast(usePhoto?'Sticker salvato':'Foto originale ripristinata');
    }catch(error){if(alive())status.textContent='Non sono riuscito a salvare lo sticker. Riprova.'}
    finally{busy=false;save.disabled=false;original.disabled=false;auto.disabled=false;paint()}
   }
   save.onclick=()=>choose(true);original.onclick=()=>choose(false);
   auto.onclick=async()=>{
    if(busy||!alive())return;
    busy=true;save.disabled=true;original.disabled=true;auto.disabled=true;status.textContent='Riconosco la pianta nella foto…';paint();
    try{
     const result=await autoMask(source,true);if(!alive())return;
     if(!result){status.textContent='Scontorno non disponibile. Puoi correggere la foto a mano.';return}
     snapshot();mask=new Uint8Array(result.mask);if(PlantStickerCore.coverage(mask)<.02)mask.fill(255);
     status.textContent=result.accepted?'Controlla il ritaglio prima di salvare.':'Ritaglio incerto: correggilo oppure usa la foto intera.';
    }catch(e){if(alive())status.textContent='Scontorno non disponibile.'}
    finally{busy=false;save.disabled=false;original.disabled=false;auto.disabled=false;paint()}
   };
   if(!row?.sticker)status.textContent='La serra mostra la foto reale. Se vuoi, perfeziona qui il ritaglio.';
   paint();
  }catch(e){if(alive()){panel.setAttribute('aria-busy','false');panel.innerHTML='<p role="status">Non riesco ad aprire questa foto. La foto originale è al sicuro.</p>'}}
 }
 if(typeof window!=='undefined')window.addEventListener('online',()=>{
  if(!modelUnavailable)return;
  modelUnavailable=false;entries.clear();
  if(activeAccount&&new URLSearchParams(location.search).get('myhome-summary')!=='1')renderPlants();
 });
 return {hydrate,edit,deleteInTransaction};
})();
