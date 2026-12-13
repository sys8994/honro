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
    [.42,{w:0,world:1}],[.52,{free:0}],[.8,{world:1}],[1,{world:0}]],l:planted},
  // The staff hand turns round the staff as he goes down beside it.
  grip:{side:'l',tool:'Held',point:'StaffGrip',toward:'StaffFork',from:.02,to:.98,ramp:.14}
};
export default {GourdThrow:throwing,StakeThrow:throwing,Plant};
