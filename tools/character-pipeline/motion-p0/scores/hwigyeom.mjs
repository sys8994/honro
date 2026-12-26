// Re-authored parts of Hwigyeom's clips; see ../compose.mjs for the format.
import {spline} from '../compose.mjs';
import {stopPhase} from './adapt.mjs';

// Sword hand. The shipped strokes kept the blade's path but laid the hilt
// along the open fingers, with the hand turned half a turn on the forearm
// to make the blade point the right way. The blade keeps its path; the
// hand closes around the hilt wherever the arm reaches it most easily.
const sword={side:'r',tool:'Sword',point:'SwordGrip',toward:'SwordTip'};
// The other hand lives on the scabbard, just below its mouth, as a
// swordsman's does: it steadies it at rest and at a run, draws it back off
// the blade, and keeps it still through a cut. The source hung the hand
// free, with the hilt through the wrist, and had to find the scabbard
// again for every draw.
const scabbard={side:'l',tool:'Sheath',at:[.006,.180,0],toward:'SheathMouth',depth:.034,resting:true};
export const scabbardRest={...scabbard,close:.12};
const cut={grip:[sword,scabbard]};

// The trunk carries the cut. Both level strokes were keyed with hips and
// chest turning against the blade: it went to his right while he spun a
// quarter turn to his left, and the arm trailed behind the shoulder. The
// hips are given as [phase, shipped turn, turn wanted], + to his left.
const turned=rows=>rows.map(([t,was,want,pitch=0])=>[t,{yaw:want-was,pitch}]);
const slash={...cut,
  pelvis:turned([[0,-21,-21],[.12,-19,-14],[.3,-8,-8],[.42,4,-14],[.5,22,-18,-3],[.58,44,-22,-7],[.67,61,-25,-10],[.75,71,-26,-11],[.83,78,-27,-11],[.92,84,-27,-11],[1,89,-27,-11]]),
  spine:[[0,{lean:8,twist:0,w:0}],[.12,{lean:16,twist:8,w:1}],[.3,{lean:24,twist:-4,w:1}],[.5,{lean:21,twist:-16,w:1}],[.7,{lean:14,twist:-21}],[1,{lean:9,twist:-21}]],
  head:[[0,{w:0}],[.3,{pitch:-8,yaw:12,w:1}],[.6,{pitch:-6,yaw:34}],[1,{pitch:-4,yaw:38}]]};
const backSlash={...cut,
  pelvis:turned([[0,89,-27,-11],[.08,84,-26,-11],[.17,70,-22,-9],[.25,55,-17,-6],[.33,38,-10,-3],[.42,11,-2],[.5,-12,6,-4],[.58,-20,12,-8],[.67,-25,15,-10],[.75,-29,16,-10],[1,-39,17,-10]]),
  spine:[[0,{lean:9,twist:-21}],[.25,{lean:20,twist:-14}],[.42,{lean:25,twist:2}],[.6,{lean:20,twist:15}],[.78,{lean:12,twist:20}],[1,{lean:8,twist:20}]],
  head:[[0,{pitch:-4,yaw:38}],[.42,{pitch:-10,yaw:2}],[.65,{pitch:-6,yaw:-22}],[1,{pitch:-3,yaw:-28}]]};
// The turn ends facing the target. It used to run on another quarter turn.
const spin={...cut,
  pelvis:turned([[0,-21,-21],[.80,-82,-82],[.83,-62,-68],[.87,-36,-54],[.90,-7,-43,-1],[.93,24,-35,-3],[.97,58,-29,-7],[1,89,-27,-11]]),
  spine:[[0,{w:0}],[.8,{lean:9,twist:4,w:0}],[.93,{lean:10,twist:-10,w:1}],[1,{lean:9,twist:-21,w:1}]],
  head:[[0,{w:0}],[.8,{pitch:-4,yaw:4,w:0}],[1,{pitch:-4,yaw:38,w:1}]]};
// The plunge met the ground bent double, the shoulder a hand's breadth from
// the wrist: the elbow folded shut and stuck up beside the hat. He lands
// with his back up and the arm has room to come down.
const dive={...cut,
  pelvis:[[0,{pitch:0}],[.32,{pitch:0}],[.46,{pitch:-12}],[.72,{pitch:-17}],[.86,{pitch:-7}],[1,{pitch:0}]],
  spine:[[0,{w:0}],[.3,{lean:18,twist:0,w:0}],[.46,{lean:3,twist:-2,w:1}],[.72,{lean:3,twist:-10,w:1}],[.84,{lean:8,twist:-8,w:1}],[1,{lean:15,twist:-4,w:0}]],
  head:[[0,{w:0}],[.32,{pitch:-8,w:0}],[.5,{pitch:2,yaw:4,w:1}],[.72,{pitch:8,yaw:8,w:1}],[1,{pitch:-6,w:0}]]};
const strokes={Slash:slash,BackSlash:backSlash,Spin:spin,Wave:cut,Rush:cut,Dive:dive,RushLand:cut,Guard:cut};

// Drawing: the hand closes on the hilt at the hip as the clip hands the
// sword over (.23) and keeps it; sheathing lets go where the clip returns it.
const draws=Object.fromEntries(['Draw','WaveDraw','RushDraw'].map(name=>[name,{grip:[{...sword,from:0,ramp:.23},scabbard]}]));
const returns=Object.fromEntries(['Recover','RecoverLeft','WaveRecover','RushRecover'].map(name=>[name,{grip:[{...sword,to:.74,ramp:.14},scabbard]}]));

// The run over the shared legs (run.mjs): face up, shoulders turning against the
// hips, and the free arm driving from beside the hip to the breastbone.
const twist=spline([[0,24],[.08,8],[.17,-9],[.25,-18],[.33,-22],[.42,-23],[.5,-20],[.58,-2],[.67,12],[.75,20],[.83,23],[.92,24],[1,24]]);
const ahead=spline([[0,.72],[.08,.42],[.17,.08],[.25,-.14],[.33,-.24],[.42,-.22],[.5,-.02],[.58,.34],[.67,.58],[.75,.70],[.83,.76],[.92,.76],[1,.72]]);
const drive=t=>{const f=ahead(t)/.76;return {at:[.24-.13*Math.max(0,f),-.70+.24*Math.max(0,f)+.05*Math.max(0,-f),ahead(t)],free:.7};};
function run(name){
  const stop=/Stop(\d+)/.exec(name),phase=stop?stopPhase[+stop[1]]:0,keys=Array.from({length:25},(_,i)=>i/24);
  const at=(t,w)=>({t,w,f:(phase+t*(stop?.3:1))%1});
  const rows=stop?[at(0,1),at(.2,.8),at(.45,.3),at(.75,0),at(1,0)]:keys.map(t=>at(t,1));
  return {
    spine:rows.map(({t,w,f})=>[t,{lean:6,twist:twist(f),w}]),
    head:rows.map(({t,w,f})=>[t,{pitch:-7,yaw:-.8*twist(f),w}]),
    arms:{r:rows.map(({t,w,f})=>[t,{...drive(f),w}])}
  };
}
const runs=Object.fromEntries(['Run',...stopPhase.map((_,i)=>'RunStop'+String(i).padStart(2,'0'))].map(name=>[name,run(name)]));
export default {...strokes,...draws,...returns,...runs};
