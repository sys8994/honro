import {forestMorning,polar} from './palettes.mjs';
const c=(...v)=>v;

// 12장. 흰 안개. The ridge stands out of a white sea; every rank behind it is paler.
export default {
  profile:'act2-02',
  palette:[{...forestMorning,
    sun:c(.94,.97,1),strength:3.1,direction:polar(-28,44),skySun:polar(-28,44),shadow:.86,
    sky:c(.60,.71,.78),ground:c(.42,.46,.47),fill:3.1,environment:2.2,
    zenith:c(.40,.50,.57),middle:c(.56,.65,.70),rim:c(.66,.73,.76),glow:c(.30,.31,.29),ember:c(.10,.10,.09),
    cloudLit:c(.92,.95,.96),cloudShade:c(.56,.62,.66),sunDisk:c(0,0,0),cloudShape:[.75,.30,.10],
    fogColor:c(.50,.585,.625),fogGlow:c(.74,.76,.74),fogShape:[.0205,.085,0,.0046],fogPhase:[.45,.35,11],
    farWood:[20,60,0,.18],hollow:[0,7,.075,5],shaft:c(.10,.105,.11),clearAbove:[.55,.45],
    ridgeSun:c(.8,.85,.9),ridgeSky:c(.62,.70,.76),ridgeHaze:[.0032,.62,.96,0],
    exposure:1.12,saturation:.94,contrast:1.22,vignette:.24,bloom:.07,
    shadowsTint:c(-.004,.003,.008),lightsTint:c(-.002,.001,.002),outline:c(.8,.86,.9)}],
  traits:{rock:{from:'granite',moss:.40},ring:true,woods:true,cover:true,leaves:false,sun:false},
};
