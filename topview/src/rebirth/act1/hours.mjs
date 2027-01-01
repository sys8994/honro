import {polar,summit,evening,daylight,moonlight,dawn,morning} from '../look.mjs';

// The two days and nights of Act 1 after the pass. Each field names the sky at
// the hours its story clock runs through, so the light moves while the player
// fights, and `rest` is the hour of the camp before it.
const c=(r,g,b)=>[r,g,b];

// 02 · The far bank before sunrise. Mist fills the valley up to the foot of the ridge.
const violet={...evening,sun:c(.78,.75,.9),strength:4.4,direction:polar(-28,25),skySun:polar(-22,.6),
  sky:c(.2,.27,.42),ground:c(.15,.17,.19),fill:3.4,environment:2.8,
  zenith:c(.009,.02,.05),middle:c(.036,.042,.076),rim:c(.15,.082,.076),glow:c(.46,.18,.095),ember:c(.95,.28,.1),
  cloudLit:c(.22,.105,.095),cloudShade:c(.024,.027,.046),starlight:.30,moonlight:.22,
  fogColor:c(.046,.056,.084),fogGlow:c(.19,.115,.1),fogShape:[.012,.15,0,.0019],fogPhase:[.64,.60,7],
  farWood:[30,70,.34,.10],hollow:[6.2,3.4,.060,2.6],shaft:c(.085,.062,.062),
  ridgeSun:c(.6,.34,.32),ridgeSky:c(.12,.14,.21),ridgeHaze:[.00034,.70,.84,0],exposure:1.64,outline:c(1.3,1.7,2.0)};
const sunrise={...dawn,sun:c(1,.60,.36),strength:6.8,direction:polar(-24,15),skySun:polar(-22,4.6),
  sky:c(.28,.34,.48),ground:c(.22,.20,.19),fill:2.7,environment:2.6,
  zenith:c(.026,.045,.11),middle:c(.105,.105,.155),rim:c(.42,.22,.15),glow:c(.86,.37,.15),ember:c(1.6,.50,.12),
  cloudLit:c(1.15,.5,.3),cloudShade:c(.08,.07,.1),sunDisk:c(26,12,5),
  fogColor:c(.1,.098,.122),fogGlow:c(.55,.29,.155),fogShape:[.0095,.14,0,.0015],fogPhase:[.70,.74,6],
  farWood:[30,72,.12,.02],hollow:[5.0,3.2,.050,2.6],shaft:c(.19,.105,.058),
  ridgeSun:c(2.2,1.05,.55),ridgeSky:c(.2,.21,.29),ridgeHaze:[.00032,.71,.80,0],exposure:1.36,outline:c(.8,.72,.66)};
const goldMist={...daylight,sun:c(1,.80,.55),strength:7.4,direction:polar(-30,25),skySun:polar(-26,14),
  sky:c(.34,.43,.54),ground:c(.24,.22,.165),fill:2.35,environment:2.4,
  zenith:c(.034,.066,.125),middle:c(.115,.15,.19),rim:c(.38,.31,.235),glow:c(.66,.42,.23),ember:c(.84,.44,.2),
  cloudLit:c(1.05,.78,.56),cloudShade:c(.1,.11,.13),
  fogColor:c(.125,.142,.155),fogGlow:c(.5,.36,.22),fogShape:[.0072,.13,0,.0011],fogPhase:[.68,.60,6],
  hollow:[3.0,2.8,.024,2.4],shaft:c(.18,.135,.08),ridgeSun:c(2.2,1.55,1),ridgeSky:c(.22,.27,.34),ridgeHaze:[.00030,.72,.74,0],
  exposure:1.1,contrast:1.2,outline:c(.68,.70,.66)};

// 03 · The ferry in the last of the day, then the glow on the water.
const lowGold={...daylight,sun:c(1,.72,.44),strength:7.4,direction:polar(-161,24),skySun:polar(-160,13),
  sky:c(.34,.39,.5),ground:c(.26,.21,.15),fill:2.05,environment:2.4,
  zenith:c(.032,.056,.11),middle:c(.125,.135,.17),rim:c(.42,.28,.19),glow:c(.72,.38,.17),ember:c(1.1,.42,.14),
  cloudLit:c(1.15,.66,.4),cloudShade:c(.09,.082,.1),
  fogColor:c(.132,.125,.134),fogGlow:c(.48,.29,.155),fogShape:[.0047,.13,0,.0008],fogPhase:[.70,.66,5],
  shaft:c(.18,.11,.055),ridgeSun:c(2.4,1.4,.75),ridgeSky:c(.22,.24,.31),exposure:1.1,contrast:1.22,saturation:1.10,outline:c(.62,.56,.50)};
