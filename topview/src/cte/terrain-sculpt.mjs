// CTE-X2 pilot: bounded body-local scalar field, not a map-wide voxel grid.
// Authoritative source = base primitive + ordered metric operations. All consumers
// receive the same outward-wound, deterministic XYZ mesh. Negative = solid.
import {terrainNoise,terrainFade} from './terrain-noise.mjs';

const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a);
const unit=a=>mul(a,1/norm(a));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const vec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const ok=(condition,message)=>{if(!condition)throw Error('CTE-X2: '+message);};
const key=p=>p.map(v=>Math.round(v*1e8)).join(',');
export const faceKey=face=>face.map(key).sort().join('|');

function noise3(seed,p,scale){
  const [x,y,z]=mul(p,1/scale),k=Math.floor(z),t=terrainFade(z-k);
  return mix(terrainNoise((seed^Math.imul(k,0x9e3779b9))>>>0,x,y),
    terrainNoise((seed^Math.imul(k+1,0x9e3779b9))>>>0,x,y),t);
}
function primitive(base,p){
  const q=sub(p,base.center);
  if(base.shape==='ellipsoid')return (Math.hypot(...q.map((v,i)=>v/base.half[i]))-1)*Math.min(...base.half);
  const d=q.map((v,i)=>Math.abs(v)-base.half[i]);
  return Math.hypot(...d.map(v=>Math.max(0,v)))+Math.min(0,Math.max(...d));
}
function validateOperation(op){
  ok(['push','pull','smooth'].includes(op.tool)&&['circle','square'].includes(op.shape),'invalid brush type');
  ok(vec(op.center)&&vec(op.direction)&&norm(op.direction)>.99&&norm(op.direction)<1.01,'invalid brush frame');
  ok(vec(op.normal)&&norm(op.normal)>.99&&norm(op.normal)<1.01,'invalid outward normal');
  ok(Number.isFinite(op.radius)&&op.radius>=.2&&op.radius<=8&&Number.isFinite(op.depth)&&op.depth>=.05&&op.depth<=12,'invalid metric brush size');
  ok(Number.isFinite(op.softness)&&op.softness>=0&&op.softness<=1&&Number.isFinite(op.randomness)&&op.randomness>=0&&op.randomness<=1,'invalid brush softness/randomness');
  ok(Number.isInteger(op.seed)&&op.seed>=0&&op.seed<=0xffffffff&&Number.isFinite(op.variationMeters)&&op.variationMeters>=.1&&op.variationMeters<=64,'invalid seed/variation');
  ok(op.allowThrough===undefined||typeof op.allowThrough==='boolean','invalid through flag');
}
function brushFrame(op){
  const d=unit(op.direction),u=unit(cross(d,Math.abs(d[2])<.9?[0,0,1]:[1,0,0]));
  return {d,u,v:cross(d,u)};
}
function brushField(op,p,step,{d,u,v}){
  const q=sub(p,op.center),along=dot(q,d);
  const x=dot(q,u),y=dot(q,v);
  const radial=op.shape==='circle'?Math.hypot(x,y):Math.max(Math.abs(x),Math.abs(y));
  const pad=step*1.5,lo=-pad,hi=op.depth;
  // Bounded coherent edge modulation. Cap and radius have independent metric units.
  const perturb=op.randomness===0?0:op.randomness*noise3(op.seed,p,op.variationMeters)*Math.min(op.radius*.22,op.depth*.2);
  return Math.max(radial-op.radius-perturb,lo-along,along-hi);
}
function smin(a,b,k){
  if(k<=0)return Math.min(a,b);
  const h=Math.max(k-Math.abs(a-b),0)/k;
  return Math.min(a,b)-h*h*k*.25;
}
// Conservative bound on every sample that can change. Noise is bounded by
// [-1,1], and smooth CSG is applied only when b<=k. Include a sample halo
// for floating-point rounding. This prunes operation evaluation, NOT the
// domain or the shared-edge mesher. No changed-field approximation.
function operationBounds(op,step,k,frame,origin,n){
  const radial=op.radius+op.randomness*Math.min(op.radius*.22,op.depth*.2)+k;
  const lo=-step*1.5-k,hi=op.depth+k;
  return origin.map((originValue,i)=>{
    let a,b;
    if(op.tool==='smooth'){
      a=op.center[i]-op.radius;b=op.center[i]+op.radius;
    }else{
      const {d,u,v}=frame;
      const width=radial*(op.shape==='circle'?Math.hypot(u[i],v[i]):Math.abs(u[i])+Math.abs(v[i]));
      a=op.center[i]+Math.min(d[i]*lo,d[i]*hi)-width;
      b=op.center[i]+Math.max(d[i]*lo,d[i]*hi)+width;
    }
    return [Math.max(0,Math.floor((a-originValue)/step)-1),Math.min(n[i],Math.ceil((b-originValue)/step)+1)];
  });
}
function grid(body){
  ok(body&&/^[a-z0-9][a-z0-9-]*$/.test(body.id)&&body.version===1,'invalid body identity/version');
  const {domain,base,step,ops}=body;
  ok(Array.isArray(domain)&&domain.length===2&&domain.every(vec)&&domain[0].every((v,i)=>v<domain[1][i]),'invalid body bounds');
  ok(Number.isFinite(step)&&step>=.2&&step<=.5,'invalid local resolution');
  ok(base&&['box','ellipsoid'].includes(base.shape)&&vec(base.center)&&vec(base.half)&&base.half.every(v=>v>=step),'invalid body base');
  ok(Array.isArray(ops)&&ops.length<=96,'operation budget');
  const lo=domain[0],n=sub(domain[1],lo).map(v=>Math.ceil(v/step));
  const size=(n[0]+1)*(n[1]+1)*(n[2]+1);
  ok(size<=180000&&n.every(v=>v>=3),'local sample budget exceeded');
  const sx=n[0]+1,sy=n[1]+1,idx=(x,y,z)=>x+sx*(y+sy*z);
  const at=(x,y,z)=>add(lo,mul([x,y,z],step));
  let values=new Float64Array(size);
  for(let z=0;z<=n[2];z++)for(let y=0;y<=n[1];y++)for(let x=0;x<=n[0];x++)
    values[idx(x,y,z)]=primitive(base,at(x,y,z));
  for(const op of ops){
    validateOperation(op);
    const next=op.tool==='smooth'?values.slice():values;
    const k=op.softness*Math.min(step*2,op.radius*.35);
    const frame=brushFrame(op),[[x0,x1],[y0,y1],[z0,z1]]=operationBounds(op,step,k,frame,lo,n);
    for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const p=at(x,y,z),i=idx(x,y,z),old=values[i];
      if(op.tool==='smooth'){
        if(x===0||y===0||z===0||x===n[0]||y===n[1]||z===n[2])continue;
        const r=norm(sub(p,op.center))/op.radius;
        if(r>=1)continue;
        const average=(values[i-1]+values[i+1]+values[i-sx]+values[i+sx]+values[i-sx*sy]+values[i+sx*sy])/6;
        next[i]=mix(old,average,clamp(op.depth/step,0,1)*(.25+.75*op.softness)*terrainFade(1-r));
      }else{
        const b=brushField(op,p,step,frame);
        if(b>k)continue;
        next[i]=op.tool==='pull'?smin(old,b,k):-smin(-old,b,k);
      }
    }
    values=next;
  }
  // Never silently clip solids at the pilot body domain.
  for(let z=0;z<=n[2];z++)for(let y=0;y<=n[1];y++)for(let x=0;x<=n[0];x++){
    const i=idx(x,y,z),f=values[i];
    if(x===0||y===0||z===0||x===n[0]||y===n[1]||z===n[2])ok(f>step*.02,'body hits local domain; enlarge domain before editing');
    if(Math.abs(f)<step*.005)values[i]=f<0?-step*.005:step*.005;
  }
  return {n,idx,at,values};
}
const corners=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
// All cubes use the same face diagonals. Edge interpolation is cached by lattice
// endpoints so adjacent tetrahedra emit exactly identical positions.
const tetra=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
export function meshTerrainBody(body){
  const {n,idx,at,values}=grid(body),faces=[],edges=new Map();
  const mean=vs=>mul(vs.reduce((a,v)=>add(a,v.p),[0,0,0]),1/vs.length);
  const edge=(a,b)=>{
    if(a.i>b.i)[a,b]=[b,a];
    const k=a.i+':'+b.i;
    let p=edges.get(k);
    if(!p){
      const t=a.f/(a.f-b.f);
      p=a.p.map((v,i)=>mix(v,b.p[i],t));
      edges.set(k,p);
    }
    return p;
  };
  const emit=(a,b,c,out)=>{
    const normal=cross(sub(b,a),sub(c,a));
    ok(norm(normal)>1e-12,'degenerate local triangle');
    faces.push(dot(normal,out)>0?[a,b,c]:[a,c,b]);
  };
  for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++){
    const vs=corners.map(([a,b,c])=>{const i=idx(x+a,y+b,z+c);return {i,p:at(x+a,y+b,z+c),f:values[i]};});
    if(vs.every(v=>v.f>0)||vs.every(v=>v.f<0))continue;
    for(const ids of tetra){
      const negative=ids.map(i=>vs[i]).filter(v=>v.f<0),positive=ids.map(i=>vs[i]).filter(v=>v.f>0);
      if(!negative.length||!positive.length)continue;
      const out=sub(mean(positive),mean(negative));
      if(negative.length===1||positive.length===1){
        const [one,many]=negative.length===1?[negative,positive]:[positive,negative];
        emit(...many.map(v=>edge(one[0],v)),out);
      }else{
        const [a,b]=negative,[c,d]=positive;
        const p=edge(a,c),q=edge(a,d),r=edge(b,d),s=edge(b,c);
        emit(p,q,r,out);emit(p,r,s,out);
      }
    }
  }
  ok(faces.length>0,'operation removes entire body');
  return faces;
}
export function makeTerrainBody(id,center,half,{shape='box',step=.35,margin=2.1}={}){
  return {version:1,id,step,domain:[center.map((v,i)=>v-half[i]-margin-.013),
    center.map((v,i)=>v+half[i]+margin+.017)],base:{shape,center:[...center],half:[...half]},ops:[]};
}
// Both GUI and CLI must use this transaction, including its opposite-face guard.
// Removed and added triangles are computed from the actual meshes (not a screen
// circle). A stroke that touches a reverse-facing surface is rejected unless
// the author explicitly enables through/topology operations.
export function previewTerrainSculpt(body,operation,before=meshTerrainBody(body)){
  validateOperation(operation);
  const candidate={...body,ops:[...body.ops,structuredClone(operation)]},after=meshTerrainBody(candidate);
  const priorKeys=new Set(before.map(faceKey)),nextKeys=new Set(after.map(faceKey));
  const removed=before.filter(f=>!nextKeys.has(faceKey(f))),added=after.filter(f=>!priorKeys.has(faceKey(f)));
  const reverse=removed.some(([a,b,c])=>dot(unit(cross(sub(b,a),sub(c,a))),operation.normal)<-.25);
  return {candidate,after,removed,added,blocked:reverse&&!operation.allowThrough};
}
export function applyTerrainSculpt(body,operation){
  const p=previewTerrainSculpt(body,operation);
  ok(!p.blocked,'opposite surface protected; explicitly enable through edit');
  return p.removed.length||p.added.length?p.candidate:body;
}
