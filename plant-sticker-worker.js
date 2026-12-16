/* Off-main-thread segmentation of pixels already stored on this device. */
importScripts('plant-sticker-core.js');
self.onmessage=({data})=>{
 try{
  const {id,rgba,w,h}=data,mask=PlantStickerCore.segment(rgba,w,h);
  self.postMessage({id,mask},[mask.buffer]);
 }catch(error){self.postMessage({id:data.id,error:error.message||'Ritaglio non riuscito'})}
};
