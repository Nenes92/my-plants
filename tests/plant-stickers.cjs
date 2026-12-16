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
// Verify model tensor order and conservative post-processing independently
// of the downloaded ONNX model (which must be tested on a real device).
const mw=320,mh=320,n=mw*mh,pixels=new Uint8ClampedArray(n*4);
pixels.fill(255);pixels[0]=100;pixels[1]=80;pixels[2]=30;
const input=core.modelInput(pixels,mw,mh);
assert.equal(input.length,n*3);assert.ok(Math.abs(input[0]-(100/255-.485)/.229)<1e-6);
assert.ok(Math.abs(input[n]-(80/255-.456)/.224)<1e-6);
assert.ok(Math.abs(input[2*n]-(30/255-.406)/.225)<1e-6);
const saliency=Float32Array.from({length:n},(_,i)=>{
 const x=i%mw,y=Math.floor(i/mw);
 return ((x-160)/65)**2+((y-130)/90)**2<1?.96:y>205&&y<287&&Math.abs(x-160)<53?.94:.02;
});
const good=core.saliencyMask(saliency,mw,mh);
assert.ok(good.accepted);assert.equal(good.mask[0],0);assert.equal(good.mask[130*mw+160],255);
const fragments=saliency.slice();for(let y=10;y<14;y++)for(let x=10;x<14;x++)fragments[y*mw+x]=.94;
assert.equal(core.saliencyMask(fragments,mw,mh).mask[11*mw+11],0);
assert.equal(core.saliencyMask(new Float32Array(n).fill(.55),mw,mh).accepted,false);
const unclear=Float32Array.from({length:n},(_,i)=>(i%mw)/mw);
assert.equal(core.saliencyMask(unclear,mw,mh).accepted,false);
const border=new Float32Array(n).fill(.96);for(let y=100;y<220;y++)for(let x=100;x<220;x++)border[y*mw+x]=.02;
assert.equal(core.saliencyMask(border,mw,mh).accepted,false);
const code=fs.readFileSync(path.join(__dirname,'../plant-sticker-worker.js'),'utf8');
const client=fs.readFileSync(path.join(__dirname,'../plant-stickers.js'),'utf8');
assert.doesNotMatch(client,/\bfetch\(|https?:\/\//);
assert.match(client,/function current\(owner,p\)\{return activeAccount\?\.id===owner/);
assert.match(client,/prefix=owner=>'sticker:'/);
assert.match(client,/row.hash===hash/);
assert.match(client,/deleteInTransaction/);
assert.match(client,/plantReq\('settings','put',record\)/);
console.log('OK: pennello, area connessa e originali intatti; normalizzazione del tensore, alpha saliency e rifiuto delle maschere incerte');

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
 let img=el();hydrate(img,'A',A);await new Promise(r=>setTimeout(r,100));assert.match(img.src,/A001$/);
 const old=el();hydrate(old,'A',A);const next=el();hydrate(next,'B',B);
 await new Promise(r=>setTimeout(r,100));assert.equal(old.src,'','do not apply previous account image');assert.match(next.src,/B001$/);
 const updated={id:'same',photo:'data:image/jpeg;base64,CCCC'};const row=make('B',updated,'B002');records.set(row.id,row);
 img=el();hydrate(img,'B',updated);await new Promise(r=>setTimeout(r,100));assert.match(img.src,/B002$/);
 assert.equal(img.classList.contains('photo-sticker'),true);
 // Old automatically cut drafts must not replace the authentic photograph.
 const auto={id:'auto',photo:photo1};const draft=make('B',auto,'AUTO');draft.manual=false;records.set(draft.id,draft);
 img=el();img.dataset.stickerId='auto';img.src=photo1;
 hydrate(img,'B',auto);await new Promise(r=>setTimeout(r,100));
 assert.equal(img.src,photo1);
 assert.equal(img.classList.contains('photo-sticker'),false);
 assert.match(client,/ensure\(owner,p\)\.then/);
 assert.match(client,/data-sticker-original/);
 const autoNew={id:'new',photo:photo2};const accepted=make('B',autoNew,'CUT');accepted.version=2;accepted.manual=false;records.set(accepted.id,accepted);
 img=el();img.dataset.stickerId='new';img.src=photo2;hydrate(img,'B',autoNew);
 await new Promise(r=>setTimeout(r,100));assert.match(img.src,/CUT$/);
 const rejectNew={id:'reject',photo:photo2};const rejected=make('B',rejectNew,'');rejected.version=2;rejected.manual=false;rejected.sticker='';records.set(rejected.id,rejected);
 img=el();img.dataset.stickerId='reject';img.src=photo2;hydrate(img,'B',rejectNew);
 await new Promise(r=>setTimeout(r,100));assert.equal(img.src,photo2);assert.equal(img.classList.contains('photo-sticker'),false);
 console.log('OK: cache sticker distinta per account e impronta foto, sostituzione foto, nessuna applicazione di risultati obsoleti; bozze automatiche ignorate');
})().catch(err=>{console.error(err);process.exitCode=1});

(async()=>{
 const messages=[],calls=[],hash='309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8';
 const fakeSession={inputNames:['source'],outputNames:['saliency'],run:async feeds=>{assert.equal(feeds.source.data.length,n*3);assert.deepEqual([...feeds.source.dims],[1,3,320,320]);return {saliency:{data:saliency,dispose(){}}}}};
 const ort={env:{wasm:{}},Tensor:class {constructor(type,data,dims){this.data=data;this.dims=dims}dispose(){}},InferenceSession:{create:async weights=>{assert.equal(weights.byteLength,4574861);return fakeSession}}};
 const ctx=vm.createContext({PlantStickerCore:core,self:{ort,location:{href:'https://example.test/plant-sticker-worker.js'},postMessage:m=>messages.push(m)},
  importScripts:src=>calls.push(src),caches:{open:async()=>({match:async()=>null,put:async()=>{}})},
  crypto:{subtle:{digest:async()=>Uint8Array.from(Buffer.from(hash,'hex'))}},URL,Response,
  Uint8Array,fetch:async(url,options)=>{calls.push(url);assert.equal(options.credentials,'omit');assert.equal(options.body,undefined);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4574861)}}});
 vm.runInContext(code,ctx);
 await ctx.self.onmessage({data:{id:5,rgba:pixels,w:320,h:320}});
 assert.equal(messages[0].id,5);assert.equal(messages[0].accepted,true);assert.deepEqual(messages[0].mask,good.mask);
 assert.ok(calls.some(x=>x.endsWith('ort.wasm.min.js')));assert.ok(calls.some(x=>x.endsWith('u2netp.onnx')));
 assert.equal(ort.env.wasm.numThreads,1);
 await ctx.self.onmessage({data:{id:6,rgba,w,h}});
 assert.ok(messages[1].error);
 console.log('OK: contratto worker ONNX simulato, output alpha, GET di soli asset pubblici, rifiuto input non valido (inferenza reale da provare)');
})().catch(err=>{console.error(err);process.exitCode=1});
