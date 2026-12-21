// Damheo. Lengths are in arm lengths, angles in degrees (see compose.mjs).
import {hold,pinned,planted,add} from './common.mjs';

// GourdThrow (and the stake thrown with the same arm): an overhand throw
// from beside the head. He threw it bowed 44° with his face to the ground.
// The hand keeps its path and release point; the trunk only leans into
// the throw and turns with it, the eyes stay on the target, and the staff
// hand stays on the planted staff.
const throwing={
  pelvis:add(.3,.68,{pitch:-8}),
  spine:hold(.3,.68,{lean:11,twist:16}),
  head:hold(.3,.68,{pitch:-6,yaw:-14}),
  arms:{r:pinned(.15,.8),l:planted}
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
// shoulder height with the palm out. It hangs by the gourd and only eases
// forward with the push. The chest stops turning the right shoulder toward
// the target (that turn was for the palm) and leans a little into the
// staff, which the game carries forward to its fork target (caster-motion
// staffCastOrigin). The cast is launched from StaffFork, so this clip has
// no palm pin (pinRelease).
const hang=[.20,-.87,.15],push=[.17,-.80,.26];
const staffHand=(keys)=>keys.map(([phase,at])=>[phase,{at,w:1,free:1,rest:1}]);
const WaveDraw={
  pelvis:[[0,{yaw:0}],[.25,{yaw:5}],[.38,{yaw:12}],[.5,{yaw:16}],[.63,{yaw:18}],[1,{yaw:18}]],
  spine:[[0,{w:0}],[.35,{lean:2,twist:0,w:.6}],[.7,{lean:5,twist:0,w:1}],[1,{lean:5,twist:0,w:1}]],
  arms:{r:staffHand([[0,hang],[.4,[.19,-.85,.19]],[.75,push],[1,push]]),l:planted}
};
const WaveCast={
  pinRelease:false,
  pelvis:[[0,{yaw:0}],[.13,{yaw:12}],[.25,{yaw:18}],[.63,{yaw:18}],[.75,{yaw:11}],[.88,{yaw:3}],[1,{yaw:0}]],
  spine:[[0,{w:0}],[.13,{lean:4,twist:0,w:.8}],[.25,{lean:5,twist:0,w:1}],[.63,{lean:6,twist:0,w:1}],[.85,{lean:2,twist:0,w:.5}],[1,{w:0}]],
  arms:{r:staffHand([[0,hang],[.25,push],[.53,[.16,-.78,.29]],[.7,push],[1,hang]]),l:planted}
};
export default {GourdThrow:throwing,StakeThrow:throwing,Plant,WaveDraw,WaveCast};
