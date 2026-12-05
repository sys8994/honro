import assert from 'node:assert/strict';
import {runtime,battlefield} from '../game/tests/helpers.mjs';

const g=await runtime({legacyMaps:false}),C=g.HONRO_CORE;
const profiles={ghost:[.60,.65,1.20],shade:[.68,.80,1.15],lantern:[.65,.68,1.22]};
const vector=(form,qi,soul)=>({form,qi,soul});
for(let stage=1;stage<=10;stage++){
 const {b,st,e}=battlefield(g,stage);
 assert(!e.heroesAlive().some(u=>u.cls==='occultist'));
 for(const [kind,expected] of Object.entries(profiles)){
  const unit=g.HonroWorld.createEnemy(b,st,1000,kind,10,1000,true);
  assert.deepEqual(Object.values(C.defenseForUnit(unit)),expected);
  assert(C.existenceMultiplier(C.ATTACK_EXISTENCE.A01,unit)>.60);
  assert.equal(unit.elite,stage!==1);
 }
}
const battle={mode:'campaign',honroStage:8};
for(const [honroVariant,expected] of Object.entries(profiles)){
 const unit={side:1,honroVariant,existenceShift:{form:.08},manifested:true,formDamageTakenBonus:.12};
 C.configureExistenceDefense(battle,unit);
 assert.equal(C.effectiveDefenseForUnit(unit).form,expected[0]+.08+.12);
 unit.side=0;
 assert.deepEqual(Object.values(C.defenseForUnit(unit)),expected);
 C.configureExistenceDefense({...battle,honroMapOrigin:'workshop'},unit);
 assert.equal(C.defenseForUnit(unit),C.MONSTER_EXISTENCE[honroVariant]);
 unit.existenceDefense=vector(.11,.22,.33);
 C.configureExistenceDefense(battle,unit);
 assert.equal(C.defenseForUnit(unit),unit.existenceDefense);
}
for(const kind of ['human','hound','boar','stag','guard','bow','crossbow','slinger','leaper','golem']){
 const response=C.existenceMultiplier(C.ATTACK_EXISTENCE.O01,{side:1,honroVariant:kind});
 assert(response>=.45&&response<=.65,`${kind}: ${response}`);
}
assert.deepEqual(Object.values(C.defenseForUnit({side:0,role:'human'})),[1,1,.88]);
assert.deepEqual(Object.values(C.defenseForUnit({side:2,role:'dummy'})),[1,1,1]);
assert.deepEqual(Object.values(C.defenseForUnit({side:1,honroPossessed:true,honroVariant:'picks'})),[1,.80,.85]);
console.log('PASS: Act 1 recruit boundary, dynamic spirits, possession, explicit overrides and O01 material response');
