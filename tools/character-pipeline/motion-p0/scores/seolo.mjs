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
export default {
  Draw:{arms:{r:[[0,{elbow:drawn,bend:0}],[.45,{bend:0}],[.72,{bend:.62}],[1,{bend:1}]]}},
  Hold:{arms:{r:[[0,{elbow:drawn}],[1,{elbow:drawn}]]}},
  // Loosed, the hand slides back past the ear, then the arm sinks beside the
  // chest. (It used to stay out level with the shoulder until Recover.)
  Release:{arms:{r:[[0,{elbow:drawn,bend:1,add:[0,0,0],free:0}],[.2,{add:[0,0,0],free:0}],[.4,{bend:.3,add:[0,-.11,-.15],free:.4}],
    [.62,{bend:0,add:[-.14,-.23,-.06]}],[1,{bend:0,add:[-.16,-.29,.10],free:.6}]]}},
  Recover:{arms:{r:[[0,{add:[-.16,-.29,.10],free:.6}],[.3,{add:[0,0,0],free:.4}],[1,{add:[0,0,0],free:.4}]]}},
  // Let down to .5 (the runtime holds the string until .53), then the arrow
  // goes round outside the shoulder and down into the quiver behind it. The
  // source sent an open hand past the ear in a sixth of a second and stopped
  // there, a hand's length short of the quiver.
  Cancel:{arms:{r:[[0,{elbow:drawn,bend:1,w:0,at:[.10,-.10,.72],free:0}],[.3,{bend:0}],[.5,{w:0,at:[.10,-.10,.72],free:0,bend:0}],
    [.62,{w:1,at:[.34,-.08,.60],free:.9,bend:0,elbow:drawn,point:[-.3,.5,.9],palm:[-.8,-.3,0]}],
    [.74,{at:[.42,.36,.34],free:.9,bend:.6,elbow:[.7,.1,.6],point:[-.1,1,.1],palm:[-.9,0,.1]}],
    [.84,{at:[.26,.72,.06],free:.4,bend:1,elbow:[.6,.5,.7],point:[-.2,.35,-1],palm:[-.6,-.7,-.2]}],
    [.94,{at:[.15,.56,-.12],free:0,elbow:[.55,.6,.7],point:[-.35,-.75,-.7],palm:[-.3,-.6,.75]}],
    [1,{w:1,at:[.17,.60,-.10],free:.1,bend:1,point:[-.3,-.6,-.8],palm:[-.3,-.7,.6]}]]}},
  Idle:{
    pelvis:[[0,balance],[.43,{...balance,side:.057,roll:2.1,drop:.022,fwd:.017}],[1,balance]],
    spine:[[0,chest],[.51,{...chest,lean:.5,twist:6,side:6}],[1,chest]],
    head:[[0,gaze],[.31,{...gaze,pitch:1,yaw:-7}],[.72,{...gaze,pitch:3}],[1,gaze]],
    arms:{r:[[0,{add:[-.08,0,.03],free:.5}],[.55,{add:[-.074,.009,.058]}],[1,{add:[-.08,0,.03],free:.5}]]}
  },
  Start:{
    pelvis:[[0,balance],[.55,neutral],[1,neutral]],
    spine:[[0,chest],[.55,{...chest,w:0}],[1,{...chest,w:0}]],
    head:[[0,gaze],[.55,{...gaze,w:0}],[1,{...gaze,w:0}]],
    arms:{r:[[0,{add:[-.08,0,.03],free:.5}],[.6,{add:[0,0,0],free:0}],[1,{add:[0,0,0],free:0}]]}
  }
};
