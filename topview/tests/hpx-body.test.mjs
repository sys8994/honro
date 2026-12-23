import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {applyBodyImpulse,contactImpulse,impactDamage,jumpBody,makeBody,stepBody,supportContactImpulse} from '../src/hpx-body.mjs';
import {attackImpulse,attackProfile,S10_PULL_IMPULSE,S10_PULL_GROWTH} from '../src/hpx-attacks.mjs';
import {actorPhysicalProfile,HPX_GRAVITY} from '../src/hpx-parameters.mjs';
import {createWorldBodies} from '../src/hpx-world.mjs';
import {ActorMotion} from '../src/character-motion.mjs';
import {createWorldCombat,sweepCapsule} from '../src/world3d-combat.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {cteCampaignPacketPath,cteCampaignStages} from '../src/cte/campaign-pilot.mjs';
import {buildCore} from '../../game/engine/build.mjs';
import vm from 'node:vm';

const vec=(x=0,y=0,z=0)=>({x,y,z});
const profile=(mass=100,grip=1)=>({mass,invMass:1/mass,grip,height:1.15,accel:7,damageScale:1});
const near=(actual,expected,tolerance=.01)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} vs ${expected}`);
const core=buildCore({topview:true}).then(source=>vm.runInNewContext(`${source}\nHONRO_CORE;`));
const readPacket=file=>JSON.parse(gunzipSync(readFileSync(new URL(`../${file}`,import.meta.url))));
function plane(material='path',grade=0){
  const unit=Math.hypot(grade,1),normal=vec(-grade/unit,0,1/unit),surfaceId='ground';
  return {support(x,y,ceiling){
    const z=x*grade;
    return z<=ceiling?{x,y,z,normal,material,surfaceId}:null;
  },sweep(a,b){
    const above=a.z-a.x*grade,below=b.z-b.x*grade;
    return above>=-1e-6&&below< -1e-6?{t:above/(above-below),normal,material,surfaceId,supporting:true}:null;
  }};
}
function walkingFixture(world,start,gearCore) {
  const legacy=world.toLegacy(start,start);
  const u={id:'p-archer',x:legacy.x,y:legacy.y+50,h:100,side:0,moveLeft:3000,maxHp:100,hp:100,walkSpeed:220};
  const engine={b:{honroStage:1,units:[u],projectiles:[]},combat3d:world,
    authoredActorWorld:()=>start,actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.26,high:p.z+1.52,radius:.24}),
    sweepTerrain:(...args)=>world.collision.sweep(...args),face(){},emit(){},fx(){},
    hurt(unit,n){unit.hp-=n;},landUnit(unit){unit.jumping=false;}};
  const bodies=createWorldBodies(engine,gearCore??{passiveRank:()=>0,gearWallContact(){},
    gearJumpCost:(_b,_u,cost)=>cost,equipmentActor:()=>false},world,()=>false,sweepCapsule);
  const walk=(dx,dy,goal)=>{bodies.orderMotion(u,dx,dy,1/30,goal,1.5);bodies.advance(1/30);};
  return {u,bodies,walk,travel(goal){
    for(let i=0;i<300;i++){
      const at=bodies.get(u).position,dx=goal.x-at.x,dy=goal.y-at.y;
      if(Math.hypot(dx,dy)<.12&&(!goal.surfaceId||u.hpx.ground?.surfaceId===goal.surfaceId))break;
      const from=world.toLegacy(at,u.hpx.ground??true),to=world.toLegacy(goal,goal);
      walk(to.x-from.x,to.y-from.y,to);
    }
  }};
}

test('HPX half-strength arrow momentum stops by Coulomb friction for three masses and grips',()=>{
  const impulse=attackImpulse({skill:'A01',source:{velocity:vec(30)},unitAt:vec(1),ownerAt:vec()});
  near(impulse.x,156.6,.001);
  for(const dt of [1/30,1/60])for(const mass of [50,100,200])for(const grip of [.5,1,2]){
    const body=makeBody(vec()),parameters=profile(mass,grip);
    applyBodyImpulse(body,parameters,impulse);
    for(let i=0;i<3/dt;i++)stepBody(body,parameters,plane(),dt);
    near(body.position.x,(impulse.x/mass)**2/(2*.5*grip*HPX_GRAVITY),.04);
    near(body.velocity.x,0,.001);
  }
});

test('HPX uses approach velocity on landing and preserves separating impulse',()=>{
  for(const height of [0,1,4,8,12,20]){
    const body=makeBody(vec(0,0,height)),parameters=profile();
    let energy=0;
    for(let i=0;i<90;i++)stepBody(body,parameters,plane(),1/30,{onContact:e=>{energy=Math.max(energy,e);}});
    near(energy,HPX_GRAVITY*height,.02);
    assert.equal(impactDamage(100,energy),Math.round(Math.max(0,height-4)*6.25));
  }
  const body=makeBody(vec());
  body.ground=plane().support(0,0,0);
  assert.equal(jumpBody(body,profile()),true);
  assert.equal(jumpBody(body,profile()),false);
  let apex=0;
  for(let i=0;i<29;i++){
    stepBody(body,profile(),plane(),1/30);
    apex=Math.max(apex,body.position.z);
  }
  near(apex,1.15,.002);
  const pair=contactImpulse(vec(6),vec(),vec(-1),.01,.01);
  assert.equal(pair.impulse,300);
  assert.equal(pair.a.x,3);
  assert.equal(pair.b.x,3);
  assert.equal((pair.energyA+pair.energyB)*100,900);
  assert.equal(contactImpulse(vec(0,0,1),vec(),vec(0,0,1),.01),null);
});

test('sub-centimetre approach to a new contact cannot bypass impact at either physics rate',()=>{
  const packet=buildCtePacket(createMap({width:4,height:4,cellMeters:1,material:'path'}));
  const {collision}=createWorldCombat(cteRuntimeMap(packet),packet);
  const baked={support:collision.support,sweep:(from,to)=>collision.sweep(from,to)};
  const heights=Array.from({length:251},(_,i)=>i*.09983).concat(19.620,19.622,19.625,20,25).sort((a,b)=>a-b);
  for(const world of [plane(),baked])for(const dt of [1/30,1/60]){
    let last=-1;
    for(const h of heights){
      const body=makeBody(vec(2,2,h));
      const hits=[];
      for(let step=0;step<3/dt;step++)stepBody(body,profile(),world,dt,{onContact:e=>hits.push(e)});
      near(hits[0]??0,h*HPX_GRAVITY,.04);
      assert.ok(hits.length<=1,`${h}m / ${dt}: ${hits}`);
      const hp=impactDamage(100,hits[0]??0);
      assert.ok(hp>=last,`${h}m / ${dt}: ${last} → ${hp}`);
      near(hp,impactDamage(100,h*HPX_GRAVITY),1);
      last=hp;
    }
  }
});

test('the airborne controller restores a living body, while the same corpse falls',()=>{
  const base={...profile(),flight:{omega:4,accel:40}};
  const alive=makeBody(vec(0,0,7),vec(3)),dead=structuredClone(alive);
  let displacement=0;
  for(let i=0;i<30;i++){
    stepBody(alive,base,plane(),1/30,{target:vec(0,0,7)});
    stepBody(dead,base,plane(),1/30);
    displacement=Math.max(displacement,alive.position.x);
  }
  near(displacement,3/(Math.E*4),.04);
  near(dead.position.z,7-HPX_GRAVITY/2,.001);
});

test('world contacts propagate through four bodies independently of the source array order',()=>{
  const packet=buildCtePacket(createMap({width:9,height:6,cellMeters:1}));
  const world=createWorldCombat(cteRuntimeMap(packet),packet);
  const run=order=>{
    const units=order.map(i=>({id:String(i),cls:'archer',side:1,x:(2+i*.51)*world.scale,y:3*world.scale+50,
      h:100,hp:400,maxHp:400}));
    const engine={b:{honroStage:1,units,projectiles:[]},combat3d:world,
      authoredActorWorld:u=>vec(2+Number(u.id)*.51,3,2),
      actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.3,high:p.z+1.3,radius:.25}),
      sweepTerrain:(...args)=>world.collision.sweep(...args),emit(){},fx(){},hurt(){assert.fail('No damaging energy in the low-speed chain');}};
    const bodies=createWorldBodies(engine,{passiveRank:()=>0,gearWallContact(){}},world,()=>false,sweepCapsule);
    bodies.impulse(units.find(u=>u.id==='0'),vec(78*8),{owner:'p-archer',skill:'A05'});
    for(let i=0;i<4;i++)bodies.advance(1/30);
    const events=new Map();
    return units.sort((a,b)=>a.id.localeCompare(b.id)).map(u=>{
      const body=structuredClone(u.hpx);
      // Global receipt order follows the caller's roster order. Every physical
      // field and the receipt's actor, time, geometry and load remain invariant.
      for(const receipt of Object.values(body.motion??{})){
        if(!receipt||typeof receipt!=='object'||receipt.sequence===undefined)continue;
        assert.equal(receipt.actorId,u.id);
        assert.ok(Number.isInteger(receipt.sequence)&&receipt.sequence>0);
        assert.ok(Number.isInteger(receipt.tick)&&receipt.tick>=0);
        if(events.has(receipt.sequence))assert.deepEqual(receipt,events.get(receipt.sequence));
        else events.set(receipt.sequence,structuredClone(receipt));
        delete receipt.sequence;
      }
      return body;
    });
  };
  const ordered=run([0,1,2,3]);
  assert.deepEqual(run([3,1,0,2]),ordered);
  near(ordered.reduce((sum,b)=>sum+b.velocity.x,0),8,1e-6);
  assert.ok(ordered[3].velocity.x>1);
  assert.ok(ordered.reduce((sum,b)=>sum+b.velocity.x**2,0)<25);
  assert.equal(ordered[3].cause.owner,'p-archer');
});

test('a same-step wall and body contact resolves without freezing the island',()=>{
  const map=createMap({width:9,height:6,cellMeters:1});
  for(let y=0;y<=6;y++)for(let x=5;x<=9;x++)map.terrain.heights[y*10+x]=3;
  for(let y=0;y<6;y++)map.terrain.cliffEdges.push({axis:'y',x:5,y});
  for(let y=0;y<=6;y++)map.terrain.splitVertices.push({x:5,y,cellX:4,cellY:Math.min(y,5),z:0});
  const packet=buildCtePacket(map),world=createWorldCombat(cteRuntimeMap(packet),packet);
  const scenario=reverse=>{
    const a={id:'a',cls:'archer',side:1,h:100,hp:400,maxHp:400};
    const b={...a,id:'b'},units=reverse?[b,a]:[a,b],hits=[];
    const engine={b:{honroStage:1,units,projectiles:[]},combat3d:world,
      authoredActorWorld:u=>vec(u===a?4.18:4.675,3,0),
      actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.27,high:p.z+1.3,radius:.25}),
      sweepTerrain:(...args)=>world.collision.sweep(...args),emit(){},fx(){},landUnit(){},
      hurt(u,amount,owner){hits.push([u.id,amount,owner]);u.hp-=amount;}};
    const bodies=createWorldBodies(engine,{passiveRank:()=>0,gearWallContact(){}},world,()=>false,sweepCapsule);
    bodies.impulse(a,vec(78*13),{owner:'p-archer',skill:'A05'});
    const before=.5*13**2;
    bodies.advance(1/30);
    const velocity=[a,b].map(u=>u.hpx.velocity.x);
    assert.ok(.5*velocity.reduce((sum,v)=>sum+v*v,0)<before);
    for(let i=0;i<90;i++)bodies.advance(1/30);
    assert.equal(bodies.busy(),false);
    assert.ok(b.hpx.position.x<4.751);
    return {velocity,position:[a,b].map(u=>u.hpx.position),hits};
  };
  assert.deepEqual(scenario(false),scenario(true));
});

test('a corpse settles, can be struck again, and never diverts a walking actor',()=>{
  const packet=buildCtePacket(createMap({width:12,height:6,cellMeters:1}));
  const world=createWorldCombat(cteRuntimeMap(packet),packet);
  const {u}=walkingFixture(world,vec(2,3));
  const corpse={...u,id:'fallen',cls:'archer',side:1,dead:true,hp:0};
  const run=withCorpse=>{
    const moving={...u},units=withCorpse?[moving,corpse]:[moving];
    const engine={b:{honroStage:1,units,projectiles:[]},combat3d:world,
      authoredActorWorld:q=>q.dead?vec(3,3,1.65):vec(2,3),
      actorShape:(q,p)=>({x:p.x,y:p.y,low:p.z+.22,high:p.z+(q.dead?.22:1.38),radius:.22}),
      sweepTerrain:(...args)=>world.collision.sweep(...args),emit(){},fx(){},face(){},landUnit(){},
      hurt(){assert.fail('The corpse cannot award damage or obstruct the living actor');}};
    const simulation=createWorldBodies(engine,{passiveRank:()=>0,gearWallContact(){}},world,()=>false,sweepCapsule);
    for(let i=0;i<60;i++){
      simulation.orderMotion(moving,1,0,1/30,undefined,1);
      simulation.advance(1/30);
    }
    const at=corpse.hpx?.position;
    if(withCorpse){
      assert.ok(corpse.hpx.ground);
      simulation.impulse(corpse,vec(250),{owner:'p-archer',skill:'A01'});
      assert.ok(simulation.busy());
    }
    for(let i=0;i<100;i++)simulation.advance(1/30);
    if(withCorpse){
      assert.ok(corpse.hpx.position.x>at.x+.1);
      assert.equal(simulation.busy(),false);
      assert.equal(corpse.hp,0);
      assert.equal(units.includes(corpse),true);
    }
    return {position:moving.hpx.position,move:moving.moveLeft};
  };
  assert.deepEqual(run(true),run(false));
});

test('a group of blocked flyers reanchors without crossing the wall or discarding its bodies',()=>{
  const map=createMap({width:8,height:6,cellMeters:1});
  for(let y=0;y<=6;y++)for(let x=4;x<=8;x++)map.terrain.heights[y*9+x]=3;
  for(let y=0;y<6;y++)map.terrain.cliffEdges.push({axis:'y',x:4,y});
  for(let y=0;y<=6;y++)map.terrain.splitVertices.push({x:4,y,cellX:3,cellY:Math.min(y,5),z:0});
  const packet=buildCtePacket(map),world=createWorldCombat(cteRuntimeMap(packet),packet);
  const u={id:'p-archer',side:0,cls:'archer',h:100,hp:400,maxHp:400};
  const v={...u,id:'p-knight',cls:'knight'},w={...u,id:'p-mage',cls:'mage'};
  const starts=new Map([[u,vec(2,3,.72)],[v,vec(2.65,3.15,.72)],[w,vec(2.85,2.55,.72)]]);
  const engine={b:{honroStage:1,units:[u,v,w],projectiles:[]},combat3d:world,
    authoredActorWorld:unit=>starts.get(unit),actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.24,high:p.z+1.3,radius:.23}),
    sweepTerrain:(...args)=>world.collision.sweep(...args),emit(){},fx(){},landUnit(){},hurt(){}};
  const bodies=createWorldBodies(engine,{passiveRank:()=>0,gearWallContact(){}},world,()=>true,sweepCapsule);
  const body=bodies.get(u);
  body.target=vec(5,3,.72);
  bodies.get(v).target=vec(5,3.15,.72);
  bodies.get(w).target=vec(5,2.55,.72);
  for(let i=0;i<330;i++)bodies.advance(1/30);
  assert.equal(bodies.get(u),body);
  for(const unit of engine.b.units){
    const state=bodies.get(unit);
    assert.equal(state.recovery,'flight-target');
    assert.ok(state.position.x<3.78&&state.position.x>2);
  }
  assert.equal(bodies.busy(),false);
});

test('a safe passive slide continues while a similarly slow ledge approach blocks the turn',()=>{
  const grip=actorPhysicalProfile({id:'p-archer',side:0}).grip;
  const grade=-.40*grip*1.005,upper=plane('grass',grade);
  const support=(x,y,z)=>x<5?upper.support(x,y,z):{x,y,z:-4,surfaceId:'lower',material:'grass',normal:vec(0,0,1)};
  const world={scale:112.5,toLegacy:q=>vec(q.x*112.5,q.y*112.5,q.z),
    collision:{support,sweep:upper.sweep,bounds:[0,0,8,6],stats:{minZ:-4}}};
  const run=x=>{
    const {u,bodies}=walkingFixture(world,vec(x,3,x*grade));
    const body=bodies.get(u);
    body.velocity=vec(.085,0,.085*grade);
    for(let i=0;i<11;i++)bodies.advance(1/30);
    return {position:body.position.x,passive:body.passive,busy:bodies.busy()};
  };
  const safe=run(2.6),edge=run(4.66);
  assert.ok(safe.position>2.63&&safe.passive&&!safe.busy,JSON.stringify(safe));
  assert.ok(edge.position>4.68&&edge.busy&&!edge.passive,JSON.stringify(edge));
});

test('sloped impacts use the normal speed and low-friction surfaces can slide at low angles',()=>{
  const steep=plane('rock',Math.sqrt(3)),fall=makeBody(vec(0,0,12));
  const seolo=actorPhysicalProfile({id:'p-archer',side:0});
  let energy,landing;
  for(let i=0;i<53;i++)stepBody(fall,seolo,steep,1/30,{onContact(e,_hit,_speed,result){energy??=e;landing??=result;}});
  near(energy,HPX_GRAVITY*12/4,.02);
  assert.equal(impactDamage(100,energy),0);
  near(Math.hypot(landing.a.x,landing.a.y,landing.a.z),6.107,.005);
  near(landing.a.x,-3.054,.005);
  assert.ok(fall.velocity.x<0);
  const tile=makeBody(vec()),path=makeBody(vec());
  for(let i=0;i<30;i++){
    stepBody(tile,profile(),plane('ice',.18),1/30);
    stepBody(path,profile(),plane('path',.18),1/30);
  }
  assert.ok(tile.position.x<-.2);
  near(path.position.x,0,.001);
});

test('support impacts use the three-dimensional Coulomb impulse without changing normal energy',()=>{
  const actor=actorPhysicalProfile({id:'p-archer',side:0});
  const fall=Math.sqrt(2*HPX_GRAVITY*12);
  for(const [material,muS,muK] of [['rock',1.30,.936],['wetRock',.494,.364],['ice',.195,.13]]){
    for(const degrees of [0,30,45,60]){
      const angle=degrees*Math.PI/180,normal=vec(Math.sin(angle),0,Math.cos(angle));
      const hit={normal,material},v=vec(0,0,-fall);
      const result=supportContactImpulse(v,hit,actor,hit);
      const normalSpeed=fall*Math.cos(angle),slip=fall*Math.sin(angle);
      const lost=slip<=muS*normalSpeed?slip:Math.min(muK*normalSpeed,slip);
      near(result.impulse,actor.mass*normalSpeed,1e-9);
      near(result.energyA,.5*normalSpeed**2,1e-9);
      near(result.a.x,(slip-lost)*Math.cos(angle),1e-9);
      near(result.a.z,-(slip-lost)*Math.sin(angle),1e-9);
      near(result.tangentImpulse.x,-actor.mass*lost*Math.cos(angle),1e-9);
      near(result.tangentImpulse.z,actor.mass*lost*Math.sin(angle),1e-9);
      near(result.tangentEnergyLoss,.5*(slip**2-(slip-lost)**2),1e-9);
    }
  }
  const hit={normal:vec(0,0,1),material:'rock'};
  assert.equal(supportContactImpulse(vec(2,3,-1e-8),hit,actor,hit),null);
  assert.equal(supportContactImpulse(vec(2,3,.1),hit,actor,hit),null);
  const small=supportContactImpulse(vec(1e-9,-1e-9,-2),hit,actor,hit);
  near(Math.hypot(small.a.x,small.a.y,small.a.z),0,1e-12);
  const oblique=supportContactImpulse(vec(3,4,-2),hit,actor,hit);
  near(oblique.a.x,3*(1-.936*2/5),1e-9);
  near(oblique.a.y,4*(1-.936*2/5),1e-9);
  near(oblique.tangentImpulse.y/oblique.tangentImpulse.x,4/3,1e-9);
});

test('AI route checks use the same grip and permit retreat from an unsafe support',()=>{
  const support=(x,y)=>plane('grass',x===0?.3:1.30).support(x,y,Infinity);
  const world={scale:112.5,collision:{support,stats:{minZ:0}},movement:{waterDepth:p=>p.y>1?.2:0}};
  const engine={b:{honroStage:1}},actor={id:'p-archer',side:0};
  const bodies=createWorldBodies(engine,{passiveRank:()=>1},world,()=>false,sweepCapsule);
  const low=support(0,0),high=support(1,0),mud=support(0,2);
  const safe=bodies.routeHazard(actor,low);
  assert.equal(safe(low),false);
  assert.equal(safe(high),true);
  assert.equal(safe(mud),false);
  const retreat=bodies.routeHazard(actor,high);
  assert.equal(retreat(high),false);
  assert.equal(retreat(low),false);
  assert.equal(retreat(support(1,2)),true);
});

test('all core skill IDs have v1 records and piercing spends impulse without changing flight velocity',async()=>{
  const C=await core;
  for(const id of Object.keys(C.SKILLS))assert.ok(attackProfile(id));
  const source={velocity:vec(30)};
  const args={skill:'A02',source,unitAt:vec(1),ownerAt:vec()};
  near(attackImpulse({...args,attack:{pierces:0}}).x,156.6*.15);
  near(attackImpulse({...args,attack:{pierces:1}}).x,156.6*.85);
  assert.deepEqual(source.velocity,vec(30));
  const blast={xyz:vec(),radius:4};
  const j=attackImpulse({skill:'M13',blast,unitAt:vec(1),ownerAt:vec()});
  assert.ok(j.x>0&&j.z>0);
  assert.equal(attackImpulse({skill:'M06',source,unitAt:vec(1),ownerAt:vec()}),null);
});

test('every authored campaign unit placement resolves a v1 physical profile',()=>{
  for(const stage of cteCampaignStages){
    const file=cteCampaignPacketPath(stage);
    const actors=readPacket(file).placements.filter(p=>p.kind==='unit');
    assert.ok(actors.length,file);
    for(const {id,asset,team,scale,airborne} of actors){
      const u={id,side:team==='enemy'?1:0,tvCteActorModel:asset,tvCteActorScale:scale};
      const body=actorPhysicalProfile(u,{stage,flying:airborne});
      assert.ok(body.mass>0&&body.grip>0&&Number.isFinite(body.invMass),`${file} ${id}`);
    }
  }
  for(const field of ['honroType','honroVariant','tvCteActorModel','summonKind'])
    assert.throws(()=>actorPhysicalProfile({id:'unregistered',side:1,cls:'knight',[field]:'unregistered-kind'}),/Missing HPX actor profile/);
});

test('reading the real arrow launch point never mutates the authoritative actor pose',async()=>{
  const C=await core;
  globalThis.HonroWorld={archetypes:{}};
  const packet=buildCtePacket(createMap({width:5,height:5,cellMeters:1}));
  const world=createWorldCombat(cteRuntimeMap(packet),packet);
  const at=world.toLegacy(vec(2,2));
  const u={id:'p-archer',cls:'archer',side:0,x:at.x,y:at.y+50,h:100,r:20,ranks:{}};
  const Base=class {
    constructor(b){this.b=b;}
    cteActorPosition(a){return world.toWorld(a.x,a.y-a.h*.5);}
  };
  const Engine=world.wrapEngine(Base,C,{}),e=new Engine({units:[u],projectiles:[]});
  const before=e.actorWorld(u);
  const shot=e.projectileOrigin(u,C.SKILLS.A01,0);
  assert.deepEqual(e.actorWorld(u),before);
  assert.deepEqual(u.hpx.position,before);
  const lifted={...before,z:before.z+.45};
  e.placeWorldActor(u,{xyz:lifted});
  const fromAir=e.projectileOrigin(u,C.SKILLS.A01,0);
  near(fromAir.xyz.z-shot.xyz.z,.45,.001);
  assert.deepEqual(e.actorWorld(u),lifted);
});

test('v1 child budgets, hit directions and effect-only casts use separate attack receipts',()=>{
  const unitAt=vec(1),ownerAt=vec(),source={velocity:vec(30)};
  const impulse=(skill,attack={},ctx={})=>attackImpulse({skill,attack,source,unitAt,ownerAt,reach:2,...ctx});
  near(impulse('A05').x,27.144*.5*30); // 2026-12-07 격퇴시 +30%, η=.5
  near(impulse('A05',{}, {rank:8}).x,27.144*.5*30*(1+.06*7));
  near(impulse('A04',{hpxVolleyCount:5}).x,156.6*1.25/5);
  near(impulse('A07',{}, {blast:{xyz:vec(),radius:2,shock:true}}).x,18.75);
  near(impulse('A08',{mode:'ironChip',hpxChildCount:8}).x,2.61*30/8);
  near(impulse('A15',{mode:'seekChild'}).x,7.83*30/7);
  const blast={xyz:vec(),radius:2};
  near(impulse('M01',{}, {blast}).x,22.5);
  near(impulse('M02',{}, {blast}).x,37.5);
  near(impulse('M05',{}, {source:{hpxStrike:true}}).z,-90);
  near(impulse('M06',{}, {blast}).x,120);
  assert.ok(impulse('M13',{mode:'microWait',hpxChildCount:7},{blast}).z>0);
  near(impulse('S00').x,100);
  near(impulse('S10').x,-S10_PULL_IMPULSE); // 2026-12-17 B안: 검기 속도 반대, 속도 무관
  near(impulse('S10',{},{source:{velocity:vec(3)}}).x,-S10_PULL_IMPULSE);
  near(impulse('S10',{},{rank:8}).x,-S10_PULL_IMPULSE*(1+S10_PULL_GROWTH*7));
  {const down=impulse('S10',{},{source:{velocity:vec(3,0,-4)}});near(down.x,-S10_PULL_IMPULSE*.6);near(down.z,S10_PULL_IMPULSE*.8);}
  near(impulse('S11',{hit:[1]}).x,12.75);
  const gust=impulse('HWD02',{hpxTarget:'hero',enemyEffectAttack:{target:'hero',directionXY:{x:3,y:4}}});
  assert.deepEqual(gust,vec(150,200));
  for(const skill of ['M08','M09','M10','M11','M12','M14','S07','O01','O06','O07','O08','O09','O10','O16'])assert.equal(impulse(skill),null,skill);
  near(impulse('O02').x,20);
  near(impulse('O02',{},{blast}).x,40);
  near(impulse('O05',{wraithState:'outbound'},{blast}).x,15);
  near(impulse('O05',{wraithState:'return'},{blast}).x,35);
  near(impulse('O16',{mode:'convergeSpirit',hpxChildCount:10}).x,9);
  near(impulse('O16',{mode:'convergeSpirit',hpxChildCount:10},{blast}).x,3);
  assert.throws(()=>attackProfile('UNKNOWN'),/Missing HPX attack/);
});

test('authored CTE walls block walking and permit a paid jump over a one-meter lip',()=>{
  const source=createMap({width:8,height:6,cellMeters:1,material:'path'});
  for(let y=0;y<6;y++)source.terrain.cliffEdges.push({axis:'y',x:4,y});
  for(let y=0;y<=6;y++)for(let x=4;x<=8;x++){
    source.terrain.heights[y*9+x]=1;
    if(x===4)source.terrain.splitVertices.push({x,y,cellX:3,cellY:Math.min(y,5),z:0});
  }
  const packet=buildCtePacket(source),world=createWorldCombat(cteRuntimeMap(packet),packet);
  const {u,bodies,walk}=walkingFixture(world,vec(3.46,3.2));
  for(let i=0;i<14;i++)walk(1,0);
  assert.ok(u.hpx.position.x<4);
  assert.equal(bodies.jump(u),true);
  for(let i=0;i<42;i++)walk(1,0);
  assert.ok(u.hpx.position.x>4.1,JSON.stringify(u.hpx));
  near(u.hpx.position.z,1,.015);
  assert.equal(u.hp,100);
  assert.equal(u.jumping,false);
});

test('actual HPX takeoff and supporting impact drive the same motion at different render rates',()=>{
  const clips=JSON.parse(readFileSync(new URL('../assets/characters3d/manifest.json',import.meta.url))).seolo;
  const packet=buildCtePacket(createMap({width:8,height:6,cellMeters:1,material:'path'}));
  const world=createWorldCombat(cteRuntimeMap(packet),packet);
  function sample(height,hz){
    const motion=new ActorMotion({seolo:clips}),projection={forward:(x,y)=>({x,y})};
    const {u,bodies}=walkingFixture(world,vec(3,3,height));
    u.cls='archer';
    assert.equal(bodies.motionState(u),null);
    assert.equal(u.hpx,undefined,'presentation does not initialise runtime physics');
    bodies.get(u);
    if(height===0)assert.ok(bodies.jump(u));
    const expectedEnergy=height===0?u.hpx.velocity.z**2/2:HPX_GRAVITY*height;
    const seen=new Set(),phases=[],frames=[];
    for(let i=0;i<=60;i++){
      const hpx=bodies.motionState(u);
      if(i%(hz===15?2:1)===0){
        const subject=motion.player(u,'seolo',projection,hpx.time,false,u.id,null,world.scale,{hpx});
        seen.add(subject.clip);
        if(i%2===0)phases.push(subject.clip);
        if(hpx.airborne)assert.equal(subject.footContact,false);
        if(hpx.airborne&&hz===60){
          const second=motion.player(u,'seolo',projection,hpx.time,false,u.id,null,world.scale,{hpx});
          assert.equal(second.phase,subject.phase);
        }
      }
      let receipt;
      if(hpx.land){
        assert.equal(hpx.land.epoch,hpx.takeoff.epoch);
        const {epoch,...event}=hpx.land;
        receipt=event;
      }
      frames.push({xyz:{...u.hpx.position},receipt});
      bodies.advance(1/30);
    }
    return {hp:u.hp,seen:[...seen],frames,phases,expectedEnergy};
  }
  const flat=sample(0,30),slow=sample(0,15),fast=sample(0,60),drop=sample(3.4,30);
  assert.deepEqual(flat.seen,['JumpStart','AirLoop','Fall','LandSoft','Idle']);
  assert.deepEqual(drop.seen,['Fall','LandHard','Idle']);
  assert.deepEqual(flat.frames,slow.frames);
  assert.deepEqual(flat.frames,fast.frames);
  assert.deepEqual(flat.phases,slow.phases);
  assert.deepEqual(flat.phases,fast.phases);
  near(flat.frames.find(x=>x.receipt).receipt.energy,flat.expectedEnergy,.03);
  near(drop.frames.find(x=>x.receipt).receipt.energy,drop.expectedEnergy,.03);
  assert.equal(flat.hp,100);
  assert.equal(drop.hp,100,'artistic hard landing is independent from damage');
});

test('forced HPX motion uses the authored reaction and never restarts a settled death after a second impact',()=>{
  const seolo=JSON.parse(readFileSync(new URL('../assets/characters3d/manifest.json',import.meta.url))).seolo;
  const packet=buildCtePacket(createMap({width:12,height:10,cellMeters:1,material:'path'}));
  const world=createWorldCombat(cteRuntimeMap(packet),packet);
  const {u,bodies}=walkingFixture(world,vec(5,5,0));
  u.cls='archer';
  const motion=new ActorMotion({seolo}),projection={forward:(x,y)=>({x,y})};
  const pose=()=>{
    const hpx=bodies.motionState(u);
    return motion.player(u,'seolo',projection,hpx.time,false,u.id,null,world.scale,{hpx,yaw:0});
  };
  bodies.get(u);
  bodies.impulse(u,vec(219,0,0),{owner:'rival',skill:'A05'});
  const stagger=pose();
  assert.equal(stagger.clip,'Stagger');
  assert.equal(stagger.footContact,false);
  // Begin at the prior angle, then lean with the lateral transfer.
  assert.ok(Math.abs(stagger.balance.torso[2])<1e-9);
  bodies.advance(1/30);
  assert.ok(pose().balance.torso[2]<0);
  for(let i=0;i<40;i++){bodies.advance(1/30);pose();}
  assert.equal(pose().clip,'Idle');

  bodies.place(u,vec(5,5,3.4),true);
  u.dead=true;
  while(!bodies.motionState(u).ground){
    const air=pose();
    assert.equal(air.clip,'Death');
    assert.ok(air.phase<=.27&&!air.footContact);
    assert.ok(bodies.motionState(u).time<3,'death remains in the same physical fall');
    bodies.advance(1/30);
  }
  for(let i=0;i<40;i++){bodies.advance(1/30);pose();}
  assert.equal(pose().phase,1);
  bodies.impulse(u,vec(-110,0,120),{owner:'rival',skill:'A05'});
  assert.equal(bodies.motionState(u).ground,null);
  bodies.advance(1/30);
  assert.ok(u.hpx.position.x<5);
  assert.equal(pose().clip,'Death');
  assert.equal(pose().phase,1);
});

test('the AI edge hop clears a low ledge and charges takeoff and travel',()=>{
  function ledge(height){
    const map=createMap({width:8,height:6,cellMeters:1,material:'path'});
    for(let y=0;y<6;y++)map.terrain.cliffEdges.push({axis:'y',x:4,y});
    for(let y=0;y<=6;y++)for(let x=4;x<=8;x++){
      map.terrain.heights[y*9+x]=height;
      if(x===4)map.terrain.splitVertices.push({x,y,cellX:3,cellY:Math.min(y,5),z:0});
    }
    const packet=buildCtePacket(map),world=createWorldCombat(cteRuntimeMap(packet),packet);
    const fixture=walkingFixture(world,vec(3.52,3.2));
    fixture.u.side=1;
    return {...fixture,goal:world.toLegacy(vec(4.42,3.2,height),true)};
  }
  const {u,bodies,goal}=ledge(.3),route=bodies.safeHop(u,goal),before=u.moveLeft;
  assert.ok(route?.hpxJump);
  assert.equal(bodies.jump(u,route.hpxJump),true);
  near(before-u.moveLeft,bodies.jumpCost(u)+route.hpxJump.stride,.001);
  for(let i=0;i<55;i++)bodies.advance(1/30);
  assert.ok(u.hpx.position.x>4.32&&u.hpx.position.x<4.72);
  near(u.hpx.position.z,.3,.006);
  assert.equal(u.hp,u.maxHp);
  assert.equal(u.jumping,false);
  const tall=ledge(1);
  assert.equal(tall.bodies.safeHop(tall.u,tall.goal),null);
});

test('U21 keeps its takeoff budget and produces a lower, longer HPX jump',async()=>{
  const C=await core,packet=buildCtePacket(createMap({width:8,height:6,cellMeters:1,material:'path'}));
  const world=createWorldCombat(cteRuntimeMap(packet),packet),start=vec(3.0,3.0);
  function launch(equipmentIds){
    const {u,bodies,walk}=walkingFixture(world,start,C);
    Object.assign(u,{cls:'archer',ranks:{},loadout:['A01'],equipmentIds});
    const budget=u.moveLeft;
    assert.ok(bodies.jump(u));
    const cost=budget-u.moveLeft;
    let apex=0;
    for(let i=0;i<45&&u.jumping;i++){
      walk(1,0);
      apex=Math.max(apex,u.hpx.position.z);
    }
    assert.ok(!u.jumping);
    return {cost,apex,span:u.hpx.position.x-start.x};
  }
  const base=launch([]),equipped=launch(['itm_co_11']);
  assert.equal(equipped.cost,base.cost);
  near(equipped.apex/base.apex,.90,.008);
  near(equipped.span/base.span,1.30,.05);
});

test('HPX uses both 01 bridge entrances and keeps a side approach out of the lower deck solid',()=>{
  const packet=readPacket(cteCampaignPacketPath(1));
  const world=createWorldCombat(cteRuntimeMap(packet),packet);
  const [x0,y0,x1,y1]=packet.cte.playBounds; // the departure walk has a footbridge of its own, off the field
  for(const link of packet.cte.links.filter(row=>row.kind==='bridge'&&row.start[0]>x0&&row.start[0]<x1&&row.start[1]>y0&&row.start[1]<y1)){
    const at=(t,d,surfaceId)=>world.collision.support(link.start[0]+t*link.dir[0]+d*link.across[0],
      link.start[1]+t*link.dir[1]+d*link.across[1],Infinity,face=>face.landable&&face.surfaceId===surfaceId);
    const deck=at(link.length/2,0,link.id);
    for(const sign of [-1,1]){
      const bank=at(sign<0?-1.2:link.length+1.2,0,'ground');
      const hero=walkingFixture(world,bank);
      hero.travel(deck);
      assert.equal(hero.u.hpx.ground?.surfaceId,link.id,JSON.stringify(hero.u.hpx));
      hero.travel(bank);
      assert.equal(hero.u.hpx.ground?.surfaceId,'ground',JSON.stringify(hero.u.hpx));
      assert.equal(hero.u.hp,100);
      const beside=at(.06,sign*(link.width/2+.45),'ground');
      const below=at(.06,0,'ground'),other=walkingFixture(world,beside);
      other.travel(below);
      const p=other.u.hpx.position;
      const reachedLower=other.u.hpx.ground?.surfaceId===below.surfaceId&&Math.hypot(p.x-below.x,p.y-below.y,p.z-below.z)<=.12;
      assert.equal(reachedLower,false,JSON.stringify(other.u.hpx));
      assert.equal(world.collision.solidAt({...p,z:p.z+.004}),false,JSON.stringify(other.u.hpx));
    }
  }
});

test('HPX walking motor stops against an authored boundary and crosses its opening',()=>{
  for(const style of ['brush','stockade','fieldstone']){
    const source=createMap({width:12,height:12,cellMeters:1,material:'path'});
    source.fences=[{id:'flank',style,points:[[5,1],[5,11]],gaps:[[4,6]]}];
    const packet=buildCtePacket(source),world=createWorldCombat(cteRuntimeMap(packet),packet);
    for(const y of [3,6]){
      const {u,walk}=walkingFixture(world,vec(4,y));
      for(let i=0;i<50;i++)walk(1,0);
      assert.ok(y===3?u.hpx.position.x<4.9&&u.hpx.position.x>4.2:u.hpx.position.x>5.3,style+' '+JSON.stringify(u.hpx.position));
    }
  }
});