const redWater={...dawn,sun:c(1,.55,.30),strength:7.4,direction:polar(-159,15),skySun:polar(-160,4.4),
  sky:c(.3,.31,.46),ground:c(.27,.20,.16),fill:2.2,environment:2.5,
  zenith:c(.024,.038,.098),middle:c(.098,.084,.14),rim:c(.36,.185,.155),glow:c(1.05,.43,.17),ember:c(1.7,.44,.09),
  cloudLit:c(1.05,.4,.25),cloudShade:c(.07,.056,.09),sunDisk:c(30,12,4),starlight:.08,
  fogColor:c(.105,.088,.118),fogGlow:c(.5,.235,.12),fogShape:[.0078,.13,0,.0012],fogPhase:[.72,.70,5],
  farWood:[28,64,.20,.02],shaft:c(.19,.09,.045),ridgeSun:c(1.9,.85,.45),ridgeSky:c(.17,.165,.25),exposure:1.32,outline:c(.72,.58,.50)};
const afterglow={...evening,sun:c(.74,.70,.92),strength:4.6,direction:polar(-150,27),skySun:polar(-160,.8),
  fill:3.7,environment:2.8,rim:c(.2,.115,.105),glow:c(.42,.16,.08),ember:c(1.0,.27,.07),
  fogColor:c(.052,.056,.084),fogGlow:c(.24,.14,.11),fogShape:[.012,.14,0,.0017],farWood:[26,60,.42,.14],exposure:1.72};

// 04 · Before the north gate at cock-crow: frost, smoke of fires burnt low, then a pale sun.
const watchNight={...summit,strength:5.0,fill:2.6,environment:2.1,direction:polar(-70,36),fogShape:[.017,.16,0,.0021],farWood:[20,56,.72,.34],hollow:[-6,1,0,1]};
const frost={...evening,sun:c(.60,.76,1),strength:5.0,direction:polar(-34,27),skySun:polar(-20,.8),
  sky:c(.2,.31,.5),ground:c(.14,.18,.22),fill:3.1,environment:2.6,
  zenith:c(.01,.018,.044),middle:c(.026,.038,.066),rim:c(.14,.13,.15),glow:c(.44,.25,.15),ember:c(.92,.35,.15),
  cloudLit:c(.21,.165,.18),cloudShade:c(.022,.03,.054),starlight:.30,
  fogColor:c(.038,.056,.088),fogGlow:c(.2,.155,.14),fogShape:[.0098,.16,0,.0016],fogPhase:[.62,.50,8],
  farWood:[26,62,.34,.14],shaft:c(.10,.12,.15),ridgeSun:c(.48,.35,.34),ridgeSky:c(.11,.155,.24),
  shadowsTint:c(-.006,.001,.013),lightsTint:c(.008,.004,-.004),saturation:1.10,exposure:1.72,outline:c(1.2,1.6,1.9)};
const paleSun={...sunrise,sun:c(1,.72,.50),strength:6.4,direction:polar(-32,18),fill:2.7,
  sky:c(.3,.38,.5),rim:c(.36,.265,.215),fogColor:c(.11,.12,.14),fogGlow:c(.48,.32,.21),fogShape:[.01,.15,0,.0015],hollow:[-6,1,0,1],saturation:1.06,exposure:1.28};
const villageMorning={...goldMist,direction:polar(-38,28),hollow:[-6,1,0,1],fogShape:[.007,.14,0,.0011]};

// 05 · Sun in the spray: clear morning, cold shade under the rock, mist still lying on the water.
const spray={...morning,sun:c(1,.89,.72),strength:7.3,direction:polar(24,27),skySun:polar(22,20),
  sky:c(.32,.44,.58),ground:c(.19,.22,.19),fill:1.95,environment:2.0,
  zenith:c(.03,.066,.13),middle:c(.1,.158,.22),rim:c(.33,.36,.365),glow:c(.62,.52,.36),ember:c(.72,.5,.3),
  cloudLit:c(1,.86,.7),cloudShade:c(.09,.112,.14),
  fogColor:c(.088,.128,.152),fogGlow:c(.46,.4,.285),fogShape:[.005,.13,0,.0008],fogPhase:[.68,.52,6],
  hollow:[1.5,1.9,.022,2.4],shaft:c(.19,.17,.12),ridgeSun:c(2,1.6,1.1),ridgeSky:c(.2,.27,.36),ridgeHaze:[.00029,.72,.70,0],
  shadowsTint:c(-.008,.003,.014),lightsTint:c(.006,.003,-.006),saturation:1.10,contrast:1.21,exposure:1.02,outline:c(.64,.72,.74)};
