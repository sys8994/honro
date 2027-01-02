import {daylight,polar} from '../look.mjs';
import {cavern} from '../act2/palettes.mjs';

// Three days in a town people walked out of. Noon and an afternoon in yellow dust,
// an evening of river fog; the next day a washed noon, first snow before dark and a
// fire in the night; then sunrise and the frost of a morning. The town is granite,
// lime and paper: it takes the colour of whatever lights it.
const c=(...v)=>v;
export {cavern,polar};

// High noon behind blown earth. The sky is the colour of old paper, the sun a white
// coin in it; shadows are short and a little blue, and nothing crosses them.
export const loess={
  ...daylight,daylit:.80,halo:.12,pool:.15,
  sun:c(1,.925,.755),strength:8.2,direction:polar(150,52),skySun:polar(150,40),shadow:.90,
  sky:c(.50,.52,.50),ground:c(.33,.28,.19),fill:1.72,environment:1.45,
  zenith:c(.235,.240,.215),middle:c(.455,.420,.325),rim:c(.830,.715,.510),glow:c(.52,.44,.28),ember:c(.34,.27,.16),
  cloudLit:c(1.0,.90,.69),cloudShade:c(.36,.335,.275),sunDisk:c(9,8,5.6),cloudShape:[.40,.62,.62],
  earth:c(.118,.096,.062),woods:c(.060,.062,.042),
  fogColor:c(.515,.435,.290),fogGlow:c(.74,.63,.42),fogShape:[.0040,.06,0,.0030],fogPhase:[.58,.55,5],
  shaft:c(.17,.14,.085),ridgeSun:c(1.9,1.55,1.0),ridgeSky:c(.36,.33,.25),
  exposure:1.14,saturation:.92,contrast:1.28,vignette:.34,bloom:.065,
  shadowsTint:c(-.004,.000,.008),lightsTint:c(.010,.005,-.012),aoTint:c(.46,.45,.46),outline:c(.66,.62,.54),
};
// Later the same day, inside the walls. The dust has settled out of the air and the
// sun has come down to the eaves: one half of every yard is lit, the other is not.
export const longYard={
  ...loess,daylit:.62,halo:.25,pool:.3,
  sun:c(1,.78,.48),strength:8.4,direction:polar(160,27),skySun:polar(160,24),shadow:.95,
  sky:c(.42,.48,.55),ground:c(.27,.22,.155),fill:1.48,environment:1.40,
  zenith:c(.175,.190,.190),middle:c(.375,.355,.285),rim:c(.76,.63,.43),glow:c(.82,.56,.29),ember:c(.70,.42,.18),
  cloudLit:c(1.15,.93,.64),cloudShade:c(.265,.255,.225),sunDisk:c(15,11,6.4),cloudShape:[.34,.66,.66],
  fogColor:c(.330,.282,.200),fogGlow:c(.62,.45,.25),fogShape:[.0038,.10,7,.0013],fogPhase:[.66,.60,4],
  shaft:c(.24,.17,.09),ridgeSun:c(1.9,1.3,.72),ridgeSky:c(.28,.28,.27),
  exposure:1.20,contrast:1.32,vignette:.36,shadowsTint:c(-.004,.000,.011),outline:c(.70,.64,.56),
};
// A stone store: dust and oil light on paper, and where the roof has a hole, a
// bar of the white day outside.
export const store={
  ...cavern,
  sun:c(1,.88,.66),strength:2.3,direction:polar(160,62),skySun:polar(160,62),
  sky:c(.29,.28,.26),ground:c(.19,.155,.115),fill:1.35,environment:1.5,
  exposure:1.75,
  middle:c(.016,.015,.014),rim:c(.040,.034,.028),glow:c(.19,.145,.090),ember:c(.05,.03,.012),earth:c(.028,.023,.018),
  fogColor:c(.026,.022,.019),fogGlow:c(.130,.095,.058),
  shadowsTint:c(.004,.001,-.003),lightsTint:c(.012,.005,-.009),outline:c(1.5,1.35,1.15),
};
// Sundown on the river. The fog comes up off the water and keeps the light after
// the sun has let go of it: rose over grey-green, and a lamp hung in every layer.
export const roseMist={
  ...daylight,halo:1.05,pool:1.0,
  sun:c(1,.62,.42),strength:5.0,direction:polar(204,17),skySun:polar(204,5),shadow:.80,
  sky:c(.34,.38,.50),ground:c(.19,.17,.165),fill:1.70,environment:1.35,
  zenith:c(.075,.090,.145),middle:c(.255,.215,.255),rim:c(.72,.47,.39),glow:c(1.15,.58,.34),ember:c(.95,.36,.16),
  cloudLit:c(1.30,.74,.56),cloudShade:c(.100,.098,.130),sunDisk:c(12,5.4,2.6),cloudShape:[.34,.84,.60],
  earth:c(.056,.056,.058),woods:c(.032,.040,.042),
  fogColor:c(.265,.232,.250),fogGlow:c(.82,.49,.35),fogShape:[.0100,.12,0,.0016],fogPhase:[.60,.72,2.6],
  shaft:c(.16,.095,.065),ridgeSun:c(.92,.52,.38),ridgeSky:c(.170,.165,.205),
  exposure:1.52,saturation:1.02,contrast:1.22,vignette:.38,bloom:.12,
  shadowsTint:c(-.006,.001,.013),lightsTint:c(.013,.003,-.008),aoTint:c(.42,.44,.50),outline:c(.84,.82,.86),
};
// Noon after a night of rain. White light on wet tile, black under every eave, and
// each hollow in the yards holds a piece of an empty sky.
export const washed={
  ...daylight,daylit:.80,halo:.2,pool:.25,
  sun:c(1,.95,.85),strength:9.2,direction:polar(148,44),skySun:polar(148,40),shadow:.96,
  sky:c(.40,.51,.64),ground:c(.24,.235,.215),fill:1.22,environment:1.50,
  zenith:c(.085,.150,.235),middle:c(.255,.345,.420),rim:c(.66,.71,.71),glow:c(.72,.66,.54),ember:c(.62,.54,.42),
  cloudLit:c(1.45,1.38,1.26),cloudShade:c(.205,.225,.255),sunDisk:c(20,18,15),cloudShape:[.40,.80,.40],
  earth:c(.080,.080,.076),woods:c(.044,.055,.044),
  fogColor:c(.215,.235,.245),fogGlow:c(.55,.52,.44),fogShape:[.0036,.15,-1,.0009],fogPhase:[.60,.50,4],
  shaft:c(.15,.145,.125),ridgeSun:c(1.6,1.5,1.3),ridgeSky:c(.28,.33,.38),
  exposure:1.12,saturation:.88,contrast:1.34,vignette:.34,bloom:.075,
  shadowsTint:c(-.005,.001,.012),lightsTint:c(.004,.003,-.003),aoTint:c(.42,.44,.48),outline:c(.66,.70,.74),
};
// The first snow, in an afternoon that never got light. Lead above, white below; the
// forge nobody put out and a few early lamps are all the colour there is.
export const firstSnow={
  ...daylight,halo:.75,pool:.8,
  sun:c(.80,.84,.92),strength:3.2,direction:polar(170,50),skySun:polar(170,30),shadow:.66,
  sky:c(.34,.38,.44),ground:c(.27,.27,.28),fill:2.10,environment:1.45,
  zenith:c(.205,.218,.235),middle:c(.320,.330,.340),rim:c(.470,.460,.440),glow:c(.24,.215,.17),ember:c(.12,.09,.06),
  cloudLit:c(.64,.63,.60),cloudShade:c(.205,.215,.235),sunDisk:c(0,0,0),cloudShape:[.55,.92,.70],
  earth:c(.150,.152,.158),woods:c(.046,.052,.060),
  fogColor:c(.310,.320,.335),fogGlow:c(.39,.37,.33),fogShape:[.0074,.10,1,.0017],fogPhase:[.50,.35,3],
  shaft:c(0,0,0),ridgeSun:c(.50,.50,.50),ridgeSky:c(.170,.180,.200),
  exposure:1.38,saturation:.92,contrast:1.24,vignette:.38,bloom:.10,
  shadowsTint:c(-.003,.000,.009),lightsTint:c(.008,.003,-.005),aoTint:c(.43,.45,.50),outline:c(.80,.82,.88),
};
// The same snow an hour on, when the office has caught: the light goes out of the
// west and comes up red in the north.
export const redSnow={
  ...firstSnow,halo:1.2,pool:1.25,
  sun:c(.56,.66,.86),strength:2.0,skySun:polar(-82,2),shadow:.68,
  sky:c(.17,.22,.33),ground:c(.15,.15,.18),fill:1.55,environment:1.2,
  zenith:c(.022,.028,.046),middle:c(.046,.050,.072),rim:c(.120,.092,.092),glow:c(.62,.20,.065),ember:c(.85,.24,.06),
  cloudLit:c(.42,.19,.12),cloudShade:c(.040,.042,.058),cloudShape:[.40,.95,.66],
  earth:c(.040,.041,.050),woods:c(.022,.027,.036),
  fogColor:c(.052,.055,.074),fogGlow:c(.25,.115,.060),fogShape:[.0078,.12,1,.0014],fogPhase:[.62,.6,3],
  ridgeSun:c(.34,.17,.11),ridgeSky:c(.062,.070,.098),
  exposure:1.70,bloom:.14,lightsTint:c(.012,.004,-.008),outline:c(.96,.96,1.04),
};
// What the fire and the two last mornings share: the hour after the sun, and a level sun.
const afterglow={
  ...daylight,halo:1.0,pool:1.15,sun:c(.52,.68,1),strength:2.1,direction:polar(152,36),skySun:polar(196,3),shadow:.86,
  sunDisk:c(0,0,0),shaft:c(.03,.04,.07),contrast:1.20,vignette:.40,bloom:.15,
};
const level={
  ...daylight,halo:.6,pool:.5,shaft:c(.26,.16,.08),sunDisk:c(30,16,7),
  ridgeSun:c(2.2,1.25,.62),ridgeSky:c(.22,.26,.36),
  vignette:.38,bloom:.09,aoTint:c(.44,.44,.50),outline:c(.70,.64,.60),
};
// The office burning at night. The key light is the fire itself, low from the
// north; the sky has its colour and gives it back.
export const bigFire={
  ...afterglow,halo:1.5,pool:1.5,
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
  ...level,halo:.9,pool:.9,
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
  ...level,halo:.4,pool:.45,
  sun:c(1.0,.88,.72),strength:5.4,direction:polar(-38,24),skySun:polar(-34,9),shadow:.80,
  sky:c(.50,.58,.68),ground:c(.24,.24,.24),fill:1.5,environment:1.2,
  zenith:c(.20,.29,.40),middle:c(.42,.50,.57),rim:c(.78,.77,.72),glow:c(1.1,.88,.58),ember:c(1.0,.72,.42),
  cloudLit:c(.92,.88,.82),cloudShade:c(.34,.39,.45),cloudShape:[.34,.62,.92],
  earth:c(.20,.22,.23),woods:c(.085,.100,.105),
  fogColor:c(.40,.45,.49),fogGlow:c(.72,.62,.46),fogShape:[.0056,.13,.6,.0020],fogPhase:[.66,.6,3],
  exposure:1.42,saturation:.88,contrast:1.10,shadowsTint:c(-.004,.002,.012),lightsTint:c(.008,.004,-.006),
};
