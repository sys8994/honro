// Findings at or above the audit gate that were looked at frame by frame
// (60 Hz filmstrip of the clip, or the runtime frames around the event)
// and kept, each with the reason. `max` is the severity when reviewed plus
// a small margin: a change that makes it worse fails the audit again.
// Fields: scope clip|runtime, kind, clip, bone ('*' for any), optional
// phase (±.06), skill, from. The audit CLI lists entries nothing matches
// any more; delete those.
const impact='landing impact: the pelvis drops onto the legs in one frame, as a hard landing should';

export const reviewed=Object.freeze([
  // Authored impacts.
  {scope:'clip',kind:'seolo',clip:'LandHard',bone:'pelvis',phase:.143,max:3.6,reason:impact},
  {scope:'clip',kind:'sodan',clip:'LandHard',bone:'pelvis',phase:.143,max:4.1,reason:impact},
  {scope:'clip',kind:'hwigyeom',clip:'RushRecover',bone:'SwordTip',phase:.05,max:3.7,
    reason:'rush recovery: the blade twirl starts; arm and body stay continuous'},
  {scope:'runtime',kind:'hwigyeom',clip:'Rush',bone:'root',max:12.6,
    reason:'HPX rush takeoff and landing: the body itself is launched and stopped by the engine'},
  {scope:'runtime',kind:'hwigyeom',clip:'RushLand',bone:'head',max:3.5,reason:impact},
  {scope:'runtime',kind:'hwigyeom',clip:'RushRecover',bone:'SwordTip',phase:.05,max:3.7,
    reason:'rush recovery: the blade twirl starts; arm and body stay continuous'},
  {scope:'runtime',kind:'hwigyeom',clip:'DownSlash',bone:'*',skill:'S05',max:7.5,
    reason:'overhead chop: raised slowly, then the whole trunk drops with the blade in four frames; the arc is unbroken and meets its marker level in front'},
  {scope:'clip',kind:'hwigyeom',clip:'Combo',bone:'lowerarm_r',phase:.328,max:3.5,
    reason:'the second cut of three snaps the forearm over; the blade keeps its path'},
  {scope:'runtime',kind:'hwigyeom',clip:'Start',bone:'calf_r',max:3.8,
    reason:'first push-off step: the knee bends onto the planted foot'},
  {scope:'runtime',kind:'hwigyeom',clip:'Spin',bone:'SwordTip',skill:'S05',max:3.9,
    reason:'spin follow-through: the blade sweeps its full circle in .34 s; the arc is continuous'}
]);
