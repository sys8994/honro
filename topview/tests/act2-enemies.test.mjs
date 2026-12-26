import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {C,answer,groupTurn} from './monster-ai-fixture.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {actorIdentity} from '../src/actor-geometry.mjs';
import {map3SpawnActions,prepareMap3} from '../src/campaign-field.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {CTE_ACTORS} from '../src/cte/editor-actors.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';

const kinds=['picks','minecart','waterwheel','stoneLantern','resonance','keeper'];
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const scale=112.5;
vm.runInThisContext(read('shared/runtime/monster-rework-roster.js'));
const copy=v=>JSON.parse(JSON.stringify(v));
const manifest=JSON.parse(read('topview/assets/characters3d/manifest.json'));
const wall=x=>({id:'wall-'+x,kind:'cliff',material:'rock',level:0,landable:false,
  points:[x,0,0,x,25,0,x,25,3, x,0,0,x,25,3,x,0,3, x,25,0,x,0,0,x,25,3, x,0,0,x,0,3,x,25,3]});

let flat;
function engineOn(map,packet,b,events=[]){
  const world=createWorldCombat(map,packet);
  const Engine=spatialEngine(C,terrainSpace(map,world),{},world);
  return new Engine(b,e=>events.push(e));
}
function field(rows,{heroes=[['archer',16,12]],walls=[],stage=17}={}){
  const packet=walls.length||!flat?buildCtePacket(createMap({width:30,height:25,cellMeters:1})):flat;
  if(walls.length)packet.collision.surfaces.push(...walls);else flat=packet;
  const map=cteRuntimeMap(packet),b=C.createBattle(1,C.defaults(),'practice'),events=[];
  Object.assign(b,{honroTopview:1,honroStage:stage,practiceCombat:false,units:[],side:0,wind:0,projectiles:[],
    fields:[],drafts:[],zones:[],stakes:[],phase:'aim',honroCounters:{}});
  const party=heroes.map(([cls,x,y])=>{const u=C.makeUnit(cls,0,x*scale,y*scale,{id:'p-'+cls,hp:3000,maxHp:3000,level:11});u.y+=u.h*.5;return u;});
  b.units.push(...party);
  const foes=rows.map(([kind,x,y,level=11],i)=>{const u=HonroWorld.createEnemy(b,{kind,level,x:x*scale,y:y*scale,index:i,absolute:true});
    u.y+=u.h*.5;u.awake=true;b.units.push(u);return u;});
  HonroMonsterRoster.adoptSpecies(b);
  b.active=party[0].id;
  const e=engineOn(map,packet,b,events);
  for(const u of b.units){C.migrateMovementBudget?.(u);e.worldBodies.get(u);}
  return {e,b,party,hero:party[0],foes,foe:foes[0],events,map,packet};
}
const at=(q,u)=>q.e.actorWorld(u);
const flatGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function settle(q){for(let i=0;i<240;i++){q.e.tick(1/30);if(i>9&&!q.e.worldBodies.busy()&&!q.b.projectiles.length)return;}}
// What every body lost in one enemy group turn; the party rests afterwards.
function enemyTurn(q,round){
  const before=new Map(q.b.units.map(u=>[u.id,u.hp]));
  q.b.round=round;q.b.teamEnds=[q.b.teamEnds[0]+1,q.b.teamEnds[1]];
  groupTurn(q,30,q.foes.filter(u=>!u.dead&&u.side===1));settle(q);
  const lost=Object.fromEntries(q.b.units.map(u=>[u.id,before.get(u.id)-u.hp]));
  q.b.teamEnds=[q.b.teamEnds[0],q.b.teamEnds[1]+1];
  answer(q);
  return lost;
}

test('the six kinds are canon rows with their own body, model clips, profile and editor entry',()=>{
  for(const kind of kinds){
    const row=C.MONSTER_KINDS[kind],stats=C.monsterStats(kind,11);
    const u=HonroWorld.createEnemy({units:[]},{kind,level:11,x:0,y:0});
    assert.deepEqual([u.name,u.maxHp,u.attack,[...u.loadout]],[row.name,stats.hp,stats.attack,[...row.skills]],kind);
    for(const id of row.skills)assert.ok(C.SKILLS[id],kind+' '+id);
    const {model,physicalProfile}=actorIdentity(u,17);
    assert.equal(model,kind==='keeper'?'npc_yuheon':kind);
    assert.equal(physicalProfile,kind);
    for(const clip of ['Idle','Walk','Prepare','Attack','Recover','Hurt','Death'])assert.ok(manifest[model].clips[clip]>0,model+' '+clip);
    assert.equal(CTE_ACTORS[kind].name,row.name);
    assert.ok(manifest[CTE_ACTORS[kind].model],kind+' editor model');
  }
  assert.equal(actorIdentity({id:'act2-keeper',side:1,honroType:'keeper'},18).model,'npc_yuheon');
});