const sprayHigh={...spray,sun:c(1,.93,.80),strength:7.7,direction:polar(40,44),skySun:polar(40,40),fill:1.85,
  sky:c(.34,.46,.58),fogColor:c(.092,.13,.15),fogGlow:c(.4,.38,.3),fogShape:[.0036,.12,0,.0006],hollow:[.9,1.6,.012,2.4],shaft:c(.15,.145,.11),exposure:0.97};

// 06 · Noon over the gorge: the widest sky of the act, and a weight in it. The sun is hard and high; the shade under
// the rock keeps its own dark, and the cloud has a belly.
const highDay={...daylight,sun:c(1,.89,.72),strength:9.6,direction:polar(-52,50),skySun:polar(-52,50),
  sky:c(.34,.46,.58),ground:c(.25,.22,.17),fill:1.8,environment:1.9,
  zenith:c(.026,.054,.100),middle:c(.088,.132,.176),rim:c(.27,.31,.32),glow:c(.62,.56,.43),ember:c(.74,.60,.42),
  cloudLit:c(.92,.84,.72),cloudShade:c(.070,.088,.112),
  cloudShape:[.57,.96,.30],fogColor:c(.115,.170,.205),fogGlow:c(.36,.34,.28),fogShape:[.0032,.06,-20,.00050],fogPhase:[.58,.26,8],
  hollow:[-34,9,.018,6],shaft:c(.15,.145,.11),ridgeSun:c(1.9,1.65,1.3),ridgeSky:c(.22,.30,.38),ridgeHaze:[.00026,.72,.62,0],
  exposure:.94,contrast:1.22,saturation:1.10,vignette:.33};
const windDay={...highDay,sun:c(1,.86,.66),direction:polar(-112,50),skySun:polar(-112,50),cloudShape:[.62,.92,.44],rim:c(.29,.30,.285),exposure:.98};

// 07 · A hill village in the last sun, hearth smoke over the terraces.
const terraceGold={...lowGold,direction:polar(163,25),skySun:polar(166,14),strength:7.3,fogShape:[.0042,.11,0,.0007],hollow:[-6,1,0,1],middle:c(.1,.1,.128),rim:c(.36,.23,.15),cloudLit:c(.98,.54,.32),exposure:1.05};
const terraceRed={...redWater,direction:polar(166,16),skySun:polar(169,5),hollow:[-6,1,0,1]};
const hearths={...afterglow,direction:polar(172,28),hollow:[-6,1,0,1]};

// 08 · The road back with nobody under the bier.
const blueHour={...evening,sun:c(.56,.70,1),strength:4.6,direction:polar(158,24),skySun:polar(160,.4),
  sky:c(.22,.34,.56),ground:c(.14,.17,.21),fill:3.7,environment:2.7,
  zenith:c(.014,.036,.104),middle:c(.058,.100,.186),rim:c(.215,.190,.250),glow:c(.36,.18,.14),ember:c(.58,.18,.08),
  cloudLit:c(.28,.24,.32),cloudShade:c(.050,.066,.112),starlight:.62,
  fogColor:c(.060,.092,.150),fogGlow:c(.24,.23,.30),fogShape:[.015,.15,0,.0021],farWood:[24,58,.60,.26],
  ridgeSun:c(.78,.60,.72),ridgeSky:c(.18,.23,.36),shaft:c(.095,.115,.165),lightsTint:c(.007,.002,-.003),exposure:1.82,outline:c(1.5,2.1,2.5)};
const roadNight={...moonlight,sun:c(.50,.68,1),strength:4.9,direction:polar(16,19),fill:3.5,environment:2.4,starlight:1,
  zenith:c(.009,.024,.070),middle:c(.030,.066,.120),rim:c(.090,.136,.205),glow:c(.12,.11,.13),ember:c(.14,.08,.07),
  fogColor:c(.034,.062,.100),fogGlow:c(.17,.22,.30),fogShape:[.018,.16,0,.0024],farWood:[20,54,.78,.36],exposure:1.86};
const roadMoon={...roadNight,sun:c(.58,.74,1),strength:6.0,direction:polar(27,27),moonlight:1,starlight:.9,fogGlow:c(.20,.26,.36)};

