// Who walks. One of the four sets out alone; the others are met on the way as people.
const G=globalThis;
export const heroes=['archer','mage','knight','occultist'];
export const START_LEVEL=4;
// Arts already learned at the outset, in order; what is left of the points goes into the body.
const trained={
  archer:['A14','A02','A05','A04','A02','A05'],
  mage:['M06','M02','M04','M06','M02','M04'],
  knight:['S01','S03','S05','S10','S01','S05'],
  occultist:['O02','O03','O04','O02','O06','O04']
},carries={
  archer:['A01','A02','A05','A04'],
  mage:['M01','M06','M02','M04'],
  knight:['S00','S01','S05','S10'],
  occultist:['O01','O02','O04','O06']
};
let chosen='archer';
export const hero=()=>chosen;
export function choose(cls){if(heroes.includes(cls))chosen=cls;return chosen;}

/** A new road: everyone's growth is kept in the profile, only one of them is on it. */
export function setOut(settings,stage){
  const {fresh,core:C}=G.HONRO_TOOLS,profile=fresh();
  profile.settings=settings;
  profile.recruited=[chosen];profile.party=[chosen];
  for(const cls of heroes){
    const h=profile.heroes[cls];
    h.xp=C.xpAtLevel(START_LEVEL);
    for(const id of trained[cls])C.train(h,id);
    h.statTraining=Math.min(3,C.pointsLeft(h,cls));
    profile.loadouts[cls]=[...carries[cls]];
  }
  for(let id=1;id<stage;id++)profile.cleared[id]={visits:1,rounds:1};
  profile.lastStage=stage;
  return profile;
}
