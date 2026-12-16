import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {buildCore} from '../../game/engine/build.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';

globalThis.HonroTopview={world3d:true};
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
const native={HONRO_CORE:C,HONRO_BALANCE:JSON.parse(readFileSync('game/config/balance.json'))};
for(const name of ['world','contribution-xp','progression'])
  vm.runInNewContext(readFileSync('shared/runtime/'+name+'.js','utf8'),native);
Object.assign(globalThis,native);

function arena(kind='crow',walls=[]){
  const packet=buildCtePacket(createMap({width:30,height:25,cellMeters:1}));
  packet.collision.surfaces.push(...walls);
  const map=cteRuntimeMap(packet),world=createWorldCombat(map,packet),scale=world.scale;
  const Engine=spatialEngine(C,terrainSpace(map,world),{},world);
  const b=C.createBattle(1,C.defaults(),'practice'),events=[];
  const hero=C.makeUnit('occultist',0,14*scale,12*scale,{id:'p-occultist',hp:2000,maxHp:2000,loadout:['O11','O12','O13']});
  const foe=C.makeUnit('knight',1,10*scale,12*scale,{id:'foe',honroType:kind,
    fixed:kind==='crow'||kind==='bat',awake:true,moveLeft:715,maxMove:715,walkSpeed:290,
    loadout:[...HonroWorld.archetypes[kind].skills],hp:2000,maxHp:2000,focus:100,maxFocus:100});
  for(const u of [hero,foe])u.y+=u.h*.5;
  Object.assign(b,{honroTopview:1,honroStage:5,practiceCombat:true,units:[hero,foe],active:hero.id,phase:'aim',
    honroMonsterReworkRevision:1,side:0,wind:0,projectiles:[],fields:[],drafts:[],zones:[],stakes:[]});
  const e=new Engine(b,ev=>events.push(ev));
  for(const u of b.units)e.worldBodies.get(u);
  return {e,b,hero,foe,scale,events,Engine};
}
const wall={id:'wall',kind:'rock',material:'rock',surfaceId:'wall',landable:false,
  points:[12,2,0,12,22,0,12,2,2,12,2,2,12,22,0,12,22,2]};
const ceiling={id:'roof',kind:'rock',material:'rock',surfaceId:'roof',landable:false,
  points:[5,5,2.3,5,20,2.3,12,5,2.3,12,5,2.3,5,20,2.3,12,20,2.3]};

test('air steps pay for achieved vertical distance and respect overhead clearance',()=>{
  for(const kind of ['crow','bat']){
    const {e,foe,hero,scale}=arena(kind,[wall]);
    const start={...e.actorWorld(foe)},left=foe.moveLeft;
    assert(!e.spatialLinkClear(foe,hero));
    assert(e.beginWorldEnemyMove(foe,hero,5,true));
    const goal=foe.tvPath.at(-1);
    for(let i=0;i<180&&foe.tvPath?.length;i++){
      e.travelToward(foe,goal,1/30);e.stepWorldBodies(1/30);
    }
    const rise=e.actorWorld(foe).z-start.z;
    assert(rise>.4);
    assert(left-foe.moveLeft>=rise*scale-1);
    assert(e.spatialLinkClear(foe,hero));
    const low=arena(kind,[wall,ceiling]);
    if(low.e.beginWorldEnemyMove(low.foe,low.hero,5,true))
      assert(low.foe.tvPath.every(p=>p.flightZ<2.3));
    low.foe.groundedByPull=true;
    assert.equal(low.e.beginWorldEnemyMove(low.foe,low.hero,5,true),false);
  }
});

test('summon queue keeps owner, duration, fixed anchors and nearby protection',()=>{
  const {e,b,hero,foe,scale}=arena('shade');
  const spirits=['warden','stalker','charger','lantern','earthbound'].map((kind,i)=>
    e.spawnSummon(hero,kind,(14+i)*scale,10*scale,1,1,false,undefined,'O11'));
  assert(spirits.every(Boolean));
  const before=spirits.map(u=>({at:{...e.actorWorld(u)},end:u.summonExpires}));
  assert.equal(e.runSummonTurn(hero.id),4);
  for(let i=0;i<700&&b.summonTurn;i++){
    e.planningBudget(4);e.stepSummonTurn(1/30);e.stepWorldBodies(1/30);
    for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
  }
  assert(!b.summonTurn);
  assert(hero.shield>0&&foe.hp<foe.maxHp);
  for(const [i,u] of spirits.entries()){
    assert.equal(u.summonOwner,hero.id);assert.equal(u.summonExpires,before[i].end);
    if(i===0||i>=3)assert.deepEqual(e.actorWorld(u),before[i].at);
  }
});
