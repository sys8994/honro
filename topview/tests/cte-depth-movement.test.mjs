import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap,previewCteFlood} from '../src/cte/map.mjs';
import {CTE_ACTORS} from '../src/cte/editor-actors.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

function fill(source,x,y,level) {
  const {seed,cells,halves}=previewCteFlood(source,{x,y},level);
  source.water.push({id:'pool',seed,cells,halves,level,flow:[0,0]});
  return source;
}

function movementFor(source) {
  const packet=buildCtePacket(source);
  return createCteMovement(packet,buildWorldCollision(packet));
}

test('cliff rejection keeps endpoint, diagonal and inclusive footprint contacts',()=>{
  const packet=buildCtePacket(createMap({width:8,height:8,cellMeters:1,initialHeight:0}));
  const collision=buildWorldCollision(packet);
  packet.cte.cliffs=[{id:'ridge',ends:[[5,5],[2,2]],heights:[[0,1],[0,1]]}];
  const movement=createCteMovement(packet,collision);
  const issue=(x,y,r)=>movement.standIssue(movement.surfaceAt(x,y),r);
  assert.equal(issue(3,3,0),'footprint touches a cliff');
  assert.equal(issue(1.75,2,.25),'footprint touches a cliff');
  assert.equal(issue(5.25000005,5,.25),'footprint touches a cliff');
  assert.equal(issue(1.749,2,.25),undefined);
  assert.equal(issue(2,5,.25),undefined);
});

test('Legacy water stays blocked, while a 0.50m footprint is a usable submerged ground support',()=>{
  for(const depth of [.49,.50,.51]){
    const map=fill(createMap({width:4,height:4,cellMeters:1,initialHeight:-depth}),1.4,1.6,0);
    const movement=movementFor(map),start=movement.surfaceAt(1.4,1.6),goal=movement.surfaceAt(2.4,1.6);
    assert.equal(movement.waterDepth(start),depth);
    assert.equal(start.kind,'ground');
    assert.equal(start.z,-depth);
    assert.equal(movement.canStand(start,.25),depth<=.5);
    assert.equal(movement.walk(start,goal,.25).complete,depth<=.5);
    assert.equal(movement.walk(start,goal,.25).cost,depth<=.5?1:0);
    if(depth===.49){
      delete map.waterPolicy;
      delete map.water[0].seed;
      delete map.water[0].halves;
      const legacy=movementFor(map);
      assert.equal(legacy.waterDepthLimit,undefined);
      assert.match(legacy.standIssue(legacy.surfaceAt(1.4,1.6),.25),/touches water/);
    }
  }
});

test('A thin deep strip blocks a grazing footprint and cannot be skipped in a walk or route',()=>{
  const width=12,map=createMap({width,height:8,cellMeters:.4,initialHeight:-.45});
  for(let y=0;y<=8;y++)map.terrain.heights[y*(width+1)+7]=-.503;
  fill(map,1,1,0);
  const movement=movementFor(map),at=(x,y=1.4)=>movement.surfaceAt(x,y);
  const near=at(2.74);
  assert.ok(movement.waterDepth(near)<.5);
  assert.equal(movement.standIssue(near,0),undefined);
  assert.match(movement.standIssue(near,.06),/footprint touches deep water pool/);
  const from=at(2.1),to=at(3.52);
  for(const radius of [0,.12]){
    assert.equal(movement.canStand(from,radius),true);
    assert.equal(movement.canStand(to,radius),true);
    const walk=movement.walk(from,to,radius);
    assert.ok(!walk.complete&&walk.point.x<2.8);
    assert.deepEqual(movement.route(from,to,radius),{points:[],cost:Infinity});
  }
});

test('A dry deck remains walkable above a flooded non-walkable channel',()=>{
  const width=9,map=createMap({width,height:6,cellMeters:1,initialHeight:1});
  for(let y=0;y<=6;y++)for(let x=3;x<=6;x++)map.terrain.heights[y*(width+1)+x]=-1;
  fill(map,4.5,3,0);
  map.structures.push({id:'deck',kind:'bridge',start:[2,3],end:[7,3],width:1});
  const movement=movementFor(map);
  const upper=movement.surfaceAt(4.5,3),bottom=movement.surfaceAt(4.5,3,0);
  assert.equal(upper.surfaceId,'deck');
  assert.equal(movement.waterDepth(upper),0);
  assert.equal(movement.canStand(upper,.18),true);
  assert.equal(bottom.surfaceId,map.terrain.surfaceId);
  assert.equal(movement.waterDepth(bottom),1);
  assert.equal(movement.canStand(bottom,.18),false);
  assert.equal(movement.walk(movement.surfaceAt(1.6,3),movement.surfaceAt(7.4,3),.18).complete,true);
});

