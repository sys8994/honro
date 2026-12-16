import test from 'node:test';
import assert from 'node:assert/strict';
import {C,arena,encounter,groupTurn,answer} from './monster-ai-fixture.mjs';

test('a target vertically clear of the published burst or lane escapes without a hit',()=>{
  for(const id of ['bridgeWarden','naruWarden','HSH02','HWD02']){
    const q=encounter(id),{e,b,hero,foe}=q;
    groupTurn(q);answer(q);
    e.worldBodies.place(hero,{x:12.5,y:12,z:3.6},true);
    b.round++;foe.acted=false;Object.assign(b,{phase:"enemy",side:1,active:foe.id,turnAge:.5});
    e.enemyAction(foe);
    assert.equal(hero.hp,hero.maxHp,id);
  }
});

test('a support link cannot cross a rock wall or a separated high ledge',()=>{
  for(const high of [false,true,null]){
    const walls=high!==false?[]:[{id:'stone',kind:'rock',material:'rock',surfaceId:'stone',landable:false,
      points:[11,2,0,11,22,0,11,2,4,11,2,4,11,22,0,11,22,4]}];
    const {e,foe,b,hero}=arena('shade',walls);
    const mate=structuredClone(foe);mate.id='mate';delete mate.hpx;b.units.push(mate);
    e.worldBodies.place(mate,{x:12,y:12,z:high?6:0},true);
    foe.honroMonsterVariant='captain';
    b.round=1;mate.acted=false;
    assert.equal(e.tryEnemySpecialAction(foe,hero),high===null);
    assert.equal(!!mate.shield,high===null);
  }
});
