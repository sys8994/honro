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
    // Mouth in hand_r at the authored closed grasp, before the return to the belt.
    GourdThrow:{socket:'GourdMouth',grip:[.008,.080,.022],hand:[-.38,.19,.46],narrow:[-.25,.15,.46]},
    // The stake stands up in the fist so its carved face is seen (DAMHEO-TOOL-1).
    StakeThrow:{socket:'Totem',...right,upright:.55},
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
  // Sword arts (2026-12-14 user direction): as over the shoulder, the
  // blade is drawn across to his left, cocked for a level cut, the hand low
  // and a little left of centre; the charge pulls it further in toward the
  // body (lower left). The blade keeps the draw's own line in the hand.
  // `charged` is the full-charge hold; `along`/`edge` give a blade its own
  // line and edge.
  hwigyeom:{
    Blade:{socket:'SwordGrip',hand:[.02,.16,.40],narrow:[.03,.13,.44],point:{tip:'SwordTip'},
      charged:{hand:[.12,.12,.34],narrow:[.08,.09,.40]}},
    // Sword qi: the blade stands upright in the right hand for the downward
    // cut; the charge draws it back toward the shoulder while it whitens.
    Wave:{socket:'SwordGrip',hand:[-.17,.07,.38],narrow:[-.075,.05,.42],
      point:{tip:'SwordTip',along:[.06,.97,.20],edge:[0,0,1]},
      charged:{hand:[-.20,.11,.31],narrow:[-.065,.08,.36],along:[.03,.95,-.20],edge:[0,.2,1]}},
  },
};

export function firstPersonHold(model,geometry,skill){
  if(!skill||!holds[model])return null;
  const marker=model==='hwigyeom'?null:casterMarker(model,geometry,skill);
  const family=model==='hwigyeom'?isHwigyeomWave(skill)?'Wave':'Blade':model==='damheo'&&staffSkill(skill)?'Staff':marker?.clip;
  const hold=holds[model][family];
  if(!hold)return null;
  return {...hold,family,origin:marker?.origin??null};
}

// The hold and its lens as actor-local [side, up, forward] points, turned
// about the shoulder pivot by the aimed elevation. `charge` (0..1) moves a
// hold with a `charged` pose toward it; a pointed tool gets its turned
// blade line and edge.
// `yaw` (radians) turns the frame from the body's facing to the aimed
// heading, which a drawn stance can hold apart from it.
export function firstPersonHoldFrame(hold,pivot,elevation,portrait,charge=0,yaw=0){
  const t=Math.max(-30,Math.min(40,elevation||0))*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const cy=Math.cos(yaw),sy=Math.sin(yaw);
  const rotate=([side,up,forward])=>{
    const y=up*c+forward*s,z=forward*c-up*s;
    return [side*cy+z*sy,y,z*cy-side*sy];
  };
  const turn=point=>{const [x,y,z]=rotate(point);return [pivot[0]+x,pivot[1]+y,pivot[2]+z];};
  const k=hold.charged?Math.max(0,Math.min(1,charge)):0;
  const mix=(a,b)=>b&&k>0?a.map((value,i)=>value+(b[i]-value)*k):a;
  const pick=pose=>portrait&&pose.narrow||pose.hand;
  const frame={at:turn(mix(pick(hold),hold.charged&&pick(hold.charged))),lens:turn(lens)};
  if(hold.point?.along){
    const line=pose=>pose&&(portrait&&pose.narrowAlong||pose.along);
    frame.along=rotate(mix(line(hold.point),line(hold.charged)));
    if(hold.point.edge)frame.edge=rotate(mix(hold.point.edge,hold.charged?.edge));
  }
  return frame;
}
