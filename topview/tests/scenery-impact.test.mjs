import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import catalog from '../editable/terrain/doodads.json' with {type:'json'};
import {sceneryRows} from '../src/hpx-scenery.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};

function scene(asset,style,skill='A01',extra=[],material='path'){
  const source=createMap({width:extra.length?34:20,height:14,cellMeters:1,material});
  for(const [id,asset,x,y] of extra)source.entities.push({kind:"doodad",id,asset,x,y,surfaceId:"ground"});
  if(style)source.fences=[{id:'wing',style,curve:true,points:[[7,1],[8,5],[8,9],[7,13]]}];
  if(skill==='M06'&&style&&!extra.length)source.entities.push({id:'herb',kind:'doodad',asset:'fern',x:7,y:7.5,surfaceId:'ground'});
  if(asset)source.entities.push({kind:'doodad',asset,id:'subject',x:8,y:7,surfaceId:'ground'});
  const packet=buildCtePacket(source,catalog),map=cteRuntimeMap(packet),w=createWorldCombat(map,packet);
  const space=terrainSpace(map,w),Engine=spatialEngine(C,space,{},w);
  const units=[4,13].map((x,i)=>{
    const floor=w.movement.surfaceAt(x,7),loc=w.toLegacy(floor,floor);
    const u=C.makeUnit(i?'knight':C.SKILLS[skill].cls,i,loc.x,loc.y,{id:i?'enemy':'p-'+C.SKILLS[skill].cls,focus:1e4,maxFocus:1e4,
      hp:2000,maxHp:2000,loadout:[i?'S01':skill],ranks:{[skill]:1},critChance:0});
    u.y+=u.h*.5;u.tvCteSupport=loc;return u;
  });
  const b=Object.assign(C.createBattle(1,C.defaults(),'practice'),{
    honroTopview:true,phase:'aim',wind:0,side:0,active:units[0].id,width:space.width,height:space.height,
    units,projectiles:[],zones:[],stakes:[],fields:[],drafts:[],physics:C.makePhysics()});
  const events=[],fresh=structuredClone(b);
  const e=new Engine(b,event=>{if(event.name==='sceneryImpact')events.push(...event.hits);});
  function blast(skill,id=1,damage=1,boost=1){
    const xyz={x:7.69,y:7,z:.25},pos=w.toLegacy(xyz);
    const p={...pos,xyz,id,owner:b.active,skill,skillRank:1,mode:'blast',damage,impulseBoost:boost,blast:w.scale*1.6};
    e.blast(p.x,p.y,p.blast,damage,p.owner,false,p);
  }
  const ray=(y=7,z=.38)=>w.collision.sweep({x:5,y,z},{x:11,y,z},0,f=>f.kind==='prop');
  return {b,w,e,Engine,packet,fresh,events,blast,ray,rows:sceneryRows(packet)};
}

test('only the actual arrow exiting an active veil carries drops to its terminal dry contact',()=>{
  function shoot({x=6,half=.12,off=false,z=[-1,4],material='dirt',y=9}={}){
    const {b,e,w}=scene(null,null,'A01',[],material),events=[];
    w.veils.push({a:[x,4],b:[x,y],z,half,pull:0,until:'off'});
    b.honroJourney={flags:{off}};
    const send=e.emit;
    e.emit=function(type,ev){
      if(type==='fx'&&ev.name==='arrowLodged')events.push(ev);
      return send.apply(this,arguments);
    };
    const forecast=e.predict(e.active,C.SKILLS.A01,0,.8,undefined,true,false,-15);
    assert.equal(events.length,0);
    assert.equal(e.waterPass,undefined);
    let hit;
    e.onWorldContact=(_,h)=>{hit??=h;};
    assert.ok(e.fire('A01',0,.8,false,-15));
    const shaft=b.projectiles[0];
    for(let i=0;i<120&&b.projectiles.length;i++)e.stepProjectile(shaft,1/30);
    assert.equal(events.length,1);
    assert.ok(Math.abs(forecast.firstContact.xyz.x-hit.xyz.x)<1e-5);
    assert.ok(!('wetNormal' in events[0].arrow));
    assert.ok(!('waterfallTouched' in shaft));
    if(events[0].wetNormal)assert.deepEqual(events[0].wetNormal,hit.worldSurface.normal);
    return {wet:'wetNormal' in events[0],xyz:hit.xyz,velocity:hit.velocity};
  }
  const dry=shoot({off:true}),wet=shoot();
  assert.equal(dry.wet,false);
  assert.deepEqual(wet,{...dry,wet:true});
  assert.equal(shoot({half:.001,material:'path'}).wet,true);
  assert.equal(shoot({material:'rock-wet'}).wet,false);
  assert.equal(shoot({x:wet.xyz.x}).wet,false);
  assert.equal(shoot({x:wet.xyz.x+.2,half:.01}).wet,false);
  assert.equal(shoot({y:6}).wet,false);
  assert.equal(shoot({z:[3,6]}).wet,false);
});

