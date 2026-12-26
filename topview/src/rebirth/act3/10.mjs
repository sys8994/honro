import {silverFrost} from './palettes.mjs';

// 30장. White sun, white ground, and one boat that goes over twice.
const BERTH=[79.6,55.2],FAR=[81,25.6],SECONDS=11;
let boat,folk,rower,gone;
export default {
  profile:'act3-10',land:()=>import('./lands/10.mjs').then(m=>m.default),palette:[{...silverFrost}],
  traits:{frost:[.40,.55,.62,.70],rock:{from:'granite',moss:.1},ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.1,reach:1.1},water:{open:.8},moving:['ferry']},
  dress(ctx){
    boat=ctx.moving('ferry');gone=false;folk=rower=null;if(!boat)return;const mine=boat;
    for(const [file,keep] of [['aboard',o=>{folk=o;}],['rower',o=>{rower=o;}]])ctx.loadProp(`places/${file}.glb`).then(o=>{if(!o||gone||boat!==mine)return;o.visible=false;mine.add(o);keep(o);}).catch(()=>{});
  },
  update(ctx){
    if(!boat)return;const away=!!ctx.flag('away'),p=ctx.follow('crossing',away,SECONDS),e=p*p*(3-2*p),t=ctx.time;
    // It leaves stern first off the stones, swings to the far lamp, and rides the current a little.
    const [x,y]=[0,1].map(i=>BERTH[i]+(FAR[i]-BERTH[i])*e),drift=Math.sin(e*Math.PI)*-3.2;
    boat.position.set(x+drift,-.14+.03*Math.sin(t*1.1)+.015*Math.sin(t*2.3),y);boat.rotation.set(.012*Math.sin(t*.9),(boat.userData.yaw??=boat.rotation.y)+Math.sin(e*Math.PI)*.22,.02*Math.sin(t*1.25));
    const moving=p>.001&&p<.999;if(rower)rower.visible=moving||away;if(folk)folk.visible=away&&p<.985;
  },
  dispose(){gone=true;boat=folk=rower=null;},
};