test('an ore cart announces a straight run, carries whatever stands in it, its own side too, and a wall ends it',()=>{
  const q=field([['minecart',10,12],['hound',12.6,12.6]],{heroes:[['archer',15,12]],walls:[wall(19)]});
  const [cart,hound]=q.foes,from=at(q,q.hero);
  enemyTurn({...q,foes:[cart]},1);
  assert.equal(cart.honroMonsterWindup?.shape,'lane');
  assert.ok(flatGap(at(q,q.hero),from)<.01,'the first turn only announces');
  const lost=enemyTurn({...q,foes:[cart]},2);
  assert.ok(lost[q.hero.id]>40&&lost[hound.id]>0,'both the hero and the hound in the lane are hurt');
  assert.ok(flatGap(at(q,q.hero),from)>.8,'the body is thrown along the lane');
  assert.ok(at(q,cart).x>13&&at(q,cart).x<19,'the cart stopped before the wall');
  assert.equal(cart.honroMonsterState.charge,undefined);
  assert.ok(cart.honroMonsterState.exposedUntil>q.b.teamEnds[0],'it stands exposed after the run');
});

test('a blow on the hub breaks a waterwheel out of its roll, the rim does not',()=>{
  const q=field([['waterwheel',10,12]],{heroes:[['archer',15,12]]});
  enemyTurn(q,1);
  assert.ok(q.foe.honroMonsterWindup);
  const p=at(q,q.foe),hub={x:p.x,y:p.y-.4,z:p.z+1.03,vx:0,vy:12,vz:0},rim={x:p.x+.95,y:p.y,z:p.z+1.03,vx:-12,vy:0,vz:0};
  const shot=xyz=>({id:91,skill:'A01',owner:q.hero.id,side:0,shot:q.b.shot+1,xyz,x:0,y:0,vx:0,vy:0});
  q.e.hurt(q.foe,20,q.hero.id,true,shot(rim),{hpxContact:rim,xyz:rim});
  assert.ok(q.foe.honroMonsterWindup,'the rim takes it');
  q.b.shot++;
  q.e.hurt(q.foe,20,q.hero.id,true,shot(hub),{hpxContact:hub,xyz:hub});
  assert.equal(q.foe.honroMonsterWindup,undefined,'the hub does not');
});

test('the bronze ring pushes both sides outward and the lantern lobs one slow ember',()=>{
  const q=field([['resonance',12,12],['hound',10.4,12]],{heroes:[['archer',13.6,12]]});
  const [ring,hound]=q.foes,before=[at(q,q.hero),at(q,hound)];
  enemyTurn({...q,foes:[ring]},1);enemyTurn({...q,foes:[ring]},2);
  assert.ok(at(q,q.hero).x>before[0].x+.5,'hero pushed away');
  assert.ok(at(q,hound).x<before[1].x-.5,'its own hound pushed the other way');

  const l=field([['stoneLantern',8,12]],{heroes:[['archer',16,12]]}),peak={z:0,n:0};
  l.e.onWorldFlight=(p,point)=>{if(p.skill==='H2STONE'){peak.n++;peak.z=Math.max(peak.z,point.z);}};
  enemyTurn(l,1);
  assert.ok(peak.z>2.6&&peak.n>30,`readable arc: ${peak.z.toFixed(2)} m over ${peak.n} steps`);
});

test('the bell keeper draws a body in, his cords stop a throw until they are cut, and he is subdued alive once',()=>{
  const q=field([['keeper',10,12,16]],{heroes:[['archer',17,12]],stage:18});
  const {e,b,foe,hero}=q;
  for(let round=1;round<4&&!foe.honroMonsterWindup;round++)enemyTurn(q,round);
  const screen=foe.honroMonsterWindup?.screen;
  assert.ok(screen,'the pull is announced behind hanging cords');
  const side=n=>({x:screen.x+screen.nx*n,y:screen.y+screen.ny*n,z:screen.z+1});
  assert.ok(e.screenContact(side(2),side(-2),.05,hero.id),'a throw meets the cords');
  assert.equal(e.screenContact(side(2),side(-2),.05,foe.id),null,'his own hands pass');
  const gap=flatGap(at(q,hero),at(q,foe));
  enemyTurn(q,5);
  assert.ok(flatGap(at(q,hero),at(q,foe))<gap-.8,'the body is drawn toward him');
  assert.equal(foe.honroMonsterWindup?.screen===screen,false,'the cords are gone with the pull');

  const saved=copy(b);
  e.hurt(foe,99999,hero.id,true);
  assert.deepEqual([foe.dead,foe.hp,foe.side,foe.honroSubdued,foe.tvStance],[false,1,2,true,'Kneel']);
  e.hurt(foe,99999,hero.id,true);assert.equal(foe.dead,false,'he cannot be killed after');
  // The battle saved before the blow resumes with him standing.
  const again=engineOn(q.map,q.packet,saved),keeper=saved.units.find(u=>u.id===foe.id);
  assert.deepEqual([keeper.side,keeper.honroSubdued,again.worldBodies.profile(keeper).mass],[1,undefined,78]);
});

