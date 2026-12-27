// LANDSCAPE-1 (game/docs/genesis/LANDSCAPE_1_REPORT.ko.md): the banks, steps and
// slabs built in 6장, 14장 and 21장 are ground to the real motor and to a real shot.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

async function place(id){
  const packet=JSON.parse(gunzipSync(await readFile(new URL(`../data/cte-${id}-world3d.json.gz`,import.meta.url))));
  const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet),space=terrainSpace(map,world),Engine=spatialEngine(C,space,{},world);
  const at=([x,y,z=60])=>{const p=world.movement.surfaceAt(x,y,z);assert.ok(p,`${id}: ground at ${x},${y}`);return p;};
  function stand(a,b){
    const make=(cls,side,id,floor,extra={})=>{const loc=world.toLegacy(floor,floor),u=C.makeUnit(cls,side,loc.x,loc.y,{id,...extra});u.y+=u.h*.5;u.tvCteSupport=loc;return u;};
    const hero=make('archer',0,'p-archer',a,{loadout:['A01'],ranks:{A01:1},focus:10000,maxFocus:10000,critChance:0}),foe=make('knight',1,'foe',b,{hp:2000,maxHp:2000,armor:0,awake:true,loadout:['S01']});
    const battle=C.createBattle(1,C.defaults(),'practice');
    Object.assign(battle,{honroTopview:true,active:hero.id,side:0,phase:'aim',units:[hero,foe],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
    battle.width=space.width;battle.height=space.height;
    const e=new Engine(battle,()=>{});return {e,b:battle,hero:e.unit(hero.id)};
  }
  return {world,at,stand};
}
// Walk with the motor from point to point; hop: leave the ground once on the way.
function walk({world,at,stand},points,{hop=false}={}){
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
const arrives=(r,label)=>assert.ok(r.ground&&gap(r.end,r.goal)<.8,label+': '+JSON.stringify([r.end,r.goal]));

const village=await place('act2-04'),town=await place('act3-01'),gorge=await place('act1-06');
// The head of a bank is level with the ground it holds: no rail there, along it or over it.
test('the head of a bank can be walked along and stepped off',()=>{
  for(const [label,site,way] of [['14장 along',village,[[66.4,51.3,7],[71,51.3,7]]],['14장 off',village,[[70,50,7],[70,53.4,5]]],['21장 along',town,[[44,35],[37,36.8]]],['21장 off',town,[[38,35],[38,40]]]])arrives(walk(site,way),label);
});
test('14장: the steps let into the banks join the terraces of the village, both ways',()=>{
  for(const [label,way] of [['east',[[74,62.4,2],[74,50,7]]],['west',[[37,62,3],[37,49.6,7]]]]){arrives(walk(village,way),label+' up');arrives(walk(village,way.toReversed()),label+' down');}
});
test('21장: the field steps lead to the shrine tree, and a low bank can be jumped',()=>{
  arrives(walk(town,[[34,51],[34,43.2]]),'steps');
  arrives(walk(town,[[33,41.6],[26.4,41],[26,36.4]]),'shrine');
  arrives(walk(town,[[38,39.6],[38,35]],{hop:true}),'bank');
});
test('6장: the broad stone with the board is within reach of the water path',()=>{
  arrives(walk(gorge,[[57.4,90],[60.5,90],[63,88.5],[62.6,84.8]]),'board');
});
test('a shot from the new ground lands where the preview says',()=>{
  for(const [label,{at,stand},from,to,pitch] of [['14장',village,[74,54.6,5],[56,66,4],20],['21장',town,[34,43.2],[56,52],35],['6장',gorge,[62.4,84.6],[70,80],30]]){
    const {e,b,hero}=stand(at(from),at(to)),p=C.SKILLS.A01,prediction=e.predict(hero,p,0,.5,undefined,true,false,pitch);let hit;
    e.onWorldContact=(_,h)=>{if(!hit&&h.terrain)hit=h;};
    assert.equal(e.fire('A01',0,.5,false,undefined,pitch),true,label);
    for(let i=0;i<900&&b.projectiles.length;i++)for(const q of [...b.projectiles])e.stepProjectile(q,1/30);
    assert.ok(hit?.xyz&&prediction.firstContact?.xyz&&gap(hit.xyz,prediction.firstContact.xyz)<1e-4,label+' '+JSON.stringify([hit?.xyz,prediction.firstContact?.xyz]));
  }
});
