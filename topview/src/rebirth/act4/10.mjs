import {homing} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {gulls,sails} from './coast.mjs';
import {floors,scales} from './pagoda-plan.mjs';
import {towerLight} from './lantern.mjs';

// 40장. The sun is up and the tower still has its fire in: one is not needed for the other. Out on the bay
// the boats that could not find the way are coming in, one after another, all on the same line.
const TOWER=[84,46],BASE=7.4;
let birds,fleet,light;
export default {
  profile:'act4-10',land:()=>import('./lands/10.mjs').then(m=>m.default),palette:[{...homing}],
  traits:{village:true,ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:.9,reach:1}},
  dress(ctx){
    createSea(ctx,{deep:[.026,.088,.105],shallow:[.11,.27,.25],foam:[1.0,.86,.74],sun:[1.8,1.1,.62],swell:.20,chop:.07,clear:1.7,surf:.7,mud:0,sand:[.40,.33,.24],seconds:12});
    birds=gulls(ctx,{count:22,centres:[[84,60,34,22],[60,112,14,18],[120,116,16,20]]});
    // From far out to the pier: each a little nearer than the one behind it.
    fleet=sails(ctx,{rows:[[[-30,196],[34,124]],[[10,214],[62,130]],[[70,226],[76,136]],[[120,214],[92,142]],[[176,196],[112,134]],[[40,240],[70,160]],[[110,250],[96,166]]],seconds:150});
    light=towerLight(ctx,{at:TOWER,z:BASE,floors,scales,power:.75});
  },
  update(ctx){ctx.sea?.update();birds?.update();fleet?.update();light?.update(1);},
  dispose(){light?.dispose();birds=fleet=light=null;},
};
