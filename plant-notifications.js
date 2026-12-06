/* Opt-in plant reminders. Use the existing care engine; never infer a watering event from a notification alone. */
(function(){
'use strict';
const cacheName='plant-notification-actions-v1',base=new URL('./',location.href),key='myplants:push-device';
const req=name=>new URL('notification-action/'+name,base).href;
const cache=()=>caches.open(cacheName);
const pref=()=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}};
const store=value=>value?localStorage.setItem(key,JSON.stringify(value)):localStorage.removeItem(key);
const linkKey=owner=>'myplants:push-free:'+owner;
function parseLink(value){
 const url=new URL(value.trim()),code=new URLSearchParams(url.hash.slice(1)).get('key');
 if(url.protocol!=='https:'||!/^my-plants-reminders\.[a-z0-9-]+\.workers\.dev$/i.test(url.hostname)||url.port||url.username||url.password||url.pathname!=='/'||url.search||!/^[-\w]{43}$/.test(code||''))throw Error('Incolla il collegamento privato creato dal tuo servizio My Plants gratuito.');
 return {url:url.origin+'/',code};
}
function storedLink(owner){try{return localStorage.getItem(linkKey(owner))||''}catch{return ''}}
let panelOwner='';
let busy=false,lastPayload='',lastSync=0,lastError='',pending=[],processing=false;
function show(message){document.getElementById('plantPushStatus').textContent=message}
function paint(){const p=pref(),owner=activeAccount?.id||'',on=!!p&&p.owner===owner&&!!storedLink(owner)&&Notification.permission==='granted';if(panelOwner!==owner){panelOwner=owner;$('plantPushLink').value=storedLink(owner)}$('plantPushLink').disabled=on;$('plantPushEnable').hidden=on;$('plantPushDisable').hidden=!on;$('plantPushTest').disabled=typeof Notification==='undefined';$('plantPushHour').value=p&&p.owner===activeAccount?.id?p.hour:8;if(!busy)show(lastError||(on?'🔔 Promemoria attivi su questo dispositivo.':'Notifiche non attive.'))}
function tasks(){return state.plants.flatMap(p=>careDeadlines(p).tasks.filter(t=>t.date&&validCareDate(t.date)).map(t=>({id:p.id,name:String(p.name||'Pianta').slice(0,100),type:t.type,date:t.date}))).slice(0,400)}
function timeZone(){return Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Rome'}
async function call(data,owner=activeAccount?.id){
 const saved=storedLink(owner);if(!saved)throw Error('Collega prima il servizio gratuito.');
 const connection=parseLink(saved),res=await fetch(connection.url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+connection.code},body:JSON.stringify(data),signal:AbortSignal.timeout(15000),cache:'no-store'});
 let result;try{result=await res.json()}catch{throw Error('Servizio gratuito non disponibile.')}
 if(!res.ok)throw Error(result.error||'Servizio gratuito non disponibile.');
 return result;
}
async function updateSchedule(force=false){
 const p=pref();if(busy||!p||!storedLink(p.owner)||p.owner!==activeAccount?.id||!navigator.onLine||Notification.permission!=='granted')return;
 const snapshot={owner:p.owner,hour:p.hour,zone:timeZone(),tasks:tasks()},encoded=JSON.stringify(snapshot);
 if(!force&&encoded===lastPayload&&Date.now()-lastSync<12*3600000)return;
 if(!force&&Date.now()-lastSync<60000)return;
 busy=true;lastSync=Date.now();
 try{
  const r=await navigator.serviceWorker.ready,s=await r.pushManager.getSubscription();
  if(!s)throw Error('Iscrizione scaduta: disattiva e riattiva le notifiche.');
  await call({op:'save',device:p.device,subscription:s.toJSON(),...snapshot});
  lastPayload=encoded;lastError='';
 }catch(e){lastError='Promemoria non aggiornati: '+(e.message||'servizio non disponibile.')}
 finally{busy=false;paint()}
}
function publicKey(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),x=>x.charCodeAt(0))}
async function activate(){
 if(busy||!activeAccount)return;
 if(!('Notification'in window)||!('PushManager'in window)||!('serviceWorker'in navigator)){show('Questo browser non supporta notifiche push.');return}
 busy=true;lastError='';$('plantPushEnable').disabled=true;
 const owner=activeAccount.id;let subscription;
 try{
  const link=$('plantPushLink').value.trim()||storedLink(owner);
  if(!link)throw Error('Incolla il collegamento privato del servizio gratuito.');
  parseLink(link);
  if(await Notification.requestPermission()!=='granted')throw Error('Consenti le notifiche nelle impostazioni del telefono.');
  localStorage.setItem(linkKey(owner),link);
  const config=await call({op:'config'},owner);
  if(activeAccount?.id!==owner)throw Error('Profilo cambiato.');
  const r=await navigator.serviceWorker.ready,k=publicKey(config.publicKey);
  subscription=await r.pushManager.getSubscription();
  if(subscription&&String(new Uint8Array(subscription.options.applicationServerKey||[]))!==String(k)){await subscription.unsubscribe();subscription=null}
  if(!subscription)subscription=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});
  const p={owner,device:pref()?.owner===owner?pref().device:crypto.randomUUID(),hour:Number($('plantPushHour').value)};
  await call({op:'save',device:p.device,subscription:subscription.toJSON(),owner,hour:p.hour,zone:timeZone(),tasks:tasks()});
  if(activeAccount?.id!==owner)throw Error('Profilo cambiato.');
  await (await cache()).put(req('owner'),new Response(owner));store(p);lastPayload='';lastSync=Date.now();show('🔔 Notifiche attivate!');
 }catch(e){
  if(subscription&&!pref())await subscription.unsubscribe().catch(()=>{});
  lastError='Attivazione non riuscita: '+(e.message||'servizio non configurato.');
 }finally{busy=false;$('plantPushEnable').disabled=false;paint()}
}
async function disable(){
 const p=pref();if(!p)return;
 store(null);lastPayload='';lastError='';
 try{await (await cache()).delete(req('owner'))}catch{}
 try{const r=await navigator.serviceWorker.ready;const s=await r.pushManager.getSubscription();await s?.unsubscribe()}catch{}
 try{if(navigator.onLine)await Promise.race([call({op:'remove',device:p.device},p.owner),new Promise(resolve=>setTimeout(resolve,3000))])}catch{}
 paint()
}
async function test(){
 try{
  if(!('Notification'in window)||await Notification.requestPermission()!=='granted')throw Error('Autorizza le notifiche sul telefono.');
  const r=await navigator.serviceWorker.ready;
  await r.showNotification('🌱 My Plants · prova',{body:'Il mio terriccio è ancora umido? Prova le azioni qui sotto.',icon:new URL('icon-192.png',base).href,badge:new URL('notification-badge.png',base).href,tag:'myplants-test',actions:[{action:'water',title:'💧 Annaffiata'},{action:'wet',title:'🪴 Terra ancora umida'}],data:{owner:activeAccount?.id,test:true}});
  show('Notifica di prova inviata. Non modifica i dati.');
 }catch(e){show(e.message||'Notifiche non disponibili.')}
}
async function processIntent(){
 if(processing||!activeAccount||!pending.length)return;
 processing=true;const id=pending.shift();
 try{
  if(!/^[\w-]{20,80}$/.test(id))return;
  const c=await cache(),r=await c.match(req(id));if(!r)return;
  const a=await r.json();await c.delete(req(id));
  if(a.owner!==activeAccount.id||Date.now()-a.at>86400000){toast('Promemoria non più valido per questo profilo.');return}
  if(a.test){toast(a.action==='wet'?'🪴 Prova: controllo riprogrammato!':'🌱 Prova riuscita, nessun dato modificato.');return}
  const p=state.plants.find(x=>x.id===a.id);if(!p){toast('Pianta non disponibile.');return}
  if(!['wet','water'].includes(a.action)){openDetail(p.id);return}
  const t=careDeadlines(p).tasks.find(x=>x.type==='water');
  if(!t||t.date!==a.waterDate||t.date>today()){toast('Il promemoria è già stato aggiornato.');openDetail(p.id);return}
  const checkedOn=today(),delay=suggestWaterRecheck(p,info(p),events(p),checkedOn).delay,owner=activeAccount.id;
  const signature=g=>JSON.stringify([g.plants.find(x=>x.id===p.id),g.events.filter(x=>x.plantId===p.id)]),before=signature(state);
  const ok=await update(g=>{
   if(activeAccount?.id!==owner||!g.plants.some(x=>x.id===p.id))throw Error('Profilo o pianta non disponibile.');
   if(signature(g)!==before)throw Error('La pianta è stata aggiornata: ricontrolla la scheda prima di registrare.');
   if(a.action==='wet')recordWaterRecheck(g,p.id,delay,checkedOn);
   else if(!g.events.some(e=>e.plantId===p.id&&e.type==='water'&&e.date===checkedOn))g.events.push({id:uid(),plantId:p.id,type:'water',date:checkedOn,amount:null,moisture:'',notes:'',photo:''});
  });
  if(ok){toast(a.action==='wet'?'🪴 Prossimo controllo: '+fmt(timelineShift(checkedOn,delay)):'💧 Annaffiatura registrata.');void updateSchedule(true)}
 }catch(e){toast('Promemoria non applicato: '+e.message)}
 finally{processing=false;if(pending.length)void processIntent()}
}
function enqueue(id){if(id&&!pending.includes(id))pending.push(id);void processIntent()}
function start(){
 if(!('Notification'in window)){show('Notifiche non supportate da questo browser.');$('plantPushEnable').disabled=true;$('plantPushTest').disabled=true;return}
 const url=new URL(location.href),id=url.searchParams.get('plantReminder');if(id){url.searchParams.delete('plantReminder');history.replaceState(history.state,'',url);enqueue(id)}
 navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='plant-reminder')enqueue(e.data.id)});
 $('plantPushEnable').onclick=activate;$('plantPushDisable').onclick=disable;$('plantPushTest').onclick=test;
 $('plantPushHour').onchange=()=>{const p=pref();if(p&&p.owner===activeAccount?.id){p.hour=Number($('plantPushHour').value);store(p);void updateSchedule(true)}};
 window.addEventListener('online',()=>void updateSchedule(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden){void processIntent();void updateSchedule(true)}});
 setInterval(()=>{if(activeAccount){void processIntent();const p=pref();if(p&&(p.owner!==activeAccount.id||!storedLink(p.owner))){void disable();return}if(panelOwner!==activeAccount.id)paint();if(p)void updateSchedule();}},10000);
 paint();
}
window.MyPlantNotifications={start,disable,paint,refresh:()=>void updateSchedule(true)};
})();