/* Run once from a trusted Mac. Cloudflare account stays on Workers Free. */
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import webpush from 'web-push';

const local='.my-plants-push.local.json',config='.wrangler.local.json',base=JSON.parse(readFileSync('wrangler.jsonc','utf8'));
const binary=process.platform==='win32'?'node_modules/.bin/wrangler.cmd':'node_modules/.bin/wrangler';
const env={...process.env,WRANGLER_SEND_METRICS:'false'};
function cli(args,{capture=false,input}={}){
 const r=spawnSync(binary,args,{env,encoding:'utf8',stdio:[input===undefined?'inherit':'pipe',capture?'pipe':'inherit','inherit'],...(input===undefined?{}:{input})});
 if(r.status!==0)throw Error('Comando non riuscito: wrangler '+args.join(' '));
 return r.stdout||'';
}
const rl=createInterface({input:process.stdin,output:process.stdout});
try{
 console.log('My Plants · Notifiche gratuite. Non attivare Workers Paid, Firebase Blaze o servizi a pagamento.');
 const answer=await rl.question('Hai verificato che il tuo account Cloudflare sia Workers Free? Scrivi SI per continuare: ');
 if(answer.trim().toUpperCase()!=='SI')throw Error('Interrotto, nessuna risorsa creata.');
 rl.close();
 cli(['login']);
 let state=existsSync(local)?JSON.parse(readFileSync(local,'utf8')):null;
 if(!state){
  const keys=webpush.generateVAPIDKeys();
  state={pairing:randomBytes(32).toString('base64url'),publicKey:keys.publicKey,privateKey:keys.privateKey};
  writeFileSync(local,JSON.stringify(state),{mode:0o600,flag:'wx'});
 }
 // Reuse only this dedicated DB; the account's other apps are unchanged.
 const list=JSON.parse(cli(['d1','list','--json'],{capture:true}));
 let db=list.find(x=>x.name===base.name);
 if(!db){cli(['d1','create',base.name,'--jurisdiction','eu']);db=JSON.parse(cli(['d1','list','--json'],{capture:true})).find(x=>x.name===base.name)}
 if(!db?.uuid)throw Error('Database non trovato. Riprova senza creare altre risorse.');
 writeFileSync(config,JSON.stringify({...base,d1_databases:[{binding:'DB',database_name:base.name,database_id:db.uuid}]},null,2));
 cli(['d1','execute',base.name,'--remote','--file','schema.sql','--config',config]);
 const output=cli(['deploy','--config',config],{capture:true});
 console.log(output);
 const match=output.match(/https:\/\/my-plants-reminders\.[a-z0-9-]+\.workers\.dev\b/i);
 if(!match)throw Error('Non trovo l’indirizzo Workers.dev nel risultato del deploy.');
 cli(['secret','bulk','--config',config],{input:JSON.stringify({MY_PLANTS_PAIRING:state.pairing,VAPID_PUBLIC_KEY:state.publicKey,VAPID_PRIVATE_KEY:state.privateKey})});
 const url=match[0];
 console.log('\nCollegamento PRIVATO da copiare in My Plants → Impostazioni → Promemoria sul telefono:');
 console.log(url+'/#key='+state.pairing);
 console.log('\nNon condividere il collegamento, non inserirlo in GitHub o in una chat. La chiave è conservata nel file locale di configurazione, ignorato da Git.');
}catch(e){rl.close();console.error(e.message);process.exitCode=1}
