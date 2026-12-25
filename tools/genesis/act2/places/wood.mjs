// Living and dead trees of act 2: limbs melted into one skin, thin wood as rods.
import {add,clamp,cross,curve,dot,fbm,frame,len,lerp,mix,Model,mul,noise,rng,round,smooth,sub,sweep,TAU,unit,MeshoptSimplifier,range,woods} from './lib.mjs';
import {largest,meshField,Wood} from '../../../rebirth/map-m1/hero/sdf.mjs';

const tri=x=>{const f=((x%2)+2)%2;return f>1?2-f:f;};
export const limb=(pts,o={})=>({pts:curve(pts,o.step??.18).map(p=>[p[0],p[1],p[2],Math.max(.012,p[3])]),tiles:o.tiles??2,k:o.k??.2,...o});
// Ridged bark: long plates that part and meet.
export const plates=({deep=1,fine=1,burls=[]}={})=>(x,y,z,r)=>{
  const bend=1.5*noise(y*.55,x*.8,z*.8);let d=(fbm(x*.95+3,y*.75,z*.95,3)-.5)*.13;
  d+=((1-Math.abs(2*noise(x*3+bend,y*.52,z*3)-1))**1.6-.35)*.085*deep;d+=((1-Math.abs(2*noise(x*7+bend*2,y*1.2,z*7)-1))**2-.3)*.035*fine;
  d*=Math.min(1,.10+r/.34);
  for(const [a,b,c,s] of burls){const q=Math.hypot(x-a,(y-b)*1.1,z-c);if(q<s*2)d+=s*.6*(1-smooth(q,s*.25,s*1.5))*(.8+.5*noise(x*8,y*8,z*8));}
  return d;
};
// mode 'bark' tiles the bark picture round the limb, 'bare' takes silver wood.
export function skin(model,name,strands,{h=.05,tris=6000,error=.02,relief=plates(),carve=[],tint=()=>[1,1,1],mode='bark',kind='grey',flow=1}={}){
  const field=new Wood(strands,{relief,carve}),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(const s of strands)for(const p of s.pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]-p[3]-.25);hi[i]=Math.max(hi[i],p[i]+p[3]+.25);}
  const near=(p,r)=>field.near(p,r),raw=largest(meshField((x,y,z,l)=>field.distance(x,y,z,l),near,[lo,hi],h));
  const P=raw.position,cells=new Map(),listAt=(x,y,z)=>{const a=Math.floor(x/.4),b=Math.floor(y/.4),c=Math.floor(z/.4),k=a+','+b+','+c;let l=cells.get(k);if(!l)cells.set(k,l=field.near([(a+.5)*.4,(b+.5)*.4,(c+.5)*.4],1.0));return l;};
  for(let i=0;i<P.length;i+=3){const l=listAt(P[i],P[i+1],P[i+2]),d=field.distance(P[i],P[i+1],P[i+2],l),g=field.gradient(P[i],P[i+1],P[i+2],l);for(let a=0;a<3;a++)P[i+a]-=g[a]*clamp(d,-h*.6,h*.6);}
  const index=MeshoptSimplifier.simplify(raw.index,P,3,Math.min(raw.index.length,tris*3),error,['LockBorder'])[0],at=i=>[P[i*3],P[i*3+1],P[i*3+2]],made=new Map(),[u0,uw]=woods[kind];
  const ranks=new Map(),rank=i=>{let r=ranks.get(i);if(!r){const p=at(i),l=listAt(...p);r=new Map([...new Set(l.map(k=>field.who[k]))].map(id=>[id,field.bark(id,p,l)]));ranks.set(i,r);}return r;};
  for(let i=0;i<index.length;i+=3){
    const v=[index[i],index[i+1],index[i+2]],score=new Map();for(const k of v)for(const [id,b] of rank(k))score.set(id,(score.get(id)??0)+Math.exp(-Math.max(0,b.d)/.08));
    const id=[...score].sort((a,b)=>b[1]-a[1])[0][0],f=v.map(k=>rank(k).get(id)??field.bark(id,at(k),listAt(...at(k)))),base=f[0].turn,turns=f.map(q=>q.turn-Math.round((q.turn-base)/q.tiles)*q.tiles);
    const ids=v.map((k,j)=>{const key=k+','+id+','+Math.round(turns[j]*64);let n=made.get(key);if(n===undefined){const p=at(k),g=field.gradient(...p,listAt(...p),.03),s=field.strands[id];
      const uv=mode==='bark'?[turns[j]+id*.37,f[j].flow*flow]:[u0+uw*tri(turns[j]+id*.29),f[j].along*.52+id*.17];
      n=model.vertex(name,p,g,uv,tint(p,g,s,f[j]));made.set(key,n);}return n;});
    if(ids[0]!==ids[1]&&ids[1]!==ids[2]&&ids[0]!==ids[2])model.face(name,...ids);
  }
  return {field,listAt};
}
// Thin wood as tapering rods.
export function rod(model,name,pts,{sides=4,tint=()=>[1,1,1],mode='bark',kind='grey',step=.35}={}){
  const path=curve(pts.map(p=>p.slice(0,3)),step),n=path.length,r=t=>{const x=t*(pts.length-1),i=Math.min(pts.length-2,x|0);return Math.max(.004,lerp(pts[i][3],pts[i+1][3],x-i));},[u0,uw]=woods[kind],s=pts[0][0]*3.1+pts[0][1];
  sweep(model,name,path,{ring:round(sides),size:r,uv:mode==='bark'?(u,l)=>[u+s,l*.9]:(u,l)=>[u0+uw*tri(u*2+s),l*.52+s],tint:(t,j,p)=>tint(p,[0,0,0])});
}
// Side shoots along a limb: alternate, turning towards the light.
export function shoots(parent,q,{from=.4,to=.97,gap=.5,angle=.85,length=1,taper=.6,lift=.3,wild=.26,thick=.55,min=.012,n=5,out=null,droop=0}={}){
  const L=parent.pts,total=[0];for(let i=1;i<L.length;i++)total.push(total[i-1]+len(sub(L[i],L[i-1])));const end=total.at(-1),list=[];let roll=q()*TAU;
  for(let s=from*end+q()*gap*.5;s<to*end;s+=gap*q.in(.7,1.35)){
    const i=Math.max(1,total.findIndex(v=>v>=s)),p=L[i],d=unit(sub(L[Math.min(L.length-1,i+1)],L[i-1])),t=s/end,[x,,z]=frame(d);roll+=2.4+q.in(-.5,.5);
    const w=add(mul(x,Math.cos(roll)),z,Math.sin(roll)),a=angle*q.in(.75,1.25);let g=unit(add(add(add(mul(d,Math.cos(a)),w,Math.sin(a)),[0,1,0],lift),out?out(p):[0,0,0]));
    const reach=length*lerp(1,1-taper,t)*q.in(.65,1.2),r=Math.max(min,Math.min(p[3]*thick,reach*.05)),pts=[[p[0],p[1],p[2],r*1.15]];let at=p;
    for(let j=1;j<=n;j++){g=unit([g[0]+q.in(-wild,wild),g[1]+q.in(-wild,wild)*.7-droop*j/n,g[2]+q.in(-wild,wild)]);at=add(at,g,reach/n);pts.push([at[0],at[1],at[2],lerp(r,min*.45,(j/n)**.8)]);}
    list.push({pts,d:g,seed:q()*1e6|0});
  }
  return list;
}
// A crossed pair of picture cards standing on a twig. Colour: shade, sway, hue.
export function card(model,name,at,d,size,cell,{q,roll=0,cross:pair=1,shade=1,sway=.5,hue=.5,centre=[0,0,0],aspect=1,pivot=0,soft=.7}={}){
  const [x0,y,z0]=frame(d,roll),[u0,v0,u1,v1]=cell;
  for(let k=0;k<pair;k++){
    const a=k*Math.PI/pair,x=add(mul(x0,Math.cos(a)),z0,Math.sin(a)),w=size*aspect;
    const P=(i,j)=>add(add(at,x,(i-.5)*w),y,(j-pivot)*size),pts=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>[P(i,j),[lerp(u0,u1,i),lerp(v1,v0,j)],j]);
    const face=unit(cross(sub(pts[1][0],pts[0][0]),sub(pts[3][0],pts[0][0])));
    const ids=pts.map(([p,uv,j])=>{const away=unit(sub(p,centre)),n=unit(add(mul(face,dot(face,away)<0?-(1-soft):1-soft),away,soft));return model.vertex(name,p,n,uv,[shade,sway*(.35+.65*j),hue]);});
    model.face(name,...ids);
  }
}
export {tri};
