// What the ground of the open world remembers: the walked lines of the whole
// valley, and the rivers, dry walls and fields each chapter brought with it.
import own from './ways.mjs';
import {CELL,STAMPS} from './atlas.mjs';
import s02 from '../rebirth/act1/lands/02.mjs';
import s03 from '../rebirth/act1/lands/03.mjs';
import s04 from '../rebirth/act1/lands/04.mjs';
import s05 from '../rebirth/act1/lands/05.mjs';
import s06 from '../rebirth/act1/lands/06.mjs';
import s07 from '../rebirth/act1/lands/07.mjs';
import s08 from '../rebirth/act1/lands/08.mjs';
import s09 from '../rebirth/act1/lands/09.mjs';

const lands={s02,s03,s04,s05,s06,s07,s08,s09};
// The great river goes from west to east past the ferry: [east, south, half width, pace].
const RIVER=[[-12,441,9,.55],[40,440,8,.6],[92,441,9,.55],[140,437,10,.5],[178,428,11,.5],[196,418,10,.55],[318,420,9,.6],[338,430,10,.55],[372,436,11,.5],[430,437,10,.5],[500,436,12,.45],[560,434,13,.4],[660,436,13,.4]];
let made=null;
/** `baked`: what bake.mjs has worked out about this ground already. */
export function worldLand(baked=null){
  made??=merge();
  return {...made,baked};
}
function merge(){
  const out={ways:own.ways,carts:own.carts,rivers:[RIVER],walls:[],crops:[...own.crops.map(row=>({...row,poly:row.poly}))],sculpts:{},plunges:[],
    // One water for a whole valley: clear over gravel, dark where it is deep.
    water:{shallow:[.040,.044,.036],deep:[.011,.021,.021],open:.85},grain:.18,cell:CELL};
  for(const {id,at:[dx,dy,dz]} of STAMPS){
    const land=lands[id];if(!land)continue;
    const move=([x,y,...rest])=>[x+dx,y+dy,...rest];
    for(const line of land.rivers??[])out.rivers.push(line.map(move));
    for(const [x,y,z,...rest] of land.walls??[])out.walls.push([x+dx,y+dy,z+dz,...rest]);
    for(const row of land.crops??[])out.crops.push({...row,poly:row.poly.map(move),...(row.between&&{between:row.between.map(z=>z+dz)})});
    for(const [key,model] of Object.entries(land.sculpts??{}))out.sculpts[id+'-'+key]=model;
    if(land.mere)out.mere={level:land.mere.level+dz,at:move(land.mere.at),half:land.mere.half};
  }
  return out;
}
