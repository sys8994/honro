import {lowSun} from './palettes.mjs';
import {FIELDS} from './fields.mjs';

// 21장. 진서문. The last level light on a granite wall.
export default {
  profile:'act3-01',
  land:()=>import('./lands/01.mjs').then(m=>({...m.default,crops:FIELDS})),
  palette:[{...lowSun}],
  traits:{rock:{from:'granite',moss:.22},ring:true,woods:true,cover:true,leaves:true,sun:true,water:{shallow:[.030,.036,.036],deep:[.010,.016,.018],open:.45}},
};
