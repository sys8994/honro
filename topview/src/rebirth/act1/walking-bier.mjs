import {THREE} from '../../../characters/world-api.mjs';

// 빈 상여. The bier the villages share, come back from the burial of chapter 2
// with nobody on it and nobody under it. The old model of the chapter lends its
// bones; what one sees is the same frame (tools/rebirth/map-c/kit/rites.mjs), at
// the height at which hands would hold its poles, swaying in step with feet that
// are not there. When what sits on it has gone, it stands on its own legs again.
const HELD=.50,STEP=.66;
const {clamp,lerp}=THREE.MathUtils,rest=new THREE.Vector3(0,.14,0),none=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1),now=new THREE.Vector3();

export function dressBier(rig,kind,kit){
  const body=kit?.unit?.('village_bier'),core=rig.getObjectByName('core');
  if(!body||!core)return false;
  const own=[];rig.traverse(o=>{if(o.isMesh)own.push(o);});for(const o of own)o.removeFromParent();
  const load=new THREE.Group();load.name='carried';load.position.y=HELD-rest.y;load.add(body);core.add(load);
  return true;
}

export function poseBier(entry,{clip,dt,seconds,dead=false,reduced=false}){
  const s=entry.borne??={core:entry.rig.getObjectByName('core'),load:entry.rig.getObjectByName('carried'),last:null,phase:0,pitch:0,go:0,held:dead?0:1,fall:0},{core,load}=s;
  now.copy(entry.root.position);
  if(s.last&&dt>0){
    const over=Math.hypot(now.x-s.last.x,now.z-s.last.z),ease=1-Math.exp(-dt*5);
    // A cut to another place is not a step.
    if(over<1.2){
      s.phase+=over/STEP*Math.PI;s.go=lerp(s.go,over>dt*.25?1:0,ease);
      if(over>dt*.25){const ahead=Math.sin(entry.root.rotation.y)*(now.x-s.last.x)+Math.cos(entry.root.rotation.y)*(now.z-s.last.z)>=0?1:-1;s.pitch=lerp(s.pitch,clamp(-Math.atan2(now.y-s.last.y,over)*ahead,-.38,.38),ease*.7);}
    }
  }
  (s.last??=new THREE.Vector3()).copy(now);
  if(dead){s.fall=Math.min(1,s.fall+dt/.55);s.held=1-s.fall*s.fall;}else{s.fall=0;s.held=1;}
  if(clip==='Idle'||clip==='Walk'||dead){core.position.copy(rest);core.quaternion.copy(none);core.scale.copy(one);}
  const air=reduced?.3:1,step=Math.sin(s.phase),wait=1-s.go;
  load.position.y=-rest.y+s.held*(HELD+air*(s.go*.034*Math.abs(step)+wait*.012*Math.sin(seconds*1.3)));
  load.position.x=s.held*air*s.go*.026*Math.sin(s.phase);
  load.rotation.set(s.pitch,s.held*air*s.go*.018*Math.sin(s.phase*.5),s.held*air*(s.go*.040*step+wait*.010*Math.sin(seconds*.9+1)));
}
