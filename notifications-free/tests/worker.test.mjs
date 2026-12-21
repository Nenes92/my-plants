import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createECDH,randomBytes} from 'node:crypto';
import webpush from 'web-push';
import ece from 'http_ece';
import worker,{localClock,dueNotifications,validateSubscription,buildPush,validateSchedule,deliverPush} from '../src/worker.mjs';

const keys=webpush.generateVAPIDKeys(),pairing=randomBytes(32).toString('base64url'),ecdh=createECDH('prime256v1');ecdh.generateKeys();
const auth=randomBytes(16),subscription={endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:ecdh.getPublicKey().toString('base64url'),auth:auth.toString('base64url')}};
const now=new Date('2026-12-06T07:00:00Z'),today='2026-12-06';
const tasks=[{id:'olivo',name:'Olivo',date:today,type:'water'},{id:'olivo',name:'Olivo',date:today,type:'prune'},{id:'olmo',name:'Olmo',date:'2026-12-07',type:'water'},{id:'pothos',name:'Pothos',date:today,type:'fertilizer'}];
function setup(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
 const prepare=(sql,...values)=>({bind(...next){return prepare(sql,...next)},async run(){return {meta:sqlite.prepare(sql).run(...values)}},async all(){return {results:sqlite.prepare(sql).all(...values)}},async first(){return sqlite.prepare(sql).get(...values)||null}});
 return {sqlite,env:{MY_PLANTS_PAIRING:pairing,VAPID_PUBLIC_KEY:keys.publicKey,VAPID_PRIVATE_KEY:keys.privateKey,DB:{prepare,async batch(q){return Promise.all(q.map(x=>x.run()))}}}};
}
const request=(env,body,key=pairing,origin='https://nenes92.github.io')=>worker.fetch(new Request('https://my-plants-reminders.test.workers.dev/',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body)}),env);
const config={op:'save',device:'phone',owner:'owner1',zone:'Europe/Rome',hour:8,tasks,subscription};
test('orario locale, scadenze, raggruppamento dei controlli',()=>{
 assert.equal(localClock('Europe/Rome',now).hour,8);
 assert.equal(localClock('Europe/Rome',new Date('2026-07-06T06:00:00Z')).hour,8);
 const due=dueNotifications(tasks,today);assert.equal(due.length,2);assert.equal(due[0].waterDate,today);assert.match(due[0].body,/altre cure/);assert.equal(due[1].waterDate,'');
});
test('validazione indirizzi push e date',()=>{
 assert.throws(()=>validateSubscription({...subscription,endpoint:'https://localhost/a'}));
 assert.throws(()=>validateSubscription({...subscription,endpoint:'http://fcm.googleapis.com/fcm/send/x'}));
 assert.throws(()=>validateSchedule({...config,tasks:[{...tasks[0],date:'2026-02-30'}]}));
 assert.throws(()=>validateSchedule({...config,tasks:[tasks[0],tasks[0]]}));
});
test('Web Push reale: il payload crittografato è decifrabile dal browser destinatario',()=>{
 const {env}=setup(),payload={id:'olivo',owner:'owner1',waterDate:today,body:'Controlla'};
 const req=buildPush(subscription,payload,env);
 assert.equal(req.endpoint,subscription.endpoint);assert.equal(req.headers['Content-Encoding'],'aes128gcm');
 const decrypted=ece.decrypt(req.body,{version:'aes128gcm',privateKey:ecdh,authSecret:auth});
 assert.deepEqual(JSON.parse(decrypted.toString()),payload);
});
test('API privata, database, deduplica, registrazione aggiornata, rimozione',async()=>{
 const {env,sqlite}=setup();
 assert.equal((await request(env,{op:'config'},'wrong')).status,401);
 assert.equal((await request(env,{op:'config'},pairing,'https://evil.example')).status,403);
 assert.equal((await (await request(env,{op:'config'})).json()).publicKey,keys.publicKey);
 assert.equal((await request(env,config)).status,200);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM devices').get().count,1);
 const saved=sqlite.prepare('SELECT payload FROM devices').get();assert.deepEqual(JSON.parse(saved.payload).tasks,tasks);
 assert.equal((await request(env,{...config,tasks:[tasks[0]]})).status,200);
 assert.equal(JSON.parse(sqlite.prepare('SELECT payload FROM devices').get().payload).tasks.length,1);
 // Use schedule timestamp at the selected hour; the actual HTTP delivery is stubbed.
 let sends=0,fetchOriginal=globalThis.fetch;
 globalThis.fetch=async (url,options)=>{sends++;assert.equal(url,subscription.endpoint);assert.ok(options.headers instanceof Headers);assert.equal(options.headers.has('content-length'),false);assert.ok(options.body instanceof Uint8Array);const payload=JSON.parse(ece.decrypt(Buffer.from(options.body),{version:'aes128gcm',privateKey:ecdh,authSecret:auth}).toString());assert.equal(payload.id,'olivo');assert.equal(payload.owner,'owner1');return new Response(null,{status:201})};
 try{
  const scheduled=async t=>{let pending;worker.scheduled({scheduledTime:t.getTime()},env,{waitUntil:p=>pending=p});await pending};
  await scheduled(new Date('2026-12-06T06:50:00Z'));assert.equal(sends,0);
  await scheduled(now);await scheduled(new Date(now.getTime()+600000));assert.equal(sends,1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sent').get().count,1);
 }finally{globalThis.fetch=fetchOriginal}
 assert.equal((await request(env,{op:'remove',device:'phone'})).status,200);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM devices').get().count,0);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sent').get().count,0);
});

test('Push redirects preserve POST only for trusted same-origin destinations',async()=>{
 const {env}=setup();const payload={id:'olivo',owner:'owner1'};
 const seen=[];
 const ok=await deliverPush(subscription,payload,env,async(url,options)=>{
  seen.push(url);assert.equal(options.method,'POST');assert.equal(options.redirect,'manual');assert.ok(options.headers.get('authorization'));
  return seen.length===1?new Response(null,{status:307,headers:{location:'/wp/test'}}):new Response(null,{status:201});
 });
 assert.equal(ok.status,201);assert.equal(seen.length,2);
 let calls=0;
 const rejected=await deliverPush(subscription,payload,env,async()=>{calls++;return new Response(null,{status:307,headers:{location:'https://example.com/unsafe'}})});
 assert.equal(rejected.code,'unsafe_destination');assert.equal(calls,1);
});
