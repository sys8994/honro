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
  Cancel:{arms:{r:[[0,{elbow:drawn,bend:1}],[.3,{bend:0}],[1,{bend:0}]]}},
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
