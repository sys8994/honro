import {terrainNoise,terrainHash} from './terrain-noise.mjs';
import {visualMaterialAt,CAVE_MATERIALS} from './environment-catalog.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const ROCK_PROFILE_CHOICES=Object.freeze([['granite-fractured','화강암 면군'],['vertical-joints','수직 절리'],['layered-weathered','판상 풍화암'],['limestone-karst','석회암 용식형'],['flowstone-eroded','유석 침식형']]);
// Scale is the coarsest sample pitch, in metres. A joint needs multiple
// real samples across its width. Neither amplitude nor density is global.
const formations={
  'granite-fractured':{axis:32,stretch:1.6,spacing:5.8,age:.19,depth:.32},
  'vertical-joints':{axis:14,stretch:4.3,spacing:4.6,age:.12,depth:.39},
  'layered-weathered':{axis:64,stretch:3.4,spacing:4.2,age:.36,depth:.27},
  'limestone-karst':{axis:24,stretch:2.2,spacing:5.2,age:.53,depth:.34},
  'flowstone-eroded':{axis:12,stretch:3,spacing:4.3,age:.69,depth:.22}
};
const context={spire:'vertical-joints',wall:'vertical-joints',ravine:'vertical-joints',shelf:'layered-weathered',skylight:'limestone-karst'};
export function makeRockProfile(kind,seed,step=.5){
  if(!Object.hasOwn(formations,kind))throw Error('지원하지 않는 암반 표면입니다.');
  const {axis,stretch,spacing,age,depth}=formations[kind],pitch=step||.5;
  const vary=i=>2*terrainHash(seed,i,21)-1;
  return {version:2,kind,seed,directionDeg:Math.round(axis+vary(1)*36+360)%360,
    anisotropy:stretch+.35*vary(2),weathering:age+.08*vary(3),
    facetSpacingM:Math.max(.45,pitch*(2.4+.42*vary(4))),
    jointSpacingM:Math.min(24,Math.max(1.2,pitch*spacing*(1+.16*vary(5)))),
    reliefM:clamp(pitch*depth*(1+.15*vary(6)),.025,1.2)};
}
function parameters(raw,step){
  const {kind,seed}=raw;
  if(raw.version!==2||!Object.hasOwn(formations,kind))throw Error('Unsupported CTE surface profile');
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid CTE surface seed');
  const p=makeRockProfile(kind,seed,step);
  for(const [key,lo,hi,d] of [['facetSpacingM',.25,12],['sizeVariation',0,.6,.45],
    ['reliefM',.01,1.2],['directionDeg',0,360],['anisotropy',1,5],
    ['jointSpacingM',.4,24],['weathering',0,1],['boundaryBlendM',.2,2,.5]]){
    const n=raw[key]??p[key]??d;
    if(!Number.isFinite(n)||n<lo||n>hi)throw Error('Invalid CTE surface '+key);
    p[key]=n;
  }
  return p;
}
export function rockSurfaceProfile(raw,grid){
  if(raw===undefined)return null;
  const {rect}=raw;
  if(!Array.isArray(rect)||rect.length!==4||!rect.every(Number.isInteger)||rect[0]<0||rect[1]<0||
    rect[2]<1||rect[3]<1||rect[0]+rect[2]>grid.width||rect[1]+rect[3]>grid.height)
    throw Error('CTE surface region must be inside the grid');
  return {...parameters(raw,grid.cellMeters*.5),rect:[...rect]};
}
// Author settings are sparse. A different material takes effect immediately
// where no rock type was explicitly painted. Body fields rotate with the body.
// Geology comes from the kit context, then from a material that names a
// formation. A wet finish names none, so wet granite keeps its granite faces;
// flowstone is an explicit surfaceProfile for real cave flow.
export function defaultRockKind(use,material){
  return context[use]??CAVE_MATERIALS[material]?.profile??'granite-fractured';
}
export function bodyProfile(body){
  const {base,formation,visualMaterial,step,surfaceProfile}=body;
  const use=base?.outcrop?.kind??formation?.kit;
  const kind=defaultRockKind(use,visualMaterial);
  const seed=base?.seed??formation?.seed??17;
  const p=parameters(surfaceProfile??{version:2,kind,seed},step);
  if(!surfaceProfile&&formation?.yawDeg)p.directionDeg=(p.directionDeg+formation.yawDeg+360)%360;
  return p;
}

