import {moonWet} from './palettes.mjs';
import {createPetals} from '../act2/petals.mjs';

// 24장. A shut house after rain: the moon in every yard, and behind the last
// wall a plum that flowered with nobody there.
let petals;
export default {
  profile:'act3-04',
  land:()=>import('./lands/04.mjs').then(m=>m.default),
  palette:[{...moonWet}],
  traits:{rock:{from:'granite',moss:.13},ring:true,woods:true,cover:true,leaves:false,sun:false,lamp:{power:2.6,reach:1.9},water:{shallow:[.010,.018,.024],deep:[.003,.006,.010],open:.5}},
  dress(ctx){
    petals=createPetals(ctx,{from:[53,17.8,13.8],reach:[2.8,2.6,1.4],drift:[2.4,3.2],floor:9.25,count:60,color:0xf2f4ff});
  },
  update(){petals?.update();},
};
