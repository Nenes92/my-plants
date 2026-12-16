/* U2-NetP salient-object segmentation, local inference. Downloads only
 * versioned public model/runtime files; private pixel data stays in this worker.
 * U2-Net: Qin et al., Pattern Recognition 106 (2020), Apache-2.0 weights.
 * ONNX Runtime Web by Microsoft, MIT. See PROJECT.md for sources.
 */
importScripts('plant-sticker-core.js');
const RUNTIME='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
const MODEL_HASH='309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8';
const MODEL_SIZE=4574861;
const MODEL_URLS=[
 'https://huggingface.co/edgetools/u2netp/resolve/main/u2netp.onnx',
 'https://huggingface.co/nfa04/u2netp-onnx/resolve/main/u2netp.onnx'
];
const MODEL_CACHE='plant-sticker-engine-u2netp-v1';
let sessionPromise;
async function verified(bytes){
 if(bytes.byteLength!==MODEL_SIZE)return false;
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')===MODEL_HASH;
}
async function loadWeights(){
 let cache=null;try{cache=await caches.open(MODEL_CACHE)}catch(e){}
 const storageKey=new URL('u2netp-'+MODEL_HASH+'.onnx',self.location.href).href;
 try{
  const cached=await cache?.match(storageKey);
  if(cached){const bytes=await cached.arrayBuffer();if(await verified(bytes))return bytes;await cache.delete(storageKey)}
 }catch(e){}
 for(const url of MODEL_URLS)try{
  const response=await fetch(url,{credentials:'omit',cache:'force-cache',referrerPolicy:'no-referrer'});
  if(!response.ok)continue;
  const bytes=await response.arrayBuffer();
  if(!await verified(bytes))continue;
  try{await cache?.put(storageKey,new Response(bytes,{headers:{'Content-Type':'application/octet-stream'}}))}catch(e){}
  return bytes;
 }catch(e){}
 throw Error('Modello di scontorno non disponibile');
}
function session(){
 if(!sessionPromise)sessionPromise=(async()=>{
  // The pinned WASM-only build is loaded in the worker, not the application UI.
  importScripts(RUNTIME+'ort.wasm.min.js');
  const rt=self.ort;if(!rt?.InferenceSession)throw Error('Motore di scontorno non disponibile');
  rt.env.wasm.numThreads=1;rt.env.wasm.proxy=false;rt.env.wasm.wasmPaths=RUNTIME;rt.env.wasm.initTimeout=30000;
  const weights=await loadWeights();
  return rt.InferenceSession.create(new Uint8Array(weights),{executionProviders:['wasm'],graphOptimizationLevel:'all'});
 })();
 return sessionPromise;
}
self.onmessage=async({data})=>{
 try{
  const {id,rgba,w,h}=data;if(w!==320||h!==320||rgba.length!==w*h*4)throw Error('Immagine modello non valida');
  const model=await session(),rt=self.ort;
  const tensor=new rt.Tensor('float32',PlantStickerCore.modelInput(rgba,w,h),[1,3,h,w]);
  const outputs=await model.run({[model.inputNames[0]]:tensor});
  try{
   const first=outputs[model.outputNames[0]];
   if(!first||first.data.length!==w*h)throw Error('Risultato non valido');
   const result=PlantStickerCore.saliencyMask(first.data,w,h);
   self.postMessage({id,mask:result.mask,accepted:result.accepted,reason:result.reason},[result.mask.buffer]);
  }finally{
   tensor.dispose?.();for(const t of Object.values(outputs))t.dispose?.();
  }
 }catch(error){self.postMessage({id:data.id,error:error.message||'Ritaglio non disponibile'})}
};
