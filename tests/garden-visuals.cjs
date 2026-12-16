/* Dependency-free tests of the presentation layer against the real catalog.
   Run: node tests/garden-visuals.cjs. Physical PWA and layout still need a browser. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)+start.length));
const line=name=>{const found=src.split('\n').find(x=>x.startsWith(name));assert.ok(found,name);return found};
const listeners=[];
const context=vm.createContext({
 document:{addEventListener:(type,fn)=>listeners.push([type,fn])},
 esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
 info:()=>({expected:5,next:'2026-12-21'}),
 reminderLabel:n=>n+' giorni',fmt:s=>s,waterLearningText:()=> 'Storico',recommendedWater:()=>({rest:false})
});
const catalogStart=src.indexOf('const catalog=[');
assert.ok(catalogStart>=0);
const catalogEnd=src.indexOf('\n];',catalogStart)+3;
assert.ok(catalogEnd>catalogStart);
const code=[
 src.slice(catalogStart,catalogEnd),
 line('const normalize='),line('const category='),line('const careProfiles='),line('const careOverrides='),
 range('const catalogValue=','function careSource('),line('const specificCare='),line('function specificValues('),
 line('const cultivationGroups='),line('const cultivationProfiles='),line('const cultivationOverrides='),
 range('function cultivationSeason(','function cultivationCard('),
 range('const gardenHelpCopy=','function openCultivation('),
 range('function substrateMix(','const normalize='),
].join('\n');
vm.runInContext(code,context);
const result=vm.runInContext(
 'catalog.map(c=>({name:c[0],parts:substrateMix(c).parts,html:substrateVisual(c),cultivation:cultivationDetail({name:c[1],species:catalogValue(c)})}))',context);
let withMix=0,withSeasons=0;
for(const item of result){
 if(item.parts.length){
  withMix++;
  assert.equal(item.parts.reduce((sum,p)=>sum+p.p,0),100,item.name);
  assert.equal([...item.html.matchAll(/data-pot-layer="/g)].length,item.parts.length);
  assert.equal([...item.html.matchAll(/data-pot-part="/g)].length,item.parts.length);
  assert.match(item.html,/non sono strati da creare nel vaso/);
 }else assert.doesNotMatch(item.html,/data-pot-layer=/);
 if(item.cultivation.includes('data-garden-explorer="seasons"')){
  withSeasons++;
  for(const label of ['Primavera','Estate','Autunno','Inverno'])assert.match(item.cultivation,new RegExp('>'+label+'<'));
  assert.equal([...item.cultivation.matchAll(/aria-current="true"/g)].length,1);
 }
}
assert.ok(withMix>0&&withSeasons>0);
const tillandsia=result.find(x=>x.name==='Tillandsia ionantha');
assert.match(tillandsia.html,/Coltivazione senza miscela/);
assert.match(vm.runInContext('cultivationDetail({name:"Sconosciuta",species:"<not-known>"})',context),/Seleziona una specie/);
// Exercise the actual delegated click listeners with minimal UI doubles.
const attrs=()=>({values:{'aria-expanded':'false','aria-pressed':'false'},setAttribute(k,v){this.values[k]=v},getAttribute(k){return this.values[k]}});
const panels=[0,1,2,3].map(i=>({dataset:{gardenPanel:String(i)},hidden:true}));
const nodes=panels.map((_,i)=>Object.assign(attrs(),{dataset:{gardenNode:String(i)}}));
const root={querySelectorAll:s=>s==='[data-garden-node]'?nodes:panels};
nodes.forEach(n=>n.closest=()=>root);
const trigger=(handler,node,selector)=>handler({target:{closest:s=>s===selector?node:null}});
const explorerHandler=listeners.find(([,fn])=>fn.toString().includes('[data-garden-node]'))[1];
trigger(explorerHandler,nodes[1],'[data-garden-node]');assert.equal(panels[1].hidden,false);assert.equal(nodes[1].getAttribute('aria-expanded'),'true');
trigger(explorerHandler,nodes[3],'[data-garden-node]');assert.equal(panels[1].hidden,true);assert.equal(panels[3].hidden,false);
trigger(explorerHandler,nodes[3],'[data-garden-node]');assert.ok(panels.every(x=>x.hidden));
const layers=[0,1].map(i=>({dataset:{potLayer:String(i)},classes:{},classList:{toggle(k,v){layers[i].classes[k]=v}}}));
const parts=layers.map((_,i)=>Object.assign(attrs(),{dataset:{potPart:String(i)}}));
const pot={querySelectorAll:s=>s==='[data-pot-part]'?parts:layers};
parts.forEach(p=>p.closest=()=>pot);
const potHandler=listeners.find(([,fn])=>fn.toString().includes('[data-pot-part]'))[1];
trigger(potHandler,parts[0],'[data-pot-part]');assert.equal(layers[0].classes['pot-highlight'],true);assert.equal(layers[1].classes['pot-dim'],true);
trigger(potHandler,parts[0],'[data-pot-part]');assert.ok(layers.every(x=>!x.classes['pot-dim']&&!x.classes['pot-highlight']));
assert.match(src,/<dialog id="gardenHelpDialog"/);
assert.match(src,/showAppModal\(d\)/);
console.log('OK: '+result.length+' specie; '+withMix+' miscele, '+withSeasons+' calendari stagionali; apertura/chiusura pannelli e selezione delle proporzioni');

// v64: each view has a recognizable botanical structure rather than a trail.
const css=fs.readFileSync(path.join(__dirname,'../cute-theme.css'),'utf8');
for(const selector of ['detail-menu botanical-tree','botany-topic-grid botanical-tree','section-care-grid botanical-tree','timeline-kinds botanical-tree','settings-folds botanical-settings','section-history-list botanical-vine','garden-creation-tree botanical-tree','garden-activity-picker botanical-tree']){
 assert.ok(src.includes(selector),selector);
}
for(const item of result){
 if(!item.cultivation.includes('data-garden-explorer="seasons"'))continue;
 assert.match(item.cultivation,/garden-explorer-nodes botanical-rosette/);
 assert.match(item.cultivation,/garden-explorer-nodes botanical-tree/);
}
assert.doesNotMatch(css,/--garden-trail|garden-creation-trail/);
assert.match(css,/\.botanical-tree::before/);
assert.match(css,/\.botanical-tree>button::before/);
assert.match(css,/\.botanical-rosette::after/);
assert.match(css,/\.botanical-settings/);
assert.match(css,/\.botanical-vine/);
// Lexical sanity check; this is not a browser/CSS renderer.
const uncommented=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'""');
const stack=[];for(const c of uncommented){if('{(['.includes(c))stack.push(c);else if('})]'.includes(c))assert.equal(stack.pop(),'{(['['})]'.indexOf(c)]);}
assert.equal(stack.length,0);
function luminance(hex){const h=hex.length===3?[...hex].map(c=>c+c).join(''):hex;return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)}
function contrast(a,b){const values=[luminance(a),luminance(b)].sort((x,y)=>x-y);return (values[1]+.05)/(values[0]+.05)}
for(const palette of ['forest','earth'])for(const dark of [false,true]){
 const selector=':root[data-palette="'+palette+'"]'+(dark?'[data-theme="dark"]':'')+'{';
 const pos=src.indexOf(selector);assert.ok(pos>=0);
 const body=src.slice(pos+selector.length,src.indexOf('}',pos));
 const tokens=Object.fromEntries([...body.matchAll(/--([\w-]+):#([0-9a-f]{6}|[0-9a-f]{3})(?=;|$)/g)].map(x=>[x[1],x[2]]));
 for(const [f,b] of [['ink','paper'],['mut','bg'],['green','paper'],['buttonink','green']])assert.ok(contrast(tokens[f],tokens[b])>=4.5,[palette,dark,f,b].join(' '));
}
const profile=fs.readFileSync(path.join(__dirname,'../profiles-v21.js'),'utf8');
assert.match(profile,/<option value="earth">Sottobosco/);
assert.match(profile,/palette:'forest'/);
assert.match(profile,/value="ocean"/);assert.match(profile,/value="flower"/);
console.log('OK: strutture botaniche, markup per tutte le specie, bilanciamento CSS e contrasto delle palette Bosco/Sottobosco (chiaro/scuro)');