test('a wet shot sticks to wood, passes it or splits there without sharing the parent receipt',()=>{
  for(const skill of ['A01','A02','A15']){
    const {e,b,w}=scene(null,'stockade',skill,[],'dirt'),events=[],contacts=[];
    w.veils.push({a:[6,4],b:[6,11],z:[-1,5],half:.2,pull:0});
    const send=e.emit;
    e.emit=function(type,ev){
      if(type==='fx'&&ev.name==='arrowLodged')events.push(ev);
      return send.apply(this,arguments);
    };
    e.onWorldContact=(p,h)=>contacts.push(h.worldSurface?.material);
    assert.ok(e.fire(skill,0,.8,false,-8));
    const parent=b.projectiles[0].id;
    for(let i=0;i<120&&b.projectiles.length;i++)for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
    assert.equal(contacts[0],'wood');
    if(skill==='A15'){
      // Some children turn back through the very same curtain. The ones
      // landing between the stockade and the water stayed on the dry side.
      const returned=events.filter(ev=>ev.xyz.x<5.8);
      const near=events.filter(ev=>ev.xyz.x>6.2&&!ev.arrow.target);
      assert.ok(events.every(ev=>ev.arrow.id!==parent));
      assert.ok(returned.length&&returned.every(ev=>ev.wetNormal));
      assert.ok(near.length&&near.every(ev=>!ev.wetNormal));
      assert.ok(events.every(ev=>!ev.arrow.target||!ev.wetNormal));
    }else{
      assert.equal(events.length,1);
      assert.equal(events[0].arrow.id,parent);
      assert.equal(contacts.at(-1),skill==='A02'?'dirt':'wood');
      assert.ok(events[0].wetNormal);
    }
  }
});

test('a pass belongs to the shaft across substeps, not to copied or cancelled projectiles',()=>{
  const {e,w,b}=scene(null,null);
  w.veils.push({a:[6,5],b:[6,9],half:1,z:[0,2],pull:60,until:'off'});
  const at=(x,y=7,z=1)=>({x,y,z}),p={},from=at(4),middle=at(6),end=at(8);
  b.honroJourney={flags:{}};
  e.carryWater(p,from,at(5)); // first step ends exactly on the boundary
  e.carryWater(p,at(5),middle);
  e.carryWater(p,middle,middle);
  const child={...p};
  e.carryWater(child,middle,end);
  assert.equal(e.waterPass.get(child),undefined);
  e.carryWater(p,middle,end);
  assert.equal(e.waterPass.get(p),true);
  const next={};
  e.carryWater(next,from,middle);
  b.honroJourney.flags.off=true;
  e.carryWater(next,middle,end);
  assert.equal(e.waterPass.get(next),undefined);
  b.honroJourney.flags.off=false;
  e.carryWater(next,at(4,10),at(8,10)); // tangent at the round end
  e.carryWater(next,at(4,7,1),at(8,7,6)); // above it at the crossing
  assert.equal(e.waterPass.get(next),undefined);
  e.carryWater(next,at(4,9.95),at(8,9.95));
  assert.equal(e.waterPass.get(next),true);
});

test('the qi sweep belongs to its own real dirt impact only',()=>{
  for(const material of ['dirt','path']){
    const {b,e,blast}=scene(null,null,'M01',[],material),received=[];
    const send=e.emit;
    e.emit=function(type,data){
      if(type==='fx'&&data.impact?.kind==='dust')received.push(data.impact);
      return send.apply(this,arguments);
    };
    const forecast=e.predict(e.active,C.SKILLS.M01,0,.67,undefined,true,false,-20);
    assert.ok(!received.some(fx=>fx.sweep));
    let hit;
    e.onWorldContact=(_,h)=>{hit??=h;};
    assert.ok(e.fire('M01',0,.67,false,-20));
    for(let i=0;i<120&&b.projectiles.length;i++)for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
    assert.equal(hit.worldSurface?.material,material);
    assert.ok(Math.abs(forecast.firstContact.xyz.x-hit.xyz.x)<1e-5);
    assert.equal(!!received.at(-1)?.sweep,material==='dirt');
    const count=received.length;
    blast('M01',99);
    assert.ok(received.length>count&&!received.at(-1).sweep);
  }
});

test('projectile bounds follow the current HPX pose even between projected movement updates',()=>{
  const {e,b}=scene('pine_a');
  const u=e.unit('enemy'),policy={},sample=()=>e.actorCollisionGeometry(u,policy);
  const first=sample();
  assert.equal(first,sample());
  u.hpx.position.x+=.125;
  const moved=sample();
  assert.notEqual(first,moved);
  assert.equal(moved.body.x,first.body.x+.125);
  const ground=u.hpx.ground;
  assert.ok(ground);
  u.hpx.ground=null;
  assert.equal(moved,sample()); // A new impulse within one volley is not a displaced pose.
  u.hpx.ground=ground;
  u.tvHeading={x:0,y:1};
  const turned=sample();
  assert.deepEqual(turned.body,e.actorShape(u));
  b.sceneVersion=1+(b.sceneVersion??0);
  assert.notEqual(sample(),turned);
  u.dead=true;
  assert.deepEqual(sample().body,e.actorShape(u));
});

