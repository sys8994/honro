import {forestMorning,polar} from './palettes.mjs';
import {footprints} from './prints.mjs';
const c=(...v)=>v;

// 11장. 푸른 아침 숲. Low sun through wet pines, a cold stream below the path.
export default {
  profile:'act2-01',
  palette:[{...forestMorning,
    direction:polar(38,31),skySun:polar(38,31),sun:c(1,.86,.64),strength:6.6,
    fogColor:c(.165,.315,.370),fogShape:[.0070,.14,0,.0009],hollow:[-3,4,.020,3],
    shaft:c(.34,.33,.24)}],
  traits:{rock:{from:'granite',moss:.55},ring:true,woods:true,cover:true,leaves:true,sun:true,cascade:.42},
  // Above the falls many bare feet went up the mountain. None came back.
  dress(ctx){
    footprints(ctx,[{from:[62.6,18.6],to:[56.6,8.6],bend:.5},{from:[60.8,18.4],to:[57.6,8.2],bend:-.4},{from:[59.6,17.6],to:[55.4,8.8],bend:.3,small:.72},
      {from:[61.6,16.4],to:[58.6,8],bend:.6},{from:[58.8,16.2],to:[54.6,9.4],bend:-.3},{from:[60.4,14.4],to:[56.2,8.4],bend:.2,small:.9}]);
  },
};
