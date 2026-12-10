import {terrainNoise} from './terrain-noise.mjs';

const EPS=1e-7,walkNormal=Math.cos(35*Math.PI/180);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const nearInt=x=>Math.abs(x-Math.round(x))<EPS;
const coord=p=>p.map(n=>Math.round(n*1e7)).join(',');
const edgeId=(a,b)=>[coord(a),coord(b)].sort().join('/');
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const faces=halves=>halves.flat();
function slope([a,b,c]){
  const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
  const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
  return z>EPS?z/Math.hypot(x,y,z):-1;
}

// Optional and deliberately small. No metadata means the caller uses the
// original CTE surface unchanged.
export const ROCK_PROFILE_CHOICES=Object.freeze([['granite-fractured','화강암 면군'],['vertical-joints','수직 절리'],['layered-weathered','판상 풍화암'],['limestone-karst','석회암 용식형'],['flowstone-eroded','유석 침식형']]);
const PROFILE_DEFAULTS={
  'granite-fractured':{directionDeg:32,anisotropy:2,jointSpacingM:1.8,weathering:.25},
  'vertical-joints':{directionDeg:18,anisotropy:3.5,jointSpacingM:1.4,weathering:.15},
  'layered-weathered':{directionDeg:64,anisotropy:4,jointSpacingM:1.6,weathering:.55},
  'limestone-karst':{directionDeg:24,anisotropy:2,jointSpacingM:1.8,weathering:.78},
  'flowstone-eroded':{directionDeg:12,anisotropy:3,jointSpacingM:1.5,weathering:.85}
};
export function makeRockProfile(kind,seed,step=0){
  if(!PROFILE_DEFAULTS[kind])throw Error('지원하지 않는 암반 표면입니다.');
  return {version:2,kind,seed,...PROFILE_DEFAULTS[kind],...(step?{facetSpacingM:Math.max(.55,step*2),jointSpacingM:Math.max(1.4,step*4),reliefM:Math.max(.025,step*.20)}:{})};
}
export function rockSurfaceProfile(raw,grid){
  if(raw===undefined)return null;
  const modern=raw?.version===2;
  if(!(modern&&ROCK_PROFILE_CHOICES.some(([k])=>k===raw.kind))&&!(raw?.version===1&&raw.kind==='granite-fractured'))throw Error('Unsupported CTE surface profile');
  const {rect,seed}=raw;
  if(!Array.isArray(rect)||rect.length!==4||!rect.every(Number.isInteger)||rect[0]<0||rect[1]<0||
    rect[2]<1||rect[3]<1||rect[2]*rect[3]>64||rect[0]+rect[2]>grid.width||rect[1]+rect[3]>grid.height)
    throw Error('CTE-X1 surface region must be inside the grid and at most 64 cells');
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid CTE-X1 surface seed');
  const p={version:raw.version,kind:raw.kind,rect:[...rect],seed},defaults=modern?PROFILE_DEFAULTS[raw.kind]:{};
  for(const [k,d,lo,hi] of [['facetSpacingM',.55,.25,1.2],['sizeVariation',.5,0,.6],
    ['reliefM',.035,.01,.04],['directionDeg',32,0,360],['anisotropy',2.5,1,5],
    ['jointSpacingM',1.2,.4,3],['weathering',.25,0,1],['boundaryBlendM',.4,.2,.8]]){
    const n=raw[k]??defaults[k]??d;
    const maximum=modern?({facetSpacingM:12,reliefM:1.2,jointSpacingM:24}[k]??hi):hi;
    if(!Number.isFinite(n)||n<lo||n>maximum)throw Error('Invalid CTE surface '+k);
    p[k]=n;
  }
  return p;
}

