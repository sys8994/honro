// 바람 없는 마당. Not one leaf has come down, and nothing goes by itself: only
// what somebody does. A step in the water, and the ring that runs out from it. A
// round of stone that takes some of the weight off a cord. And, behind the tree, a
// small light on the water that nobody mentions.
import {loadTree} from '../../m1/hero-tree.mjs';
import {createYard} from '../upper-yard.mjs';

let wood=null;
export async function prepare(){wood=await loadTree('ginkgo');}
const LAMPS={'west-lantern':'supply-lamp-west','east-lantern':'supply-lamp-east'};

export function createScene(parts){
  const yard=createYard(parts,wood),lamp={};
  return {glass:yard.glass,
    mount:(world,renderer)=>yard.mount(world,renderer),
    update(battle,dt,camera,app,paused){
      if(!battle)return;
      const step=paused?0:dt,taken=id=>!!battle.honroMarkers?.find(m=>m.id===id)?.collected;
      for(const [id,marker] of Object.entries(LAMPS)){const on=taken(marker);lamp[id]=Math.min(1,Math.max(0,(lamp[id]??(on?1:0))+(on?step/1.4:-1)));}
      yard.update(battle,step,camera,app,{installed:taken});
      yard.light(1);
    },
    view:(time,camera,above)=>yard.view(time,camera,above),
    level:id=>id in LAMPS?lamp[id]??0:undefined,
    dispose:()=>yard.dispose(),
  };
}
