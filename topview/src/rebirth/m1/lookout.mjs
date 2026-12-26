import {createGlow,flicker} from '../act1/glow.mjs';
import {createKeepsake} from '../act1/keepsakes.mjs';
import {createPlume} from '../fire.mjs';
import {createLedges} from '../act1/stones.mjs';

// The ledge behind the boulders at the edge of the woodcutters' yard. Those who
// were leaving sat here a moment and looked back. Far down in the dark of the
// wood there is one lamp, and smoke over it.
const INN={lamp:[-20.8,57.9,-.35],smoke:[-23.6,56.2,1.9]},SEAT=[-23.35,14.75];
export function createLookout(look,ground){
  const owned=[],own=o=>{owned.push(o);return o;};
  const lamp=createGlow({size:[2.2,2.2],core:.085,power:.85,intensity:0}),smoke=createPlume(own,look,{width:2.6,height:11,strength:.55,speed:.24,lean:.7});
  const [x,y,z]=INN.smoke;smoke.mesh.position.set(x,z,y);
  const seat=createLedges([{seed:4417,at:[...SEAT,ground.height(...SEAT)+.14],half:[.60,.40,.30],yaw:24,kind:'shelf',step:.2}],ground,'seat on the ledge');
  const bowl=createKeepsake('bowl',{at:[SEAT[0]+.95,SEAT[1]+.25,ground.height(SEAT[0]+.95,SEAT[1]+.25)+.075],turn:.8,tilt:[Math.PI,0]});
  owned.push(lamp,seat,bowl);
  return {meshes:[lamp.mesh,smoke.mesh,seat.mesh,bowl.mesh],
    update(time){smoke.update(time);lamp.show(INN.lamp,flicker(time*.6,2));},
    dispose(){for(const o of [lamp,smoke,seat,bowl])o.mesh.removeFromParent();for(const o of owned)o.dispose();},
  };
}
