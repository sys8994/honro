import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {attackImpulse} from '../src/hpx-attacks.mjs';
import {elevationBounds} from '../src/world3d-combat.mjs';

// 2026-12-13 user balance: Full 3D spreads monsters out, so player area attacks
// reach farther, Hwigyeom's rushes carry farther and steeper, and A05's knockback
// grows faster with its 경지.
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
const near=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<=eps,`${a} vs ${b}`);

test('blast-radius area skills cast 25% wider for the player, not for monsters',()=>{
  for(const [id,cls] of [['M06','mage'],['M04','mage'],['A07','archer'],['O10','occultist'],['S04','knight']]){
    const s=C.SKILLS[id],hero=C.makeUnit(cls,0,0,0,{ranks:{[id]:1}}),foe=C.makeUnit(cls,1,0,0,{});
    const e=Object.create(C.Engine.prototype);e.b={honroMonsterReworkRevision:0};
    const mine=e.effective(s,hero).radius,theirs=e.effective(s,foe).radius;
    near(mine/theirs,C.FULL3D_AREA_SCALE*(cls==='mage'&&s.branch==='gourd'?C.MAGE_AREA_SCALE:1),1e-6);
  }
  assert.equal(C.FULL3D_AREA_SCALE,1.25);
  assert.equal(C.full3dAreaScale('A01'),1);
  near(C.CHAIN_ARROW_REACH,325);near(C.BREAK_ARROW_SHOCK_RADIUS,87.5);
  near(C.waveArcDimensions(1).radius,187.5);near(C.baguaRadius(1),275);
  assert.equal(C.thunderGourdRadius(1),325);
});

test('wide sword arcs reach 20% farther while the basic slash keeps its reach',()=>{
  const u=C.makeUnit('knight',0,0,0,{ranks:{}});
  near(C.meleeRange(u,C.SKILLS.S03,0)/C.SKILLS.S03.radius,1.2,1e-9);
  near(C.meleeRange(u,C.SKILLS.S05,0)/C.SKILLS.S05.radius,1.2,1e-9);
  near(C.meleeRange(u,C.SKILLS.S00,0),C.SKILLS.S00.radius);
});

test('Hwigyeom rushes carry at least 24% farther and aim -45..80 degrees',()=>{
  const flat=(v,g,deg)=>v*v*Math.sin(2*deg*Math.PI/180)/g;
  for(const [id,old] of [['S01',9],['S04',9.2],['S06',9.5],['S13',9.2]]){
    const p=C.spatialPolicy(C.SKILLS[id]);
    assert.ok(flat(p.speedMax,p.gravity,p.altitude)/flat(old,9.81,p.altitude)>=1.24,id);
    assert.ok(p.speedMax/old<=1.07,`${id} lands only slightly faster`);
  }
  const s15=C.spatialPolicy(C.SKILLS.S15);
  assert.ok(s15.speedMax*s15.trigger/(12*.82)>=1.24);
  for(const id of ['S01','S06','S13','S15'])assert.deepEqual(elevationBounds[id],[-45,80]);
  assert.deepEqual(elevationBounds.S04,[-45,85]);
});

test('A05 knockback grows 6% per 경지',()=>{
  const input={skill:'A05',attack:{mode:'arrow',xyz:{vx:12,vy:3,vz:4}},unitAt:{x:2,y:0,z:0},ownerAt:{x:0,y:0,z:0}};
  const one=attackImpulse({...input,rank:1}),eight=attackImpulse({...input,rank:8});
  near(eight.x/one.x,1.42);
});
