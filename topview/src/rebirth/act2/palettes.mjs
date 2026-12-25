import {daylight,dusk,polar} from '../look.mjs';

// The dark of act 2 has a colour of its own. Every hall starts from one of
// these and says only what is different about it.
const c=(...v)=>v;
export {polar};

// Under the ground. The key is what little light comes down from above; the
// lamps carry the picture. `closed` 1: no sky at all.
export const cavern={
  ...dusk,closed:1,halo:1,pool:.38,clearAbove:[.30,.20],shaftShape:[44,.0,0],
  soft:4.5,
  sun:c(.58,.78,1),strength:1.5,direction:polar(-62,66),shadow:.85,
  sky:c(.22,.38,.52),ground:c(.12,.12,.13),fill:.60,environment:.80,
  zenith:c(.010,.017,.022),middle:c(.012,.020,.027),rim:c(.030,.050,.060),glow:c(.16,.24,.30),ember:c(.050,.026,.012),
  cloudLit:c(.02,.02,.02),cloudShade:c(.01,.01,.01),sunDisk:c(0,0,0),skySun:polar(-62,66),
  cloudShape:[.2,0,0],starlight:0,moonlight:0,
  earth:c(.026,.027,.028),woods:c(.024,.036,.042),
  fogColor:c(.018,.033,.041),fogGlow:c(.050,.070,.075),fogShape:[.010,.10,0,.0042],fogPhase:[.45,.35,9],
  farWood:[60,120,0,0],hollow:[-4,5,0,2],shaft:c(0,0,0),
  ridgeHaze:[.0003,.7,.8,0],
  exposure:1.72,saturation:1.10,contrast:1.20,vignette:.36,bloom:.13,
  shadowsTint:c(-.004,.003,.008),lightsTint:c(.010,.003,-.007),aoTint:c(.34,.40,.46),outline:c(1.5,1.9,2.1),
};

// A hall whose roof has fallen in: one hard column of day, cold bounce around it.
export const shaftlit={
  ...cavern,
  sun:c(1,.93,.80),strength:7.4,direction:polar(-64,71),shadow:1,skySun:polar(-64,71),
  sky:c(.22,.40,.52),ground:c(.17,.16,.15),fill:.62,environment:.80,
  zenith:c(1.6,1.75,1.75),middle:c(.022,.036,.044),rim:c(.040,.062,.070),glow:c(.42,.50,.50),
  fogColor:c(.026,.044,.050),fogGlow:c(.16,.17,.15),fogShape:[.012,.08,0,.0046],
  shaft:c(2.3,2.35,2.1),soft:3.2,exposure:1.62,
};

// The world outside, on the days act 2 touches it.
export const forestMorning={
  ...daylight,halo:0,pool:.5,
  sun:c(1,.88,.68),strength:6.4,direction:polar(38,34),skySun:polar(38,34),shadow:.94,
  sky:c(.36,.60,.76),ground:c(.20,.27,.22),fill:2.25,environment:2.05,
  zenith:c(.070,.185,.36),middle:c(.24,.42,.57),rim:c(.56,.70,.72),glow:c(.82,.82,.66),
  earth:c(.062,.066,.050),woods:c(.036,.062,.050),
  fogColor:c(.190,.335,.385),fogGlow:c(.70,.70,.54),fogShape:[.0085,.13,0,.0011],fogPhase:[.62,.40,6],
  shaft:c(.27,.27,.20),ridgeSky:c(.34,.55,.66),
  exposure:1.24,saturation:1.13,contrast:1.38,vignette:.31,bloom:.08,
  shadowsTint:c(-.007,.004,.012),lightsTint:c(.008,.005,-.008),aoTint:c(.40,.48,.52),outline:c(.70,.82,.80),
};

// Above the cloud: a clear high noon. The sky is deep and the sea below it
// white, so that air and cloud are never one tone; shade is blue, stone warm.
export const noon={
  ...daylight,closed:0,halo:0,pool:.30,soft:1.1,clearAbove:[.8,.6],shaftShape:[34,.09,-3],
  sun:c(1,.955,.86),strength:9.6,direction:polar(-38,56),skySun:polar(-38,56),shadow:.93,
  sky:c(.50,.70,.96),ground:c(.52,.54,.48),fill:2.05,environment:1.75,
  zenith:c(.030,.120,.400),middle:c(.105,.310,.720),rim:c(.360,.640,.980),glow:c(.40,.36,.26),ember:c(.03,.03,.03),
  cloudLit:c(3.0,2.94,2.80),cloudShade:c(.44,.70,1.14),sunDisk:c(12,11.6,10),cloudShape:[.24,.40,.10,.34],
  earth:c(.42,.48,.46),woods:c(.52,.62,.72),
  fogColor:c(.50,.74,1.0),fogGlow:c(1.0,.97,.85),fogShape:[0,.10,0,.00006],fogPhase:[.55,.30,30],
  farWood:[90,190,0,0],hollow:[-1e3,4,0,2],shaft:c(0,0,0),
  ridgeSun:c(.80,.88,.92),ridgeSky:c(.40,.62,.98),ridgeHaze:[.0040,.62,.99,1.7],
  exposure:1.52,saturation:1.24,contrast:1.34,vignette:.10,bloom:.075,
  shadowsTint:c(-.004,.001,.010),lightsTint:c(.006,.003,-.004),aoTint:c(.50,.57,.62),outline:c(.55,.62,.62),
};
