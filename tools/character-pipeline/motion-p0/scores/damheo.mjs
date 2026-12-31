// Damheo. Lengths are in arm lengths, angles in degrees (see compose.mjs).
import {hold,planted,add} from './common.mjs';

// GourdThrow (and the stake thrown with the same arm): an overhand throw
// from beside the head. The charge ends cocked (produce.mjs `cocks`), weight
// on the back foot and the throwing shoulder drawn back; the game cuts from
// there to the launch, whose point is recorded, so the hand waits a short
// way behind that point and the coil is in the body. The throw is sold after
// it: hips and shoulder drive through over the front foot, the arm reaches
// out along the throw and falls past the thigh of its own side, clear of
// the body, home to the belt.
const cocked={at:[.46,.16,.79],elbow:[.6,-.75,-.3],palm:[-1,-.15,.1],point:[-.25,.30,.90],w:1,free:.55};
const taking={at:[.08,-.88,.22],elbow:[.3,0,-1],palm:[-1,0,0],point:[0,-1,.3],w:1,free:.6};
const lifting={at:[.30,-.58,.20],elbow:[.7,.1,-.8],palm:[-1,0,.1],point:[0,-.45,.9],w:1,free:.5};
const raised={at:[.50,-.06,.40],elbow:[.8,-.35,-.6],palm:[-1,-.1,.1],point:[-.1,.25,.95],w:1,free:.4};
const throwing={
  pin:[.01,.05],
  pelvis:[[0,{yaw:0,pitch:0,fwd:0,drop:0}],[.25,{yaw:-14,pitch:-8,fwd:-.05}],[.40,{yaw:-20,pitch:-9,fwd:-.10,drop:.02}],
    [.461,{yaw:-14,pitch:-7,fwd:.05,drop:.03}],[.49,{yaw:-11,pitch:-6,fwd:.09,drop:.04}],[.60,{yaw:5,pitch:-3,fwd:.27,drop:.12}],[.72,{yaw:5,pitch:-3,fwd:.20,drop:.10}],[1,{yaw:0,pitch:0,fwd:0,drop:0}]],
  spine:[[0,{w:0,lean:0,twist:0}],[.25,{lean:2,twist:-8,w:1}],[.40,{lean:-4,twist:-9,w:1}],[.461,{lean:-3,twist:-1,w:1}],[.49,{lean:2,twist:3,w:1}],
    [.60,{lean:19,twist:15,w:1}],[.72,{lean:16,twist:11,w:1}],[1,{w:0,lean:2,twist:0}]],
  head:[[0,{w:0,pitch:0,yaw:0}],[.25,{pitch:-3,yaw:8,w:1}],[.40,{pitch:-1,yaw:14,w:1}],[.461,{pitch:-1,yaw:14,w:1}],[.49,{pitch:-3,yaw:8,w:1}],
    [.60,{pitch:-16,yaw:-14,w:1}],[.72,{pitch:-12,yaw:-11,w:1}],[1,{w:0,pitch:0,yaw:0}]],
  arms:{r:[[0,{...taking,w:0}],[.10,taking],[.20,lifting],[.30,raised],[.40,{...cocked,at:[.62,.22,.50]}],[.461,cocked],
    [.49,{at:[.50,.20,.65],elbow:[.5,-.8,-.3],free:.6}],
    [.535,{at:[.69,.21,.52],elbow:[.5,-.85,-.1],free:.8}],
    [.585,{at:[.82,.06,.47],elbow:[.5,-.85,-.1],free:1}],
    [.66,{at:[.60,-.34,.58],elbow:[.6,-.7,-.3]}],
    [.76,{at:[.30,-.70,.48],elbow:[.6,-.3,-.7],palm:taking.palm,point:taking.point,w:1,free:1}],
    [.88,{at:[.17,-.90,.27],elbow:[.4,0,-1],w:.7,free:.6}],[1,{at:[.12,-.92,.24],w:0,free:0}]],l:planted}
};
// The arm lifts the gourd (or the stake) off the belt elbow first, hand
// close to the ribs, and the charge draws the shoulder back with it. It
// used to wait at the belt and fling out sideways on a straight arm.
const drawing={
  pelvis:[[0,{yaw:0,pitch:0,fwd:0,drop:0}],[.4,{yaw:-2,pitch:3}],[.8,{yaw:-16,pitch:-7,fwd:-.06}],[1,{yaw:-14,pitch:-7,fwd:.05,drop:.03}]],
  spine:[[0,{w:0,lean:2,twist:0}],[.3,{lean:5,twist:3,w:1}],[.55,{lean:3,twist:-3}],[.8,{lean:-3,twist:-9,w:1}],[1,{lean:-3,twist:-1,w:1}]],
  head:[[0,{w:0,pitch:0,yaw:0}],[.3,{pitch:2,yaw:0,w:1}],[.8,{pitch:-2,yaw:6,w:1}],[1,{pitch:-1,yaw:14,w:1}]],
  arms:{r:[[0,{...taking,w:0}],[.22,taking],[.36,{...taking,at:[.09,-.87,.23]}],[.50,lifting],[.66,raised],[.84,{...cocked,at:[.64,.20,.44]}],[1,cocked]],l:planted}
};
// Plant: he squats and sets the stake into the ground by his right foot.
// The squat and both hands stay (the stake's release point is on the
// ground); he folded 66° with his face between his knees, which put the
// staff arm up behind his back. He keeps enough lean to reach the ground
// and looks at what he plants.
const Plant={
  pelvis:add(.22,.7,{pitch:-10}),
  spine:hold(.22,.7,{lean:21,twist:12}),
  head:hold(.22,.7,{pitch:-22}),
  pin:[.1,.14],
  // On the way down the free hand went up past its own shoulder and came
  // round behind it. It now lowers in front of the knee and from there
  // takes the shipped path to the ground.
  arms:{r:[[0,{world:0,w:0,free:0}],[.1,{w:1,free:1,at:[.15,-.4,.3]}],[.3,{w:1,free:1,at:[.2,-.12,.4]}],
    [.42,{w:0,world:1}],[.52,{free:0}],[.8,{world:1}],[1,{world:0}]],l:planted}
};
// Staff arts (M01·M03·M11·M12·M14·M15; user, 2026-12-17): the art goes
// out through the staff, so the free right hand no longer rises to
// shoulder height with the palm out. It hangs by the gourd. The charge
// lifts the staff off the ground, its foot swung clear of the robe, to the
// fork's launch point (caster-motion staffCastOrigin); released, he strikes
// it down in front of him and leans in behind it, then lets it stand. The
// cast is launched from StaffFork, so this clip has no palm pin (pinRelease).
const launch={at:[0,.08,.18],pitch:-11,roll:-8},struck={at:[.03,-.035,.46],pitch:12,roll:-4};
const stands={at:[0,0,0],pitch:0,roll:0};
const hang=[.20,-.87,.15],push=[.17,-.80,.26];
const staffHand=(keys)=>keys.map(([phase,at])=>[phase,{at,w:1,free:1,rest:1}]);
const WaveDraw={
  staff:{pivot:'StaffFork',keys:[[0,stands],[.25,{at:[0,.01,.03],pitch:-1,roll:-2}],[.8,{at:[0,.05,.11],pitch:-5,roll:-6}],[1,launch]]},
  pelvis:[[0,{yaw:0,fwd:0}],[.25,{yaw:5}],[.38,{yaw:12}],[.5,{yaw:16}],[.63,{yaw:18}],[.8,{fwd:0}],[1,{yaw:18,fwd:-.04}]],
  spine:[[0,{w:0}],[.35,{lean:2,twist:0,w:.6}],[.7,{lean:1,twist:-2,w:1}],[1,{lean:-4,twist:-6,w:1}]],
  arms:{r:staffHand([[0,hang],[.4,[.19,-.85,.19]],[.75,push],[1,push]]),l:planted}
};
const WaveCast={
  pinRelease:false,
  staff:{pivot:'StaffFork',keys:[[0,stands],[.35,launch],[.53,launch],[.62,struck],[.76,{...struck,at:[.03,-.03,.43],pitch:11}],[1,stands]]},
  pelvis:[[0,{yaw:0,fwd:0,drop:0}],[.13,{yaw:12}],[.25,{yaw:18}],[.35,{fwd:-.04}],[.53,{yaw:18,fwd:-.04,drop:0}],[.63,{yaw:6,fwd:.32,drop:.22}],[.76,{yaw:6,fwd:.28,drop:.18}],[.88,{yaw:3}],[1,{yaw:0,fwd:0,drop:0}]],
  spine:[[0,{w:0,lean:2,twist:0}],[.13,{lean:4,twist:0,w:.8}],[.25,{lean:-4,twist:-6,w:1}],[.53,{lean:-4,twist:-6,w:1}],[.63,{lean:26,twist:-12,w:1}],[.76,{lean:21,twist:-9,w:1}],[1,{lean:2,twist:0,w:0}]],
  head:[[0,{w:0,pitch:0,yaw:0}],[.53,{w:0}],[.63,{w:.8,pitch:-14,yaw:8}],[.76,{w:.8,pitch:-12,yaw:7}],[1,{w:0,pitch:0,yaw:0}]],
  arms:{r:staffHand([[0,hang],[.25,push],[.53,push],[.64,[.40,-.88,-.10]],[.77,[.36,-.90,-.04]],[1,hang]]),l:planted}
};
// In the air the staff is held as he held it standing, a little lifted, its
// foot trailing and swung out past the robe, which the jump lifts sideways;
// it is reached down again before the ground. It used to be at the shoulder
// in all of these, half a metre from where Idle has it.
const aloft={at:[.15,.07,-.12],pitch:9,roll:-5};
const staff=keys=>({staff:{pivot:'StaffFoot',keys},arms:{l:planted}});
const JumpStart=staff([[0,stands],[.2,stands],[1,aloft]]);
const AirLoop=staff([[0,aloft],[.5,{...aloft,at:[.155,.08,-.14],pitch:10}],[1,aloft]]);
const Fall=staff([[0,aloft],[.36,{at:[.13,.06,-.09],pitch:7,roll:-5}],[.82,{at:[.03,.02,-.01],pitch:2,roll:-1}],[1,{at:[.02,.015,0],pitch:1,roll:-1}]]);
const Land=staff([[0,{at:[.02,0,0],pitch:1,roll:-1}],[.25,{at:[.01,0,.02],pitch:3,roll:-1}],[1,stands]]);
// Walking, the staff is a third leg: its foot comes down with the right foot,
// stands on the ground while he walks past it, and is lifted forward again
// beside the coat. The source pumped it like an empty fist, half a metre out
// at chest height and back behind the ribs, never touching the ground.
// Phase 0 is the left foot's contact; `stride` is locomotion.strideM.
const stride=1.48,touch=.49,leave=.95,reach=.24,grip=1.06;
const walkStaff=p=>{
  p=((p%1)+1)%1;
  const stood=reach-(leave-touch)*stride,ease=t=>t*t*(3-2*t);
  // The hand: ahead of the ribs at the plant, beside them as it lets go.
  const hand=t=>.15*(1-t)-.10*t;
  let foot,up=0,h;
  if(p>=touch&&p<=leave){const t=(p-touch)/(leave-touch);foot=reach-(p-touch)*stride;h=hand(t);}
  else{const t=((p-leave+1)%1)/(1-leave+touch),e=ease(t);foot=stood+(reach-stood)*e;up=.085*Math.sin(Math.PI*t)**.8;h=hand(1-ease(Math.min(1,t*1.12)));}
  return {at:[.02,up,foot],pitch:Math.atan2(h-.10-foot,grip)*180/Math.PI,roll:-1.5};
};
// The other arm hangs and swings from the shoulder, outside the gourd.
const walkArm=p=>{
  const s=Math.cos(2*Math.PI*(p-.03)),ahead=Math.max(0,s);
  return {at:[.25+.05*ahead,-.925+.07*ahead,.08+.27*s],elbow:[.12,-.1,-1],palm:[-1,0,-.12],point:[-.04,-.96,.22+.16*ahead],w:1,free:.55};
};
const cycle=Array.from({length:25},(_,i)=>i/24);
const Walk={staff:{pivot:'StaffFoot',keys:cycle.map(p=>[p,walkStaff(p)])},arms:{r:cycle.map(p=>[p,walkArm(p)]),l:planted}};
// Into the walk: the staff is lifted ahead of him with the first step. Out of
// it: the staff finishes what it was doing and is set down where it stands.
const Start={staff:{pivot:'StaffFoot',keys:[[0,stands],[.22,{at:[.01,.03,-.02],pitch:3,roll:-1}],[.6,{at:[.02,.07,-.12],pitch:8,roll:-1.5}],[1,walkStaff(.125)]]},
  arms:{r:[[0,{...walkArm(.25),w:0}],[.5,{...walkArm(.3)}],[1,walkArm(.125)]],l:planted}};
