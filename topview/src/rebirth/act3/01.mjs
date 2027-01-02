import {loess} from './palettes.mjs';
import {FIELDS} from './fields.mjs';

// 21장. 진서문. High noon, an open gate, and nobody on the road.
export default {
  profile:'act3-01',
  land:()=>import('./lands/01.mjs').then(m=>({...m.default,crops:FIELDS})),
  palette:[{...loess}],
  traits:{rock:{from:'granite',moss:.22},ring:true,woods:true,cover:true,leaves:true,sun:true,water:{shallow:[.066,.062,.044],deep:[.020,.024,.020],open:.45}},
};