test('single impulse thresholds, preview isolation, restoration, lodged arrows and a fresh battle',()=>{
  const {w,b,e,Engine,fresh,events,blast,ray}=scene('pine_a');
  assert.equal(ray().id,'subject');
  const hit={scenery:'subject',id:5};
  b.lodgedTerrain=[{attachment:hit}];
  blast('M01',1,5000);blast('M01',1,5000);
  assert.equal(events.length,1);
  assert.equal(events[0].destroy,false);
  assert.ok(!b.sceneryDamage);
  blast('M01',2);
  assert.equal(events.length,2);
  e.previewing=true;blast('M06',3);e.previewing=false;
  assert.equal(ray().id,'subject');
  blast('M06',3);
  assert.equal(b.sceneryDamage.length,1);
  assert.ok(!ray()&&!b.lodgedTerrain.length);
  const record=b.sceneryDamage[0],saved=JSON.parse(JSON.stringify(b));
  let changes=0;
  const invalidate=w.movement.sceneryChanged;
  w.movement.sceneryChanged=function(...args){changes++;return invalidate.apply(this,args);};
  for(const angle of [0,17,0]){
    e.predict(e.active,C.SKILLS.A01,angle,.8,undefined,true,false,0);
    assert.equal(w.scenery.broken.get('subject'),record);
    assert.ok(!ray());
  }
  assert.equal(changes,0);
  assert.deepEqual(JSON.parse(JSON.stringify(b)),saved);
  assert.deepEqual(Object.keys(saved.sceneryDamage[0]),['id','yaw','owner','shot','fall']);
  new Engine(fresh,()=>{});assert.ok(ray());
  new Engine(saved,()=>{});assert.ok(!ray());
  assert.equal(changes,2);
  assert.equal(w.scenery.broken.get('subject'),saved.sceneryDamage[0]);
});

for(const style of ['stockade','brush','fieldstone'])test(style+' opens a local arc in both the walker and the projectile grid',()=>{
  const {w,b,e,blast,ray,rows}=scene(null,style),m=w.movement;
  const walk=()=>m.walk(m.surfaceAt(6,7),m.surfaceAt(10,7),.22).complete;
  assert.ok(!walk()&&ray());
  const neighbor=rows.find(row=>row.y>9);
  const at=y=>w.collision.sweep({x:5,y,z:.41},{x:11,y,z:.41},0,f=>f.kind==='prop');
  const intact=at(neighbor.y).id;
  // 여력 8경지의 화호. 돌담은 강한 충격에서만 무너진다.
  blast('M06',1,1,C.gourdMastery(8).impulse*1.8);
  assert.ok(b.sceneryDamage.length<=3&&b.sceneryDamage.length>=1);
  assert.equal(at(neighbor.y)?.id,intact);
  assert.ok(!ray()&&walk());
  if(style!=='stockade')return;
  const hero=e.unit(b.active),forecast=e.predict(hero,C.SKILLS.A01,0,.8,undefined,true,false,0);
  let point;
  e.onWorldContact=(_,h)=>{point??=h.xyz;};
  assert.ok(e.fire('A01',0,.8,false,0));
  for(let i=0;i<120&&b.projectiles.length;i++)for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
  assert.ok(point?.x>9&&Math.abs(forecast.firstContact.xyz.x-point.x)<1e-5);
});

test('HPX loses a broken rock support and settles on the ground below',()=>{
  const {e,w,b,blast}=scene('schist'),u=e.unit(b.active),floor=Array.from({length:81},(_,i)=>
    w.support(7.6+i%9*.1,6.6+Math.floor(i/9)*.1,Infinity,f=>f.landable)).find(f=>f?.id==='subject');
  assert.equal(floor.id,'subject');
  e.worldBodies.place(u,floor,true);
  assert.equal(u.hpx.ground?.id,'subject');
  blast('M06');
  assert.ok(!u.hpx.ground);
  for(let i=0;i<75;i++)e.stepWorldBodies(1/30);
  assert.equal(u.hpx.ground?.kind,'ground');
  assert.ok(Math.abs(u.hpx.position.z)<.02);
});

test('a forced body collision transfers the normal impulse to a fence',()=>{
  const {e,b,events}=scene(null,'brush');
  const u=e.unit(b.active);
  e.worldBodies.place(u,{x:7,y:7,z:0},true);
  e.worldBodies.impulse(u,{x:840,y:0,z:0},{owner:'enemy',skill:'A05'});
  for(let i=0;i<15;i++)e.stepWorldBodies(1/30);
  assert.ok(events.some(h=>h.family==='brush'&&h.destroy));
});

test('source material chooses local building damage, scattered props, and protected bedrock',()=>{
  for(const asset of ['rock_small','cargo_sack','cargo_basket','cargo_crate','firewood-stack','stone_lantern','seonang-cairn','cave-jar','hut','rock_large','bedrock']){
    const {w,b,events,blast,rows}=scene(asset);
    const solid=()=>[...w.collision.faces(5,4,11,10)].some(f=>f.id==='subject');
    assert.ok(solid(),asset);
    blast('M06',1,1,2.9);
    assert.ok(events.length,asset);
    assert.equal(solid(),['hut','rock_large','bedrock'].includes(asset),asset);
    assert.equal(!!b.sceneryDamage,Number.isFinite(rows[0].limit),asset);
  }
});


