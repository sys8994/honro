import {slate} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {farTower,gulls,spray} from './coast.mjs';

// 34장. The sea has been at this headland for as long as there has been a sea.
let far,birds,white;
export default {
  profile:'act4-04',sight:300,land:()=>import('./lands/04.mjs').then(m=>({...m.default,bare:1})),palette:[{...slate}],
  traits:{ring:true,woods:true,cover:true,leaves:false,sun:true},
  dress(ctx){
    createSea(ctx,{deep:[.012,.046,.060],shallow:[.050,.165,.158],sun:[1.7,1.2,.70],swell:.30,chop:.10,clear:1.5,surf:1,mud:0,sand:[.18,.175,.165],seconds:9,slate:{posts:true,beds:[.35,2.2,.6],shelf:2.0,pools:.6,moss:.95,face:[.072,.079,.086]},bank:{top:10,ragged:.95,dense:.038,reach:18,tone:[1.0,1.0,1.02],lift:.55}});
    far=farTower(ctx,{at:[66,-40],size:.60,height:26,long:96,wide:44,yaw:.4});
    birds=gulls(ctx,{count:26,centres:[[86,80,27,13],[60,72,16,14],[120,74,15,16],[115,37,17,6],[85,102,27,8]]});
    white=spray(ctx,{points:[[151,75,2.4],[128,75.4,1.8],[113.4,75.8,2.2],[105.6,79.2,2.6],[76.4,96,3.2],[91,107.6,3.4],[84,108.8,2.8],[66,75.6,7.5],[66,75.6,5,.52],[74,81,2.2],[31,87,2.4],[163,60,3.4],[157.8,74.8,2.4],[60.6,102.6,2.6],[109,91.4,2.2],[23,86.4,2.2]]});
  },
  update(ctx){ctx.sea?.update();far?.update();birds?.update();white?.update();},
  dispose(){far=birds=white=null;},
};
