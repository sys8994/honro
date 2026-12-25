import {cavern,polar} from './palettes.mjs';
const c=(...v)=>v;

// 19장. 장례. The same hall, a hundred small flames and their doubles in the water.
export default {
  profile:'act2-09',
  palette:[{...cavern,
    sun:c(.62,.74,1),strength:1.2,direction:polar(-90,66),skySun:polar(-90,66),
    sky:c(.24,.30,.42),ground:c(.24,.16,.11),fill:.95,environment:1.15,
    middle:c(.011,.015,.023),rim:c(.028,.034,.044),glow:c(.12,.15,.21),ember:c(.12,.060,.026),earth:c(.026,.022,.020),
    fogColor:c(.020,.025,.034),fogGlow:c(.095,.062,.040),halo:1.5,exposure:1.74,
    lightsTint:c(.015,.004,-.009)}],
  traits:{underground:true,rock:'verdigris',damp:[0,4],lamp:{power:2.4,reach:1.8},water:{}},
};
