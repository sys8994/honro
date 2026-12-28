// What each chapter of act 1 kept at its own place (rebirth/act1/scenes), standing
// where that place lies in the one valley. A scene goes on reading its own map:
// its ground, its things and the lens are handed to it in its own coordinates.
// The battle is not: whatever a scene drew for a scripted moment stays away.
import {THREE} from '../../characters/world-api.mjs';
import {STAMPS} from './atlas.mjs';

const files={
  s02:()=>import('../rebirth/act1/scenes/02.mjs'),s03:()=>import('../rebirth/act1/scenes/03.mjs'),s04:()=>import('../rebirth/act1/scenes/04.mjs'),
  s05:()=>import('../rebirth/act1/scenes/05.mjs'),s06:()=>import('../rebirth/act1/scenes/06.mjs'),s07:()=>import('../rebirth/act1/scenes/07.mjs'),
  s08:()=>import('../rebirth/act1/scenes/08.mjs'),s09:()=>import('../rebirth/act1/scenes/09.mjs'),
};
const modules={};
export async function prepare(){
  await Promise.all(Object.entries(files).map(async ([id,open])=>{
    try{const own=await open();await own.prepare?.();modules[id]=own;}
    catch(error){console.warn('Open world scene',id,error);}
  }));
}
const REACH=70;
function local(id,parts){
  const {at:[dx,dy,dz],keep}=STAMPS.find(s=>s.id===id),{ground,packet,land}=parts,prefix=id+'-';
  const box=[Math.min(...keep.map(k=>k.length===3?k[0]-k[2]:k[0]))+dx,Math.min(...keep.map(k=>k.length===3?k[1]-k[2]:k[1]))+dy,Math.max(...keep.map(k=>k.length===3?k[0]+k[2]:k[2]))+dx,Math.max(...keep.map(k=>k.length===3?k[1]+k[2]:k[3]))+dy];
  const own=Object.create(ground);
  for(const key of ['soil','stone','damp','open','free','wild','road','crop','lift'])own[key]=(x,y)=>ground[key](x+dx,y+dy);
  own.height=(x,y)=>ground.height(x+dx,y+dy)-dz;
  own.normalAt=(x,y,target)=>ground.normalAt(x+dx,y+dy,target);
  const placements=packet.placements.filter(p=>p.id.startsWith(prefix)).map(p=>({...p,id:p.id.slice(prefix.length),x:p.x-dx,y:p.y-dy,z:p.z-dz}));
  const hidden={add:name=>parts.props.hidden.add(prefix+name),has:name=>parts.props.hidden.has(prefix+name),delete:name=>parts.props.hidden.delete(prefix+name)};
  const props=Object.create(parts.props,{hidden:{value:hidden}});
  const manifest=parts.packet.campaign?.scenes?.[id]??{anchors:{},actorSites:{},beats:{}};
  return {dx,dy,dz,box,parts:{...parts,ground:own,props,packet:{...packet,placements,campaign:{manifest},falls:[]},
    land:{...land,...(land.mere&&{mere:{level:land.mere.level-dz,at:[land.mere.at[0]-dx,land.mere.at[1]-dy],half:land.mere.half,asleep:true}})}}};
}
const still={units:[],honroMarkers:[],sceneryDamage:[],round:1,phase:'aim'};

export function createScene(parts){
  const rows=[];let renderer=null;
  for(const [id,own] of Object.entries(modules)){
    try{
      const row=local(id,parts),holder=new THREE.Group(),lens=new THREE.PerspectiveCamera();
      holder.name='REBIRTH '+id;holder.position.set(row.dx,row.dz,row.dy);holder.matrixAutoUpdate=false;holder.updateMatrix();
      rows.push({...row,id,holder,lens,scene:own.createScene(row.parts),well:true});
    }catch(error){console.warn('Open world scene',id,error);}
  }
  const quiet=(row,run)=>{if(!row.well)return;try{return run();}catch(error){row.well=false;row.holder.visible=false;console.warn('Open world scene',row.id,error);}};
  const near=(row,p)=>Math.hypot(Math.max(row.box[0]-p.x,0,p.x-row.box[2]),Math.max(row.box[1]-p.z,0,p.z-row.box[3]))<REACH;
  // The lens as it stands in the chapter's own coordinates.
  const eye=(row,camera)=>{
    const {lens}=row;lens.copy(camera,false);lens.matrixAutoUpdate=false;lens.matrixWorldAutoUpdate=false;
    lens.matrixWorld.copy(camera.matrixWorld);lens.matrixWorld.elements[12]-=row.dx;lens.matrixWorld.elements[13]-=row.dz;lens.matrixWorld.elements[14]-=row.dy;
    lens.matrixWorldInverse.copy(lens.matrixWorld).invert();lens.position.setFromMatrixPosition(lens.matrixWorld);lens.matrix.copy(lens.matrixWorld);
    lens.projectionMatrix.copy(camera.projectionMatrix);lens.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    return lens;
  };
  const at=new THREE.Vector3();let calm=1;
  return {
    mount(world,by){
      renderer=by;
      for(const row of rows){world.add(row.holder);quiet(row,()=>row.scene.mount?.(row.holder,renderer));row.holder.updateMatrixWorld(true);}
    },
    update(b,dt,camera,app,paused){
      const yard=rows.find(row=>row.id==='s09'),{x,z}=camera.position;
      if(yard)calm=Math.min(1,Math.max(.04,Math.hypot(Math.max(yard.box[0]+10-x,0,x-yard.box[2]+10),Math.max(yard.box[1]+10-z,0,z-yard.box[3]+10))/18));
      for(const row of rows){
        row.holder.visible=row.well&&near(row,camera.position);
        if(row.holder.visible)quiet(row,()=>row.scene.update?.(still,dt,eye(row,camera),null,paused));
      }
    },
    view(time,camera,above){
      for(const row of rows)if(row.holder.visible)quiet(row,()=>row.scene.view?.(time,eye(row,camera),above&&at.copy(above).sub(row.holder.position)));
    },
    gather(){},campers:()=>[],hush(){for(const row of rows)quiet(row,()=>row.scene.hush?.());},
    air:()=>rows.filter(row=>row.well&&row.holder.visible).flatMap(row=>(quiet(row,()=>row.scene.air?.())??[]).map(({at,light})=>({at:at.clone().add(row.holder.position),light}))),
    // Nothing goes by itself in the upper yard.
    stir:()=>calm,
    dispose(){for(const row of rows){try{row.scene.dispose?.();}catch{}row.holder.removeFromParent();}},
  };
}