const fold=t=>1-4*Math.abs(t-Math.floor(t)-.5);
const seam=t=>Math.max(0,1-6*Math.abs(t-Math.round(t)));
export function rockProfileField({kind,directionDeg,seed,facetSpacingM:spacing,anisotropy,jointSpacingM:j,weathering,sizeVariation=.45}){
  const angle=directionDeg*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
  return (x,y,z=0)=>{
    const u=cs*x+sn*y,v=-sn*x+cs*y;
    const broad=terrainNoise(seed^197,u/(spacing*anisotropy*1.7),(v+.38*z)/(spacing*2.3));
    const drift=sizeVariation*.48*terrainNoise(seed,u/(j*2),(v+.28*z)/(j*2));
    const a=v/j+drift+.12*z/(anisotropy*j),b=(u+.29*z)/(j*1.37)-drift,c=(z+.23*u-.13*v)/j+.65*drift;
    let form,plate;
    if(kind==='vertical-joints'){
      form=.76*fold(a)+.24*fold(b*.67)-.38*seam(a);
      plate=Math.floor(a)*37+Math.floor(b*.67);
    }else if(kind==='layered-weathered'){
      form=.66*fold(c)+.22*fold(a*.63)-.46*seam(c+.08);
      plate=Math.floor(c)*37+Math.floor(a*.63);
    }else if(kind==='limestone-karst'){
      const r=a+.28*terrainNoise(seed^73,u/(j*1.8),z/(j*1.3));
      const pocket=terrainNoise(seed^611,(u+.3*z)/(j*.85),v/(j*.85));
      form=.5*pocket+.3*fold(b)-.89*(.5+.5*Math.cos(r*Math.PI*2))**4;
      plate=Math.floor(r);
    }else if(kind==='flowstone-eroded'){
      form=.64*Math.cos(a*Math.PI*2)+.24*Math.cos(c*Math.PI);
      plate=0;
    }else{
      const f=fold(a),g=fold(b),h=fold(c+.17*a);
      form=.67*Math.min(f,g)+.33*h-.27*Math.max(seam(a),seam(b));
      plate=(Math.floor(a)*37+Math.floor(b))*2+Number(f>g);
    }
    return {value:form*(1-.67*weathering)+broad*weathering,plate:plate+32768};
  };
}

