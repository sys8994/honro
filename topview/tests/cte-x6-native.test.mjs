// CTE-X6 (WORLDCRAFT Phase 1): the native engine on the composite specimen.
// Placement and save by real support, enemy pursuit between floors, aim preview
// against the live projectile, and the tactical occluder gate. Fixture pattern
// follows cte-x3-native; nothing here inspects routes, layers or solutions.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {createCteX6Lab,x6Axis} from './fixtures/cte-x6-lab.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const packet=buildCtePacket(createCteX6Lab({cast:false})),map=cteRuntimeMap(packet);
const world=createWorldCombat(map,packet),space=terrainSpace(map,world);
const Engine=spatialEngine(C,space,{},world);
const ax=x6Axis(18);
const archTop=world.movement.surfaceAt(ax,18,Infinity,'x6-arch');
const underArch=world.movement.surfaceAt(ax-4,18,6);
const archAbove=world.movement.surfaceAt(ax-4,18,Infinity,'x6-arch');
const gorge=world.movement.surfaceAt(x6Axis(34)-5.5,34,6);
const chamber=world.movement.surfaceAt(30,34,6);
const rimAbove=world.movement.surfaceAt(30,34);
assert.ok(archTop&&underArch&&archAbove&&gorge&&chamber&&rimAbove&&archAbove.z-underArch.z>8&&rimAbove.z-chamber.z>10);

