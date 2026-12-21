import webpush from 'web-push';
import { timingSafeEqual } from 'node:crypto';

const ORIGIN='https://nenes92.github.io';
const TYPES={water:'Controlla il terriccio',fertilizer:'Controlla la concimazione',prune:'Controlla la potatura',repot:'Controlla il rinvaso'};
const MAX_DEVICES=5,MAX_TASKS=400,DAY=86400000;
const validId=v=>typeof v==='string'&&/^[\w-]{1,100}$/.test(v);
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
const reply=(data,status=200)=>Response.json(data,{status,headers:cors});
class BadRequest extends Error{constructor(message,status=400){super(message);this.status=status}}
const reject=(message,status)=>{throw new BadRequest(message,status)};
function configured(env){return typeof env.MY_PLANTS_PAIRING==='string'&&/^[\w-]{43}$/.test(env.MY_PLANTS_PAIRING)&&env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY&&env.DB}
function authorize(request,env){
 const token=request.headers.get('Authorization')||'',expected='Bearer '+env.MY_PLANTS_PAIRING;
 const got=Buffer.from(token),want=Buffer.from(expected);return got.length===want.length&&timingSafeEqual(got,want);
}
export function validateSubscription(s){
 if(!s||typeof s.endpoint!=='string'||s.endpoint.length>2048||!s.keys||!['p256dh','auth'].every(k=>typeof s.keys[k]==='string'&&/^[\w-]{16,150}$/.test(s.keys[k])))reject('Iscrizione non valida');
 let u;try{u=new URL(s.endpoint)}catch{reject('Indirizzo push non valido')}
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname))reject('Servizio push non supportato');
 return {endpoint:u.href,keys:{p256dh:s.keys.p256dh,auth:s.keys.auth}};
}
export function validateSchedule(d){
 if(!validId(d.device)||!validId(d.owner)||!Number.isInteger(d.hour)||d.hour<0||d.hour>23||typeof d.zone!=='string'||d.zone.length>80||!Array.isArray(d.tasks)||d.tasks.length>MAX_TASKS)reject('Configurazione non valida');
 try{new Intl.DateTimeFormat('en',{timeZone:d.zone}).format()}catch{reject('Fuso orario non valido')}
 const subscription=validateSubscription(d.subscription),seen=new Set();
 const tasks=d.tasks.map(t=>{
  if(!t||!validId(t.id)||typeof t.name!=='string'||!t.name.trim()||t.name.length>100||!Object.hasOwn(TYPES,t.type)||!validDate(t.date))reject('Scadenza non valida');
  const k=t.id+':'+t.type;if(seen.has(k))reject('Scadenza duplicata');seen.add(k);
  return {id:t.id,name:t.name,type:t.type,date:t.date};
 });
 return {owner:d.owner,hour:d.hour,zone:d.zone,tasks,subscription,supportsAmara:d.supportsAmara===true};
}
export function localClock(zone,now){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
 return {date:p.year+'-'+p.month+'-'+p.day,hour:Number(p.hour)};
}
export function dueNotifications(tasks,today){
 const grouped=new Map();
 for(const t of tasks){if(t.date>today)continue;const list=grouped.get(t.id)||[];list.push(t);grouped.set(t.id,list)}
 return [...grouped.values()].map(list=>{
  const water=list.find(t=>t.type==='water');
  return {id:list[0].id,name:list[0].name,waterDate:water?.date||'',body:water?'È il momento di controllare il mio terriccio. Se è asciutto, annaffiami!'+(list.length>1?' Ho anche altre cure da controllare.':''):list.map(t=>TYPES[t.type]).join(' · ')};
 });
}
async function removeDevice(db,id){
 await db.batch([db.prepare('DELETE FROM sent WHERE device=?').bind(id),db.prepare('DELETE FROM devices WHERE id=?').bind(id)]);
}
async function api(request,env){
 if(request.headers.has('Origin')&&request.headers.get('Origin')!==ORIGIN)return reply({error:'Origine non autorizzata'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(new URL(request.url).pathname==='/health'&&request.method==='GET')return reply({ready:!!configured(env)});
 if(request.method!=='POST'||new URL(request.url).pathname!=='/')return reply({error:'Richiesta non valida'},405);
 if(!configured(env))return reply({error:'Servizio non configurato'},503);
 if(!authorize(request,env))return reply({error:'Codice di collegamento non valido'},401);
 try{
  const length=Number(request.headers.get('Content-Length')||0);
  if(length>130000)reject('Richiesta troppo grande',413);
  const raw=await request.text();if(raw.length>130000)reject('Richiesta troppo grande',413);
  let d;try{d=JSON.parse(raw)}catch{reject('Richiesta non valida')}
  if(!d||typeof d!=='object')reject('Richiesta non valida');
  if(d.op==='config')return reply({publicKey:env.VAPID_PUBLIC_KEY});
  if(!validId(d.device))reject('Dispositivo non valido');
  if(d.op==='remove'){await removeDevice(env.DB,d.device);return reply({ok:true})}
  if(d.op!=='save')reject('Richiesta non valida');
  const value=validateSchedule(d);
  const write=await env.DB.prepare('INSERT INTO devices(id,updated,payload) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM devices WHERE id=?) OR (SELECT COUNT(*) FROM devices)<? ON CONFLICT(id) DO UPDATE SET updated=excluded.updated,payload=excluded.payload').bind(d.device,Date.now(),JSON.stringify(value),d.device,MAX_DEVICES).run();
  if(!write.meta.changes)reject('Disattiva le notifiche su un altro dispositivo.',429);
  return reply({ok:true});
 }catch(e){if(e instanceof BadRequest)return reply({error:e.message},e.status);console.warn('Promemoria: errore API');return reply({error:'Servizio temporaneamente non disponibile'},503)}
}
export function buildPush(subscription,payload,env){
 return webpush.generateRequestDetails(subscription,JSON.stringify(payload),{TTL:3600,urgency:'high',vapidDetails:{subject:ORIGIN+'/my-plants/',publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY}});
}
// Only fixed diagnostic labels and numeric HTTP statuses: never log endpoints, keys or response bodies.
export async function deliverPush(subscription,payload,env,send=(...args)=>globalThis.fetch(...args)){
 let req;
 try{req=buildPush(subscription,payload,env)}catch(e){
  const code=['ERR_CRYPTO_INVALID_KEYLEN','ERR_CRYPTO_ECDH_INVALID_PUBLIC_KEY','ERR_OSSL_EVP_UNSUPPORTED','ERR_NOT_IMPLEMENTED'].includes(e?.code)?e.code:'unknown';
  return {stage:'build',code};
 }
 try{
  const headers=new Headers(req.headers);
  // Fetch owns transport framing; Node web-push generates Content-Length for Node HTTP.
  headers.delete('content-length');
  const body=req.body==null?undefined:new Uint8Array(req.body);
  let target=new URL(req.endpoint);
  const init={method:req.method,headers,body,redirect:'manual'};
  for(let hop=0;hop<=2;hop++){
   const response=await send(target.href,init);
   if(![301,302,303,307,308].includes(response.status))return {stage:'http',status:response.status};
   const location=response.headers.get('location');
   if(!location)return {stage:'redirect',status:response.status,code:'missing_location'};
   const destination=new URL(location,target);
   // Preserve the POST and VAPID audience only for trusted same-origin redirects.
   if(destination.origin!==target.origin||destination.username||destination.password||destination.hash)return {stage:'redirect',status:response.status,code:'unsafe_destination'};
   if(![307,308].includes(response.status)&&!(target.hostname==='fcm.googleapis.com'&&target.pathname.startsWith('/fcm/send/')&&destination.pathname.startsWith('/wp/')&&destination.pathname.slice(4)===target.pathname.slice(10)&&destination.search===target.search))return {stage:'redirect',status:response.status,code:'unsupported_redirect'};
   if(hop===2)return {stage:'redirect',status:response.status,code:'too_many_redirects'};
   target=destination;
  }
 }catch(e){return {stage:'fetch',code:e instanceof TypeError?(/illegal invocation/i.test(e.message)?'illegal_invocation':/network|fetch failed/i.test(e.message)?'network_failure':/header/i.test(e.message)?'invalid_header':/redirect/i.test(e.message)?'redirect_failure':'TypeError'):e?.name==='AbortError'?'AbortError':'unknown'}}
}
async function tick(env,now){
 if(!configured(env))return;
 const db=env.DB,timestamp=now.getTime();
 // Delete expired subscriptions and deduplication records without reading their private details.
 await db.batch([db.prepare('DELETE FROM devices WHERE updated<?').bind(timestamp-90*DAY),db.prepare('DELETE FROM sent WHERE at<? OR device NOT IN (SELECT id FROM devices)').bind(timestamp-7*DAY)]);
 const {results}=await db.prepare('SELECT id,updated,payload FROM devices ORDER BY id LIMIT 5').all();
 let attempts=0;
 for(const row of results){
  const d=JSON.parse(row.payload),clock=localClock(d.zone,now);if(clock.hour<d.hour)continue;
  const {results:sent}=await db.prepare('SELECT plant FROM sent WHERE device=? AND day=?').bind(row.id,clock.date).all();
  const already=new Set(sent.map(x=>x.plant));
  for(const p of dueNotifications(d.tasks,clock.date)){
   if(already.has(p.id))continue;
   if(attempts>=3)return; // Keep work small on Workers Free; the next 10-minute tick catches up.
   const mark=await db.prepare('INSERT OR IGNORE INTO sent(device,plant,day,at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM devices WHERE id=? AND updated=?)').bind(row.id,p.id,clock.date,timestamp,row.id,row.updated).run();
   if(!mark.meta.changes)continue;
   attempts++;
   try{
    const result=await deliverPush(d.subscription,{...p,owner:d.owner},env);
    if(result.status===404||result.status===410){console.warn('Promemoria: iscrizione scaduta',result.status);await removeDevice(db,row.id);break}
    if(result.status>=200&&result.status<300){console.info('Promemoria: push accettato',result.status);continue}
    console.warn('Promemoria: invio non riuscito',result);
   }catch{
    console.warn('Promemoria: errore interno durante invio');
   }
   await db.prepare('DELETE FROM sent WHERE device=? AND plant=? AND day=?').bind(row.id,p.id,clock.date).run();
  }
 }
}
// One calendar per personal service; subscriptions and notification action owners remain device-local.
async function readCalendar(db){
 const row=await db.prepare('SELECT revision,payload FROM reminder_calendar WHERE id=1').first();
 return row?{revision:row.revision,...JSON.parse(row.payload)}:null;
}
async function centralApi(request,env){
 if(request.method!=='POST'||new URL(request.url).pathname!=='/'||!configured(env)||!authorize(request,env)||request.headers.has('Origin')&&request.headers.get('Origin')!==ORIGIN)return api(request,env);
 try{
  if(Number(request.headers.get('Content-Length')||0)>130000)reject('Richiesta troppo grande',413);
  const raw=await request.clone().text();if(raw.length>130000)reject('Richiesta troppo grande',413);
  let d;try{d=JSON.parse(raw)}catch{return api(request,env)}
  if(!['calendar-state','calendar-write'].includes(d?.op))return api(request,env);
  const db=env.DB;
  const previous=await readCalendar(db);
  if(d.op==='calendar-state')return reply({ok:true,calendar:previous});
  if(!Number.isSafeInteger(d.revision)||d.revision<0)reject('Revisione non valida');
  if((previous?.revision||0)!==d.revision)return reply({error:'Calendario aggiornato da un altro dispositivo'},409);
  const hour=d.hour??previous?.hour??8,zone=d.zone??previous?.zone??'Europe/Rome';
  const checked=validateSchedule({device:'calendar',owner:'calendar',hour,zone,tasks:d.tasks,subscription:{endpoint:'https://fcm.googleapis.com/fcm/send/validation',keys:{p256dh:'a'.repeat(16),auth:'b'.repeat(16)}}});
  const payload=JSON.stringify({hour:checked.hour,zone:checked.zone,tasks:checked.tasks});
  if(previous&&payload===JSON.stringify({hour:previous.hour,zone:previous.zone,tasks:previous.tasks}))return reply({ok:true,calendar:previous});
  const revision=d.revision+1;
  const result=previous?await db.prepare('UPDATE reminder_calendar SET revision=?,payload=? WHERE id=1 AND revision=?').bind(revision,payload,d.revision).run():await db.prepare('INSERT OR IGNORE INTO reminder_calendar(id,revision,payload) VALUES(1,?,?)').bind(revision,payload).run();
  if(!result.meta.changes)return reply({error:'Calendario aggiornato da un altro dispositivo'},409);
  return reply({ok:true,calendar:{revision,...JSON.parse(payload)}});
 }catch(e){if(e instanceof BadRequest)return reply({error:e.message},e.status);console.warn('Promemoria: errore calendario');return reply({error:'Calendario temporaneamente non disponibile'},503)}
}
async function centralTick(env,now){
 if(!configured(env))return;
 const db=env.DB,calendar=await readCalendar(db);
 if(!calendar)return tick(env,now);
 const timestamp=now.getTime(),clock=localClock(calendar.zone,now);
 await db.batch([db.prepare('DELETE FROM devices WHERE updated<?').bind(timestamp-90*DAY),db.prepare('DELETE FROM sent WHERE at<? OR device NOT IN (SELECT id FROM devices)').bind(timestamp-7*DAY)]);
 if(clock.hour<calendar.hour)return;
 const {results}=await db.prepare('SELECT id,updated,payload FROM devices ORDER BY id LIMIT 5').all();
 let attempts=0;
 for(const row of results){
  const d=JSON.parse(row.payload);
  const {results:sent}=await db.prepare('SELECT plant FROM sent WHERE device=? AND day=?').bind(row.id,clock.date).all();
  const already=new Set(sent.map(x=>x.plant));
  for(const p of dueNotifications(calendar.tasks,clock.date)){
   if(already.has(p.id))continue;
   if(attempts>=3)return;
   // A concurrent care update invalidates an older snapshot before a push is reserved.
   const mark=await db.prepare('INSERT OR IGNORE INTO sent(device,plant,day,at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM devices WHERE id=? AND updated=?) AND EXISTS(SELECT 1 FROM reminder_calendar WHERE id=1 AND revision=?)').bind(row.id,p.id,clock.date,timestamp,row.id,row.updated,calendar.revision).run();
   if(!mark.meta.changes)continue;
   attempts++;
   try{
    const result=await deliverPush(d.subscription,{...p,owner:d.owner},env);
    if(result.status===404||result.status===410){console.warn('Promemoria: iscrizione scaduta',result.status);await removeDevice(db,row.id);break}
    if(result.status>=200&&result.status<300){console.info('Promemoria: push accettato',result.status);continue}
    console.warn('Promemoria: invio non riuscito',result);
   }catch{console.warn('Promemoria: errore interno durante invio')}
   await db.prepare('DELETE FROM sent WHERE device=? AND plant=? AND day=?').bind(row.id,p.id,clock.date).run();
  }
 }
}

export {readCalendar,centralTick};
const AMARA_KINDS={'care':'Una cura programmata è da controllare.','parasite':'Oggi controlla il promemoria antiparassitario.','parasite-tomorrow':'Domani è previsto il promemoria antiparassitario.','followup':'Oggi è previsto un controllo.','followup-tomorrow':'Domani è previsto un controllo.'};
function validateAmaraTasks(tasks){
 if(!Array.isArray(tasks)||tasks.length>200)reject('Calendario Amara non valido');
 const seen=new Set();return tasks.map(t=>{
  if(!t||typeof t.id!=='string'||!/^[-\w]{1,120}$/.test(t.id)||!Object.hasOwn(AMARA_KINDS,t.kind)||!Number.isSafeInteger(t.at)||!Number.isSafeInteger(t.expires)||t.at<946684800000||t.expires>4102444800000||t.expires<=t.at||t.expires-t.at>2*DAY)reject('Scadenza Amara non valida');
  const k=t.id+':'+t.at;if(seen.has(k))reject('Scadenza duplicata');seen.add(k);return {id:t.id,kind:t.kind,at:t.at,expires:t.expires};
 });
}
async function amaraCalendar(db){
 const row=await db.prepare('SELECT revision,payload FROM amara_calendar WHERE id=1').first();
 return row?{revision:row.revision,tasks:JSON.parse(row.payload)}:null;
}
async function amaraApi(request,env,fallback){
 if(request.method!=='POST'||new URL(request.url).pathname!=='/'||!configured(env)||!authorize(request,env)||request.headers.has('Origin')&&request.headers.get('Origin')!==ORIGIN)return fallback(request,env);
 try{
  if(Number(request.headers.get('Content-Length')||0)>130000)reject('Richiesta troppo grande',413);
  const raw=await request.clone().text();if(raw.length>130000)reject('Richiesta troppo grande',413);
  let d;try{d=JSON.parse(raw)}catch{return fallback(request,env)}
  if(!['amara-calendar-state','amara-calendar-write'].includes(d?.op))return fallback(request,env);
  const db=env.DB,old=await amaraCalendar(db);if(d.op==='amara-calendar-state')return reply({ok:true,calendar:old});
  if(!Number.isSafeInteger(d.revision)||d.revision<0)reject('Revisione non valida');
  if((old?.revision||0)!==d.revision)return reply({error:'Calendario aggiornato da un altro dispositivo'},409);
  const tasks=validateAmaraTasks(d.tasks),payload=JSON.stringify(tasks),revision=d.revision+1;
  if(old&&payload===JSON.stringify(old.tasks))return reply({ok:true,calendar:old});
  const result=old?await db.prepare('UPDATE amara_calendar SET revision=?,payload=? WHERE id=1 AND revision=?').bind(revision,payload,d.revision).run():await db.prepare('INSERT OR IGNORE INTO amara_calendar(id,revision,payload) VALUES(1,?,?)').bind(revision,payload).run();
  if(!result.meta.changes)return reply({error:'Calendario aggiornato da un altro dispositivo'},409);
  return reply({ok:true,calendar:{revision,tasks}});
 }catch(e){if(e instanceof BadRequest)return reply({error:e.message},e.status);console.warn('Amara: errore calendario');return reply({error:'Calendario Amara non disponibile'},503)}
}
async function amaraTick(env,now){
 if(!configured(env))return;
 const db=env.DB,calendar=await amaraCalendar(db);if(!calendar)return;
 const ts=now.getTime(),tasks=calendar.tasks.filter(t=>t.at<=ts&&ts<t.expires);if(!tasks.length)return;
 await db.prepare('DELETE FROM amara_sent WHERE at<? OR device NOT IN (SELECT id FROM devices)').bind(ts-7*DAY).run();
 const {results}=await db.prepare('SELECT id,updated,payload FROM devices ORDER BY id LIMIT 5').all();
 let attempts=0;
 for(const row of results){
  const d=JSON.parse(row.payload);if(!d.supportsAmara)continue;
  const {results:sent}=await db.prepare('SELECT task FROM amara_sent WHERE device=?').bind(row.id).all(),already=new Set(sent.map(x=>x.task));
  for(const t of tasks){const task=t.id+':'+t.at;if(already.has(task))continue;if(attempts>=3)return;
   const mark=await db.prepare('INSERT OR IGNORE INTO amara_sent(device,task,at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM devices WHERE id=? AND updated=?) AND EXISTS(SELECT 1 FROM amara_calendar WHERE id=1 AND revision=?)').bind(row.id,task,ts,row.id,row.updated,calendar.revision).run();if(!mark.meta.changes)continue;
   attempts++;
   try{const result=await deliverPush(d.subscription,{app:'amara',owner:d.owner,id:t.id,at:t.at,body:AMARA_KINDS[t.kind]},env);
    if(result.status===404||result.status===410){await removeDevice(db,row.id);break}
    if(result.status>=200&&result.status<300){console.info('Amara: push accettato',result.status);continue}
    console.warn('Amara: invio non riuscito',result);
   }catch{console.warn('Amara: errore invio')}
   await db.prepare('DELETE FROM amara_sent WHERE device=? AND task=?').bind(row.id,task).run();
  }
 }
}

export default {fetch:(req,env)=>amaraApi(req,env,centralApi),scheduled(controller,env,ctx){ctx.waitUntil((async()=>{const now=new Date(controller.scheduledTime);await centralTick(env,now);try{await amaraTick(env,now)}catch{console.warn('Amara: calendario non disponibile')}})())}};
