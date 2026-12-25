// The north gate. Every eave has its red cord, and one long line runs from house
// to house, out over the gate and up the mountain. Something up there has hold
// of the end: now and then the whole line draws tight, and lets go again.
import {createThreads,ties} from '../threads.mjs';
import {createGlow,flicker} from '../glow.mjs';
import {createPackBell} from '../../m1/pack-bell.mjs';

const EVERY=17,DRAW=1.5,HOLD=1.1,ASK='04-2',SHOWN=7;
const ramp=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
export function createScene({packet}){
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
  let renderer=null,clock=0,age=EVERY*.4,rung=false,asked=null;
  return {
    mount(world,by){renderer=by;world.add(cords.mesh,lamp.mesh);},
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
    dispose(){cords.mesh.removeFromParent();cords.dispose();lamp.dispose();bell.dispose();},
  };
}
