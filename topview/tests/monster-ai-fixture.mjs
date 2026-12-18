import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {buildCore} from '../../game/engine/build.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {canonPattern} from '../../tests/monster-effects-helpers.mjs';

globalThis.HonroTopview={world3d:true};
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
const native={HONRO_CORE:C,HONRO_PROGRESSION:JSON.parse(readFileSync('game/config/progression.json'))};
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
  const foe=C.makeUnit('knight',1,10*scale,12*scale,{id:'foe',honroType:kind,monsterKind:kind,
    fixed:['crow','bat','lantern'].includes(kind),awake:true,moveLeft:715,maxMove:715,walkSpeed:290,
    loadout:[...HonroWorld.archetypes[kind].skills],hp:2000,maxHp:2000,focus:100,maxFocus:100});
  for(const u of [hero,foe])u.y+=u.h*.5;
  Object.assign(b,{honroTopview:1,honroStage:5,practiceCombat:true,units:[hero,foe],active:hero.id,phase:'aim',
    honroMonsterReworkRevision:1,side:0,wind:0,projectiles:[],fields:[],drafts:[],zones:[],stakes:[]});
  const e=new Engine(b,ev=>events.push(ev));
  for(const u of b.units)e.worldBodies.get(u);
  return {e,b,hero,foe,scale,events,Engine,map};
}
function encounter(skill,high=0,second=false){
  const q=arena('shade'),{e,b,foe,hero}=q;
  b.honroMonsterEffectsRevision=1;
  e.worldBodies.place(hero,{x:12.5,y:12,z:high},true);
  if(skill.startsWith('H')){
    foe.honroMonsterEffectSkill=skill;
    foe.loadout=['HSH01',skill];
  }else{
    canonPattern(C,foe,skill);
    foe.honroMonsterState={nextCast:Number(second)};
  }
  return q;
}
function groupTurn({e,b,foe},fps=30,group=[foe]){
  const ids=group.map(u=>u.id);
  for(const u of group)Object.assign(u,{acted:false,moveLeft:u.maxMove});
  Object.assign(b,{active:ids[0],side:1,phase:'enemy',turnAge:.5,queue:[...ids],
    enemyTurn:{version:1,groups:[{members:ids,solo:false}],cursor:0,
      actions:ids.map(owner=>({owner,state:'ready'})),next:0,completed:[],review:0,startShot:b.shot,delivered:[]}});
  for(let i=0;i<900&&!group.every(u=>u.acted);i++){
    if(i%(30/fps)===0)e.planningBudget(4);
    e.tick(1/30);
  }
  assert(group.every(u=>u.acted));
}
function answer({e,b,hero}){
  delete b.enemyTurn;
  Object.assign(b,{active:hero.id,phase:'aim',side:0,queue:[hero.id],turnAge:.5});
  hero.acted=false;
  assert(e.canAct());
  e.tick(1/30);e.finishAction(true);
}

export {C,arena,encounter,groupTurn,answer};
