import test from 'node:test';
import assert from 'node:assert/strict';
import {clipFindings,runtimeFindings,judge,gate} from '../../tools/motion-audit/audit.mjs';

// The motion pop gate (character SOP §16.3.1). Any snap, reversal or heading step a
// change introduces must be fixed, or reviewed frame by frame and recorded
// in tools/motion-audit/reviewed.mjs with its reason.
const report=failures=>failures.map(f=>`${f.why}: ${f.scope} ${f.kind} ${f.scenario??''} ${f.skill??''} ${f.clip} ${f.bone} @${f.phase?.toFixed(3)} sev ${f.sev.toFixed(2)}`).join('\n');

test(`every shipped clip stays below sev ${gate} or is reviewed`,async()=>{
  const {failures}=judge(await clipFindings());
  assert.equal(failures.length,0,report(failures));
});

test(`each hero moves, aims and casts in the runtime below sev ${gate} or reviewed`,async()=>{
  const {failures}=judge(await runtimeFindings());
  assert.equal(failures.length,0,report(failures));
});
