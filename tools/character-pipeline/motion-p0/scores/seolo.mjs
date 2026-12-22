// Rest on the bow-side leg, with the shoulder line countering the hips.
// Release that support into the first stride. The solver plants both feet
// against the source keys and reattaches the bow after the chest turns.
const balance={side:.034,drop:.009,fwd:.006,roll:1.6,yaw:-2};
const neutral={side:0,drop:0,fwd:0,roll:0,yaw:0};
const chest={lean:3,side:4.8,twist:5,w:.64};
const gaze={pitch:2,yaw:-4,roll:1.8,w:.45};
export default {
  Idle:{
    pelvis:[[0,balance],[.43,{...balance,side:.057,roll:2.1,drop:.022,fwd:.017}],[1,balance]],
    spine:[[0,chest],[.51,{...chest,lean:.5,twist:6,side:6}],[1,chest]],
    head:[[0,gaze],[.31,{...gaze,pitch:1,yaw:-7}],[.72,{...gaze,pitch:3}],[1,gaze]],
    arms:{r:[[0,{add:[0,0,0]}],[.55,{add:[.006,.009,.028]}],[1,{add:[0,0,0]}]]}
  },
  Start:{
    pelvis:[[0,balance],[.55,neutral],[1,neutral]],
    spine:[[0,chest],[.55,{...chest,w:0}],[1,{...chest,w:0}]],
    head:[[0,gaze],[.55,{...gaze,w:0}],[1,{...gaze,w:0}]]
  }
};
