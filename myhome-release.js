/* My Home shared release indicator. Public version metadata only; no account or backup data. */
(function(root){
 'use strict';
 const URL='https://nenes92.github.io/my-home/release.json';
 const KEY='myhome-suite-release-v1';
 const labelPrefix='versione ';
 const isBuild=n=>Number.isSafeInteger(n)&&n>0;
 function validate(value){
  if(!value||value.schema!==1||!isBuild(value.version)||!value.builds||typeof value.builds!=='object'||Array.isArray(value.builds))return null;
  const builds={};for(const [id,build] of Object.entries(value.builds)){if(!/^[a-z][a-z0-9-]{0,40}$/.test(id)||!isBuild(build)||build>value.version)return null;builds[id]=build;}
  if(!Object.keys(builds).length)return null;
  return {schema:1,version:value.version,builds};
 }
 function describe(value,app,local,verified){
  const registry=validate(value);const expected=registry&&Object.prototype.hasOwnProperty.call(registry.builds,app)?registry.builds[app]:null;
  if(expected===null||!isBuild(local))return {text:labelPrefix+local+' · non verificata',state:'unknown'};
  if(local<expected)return {text:labelPrefix+local+' · '+(verified?'aggiorna alla '+registry.version:'aggiornamento da verificare'),state:'outdated'};
  if(local>expected||local>registry.version)return {text:labelPrefix+local+' · pubblicazione in corso',state:'ahead'};
  return {text:labelPrefix+registry.version+(verified?'':' · non verificata'),state:verified?'current':'unknown'};
 }
 const api={validate,describe,URL};
 // This branch also allows the unchanged source file to be tested in Node.
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(!root||!root.document)return;
 if(root.MyHomeRelease)return;
 const doc=root.document;
 let registry=null,verified=false,inFlight=null,lastCheck=0;
 try{registry=validate(JSON.parse(root.localStorage.getItem(KEY)||'null'));}catch{}
 function paint(){
  for(const node of doc.querySelectorAll('[data-myhome-release][data-myhome-app][data-myhome-build]')){
   const local=Number(node.dataset.myhomeBuild),result=describe(registry,node.dataset.myhomeApp,local,verified);
   if(node.textContent!==result.text)node.textContent=result.text;
   node.dataset.myhomeReleaseState=result.state;
   node.title=result.state==='current'?'Versione comune verificata · build locale '+local:result.text;
  }
 }
 function refresh(force=false){
  paint();
  if(doc.hidden||new root.URLSearchParams(root.location.search).has('myhome-summary'))return Promise.resolve();
  if(inFlight)return inFlight;
  if(!force&&Date.now()-lastCheck<30000)return Promise.resolve();
  lastCheck=Date.now();
  const controller=typeof root.AbortController==='function'?new root.AbortController():null;
  const timer=root.setTimeout(()=>controller?.abort(),6000);
  inFlight=root.fetch(URL+'?check='+Date.now(),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller?.signal}).then(r=>{if(!r.ok)throw Error('Release unavailable');return r.json();}).then(data=>{
   const latest=validate(data);if(!latest||registry&&latest.version<registry.version)throw Error('Invalid/older release');
   registry=latest;verified=true;try{root.localStorage.setItem(KEY,JSON.stringify(registry));}catch{}
  }).catch(()=>{verified=false;}).finally(()=>{root.clearTimeout(timer);inFlight=null;paint();});
  return inFlight;
 }
 root.MyHomeRelease={...api,paint,refresh};
 root.addEventListener('pageshow',()=>void refresh(true));
 root.addEventListener('online',()=>void refresh(true));
 root.addEventListener('offline',()=>{verified=false;paint();});
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)void refresh(true);});
 root.setInterval(()=>{if(!doc.hidden)void refresh();},60000);
 void refresh(true);
})(typeof window==='undefined'?null:window);
