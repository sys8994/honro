// Everything a field draws that a body could walk into, without a GPU or a page:
// the real loaders and builders of the game, with pictures left blank.
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';

const blank=(width=2,height=2)=>({width,height,close(){}});
const context=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==='getImageData'||k==='createImageData'?
  (...a)=>{const [w,h]=a.slice(-2);return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};}:
  k==='measureText'?()=>({width:1}):/^create/.test(k)?()=>({addColorStop(){},setTransform(){}}):()=>{},set(o,k,v){o[k]=v;return true;}});
class Canvas {constructor(width=2,height=2){this.width=width;this.height=height;}getContext(){return context();}
  addEventListener(name,done){if(name==='load')queueMicrotask(()=>done.call(this));}removeEventListener(){}}
let ready=false;
function pageless(){
  if(ready)return;
  ready=true;
  const web=globalThis.fetch;
  globalThis.fetch=async(url,...rest)=>{
    const at=new URL(url?.url??url);
    if(at.protocol!=='file:')return web(url,...rest);
    const body=/\.(webp|png|jpe?g)$/.test(at.pathname)?new Uint8Array(1):await readFile(at);
    return new Response(body);
  };
  globalThis.self??=globalThis;
  globalThis.location??={search:'',href:'http://localhost/'};
  globalThis.OffscreenCanvas??=Canvas;
  globalThis.ProgressEvent??=class extends Event{};
  globalThis.document??={hidden:true,addEventListener(){},createElement:()=>new Canvas(),createElementNS:()=>new Canvas()};
  globalThis.createImageBitmap=async()=>blank();
}

export async function readPacket(path){
  const bytes=await readFile(new URL(path,new URL('../',import.meta.url)));
  return JSON.parse(path.endsWith('.gz')?gunzipSync(bytes):bytes);
}

/** `parts`: [{id,mesh,geometry,material,matrix}] in scene metres (x east, y up, z south). `id` is the placement's, where there is one. */
export async function drawnScene(packet){
  pageless();
  const [{THREE},{openRebirth},{buildWorldProps},{worldTerrainSteps},{through},{cteCampaignMap},{createWorldCombat}]=await Promise.all([
    import('../characters/world-api.mjs'),import('../src/rebirth/index.mjs'),import('../src/world3d-props.mjs'),
    import('../src/world3d-terrain.mjs'),import('../src/steps.mjs'),import('../src/cte/campaign-placement.mjs'),import('../src/world3d-combat.mjs')]);
  const map=cteCampaignMap(packet,packet.campaign.manifest),spatial=createWorldCombat(map,packet);
  const landscape=new THREE.Group(),props=new THREE.Group(),dynamicProps=new THREE.Group();
  const rebirth=await openRebirth(packet);
  const terrain=through(worldTerrainSteps(map,packet,landscape,null,spatial,undefined,dynamicProps,rebirth?.terrain));
  const report=await buildWorldProps(map,props,terrain,{q2:true},null,{shadows:false,animatedMounts:true,dynamicGroup:dynamicProps,artSet:rebirth?.props});
  if(rebirth?.pass?.group)landscape.add(rebirth.pass.group);
  const parts=[];
  for(const [root,layer] of [[props,'prop'],[dynamicProps,'hung'],[landscape,'land']]){
    root.updateMatrixWorld(true);
    root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const {geometry,material}=mesh,row={layer,mesh,geometry,material:[material].flat()[0],name:mesh.name};
      if(!mesh.isInstancedMesh){parts.push({...row,matrix:mesh.matrixWorld.clone()});return;}
      for(let i=0;i<mesh.count;i++){
        const matrix=new THREE.Matrix4();mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);
        parts.push({...row,matrix,id:mesh.userData.objectIds?.[i],slot:i});
      }
    });
  }
  return {THREE,parts,map,spatial,rebirth,terrain,report,landscape};
}

/** What the rest view itself sets out (ui2-rest.mjs): the fire, the book, the signpost, the logs. */
export function furnish({THREE,parts,rebirth},layout){
  const world=new THREE.Group(),own=r=>r,camp=rebirth?.camp,tavern=!!layout.rest.departure;
  const add=(object,id)=>{object.traverse(o=>{o.name=id;});if(object.parent!==world)world.add(object);};
  if(camp&&layout.campfire&&!layout.rest.objects.campfire){
    camp.hearth(world,own,layout.campfire,tavern?.83:1,{pot:tavern});
    for(const o of world.children)add(o,'rest:campfire');
  }
  for(const role of ['journal','departure']){
    const foot=layout[role],marker=!layout.rest.objects[role]&&foot&&camp?.marker(world,role);
    if(!marker)continue;
    marker.position.set(foot.x,foot.z,foot.y);
    if(tavern&&role==='journal')marker.scale.setScalar(.78);
    // It turns to face the lens; which way is not known here.
    add(marker,'rest:'+role);
  }
  const post=(id,p,radius,height,rise=0)=>{const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,20),new THREE.MeshBasicMaterial());mesh.position.set(p.x,p.z+rise+height/2,p.y);add(mesh,id);};
  if(layout.practice&&!layout.rest.objects.practice)post('rest:practice',layout.practice,.36,.8);
  if(layout.innkeeper)post('rest:innkeeper',layout.innkeeper,.22,1.6);
  for(const [cls,seat] of layout.logSeats){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(seat.length,seat.radius*2,seat.radius*2),new THREE.MeshBasicMaterial());
    mesh.position.set(seat.x,seat.z+seat.radius,seat.y);mesh.rotation.y=seat.heading;add(mesh,'rest:log-'+cls);
  }
  world.updateMatrixWorld(true);
  world.traverse(mesh=>{if(mesh.isMesh)parts.push({layer:'rest',mesh,geometry:mesh.geometry,material:[mesh.material].flat()[0],name:mesh.name,matrix:mesh.matrixWorld.clone()});});
}

