/* My Plants share target: Amara-style IndexedDB inbox, isolated from garden data. */
const CACHE='myplants-v70';
const BASE=new URL('./',self.location.href);
const ASSETS=['./','index.html','cloud-sync.js','plant-notifications.js','profiles-v21.js','archive.js','share-photos.js','plant-sticker-core.js','plant-stickers.js','plant-sticker-worker.js','cute-theme.css','cute-icons.js','disease-guide.js','manifest.json','manifest.json?v=28','icon-192.png','icon-512.png','notification-badge.png','miniatures/adansonii.webp','miniatures/monstera.webp','miniatures/pothos.webp','miniatures/maranta.webp','miniatures/palm.webp','miniatures/dracaena.webp','miniatures/olive.webp','miniatures/elm.webp','miniatures/cypress.webp','miniatures/juniper.webp','miniatures/succulent.webp','miniatures/cactus.webp','miniatures/fern.webp','miniatures/orchid.webp','miniatures/ficus.webp','miniatures/leafy.webp','miniatures/portrait-pothos.webp','miniatures/portrait-palm.webp','miniatures/portrait-olive.webp','miniatures/portrait-elm.webp','miniatures/portrait-pachira.webp','miniatures/portrait-maranta.webp','miniatures/portrait-cypress.webp','miniatures/portrait-dracaena.webp','miniatures/portrait-adansonii.webp'].map(p=>new URL(p,BASE).href);
const SHARE_DB='myplants-share-inbox-v1';
function saveSharedFiles(row){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open(SHARE_DB,1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('shares'))r.result.createObjectStore('shares',{keyPath:'id'})};
  r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result;try{const tx=db.transaction('shares','readwrite');tx.objectStore('shares').add(row);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Inbox write failed'))}}catch(e){db.close();reject(e)}};
 });
}
function normalizeSharedPhoto(f){
 if(!(f instanceof Blob)||!f.size)return null;
 if(/^image\//i.test(f.type)&&!/^image\/svg\+xml$/i.test(f.type))return f;
 if(f.type&&f.type!=='application/octet-stream')return null;
 const ext=String(f.name||'').toLowerCase().split('.').pop(),types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',avif:'image/avif',heic:'image/heic',heif:'image/heif',bmp:'image/bmp'};
 return types[ext]?new File([f],f.name||'photo',{type:types[ext],lastModified:f.lastModified||Date.now()}):null;
}
async function receiveSharedFiles(request){
 try{
  const form=await request.formData(),files=form.getAll('media').map(normalizeSharedPhoto).filter(Boolean);
  if(!files.length)return Response.redirect(new URL('index.html?shareError=empty',BASE).href,303);
  const id=crypto.randomUUID();
  await saveSharedFiles({id,files,createdAt:Date.now()});
  return Response.redirect(new URL('index.html?shared='+encodeURIComponent(id),BASE).href,303);
 }catch(e){return Response.redirect(new URL('index.html?shareError=failed',BASE).href,303)}
}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('myplants-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method==='POST'&&u.origin===BASE.origin&&u.pathname===new URL('share-inbox',BASE).pathname){e.respondWith(receiveSharedFiles(req));return}
 if(req.method!=='GET'||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return;
 if(req.mode==='navigate'){
  e.respondWith(fetch(new Request(req,{cache:'no-cache'})).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(new URL('index.html',BASE).href,r.clone())}return r}).catch(async()=>await caches.match(new URL('index.html',BASE).href)||Response.error()));return;
 }
 if(!ASSETS.includes(u.href))return;
 e.respondWith(fetch(new Request(req,{cache:'no-cache'})).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(req,r.clone())}return r}).catch(async()=>await caches.match(req)||Response.error()));
});

/* Only opted-in, scoped reminders; actions are handed to the authenticated local app. */
const ACTION_CACHE='plant-notification-actions-v1';
const actionKey=id=>new URL('notification-action/'+id,BASE).href;
self.addEventListener('push',e=>e.waitUntil((async()=>{
 let p;try{p=e.data?.json()}catch{return}
 if(!p||typeof p.owner!=='string'||typeof p.id!=='string'||typeof p.name!=='string'||typeof p.body!=='string')return;
 const c=await caches.open(ACTION_CACHE),owner=await c.match(actionKey('owner'));
 if(!owner||await owner.text()!==p.owner)return;
 await self.registration.showNotification('🌱 '+p.name,{body:p.body,icon:new URL('icon-192.png',BASE).href,badge:new URL('notification-badge.png',BASE).href,tag:'myplants-care-'+p.owner+'-'+p.id,actions:p.waterDate?[{action:'water',title:'💧 Annaffiata'},{action:'wet',title:'🪴 Terra ancora umida'}]:[{action:'open',title:'🌿 Apri la pianta'}],data:{owner:p.owner,id:p.id,waterDate:p.waterDate||''}});
})()));
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil((async()=>{
  const p=e.notification.data;if(!p?.owner)return;
  const c=await caches.open(ACTION_CACHE),id=crypto.randomUUID();
  // Expire abandoned intents; only the same-origin app can consume the random key.
  for(const key of await c.keys()){if(key.url===actionKey('owner'))continue;const r=await c.match(key);try{if(Date.now()-(await r.json()).at>86400000)await c.delete(key)}catch{await c.delete(key)}}
  await c.put(actionKey(id),new Response(JSON.stringify({...p,action:e.action||'open',at:Date.now()})));
  const list=await self.clients.matchAll({type:'window',includeUncontrolled:true}),existing=list.find(x=>x.url.startsWith(BASE.href));
  if(existing){try{await existing.focus();existing.postMessage({type:'plant-reminder',id});return}catch{}}
  const url=new URL('index.html',BASE);url.searchParams.set('plantReminder',id);await self.clients.openWindow(url.href);
 })());
});
