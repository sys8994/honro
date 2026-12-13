import {test} from 'node:test';
import assert from 'node:assert/strict';
import {monsterCore,arena,attack,warning,turn} from '../../tests/monster-effects-helpers.mjs';
import {travelSound,footRecipe} from '../src/ui2-rest-audio.mjs';
const {C,E}=await monsterCore();
const signals=q=>q.events.filter(x=>x.fieldAudio).map(x=>x.fieldAudio);

test('real enemy tell, release and target are separate. Cancel never releases',()=>{
  const q=arena(C);attack(E,q);
  const keys=signals(q).map(x=>x.phase);
  for(const k of ['prepare','attack','receive'])assert(keys.includes(k),k);
  const missed=arena(C);warning(E,missed);turn(missed,missed.caster);E.resolveEnemyEffect(missed.e,missed.caster);
  assert.deepEqual(signals(missed).map(x=>x.phase),['prepare']);
});
test('HP loss produces a reaction, once-only death and no corpse damage cues',()=>{
  const q=arena(C),{e,caster:u,hero}=q;
  e.hurt(u,u.hp*.25,hero.id,true);
  assert(signals(q).some(x=>x.phase==='react'));
  for(let i=0;i<2;i++)e.hurt(u,1e6,hero.id,true);
  assert.equal(signals(q).filter(x=>x.phase==='death').length,1);
});
test('equipment and passive receipts survive the caster scope only on actual activation',()=>{
  for(const on of [false,true]){
    const q=arena(C),{e,hero:u,caster}=q;
    u.focus=u.maxFocus=100;
    u.equipmentIds=on?[C.EQUIPMENT_ITEMS.find(i=>i.effectId==='co_low_mp').itemId]:[];
    const shot={owner:caster.id,vx:1,vy:0,skill:'HSH01',shot:1};
    for(let i=0;i<2;i++)C.gearGuard(e,u,caster.id,shot,30);
    assert.equal(signals(q).filter(x=>x.skill==='co_low_mp').length,Number(on));
    const actor=C.makeUnit('mage',0,100,100,{id:'magic',ranks:{MP05:on?4:0}});
    q.b.units.push(actor);
    e.audioScope(actor.id,'M02',4,()=>C.beginPlayerCast(e,actor,C.SKILLS.M02,500));
    assert.equal(signals(q).filter(x=>x.skill==='MP05').length,Number(on));
  }
});
test('motion cues use real surface, travel, flight and slip gates',()=>{
  const m={tick:10,time:1,gait:.64,gaitTravel:.08,locomoting:true,velocity:{x:2,y:0,z:0},travel:.08,ground:{material:'wood'}};
  const state={soundGait:.56};
  assert.equal(travelSound(state,m,'hound').strike,1);
  assert(!travelSound(state,m,'hound'));
  assert.equal(travelSound({},{...m,flying:true},'bat').asset,'enemy_wing');
  assert(!travelSound({},{...m,flying:true,velocity:{x:0,y:0,z:0}},'bat'));
  assert.equal(travelSound({},{...m,slip:true},'hound').asset,'scrape');
  assert(!travelSound({},{...m,slip:true,placement:{tick:10,teleport:true}},'hound'));
  for(const [material,asset] of Object.entries({ice:'shale',wetWood:'slosh',wood:'timber',metal:'enemy_clatter'}))
    assert.equal(footRecipe({...m,ground:{material}}).asset,asset);
});
