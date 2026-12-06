// Display colors for the background, separate from the hemisphere light's sky color.
const backdrop=(zenith,horizon,ridgeTint,warmth,stars=0,moon=false)=>
  ({zenith,horizon,ridgeTint,warmth,stars,moon});

// Lighting keys decorate the existing story clock. Stage times and rounds live in HONRO_TIMELINE.
export const afternoon={
  sun:0xfff0da, strength:2.18, direction:[-.79,1.02,.10],
  sky:0xdce7f0, ground:0x94a2a1, fill:1.64, exposure:.99,
  fog:0x687679, near:23, far:86, shadow:.81,
  backdrop:backdrop(0x647d92,0xb8c0be,0x5c7074,.18),
};

const noon={
  ...afternoon,sun:0xfff6e6,strength:2.46,direction:[-.58,1.48,.12],
  sky:0xe3edf3,ground:0x9ba79e,fill:1.67,exposure:1.02,
  fog:0x758488,near:26,far:103,shadow:.81,
  backdrop:backdrop(0x6d8da5,0xc6d0cb,0x647a78,.10),
};

const lateAfternoon={
  ...afternoon,sun:0xffe2c5,strength:2.08,direction:[-.89,.75,.11],
  sky:0xcfdeed,ground:0x8a9da1,fill:1.56,
  fog:0x67757e,near:22,far:80,shadow:.78,
  backdrop:backdrop(0x64768e,0xc5bfb8,0x606b76,.29),
};

const sunset={
  ...afternoon,sun:0xffc799,strength:1.79,direction:[-.99,.50,.10],
  sky:0xc3ccdf,ground:0x82919a,fill:1.49,exposure:.98,
  fog:0x6d697d,near:19,far:74,shadow:.76,
  backdrop:backdrop(0x526179,0xb69d9b,0x48516c,.60,.02),
};

const night={
  ...afternoon,sun:0xbccfef,strength:.78,direction:[-.52,.91,.15],
  sky:0xaabed6,ground:0x939da9,fill:1.34,exposure:.98,
  fog:0x405068,near:18,far:72,shadow:.49,
  backdrop:backdrop(0x152037,0x384758,0x232f44,.012,1,true),
};

// 18:30: the sun has set, with twilight to read the road and bodies.
export const yeonmokNight={
  sun:0xc4cfdf,strength:1.08,direction:[-.57,.42,-.50],
  sky:0xb5bfd1,ground:0x7d8787,fill:1.35,exposure:.98,
  fog:0x4c5966,near:14,far:62,shadow:.62,practical:.76,
  backdrop:{zenith:0x30394c,horizon:0x786874,ridgeTint:0x45505b,ridgeShade:0x2b3844,
    ridgeMist:0x53606b,accent:0xa8a1b0,stars:.04,warmth:.17,moon:false},
};
const funeralEvening={...yeonmokNight,strength:.91,fill:1.25,practical:.93,
  fog:0x3e4d5c,backdrop:{...yeonmokNight.backdrop,zenith:0x202d40,horizon:0x536073,
    ridgeTint:0x344653,ridgeShade:0x25333f,ridgeMist:0x435767,warmth:.04,stars:.15}};

const dawn={
  ...afternoon,sun:0xe5e3e4,strength:1.22,direction:[.85,.72,.23],
  sky:0xcbdcf0,ground:0x93a7b1,fill:1.49,exposure:.98,
  fog:0x77868f,near:16,far:67,shadow:.53,
  backdrop:backdrop(0x52627e,0xb4aab4,0x505e76,.48,.14),
};

const fixed={
  cave:{
    ...night,sun:0xe6bd96,strength:.58,direction:[-.40,.71,.24],
    sky:0xb3c1d7,ground:0x909097,fill:1.28,exposure:.94,
    fog:0x4a505b,near:14,far:58,shadow:0,
    backdrop:{closed:true},
  },
  coast:{
    ...dawn,sun:0xd5e0e4,strength:1.49,sky:0xc3d3df,ground:0x8e9fa5,
    fog:0x667b87,near:13,far:62,
    backdrop:backdrop(0x5d768d,0xa8b8bd,0x5e7483,.13),
  },
  uncanny:{
    ...night,sun:0xc7c5f0,strength:1.21,sky:0xb8c2e3,ground:0x9b91b1,fill:1.27,
    fog:0x65617d,near:16,far:65,shadow:.57,
    backdrop:backdrop(0x29253e,0x58546b,0x37344c,.018,.28,true),
  },
  palace:{
    ...lateAfternoon,sun:0xffe4cb,ground:0xa59592,fog:0x77757b,near:25,far:90,
    backdrop:backdrop(0x697689,0xc7b8af,0x636978,.27),
  },
  temple:{
    ...sunset,sun:0xf1c8b9,sky:0xc2bbd9,ground:0x9891a7,
    fog:0x746879,near:16,far:67,
    backdrop:backdrop(0x565971,0xb39eac,0x55526c,.49,.02),
  },
};

const emberDawn={...dawn,sun:0xf0c6ac,sky:0xc1cee7,fog:0x827584,
  backdrop:backdrop(0x514b69,0xb297a2,0x53506b,.55,.14)};
