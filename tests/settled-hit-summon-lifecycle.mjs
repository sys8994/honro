/** Display-reference ownership at real Engine summon/hurt/newRound/prune boundaries.
 * Round boundaries are explicit fixtures, not a continuous gameplay/latency test.
 */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {buildCore} from '../game/engine/build.mjs';
import {spatialEngine} from '../topview/src/engine.mjs';
import {terrainSpace} from '../topview/src/terrain.mjs';
import {createWorldCombat} from '../topview/src/world3d-combat.mjs';
import {createMap} from '../topview/editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../topview/src/cte/map.mjs';
const g=vm.createContext({console,performance,structuredClone});vm.runInContext(await buildCore({topview:true}),g);
// Use the production Scene and FX state owner; a fake effects array can hide
// a stale consumer after the old Canvas renderer is retired.
vm.runInContext(await readFile('shared/runtime/renderer.js','utf8'),g);
vm.runInContext(await readFile('shared/runtime/combat-feedback.js','utf8'),g);
const C=g.HONRO_CORE,scene=new g.HonroScene({getContext:()=>({})}),profile=C.defaults(),b=C.createBattle(1,profile,'practice',{party:['occultist'],wind:0});
globalThis.HonroWorld={archetypes:{}};
const packet=buildCtePacket(createMap({width:30,height:25,cellMeters:1})),map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
const Engine=spatialEngine(C,terrainSpace(map,world),null,world);
const owner=b.units.find(u=>u.side===0&&u.cls==='occultist'),foe=C.makeUnit('archer',1,1000,900,{id:'foe',loadout:['A01']});
Object.assign(owner,{x:400,y:900});Object.assign(foe,{x:1000,y:900});
b.units=[owner,foe];b.waters=[];b.fields=[];b.honroTopview=1;
const e=new Engine(b,ev=>scene.event(ev));
assert(owner&&foe,'Real battle has a summon owner and a damage source');
// Pause clears already-emitted hit feedback, preserving unrelated warning FX
// and every serialized combat field in the actual production Scene.
scene.event({type:'fx',name:'swordCut',x:owner.x,y:owner.y,size:20});
scene.event({type:'fx',name:'ring',x:owner.x,y:owner.y,size:30});
assert(scene.arcFx.fxs.some(f=>f.kind==='swordCut'));
const beforePause=JSON.stringify(b);
scene.settleHitFeedback(e,true);
assert.equal(JSON.stringify(b),beforePause);
assert(!scene.arcFx.fxs.some(f=>f.kind==='swordCut'));
assert(scene.arcFx.fxs.some(f=>f.kind==='ring'),'Unrelated warning feedback survives pause');
const expectStale=process.argv.includes('--expect-stale'),cycles=[];
for(let i=0;i<12;i++){
 const summon=e.spawnSummon(owner,'echo',owner.x+80,owner.y-80,1,1,false,undefined,'O08');
 while(b.round<summon.summonExpires)e.newRound();
 e.hurt(summon,1,foe.id);assert(summon.hurt>0&&!summon.dead);
 scene.settleHitFeedback(e,true);assert.equal(scene.hitFlashVisible(summon),false);
 scene.settleHitFeedback(e,false);assert(scene.settledHits.has(summon.id),'Resuming does not replay settled hurt');
 // The actual production round boundary expires and prunes the summon before
 // another physics substep consumes its remaining hurt presentation timer.
 e.newRound();assert(summon.dead&&summon.hurt>0);assert(!b.units.includes(summon),'Engine prune removed the actual object');
 const unchanged=JSON.stringify(b);scene.settleHitFeedback(e,false);assert.equal(JSON.stringify(b),unchanged,'Display cleanup never edits battle state');
 const stale=[...scene.settledHits.values()].filter(hit=>!b.units.includes(hit.unit));
 cycles.push({id:summon.id,round:b.round,hurt:summon.hurt,units:b.units.length,settledHits:scene.settledHits.size,orphanReferences:stale.length});
 assert.equal(stale.length,expectStale?i+1:0);
}
// Current live unit, repeated pause, resumed hurt decay, fresh damage, and
// subsequent pause/dialogue use the unchanged production event contract.
e.hurt(owner,1,foe.id);scene.settleHitFeedback(e,true);const hp=owner.hp;
assert.equal(scene.hitFlashVisible(owner),false);scene.settleHitFeedback(e,true);assert.equal(owner.hp,hp);
e.tick(C.STEP);scene.settleHitFeedback(e,false);assert.equal(scene.hitFlashVisible(owner),false);
e.hurt(owner,1,foe.id);assert.equal(scene.hitFlashVisible(owner),true,'New hit clears only its settled display entry');
scene.settleHitFeedback(e,false);assert.equal(scene.hitFlashVisible(owner),true);
scene.settleHitFeedback(e,true);assert.equal(scene.hitFlashVisible(owner),false,'Pause/dialogue settles the new hit');
for(let i=0;i<120;i++)e.tick(C.STEP);scene.settleHitFeedback(e,false);assert(!scene.settledHits.has(owner.id),'Finished live hurt is released');
e.hurt(owner,1,foe.id);scene.settleHitFeedback(e,true);
const restored=new Engine(JSON.parse(JSON.stringify(b))),again=restored.unit(owner.id);
scene.settleHitFeedback(restored,false);assert(!scene.settledHits.has(owner.id),'Replaced unit identity cannot retain the old object');
scene.settleHitFeedback(restored,true);assert.equal(scene.settledHits.get(owner.id).unit,again);assert.equal(scene.hitFlashVisible(again),false);
const result={expectStale,cycles,currentUnitPauseResumeNewHitPreserved:true,restoredIdentityPreserved:true,scope:'Real production Engine lifecycle and production display-state function. Explicit round-boundary fixtures; no Canvas pixel or gameplay-performance claim.'};
await mkdir('_local/reports/battle-runtime/settled-hits',{recursive:true});await writeFile('_local/reports/battle-runtime/settled-hits/'+(expectStale?'before':'after')+'.json',JSON.stringify(result,null,2));
console.log('PASS',expectStale?'reproduced 12 removed summons retained by settledHits':'12 summon lifecycles without orphan display references','and live pause/resume/new-hit/identity invariants');
