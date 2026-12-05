import assert from 'node:assert/strict';
import {appHarness,plain,report} from './app-regression-helpers.mjs';
const h=await appHarness(),{g,C}=h,rows=[];
const oldProfiles={ghost:{form:.65,qi:1.05,soul:1.32},shade:{form:.72,qi:1.05,soul:1.28},lantern:{form:.70,qi:1.10,soul:1.34}};
for(const stage of [7,8,9,10,11,18,22]){
 const profile=h.profileThrough(stage-1),fresh=h.load(profile);
 fresh.launch(stage);h.finish(fresh);
 const b=plain(fresh.engine.b);
 const targets=b.units.filter(u=>u.side===1&&!u.boss&&!u.honroMidboss&&!u.honroFinalBoss);
 const spirit=targets.find(u=>oldProfiles[u.honroVariant||u.honroType])||targets[0];
 spirit.hp=Math.min(47,spirit.hp);spirit.acted=true;spirit.mark=2;spirit.existenceShift={form:.03,qi:-.02};
 const explicit=targets.find(u=>u!==spirit);explicit.existenceDefense={form:.41,qi:.72,soul:1.12};
 b.round=4;b.honroState.flags['defense-save-probe']=true;
 g.HonroStageRules.sanitizeStageBattle(b); // settle existing independent geometry migration before snapshot
 for(const u of b.units)C.migrateEnemySkills(u); // independent existing save skill-ID migration
 const fields=['id','hp','maxHp','x','y','vx','vy','acted','mark','armor','loadout','ranks','cooldowns','existenceShift','honroVariant','honroType','dead'];
 const state=unit=>plain(Object.fromEntries(fields.filter(k=>unit[k]!==undefined).map(k=>[k,unit[k]])));
 const before=targets.map(state),defenses=targets.map(u=>plain(C.defenseForUnit(u)));
 const old=oldProfiles[spirit.honroVariant||spirit.honroType];
 if(stage<=10&&old){
  spirit.existenceDefense=old;spirit.honroAct1DefenseRevision=1;
  delete spirit.existenceCampaignSpirit;delete spirit.honroExistenceDefenseVersion;
 }
 if(stage>10&&spirit.honroAct2){
  spirit.existenceDefense=spirit.honroSpirit?{form:.06,qi:.40,soul:1.32}:{form:1,qi:.95,soul:.82};
  delete spirit.honroExistenceDefenseVersion;
 }
 profile.honroBattle=plain(b);profile.honroStage=stage;const app=h.load(profile);app.continue();
 for(let n=0;n<3;n++){
  assert.deepEqual(targets.map(u=>state(app.engine.unit(u.id))),before,'Saved combat state unchanged '+stage);
  assert.deepEqual(plain(app.engine.unit(explicit.id).existenceDefense),{form:.41,qi:.72,soul:1.12});
  assert.equal(app.engine.b.round,4);assert.equal(app.engine.b.honroState.flags['defense-save-probe'],true);
  assert.deepEqual(targets.map(u=>plain(C.defenseForUnit(app.engine.unit(u.id)))),defenses);
  app.export();await h.import(await h.exported());app.continue();
 }
 rows.push({stage,repeatImports:3,hp:spirit.hp,explicitOverridePreserved:true});
}
await report('act1-defense-resume',rows);console.log('PASS actual App Continue/export/import x3: Act 1 default profiles, explicit defense, HP/status/position and later acts');
