import {noon} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {afloat,farTower,gulls} from './coast.mjs';

// 32장. Noon in an empty port, under a sky let down to the mastheads. The boats are still tied; nobody has bailed them for a season.
let far,birds,boats;
export default {
  profile:'act4-02',sight:300,land:()=>import('./lands/02.mjs').then(m=>m.default),palette:[{...noon}],
  traits:{village:true,ring:true,woods:true,cover:true,leaves:false,sun:true,moving:['boat-a','boat-b','boat-c','boat-d','boat-e']},
  dress(ctx){
    createSea(ctx,{deep:[.018,.046,.054],shallow:[.070,.118,.112],foam:[.74,.79,.80],sun:[.30,.33,.35],swell:.10,chop:.085,clear:2.6,surf:.85,mud:.15,sand:[.31,.28,.22],dune:[.7,.35,.8],seconds:14,slate:{posts:true,beds:[.55,1.5,.7],shelf:.7,pools:.35,moss:.95,face:[.066,.070,.070]},bank:{top:8,ragged:.85,dense:.044,reach:20,tone:[1.18,1.20,1.20],lift:.32}});
    far=farTower(ctx,{at:[190,-16],size:.42,height:14,long:76,wide:32,yaw:.5});
    birds=gulls(ctx,{count:22,centres:[[74,76,10,17],[128,60,13,15],[66,30,14,14],[40,92,9,12]]});
    boats=afloat(ctx,[['boat-a',{draft:.18,list:.03}],['boat-b',{draft:.14}],['boat-c',{draft:.34,list:-.10}],['boat-d',{draft:.16}],['boat-e',{draft:.20}]]);
  },
  update(ctx){ctx.sea?.update();far?.update();birds?.update();boats?.update();},
  dispose(){far=birds=boats=null;},
};
