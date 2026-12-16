const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const code=html.slice(html.indexOf('function changeTab(tab)'),html.indexOf('function restoreNavigation(frame)'));
assert(code.startsWith('function changeTab('));
const calls=[];const state={closePending:false,rootTab:null,standaloneExit:false,orderDraft:null,navigationStep:3,navHistory:{go:n=>calls.push(['go',n])},rememberNavigation(){},hideNavigationDialogs(){},displayTab:t=>calls.push(['tab',t]),resetTab(){},window:{scrollTo(){}},hydratePhotos(){},$:x=>x,navigationFrames:new Map(),captureNavigation:()=>({}),writeNavigation:(step,replace)=>calls.push(['write',step,replace]),releaseUnusedDialogPreviews(){},pushNavigation:()=>calls.push(['push'])};
vm.createContext(state);vm.runInContext(code,state);
vm.runInContext("changeTab('home')",state);assert.deepEqual(calls,[['go',-3]]);assert.equal(state.rootTab,'home');
state.rootTab=null;state.navigationStep=0;calls.length=0;vm.runInContext("changeTab('home')",state);assert.deepEqual(calls,[['tab','home'],['write',0,true]]);
calls.length=0;vm.runInContext("changeTab('stats')",state);assert.deepEqual(calls,[['tab','stats'],['push']]);
state.navigationStep=1;calls.length=0;vm.runInContext("changeTab('catalog')",state);assert.deepEqual(calls,[['go',-1]]);
assert(html.includes('if(entry.step===0&&(rootTab!==null||standaloneExit))'));
assert(!html.includes("Tocca di nuovo Indietro per tornare a My Home"));
console.log('OK: Home is zero, new tab one step, sibling rewinds, no duplicate exit guard.');

// Background summaries never add entries to the dashboard's native history.
const source=html.slice(html.indexOf('function createAppNavigationHistory(){'),html.indexOf('const navHistory=createAppNavigationHistory();'));
let nativeWrites=0;const hidden={location:{search:'?myhome-summary=1'},URLSearchParams,parent:{},window:{dispatchEvent(){}},history:{pushState(){nativeWrites++},replaceState(){nativeWrites++}},queueMicrotask:f=>f(),PopStateEvent:class{}};
vm.createContext(hidden);vm.runInContext(source+'\nconst nav=createAppNavigationHistory();nav.replaceState({step:0});nav.pushState({step:1});nav.back();',hidden);
assert.equal(nativeWrites,0);assert.equal(vm.runInContext('nav.state.step',hidden),0);
console.log('OK: silent summary history stays in memory.');
