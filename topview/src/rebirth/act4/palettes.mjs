import {daylight,dusk,morning,moonlight,polar} from '../look.mjs';
import {cavern} from '../act2/palettes.mjs';
const c=(...v)=>v;
export {polar};

// Act 4 is one long tide: a pearl morning, wind, a bright wet noon, slate and
// spray, bamboo dusk, an evening without a lamp, a moon, and the dawn that brings the boat home.
// Where the river ends the air itself shines: low sun behind thin mist, pale celadon under it.
export const pearl={
  ...morning,halo:.5,pool:.34,
  sun:c(1,.78,.50),strength:13.5,direction:polar(18,24),skySun:polar(18,20),shadow:.86,
  sky:c(.46,.60,.74),ground:c(.27,.25,.19),fill:1.45,environment:1.5,
  zenith:c(.13,.24,.36),middle:c(.36,.47,.54),rim:c(.78,.74,.66),glow:c(.95,.72,.46),ember:c(1.05,.66,.34),
  cloudLit:c(1.6,1.42,1.20),cloudShade:c(.36,.41,.46),sunDisk:c(30,24,16),cloudShape:[.50,.62,.55],
  earth:c(.095,.085,.062),woods:c(.070,.082,.060),
  fogColor:c(.40,.47,.50),fogGlow:c(.80,.66,.48),fogShape:[.0012,.20,0,.0004],fogPhase:[.66,.55,10],
  shaft:c(.24,.20,.14),ridgeSun:c(2.6,2.1,1.5),ridgeSky:c(.48,.60,.70),
  exposure:1.16,saturation:1.16,contrast:1.36,vignette:.28,bloom:.080,
  shadowsTint:c(-.004,.003,.009),lightsTint:c(.010,.004,-.008),aoTint:c(.46,.47,.48),outline:c(.70,.74,.72),
};
// Noon and a dry north wind: everything is hard, white and a little too clear.
export const noon={
  ...daylight,halo:.1,pool:.2,
  sun:c(1,.95,.84),strength:10.4,direction:polar(142,50),skySun:polar(142,50),shadow:.94,
  sky:c(.42,.62,.80),ground:c(.34,.32,.25),fill:2.0,environment:1.9,
  zenith:c(.040,.15,.36),middle:c(.17,.39,.60),rim:c(.62,.74,.76),glow:c(.92,.90,.78),ember:c(1,.92,.76),
  cloudLit:c(1.9,1.82,1.70),cloudShade:c(.40,.48,.54),sunDisk:c(34,32,28),cloudShape:[.60,.70,.40],
  earth:c(.120,.105,.080),woods:c(.062,.084,.052),
  fogColor:c(.36,.50,.56),fogGlow:c(.70,.72,.64),fogShape:[.0010,.16,0,.0004],fogPhase:[.6,.3,6],
  shaft:c(0,0,0),ridgeSun:c(2.7,2.5,2.2),ridgeSky:c(.46,.62,.76),
  exposure:1.22,saturation:1.20,contrast:1.34,vignette:.18,bloom:.055,
  shadowsTint:c(-.004,.002,.010),lightsTint:c(.006,.004,-.004),aoTint:c(.46,.49,.52),outline:c(.62,.68,.68),
};
// Afternoon over a floor the sea has just left: a tall warm sky and the same sky again, lying in the mud.
export const ebb={
  ...daylight,halo:.35,pool:.3,
  sun:c(1,.88,.66),strength:10.2,direction:polar(152,34),skySun:polar(150,30),shadow:.90,
  sky:c(.46,.60,.76),ground:c(.36,.32,.24),fill:1.85,environment:1.85,
  zenith:c(.070,.18,.36),middle:c(.27,.44,.58),rim:c(.80,.78,.68),glow:c(1.05,.86,.58),ember:c(1.1,.80,.48),
  cloudLit:c(1.9,1.70,1.42),cloudShade:c(.42,.46,.50),sunDisk:c(34,28,20),cloudShape:[.44,.74,.62],
  earth:c(.105,.095,.074),woods:c(.064,.082,.056),
  fogColor:c(.42,.52,.56),fogGlow:c(.84,.74,.56),fogShape:[.0011,.18,0,.0004],fogPhase:[.64,.45,8],
  shaft:c(0,0,0),ridgeSun:c(2.7,2.35,1.8),ridgeSky:c(.48,.60,.70),
  exposure:1.20,saturation:1.18,contrast:1.36,vignette:.20,bloom:.070,
  shadowsTint:c(-.004,.002,.010),lightsTint:c(.010,.005,-.007),aoTint:c(.46,.48,.50),outline:c(.66,.70,.66),
};
// A front has gone through and left a slot of sun under itself: slate sea, slate sky, and one side of every rock on fire.
export const slate={
  ...dusk,halo:.3,pool:.3,
  sun:c(1,.76,.46),strength:11.4,direction:polar(140,24),skySun:polar(152,14),shadow:.94,
  sky:c(.36,.48,.62),ground:c(.20,.20,.19),fill:1.75,environment:1.7,
  zenith:c(.045,.075,.115),middle:c(.12,.17,.225),rim:c(.42,.46,.46),glow:c(1.15,.76,.40),ember:c(1.25,.62,.26),
  cloudLit:c(1.15,.86,.60),cloudShade:c(.13,.16,.20),sunDisk:c(30,20,11),cloudShape:[.72,.80,.55],
  earth:c(.075,.078,.074),woods:c(.044,.060,.046),
  fogColor:c(.24,.31,.36),fogGlow:c(.80,.55,.34),fogShape:[.0014,.20,0,.0005],fogPhase:[.68,.6,10],
  shaft:c(.12,.085,.045),ridgeSun:c(2.4,1.7,1.0),ridgeSky:c(.36,.46,.58),
  exposure:1.22,saturation:1.16,contrast:1.38,vignette:.30,bloom:.075,
  shadowsTint:c(-.006,.002,.014),lightsTint:c(.014,.004,-.012),aoTint:c(.40,.44,.50),outline:c(.62,.66,.66),
};
// The sun has gone behind the ridge; what light is left comes down between the canes and stays green.
export const thicket={
  ...dusk,halo:.4,pool:.45,
  sun:c(.98,.92,.62),strength:5.6,direction:polar(206,38),skySun:polar(206,16),shadow:.90,
  sky:c(.30,.46,.46),ground:c(.14,.19,.14),fill:1.7,environment:1.35,
  zenith:c(.085,.150,.180),middle:c(.200,.300,.310),rim:c(.42,.50,.44),glow:c(.80,.76,.48),ember:c(.9,.74,.42),
  cloudLit:c(.72,.72,.58),cloudShade:c(.20,.26,.28),sunDisk:c(12,11,7),cloudShape:[.58,.70,.5],
  earth:c(.066,.062,.042),woods:c(.040,.064,.046),
  fogColor:c(.150,.235,.225),fogGlow:c(.60,.64,.42),fogShape:[.0105,.13,2,.0016],fogPhase:[.70,.60,8],hollow:[2,8,.030,3],
  shaft:c(.42,.44,.24),ridgeSun:c(1.4,1.4,.9),ridgeSky:c(.30,.42,.42),
  exposure:1.26,saturation:1.05,contrast:1.34,vignette:.36,bloom:.075,
  shadowsTint:c(-.006,.006,.008),lightsTint:c(.004,.008,-.010),aoTint:c(.36,.44,.42),outline:c(.60,.68,.62),
};
// The sun is behind the rim. Nothing casts a hard shadow; the blue comes down from above and collects in the bowl.
export const bluehour={
  ...moonlight,halo:.9,pool:.5,
  sun:c(.46,.66,1.0),strength:3.1,direction:polar(168,40),skySun:polar(172,1.5),shadow:.72,
  sky:c(.20,.38,.74),ground:c(.10,.13,.19),fill:3.7,environment:2.5,
  zenith:c(.024,.052,.135),middle:c(.085,.135,.235),rim:c(.30,.29,.34),glow:c(.72,.40,.26),ember:c(1.05,.48,.20),
  cloudLit:c(.50,.36,.38),cloudShade:c(.055,.080,.130),sunDisk:c(0,0,0),cloudShape:[.52,.74,.4],starlight:.35,moonlight:0,
  earth:c(.050,.056,.062),woods:c(.034,.050,.056),
  fogColor:c(.045,.098,.195),fogGlow:c(.30,.22,.24),fogShape:[.0075,.16,3,.0015],fogPhase:[.64,.55,8],hollow:[3.2,7,.030,2.6],
  shaft:c(.10,.13,.20),ridgeSun:c(.70,.60,.70),ridgeSky:c(.16,.23,.38),
  exposure:1.62,saturation:1.24,contrast:1.36,vignette:.36,bloom:.13,
  shadowsTint:c(-.004,.001,.012),lightsTint:c(.004,.001,-.002),aoTint:c(.40,.46,.58),outline:c(1.1,1.3,1.7),
};
// The moon stands over the sea. Stone is black on one side and silver on the other.
export const moonsea={
  ...moonlight,halo:1.0,pool:.55,
  sun:c(.56,.76,1.0),strength:7.6,direction:polar(142,40),skySun:polar(118,24),shadow:.93,
  sky:c(.17,.31,.52),ground:c(.08,.11,.13),fill:3.0,environment:2.3,
  zenith:c(.010,.028,.075),middle:c(.036,.086,.150),rim:c(.115,.200,.260),glow:c(.38,.50,.58),ember:c(.40,.52,.60),
  cloudLit:c(.42,.52,.62),cloudShade:c(.030,.052,.082),cloudShape:[.55,.76,.38],
  earth:c(.045,.052,.056),woods:c(.022,.038,.042),
  fogColor:c(.030,.070,.110),fogGlow:c(.20,.30,.38),fogShape:[.0030,.18,0,.0011],fogPhase:[.64,.62,10],
  shaft:c(.12,.18,.24),ridgeSun:c(.60,.78,.98),ridgeSky:c(.10,.18,.30),
  exposure:1.70,saturation:1.12,contrast:1.36,vignette:.36,bloom:.14,
  shadowsTint:c(-.005,.001,.011),lightsTint:c(-.001,.001,.004),aoTint:c(.38,.46,.56),outline:c(1.3,1.7,2.1),
};
// Under the cape. No lamp: the moon through two holes, and the water, which keeps a light of its own.
export const grotto={
  ...cavern,
  sun:c(.52,.74,1),strength:2.6,direction:polar(-58,62),skySun:polar(-58,62),
  sky:c(.16,.46,.56),ground:c(.05,.20,.22),fill:1.0,environment:1.0,
  middle:c(.008,.024,.032),rim:c(.018,.062,.076),glow:c(.12,.30,.36),ember:c(.02,.05,.06),earth:c(.010,.030,.036),
  fogColor:c(.008,.040,.050),fogGlow:c(.03,.085,.095),fogShape:[.008,.10,0,.0036],hollow:[-1,4,.016,2],
  exposure:1.74,saturation:1.14,shadowsTint:c(-.007,.004,.011),outline:c(1.2,2.0,2.2),
};
// The wind has turned round. No colour is left but the sea's own, and now and then all of it at once.
export const stormsea={
  ...dusk,halo:.5,pool:.45,
  sun:c(.50,.64,.80),strength:4.6,direction:polar(126,38),skySun:polar(-40,3),shadow:.80,
  sky:c(.26,.38,.48),ground:c(.10,.13,.14),fill:2.5,environment:1.7,
  zenith:c(.012,.021,.032),middle:c(.045,.070,.090),rim:c(.17,.215,.225),glow:c(.34,.36,.34),ember:c(.42,.36,.28),
  cloudLit:c(.27,.31,.34),cloudShade:c(.022,.032,.044),sunDisk:c(0,0,0),cloudShape:[.90,.92,.66],starlight:0,
  earth:c(.052,.060,.062),woods:c(.022,.036,.038),
  fogColor:c(.060,.092,.110),fogGlow:c(.16,.18,.18),fogShape:[.0050,.18,0,.0011],fogPhase:[.62,.55,9],
  shaft:c(0,0,0),ridgeSun:c(.60,.70,.80),ridgeSky:c(.12,.18,.23),
  exposure:1.62,saturation:1.06,contrast:1.42,vignette:.40,bloom:.10,
  shadowsTint:c(-.006,.001,.010),lightsTint:c(.004,.002,-.003),aoTint:c(.38,.44,.50),outline:c(1.0,1.3,1.5),
};
// And then it is over. The sun comes in under the last of the cloud and finds every wet edge.
export const daybreak={
  ...morning,halo:.5,pool:.3,
  sun:c(1,.60,.34),strength:12.5,direction:polar(24,20),skySun:polar(-14,7),shadow:.90,
  sky:c(.44,.52,.68),ground:c(.24,.19,.16),fill:1.7,environment:1.6,
  zenith:c(.075,.125,.25),middle:c(.26,.32,.44),rim:c(.88,.62,.44),glow:c(1.35,.76,.36),ember:c(1.5,.62,.24),
  cloudLit:c(1.7,.98,.62),cloudShade:c(.22,.22,.30),sunDisk:c(36,20,9),cloudShape:[.54,.72,.60],
  earth:c(.085,.076,.064),woods:c(.050,.062,.050),
  fogColor:c(.34,.33,.38),fogGlow:c(1.0,.62,.36),fogShape:[.0014,.20,0,.0005],fogPhase:[.68,.6,10],
  shaft:c(.20,.13,.07),ridgeSun:c(2.6,1.6,.9),ridgeSky:c(.44,.46,.58),
  exposure:1.20,saturation:1.18,contrast:1.36,vignette:.26,bloom:.085,
  shadowsTint:c(-.004,.002,.013),lightsTint:c(.014,.003,-.011),aoTint:c(.44,.44,.50),outline:c(.70,.68,.66),
};
// The act's one clear morning. Warm on every edge that faces the sea, blue in every fold behind it.
export const homing={
  ...morning,halo:.4,pool:.25,
  sun:c(1,.66,.38),strength:13.5,direction:polar(24,20),skySun:polar(-14,7),shadow:.86,
  sky:c(.52,.62,.78),ground:c(.26,.22,.17),fill:1.35,environment:1.3,
  zenith:c(.12,.22,.40),middle:c(.36,.47,.60),rim:c(.90,.74,.56),glow:c(1.1,.74,.42),ember:c(1.1,.60,.30),
  cloudLit:c(1.7,1.25,.90),cloudShade:c(.36,.38,.46),sunDisk:c(26,17,9),cloudShape:[.42,.66,.52],
  earth:c(.095,.086,.066),woods:c(.056,.074,.054),
  fogColor:c(.42,.44,.48),fogGlow:c(.95,.68,.44),fogShape:[.0012,.18,0,.0004],fogPhase:[.66,.55,10],
  shaft:c(.14,.10,.06),ridgeSun:c(2.2,1.6,1.1),ridgeSky:c(.50,.56,.68),
  exposure:1.12,saturation:1.16,contrast:1.30,vignette:.22,bloom:.075,
  shadowsTint:c(-.004,.001,.010),lightsTint:c(.011,.003,-.009),aoTint:c(.48,.47,.50),outline:c(.70,.68,.66),
};
