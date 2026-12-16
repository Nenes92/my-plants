/* Deterministic segmentation: synthetic foreground, pot, leaf holes, background,
 * original pixels preserved, transparent input preserved; worker route and metadata.
 * No private image data or real Android/browser behavior tested.
 */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const core=require('../plant-sticker-core.js');
const w=120,h=144,rgba=new Uint8ClampedArray(w*h*4),truth=new Uint8Array(w*h);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=y*w+x,leaf=((x-60)/33)**2+((y-53)/37)**2<1&&((x-55)/6)**2+((y-49)/10)**2>1;
 const stem=x>=58&&x<=62&&y>65&&y<103, pot=y>92&&y<130&&Math.abs(x-60)<25-(y-92)*.18;
 truth[i]=leaf||pot||stem?255:0;
 const bg=y>125?[151,119,95]:x<13?[169,152,132]:[214,206,194];
 rgba.set([...(leaf||stem?[49,115,41]:pot?[166,84,54]:bg),255],i*4);
}
const before=rgba.slice(),mask=core.segment(rgba,w,h);
assert.deepEqual(rgba,before);
let inter=0,union=0;for(let i=0;i<mask.length;i++){if(mask[i]&&truth[i])inter++;if(mask[i]||truth[i])union++}
assert.ok(inter/union>.85,'cutout IoU '+inter/union);assert.equal(mask[49*w+55],0,'hole in leaf');
assert.ok(core.coverage(mask)>.15&&core.coverage(mask)<.7);
assert.ok(core.bounds(mask,w,h).h>90);
const alpha=rgba.slice();for(let i=0;i<truth.length;i++)alpha[i*4+3]=truth[i];
assert.deepEqual(core.segment(alpha,w,h),truth);
const edited=mask.slice();core.brush(edited,w,h,55,49,60,55,4,255);assert.equal(edited[49*w+55],255);
core.brush(edited,w,h,55,49,60,55,4,0);assert.equal(edited[49*w+55],0);
const region=new Uint8Array(w*h).fill(255);core.eraseRegion(region,rgba,w,h,0,0);
assert.equal(region[0],0);assert.equal(region[53*w+70],255);
const code=fs.readFileSync(path.join(__dirname,'../plant-sticker-worker.js'),'utf8'),messages=[];
const context=vm.createContext({importScripts:()=>{},PlantStickerCore:core,self:{postMessage:m=>messages.push(m)}});
vm.runInContext(code,context);context.self.onmessage({data:{id:5,rgba,w,h}});
assert.equal(messages[0].id,5);assert.deepEqual(messages[0].mask,mask);
const client=fs.readFileSync(path.join(__dirname,'../plant-stickers.js'),'utf8');
assert.doesNotMatch(client,/\bfetch\(|https?:\/\//);
assert.match(client,/function current\(owner,p\)\{return activeAccount\?\.id===owner/);
assert.match(client,/prefix=owner=>'sticker:'/);
assert.match(client,/row.hash===hash/);
assert.match(client,/deleteInTransaction/);
assert.match(client,/plantReq\('settings','put',record\)/);
console.log('OK: cutout locale, foglia forata, vaso, fondo, trasparenza, pennello, area connessa, sorgente intatta, worker ('+Math.round(100*inter/union)+'% IoU su foto sintetica)');

// Exercise cache/profile identity and asynchronous UI application, using
// in-memory stand-ins for IndexedDB and already-rendered photo stickers.
(async()=>{
 const {webcrypto,createHash}=require('node:crypto'),{TextEncoder}=require('node:util');
 const hash=x=>createHash('sha256').update(x).digest('hex');
 const records=new Map(),photo1='data:image/jpeg;base64,AAAA',photo2='data:image/jpeg;base64,BBBB';
 const A={id:'same',photo:photo1},B={id:'same',photo:photo2};
 const make=(owner,p,tag)=>({id:'sticker:'+owner+':'+p.id,version:1,w:2,h:2,mask:new Uint8Array([0,255,255,0]),hash:hash(p.photo),sticker:'data:image/webp;base64,'+tag,manual:true});
 for(const r of [make('A',A,'A001'),make('B',B,'B001')])records.set(r.id,r);
 const context=vm.createContext({activeAccount:{id:'A'},state:{plants:[A]},crypto:webcrypto,TextEncoder,Uint8Array,
   plantReq:async(method,op,key)=>{assert.equal(method,'settings');assert.equal(op,'get');return records.get(key)},setTimeout,clearTimeout});
 vm.runInContext(client,context);
 const el=()=>{const set=new Set(['sticker-pending']);return {dataset:{stickerId:'same'},isConnected:true,src:'',classList:{add:x=>set.add(x),remove:x=>set.delete(x),contains:x=>set.has(x)}}};
 const mount=img=>({querySelectorAll:()=>[img]});
 const hydrate=(img,owner,p)=>{context.imgRoot=mount(img);context.activeAccount={id:owner};context.state={plants:[p]};vm.runInContext('PlantStickers.hydrate(imgRoot,state.plants,activeAccount.id)',context)};
 let img=el();hydrate(img,'A',A);await new Promise(r=>setTimeout(r,25));assert.match(img.src,/A001$/);
 const old=el();hydrate(old,'A',A);const next=el();hydrate(next,'B',B);
 await new Promise(r=>setTimeout(r,25));assert.equal(old.src,'','do not apply previous account image');assert.match(next.src,/B001$/);
 const updated={id:'same',photo:'data:image/jpeg;base64,CCCC'};const row=make('B',updated,'B002');records.set(row.id,row);
 img=el();hydrate(img,'B',updated);await new Promise(r=>setTimeout(r,25));assert.match(img.src,/B002$/);
 assert.equal(img.classList.contains('photo-sticker'),true);
 // Old automatically cut drafts must not replace the quality illustrated portrait.
 const auto={id:'auto',photo:photo1};const draft=make('B',auto,'AUTO');draft.manual=false;records.set(draft.id,draft);
 img=el();img.dataset.stickerId='auto';img.src='miniatures/portrait-pothos.webp';
 hydrate(img,'B',auto);await new Promise(r=>setTimeout(r,25));
 assert.equal(img.src,'miniatures/portrait-pothos.webp');
 assert.equal(img.classList.contains('photo-sticker'),false);
 assert.match(client,/manualOnly\(owner,p\)\.then/);
 assert.match(client,/data-sticker-illustration/);
 console.log('OK: cache sticker distinta per account e impronta foto, sostituzione foto, nessuna applicazione di risultati obsoleti; bozze automatiche ignorate');
})().catch(err=>{console.error(err);process.exitCode=1});
