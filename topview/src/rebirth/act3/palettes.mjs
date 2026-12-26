import {daylight,dusk,polar} from '../look.mjs';
import {cavern} from '../act2/palettes.mjs';

// One night, from a low sun to the frost of the next morning. The town is
// granite, lime and paper: it takes the colour of whatever lights it.
const c=(...v)=>v;
export {cavern,polar};

// Under a lid of cloud the sun looks in once more, level with the wall.
export const lowSun={
  ...daylight,halo:.6,pool:.5,
  sun:c(1,.66,.36),strength:7.6,direction:polar(163,19),skySun:polar(163,12),shadow:1,
  sky:c(.34,.42,.58),ground:c(.25,.21,.17),fill:1.55,environment:1.55,
  zenith:c(.045,.062,.098),middle:c(.105,.125,.165),rim:c(.42,.34,.29),glow:c(.95,.50,.20),ember:c(1.1,.44,.12),
  cloudLit:c(1.25,.70,.42),cloudShade:c(.070,.078,.105),sunDisk:c(30,16,7),cloudShape:[.30,.90,.46],
  earth:c(.075,.060,.044),woods:c(.052,.060,.048),
  fogColor:c(.120,.125,.150),fogGlow:c(.56,.34,.19),fogShape:[.0050,.12,-3,.0010],fogPhase:[.72,.60,3],
  shaft:c(.26,.16,.08),ridgeSun:c(2.2,1.25,.62),ridgeSky:c(.22,.26,.36),
  exposure:1.24,saturation:1.08,contrast:1.24,vignette:.38,bloom:.09,
  shadowsTint:c(-.002,.001,.012),lightsTint:c(.012,.004,-.009),aoTint:c(.44,.44,.50),outline:c(.70,.64,.60),
};
// The hour after sunset: the sky still holds blue, the ground has let it go,
// and every sheet of paper with a lamp behind it is suddenly bright.
export const blueHour={
  ...daylight,halo:1.0,pool:1.15,
  sun:c(.52,.68,1),strength:2.1,direction:polar(152,36),skySun:polar(196,3),shadow:.86,
  sky:c(.20,.31,.54),ground:c(.13,.14,.17),fill:1.42,environment:1.3,
  zenith:c(.012,.026,.066),middle:c(.032,.058,.118),rim:c(.120,.130,.178),glow:c(.36,.19,.13),ember:c(.42,.15,.06),
  cloudLit:c(.30,.23,.26),cloudShade:c(.026,.036,.062),sunDisk:c(0,0,0),cloudShape:[.36,.86,.40],
  earth:c(.028,.032,.040),woods:c(.018,.027,.034),
  fogColor:c(.030,.045,.078),fogGlow:c(.15,.11,.10),fogShape:[.0066,.13,0,.0012],fogPhase:[.6,.4,3],
  shaft:c(.03,.04,.07),ridgeSun:c(.30,.22,.22),ridgeSky:c(.06,.09,.17),
  exposure:1.52,saturation:1.06,contrast:1.20,vignette:.40,bloom:.15,
  shadowsTint:c(-.004,.000,.014),lightsTint:c(.014,.004,-.010),aoTint:c(.40,.43,.54),outline:c(.92,.94,1.05),
};
// A stone store: dust, oil light on paper, blue only where the roof has a hole.
export const store={
  ...cavern,
  sun:c(.50,.66,1),strength:1.9,direction:polar(160,62),skySun:polar(160,62),
  sky:c(.26,.27,.30),ground:c(.19,.155,.115),fill:1.35,environment:1.5,
  exposure:1.75,
  middle:c(.016,.015,.014),rim:c(.040,.034,.028),glow:c(.16,.105,.060),ember:c(.05,.03,.012),earth:c(.028,.023,.018),
  fogColor:c(.026,.022,.019),fogGlow:c(.115,.076,.042),
  shadowsTint:c(.004,.001,-.003),lightsTint:c(.012,.005,-.009),outline:c(1.5,1.35,1.15),
};
// Fog off the river at night: a dim teal sheet that every lamp hangs in.
export const riverMist={
  ...blueHour,halo:1.25,pool:1.3,
  sun:c(.46,.66,.86),strength:1.75,direction:polar(206,40),skySun:polar(206,40),shadow:.74,
  sky:c(.16,.29,.38),ground:c(.10,.13,.14),fill:1.52,environment:1.25,
  zenith:c(.008,.018,.034),middle:c(.022,.045,.062),rim:c(.066,.110,.128),glow:c(.10,.15,.17),ember:c(.07,.09,.09),
  cloudLit:c(.12,.17,.20),cloudShade:c(.018,.030,.040),cloudShape:[.30,.92,.55],
  earth:c(.024,.034,.038),woods:c(.016,.027,.031),
  fogColor:c(.046,.080,.094),fogGlow:c(.085,.110,.115),fogShape:[.0105,.11,0,.0016],fogPhase:[.4,.5,2.4],
  exposure:1.86,ridgeSun:c(.10,.15,.17),ridgeSky:c(.045,.080,.098),
  shadowsTint:c(-.007,.002,.008),lightsTint:c(.010,.004,-.007),aoTint:c(.36,.44,.50),outline:c(.90,.98,1.04),
};
// The rain has gone over. A high hard moon, black tiles still wet, and every
// hollow in the yards holding a piece of the sky.
export const moonWet={
  ...blueHour,halo:1.1,pool:1.25,
  sun:c(.62,.78,1),strength:3.3,direction:polar(148,44),skySun:polar(148,44),shadow:.96,
  sky:c(.15,.24,.42),ground:c(.085,.10,.13),fill:1.22,environment:1.55,
  zenith:c(.006,.014,.036),middle:c(.016,.032,.066),rim:c(.050,.074,.112),glow:c(.10,.14,.22),ember:c(.05,.07,.11),
  cloudLit:c(.34,.42,.55),cloudShade:c(.014,.022,.038),cloudShape:[.46,.80,.34],sunDisk:c(4.4,5,5.8),
  earth:c(.018,.024,.032),woods:c(.012,.020,.028),
  fogColor:c(.018,.030,.052),fogGlow:c(.050,.070,.100),fogShape:[.0046,.15,-1,.0008],fogPhase:[.6,.5,3],
  exposure:1.60,contrast:1.24,ridgeSun:c(.16,.21,.30),ridgeSky:c(.030,.048,.085),
  shadowsTint:c(-.005,.000,.014),lightsTint:c(.004,.004,.002),
};
// The deepest hour. No moon; the snow has some light of its own, and the only
// warm things are lamps, a forge that was never put out, and the sky to the east.
export const firstSnow={
  ...blueHour,halo:1.3,pool:1.35,
  sun:c(.50,.62,.84),strength:1.9,direction:polar(170,50),skySun:polar(74,2),shadow:.70,
  sky:c(.15,.20,.31),ground:c(.13,.14,.17),fill:1.42,environment:1.15,
  zenith:c(.010,.014,.026),middle:c(.022,.028,.046),rim:c(.058,.056,.068),glow:c(.46,.16,.055),ember:c(.60,.17,.045),
  cloudLit:c(.20,.13,.12),cloudShade:c(.024,.028,.042),cloudShape:[.22,.95,.60],
  earth:c(.030,.032,.040),woods:c(.020,.025,.034),
  fogColor:c(.030,.036,.052),fogGlow:c(.13,.070,.045),fogShape:[.0078,.12,1,.0013],fogPhase:[.62,.5,3],
  exposure:1.86,saturation:.98,contrast:1.20,ridgeSun:c(.20,.12,.10),ridgeSky:c(.040,.050,.076),
  shadowsTint:c(-.002,.000,.010),lightsTint:c(.012,.004,-.008),aoTint:c(.42,.44,.52),outline:c(.96,.96,1.04),
};
// The office burning before dawn. The key light is the fire itself, low from the
// north; the sky has its colour and gives it back.
export const bigFire={
  ...blueHour,halo:1.5,pool:1.5,
  sun:c(1.0,.55,.27),strength:2.7,direction:polar(4,30),skySun:polar(8,3),shadow:.78,
  sky:c(.15,.17,.27),ground:c(.17,.09,.06),fill:1.35,environment:1.2,
  zenith:c(.012,.011,.018),middle:c(.018,.015,.024),rim:c(.105,.036,.024),glow:c(1.3,.40,.10),ember:c(1.5,.44,.09),
  cloudLit:c(.34,.105,.045),cloudShade:c(.012,.011,.018),cloudShape:[.30,.78,.80],
  earth:c(.034,.026,.026),woods:c(.022,.018,.020),
  fogColor:c(.024,.019,.027),fogGlow:c(.36,.115,.040),fogShape:[.0115,.10,1,.0022],fogPhase:[.70,.7,4],
  exposure:1.62,saturation:.94,contrast:1.20,ridgeSun:c(.52,.20,.09),ridgeSky:c(.058,.046,.058),
  shadowsTint:c(-.003,-.001,.010),lightsTint:c(.020,.004,-.014),aoTint:c(.46,.40,.42),outline:c(1.06,.98,.92),
};
// Ash-coloured dawn with one crack of gold low in the east.
export const goldCrack={
  ...lowSun,halo:.9,pool:.9,
  sun:c(1.0,.70,.38),strength:3.6,direction:polar(-28,11),skySun:polar(-24,4),shadow:.84,
  sky:c(.30,.36,.44),ground:c(.13,.12,.12),fill:1.9,environment:1.15,
  zenith:c(.070,.082,.104),middle:c(.150,.165,.185),rim:c(.34,.31,.27),glow:c(1.5,.82,.28),ember:c(1.6,.74,.20),
  cloudLit:c(.62,.47,.33),cloudShade:c(.080,.090,.108),cloudShape:[.44,.86,.88],
  earth:c(.060,.064,.070),woods:c(.030,.036,.040),
  fogColor:c(.120,.134,.152),fogGlow:c(.50,.35,.19),fogShape:[.0092,.11,1,.0022],fogPhase:[.70,.7,3],
  exposure:1.56,saturation:.90,contrast:1.12,shadowsTint:c(-.004,.001,.010),lightsTint:c(.014,.005,-.010),
};
// The morning after the first hard frost: no wind, a white sun, breath hanging.
export const silverFrost={
  ...lowSun,halo:.4,pool:.45,
  sun:c(1.0,.88,.72),strength:5.4,direction:polar(-38,24),skySun:polar(-34,9),shadow:.80,
  sky:c(.50,.58,.68),ground:c(.24,.24,.24),fill:1.5,environment:1.2,
  zenith:c(.20,.29,.40),middle:c(.42,.50,.57),rim:c(.78,.77,.72),glow:c(1.1,.88,.58),ember:c(1.0,.72,.42),
  cloudLit:c(.92,.88,.82),cloudShade:c(.34,.39,.45),cloudShape:[.34,.62,.92],
  earth:c(.20,.22,.23),woods:c(.085,.100,.105),
  fogColor:c(.40,.45,.49),fogGlow:c(.72,.62,.46),fogShape:[.0056,.13,.6,.0020],fogPhase:[.66,.6,3],
  exposure:1.42,saturation:.88,contrast:1.10,shadowsTint:c(-.004,.002,.012),lightsTint:c(.008,.004,-.006),
};
