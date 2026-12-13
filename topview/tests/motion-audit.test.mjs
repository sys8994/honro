import test from 'node:test';
import assert from 'node:assert/strict';
import {clipFindings,runtimeAudit,judge,gate,handTurnLimit} from '../../tools/motion-audit/audit.mjs';
import {clipAnatomy,anatomyLine} from '../../tools/motion-audit/anatomy.mjs';

// The motion pop gate (character SOP §16.3.1). Any snap, reversal or heading step a
// change introduces must be fixed, or reviewed frame by frame and recorded
// in tools/motion-audit/reviewed.mjs with its reason.
const report=failures=>failures.map(f=>`${f.why}: ${f.scope} ${f.kind} ${f.scenario??''} ${f.skill??''} ${f.clip} ${f.bone} @${f.phase?.toFixed(3)} sev ${f.sev.toFixed(2)}`).join('\n');

test(`every shipped clip stays below sev ${gate} or is reviewed`,async()=>{
  const {failures}=judge(await clipFindings());
  assert.equal(failures.length,0,report(failures));
});

test(`each hero moves, aims and casts in the runtime below sev ${gate} or reviewed, inside its joint ranges`,async()=>{
  const {pops,anatomy,hands}=await runtimeAudit();
  const {failures}=judge(pops);
  assert.equal(failures.length,0,report(failures));
  // CHAR-FINAL motion P0: the composed pose the player sees, not only the clip.
  assert.equal(anatomy.length,0,anatomy.map(anatomyLine).join('\n'));
  assert.equal(hands.length,0,hands.map(f=>`${f.kind} ${f.scenario} ${f.skill??''} ${f.from}→${f.clip} @${f.phase?.toFixed(3)} ${f.hand} ${f.turn.toFixed(0)}° (limit ${handTurnLimit})`).join('\n'));
});

test('no shipped hero clip asks a joint past its range',async()=>{
  const findings=await clipAnatomy();
  assert.equal(findings.length,0,findings.map(anatomyLine).join('\n'));
});
