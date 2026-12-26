// Re-authored parts of Hwigyeom's clips; see ../compose.mjs for the format.
//
// Sword hand. The shipped strokes kept the blade's path but laid the hilt
// along the open fingers, with the hand turned half a turn on the forearm
// to make the blade point the right way. The blade keeps its path; the
// hand closes around the hilt wherever the arm reaches it most easily.
const sword={side:'r',tool:'Sword',point:'SwordGrip',toward:'SwordTip'};
// Its other hand draws the scabbard back and out so the long blade clears
// it, and brings it to the blade again. The source moved the scabbard and
// held the hand near it, palm up or a hand's length away, and let go while
// it was still out from the belt. The hand now closes on it below the mouth
// for as long as it is away from its place.
const scabbard={side:'l',tool:'Sheath',point:'SheathHold',toward:'SheathMouth',depth:.03,resting:true};
const strokes=Object.fromEntries(['Slash','BackSlash','Spin','Wave','Rush','Dive','RushLand','Guard'].map(name=>[name,{grip:sword}]));
// Let the trailing hand clear the lifted panel as the knee comes up.
// The other arm retains its full contact path.
strokes.Rush.arms={l:[[0,{add:[0,0,0]}],[.28,{add:[.09,.035,.02]}],
  [.72,{add:[.09,.035,.02]}],[1,{add:[0,0,0]}]]};
// Drawing: the hand closes on the hilt at the hip as the clip hands the
// sword over (.23) and keeps it; sheathing lets go where the clip returns it.
const draws=Object.fromEntries(['Draw','WaveDraw','RushDraw'].map(name=>[name,{grip:[{...sword,from:0,ramp:.23},{...scabbard,from:.02,ramp:.2}]}]));
const returns=Object.fromEntries(['Recover','RecoverLeft','WaveRecover','RushRecover'].map(name=>[name,{grip:[{...sword,to:.74,ramp:.14},{...scabbard,from:.02,ramp:.2}]}]));
export default {...strokes,...draws,...returns};