// What a body goes through without harm: leaves, cloth, cord and paper; and what is ground, water, air or light.
const soft=/foliage|cloth|paper|strip|fringe|rope|twig|needle|leaf|leaves|straw$|furrow|chips?$|ash$|ember|^REBIRTH (ground|water|falls|far)|water|mist|plume|glow|light|flower|petal/i;
const unseen=/outer hills|drag marks|furrows|moths|dust|drifting|falling|falls|far (ranks|lights|river)|replaced|terrain|crop/i;
export const solidPart=part=>!soft.test(part.material?.name??'')&&!unseen.test(part.name)&&!part.material?.transparent&&part.material?.visible!==false&&
  !/^(cteGround|cteSteep|bodyRock|cliff|water)/.test(part.mesh.userData.terrain??part.name);

export const KNEE=.28,CROWN=1.7;
const clip=(polygon,at,sign)=>{
  const out=[];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],p=(a[2]-at)*sign,q=(b[2]-at)*sign;
    if(p>=0)out.push(a);
    if(p>=0!==q>=0){const t=p/(p-q);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,at]);}
  }
  return out;
};
/** The slice of a triangle a standing body can meet, or null. */
export function slice(triangle,low,high){
  const [a,b,c]=triangle;
  if(a[2]<low&&b[2]<low&&c[2]<low||a[2]>high&&b[2]>high&&c[2]>high)return null;
  const part=clip(clip(triangle,low,1),high,-1);
  return part.length>1?part:null;
}
/** Distance on the map from a point to such a slice; 0 inside it. */
export function awayFrom(x,y,polygon){
  let best=Infinity,side=0,inside=polygon.length>2;
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
    const cross=dx*(y-a[1])-dy*(x-a[0]);
    if(l>1e-10){if(side&&cross*side<0)inside=false;side||=Math.sign(cross);}
    const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0;
    best=Math.min(best,Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y));
  }
  return inside&&side?0:best;
}

/** The solid triangles of a scene by square metre, as map points [x,y,height]. */
export async function drawnSolids({THREE,parts},{keep=solidPart,tier=()=>true}={}){
  const {deformVegetationPoint}=await import('../src/world3d-vegetation-deform.mjs');
  const cells=new Map(),rows=[],v=new THREE.Vector3(),q=new THREE.Vector3(),size=1;
  for(const part of parts){
    if(!keep(part)||!tier(part))continue;
    const {geometry,matrix,slot}=part,position=geometry.attributes.position,index=geometry.index;
    const bend=geometry.attributes.propDeform,touch=geometry.attributes.propContact;
    let coefficients=null;
    if(bend&&slot!==undefined){
      const deform=[...bend.array.slice(slot*4,slot*4+4)],contact=[...touch.array.slice(slot*4,slot*4+4)];
      coefficients={kind:/pine|bark/i.test(part.name+part.material.name)?'pine':/shrub/.test(part.name)?'shrub':'rock',deform,contact};
    }
    const n=position.count,at=new Float32Array(n*3);
    for(let i=0;i<n;i++){
      v.fromBufferAttribute(position,i);
      if(coefficients){deformVegetationPoint(q.copy(v),coefficients,v);}
      v.applyMatrix4(matrix);at[i*3]=v.x;at[i*3+1]=v.z;at[i*3+2]=v.y;
    }
    const row={id:part.id??part.name,name:part.name,material:part.material.name,placed:part.id!==undefined,at,index},order=rows.push(row)-1,total=index?index.count:n;
    for(let i=0;i<total;i+=3){
      const [a,b,c]=[0,1,2].map(k=>(index?index.getX(i+k):i+k)*3);
      const x0=Math.floor(Math.min(at[a],at[b],at[c])/size),x1=Math.floor(Math.max(at[a],at[b],at[c])/size);
      const y0=Math.floor(Math.min(at[a+1],at[b+1],at[c+1])/size),y1=Math.floor(Math.max(at[a+1],at[b+1],at[c+1])/size);
      for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
        const key=x*100003+y;let cell=cells.get(key);
        if(!cell)cells.set(key,cell=[]);
        cell.push(order,a,b,c);
      }
    }
  }
  function *near(x,y,reach){
    const seen=new Set();
    for(let i=Math.floor((x-reach)/size);i<=Math.floor((x+reach)/size);i++)for(let j=Math.floor((y-reach)/size);j<=Math.floor((y+reach)/size);j++){
      const cell=cells.get(i*100003+j);if(!cell)continue;
      for(let k=0;k<cell.length;k+=4){
        const row=rows[cell[k]],key=cell[k]*1e7+cell[k+1]*31+cell[k+2]*7+cell[k+3];
        if(seen.has(key))continue;seen.add(key);
        yield [row,[1,2,3].map(n=>{const p=cell[k+n];return [row.at[p],row.at[p+1],row.at[p+2]];})];
      }
    }
  }
  return {rows,
    /** The triangles about a point of the map, each with the row it belongs to. */
    around:near,
    /** What a body standing at a point of the floor is in: nearest first, [{id,away}] closer than `reach`. */
    touching({x,y,z},reach=.26,low=KNEE,high=CROWN){
      const found=new Map();
      for(const [row,triangle] of near(x,y,reach)){
        const part=slice(triangle,z+low,z+high);if(!part)continue;
        const away=awayFrom(x,y,part);
        if(away<reach&&away<(found.get(row.id)?.away??Infinity))found.set(row.id,{id:row.id,name:row.name,material:row.material,away});
      }
      return [...found.values()].sort((a,b)=>a.away-b.away);
    }};
}
