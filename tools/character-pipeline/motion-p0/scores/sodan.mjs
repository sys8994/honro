// Sodan. Lengths are in arm lengths, angles in degrees (see compose.mjs).
import {hold,pinned,add} from './common.mjs';

// Curse: the paper is swept across the belt from the right hip. She bowed
// 48° over hands that never left hip height, so both elbows stood winged
// at her shoulders. The hands keep their path; she stays over her feet,
// turned into the sweep, with a slight bend at the knees.
const Curse={
  pelvis:add(.3,.7,{pitch:-17,drop:-.16}),
  spine:hold(.3,.7,{lean:10,twist:18}),
  head:hold(.3,.7,{pitch:10}),
  arms:{r:pinned(.2,.85,1),l:pinned(.2,.85)}
};
// Summon: a palm pressed toward the ground ahead of her. She folded 55°
// at the waist with her face to the floor and flung the bell arm up behind
// her back. She now sinks on her knees with her back at a reaching lean,
// watches the hand, and keeps the bell hanging by her left knee.
const Summon={
  pelvis:add(.24,.68,{pitch:-17}),
  spine:hold(.24,.68,{lean:27,twist:10}),
  head:hold(.24,.68,{pitch:-10}),
  arms:{r:pinned(.2,.8),l:hold(.24,.68,{at:[.22,-.5,.42],rest:1,elbow:[.5,-1,-.2]})}
};
export default {Curse,Summon};
