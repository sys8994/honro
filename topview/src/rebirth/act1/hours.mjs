import {polar,summit,evening,daylight,moonlight,dawn,morning} from '../look.mjs';

// The two days and nights of Act 1 after the pass. Each field names the sky at
// the hours its story clock runs through, so the light moves while the player
// fights, and `rest` is the hour of the camp before it.
const c=(r,g,b)=>[r,g,b];

// 02 · The far bank before sunrise. Mist fills the valley up to the foot of the ridge.
const violet={...evening,sun:c(.86,.74,.88),strength:4.4,direction:polar(-28,25),skySun:polar(-22,.6),
  sky:c(.25,.34,.54),ground:c(.15,.17,.19),fill:3.7,environment:2.8,
  zenith:c(.014,.034,.098),middle:c(.090,.105,.190),rim:c(.36,.24,.25),glow:c(.66,.32,.20),ember:c(.95,.30,.12),
  cloudLit:c(.52,.31,.33),cloudShade:c(.070,.076,.128),starlight:.30,moonlight:.22,
  fogColor:c(.092,.112,.166),fogGlow:c(.46,.31,.29),fogShape:[.012,.15,0,.0019],fogPhase:[.64,.60,7],
  farWood:[30,70,.34,.10],hollow:[6.2,3.4,.060,2.6],shaft:c(.15,.115,.12),
  ridgeSun:c(1.10,.66,.66),ridgeSky:c(.24,.27,.40),ridgeHaze:[.00034,.70,.84,0],exposure:1.80,outline:c(1.3,1.7,2.0)};
const sunrise={...dawn,sun:c(1,.60,.36),strength:6.8,direction:polar(-24,15),skySun:polar(-22,4.6),
  sky:c(.34,.42,.62),ground:c(.22,.20,.19),fill:2.7,environment:2.6,
  zenith:c(.042,.085,.215),middle:c(.215,.225,.330),rim:c(.66,.42,.33),glow:c(1.10,.52,.23),ember:c(1.6,.50,.12),
  cloudLit:c(1.70,.86,.60),cloudShade:c(.185,.170,.250),sunDisk:c(26,12,5),
  fogColor:c(.215,.215,.275),fogGlow:c(.95,.55,.32),fogShape:[.0095,.14,0,.0015],fogPhase:[.70,.74,6],
  farWood:[30,72,.12,.02],hollow:[5.0,3.2,.050,2.6],shaft:c(.33,.19,.11),
  ridgeSun:c(4.0,2.1,1.2),ridgeSky:c(.38,.42,.58),ridgeHaze:[.00032,.71,.80,0],exposure:1.42,outline:c(.8,.72,.66)};
const goldMist={...daylight,sun:c(1,.80,.55),strength:7.4,direction:polar(-30,25),skySun:polar(-26,14),
  sky:c(.42,.56,.72),ground:c(.27,.26,.20),fill:2.5,environment:2.4,
  zenith:c(.064,.160,.330),middle:c(.25,.37,.50),rim:c(.70,.62,.52),glow:c(1.05,.72,.42),ember:c(1.2,.66,.32),
  cloudLit:c(1.75,1.36,1.06),cloudShade:c(.27,.31,.37),
  fogColor:c(.285,.335,.370),fogGlow:c(.92,.70,.46),fogShape:[.0072,.13,0,.0011],fogPhase:[.68,.60,6],
  hollow:[3.0,2.8,.024,2.4],shaft:c(.32,.24,.15),ridgeSun:c(4.2,3.1,2.1),ridgeSky:c(.42,.52,.68),ridgeHaze:[.00030,.72,.74,0],
  exposure:1.18,contrast:1.17,outline:c(.68,.70,.66)};

// 03 · The ferry in the last of the day, then the glow on the water.
const lowGold={...daylight,sun:c(1,.72,.44),strength:7.4,direction:polar(-161,24),skySun:polar(-160,13),
  sky:c(.42,.50,.68),ground:c(.30,.25,.18),fill:2.25,environment:2.4,
  zenith:c(.060,.130,.290),middle:c(.27,.32,.44),rim:c(.78,.58,.44),glow:c(1.10,.64,.31),ember:c(1.35,.56,.20),
  cloudLit:c(1.85,1.18,.80),cloudShade:c(.26,.25,.32),
  fogColor:c(.315,.315,.350),fogGlow:c(.88,.58,.34),fogShape:[.0056,.13,0,.00095],fogPhase:[.70,.66,5],
  shaft:c(.33,.21,.11),ridgeSun:c(4.6,2.9,1.6),ridgeSky:c(.42,.47,.63),exposure:1.20,contrast:1.18,saturation:1.10,outline:c(.62,.56,.50)};
