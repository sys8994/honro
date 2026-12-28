import {createCloudSea} from './cloudsea.mjs';
import {forestMorning,polar} from './palettes.mjs';
const c=(...v)=>v;

// 12장. 흰 안개. The ridge stands out of a white sea; every rank behind it is paler.
// The white the road goes round in: it lies in every hollow until the last stroke is undone, then it sinks and is gone.
let sea;
export default {
  profile:'act2-02',
  land:()=>import('./lands/02.mjs').then(m=>m.default),
  palette:[{...forestMorning,
    // Ink first, paper after: rock and pine are the dark, the mist only parts them.
    sun:c(.90,.95,1),strength:3.5,direction:polar(-28,40),skySun:polar(-28,40),shadow:.92,
    sky:c(.42,.52,.60),ground:c(.20,.23,.25),fill:1.72,environment:1.25,
    zenith:c(.205,.265,.315),middle:c(.330,.400,.445),rim:c(.440,.505,.540),glow:c(.26,.27,.25),ember:c(.06,.06,.055),
    cloudLit:c(.62,.67,.70),cloudShade:c(.34,.40,.44),sunDisk:c(0,0,0),cloudShape:[.75,.30,.10],
    fogColor:c(.325,.395,.435),fogGlow:c(.56,.58,.56),fogShape:[.0190,.085,0,.0040],fogPhase:[.45,.35,11],
    farWood:[20,60,0,.10],hollow:[-7,5,.055,4],shaft:c(.10,.105,.11),clearAbove:[.55,.45],
    ridgeSun:c(.55,.60,.65),ridgeSky:c(.42,.50,.55),ridgeHaze:[.0032,.62,.96,0],
    exposure:1.30,saturation:.86,contrast:1.36,vignette:.34,bloom:.06,
    shadowsTint:c(-.004,.003,.008),lightsTint:c(-.002,.001,.002),outline:c(.8,.86,.9)}],
  traits:{rock:{from:'granite',moss:.06,silt:c(.205,.190,.150),sheen:0,pale:c(.235,.215,.168),deep:c(.128,.118,.093),stain:c(.060,.060,.052),streak:.55,joint:[.05,1e5],mass:.95,bed:[2.2,.12,-.08,.09]},ring:true,woods:true,cover:true,leaves:false,sun:false},
  dress(ctx){sea=createCloudSea(ctx,{at:[52,62],level:1.7,facing:-60,swell:1.0,soft:1.1,keep:-20,air:1.5,peaks:[],amount:c=>1-c.follow('mist',c.flag('open'),5)});
    // No sun gets into this white: far off it closes up in the colour of the air.
    ctx.pass.veil.uniforms.seaFar.value.setRGB(.50,.575,.615);},
  update(){sea?.update();},
  dispose(){sea=null;},
};
