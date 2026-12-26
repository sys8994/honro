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
// Resting there the palm lies on its outer side and the fingers hang down
// round it, the same way in every clip; chosen for the wrist alone, the hand
// cupped it from below in one clip and lay over it in the next.
export const scabbardRest={...scabbard,close:.55,turn:[-1,0,0]};
const cut={grip:[sword,scabbard]};

// The trunk carries the cut. Both level strokes were keyed with hips and
// chest turning against the blade: it went to his right while he spun a
// quarter turn to his left, and the arm trailed behind the shoulder. The
// hips are given as [phase, shipped turn, turn wanted], + to his left.
// The last pair is the weight going into the cut: hips forward and down.
const turned=rows=>rows.map(([t,was,want,pitch=0,roll=0,fwd=0,drop=0])=>[t,{yaw:want-was,pitch,roll,fwd,drop}]);
const slash={...cut,
  pelvis:turned([[0,-21,-21],[.12,-19,-10,0,0,-.05],[.3,-8,2,-5,-3,.02,.03],[.42,4,-10,-7,-7,.16,.09],[.5,22,-20,-6,-9,.20,.12],[.58,44,-27,-7,-8,.20,.12],[.67,61,-30,-10,-5,.17,.10],[.75,71,-30,-11,0,.12,.07],[.83,78,-29,-11,0,.07,.04],[.92,84,-28,-11,0,.02,.01],[1,89,-27,-11]]),
  spine:[[0,{lean:8,twist:0,w:0}],[.12,{lean:11,twist:12,w:1}],[.3,{lean:16,twist:8,w:1}],[.5,{lean:18,twist:-17,w:1}],[.7,{lean:13,twist:-25}],[1,{lean:9,twist:-21}]],
  head:[[0,{w:0}],[.3,{pitch:-8,yaw:12,w:1}],[.6,{pitch:-6,yaw:34}],[1,{pitch:-4,yaw:38}]]};
const backSlash={...cut,
  pelvis:turned([[0,89,-27,-11],[.08,84,-26,-11],[.17,70,-22,-9],[.25,55,-17,-6],[.33,38,-10,-4],[.42,11,-2,-6],[.5,-12,6,-9],[.58,-20,12,-12],[.67,-25,15,-13],[.75,-29,16,-13],[1,-39,17,-13]]),
  spine:[[0,{lean:9,twist:-21}],[.25,{lean:13,twist:-14}],[.42,{lean:16,twist:2}],[.6,{lean:14,twist:15}],[.78,{lean:10,twist:20}],[1,{lean:8,twist:20}]],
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
// The source swung the blade down through his right side, turned like a mill
// about the wrist: no arm does that, and the elbow was thrown up over the
// shoulder. It comes over the front instead, onto the same contact.
export const strikes={Dive:[[.31],
  [.42,{grip:[-.42,1.50,.44],dir:[-.30,.80,.52]}],
  [.52,{grip:[-.35,1.36,.52],dir:[-.16,.10,.98]}],
  [.62,{grip:[-.30,1.13,.49],dir:[-.03,-.58,.81]}],[.72]]};
const strokes={Slash:slash,BackSlash:backSlash,Spin:spin,Wave:cut,Rush:cut,Dive:{...dive,grip:[{...sword,resting:true},scabbard]},RushLand:cut,Guard:cut};

// Drawing: the hand closes on the hilt at the hip as the clip hands the
// sword over (.23) and keeps it; sheathing lets go where the clip returns it.
const draws=Object.fromEntries(['Draw','WaveDraw','RushDraw'].map(name=>[name,{grip:[{...sword,from:0,ramp:.23},scabbard]}]));
const back={grip:[{...sword,to:.74,ramp:.14},scabbard]};
// The strokes above end turned with the blade; so do their recoveries begin,
// and the trunk only unwinds from there to the stance he sheathes in.
const recover={...back,
  pelvis:turned([[0,89,-27,-11],[.05,76,-27,-10],[.1,48,-27,-8],[.15,26,-26,-6],[.2,11,-25,-4],[.25,-12,-23,-2],[.3,-20,-22],[.35,-21,-21],[1,0,0]]),
  spine:[[0,{lean:9,twist:-21,w:1}],[.2,{lean:9,twist:-14,w:1}],[.4,{lean:9,twist:0,w:0}]],
  head:[[0,{pitch:-4,yaw:38,w:1}],[.2,{pitch:-3,yaw:26,w:1}],[.4,{pitch:-3,yaw:4,w:0}]]};
const recoverLeft={...back,
  pelvis:turned([[0,-39,17,-13],[.05,-36,16,-12],[.1,-33,11,-10],[.15,-29,2,-7],[.2,-22,-9,-3],[.25,-21,-16,-1],[.32,-21,-21],[1,0,0]]),
  spine:[[0,{lean:8,twist:20,w:1}],[.2,{lean:9,twist:8,w:1}],[.4,{lean:9,twist:0,w:0}]],
  head:[[0,{pitch:-3,yaw:-28,w:1}],[.2,{pitch:-3,yaw:-10,w:1}],[.4,{pitch:-3,yaw:4,w:0}]]};
const returns={Recover:recover,RecoverLeft:recoverLeft,WaveRecover:back,RushRecover:back};

// The run over the shared legs (run.mjs): face up, shoulders turning against the
// hips, and the free arm driving from beside the hip to the breastbone.
const twist=spline([[0,24],[.08,8],[.17,-9],[.25,-18],[.33,-22],[.42,-23],[.5,-20],[.58,-2],[.67,12],[.75,20],[.83,23],[.92,24],[1,24]].map(([t,v])=>[t,v*.7]));
const ahead=spline([[0,.72],[.08,.42],[.17,.08],[.25,-.14],[.33,-.24],[.42,-.22],[.5,-.02],[.58,.34],[.67,.58],[.75,.70],[.83,.76],[.92,.76],[1,.72]]);
// Behind him the hand stays low beside the hip, so the elbow swings back
// under the shoulder; in front the forearm comes up level.
const drive=t=>{const f=ahead(t)/.76,fore=Math.max(0,f),aft=Math.max(0,-f)/.32;
  return {at:[.24-.09*fore,-.74+.33*fore-.05*aft,.10+.46*fore-.20*aft],free:.7};};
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
