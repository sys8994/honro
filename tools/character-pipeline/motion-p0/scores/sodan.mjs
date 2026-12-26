// Every art is one lift, a stillness, the act, and a lowering. The bell arm
// lifts for 혼행 and holds the bell before the belt for the ward; for the
// talisman and the calling palm it only hangs. The original belt sweep and
// ground reach of the right hand are below the launch band, so those two
// casts are authored over the Idle stance, gaze level.
//
// The game shows a preparation's first four fifths in .4 s, holds there,
// covers the rest while charging, and cuts to the cast at its marker.
// Whatever the cast does with the spell comes right after that marker.
import {hold} from './common.mjs';

// Off at once, most of the way by the held pose, the last of it on the charge.
const lift=[[0,0],[.03,0],[.42,.5],[.77,.93],[1,1]];
// Bell arm out and up in one breath; one foot at a time into the stance.
const Draw={
  travel:{l:{keys:lift},r:{keys:lift}},
  steps:{l:[.06,.38,.07],r:[.34,.68,.055]},
  pelvis:[[0,{side:0,drop:0}],[.2,{side:-.035,drop:.01}],[.5,{side:.03,drop:.02}],[.78,{side:0,drop:.012}],[1,{side:0,drop:0}]]
};
// Three shakes, each smaller, and the bell goes on ringing on its cord.
const BellRite={
  travel:{l:{of:[.44,1],keys:[[.44,0],[.58,0],[.77,.5],[.95,1]]},r:{of:[.44,1],keys:[[.44,0],[.52,0],[.76,.5],[.97,1]]}},
  steps:{r:[.62,.79,.055],l:[.77,.95,.06]},
  arms:{l:[[0,{add:[0,0,0]}],[.44,{add:[0,0,0]}],[.49,{add:[-.06,-.1,.15]}],[.545,{add:[.04,.03,-.07]}],[.6,{add:[-.03,-.04,.09]}],[.66,{add:[.02,0,.04]}],[.8,{add:[.05,-.06,.24]}],[1,{add:[0,0,0]}]]},
  pelvis:[[0,{pitch:0,fwd:0,drop:0}],[.44,{pitch:0,fwd:0,drop:0}],[.5,{pitch:2.5,fwd:.03,drop:.02}],[.66,{pitch:0,fwd:0,drop:.01}],[1,{pitch:0,fwd:0,drop:0}]]
};

// The bell before the belt, at the arm's own side of it: the hips give
// ground so the forearm crosses in front of the waist, not through it.
const guard={at:[-.24,-.34,.34],point:[-.78,-.15,.6],palm:[-.55,-.3,-.75],elbow:[.62,-.7,-.4]};
const WardDraw={
  travel:{r:{keys:lift}},
  steps:Draw.steps,
  pelvis:[[0,{fwd:0,side:0}],[.2,{fwd:-.02,side:-.03}],[.5,{fwd:-.06,side:.025}],[.8,{fwd:-.105,side:0}],[1,{fwd:-.105,side:0}]],
  arms:{l:[[0,{...guard,at:[.17,-.8,.26],w:0,bend:0}],[.3,{at:[.16,-.7,.42],w:.8,bend:.6}],[.55,{at:[-.02,-.5,.46],w:1,bend:1}],[.8,{...guard,w:1}],[1,{...guard,w:1,bend:1}]]}
};
const Ward={
  travel:{r:{of:[.55,1],keys:[[.55,0],[.62,0],[.82,.52],[1,1]]}},
  steps:{r:[.7,.84,.055],l:[.82,.96,.06]},
  pelvis:[[0,{fwd:0,pitch:0,drop:0}],[.3,{fwd:-.105,pitch:0,drop:0}],[.55,{fwd:-.105,pitch:0,drop:0}],[.605,{fwd:-.115,pitch:0,drop:0}],[.7,{fwd:-.07,pitch:0,drop:0}],[1,{fwd:0,pitch:0,drop:0}]],
  arms:{
    l:[[0,{...guard,at:[.2,-.7,.36],w:0,bend:0}],[.3,{at:[0,-.5,.46],w:1,bend:1}],[.45,{...guard,w:1}],[.55,{...guard,w:1}],[.59,{at:[-.2,-.4,.44]}],[.635,{at:[-.24,-.32,.36]}],[.68,{at:[-.2,-.37,.42]}],
      [.75,{at:[-.12,-.42,.42],w:1,bend:1}],[1,{...guard,at:[.2,-.75,.36],w:0,bend:0}]],
    r:[[0,{add:[0,0,0]}],[.55,{add:[0,0,0]}],[.64,{add:[.02,-.13,.03]}],[.73,{add:[.01,-.1,.01]}],[.9,{add:[0,0,0]}],[1,{add:[0,0,0]}]]
  }
};

