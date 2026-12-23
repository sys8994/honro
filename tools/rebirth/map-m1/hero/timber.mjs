// Felled and worked wood: logs, splits, boards, poles, rope.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {add,clamp,cross,curve,dot,frame,len,lerp,mix,mul,Model,noise,rng,round,smooth,square,sub,sweep,TAU,unit} from './kit.mjs';

// The packages stay outside the repository; the folder is the first argument.
const {MeshoptSimplifier}=await import(pathToFileURL(createRequire(path.resolve(process.argv[2]??'.','x.js')).resolve('meshoptimizer')));await MeshoptSimplifier.ready;
export {MeshoptSimplifier};
const rings=[[.667,.255,.142,.205],[.667,.755,.142,.205]];            // fresh cut, weathered cut
const old=[[.875,.125,.112,.112],[.875,.375,.112,.112],[.875,.875,.112,.112]]; // grey ends
const pale=[.632,.758,.362,.234];                                          // riven face, grain along u
const tone=(v,w=1)=>[v*w,v,v/w];

export function log(m,a,b,r0,r1,{q,bark='HR_pine',fresh=0,sides=10,bend=.02,dark=1,ends=true,wrap=null}={}){
  const L=len(sub(b,a)),n=Math.max(2,Math.ceil(L/.55)),[x,,z]=frame(sub(b,a)),seed=q()*90,k=wrap??Math.max(1,Math.round(TAU*r0/.75)),roll=q()*TAU;
  const path=Array.from({length:n+1},(_,i)=>{const t=i/n,w=Math.sin(t*Math.PI);return add(add(mix(a,b,t),x,w*bend*L*(noise(seed,1,1)-.5)*2+bend*L*.4*(noise(t*3,seed,2)-.5)),z,w*bend*L*(noise(seed,5,1)-.5)*2);});
  const v=dark*q.in(.80,1.08),cell=fresh>q()?rings[0]:q()<.5?rings[1]:old[q()*3|0];
  sweep(m,bark,path,{ring:round(sides),size:t=>lerp(r0,r1,t),jitter:(t,j)=>1+.10*(noise(t*L*1.6+seed,j*1.7,3)-.5),roll,uv:(u,l)=>[u*k+seed,l/.75+seed],tint:(t,j)=>tone(v*(.88+.24*noise(t*4+seed,j,7)),q.warm??1),
    caps:ends?{name:cell===rings[0]||cell===rings[1]?'HR_log':'HR_old',cell,tint:tone(fresh?1.0:.82*dark)}:null});
}
// A billet riven from a round: bark on the back, two raw faces.
export function split(m,at,d,length,r,{q,roll=0,arc=TAU/4,age=.5}={}){
  const [x0,y,z0]=frame(d),c=Math.cos(roll),s=Math.sin(roll),x=add(mul(x0,c),z0,s),z=add(mul(z0,c),x0,-s),mid=arc/2,shift=r*.55,cone=q.in(-.012,.012);
  const p=(a,k,e)=>add(add(add(at,y,(e-.5)*length),x,Math.cos(a)*r*k*(1+cone*e*6)-shift),z,Math.sin(a)*r*k);
  const v=lerp(1.02,.62,age)*q.in(.82,1.12),raw=[v*lerp(1.0,.86,age),v*lerp(.95,.90,age),v*lerp(.82,.92,age)],n=arc>2?4:2,u0=q.in(0,.10),v0=q.in(0,.45);
  const mapU=e=>pale[0]+(u0+e*.88)*pale[2],mapV=k=>pale[1]+(v0+k*.5)*pale[3];
  for(const [a,o] of [[-mid,-1],[mid,1]]){
    const nor=mul(add(mul(x,-Math.sin(a)),z,Math.cos(a)),o),ids=[[0,0],[1,0],[1,1],[0,1]].map(([k,e])=>m.vertex('HR_weave',p(a,k,e),nor,[mapU(e),mapV(k)],raw));
    m.face('HR_weave',...(o>0?ids:ids.toReversed()));
  }
  const rows=[];for(let j=0;j<=n;j++){const a=lerp(-mid,mid,j/n),nor=add(mul(x,Math.cos(a)),z,Math.sin(a));rows.push([0,1].map(e=>m.vertex('HR_pine',p(a,1,e),nor,[a*r/.6+v0*3,e*length/.75+u0*9],tone(q.in(.66,.95)))));}
  for(let j=1;j<=n;j++)m.face('HR_pine',rows[j-1][0],rows[j-1][1],rows[j][1],rows[j][0]);
  const cell=rings[age>.45||q()<.4?1:0],spin=q()*TAU;
  for(const e of [0,1]){
    const nor=mul(y,e?1:-1),ids=[m.vertex('HR_log',p(0,0,e),nor,[cell[0],cell[1]],tone(v*.96))];
    for(let j=0;j<=n;j++){const a=lerp(-mid,mid,j/n);ids.push(m.vertex('HR_log',p(a,1,e),nor,[cell[0]+Math.cos(a+spin)*cell[2],cell[1]+Math.sin(a+spin)*cell[3]],tone(v*.96)));}
    m.face('HR_log',...(e?ids.toReversed():ids));
  }
}
// Sawn or hewn plank. Up vector fixes its face.
export function plank(m,a,b,w,h,{q,up=[0,1,0],name='HR_wood',ragged=0,dark=1,warp=.006,segments=null}={}){
  const L=len(sub(b,a)),n=segments??Math.max(1,Math.ceil(L/.6)),seed=q()*50,d=unit(sub(b,a)),side=unit(cross(up,d)),y=cross(d,side),v=dark*q.in(.78,1.1),u0=q(),v0=q();
  const path=Array.from({length:n+1},(_,i)=>{const t=i/n;return add(add(mix(a,b,t),y,warp*L*(noise(t*2,seed,1)-.5)*2),side,warp*L*(noise(t*2,seed,4)-.5));});
  sweep(m,name,path,{up:y,ring:square(.16),soft:false,size:t=>[w/2*(1+.05*(noise(t*3,seed,9)-.5)),h/2],
    uv:(p,l)=>[u0+p*(w+h)*2/1.6,v0+l/1.6],tint:(t,j)=>tone(v*(.9+.2*noise(t*3+seed,j,2))),caps:{name:'HR_old',cell:[...old[q()*3|0].slice(0,2),.10,.10*h/w],tint:tone(v*.86)}});
}
export function pole(m,points,r0,r1,{q,name='HR_heart',sides=7,dark=1,step=.35}={}){
  const path=curve(points,step),seed=q()*70,v=dark*q.in(.8,1.1),k=Math.max(1,Math.round(TAU*r0/.6));
  sweep(m,name,path,{ring:round(sides),size:t=>lerp(r0,r1,t)*(1+.16*(noise(t*9,seed,1)-.5)),uv:(u,l)=>[u*k*.6+seed,l*.9+seed],tint:(t,j)=>tone(v*(.86+.28*noise(t*6,seed,j))),caps:{name:'HR_old',cell:old[q()*3|0],tint:tone(v)}});
}
export function rope(m,points,r,{q,turns=9,strands=2,dark=1,name='HR_thatch',step=.07}={}){
  const path=curve(points,step),n=path.length;let along=[0];for(let i=1;i<n;i++)along.push(along[i-1]+len(sub(path[i],path[i-1])));
  for(let k=0;k<strands;k++){
    let side=null;const strand=path.map((p,i)=>{const d=unit(sub(path[Math.min(n-1,i+1)],path[Math.max(0,i-1)]));side??=frame(d)[0];const x=unit(sub(side,mul(d,dot(side,d))));side=x;const y=cross(d,x),a=-along[i]*turns+k*TAU/strands;return add(add(p,x,Math.cos(a)*r*.55),y,Math.sin(a)*r*.55);});
    sweep(m,name,strand,{ring:round(5),size:()=>r*.62,uv:(u,l)=>[u*.3+k*.3+l*.3,l*1.2],tint:(t,j)=>{const v=dark*(.82+.26*noise(t*40,k,j));return [v,v*.95,v*.83];}});
  }
}

