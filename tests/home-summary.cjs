const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const raw=fs.readFileSync(require.resolve('../cloud-sync.js'),'utf8');
test('hidden preview waits for server snapshot and reconciles records without photos/video',async()=>{
 const rows=new Map([['events:e1',{id:'e1'}],['plants:p1',{id:'p1'}],['photo:p1',{payload:'not-needed'}],['video:e1',{payload:'not-needed'}]]);
 const storage=new Map([['my-home:sync:my-plants:owner','yes']]);const local={},calls=[],confirmed=[];
 const u={uid:'fake-user',email:'fake@example.invalid'},auth={currentUser:u};let onSnapshot;
 const api={collection:()=>({}),doc:(...args)=>args.at(-1),onSnapshot:(_,__,fn)=>{onSnapshot=fn;return ()=>{}},getDocFromServer:async id=>({exists:()=>rows.has(id),data:()=>({value:rows.get(id)})})};
 const timers=[],window={parent:{},addEventListener(){}};
 const ctx={window,navigator:{onLine:true},document:{referrer:'https://nenes92.github.io/my-home/',querySelectorAll:()=>[],addEventListener(){}},location:{origin:'https://nenes92.github.io',search:'?myhome-summary=1'},URL,URLSearchParams,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setInterval:fn=>timers.push(fn),stub:{api,auth},console};
 const src=raw.replace(/ async function init\(\)\{[^\n]+\}/,' async function init(){api=stub.api;auth=stub.auth;fs={}}');
 vm.runInNewContext(src,ctx);
 const engine=window.MyHomeCloud.setup({name:'my-plants',owner:()=>'owner',email:()=>u.email,read:async summary=>{assert.equal(summary,true);return structuredClone(local)},apply:async(id,expected,value)=>{calls.push(id);local[id]=value;return true},summaryReady:q=>confirmed.push(q)});
 await engine.resume();assert.deepEqual(confirmed,[]);
 const snap={metadata:{fromCache:true},docs:[...rows].map(([id,value])=>({id,data:()=>({value})}))};onSnapshot(snap);assert.deepEqual(confirmed,[]);
 onSnapshot({...snap,metadata:{fromCache:false}});await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
 assert.deepEqual(new Set(calls),new Set(['events:e1','plants:p1']));assert.deepEqual(confirmed,['cloud']);
});