const redWater={...dawn,sun:c(1,.55,.30),strength:7.4,direction:polar(-159,15),skySun:polar(-160,4.4),
  sky:c(.36,.38,.58),ground:c(.27,.20,.16),fill:2.2,environment:2.5,
  zenith:c(.040,.070,.195),middle:c(.190,.180,.310),rim:c(.56,.34,.32),glow:c(1.05,.43,.17),ember:c(1.7,.44,.09),
  cloudLit:c(1.55,.68,.46),cloudShade:c(.165,.140,.225),sunDisk:c(30,12,4),starlight:.08,
  fogColor:c(.215,.195,.265),fogGlow:c(.88,.46,.25),fogShape:[.0078,.13,0,.0012],fogPhase:[.72,.70,5],
  farWood:[28,64,.20,.02],shaft:c(.32,.16,.08),ridgeSun:c(3.4,1.7,.95),ridgeSky:c(.32,.33,.50),exposure:1.40,outline:c(.72,.58,.50)};
const afterglow={...evening,sun:c(.74,.70,.92),strength:4.6,direction:polar(-150,27),skySun:polar(-160,.8),
  fill:3.7,environment:2.8,rim:c(.33,.21,.20),glow:c(.60,.25,.13),ember:c(1.0,.27,.07),
  fogColor:c(.090,.100,.150),fogGlow:c(.42,.26,.21),fogShape:[.012,.14,0,.0017],farWood:[26,60,.42,.14],exposure:1.78};

// 04 · Before the north gate at cock-crow: frost, smoke of fires burnt low, then a pale sun.
const watchNight={...summit,strength:5.0,fill:2.6,environment:2.1,direction:polar(-70,36),fogShape:[.017,.16,0,.0021],farWood:[20,56,.72,.34],hollow:[-6,1,0,1]};
const frost={...evening,sun:c(.60,.76,1),strength:4.3,direction:polar(-34,27),skySun:polar(-20,.8),
  sky:c(.23,.37,.60),ground:c(.14,.18,.22),fill:3.5,environment:2.6,
  zenith:c(.010,.028,.092),middle:c(.050,.092,.185),rim:c(.245,.245,.295),glow:c(.64,.38,.24),ember:c(.92,.35,.15),
  cloudLit:c(.36,.30,.35),cloudShade:c(.044,.062,.112),starlight:.30,
  fogColor:c(.066,.098,.156),fogGlow:c(.36,.29,.28),fogShape:[.012,.16,0,.0019],fogPhase:[.62,.50,8],
  farWood:[26,62,.34,.14],shaft:c(.10,.12,.15),ridgeSun:c(.86,.66,.66),ridgeSky:c(.20,.28,.44),
  shadowsTint:c(-.006,.001,.013),lightsTint:c(.008,.004,-.004),saturation:1.10,exposure:1.78,outline:c(1.2,1.6,1.9)};
const paleSun={...sunrise,sun:c(1,.72,.50),strength:6.4,direction:polar(-32,18),fill:2.9,
  sky:c(.38,.48,.64),rim:c(.60,.47,.40),fogColor:c(.235,.260,.305),fogGlow:c(.86,.60,.42),fogShape:[.012,.15,0,.0017],hollow:[-6,1,0,1],saturation:1.06,exposure:1.36};
const villageMorning={...goldMist,direction:polar(-38,28),hollow:[-6,1,0,1],fogShape:[.0082,.14,0,.0012]};

// 05 · Sun in the spray: clear morning, cold shade under the rock, mist still lying on the water.
const spray={...morning,sun:c(1,.89,.72),strength:7.3,direction:polar(24,27),skySun:polar(22,20),
  sky:c(.38,.58,.84),ground:c(.20,.27,.26),fill:2.6,environment:2.45,
  zenith:c(.054,.165,.375),middle:c(.22,.40,.59),rim:c(.66,.72,.74),glow:c(1.02,.86,.62),ember:c(1.10,.76,.46),
  cloudLit:c(1.86,1.62,1.36),cloudShade:c(.29,.37,.46),
  fogColor:c(.225,.350,.425),fogGlow:c(.86,.77,.58),fogShape:[.0076,.13,0,.0011],fogPhase:[.68,.52,6],
  hollow:[1.5,1.9,.022,2.4],shaft:c(.35,.31,.23),ridgeSun:c(4.0,3.3,2.4),ridgeSky:c(.39,.54,.75),ridgeHaze:[.00029,.72,.70,0],
  shadowsTint:c(-.008,.003,.014),lightsTint:c(.006,.003,-.006),saturation:1.10,contrast:1.18,exposure:1.14,outline:c(.64,.72,.74)};
const sprayHigh={...spray,sun:c(1,.93,.80),strength:7.7,direction:polar(40,44),skySun:polar(40,40),fill:2.35,
  sky:c(.42,.62,.84),fogColor:c(.245,.385,.455),fogGlow:c(.74,.72,.60),fogShape:[.0052,.12,0,.0008],hollow:[.9,1.6,.012,2.4],shaft:c(.28,.27,.21),exposure:1.06};

// 06 · Noon over the gorge: the widest sky of the act.
const highDay={...daylight,sun:c(1,.92,.78),strength:10.2,direction:polar(-52,50),skySun:polar(-52,50),
  sky:c(.40,.62,.84),ground:c(.30,.28,.21),fill:1.75,environment:1.85,
  zenith:c(.050,.165,.385),middle:c(.23,.42,.60),rim:c(.60,.72,.76),cloudLit:c(2.0,1.92,1.80),cloudShade:c(.34,.42,.50),
  cloudShape:[.40,.80,.34],fogColor:c(.25,.40,.51),fogGlow:c(.62,.66,.62),fogShape:[.0030,.06,-20,.00050],fogPhase:[.58,.26,8],
  hollow:[-34,9,.018,6],ridgeSun:c(3.6,3.3,2.8),ridgeSky:c(.42,.60,.78),ridgeHaze:[.00026,.72,.62,0],exposure:1.0,contrast:1.20,saturation:1.14};
