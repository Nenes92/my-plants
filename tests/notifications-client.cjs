const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{value:'8',hidden:false,disabled:false,textContent:''});return nodes.get(id)};
const storage=new Map(),cached=new Map(),msgs=[],listeners={};let copied=false;
const context={console,URL,URLSearchParams,Response,Date,Intl,crypto:require('node:crypto').webcrypto,window:{Notification:{},addEventListener(){}},Notification:{permission:'granted'},location:{href:'https://example.com/my-plants/'},history:{replaceState(){}},document:{getElementById:$,addEventListener(){}},$,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},caches:{open:async()=>({match:async k=>cached.has(k)?new Response(cached.get(k)):undefined,delete:async k=>cached.delete(k)})},navigator:{onLine:true,serviceWorker:{addEventListener:(n,f)=>listeners[n]=f}},setInterval(){},setTimeout,AbortSignal,atob,btoa,TextEncoder,TextDecoder,Uint8Array,activeAccount:{id:'owner1'},state:{plants:[{id:'a',name:'Olivo'}],events:[]},careDeadlines:()=>({tasks:[{type:'water',date:'2026-12-06'}]}),today:()=> '2026-12-06',suggestWaterRecheck:()=>({delay:2}),info:()=>({}),events:()=>[],recordWaterRecheck:(g,id,delay,date)=>g.events.push({plantId:id,delay,date,type:'check'}),uid:()=> 'xyz',timelineShift:()=> '2026-12-08',fmt:s=>s,toast:s=>msgs.push(s),openDetail(){},update:async fn=>{fn(context.state);return true}};
context.window.addEventListener=()=>{};context.window.PushManager={};context.Notification.requestPermission=async()=> 'granted';context.validCareDate=()=>true;let requests=[],sub=null,notices=[];const pub=Buffer.alloc(65,3).toString('base64url');context.fetch=async(url,opts)=>{requests.push([url,opts]);const d=JSON.parse(opts.body);return Response.json(d.op==='config'?{publicKey:pub}:{ok:true})};context.navigator.serviceWorker.ready=Promise.resolve({showNotification:async(title,options)=>notices.push({title,options}),pushManager:{getSubscription:async()=>sub,subscribe:async({applicationServerKey})=>sub={options:{applicationServerKey},toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:'x',auth:'y'}}),unsubscribe:async()=>{sub=null}}}});context.caches.open=async()=>({match:async k=>cached.has(k)?new Response(cached.get(k)):undefined,delete:async k=>cached.delete(k),put:async(k,r)=>cached.set(k,await r.text())});vm.createContext(context);vm.runInContext(fs.readFileSync('plant-notifications.js','utf8'),context);context.window.MyPlantNotifications.start();
async function send(intent,id='11111111-2222-3333-4444-555555555555'){cached.set('https://example.com/my-plants/notification-action/'+id,JSON.stringify({...intent,at:Date.now()}));listeners.message({data:{type:'plant-reminder',id}});await new Promise(r=>setTimeout(r,30))}
(async()=>{await send({owner:'owner2',action:'wet',waterDate:'2026-12-06',id:'a'});assert.equal(context.state.events.length,0);
await send({owner:'owner1',action:'wet',waterDate:'2026-12-05',id:'a'});assert.equal(context.state.events.length,0);
await send({owner:'owner1',action:'wet',waterDate:'2026-12-06',id:'a'});assert.equal(context.state.events[0].delay,2);assert.match(msgs.at(-1),/2026-12-08/);
await send({owner:'owner1',action:'water',waterDate:'2026-12-06',id:'a'});assert.equal(context.state.events.filter(x=>x.type==='water').length,1);
await send({owner:'owner1',action:'water',waterDate:'2026-12-06',id:'a'});assert.equal(context.state.events.filter(x=>x.type==='water').length,1);
await send({owner:'owner1',action:'wet',test:true});assert.equal(context.state.events.length,2);
await $('plantPushTest').onclick();assert.equal(notices.length,1);assert.deepEqual(JSON.parse(JSON.stringify(notices[0].options.actions)),[{action:'water',title:'💧 Annaffiata'},{action:'wet',title:'🪴 Terra ancora umida'}]);assert.equal(notices[0].options.badge,'https://example.com/my-plants/notification-badge.png');assert.equal(notices[0].options.data.test,true);
const token='a'.repeat(43);$('plantPushLink').value='https://evil.example/#key='+token;await $('plantPushEnable').onclick();assert.equal(requests.length,0);
$('plantPushLink').value='https://my-plants-reminders.test.workers.dev/#key='+token;await $('plantPushEnable').onclick();assert.equal(requests.length,2);assert.equal(requests[0][0],'https://my-plants-reminders.test.workers.dev/');assert.equal(requests[0][1].headers.Authorization,'Bearer '+token);assert.equal(JSON.parse(requests[1][1].body).op,'save');assert.equal(JSON.parse(storage.get('myplants:push-device')).owner,'owner1');await $('plantPushDisable').onclick();assert.equal(JSON.parse(requests.at(-1)[1].body).op,'remove');assert.equal(storage.has('myplants:push-device'),false);
// A local opt-in can survive a missing/expired browser and server registration.
// Reloading must check the backend immediately and recreate the subscription.
storage.set('myplants:push-device',JSON.stringify({owner:'owner1',device:'restored-device',hour:8}));
cached.delete('https://example.com/my-plants/notification-action/owner');
requests=[];sub=null;
vm.runInContext(fs.readFileSync('plant-notifications.js','utf8'),context);context.window.MyPlantNotifications.start();
assert.match($('plantPushStatus').textContent,/Collegamento|Verifica/);
await context.window.MyPlantNotifications.refresh();
assert.deepEqual(requests.map(x=>JSON.parse(x[1].body).op),['config','save']);
assert.equal(JSON.parse(requests[1][1].body).device,'restored-device');
assert.equal(cached.get('https://example.com/my-plants/notification-action/owner'),'owner1');
assert.match($('plantPushStatus').textContent,/Calendario sincronizzato/);
// A backend failure must never be shown as a successful connection.
const successFetch=context.fetch;context.fetch=async()=>Response.json({error:'Servizio non disponibile'},{status:503});
await context.window.MyPlantNotifications.refresh();
assert.match($('plantPushStatus').textContent,/Promemoria non aggiornati/);
context.fetch=successFetch;await context.window.MyPlantNotifications.refresh();
assert.match($('plantPushStatus').textContent,/Calendario sincronizzato/);
await $('plantPushTest').onclick();assert.match($('plantPushStatus').textContent,/Non verifica il server/);
await $('plantPushDisable').onclick();
assert.equal(storage.has('myplants:push-device'),false);
// The cloud connection is encrypted by an existing private NAS backup key.
const serviceLink=storage.get('myplants:push-free:owner1');
storage.set('my-home:backup-config-v1',JSON.stringify({token:'n'.repeat(43),url:'https://nas.example.ts.net'}));
let encrypted=null,central=null,writes=0,verified=true;
context.fetch=async(url,opts)=>{
 const d=JSON.parse(opts.body);
 assert.equal(opts.headers.Authorization,'Bearer '+token);
 if(d.op==='calendar-state')return Response.json({ok:true,calendar:central});
 if(d.op==='calendar-write'){assert.equal(d.revision,central?.revision||0);writes++;central={revision:writes,hour:d.hour??central?.hour??8,zone:'Europe/Rome',tasks:d.tasks};return Response.json({ok:true,calendar:central})}
 throw Error('Unexpected request');
};
const ctx=()=>({uid:'cloud-user',garden:{plants:context.state.plants,events:[]},config:encrypted,current:()=>true,verify:async()=>verified,createConfig:async value=>{encrypted=value}});
await context.window.MyPlantNotifications.calendarReady(ctx());assert.equal(writes,1);assert.equal(encrypted.version,1);assert.notEqual(encrypted.ciphertext,serviceLink);assert.ok(!JSON.stringify(encrypted).includes(token));
context.activeAccount={id:'tablet-owner'};
context.careDeadlines=()=>({tasks:[{type:'water',date:'2026-12-10'}]});
verified=false;
await context.window.MyPlantNotifications.calendarReady(ctx());
assert.equal(storage.get('myplants:push-free:tablet-owner'),serviceLink);
assert.equal(writes,1); // stale/unverified cloud garden can't overwrite the central snapshot
// Reload represents a fresh sync attempt; tablet never registered for push.
vm.runInContext(fs.readFileSync('plant-notifications.js','utf8'),context);
verified=true;await context.window.MyPlantNotifications.calendarReady(ctx());assert.equal(writes,2);
assert.equal(central.tasks[0].date,'2026-12-10');assert.equal(storage.has('myplants:push-device'),false);
context.activeAccount={id:'wrong-key-owner'};
storage.set('my-home:backup-config-v1',JSON.stringify({token:'x'.repeat(43)}));
await context.window.MyPlantNotifications.calendarReady(ctx());assert.equal(storage.has('myplants:push-free:wrong-key-owner'),false);assert.equal(writes,2);
console.log('OK: azioni rapide, registrazione, ripristino automatico, configurazione cifrata, aggiornamento tablet senza push e blocco dati non verificati');
})().catch(e=>{console.error(e);process.exitCode=1});
