const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('cute-icons.js','utf8');
const sandbox={document:{readyState:'loading',addEventListener(){}}};
vm.createContext(sandbox);
vm.runInContext(source.replace(/\}\)\(\);\s*$/,'globalThis.renderIcon=artwork;globalThis.kinds=Object.keys(art);})();'),sandbox);
const ids=new Set();
for(const kind of sandbox.kinds){
 const html=sandbox.renderIcon(kind);
 assert.match(html,/aria-hidden="true"/);
 const defs=[...html.matchAll(/<linearGradient id="([^"]+)"/g)].map(m=>m[1]);
 for(const id of defs){assert.ok(!ids.has(id));ids.add(id);assert.ok(html.includes('url(#'+id+')'))}
 for(const ref of html.matchAll(/url\(#([^\)]+)\)/g))assert.ok(defs.includes(ref[1]));
}
assert.ok(ids.size>25,'illustration glaze definitions');
const css=fs.readFileSync('cute-theme.css','utf8');
assert.match(css,/dialog\[open\]\.modal-underneath:not\(#photoDialog\)/);
assert.match(css,/dialog\[open\]:not\(\.modal-underneath\):not\(#photoDialog\)/);
assert.match(css,/@keyframes toy-window-in/);
assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\s*dialog\[open\]\{animation:none!important/);
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
assert.match(html,/data-myhome-build="243"/);assert.match(sw,/myplants-v243/);
console.log('OK: smalto su icone originali, gradienti univoci, finestre animate con movimento ridotto e versione PWA coerente');
