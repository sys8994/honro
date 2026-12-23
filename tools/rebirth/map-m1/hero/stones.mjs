// Broken granite: a few random planes, rounded where they meet.
import {add,bakeAO,clamp,fbm,lerp,mix,Model,mul,noise,rng,smooth,TAU,unit,dot,cross,sub,len} from './kit.mjs';

const balls=new Map();
function ball(level){
  if(balls.has(level))return balls.get(level);
  const t=(1+Math.sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit);
  let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let l=0;l<level;l++){const m=new Map(),mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(!m.has(k)){m.set(k,v.length);v.push(unit(add(v[a],v[b])));}return m.get(k);};
    f=f.flatMap(([a,b,c])=>{const d=mid(a,b),e=mid(b,c),g=mid(c,a);return [[a,d,g],[d,b,e],[g,e,c],[d,e,g]];});}
  const r={v,f};balls.set(level,r);return r;
}
// size: half extents. Returns loose points and faces; `dress` turns them into a part.
export function rock(seed,size,{level=2,planes=11,round=.10,rough=.05,flat=0}={}){
  const q=rng(seed*7919+13),P=[];
  for(let i=0;i<planes;i++){const z=lerp(-1,1,(i+.5)/planes),a=i*2.4+q()*1.1,r=Math.sqrt(1-z*z);P.push([unit([Math.cos(a)*r+q.in(-.3,.3),z+q.in(-.3,.3),Math.sin(a)*r+q.in(-.3,.3)]),q.in(.74,1)]);}
  if(flat)P.push([[0,1,0],1-flat*.4],[[0,-1,0],1-flat*.4]);
  const {v,f}=ball(level),pts=v.map(d=>{
    let s=0;for(const [n,h] of P){const c=dot(d,n);if(c>.05)s+=Math.exp(-(h/c)/round);}
    const r=Math.min(1.25,-round*Math.log(s||1e-9)),w=1+(fbm(d[0]*2.1+seed,d[1]*2.1,d[2]*2.1,3)-.5)*rough*4;
    return [d[0]*r*w*size[0],d[1]*r*w*size[1],d[2]*r*w*size[2]];
  });
  return {pts,faces:f};
}
// Box-projected stone skin; vertices split where the projection axis changes.
export function dress(model,name,{pts,faces},{at=p=>p,direct=n=>n,scale=.8,shift=[0,0],tint=()=>[1,1,1]}={}){
  const N=pts.map(()=>[0,0,0]),F=faces.map(([a,b,c])=>{const n=cross(sub(pts[b],pts[a]),sub(pts[c],pts[a]));for(const i of [a,b,c])N[i]=add(N[i],n);return unit(n);});
  const ids=new Map();
  for(const [i,f] of faces.entries()){
    const n=F[i].map(Math.abs),axis=n[0]>n[1]&&n[0]>n[2]?0:n[1]>n[2]?1:2;
    const out=f.map(v=>{const k=v*3+axis;if(!ids.has(k)){const p=pts[v],w=at(p),m=unit(mix(unit(N[v]),F[i],0)),uv=axis===0?[p[2],-p[1]]:axis===1?[p[0],p[2]]:[p[0],-p[1]];
      ids.set(k,model.vertex(name,w,direct(m),[uv[0]*scale+shift[0],uv[1]*scale+shift[1]],tint(w,direct(m))));}return ids.get(k);});
    model.face(name,...out);
  }
  return model;
}
export const granite=(q,{moss=0,dark=1}={})=>{const warm=q.in(.86,1.08),v=q.in(.62,1)*dark;return (p,n)=>{const m=moss*smooth(n[1]+(noise(p[0]*7,p[1]*7,p[2]*7)-.5)*1.1,.35,.95);return mix([v*warm,v*.99,v*.95/warm*.97],[v*.60,v*.74,v*.36],m);};};
export function boulder(model,name,seed,at,size,options={}){
  const q=rng(seed*31+7),yaw=options.yaw??q()*TAU,c=Math.cos(yaw),s=Math.sin(yaw),r=([x,y,z])=>[c*x+s*z,y,c*z-s*x];
  return dress(model,name,rock(seed,size,{level:3,planes:13,round:.07,rough:.05,...options}),{at:p=>add(at,r(p)),direct:r,scale:options.scale??.62,shift:[q(),q()],tint:granite(q,{moss:options.moss??.7,dark:options.dark??1})});
}
