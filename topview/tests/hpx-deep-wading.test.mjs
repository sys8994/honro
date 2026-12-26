import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,previewCteFlood} from '../src/cte/map.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createWorldBodies} from '../src/hpx-world.mjs';
import {sweepCapsule} from '../src/world3d-combat.mjs';
test('a voluntary walk stops at the 0.5 m wading limit, while a forced shove still hits deep water',()=>{
  const W=16,map=createMap({width:W,height:4,cellMeters:.5,initialHeight:0});
  // slope from x=4 (0m) down to x=12 (-1.2m)
  for(let y=0;y<=4;y++)for(let x=0;x<=W;x++)map.terrain.heights[y*(W+1)+x]=x<4?0:-(x-4)*.15;
  const {seed,cells,halves}=previewCteFlood(map,{x:7,y:1},-.05);
  map.water.push({id:'pool',seed,cells,halves,level:-.05,flow:[0,0]});
  const packet=buildCtePacket(map),collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
  const start=collision.support(1,1,Infinity);
  const world={collision,scale:1,toLegacy:p=>p,movement};
  const u={id:'p-archer',cls:'archer',side:0,h:100,hp:100,maxHp:100,walkSpeed:2,moveLeft:1000};
  const log=[];
  const engine={b:{honroStage:1,round:1,units:[u],projectiles:[]},combat3d:world,authoredActorWorld:()=>({...start}),
    actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.22,high:p.z+1.28,radius:.22}),
    sweepTerrain:(...a)=>collision.sweep(...a),face(){},emit(){},fx(...a){log.push(a.slice(-1)[0]);},hurt(unit,amount,o,d,p,s,src,sk,prov){log.push(['hurt',amount,src]);unit.hp-=amount;},landUnit(x){x.jumping=false;}};
  const bodies=createWorldBodies(engine,{passiveRank:()=>0,gearWallContact(){},gearJumpCost:(_b,_u,c)=>c,equipmentActor:()=>false},world,()=>false,sweepCapsule);
  let maxDepth=0;
  for(let t=0;t<150;t++){bodies.orderMotion(u,1,0,1/30,undefined,1);bodies.advance(1/30);
    const g=u.hpx.ground;if(g)maxDepth=Math.max(maxDepth,movement.waterDepth(g));}
  assert.equal(u.hp,100,JSON.stringify(log));
  assert.ok(maxDepth<=.502&&maxDepth>.4,`stopped at ${maxDepth}`);
  assert.ok(u.hpx.position.x>3.5,'walked into the shallows');
  const edge={...u.hpx.position},edgeGround=u.hpx.ground;
  // Forced motion keeps the deep-water environmental rule.
  u.hpx.velocity={x:4,y:0,z:0};u.hpx.cause={owner:'x'};u.hpx.quiet=0;
  for(let t=0;t<60;t++)bodies.advance(1/30);
  const hits=log.filter(row=>row[0]==='hurt');
  assert.deepEqual(hits.map(row=>row[1]),[15],'an ally loses 15% once');
  assert.equal(u.moveLeft,0);
  assert.ok(movement.waterDepth(u.hpx.ground)<=.502,'returned to the waterside');
  assert.ok(log.includes('물에 빠짐 −15'));
  // The same shove drowns an ordinary monster but only costs a boss 15%, never below 1 HP.
  for(const [extra,expected] of [[{side:1},[100]],[{side:1,honroMidboss:true,hp:10},[9]]]){
    log.length=0;Object.assign(u,{hp:100,moveLeft:1000},extra);
    u.hpx.position={...edge};u.hpx.ground=edgeGround;u.hpx.velocity={x:4,y:0,z:0};u.hpx.cause={owner:'x'};u.hpx.quiet=0;
    for(let t=0;t<90;t++)bodies.advance(1/30);
    assert.deepEqual(log.filter(row=>row[0]==='hurt').map(row=>row[1]),expected,JSON.stringify(extra));
    delete u.honroMidboss;u.side=0;
  }
});

test('whoever is pulled out of deep water stands where they last stood, even on a steep bank',()=>{
  const W=16,map=createMap({width:W,height:4,cellMeters:.5,initialHeight:0});
  // Too steep for loose footing (about 33 degrees), gentle enough to walk.
  for(let y=0;y<=4;y++)for(let x=0;x<=W;x++)map.terrain.heights[y*(W+1)+x]=x<4?0:-(x-4)*.325;
  const {seed,cells,halves}=previewCteFlood(map,{x:7,y:1},-.9);
  map.water.push({id:'pool',seed,cells,halves,level:-.9,flow:[0,0]});
  const packet=buildCtePacket(map),collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
  const start=collision.support(2.6,1,Infinity);
  const u={id:'npc-yeonsil',side:0,h:100,hp:100,maxHp:100,walkSpeed:2,moveLeft:0};
  let falls=0;
  const engine={b:{honroStage:2,round:1,units:[u],projectiles:[]},combat3d:{collision,scale:1,toLegacy:p=>p,movement},authoredActorWorld:()=>({...start}),
    actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.22,high:p.z+1.28,radius:.22}),
    sweepTerrain:(...a)=>collision.sweep(...a),face(){},emit(){},fx(){},hurt(unit,amount){falls++;unit.hp-=amount;},landUnit(x){x.jumping=false;}};
  const bodies=createWorldBodies(engine,{passiveRank:()=>0,gearWallContact(){},gearJumpCost:(_b,_u,c)=>c,equipmentActor:()=>false},engine.combat3d,()=>false,sweepCapsule);
  for(let t=0;t<30;t++)bodies.advance(1/30);
  assert.ok(Math.abs(u.hpx.position.x-start.x)<.05,'stands on the bank');
  u.hpx.velocity={x:5,y:0,z:.6};u.hpx.recoil=1;u.hpx.cause={owner:'x'};u.hpx.quiet=0;
  for(let t=0;t<600;t++)bodies.advance(1/30);
  assert.equal(falls,1,'in the water once, not for ever');
  assert.ok(movement.waterDepth(u.hpx.ground)<=.502&&Math.hypot(u.hpx.velocity.x,u.hpx.velocity.y)<.01,'back on the bank and at rest');
});
