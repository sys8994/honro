// CTE-X2 pilot: bounded body-local scalar field, not a map-wide voxel grid.
// Authoritative source = base primitive + ordered metric operations. All consumers
// receive the same outward-wound, deterministic XYZ mesh. Negative = solid.
import {terrainNoise,terrainFade} from './terrain-noise.mjs';
import {rockSurfaceProfile,rockProfileField} from './rock-surface.mjs';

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
// X4 macro recipes are evaluated by the SAME scalar field/closed-body emitter.
// Coarse metric pitch is body-local; no map-wide volume or render-only terrain.
const macroShape=base=>['island','cavern'].includes(base?.shape);
function macroField(base,p){
  const q=p.map((v,i)=>(v-base.center[i])/base.half[i]);
  const a=base.variation,seed=base.seed;
  const perturb=(s,v)=>a*(.095*noise3(s,v,.55)+.025*noise3(s^0x6ceca3,v,.23));
  const scale=Math.min(...base.half);
  if(base.shape==='island'){
    // Broad shoulders, uneven flat-ish crest, tapered but non-pointed underside.
    const taper=1-.34*Math.max(0,-q[2]);
    const r=Math.hypot(q[0],q[1])/Math.max(.48,taper);
    const power=q[2]>=0?3.4:1.65;
    return (Math.pow(Math.pow(r,2.4)+Math.pow(Math.abs(q[2]),power),1/2.4)-1+perturb(seed,q))*scale;
  }
  const outer=Math.hypot(...q)-1+perturb(seed,q)*.6;
  // A closed natural shell. Inner void is a separate isosurface with opposite
  // winding. Pillars and hanging rock are subtracted from the void, NOT props.
  const v=[(q[0]-.025)/.74,(q[1]+.025)/.72,(q[2]-.015)/.73];
  let cavity=Math.pow(Math.pow(Math.hypot(v[0],v[1]),2.5)+Math.pow(Math.abs(v[2]),2.7),1/2.5)-1+perturb(seed^0x4f9c83,v);
  for(const f of base.features??[]){
    const z=q[2],span=f.top-f.bottom;
    const t=clamp((z-f.bottom)/span,0,1);
    const rad=f.radius*(f.kind==='column'?.72+.28*Math.abs(2*t-1):.20+.80*t);
    const dx=q[0]-f.x-.035*Math.sin(t*3+f.phase),dy=q[1]-f.y-.028*Math.cos(t*4+f.phase);
    const stone=Math.max(Math.hypot(dx,dy)-rad,f.bottom-z,z-f.top);
    cavity=Math.max(cavity,-stone);
  }
  return Math.max(outer,-cavity)*scale;
}
function macroFieldV2(base){
  // Body-local large fracture planes: fixed per body, not per node. Deliberately low frequency.
  const seed=base.seed,a=base.variation,phase=terrainNoise(seed,1.9,3.4)*Math.PI;
  const planes=Array.from({length:8},(_,i)=>{const ang=phase+i*Math.PI/4+.12*terrainNoise(seed^79,i+.2,2.1);return [Math.cos(ang),Math.sin(ang),1+.10*a*terrainNoise(seed^31,i+.4,5.7)];});
  const scale=Math.min(...base.half),dx=.11*a*terrainNoise(seed,3.3,1.2),dy=.10*a*terrainNoise(seed,2.1,7.4);
  const radial=(x,y)=>Math.max(...planes.map(([c,s,k])=>(c*x+s*y)*k))/.96;
  const hull=(q,power=2.6)=>Math.pow(Math.pow(Math.max(0,radial(q[0],q[1])),power)+Math.pow(Math.abs(q[2]),power),1/power)-1;
  return p=>{
    const q=p.map((v,i)=>(v-base.center[i])/base.half[i]);
    const [x,y,z]=q;
    const u=x-dx*z,v=y-dy*z,wide=.035*a*noise3(seed,q,.78);
    // Opt-in joints of a mountain massif. The shape is evaluated on the
    // ordinary X4 solid grid, before any hand brush or rock profile.
    if(base.outcrop){
      const {kind,lean}=base.outcrop;
      if(kind==='stone-arch'||kind==='shelf'){
        const arch=kind==='stone-arch',along=x*x;
        const crest=arch?.94-.78*along+.052*x+.045*a*Math.sin(x*8+phase):.87+.12*x-.16*along;
        const soffit=arch?.12-1.33*along+.09*a*Math.sin(x*7+phase):-.56+.42*x;
        const rim=radial(x,(y-.17*a*Math.sin(3*x+phase))*(arch?1.22-.38*along:1))-.99;
        const bevel=Math.max(0,rim+.23);
        return (Math.max(rim,z-crest+.64*bevel+.09*y,soffit-z+.94*bevel)+wide*1.5)*scale;
      }
      const t=(z+1)*.5,wall=kind==='wall';
      const xx=u-lean*z,yy=v-.08*a*Math.sin(4*t+phase);
      const flute=Math.cos((wall?9:5)*Math.atan2(yy,xx)+phase+.46*z);
      const waist=1-.26*t-.12*Math.sin(4.5*t)+a*(.109*flute+.066*Math.sin(z*7+phase))
        -.21*Math.max(0,z-.35);
      const flank=radial(xx,yy)-waist;
      // Offset the crown and step the shoulders rather than round the cap.
      const ridge=.95-.18*xx-.10*yy-.24*Math.max(0,xx+.24)
        -a*(wall?.36:.2)*(.5+.5*Math.sin(8*xx+phase+yy));
      return (Math.max(flank,z-ridge+Math.max(0,flank+.18)*.92,-z-.96)+wide*1.65)*scale;
    }
    if(base.shape==='island'){
      const shoulder=1-.28*Math.max(0,-z),r=radial(u/shoulder,v/shoulder);
      const cap=z>=0?z*(1+.10*a*u-.06*a*v):(-z)*(1+.18*a*v+.06*a*u);
      // An irregular stepped shoulder, broad upper bed and offset lower buttress.
      const curved=Math.pow(Math.pow(Math.max(0,r),2.8)+Math.pow(Math.max(0,cap),z>=0?4.8:2.0),1/2.8)-1;
      const buttress=Math.max(r*.82+Math.max(0,-z)*.46-.90,cap-.99);
      return (mix(curved,Math.max(curved,buttress),.52)+wide)*scale;
    }
    const outer=mix(Math.hypot(x,y,z)-1,hull([u,v,z]),.30)+wide*.45;
    // Vary room width, height and centre slowly along its length. Keep the closed shell.
    const room=terrainNoise(seed^0x4f9c83,x*1.4+.27,1.8);
    const bend=.08*a*terrainNoise(seed^0x1b53,x*1.5+.4,6.7);
    const w=.72+.085*a*room,h=.70+.07*a*room;
    const c=[(x-.025)/.74,(y+.025-bend)/w,(z-.015-.045*a*room)/h];
    let cavity=mix(Math.pow(Math.pow(Math.hypot(c[0],c[1]),2.5)+Math.pow(Math.abs(c[2]),2.7),1/2.5)-1,hull(c,2.7),.24)+wide;
    for(const f of base.features??[]){
      const t=clamp((z-f.bottom)/(f.top-f.bottom),0,1),bendX=.035*Math.sin(t*3+f.phase),bendY=.028*Math.cos(t*4+f.phase);
      const radialSize=f.radius*(f.kind==='column'?.58+.42*Math.abs(2*t-1):.13+.87*t);
      const stone=Math.max(radial(x-f.x-bendX,y-f.y-bendY)-radialSize,f.bottom-z,z-f.top);
      cavity=Math.max(cavity,-stone);
    }
    return Math.max(outer,-cavity)*scale;
  };
}
function primitive(base,p){
  if(macroShape(base))return macroField(base,p);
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
// Raw base-field samples are immutable. A sculpt stroke clones and modifies
// only its own body-local array; the geological base is not resampled each drag.
const baseFieldCache=new Map();
let baseCachedSamples=0;
function bodyGrid(body){
  ok(body&&/^[a-z0-9][a-z0-9-]*$/.test(body.id)&&body.version===1,'invalid body identity/version');
  const {domain,base,step,ops}=body;
  ok(Array.isArray(domain)&&domain.length===2&&domain.every(vec)&&domain[0].every((v,i)=>v<domain[1][i]),'invalid body bounds');
  // X6: embedded and scenic rock are large forms; they may use the macro pitch range.
  ok(Number.isFinite(step)&&step>=.2&&step<=(macroShape(base)||body.embed===true||body.scenic===true?4:.5),'invalid local resolution');
  ok(base&&['box','ellipsoid','island','cavern'].includes(base.shape)&&vec(base.center)&&vec(base.half)&&base.half.every(v=>v>=step),'invalid body base');
  if(macroShape(base)){
    if(base.outcrop!==undefined)ok(base.shape==='island'&&base.artVersion===2&&
      ['stone-arch','shelf','spire','wall'].includes(base.outcrop?.kind)&&
      Number.isFinite(base.outcrop.lean)&&Math.abs(base.outcrop.lean)<=.45,'invalid outcrop');
    ok(base.artVersion===undefined||base.artVersion===2,'unsupported macro art version');
    ok(Number.isInteger(base.seed)&&base.seed>=0&&base.seed<=0xffffffff&&Number.isFinite(base.variation)&&base.variation>=0&&base.variation<=1,'invalid macro recipe seed/variation');
    ok((base.features??[]).length<=24&&Array.isArray(base.features??[])&&(base.features??[]).every(f=>['column','hanging'].includes(f.kind)&&[f.x,f.y,f.radius,f.bottom,f.top,f.phase].every(Number.isFinite)&&f.radius>0&&f.top>f.bottom),'invalid cave feature');
  }
  ok(Array.isArray(ops)&&ops.length<=96,'operation budget');
  const lo=domain[0],n=sub(domain[1],lo).map(v=>Math.ceil(v/step));
  const size=(n[0]+1)*(n[1]+1)*(n[2]+1);
  ok(size<=180000&&n.every(v=>v>=3),'local sample budget exceeded');
  const sx=n[0]+1,sy=n[1]+1,idx=(x,y,z)=>x+sx*(y+sy*z);
  const at=(x,y,z)=>add(lo,mul([x,y,z],step));
  const fieldKey=macroShape(base)?JSON.stringify([domain,base,step]):null;
  let values=fieldKey&&baseFieldCache.get(fieldKey);
  if(values){
    baseFieldCache.delete(fieldKey);baseFieldCache.set(fieldKey,values);values=values.slice();
  }else{
    values=new Float64Array(size);
    const evaluate=base.artVersion===2&&macroShape(base)?macroFieldV2(base):p=>primitive(base,p);
    for(let z=0;z<=n[2];z++)for(let y=0;y<=n[1];y++)for(let x=0;x<=n[0];x++)
      values[idx(x,y,z)]=evaluate(at(x,y,z));
    if(fieldKey){
      while(baseCachedSamples+size>500000||baseFieldCache.size>=32){
        const [key,v]=baseFieldCache.entries().next().value;baseFieldCache.delete(key);baseCachedSamples-=v.length;
      }
      baseFieldCache.set(fieldKey,values.slice());baseCachedSamples+=size;
    }
  }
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
  if(body.surfaceProfile!==undefined){
    const profile=rockSurfaceProfile({...body.surfaceProfile,rect:[0,0,1,1]},{width:1,height:1}),field=rockProfileField(profile);
    // Preserve the existing solid/free sample signs and boundary. Interpolation still moves real mesh vertices.
    const relief=Math.min(profile.reliefM,step*.23);
    for(let z=1;z<n[2];z++)for(let y=1;y<n[1];y++)for(let x=1;x<n[0];x++){
      const i=idx(x,y,z),f=values[i];if(Math.abs(f)>step*1.6)continue;
      const delta=relief*field(...at(x,y,z)).value*(1-Math.min(1,Math.abs(f)/(step*1.6)));
      const g=f-delta;values[i]=Math.sign(f)===Math.sign(g)?g:Math.sign(f)*step*.005;
    }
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
// Common tetrahedral surface emitter for the bounded Cartesian and conforming
// height-field prism lattices. Edge identity and outward winding are shared.
function tetraSurface(interpolate=(a,b,t)=>a.p.map((v,i)=>mix(v,b.p[i],t))){
  const faces=[],edges=new Map();
  const mean=vs=>mul(vs.reduce((a,v)=>add(a,v.p),[0,0,0]),1/vs.length);
  const edge=(a,b)=>{
    if(a.i>b.i)[a,b]=[b,a];
    const k=a.i+':'+b.i;
    let p=edges.get(k);
    if(!p){
      const t=a.f/(a.f-b.f);
      p=interpolate(a,b,t);
      edges.set(k,p);
    }
    return p;
  };
  const emit=(a,b,c,out)=>{
    const normal=cross(sub(b,a),sub(c,a));
    ok(norm(normal)>1e-12,'degenerate local triangle');
    faces.push(dot(normal,out)>0?[a,b,c]:[a,c,b]);
  };
  function addTetra(vs){
    const negative=vs.filter(v=>v.f<0),positive=vs.filter(v=>v.f>0);
    if(!negative.length||!positive.length)return;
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
  return {faces,edge,addTetra};
}
// Content-keyed bounded LRU: editor history clones sources, so identity alone
// misses unchanged bodies. Legacy bodies keep their exact previous code path.
const macroMeshCache=new Map();
let cachedMacroFaces=0;
// A positive similarity transform preserves the closed mesh, its winding,
// original recipe, and all existing sculpt operations in body-local coordinates.
function bodyFrame(body){
  const t=body.transform??{offset:[0,0,0],yawDeg:0,scale:1};
  ok(vec(t.offset)&&t.offset.every(v=>Math.abs(v)<=1e6)&&Number.isFinite(t.yawDeg)&&Math.abs(t.yawDeg)<=360&&Number.isFinite(t.scale)&&t.scale>=.25&&t.scale<=4,'invalid body transform');
  const a=t.yawDeg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),origin=body.base.center;
  const rot=([x,y,z])=>[c*x-s*y,s*x+c*y,z];
  const inv=([x,y,z])=>[c*x+s*y,-s*x+c*y,z];
  const center=add(origin,t.offset);
  return {t,center,toWorld:p=>add(center,mul(rot(sub(p,origin)),t.scale)),
    toLocal:p=>add(origin,mul(inv(sub(p,center)),1/t.scale)),inv};
}
export const terrainBodyCenter=body=>bodyFrame(body).center;
export function meshTerrainBody(body){
  if(!body?.transform)return localTerrainMesh(body);
  const frame=bodyFrame(body);
  const {transform,...local}=body;
  return localTerrainMesh(local).map(face=>face.map(frame.toWorld));
}
function localTerrainMesh(body){
  const cacheKey=macroShape(body?.base)?JSON.stringify(body):null;
  if(cacheKey&&macroMeshCache.has(cacheKey)){
    const faces=macroMeshCache.get(cacheKey);macroMeshCache.delete(cacheKey);macroMeshCache.set(cacheKey,faces);
    return faces;
  }
  const {n,idx,at,values}=bodyGrid(body),surface=tetraSurface();
  for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++){
    const vs=corners.map(([a,b,c])=>{const i=idx(x+a,y+b,z+c);return {i,p:at(x+a,y+b,z+c),f:values[i]};});
    if(vs.every(v=>v.f>0)||vs.every(v=>v.f<0))continue;
    for(const ids of tetra)surface.addTetra(ids.map(i=>vs[i]));
  }
  ok(surface.faces.length>0,'operation removes entire body');
  if(cacheKey&&surface.faces.length<=180000){
    while(cachedMacroFaces+surface.faces.length>180000||macroMeshCache.size>=48){
      const [key,faces]=macroMeshCache.entries().next().value;macroMeshCache.delete(key);cachedMacroFaces-=faces.length;
    }
    macroMeshCache.set(cacheKey,surface.faces);cachedMacroFaces+=surface.faces.length;
  }
  return surface.faces;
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
  let local=operation;
  if(body.transform){
    const {t,toLocal,inv}=bodyFrame(body);
    // Square brushes have an implicit reference axis: only circular brushes
    // can be transformed without silently changing their oriented footprint.
    ok(operation.shape==='circle'||t.yawDeg%360===0,'rotated body: use a circular brush');
    local={...operation,center:toLocal(operation.center),normal:inv(operation.normal),direction:inv(operation.direction),
      radius:operation.radius/t.scale,depth:operation.depth/t.scale,variationMeters:operation.variationMeters/t.scale};
    validateOperation(local);
  }
  if(macroShape(body.base)||body.step>.5)ok(local.radius>=body.step*1.5&&local.depth>=body.step*.5,'brush is below this macro body resolution; increase radius/depth');
  const candidate={...body,ops:[...body.ops,structuredClone(local)]},after=meshTerrainBody(candidate);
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

// X3 dry, rock-only local heightfield Boolean. This extends the existing
// scalar-field/tetrahedral evaluator; it is not a second terrain engine.
// The XY lattice is derived from the actual CTE ground triangles. A vertical
// prism above/below each triangle is split using globally ordered vertices,
// so the two neighboring prisms share every side diagonal.
const pairKey=(a,b)=>[key(a),key(b)].sort().join('|');
const midpoint=(a,b)=>a.map((v,i)=>mix(v,b[i],.5));
// A height region depends on its source patch and exact untouched rim, not on
// unrelated edits. Cache only successfully compiled region meshes; the key
// includes grid, ordered operations, joined recipes, and the complete one-cell
// halo of actual ground faces, locks and materials.
const regionCache=new Map();
let regionCachedFaces=0;
export function meshHeightRegion(ground,grid,recipe,{locked,materials,bodies=[]}){
  const cells=recipe?.cells,{width,height}=grid;
  if(!Array.isArray(cells)||cells.length!==4||!cells.every(Number.isInteger)||
    cells[0]<1||cells[1]<1||cells[2]>=width||cells[3]>=height||cells[2]<=cells[0]||cells[3]<=cells[1])
    return meshHeightRegionUncached(ground,grid,recipe,{locked,materials,bodies});
  const [x0,y0,x1,y1]=cells,halo=[];
  for(let y=y0-1;y<=y1;y++)for(let x=x0-1;x<=x1;x++){
    const i=y*width+x;halo.push([ground[i]??null,Boolean(locked[i]),materials[i]]);
  }
  const k=JSON.stringify([grid,recipe,bodies,halo]);
  if(regionCache.has(k)){
    const p=regionCache.get(k);regionCache.delete(k);regionCache.set(k,p);return p;
  }
  const p=meshHeightRegionUncached(ground,grid,recipe,{locked,materials,bodies});
  if(p.faces.length<=100000){
    while(regionCachedFaces+p.faces.length>100000||regionCache.size>=16){
      const [old,q]=regionCache.entries().next().value;regionCache.delete(old);regionCachedFaces-=q.faces.length;
    }
    regionCache.set(k,p);regionCachedFaces+=p.faces.length;
  }
  return p;
}
function meshHeightRegionUncached(ground,grid,recipe,{locked,materials,bodies=[]}){
  const fail=(v,m)=>{if(!v)throw Error('CTE-X3 height region: '+m);};
  const {width,height,cellMeters,origin}=grid;
  const {cells,step,layers,ops,bodyIds=[]}=recipe??{};
  fail(recipe?.version===1&&/^[a-z0-9][a-z0-9-]*$/.test(recipe.id),'invalid recipe identity/version');
  fail(Array.isArray(cells)&&cells.length===4&&cells.every(Number.isInteger),'invalid cell bounds');
  const [x0,y0,x1,y1]=cells;
  fail(x0>=1&&y0>=1&&x1<width&&y1<height&&x1>x0&&y1>y0,'patch needs an untouched outer ring');
  fail(Number.isFinite(step)&&step>=.2&&step<=.5&&cellMeters<=1,'use 0.2–0.5m vertical samples and <=1m authored cells');
  fail(Array.isArray(layers)&&layers.length===2&&layers.every(n=>Number.isInteger(n)&&n>=2),'invalid vertical layer counts');
  fail(Array.isArray(ops)&&ops.length<=96,'operation budget');
  fail(Array.isArray(bodyIds)&&bodyIds.length===bodies.length&&new Set(bodyIds).size===bodyIds.length&&bodies.every(b=>bodyIds.includes(b.id)),'all bodies must be explicitly included in this pilot region');
  const selected=new Set(),patch=[],edges=new Map(),outside=new Map();
  function track(map,a,b,cell){
    const k=pairKey(a,b),row=map.get(k)??{a,b,cells:[]};
    row.cells.push(cell);map.set(k,row);
  }
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const i=y*width+x;
    fail(ground[i]&&!locked[i]&&materials[i]==='rock','void/protected/non-rock cell '+i+
      ` (cell ${i%width},${Math.floor(i/width)}: ${!ground[i]?'void':locked[i]?'protected ground':'material '+materials[i]})`);
    selected.add(i);
    for(const face of ground[i].flat()){
      patch.push(face);for(let j=0;j<3;j++)track(edges,face[j],face[(j+1)%3],i);
    }
  }
  const rim=new Map([...edges].filter(([,e])=>e.cells.length===1));
  for(const e of edges.values())fail(e.cells.length<=2,'nonmanifold source triangle edge');
  for(let y=y0-1;y<=y1;y++)for(let x=x0-1;x<=x1;x++){
    const i=y*width+x;
    if(!selected.has(i))for(const face of (ground[i]??[]).flat())
      for(let j=0;j<3;j++)if(rim.has(pairKey(face[j],face[(j+1)%3])))track(outside,face[j],face[(j+1)%3],i);
  }
  for(const [k,e] of rim){
    const adjacent=outside.get(k);
    fail(adjacent?.cells.length===1&&!locked[adjacent.cells[0]],'boundary is not one exact unprotected ground edge'+
      (adjacent?.cells.length===1?` (protected cell ${adjacent.cells[0]%width},${Math.floor(adjacent.cells[0]/width)} outside the region)`:''));
  }
  const vertices=[],vertexIds=new Map(),mids=new Map(),triangles=[];
  function vertex(p){
    const k=key(p);if(!vertexIds.has(k)){vertexIds.set(k,vertices.length);vertices.push(p);}
    return vertexIds.get(k);
  }
  function middle(a,b){
    const k=pairKey(a,b);
    if(!mids.has(k)){
      const [p,q]=key(a)<key(b)?[a,b]:[b,a];
      mids.set(k,midpoint(p,q));
    }
    return mids.get(k);
  }
  for(const [a,b,c] of patch){
    const ab=middle(a,b),bc=middle(b,c),ca=middle(c,a);
    for(const face of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])triangles.push(face.map(vertex).sort((a,b)=>a-b));
  }
  const [below,above]=layers,count=below+above,N=vertices.length;
  fail(N*count<=180000,'local sample budget exceeded');
  const offset=k=>(k-below+.5)*step;
  const zs=vertices.map(p=>p[2]),pitch=Math.max(step,cellMeters*Math.SQRT2/2);
  const limits=[[origin[0]+x0*cellMeters,origin[1]+y0*cellMeters,Math.max(...zs)+offset(0)],
    [origin[0]+x1*cellMeters,origin[1]+y1*cellMeters,Math.min(...zs)+offset(count-1)]];
  const interior=(lo,hi,pad)=>lo.every((v,i)=>v-pad>limits[0][i]&&hi[i]+pad<limits[1][i]);
  const union=bodies.map(b=>{
    fail(b?.version===1&&!b.transform&&b.base&&['box','ellipsoid'].includes(b.base.shape)&&vec(b.base.center)&&vec(b.base.half)&&b.base.half.every(v=>v>=pitch)&&Array.isArray(b.ops),'invalid or undersampled joined body');
    if(!b.ops.length){
      const lo=sub(b.base.center,b.base.half),hi=add(b.base.center,b.base.half);
      fail(interior(lo,hi,pitch),'body must fit within the patch and vertical halo');
      return {field:p=>primitive(b.base,p),lo:lo.map(v=>v-pitch),hi:hi.map(v=>v+pitch)};
    }
    // Resample the existing local body field, not a second mesh Boolean.
    // The source recipe remains intact and the common prism emits only
    // the union boundary. Require a full source-sample and prism halo.
    let sampled;
    try{sampled=bodyGrid(b);}catch(error){fail(false,error.message);}
    const {n,idx,at,values}=sampled,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let z=0;z<=n[2];z++)for(let y=0;y<=n[1];y++)for(let x=0;x<=n[0];x++)if(values[idx(x,y,z)]<0){
      const p=at(x,y,z);for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
    }
    fail(lo.every(Number.isFinite),'joined operation removes entire body');
    fail(interior(lo,hi,pitch+b.step),'sculpted body must fit within patch and sampling halo');
    const field=p=>{
      const a=p.map((v,i)=>(v-b.domain[0][i])/b.step);
      if(a.some((v,i)=>v<0||v>n[i]))return pitch;
      const ijk=a.map((v,i)=>Math.min(n[i]-1,Math.floor(v))),f=a.map((v,i)=>v-ijk[i]);
      // The Cartesian body uses the common 000-to-111 diagonal. Evaluate
      // the same piecewise linear tetrahedron rather than trilinear data
      // that could invent a zero crossing between its emitted surfaces.
      const order=[0,1,2].sort((i,j)=>f[j]-f[i]),v=ijk.slice();
      const vals=[values[idx(...v)]];
      for(const i of order){v[i]++;vals.push(values[idx(...v)]);}
      const [a0,a1,a2]=order.map(i=>f[i]);
      return (1-a0)*vals[0]+(a0-a1)*vals[1]+(a1-a2)*vals[2]+a2*vals[3];
    };
    return {field,lo:lo.map(v=>v-pitch-b.step),hi:hi.map(v=>v+pitch+b.step)};
  });
  // Retain signed distances on both ends of every potentially intersected
  // tetrahedron edge. Clipping the field at b=0 distorted planar ramps
  // into alternating steep facets even though the brush was a plane.
  let fieldHalo=step;
  for(const t of triangles)for(let i=0;i<3;i++){
    const a=vertices[t[i]],b=vertices[t[(i+1)%3]];
    fieldHalo=Math.max(fieldHalo,Math.hypot(a[0]-b[0],a[1]-b[1],Math.abs(a[2]-b[2])+step));
  }
  const prepared=ops.map(op=>{
    validateOperation(op);
    fail(op.radius>=pitch&&(op.tool==='smooth'||op.depth>=2*pitch),'brush is below the local safe sampling range');
    if(op.tool==='smooth'){
      const lo=op.center.map(v=>v-op.radius),hi=op.center.map(v=>v+op.radius);
      fail(interior(lo,hi,pitch*.25),'smooth touches patch boundary or vertical cap');
      return {op,lo,hi};
    }
    fail(op.allowThrough===true,'local volume topology edits require explicit through permission');
    const frame=brushFrame(op),{d,u,v}=frame,k=op.softness*Math.min(step*2,op.radius*.35);
    const radial=op.radius+op.randomness*Math.min(op.radius*.22,op.depth*.2)+k;
    const a=-step*1.5-k,b=op.depth+k,lo=[],hi=[];
    for(let i=0;i<3;i++){
      const w=radial*(op.shape==='circle'?Math.hypot(u[i],v[i]):Math.abs(u[i])+Math.abs(v[i]));
      lo[i]=op.center[i]+Math.min(d[i]*a,d[i]*b)-w;
      hi[i]=op.center[i]+Math.max(d[i]*a,d[i]*b)+w;
    }
    fail(interior(lo,hi,pitch*.25),'operation touches patch boundary or vertical cap');
    return {op,frame,k,lo:lo.map(v=>v-fieldHalo),hi:hi.map(v=>v+fieldHalo)};
  });
  const nodes=[],within=(p,lo,hi)=>p.every((v,i)=>v>=lo[i]&&v<=hi[i]);
  const boundary=new Set();
  for(const e of rim.values())for(const p of [e.a,e.b,middle(e.a,e.b)])boundary.add(vertexIds.get(key(p)));
  const outer=(k,j)=>k===0||k===count-1||boundary.has(j);
  const preserveSign=(old,next)=>{
    // No sample can change occupancy during Smooth/profile. The tetrahedral
    // topology and every sampled shell/void remain, even at sub-pitch edges.
    const min=Math.min(Math.abs(old),step*.005);
    return old<0?Math.min(next,-min):Math.max(next,min);
  };
  for(let k=0;k<count;k++)for(let j=0;j<N;j++){
    const base=vertices[j],off=offset(k),p=[base[0],base[1],base[2]+off];
    let f=off;
    for(const b of union)if(within(p,b.lo,b.hi))f=Math.min(f,b.field(p));
    if(outer(k,j))fail(f===off,'body modifies untouched boundary/cap');
    nodes.push({i:k*N+j,p,f,base,off,outer:outer(k,j)});
  }
  // Keep operations in their authored order. Only Smooth needs a snapshot
  // and the local prism's actual vertex adjacency; ordinary CSG stays bounded.
  let adjacent;
  for(const {op,frame,k:soft,lo,hi} of prepared){
    if(op.tool==='smooth'){
      if(!adjacent){
        adjacent=Array.from({length:N},()=>new Set());
        for(const [a,b,c] of triangles)for(const [i,j] of [[a,b],[b,c],[c,a]]){adjacent[i].add(j);adjacent[j].add(i);}
      }
      const before=Float64Array.from(nodes,n=>n.f);
      for(const n of nodes){
        if(n.outer||!within(n.p,lo,hi))continue;
        const r=norm(sub(n.p,op.center))/op.radius;
        if(r>=1)continue;
        const j=n.i%N,layer=n.i-j,ids=[n.i-N,n.i+N,...[...adjacent[j]].map(v=>layer+v)];
        let total=0,weight=0;
        for(const i of ids){
          const w=1/Math.max(step*.25,norm(sub(nodes[i].p,n.p)));
          total+=before[i]*w;weight+=w;
        }
        n.f=preserveSign(before[n.i],mix(before[n.i],total/weight,
          clamp(op.depth/step,0,1)*(.25+.75*op.softness)*terrainFade(1-r)));
      }
    }else{
      for(const n of nodes)if(within(n.p,lo,hi)){
        const b=brushField(op,n.p,step,frame);
        // Preserve the signed-distance interpolation halo, but not at rim/cap.
        if(b<=soft+(n.outer?0:fieldHalo))n.f=op.tool==='pull'?smin(n.f,b,soft):-smin(-n.f,b,soft);
        if(n.outer)fail(n.f===n.off,'operation modifies the untouched boundary/cap');
      }
    }
  }
  if(recipe.surfaceProfile!==undefined){
    const profile=rockSurfaceProfile({...recipe.surfaceProfile,rect:[0,0,1,1]},{width:1,height:1});
    const field=rockProfileField(profile);
    for(const n of nodes){
      if(n.outer||Math.abs(n.f)>fieldHalo)continue;
      const [x,y,z]=n.p;
      const d=Math.min(x-limits[0][0],limits[1][0]-x,y-limits[0][1],limits[1][1]-y);
      const envelope=clamp(d/profile.boundaryBlendM,0,1);
      // Tilt the common directional geological field through XYZ, rather
      // than projecting a purely decorative height map onto a cave wall.
      const value=(profile.version===2?field(x,y,z):field(x+.37*z,y+.61*z)).value;
      n.f=preserveSign(n.f,n.f-profile.reliefM*envelope*value);
    }
  }
  for(const n of nodes){
    n.unchanged=n.f===n.off;
    if(Math.abs(n.f)<step*.005)n.f=n.f<0?-step*.005:step*.005;
  }
  // Mark the apron for the ground shader while the unsculpted bed is
  // still known. Keep the actual intersection points and winding intact.
  const apron=new WeakSet();
  const surface=tetraSurface((a,b,t)=>{
    const p=a.unchanged&&b.unchanged?a.base.map((v,i)=>mix(v,b.base[i],t))
      :a.p.map((v,i)=>mix(v,b.p[i],t));
    if(Math.abs(mix(a.off,b.off,t))<=step*1.25)apron.add(p);
    return p;
  });
  for(let k=0;k<count-1;k++)for(const [a,b,c] of triangles){
    const A=nodes[k*N+a],B=nodes[k*N+b],C=nodes[k*N+c],
      D=nodes[(k+1)*N+a],E=nodes[(k+1)*N+b],F=nodes[(k+1)*N+c];
    surface.addTetra([A,B,C,F]);surface.addTetra([A,B,E,F]);surface.addTetra([A,D,E,F]);
  }
  const seam=new Map(),expected=new Set(),at=(p,k)=>nodes[k*N+vertexIds.get(key(p))];
  function edgeMid(a,b){
    if(vertexIds.get(key(a))>vertexIds.get(key(b)))[a,b]=[b,a];
    return surface.edge(at(a,below-1),at(b,below));
  }
  for(const [k,{a,b}] of rim){
    const m=middle(a,b),points=[a,edgeMid(a,m),m,edgeMid(m,b),b];
    seam.set(k,{from:key(a),points:points.slice(1,-1)});
    for(let i=0;i<points.length-1;i++)expected.add(pairKey(points[i],points[i+1]));
  }
  const incidence=new Map();
  for(const face of surface.faces)for(let i=0;i<3;i++){
    const a=face[i],b=face[(i+1)%3],k=pairKey(a,b),row=incidence.get(k)??[0,0];
    row[0]++;row[1]+=key(a)<key(b)?1:-1;incidence.set(k,row);
  }
  for(const [k,[n,balance]] of incidence){
    if(expected.delete(k))fail(n===1,'duplicate or missing seam edge');
    else fail(n===2&&balance===0,'nonmanifold local mesh');
  }
  fail(!expected.size,'incomplete seam boundary');
  function splitFace(face){
    const ring=[];let split=false;
    for(let i=0;i<3;i++){
      const a=face[i],b=face[(i+1)%3],edge=seam.get(pairKey(a,b));
      ring.push(a);
      if(edge){split=true;ring.push(...(edge.from===key(a)?edge.points:edge.points.slice().reverse()));}
    }
    if(!split)return [face];
    const center=mul(face.reduce((sum,p)=>add(sum,p),[0,0,0]),1/3);
    return ring.map((p,i)=>[center,p,ring[(i+1)%ring.length]]);
  }
  return {faces:surface.faces,apron,selected,splitFace,samples:N*count,seamEdges:seam.size};
}
