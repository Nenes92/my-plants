/* My Plants: original, offline-friendly illustrated icons. These replace
   presentation glyphs only; the underlying text and data stay intact. */
(()=>{
'use strict';
const ink='#486052',leaf='#84c991',leaf2='#b3dfa2',green='#4f9168',clay='#efb08b',brown='#aa6d55',pink='#efb5c6',rose='#ac728e',blue='#9ad2e9',navy='#4a84a1',gold='#f7d489',ochre='#ae8142',lilac='#c8b9eb',purple='#8270a5',paper='#fff8e9';
const path=(d,fill,stroke=ink,w=1.6)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const circle=(x,y,r,fill,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.6"/>';
const rect=(x,y,w,h,r,fill,stroke=ink)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.6"/>';
const face=(x,y,c=ink)=>circle(x-4,y,1.35,c)+circle(x+4,y,1.35,c)+path('M'+(x-2)+' '+(y+3)+'q2 2.4 4 0','none',c,1.3)+circle(x-7,y+2,1.6,'#ed9ba7')+circle(x+7,y+2,1.6,'#ed9ba7');
const shadow=(x=24,y=43,w=15)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="2.5" fill="'+ink+'" opacity=".14"/>';
const spark=(x=7,y=9)=>path('M'+x+' '+(y-3)+'v6M'+(x-3)+' '+y+'h6','none',ochre,1.6);
const stem=path('M24 31V14','none',green,2)+path('M24 26Q8 25 9 10q13 0 15 16',leaf,green)+path('M24 23Q24 9 39 7q1 15-15 16',leaf2,green);
const pot=path('M12 28h24l-3 12q-1 3-4 3H19q-3 0-4-3z',clay,brown)+rect(10,26,28,6,3,'#f5c5a0',brown)+face(24,35,brown);
const drop=path('M24 4C20 15 9 24 9 31a15 15 0 0 0 30 0C39 24 28 15 24 4z',blue,navy)+path('M15 25q-4 6 0 11','none','#e6f8fc',2.6)+face(24,30,navy);
const petals=(fill=pink)=>circle(24,11,8,fill,rose)+circle(36,20,8,fill,rose)+circle(31,33,8,fill,rose)+circle(17,33,8,fill,rose)+circle(12,20,8,fill,rose)+circle(24,23,11,gold,ochre)+face(24,22,ochre);
const sun=path('M24 2v5m0 34v5M2 24h5m34 0h5M8 8l4 4m24 24 4 4M8 40l4-4m24-24 4-4','none',ochre,2.6)+circle(24,24,15,gold,ochre)+face(24,23,ochre);
const cloud=path('M11 38a8 8 0 0 1-3-15 11 11 0 0 1 21-3 9 9 0 0 1 7 18z','#d9eff6',navy)+face(22,29,navy);
const camera=rect(4,13,40,29,7,lilac,purple)+rect(13,8,17,8,3,pink,rose)+circle(24,27,11,paper,purple)+circle(24,27,7,blue,navy)+circle(37,19,2,gold,ochre)+face(24,27,navy);
const book=path('M24 13Q15 5 5 10v29q10-5 19 2 9-7 19-2V10q-10-5-19 3z',paper,brown)+path('M24 13v28M10 17q5-1 9 2m-9 5q5-1 9 2m10-7q4-3 9-2m-9 9q4-3 9-2','none',brown,1.3)+face(33,32,brown);
const art={
plant:shadow()+stem+pot+spark(),
sprout:shadow()+path('M8 36q16-16 32 0v5H8z',clay,brown)+stem+face(24,36,brown),
leaf:shadow()+path('M7 34Q5 8 40 5q5 29-22 33z',leaf,green)+path('M9 42 33 13','none',green,2)+face(25,23,green)+spark(42,15),
tree:shadow()+rect(20,28,8,14,3,clay,brown)+path('M10 29Q0 20 10 13q-1-14 14-10Q37 0 39 14q14 12-1 18z',leaf,green)+face(24,22,green),
cactus:shadow()+rect(17,5,14,30,7,leaf,green)+path('M17 28H11Q4 28 4 20v-5q0-5 5-5t5 5v5h3M31 25h5q8 0 8-8v-4q0-4-4-4t-4 4v5h-5',leaf2,green)+pot,
flower:shadow()+path('M24 26v17M24 39q-13 0-14-7 10-2 14 7m0-2q12-1 13-8-10 0-13 8','none',green,2)+ '<g transform="translate(6 1) scale(.75)">'+petals()+'</g>',
daisy:petals('#fff4ce'),clover:shadow()+path('M24 25v17','none',green,2)+circle(17,15,10,leaf,green)+circle(31,15,10,leaf,green)+circle(24,29,10,leaf2,green)+face(24,27,green),
water:shadow()+drop,
sun:sun,cloud:'<g transform="translate(17 -1) scale(.65)">'+sun+'</g>'+cloud,
moon:shadow()+path('M34 5a19 19 0 1 0 9 29Q15 40 20 12z',gold,ochre)+face(19,28,ochre)+spark(39,9),
snow:path('M24 3v42M6 13l36 22M6 35l36-22M18 8l6 6 6-6m-12 32 6-6 6 6M7 20l8-2-2-8m28 18-8 2 2 8M7 28l8 2-2 8m28-18-8-2 2-8','none',navy,2.2)+circle(24,24,9,blue,navy)+face(24,23,navy),
thermo:shadow()+rect(18,3,12,32,6,paper,rose)+circle(24,34,10,pink,rose)+path('M24 13v21','none','#da8495',5)+path('M32 10h6m-6 7h4m-4 7h6','none',rose,1.5)+face(24,34,rose),
scissors:shadow()+path('M17 27 35 4q5 13-9 25l-3 4z','#dde9ec',navy)+path('M30 28 13 5q-5 13 8 25l3 5z','#d3e4e8',navy)+circle(12,35,9,pink,rose)+circle(36,35,9,pink,rose)+circle(12,35,4,paper,rose)+circle(36,35,4,paper,rose)+circle(24,26,2,gold,ochre),
calendar:shadow()+rect(5,9,38,32,7,paper,brown)+path('M6 20h36','none',brown)+rect(5,9,38,12,5,pink,rose)+path('M15 5v10M33 5v10','none',brown,2.8)+circle(14,28,2,leaf,green)+circle(24,28,2,leaf,green)+circle(34,28,2,gold,ochre)+face(24,34,brown),
camera:shadow()+camera,search:shadow()+path('M29 30l12 12','none',purple,7)+circle(20,20,15,lilac,purple)+circle(20,20,10,'#e8f6fa',navy)+face(20,20,navy)+spark(39,8),
health:shadow()+rect(7,8,34,34,10,pink,rose)+path('M24 14v12m-6-6h12','none','#a44c65',4)+face(24,32,rose),
gear:shadow()+path('M20 3h8l2 7 7 1 6 7-5 6 2 7-6 6-7-2-4 8-8-3-2-7-7-2-3-8 5-5 1-8 8-1z',lilac,purple)+circle(24,24,12,paper,purple)+face(24,23,purple),
chart:shadow()+rect(4,7,40,35,7,paper,brown)+rect(10,26,7,11,3,pink,rose)+rect(21,18,7,19,3,blue,navy)+rect(32,12,7,25,3,leaf,green)+path('M10 20l8-5 7 1 10-7','none',green,1.7)+spark(36,4),
key:shadow()+path('M24 26 10 40H4v-7l14-14',gold,ochre)+circle(30,17,13,gold,ochre)+circle(30,13,4,paper,ochre)+face(30,22,ochre),
backup:shadow()+rect(7,6,34,36,5,lilac,purple)+rect(14,7,20,13,2,paper,purple)+rect(13,25,22,17,3,blue,navy)+face(24,31,navy),
box:shadow()+path('M24 6 43 15 24 25 5 15z',gold,ochre)+path('M5 15v21l19 9V25z',clay,brown)+path('M24 25v20l19-9V15z','#edc58e',ochre)+path('M15 10l19 9v8','none',brown,2)+face(33,32,brown),
shield:shadow()+path('M24 4 42 11v13q0 12-18 20Q6 36 6 24V11z',leaf2,green)+path('m17 21 5 5 10-11','none',green,3)+face(24,33,green),
mail:shadow()+rect(4,12,40,29,7,pink,rose)+path('M5 14l19 15 19-15','none',rose,2)+path('M24 15q-8-9-12-1-3 6 12 14 15-8 12-14-4-8-12 1',gold,ochre),
chat:shadow()+path('M5 9q19-10 38 0v24q-2 7-19 6l-10 6 1-8Q5 37 5 30z',leaf2,green)+face(24,21,green)+spark(39,8),
brain:shadow()+path('M24 11q-8-13-18 0-9 11 0 19-1 11 12 10l6-5q12 12 20-3 4-7-1-12 3-14-9-16-7-2-10 7z',pink,rose)+path('M24 12v22M10 13q7 0 8 6M37 11q-7 0-8 6','none',rose,1.6)+face(24,26,rose),
pin:shadow()+path('M24 43 9 25a17 17 0 1 1 30 0z',pink,rose)+circle(24,18,10,paper,rose)+face(24,18,rose),
soil:shadow()+path('M6 36q6-19 16-13 7-14 20 13v5H6z',clay,brown)+path('M14 31h4m12-2h4M24 23V9m0 10q-13 0-13-9 10-1 13 9m0-1Q25 6 37 5q0 11-13 13',leaf,green)+face(24,34,brown),
spiral:shadow()+circle(24,23,19,lilac,purple)+path('M34 28q9-17-8-19Q9 6 9 24q0 13 13 13 9 0 10-9 0-10-8-10-7 0-6 7 1 5 6 4','none',purple,2.3)+spark(40,5),
bulb:shadow()+path('M15 31q-11-10-5-20 14-15 28 0 6 10-5 20l-2 7H17z',gold,ochre)+rect(18,37,12,6,3,lilac,purple)+face(24,22,ochre)+spark(42,7),
warning:shadow()+path('M20 6q4-6 8 0l18 32q2 5-5 5H7q-6 0-4-5z',gold,ochre)+path('M24 15v12','none',ochre,3)+circle(24,34,2,ochre),
book:shadow()+book,notes:shadow()+rect(7,5,30,38,5,paper,brown)+path('M13 14h18m-18 7h15m-15 7h11','none',brown,1.5)+path('M23 34 39 9l5 4-16 25-7 4z',pink,rose)+face(17,35,brown),
magic:shadow()+path('M9 42 34 16','none',purple,6)+path('m35 3 3 8 8 3-8 3-3 8-3-8-8-3 8-3z',gold,ochre)+spark(9,12)+spark(42,35),
spark:path('m24 3 5 15 15 6-15 5-5 16-5-16L4 24l15-6z',gold,ochre)+face(24,23,ochre),
};
art.autumn=shadow()+path('M6 22Q14 5 38 7q4 21-12 30Q10 45 6 22z','#e3ad71',brown)+path('M9 39 34 12m-12 13-9-3m10 3 2 9','none',brown,2)+face(24,22,brown);
const map={'🍂':'autumn','🌱':'sprout','🪴':'plant','🌿':'leaf','🍃':'leaf','🌳':'tree','🌵':'cactus','🌼':'daisy','🌸':'flower','🌷':'flower','🍀':'clover','💧':'water','☀':'sun','🌤':'cloud','☾':'moon','❄':'snow','🌡':'thermo','✂':'scissors','🗓':'calendar','📷':'camera','📸':'camera','🔍':'search','🔎':'search','🩺':'health','⚙':'gear','📊':'chart','🔑':'key','💾':'backup','📦':'box','🛡':'shield','💌':'mail','💬':'chat','🧠':'brain','📍':'pin','🪵':'soil','🌀':'spiral','💡':'bulb','⚠':'warning','📖':'book','📝':'notes','🪄':'magic','✨':'spark'};
const iconPattern=new RegExp('('+Object.keys(map).join('|')+')\\uFE0F?','gu');
const allowed='.garden-empty-art,.branch-art,.voice-ask,.season-bud-icon,.garden-node-art,.garden-help-character,.pot-plant>span,button,h2,h3,.section-popup-icon,.section-info-icon,.section-friendly>span,.section-fold summary,.section-mini-tip,.health-hero-icon,.health-result-art,.health-explain h4,.health-reference-heading,.catalog-intro>span,.health-limits summary,.timeline-legend summary,.auth-hero h1,#gardenTitle,.settings-icon,.settings-spark,.settings-group-title,.pn-icon,.voice-avatar,.voice-priority>span:first-child,.detail-tile-icon,.care-symbol,.timeline-kind-icon,.timeline-symbol,.timeline-entry-icon,.photo-placeholder,.plant-grid-toolbar small,.cultivation-mini>b,.cultivation-season b,.cultivation-lines b,.care-plan-row>b,.notice,.summary-bubble';
const excluded='script,style,svg,.cute-icon,input,textarea,select,option,pre,code,[contenteditable],.plant-name,.detail-photo h2,.detail-photo small,#photoDialog h2,.detail-personal-notes,.voice-priority b,.summary-row,.summary-art,#gardenTagline,.photo-history';
/* Glaze the original illustrations, without changing their shapes or names.
   Gradient IDs are unique per rendered icon, including nested dialogs. */
let glazeSerial=0;
const glazeColors={
 '#84c991':['#d0ef9d','#83bd66','#3d8557'],
 '#b3dfa2':['#ecf6bd','#add778','#66a569'],
 '#efb08b':['#ffdfaa','#eaa472','#bc7153'],
 '#f5c5a0':['#fff0c8','#f4bd86','#d28a60'],
 '#efb5c6':['#ffe1dc','#ed9fb5','#bd668a'],
 '#9ad2e9':['#dff9f8','#80cbe9','#4597c3'],
 '#f7d489':['#fff2b6','#f3c76e','#d39a43'],
 '#c8b9eb':['#ede3ff','#c6afe5','#9179b9'],
 '#fff8e9':['#fffdf3','#fff2d6','#e8d4af']
};
function artwork(kind){
 const prefix='mp-glaze-'+(++glazeSerial)+'-',defs=[];
 const glazed=art[kind].replace(/fill="(#[0-9a-f]{6})"/gi,(all,hex)=>{
  const colors=glazeColors[hex.toLowerCase()];if(!colors)return all;
  const id=prefix+defs.length;
  defs.push('<linearGradient id="'+id+'" x1="0%" y1="0%" x2="70%" y2="100%"><stop offset="0%" stop-color="'+colors[0]+'"/><stop offset="46%" stop-color="'+colors[1]+'"/><stop offset="100%" stop-color="'+colors[2]+'"/></linearGradient>');
  return 'fill="url(#'+id+')"';
 });
 return '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>'+defs.join('')+'</defs>'+glazed+'</svg>';
}
function decorate(node){
 const parent=node.parentElement;
 if(!parent||!parent.closest(allowed)||parent.closest(excluded))return;
 // Preserve user data and accessible names; only replace leading UI glyphs.
 const value=node.nodeValue;
 iconPattern.lastIndex=0;
 const match=iconPattern.exec(value);
 if(!match)return;
 const defaultTitle=(parent.id==='gardenTitle'||parent.matches('.auth-hero h1'))&&value==='My Plants 🌱';
 if((parent.id==='gardenTitle'&&!defaultTitle)||(!defaultTitle&&value.slice(0,match.index).trim()))return;
 const frag=document.createDocumentFragment();
 frag.append(document.createTextNode(value.slice(0,match.index)));
 const icon=document.createElement('span');icon.className='cute-icon';icon.innerHTML=artwork(map[match[1]]);
 const original=document.createElement('span');original.className='cute-icon-original';original.textContent=match[0];icon.append(original);
 frag.append(icon,document.createTextNode(value.slice(match.index+match[0].length)));
 node.replaceWith(frag);
}
function scan(root){
 if(root.nodeType===3){decorate(root);return}
 if(root.nodeType!==1||root.closest(excluded))return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);nodes.forEach(decorate);
}
function start(){
 scan(document.body);
 new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='characterData')scan(record.target);
   else for(const node of record.addedNodes)scan(node);
  }
 }).observe(document.body,{subtree:true,childList:true,characterData:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
