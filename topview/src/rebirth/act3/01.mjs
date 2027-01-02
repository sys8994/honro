import {loess} from './palettes.mjs';
import {FIELDS} from './fields.mjs';

// 21장. 진서문. High noon, an open gate, and nobody on the road.
export default {
  profile:'act3-01',
  land:()=>import('./lands/01.mjs').then(m=>({...m.default,crops:FIELDS,
    // The far bank lies outside the map; the river comes from the hills and goes to them.
    broad:{level:-2.5,line:[[-34,-132,8,.12],[-16,-80,8.5,.12],[-3,-30,8.5,.12],[-1,8,9,.12],[-4.5,44,11.5,.12],[-1.5,74,10,.12],[-1,108,8.5,.12],[-6,140,9,.12],[-24,190,9.5,.12],[-52,252,10,.12]]}})),
  palette:[{...loess}],
  traits:{rock:{from:'granite',moss:.22},ring:true,woods:true,cover:true,leaves:true,sun:true,water:{shallow:[.066,.062,.044],deep:[.020,.024,.020],open:.45}},
};