// Shared directional field; X1's existing numeric evaluation is unchanged.
export function rockProfileField({version,kind,directionDeg,seed,facetSpacingM:spacing,anisotropy,jointSpacingM,weathering}){
  const angle=directionDeg*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
  if(version===2){
    // Three geological fields, continuous piecewise planes rather than independent vertex jitter.
    const fold=q=>1-4*Math.abs(q-Math.floor(q)-.5);
    return (x,y,z=0)=>{
      const u=cs*x+sn*y,v=-sn*x+cs*y,j=jointSpacingM;
      const drift=.18*terrainNoise(seed,u/(j*3),(v+.35*z)/(j*3));
      const a=v/j+drift,b=(u+.36*z)/(j*1.35)-drift,c=(z+.42*u+.24*v)/(j*.92)+drift;
      const broad=terrainNoise(seed^197,u/(spacing*anisotropy*2),(v+.6*z)/(spacing*2));
      let form,plate;
      if(kind==='vertical-joints'){form=.82*fold(a)+.18*fold(b/1.8);plate='v:'+Math.floor(a)+':'+Math.floor(b/1.8);}
      else if(kind==='layered-weathered'){form=.75*fold(c)+.25*fold(a/2);plate='l:'+Math.floor(c)+':'+Math.floor(a/2);}
      else if(kind==='limestone-karst'){
        // Broad rounded solution pockets and wandering drainage grooves.
        const channel=a+.32*terrainNoise(seed^73,u/(j*1.8),z/(j*1.3));
        const pocket=terrainNoise(seed^611,(u+.3*z)/(j*.85),v/(j*.85));
        const groove=Math.pow(.5+.5*Math.cos(channel*Math.PI*2),4);
        return {value:(1-.45*weathering)*(.48*pocket-.55*groove)+(.12+.26*weathering)*broad,plate:0};
      }
      else if(kind==='flowstone-eroded'){
        // Rounded curtain ribs run down the gravity axis; no plate creases.
        const rib=v/j+.13*terrainNoise(seed^103,u/(j*2.4),z/(j*4));
        const scallop=Math.cos(rib*Math.PI*2);
        const drape=Math.cos((z/(j*1.8)+.17*Math.sin(u/j))*Math.PI*2);
        return {value:(1-.35*weathering)*(.55*scallop+.20*drape)+(.10+.22*weathering)*broad,plate:0};
      }
      else{const fa=fold(a),fb=fold(b),fc=fold(c);form=.60*Math.max(fa,fb,fc)+.40*Math.min(fa,fb,fc);plate='g:'+Math.floor(a)+':'+Math.floor(b)+':'+Math.floor(c)+':'+(fa>=fb&&fa>=fc?0:fb>=fc?1:2);}
      return {value:(1-weathering)*form+weathering*broad,plate};
    };
  }
  return (x,y)=>{
    const u=cs*x+sn*y,v=-sn*x+cs*y,n=terrainNoise(seed,u/(spacing*anisotropy),v/spacing);
    const q=v/jointSpacingM+.16*terrainNoise(seed^197,u/3,v/3);
    const plate=Math.floor(q),ridge=1-4*Math.abs(q-plate-.5);
    return {value:(1-weathering)*(.7*ridge+.3*n)+weathering*n,plate};
  };
}

