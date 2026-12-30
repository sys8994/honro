// Rest on the bow-side leg, with the shoulder line countering the hips.
// Release that support into the first stride. The solver plants both feet
// against the source keys and reattaches the bow after the chest turns.
const balance={side:.034,drop:.009,fwd:.006,roll:1.6,yaw:-2};
const neutral={side:0,drop:0,fwd:0,roll:0,yaw:0};
const chest={lean:3,side:4.8,twist:5,w:.64};
const gaze={pitch:2,yaw:-4,roll:1.8,w:.45};
// The string is drawn with the back: from the nocked hand the elbow travels
// out and behind until the forearm lies along the arrow. The source left it
// square to the shaft, so the string was held by a bent wrist. Wrist and
// nock stay where the launch sockets were measured.
const drawn=[.93,.24,-.05];
// The bow hand hangs at the side, clear of the hip and the skirt (from the
// hips, in arm lengths). Its turn is the bow's own (regrip.mjs, carriesBow).
const side={space:'pelvis',at:[.60,-.03,.16]};
export const bowHand=(from,to)=>from===undefined?[[0,{...side,w:1}],[1,{...side,w:1}]]:
  from<to?[[0,{...side,w:0}],[from,{...side,w:0}],[to,{...side,w:1}],[1,{...side,w:1}]]:
    [[0,{...side,w:1}],[to,{...side,w:1}],[from,{...side,w:0}],[1,{...side,w:0}]];
export default {
  Death:{arms:{l:bowHand(.35,.05)}},
  Draw:{arms:{l:bowHand(.45,.02),r:[[0,{elbow:drawn,bend:0}],[.45,{bend:0}],[.72,{bend:.62}],[1,{bend:1}]]}},
  Hold:{arms:{r:[[0,{elbow:drawn}],[1,{elbow:drawn}]]}},
  // Loosed, the hand slides back along the shaft to the neck behind the
  // travelling elbow, level with the arrow, then the arm sinks beside the
  // chest and hangs. The source threw it forward and out, then across the
  // belly on the way down.
  Release:{arms:{r:[[0,{w:0,lead:1,at:[-.11,.49,.20],elbow:drawn,bend:1,free:0,point:[-.88,.42,.24],palm:[-.47,-.86,-.21]}],
    [.17,{w:1,at:[.06,.44,.10],elbow:[.93,.10,-.30],point:[-.88,.40,.22],palm:[-.45,-.86,-.2]}],
    [.34,{at:[.12,.30,.14],elbow:[.90,-.10,-.42],free:.4,point:[-.78,.48,.40],palm:[-.55,-.80,-.1]}],
    [.66,{at:[.24,-.10,.24],elbow:[.70,-.45,-.52],free:.6,point:[-.25,.30,.90],palm:[-.8,-.5,.3]}],
    [1,{at:[.24,-.52,.24],elbow:[.40,-.78,-.50],free:.6,point:[.15,-.30,.92],palm:[-.92,-.35,.1]}]]}},
  Recover:{arms:{l:bowHand(.15,.85),r:[[0,{w:1,lead:1,at:[.24,-.52,.24],elbow:[.40,-.78,-.50],bend:1,free:.6,point:[.15,-.30,.92],palm:[-.92,-.35,.1]}],
    [.42,{w:1,at:[.20,-.80,.20],elbow:[.32,-.88,-.36],point:[.10,-.72,.66],palm:[-.8,-.45,-.35]}],
    [1,{w:0,at:[.15,-.91,.07],bend:0,free:.4,point:[.11,-.91,.41],palm:[-.67,-.37,-.65]}]]}},
  // Let down to .5 (the runtime holds the string until .53), then the arrow
  // goes round outside the shoulder and down into the quiver behind it. The
  // source sent an open hand past the ear in a sixth of a second and stopped
  // there, a hand's length short of the quiver.
  Cancel:{arms:{l:bowHand(.5,.85),r:[[0,{elbow:drawn,bend:1,lead:1,w:0,at:[.10,-.10,.72],free:0}],[.34,{bend:0}],[.5,{w:0,lead:1,at:[.10,-.10,.72],free:0,bend:0}],
    [.62,{w:1,at:[.34,-.08,.60],free:.9,bend:0,elbow:drawn,point:[-.3,.5,.9],palm:[-.8,-.3,0]}],
    [.74,{at:[.42,.36,.34],free:.9,bend:.6,elbow:[.7,.1,.6],point:[-.1,1,.1],palm:[-.9,0,.1]}],
    [.84,{at:[.26,.72,.06],free:.4,bend:1,elbow:[.88,.45,.25],point:[-.2,.35,-1],palm:[-.6,-.7,-.2]}],
    [.94,{at:[.15,.56,-.12],free:0,elbow:[.86,.5,.15],point:[-.35,-.75,-.7],palm:[-.3,-.6,.75]}],
    [1,{w:1,at:[.17,.60,-.10],free:.1,bend:1,elbow:[.86,.5,.15],point:[-.3,-.6,-.8],palm:[-.3,-.7,.6]}]]}},
  Idle:{
    pelvis:[[0,balance],[.43,{...balance,side:.057,roll:2.1,drop:.022,fwd:.017}],[1,balance]],
    spine:[[0,chest],[.51,{...chest,lean:.5,twist:6,side:6}],[1,chest]],
    head:[[0,gaze],[.31,{...gaze,pitch:1,yaw:-7}],[.72,{...gaze,pitch:3}],[1,gaze]],
    arms:{l:bowHand(),r:[[0,{add:[-.08,0,.03],free:.5}],[.55,{add:[-.074,.009,.058]}],[1,{add:[-.08,0,.03],free:.5}]]}
  },
  Start:{
    pelvis:[[0,balance],[.55,neutral],[1,neutral]],
    spine:[[0,chest],[.55,{...chest,w:0}],[1,{...chest,w:0}]],
    head:[[0,gaze],[.55,{...gaze,w:0}],[1,{...gaze,w:0}]],
    arms:{l:bowHand(),r:[[0,{add:[-.08,0,.03],free:.5}],[.6,{add:[0,0,0],free:0}],[1,{add:[0,0,0],free:0}]]}
  }
};