test('a real fire gourd detonates on the predicted section once and displaces nearby foliage',()=>{
  const {e,b,events,w}=scene(null,'stockade','M06'),owner=e.unit(b.active);
  const s=C.SKILLS.M06,pred=e.predict(owner,s,0,.75,undefined,true,false,0);
  assert.ok(!b.sceneryDamage&&!w.scenery.broken.size);
  assert.ok(e.fire('M06',0,.75,false,0));
  const root=b.projectiles[0];
  let hit;
  e.onWorldContact=(_,h)=>{hit??=h;};
  for(let i=0;i<60&&!events.length;i++)e.stepProjectile(root,1/30);
  assert.ok(hit?.worldSurface?.id.startsWith('wing/'),JSON.stringify(hit?.xyz));
  assert.ok(Math.abs(hit.xyz.x-pred.firstContact.xyz.x)<1e-5);
  assert.ok(events.some(h=>h.id==='herb'&&!h.destroy));
  assert.equal(events.filter(h=>h.id===hit.worldSurface.id).length,1);
  assert.equal(events.find(h=>h.id===hit.worldSurface.id).destroy,true);
});

test('a sword contact uses the stroke band and never the opposite side',()=>{
  const {e,b,events}=scene(null,'brush','S03'),u=e.unit(b.active);
  u.meleeAction={skill:'S03',range:620,angle:Math.PI,span:1.1,elevation:0};
  const marker={phase:'contact',skill:'S03',stroke:0};
  e.actionMarker(u,marker);assert.equal(events.length,0);
  u.meleeAction.angle=0;e.actionMarker(u,marker);
  assert.ok(events.some(h=>h.destroy));
});

test('roof damage never detaches an intact wall, even when another solid disappears 21m away',()=>{
  const {w,e,b,ray}=scene('hut',null,'A01',[['stone','rock_small',29,7]]);
  const surface=ray(),h={worldSurface:surface,xyz:surface.point};
  const u=e.unit(b.active);
  const pin=id=>e.lodgeCharm({id,owner:u.id,skill:'O01',occultTrapId:id},h);
  b.occultTraps=[{id:7},{id:8}];
  pin(7);
  b.lodgedTerrain.push({attachment:{id:13,kind:'arrow',scenery:surface.id}});
  w.scenery.contact(e,surface,{x:410,y:0,z:0});
  assert.equal(ray().id,'subject');
  e.worldBodies.get(u).ground={id:'subject'};
  w.scenery.contact(e,{id:'stone',point:{x:29,y:7,z:.2}},{x:480,y:0,z:0});
  pin(8);
  assert.deepEqual(b.lodgedTerrain.map(v=>v.attachment.id),[7,13,8]);
  assert.equal(u.hpx.ground.id,'subject');
  assert.equal(b.occultTraps.length,2);
});

test('a crowded fall is decided before rendering and survives later rock removal and reload',()=>{
  const {w,e,b,ray,Engine,fresh}=scene('pine_a',null,'A01',[['stone','rock_small',10.3,7]]);
  w.scenery.contact(e,ray(),{x:360,y:0,z:0});
  const original=structuredClone(b.sceneryDamage[0].fall);
  assert.ok(original?.length>0&&Number.isFinite(original.rise)&&Math.abs(original.yaw)>.2,JSON.stringify(original));
  w.scenery.contact(e,{id:'stone',point:{x:10.3,y:7,z:.2}},{x:480,y:0,z:0});
  new Engine(fresh,()=>{});
  new Engine(JSON.parse(JSON.stringify(b)),()=>{});
  assert.deepEqual(w.scenery.broken.get('subject').fall,original);
});

test('heat is independent of impact, spreads at most once per source and chars through HPX',()=>{
  const {w,b,e,Engine,fresh,events}=scene('pine_a',null,'M06',[['logs','firewood-stack',8,8.87]]);
  const point={x:7.14,y:7,z:.13};
  const heat=skill=>w.scenery.burst(e,{skill,id:33,owner:b.active,skillRank:1},point,.91);
  heat('M05');assert.equal(b.fires,undefined);
  e.previewing=true;heat('M06');e.previewing=false;
  assert.equal(b.fires,undefined);
  heat('M06');heat('M06');
  assert.deepEqual(b.fires.map(f=>f.id),['subject']);
  assert.equal(b.embers.length,1);
  assert.ok(!b.sceneryDamage);
  const save=JSON.parse(JSON.stringify(b)),copy=new Engine(save,()=>{});
  copy.sceneryRound();
  assert.deepEqual(save.fires,b.fires);
  const next=()=>{b.round++;e.sceneryRound();e.sceneryRound();};
  while(b.fires[0].level<3)next();
  next();
  assert.equal(b.fires[1]?.level,1,JSON.stringify(b.fires));
  next();
  assert.ok(b.sceneryDamage[0].charred&&b.sceneryDamage[0].fall);
  assert.equal(events.filter(h=>h.id==='subject'&&h.destroy).length,1);
  assert.ok(!b.embers&&!b.fires.some(f=>f.id==='subject'));
  new Engine(fresh,()=>{});
  assert.equal(w.scenery.broken.size,0);
});

