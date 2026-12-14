import {THREE} from '../characters/world-api.mjs';
const flameSockets={
  'cave-candle':[0,.33,0],
  'cave-oil-lamp':[0,.32,0],
  'cave-work-lamp':[0,.303,-.29],
};

export function caveMountRotation(normal,yaw){
  const up=new THREE.Vector3(0,1,0);
  const rotation=new THREE.Quaternion();
  if(Math.abs(normal.y)<.60){
    const down=up.clone().negate().addScaledVector(normal,normal.y).normalize();
    const right=new THREE.Vector3().crossVectors(normal,down).normalize();
    rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,normal,down));
  }else rotation.setFromUnitVectors(up,normal);
  return rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up,yaw));
}

export function caveFlamePosition(placement){
  const {terrainPose,rotation=0,visual}=placement;
  const {scale=1,axes=[1,1,1]}=visual.act1Model??{};
  const point=new THREE.Vector3(placement.x,placement.z,placement.y);
  const offset=new THREE.Vector3(...(flameSockets[placement.asset]??[0,.3,0]));
  offset.multiply(new THREE.Vector3(...axes)).multiplyScalar(scale);
  if(terrainPose){
    const {x,y,z}=terrainPose.normal;
    const normal=new THREE.Vector3(x,z,y).normalize();
    offset.applyQuaternion(caveMountRotation(normal,rotation));
    point.addScaledVector(normal,-terrainPose.embed);
  }
  return point.add(offset);
}

// Exactly four shadowless local light slots, reused for the nearest authored
// cave fixtures. Every other flame remains emissive. No lamp changes HPX.
export function cavePracticalLights(world){
  let lamps=[],active=new Set();
  const group=new THREE.Group();group.name='Cave practical light slots';
  const slots=Array.from({length:4},()=>{const l=new THREE.PointLight(0xffb575,0,4,2);group.add(l);return l;});
  const focus=new THREE.Vector3();
  return {
    dispose(){group.removeFromParent();},
    update(rows,camera){
      lamps=Array.from(rows).filter(p=>p.visual?.practicalLight&&!p.invalid);
      if(!lamps.length){active.clear();if(group.parent)world.remove(group);return;}
      if(!group.parent)world.add(group);
      camera.getWorldDirection(focus);focus.multiplyScalar(8).add(camera.position);
      // Keep incumbents across near-ties; no extra lights or per-frame random flicker.
      const score=entry=>entry.at.distanceToSquared(focus)*(active.has(entry.p.id)?.8:1);
      const chosen=lamps.map(p=>({p,at:caveFlamePosition(p)})).sort((a,b)=>score(a)-score(b)||String(a.p.id).localeCompare(String(b.p.id))).slice(0,4);
      active=new Set(chosen.map(entry=>entry.p.id));
      for(let i=0;i<slots.length;i++){
        const l=slots[i],entry=chosen[i];
        if(!entry){l.intensity=0;continue;}
        l.position.copy(entry.at);l.intensity=entry.p.asset==='cave-candle'?1.1:entry.p.asset==='cave-work-lamp'?3.6:2.6;
        l.distance=entry.p.asset==='cave-candle'?2.0:3.8;
      }
    }
  };
}
