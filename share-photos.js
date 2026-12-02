/* Photo Share Target: inbox pattern adapted from Amara, scoped to Piante. */
const PLANT_SHARE_DB='myplants-share-inbox-v1';
let plantPendingShare=null,plantShareBusy=false,plantShareReading=false,plantSharePreviews=[],plantShareDeferred='';
function plantShareRequest(method,...args){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open(PLANT_SHARE_DB,1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('shares'))r.result.createObjectStore('shares',{keyPath:'id'})};
  r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result;try{
   const tx=db.transaction('shares',method==='get'?'readonly':'readwrite'),os=tx.objectStore('shares');let value,problem;
   if(method==='claim'){const q=os.get(args[0]);q.onsuccess=()=>{try{const row=q.result;if(!row)throw Error('Condivisione non più disponibile.');if(row.owner&&row.owner!==args[1])throw Error('La condivisione appartiene a un altro profilo.');value={...row,owner:args[1]};os.put(value)}catch(e){problem=e;tx.abort()}}}
   else{const q=os[method](...args);q.onsuccess=()=>{value=q.result}}
   tx.oncomplete=()=>{db.close();resolve(value)};tx.onerror=tx.onabort=()=>{db.close();reject(problem||tx.error||Error('Archivio temporaneo non disponibile.'))};
  }catch(e){db.close();reject(e)}};
 });
}
const validPlantShareId=id=>typeof id==='string'&&/^[-a-f0-9]{20,80}$/i.test(id);
function shareQueue(owner){try{const q=JSON.parse(localStorage.getItem('myplants-share-queue-'+owner)||'[]');return Array.isArray(q)?q.filter(validPlantShareId):[]}catch(e){return []}}
function rememberPlantShare(owner,id,remove=false){try{const q=shareQueue(owner).filter(x=>x!==id);if(!remove)q.unshift(id);if(q.length)localStorage.setItem('myplants-share-queue-'+owner,JSON.stringify(q));else localStorage.removeItem('myplants-share-queue-'+owner)}catch(e){}}
function forgetPlantShareURL(id){const u=new URL(location.href);if(id===undefined||u.searchParams.get('shared')===id){u.searchParams.delete('shared');u.searchParams.delete('shareError');history.replaceState(null,'',u.href)}}
function paintPlantShareBanner(){const el=$('plantShareBanner');if(!el)return;const p=plantPendingShare,visible=!!(p&&activeAccount?.id===p.owner);el.hidden=!visible;if(!visible){el.replaceChildren();return}el.innerHTML='<b>📸 '+p.files.length+' '+(p.files.length===1?'foto ricevuta':'foto ricevute')+'</b><p>Scegli a quale pianta associarle.</p><div class="flex wrap"><button type="button" id="plantShareOpen">Apri foto ricevute</button><button type="button" class="ghost" id="plantShareDiscard">Scarta</button></div>';$('plantShareOpen').onclick=()=>openPlantShare();$('plantShareDiscard').onclick=()=>discardPlantShare()}
function releasePlantSharePreviews(){for(const url of plantSharePreviews)URL.revokeObjectURL(url);plantSharePreviews=[]}
function sharedEventId(id,index){return 'shared-'+id+'-'+index}
function appendPlantShare(g,plantId,batchId,images,date){if(!g.plants.some(p=>p.id===plantId))throw Error('La pianta selezionata non è più presente.');const existing=g.events.filter(e=>e.id.startsWith('shared-'+batchId+'-'));if(existing.some(e=>e.plantId!==plantId))throw Error('Queste foto sono già state associate a un’altra pianta.');let n=0;images.forEach((photo,i)=>{const id=sharedEventId(batchId,i);if(!g.events.some(e=>e.id===id)){g.events.push({id,plantId,type:'photo',date,amount:null,moisture:'',notes:'Foto importata tramite condivisione',photo});n++}});return n}
async function finishPlantShare(p){await plantShareRequest('delete',p.id);rememberPlantShare(p.owner,p.id,true);forgetPlantShareURL(p.id);if(plantPendingShare?.id===p.id){plantPendingShare=null;plantShareDeferred='';paintPlantShareBanner()}}
async function discardPlantShare(){const p=plantPendingShare;if(!p||plantShareBusy||activeAccount?.id!==p.owner||!confirm('Scartare le foto ricevute ma non ancora importate? Le immagini originali in Google Foto non saranno eliminate.'))return;try{const row=await plantShareRequest('get',p.id);if(row?.owner&&row.owner!==p.owner)throw Error('Questa condivisione appartiene a un altro profilo.');await finishPlantShare(p);if($('plantShareDialog').open)$('plantShareDialog').close();toast('Condivisione scartata.');void handlePlantShare()}catch(e){toast(e.message)}}
function openPlantShare(){
 const p=plantPendingShare,d=$('plantShareDialog');if(!p||plantShareBusy||activeAccount?.id!==p.owner||d.open)return;
 releasePlantSharePreviews();const plants=state.plants;
 d.innerHTML='<button class="ghost close" data-close="plantShareDialog" aria-label="Chiudi">✕</button><h2>📸 Foto ricevute</h2><p class="muted">Profilo attivo: '+esc(activeAccount.email)+'</p><p>'+p.files.length+' '+(p.files.length===1?'immagine ricevuta':'immagini ricevute')+'. Scegli la pianta a cui vuoi associarle.</p><div id="plantSharePreview" class="plant-share-preview"></div>'+(p.files.length>12?'<p class="muted">Anteprima delle prime 12 immagini.</p>':'')+(plants.length?'<form id="plantShareForm"><label>Pianta<select id="plantSharePlant" required><option value="">Scegli una pianta</option>'+plants.map(v=>'<option value="'+esc(v.id)+'">'+esc(v.name)+(v.location?' · '+esc(v.location):'')+'</option>').join('')+'</select></label><label>Data da registrare<input type="date" id="plantShareDate" max="'+today()+'" value="'+today()+'" required></label><p class="muted">La data proposta è quella di importazione: puoi modificarla se le foto sono state scattate prima.</p><p class="notice">Le foto saranno aggiunte al diario e allo storico. La foto principale non cambierà. I file originali resteranno nella tua galleria.</p><p id="plantShareStatus" role="status" aria-live="polite"></p><button id="plantShareSave" type="submit">Importa '+p.files.length+' foto</button></form>':'<p class="notice">Non hai ancora piante. Aggiungine una e poi riapri le foto ricevute.</p><button type="button" id="plantShareAdd">＋ Aggiungi pianta</button>')+'<div class="flex wrap plant-share-actions"><button type="button" class="secondary" id="plantShareLater">Più tardi</button><button type="button" class="ghost" id="plantShareDrop">Scarta</button></div>';
 for(const f of p.files.slice(0,12)){const url=URL.createObjectURL(f);plantSharePreviews.push(url);const img=document.createElement('img');img.src=url;img.alt='Foto ricevuta';$('plantSharePreview').append(img)}
 const form=$('plantShareForm');if(form)form.onsubmit=async e=>{e.preventDefault();if(plantShareBusy||activeAccount?.id!==p.owner||plantPendingShare!==p)return;const plantId=$('plantSharePlant').value,date=$('plantShareDate').value,plant=state.plants.find(v=>v.id===plantId),status=$('plantShareStatus'),save=$('plantShareSave');if(!plant||!date||date>today()){status.textContent='Scegli una pianta e una data valida.';return}if(!confirm('Importare '+p.files.length+' foto nel diario di '+plant.name+'?'))return;
  plantShareBusy=true;save.disabled=true;$('plantShareLater').disabled=true;$('plantShareDrop').disabled=true;
  try{
   const images=[];for(let i=0;i<p.files.length;i++){status.textContent='Preparazione foto '+(i+1)+' di '+p.files.length+'…';images.push(await compress(p.files[i]));if(activeAccount?.id!==p.owner||!d.open||plantPendingShare!==p)throw Error('Importazione interrotta. Le foto ricevute sono ancora disponibili.')}
   await plantShareRequest('claim',p.id,p.owner);
   if(activeAccount?.id!==p.owner||!d.open||plantPendingShare!==p)throw Error('Importazione interrotta.');
   let count=0;status.textContent='Salvataggio nel diario…';await archiveUpdate(g=>{count=appendPlantShare(g,plantId,p.id,images,date)});
   // The garden is committed before the temporary files are removed.
   try{await finishPlantShare(p)}catch(cleanup){rememberPlantShare(p.owner,p.id,true);forgetPlantShareURL(p.id);plantPendingShare=null;paintPlantShareBanner()}
   if(d.open)d.close();toast(count?count+' foto salvate nel diario di '+plant.name+'.':'Foto già importate.');
   if($('detail').open&&detailId===plantId)openDetail(plantId);
  }catch(err){if(d.open)status.textContent=(err.message||'Importazione non riuscita.')+' Riprova: nessuna foto originale è stata eliminata.';else toast(err.message||'Importazione interrotta.')}
  finally{plantShareBusy=false;if(d.open){save.disabled=false;$('plantShareLater').disabled=false;$('plantShareDrop').disabled=false}void handlePlantShare()}
 };
 $('plantShareLater').onclick=()=>{plantShareDeferred=p.id;d.close()};$('plantShareDrop').onclick=discardPlantShare;
 if($('plantShareAdd'))$('plantShareAdd').onclick=()=>{plantShareDeferred=p.id;d.close();openEditor()};
 d.addEventListener('close',()=>{releasePlantSharePreviews();if(plantPendingShare===p)plantShareDeferred=p.id},{once:true});
 showAppModal(d);
}
async function handlePlantShare(){
 if(!activeAccount||!activeAccount.onboarded||plantShareReading||plantShareBusy)return;
 const owner=activeAccount.id,q=new URLSearchParams(location.search);
 if(q.has('shareError')){forgetPlantShareURL();toast('Nessuna foto ricevuta. Riprova dalla galleria o usa Scegli foto.')}
 const incoming=q.get('shared'),id=validPlantShareId(incoming)?incoming:shareQueue(owner)[0];
 if(!id)return;
 if(plantPendingShare?.id===id&&plantPendingShare.owner===owner){paintPlantShareBanner();return}
 plantShareReading=true;
 try{
  const row=await plantShareRequest('get',id);if(activeAccount?.id!==owner)return;
  if(!row||row.owner&&row.owner!==owner){rememberPlantShare(owner,id,true);forgetPlantShareURL(id);toast('Condivisione non disponibile per questo profilo.');return}
  const files=(row.files||[]).filter(f=>f instanceof Blob&&f.size&&/^image\//.test(f.type));
  if(!files.length){await plantShareRequest('delete',id);rememberPlantShare(owner,id,true);forgetPlantShareURL(id);toast('Nessuna foto valida ricevuta.');return}
  if(files.every((_,i)=>state.events.some(e=>e.id===sharedEventId(id,i)))){await finishPlantShare({id,owner});return}
  rememberPlantShare(owner,id);plantPendingShare={id,owner,files};paintPlantShareBanner();
  if(plantShareDeferred!==id&&!topModal()){changeTab('home');openPlantShare()}
 }catch(e){toast('Impossibile leggere le foto ricevute. Riprova.')}
 finally{plantShareReading=false}
}
function bindPlantShare(){
 window.addEventListener('pageshow',()=>void handlePlantShare());window.addEventListener('focus',()=>void handlePlantShare());document.addEventListener('visibilitychange',()=>{if(!document.hidden)void handlePlantShare()});
}