test('Both 01 bridge ends connect, but shallow side approaches cannot enter the slab',()=>{
  const packet=JSON.parse(gunzipSync(readFileSync(new URL('../data/cte-act1-01-world3d.json.gz',import.meta.url))));
  const movement=createCteMovement(packet,buildWorldCollision(packet));
  const ground=packet.cte.terrainSurfaceId;
  const [x0,y0,x1,y1]=packet.cte.playBounds; // the departure walk has a footbridge of its own, off the field
  for(const link of packet.cte.links.filter(row=>row.kind==='bridge'&&row.start[0]>x0&&row.start[0]<x1&&row.start[1]>y0&&row.start[1]<y1)){
    const at=(along,across,id=ground)=>movement.surfaceAt(
      link.start[0]+link.dir[0]*along+link.across[0]*across,
      link.start[1]+link.dir[1]*along+link.across[1]*across,Infinity,id);
    const human={bodyHeight:1.76};
    for(const side of [-1,1]){
      const bank=at(.06,side*(link.width/2+.15));
      const below=at(.06,0);
      for(const [radius,goal] of [[.12,below],[.12,at(.20,0)],[0,below]]){
        const walk=movement.walk(bank,goal,radius,human);
        assert.equal(walk.complete,false,link.id);
        assert.equal(walk.point.surfaceId,ground);
        assert.match(movement.standIssue(goal,radius,undefined,false,undefined,false,human),/bridge slab/);
      }
      assert.equal(movement.route(bank,below,.12,human).points.length,0);
    }
    const deck=at(link.length/2,0,link.id);
    for(const bank of [at(-1.2,0),at(link.length+1.2,0)]){
      assert.equal(movement.walk(bank,deck,.18,human).point.surfaceId,link.id);
      assert.equal(movement.walk(deck,bank,.18,human).complete,true);
    }
    assert.equal(movement.walk(deck,at(link.length/2,link.width/2+.1),.18,human).complete,false);

    const saved=at(.06,0);
    const out=movement.walk(saved,at(-.4,0),.12,human);
    assert.equal(out.complete,true,link.id);
    assert.equal(out.point.surfaceId,ground);
    assert.equal(movement.walk(saved,at(.2,0),.12,human).distance,0,link.id);
  }
});

test('Bridge clearance uses the underside and supports normal travel under a high deck',()=>{
  const width=10,map=createMap({width,height:8,cellMeters:1,initialHeight:2});
  for(let y=0;y<=8;y++)for(let x=3;x<=7;x++)map.terrain.heights[y*(width+1)+x]=-1;
  map.structures.push({id:'high-deck',kind:'bridge',start:[2,4],end:[8,4],width:2});
  const movement=movementFor(map);
  const at=(x,y)=>movement.surfaceAt(x,y,Infinity,map.terrain.surfaceId);
  const start=at(5,1),goal=at(5,7);
  assert.equal(movement.walk(start,goal,.25,{bodyHeight:2.81}).complete,true);
  const blocked=movement.walk(start,goal,.25,{bodyHeight:2.83});
  assert.equal(blocked.complete,false);
  assert.ok(blocked.point.y<=2.75+1e-5);
  assert.equal(blocked.point.surfaceId,map.terrain.surfaceId);
  const wider=movement.walk(start,goal,.25,{bodyHeight:2.83,bodyRadius:.4});
  assert.ok(wider.point.y<blocked.point.y-.14);
  assert.equal(movement.walk(start,goal,.25,{bodyHeight:2.81,bodyRadius:.4}).complete,true);
});

test('Wet Doodads and buildings use the terrain height in both water policies',()=>{
  const catalog=JSON.parse(readFileSync(new URL('../editable/terrain/doodads.json',import.meta.url)));
  for(const legacy of [false,true]){
    const map=fill(createMap({width:20,height:14,cellMeters:1,initialHeight:-1.25}),3.5,3.5,0);
    if(legacy){
      delete map.waterPolicy;
      delete map.water[0].seed;
      delete map.water[0].halves;
    }
    const surfaceId=map.terrain.surfaceId;
    map.entities=[
      {id:'rock',kind:'doodad',asset:'rock_small',x:3.5,y:3.5,surfaceId},
      {id:'pine',kind:'doodad',asset:'pine_a',x:6.5,y:3.5,surfaceId},
      {id:'ruin',kind:'doodad',asset:'ruin_gate',editorBuilding:true,x:7.5,y:9.5,surfaceId},
      {id:'gate',kind:'unit',asset:'refuge_gate',radius:CTE_ACTORS.refuge_gate.radius,x:15,y:8,surfaceId}
    ];
    const packet=buildCtePacket(map,catalog);
    assert.deepEqual(packet.placements.map(({id,z})=>[id,z]),
      [['rock',-1.25],['pine',-1.25],['ruin',-1.25],['gate',-1.25]]);
    assert.ok(packet.placements.find(row=>row.id==='ruin').foundations.length>1);
    assert.ok(cteRuntimeMap(packet).objects.every(row=>row.cteAnchor.z===-1.25));
    const movement=createCteMovement(packet,buildWorldCollision(packet));
    assert.equal(movement.canStand(movement.surfaceAt(12,2),.25),false);
    map.entities.push({id:'hero',kind:'unit',asset:'seolo',x:12,y:2,surfaceId});
    assert.throws(()=>buildCtePacket(map,catalog),/hero: (?:footprint touches water|water exceeds the walk depth)/);
  }
});
