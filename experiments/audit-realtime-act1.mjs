// Run from the repository, never from the standalone game. The report
// separates byte identity from a tested port and from a realtime change.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {heroes} from '../topview/src/roam/atlas.mjs';
import {spells,passives} from '../topview/src/roam/combat.mjs';
import {C} from '../topview/src/roam/field.mjs';
import {attackProfile} from '../topview/src/hpx-attacks.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}).trim();
const ref=process.argv[2]||'a4b48b10c0ab86ccfd9834802f1595631798aa86';
const master=git('rev-parse','--verify',ref+'^{commit}');
const native=JSON.parse(git('show',master+':topview/generated/native.json'));
const core=native.modules.find(name=>name.startsWith('topview/generated/core.'));
assert.ok(core&&readFileSync(root+'topview/src/roam/field.mjs','utf8').includes(core.slice(8)));
const identical=[core,'shared/runtime/content.js','shared/runtime/world.js','game/config/progression.json',
  'topview/ui4.css','topview/assets/ui4','topview/assets/world3d/vfx','topview/assets/projectiles/vfx1',
  ...['engine','hpx-attacks','hpx-parameters','hpx-scenery','hpx-fire','world3d-combat','world3d-collision',
    'world3d-projectiles','world3d-guide-ribbon','world3d-charge-vfx','world3d-tool-vfx','world3d-hit-vfx',
    'world3d-vfx-flight','world3d-vfx-lightning','world3d-vfx-profile','stance-presence','aim-instrument']
    .map(id=>'topview/src/'+id+'.mjs')];
const rows=[];
for(const [i,hero] of heroes.entries()){
  assert.equal(spells[i].length,16);assert.equal(passives[i].length,5);
  for(const skill of [...spells[i],...passives[i]]){
    const {id,name,passive,basic,ultimate}=skill;
    assert.equal(C.SKILLS[id],skill);
    assert.equal(C.CLASSES[skill.cls].person,hero.name);
    identical.push('shared/assets/skill-icons/v1/'+id+'.webp');
    const effect=passive?'상시':attackProfile(id).type;
    const mode=passive?'상시':skill.mode;
    rows.push([hero.name,id,name,mode,passive?'해제 또는 1–8':basic||ultimate?'1':'1–8',effect]);
  }
}
assert.equal(new Set(rows.map(r=>r[1])).size,84);
for(const file of identical)assert.ok(git('ls-tree',master,'--',file),file);
assert.equal(git('diff','--name-only',master,'--',...identical),'');
console.log('기준 '+master+' · 원본 파일 또는 디렉터리 '+identical.length+'개 일치 · 기예 '+rows.length+'종');
console.log('\n| 동행 | ID | 기예 | 원본 방식 | 설정 가능한 성 | HPX 충격 유형 |\n|---|---|---|---|---|---|');
for(const row of rows)console.log('| '+row.join(' | ')+' |');
