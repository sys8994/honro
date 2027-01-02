import {washed} from './palettes.mjs';
import {createPetals} from '../act2/petals.mjs';

// 24장. A shut house after rain: an empty sky in every yard, and behind the last
// wall a plum that flowered with nobody there.
let petals;
export default {
  profile:'act3-04',
  land:()=>import('./lands/04.mjs').then(m=>m.default),
  palette:[{...washed}],
  traits:{rock:{from:'granite',moss:.13},ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.1,reach:1.2},water:{shallow:[.034,.038,.034],deep:[.009,.013,.014],open:.5}},
  dress(ctx){
    petals=createPetals(ctx,{from:[53,17.8,13.8],reach:[2.8,2.6,1.4],drift:[2.4,3.2],floor:9.25,count:60,color:0xf2f4ff});
  },
  update(){petals?.update();},
};
