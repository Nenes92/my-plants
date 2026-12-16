/* The v72 cleanup may delete only obsolete derived cache rows, not plant data. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../archive.js'),'utf8');
const code=src.split('\n').find(l=>l.startsWith('async function discardRetiredStickerCache('));
assert.ok(code);
assert.match(src,/await discardRetiredStickerCache\(\);/);
const rows=new Map([['sticker:a:one','derived'],['sticker:b:two','derived'],['auto:a','backup'],['migration-local-v1','migration'],['unclaimed-legacy','garden'],['stickerOther','unrelated']]);
const ctx=vm.createContext({IDBKeyRange:{bound:(lo,hi)=>({lo,hi})},plantReq:async(store,method,range)=>{
 assert.equal(store,'settings');assert.equal(method,'delete');
 for(const k of rows.keys())if(k>=range.lo&&k<=range.hi)rows.delete(k);
}});
(async()=>{
 vm.runInContext(code,ctx);
 await vm.runInContext('discardRetiredStickerCache()',ctx);
 assert.deepEqual([...rows.keys()],['auto:a','migration-local-v1','unclaimed-legacy','stickerOther']);
 ctx.plantReq=async()=>{throw Error('Storage unavailable')};
 await vm.runInContext('discardRetiredStickerCache()',ctx);
 console.log('OK: rimozione esclusiva delle cache sticker; backup, impostazioni, dati originali e accesso preservati');
})().catch(err=>{console.error(err);process.exitCode=1});
