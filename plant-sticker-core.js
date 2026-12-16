/* Local, deterministic photo cutout. No image generation, network, or models.
 * A color-model graph cut gives an editable starting mask, never modifies RGB.
 */
(function(root){
'use strict';
function features(rgba,w,h){
 const out=new Float32Array(w*h*3);
 for(let i=0;i<w*h;i++){
  const r=rgba[i*4],g=rgba[i*4+1],b=rgba[i*4+2];
  out[i*3]=.55*(.299*r+.587*g+.114*b);
  out[i*3+1]=(r-g)*.85;out[i*3+2]=(b-g)*.85;
 }
 return out;
}
function dist(f,i,c){const a=f[i*3]-c[0],b=f[i*3+1]-c[1],d=f[i*3+2]-c[2];return a*a+b*b+d*d}
function fit(f,indices,k=5){
 if(!indices.length)return [[0,0,0,400]];
 const centers=Array.from({length:Math.min(k,indices.length)},(_,j)=>{
  const i=indices[Math.floor(j*indices.length/Math.min(k,indices.length))];
  return [f[i*3],f[i*3+1],f[i*3+2],400];
 });
 const groups=new Uint8Array(indices.length);
 for(let round=0;round<7;round++){
  const sums=centers.map(()=>[0,0,0,0]);
  indices.forEach((i,j)=>{
   let best=0,d=Infinity;for(let q=0;q<centers.length;q++){const x=dist(f,i,centers[q]);if(x<d){best=q;d=x}}
   groups[j]=best;const s=sums[best];s[0]+=f[i*3];s[1]+=f[i*3+1];s[2]+=f[i*3+2];s[3]++;
  });
  sums.forEach((s,j)=>{if(s[3])for(let q=0;q<3;q++)centers[j][q]=s[q]/s[3]});
  if(round===6){
   const vs=centers.map(()=>0);indices.forEach((i,j)=>{vs[groups[j]]+=dist(f,i,centers[groups[j]])});
   centers.forEach((c,j)=>{c[3]=Math.max(90,Math.min(2200,vs[j]/Math.max(1,sums[j][3])/3));});
  }
 }
 return centers;
}
function cost(f,i,model){let best=Infinity;for(const c of model){const v=dist(f,i,c)/(2*c[3])+Math.log(c[3])*1.3;if(v<best)best=v}return best}
function closest(f,i,model){let best=Infinity;for(const c of model)best=Math.min(best,dist(f,i,c));return best}
// Dinic maximum flow; capacities are small integral values, graph has only
// four-connected image neighbors and two terminals.
function cutGraph(w,h,f,fgCosts,bgCosts){
 const n=w*h,S=n,T=n+1,V=n+2,maxEdges=n*12+16;
 const head=new Int32Array(V).fill(-1),to=new Int32Array(maxEdges),next=new Int32Array(maxEdges),cap=new Int32Array(maxEdges);
 let e=0;
 function edge(u,v,a,b=0){to[e]=v;cap[e]=a;next[e]=head[u];head[u]=e++;to[e]=u;cap[e]=b;next[e]=head[v];head[v]=e++}
 let gradient=0,neighbors=0;
 function diff(i,j){const a=f[i*3]-f[j*3],b=f[i*3+1]-f[j*3+1],c=f[i*3+2]-f[j*3+2];return a*a+b*b+c*c}
 for(let i=0;i<n;i++){if(i%w<w-1){gradient+=diff(i,i+1);neighbors++}if(i+w<n){gradient+=diff(i,i+w);neighbors++}}
 const beta=1/Math.max(90,2*gradient/neighbors);
 function link(i,j){const strength=2+Math.round(34*Math.exp(-beta*diff(i,j)));edge(i,j,strength,strength)}
 for(let i=0;i<n;i++){
  // Source side is foreground: a source→pixel cut incurs background cost.
  edge(S,i,bgCosts[i]);edge(i,T,fgCosts[i]);
  if(i%w<w-1)link(i,i+1);if(i+w<n)link(i,i+w);
 }
 const level=new Int32Array(V),q=new Int32Array(V),cur=new Int32Array(V);
 function levels(){level.fill(-1);let a=0,b=1;q[0]=S;level[S]=0;while(a<b){const u=q[a++];for(let j=head[u];j>=0;j=next[j])if(cap[j]>0&&level[to[j]]<0){level[to[j]]=level[u]+1;q[b++]=to[j]}}return level[T]>=0}
 function send(u,flow){if(u===T)return flow;for(let j=cur[u];j>=0;j=next[j]){cur[u]=j;const v=to[j];if(cap[j]>0&&level[v]===level[u]+1){const pushed=send(v,Math.min(flow,cap[j]));if(pushed){cap[j]-=pushed;cap[j^1]+=pushed;return pushed}}cur[u]=next[j]}return 0}
 while(levels()){cur.set(head);while(send(S,1e9)>0){}}
 return Uint8Array.from(level.subarray(0,n),v=>v>=0?255:0);
}
function removeSpecks(mask,w,h,minSize=6){
 const n=w*h,seen=new Uint8Array(n),q=new Int32Array(n);
 for(let i=0;i<n;i++){if(!mask[i]||seen[i])continue;let a=0,b=1;q[0]=i;seen[i]=1;while(a<b){const v=q[a++],x=v%w;for(const j of [x?v-1:-1,x<w-1?v+1:-1,v-w,v+w])if(j>=0&&j<n&&mask[j]&&!seen[j]){seen[j]=1;q[b++]=j}}if(b<minSize)for(let k=0;k<b;k++)mask[q[k]]=0}
 return mask;
}
function segment(rgba,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w*h>40000||rgba.length!==w*h*4)throw Error('Dimensione immagine non valida');
 const n=w*h,f=features(rgba,w,h),border=[],interior=[],prior=new Float32Array(n);
 let transparent=0;
 for(let i=0;i<n;i++)if(rgba[i*4+3]<128)transparent++;
 // For an already isolated PNG, respect its real alpha.
 if(transparent>n*.03&&transparent<n*.98)return Uint8Array.from({length:n},(_,i)=>rgba[i*4+3]);
 for(let i=0;i<n;i++){
  const x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/h;
  if(x<.065||x>.935||y<.035||y>.965)border.push(i);
 }
 const bg0=fit(f,border,6),scores=new Float32Array(n);
 for(let i=0;i<n;i++){
  const x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/h,r=rgba[i*4],g=rgba[i*4+1],b=rgba[i*4+2];
  const center=Math.max(0,1-Math.pow((x-.5)/.52,2)-.45*Math.pow((y-.51)/.51,2));
  const green=Math.max(0,Math.min(1,(g-Math.max(r,b)+9)/33));
  const contrast=Math.min(1,Math.sqrt(closest(f,i,bg0))/36);
  // A potted plant frequently has leaves above, and a pot toward the central base.
  // This is a soft prior only, not a crop, and can be overridden by colors.
  const base=y>.48&&y<.94&&Math.abs(x-.5)<.29?.14:0;
  prior[i]=center; scores[i]=contrast*.60+green*.20+center*.20+base;
  if(center>.44&&scores[i]>.57)interior.push(i);
 }
 if(interior.length<n*.012)for(let i=0;i<n;i++)if(prior[i]>.69&&scores[i]>.36)interior.push(i);
 if(!interior.length)for(let i=0;i<n;i++)if(prior[i]>.85)interior.push(i);
 let foreground=fit(f,interior,6),background=bg0,mask;
 for(let round=0;round<2;round++){
  const fg=new Int32Array(n),bg=new Int32Array(n);
  for(let i=0;i<n;i++){
   const x=i%w,y=Math.floor(i/w),isEdge=x===0||x===w-1||y===0||y===h-1;
   let a=cost(f,i,foreground)+(1-prior[i])*2.4,b=cost(f,i,background)+prior[i]*1.3;
   // Encourage a clear, interior subject only when its colors differ from the border.
   if(scores[i]>.80&&prior[i]>.60)b+=3;
   if(isEdge)a+=8;
   if(rgba[i*4+3]<16)a+=15;
   const shift=Math.min(a,b);fg[i]=Math.round(10*Math.min(140,Math.max(0,a-shift)));bg[i]=Math.round(10*Math.min(140,Math.max(0,b-shift)));
  }
  mask=cutGraph(w,h,f,fg,bg);
  let count=0;for(const v of mask)if(v)count++;
  if(count<n*.015||count>n*.94)break;
  if(round===0){
   const yes=[],no=[];for(let i=0;i<n;i++){(mask[i]?yes:no).push(i)}
   if(yes.length&&no.length){foreground=fit(f,yes,6);background=fit(f,no,6)}
  }
 }
 return removeSpecks(mask,w,h,Math.max(5,Math.round(n*.0004)));
}
function bounds(mask,w,h,threshold=40){
 let left=w,top=h,right=-1,bottom=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]>threshold){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y)}
 return right<left?null:{x:left,y:top,w:right-left+1,h:bottom-top+1};
}
function coverage(mask){let sum=0;for(const v of mask)sum+=v/255;return sum/Math.max(1,mask.length)}
function brush(mask,w,h,x0,y0,x1,y1,radius,value){
 const dx=x1-x0,dy=y1-y0,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(1,radius/2)));
 for(let step=0;step<=steps;step++){const cx=x0+dx*step/steps,cy=y0+dy*step/steps;for(let y=Math.max(0,Math.floor(cy-radius));y<=Math.min(h-1,Math.ceil(cy+radius));y++)for(let x=Math.max(0,Math.floor(cx-radius));x<=Math.min(w-1,Math.ceil(cx+radius));x++)if(Math.hypot(x-cx,y-cy)<=radius)mask[y*w+x]=value}
}
// A tap removes connected background of similar color (not every pixel that
// happens to share that color); the undo/restore brush remains available.
function eraseRegion(mask,rgba,w,h,x,y,tolerance=37){
 const px=Math.max(0,Math.min(w-1,Math.floor(x))),py=Math.max(0,Math.min(h-1,Math.floor(y))),seed=py*w+px;
 const n=w*h,seen=new Uint8Array(n),q=new Int32Array(n),f=features(rgba,w,h);
 const c=[f[seed*3],f[seed*3+1],f[seed*3+2]],limit=tolerance*tolerance;
 let a=0,b=1;q[0]=seed;seen[seed]=1;
 while(a<b){
  const i=q[a++],ix=i%w;mask[i]=0;
  for(const j of [ix?i-1:-1,ix<w-1?i+1:-1,i-w,i+w]){
   if(j<0||j>=n||seen[j])continue;seen[j]=1;
   if(dist(f,j,c)<=limit)q[b++]=j;
  }
 }
 return b;
}
/* U2-NetP uses RGB ImageNet normalization at 320×320. Only the
   saliency mask is inferred; RGB always comes from the original photo. */
