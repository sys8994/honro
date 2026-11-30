// Lighting keys decorate the existing story clock. Stage times and rounds live in HONRO_TIMELINE.
export const afternoon={
  sun:0xfff0da, strength:2.18, direction:[-.79,1.02,.10],
  sky:0xdce7f0, ground:0x94a2a1, fill:1.64, exposure:.99,
  fog:0x687679, near:23, far:86, shadow:.81,
};

const noon={
  ...afternoon,sun:0xfff6e6,strength:2.46,direction:[-.58,1.48,.12],
  sky:0xe3edf3,ground:0x9ba79e,fill:1.67,exposure:1.02,
  fog:0x758488,near:26,far:103,shadow:.81,
};

const lateAfternoon={
  ...afternoon,sun:0xffe2c5,strength:2.08,direction:[-.89,.75,.11],
  sky:0xcfdeed,ground:0x8a9da1,fill:1.56,
  fog:0x67757e,near:22,far:80,shadow:.78,
};

const sunset={
  ...afternoon,sun:0xffc799,strength:1.79,direction:[-.99,.50,.10],
  sky:0xc3ccdf,ground:0x82919a,fill:1.49,exposure:.98,
  fog:0x6d697d,near:19,far:74,shadow:.76,
};

const night={
  ...afternoon,sun:0xbccfef,strength:.78,direction:[-.52,.91,.15],
  sky:0xaabed6,ground:0x939da9,fill:1.34,exposure:.98,
  fog:0x405068,near:18,far:72,shadow:.49,
};

const dawn={
  ...afternoon,sun:0xe5e3e4,strength:1.22,direction:[.85,.72,.23],
  sky:0xcbdcf0,ground:0x93a7b1,fill:1.49,exposure:.98,
  fog:0x77868f,near:16,far:67,shadow:.53,
};

const fixed={
  cave:{
    ...night,sun:0xe6bd96,strength:.58,direction:[-.40,.71,.24],
    sky:0xb3c1d7,ground:0x909097,fill:1.28,exposure:.94,
    fog:0x4a505b,near:14,far:58,shadow:0,
  },
  coast:{
    ...dawn,sun:0xd5e0e4,strength:1.49,sky:0xc3d3df,ground:0x8e9fa5,
    fog:0x667b87,near:13,far:62,
  },
  uncanny:{
    ...night,sun:0xc7c5f0,strength:1.21,sky:0xb8c2e3,ground:0x9b91b1,fill:1.27,
    fog:0x65617d,near:16,far:65,shadow:.57,
  },
  palace:{
    ...lateAfternoon,sun:0xffe4cb,ground:0xa59592,fog:0x77757b,near:25,far:90,
  },
  temple:{
    ...sunset,sun:0xf1c8b9,sky:0xc2bbd9,ground:0x9891a7,
    fog:0x746879,near:16,far:67,
  },
};

const emberDawn={...dawn,sun:0xf0c6ac,sky:0xc1cee7,fog:0x827584};
const previews={noon,afternoon,sunset,night,dawn,...fixed,'ember-dawn':emberDawn};
const keys=[
  [0,night],[270,night],[330,dawn],[525,noon],[720,noon],[930,afternoon],
  [1020,lateAfternoon],[1080,sunset],[1200,night],[1440,night],
];

export function readWorldLook(clock, scene, battle, preview) {
  const preset=Object.hasOwn(previews,preview)?previews[preview]:null;
  if(preset)return {left:preset,right:preset,mix:0,profile:preview,minutes:null};
  const entry=clock?.entry(battle);
  const profile=entry?.profile??'default';
  const region=Object.hasOwn(fixed,profile)?fixed[profile]:null;
  if(entry?.clock===false||region){
    const look=region??fixed.cave;
    return {left:look,right:look,mix:0,profile,minutes:null};
  }
  const minutes=entry?(scene.reducedMotion.matches?clock.targetMinutes(entry,battle.round):clock.minutes(scene,battle)):930;
  const day=((minutes%1440)+1440)%1440;
  const next=keys.findIndex(([at])=>at>day);
  const [begin,from]=keys[next-1], [end,to]=keys[next];
  return {left:profile==='ember-dawn'&&from===dawn?emberDawn:from,
    right:profile==='ember-dawn'&&to===dawn?emberDawn:to,mix:(day-begin)/(end-begin),profile,minutes};
}
