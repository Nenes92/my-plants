const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const server=fs.readFileSync('functions/index.js','utf8');
const s={require:n=>n==='firebase-admin/app'?{initializeApp(){}}:n==='firebase-admin/firestore'?{getFirestore:()=>({collection:()=>({})})}:n==='firebase-functions/v2/https'?{onCall:(_,f)=>f,HttpsError:Error}:n==='firebase-functions/v2/scheduler'?{onSchedule:(_,f)=>f}:n==='firebase-functions/params'?{defineSecret:()=>({})}:{},exports:{},console,Date,Intl};
vm.createContext(s);vm.runInContext(server+'\nglobalThis.test={localClock,dueNotifications};',s);
assert.equal(s.test.localClock('Europe/Rome',new Date('2026-12-06T07:00:00Z')).hour,8);
assert.equal(s.test.localClock('Europe/Rome',new Date('2026-07-06T06:00:00Z')).hour,8);
const results=s.test.dueNotifications([{id:'a',name:'Olivo',type:'water',date:'2026-12-06'},{id:'a',name:'Olivo',type:'prune',date:'2026-12-03'},{id:'b',name:'Olmo',type:'water',date:'2026-12-07'},{id:'c',name:'Pothos',type:'fertilizer',date:'2026-12-06'}],'2026-12-06');
assert.equal(results.length,2);assert.equal(results[0].waterDate,'2026-12-06');assert.equal(results[1].waterDate,'');assert.match(results[0].body,/altre cure/);
const handlers={},data=new Map(),notices=[],messages=[];
const ctx={URL,Response,Date,crypto:require('node:crypto').webcrypto,caches:{open:async()=>({match:async k=>data.has(k)?new Response(data.get(k)):undefined,put:async(k,r)=>data.set(k,await r.text()),keys:async()=>[...data.keys()].map(url=>({url})),delete:async k=>data.delete(typeof k==='string'?k:k.url)})},self:{location:{href:'https://example.com/my-plants/sw.js'},addEventListener:(n,f)=>handlers[n]=f,registration:{showNotification:async(title,options)=>notices.push({title,options})},clients:{matchAll:async()=>[{url:'https://example.com/my-plants/',focus:async()=>{},postMessage:m=>messages.push(m)}]}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('sw.js','utf8'),ctx);
async function invoke(n,e){let promise;handlers[n]({...e,waitUntil:p=>promise=p});await promise;}
(async()=>{
const payload={name:'Olivo',id:'a',owner:'owner1',waterDate:'2026-12-06',body:'Controlla'};
await invoke('push',{data:{json:()=>payload}});assert.equal(notices.length,0);
data.set('https://example.com/my-plants/notification-action/owner','owner1');
await invoke('push',{data:{json:()=>payload}});assert.equal(notices.length,1);assert.equal(notices[0].options.actions[0].action,'wet');
await invoke('notificationclick',{action:'wet',notification:{data:notices[0].options.data,close(){}}});
assert.equal(messages.length,1);const intent=JSON.parse(data.get('https://example.com/my-plants/notification-action/'+messages[0].id));assert.equal(intent.action,'wet');assert.equal(intent.owner,'owner1');assert.equal(intent.waterDate,'2026-12-06');
console.log('OK: timezone estivo/invernale, raggruppamento scadenze, isolamento profilo, push e azioni rapide');
})().catch(e=>{console.error(e);process.exitCode=1});
