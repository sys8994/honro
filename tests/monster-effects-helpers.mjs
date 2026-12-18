/** Isolated explicit combat fixtures. Production engine and monster definitions;
 * no campaign completion, browser rendering, or normal-play claim. */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../game/engine/build.mjs';
import {createMap} from '../topview/editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../topview/src/cte/map.mjs';
import {terrainSpace} from '../topview/src/terrain.mjs';
import {createWorldCombat} from '../topview/src/world3d-combat.mjs';
import {spatialEngine} from '../topview/src/engine.mjs';
import {buildWorldCollision} from '../topview/src/world3d-collision.mjs';
export const plain=x=>JSON.parse(JSON.stringify(x));
/** MONSTER-CORE M2: a pattern belongs to a canon kind, whose moves name the skill it releases.
 * Later-act species without a canon kind yet borrow the nearest act-1 body in these fixtures. */
export const PATTERN_KIND={naruWarden:'naruWarden',bridgeWarden:'bridgeWarden',bier:'bier',bierRepair:'lantern',sodanOmen:'sodan',
 geuseundae:'hound',muyeo:'hound',mourner:'mourner',volley:'crow',boar:'boar',stag:'stag',lantern:'lantern',dokkaebibul:'ghost',
 sonmalmyeong:'shade',eoduksini:'shade',geuseunsae:'shade',gaekgwi:'ghost',mulgwishin:'human',yagwanggwi:'human',dueoksini:'warden',
 marksman:'human',vanguard:'warden',pursuer:'boar',device:'warden'};
export function canonPattern(C,u,pattern){
 const kind=C.MONSTER_KINDS[PATTERN_KIND[pattern]];
 return Object.assign(u,{monsterKind:PATTERN_KIND[pattern],honroMonsterPattern:pattern,
  loadout:[...new Set([...(kind.skills??[]),...Object.values(kind.moves)])]});
}
export async function monsterCore(){
 const g=vm.createContext({console,performance,structuredClone});
 vm.runInContext(await buildCore({topview:true})+"\nglobalThis.MonsterEffectsTestAPI=load('enemyEffects');",g);
 vm.runInContext(await readFile('shared/runtime/world.js','utf8'),g);
 return {C:g.HONRO_CORE,E:g.MonsterEffectsTestAPI,g};
}
export function arena(C,skill='HSH02',{revision=true,cover=[],groundEnd}={}){
 const packet=buildCtePacket(createMap({width:30,height:20,cellMeters:1,initialHeight:0}));
 if(groundEnd!==undefined){
  // CTE merges coplanar ground triangles across the whole flat arena.
  // Shorten that surface without discarding triangles crossing the ledge.
  const ground=packet.collision.surfaces[0];
  for(let i=0;i<ground.points.length;i+=3)ground.points[i]*=groundEnd/30;
 }
 packet.collision.surfaces.push(...cover);
 const map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
 globalThis.HonroWorld={archetypes:{}};
 globalThis.HonroTopview={world3d:true};
 const Engine=spatialEngine(C,terrainSpace(map,world),null,world);
 const b=C.createBattle(1,C.defaults(),'skirmish',{wind:0});
 const hero=C.makeUnit('archer',0,650,800,{id:'hero',hp:10000,maxHp:10000,armor:0,attack:1,loadout:['A01'],focus:999,maxFocus:999});
 const friend=C.makeUnit('knight',0,950,800,{id:'friend',hp:10000,maxHp:10000,loadout:['S01','S15'],focus:999,maxFocus:999});
 const caster=C.makeUnit(skill==='HSH02'?'occultist':'knight',1,350,800,{id:'caster',hp:10000,maxHp:10000,armor:0,attack:1,loadout:[skill],honroMonsterEffectSkill:skill,awake:true});
 for(const u of [hero,friend,caster])u.y+=u.h*.5;
 Object.assign(b,{width:map.width*map.cell,height:map.height*map.cell,honroTopview:true,units:[hero,friend,caster],terrain:[],waters:[],fields:[],zones:[],stakes:[],drafts:[],projectiles:[],wind:0,active:hero.id,side:0,phase:'aim',queue:[caster.id],events:[]});
 if(revision)b.honroMonsterEffectsRevision=1;
 const events=[],e=new Engine(b,event=>events.push(event));
 e.random=()=>.99;
 const place=(u,x,y=800,z=0)=>e.worldBodies.place(u,{...world.toWorld(x,y),z},true);
 const setCover=surfaces=>{
  packet.collision.surfaces.splice(1,packet.collision.surfaces.length-1,...surfaces);
  Object.assign(world.collision,buildWorldCollision(packet));
 };
 return {b,e,hero,friend,caster,events,Engine,world,place,setCover};
}
export function turn(q,u){q.b.active=u.id;q.b.side=u.side;q.b.phase=u.side===0?'aim':'enemy';u.acted=false;}
export function warning(E,q){turn(q,q.caster);assert(E.prepareEnemyEffect(q.e,q.caster,q.caster.loadout[0],q.hero,35,.5));assert(q.caster.enemyEffectCast);return q.caster.enemyEffectCast;}
export function attack(E,q){
 let projectile;const hurt=q.e.hurt.bind(q.e);q.e.hurt=(...args)=>{if(args[4]?.enemyEffectAttack)projectile=args[4];return hurt(...args);};
 const c=warning(E,q);turn(q,q.hero);assert(q.e.observeEnemyEffectWarning(q.caster.id,c.serial));assert(c.offered);assert(q.e.fire('A01',85,.1));q.e.finishAction(true);assert(c.responded);
 q.b.teamEnds[0]=c.createdTeamEnd+1;turn(q,q.caster);assert(E.resolveEnemyEffect(q.e,q.caster));
 q.e.hurt=hurt;assert(projectile,'prepared warning resolves through production hurt');return projectile;
}
export function hit(q,p,target=q.hero){const hp=target.hp;q.e.hurt(target,20,q.caster.id,true,p,{x:target.x,y:target.y-target.h/2});return hp-target.hp;}
export function settle(q){for(let i=0;i<90;i++)q.e.worldBodies.advance(1/30);}
export function walk(q,u,dx,seconds){
 let distance=0;
 for(let i=0;i<Math.ceil(seconds*30);i++){
  distance+=q.e.walkVector(u,dx,0,1/30);
  q.e.worldBodies.advance(1/30);
 }
 return distance;
}
