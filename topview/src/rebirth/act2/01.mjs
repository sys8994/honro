import {forestMorning,polar} from './palettes.mjs';
const c=(...v)=>v;

// 11장. 푸른 아침 숲. Low sun through wet pines, a cold stream below the path.
export default {
  profile:'act2-01',
  palette:[{...forestMorning,
    direction:polar(38,31),skySun:polar(38,31),sun:c(1,.86,.64),strength:6.6,
    fogColor:c(.165,.315,.370),fogShape:[.0105,.14,0,.0012],hollow:[-3,4,.020,3],
    shaft:c(.52,.50,.37)}],
  traits:{rock:{from:'granite',moss:.55},ring:true,woods:true,cover:true,leaves:true,sun:true},
};
