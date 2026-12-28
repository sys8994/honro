import {moonWet} from './palettes.mjs';
import {createPetals} from '../act2/petals.mjs';
import {createPuddles} from './puddles.mjs';

// 24장. A shut house after rain: the moon in every yard, and behind the last
// wall a plum that flowered with nobody there.
let petals;
export default {
  profile:'act3-04',
  land:()=>import('./lands/04.mjs').then(m=>m.default),
  palette:[{...moonWet}],
  traits:{rock:{from:'granite',moss:.3},ring:true,woods:true,cover:true,leaves:false,sun:false,lamp:{power:2.6,reach:1.9},water:{shallow:[.010,.018,.024],deep:[.003,.006,.010],open:.5}},
  dress(ctx){
    createPuddles(ctx,[[54.8,75.2,4.4,1.4,1.6,.4],[63.6,75.6,4.4,1.0,1.4,1.1],[68.8,68.4,4.4,1.2,1.8,.1],[67.4,66.4,4.4,1.0,1.5,2],[66.4,82.6,4.4,1.2,1.7,.3],[47.4,73.6,4.9,.9,1.6,.5],[34.6,78.4,4.9,1.2,1.7,-.3],[27.8,47.8,6.1,1.1,1.6,1.4],[63.8,56,6.8,1.2,1.5,.2],[58.6,48.6,6.8,.8,1.3,.9],[86.2,68.6,5.2,1.3,1.8,.1],[90,62,5.2,.9,1.4,.7],[80.4,38,8,1,1.5,1.2],[79.4,20.8,11.6,.9,1.5,.2],[31.6,36.6,4.3,1.0,1.7,.2],[53.6,96.9,3.1,.9,1.9,.1]]);
    petals=createPetals(ctx,{from:[53,17.8,13.8],reach:[2.8,2.6,1.4],drift:[2.4,3.2],floor:9.25,count:60,color:0xf2f4ff});
  },
  update(){petals?.update();},
};