// Refine the actual legacy triangles, not an independent height field.
// Only edges with TWO eligible incident triangles may receive a new point.
// A shared point is emitted once, reused by both faces; the outer polygon,
// authored corners, void and cliff fans are never moved.
export function refineRockSurface(geometry,locked,materials,legacy,profile){
  const {grid:{width,height,cellMeters:m,origin:[ox,oy]},cell,groups,vertex}=geometry;
  const {rect:[left,top,w,h],seed,facetSpacingM:spacing,sizeVariation:variation,
    reliefM,directionDeg,anisotropy,jointSpacingM,weathering,boundaryBlendM}=profile;
  const active=new Set(),edges=new Map();
  const at=(x,y)=>x>=0&&y>=0&&x<width&&y<height?cell(x,y):-1;
  const dry=i=>i>=0&&materials[i]==='rock'&&!locked[i]&&legacy[i];
  for(let y=top;y<top+h;y++)for(let x=left;x<left+w;x++){
    const i=at(x,y);
    // Leave a full dry rock halo between this experiment and paths, wet
    // halves, foundations, void, cliffs and smooth materials.
    if(!dry(i)||[[x,y],[x+1,y],[x+1,y+1],[x,y+1]].some(([a,b])=>groups.has(vertex(a,b))))continue;
    let safe=true;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(!dry(at(x+dx,y+dy)))safe=false;
    if(safe)active.add(i);
  }
  const records=[];
  for(const i of active)for(const [half,parts] of legacy[i].entries())for(const face of parts){
    const ids=face.map((a,j)=>edgeId(a,face[(j+1)%3]));
    const record={i,half,face,ids,n:slope(face)};
    records.push(record);
    for(let j=0;j<3;j++){
      const a=face[j],b=face[(j+1)%3],key=ids[j];
      if(!edges.has(key))edges.set(key,{a,b,owners:[]});
      edges.get(key).owners.push(i);
    }
  }
  const angle=directionDeg*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
  const uv=(x,y)=>[cs*x+sn*y,-sn*x+cs*y];
  const field=rockProfileField(profile);
  const inCell=(x,y)=>active.has(at(x,y));
  function envelope(x,y){
    const u=(x-ox)/m,v=(y-oy)/m,cx=Math.floor(u+EPS),cy=Math.floor(v+EPS);
    let d=boundaryBlendM;
    for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){
      if(inCell(i,j))continue;
      d=Math.min(d,m*Math.hypot(Math.max(i-u,0,u-i-1),Math.max(j-v,0,v-j-1)));
    }
    return clamp(d/boundaryBlendM,0,1);
  }
  const isCorner=p=>nearInt((p[0]-ox)/m)&&nearInt((p[1]-oy)/m);
  const displaced=(p,scale)=>isCorner(p)?p:[p[0],p[1],p[2]+scale*reliefM*envelope(p[0],p[1])*field(p[0],p[1]).value];
  const splitEdges=new Map();
  for(const [key,{a,b,owners}] of edges){
    if(owners.length!==2||owners.some(i=>faces(legacy[i]).length>4)||length(a,b)<=spacing)continue;
    // Stable orientation before jittering; the new sample lies on the shared
    // edge in XY, and both incident triangles reuse the exact same point.
    const [p,q]=coord(a)<coord(b)?[a,b]:[b,a];
    const t=.5+.24*variation*terrainNoise(seed^83,(p[0]+q[0])/(2*spacing),(p[1]+q[1])/(2*spacing));
    splitEdges.set(key,mix(p,q,t));
  }
  const sameWalk=(a,b)=>a>=walkNormal-EPS=== (b>=walkNormal-EPS);
  for(const scale of [1,.5,.25,.125]){
    const out=legacy.slice(),moved=new Map();
    for(const i of active)out[i]=[[],[]];
    const move=p=>{const k=coord(p);if(!moved.has(k))moved.set(k,displaced(p,scale));return moved.get(k);};
    let valid=true;
    for(const {i,half,face,ids,n} of records){
      const ring=[];
      for(let j=0;j<3;j++){ring.push(move(face[j]));if(splitEdges.has(ids[j]))ring.push(move(splitEdges.get(ids[j])));}
      const [a,b,c]=face,extent=Math.max(length(a,b),length(b,c),length(c,a));
      let pieces;
      if(ring.length>3||extent>spacing){
        const [u,v]=uv((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3);
        const wa=1/3+.15*variation*terrainNoise(seed^791,u/spacing,v/spacing),
          wb=1/3+.15*variation*terrainNoise(seed^273,v/spacing,u/spacing),wc=1-wa-wb;
        const p=displaced(a.map((z,k)=>wa*z+wb*b[k]+wc*c[k]),scale);
        pieces=ring.map((q,j)=>[q,ring[(j+1)%ring.length],p]);
      }else pieces=[ring];
      for(const tri of pieces){
        const nz=slope(tri);
        if(nz<=0||(profile.version===1&&!sameWalk(n,nz))){valid=false;break;}
        const x=tri.reduce((s,p)=>s+p[0],0)/3,y=tri.reduce((s,p)=>s+p[1],0)/3;
        const plate=(profile.version===1?'x1:':'rock:')+field(x,y).plate;
        // Smooth within a plate, split only at selected geological boundaries.
        // Leave boundary normals shared with the unchanged legacy surface.
        tri.crease=tri.map(p=>!isCorner(p)&&weathering<.75&&envelope(p[0],p[1])>.99?plate:0);
        out[i][half].push(tri);
      }
      if(!valid)break;
    }
    if(valid){
      out.profileStats={eligibleCells:active.size,scale,facesBefore:records.length,
        facesAfter:[...active].reduce((n,i)=>n+faces(out[i]).length,0)};
      return out;
    }
  }
  const out=legacy.slice();
  out.profileStats={eligibleCells:active.size,scale:0,facesBefore:records.length,facesAfter:records.length,reason:profile.version===1?'35-degree walkability protection':'surface winding protection'};
  return out;
}
