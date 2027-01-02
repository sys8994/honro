import {ebb} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {farTower,gulls} from './coast.mjs';

// 33장. The sea is out. Its floor holds the sky until it comes back, and the fog lies
// where the edge of the two would be.
let far,birds;
export default {
  profile:'act4-03',sight:300,land:()=>import('./lands/03.mjs').then(m=>({...m.default,bare:1})),palette:[{...ebb}],
  traits:{ring:true,woods:true,cover:true,leaves:false,sun:true},
  dress(ctx){
    createSea(ctx,{deep:[.026,.052,.055],shallow:[.118,.122,.098],foam:[.50,.53,.50],sun:[1.0,.86,.62],swell:.045,chop:.035,clear:2.4,surf:.34,mud:.66,film:.72,sand:[.150,.132,.104],dune:[2.4,.35,.9],seconds:26,slate:{shelf:-4,pools:0,moss:.45,face:[.082,.078,.070]},bank:{top:6.5,ragged:.7,dense:.050,reach:24,tone:[1.14,1.12,1.06],lift:.28}});
    // Rock and turf are seen down to the neap mark, not only above the highest tide.
    ctx.shore.top=.72;
    far=farTower(ctx,{at:[-20.4,57.8],size:.52,height:12,long:84,wide:30,yaw:1.3});
    birds=gulls(ctx,{count:18,centres:[[110,84,7,14],[60,80,9,13],[30,64,12,12]]});
  },
  update(ctx){ctx.sea?.update();far?.update();birds?.update();},
  dispose(){far=birds=null;},
};
