// The first red cord anyone shows them: under Hongman's eaves, and one line of
// it goes on, up the bluff and over the store, the way she went. When the day
// is done, two lights: the one in his room, and the one that climbs the road.
import {createThreads,ties} from '../threads.mjs';
import {createGlow,flicker} from '../glow.mjs';

const EVENING='03-3',ROOM=3,ROAD=5;
export function createScene({packet}){
  const {eave,local}=ties(packet),home='house-hongman',store='store-b';
  const cords=createThreads([
    {a:eave(home,-.86),b:eave(home,.10),sag:.20,knots:[.36,.72]},
    {a:eave(home,.10),b:eave(home,.88),sag:.13,knots:[.05,.55],bells:[.8]},
    {a:eave(home,.94,-1),b:eave(store,-.7),sag:.9,group:1,knots:[.03]},
  ]);
  const room=createGlow({size:[3.0,2.3],core:.05,power:.8,intensity:22}),torch=createGlow({size:[.9,.9],core:.10,power:1.4,intensity:26});
  const hearth=local(home,.62,1.22,.95);
  let renderer=null,clock=0;
  return {
    mount(world,by){renderer=by;world.add(cords.mesh,room.mesh,torch.mesh);},
    update(b,dt,camera,app){
      clock+=dt;
      cords.update(camera,renderer?.domElement.height??720);
      const cut=app?.scene?.cutscene,card=cut?.card.id,seen=card==='03-2'&&cut.index>=20;
      cords.pull(0,{shiver:seen?.012:.0035});cords.pull(1,{shiver:seen?.02:.005});
      const evening=card===EVENING?cut.index:-1,engine=app?.engine;
      room.show(hearth,evening>ROOM?flicker(clock):0);
      const man=evening>=ROAD&&engine?.b===b&&engine.unit('npc-hwigyeom'),at=man&&!man.dead&&engine.actorWorld(man);
      torch.show(at?[at.x+.22,at.y+.30,at.z+1.30]:null,flicker(clock,2));
    },
    air:()=>[...room.air(),...torch.air()],
    dispose(){cords.mesh.removeFromParent();cords.dispose();room.dispose();torch.dispose();},
  };
}
