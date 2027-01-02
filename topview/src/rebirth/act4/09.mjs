import {THREE} from '../../../characters/world-api.mjs';
import {stormsea,daybreak} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {farTower,gulls,rain,rigging,spray} from './coast.mjs';

// 39장. A storm, a ship in the air, and four knots. Each knot that goes lets one corner fall; the last one
// sets the ship down, and when the thing in the net is gone the sun comes in under the cloud.
const UP=6.4,DOWN=1.15,knots=['knot-1','knot-2','knot-3','knot-4'];
// From each knot over its rock to the ship: rows of points the rope passes.
const lines=[
  [[[54.6,57.4,5.2],[53,51.4,20],1,.10],[[53,51.4,20],[70,57,9.6],1.6,.13],[[53,51,18],[72,59.6,8.8],1.2,.10]],
  [[[104.4,57.6,5.2],[107,51,21.6],1,.10],[[107,51,21.6],[88,57,9.8],1.8,.13],[[107,51.4,19],[86.4,60,9],1.4,.10]],
  [[[78,40.4,3.2],[79,35.6,23],1,.10],[[79,36,23],[76,55,10.4],2,.13],[[79,36,22],[83,55,10.2],2.2,.11]],
  [[[88,94.4,3.8],[84,61.4,8.8],1.6,.11],[[88,94.4,3.6],[75,61.4,8.6],2,.10]]];
const nets=[[{a:[54,52,17],b:[74,57,10],drop:8,sag:1.8}],[{a:[106,52,18],b:[84,57,10],drop:8,sag:2}],[{a:[70,54,10.6],b:[88,54,10.6],drop:7,sag:.4},{a:[78,37,20],b:[80,54,11],drop:7,sag:2}],[{a:[70,61.8,8.8],b:[88,61.8,8.8],drop:4.6,sag:.4}]];
let white,wet,birds,tower,ropes,up,down,flash,fell;
export default {
  profile:'act4-09',sight:300,land:()=>import('./lands/09.mjs').then(m=>m.default),palette:[{...stormsea},{...daybreak}],
  blend(b,app,ctx){return ctx.follow('dawn',ctx.flag('dawn'),9);},
  traits:{village:true,ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.4,reach:1.2},moving:['ship-up','ship-down']},
  dress(ctx){
    createSea(ctx,{deep:[[.012,.027,.034],[.020,.052,.070]],shallow:[[.044,.074,.076],[.075,.165,.165]],foam:[[.50,.58,.60],[1.0,.84,.70]],sun:[[.30,.38,.44],[1.8,1.0,.55]],swell:[.62,.22],chop:[.26,.12],clear:[.75,1.1],surf:[1.05,.8],mud:.35,film:0,sand:[.062,.067,.066],seconds:7,slate:{beds:[.75,.5,1.9],shelf:5.5,pools:0,moss:.28,face:[.060,.066,.070]},bank:{top:[13,10],ragged:[.9,.7],dense:[.030,.046],reach:24,tone:[[1,1,1],[1.05,1,.98]],lift:[.25,.60]}});
    ctx.shore.top=.25; // weed and silt only where the ebb still wets it; above that the reef is bare slate
    white=spray(ctx,{tint:[.52,.60,.64],points:[[42.8,77.4,3],[41.4,63.6,2.4],[56.8,87.6,5.4],[76.8,80,3],[97.6,80,2.8],[125.4,76.6,2.6],[65.6,41,2.2],[93.4,40.6,2.2],[52,51,2.2],[107,47,2.4],[79,32.4,2.8],[72,109,3],[89,106,2.2],[108,103,2.2],[36,107.4,1.3],[113,29.4,2.8]]});
    wet=rain(ctx,{count:3200,amount:()=>1-ctx.mood*1.05});
    birds=gulls(ctx,{count:12,centres:[[80,56,22,18],[120,40,18,14]]});
    tower=farTower(ctx,{at:[70,-52],size:.85,height:18,long:110,wide:50,yaw:.3,lamp:()=>1});
    ropes=lines.map((r,i)=>rigging(ctx,{ropes:r,nets:nets[i],sway:.22}));
    // Looked down on from above, a rope between the eye and the reef lets the ground be seen through it.
    for(const {mesh:{material:m}} of ropes){const first=m.onBeforeCompile;m.onBeforeCompile=s=>{first(s);s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float near=mix(1.,10.5,smoothstep(.35,.58,viewMatrix[1][2]));if(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)>smoothstep(near-1.,near+2.5,length(vViewPosition)))discard;`);};}
    up=ctx.moving('ship-up');down=ctx.moving('ship-down');fell=null;
    flash=new THREE.HemisphereLight(0xcfe4ff,0x31424c,0);ctx.group.add(flash);
  },
  update(ctx){
    ctx.sea?.update();white?.update();wet?.update();birds?.update();tower?.update();
    if(birds)birds.mesh.visible=ctx.mood>.35;
    const damage=ctx.battle?.sceneryDamage??[],cut=knots.map(id=>damage.some(d=>d.id===id)),n=cut.filter(Boolean).length,t=ctx.time;
    for(const [i,r] of (ropes??[]).entries()){const gone=ctx.follow('rope-'+i,cut[i],1.1);r.mesh.visible=gone<.98;r.mesh.position.y=-10*gone*gone;r.update();}
    // It hangs and turns a little; short of a corner, it hangs crooked. Then it comes down.
    const lean=4*ctx.follow('lean',n/4,2),low=ctx.follow('low',ctx.flag('down'),1.6),k=low*low;
    if(up){up.visible=!ctx.flag('down');up.rotation.z=.02*Math.sin(t*.5)+.045*lean*(cut[0]?1:-1);up.rotation.x=.016*Math.sin(t*.37+1)+.03*lean*(cut[2]?-1:1);}
    if(down){down.visible=ctx.flag('down');down.position.y=(down.userData.rest??=down.position.y)+(UP-DOWN)*(1-k);down.rotation.z=.12*(1-k)*Math.sin(low*9);}
    // Far lightning: twice close together, then nothing for a while.
    const c=t%17,f=(c<.09||c>.22&&c<.30)?1:c<.7?.18*(1-c/.7):0;if(flash)flash.intensity=f*5.5*(1-ctx.mood);
  },
  dispose(){white=wet=birds=tower=ropes=up=down=flash=null;},
};
