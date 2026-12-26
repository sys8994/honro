// 바람 없는 마당. Not one leaf has come down, and nothing goes by itself: only
// what somebody does. A step in the water, and the ring that runs out from it. A
// round of stone that takes some of the weight off a cord. And, behind the tree, a
// small light on the water that nobody mentions.
import {THREE} from '../../../../characters/world-api.mjs';
import {createPackBell} from '../../m1/pack-bell.mjs';
import {loadTree} from '../../m1/hero-tree.mjs';
import {createHold,handOf} from '../hold.mjs';
import {createKeepsake} from '../keepsakes.mjs';
import {createYard} from '../upper-yard.mjs';

let wood=null;
export async function prepare(){wood=await loadTree('ginkgo');}
const LAMPS={'west-lantern':'supply-lamp-west','east-lantern':'supply-lamp-east'};
// The last talk, by its rows: between which he holds out what he was given for her.
const LAST='09-2',GIFT=[7,11];

export function createScene(parts){
  const bell=createPackBell(),gift=createKeepsake('skewer',{at:[0,0,0]}),hand=new THREE.Vector3(),lamp={};
  let hold=null,by=null,clock=0,next=6;
  const yard=createYard(parts,wood,{hands({limb}){hold=createHold([['low-nw',4],['low-w',4],['low-nw',3],['low-w',3],['low-sw',3],['low-nw',2]].map(([n,i],k)=>limb(n,i,.1*(k%3))),(x,y)=>parts.ground.height(x,y));}});
  gift.mesh.visible=false;
  return {glass:yard.glass,
    mount(world,renderer){by=renderer;yard.mount(world,renderer);yard.group.add(gift.mesh);if(hold)yard.group.add(hold.group);},
    update(battle,dt,camera,app,paused){
      if(!battle)return;
      const step=paused?0:dt,taken=id=>!!battle.honroMarkers?.find(m=>m.id===id)?.collected,actors=app?.scene?.actors3d?.entries,cut=app?.scene?.cutscene,row=cut?.card.id===LAST?cut.index:-1;
      clock+=step;bell.prepare(app);
      for(const [id,marker] of Object.entries(LAMPS)){const on=taken(marker);lamp[id]=Math.min(1,Math.max(0,(lamp[id]??(on?1:0))+(on?step/1.4:-1)));}
      yard.update(battle,step,camera,app,{installed:taken});yard.light(1);
      const strain=taken('receiver-west')||taken('receiver-east')?.3:1;
      hold?.update(actors?.get('npc-sodan'),{clock,camera,pixels:by?.domElement.height??720,strain});
      gift.mesh.visible=row>=GIFT[0]&&row<=GIFT[1]&&!!handOf(actors?.get('p-archer'),0,hand);
      if(gift.mesh.visible){gift.mesh.position.copy(hand);gift.mesh.position.y+=.02;gift.mesh.rotation.set(0,.9,.55,'YXZ');}
      // No wind rings them. Somebody's hands are not quite still.
      if(clock>next){next=clock+8+7*Math.abs(Math.sin(clock*3.7));bell.ring(app,'tug',{x:56,y:17,z:38},camera.position,camera,.45);}
    },
    view:(time,camera,above)=>yard.view(time,camera,above),
    level:id=>id in LAMPS?lamp[id]??0:undefined,
    hush(){bell.still();},
    dispose(){bell.dispose();gift.dispose();hold?.dispose();yard.dispose();},
  };
}
