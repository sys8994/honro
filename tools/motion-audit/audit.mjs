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
// Exit code 1 when a finding is unreviewed or worse than reviewed.
import {auditClips,animatedKinds} from './clips.mjs';
import {reach,regionOf} from './detect.mjs';
import {heroes,runtimePops,scenarios} from './runtime.mjs';
import {reviewed} from './reviewed.mjs';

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

export async function runtimeFindings(kinds=Object.keys(heroes)){
  const out=[];
  for(const kind of kinds.filter(kind=>heroes[kind])){
    for(const [scenario,run] of Object.entries(scenarios)){
      for(const pop of runtimePops(await run(kind)))
        out.push({scope:'runtime',kind,scenario,skill:pop.skill??null,clip:pop.clip,from:pop.from,bone:pop.bone,
          phase:pop.phase,shape:pop.shape,ms2:pop.ms2,sev:pop.sev});
    }
  }
  return out;
}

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
  const findings=[...await clipFindings(kinds.length?kinds:undefined),...await runtimeFindings(kinds.length?kinds:undefined)];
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
  process.exitCode=failures.length?1:0;
}
