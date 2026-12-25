import {THREE} from '../../../characters/world-api.mjs';
import {add,cross,lerp,Model,mul,noise,rng,round,smooth,square,sweep,unit} from '../m1/hero-mesh.mjs';
import {bridgeModel,ends,grey,strand} from '../m1/hero-span.mjs';

// Wooden bridges of the later chapters, laid by the hand that laid the
// footbridge under the pass, and what is left of one when a span has come down.
export function raise(model,binder,name,own={}){
  const group=new THREE.Group(),made=[];group.name='REBIRTH '+name;
  for(const [key,part] of model.parts){
    const g=new THREE.BufferGeometry();made.push(g);
    for(const [slot,size] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(slot,new THREE.Float32BufferAttribute(part[slot],size));
    g.setIndex(part.index);
    const mesh=new THREE.Mesh(g,own[key]??binder.material(key));mesh.name=group.name;mesh.castShadow=mesh.receiveShadow=true;mesh.raycast=()=>{};group.add(mesh);
  }
  return {group,dispose(){group.removeFromParent();for(const g of made)g.dispose();}};
}
const drawn={timber:'HR_pine',granite:'HR_rock',seop:'HR_needle'};
export function createSpans(packet,ground,binder){
  const links=(packet.cte?.links??[]).filter(l=>l.kind==='bridge'&&l.members&&drawn[l.style]&&binder.material(drawn[l.style]));
  if(!links.length||!binder.material('HR_thatch'))return null;
  const earth=links.some(l=>l.style==='seop')?ground.material('deck'):null;
  const group=new THREE.Group(),all=links.map((l,i)=>raise(l.style==='granite'?slabModel(l,i+2):l.style==='seop'?brushModel(l,i+2):bridgeModel(l,(x,y)=>ground.height(x,y),i+2),binder,l.id,{earth}));
  group.name='REBIRTH spans';for(const s of all)group.add(s.group);
  return {group,owned:new Set(links.map(l=>l.id)),dispose(){group.removeFromParent();for(const s of all)s.dispose();earth?.dispose();}};
}

// 널돌다리: long stones laid from pier to pier, posts and rails cut from the
// same quarry. Every piece stands where the map is solid (`link.members`).
function hewn(m,a,b,[w,h],seed,{up=[0,1,0],cut=.10,moss=0,tone=1}={}){
  const q=rng(3300+seed*13),long=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(2,Math.ceil(long/.4)),s=q()*30,v=q.in(.74,1.02)*tone;
  sweep(m,'HR_rock',Array.from({length:n+1},(_,i)=>a.map((k,c)=>k+(b[c]-k)*i/n)),{ring:square(cut),up,soft:false,size:t=>{const e=Math.min(t,1-t)*long,k=e<.02?.94:1;return [w*k,h*k];},jitter:(t,j)=>1+.055*(noise(t*long*1.7+s,j*1.3,seed)-.5),
    uv:(p,l)=>[p*(w+h)*1.9+s,l*.62+s*.7],tint:(t,j)=>{const g=.80+.34*noise(t*long*.8+s,j*.7,4);return grey(v*g,moss*smooth(noise(t*long*1.1+s,j,9),.42,.7));},caps:{name:'HR_rock',cell:[.31+q()*.3,.4+q()*.3,w*.6,h*.6],tint:grey(v*.86)}});
}
function slabModel(link,seed){
  const {width,length,dir,across,start,endZ,members}=link,m=new Model(),q=rng(7300+seed*17),fall=(endZ[1]-endZ[0])/length,deck=t=>endZ[0]+fall*t;
  const at=(t,u,z)=>[start[0]+dir[0]*t+across[0]*u,deck(t)+z,start[1]+dir[1]*t+across[1]*u];
  let k=0;
  for(let t=-.30;t<length+.25;k++){
    const w=Math.min(q.in(.62,1.08),length+.34-t),mid=t+w/2,lift=q.in(-.012,.004);
    hewn(m,at(mid,-width/2-q.in(.02,.12),lift-.13),at(mid,width/2+q.in(.02,.12),lift-.13+q.in(-.006,.006)),[w/2-.012,.13],seed*40+k,{cut:.07,moss:.35});t+=w;
  }
  for(const [i,p] of members.entries()){
    const t0=p.t,t1=p.t+p.l,z=p.z+p.h/2,n=seed*70+i;
    if(p.kind==='beam')hewn(m,at(t0+.02,p.u,z),at(t1-.02,p.u,z),[p.w/2,p.h/2],n,{moss:.6,tone:.8});
    else if(p.kind==='cross')hewn(m,at(p.t+p.l/2,-p.w/2,z),at(p.t+p.l/2,p.w/2,z),[p.l/2,p.h/2],n,{moss:.6,tone:.8});
    else if(p.kind==='pier'){for(let y=0,c=0;y<p.h-.04;c++){const h=Math.min(q.in(.30,.46),p.h-y),d=.5+q.in(-.05,.05);hewn(m,at(p.t+p.l/2-p.l*d,p.u+q.in(-.03,.03),p.z+y+h/2),at(p.t+p.l/2+p.l*d,p.u+q.in(-.03,.03),p.z+y+h/2),[p.w/2,h/2-.006],n*9+c,{moss:.9,tone:.78});y+=h;}}
    else if(p.kind==='post'){hewn(m,at(p.t+p.l/2,p.u,-.10),at(p.t+p.l/2,p.u,p.h-.10),[p.w/2,p.l/2],n,{up:[dir[0],0,dir[1]],moss:.25});hewn(m,at(p.t+p.l/2,p.u,p.h-.10),at(p.t+p.l/2,p.u,p.h+.045),[p.w*.60,p.l*.60],n+400,{up:[dir[0],0,dir[1]],cut:.34,moss:.4});}
    else hewn(m,at(t0+.03,p.u,z),at(t1-.03,p.u,z),[p.w/2,p.h/2],n,{cut:.16,moss:p.kind==='sill'?.5:.15});
  }
  return m;
}

const DECK=2.55; // metres to which the ground's own lane picture reaches
// 섶다리: forked posts driven into the bed, a few long poles, cut pine boughs laid
// across them and earth trodden in on top. The village lays it again every
// autumn, once the high water is past.
const SPRAYS=[[.02,.40,.235,.665],[.51,.44,.735,.665],[.755,.40,.98,.665]];
function spray(m,at,d,size,q,shade){
  const [u0,v0,u1,v1]=q.pick(SPRAYS),x=unit(cross(d,[q.in(-.5,.5),1,q.in(-.5,.5)])),n=unit(cross(x,d));
  const rows=[0,.5,1].map(t=>[-1,0,1].map(k=>m.vertex('HR_needle',add(add(add(at,d,t*size),x,k*size*.46),n,-Math.abs(k)*size*.12-t*t*size*.16),unit(add(n,mul(x,k*.4))),[lerp(u0,u1,.5+k*.5),lerp(v1,v0,t)],[shade*(.62+.38*t),t*.3,q()])));
  for(const j of [0,1])for(const i of [0,1])m.face('HR_needle',rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]);
}
function brushModel(link,seed){
  const {width,length,dir,across,start,endZ,members}=link,m=new Model(),q=rng(6100+seed*19),half=width/2,fall=(endZ[1]-endZ[0])/length,deck=t=>endZ[0]+fall*t;
  const at=(t,u,z)=>[start[0]+dir[0]*t+across[0]*u,deck(t)+z,start[1]+dir[1]*t+across[1]*u];
  const stick=(path,r0,r1,o={})=>{const s=q()*40,v=o.tone??q.in(.50,.80);sweep(m,o.name??'HR_pine',path,{ring:round(o.sides??8),up:o.up??[0,1,0],size:t=>lerp(r0,r1,t),jitter:(t,j)=>1+.14*(noise(t*4+s,j*1.4,2)-.5),uv:(w,l)=>[w+s,l/.75],tint:t=>grey(v,(o.moss??0)*(1-t)),caps:{name:'HR_old',cell:ends[(s|0)%3],tint:grey(.72)}});};
  for(const p of members)if(p.kind==='pier'){
    const t=p.t+p.l/2,side=Math.sign(p.u),foot=p.z-.18,crotch=-.62,out=side*Math.min(.20,(crotch-foot)*.09);
    if(crotch-foot>.12)stick([at(t+q.in(-.05,.05),p.u+out,foot),at(t+q.in(-.03,.03),p.u+out*.45,lerp(foot,crotch,.55)),at(t,p.u,crotch)],.088,.080,{up:[dir[0],0,dir[1]],moss:.8});
    // The fork the pole was cut for: the crossbeam lies in it.
    for(const k of [-1,1])stick([at(t,p.u,Math.max(foot,crotch-.10)),at(t+k*.085,p.u+q.in(-.02,.02),-.47),at(t+k*q.in(.12,.17),p.u+q.in(-.03,.03),q.in(-.27,-.22))],.066,.042,{up:[across[0],0,across[1]],sides:7});
  }else if(p.kind==='cross')stick([-1,-.4,.4,1].map(k=>at(p.t+p.l/2+q.in(-.03,.03),k*(half+q.in(.10,.30)),-.385+q.in(-.015,.015))),.082,.068);
  for(let k=0;k<5;k++){const u=(k/2-1)*half*.80,flip=k%2,n=Math.ceil(length/1.1)+2;
    stick(Array.from({length:n},(_,i)=>{const t=lerp(-.5,length+.5,i/(n-1)),wild=u+.10*(noise(t*.45+k*7,seed,3)-.5);return at(t,wild,-.245+.03*(noise(t*.6,k*3,seed)-.5)-(t<0||t>length?.10:0));}),flip?.058:.078,flip?.078:.056);}
  // Boughs, butt ends inward, tips over the water.
  for(let t=-.10,k=0;t<length+.10;t+=q.in(.030,.060),k++){
    const side=k%2?1:-1,inner=-side*q.in(-.1,.55)*half,tip=side*(half+q.in(.05,.46)),skew=q.in(-.34,.34),drop=q.in(.03,.20),s=q()*30,v=q.in(.42,.82);
    const path=[0,.35,.72,1].map(e=>at(t+skew*(e-.5),lerp(inner,tip,e),lerp(-.150,-.034,Math.min(1,e*1.35))+q.in(-.022,.026)-drop*e*e*e));
    sweep(m,'HR_twig',path,{ring:round(4),up:[0,1,0],size:e=>lerp(.016,.0055,e),uv:(w,l)=>[w*.2+s,l*.8],tint:()=>grey(v)});
    const end=path[3],d=unit([end[0]-path[2][0],end[1]-path[2][1],end[2]-path[2][2]]);
    if(q()<.62)spray(m,add(end,d,-.05),d,q.in(.15,.27),q,q.in(.42,.80));
    if(q()<.40)spray(m,add(path[2],[0,.012,0]),unit(add(d,[q.in(-.5,.5),.05,q.in(-.5,.5)])),q.in(.14,.22),q,q.in(.36,.66));
  }
  // The trodden earth is the road's own (`ground.material('deck')`: soil, open sky,
  // distance from the line of feet): thickest where people walk, crumbling out
  // between the twigs at the rim.
  const steps=Math.ceil((length+.6)/.11),cols=16,rows=[];
  for(let i=0;i<=steps;i++){
    const t=lerp(-.30,length+.30,i/steps),bare=Math.max(0,-t,t-length),row=[];
    const edge=[-1,1].map(k=>half*1.01-.20*noise(t*1.5+k*9,seed,5)-.13*noise(t*4.3,k*4,seed)-.09*noise(t*11,k*7,seed));
    for(let j=0;j<=cols;j++){
      const e=j/cols*2-1,w=Math.min(1,Math.abs(e)*1.0),u=Math.sign(e)*w*edge[e<0?0:1],rim=smooth(w,.62,1);
      const z=.006-.075*rim*rim-.010*Math.exp(-((u/(half*.34))**2))+.020*(noise(t*2.4,u*2.4,seed)-.5)*(1-rim)+.018*(noise(t*7,u*7,seed+3)-.5)-bare*.16;
      row.push({p:at(t,u,z),c:[lerp(1,.50+.34*noise(t*3.1,u*3.1,seed+7),rim),lerp(1,.62,rim),Math.min(1,Math.abs(u)*.9/DECK)]});
    }
    rows.push(row);
  }
  const mid=(a,b)=>[b.p[0]-a.p[0],b.p[1]-a.p[1],b.p[2]-a.p[2]];
  const ids=rows.map((row,i)=>row.map((c,j)=>{const a=mid(rows[Math.max(0,i-1)][j],rows[Math.min(steps,i+1)][j]),b=mid(row[Math.max(0,j-1)],row[Math.min(cols,j+1)]);let n=unit(cross(b,a));if(n[1]<0)n=mul(n,-1);return m.vertex('earth',c.p,n,[0,0],c.c);}));
  const p0=rows[0][3].p,p1=rows[0][4].p,p2=rows[1][3].p,up=cross([p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],[p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]])[1]>0;
  for(let i=0;i<steps;i++)for(let j=0;j<cols;j++){const [a,b,c,d]=[ids[i][j],ids[i][j+1],ids[i+1][j+1],ids[i+1][j]];if(up)m.face('earth',a,b,c,d);else m.face('earth',a,d,c,b);}
  return m;
}

