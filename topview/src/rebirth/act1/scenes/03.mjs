// The first red cord anyone shows them: under Hongman's eaves, and one line of
// it goes on, up the bluff and over the store, the way she went. When the day
// is done, two lights: the one in his room, and the one that climbs the road.
// Down the shore, behind the rocks where the river turns, lie the straw boats:
// all the ill luck this village has sent away, and tonight's still burning.
import {createThreads,ties} from '../threads.mjs';
import {createGlow,flicker} from '../glow.mjs';
import {Model,rng} from '../../m1/hero-mesh.mjs';
import {saucer,strawBoat} from '../finds.mjs';
import {raise} from '../spans.mjs';
import {createFlame} from '../../fire.mjs';

const EVENING='03-3',ROOM=3,ROAD=5;
const WATER=.2,TONIGHT=[88.55,66.2];
// Those the eddy has brought to land, those that still turn in it, and two that never got so far.
function eddy(ground,kit){
  const q=rng(3303),ashore=new Model(),rafts=[],taken=[],free=(x,y,r)=>{if(taken.some(([a,b])=>Math.hypot(x-a,y-b)<r))return false;taken.push([x,y]);return true;};
  taken.push(TONIGHT);
  for(let i=0,k=0;k<30&&i<2400;i++){
    const t=q(),x=85.7+6.1*t+q.in(-.5,.5),y=64.0+1.2*t*t+q.in(-.4,1.9)+(t>.62?(t-.62)*4.4:0),z=ground.height(x,y);
    if(z<.12||z>.72||!free(x,y,.42))continue;
    k++;strawBoat(ashore,[x,y,z-.015],{turn:q()*6.3,tilt:q.in(-.18,.18),roll:q()<.22?q.in(1.2,1.9):q.in(-.3,.3),scale:q.in(.78,1.25),rag:q()<.5,doll:q()<.3,tone:q.in(.46,.82),seed:100+i});
  }
  for(let n=0;n<4;n++){
    const m=new Model();
    for(let i=0,k=0;k<4&&i<400;i++){
      const a=q()*6.3,r=1.75*Math.sqrt(q()),x=87.7+Math.cos(a)*r*1.05,y=66.9+Math.sin(a)*r;
      if(ground.height(x,y)>.06||!free(x,y,.62))continue;
      k++;strawBoat(m,[x-87.7,y-66.9,q.in(-.045,-.01)],{turn:a+1.57+q.in(-.5,.5),tilt:q.in(-.05,.05),roll:q.in(-.09,.09),scale:q.in(.85,1.25),rag:q()<.72,doll:q()<.4,tone:q.in(.62,.95),seed:300+n*20+i});
    }
    rafts.push(m);
  }
  strawBoat(rafts[0],[71.9-87.7,65.1-66.9,-.02],{turn:.6,roll:.08,scale:1.1,doll:true,tone:.9,seed:7});
  strawBoat(rafts[1],[79.7-87.7,63.6-66.9,-.02],{turn:-.4,roll:-.06,scale:1,rag:true,tone:.95,seed:8});
  const own=new Model();strawBoat(own,[0,0,-.01],{turn:.9,scale:1.3,doll:true,tone:1.05,seed:9});saucer(own,[.05,-.06,.085]);
  return {ashore:raise(ashore,kit.binder,'straw boats'),rafts:rafts.map((m,i)=>raise(m,kit.binder,'raft '+i)),tonight:raise(own,kit.binder,'tonight')};
}
export function createScene({packet,ground,kit}){
  const {eave,local}=ties(packet),home='house-hongman',store='store-b';
  const cords=createThreads([
    {a:eave(home,-.86),b:eave(home,.10),sag:.20,knots:[.36,.72]},
    {a:eave(home,.10),b:eave(home,.88),sag:.13,knots:[.05,.55],bells:[.8]},
    {a:eave(home,.94,-1),b:eave(store,-.7),sag:.9,group:1,knots:[.03]},
  ]);
  const room=createGlow({size:[3.0,2.3],core:.05,power:.8,intensity:22}),torch=createGlow({size:[.9,.9],core:.10,power:1.4,intensity:26});
  const hearth=local(home,.62,1.22,.95);
  const lit=createGlow({size:[.34,.30],core:.10,power:1.1,intensity:9}),held=[],flame=createFlame(r=>{held.push(r);return r;},{width:.030,height:.068,gain:1.1});
  let renderer=null,clock=0,boats=null;
  const clear=()=>{for(const o of [boats?.ashore,boats?.tonight,...boats?.rafts??[]])o?.dispose();boats=null;};
  return {
    mount(world,by){
      renderer=by;world.add(cords.mesh,room.mesh,torch.mesh,lit.mesh);
      clear();if(!kit)return;
      boats=eddy(ground,kit);world.add(boats.ashore.group,boats.tonight.group,...boats.rafts.map(r=>r.group));
      flame.mesh.position.set(.05,.105,-.06);boats.tonight.group.add(flame.mesh);
    },
    update(b,dt,camera,app){
      clock+=dt;
      cords.update(camera,renderer?.domElement.height??720);
      const cut=app?.scene?.cutscene,card=cut?.card.id,seen=card==='03-2'&&cut.index>=20;
      cords.pull(0,{shiver:seen?.012:.0035});cords.pull(1,{shiver:seen?.02:.005});
      const evening=card===EVENING?cut.index:-1,engine=app?.engine;
      room.show(hearth,evening>ROOM?flicker(clock):0);
      const man=evening>=ROAD&&engine?.b===b&&engine.unit('npc-hwigyeom'),at=man&&!man.dead&&engine.actorWorld(man);
      // The eddy goes round once in four minutes, and each boat rides its own small wave.
      if(boats){
        boats.rafts.forEach(({group},i)=>{const a=.10*Math.sin(clock*.05+i*1.9);group.position.set(87.7,WATER+.012*Math.sin(clock*.9+i*1.7),66.9);group.rotation.set(.012*Math.sin(clock*.7+i*2.3),i<2?0:a,.012*Math.sin(clock*.83+i));});
        const r=boats.tonight.group,h=WATER+.012*Math.sin(clock*.8+4);r.position.set(TONIGHT[0]+.10*Math.sin(clock*.11),h,TONIGHT[1]+.07*Math.cos(clock*.09));r.rotation.y=.35*Math.sin(clock*.06);
        flame.update(clock);lit.show([r.position.x+.05,r.position.z-.06,h+.15],flicker(clock,5));
      }
      torch.show(at?[at.x+.22,at.y+.30,at.z+1.30]:null,flicker(clock,2));
    },
    air:()=>[...room.air(),...torch.air(),...lit.air()],
    dispose(){cords.mesh.removeFromParent();cords.dispose();room.dispose();torch.dispose();clear();lit.dispose();for(const r of held)r.dispose();},
  };
}
