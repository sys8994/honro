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
// Walk with the motor from point to point. A point is [x, y, z roughly]; a fourth value 'jump' says that the ground is left on the way to it:
// at the very edge of what one stands on, as a player would. hop: leave the ground once, wherever one is stopped.
// Every point on the way is looked at, with the floor under it, not the last alone: `missed` names those that were not stood on.
export function walk({world,at,stand},points,{hop=false}={}){
  const [first,...rest]=points.map(p=>at(p)),jumps=points.slice(1).map(p=>p[3]==='jump'),{e,hero}=stand(first,rest.at(-1)),w=e.worldBodies,where=()=>w.get(hero).position,missed=[];
  const far=goal=>Math.hypot(where().x-goal.x,where().y-goal.y);
  for(const [n,goal] of rest.entries()){
    let still=0,left=hop||jumps[n]?1:0;
    for(let i=0;i<900&&(far(goal)>.3||jumps[n]&&!hero.hpx.ground);i++){
      const p={...where()},from=world.toLegacy(p,hero.hpx.ground??true),to=world.toLegacy(goal,goal);
      // At a run: at the last foothold before an edge, or a stride short of a rail or a stage of boards.
      if(jumps[n]&&left&&hero.hpx.ground){const d=far(goal)||1,ahead=(t,up)=>world.movement.surfaceAt(p.x+(goal.x-p.x)/d*t,p.y+(goal.y-p.y)/d*t,p.z+up),next=ahead(.34,.3),wall=[.5,.65,.8].map(t=>ahead(t,1.3)).some(f=>f&&f.z-p.z>.5);
        if(wall||!next||Math.abs(next.z-p.z)>.5||still>3){if(w.jump(hero))left--;still=0;}}
      hero.moveLeft=hero.maxMove;w.orderMotion(hero,to.x-from.x,to.y-from.y,1/30,undefined,1);w.advance(1/30);
      still=Math.hypot(where().x-p.x,where().y-p.y)<.004?still+1:0;
      if(hop&&left&&still>4){if(w.jump(hero))left--;still=0;}
      if(still>40)break;
    }
    if(n<rest.length-1){for(let i=0;i<30&&!hero.hpx.ground;i++)w.advance(1/30);const p=where(),ground=hero.hpx.ground;if(!ground||far(goal)>.55||Math.abs(p.z-goal.z)>.6){missed.push({point:n+1,want:[goal.x,goal.y,+goal.z.toFixed(2)],at:[p.x,p.y,p.z].map(v=>+v.toFixed(2)),air:!ground});break;}}
  }
  for(let i=0;i<60;i++)w.advance(1/30);
  return {end:where(),ground:hero.hpx.ground,goal:rest.at(-1),missed};
}
export const arrives=(r,label)=>{assert.deepEqual(r.missed,[],label+': not stood on, '+JSON.stringify(r.missed));assert.ok(r.ground&&gap(r.end,r.goal)<.8,label+': '+JSON.stringify([r.end,r.goal]));};
/** A way taken from its other end: the jump stays on the stretch it belongs to. */
export const reversed=points=>points.toReversed().map((p,i,l)=>i&&points[points.length-i][3]==='jump'?[p[0],p[1],p[2],'jump']:p.slice(0,3));
