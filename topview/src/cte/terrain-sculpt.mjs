// CTE-X2 pilot: bounded body-local scalar field, not a map-wide voxel grid.
// Authoritative source = base primitive + ordered metric operations. All consumers
// receive the same outward-wound, deterministic XYZ mesh. Negative = solid.
import {terrainNoise,terrainFade} from './terrain-noise.mjs';
import {bodyProfile,rockProfileField} from './rock-surface.mjs';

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
// Trig in procedural relief and rotation can differ by an ulp across JS
// engines. Use the existing face identity lattice before the remesher
// compares equal-quality ears. Never snap the authored ground seam.
const tick=v=>Math.round(v*1e8);
export const meshCoordinate=v=>tick(v)/1e8;
// The signed pre-remeshing AI fixture uses pre-quantization grid output.
const referenceCoordinate=v=>v;
const key=p=>p.map(tick).join(',');
export const faceKey=face=>face.map(key).sort().join('|');

function noise3(seed,p,scale){
  const [x,y,z]=mul(p,1/scale),k=Math.floor(z),t=terrainFade(z-k);
  return mix(terrainNoise((seed^Math.imul(k,0x9e3779b9))>>>0,x,y),
    terrainNoise((seed^Math.imul(k+1,0x9e3779b9))>>>0,x,y),t);
}
// X4 macro recipes are evaluated by the SAME scalar field/closed-body emitter.
// Coarse metric pitch is body-local; no map-wide volume or render-only terrain.
const macroShape=base=>['island','cavern'].includes(base?.shape);
// Intersect tilted fracture planes in a local frame. The signed field
// includes through-going clefts and offset beds *before* sampling and CSG.
function macroField(base){
  const {half,center,seed,variation:a,outcrop}=base;
  const {kind,lean=0}=outcrop??{};
  const n=i=>terrainNoise(seed,i+.32,5.18);
  const phase=n(2)*Math.PI,scale=Math.min(...half);
  const planes=Array.from({length:7},(_,i)=>{
    const angle=phase+(i+n(i+6)*.16)*Math.PI*2/7;
    return [Math.cos(angle),Math.sin(angle),.89+.102*a*n(i+17),a*.12*n(i+25)];
  });
  function face(x,y,z){
    let d=-Infinity;
    for(const [u,v,k,slope] of planes)d=Math.max(d,u*x+v*y+slope*z-k);
    return d;
  }
  const dx=.105*a*n(33),dy=.112*a*n(34),breakX=.32*n(35);
  const sign=n(36)<0?-1:1,tilt=.11*a*n(38);
  const shelf=kind==='shelf',wall=kind==='wall';
  const ledge=.29*n(43),batter=.18*n(47),splay=.24*n(56);
  return p=>{
    const [x,y,z]=p.map((v,i)=>(v-center[i])/half[i]);
    const u=x-(dx+lean)*z,v=y-dy*z;
    const wear=.022*a*terrainNoise(seed,x*2.3+z*.4,y*1.8-z*1.5);
    if(kind==='stone-arch'||shelf){
      const t=x*sign,b=y-.18*a*t+tilt*Math.abs(x+.2);
      // A fractured keystone between two unequal haunches. Neither
      // the ceiling nor the crest is a parabola or a rotational solid.
      const cut=t-breakX+.14*y-.08*z;
      const joint=a*Math.max(0,.2-2.2*Math.abs(cut));
      const bed=clamp((cut+.09)*7,0,1);
      const flank=Math.max(b-.76+.17*t,-b-.82-.12*t,Math.abs(t+.13*b)-.97,
        Math.abs(t-.3*b)+.23*Math.abs(b)-1.21);
      const rim=flank+joint+.07*Math.abs(z)-.19*Math.max(0,Math.abs(t)-.3);
      const top=shelf?.85-.17*b+.12*t-.13*bed:
        .98-.048*t-.11*bed-.97*Math.max(0,Math.abs(t+.09)-.37);
      const soffit=shelf?-.45+.43*x-.27*b+.16*bed:
        .21-.38*Math.abs(t+.04)-1.59*Math.max(0,Math.abs(t-.03)-.31)-.12*bed;
      const bevel=Math.max(0,rim+.25);
      return (Math.max(rim,z-top+joint+.46*bevel+.065*y,soffit-z+bevel*.92,-1-z)+wear)*scale;
    }
    if(kind){
      const t=sign*u+.16*v+tilt*z;
      const bed=z+.21*u-.16*v;
      const cleft=t-breakX-.11*z;
      const second=t+.46+.13*z;
      // Independent risers, broken crowns and planar ribs run down the
      // flank. A flared foot buries the ridges without pinching the waist.
      const split=Math.max(0,.37-1.74*Math.abs(cleft),.23-1.43*Math.abs(second));
      const recess=clamp((bed-.08-ledge)*9,0,1);
      const breakage=Math.max(0,1-8*Math.abs(bed+.28-ledge));
      const rib=clamp((cleft+.09)*6,0,1);
      const taper=.085*z+.14*recess-.29*Math.max(0,-bed-.54);
      // Shift the top block along the fault. The second, oblique broken
      // ledge runs out on one side, so it never reads as stacked rings.
      const side=face(u-a*splay*recess,v-a*batter*recess,z)+taper+
        a*(split-.098*rib+.21*breakage*clamp(.64+t,0,1));
      const crown=.91+tilt*v-(wall?.34:.21)*rib+.11*t-.26*Math.abs(t+.33)
        -.28*Math.max(0,-v-.22)-split*a;
      return (Math.max(side,z-crown+.49*Math.max(0,side+.14),-z-.97)+wear)*scale;
    }
    const flank=face(u,v,z);
    if(base.shape==='island'){
      const cap=z-.89+.14*u-.09*v+.09*a*clamp((v+.3*u)*5,0,1);
      const heel=-z-.97+Math.max(0,flank+.76)*.92;
      return (Math.max(flank,cap+.55*Math.max(0,flank+.21),heel)+wear)*scale;
    }
    // Closed shell with a cut, pitched vault. The inner and outer
    // surfaces have opposite winding in the common tetrahedral mesh.
    const outer=Math.max(flank,Math.abs(z)-.92+.72*Math.max(0,flank+.31))+wear;
    const bend=.07*a*terrainNoise(seed^0x1b53,x*1.5+.4,6.7);
    const inner=face(u-.025,v+.025-bend,z)+.265;
    let cavity=Math.max(inner,z-.64+.1*x+.12*y+.6*Math.max(0,inner+.29),
      -z-.67+.075*x+.63*Math.max(0,inner+.22))+wear;
    for(const f of base.features??[]){
      const t=clamp((z-f.bottom)/(f.top-f.bottom),0,1);
      const radius=f.radius*(f.kind==='column'?.65+.35*Math.abs(2*t-1):.19+.81*t);
      const r=face((x-f.x-.035*Math.sin(t*3+f.phase))/radius,(y-f.y-.028*Math.cos(t*4+f.phase))/radius,z);
      cavity=Math.max(cavity,-Math.max(radius*r,f.bottom-z,z-f.top));
    }
    return Math.max(outer,-cavity)*scale;
  };
}
function primitive(base,p){
  const q=sub(p,base.center);
  if(base.shape==='ellipsoid')return (Math.hypot(...q.map((v,i)=>v/base.half[i]))-1)*Math.min(...base.half);
  const d=q.map((v,i)=>Math.abs(v)-base.half[i]);
  return Math.hypot(...d.map(v=>Math.max(0,v)))+Math.min(0,Math.max(...d));
}
function validateOperation(op){
  ok(['push','pull','smooth'].includes(op.tool)&&['circle','square','fracture'].includes(op.shape),'invalid brush type');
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
  // A cut bounded by three pairs of planes fits inside the same circular
  // support as the brush. Use the exact circular bound for the sampling halo.
  const radial=op.shape==='fracture'?Math.max(Math.abs(x),Math.abs(.42*x+.91*y),Math.abs(.62*x-.79*y))*1.23:
    op.shape!=='square'?Math.hypot(x,y):Math.max(Math.abs(x),Math.abs(y));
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
      const width=radial*(op.shape!=='square'?Math.hypot(u[i],v[i]):Math.abs(u[i])+Math.abs(v[i]));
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
    if(base.outcrop!==undefined)ok(base.shape==='island'&&
      ['stone-arch','shelf','spire','wall'].includes(base.outcrop?.kind)&&
      Number.isFinite(base.outcrop.lean)&&Math.abs(base.outcrop.lean)<=.45,'invalid outcrop');
    ok(Number.isInteger(base.seed)&&base.seed>=0&&base.seed<=0xffffffff&&Number.isFinite(base.variation)&&base.variation>=0&&base.variation<=1,'invalid macro recipe seed/variation');
    ok((base.features??[]).length<=24&&Array.isArray(base.features??[])&&(base.features??[]).every(f=>['column','hanging'].includes(f.kind)&&[f.x,f.y,f.radius,f.bottom,f.top,f.phase].every(Number.isFinite)&&f.radius>0&&f.top>f.bottom),'invalid cave feature');
  }
  ok(Array.isArray(ops)&&ops.length<=96,'operation budget');
  const lo=domain[0],n=sub(domain[1],lo).map(v=>Math.ceil(v/step));
  const size=(n[0]+1)*(n[1]+1)*(n[2]+1);
  ok(size<=180000&&n.every(v=>v>=3),'local sample budget exceeded');
  const sx=n[0]+1,sy=n[1]+1,idx=(x,y,z)=>x+sx*(y+sy*z);
  const at=(x,y,z)=>add(lo,mul([x,y,z],step));
  const profile=bodyProfile(body),field=rockProfileField(profile);
  const fieldKey=macroShape(base)?JSON.stringify([domain,base,step,profile]):null;
  let values=fieldKey&&baseFieldCache.get(fieldKey);
  if(values){
    baseFieldCache.delete(fieldKey);baseFieldCache.set(fieldKey,values);values=values.slice();
  }else{
    values=new Float64Array(size);
    // Sculpt the sampled massif, not a sign-constrained skin. Brush strokes
    // are applied afterwards, including the player's cuts and flat shelves.
    const macro=macroShape(base)&&macroField(base);
    const evaluate=p=>{
      if(!macro)return primitive(base,p);
      const f=macro(p);
      if(Math.abs(f)>3*step)return f;
      const relief=Math.min(profile.reliefM,Math.min(...base.half)*.14);
      return f-relief*field(...sub(p,base.center)).value*clamp(1.5-Math.abs(f)/(step*2),0,1);
    };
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
  if(!macroShape(base)){
    // Retain sampled shells of explicit primitives and signed brush cuts.
    const relief=Math.min(profile.reliefM,step*.34);
    for(let z=1;z<n[2];z++)for(let y=1;y<n[1];y++)for(let x=1;x<n[0];x++){
      const i=idx(x,y,z),f=values[i];if(Math.abs(f)>step*1.6)continue;
      const p=at(x,y,z);
      if(base.shape==='box'&&!body.surfaceProfile&&Math.abs(p[2]-base.center[2])>base.half[2]-step*1.5)continue;
      const cap=base.shape==='ellipsoid'?clamp((p[2]-base.center[2])/base.half[2],0,1):0;
      const delta=relief*(1-.82*cap)*field(...p).value*(1-Math.min(1,Math.abs(f)/(step*1.6)));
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
function tetraSurface(interpolate){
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
// misses unchanged bodies.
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
// A shell is all rock between two height rows on one lattice: a cave roof with
// its vault and its hanging teeth, a gallery one walks on and under, a natural
// bridge. Where the lower row reaches the upper one the rock ends, so a hole
// or a ragged rim is only thickness running out, and the mesh is closed.
const shellShape=base=>base?.shape==='shell';
/** World XY of one lattice vertex. Authors sample their heights exactly here. */
export function shellVertex({seed=0,grid:{origin:[ox,oy],cell,width,height}},i,j){
  if(!i||!j||i===width||j===height)return [ox+i*cell,oy+j*cell];
  let h=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(seed|0,1274126177);
  h=Math.imul(h^h>>>13,1274126177);h=(h^h>>>16)>>>0;
  return [ox+(i+((h&1023)/1023-.5)*.52)*cell,oy+(j+((h>>>10&1023)/1023-.5)*.52)*cell];
}
function shellMesh(body,coordinate){
  const {base,ops}=body,faces=[];
  ok(/^[a-z0-9][a-z0-9-]*$/.test(body.id)&&body.version===1,'invalid body identity/version');
  ok(vec(base.center)&&vec(base.half)&&(!ops||!ops.length),'a shell takes no sculpt strokes');
  // One body may hold several lattices: the columns and teeth of one roof.
  const parts=base.parts??[base];
  ok(Array.isArray(parts)&&parts.length>0&&parts.length<=64,'invalid shell parts');
  let budget=40000;
  for(const part of parts){
    const {grid,under,over}=part,{width:w,height:h,cell}=grid??{};
    ok(Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&(budget-=w*h)>=0&&Number.isFinite(cell)&&cell>=.3&&cell<=4&&
      grid.origin?.length===2&&grid.origin.every(Number.isFinite),'invalid shell lattice');
    const n=(w+1)*(h+1);
    ok([under,over].every(row=>Array.isArray(row)&&row.length===n&&row.every(Number.isFinite)),'invalid shell heights');
    const thick=i=>{const t=over[i]-under[i];return Math.abs(t)<1e-4?-1e-4:t;};
    const points=Array.from({length:n},(_,k)=>shellVertex(part,k%(w+1),Math.floor(k/(w+1))));
    // The rim of the lattice is always open air, or the mesh would not close.
    for(let k=0;k<n;k++){const x=k%(w+1),y=(k-x)/(w+1);ok(x&&y&&x<w&&y<h||thick(k)<0,'shell reaches the rim of its lattice');}
    const cuts=new Map();
    const cut=(a,b)=>{
      if(a>b)[a,b]=[b,a];
      const k=a*n+b;let p=cuts.get(k);
      if(!p){const t=clamp(thick(a)/(thick(a)-thick(b)),.02,.98);
        cuts.set(k,p=[mix(points[a][0],points[b][0],t),mix(points[a][1],points[b][1],t),mix(under[a],under[b],t)].map(coordinate));}
      return p;
    };
    const at=(row,k)=>[...points[k],row[k]].map(coordinate);
    const emit=(a,b,c,up)=>{
      const turn=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      if(Math.abs(turn)<1e-9)return;
      faces.push(turn>0===up?[a,b,c]:[a,c,b]);
    };
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const a=y*(w+1)+x,b=a+1,c=a+w+1,d=c+1;
      // Fold along the flatter diagonal: ridges and ribs keep their line.
      const flat=Math.abs(under[a]-under[d])<=Math.abs(under[b]-under[c]);
      for(const tri of flat?[[a,b,d],[a,d,c]]:[[a,b,c],[b,d,c]]){
        const inside=tri.map(k=>thick(k)>0),count=inside.filter(Boolean).length;
        if(!count)continue;
        for(const [row,up] of [[over,true],[under,false]]){
          if(count===3){emit(...tri.map(k=>at(row,k)),up);continue;}
          const lone=inside.indexOf(count===1),[p,q,r]=[0,1,2].map(i=>tri[(lone+i)%3]);
          if(count===1)emit(at(row,p),cut(p,q),cut(p,r),up);
          else{emit(cut(p,q),at(row,q),at(row,r),up);emit(cut(p,q),at(row,r),cut(p,r),up);}
        }
      }
    }
  }
  ok(faces.length>0,'operation removes entire body');
  return faces;
}
// A skin is rock given point by point: closed rings set side by side. A cliff is
// one ring per joint edge (up its beds, over the crown, down behind the hill),
// a fallen block a few rings of six. Points are whole centimetres.
const skinShape=base=>base?.shape==='skin';
function skinMesh(body,coordinate){
  const {base,ops}=body,faces=[];
  ok(/^[a-z0-9][a-z0-9-]*$/.test(body.id)&&body.version===1,'invalid body identity/version');
  ok(vec(base.center)&&vec(base.half)&&(!ops||!ops.length),'a skin takes no sculpt strokes');
  ok(Array.isArray(base.parts)&&base.parts.length>0&&base.parts.length<=600,'invalid skin parts');
  let budget=400000; // lattice faces; courses above a crown fold to nothing
  for(const {ring,count,wrap,points} of base.parts){
    ok(Number.isInteger(ring)&&Number.isInteger(count)&&ring>=3&&count>=(wrap?3:2)&&(budget-=ring*count*2)>=0&&
      Array.isArray(points)&&points.length===ring*count*3&&points.every(Number.isInteger),'invalid skin lattice');
    const rows=[],own=[];
    for(let i=0;i<points.length;i+=3)rows.push([points[i]/100,points[i+1]/100,points[i+2]/100].map(coordinate));
    const at=(u,r)=>rows[u%count*ring+r%ring],same=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
    const emit=(a,b,c)=>{if(!same(a,b)&&!same(b,c)&&!same(a,c)&&norm(cross(sub(b,a),sub(c,a)))>1e-7)own.push([a,b,c]);};
    for(let u=0;u<(wrap?count:count-1);u++)for(let r=0;r<ring;r++){
      const a=at(u,r),b=at(u+1,r),c=at(u,r+1),d=at(u+1,r+1);
      if(norm(sub(a,d))<=norm(sub(b,c))){emit(a,b,d);emit(a,d,c);}else{emit(a,b,c);emit(b,d,c);}
    }
    if(!wrap)for(const [u,turn] of [[0,1],[count-1,-1]]){
      const mid=[0,1,2].map(q=>{let sum=0;for(let r=0;r<ring;r++)sum+=at(u,r)[q];return coordinate(sum/ring);});
      for(let r=0;r<ring;r++)turn>0?emit(mid,at(u,r),at(u,r+1)):emit(mid,at(u,r+1),at(u,r));
    }
    let volume=0;for(const [a,b,c] of own)volume+=dot(a,cross(b,c));
    for(const f of own)faces.push(volume<0?[f[0],f[2],f[1]]:f);
  }
  ok(faces.length>0,'operation removes entire body');
  return faces;
}
export function meshTerrainBody(body,{referenceGridForTests=false}={}){
  const coordinate=referenceGridForTests?referenceCoordinate:meshCoordinate;
  if(!body?.transform)return localTerrainMesh(body,coordinate);
  const frame=bodyFrame(body);
  const {transform,...local}=body;
  return localTerrainMesh(local,coordinate).map(face=>face.map(p=>frame.toWorld(p).map(coordinate)));
}
function localTerrainMesh(body,coordinate){
  if(shellShape(body?.base))return shellMesh(body,coordinate);
  if(skinShape(body?.base))return skinMesh(body,coordinate);
  const cacheKey=macroShape(body?.base)?JSON.stringify([coordinate===meshCoordinate,body]):null;
  if(cacheKey&&macroMeshCache.has(cacheKey)){
    const faces=macroMeshCache.get(cacheKey);macroMeshCache.delete(cacheKey);macroMeshCache.set(cacheKey,faces);
    return faces;
  }
  const {n,idx,at,values}=bodyGrid(body),surface=tetraSurface((a,b,t)=>a.p.map((v,i)=>coordinate(mix(v,b.p[i],t))));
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
export function meshHeightRegion(ground,grid,recipe,{locked,materials,bodies=[],referenceGridForTests=false}){
  const coordinate=referenceGridForTests?referenceCoordinate:meshCoordinate;
  const cells=recipe?.cells,{width,height}=grid;
  if(!Array.isArray(cells)||cells.length!==4||!cells.every(Number.isInteger)||
    cells[0]<1||cells[1]<1||cells[2]>=width||cells[3]>=height||cells[2]<=cells[0]||cells[3]<=cells[1])
    return meshHeightRegionUncached(ground,grid,recipe,{locked,materials,bodies,coordinate});
  const [x0,y0,x1,y1]=cells,halo=[];
  for(let y=y0-1;y<=y1;y++)for(let x=x0-1;x<=x1;x++){
    const i=y*width+x;halo.push([ground[i]??null,Boolean(locked[i]),materials[i]]);
  }
  const k=JSON.stringify([grid,recipe,bodies,halo,coordinate===meshCoordinate]);
  if(regionCache.has(k)){
    const p=regionCache.get(k);regionCache.delete(k);regionCache.set(k,p);return p;
  }
  const p=meshHeightRegionUncached(ground,grid,recipe,{locked,materials,bodies,coordinate});
  if(p.faces.length<=100000){
    while(regionCachedFaces+p.faces.length>100000||regionCache.size>=16){
      const [old,q]=regionCache.entries().next().value;regionCache.delete(old);regionCachedFaces-=q.faces.length;
    }
    regionCache.set(k,p);regionCachedFaces+=p.faces.length;
  }
  return p;
}
function meshHeightRegionUncached(ground,grid,recipe,{locked,materials,bodies,coordinate}){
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
      const w=radial*(op.shape!=='square'?Math.hypot(u[i],v[i]):Math.abs(u[i])+Math.abs(v[i]));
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
        if(b<=soft+(n.outer?0:fieldHalo)){
          const next=op.tool==='pull'?smin(n.f,b,soft):-smin(-n.f,b,soft);
          // A precise, unperturbed square cut is an authored plane.
          if(next!==n.f)n.planar=op.shape==='square'&&!op.randomness;
          n.f=next;
        }
        if(n.outer)fail(n.f===n.off,'operation modifies the untouched boundary/cap');
      }
    }
  }
  {
    const profile=bodyProfile(recipe);
    const field=rockProfileField(profile);
    for(const n of nodes){
      if(n.outer||n.planar||n.f===n.off||Math.abs(n.f)>fieldHalo)continue;
      const [x,y,z]=n.p;
      const d=Math.min(x-limits[0][0],limits[1][0]-x,y-limits[0][1],limits[1][1]-y);
      const envelope=clamp(d/profile.boundaryBlendM,0,1);
      // Tilt the common directional geological field through XYZ, rather
      // than projecting a purely decorative height map onto a cave wall.
      const value=field(x,y,z).value;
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
      :a.p.map((v,i)=>coordinate(mix(v,b.p[i],t)));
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
  // Each shared vertex has the same seam key for every incident face.
  const incidence=new Map(),keys=new Map();
  function name(p){
    let k=keys.get(p);
    if(k===undefined)keys.set(p,k=key(p));
    return k;
  }
  for(const face of surface.faces)for(let i=0;i<3;i++){
    const a=name(face[i]),b=name(face[(i+1)%3]),k=a<b?a+'|'+b:b+'|'+a;
    const row=incidence.get(k)??[0,0];
    row[0]++;row[1]+=a<b?1:-1;incidence.set(k,row);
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
  const seamCells=new Set([...outside.values()].flatMap(edge=>edge.cells));
  return {faces:surface.faces,apron,selected,seamCells,splitFace,samples:N*count,seamEdges:seam.size};
}