// Freshly torn: under the grey skin the wood is still white.
const RAW=[1.62,1.22,.80],DEEP=[.95,.62,.36];
function splinters(m,at,along,r,q){
  const d=unit(along),side=unit(Math.abs(d[1])>.9?[d[1],-d[0],0]:[-d[2],0,d[0]]),up=[d[1]*side[2]-d[2]*side[1],d[2]*side[0]-d[0]*side[2],d[0]*side[1]-d[1]*side[0]];
  for(let i=0;i<12;i++){
    const a=i*2.4+q()*.5,rho=r*Math.sqrt((i+.5)/12)*.88,foot=add(add(at,side,Math.cos(a)*rho),up,Math.sin(a)*rho),long=(.16+.52*q()**1.6)*(1-.35*rho/r)*(r/.2),thick=r*(.20+.16*q());
    const tip=add(add(add(foot,d,long),side,Math.cos(a)*.04*q()),up,Math.sin(a)*.04*q()-.02*q());
    sweep(m,'HR_heart',[add(foot,d,-.16),add(foot,d,long*.45),tip],{ring:round(4),up,size:t=>[thick*(1-t)**.8+.003,thick*.55*(1-t)**.8+.003],uv:(w,l)=>[w*.16+i*.21,l*.9+i*.37],tint:t=>[0,1,2].map(k=>lerp(DEEP[k],RAW[k],smooth(t,0,.5)))});
  }
}
// A felled pine from `a` to `b`; `torn` says which ends came away by force.
export function log(m,a,b,r,seed,{torn=[false,false],bend=0,taper=.86}={}){
  const q=rng(5200+seed*31),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],long=Math.hypot(...d),n=Math.max(4,Math.ceil(long/.55)),s=q()*50;
  const path=Array.from({length:n+1},(_,i)=>{const t=i/n;return [a[0]+d[0]*t+.03*(noise(t*5+s,1,1)-.5),a[1]+d[1]*t-4*t*(1-t)*bend,a[2]+d[2]*t+.03*(noise(t*5+s,9,1)-.5)];});
  const end=(t,k)=>torn[k]?lerp(.62,1,smooth(k?1-t:t,0,.35/long)):1;
  sweep(m,'HR_pine',path,{ring:round(11),up:Math.abs(d[1]/long)>.9?[1,0,0]:[0,1,0],size:t=>r*lerp(1.06,taper,t)*end(t,0)*end(t,1),jitter:(t,j)=>1+.10*(noise(t*long*.9+s,j*1.7,3)-.5)+(torn[0]&&t<.02||torn[1]&&t>.98?.4*(noise(j*1.3+s,2,2)-.5):0),uv:(w,l)=>[w*2+s,l/.75],
    tint:(t,j)=>grey((j>=1&&j<=5?.50:.34+.10*noise(t*long*2.3,seed,4))*1.35,.5*smooth(noise(t*5+s,j*.8,6),.55,.8)),caps:{name:'HR_old',cell:ends[seed%3],tint:grey(.62)}});
  if(torn[0])splinters(m,add(a,d,.03/long),d.map(v=>-v),r*.70,q);
  if(torn[1])splinters(m,add(b,d,-.03/long),d,r*.62,q);
}
// A split log, flat side towards `face`.
export function board(m,a,b,face,seed,{half=.12,deep=.095,torn=false}={}){
  const q=rng(8100+seed*17),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],long=Math.hypot(...d),s=q()*40,v=q.in(.62,.98),ring=[[1,.0],[.94,1],[-.94,1],[-1,.0],[-.72,-.75],[0,-1.05],[.72,-.75]];
  sweep(m,'HR_heart',Array.from({length:6},(_,j)=>a.map((k,i)=>k+d[i]*j/5)),{ring,up:face,soft:false,size:t=>[half*(torn?1-.75*smooth(t,.80,1):1),deep*.5*(torn?1-.6*smooth(t,.85,1):1)],jitter:(e,j)=>1+.05*(noise(e*3+s,j,2)-.5),uv:(p,l)=>[p+s,l*.85+s],
    tint:(e,j)=>{const top=j===1||j===2,raw=torn?smooth(e,.80,.98):0,g=grey(v*(top?.88+.24*noise(e*4+s,j,1):.42),.25*noise(e*6+s,j,7));return g.map((k,i)=>lerp(k,RAW[i]*.8,raw));},caps:{name:'HR_old',cell:[...ends[seed%3].slice(0,2),.10,.055],tint:torn?RAW:grey(v*.78)}});
  if(torn&&long>.6)splinters(m,add(a,d,.99),d,half*.55,q);
}
export const rope=(m,points,r=.017,tone=.80)=>strand(m,points,r,24,tone);

export {add,lerp,Model,rng,round,sweep};
