import {cavern,polar} from './palettes.mjs';
const c=(...v)=>v;

// 14장. 등잔 마을. Houses stacked up a hollow mountain; people keep the light.
export default {
  profile:'act2-04',
  palette:[{...cavern,
    sun:c(.52,.70,1),strength:1.35,direction:polar(-70,58),skySun:polar(-70,58),
    sky:c(.30,.38,.50),ground:c(.30,.19,.12),fill:1.0,environment:1.2,
    ember:c(.17,.080,.030),middle:c(.015,.020,.028),rim:c(.040,.044,.048),
    fogColor:c(.030,.033,.040),fogGlow:c(.10,.062,.038),fogShape:[.009,.07,0,.0036],
    halo:1.3,exposure:1.70,lightsTint:c(.015,.004,-.010)}],
  traits:{underground:true,laid:true,rock:'limestone',lamp:{power:2.3,reach:1.9}},
};
