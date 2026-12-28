import {cavern,polar} from './palettes.mjs';
import {createSinter} from './sinter.mjs';
const c=(...v)=>v;
let sinter;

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
  dress(ctx){
    // The water is hard: it has whitened the wall between the two halves of the village, the basin above and the pans.
    sinter=createSinter(ctx,{runs:[[[57,29.6,1.6],[56,34,2.6],[55.2,39.6,3]],[[63.4,15.6,1.2],[65,17,1.6]],[[83.4,50,1.6],[87,53,3],[90.6,55,3]]]});
    ctx.light({at:[55.6,41.8,8.4],color:0xffb46a,intensity:10,reach:12,flicker:0,halo:0});
    ctx.light({at:[49.4,92,-1.8],color:0xffa050,intensity:12,reach:11,flicker:.2,halo:0});
  },
  update(){if(sinter?.())sinter=null;},
  dispose(){sinter=null;},
};