// Meshopt tiers: every loose piece may vanish before the big ones crumble.
export function reduce(simplifier,model,ratio,error=.04){
  const out=new Model();
  for(const [name,p] of model.parts){
    const position=Float32Array.from(p.position),index=Uint32Array.from(p.index);if(!index.length)continue;
    const attributes=new Float32Array(position.length/3*8);for(let i=0;i<position.length/3;i++){attributes.set(p.normal.slice(i*3,i*3+3).map(v=>v*.5),i*8);attributes.set(p.uv.slice(i*2,i*2+2).map(v=>v*.4),i*8+3);attributes.set(p.color.slice(i*3,i*3+3).map(v=>v*.35),i*8+5);}
    const [kept]=simplifier.simplifyWithAttributes(index,position,3,attributes,8,[1,1,1,1,1,1,1,1],null,Math.max(12,Math.floor(index.length*ratio/3)*3),error,['Prune']);
    const d=out.part(name),ids=new Map();
    for(const i of kept){let j=ids.get(i);if(j===undefined){j=d.position.length/3;ids.set(i,j);d.position.push(...p.position.slice(i*3,i*3+3));d.normal.push(...p.normal.slice(i*3,i*3+3));d.uv.push(...p.uv.slice(i*2,i*2+2));d.color.push(...p.color.slice(i*3,i*3+3));}d.index.push(j);}
  }
  return out;
}
export {rings,old,pale,tone};
