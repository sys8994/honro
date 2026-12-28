// Walks a chapter's ground with the real motor: what LANDSCAPE says can be reached, is reached on foot.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';

export const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

export async function place(id){
  const packet=JSON.parse(gunzipSync(await readFile(new URL(`../data/cte-${id}-world3d.json.gz`,import.meta.url))));
  const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet),space=terrainSpace(map,world),Engine=spatialEngine(C,space,{},world);
  const at=([x,y,z=60])=>{const p=world.movement.surfaceAt(x,y,z);assert.ok(p,`${id}: ground at ${x},${y}`);return p;};
  function stand(a,b){
    const make=(cls,side,id,floor,extra={})=>{const loc=world.toLegacy(floor,floor),u=C.makeUnit(cls,side,loc.x,loc.y,{id,...extra});u.y+=u.h*.5;u.tvCteSupport=loc;return u;};
    const hero=make('archer',0,'p-archer',a,{loadout:['A01'],ranks:{A01:1},focus:10000,maxFocus:10000,critChance:0}),foe=make('knight',1,'foe',b,{hp:2000,maxHp:2000,armor:0,awake:true,loadout:['S01']});
    const battle=C.createBattle(1,C.defaults(),'practice');
    Object.assign(battle,{honroTopview:true,active:hero.id,side:0,phase:'aim',honroState:{},units:[hero,foe],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
    battle.width=space.width;battle.height=space.height;
    const e=new Engine(battle,()=>{});return {e,b:battle,hero:e.unit(hero.id)};
  }
  return {packet,world,at,stand};
}
// Walk with the motor from point to point; hop: leave the ground once on the way.
export function walk({world,at,stand},points,{hop=false}={}){
  const [first,...rest]=points.map(at),{e,hero}=stand(first,rest.at(-1)),w=e.worldBodies,where=()=>w.get(hero).position;
  for(const goal of rest){
    let still=0,jumped=!hop;
    for(let i=0;i<900&&Math.hypot(where().x-goal.x,where().y-goal.y)>.3;i++){
      const p={...where()},from=world.toLegacy(p,hero.hpx.ground??true),to=world.toLegacy(goal,goal);
      hero.moveLeft=hero.maxMove;w.orderMotion(hero,to.x-from.x,to.y-from.y,1/30,undefined,1);w.advance(1/30);
      still=Math.hypot(where().x-p.x,where().y-p.y)<.004?still+1:0;
      if(!jumped&&still>4){jumped=w.jump(hero);still=0;}
    }
  }
  for(let i=0;i<60;i++)w.advance(1/30);
  return {end:where(),ground:hero.hpx.ground,goal:rest.at(-1)};
}
export const arrives=(r,label)=>assert.ok(r.ground&&gap(r.end,r.goal)<.8,label+': '+JSON.stringify([r.end,r.goal]));
