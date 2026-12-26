// The north gate. Every eave has its red cord, and one long line runs from house
// to house, out over the gate and up the mountain. Something up there has hold
// of the end: now and then the whole line draws tight, and lets go again.
// Over the shelf, where nobody has business in the morning, stand the old poles
// with their ducks. The sun is there before it is anywhere, and three are new.
import {createThreads,ties} from '../threads.mjs';
import {createGlow,flicker} from '../glow.mjs';
import {createPackBell} from '../../m1/pack-bell.mjs';
import {Model} from '../../m1/hero-mesh.mjs';
import {duck,rope,shavings,sotdae} from '../finds.mjs';
import {raise} from '../spans.mjs';

const EVERY=17,DRAW=1.5,HOLD=1.1,ASK='04-2',SHOWN=7;
const ramp=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
// [east, south, height, birds, tone, lean east, lean south]. All of them look up the valley.
const FACE=2.62,POLES=[
  [76.4,22.0,4.3,1,.62,.34,.10],[77.0,20.0,5.3,2,.70,-.22,.12],[78.2,18.9,4.6,1,.58,.10,-.30],[79.3,18.2,5.9,3,.74,.14,.05],[80.7,18.5,4.4,1,.66,.36,-.08],[81.7,19.5,5.1,2,.60,-.28,.14],[82.2,21.2,4.1,1,.55,.62,.10],[78.6,20.4,4.9,1,.72,.10,.12],
  [80.0,19.9,3.8,1,.64,-.12,.30],[76.2,23.8,3.7,1,.68,-.34,.10],[77.9,21.0,3.4,1,.60,.18,.10],[80.9,21.0,3.6,1,.57,-.30,.02],
  [78.3,22.2,3.2,1,1.12,.04,.03],[79.1,21.6,3.5,1,1.16,-.05,.02],[77.8,23.2,2.9,1,1.10,.02,-.05]];
function rite(ground,kit){
  const m=new Model(),h=(x,y,up=0)=>ground.height(x,y)+up;
  POLES.forEach(([x,y,height,birds,tone,a,b],i)=>sotdae(m,[x,y,h(x,y)],{height,birds,face:FACE,tone,lean:[a,b],seed:i+1}));
  // One pole lies where it fell, by the way up, and its bird a step further on.
  const at=[[74.0,32.9],[74.9,32.2],[76.0,31.4]].map(([x,y])=>[x,y,h(x,y,.045)]);
  rope(m,at,{thick:.034,tone:.62,seed:4});duck(m,[76.5,30.9,h(76.5,30.9,.03)],{face:2.0,tone:.62,seed:5,roll:1.25,pitch:.12});
  // Somebody sat on the ground here with a knife, not long ago. The last one is not finished.
  shavings(m,[79.0,23.1],ground,{count:90,spread:.55,seed:2});duck(m,[79.5,23.3,h(79.5,23.3,.035)],{face:.7,tone:1.18,seed:9,roll:.9});
  return raise(m,kit.binder,'poles');
}
export function createScene({packet,ground,kit}){
  const {eave,local}=ties(packet),home='house-chunrye',empty='house-hollow',a='house-inner-a',b='house-inner-b',c='house-inner-c',d='house-inner-d',e='house-inner-e';
  const under=(id,left,right,knots,bells)=>({a:eave(id,left),b:eave(id,right),sag:.10+.05*Math.abs(right-left),knots,bells});
  const east=[54.3,29.7,12.62],west=[49.7,29.7,12.62];
  const cords=createThreads([
    under(home,-.88,.06,[.30,.66]),under(home,.06,.90,[.22,.58],[.84]),
    under(empty,-.86,.14,[.4,.7]),under(empty,.14,.88,[.5]),
    under(a,-.86,.88,[.2,.52,.8]),under(b,-.88,.86,[.26,.6],[.44]),under(c,-.84,.86,[.35,.7]),under(d,-.86,.84,[.3]),under(e,-.86,.86,[.5]),
    // The long line, tied from the mountain down.
    {a:eave(home,-.94),b:east,sag:.42,group:1,knots:[.05]},{a:east,b:west,sag:.10,group:1,knots:[.5]},
    {a:west,b:eave(a,.94),sag:.46,group:1,knots:[.96]},{a:eave(a,-.5,-1),b:eave(c,.92),sag:.34,group:1},{a:eave(c,-.4,-1),b:[46.5,-3.5,24.6],sag:.5,group:1},
    {a:eave(b,-.94),b:eave(d,-.92),sag:.34,group:2},{a:eave(d,.2,-1),b:[52,-6,25.4],sag:.6,group:2},
  ]);
  const lamp=createGlow({size:[2.6,2.0],core:.05,power:.55,intensity:12}),window=local(b,-.5,1.25,.98);
  const bell=createPackBell();
  let renderer=null,clock=0,age=EVERY*.4,rung=false,asked=null,poles=null;
  return {
    mount(world,by){renderer=by;world.add(cords.mesh,lamp.mesh);poles?.dispose();poles=kit?rite(ground,kit):null;if(poles)world.add(poles.group);},
    update(battle,dt,camera,app,paused){
      clock+=dt;
      cords.update(camera,renderer?.domElement.height??720);
      const cut=app?.scene?.cutscene,shown=cut?.card.id===ASK&&cut.index>=SHOWN;
      // When she points at it, it moves.
      if(shown&&asked!==cut){asked=cut;age=-.8;rung=false;}
      if(!paused)age+=dt;
      if(age>EVERY){age=0;rung=false;}
      const pull=ramp(age,0,DRAW)*(1-ramp(age,DRAW+HOLD,DRAW+HOLD+1.7)),deep=shown?1:.7;
      cords.pull(0,{shiver:.0035+.005*pull});
      cords.pull(1,{slack:-.36*pull*deep,shiver:.004+.022*pull*deep});cords.pull(2,{slack:-.27*pull*deep,shiver:.004+.018*pull*deep});
      if(shown&&!rung&&pull>.55){
        rung=true;bell.prepare(app);const [x,y,z]=eave(home,.66);
        bell.ring(app,'tug',{x,y:z,z:y},camera.position,camera,.55);
      }
      lamp.show(window,battle?.phase==='won'?0:.8*flicker(clock,1));
    },
    hush(){bell.still();},
    air:()=>lamp.air(),
    dispose(){cords.mesh.removeFromParent();cords.dispose();lamp.dispose();bell.dispose();poles?.dispose();},
  };
}