test('rain suppresses growth, and impacts extinguish the removed body immediately',()=>{
  for(const wet of [true,false]){
    const {w,b,e,ray}=scene('pine_a');
    w.scenery.fire.ignite(e,{x:7.4,y:7,z:.1},1,true);
    const level=b.fires[0].level;
    if(wet){
      const clock=globalThis.HonroTimeOfDay;
      globalThis.HonroTimeOfDay={weather:()=>({id:'rain',strength:.8})};
      try{
        e.newRound();assert.equal(b.fires?.[0]?.level??0,level-1);
        e.newRound();assert.ok(!b.fires&&!b.embers&&!b.sceneryDamage);
      }finally{globalThis.HonroTimeOfDay=clock;}
    }else{
      w.scenery.contact(e,ray(),{x:399,y:0,z:0});
      assert.ok(!b.fires&&b.sceneryDamage[0].charred);
    }
  }
});

test('embers need the same grounded surface and charge once per round across a save',()=>{
  const {w,b,e,Engine}=scene('pine_a'),u=e.unit(b.active);
  const floor=w.movement.surfaceAt(4,7);
  e.worldBodies.place(u,floor,true);
  for(const x of [3.6,4.4])w.scenery.fire.ignite(e,{x,y:7,z:.08},.46,true);
  assert.equal(b.embers.length,2);
  const hp=u.hp;
  u.airborne=true;w.scenery.fire.step(e);delete u.airborne;
  const bed=u.hpx.ground;u.hpx.ground={...bed,surfaceId:'other'};
  w.scenery.fire.step(e);assert.equal(u.hp,hp);u.hpx.ground=bed;
  e.stepWorldBodies(1/30);e.stepWorldBodies(1/30);
  assert.ok(u.hp<hp&&u.hp>=hp-5,JSON.stringify([bed,b.embers,u.hp]));
  const copy=new Engine(JSON.parse(JSON.stringify(b)),()=>{});
  copy.stepWorldBodies(1/30);assert.equal(copy.unit(u.id).hp,u.hp);
  b.round++;e.sceneryRound();const before=u.hp;e.stepWorldBodies(1/30);assert.ok(u.hp<before);
});

test('M06 real projectile ignites nearby fuel once and prediction is cold',()=>{
  const {e,b,w,events,Engine}=scene(null,'stockade','M06',[['pine','pine_b',7.35,8.14]]);
  const owner=e.unit(b.active),pred=e.predict(owner,C.SKILLS.M06,0,.75,undefined,true,false,0);
  assert.ok(!b.fires&&!b.embers&&!b.sceneryDamage);
  let hit;
  e.onWorldContact=(_,h)=>{hit??=h;};
  assert.ok(e.fire('M06',0,.75,false,0));
  const p=b.projectiles[0];
  for(let i=0;i<60&&b.projectiles.includes(p);i++)e.stepProjectile(p,1/30);
  assert.ok(Math.abs(hit.xyz.x-pred.firstContact.xyz.x)<1e-5);
  assert.ok(b.fires?.length,JSON.stringify([hit.xyz,events]));
  assert.equal(new Set(b.fires.map(f=>f.id)).size,b.fires.length);
  assert.ok(b.fires.every(f=>!w.scenery.broken.has(f.id)));
  const first=b.fires[0],start=first.level,save=structuredClone(b);
  const clock=globalThis.HonroTimeOfDay;
  try{
    globalThis.HonroTimeOfDay={weather:()=>({id:'rain',strength:1})};
    const wet=new Engine(save,()=>{});
    wet.newRound();wet.newRound();
    assert.ok(!wet.b.fires&&!wet.b.sceneryDamage?.some(d=>d.charred),JSON.stringify([wet.b.round,wet.b.fires,wet.b.sceneryDamage]));
  }finally{globalThis.HonroTimeOfDay=clock;}
  e.newRound();assert.equal(first.level,start+1);
  for(let i=0;i<3;i++)e.newRound();
  assert.ok(b.sceneryDamage.some(d=>d.id===first.id&&d.charred));
});

