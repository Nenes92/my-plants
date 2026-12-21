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
let panelOwner='',sharedHour=8;
let busy=false,lastPayload='',lastAttempt=0,lastConfirmed=0,lastError='',pending=[],processing=false,syncJob=null;
function show(message){document.getElementById('plantPushStatus').textContent=message}
function paint(){
 const p=pref(),owner=activeAccount?.id||'',on=!!p&&p.owner===owner&&!!storedLink(owner);
 if(panelOwner!==owner){panelOwner=owner;$('plantPushLink').value=storedLink(owner);lastPayload='';lastAttempt=0;lastConfirmed=0;lastError=''}
 $('plantPushLink').disabled=on;$('plantPushEnable').hidden=on;$('plantPushDisable').hidden=!on;
 $('plantPushEnable').disabled=busy;$('plantPushDisable').disabled=busy;
 $('plantPushTest').disabled=typeof Notification==='undefined';$('plantPushHour').value=p&&p.owner===owner?p.hour:sharedHour;
 if(busy)return;
 if(centralOwner===owner&&centralError){show(centralError);return}
 if(lastError){show(lastError);return}
 if(!on){show(storedLink(owner)?(centralOwner===owner&&centralConfirmed?'✓ Calendario condiviso aggiornato. Attiva le notifiche su questo dispositivo con un tocco.':'Collegamento recuperato. Tocca Attiva promemoria per questo dispositivo.'):'Notifiche non attive.');return}
 if(Notification.permission!=='granted'){show('Notifiche non autorizzate sul telefono. Disattiva e riattiva dopo aver concesso il permesso.');return}
 if(!navigator.onLine){show('Sei offline: collegamento al server da verificare.');return}
 if(!lastConfirmed){show('Verifica del collegamento al server in corso…');return}
 const time=new Intl.DateTimeFormat('it-IT',{hour:'2-digit',minute:'2-digit'}).format(lastConfirmed);
 show(centralOwner===owner&&centralConfirmed?'🔔 Calendario condiviso sincronizzato · notifiche attive su questo dispositivo.':'🔔 Calendario sincronizzato con il server alle '+time+'. La consegna sul telefono dipende dal servizio push.');
}
function tasks(){return state.plants.flatMap(p=>careDeadlines(p).tasks.filter(t=>t.date&&validCareDate(t.date)).map(t=>({id:p.id,name:String(p.name||'Pianta').slice(0,100),type:t.type,date:t.date}))).slice(0,400)}
function timeZone(){return Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Rome'}
async function call(data,owner=activeAccount?.id){
 const saved=storedLink(owner);if(!saved)throw Error('Collega prima il servizio gratuito.');
 const connection=parseLink(saved),res=await fetch(connection.url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+connection.code},body:JSON.stringify(data),signal:AbortSignal.timeout(15000),cache:'no-store'});
 let result;try{result=await res.json()}catch{throw Error('Servizio gratuito non disponibile.')}
 if(!res.ok)throw Error(result.error||'Servizio gratuito non disponibile.');
 return result;
}
function updateSchedule(force=false){
 if(syncJob)return syncJob;
 const job=syncSchedule(force);syncJob=job;
 return job.finally(()=>{if(syncJob===job)syncJob=null});
}
async function syncSchedule(force){
 const p=pref();if(busy||!p||!storedLink(p.owner)||p.owner!==activeAccount?.id)return;
 if(!navigator.onLine||Notification.permission!=='granted'){paint();return}
 if(!force&&Date.now()-lastAttempt<60000)return;
 const current=()=>pref()?.device===p.device&&pref()?.owner===p.owner&&activeAccount?.id===p.owner;
 let snapshot,encoded;
 try{
  snapshot={owner:p.owner,hour:p.hour,zone:timeZone(),tasks:tasks()};encoded=JSON.stringify(snapshot);
  if(!force&&!lastError&&encoded===lastPayload&&Date.now()-lastConfirmed<12*3600000)return;
  busy=true;lastAttempt=Date.now();show('Collegamento al server in corso…');paint();
  const r=await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();
  if(!current())return;
  if(!s||s.expirationTime!=null&&s.expirationTime<=Date.now()){
   const config=await call({op:'config'},p.owner);
   if(!current())return;
   if(s)await s.unsubscribe();
   if(!current())return;
   s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey(config.publicKey)});
  }
  if(!current())return;
  const result=await call({op:'save',device:p.device,supportsAmara:true,subscription:s.toJSON(),...snapshot},p.owner);
  if(result.ok!==true)throw Error('Il server non ha confermato il calendario.');
  if(!current())return;
  await (await cache()).put(req('owner'),new Response(p.owner));
  lastPayload=encoded;lastConfirmed=Date.now();lastError='';
 }catch(e){lastError='Promemoria non aggiornati: '+(e.message||'servizio non disponibile.')}
 finally{busy=false;paint()}
}
// Configuration is shared only as AES-GCM ciphertext under the existing private NAS backup key.
// Never copy a browser subscription, device ID, Google token or NAS key to another service.
const utf8=s=>new TextEncoder().encode(s);
let calendarJob=null,centralOwner='',centralKey='',confirmedKey='',centralConfirmed=0,centralAttempt=0,centralError='',pendingHour=null;
function nasSecret(){try{const x=JSON.parse(localStorage.getItem('my-home:backup-config-v1')||'null');return typeof x?.token==='string'&&x.token.length>=32?x.token:''}catch{return ''}}
const b64=bytes=>btoa(String.fromCharCode(...bytes));
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function encryptionKey(secret){
 return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',utf8('my-plants-reminders:v1:'+secret)),{name:'AES-GCM'},false,['encrypt','decrypt']);
}
async function sealLink(link,uid,secret){
 const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8(uid)},await encryptionKey(secret),utf8(link));
 return {version:1,iv:b64(iv),ciphertext:b64(new Uint8Array(data))};
}
async function unsealLink(record,uid,secret){
 if(record?.version!==1||typeof record.iv!=='string'||typeof record.ciphertext!=='string'||record.ciphertext.length>2048)throw Error('Configurazione promemoria non valida.');
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(record.iv),additionalData:utf8(uid)},await encryptionKey(secret),bytes(record.ciphertext));
 const link=new TextDecoder().decode(raw);parseLink(link);return link;
}
function canonicalTasks(garden){
 return garden.plants.flatMap(p=>{
  const ev=garden.events.filter(e=>e.plantId===p.id).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
  return careDeadlines(p,info(p,ev),ev).tasks.filter(t=>t.date&&validCareDate(t.date)).map(t=>({id:p.id,name:String(p.name||'Pianta').slice(0,100),type:t.type,date:t.date}));
 }).sort((a,b)=>(a.id+':'+a.type).localeCompare(b.id+':'+b.type)).slice(0,400);
}
async function syncCalendar(ctx){
 if(calendarJob||!ctx.current()||!navigator.onLine)return;
 const owner=activeAccount?.id;if(!owner)return;
 if(centralOwner!==owner){centralOwner=owner;centralKey='';confirmedKey='';centralConfirmed=0;centralAttempt=0;centralError='';pendingHour=null}
 const secret=nasSecret(),saved=storedLink(owner),snapshot=canonicalTasks(ctx.garden);
 const fingerprint=JSON.stringify([ctx.uid,snapshot,pendingHour,!!saved,!!ctx.config,!!secret]);
 if(fingerprint===confirmedKey&&Date.now()-centralConfirmed<300000)return;
 if(fingerprint===centralKey&&Date.now()-centralAttempt<15000)return;
 if(!saved&&!ctx.config)return;
 centralAttempt=Date.now();centralKey=fingerprint;
 const work=async()=>{
  try{
   let link=saved,configWarning='';
   if(ctx.config&&secret){
    const recovered=await unsealLink(ctx.config,ctx.uid,secret);
    if(link&&parseLink(link).code!==parseLink(recovered).code)throw Error('Il collegamento locale è diverso da quello condiviso.');
    if(!ctx.current())return;
    if(!link){localStorage.setItem(linkKey(owner),recovered);link=recovered;panelOwner=''}
   }
   if(!link){centralError='Ripristina la configurazione privata del NAS per recuperare automaticamente i promemoria.';return}
   if(!ctx.config&&secret){
    try{await ctx.createConfig(await sealLink(link,ctx.uid,secret))}catch{configWarning='Calendario disponibile; recupero automatico del collegamento in attesa.'}
    if(!ctx.current())return;
   }
   const result=await call({op:'calendar-state'},owner);
   if(!result.ok)throw Error('Calendario centrale non disponibile.');
   const old=result.calendar,changeHour=pendingHour;
   // Read the latest source records AFTER reading the server revision. Never publish from a cache.
   if(!await ctx.verify()||!ctx.current())return;
   let calendar=old;
   if(!old||JSON.stringify(old.tasks)!==JSON.stringify(snapshot)||changeHour!==null){
    const p=pref(),d={op:'calendar-write',revision:old?.revision||0,tasks:snapshot};
    if(!old||changeHour!==null){d.hour=changeHour??(p?.owner===owner?p.hour:8);d.zone=timeZone()}
    calendar=(await call(d,owner)).calendar;
   }
   if(!ctx.current()||!calendar||!Number.isInteger(calendar.hour))return;
   if(pendingHour===changeHour)pendingHour=null;
   const p=pref();if(p?.owner===owner&&p.hour!==calendar.hour){p.hour=calendar.hour;store(p)}
   centralConfirmed=Date.now();centralError=configWarning;confirmedKey=JSON.stringify([ctx.uid,snapshot,pendingHour,true,!!ctx.config,!!nasSecret()]);
   sharedHour=calendar.hour;paint();
   if(p?.owner===owner)void updateSchedule();
  }catch(e){if(ctx.current()){centralError='Calendario centrale in attesa: '+String(e.message).slice(0,150)}}
  finally{if(ctx.current())paint()}
 };
 calendarJob=work();try{await calendarJob}finally{calendarJob=null}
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
  const snapshot={owner,hour:p.hour,zone:timeZone(),tasks:tasks()};
  const result=await call({op:'save',device:p.device,supportsAmara:true,subscription:subscription.toJSON(),...snapshot},owner);
  if(result.ok!==true)throw Error('Il server non ha confermato il calendario.');
  if(activeAccount?.id!==owner)throw Error('Profilo cambiato.');
  await (await cache()).put(req('owner'),new Response(owner));store(p);lastPayload=JSON.stringify(snapshot);lastAttempt=lastConfirmed=Date.now();
 }catch(e){
  if(subscription&&!pref())await subscription.unsubscribe().catch(()=>{});
  lastError='Attivazione non riuscita: '+(e.message||'servizio non configurato.');
 }finally{busy=false;$('plantPushEnable').disabled=false;paint()}
}
async function disable(){
 const p=pref();if(!p)return;
 store(null);lastPayload='';lastError='';lastAttempt=lastConfirmed=0;
 // Let any already-started registration finish before removing it remotely.
 if(syncJob)await syncJob.catch(()=>{});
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
  show('Prova locale inviata. Non verifica il server e non modifica i dati.');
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
 $('plantPushEnable').onclick=activate;$('plantPushDisable').onclick=disable;$('plantPushTest').onclick=test;$('plantPushTest').textContent='Prova locale';
 $('plantPushHour').onchange=()=>{const p=pref();if(activeAccount&&storedLink(activeAccount.id)){pendingHour=Number($('plantPushHour').value);sharedHour=pendingHour;if(p&&p.owner===activeAccount.id){p.hour=pendingHour;store(p);void updateSchedule(true)}}};
 window.addEventListener('online',()=>void updateSchedule(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden){void processIntent();void updateSchedule(true)}});
 setInterval(()=>{if(activeAccount){void processIntent();const p=pref();if(p&&(p.owner!==activeAccount.id||!storedLink(p.owner))){void disable();return}if(panelOwner!==activeAccount.id)paint();if(p)void updateSchedule();}},10000);
 paint();void updateSchedule(true);
}
window.MyPlantNotifications={start,disable,paint,calendarReady:syncCalendar,refresh:()=>updateSchedule(true)};
})();
