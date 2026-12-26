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
    createPuddles(ctx,[[54,76,4,1.5,1.7,.3],[63.4,79,4,1.0,1.4,1.1],[67,68.4,4,1.3,1.9,.1],[46.4,64.2,4,1.2,1.5,2],[42,78,4,1.9,1.6,.5],[27,60.6,4,1.1,1.6,1.4],[62.4,54.4,4,1.4,1.5,.2],[53,57,4,.9,1.4,.9],[85.6,64,4,1.6,1.8,.1],[82.4,72.6,4,1.2,1.4,.7],[79.4,44,4,1.3,1.5,1.5],[78.4,24.6,7.6,.9,1.5,.2],[48.4,97.2,3,1.5,1.9,.1]]);
    petals=createPetals(ctx,{from:[52,17.6,9.4],reach:[2.8,2.6,1.4],drift:[2.4,3.2],floor:4.85,count:60,color:0xf2f4ff});
  },
  update(){petals?.update();},
};
