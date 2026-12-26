import {THREE} from '../../../characters/world-api.mjs';
import {createTether} from './threads.mjs';

// What she has in her hands: one cord down from each of so many limbs. Held, it is
// drawn nearly straight; let go, it swings back under its limb and hangs there.
const {lerp,smoothstep:smooth}=THREE.MathUtils,MARKS=16;
const HANDS=[['hand_l','handL','hand_L'],['hand_r','handR','hand_R']];
const boneOf=(entry,names)=>{for(const n of names){const b=entry.rig?.getObjectByName(n);if(b)return b;}return null;};
export const handOf=(entry,side,into)=>{const b=entry&&boneOf(entry,HANDS[side]);return b?b.getWorldPosition(into):null;};

// `tops` in map metres [east, south, height]; `floor(x,y)` the ground under them.
export function createHold(tops,floor){
  const group=new THREE.Group(),p=new THREE.Vector3(),rows=tops.map(top=>({top,tether:createTether(MARKS,{radius:.0034}),low:Math.max(floor(top[0],top[1])+.5,top[2]-3.4)}));
  group.name='REBIRTH cords in her hands';for(const r of rows)group.add(r.tether.mesh);
  return {
    group,
    // `loose(i)` 0..1: how far the i-th has been let go.
    update(entry,{clock,camera,pixels,loose=()=>0,strain=0}){
      const shown=!!entry?.root.visible,hands=shown?[0,1].map(i=>handOf(entry,i,p)?.toArray()):[];
      for(const [i,r] of rows.entries()){
        const k=smooth(loose(i),0,1),hand=hands[i%2]??hands[0];r.tether.mesh.visible=!!hand||k>=1;
        if(!r.tether.mesh.visible)continue;
        const sway=.35*Math.sin(clock*1.5+i)*(k<1?k:.18),hung=[r.top[0]+.12+sway,r.top[1]+.10+sway*.6,r.low],held=hand?[hand[0],hand[2],hand[1]]:hung;
        const end=held.map((v,j)=>lerp(v,hung[j],k)),long=Math.hypot(...end.map((v,j)=>v-r.top[j])),sag=long*lerp(.012,.05,Math.sin(k*Math.PI));
        r.tether.lay(Array.from({length:MARKS},(_,n)=>{const t=n/(MARKS-1);return [lerp(r.top[0],end[0],t),lerp(r.top[1],end[1],t),lerp(r.top[2],end[2],t)-sag*4*t*(1-t)];}));
        r.tether.pull({shiver:lerp(.004+.012*strain,.001,k)});r.tether.update(camera,pixels);
      }
    },
    dispose(){group.removeFromParent();for(const r of rows)r.tether.dispose();},
  };
}
