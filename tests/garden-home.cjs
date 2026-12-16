/* Exercise the real home render functions with dependency-free UI doubles.
   No persistent user data and no simulated claims of browser layout. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)+start.length));
const line=name=>{const found=src.split('\n').find(x=>x.startsWith(name));assert.ok(found,name);return found};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const elements=Object.fromEntries(['plants','plantGridToggle','homeSearchToggle','add'].map(id=>[id,{innerHTML:'',attrs:{},classes:new Set(),setAttribute(k,v){this.attrs[k]=v},classList:{toggle(k,v){v?elements[id].classes.add(k):elements[id].classes.delete(k)}},querySelector(){return null}}]));
const fixture=Array.from({length:9},(_,i)=>({id:'plant-'+i,name:i===8?'Pothos <speciale>':'Pianta '+i,species:i===8?'Epipremnum':'Specie '+i,location:i%2?'Cucina':'Sala',photo:i===0?'data:image/jpeg;base64,abc':'',next:'2026-12-'+(16+(i%3)),last:'2026-12-10'}));
const context=vm.createContext({
 esc,catalog:[['species']],catalogForPlant:p=>p.id==='plant-1'?context.catalog[0]:null,validPersonal:x=>!!x,plantEmoji:()=> '🌱',
 info:p=>({next:p.next,last:p.last,gap:6,expected:7,learned:true}),today:()=> '2026-12-16',days:(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/864e5),
 fmt:x=>x,reminderLabel:x=>x+' giorni',waterSourceLabel:()=> 'Specie',cultivationCard:()=> '<div class="cultivation-mini">Consigli</div>',
 careDeadlines:(p,i)=>{const delta=Math.round((Date.parse(i.next)-Date.parse('2026-12-16'))/864e5);return {level:delta===0?'due':delta===1?'soon':'ok',ranked:delta<=1?[{icon:'💧',delta,label:'Acqua'}]:[]}},
 state:{plants:fixture},orderDraft:null,plantGridCols:3,$:id=>elements[id],hydratePhotos:root=>{assert.equal(root,elements.plants)}
});
vm.runInContext([range('function photo(p,fromCard','function catalogPhoto('),line('function careTimeLabel('),range('function careStatusMarkup(','function setCarePlans('),line('function orderControls('),range('function wateringOrder(','/* Daily activity timeline:')].join('\n'),context);
const grid=elements.plants,render=()=>{vm.runInContext('renderPlants()',context);return grid.innerHTML};
const ids=html=>[...html.matchAll(/data-order-id="([^"]+)"/g)].map(m=>m[1]);
const count=(html,re)=>[...html.matchAll(re)].length;
const ordered=['plant-0','plant-3','plant-6','plant-1','plant-4','plant-7','plant-2','plant-5','plant-8'];
let html=render();
assert.deepEqual(ids(html),ordered);
assert.equal(count(html,/class="garden-shelf"/g),3);
assert.equal(count(html,/--shelf-cols:3/g),3);
assert.equal(count(html,/class="plant garden-pot care-/g),9);
for(const action of ['zoomPlant','water','waterRecheck','carePlan'])assert.equal(count(html,new RegExp('data-action="'+action+'"','g')),9,action);
assert.equal(count(html,/data-action="detail"/g),18);
assert.equal(count(html,/class="greenhouse-roof"/g),1);
assert.equal(count(html,/class="greenhouse-lamp"/g),3);
assert.equal(count(html,/class="garden-miniature real-photo"/g),1);
assert.equal(count(html,/class="garden-no-photo"/g),8);
assert.doesNotMatch(html,/data-sticker-id|sticker-pending|photo-sticker/);
assert.match(html,/class="garden-miniature real-photo" src="data:image\/jpeg;base64,abc"/);
assert.equal(count(html,/data-action="addPhoto"/g),0);
assert.doesNotMatch(html,/personal-photo|data-reference=|miniatures\//);
assert.match(vm.runInContext('photo(state.plants[0])',context),/personal-photo/);
assert.match(vm.runInContext('photo(state.plants[1])',context),/data-reference="0"/);
assert.match(vm.runInContext('photo(state.plants[1])',context),/data-action="addPhoto"/);
assert.equal(grid.classes.has('greenhouse-filled'),true);assert.match(html,/Pothos &lt;speciale&gt;/);
assert.doesNotMatch(html,/Pothos <speciale>/);
assert.equal(grid.classes.has('living-garden'),true);
assert.equal(grid.classes.has('compact-grid'),true);
assert.doesNotMatch(html,/garden-pot-more/);
assert.match(html,/care-due/);assert.match(html,/care-soon/);assert.match(html,/care-ok/);
context.plantGridCols=2;html=render();
assert.deepEqual(ids(html),ordered);
assert.equal(count(html,/class="garden-shelf"/g),5);assert.equal(count(html,/class="greenhouse-lamp"/g),5);
assert.equal(count(html,/--shelf-cols:2/g),4);assert.equal(count(html,/--shelf-cols:1/g),1);
assert.equal(count(html,/garden-pot-more/g),9);
assert.equal(grid.classes.has('compact-grid'),false);
// A search is just a filter: don't alter the list or inject untrusted names.
vm.runInContext('homePlantFilter="cucina";plantGridCols=3',context);
html=render();assert.deepEqual(ids(html),ordered.filter(x=>+x.split('-')[1]%2));
assert.equal(count(html,/class="garden-shelf"/g),2);
assert.equal(elements.homeSearchToggle.classes.has('search-active'),true);
vm.runInContext('homePlantFilter="non trovato"',context);
html=render();assert.match(html,/Nessuna corrispondenza/);assert.equal(count(html,/class="garden-shelf"/g),0);assert.equal(grid.classes.has('greenhouse-filled'),false);
vm.runInContext('homePlantFilter=""',context);
context.orderDraft=fixture.map(p=>p.id).reverse();html=render();
assert.deepEqual(ids(html),context.orderDraft);assert.equal(grid.classes.has('reordering'),true);assert.equal(grid.classes.has('living-garden'),false);
assert.equal(count(html,/data-drag-id=/g),9);assert.match(html,/personal-photo/);assert.doesNotMatch(html,/greenhouse-roof|garden-miniature/);assert.equal(count(html,/data-action="water"/g),0);
assert.equal(elements.plantGridToggle.disabled,true);
context.orderDraft=null;html=render();assert.deepEqual(ids(html),ordered);
for(const n of [0,1,2,3,4,10,14]){
 context.state.plants=Array.from({length:n},(_,i)=>({...fixture[i%9],id:'dynamic-'+i}));
 html=render();
 assert.equal(ids(html).length,n);
 assert.equal(count(html,/class="garden-shelf"/g),Math.ceil(n/3));assert.equal(count(html,/class="greenhouse-lamp"/g),Math.ceil(n/3));assert.equal(grid.classes.has('greenhouse-filled'),n>0);
 if(!n)assert.match(html,/data-home-add="true"/);
}
assert.match(src,/<div class="home-garden-hub">/);assert.doesNotMatch(src,/PlantStickers|editSticker|stickerDialog|plant-sticker|data-sticker-id/);
const css=fs.readFileSync(path.join(__dirname,'../cute-theme.css'),'utf8');
assert.match(css,/grid-template-rows:subgrid/);assert.match(css,/@supports not \(grid-template-rows:subgrid\)/);
assert.match(css,/prefers-reduced-motion:reduce[^\n]*garden-pot/);
const worker=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
assert.doesNotMatch(worker,/miniatures\//,'no invented images cached');
assert.match(css,/greenhouse-filled::before/);
assert.match(css,/greenhouse-lamp/);
assert.doesNotMatch(css,/photo-sticker|stickerDialog|miniature-sway/);
assert.match(css,/garden-miniature\.real-photo\{[^}]*object-fit:contain[^}]*animation:none/);
for(const species of ['Epipremnum aureum','Chamaedorea elegans','Olea europaea (bonsai)','Ulmus parvifolia','Pachira aquatica','Maranta leuconeura','Chamaecyparis lawsoniana','Dracaena marginata','Monstera adansonii','Specie futura']){
 context.sample={id:'sample',name:'Nome personale',species,photo:'data:image/jpeg;base64,random'};
 const markup=vm.runInContext('gardenMiniature(sample)',context);
 assert.match(markup,/src="data:image\/jpeg;base64,random"/,species);
 assert.doesNotMatch(markup,/miniatures\/|portrait-/);
}
for(const file of ['plant-sticker-core.js','plant-stickers.js','plant-sticker-worker.js'])assert.ok(!worker.includes("'"+file+"'"));
console.log('OK: solo foto personali e segnaposto neutri, nessuna illustrazione inventata; serra con 0–14 piante, ordine, 2 colonne, ricerca, riordino, foto e azioni rapide');