// 09 · Not a leaf moves. The moon stands over the wall and the shadows keep their places.
const windless={...moonlight,sun:c(.62,.78,1),strength:6.8,direction:polar(-112,47),fill:2.9,environment:2.1,
  sky:c(.20,.33,.55),ground:c(.11,.15,.18),zenith:c(.007,.020,.066),middle:c(.022,.052,.110),rim:c(.070,.118,.196),glow:c(.06,.07,.10),ember:c(.05,.05,.06),
  cloudShape:[.20,.50,.12],starlight:1.35,moonlight:1,fogColor:c(.024,.046,.082),fogGlow:c(.14,.20,.29),fogShape:[.008,.18,0,.0009],fogPhase:[.60,.60,8],
  farWood:[18,52,.86,.44],shaft:c(.070,.100,.150),saturation:1.02,contrast:1.24,exposure:1.80,outline:c(1.8,2.4,2.9)};

// 10 · The same yard from within, until day comes over the outer gate.
const vigil={...windless,sun:c(.56,.72,1),strength:5.9,direction:polar(-66,36),fill:2.7,environment:2.0,starlight:1.1,
  cloudShape:[.30,.62,.12],fogColor:c(.026,.044,.074),fogGlow:c(.13,.18,.27),fogShape:[.011,.17,0,.0013]};
const vigilDawn={...vigil,sun:c(1,.80,.68),strength:3.6,direction:polar(16,13),skySun:polar(16,1),moonlight:0,starlight:.22,
  sky:c(.34,.42,.58),ground:c(.17,.17,.18),fill:3.5,environment:2.4,zenith:c(.045,.080,.165),middle:c(.135,.175,.270),rim:c(.40,.345,.36),glow:c(.42,.25,.18),ember:c(.52,.21,.10),
  fogColor:c(.105,.125,.165),fogGlow:c(.34,.28,.28),fogShape:[.012,.16,0,.0014],saturation:.98,contrast:1.16,exposure:1.66};

// 허공터 · One ridge above the clouds at six hours. Each is a finished picture of its own.
const ridge={hollow:[-6,1,0,1]};
const ridgeDawn={...violet,...ridge,sun:c(.95,.68,.62),strength:4.9,fogShape:[.0082,.14,0,.0014],rim:c(.23,.115,.095),glow:c(.62,.24,.11),exposure:1.66};
const ridgeMorning={...goldMist,...ridge,direction:polar(-34,29),fogShape:[.0055,.13,0,.0009]};
const ridgeNoon={...highDay,...ridge,direction:polar(-62,56),skySun:polar(-62,56),cloudShape:[.48,.86,.28],exposure:.99};
const ridgeDay={...daylight,sun:c(1,.79,.56),direction:polar(-54,31),skySun:polar(-54,31),
  rim:c(.72,.57,.43),cloudLit:c(1.8,1.42,1.19),fogColor:c(.30,.36,.42),fogShape:[.0048,.135,0,.00078],
  sky:c(.48,.60,.74),earth:c(.115,.083,.056),strength:7,contrast:1.19,exposure:1.14};
const ridgeDusk={...redWater,...ridge,direction:polar(-152,16),skySun:polar(-154,5)};
const ridgeNight={...roadMoon,...ridge,direction:polar(-72,38),moonAt:polar(-72,24),fogShape:[.0105,.16,0,.0015],strength:5.6,fill:2.9,exposure:1.5};

const day=1440;
export const hours={
  'practice':{clock:[[320,ridgeDawn],[480,ridgeMorning],[740,ridgeNoon],[970,ridgeDay],[1092,ridgeDusk],[1330,ridgeNight]],weathered:true},
  'act1-02':{rest:{...summit,strength:5.4,fill:1.8,fogShape:[.018,.146,0,.0023],farWood:[24,56,.80,.36],hollow:[2.5,3,.034,2.5]},
    clock:[[310,violet],[352,sunrise],[400,goldMist]]},
  'act1-03':{clock:[[1000,lowGold],[1078,redWater],[1130,afterglow]]},
  'act1-04':{rest:watchNight,clock:[[320,frost],[368,paleSun],[420,villageMorning]]},
  'act1-05':{clock:[[510,spray],[630,sprayHigh]]},
  'act1-06':{clock:[[660,highDay],[810,windDay]],wind:1.9},
  'act1-07':{clock:[[990,terraceGold],[1062,terraceRed],[1110,hearths]],wind:.7},
  'act1-08':{clock:[[1180,blueHour],[1214,roadNight],[1260,roadMoon]],wind:.8},
  'act1-09':{clock:[[1290,windless]],wind:0},
  'act1-10':{clock:[[1380,vigil],[day+267,vigil],[day+345,vigilDawn]],wind:1},
};
