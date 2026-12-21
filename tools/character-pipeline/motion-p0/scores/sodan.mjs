// Keep the bell low and the gaze level. The original belt sweep and
// ground reach are below the launch band, including during preparation.
import {hold,add} from './common.mjs';

const bell=hold(.23,.78,{at:[.13,-.92,.27],rest:1,elbow:[.24,-1,-.4]});
const Curse={
  standing:true,pinRelease:false,pelvis:add(.32,.68,{drop:.02,yaw:-5}),
  spine:hold(.26,.74,{lean:4,twist:6}),
  head:hold(.24,.76,{pitch:-5,yaw:-1}),
  arms:{l:bell,r:hold(.26,.73,{at:[-.08,.09,.64],point:[-.2,.86,.5],palm:[-.9,0,-.3],elbow:[.12,-1,-.2]})}
};
const Summon={
  standing:true,pinRelease:false,pelvis:add(.36,.68,{drop:.025,yaw:2}),
  spine:hold(.26,.74,{lean:5,twist:0}),
  head:hold(.24,.76,{pitch:-6}),
  arms:{l:bell,r:hold(.28,.72,{at:[.22,.24,.92],point:[0,.1,1],palm:[0,-1,0],elbow:[.18,-1,-.2]})}
};
export default {Curse,Summon};
