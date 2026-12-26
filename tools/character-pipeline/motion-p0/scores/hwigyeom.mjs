// Re-authored parts of Hwigyeom's clips; see ../compose.mjs for the format.
//
// Sword hand. The shipped strokes kept the blade's path but laid the hilt
// along the open fingers, with the hand turned half a turn on the forearm
// to make the blade point the right way. The blade keeps its path; the
// hand closes around the hilt wherever the arm reaches it most easily.
const sword={side:'r',tool:'Sword',point:'SwordGrip',toward:'SwordTip'};
// Its other hand steadies the scabbard, palm on SheathHold from .25 to .75.
// The source turned that hand to the end of the wrist's range and left it
// palm-up behind the scabbard after letting go; it settles on its forearm.
const steady={l:[[0,{free:0,elbow:[-.4,-.9,-.3],bend:0}],[.22,{free:.42}],[.5,{bend:.7}],[.62,{free:.42}],[.85,{bend:.7}],[.88,{free:.7}],[1,{free:.3,bend:0}]]};
const strokes=Object.fromEntries(['Slash','BackSlash','Spin','Wave','Rush','Dive','RushLand','Guard'].map(name=>[name,{grip:sword}]));
// Let the trailing hand clear the lifted panel as the knee comes up.
// The other arm retains its full contact path.
strokes.Rush.arms={l:[[0,{add:[0,0,0]}],[.28,{add:[.09,.035,.02]}],
  [.72,{add:[.09,.035,.02]}],[1,{add:[0,0,0]}]]};
// Drawing: the hand closes on the hilt at the hip as the clip hands the
// sword over (.23) and keeps it; sheathing lets go where the clip returns it.
const draws=Object.fromEntries(['Draw','WaveDraw','RushDraw'].map(name=>[name,{grip:{...sword,from:0,ramp:.23},arms:steady}]));
const returns=Object.fromEntries(['Recover','RecoverLeft','WaveRecover','RushRecover'].map(name=>[name,{grip:{...sword,to:.74,ramp:.14}}]));
export default {...strokes,...draws,...returns};
