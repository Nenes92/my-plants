'use strict';
const {initializeApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {onSchedule}=require('firebase-functions/v2/scheduler');
const {defineSecret}=require('firebase-functions/params');
const webpush=require('web-push');
initializeApp();
const db=getFirestore(),secret=defineSecret('MY_PLANTS_VAPID'),region='europe-west1';
const devices=db.collection('myPlantsPushDevices');
const fail=m=>{throw new HttpsError('invalid-argument',m)};
const validId=v=>typeof v==='string'&&/^[\w-]{1,100}$/.test(v);
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
const types={water:'Controlla il terriccio',fertilizer:'Controlla la concimazione',prune:'Controlla la potatura',repot:'Controlla il rinvaso'};
function keys(){const k=JSON.parse(secret.value());if(!k.publicKey||!k.privateKey)throw Error('VAPID non configurato');return k}
function validateSubscription(s){
 if(!s||typeof s.endpoint!=='string'||s.endpoint.length>2048||!s.keys||!['p256dh','auth'].every(k=>typeof s.keys[k]==='string'&&/^[\w-]{16,150}$/.test(s.keys[k])))fail('Iscrizione non valida');
 let u;try{u=new URL(s.endpoint)}catch{fail('Indirizzo push non valido')}
 // Only known browser push providers; no arbitrary outgoing URLs or redirects.
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname))fail('Servizio push non supportato');
 return {endpoint:u.href,keys:{p256dh:s.keys.p256dh,auth:s.keys.auth}};
}
exports.myPlantsPush=onCall({region,secrets:[secret]},async r=>{
 if(!r.auth||!r.auth.token.email_verified)throw new HttpsError('unauthenticated','Collega il profilo Google verificato.');
 const d=r.data||{},uid=r.auth.uid;
 if(d.op==='config')return {publicKey:keys().publicKey};
 if(!validId(d.device))fail('Dispositivo non valido');
 const doc=devices.doc(uid+'_'+d.device);
 if(d.op==='remove'){await doc.delete();return {ok:true}}
 if(d.op!=='save'||!validId(d.owner)||!Number.isInteger(d.hour)||d.hour<0||d.hour>23||typeof d.zone!=='string'||d.zone.length>80||!Array.isArray(d.tasks)||d.tasks.length>400)fail('Configurazione non valida');
 try{new Intl.DateTimeFormat('en',{timeZone:d.zone}).format()}catch{fail('Fuso orario non valido')}
 const subscription=validateSubscription(d.subscription);
 const tasks=d.tasks.map(t=>{if(!validId(t.id)||typeof t.name!=='string'||t.name.length>100||!Object.hasOwn(types,t.type)||!date(t.date))fail('Scadenza non valida');return {id:t.id,name:t.name,type:t.type,date:t.date}});
 await db.runTransaction(async tx=>{
  const s=await tx.get(doc);
  if(!s.exists){
   const existing=await tx.get(devices.where('uid','==',uid).limit(5));
   if(existing.size>=5)throw new HttpsError('resource-exhausted','Disattiva le notifiche su un altro dispositivo.');
  }else if(Date.now()-s.data().updatedAt<3000)throw new HttpsError('resource-exhausted','Attendi qualche secondo e riprova.');
  tx.set(doc,{uid,owner:d.owner,hour:d.hour,zone:d.zone,tasks,subscription,updatedAt:Date.now()},{merge:true});
 });
 return {ok:true};
});
function localClock(zone,now){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return {date:p.year+'-'+p.month+'-'+p.day,hour:Number(p.hour)};
}
function dueNotifications(tasks,today){
 const grouped=new Map();
 for(const t of tasks){if(t.date>today)continue;const list=grouped.get(t.id)||[];list.push(t);grouped.set(t.id,list)}
 return [...grouped.values()].map(list=>{
  const water=list.find(t=>t.type==='water');
  return {id:list[0].id,name:list[0].name,waterDate:water?.date||'',body:water?'È il momento di controllare il mio terriccio. Se è asciutto, annaffiami!'+(list.length>1?' Ho anche altre cure da controllare.':''):list.map(t=>types[t.type]).join(' · ')};
 });
}
exports.myPlantsPushTick=onSchedule({region,schedule:'every 30 minutes',timeZone:'UTC',secrets:[secret],maxInstances:1,timeoutSeconds:120},async()=>{
 const k=keys(),now=new Date(),snap=await devices.get();
 for(const doc of snap.docs){
  const d=doc.data();if(!d.updatedAt||now.getTime()-d.updatedAt>90*86400000){await doc.ref.delete();continue}
  const clock=localClock(d.zone,now);if(clock.hour!==d.hour)continue;
  for(const p of dueNotifications(d.tasks,clock.date)){
   const claimed=await db.runTransaction(async tx=>{const s=await tx.get(doc.ref);if(!s.exists)return false;const v=s.data();if(v.updatedAt!==d.updatedAt)return false;const sent=v.sentDay===clock.date?v.sentIds||[]:[];if(sent.includes(p.id))return false;tx.update(doc.ref,{sentDay:clock.date,sentIds:[...sent,p.id]});return true});
   if(!claimed)continue;
   try{
    await webpush.sendNotification(d.subscription,JSON.stringify({...p,owner:d.owner}),{TTL:3600,vapidDetails:{subject:'https://nenes92.github.io/my-plants/',publicKey:k.publicKey,privateKey:k.privateKey}});
   }catch(e){if([404,410].includes(e.statusCode)){await doc.ref.delete();break}await db.runTransaction(async tx=>{const s=await tx.get(doc.ref);if(s.exists&&s.data().sentDay===clock.date)tx.update(doc.ref,{sentIds:(s.data().sentIds||[]).filter(id=>id!==p.id)})});console.warn('Invio promemoria non riuscito:',e.statusCode||'network')}
  }
 }
});