const previews={noon,afternoon,sunset,night,dawn,...fixed,'ember-dawn':emberDawn};
const keys=[
  [0,night],[270,night],[330,dawn],[525,noon],[720,noon],[930,afternoon],
  [1020,lateAfternoon],[1080,sunset],[1200,night],[1440,night],
];

// The reference keys keep their story times. Art-Q changes their visual separation.
const directionByLook=new Map([
  [noon,{strength:2.52,fill:1.53,sky:0xe2edef,ground:0x99aaa0,near:20,far:82,fog:0x748782}],
  [afternoon,{strength:2.46,fill:1.48,sky:0xd6e5ed,ground:0x899b90,near:18,far:72,fog:0x697e7b,shadow:.84}],
  [lateAfternoon,{strength:2.22,fill:1.50,sky:0xc5d7e9,ground:0x85968d,near:16,far:68,fog:0x717b7b}],
  [sunset,{sun:0xffca94,strength:2.04,fill:1.50,direction:[-.96,.47,.21],sky:0xbbcce9,
    ground:0x86939a,exposure:1.025,near:15,far:65,fog:0x737684,practical:.50}],
  [night,{sun:0xc9e3fc,strength:1.06,direction:[-.47,.78,.40],sky:0xb1c6e4,ground:0x697d90,fill:1.33,
    exposure:1.105,near:15,far:62,fog:0x465c70,shadow:.57,practical:1}],
  [dawn,{near:13,far:59,fog:0x767f8b,practical:.23}],
  [emberDawn,{near:13,far:59,practical:.23}],
  [fixed.cave,{near:13,far:56,practical:.88}],
]);
// Yeonmok's color relationships follow its story clock. Named place presets
// keep their existing light values and use their own painted backdrop.
const paint=(zenith,horizon,ridgeTint,ridgeShade,ridgeMist,accent,warmth,stars=0,moon=false)=>
  ({zenith,horizon,ridgeTint,ridgeShade,ridgeMist,accent,warmth,stars,moon});
const narrativeLooks=new Map([
  [dawn,{sun:0xdfc4b3,sky:0xbdcad9,fog:0x687477,
    backdrop:paint(0x394552,0x706d72,0x465354,0x35434a,0x687477,0xa68b78,.48,.14)}],
  [noon,{sun:0xe4e0cd,sky:0xd7e0df,fog:0x74827f,
    backdrop:paint(0x52636d,0x8c9590,0x4d5a51,0x354743,0x74827f,0xb4b5a0,.08)}],
  [afternoon,{sun:0xe7d2b9,sky:0xd0dce2,fog:0x767c78,
    backdrop:paint(0x525e67,0x8c8079,0x4c584f,0x384649,0x767c78,0xbea287,.24)}],
  [lateAfternoon,{sun:0xe5beaa,sky:0xc0c9d8,fog:0x776e74,
    backdrop:paint(0x484957,0x796970,0x514b4c,0x393d49,0x756a71,0xc18565,.43)}],
  [sunset,{sun:0xe5a98e,sky:0xbcc3d8,fog:0x6a5962,
    backdrop:paint(0x302c3d,0x554753,0x58434a,0x353342,0x645159,0xb4664d,.82,.02)}],
  [night,{sun:0xb4cfcd,sky:0xa9bfcf,fog:0x435954,
    backdrop:paint(0x131d2b,0x344653,0x2c3d43,0x1b2837,0x456260,0x9cb7b8,.023,1,true)}],
]);
const artQLooks=new WeakMap(), baseLooks=new WeakMap();
function lookKey(style, artQ){
  const story=narrativeLooks.get(style);
  if(!artQ&&!story)return style;
  const cache=artQ?artQLooks:baseLooks;
  let key=cache.get(style);
  if(!key){
    key={...style,...(artQ?{practical:0,...directionByLook.get(style)}:null),...story};
    cache.set(style,key);
  }
  return key;
}

export function readWorldLook(clock, scene, battle, preview, artQ=false) {
  const preset=Object.hasOwn(previews,preview)?previews[preview]:null;
  const entry=clock?.entry(battle);
  const profile=entry?.profile??'default';
  // A preview can recolor the lights in a cave, but cannot make it open-air.
  if(preset)return {left:lookKey(preset,artQ),right:lookKey(preset,artQ),mix:0,
    profile:preview,minutes:null,indoors:profile==='cave'};
  const region=Object.hasOwn(fixed,profile)?fixed[profile]:null;
  if(entry?.clock===false||region){
    const look=region??fixed.cave;
    return {left:lookKey(look,artQ),right:lookKey(look,artQ),mix:0,profile,minutes:null};
  }
  const minutes=entry?(scene.reducedMotion.matches?clock.targetMinutes(entry,battle.round):clock.minutes(scene,battle)):930;
  if(profile==='yeonmok-night')return {left:yeonmokNight,right:yeonmokNight,mix:0,profile,minutes};
  if(profile==='funeral-evening')return {left:funeralEvening,right:funeralEvening,mix:0,profile,minutes};
  const day=((minutes%1440)+1440)%1440;
  const next=keys.findIndex(([at])=>at>day);
  const [begin,from]=keys[next-1], [end,to]=keys[next];
  return {left:lookKey(profile==='ember-dawn'&&from===dawn?emberDawn:from,artQ),
    right:lookKey(profile==='ember-dawn'&&to===dawn?emberDawn:to,artQ),mix:(day-begin)/(end-begin),profile,minutes};
}