// The talisman before the lips, flicked off the fingers.
const seal={at:[-.08,.09,.64],point:[-.2,.86,.5],palm:[-.9,0,-.3],elbow:[.12,-1,-.2]};
const Curse={
  standing:true,pinRelease:false,
  pelvis:[[0,{drop:0,yaw:0,fwd:0}],[.32,{drop:.02,yaw:-5,fwd:0}],[.51,{drop:.02,yaw:-5,fwd:0}],[.58,{drop:.03,yaw:-1,fwd:.05}],[.72,{drop:.015,yaw:-1.5,fwd:.02}],[1,{drop:0,yaw:0,fwd:0}]],
  spine:[[0,{w:0}],[.26,{lean:4,twist:6,w:1}],[.51,{lean:4,twist:6,w:1}],[.58,{lean:7,twist:11}],[.72,{lean:4,twist:5,w:1}],[1,{w:0}]],
  head:hold(.24,.76,{pitch:-5,yaw:-1}),
  arms:{r:[[0,{...seal,w:0}],[.26,{...seal,w:1}],[.51,{...seal}],[.58,{at:[.02,-.03,.9],point:[0,.12,1],palm:[-.62,-.75,.1]}],[.66,{at:[.03,-.08,.86],point:[.02,-.1,1],palm:[-.6,-.8,0],w:1}],[1,{at:[.12,-.7,.4],point:[0,-.8,.6],palm:[-.9,-.2,-.2],elbow:[.12,-1,-.2],w:0}]]}
};
// The bare palm over the ground it calls from; the whole arm presses down
// at the call and the hand only gives at the wrist.
const reach={at:[.22,.24,.92],point:[0,.1,1],palm:[0,-1,0],elbow:[.18,-1,-.2]};
const Summon={
  standing:true,pinRelease:false,
  pelvis:[[0,{drop:0,yaw:0,fwd:0}],[.36,{drop:.025,yaw:2,fwd:0}],[.57,{drop:.025,yaw:2,fwd:0}],[.64,{drop:.045,yaw:6,fwd:.07}],[.76,{drop:.02,yaw:2,fwd:.02}],[1,{drop:0,yaw:0,fwd:0}]],
  spine:[[0,{w:0}],[.26,{lean:5,twist:0,w:1}],[.57,{lean:5,twist:0}],[.64,{lean:8,twist:7}],[.76,{lean:4,twist:1,w:1}],[1,{w:0}]],
  head:hold(.24,.76,{pitch:-6}),
  arms:{r:[[0,{...reach,w:0}],[.28,{...reach,w:1}],[.57,{...reach}],[.665,{at:[.21,-.02,.92],point:[0,.3,1],palm:[0,-1,.3]}],[.75,{at:[.2,.04,.86],point:[0,.1,1],palm:[0,-1,.1],w:1}],[1,{at:[.14,-.7,.4],point:[0,-.8,.6],palm:[-.6,-.6,-.2],elbow:[.18,-1,-.2],w:0}]]}
};
// Their preparations: the hand is there by the hold. The palm comes up on
// one arc; the other passes the belt, where the talisman shows (.5), first.
const rising=(pose,via,body)=>({
  standing:true,...body,
  arms:{r:[[0,{...pose,at:[.17,-.78,.3],point:[0,-.85,.5],palm:[-.9,-.1,-.3],w:0}],...via,[.79,{...pose,w:1}],[1,{...pose,w:1}]]}
});
// Thumb up, so the elbow stays behind the hand instead of winging out.
const belt={at:[.07,-.5,.41],point:[-.4,-.4,.65],palm:[-.85,.1,-.4],w:1};
const up=value=>[[0,Object.fromEntries(Object.keys(value).map(key=>[key,0]))],[.78,value],[1,value]];
const toward=value=>[[0,{w:0}],[.72,{...value,w:1}],[1,{...value,w:1}]];
const CurseDraw=rising(seal,[[.34,belt],[.43,{...belt,at:[.05,-.47,.43]}]],{pelvis:up({drop:.02,yaw:-5}),spine:toward({lean:4,twist:6}),head:toward({pitch:-5,yaw:-1})});
const SummonDraw=rising(reach,[[.38,{at:[.24,-.34,.66],w:.95}]],{pelvis:up({drop:.025,yaw:2}),spine:toward({lean:5,twist:0}),head:toward({pitch:-6})});

export default {Draw,BellRite,WardDraw,Ward,CurseDraw,Curse,SummonDraw,Summon};
