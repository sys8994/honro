import assert from 'node:assert/strict';
import {test} from 'node:test';
import {attackProfile} from '../src/hpx-attacks.mjs';
import {C,monsterCases,fixture,trace,launch,finish,copy,near} from './monster-momentum-fixture.mjs';

// Real registered/compatible monster receiver controllers on finite support.
// Prepared enemyAction input and stationary paired receivers isolate the
// projectile/HP boundary. They do not establish campaign AI choices or art.
test('only the five authored physical profiles opt into a blast-carried direct contact',()=>{
  for(const row of monsterCases){
    const profile=attackProfile(row.id);
    assert.equal(profile.type,'momentum');assert.equal(profile.amount,row.mass);
    assert.equal(profile.directBlastContact,true);
  }
  for(const id of Object.keys(C.SKILLS).filter(id=>/^L?A\d\d$/.test(id)))
    assert.equal(attackProfile(id).directBlastContact,undefined,id+' must not gain an implicit exception');
});

for(const row of monsterCases){
  test(row.id+' actual collision delivers one momentum impulse and leaves surrounding damage without J',()=>{
    const f=fixture(row),t=trace(f);launch(f);finish(f,t);
    const direct=t.hits.filter(h=>h.direct),splash=t.hits.filter(h=>!h.direct);
    assert.equal(direct.length,1);
    assert.ok(splash.length>0,'The fixture must include actual surrounding damage, not a fabricated receiver call');
    assert.equal(t.j.length,1);
    const receipt=t.j[0],hit=direct[0];
    assert.equal(receipt.target,hit.directId);
    assert.equal(receipt.origin.owner,'caster');assert.equal(receipt.origin.skill,row.id);
    assert.equal(receipt.origin.shot,hit.shot);
    assert.deepEqual(receipt.attack,hit.snapshot.attack);assert.deepEqual(receipt.defense,hit.snapshot.defense);
    near(receipt.coupling,hit.snapshot.coupling);
    for(const axis of ['x','y','z']){
      const invMass=f.e.worldBodies.profile(f.e.unit(receipt.target)).invMass;
      near(receipt.base[axis],row.mass/(1+row.mass*invMass)*hit.velocity[axis]);
      near(receipt.final[axis],receipt.base[axis]*receipt.coupling);
    }
    assert.ok(splash.every(h=>!t.j.some(j=>j.target===h.target)));
  });

  test(row.id+' uses the actual zero or amplified damage snapshot once',()=>{
    for(const value of [0,2]){
      const f=fixture(row,{defense:{form:value,qi:value,soul:value}}),t=trace(f);
      launch(f);finish(f);
      assert.equal(t.j.length,1);
      const receipt=t.j[0],hit=t.hits.find(h=>h.direct);
      assert.ok(hit);near(receipt.coupling,value);
      assert.deepEqual(receipt.attack,hit.snapshot.attack);assert.deepEqual(receipt.defense,hit.snapshot.defense);
      for(const axis of ['x','y','z'])near(receipt.final[axis],receipt.base[axis]*value);
      if(!value)assert.deepEqual(f.e.worldBodies.get(f.e.unit(receipt.target)).velocity,{x:0,y:0,z:0});
    }
  });

  test(row.id+' preserves the same actual contact, damage, origin and J through a split simulation',()=>{
    const f=fixture(row);launch(f);
    f.e.stepProjectile(f.b.projectiles[0],1/30);
    assert.ok(f.b.projectiles.length,'Save before the genuine collision');
    const saved=copy(f.b);
    const resumed=fixture(row,{saved}),a=trace(f),b=trace(resumed);
    finish(f,a);finish(resumed,b);
    assert.deepEqual(b.path,a.path);assert.deepEqual(b.phases,a.phases);
    assert.deepEqual(b.hits,a.hits);assert.deepEqual(b.j,a.j);
    assert.deepEqual(resumed.b.units.map(u=>[u.id,u.hp,u.shield]),f.b.units.map(u=>[u.id,u.hp,u.shield]));
    assert.equal(a.j.length,1);
  });

  test(row.id+' keeps its single-contact budget when a real burst receipt is repeated after Continue',()=>{
    const f=fixture(row),t=trace(f);launch(f);finish(f);
    assert.equal(t.j.length,1);
    assert.ok(t.blast.length);
    const actualBurst=copy(t.blast[0]);
    f.e.blast(...actualBurst);
    assert.equal(t.j.length,1,'Existing per-shot/event ledger blocks a repeated contact');
    const saved=copy(f.b);
    const resumed=fixture(row,{saved}),continued=trace(resumed);
    resumed.e.blast(...actualBurst);
    assert.equal(continued.j.length,0,'The same actual episode stays consumed after save/Continue');
  });
}
