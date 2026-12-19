import {THREE} from '../characters/world-api.mjs';
import {lanternFlame} from './world3d-emission.mjs';

// Fixed authored beacon and sampled road-side orientation. Inputs are Three render metres.
export function artQLanternSocket(query,{propsReport}){
  const scene=query.get('art5Scene');
  if(scene==='occlusion'||scene==='entry')return null;
  const owner=scene==='lower'?'목교 석등':'돌다리 석등';
  const lantern=propsReport.placed.get(owner)?.transform;
  if(!lantern)return null;
  const {at,scale}=lantern;
  return {owner,at,scale,
    flame:at.clone().add(new THREE.Vector3(0,.871*scale[1],.106*scale[1])),
    road:at.clone().add(new THREE.Vector3(-.20,0,.51))};
}

const candidates=new Set(['emissive','decal','spot','shadow']);

/** One authored source at the near bridge. No extra lighting slots in daylight. */
export function bridgeLantern(world, socket, mode, previewActive){
  if(!socket)return null;
  const size=socket.scale[1];
  const method=candidates.has(mode)?mode:'shadow';
  const fixture=new THREE.Group();
  fixture.name='Bridge lantern (ART-Q)';
  const directs=method==='spot'||method==='shadow';
  const emitter=previewActive?null:lanternFlame();
  if(emitter){
    emitter.position.copy(socket.flame);
    emitter.scale.setScalar(size);
    fixture.add(emitter);
  }

  let lamp;
  if(directs){
    lamp=new THREE.SpotLight(0xffbc74,0,3.60,.82,.70,2);
    lamp.name='Bridge lantern local light';
    lamp.position.copy(socket.flame);
    // Use the open side of the chamber; the bridge edge is part of the receiver.
    lamp.position.z+=.151*size;
    lamp.position.y+=.063*size;
    lamp.target.position.copy(socket.road).add(new THREE.Vector3(.98,.11,.49));
    lamp.castShadow=method==='shadow';
    if(lamp.castShadow){
      lamp.shadow.mapSize.set(256,256);
      lamp.shadow.camera.near=.13;
      lamp.shadow.camera.far=lamp.distance;
      lamp.shadow.bias=-.00035;
      lamp.shadow.normalBias=.028;
      lamp.shadow.intensity=1;
      lamp.shadow.radius=2;
      lamp.shadow.autoUpdate=false;
    }
    fixture.add(lamp,lamp.target);
  }

  return {
    update(gain){
      if(gain<.025){
        fixture.removeFromParent();
        return;
      }
      if(!fixture.parent){
        world.add(fixture);
        if(lamp?.castShadow)lamp.shadow.needsUpdate=true;
      }
      if(emitter)emitter.material.emissiveIntensity=1.32*gain;
      if(lamp)lamp.intensity=10.1*gain;
    },
    refreshShadow(){if(fixture.parent&&lamp?.castShadow)lamp.shadow.needsUpdate=true;},
    stats(){
      return {method,active:!!fixture.parent,lights:fixture.parent&&lamp?1:0,
        radius:lamp?.distance??0,shadowSize:lamp?.castShadow?lamp.shadow.mapSize.x:0};
    },
  };
}