test('a hut marked with a room has a real open doorway and a solid shell including after roof damage',async()=>{
  const source=createMap({width:20,height:14,cellMeters:1,material:'path'});
  source.entities.push({kind:'doodad',asset:'hut',id:'room-hut',interior:true,x:9,y:6,rotation:0,scale:1,surfaceId:'ground'});
  const packet=buildCtePacket(source,catalog);
  const map=cteRuntimeMap(packet),w=createWorldCombat(map,packet),room=w.scenery.room;
  const m=w.movement,spot=(y,x=-.43)=>m.surfaceAt(room.x+x,room.y+y);
  const outside=spot(2.8),inside=spot(0);
  const ray=(a,b)=>w.collision.sweep({...a,z:a.z+1.08},{...b,z:b.z+1.08},.038);
  assert.ok(m.walk(outside,inside,.32).complete&&m.walk(inside,outside,.32).complete);
  assert.ok(Number.isFinite(m.route(outside,inside,.3).cost));
  assert.ok(!ray(outside,inside)&&!ray(inside,outside));
  const wall=ray(spot(2.8,.8),spot(0,.8));
  assert.equal(wall.id,room.id);
  const engine={b:{units:[]},emit(){}};
  w.scenery.contact(engine,wall,{x:400,y:0,z:0});
  assert.equal(engine.b.sceneryDamage[0].id,room.id);
  w.scenery.restore({});
  w.scenery.restore(structuredClone(engine.b));
  assert.equal(ray(spot(2.8,.8),spot(0,.8)).id,room.id);
  assert.ok(!ray(inside,outside));
  assert.ok(!m.walk(spot(2.8,.8),spot(0,.8),.25).complete);
});

test('practical lights retain overlapping and off-camera contributions, track lamp damage and release the scene',async()=>{
  const {THREE:T}=await import('../characters/world-api.mjs');
  const {cavePracticalLights}=await import('../src/world3d-cave-lights.mjs');
  const {w,b,e,packet}=scene('stone_lantern');
  const world=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.1,100);
  camera.position.set(8,9,18);camera.lookAt(8,0,7);camera.updateMatrixWorld();
  const lamps=cavePracticalLights(world),draw=rows=>lamps.update(rows,camera,{battle:b,field:w.scenery});
  const active=()=>world.children[0].children.filter(m=>m.isPointLight&&m.intensity>0).length;
  const stones=packet.placements.filter(r=>r.id==='subject');
  draw(stones);
  assert.equal(lamps.stats().lights,1);
  assert.equal(lamps.stats().tongues,1);
  w.scenery.contact(e,{id:'subject',point:{x:8,y:7,z:.75}},{x:400,y:0,z:0});
  assert.ok(w.scenery.broken.has('subject'));
  draw(stones);
  assert.equal(lamps.stats().lights,0);
  assert.equal(lamps.stats().tongues,0);
  draw([{id:'dependent',asset:'tavern-eave-lantern',mount:{parent:'subject'},x:8,y:7,z:2}]);
  assert.equal(lamps.stats().lights,0);
  const torches=[2,5,8,8.2,11,14].map(x=>({id:'t'+x,asset:'pine-torch',x,y:7,z:0}));
  draw(torches);
  assert.equal(lamps.stats().lights,6);
  assert.equal(lamps.stats().tongues,6);
  assert.equal(active(),6);
  draw(torches.slice(2,4));
  assert.equal(lamps.stats().lights,2);
  assert.equal(active(),2);

  // The torch itself is behind the camera. Its attenuated light reaches
  // the ground in front of the camera at the same fixed flicker phase.
  camera.position.set(8,1.54,6.5);camera.lookAt(8,0,1);
  draw(torches.slice(2,3));
  assert.equal(lamps.stats().tongues,0);
  assert.equal(lamps.stats().lights,1);
  const slot=world.children[0].children.find(m=>m.isPointLight&&m.intensity>0);
  const intensity=slot.intensity;
  camera.lookAt(8,1.54,7);
  draw(torches.slice(2,3));
  assert.equal(slot.intensity,intensity);
  assert.equal(lamps.stats().tongues,1);
  camera.position.z=-15;camera.lookAt(8,0,-30);
  draw(torches);
  assert.equal(lamps.stats().lights,0);
  assert.equal(world.children[0].children.filter(m=>m.isPointLight).length,8);
  assert.equal(active(),0);
  camera.position.set(8,9,18);camera.lookAt(8,0,7);
  draw(torches);
  assert.equal(lamps.stats().lights,6);
  assert.equal(active(),6);

  draw([]);
  assert.equal(world.children.length,0);
  draw(stones);lamps.dispose();assert.equal(world.children.length,0);
});

