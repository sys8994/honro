import {pearl} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {afloat,farTower,gulls} from './coast.mjs';

// 31장. Where the river ends. The boat comes in with the water.
const BERTH=[34.9,44.4],OUT=[92,-6],SECONDS=16;
let far,birds,boats,boat;
export default {
  profile:'act4-01',land:()=>import('./lands/01.mjs').then(m=>m.default),palette:[{...pearl}],
  traits:{ring:true,woods:true,cover:true,leaves:false,sun:true,moving:['berth','skiff']},
  dress(ctx){
    createSea(ctx,{deep:[.040,.098,.104],shallow:[.17,.25,.205],sun:[1.3,1.0,.66],swell:.07,chop:.045,clear:1.3,surf:.5,mud:.85,sand:[.235,.200,.150],dune:[1.6,.62,1.45],seconds:20});
    far=farTower(ctx,{at:[-24,-44],size:.44,height:11,long:70,wide:19,yaw:-2.5});
    birds=gulls(ctx,{count:14,centres:[[70,46,11,16],[30,38,9,13],[108,40,8,11]]});
    boats=afloat(ctx,[['berth',{draft:.20,held:()=>false}],['skiff',{draft:.12,floor:-.34,list:.10}]]);boat=boats.boats.find(b=>b.id==='berth');
  },
  update(ctx){
    ctx.sea?.update();far?.update();birds?.update();
    if(boat){const p=ctx.follow('coming',!!ctx.flag('coming'),SECONDS),e=1-(1-p)**2.2;boat.root.visible=p>.002;boat.root.position.x=OUT[0]+(BERTH[0]-OUT[0])*e;boat.root.position.z=OUT[1]+(BERTH[1]-OUT[1])*e+Math.sin(e*Math.PI)*-7;boat.yaw=(boat.home??=boat.yaw)+(1-e)*1.35;}
    boats?.update();
  },
  dispose(){far=birds=boats=boat=null;},
};
