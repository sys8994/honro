import {blueHour,store} from './palettes.mjs';
import {createPetals} from '../act2/petals.mjs';

// 22장. The archive. Blue outside, paper-gold below, and one lamp over the wall.
let leaves;
export default {
  profile:'act3-02',
  palette:[{...store},{...blueHour}],
  blend(b,app,ctx){const eye=ctx.eye(b,app);return 1-Math.max(ctx.near(eye,[56,98,28,9]),ctx.near(eye,[88,92,15,8]));},
  traits:{underground:true,rock:{from:'granite',moss:.1,mossColor:[.062,.050,.024]},lamp:{power:3,reach:2.2},
    cover:false,day:{at:'open-sky',radius:61,soft:6,rock:'granite',pale:[.330,.300,.250],deep:[.130,.128,.126],silt:[.215,.190,.155],turf:[.074,.060,.030],earth:1}},
  dress(ctx){leaves=createPetals(ctx,{from:[98,25,12.6],reach:[2.6,1.4,2.6],drift:[1.6,2.6],floor:7.7,count:40,color:0xb8452a});},
  update(){leaves?.update();},
};
