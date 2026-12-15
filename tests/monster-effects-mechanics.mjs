/** Explicit isolated fixtures; real engine actions/damage/physics, not normal campaign proof. */
import assert from 'node:assert/strict';
import {monsterCore,arena,plain,turn,warning,attack,hit,settle,walk} from './monster-effects-helpers.mjs';
const {C,E}=await monsterCore();let cases=0;const failures=[];
function check(name,fn){try{fn();cases++;console.log('PASS',name);}catch(error){failures.push({name,error});console.error('FAIL',name,error.message);}}
check('legacy battle and unallowlisted caster never opt in during construction',()=>{
 const q=arena(C,'HSH02',{revision:false});assert.equal(q.b.honroMonsterEffectsRevision,undefined);assert(!E.prepareEnemyEffect(q.e,q.caster,'HSH02',q.hero,35,.5));
 const r=arena(C);delete r.caster.honroMonsterEffectSkill;assert(!E.prepareEnemyEffect(r.e,r.caster,'HSH02',r.hero,35,.5));
});
check('unseen, unoffered, other actor, and interrupted bonus actions cannot satisfy target response',()=>{
 for(const kind of ['unseen','other-actor','bonus','stunned']){
  const q=arena(C),c=warning(E,q),hp=q.hero.hp;turn(q,kind==='other-actor'?q.friend:q.hero);
  if(kind==='bonus')q.hero.meleeFollow='ready';if(kind==='stunned')q.hero.stunnedRound=q.b.round;
  if(kind!=='unseen')q.e.observeEnemyEffectWarning(q.caster.id,c.serial);
  E.enemyEffectActionCompleted(q.e,q.e.active);assert(!c.responded,kind+' not response');
  q.b.teamEnds[0]++;turn(q,q.caster);E.resolveEnemyEffect(q.e,q.caster);assert.equal(q.hero.hp,hp);assert(!q.caster.enemyEffectCast);
 }
});
check('time/camera-neutral repeated acknowledgement does not activate; normal wait resolves once',()=>{
 const q=arena(C),c=warning(E,q),hp=q.hero.hp;turn(q,q.hero);
 for(let i=0;i<120;i++){q.e.observeEnemyEffectWarning(q.caster.id,c.serial);E.tickEnemyEffects(q.e,C.STEP);}
 assert(c.offered&&!c.responded);assert.equal(q.hero.hp,hp);
 q.e.wait();q.e.finishAction(true);assert(c.responded);const shield=q.hero.shield;q.b.teamEnds[0]++;turn(q,q.caster);E.resolveEnemyEffect(q.e,q.caster);assert(q.hero.shield<shield,'defend absorbs resolved attack');const after=q.hero.hp;assert(!E.resolveEnemyEffect(q.e,q.caster));assert.equal(q.hero.hp,after);
});
check('shield absorbs HP damage without control; multihit cannot refresh control or reapply after release',()=>{
 const shield=arena(C);shield.hero.shield=10000;attack(E,shield);assert(!shield.hero.enemySoftBind);assert.equal(shield.hero.hp,10000);
 const q=arena(C),p=attack(E,q),bind=plain(q.hero.enemySoftBind);assert(bind);hit(q,p);assert.deepEqual(plain(q.hero.enemySoftBind),bind);
 E.releaseEnemySoftBind(q.hero);q.hero.enemyControlGrace=0;hit(q,p);assert(!q.hero.enemySoftBind,'same attack remains deduplicated after release');
});
check('softbind reduces next action movement only and releases with one-action immunity',()=>{
 const q=arena(C);attack(E,q);assert(q.hero.enemySoftBind);assert.equal(q.hero.bound,0,'legacy global bound untouched');
 settle(q);turn(q,q.hero);q.hero.moveLeft=q.hero.maxMove;E.enemyEffectMovementBudget(q.hero);assert.equal(q.hero.moveLeft,q.hero.maxMove*.55);
 assert(q.e.jump(),'ordinary jump remains possible');q.hero.jumping=false;q.hero.vy=0;
 q.e.wait();q.e.finishAction(true);assert(!q.hero.enemySoftBind);assert.equal(q.hero.enemyControlGrace,1);
 turn(q,q.hero);E.enemyEffectActionCompleted(q.e,q.hero);assert.equal(q.hero.enemyControlGrace,0);
});
check('caster death/capture/team change and explicit cleanse release only enemy softbind',()=>{
 for(const patch of [{dead:true,hp:0},{eaterCapturedBy:'captor'},{side:0}]){const q=arena(C);attack(E,q);q.hero.bound=2;Object.assign(q.caster,patch);E.tickEnemyEffects(q.e,C.STEP);assert(!q.hero.enemySoftBind);assert.equal(q.hero.bound,2);}
 const q=arena(C);attack(E,q);turn(q,q.hero);q.b.items.cleanse=1;assert(q.e.item('cleanse'));assert(!q.hero.enemySoftBind);q.e.finishAction(true);assert(q.hero.enemyControlGrace>=1);
});
check('gust changes HPX momentum and never creates the retired planar push field',()=>{
 const q=arena(C,'HWD02'),start=q.e.actorWorld(q.hero);
 attack(E,q);
 assert.deepEqual(q.e.actorWorld(q.hero),start,'impact does not teleport');
 assert.equal(q.hero.enemyPush,undefined);
 const impulse=q.e.worldBodies.motionState(q.hero).impulse;
 assert.equal(impulse?.skill,'HWD02');assert(impulse.vector.x>0);
 settle(q);assert(q.e.actorWorld(q.hero).x>start.x,'native body moves');
});
check('gust uses full-body wall and actor collision, and actual support at an open edge',()=>{
 for(const kind of ['wall','body','ledge']){
  const q=arena(C,'HWD02',kind==='ledge'?{groundEnd:6}:{});
  if(kind==='ledge'){q.place(q.hero,674);assert(q.hero.hpx.ground,'starts on supported ground');}
  const start=q.e.actorWorld(q.hero),r=q.e.actorShape(q.hero).radius;
  const wallX=start.x+r+.01;
  if(kind==='wall')q.setCover([{id:'gust-wall',kind:'rock',landable:false,points:[
   wallX,6,0,wallX,8,0,wallX,6,3,wallX,6,3,wallX,8,0,wallX,8,3]}]);
  if(kind==='body')q.place(q.friend,(start.x+r+q.e.actorShape(q.friend).radius+.01)*q.world.scale);
  attack(E,q);
  for(let i=0;i<(kind==='ledge'?12:90);i++)q.e.worldBodies.advance(1/30);
  const end=q.e.actorWorld(q.hero);
  if(kind==='wall'){
   assert(end.x+r<=wallX+.002,'the full capsule does not cross the wall');
   assert(end.x-start.x<.02,'wall absorbs the open-ground displacement');
  }else if(kind==='body'){
   const other=q.e.actorWorld(q.friend),otherR=q.e.actorShape(q.friend).radius;
   assert(Math.hypot(end.x-other.x,end.y-other.y)>=r+otherR-.002,'two bodies do not interpenetrate');
   assert.equal(q.e.worldBodies.motionState(q.hero).impact?.other,q.friend.id);
  }else{
   assert(end.x>6&&end.z<-.5,'native HPX falls after leaving real support');
   assert.equal(q.hero.hpx.ground,null);
  }
  assert.equal(q.hero.enemyPush,undefined);
 }
});
check('fixed target circle can be dodged, does not track or damage quest terrain',()=>{
 const q=arena(C),c=warning(E,q),hp=q.hero.hp,terrain=plain(q.b.terrain);turn(q,q.hero);q.e.observeEnemyEffectWarning(q.caster.id,c.serial);
 walk(q,q.hero,1,1);assert(q.hero.x>c.impact.x+c.radius+q.hero.r,'normal movement exits announced circle');q.e.wait();q.e.finishAction(true);q.b.teamEnds[0]++;turn(q,q.caster);E.resolveEnemyEffect(q.e,q.caster);assert.equal(q.hero.hp,hp);assert(!q.hero.enemySoftBind);assert.deepEqual(plain(q.b.terrain),terrain);
});
check('hostile direct shield hit interrupts once, DoT does not, and recovery costs its scheduled action',()=>{
 const q=arena(C),c=warning(E,q);turn(q,q.hero);assert(q.e.fire('A01',0,.1));const p=q.b.projectiles[0];q.caster.shield=100;
 q.e.hurt(q.caster,10,q.hero.id,false,p);assert(q.caster.enemyEffectCast,'indirect damage does not interrupt');
 q.e.hurt(q.caster,10,q.hero.id,true,p);assert(!q.caster.enemyEffectCast);assert.equal(q.caster.enemyEffectRecovery.serial,c.serial);const recovery=plain(q.caster.enemyEffectRecovery);
 q.e.hurt(q.caster,10,q.hero.id,true,p);assert.deepEqual(plain(q.caster.enemyEffectRecovery),recovery,'multi-hit cannot enqueue extra recovery');
 q.b.projectiles=[];turn(q,q.caster);const hp=q.hero.hp;q.e.enemyAction();assert(!q.caster.enemyEffectRecovery);assert(!q.caster.enemyEffectCast);assert.equal(q.hero.hp,hp);assert.equal(q.b.phase,'review','recovery is a spent scheduled action');
});
check('primary M03 projectile contact interrupts its caster without changing area direct-damage rules',()=>{
 const q=arena(C);q.b.units=q.b.units.filter(u=>u.id!=='friend');
 Object.assign(q.hero,{x:150,cls:'mage',loadout:['M03'],ranks:{M03:1},attack:1,focus:999});q.caster.x=450;
 const c=warning(E,q);turn(q,q.hero);q.e.observeEnemyEffectWarning(q.caster.id,c.serial);
 const hp=q.caster.hp;assert(q.e.fire('M03',0,1));
 for(let i=0;i<300&&q.b.projectiles.length;i++)q.e.tick(C.STEP);
 assert(q.caster.hp<hp,'actual travelling arc must hit the preparing actor');
 assert(!q.caster.enemyEffectCast);assert.equal(q.caster.enemyEffectRecovery.serial,c.serial);
});
check('free bind release restores only withheld budget, not movement already spent',()=>{
 const q=arena(C);attack(E,q);settle(q);turn(q,q.hero);q.hero.moveLeft=q.hero.maxMove;E.enemyEffectMovementBudget(q.hero);const limited=q.hero.moveLeft;
 walk(q,q.hero,1,.1);const spent=limited-q.hero.moveLeft;assert(spent>0);E.releaseEnemySoftBind(q.hero);assert(Math.abs(q.hero.moveLeft-(q.hero.maxMove-spent))<1e-6);
});
check('softbind does not change body-skill launch, and ranged basic fire still works',()=>{
 const launches=[];for(const bound of [false,true]){const q=arena(C);if(bound)attack(E,q);settle(q);turn(q,q.hero);Object.assign(q.hero,{cls:'knight',loadout:['S15'],ranks:{S15:1}});assert(q.e.fire('S15',25,.6));const p=q.b.projectiles[0];assert(p?.body);launches.push([p.vx,p.vy,p.gravityScale,p.maxDistance]);}assert.deepEqual(plain(launches[1]),plain(launches[0]));
 const q=arena(C);attack(E,q);settle(q);turn(q,q.hero);assert(q.e.fire('A01',45,.5));assert(q.b.projectiles.length>0);
});
check('effects and provenance survive engine serialization without actor/turn duplication',()=>{
 const q=arena(C);attack(E,q);const saved=plain(q.b),loaded=new q.Engine(plain(saved));assert.deepEqual(plain(loaded.b.units),saved.units);assert.equal(loaded.b.round,saved.round);assert.deepEqual(plain(loaded.b.teamEnds),saved.teamEnds);assert.equal(loaded.b.nextId,saved.nextId);
 const r=arena(C),c=warning(E,r);turn(r,r.hero);r.e.observeEnemyEffectWarning(r.caster.id,c.serial);const resume=new r.Engine(plain(r.b));assert.deepEqual(plain(resume.unit(r.caster.id).enemyEffectCast),plain(c));
});
check('fixed burst respects blast-to-victim walls and separate native decks',()=>{
 for(const obstruction of ['none','thin-wall','deck']){
  const wall={id:'shielding-wall',kind:'rock',landable:false,points:[
   6.133,7.04,0,6.133,7.24,0,6.133,7.04,3,6.133,7.04,3,6.133,7.24,0,6.133,7.24,3]};
  const deck={id:'separate-platform',surfaceId:'deck',kind:'deck',landable:true,points:[
   5.5,7.04,1.2,6.8,7.04,1.2,5.5,7.24,1.2,5.5,7.24,1.2,6.8,7.04,1.2,6.8,7.24,1.2]};
  const q=arena(C,'HWD02',{cover:obstruction==='none'?[]:obstruction==='thin-wall'?[wall]:[deck]});
  q.place(q.caster,350,600,obstruction==='deck'?1.3:0);
  q.place(q.hero,650,800,obstruction==='deck'?1.2:0);q.place(q.friend,730,800);
  const c=warning(E,q),source=q.e.worldEffectPoint(q.caster),victim=q.e.worldEffectPoint(q.friend);
  assert(q.e.worldEffectLine(source,victim),'caster-to-victim ray intentionally clear');
  assert.equal(q.e.worldEffectLine(c.impact.xyz,victim),obstruction==='none','only blast-to-victim path is obstructed');
  for(const u of [q.hero,q.friend]){
   turn(q,u);q.e.observeEnemyEffectWarning(q.caster.id,c.serial);
   q.e.wait();q.e.finishAction(true);u.shield=0;
  }
  assert(c.respondedIds.includes(q.hero.id)&&c.respondedIds.includes(q.friend.id),'both victims consumed real actions');
  const hp=q.friend.hp;q.b.teamEnds[0]=c.createdTeamEnd+1;turn(q,q.caster);E.resolveEnemyEffect(q.e,q.caster);
  assert(q.hero.hp<10000,'unobstructed primary still takes same burst');
  if(obstruction==='none')assert(q.friend.hp<hp,'genuine unblocked secondary takes burst');
  else assert.equal(q.friend.hp,hp,obstruction+' shields secondary');
 }
});
check('corrupt optional control repair preserves battle and respects save event limit',()=>{
 const q=arena(C);attack(E,q);q.hero.enemySoftBind.factor=.99;q.b.events=Array.from({length:30},(_,i)=>'existing-'+i);
 const before=plain(q.b),profile=C.defaults();profile.saved=plain(q.b);const loaded=C.validate(profile).saved;
 assert(loaded,'corrupt optional field must not discard battle');assert(!loaded.units.find(u=>u.id===q.hero.id).enemySoftBind);assert.equal(loaded.events.length,30);
 assert.equal(loaded.round,before.round);assert.equal(loaded.active,before.active);assert.deepEqual(plain(loaded.teamEnds),before.teamEnds);assert.deepEqual(plain(loaded.units.map(u=>[u.id,u.hp,u.x,u.y])),before.units.map(u=>[u.id,u.hp,u.x,u.y]));
 const again=C.defaults();again.saved=plain(loaded);assert.deepEqual(plain(C.validate(again).saved),plain(loaded),'repaired save validates repeatedly without further mutation');
});
assert.equal(failures.length,0,failures.map(f=>f.name+': '+f.error.message).join('\n'));
console.log(`PASS monster effects: ${cases} focused production-engine fixture groups`);