const windDay={...highDay,sun:c(1,.88,.70),direction:polar(-112,50),skySun:polar(-112,50),cloudShape:[.55,.86,.38],rim:c(.66,.70,.68),exposure:1.05};

// 07 · A hill village in the last sun, hearth smoke over the terraces.
const terraceGold={...lowGold,direction:polar(-150,27),skySun:polar(-152,16),strength:7.3,fogShape:[.0058,.11,0,.0010],hollow:[-6,1,0,1]};
const terraceRed={...redWater,direction:polar(-152,17),skySun:polar(-154,5),hollow:[-6,1,0,1]};
const hearths={...afterglow,direction:polar(-146,28),hollow:[-6,1,0,1]};

// 08 · The road back with nobody under the bier.
const blueHour={...evening,sun:c(.56,.70,1),strength:4.6,direction:polar(-142,30),skySun:polar(-158,.4),
  sky:c(.22,.34,.56),ground:c(.14,.17,.21),fill:3.7,environment:2.7,
  zenith:c(.014,.036,.104),middle:c(.058,.100,.186),rim:c(.215,.190,.250),glow:c(.36,.18,.14),ember:c(.58,.18,.08),
  cloudLit:c(.28,.24,.32),cloudShade:c(.050,.066,.112),starlight:.62,
  fogColor:c(.060,.092,.150),fogGlow:c(.24,.23,.30),fogShape:[.015,.15,0,.0021],farWood:[24,58,.60,.26],
  ridgeSun:c(.78,.60,.72),ridgeSky:c(.18,.23,.36),shaft:c(.095,.115,.165),lightsTint:c(.007,.002,-.003),exposure:1.82,outline:c(1.5,2.1,2.5)};
const roadNight={...moonlight,sun:c(.50,.68,1),strength:4.9,direction:polar(-116,38),fill:3.5,environment:2.4,starlight:1,
  zenith:c(.009,.024,.070),middle:c(.030,.066,.120),rim:c(.090,.136,.205),glow:c(.12,.11,.13),ember:c(.14,.08,.07),
  fogColor:c(.034,.062,.100),fogGlow:c(.17,.22,.30),fogShape:[.018,.16,0,.0024],farWood:[20,54,.78,.36],exposure:1.86};
const roadMoon={...roadNight,sun:c(.58,.74,1),strength:6.0,direction:polar(-72,36),moonlight:1,starlight:.9,fogGlow:c(.20,.26,.36)};

// 09 · Not a leaf moves. The moon stands over the wall and the shadows keep their places.
const windless={...moonlight,sun:c(.62,.78,1),strength:6.8,direction:polar(-112,47),fill:2.9,environment:2.1,
  sky:c(.20,.33,.55),ground:c(.11,.15,.18),zenith:c(.007,.020,.066),middle:c(.022,.052,.110),rim:c(.070,.118,.196),glow:c(.06,.07,.10),ember:c(.05,.05,.06),
  cloudShape:[.20,.50,.12],starlight:1.35,moonlight:1,fogColor:c(.024,.046,.082),fogGlow:c(.14,.20,.29),fogShape:[.008,.18,0,.0009],fogPhase:[.60,.60,8],
  farWood:[18,52,.86,.44],shaft:c(.070,.100,.150),saturation:1.02,contrast:1.24,exposure:1.80,outline:c(1.8,2.4,2.9)};

// 10 · The same yard from within, until day comes over the outer gate.
const vigil={...moonlight};
const vigilDawn={...dawn,hollow:[-6,1,0,1]};

const day=1440;
export const hours={
  'act1-02':{rest:{...summit,strength:5.4,fill:1.8,fogShape:[.018,.146,0,.0023],farWood:[24,56,.80,.36],hollow:[2.5,3,.034,2.5]},
    clock:[[310,violet],[352,sunrise],[400,goldMist]]},
  'act1-03':{clock:[[1000,lowGold],[1078,redWater],[1130,afterglow]]},
  'act1-04':{rest:watchNight,clock:[[320,frost],[368,paleSun],[420,villageMorning]]},
  'act1-05':{clock:[[510,spray],[630,sprayHigh]]},
  'act1-06':{clock:[[660,highDay],[810,windDay]],wind:1.9},
  'act1-07':{clock:[[990,terraceGold],[1062,terraceRed],[1110,hearths]],wind:.7},
  'act1-08':{clock:[[1180,blueHour],[1214,roadNight],[1260,roadMoon]],wind:.8},
  'act1-09':{clock:[[1290,windless]],wind:0},
  'act1-10':{clock:[[1380,vigil],[day+267,vigil],[day+345,vigilDawn]],wind:.12},
};
