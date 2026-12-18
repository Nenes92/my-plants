/* Private NAS backup: opt-in, local credentials, shared daily snapshots with two-file rotation. */
(function(){
'use strict';
const CONFIG='my-home:backup-config-v1', STATE='my-home:backup-state-v2:', MAX=256*1024*1024;
const read=(key,fallback=null)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
function origin(raw){
 const u=new URL(String(raw).trim());
 if(u.protocol!=='https:'||!u.hostname.endsWith('.ts.net')||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Usa un indirizzo HTTPS Tailscale senza percorso.');
 u.port='8443';return u.origin;
}
function config(){
 const c=read(CONFIG);if(!c||typeof c.token!=='string'||c.token.length<32)return null;
 try{return {url:origin(c.url),token:c.token}}catch{return null}
}
function suggested(){
 try{return origin(read('myhome.nas.config.v1').url)}catch{return ''}
}
function day(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
const POLICY='rolling-v2';
async function latest(app,c){
 const r=await fetch(c.url+'/myhome-backups/status',{headers:{Authorization:'Bearer '+c.token,'X-Backup-App':app},credentials:'omit',cache:'no-store',redirect:'error'});
 const p=await r.json().catch(()=>({}));
 if(!r.ok||!p.ok||p.policy!==POLICY||!(/^(none|[a-f0-9]{64})$/.test(p.version)))throw Error(p.error||'Aggiorna il servizio backup sul NAS.');
 return p;
}
async function save(app,source,blob,c,version,allowConfirm=false){
 if(!(blob instanceof Blob)||blob.size<2||blob.size>MAX)throw Error('Backup non valido o oltre 256 MiB.');
 const r=await fetch(c.url+'/myhome-backups/backup',{method:'POST',headers:{Authorization:'Bearer '+c.token,'Content-Type':'application/json','X-Backup-App':app,'X-Backup-Source':source,'X-Backup-Policy':POLICY,'X-Backup-Version':version,...(allowConfirm?{'X-Backup-Confirm':'yes'}:{})},body:blob,credentials:'omit',cache:'no-store',redirect:'error'});
 const p=await r.json().catch(()=>({}));
 if(r.status===409&&p.confirm)return p;
 if(!r.ok||!p.ok||p.bytes!==blob.size||!p.at)throw Error(p.error||'Risposta NAS non valida ('+r.status+').');
 return p;
}
function setup(adapter){
 let busy=false,lastTry=0,status='',active=true,timer,lastContext='';
 const key=owner=>STATE+adapter.name+':'+owner;
 const owner=()=>String(adapter.owner()||'');
 function record(who,c){const k=key(who),x=read(k);if(x?.source&&x.url===c.url)return x;
  const next={url:c.url,source:crypto.randomUUID().replace(/-/g,''),lastDay:'',at:''};
  localStorage.setItem(k,JSON.stringify(next));return next;
 }
 function paint(){
  if(!active)return;
  const who=owner(),c=config(),x=who&&c?read(key(who)):null;
  const context=who+'|'+(c?.url||'');if(context!==lastContext){lastContext=context;status='';lastTry=0;}
  document.querySelectorAll(adapter.selector||'[data-nas-backup]').forEach(node=>{
   if(!node.hasAttribute('data-nas-ready')){
    node.setAttribute('data-nas-ready','');
    node.innerHTML='<details><summary>💾 Backup automatico sul NAS</summary><p data-nb-status role="status"></p><form data-nb-form><label>Indirizzo HTTPS Tailscale <input type="url" required autocomplete="off" data-nb-url></label><label>Chiave dedicata backup <input type="password" required autocomplete="new-password" data-nb-token></label><button type="submit">Attiva backup</button></form><button type="button" data-nb-now>Backup ora</button> <button type="button" data-nb-stop>Disattiva su questo dispositivo</button><small> Una copia giornaliera quando l’app è aperta e il NAS è raggiungibile. Manteniamo il backup attuale e quello precedente, condivisi tra i dispositivi.</small></details>';
    const form=node.querySelector('[data-nb-form]'),url=node.querySelector('[data-nb-url]'),token=node.querySelector('[data-nb-token]');
    url.value=c?.url||suggested();
    form.onsubmit=e=>{e.preventDefault();try{const next={url:origin(url.value),token:token.value.trim()};if(next.token.length<32)throw Error('Inserisci la chiave dedicata backup, non quella monitor.');localStorage.setItem(CONFIG,JSON.stringify(next));token.value='';lastContext=owner()+'|'+next.url;status='Configurato · primo invio in corso';lastTry=0;void run(true)}catch(err){status=err.message;paint()}};
    node.querySelector('[data-nb-now]').onclick=()=>void run(true);
    node.querySelector('[data-nb-stop]').onclick=()=>{if(confirm('Disattivare i backup NAS per tutte le app di questo sito su questo dispositivo? Le copie sul NAS restano.')){localStorage.removeItem(CONFIG);status='';paint()}};
   }
   const form=node.querySelector('[data-nb-form]');form.hidden=!!c;form.style.display=c?'none':'';
   node.querySelector('[data-nb-now]').hidden=!c;node.querySelector('[data-nb-now]').style.display=c?'':'none';node.querySelector('[data-nb-now]').disabled=busy||!who;
   node.querySelector('[data-nb-stop]').hidden=!c;node.querySelector('[data-nb-stop]').style.display=c?'':'none';
   node.querySelector('[data-nb-status]').textContent=status||(c?(x?.at&&x.url===c.url?'✓ Ultimo backup da questo dispositivo: '+new Date(x.at).toLocaleString('it-IT'):'In attesa della prima copia'):'Non configurato');
  });
 }
 async function run(force=false){
  paint();
  const who=owner(),c=config();
  if(!active||busy||!who||!c||document.hidden||!navigator.onLine||adapter.ready&&!adapter.ready())return;
  let x;
  try{x=record(who,c)}catch(e){status='Spazio locale non disponibile';paint();return}
  if(!force&&(x.lastDay===day()||Date.now()-lastTry<60000))return;
  lastTry=Date.now();busy=true;status='Preparazione del backup…';paint();
  try{
   const current=()=>active&&owner()===who&&config()?.url===c.url&&config()?.token===c.token;
   const remote=await latest(adapter.name,c);
   if(!current())return;
   if(adapter.prepare&&!await adapter.prepare())throw Error('Attendi il completamento della sincronizzazione.');
   if(!current())return;
   const blob=await adapter.snapshot();
   if(!current())return;
   status='Salvataggio sul NAS…';paint();
   let out=await save(adapter.name,x.source,blob,c,remote.version);
   if(out.confirm){
    if(!force||!current()||!window.confirm('La copia contiene meno dati o allegati rispetto al backup attuale. Conferma SOLO se li hai rimossi intenzionalmente dopo la sincronizzazione. La copia precedente verrà conservata. Continuare?'))throw Error(out.error);
    out=await save(adapter.name,x.source,blob,c,remote.version,true);
   }
   if(!out.ok)throw Error(out.error||'Backup non confermato.');
   if(!current())return;
   localStorage.setItem(key(who),JSON.stringify({...x,lastDay:day(),at:out.at}));
   status='✓ Ultimo backup: '+new Date(out.at).toLocaleString('it-IT');
  }catch(e){status='Backup in attesa: '+String(e.message).slice(0,160)}
  finally{busy=false;paint()}
 }
 const wake=()=>void run();
 window.addEventListener('online',wake);window.addEventListener('focus',wake);
 document.addEventListener('visibilitychange',wake);
 timer=setInterval(wake,15000);setTimeout(wake,3000);
 return ()=>{active=false;clearInterval(timer);document.querySelectorAll(adapter.selector||'[data-nas-backup]').forEach(n=>{n.removeAttribute('data-nas-ready');n.replaceChildren()});window.removeEventListener('online',wake);window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake)};
}
window.MyHomeNasBackup={setup};
})();