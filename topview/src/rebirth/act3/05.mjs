import {store} from './palettes.mjs';
import {createStreams} from './streams.mjs';

// 25장. Black water under the town, lamps on its shores, and one lamp far down in it.
const c=(...v)=>v;
let streams;
export default {
  profile:'act3-05',
  palette:[{...store,sun:c(.40,.66,.80),strength:1.5,sky:c(.15,.25,.30),ground:c(.13,.135,.13),fill:1.2,environment:1.35,exposure:1.72,
    middle:c(.009,.018,.022),rim:c(.018,.040,.046),glow:c(.09,.16,.17),earth:c(.012,.026,.030),fogColor:c(.012,.030,.036),fogGlow:c(.060,.066,.056),shadowsTint:c(-.004,.003,.008),lightsTint:c(.010,.004,-.007),outline:c(1.3,1.7,1.75)}],
  traits:{underground:true,rock:{from:'wet'},lamp:{power:3,reach:2.3},cover:false,water:{shallow:[.012,.040,.044],deep:[.003,.012,.016],open:.34}},
  dress(ctx){streams=createStreams(ctx,{amount:c=>1-c.follow('run',c.flag('turned'),5)});},
  update(){streams?.update();},
  dispose(){streams=null;},
};
