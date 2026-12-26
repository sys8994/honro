import {forestMorning,polar} from './palettes.mjs';
import {footprints} from './prints.mjs';
const c=(...v)=>v;

// 11장. 푸른 아침 숲. Low sun through wet pines, a cold stream below the path.
export default {
  profile:'act2-01',
  land:()=>import('./lands/01.mjs').then(m=>m.default),
  palette:[{...forestMorning,
    // One bank is still in the mountain's shade; the sun has only found the gaps.
    direction:polar(38,29),skySun:polar(38,29),sun:c(1,.80,.54),strength:7.4,shadow:1,
    sky:c(.27,.47,.62),ground:c(.13,.19,.16),fill:1.62,environment:1.30,
    zenith:c(.045,.120,.235),middle:c(.150,.275,.375),rim:c(.40,.52,.54),
    fogColor:c(.088,.178,.212),fogGlow:c(.62,.58,.40),fogShape:[.0078,.15,0,.0013],hollow:[-3,4,.026,3],
    exposure:1.22,saturation:1.06,contrast:1.34,vignette:.36,shaft:c(.46,.41,.26)}],
  traits:{rock:{from:'granite',moss:.55},ring:true,woods:true,cover:true,leaves:true,sun:true,water:{shallow:[.016,.030,.026],deep:[.004,.013,.014],open:.30}},
  // Above the falls many bare feet went up the mountain. None came back.
  dress(ctx){
    footprints(ctx,[{from:[62.6,18.6],to:[56.6,8.6],bend:.5},{from:[60.8,18.4],to:[57.6,8.2],bend:-.4},{from:[59.6,17.6],to:[55.4,8.8],bend:.3,small:.72},
      {from:[61.6,16.4],to:[58.6,8],bend:.6},{from:[58.8,16.2],to:[54.6,9.4],bend:-.3},{from:[60.4,14.4],to:[56.2,8.4],bend:.2,small:.9}]);
  },
};
