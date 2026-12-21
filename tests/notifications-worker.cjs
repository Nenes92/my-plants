const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const handlers={},data=new Map(),notices=[],messages=[];
const ctx={URL,Response,Date,crypto:require('node:crypto').webcrypto,caches:{open:async()=>({match:async k=>data.has(k)?new Response(data.get(k)):undefined,put:async(k,r)=>data.set(k,await r.text()),keys:async()=>[...data.keys()].map(url=>({url})),delete:async k=>data.delete(typeof k==='string'?k:k.url)})},self:{location:{href:'https://example.com/my-plants/sw.js'},addEventListener:(n,f)=>handlers[n]=f,registration:{showNotification:async(title,options)=>notices.push({title,options})},clients:{matchAll:async()=>[{url:'https://example.com/my-plants/',focus:async()=>{},postMessage:m=>messages.push(m)}]}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('sw.js','utf8'),ctx);
async function invoke(n,e){let promise;handlers[n]({...e,waitUntil:p=>promise=p});await promise;}
(async()=>{
const payload={name:'Olivo',id:'a',owner:'owner1',waterDate:'2026-12-06',body:'Controlla'};
await invoke('push',{data:{json:()=>payload}});assert.equal(notices.length,0);
data.set('https://example.com/my-plants/notification-action/owner','owner1');
await invoke('push',{data:{json:()=>payload}});assert.equal(notices.length,1);assert.deepEqual(JSON.parse(JSON.stringify(notices[0].options.actions)),[{action:'water',title:'💧 Annaffiata'},{action:'wet',title:'🪴 Terra ancora umida'}]);assert.equal(notices[0].options.badge,'https://example.com/my-plants/notification-badge.png');
await invoke('notificationclick',{action:'wet',notification:{data:notices[0].options.data,close(){}}});
assert.equal(messages.length,1);const intent=JSON.parse(data.get('https://example.com/my-plants/notification-action/'+messages[0].id));assert.equal(intent.action,'wet');assert.equal(intent.owner,'owner1');assert.equal(intent.waterDate,'2026-12-06');
await invoke('push',{data:{json:()=>({owner:'owner1',app:'amara',id:'care-x',at:Date.now(),body:'Promemoria'})}});assert.equal(notices.length,2);assert.equal(notices[1].title,'🐾 Vita di Amara');assert.equal(notices[1].options.data.app,'amara');
console.log('OK: isolamento profilo, push e azioni rapide');
})().catch(e=>{console.error(e);process.exitCode=1});
