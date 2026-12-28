import {blueHour,store} from './palettes.mjs';
import {createPetals} from '../act2/petals.mjs';

// 22장. The archive. Blue outside, paper-gold below, and one lamp over the wall.
let leaves;
export default {
  profile:'act3-02',
  land:()=>import('./lands/02.mjs').then(m=>m.default),
  palette:[{...store},{...blueHour}],
  // Under the rock, and in the crack that leads there; not on its back.
  blend(b,app,ctx){const e=ctx.eye(b,app);if(!e)return 1;const c=v=>Math.max(0,Math.min(1,v));return 1-c((e.y-77)/7)*c((9.5-(e.z??0))/2.5)*c((109-e.x)/6);},
  traits:{underground:true,laid:true,rock:{from:'granite',moss:.1,mossColor:[.062,.050,.024]},lamp:{power:3,reach:2.2},
    ring:true,cover:true,flora:true,day:{at:[60,-30],radius:108.6,soft:5,rock:'granite',pale:[.330,.300,.250],deep:[.130,.128,.126],silt:[.215,.190,.155],turf:[.060,.062,.030],earth:1}},
  dress(ctx){leaves=createPetals(ctx,{from:[98,25,12.6],reach:[2.6,1.4,2.6],drift:[1.6,2.6],floor:7.7,count:40,color:0xb8452a});},
  update(){leaves?.update();},
};
