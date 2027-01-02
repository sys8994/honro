import {silverFrost} from './palettes.mjs';
import {createGeese} from './geese.mjs';

// 30장. White sun, white ground, and one boat that goes over twice.
const BERTH=[79.6,55.2],FAR=[81,25.6],SECONDS=11;
// Wild geese on the tail of the bar: [x,y, 0 looking 1 feeding 2 asleep, yaw].
const GEESE=[[46.4,41.6,0,1.9],[47.6,42.8,1,.6],[48.4,41.6,1,2.8],[49.2,43.2,2,2.2],[50,42.2,2,1.7],[50.8,43.6,1,-.9],[51.4,42.6,0,2.6],[52.2,43.8,2,2],[53,43,1,.3],[47.2,44,2,1.4],[48.8,44.4,1,-2],[45.2,42.6,1,2.4]];
let boat,folk,rower,gone,geese,clock=0;
export default {
  profile:'act3-10',land:()=>import('./lands/10.mjs').then(m=>({...m.default,broad:{level:0,line:[[-132,58,20,.1],[-70,46,19,.1],[-20,39,18.6,.1],[14,39,18.6,.1],[73,40,18,.1],[130,29,13.2,.1],[162,24,14,.1],[210,34,16,.1],[280,58,17,.1]]}})),palette:[{...silverFrost}],
  traits:{frost:[.40,.55,.62,.70],rock:{from:'granite',moss:.1},ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.1,reach:1.1},water:{open:.8},moving:['ferry']},
  dress(ctx){
    geese=createGeese(GEESE,ctx.ground);ctx.group.add(geese.group);clock=ctx.time;
    boat=ctx.moving('ferry');gone=false;folk=rower=null;if(!boat)return;const mine=boat;
    for(const [file,keep] of [['aboard',o=>{folk=o;}],['rower',o=>{rower=o;}]])ctx.loadProp(`places/${file}.glb`).then(o=>{if(!o||gone||boat!==mine)return;o.visible=false;mine.add(o);keep(o);}).catch(()=>{});
  },
  begin(){geese?.settle();},
  update(ctx){
    const engine=ctx.app?.engine,dt=Math.min(.1,Math.max(0,ctx.time-clock));clock=ctx.time;
    geese?.update(dt,ctx.battle&&engine?ctx.battle.units.filter(u=>u.side===0&&u.hp>0).map(u=>engine.actorWorld?.(u)).filter(Boolean):[]);
    if(!boat)return;const away=!!ctx.flag('away'),p=ctx.follow('crossing',away,SECONDS),e=p*p*(3-2*p),t=ctx.time;
    // It leaves stern first off the stones, swings to the far lamp, and rides the current a little.
    const [x,y]=[0,1].map(i=>BERTH[i]+(FAR[i]-BERTH[i])*e),drift=Math.sin(e*Math.PI)*-3.2;
    boat.position.set(x+drift,-.14+.03*Math.sin(t*1.1)+.015*Math.sin(t*2.3),y);boat.rotation.set(.012*Math.sin(t*.9),(boat.userData.yaw??=boat.rotation.y)+Math.sin(e*Math.PI)*.22,.02*Math.sin(t*1.25));
    const moving=p>.001&&p<.999;if(rower)rower.visible=moving||away;if(folk)folk.visible=away&&p<.985;
  },
  dispose(){gone=true;geese?.dispose();geese=null;boat=folk=rower=null;},
};
