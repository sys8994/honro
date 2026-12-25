import {THREE} from '../../../characters/world-api.mjs';
import {createEmbers,createFlame,createPlume} from '../fire.mjs';

// Fires people have lit out on the field. What they shine on comes from the
// same lamps as every torch (world3d-cave-lights.mjs); here are the flames of a
// `watch_fire` and the glow that all of them leave in the air.
const heights={watch_fire:.62,'pine-torch':1.54},glow={watch_fire:26,'pine-torch':9};
export function createHearths(packet,look,wind=1){
  const rows=(packet.placements??[]).filter(p=>heights[p.asset]);
  if(!rows.length)return null;
  const owned=[],own=resource=>{owned.push(resource);return resource;},group=new THREE.Group(),moving=[];
  group.name='REBIRTH field fires';
  const color=new THREE.Color(1,.42,.12);
  const spots=rows.map(({id,asset,x,y,z,scale=1},i)=>{
    if(asset==='watch_fire'){
      const fire=new THREE.Group(),flame=createFlame(own),embers=createEmbers(own),smoke=createPlume(own,look,{width:1.3+.9*Math.max(0,wind-1),height:4.6,strength:.34,speed:.42,lean:.5*wind});
      fire.position.set(x,z,y);fire.scale.setScalar(scale);flame.mesh.position.y=.10;smoke.mesh.position.y=.55;
      fire.add(flame.mesh,embers.mesh,smoke.mesh);group.add(fire);
      moving.push({id,fire,parts:[flame,embers,smoke],phase:i*3.1});
    }
    return {id,at:new THREE.Vector3(x,z+heights[asset]*scale,y),light:{intensity:glow[asset],color}};
  });
  let clock=0,lit=spots;
  return {
    group,air:()=>lit,
    update(dt,broken){
      clock+=dt;
      lit=broken?.size?spots.filter(s=>!broken.has(s.id)):spots;
      for(const {id,fire,parts,phase} of moving){fire.visible=!broken?.has(id);if(fire.visible)for(const part of parts)part.update(clock+phase);}
    },
    dispose(){group.removeFromParent();for(const resource of owned)resource.dispose();},
  };
}
