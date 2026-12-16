/* Photo-derived greenhouse stickers. Originals remain in the garden archive.
 * Derived masks/miniatures live only in this device's profile-scoped cache.
 */
const PlantStickers=(()=>{
 'use strict';
 const VERSION=1,MAX_SOURCE=320,MAX_SEGMENT=176;
 const entries=new Map(),manualEntries=new Map();let ownerNow='',listKey='',queue=Promise.resolve(),worker=null,workerId=0;
 const valid=value=>typeof value==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(value);
 const prefix=owner=>'sticker:'+encodeURIComponent(owner)+':';
 const key=(owner,id)=>prefix(owner)+encodeURIComponent(id);
 function current(owner,p){return activeAccount?.id===owner&&state.plants.some(x=>x.id===p.id&&x.photo===p.photo)}
 const waitFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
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
 async function runSegmentation(rgba,w,h){
  if(typeof Worker==='function'){
   try{
    if(!worker)worker=new Worker('plant-sticker-worker.js');
    const id=++workerId;
    return await new Promise((resolve,reject)=>{
     const clean=()=>{clearTimeout(timer);worker?.removeEventListener('message',onMessage);worker?.removeEventListener('error',onError)};
     const onMessage=({data})=>{if(data.id!==id)return;clean();data.error?reject(Error(data.error)):resolve(new Uint8Array(data.mask))};
     const onError=()=>{clean();reject(Error('Ritaglio non disponibile'))};
     const timer=setTimeout(()=>{clean();reject(Error('Ritaglio interrotto'))},6000);
     worker.addEventListener('message',onMessage);worker.addEventListener('error',onError);
     // Keep the original buffer available for a browser without worker support.
     worker.postMessage({id,rgba,w,h});
    });
   }catch(e){worker?.terminate();worker=null}
  }
  await waitFrame();return PlantStickerCore.segment(rgba,w,h);
 }
 function maskCanvas(mask,w,h){
  const c=canvas(w,h),ctx=c.getContext('2d'),im=ctx.createImageData(w,h);
  for(let i=0;i<mask.length;i++)im.data[i*4+3]=mask[i];
  ctx.putImageData(im,0,0);return c;
 }
 async function autoMask(source){
  const s=Math.min(1,MAX_SEGMENT/Math.max(source.width,source.height)),w=Math.max(2,Math.round(source.width*s)),h=Math.max(2,Math.round(source.height*s));
  const c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,w,h);
  const small=await runSegmentation(ctx.getImageData(0,0,w,h).data,w,h);
  const scaled=canvas(source.width,source.height),sc=scaled.getContext('2d',{willReadFrequently:true});
  sc.drawImage(maskCanvas(small,w,h),0,0,scaled.width,scaled.height);
  const alpha=sc.getImageData(0,0,scaled.width,scaled.height).data;
  return Uint8Array.from({length:scaled.width*scaled.height},(_,i)=>alpha[i*4+3]);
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
 function isCached(row,hash){return row?.version===VERSION&&row.hash===hash&&row.mask instanceof Uint8Array&&row.mask.length===row.w*row.h&&row.w<=MAX_SOURCE&&row.h<=MAX_SOURCE&&row.w>0&&row.h>0&&(!row.sticker||valid(row.sticker))}
 async function calculate(owner,p,entry){
  const hash=await digest(p.photo),id=key(owner,p.id);
  try{const row=await plantReq('settings','get',id);if(isCached(row,hash))return row}catch(e){}
  if(!current(owner,p)||entries.get(id)!==entry)return null;
  const source=await sourceCanvas(p.photo),mask=await autoMask(source),ratio=PlantStickerCore.coverage(mask);
  const record={id,version:VERSION,hash,w:source.width,h:source.height,mask,sticker:ratio>.02&&ratio<.94?makeSticker(source,mask):'',manual:false};
  if(current(owner,p)&&entries.get(id)===entry)try{await plantReq('settings','put',record)}catch(e){}
  return record;
 }
 function ensure(owner,p){
  const id=key(owner,p.id),entry=entries.get(id);
  if(entry&&entry.photo===p.photo)return entry.promise;
  const job={photo:p.photo,promise:null};
  entries.set(id,job);
  // One photo at a time; don't tie up the UI or decode the whole garden at once.
  job.promise=queue.then(()=>calculate(owner,p,job)).catch(()=>null);
  queue=job.promise.then(()=>{},()=>{});
  return job.promise;
 }
 // The home never runs a cutout job: automatic drafts were visibly unreliable
 // on complex real backgrounds. Only an explicitly saved manual choice wins
 // over the carefully illustrated portrait.
 function manualOnly(owner,p){
  const id=key(owner,p.id),entry=manualEntries.get(id);
  if(entry&&entry.photo===p.photo)return entry.promise;
  const job={photo:p.photo,promise:null};manualEntries.set(id,job);
  job.promise=(async()=>{
   try{const hash=await digest(p.photo),row=await plantReq('settings','get',id);return isCached(row,hash)&&row.manual===true&&row.sticker?row:null}catch(e){return null}
  })();
  return job.promise;
 }
 function apply(img,row){
  if(!img.isConnected||!row?.manual||!row.sticker)return;
  img.src=row.sticker;img.classList.add('photo-sticker');img.classList.remove('illustrated-sticker');
  img.title='Sticker fotografico personalizzato';
 }
 // Cache keys are scoped to the logged-in profile. Delete derived data when
 // a plant/photo disappears; leave other profiles' data completely alone.
 function prune(owner,plants){
  const ids=new Set(plants.filter(p=>valid(p.photo)).map(p=>key(owner,p.id)));
  for(const map of [entries,manualEntries])for(const id of map.keys())if(id.startsWith(prefix(owner))&&!ids.has(id))map.delete(id);
  const signature=JSON.stringify([...ids].sort());if(ownerNow===owner&&listKey===signature)return;
  ownerNow=owner;listKey=signature;
  try{
   const range=IDBKeyRange.bound(prefix(owner),prefix(owner)+'\uffff'),tx=archiveDB.transaction('settings','readwrite'),os=tx.objectStore('settings'),req=os.openKeyCursor(range);
   req.onsuccess=()=>{const cursor=req.result;if(cursor){if(!ids.has(cursor.primaryKey))os.delete(cursor.primaryKey);cursor.continue()}};
  }catch(e){}
 }
 function deleteInTransaction(tx,owner){
  for(const map of [entries,manualEntries])for(const id of map.keys())if(id.startsWith(prefix(owner)))map.delete(id);
  const os=tx.objectStore('settings'),req=os.openKeyCursor(IDBKeyRange.bound(prefix(owner),prefix(owner)+'\uffff'));
  req.onsuccess=()=>{const cursor=req.result;if(cursor){os.delete(cursor.primaryKey);cursor.continue()}};
 }
 function hydrate(root,plants,owner){
  if(!owner)return;
  if(owner!==ownerNow){entries.clear();manualEntries.clear();listKey=''}
  prune(owner,plants);
  const byId=new Map(plants.map(p=>[p.id,p]));
  for(const img of root.querySelectorAll('img[data-sticker-id]')){
   const p=byId.get(img.dataset.stickerId);if(!p||!valid(p.photo))continue;
   manualOnly(owner,p).then(row=>{if(current(owner,p)&&img.isConnected)apply(img,row)});
  }
 }
 async function edit(p,owner,d){
  if(!valid(p.photo)||!current(owner,p))return;
  d.innerHTML='<button class="ghost close" data-close="stickerDialog" aria-label="Chiudi">✕</button><h2 id="stickerTitle">✂️ Sticker della serra</h2><p class="muted">La serra usa il ritratto 3D. Se preferisci un tuo ritaglio fotografico, puoi prepararlo qui senza modificare la foto originale.</p><div class="sticker-editor" aria-busy="true"><p role="status">Preparo il ritaglio…</p></div>';
  showAppModal(d);const panel=d.querySelector('.sticker-editor'),alive=()=>d.open&&d.contains(panel)&&current(owner,p);
  try{
   const row=await ensure(owner,p);if(!alive())return;
   const source=await sourceCanvas(p.photo);if(!alive())return;
   const w=source.width,h=source.height;
   let mask=row?.mask.length===w*h?new Uint8Array(row.mask):await autoMask(source);
   if(!alive())return;
   if(PlantStickerCore.coverage(mask)<.02)mask.fill(255);
   const initial=new Uint8Array(mask),history=[],sourcePixels=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;let mode='region',last=null,busy=false;
   panel.setAttribute('aria-busy','false');
   panel.innerHTML='<div class="sticker-stage"><canvas aria-label="Ritaglio della tua fotografia"></canvas></div><div class="sticker-tools" aria-label="Strumenti ritaglio"><button type="button" class="secondary" data-sticker-mode="region" aria-pressed="true">Sfondo</button><button type="button" class="secondary" data-sticker-mode="erase" aria-pressed="false">✂️ Togli</button><button type="button" class="secondary" data-sticker-mode="restore" aria-pressed="false">🌿 Ripristina</button><button type="button" class="ghost" data-sticker-undo>↶ Annulla</button></div><label class="sticker-size">Pennello <input type="range" min="3" max="35" value="10" aria-label="Dimensione pennello"></label><label class="sticker-preview-switch"><input type="checkbox"> Solo sticker</label><small class="muted">Tocca lo sfondo per rimuovere un’area simile. Usa il pennello per togliere o ripristinare i dettagli.</small><div class="sticker-tools"><button type="button" class="ghost" data-sticker-reset>Ripristina ritaglio</button><button type="button" class="ghost" data-sticker-full>Foto intera</button></div><p class="sticker-status" role="status"></p><button type="button" data-sticker-save>Usa il mio ritaglio</button><button type="button" class="secondary" data-sticker-illustration>Usa il ritratto 3D</button>';
   const view=panel.querySelector('canvas'),ctx=view.getContext('2d'),range=panel.querySelector('input[type=range]'),preview=panel.querySelector('input[type=checkbox]'),status=panel.querySelector('.sticker-status'),save=panel.querySelector('[data-sticker-save]'),undo=panel.querySelector('[data-sticker-undo]'),illustration=panel.querySelector('[data-sticker-illustration]');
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
    busy=true;save.disabled=true;illustration.disabled=true;paint();
    try{
     const hash=await digest(p.photo);if(!alive())return;
     const record={id:key(owner,p.id),version:VERSION,hash,w,h,mask:new Uint8Array(mask),sticker:makeSticker(source,mask),manual:usePhoto};
     await plantReq('settings','put',record);if(!alive())return;
     entries.set(record.id,{photo:p.photo,promise:Promise.resolve(record)});
     manualEntries.set(record.id,{photo:p.photo,promise:Promise.resolve(usePhoto?record:null)});
     renderPlants();closeAppModal(d);toast(usePhoto?'Sticker salvato':'Ritratto 3D ripristinato');
    }catch(error){if(alive())status.textContent='Non sono riuscito a salvare lo sticker. Riprova.'}
    finally{busy=false;save.disabled=false;illustration.disabled=false;paint()}
   }
   save.onclick=()=>choose(true);illustration.onclick=()=>choose(false);
   paint();
  }catch(e){if(alive()){panel.setAttribute('aria-busy','false');panel.innerHTML='<p role="status">Non riesco ad aprire questa foto. La foto originale è al sicuro.</p>'}}
 }
 return {hydrate,edit,deleteInTransaction};
})();
