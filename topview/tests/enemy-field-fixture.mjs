// A bare plain with the party on one side and a row of enemies on the other, driven by the real engine.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {C,answer,groupTurn} from './monster-ai-fixture.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';

export const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
export const scale=112.5;
vm.runInThisContext(read('shared/runtime/monster-rework-roster.js'));
export const copy=v=>JSON.parse(JSON.stringify(v));
export const manifest=JSON.parse(read('topview/assets/characters3d/manifest.json'));
export const wall=x=>({id:'wall-'+x,kind:'cliff',material:'rock',level:0,landable:false,
  points:[x,0,0,x,25,0,x,25,3, x,0,0,x,25,3,x,0,3, x,25,0,x,0,0,x,25,3, x,0,0,x,0,3,x,25,3]});

let flat;
export function engineOn(map,packet,b,events=[]){
  const world=createWorldCombat(map,packet);
  const Engine=spatialEngine(C,terrainSpace(map,world),{},world);
  return new Engine(b,e=>events.push(e));
}
export function field(rows,{heroes=[['archer',16,12]],walls=[],stage=17,packet:land}={}){
  const packet=land??(walls.length||!flat?buildCtePacket(createMap({width:30,height:25,cellMeters:1})):flat);
  if(walls.length)packet.collision.surfaces.push(...walls);else if(!land)flat=packet;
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
export const at=(q,u)=>q.e.actorWorld(u);
export const flatGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function settle(q){for(let i=0;i<240;i++){q.e.tick(1/30);if(i>9&&!q.e.worldBodies.busy()&&!q.b.projectiles.length)return;}}
// What every body lost in one enemy group turn; the party rests afterwards.
export function enemyTurn(q,round){
  const before=new Map(q.b.units.map(u=>[u.id,u.hp]));
  q.b.round=round;q.b.teamEnds=[q.b.teamEnds[0]+1,q.b.teamEnds[1]];
  groupTurn(q,30,q.foes.filter(u=>!u.dead&&u.side===1));settle(q);
  const lost=Object.fromEntries(q.b.units.map(u=>[u.id,before.get(u.id)-u.hp]));
  q.b.teamEnds=[q.b.teamEnds[0],q.b.teamEnds[1]+1];
  answer(q);
  return lost;
}
