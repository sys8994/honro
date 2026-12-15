// Motion pop audit: every shipped clip, then each hero through the game's
// own runtime path (locomotion, aim, signature skills). A finding is a
// snap or reversal at `gate` times a body region's reach, or a heading
// step above 20° in one display frame. Each finding must match a reviewed
// entry in reviewed.mjs and stay within its recorded severity.
//
//   node tools/motion-audit/audit.mjs            all kinds, gate check
//   node tools/motion-audit/audit.mjs hwigyeom   one kind (clip + runtime)
//   node tools/motion-audit/audit.mjs --all      also list findings below the gate
//
// The four heroes are also checked for anatomy (anatomy.mjs: every clip and
// every runtime frame inside the joint ranges) and for a hand spinning on
// its arm across a transition. Neither has a reviewed list.
//
// Exit code 1 when a finding is unreviewed or worse than reviewed, a joint
// is past its range, or a hand turns more than handTurnLimit in a frame.
import {auditClips,animatedKinds} from './clips.mjs';
import {auditLight,lightKinds} from './light.mjs';
import {auditCreature,creatureKinds} from './creature.mjs';
import {reach,regionOf} from './detect.mjs';
import {heroes,runtimePops,scenarios} from './runtime.mjs';
import {reviewed} from './reviewed.mjs';
import {clipAnatomy,runtimeAnatomy,anatomyLine,heroKinds} from './anatomy.mjs';

export const gate=3;
const near=.06;

const clipFinding=(row,event)=>({scope:'clip',kind:row.kind,clip:row.clip,bone:event.bone,phase:event.phase,
  shape:event.shape,ms2:event.ms2,sev:event.ms2/reach[regionOf(event.bone)]});

export async function clipFindings(kinds=animatedKinds()){
  const out=[];
  for(const kind of kinds)for(const row of await auditClips(kind))for(const event of row.events){
    if(event.shape==='snap'||event.shape==='reversal')out.push(clipFinding(row,event));
  }
  return out;
}

// One pass through every runtime scenario: pops, anatomy and hand turn.
export async function runtimeAudit(kinds=Object.keys(heroes)){
  const pops=[],anatomy=[],hands=[];
  for(const kind of kinds.filter(kind=>heroes[kind])){
    for(const [scenario,run] of Object.entries(scenarios)){
      const frames=await run(kind);
      for(const pop of runtimePops(frames))
        pops.push({scope:'runtime',kind,scenario,skill:pop.skill??null,clip:pop.clip,from:pop.from,bone:pop.bone,
          phase:pop.phase,shape:pop.shape,ms2:pop.ms2,sev:pop.sev});
      anatomy.push(...runtimeAnatomy(kind,scenario,frames));
      hands.push(...handTurns(kind,scenario,frames));
    }
  }
  return {pops,anatomy,hands};
}
export const runtimeFindings=async kinds=>(await runtimeAudit(kinds)).pops;

// A hand's turn against the body in one display frame. Two clips can meet
// at one wrist position with the arm rolled differently in its sleeve; the
// crossfade then spins the hand without any bone leaving its place, which
// neither the pop audit (positions) nor the anatomy audit (each frame alone) sees.
export const handTurnLimit=45;
export function handTurns(kind,scenario,frames){
  const out=[];
  for(let i=1;i<frames.length;i++){
    const a=frames[i-1],b=frames[i];
    if(!a?.hands||!b?.hands)continue;
    for(const side of ['l','r']){
      if(!a.hands[side]||!b.hands[side])continue;
      const turn=a.hands[side].angleTo(b.hands[side])*180/Math.PI;
      if(turn>handTurnLimit)out.push({scope:'runtime',kind,scenario,skill:b.skill??null,clip:b.clip,from:a.clip,phase:b.phase,hand:`hand_${side}`,turn});
    }
  }
  return out;
}
const handLine=f=>`${f.scope.padEnd(7)} ${f.kind.padEnd(10)} ${(f.scenario??'').padEnd(10)} ${(f.skill??'').padEnd(4)} `+
  `${String(f.clip).padEnd(13)} ${f.hand.padEnd(6)} @${(f.phase??0).toFixed(3)} turns ${f.turn.toFixed(0)}° in one frame`;