const stops=Object.fromEntries(Array.from({length:12},(_,i)=>{
  const p=i/12,own=t=>walkStaff(p+t),standing=p>=touch&&p<.87;
  const keys=standing?[[0,own(0)],[.10,own(.04)],[.2,own(.07)],[.42,{at:[.02,.05,(own(.07).at[2])*.55],pitch:own(.07).pitch*.6,roll:-1.5}],[.68,stands],[1,stands]]:
    [[0,own(0)],[.14,own(.06)],[.36,{at:[.02,.045,own(.06).at[2]*.3],pitch:own(.06).pitch*.4,roll:-1}],[.6,stands],[1,stands]];
  return ['Stop'+String(i).padStart(2,'0'),{staff:{pivot:'StaffFoot',keys},
    arms:{r:[[0,walkArm(p)],[.12,walkArm(p+.05)],[.4,{...walkArm(.25),w:.8}],[.87,{...walkArm(.25),w:0,free:0}],[1,{...walkArm(.25),w:0,free:0}]],l:planted}}];
}));
// A shove drives his hips back over a step of the right foot and the chest
// folds after them; the staff stays where it stands and he catches himself
// on it (setCutscenePose `planted`). The game shows a share of this by the
// weight of the blow, so it is keyed large.
const Stagger={
  pelvis:[[0,{fwd:0,drop:0,pitch:0,side:0}],[.18,{fwd:-.22,drop:.08,pitch:-5}],[.36,{fwd:-.36,drop:.22,pitch:3,side:-.05}],[.56,{fwd:-.26,drop:.17,pitch:4}],[1,{fwd:0,drop:0,pitch:0,side:0}]],
  spine:[[0,{w:0,lean:2}],[.14,{lean:0,w:1}],[.38,{lean:24}],[.58,{lean:15,w:1}],[1,{w:0,lean:2}]],
  feet:{r:[[0,{add:[0,0,0]}],[.08,{add:[0,0,0]}],[.22,{add:[-.05,.16,-.36]}],[.36,{add:[-.08,0,-.62]}],[.66,{add:[-.08,0,-.62]}],[.84,{add:[-.03,.13,-.26]}],[1,{add:[0,0,0]}]]}
};
export default {GourdThrow:throwing,StakeThrow:throwing,GourdDraw:drawing,StakeDraw:drawing,Plant,WaveDraw,WaveCast,
  Walk,Start,...stops,JumpStart,AirLoop,Fall,LandSoft:Land,LandHard:Land,Stagger};
