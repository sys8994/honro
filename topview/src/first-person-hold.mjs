import {casterMarker,staffSkill} from './caster-motion.mjs';
import {isHwigyeomWave} from './hwigyeom-motion.mjs';

// First-person presentation. While a companion aims from the eyes, the hand
// that owns the selected art presents its tool in front of the lens.
// `hand` is [side, up, forward] metres from the shoulder pivot (+side is the
// left hand) in the aimed frame: hand and lens turn together about the
// shoulder with the aimed elevation, so the tool keeps its place on screen
// and stays inside the arm's reach. `narrow` replaces it on a portrait
// screen. A family without `hand` keeps the tool at the art's real release
// point (the planted staff). `point` turns the hand until socket→tip follows
// [side, up, forward].
const right={hand:[-.30,.14,.44],narrow:[-.17,.09,.45]},left={hand:[.30,.14,.44],narrow:[.17,.10,.45]};
const bell={hand:[.36,.07,.50],narrow:[.20,.05,.50]};
const lens=[0,.31,-.02];
const holds={
  damheo:{
    Staff:{socket:'StaffFork'},
    GourdThrow:{socket:'GourdMouth',hand:[-.38,.12,.46],narrow:[-.25,.08,.46]},
    StakeThrow:{socket:'Totem',...right},
  },
  sodan:{
    Spirit:{socket:'SpiritPalm',...right},
    // The bell hangs ~.13 m under the grip: held further out so it stays in
    // the lower-left corner instead of filling it (SODAN-TOOL-1).
    BellRite:{socket:'BellLip',...bell},
    Ward:{socket:'BellLip',...bell},
    Curse:{socket:'Paper',...right},
    Summon:{socket:'SpiritPalm',...right},
  },
  hwigyeom:{
    Blade:{socket:'SwordGrip',hand:[-.29,.10,.40],narrow:[-.18,.0,.42],point:{tip:'SwordTip',along:[.16,.62,.77]}},
  },
};

export function firstPersonHold(model,geometry,skill){
  if(!skill||!holds[model])return null;
  const marker=model==='hwigyeom'?null:casterMarker(model,geometry,skill);
  const family=model==='hwigyeom'?'Blade':model==='damheo'&&staffSkill(skill)?'Staff':marker?.clip;
  const hold=holds[model][family];
  if(!hold)return null;
  return {...hold,family,origin:marker?.origin??null};
}

// The hold and its lens as actor-local [side, up, forward] points, turned
// about the shoulder pivot by the aimed elevation.
export function firstPersonHoldFrame(hold,pivot,elevation,portrait){
  const t=Math.max(-30,Math.min(40,elevation||0))*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const turn=([side,up,forward])=>[pivot[0]+side,pivot[1]+up*c+forward*s,pivot[2]+forward*c-up*s];
  return {at:turn(portrait&&hold.narrow||hold.hand),lens:turn(lens)};
}