test('a quenched scorch survives a round trip and reignition then gives way to a single charred fall',async()=>{
  const {THREE:T}=await import('../characters/world-api.mjs');
  const {cavePracticalLights}=await import('../src/world3d-cave-lights.mjs');
  const {e,b,w,Engine,fresh}=scene('pine_a');
  const lights=cavePracticalLights(new T.Scene()),camera=new T.PerspectiveCamera(65,1,.1,100);
  camera.position.set(8,9,18);camera.lookAt(8,0,7);
  const draw=battle=>{
    lights.update([],camera,{battle,field:w.scenery});
    return lights.stats().lights;
  };
  const at={x:7.5,y:7,z:.16};
  w.scenery.fire.ignite(e,at,.8,false);
  assert.equal(draw(b),1);
  assert.equal(draw(new Engine(structuredClone(b),()=>{}).b),1);
  for(let i=0;i<3&&!b.fires[0].scorched;i++)e.newRound();
  const prev=globalThis.HonroTimeOfDay;
  try{
    globalThis.HonroTimeOfDay={weather:()=>({id:'rain',strength:1})};
    for(let i=0;i<3;i++)e.newRound();
  }finally{globalThis.HonroTimeOfDay=prev;}
  assert.equal(b.fires,undefined);
  assert.equal(draw(b),0);
  assert.deepEqual(b.sceneryScorches,['subject']);
  assert.equal(w.scenery.broken.size,0);
  const copy=new Engine(JSON.parse(JSON.stringify(b)),()=>{});
  w.scenery.fire.ignite(copy,at,1,false);
  assert.equal(draw(copy.b),1);
  lights.dispose();
  assert.deepEqual(copy.b.sceneryScorches,['subject']);
  for(let i=0;i<5;i++)copy.newRound();
  assert.equal(copy.b.sceneryDamage.length,1);
  assert.ok(copy.b.sceneryDamage[0].charred&&copy.b.sceneryDamage[0].fall);
  assert.ok(!copy.b.sceneryScorches&&!copy.b.fires);
  assert.equal(new Engine(fresh,()=>{}).b.sceneryScorches,undefined);
  assert.equal(w.scenery.broken.size,0);
});

test('a practical light buffer follows actual demand and is scoped to its world draw',async()=>{
  const {THREE:T}=await import('../characters/world-api.mjs');
  const {cavePracticalLights}=await import('../src/world3d-cave-lights.mjs');
  const world=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.1,100);
  camera.position.set(8,9,18);camera.lookAt(8,0,7);
  const rows=[2,5,8,8.2,11,14].map(x=>({id:'t'+x,asset:'pine-torch',x,y:7,z:0}));
  const lamps=cavePracticalLights(world,{capabilities:{maxTextureSize:4096}});
  const uniform=T.ShaderLib.standard.uniforms.honroPractical.value;
  lamps.update([],camera,{});
  assert.equal(lamps.stats().textureBytes,0);
  lamps.update(rows,camera,{});
  assert.equal(lamps.stats().lights,6);
  assert.equal(lamps.stats().textureBytes,256);
  assert.ok(!world.children[0].children.some(m=>m.isPointLight));
  assert.throws(()=>lamps.render(()=>{
    assert.equal(uniform.count,6);
    assert.equal(uniform.rows.image.height,8);
    throw Error('draw failed');
  }),/draw failed/);
  assert.deepEqual(uniform,{count:0,rows:null});
  lamps.dispose();
  assert.equal(world.children.length,0);

  const fallback=cavePracticalLights(world,{capabilities:{maxTextureSize:4}});
  fallback.update(rows.slice(0,4),camera,{});
  let released=0;
  fallback.render(()=>{
    assert.equal(uniform.count,4);
    uniform.rows.addEventListener('dispose',()=>released++);
  });
  fallback.update(rows,camera,{});
  assert.equal(world.children[0].children.filter(m=>m.isPointLight&&m.intensity>0).length,6);
  assert.equal(fallback.stats().textureBytes,0);
  assert.equal(released,1);
  fallback.render(()=>assert.deepEqual(uniform,{count:0,rows:null}));
  fallback.dispose();
  assert.equal(released,1);
});

test('scorch shades only the burning wood span, survives cooling and resets on a fresh battle',async()=>{
  const {boundaryMesh}=await import('../src/world3d-boundaries.mjs');
  const {sceneryMotion}=await import('../src/world3d-scenery.mjs');
  const {THREE:T}=await import('../characters/world-api.mjs');
  for(const style of ['brush','stockade','fieldstone']){
    const {w,packet,b,fresh}=scene(null,style);
    const mesh=boundaryMesh(packet.cte),attr=mesh.geometry.attributes.color,clean=attr.array.slice();
    const {id}=packet.cte.fences[0].segments[2];
    if(style==='fieldstone'){
      mesh.scorchSegment(id,4);
      assert.deepEqual(attr.array,clean);
      continue;
    }
    const motion=sceneryMotion(new T.Scene(),w,{flushMotion(){}},mesh);
    const camera=new T.Camera(),update=()=>motion.update(b,.2,camera);
    const f={id,level:1,seed:.31,x:7,y:7,z:1};
    b.fires=[f];update();
    const [{start,count}]=attr.updateRanges;
    assert.ok(start>0&&start+count<clean.length);
    const first=attr.array[start];
    assert.ok(first<clean[start]);
    f.level=3;update();
    assert.ok(attr.array[start]<first);
    b.sceneryScorches=[id];f.scorched=true;update();
    const stained=attr.array.slice();
    assert.deepEqual(stained.slice(0,start),clean.slice(0,start));
    assert.deepEqual(stained.slice(start+count),clean.slice(start+count));
    delete b.fires;
    update();
    const ember=motion.heat.get(id);
    assert.ok(ember.shown>0&&ember.shown<3&&ember.cool>0);
    for(let i=0;i<6;i++)update();
    assert.equal(motion.heat.size,0);assert.deepEqual(attr.array,stained);
    motion.update(fresh,.1,camera);assert.deepEqual(attr.array,clean);
    motion.update(structuredClone(b),.1,camera);assert.deepEqual(attr.array,stained);
    motion.dispose();
  }
});