function fixture(playerFloor,enemyFloor,runtime={world,space,Engine}){
  const make=(cls,side,id,floor,extra={})=>{
    const loc=runtime.world.toLegacy(floor,floor),u=C.makeUnit(cls,side,loc.x,loc.y,{id,...extra});
    u.y+=u.h*.5;u.tvCteSupport=loc;return u;
  };
  const hero=make('archer',0,'p-archer',playerFloor,{loadout:['A01'],ranks:{A01:1},focus:10000,maxFocus:10000,critChance:0});
  const foe=make('knight',1,'x6-foe',enemyFloor,{hp:2000,maxHp:2000,armor:0,awake:true,loadout:['S01']});
  const b=C.createBattle(1,C.defaults(),'practice');
  Object.assign(b,{honroTopview:true,active:hero.id,side:0,phase:'aim',units:[hero,foe],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  b.width=runtime.space.width;b.height=runtime.space.height;
  const e=new runtime.Engine(b,()=>{});
  return {e,b,hero:e.unit(hero.id),foe:e.unit(foe.id)};
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

test('X6 native placement on rock and in the cave, melee isolation, and engine reconstruction',()=>{
  for(const [low,high] of [[underArch,archAbove],[chamber,rimAbove]]){
    const {e,b,hero,foe}=fixture(low,high);
    assert.ok(gap(e.actorWorld(hero),low)<.005&&gap(e.actorWorld(foe),high)<.005);
    assert.equal(e.spatialMeleeAllows(hero,foe),false,'same XY, different floor: no melee through rock');
    const a=world.toLegacy(low,low),z=world.toLegacy(high,high);
    assert.equal(space.walk(a,z,hero.r).complete,false);
    const saved=JSON.parse(JSON.stringify(b));
    const restored=new Engine(saved,()=>{});
    for(const [id,floor] of [[hero.id,low],[foe.id,high]]){
      const u=restored.unit(id),ground=restored.worldBodies.get(u).ground;
      assert.ok(gap(restored.actorWorld(u),floor)<.005);
      assert.equal(ground.surfaceId,floor.surfaceId);
      assert.ok(Math.abs(ground.z-floor.z)<.005);
    }
  }
});

test('X6 native enemy on the arch plans the real way down and its motor follows it',()=>{
  const {e,b,hero,foe}=fixture(gorge,archTop);
  foe.moveLeft=foe.maxMove;
  const start=performance.now();
  assert.ok(e.beginWorldEnemyMove(foe,hero,1,false),'AI must plan a physical path to the gorge floor');
  const ms=performance.now()-start,planned=foe.tvPath.length,end=foe.tvPath.at(-1);
  assert.ok(end.z<archTop.z+1.5,'first leg stays on real support');
  const target=world.toLegacy(gorge,gorge);
  let frames=0,replans=1,lowest=archTop.z;
  for(;frames<9000;frames++){
    const at=e.actorWorld(foe);lowest=Math.min(lowest,at.z);
    if(at.z<3&&Math.hypot(at.x-gorge.x,at.y-gorge.y)<6)break;
    if(foe.moveLeft<3){foe.moveLeft=foe.maxMove;b.round++;}
    if(!foe.tvPath?.length){assert.ok(e.beginWorldEnemyMove(foe,hero,1,false),'AI replans the remaining way');replans++;}
    e.travelToward(foe,target,1/30);
    e.worldBodies.advance(1/30);
  }
  const at=e.actorWorld(foe);
  console.log('X6 native AI descent',JSON.stringify({planned,firstPlanMs:+ms.toFixed(0),frames,replans,at}));
  assert.ok(at.z<3&&Math.hypot(at.x-gorge.x,at.y-gorge.y)<6,'native motor walked rim, ramp and floor: '+JSON.stringify(at));
});

test('X6 native aim preview and the live projectile stop on the same rock; the floor above is protected',()=>{
  for(const [label,low,high] of [['arch underside',underArch,archAbove],['cave roof',chamber,rimAbove]]){
    const {e,b,hero,foe}=fixture(low,high),hp=foe.hp,skill='A01',pitch=78,power=.8;
    const prediction=e.predict(hero,C.SKILLS[skill],0,power,undefined,true,false,pitch);
    assert.ok(prediction.firstContact?.xyz,label+': preview reports the real first terrain contact');
    let hit;
    e.onWorldContact=(p,h)=>{if(!hit&&h.terrain)hit=h;};
    assert.equal(e.fire(skill,0,power,false,undefined,pitch),true);
    for(let i=0;i<400&&b.projectiles.length;i++)for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
    assert.ok(hit?.xyz,label+': live projectile terrain contact');
    const delta=gap(hit.xyz,prediction.firstContact.xyz);
    console.log('X6 native shot',label,JSON.stringify({predicted:prediction.firstContact.xyz,delta}));
    assert.ok(delta<1e-5,label+' preview and live contact differ by '+delta);
    assert.ok(hit.xyz.z>low.z+1&&hit.xyz.z<high.z,label+': stopped by the ceiling between the two floors');
    assert.equal(foe.hp,hp,label+': actor above is not hit through solid rock');
  }
});

test('X6 tactical arm stops before embedded rock and the cave roof; structural rock is never opened',async()=>{
  const {tacticalCutawayTarget,tacticalArmReach}=await import('../src/world3d-camera-cutaway.mjs');
  // Camera position is Three.js space: x, height, y.
  const eye=(p,rise)=>({x:p.x,y:p.z+rise,z:p.y+5});
  // CAMERA_BOUNDS 2026-12-14: rock between eye and actor stays opaque.
  assert.equal(tacticalCutawayTarget(world.collision,eye(underArch,22),underArch,1.75,.24),null,'actor under the arch');
  assert.equal(tacticalCutawayTarget(world.collision,eye(chamber,24),chamber,1.75,.24),null,'actor in the cave');
  assert.equal(tacticalCutawayTarget(world.collision,eye(archTop,12),archTop,1.75,.24),null,'actor on top of the arch is in plain view');
  for(const [label,p,rise,open] of [['under the arch',underArch,22,false],['in the cave',chamber,24,false],['on the arch',archTop,12,true]]){
    const start={...p,z:p.z+.35},end={x:p.x,y:p.y+5,z:p.z+rise};
    const t=tacticalArmReach(world.collision,start,end);
    const at={x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t,z:start.z+(end.z-start.z)*t};
    if(open)assert.equal(t,1,label);
    else assert.ok(t<1,label+' arm is shortened');
    assert.equal(world.collision.solidAt(at),false,label+' eye in free space');
    assert.equal(world.collision.occluded(start,at,0,f=>f.kind!=='water'),false,label+' sees its focus');
  }
});

test('06 native engine uses the full campaign field: under and over the arch, both rims and the climb between',async()=>{
  const {gunzipSync}=await import('node:zlib'),{readFile}=await import('node:fs/promises');
  const {cteCampaignMap}=await import('../src/cte/campaign-placement.mjs');
  const {buildWorldCollision}=await import('../src/world3d-collision.mjs');
  const data=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-06-world3d.json.gz',import.meta.url))));
  const index=buildWorldCollision(data),map=cteCampaignMap(data,data.campaign.manifest,index);
  const world=createWorldCombat(map,data,index),space=terrainSpace(map,world),m=world.movement;
  const Engine=spatialEngine(C,space,{},world),runtime={Engine,space,world};
  const spot=(name,height)=>m.surfaceAt(...data.campaign.manifest.anchors[name],height);
  assert.equal(world.collision,index);
  // The gravel beside the spring, and the back of the rock that spans the gorge above it.
  const low=m.surfaceAt(49.8,17.2,6),upper=m.surfaceAt(49.8,17.2);
  assert.ok(upper.surfaceId==='wind-window'&&upper.z-low.z>12);
  const {e,b,hero,foe}=fixture(low,upper,runtime);
  assert.deepEqual([b.width,b.height],[12600,14400]);
  Object.assign(b,{mode:'campaign',honroTopview:1,honroStage:6,tvCteMapId:data.cte.mapId,
    tvCteCampaign:'cte-act1',tvElevationRevision:data.elevationRevision,tvCteBindingRevision:data.campaign.bindingRevision});
  const restore=state=>JSON.parse(JSON.stringify(state));
  const save=restore(b),resumed=new Engine(save,()=>{});
  assert.ok(gap(resumed.actorWorld(resumed.unit(hero.id)),low)<.005);
  const {tacticalArmReach}=await import('../src/world3d-camera-cutaway.mjs');
  assert.ok(tacticalArmReach(index,{...low,z:low.z+.35},{x:49.8,y:17.4,z:30})<1,'the arm stays under the arch');
  const pitch=80,power=.8,skill='A01',hp=foe.hp;
  const prediction=e.predict(hero,C.SKILLS[skill],0,power,undefined,true,false,pitch);
  let hit;
  e.onWorldContact=(projectile,contact)=>{if(!hit&&contact.terrain)hit=contact;};
  assert.ok(e.fire(skill,0,power,false,undefined,pitch));
  for(let i=0;i<400&&b.projectiles.length;i++)for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
  assert.ok(hit?.xyz&&hit.xyz.z<upper.z&&hit.xyz.z>low.z+1);
  assert.ok(gap(hit.xyz,prediction.firstContact.xyz)<1e-5);
  assert.equal(foe.hp,hp);

  // From rim to rim over the arch: nobody has to go down into the gorge for it.
  for(const [a,z] of [['archWest','archEast'],['archEast','archWest']]){
    const over=m.route(spot(a),spot(z),.2);
    assert.ok(over.points?.length&&over.cost<45&&over.points.every(p=>p.z>12),a+' → '+z);
  }
  // And from the gravel through the shallows to the spring.
  assert.ok(m.route(spot('objective'),spot('supply-spring'),.2).points?.length);
  // The stream lies between these two: the way there leads over the stone bridge.
  const bank=fixture(spot('climb'),spot('descentFoot'),runtime);
  const {e:ai,foe:u}=bank;
  u.moveLeft=u.maxMove;
  let guided=false;
  const original=ai.walkRouteSteps;
  ai.walkRouteSteps=function*(...args){guided||=args[5];return yield* original.apply(this,args);};
  const steps=ai.beginWorldEnemyMoveSteps(u,bank.hero,1,false);
  let result;
  for(let i=0;i<3000&&!result;i++){ai.planningBudget(4);result=ai.continuePlanning(steps);}
  assert.ok(result?.value&&guided&&u.tvPath.length);

  // A bounded plan ending inside the motor's arrival radius must not
  // spend successive slices replanning an already reached point.
  const lip=fixture(spot('archEast'),spot('archWest'),runtime);
  lip.foe.moveLeft=lip.foe.maxMove;
  if(lip.e.beginWorldEnemyMove(lip.foe,lip.hero,1,false)){
    const from=lip.e.walkOrigin(lip.foe),end=lip.foe.tvPath.at(-1);
    assert.ok(Math.hypot(end.x-from.x,end.y-from.y)>3||Math.abs(end.z-from.z)>.06);
  }

  // Pursuit up the ledge road. Only physical approach matters, not the path
  // selected by the motor.
  const lower=fixture(spot('climb'),spot('hairpin'),runtime);
  const near=()=>gap(lower.e.actorWorld(lower.foe),lower.e.actorWorld(lower.hero))<3;
  for(let i=0;i<2000&&!near();i++){
    const {e,foe,hero}=lower;
    if(foe.moveLeft<3){foe.moveLeft=foe.maxMove;lower.b.round++;}
    if(!foe.tvPath?.length)assert.ok(e.beginWorldEnemyMove(foe,hero,1,false));
    e.travelToward(foe,hero.tvCteSupport,1/30);
    e.worldBodies.advance(1/30);
  }
  assert.ok(near());

  // Follow the real campaign's stretcher with its authored HPX dimensions.
  // Nowi hauls it from the front shafts (2026-12-16); the litter never walks
  // on its own. Only the escort's position and the boss defeat are staged.
  const {installChapterMotion,LITTER_GAP,LITTER_SLACK,LITTER_WARDEN_STOP}=await import('../src/chapter-motion.mjs');
  const product={space};
  installChapterMotion(product);
  const start=map.convoy[0],mid=map.convoy.at(-2),front=map.convoy[1];
  const along=Math.hypot(front.x-start.x,front.y-start.y),scale=world.scale;
  const lead={x:start.x+(front.x-start.x)/along*LITTER_GAP*scale,y:start.y+(front.y-start.y)/along*LITTER_GAP*scale};
  const carrier=C.makeUnit('knight',2,start.x,start.y+55,{id:'objective',h:110,r:34,role:'ward',fixed:true,
    honroType:'civilian',honroCivilian:true,tvCteSupport:start});
  const bearer=C.makeUnit('knight',2,lead.x,lead.y+45,{id:'ally-ropeguard',h:90,r:20,honroAlly:true,allyRole:'porter'});
  const boss=C.makeUnit('knight',1,mid.x,mid.y+230,{id:'midboss-stage6',h:460,honroMonsterPattern:'bridgeWarden',tvCteSupport:mid});
  const escort=restore({...b,phase:'aim',honroState:{rescued:true},units:[bank.hero,carrier,bearer,boss],projectiles:[]});
  const convoy=new Engine(escort,()=>{}),cart=convoy.unit('objective'),nowi=convoy.unit('ally-ropeguard'),warden=convoy.unit('midboss-stage6');
  const exit=map.convoy.at(-1);
  const gapOf=()=>{const a=convoy.walkOrigin(nowi),c=convoy.walkOrigin(cart);return Math.hypot(a.x-c.x,a.y-c.y)/scale;};
  let stopped=false,crossed=false,widest=0;
  for(let i=0;i<2400;i++){
    const {x,y}=cart,at=convoy.walkOrigin(nowi),goal=map.convoy[Math.min(map.convoy.length-1,(nowi.tvConvoyStep??1)+1)];
    const d=Math.hypot(goal.x-at.x,goal.y-at.y)||1,k=Math.min(d,1300)/d;
    convoy.planningBudget(4);
    product.guideCarrier(convoy,cart,[{x:at.x+(goal.x-at.x)*k,y:at.y+(goal.y-at.y)*k+cart.h/2,h:cart.h}],1/30);
    assert.equal(convoy.b.honroState.litterHauler,'ally-ropeguard');
    widest=Math.max(widest,gapOf());
    crossed||=cart.tvCteSupport?.surfaceId==='slab-bridge';
    if(product.litterArrived(convoy,cart))break;
    if(x!==cart.x||y!==cart.y)continue;
    if(!stopped&&Math.hypot(nowi.x-mid.x,nowi.y-nowi.h/2-mid.y)<(LITTER_WARDEN_STOP+.3)*scale){
      stopped=true;warden.dead=true;warden.hp=0;
    }
  }
  assert.ok(widest<=LITTER_GAP+LITTER_SLACK+.05,'the litter stays at the bearer\'s hands: '+widest);
  assert.ok(crossed&&stopped&&product.litterArrived(convoy,cart));
  // Without a hand on the shafts the litter does not move.
  const before={x:cart.x,y:cart.y};nowi.dead=true;nowi.hp=0;
  for(let i=0;i<30;i++)product.guideCarrier(convoy,cart,[{x:exit.x,y:exit.y+55,h:110}],1/30);
  assert.deepEqual({x:cart.x,y:cart.y},before);
  // A companion who steps up to the front handles takes them over.
  const helper=convoy.unit(bank.hero.id),grip=product.litterFront(convoy,cart);
  Object.assign(helper,{x:grip.x,y:grip.y+helper.h/2,dead:false,hp:Math.max(1,helper.hp)});delete helper.tvCteSupport;
  assert.equal(product.litterHauler(convoy)?.id,helper.id);
  const heading=cart.tvLitterHeading;
  helper.x+=heading.x*scale;helper.y+=heading.y*scale;
  product.towLitter(convoy);
  assert.ok(Math.hypot(cart.x-before.x,cart.y-before.y)>.5*scale,'the litter follows the companion');
});

test('a live A01 and its preview hit the same stockade section on the approach',async()=>{
  const {createMap}=await import('../editor/terrain-edit.mjs');
  const source=createMap({width:18,height:12,cellMeters:1});
  source.fences=[{id:'wing',style:'stockade',points:[[8,2],[8,10]]}];
  const p=buildCtePacket(source),map=cteRuntimeMap(p),world=createWorldCombat(map,p),space=terrainSpace(map,world);
  const {e,b,hero,foe}=fixture(world.movement.surfaceAt(4,6),world.movement.surfaceAt(12,6),
    {world,space,Engine:spatialEngine(C,space,{},world)});
  const prediction=e.predict(hero,C.SKILLS.A01,0,.8,undefined,true,false,0),hp=foe.hp;
  let contact;
  e.onWorldContact=(_,h)=>{if(!contact&&h.terrain)contact=h;};
  assert.ok(e.fire('A01',0,.8,false,undefined,0));
  for(let i=0;i<120&&b.projectiles.length;i++)for(const shot of [...b.projectiles])e.stepProjectile(shot,1/30);
  assert.ok(contact?.xyz&&Math.abs(contact.xyz.x-8)<.25,JSON.stringify(contact?.xyz));
  assert.ok(gap(contact.xyz,prediction.firstContact.xyz)<1e-5);
  assert.equal(foe.hp,hp);
});