// The lattice is shared by CTE-Q, HPX, water and the editor. Bend spans
// relative to their endpoints,
// so a planar part of the fracture field stays planar, even across cells.
export function groundFinish(geometry,terrain,locked,volumes,override){
  const {grid:{width:w,height:h,cellMeters:m},cells,groups,vertex}=geometry;
  const seed=terrain.surfaceSeed??1701;
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid terrain.surfaceSeed');
  const profiles=new Map(),active=new Array(cells.length),reserved=new Set();
  for(const {cells:[l,t,r,b]} of volumes)for(let y=t-1;y<=b;y++)for(let x=l-1;x<=r;x++)reserved.add(y*w+x);
  const region=override?.rect;
  const stats={eligibleCells:0,facesBefore:0,facesAfter:0,scale:1};
  const dry=i=>cells[i]&&!locked[i]&&!reserved.has(i)&&terrain.materials[i]==='rock';
  for(let i=0;i<cells.length;i++){
    if(!dry(i))continue;
    const x=i%w,y=Math.floor(i/w);
    const local=region&&x>=region[0]&&x<region[0]+region[2]&&y>=region[1]&&y<region[1]+region[3]&&
      x>0&&x<w-1&&y>0&&y<h-1&&[-w,0,w].every(k=>dry(i+k-1)&&dry(i+k)&&dry(i+k+1))&&
      ![vertex(x,y),vertex(x+1,y),vertex(x,y+1),vertex(x+1,y+1)].some(k=>groups.has(k));
    const material=visualMaterialAt(terrain,i),kind=defaultRockKind(undefined,material);
    if(local&&!profiles.has('override'))profiles.set('override',{p:override,field:rockProfileField(override),local:true});
    if(!profiles.has(kind)){
      const p=makeRockProfile(kind,seed,m*.5);
      profiles.set(kind,{p,field:rockProfileField(p),local:false});
    }
    active[i]=local?{...profiles.get('override'),base:profiles.get(kind)}:profiles.get(kind);
  }
  // A broad broken bed on steep exposures, shared by all four incident
  // cells. Never move a shoreline, a fan, a foundation or a plateau.
  const bed=rockProfileField(makeRockProfile('granite-fractured',seed,m*1.43));
  const moved=new Map();
  function shoulder(x,y,p){
    const i=y*w+x;
    if(!x||!y||x===w||y===h||groups.has(vertex(x,y)))return p;
    if(moved.has(i))return moved.get(i);
    if(!active[i]||!active[i-1]||!active[i-w]||!active[i-w-1])return p;
    const dx=cells[i][0][1][2]-cells[i-1][0][0][2],dy=cells[i][1][2][2]-cells[i-w][0][0][2];
    // Do not drag a sloping shoulder across the edge of a gentle landing.
    const quiet=Math.min(...[i-1,i,i-w-1,i-w].map(k=>{
      const [[a,b,c],[,,d]]=cells[k];
      return Math.max(a[2],b[2],c[2],d[2])-Math.min(a[2],b[2],c[2],d[2]);
    }));
    const rise=clamp((Math.hypot(dx,dy)/m-1.08)*.53,0,1)*clamp((quiet/m-.63)*2,0,1);
    const q=rise?[p[0],p[1],p[2]+.56*m*rise*bed(...p).value]:p;
    moved.set(i,q);
    return q;
  }
  function finish(i,halves){
    const row=active[i];
    if(!row)return halves;
    const {p,field,local}=row,x=i%w,y=Math.floor(i/w);
    const [[a,b,c],[,,d]]=cells[i],corner=[a,b,c,d],sides=[i-w,i+1,i+w,i-1];
    const share=[y>0,x<w-1,y<h-1,x>0].map((ok,k)=>ok&&active[sides[k]]);
    const keys=[`cliff:x:${x}:${y}`,`cliff:y:${x+1}:${y}`,`cliff:x:${x}:${y+1}`,`cliff:y:${x}:${y}`];
    const tips=[shoulder(x,y,a),shoulder(x+1,y,b),shoulder(x+1,y+1,c),shoulder(x,y+1,d)];
    const cache=[];
    function split(k,mid){
      if(cache[k])return cache[k];
      if(k<4&&(!share[k]||geometry.edges.has(keys[k])))return mid;
      // An override ends exactly at the selected perimeter. Both faces
      // use the underlying default there, including protected islands.
      const other=share[k],useDefault=k<4&&!(local&&other.local);
      const style=useDefault?(row.base??row):row;
      if(useDefault&&(other.base??other)!==style)return mid;
      const {p,field,local:overridden}=style;
      const l=corner[k%4],r=corner[k===4?2:(k+1)%4];
      const offset=((tips[k%4][2]-l[2])+(tips[k===4?2:(k+1)%4][2]-r[2]))*.5;
      const base=l.map((v,j)=>(v+r[j])*.5);
      const diff=field(...base).value-.5*(field(...l).value+field(...r).value);
      const steep=Math.min(1,Math.abs(r[2]-l[2])/m);
      const strength=overridden?Math.min(p.reliefM,m*.29)*Math.min(1,.5*m/p.boundaryBlendM):p.reliefM*(.29+.71*steep);
      const dz=clamp(diff,-1,1)*strength;
      return cache[k]=[base[0],base[1],base[2]+offset+dz+(mid[2]-base[2])*(.19+.65*p.weathering)];
    }
    const move=v=>{
      const index=corner.indexOf(v);
      if(index>=0)return tips[index];
      const u=(v[0]-a[0])/m,t=(v[1]-a[1])/m;
      return split(t<.01?0:u>.99?1:t>.99?2:u<.01?3:4,v);
    };
    const paired=halves[0].length===1&&halves[1].length===1;
    const center=paired?split(4,a.map((v,j)=>(v+c[j])*.5)):null;
    const bisect=paired&&(local||Math.abs(center[2]-(a[2]+c[2])*.5)>m*.021);
    const [A,B,C,D]=tips;
    const result=bisect?[[[A,B,center],[center,B,C]],[[A,center,D],[center,C,D]]]:
      halves.map(parts=>parts.map(tri=>tri.map(move)));
    if(local){
      stats.eligibleCells++;
      stats.facesBefore+=halves[0].length+halves[1].length;
      for(const parts of result){
        // Only an expressly finer pitch calls for a centroid in an
        // existing face. The entire ring stays untouched.
        if(!bisect&&p.facetSpacingM<m){
          const original=parts.splice(0);
          for(const [l,r,s] of original){
            const point=l.map((v,k)=>(v+r[k]+s[k])/3);
            point[2]+=Math.min(.048*m,p.reliefM)*field(...point).value;
            parts.push([l,r,point],[r,s,point],[s,l,point]);
          }
        }
        stats.facesAfter+=parts.length;
        for(const face of parts){
          const center=face[0].map((v,k)=>(v+face[1][k]+face[2][k])/3);
          const plate=field(...center).plate;
          face.crease=face.map(v=>!tips.includes(v)&&p.weathering<.68?plate:0);
        }
      }
    }
    return result;
  }
  return {finish,stats};
}