function modelInput(rgba,w=320,h=320){
 const n=w*h;if(w!==320||h!==320||rgba.length!==n*4)throw Error('Dimensione modello non valida');
 const out=new Float32Array(n*3),mean=[.485,.456,.406],std=[.229,.224,.225];let max=1;
 for(let i=0;i<n;i++)for(let c=0;c<3;c++)max=Math.max(max,rgba[i*4+c]);
 for(let c=0;c<3;c++)for(let i=0;i<n;i++)out[c*n+i]=(rgba[i*4+c]/max-mean[c])/std[c];
 return out;
}
function saliencyMask(scores,w,h){
 const n=w*h;if(scores.length!==n)throw Error('Maschera modello non valida');
 let lo=Infinity,hi=-Infinity;
 for(const v of scores){if(!Number.isFinite(v))throw Error('Maschera modello non valida');lo=Math.min(lo,v);hi=Math.max(hi,v)}
 const mask=new Uint8Array(n),hard=new Uint8Array(n);
 if(hi-lo<.23||hi<.40)return {mask,accepted:false,reason:'incerto'};
 let foreground=0,background=0,uncertain=0,edges=0,edgeOn=0;
 for(let i=0;i<n;i++){
  const q=(scores[i]-lo)/(hi-lo),t=Math.max(0,Math.min(1,(q-.15)/.70));
  mask[i]=Math.round(255*t*t*(3-2*t));hard[i]=q>.54?255:0;
  if(q>.78)foreground++;else if(q<.22)background++;else uncertain++;
  const x=i%w,y=Math.floor(i/w);
  if(x===0||x===w-1||y===0||y===h-1){edges++;if(q>.45)edgeOn++}
 }
 // Avoid scattered islands, but preserve genuine disconnected leaf details.
 const seen=new Uint8Array(n),queue=new Int32Array(n),sizes=[],support=new Uint8Array(n);let total=0;
 for(let i=0;i<n;i++){
  if(!hard[i]||seen[i])continue;
  let a=0,b=1;queue[0]=i;seen[i]=1;
  while(a<b){
   const v=queue[a++],x=v%w;
   for(const j of [x?v-1:-1,x<w-1?v+1:-1,v-w,v+w])if(j>=0&&j<n&&hard[j]&&!seen[j]){seen[j]=1;queue[b++]=j}
  }
  sizes.push(b);total+=b;
  if(b>=Math.max(10,Math.round(n*.0006)))for(let k=0;k<b;k++)support[queue[k]]=1;
 }
 const largest=sizes.reduce((a,b)=>Math.max(a,b),0);
 // Suppress isolated weak haze and tiny islands, without hardening the
 // natural soft edge. A rejected mask is never displayed automatically.
 let reach=support;
 for(let pass=0;pass<4;pass++){
  const next=reach.slice();
  for(let i=0;i<n;i++)if(!reach[i]){
   const x=i%w;
   if((x&&reach[i-1])||(x<w-1&&reach[i+1])||(i>=w&&reach[i-w])||(i+w<n&&reach[i+w]))next[i]=1;
  }
  reach=next;
 }
 let mass=0,removed=0;
 for(let i=0;i<n;i++){mass+=mask[i];if(!reach[i]){removed+=mask[i];mask[i]=0}}
 const unsupported=removed/Math.max(1,mass);
 const accepted=foreground/n>.035&&foreground/n<.84&&background/n>.11&&uncertain/n<.30&&edgeOn/Math.max(1,edges)<.30&&largest/Math.max(1,total)>.56&&unsupported<.13;
 return {mask,accepted,reason:accepted?'':'incerto',metrics:{foreground:foreground/n,background:background/n,uncertain:uncertain/n,border:edgeOn/Math.max(1,edges),connected:largest/Math.max(1,total),unsupported}};
}
const api={segment,bounds,coverage,brush,eraseRegion,modelInput,saliencyMask};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PlantStickerCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
