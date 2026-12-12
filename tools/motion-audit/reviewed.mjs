// Findings at or above the audit gate that were looked at frame by frame
// (60 Hz filmstrip of the clip, or the runtime frames around the event)
// and kept, each with the reason. `max` is the severity when reviewed plus
// a small margin: a change that makes it worse fails the audit again.
// Fields: scope clip|runtime, kind, clip, bone ('*' for any), optional
// phase (±.06), skill, from. Remove an entry when its clip is re-authored.
const impact='landing impact: the pelvis drops onto the legs in one frame, as a hard landing should';
const strike='monster strike: the head lunges and stops on its target';

export const reviewed=Object.freeze([
  // Authored impacts and strikes.
  {scope:'clip',kind:'seolo',clip:'LandHard',bone:'pelvis',phase:.143,max:3.6,reason:impact},
  {scope:'clip',kind:'damheo',clip:'LandHard',bone:'pelvis',phase:.143,max:4.0,reason:impact},
  {scope:'clip',kind:'sodan',clip:'LandHard',bone:'pelvis',phase:.143,max:4.1,reason:impact},
  {scope:'clip',kind:'hound',clip:'Attack',bone:'head',max:6.0,reason:strike},
  {scope:'clip',kind:'crow',clip:'Attack',bone:'head',max:6.0,reason:strike},
  {scope:'clip',kind:'bat',clip:'Attack',bone:'head',max:4.8,reason:strike},
  {scope:'clip',kind:'sodan',clip:'Curse',bone:'lowerarm_r',max:4.0,
    reason:'curse gesture: the forearm whips out and back twice; symmetric and ends at rest'},
  {scope:'runtime',kind:'sodan',clip:'Curse',bone:'*',skill:'O06',max:4.1,
    reason:'curse gesture: the forearm whips out and back twice; symmetric and ends at rest'},
  {scope:'clip',kind:'hwigyeom',clip:'WaveDraw',bone:'SwordTip',phase:.94,max:4.0,
    reason:'wave draw: the blade flicks into the release guard; arm and body stay continuous'},
  {scope:'runtime',kind:'hwigyeom',clip:'WaveDraw',bone:'SwordTip',skill:'S09',max:3.7,
    reason:'wave draw: the blade flicks into the release guard; arm and body stay continuous'},
  {scope:'clip',kind:'hwigyeom',clip:'RushRecover',bone:'SwordTip',phase:.05,max:3.7,
    reason:'rush recovery: the blade twirl starts; arm and body stay continuous'},
  {scope:'runtime',kind:'seolo',clip:'Release',bone:'*',max:4.3,
    reason:'loose: the bow hand kicks forward as the string goes; authored follow-through'},
  {scope:'runtime',kind:'hwigyeom',clip:'Rush',bone:'root',max:7.9,
    reason:'HPX rush takeoff and landing: the body itself is launched and stopped by the engine'},
  {scope:'runtime',kind:'hwigyeom',clip:'Start',bone:'calf_r',max:3.8,
    reason:'first push-off step: the knee bends onto the planted foot'},

  // Known authoring defects. They need the clip re-authored in Blender;
  // a load-time repair either did not hold up on screen or would hide them.
  {scope:'clip',kind:'seolo',clip:'Cancel',bone:'hand_r',phase:.983,max:6.6,
    reason:'DEFECT: right forearm roll flips 160-170° per key from .83 to the end; needs re-authoring'},
  {scope:'clip',kind:'damheo',clip:'PlantDraw',bone:'*',max:4.8,
    reason:'DEFECT: left elbow kinks at .33 and the hand rises late at .83; needs re-authoring'},
  {scope:'runtime',kind:'damheo',clip:'PlantDraw',bone:'*',skill:'M07',max:4.3,
    reason:'DEFECT: left elbow kinks at .33 and the hand rises late at .83; needs re-authoring'},
  {scope:'runtime',kind:'hwigyeom',clip:'Spin',bone:'*',skill:'S05',max:20,
    reason:'DEFECT: HPX gives the spin .25 s windup and .13 s follow-through; the clip authors 1.04 s, so it plays at 2-5x speed. Needs a spin authored for that timing'}
]);
