import {THREE} from '../characters/world-api.mjs';
// Exactly four shadowless local light slots, reused for the nearest authored
// cave fixtures. Every other flame remains emissive. No lamp changes HPX.
export function cavePracticalLights(world){
  let lamps=[],active=new Set();
  const group=new THREE.Group();group.name='Cave practical light slots';
  const slots=Array.from({length:4},()=>{const l=new THREE.PointLight(0xffb575,0,4,2);group.add(l);return l;});
  const focus=new THREE.Vector3();
  return {
    update(rows,camera){
      lamps=Array.from(rows).filter(p=>p.visual?.practicalLight&&!p.invalid);
      if(!lamps.length){active.clear();if(group.parent)world.remove(group);return;}
      if(!group.parent)world.add(group);
      camera.getWorldDirection(focus);focus.multiplyScalar(8).add(camera.position);
      const pos=p=>new THREE.Vector3(p.x+(p.terrainPose?.normal.x??0)*.30,p.z+(p.terrainPose?.normal.z??0)*.30+(p.terrainPose?.normal.z<-.45?0:.30),p.y+(p.terrainPose?.normal.y??0)*.30);
      // Keep incumbents across near-ties; no extra lights or per-frame random flicker.
      const score=entry=>entry.at.distanceToSquared(focus)*(active.has(entry.p.id)?.8:1);
      const chosen=lamps.map(p=>({p,at:pos(p)})).sort((a,b)=>score(a)-score(b)||String(a.p.id).localeCompare(String(b.p.id))).slice(0,4);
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