test('a chapter manifest places and spawns all six on a registered map; they fight, die and resume from a save',()=>{
  const packet=buildCtePacket(JSON.parse(read('topview/editable/cte/act1-05/final.hmap.json')),JSON.parse(read('topview/editable/terrain/doodads.json')));
  const authored=JSON.parse(read('topview/editable/cte/act1-05/campaign.json'));
  const sites=[[11,74],[15,78],[10,80],[20,74],[24,79],[28,75]];
  const map=cteCampaignMap(packet,{...authored,behaviors:undefined,
    actorSites:{...Object.fromEntries(Object.entries(authored.actorSites).filter(([,s])=>!HonroWorld.archetypes[s.kind])),
      ...Object.fromEntries(kinds.map((kind,i)=>['foe-'+kind,{kind,level:11,role:'E'+(i+1),look:[24,68],site:{xy:sites[i],surfaceId:'ground'}}]))},
    spawnSites:Object.fromEntries(kinds.map((kind,i)=>['act2/'+i,{kind,level:11,role:'K1',site:{xy:[12+i*4,70],surfaceId:'ground'}}]))});
  const world=createWorldCombat(map,packet),space=terrainSpace(map,world),b=C.createBattle(1,C.defaults(),'practice');
  Object.assign(b,{honroTopview:1,honroStage:15,practiceCombat:false,side:0,wind:0,projectiles:[],fields:[],drafts:[],zones:[],stakes:[],
    phase:'aim',honroCounters:{},honroState:{},honroMarkers:[],honroEvents:[],honroMapAnchors:{},honroJourney:true,units:[]});
  const hero=C.makeUnit('knight',0,18*scale,68*scale,{id:'p-knight',hp:30000,maxHp:30000,level:11});hero.y+=hero.h*.5;b.units.push(hero);
  prepareMap3(b,space,{id:15});
  const traces=b.honroMarkers.filter(m=>m.action==='readSite').map(m=>m.id);
  assert.ok(traces.length);assert.equal(new Set(traces).size,traces.length,'each trace is there once');
  const foes=b.units.filter(u=>u.side===1);
  assert.deepEqual(foes.map(u=>u.monsterKind),kinds);
  assert.ok(foes.every(u=>u.level===11));
  for(const u of foes)u.awake=true;
  assert.deepEqual(map3SpawnActions({map,cell:scale},'act2').map(a=>[a.type,a.kind,a.level]),kinds.map(k=>['spawn',k,11]));
  b.active=hero.id;
  const Engine=spatialEngine(C,space,{},world),e=new Engine(b,()=>{}),q={e,b,foes,hero,foe:foes[0]};
  for(const u of b.units){
    if(u===hero){const ground=world.support(18,68,60);Object.assign(u,{tvCteSupport:{x:u.x,y:u.y-u.h*.5,z:ground.z,surfaceId:ground.surfaceId}});}
    C.migrateMovementBudget?.(u);e.worldBodies.get(u);
  }
  const start=foes.map(u=>at(q,u));
  let lost=0;
  for(let round=1;round<4;round++)lost+=enemyTurn(q,round)[hero.id];
  assert.ok(foes.some((u,i)=>flatGap(at(q,u),start[i])>1),'they close in');
  assert.ok(lost>100,'they hurt the knight');
  for(const u of foes){const p=at(q,u);assert.ok([p.x,p.y,p.z].every(Number.isFinite)&&world.support(p.x,p.y,p.z+.6),u.monsterKind+' stands on the ground');}

  const saved=copy(b),resumed=new Engine(saved,()=>{});
  for(const u of saved.units)assert.ok(flatGap(resumed.actorWorld(u),e.actorWorld(b.units.find(v=>v.id===u.id)))<1e-6,u.id);
  const r={e:resumed,b:saved,foes:saved.units.filter(u=>u.side===1),hero:saved.units[0]};r.foe=r.foes[0];
  enemyTurn(r,4);
  for(const u of r.foes)resumed.hurt(u,99999,hero.id,true);
  settle(r);
  assert.deepEqual(r.foes.filter(u=>!u.dead).map(u=>u.monsterKind),['keeper']);
});