// The reviewed entry that covers a finding, if any.
export function reviewFor(finding){
  return reviewed.find(entry=>entry.scope===finding.scope&&entry.kind===finding.kind&&
    (entry.clip===finding.clip)&&(entry.bone==='*'||entry.bone===finding.bone)&&
    (entry.skill===undefined||entry.skill===finding.skill)&&
    (entry.phase===undefined||Math.abs(entry.phase-finding.phase)<=near)&&
    (entry.from===undefined||entry.from===finding.from));
}

export function judge(findings){
  const gated=findings.filter(finding=>finding.bone==='yaw'||finding.sev>=gate);
  const failures=[];
  for(const finding of gated){
    const entry=finding.bone==='yaw'?null:reviewFor(finding);
    if(!entry)failures.push({...finding,why:'unreviewed'});
    else if(finding.sev>entry.max)failures.push({...finding,why:`above reviewed ${entry.max}`});
  }
  return {gated,failures};
}

const line=f=>`${f.scope.padEnd(7)} ${f.kind.padEnd(10)} ${(f.scenario??'').padEnd(10)} ${(f.skill??'').padEnd(4)} `+
  `${String(f.clip).padEnd(13)} ${f.bone.padEnd(11)} @${(f.phase??0).toFixed(3)} ${f.shape.padEnd(8)} `+
  `${f.ms2.toFixed(0).padStart(5)}${f.bone==='yaw'?'°':' m/s²'} sev ${f.sev.toFixed(2)}`;

if(import.meta.url===`file://${process.argv[1]}`){
  const args=process.argv.slice(2),all=args.includes('--all'),kinds=args.filter(arg=>!arg.startsWith('--'));
  const pick=kinds.length?kinds:undefined,runtime=await runtimeAudit(pick);
  const findings=[...await clipFindings(pick),...runtime.pops];
  // Anatomy has no reviewed list: a joint past its range is fixed, not accepted.
  const anatomy=[...await clipAnatomy(pick?pick.filter(kind=>heroKinds.includes(kind)):heroKinds),...runtime.anatomy];
  const {gated,failures}=judge(findings);
  const shown=all?findings:gated;
  for(const f of shown.sort((a,b)=>b.sev-a.sev)){
    const entry=f.bone==='yaw'?null:reviewFor(f),fail=failures.includes(f)||failures.some(x=>x.scope===f.scope&&x.kind===f.kind&&x.clip===f.clip&&x.bone===f.bone&&x.phase===f.phase&&x.sev===f.sev);
    console.log(`${fail?'FAIL':entry?'ok  ':'    '} ${line(f)}${entry?`  [${entry.reason}]`:''}`);
  }
  // A reviewed entry nothing matches any more is stale: delete it.
  if(!kinds.length)for(const entry of reviewed)if(!gated.some(f=>reviewFor(f)===entry))
    console.log(`stale reviewed entry: ${entry.scope} ${entry.kind} ${entry.clip} ${entry.bone}`);
  console.log(`\n${findings.length} findings, ${gated.length} at or above sev ${gate}, ${failures.length} failing`);
  for(const f of anatomy)console.log(`FAIL ${anatomyLine(f)}`);
  for(const f of runtime.hands)console.log(`FAIL ${handLine(f)}`);
  console.log(`${anatomy.length} joints past their range, ${runtime.hands.length} hand turns above ${handTurnLimit}° a frame`);
  let issues=0;
  for(const [label,roster,audit] of [['Light humanoids',lightKinds,auditLight],['Creatures',creatureKinds,auditCreature]]){
    let models=0,clips=0,frames=0,errors=0;
    for(const kind of roster.filter(k=>!pick||pick.includes(k))){
      const result=await audit(kind);
      models++;clips+=result.clips;frames+=result.frames;errors+=result.failures.length;
      for(const f of result.failures)console.log('FAIL',label,JSON.stringify(f));
    }
    if(models)console.log(label,models,'models,',clips,'clips,',frames,'frames including blends,',errors,'failing');
    issues+=errors;
  }
  process.exitCode=failures.length||anatomy.length||runtime.hands.length||issues?1:0;
}
