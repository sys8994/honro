// GENESIS uses horizontal XY, height Z. The renderer and the journey use Y up.
import progression from '../../../game/config/progression.json' with {type:'json'};
import {gently,through} from '../steps.mjs';
import {worldCollisionSteps} from '../world3d-collision.mjs';
import {createWorldCombat} from '../world3d-combat.mjs';
import {spatialEngine} from '../engine.mjs';
import {prepareSkillPresentation} from '../skill-presentation.mjs';
import {groundProjection} from '../space.mjs';
import {terrainSpace} from '../terrain.mjs';
import {height,road,radius,limit,obstacles,decks,waterLevel} from './land.mjs';

globalThis.HonroTopview??={world3d:true};
globalThis.HONRO_PROGRESSION=progression;
await import('../../generated/core.4f5fcc2df96cc150.mjs');
await import('../../../shared/runtime/content.js');
await import('../../../shared/runtime/quest-targets.js');
await import('../../../shared/runtime/world.js');
await import('../../../shared/runtime/contribution-xp.js');
await import('../../../shared/runtime/progression.js');
export const C=globalThis.HONRO_CORE;
const content=globalThis.HONRO_CONTENT;
for(const cls of C.CLASS_IDS){
  const h=content.hero[cls];
  Object.assign(C.CLASSES[cls],{name:h.job,person:h.name,color:h.color,desc:h.line});
  C.BRANCHES[cls].forEach((b,i)=>b.name=h.branch[i]);
}
for(const [id,s] of Object.entries(C.SKILLS))s.name=content.skillNames[id]||s.name;
prepareSkillPresentation(globalThis,globalThis.HonroTopview)();
export const xyz=p=>({x:p.x,y:p.z,z:p.y});
export const scenePoint=p=>({x:p.x,y:p.z,z:p.y});

// Use exactly the visible field's diagonal in every cell. Batches share the
// same contact surface across material boundaries, including the stream bed.
function* fieldPacket(){
  const n=radius,surfaces=[],grid={origin:[-n,-n],width:2*n,height:2*n,cellMeters:1};
  function face(id,kind,material,landable=true,surfaceId=id){
    const entry={id,kind,surfaceId,material,landable,level:0,points:[]};
    surfaces.push(entry);return entry.points;
  }
  const floors=Object.fromEntries(['grass','path','rock','mud','wetRock'].map(m=>[m,face('field-'+m,'ground',m,true,'field')]));
  const water=face('stream','water','wetRock',false);
  for(let j=-n;j<n;j++)for(let i=-n;i<n;i++){
    if(i===-n)yield;
    const a=height(i,j),b=height(i+1,j),c=height(i,j+1),d=height(i+1,j+1);
    const low=Math.min(a,b,c,d),rise=Math.max(a,b,c,d)-low;
    const p=low<0?floors.mud:low<.18?floors.wetRock:rise>.68?floors.rock:road(i,j)<1.35?floors.path:floors.grass;
    p.push(i,j,a,i+1,j,b,i,j+1,c, i+1,j+1,d,i,j+1,c,i+1,j,b);
    if(low<=waterLevel)water.push(i,j,0,i+1,j,0,i,j+1,0,i+1,j+1,0,i,j+1,0,i+1,j,0);
  }
  for(const m of surfaces)m.points=new Float32Array(m.points);
  function prism(id,ring,base,top,material,placement=false){
    const sides=face(id,'prop',material,false);
    const cap=face(id,placement?'prop':'ground',material);
    for(let j=0;j<ring.length;j++){
      const a=ring[j],b=ring[(j+1)%ring.length];
      sides.push(...a,base,...b,base,...b,top,...b,top,...a,top,...a,base);
      if(j>0&&j<ring.length-1){
        cap.push(...ring[0],top,...a,top,...b,top);
        sides.push(...ring[0],base,...b,base,...a,base);
      }
    }
  }
  decks.forEach(({x,y,z,w,l,thickness},i)=>prism('deck'+i,
    [[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]],y-thickness,y,'wood'));
  const placements=[];
  obstacles.forEach(({x,z,r,h,id,asset,size,yaw},i)=>{
    const base=height(x,z);
    if(id)placements.push({id,kind:'doodad',asset,x,y:z,z:base,radius:r,scale:size,rotation:yaw});
    const ring=Array.from({length:8},(_,k)=>[x+Math.cos(k*Math.PI/4)*r,z+Math.sin(k*Math.PI/4)*r]);
    prism(id??'solid'+i,ring,base-1.5,base+h,/rock|cairn|stone/.test(asset)?'rock':'wood',!!id);
  });
  const cte={grid,solidSceneryVersion:1,voidMask:new Uint8Array(grid.width*grid.height),playBounds:[-limit,-limit,limit,limit],links:[],cliffs:[],terrainSurfaceId:'field',waterDepthLimit:.85,adaptiveVersion:1};
  return {bounds:[-n,-n,n,n],cte,metersPerCell:1,placements,collision:{version:1,surfaces}};
}
let cached;
function* fieldSteps(){
  const packet=yield* fieldPacket();
  const collision=yield* worldCollisionSteps(packet,0,{immutable:true});
  const map={...packet.cte.grid,cell:C.COMBAT_UNITS_PER_METER,tileWidth:64,tileHeight:44,
    objects:[],blockedWater:[],terrain:[],anchors:{},meta:{cte:true}};
  const world=createWorldCombat(map,packet,collision),space=terrainSpace(map,world);
  const Engine=spatialEngine(C,space,groundProjection(map.cell,64,44),world);
  return cached={world,space,Engine,projection:groundProjection(map.cell,64,44)};
}

// The browser yields to loading frames. Headless replays finish the same work synchronously.
export const warmField=()=>cached??gently(fieldSteps());
export const field=()=>cached??through(fieldSteps());
