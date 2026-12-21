/* My Home cloud sync: local-first, record-level three-way reconciliation. */
(function(){
'use strict';
const KEY='my-home:firebase-web-key';
const sdk='https://www.gstatic.com/firebasejs/11.10.0/';
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const clean=(v)=>{if(v===null||typeof v==='boolean'||typeof v==='number')return v;if(typeof v==='string')return /^(data:|blob:)/i.test(v)?undefined:v;if(Array.isArray(v))return v.map(clean).filter(x=>x!==undefined);if(!v||Object.getPrototypeOf(v)!==Object.prototype)return undefined;return Object.fromEntries(Object.entries(v).filter(([k])=>! /^(photo|photos|undatedPhotos|media|blob|video|image|apiKey|password|hash|salt|lastBackupAt)$/i.test(k)).map(([k,x])=>[k,clean(x)]).filter(([,x])=>x!==undefined))};
const photoCache=new Map();
async function imageRecord(input){
 if(!input)return null;
 let blob=typeof input==='string'?await (await fetch(input)).blob():input;
 if(!(blob instanceof Blob)||!/^image\//.test(blob.type))throw Error('Foto non valida');
 const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
 const originalHash=await hash(blob);
 if(photoCache.has(originalHash))return photoCache.get(originalHash);
 if(blob.size>150*1024||!/^image\/(jpeg|png|webp)$/.test(blob.type)){
  const url=URL.createObjectURL(blob),img=new Image();try{await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url});
   const canvas=document.createElement('canvas'),scale=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const x=canvas.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,canvas.width,canvas.height);x.drawImage(img,0,0,canvas.width,canvas.height);
   for(const q of [.7,.5,.35,.2]){blob=await new Promise(res=>canvas.toBlob(res,'image/jpeg',q));if(blob&&blob.size<=150*1024)break;}
  }finally{URL.revokeObjectURL(url)}
 }
 if(!blob||blob.size>150*1024)throw Error('Foto troppo grande per la sincronizzazione');
 const payload=await new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(blob)});
 const value={photoFingerprint:await hash(blob),payload};if(photoCache.size>=150)photoCache.delete(photoCache.keys().next().value);photoCache.set(originalHash,value);return value
}
async function decodeImage(record){if(!record||typeof record.payload!=='string'||record.payload.length>210000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(record.payload))throw Error('Foto cloud non valida');const blob=await(await fetch(record.payload)).blob(),check=await imageRecord(blob);if(check.photoFingerprint!==record.photoFingerprint)throw Error('Foto cloud danneggiata');return blob}
const same=(a,b)=>a?.photoFingerprint&&b?.photoFingerprint?a.photoFingerprint===b.photoFingerprint&&canonical(a.meta??null)===canonical(b.meta??null):canonical(a??null)===canonical(b??null);
function merge(base,local,remote){if(same(local,remote))return {value:local};if(same(local,base))return {value:remote};if(same(remote,base))return {value:local};return {conflict:true}}
function preserve(old,next){if(!old||!next||typeof old!=='object'||typeof next!=='object')return next;const result={...next};for(const [k,v] of Object.entries(old)){if(clean({[k]:v})[k]===undefined)result[k]=v;else if(v&&typeof v==='object'&&!Array.isArray(v)&&result[k]&&typeof result[k]==='object')result[k]=preserve(v,result[k]);}return result}
function share(blob,name){const file=new File([blob],name,{type:'application/json'});if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file],title:name}).catch(e=>{if(e.name!=='AbortError')throw e});const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)}
function setup(adapter){
 // Hidden My Home previews reconcile essential records only, then report completion.
 const summaryOnly=(()=>{try{const ref=new URL(document.referrer);return window.parent!==window&&new URLSearchParams(location.search).get('myhome-summary')==='1'&&ref.origin===location.origin&&/^\/my-home(?:\/|$)/.test(ref.pathname)}catch{return false}})();
 const reminderRecord='settings:reminder-connection';
 const summaryRecord=id=>(!adapter.calendarReady||id!==reminderRecord)&&(!summaryOnly||! /^(photo|video):/.test(id)&&id!=='settings:theme');
 const summaryReady=quality=>{if(summaryOnly&&adapter.owner())try{adapter.summaryReady?.(quality)}catch{}};

 let api,auth,fs,user,unsub,busy=false,dirty=true,remote=null,owner='',status='Non collegato',last='',connected=false,resuming=false;let retryAt=0,attempted=false,connectionEpoch=0;
 const enabled=()=>localStorage.getItem('my-home:sync:'+adapter.name+':'+adapter.owner())==='yes';
 const pref=()=> 'my-home:sync:'+adapter.name+':'+adapter.owner();
 const baselineKey=()=>pref()+':'+user.uid+':baseline';
 let backupSizeBusy=false,backupSizeLast=0,backupSizeOwner='',backupSizeText='';
 function paintBackupSize(){const els=[...document.querySelectorAll('[data-cloud-backup-size]')].filter(x=>x.getClientRects().length);const who=adapter.owner();if(!els.length||!who||!adapter.backupSize)return;if(backupSizeOwner!==who){backupSizeOwner=who;backupSizeLast=0;backupSizeText='';}els.forEach(x=>x.textContent=backupSizeText||'💾 Calcolo peso backup…');if(backupSizeBusy||Date.now()-backupSizeLast<10000)return;backupSizeBusy=true;backupSizeLast=Date.now();Promise.resolve().then(()=>adapter.backupSize()).then(n=>{if(adapter.owner()!==who)return;backupSizeText='💾 Backup: '+(n>=1000000?(n/1000000).toLocaleString('it-IT',{maximumFractionDigits:1})+' MB':Math.ceil(n/1000)+' KB');document.querySelectorAll('[data-cloud-backup-size]').forEach(x=>x.textContent=backupSizeText)}).catch(()=>{if(adapter.owner()===who)backupSizeText='💾 Peso backup non disponibile'}).finally(()=>backupSizeBusy=false);}
 const paint=()=>{document.querySelectorAll('[data-cloud-status]').forEach(x=>x.textContent=status+(last?' · Ultima sincronizzazione: '+new Date(last).toLocaleString('it-IT'):''));document.querySelectorAll('[data-cloud-connect]').forEach(x=>x.hidden=connected);document.querySelectorAll('[data-cloud-now],[data-cloud-off]').forEach(x=>x.hidden=!connected);document.querySelectorAll('[data-cloud-local-only]').forEach(x=>x.hidden=connected||!!adapter.owner()&&enabled());document.querySelectorAll('[data-cloud-account]').forEach(x=>{x.hidden=!connected;x.textContent=connected?'Account collegato: '+(user?.email||'Google'):''})};
 const say=s=>{status=s;paint()};
 async function init(){if(api)return;const key=localStorage.getItem(KEY);if(!key)throw Error('Apri Connessione cloud in My Home e inserisci la chiave pubblica.');const [app,a,f]=await Promise.all(['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(x=>import(sdk+x)));const fb=app.getApps().find(x=>x.name==='my-home-sync')||app.initializeApp({apiKey:key,authDomain:'my-home-bfc89.firebaseapp.com',projectId:'my-home-bfc89',appId:'1:239601783764:web:b725f94eb1a33ecdffbc41'},'my-home-sync');auth=a.getAuth(fb);await auth.authStateReady();fs=f.getFirestore(fb);api={...a,...f}}
 function stop(){connectionEpoch++;unsub?.();unsub=null;connected=false;remote=null;owner='';retryAt=0;attempted=false;last='';paint()}
 async function start(u){if(!u||!adapter.owner())throw Error('Accedi prima al profilo locale.');if(u.email?.toLowerCase()!==adapter.email()?.toLowerCase())throw Error('Usa lo stesso indirizzo Google del profilo locale.');stop();user=u;owner=adapter.owner();connected=true;const collection=api.collection(fs,'users',u.uid,adapter.name+'-records');unsub=api.onSnapshot(collection,{includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;remote=new Map(snap.docs.map(d=>[d.id,d.data().value??null]));dirty=true;void sync()},e=>say('Cloud non disponibile: '+e.message));say('Connessione in corso…')}
 async function sync(){
  if(busy||!connected||!remote||owner!==adapter.owner()||auth.currentUser?.uid!==user.uid||!navigator.onLine||Date.now()<retryAt)return;
  busy=true;dirty=false;
  const epoch=connectionEpoch,uid=user.uid,localOwner=owner;
  const current=()=>epoch===connectionEpoch&&connected&&owner===localOwner&&owner===adapter.owner()&&auth.currentUser?.uid===uid;
  try{
   const local=await adapter.read(summaryOnly);if(!current())return;
   const bk=baselineKey(),base=JSON.parse(localStorage.getItem(bk)||'{}'),next={...base};
   let conflicts=0,pending=0,changed=false,processed=0,calendarBlocked=false;
   const calendarSource=id=>/^(plants|events):/.test(id);
   const pendingKinds=new Map(),pendingCauses=new Set();
   function wait(id,cause){pending++;if(calendarSource(id))calendarBlocked=true;const kind=id.startsWith('photo:')?'foto':id.startsWith('events:')?'eventi':id.startsWith('plants:')?'piante':'impostazioni';pendingKinds.set(kind,(pendingKinds.get(kind)||0)+1);if(cause)pendingCauses.add(cause)}
   function errorCause(e){const c=String(e?.code||'');if(c.includes('resource-exhausted'))return 'limite cloud';if(c.includes('permission-denied'))return 'permessi cloud';if(c.includes('unavailable')||c.includes('deadline-exceeded'))return 'rete';return 'verifica dati'}
   // A newly linked device must create the parent plants before importing events/photos.
   const phase=id=>id.startsWith('settings:')?0:id.startsWith('plants:')?1:id.startsWith('events:')?2:id.startsWith('photo:')?3:4;
   const ids=[...new Set([...Object.keys(local),...remote.keys(),...Object.keys(base)])].filter(summaryRecord).sort((a,b)=>phase(a)-phase(b));
   const initialPass=!attempted;
   for(const id of ids){
    if(++processed%10===0&&initialPass)say('Sincronizzazione in corso · '+processed+' / '+ids.length);
    if(!current())break;
    const l=local[id]??null,r=remote.get(id)??null,b=base[id]??null;
    let m;
    if(!Object.hasOwn(base,id)){
     m=l!==null&&r!==null&&!same(l,r)?((id==='settings:profile'||id==='settings:theme')&&!Object.keys(local).some(k=>/^(events|plans|plants):/.test(k))?{value:r}:{conflict:true}):{value:l??r};
    }else m=merge(b,l,r);
    if(m.conflict){conflicts++;if(calendarSource(id))calendarBlocked=true;continue}
    const v=m.value??null;
    if(id==='settings:profile'&&v===null){conflicts++;continue}
    if(!same(l,v)){
     try{
      const ref=api.doc(fs,'users',user.uid,adapter.name+'-records',id),check=await api.getDocFromServer(ref);
      if(!current())break;
      if(!same(check.exists()?check.data().value:null,r)){wait(id,'dati aggiornati');continue}
      if(!await adapter.apply(id,l,v)){wait(id,'verifica dati locali');continue}
      if(!current())break;
     }catch(e){wait(id,errorCause(e));continue}
    }
    if(!same(r,v)){
     const ref=api.doc(fs,'users',user.uid,adapter.name+'-records',id);
     try{
      if(!current())break;
      await api.runTransaction(fs,async tx=>{const snap=await tx.get(ref);if(!same(snap.exists()?snap.data().value:null,r))throw Error('CONFLICT');tx.set(ref,{value:v})});
      if(!current())break;
      if(remote&&same(remote.get(id),r))remote.set(id,v);
     }catch(e){wait(id,errorCause(e));continue}
    }
    if(!Object.hasOwn(base,id)||!same(b,v)){
     changed=true;next[id]=v?.photoFingerprint?{photoFingerprint:v.photoFingerprint,...(v.meta?{meta:v.meta}:{})}:v;
     localStorage.setItem(bk,JSON.stringify(next));
    }
   }
   if(!current())return;
   attempted=true;
   if(!conflicts&&!pending){retryAt=0;if(!last||changed)last=new Date().toISOString();say('✓ Dati sincronizzati');if(!dirty)summaryReady('cloud')}
   if(!dirty&&!calendarBlocked&&adapter.calendarReady){
    const gardenFrom=map=>({plants:[...map].filter(([k,v])=>k.startsWith('plants:')&&v).map(([,v])=>v).sort((a,b)=>a.id.localeCompare(b.id)),events:[...map].filter(([k,v])=>k.startsWith('events:')&&v).map(([,v])=>v).sort((a,b)=>a.id.localeCompare(b.id))});
    const garden=gardenFrom(remote),config=remote.get(reminderRecord)||null,collection=api.collection(fs,'users',uid,adapter.name+'-records');
    const verify=async()=>{if(!current())return false;const snap=await api.getDocsFromServer(collection);return current()&&!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites&&same(garden,gardenFrom(new Map(snap.docs.map(d=>[d.id,d.data().value??null]))))};
    const createConfig=async value=>{if(!current())throw Error('Profilo cambiato.');const ref=api.doc(fs,'users',uid,adapter.name+'-records',reminderRecord);await api.runTransaction(fs,async tx=>{const snap=await tx.get(ref);if(!current())throw Error('Profilo cambiato.');if(!snap.exists()||!snap.data().value)tx.set(ref,{value})})};
    void Promise.resolve(adapter.calendarReady({uid,garden,config,current,verify,createConfig})).catch(()=>{});
   }
   if(conflicts||pending){
    retryAt=Date.now()+10000;
    const detail=[...pendingKinds].map(([kind,n])=>n+' '+kind).join(', ');
    const reason=[...pendingCauses].join(', ');
    const warning=conflicts?'⚠️ '+conflicts+' conflitti: dati conservati, nessuna sovrascrittura':'';
    const waiting=pending?pending+' in attesa ('+detail+')'+(reason?' · '+reason:'')+' · riprovo automaticamente':'';
    say([warning,waiting].filter(Boolean).join(' · '));
   }
  }catch(e){if(current()){attempted=true;retryAt=Date.now()+10000;say('Sincronizzazione in attesa: '+String(e.message).slice(0,200))}}
  finally{busy=false}
 }
 async function connect(){try{await init();const u=(await api.signInWithPopup(auth,new api.GoogleAuthProvider())).user;if(u.email?.toLowerCase()!==adapter.email()?.toLowerCase())throw Error('L’indirizzo Google deve coincidere con il profilo locale.');localStorage.setItem(pref(),'yes');await start(u)}catch(e){say(e.message)}}
 async function resume(){if(resuming||!adapter.owner()||!enabled())return;resuming=true;try{await init();if(auth.currentUser)await start(auth.currentUser);else say('Accedi di nuovo con Google')}catch(e){say(e.message)}finally{resuming=false}}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-cloud-connect],[data-cloud-now],[data-cloud-off],[data-cloud-share]');if(!b)return;e.preventDefault();if(b.hasAttribute('data-cloud-connect'))void connect();else if(b.hasAttribute('data-cloud-off')){localStorage.removeItem(pref());stop();say('Non collegato')}else if(b.hasAttribute('data-cloud-share'))adapter.share().catch(e=>say(e.message));else {dirty=true;retryAt=0;void sync()}});
 setInterval(()=>{if(summaryOnly&&adapter.owner()&&(!enabled()||!navigator.onLine)){summaryReady('local');return}if(connected&&(owner!==adapter.owner()||auth.currentUser?.uid!==user.uid))stop();if(connected){if(!navigator.onLine)say('Offline · dati conservati sul dispositivo');else void sync()}else if(adapter.owner()&&enabled()&&(!api||auth.currentUser&&auth.currentUser.email?.toLowerCase()===adapter.email()?.toLowerCase()))void resume();paint();paintBackupSize()},2500);
 window.addEventListener('online',()=>{dirty=true;retryAt=0;void sync()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){dirty=true;void sync()}});
 async function prepareBackup(){if(busy||!connected||!remote||owner!==adapter.owner()||auth.currentUser?.uid!==user.uid||!navigator.onLine||Date.now()<retryAt)return false;const who=owner,uid=user.uid;const snap=await api.getDocsFromServer(api.collection(fs,'users',uid,adapter.name+'-records'));if(!connected||busy||owner!==who||adapter.owner()!==who||auth.currentUser?.uid!==uid||snap.metadata.hasPendingWrites||snap.metadata.fromCache)return false;remote=new Map(snap.docs.map(d=>[d.id,d.data().value??null]));await sync();return connected&&!busy&&owner===who&&adapter.owner()===who&&auth.currentUser?.uid===uid&&status==='✓ Dati sincronizzati';}
 return {resume,paint,prepareBackup};
}
window.MyHomeCloud={setup,clean,preserve,same,share,merge,imageRecord,decodeImage,markup:'<div class="notice"><b>☁️ Sincronizzazione automatica</b><p data-cloud-status role="status">Non collegato</p><p class="muted" data-cloud-account hidden></p><p class="muted" data-cloud-backup-size role="status">💾 Calcolo peso backup…</p><button class="btn" type="button" data-cloud-connect>Accedi con Google</button></div>',advanced:''};
})();