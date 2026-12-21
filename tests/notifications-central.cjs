const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{DatabaseSync}=require('node:sqlite'),{timingSafeEqual}=require('node:crypto');
const sqlite=new DatabaseSync(':memory:');sqlite.exec(fs.readFileSync('notifications-free/schema.sql','utf8'));
const prepare=(sql,...values)=>({bind(...next){return prepare(sql,...next)},async run(){return {meta:sqlite.prepare(sql).run(...values)}},async all(){return {results:sqlite.prepare(sql).all(...values)}},async first(){return sqlite.prepare(sql).get(...values)||null}});
const secret='a'.repeat(43),env={MY_PLANTS_PAIRING:secret,VAPID_PUBLIC_KEY:'p',VAPID_PRIVATE_KEY:'k',DB:{prepare,async batch(q){return Promise.all(q.map(x=>x.run()))}}};
const sent=[],context={console,Buffer,Date,Intl,Request,Response,URL,Headers,Uint8Array,timingSafeEqual,webpush:{generateRequestDetails(sub,payload,opts){assert.equal(opts.urgency,'high');return {endpoint:sub.endpoint,method:'POST',headers:{},body:Buffer.from(payload)}}},fetch:async(url,opts)=>{sent.push({url,...JSON.parse(Buffer.from(opts.body))});return new Response(null,{status:201})}};
vm.createContext(context);
const source=fs.readFileSync('notifications-free/src/worker.mjs','utf8').replace(/^import .*;\n/gm,'').replace(/^export function /gm,'function ').replace(/^export async function /gm,'async function ').replace(/^export \{readCalendar,centralTick\};\n/m,'').replace('export default {','globalThis.worker={');
vm.runInContext(source,context);const worker=context.worker;
const request=(data,key=secret)=>worker.fetch(new Request('https://my-plants-reminders.test.workers.dev/',{method:'POST',headers:{Origin:'https://nenes92.github.io',Authorization:'Bearer '+key},body:JSON.stringify(data)}),env);
const today='2026-12-21',tasks=[{id:'maranta',name:'Maranta',type:'water',date:today},{id:'olmo',name:'Olmo',type:'water',date:today}];
const sub={endpoint:'https://fcm.googleapis.com/fcm/send/phone',keys:{p256dh:'a'.repeat(16),auth:'b'.repeat(16)}};
async function run(){
 const initial={op:'save',device:'phone',owner:'phone-owner',zone:'Europe/Rome',hour:8,tasks,subscription:sub};
 assert.equal((await request(initial)).status,200);
 assert.equal((await request({op:'calendar-state'},'bad')).status,401);
 assert.equal((await (await request({op:'calendar-state'})).json()).calendar,null);
 assert.equal((await request({op:'calendar-write',revision:0,zone:'Europe/Rome',hour:8,tasks})).status,200);
 // Tablet need not register for push to correct the calendar.
 const next=tasks.map(t=>t.id==='maranta'?{...t,date:'2026-12-26'}:t);
 assert.equal((await request({op:'calendar-write',revision:1,tasks:next})).status,200);
 assert.equal((await request({op:'calendar-write',revision:1,tasks})).status,409);
 // Legacy phone saves stale data and tablet separately opts in.
 assert.equal((await request(initial)).status,200);
 assert.equal((await request({...initial,device:'tablet',owner:'tablet-owner',subscription:{...sub,endpoint:'https://fcm.googleapis.com/fcm/send/tablet'}})).status,200);
 const date=new Date('2026-12-21T07:00:00Z');
 async function tick(){let pending;worker.scheduled({scheduledTime:date.getTime()},env,{waitUntil:p=>pending=p});await pending}
 await tick();await tick();
 assert.deepEqual(sent.map(s=>[s.id,s.owner]).sort(),[['olmo','phone-owner'],['olmo','tablet-owner']]);
 const value=await (await request({op:'calendar-state'})).json();assert.equal(value.calendar.hour,8);assert.equal(value.calendar.revision,2);
 const amara=[{id:'dose-x',kind:'parasite',at:date.getTime(),expires:date.getTime()+86400000}];
 assert.equal((await request({op:'amara-calendar-state'},'bad')).status,401);
 assert.equal((await request({op:'amara-calendar-write',revision:0,tasks:amara})).status,200);
 assert.equal((await request({op:'amara-calendar-write',revision:0,tasks:[]})).status,409);
 await tick();assert.equal(sent.filter(s=>s.app==='amara').length,0);
 assert.equal((await request({...initial,supportsAmara:true})).status,200);
 await tick();await tick();
 const amaraPushes=sent.filter(s=>s.app==='amara');assert.equal(amaraPushes.length,1);assert.equal(amaraPushes[0].owner,'phone-owner');assert.equal(amaraPushes[0].name,undefined);
 assert.equal((await request({op:'amara-calendar-write',revision:1,tasks:[{...amara[0],kind:'unrecognized'}]})).status,400);
 console.log('OK: Amara calendario isolato, CAS, ricevitore compatibile, deduplica');
 console.log('OK: calendario unico, modifica tablet senza push, CAS, vecchio client non sovrascrive, due destinatari, priorità alta e deduplica');
}
run().catch(e=>{console.error(e);process.exitCode=1});