test('moving fragment pages track peak demand independently of permanent debris and release shared assets once',async()=>{
  const {sceneryPieces}=await import('../src/world3d-scenery.mjs');
  const {THREE:T}=await import('../characters/world-api.mjs');
  const scene=new T.Group(),bank=sceneryPieces(),moving=bank.batch(scene),settled=bank.batch(scene);
  const p=new T.Vector3(),c=new T.Color();
  settled.add('board',p,1,1,1,c);settled.flush();
  for(const n of [128,129,256,1,129])for(let f=0;f<60;f++){
    moving.clear();
    for(let i=0;i<n;i++)moving.add('board',p.set(i,0,0),1,1,1,c);
    moving.flush();
    assert.equal(scene.children.length,n===128?2:3);
    assert.equal(scene.children[0].count,1);
    assert.equal(scene.children.reduce((k,m)=>k+(m.visible?m.count:0),0),n+1);
    assert.equal(scene.children[1].count,Math.min(n,128));
    assert.deepEqual(scene.children[1].instanceMatrix.updateRanges,[{start:0,count:16*Math.min(n,128)}]);
  }
  const {geometry,material}=scene.children[0];
  assert.ok(scene.children.every(m=>m.geometry===geometry&&m.material===material));
  let disposed=0;
  for(const resource of [geometry,material,...scene.children])resource.addEventListener('dispose',()=>disposed++);
  bank.dispose();
  assert.equal(scene.children.length,0);assert.equal(disposed,5);
});

test('adjacent paths share vertex uploads but keep separate culling, damage and support footprints',async()=>{
  const {boundaryMesh}=await import('../src/world3d-boundaries.mjs');
  const map=createMap({width:32,height:16,cellMeters:1,material:'path'});
  map.fences=[6,25].map(x=>({id:'edge-'+x,style:'brush',points:[[x,2],[x,13]]}));
  const packet=buildCtePacket(map,catalog),parts=[],mesh=boundaryMesh(packet.cte,parts);
  assert.equal(parts.length,2);
  const [a,b]=parts.map(m=>m.geometry);
  assert.equal(a.attributes.position,b.attributes.position);
  assert.equal(a.attributes.color,b.attributes.color);
  assert.equal(a.drawRange.count,b.drawRange.start);
  assert.equal(a.drawRange.count+b.drawRange.count,a.attributes.position.count);
  assert.ok(a.boundingBox.max.x<b.boundingBox.min.x);
  const w=createWorldCombat(cteRuntimeMap(packet),packet),c=w.collision;
  const fire=c.sweep({x:24,y:4,z:.38},{x:26,y:4,z:.38},.02);
  const west=c.columnIdentity(6,4),east=c.columnIdentity(25,4);
  const depthRevision=a.attributes.position.version;
  mesh.scorchSegment(fire.id,4);
  assert.equal(a.attributes.position.version,depthRevision);
  const {THREE}=await import('../characters/world-api.mjs');
  mesh.poseSegment(fire.id,new THREE.Matrix4().makeTranslation(0,-.3,0));
  assert.ok(a.attributes.position.version>depthRevision);
  assert.ok(a.attributes.position.updateRanges[0].start>=3*b.drawRange.start);
  assert.ok(b.attributes.color.updateRanges[0].start>=3*b.drawRange.start);
  assert.ok(c.removeProp(fire.id));
  assert.equal(c.columnIdentity(6,4),west);
  assert.notEqual(c.columnIdentity(25,4),east);
  assert.ok(c.resetProps());
  assert.equal(c.columnIdentity(25,4),east);
  a.dispose();b.dispose();mesh.material.dispose();
});

test('lantern ignites only one exposed pile per battle using the existing fire field',()=>{
  const {e,b,w}=scene('firewood-stack',null,'M06',[['other','firewood-stack',8,9]]);
  const at={x:7.6,y:7,z:.3},from={x:5,y:7,z:1};
  assert(!w.scenery.fire.lantern(e,from,from));
  assert(w.scenery.fire.lantern(e,from,at));
  assert.equal(b.fires.length,1);
  assert.equal(b.lanternEmber,b.fires[0].id);
  assert(!w.scenery.fire.lantern(e,from,{...at,y:9}));
  assert.equal(b.fires.length,1);
});
test('an oak of the deep wood stops a shot and goes over from one blow like a pine; bamboo grass does not stop it',()=>{
  for(const asset of ['pine_a','act1-oak-a','act1-oak-b']){
    const {b,ray,blast}=scene(asset);
    assert.equal(ray(7,1)?.id,'subject',asset+' has a trunk');
    blast('M06',3);
    assert.equal(b.sceneryDamage?.[0]?.id,'subject',asset+' falls');
    assert.ok(!ray(7,1),asset);
  }
  for(const asset of ['act1-sasa-a','act1-sasa-b'])assert.ok(!scene(asset).ray(),asset);
});
