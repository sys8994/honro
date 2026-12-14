import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {compileFile,labPacket,labSource} from '../tools/cte-map-cli.mjs';
import {buildCtePacket,cteRuntimeMap,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {createCteMovement,slopeCost} from '../src/cte/movement.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {terrainSpace} from '../src/terrain.mjs';

const source=loadCteMap(await readFile(labSource,'utf8'));
const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));
const packet=await compileFile(labSource);
const collision=buildWorldCollision(packet),nav=createCteMovement(packet,collision);
const at=(x,y,...rest)=>nav.surfaceAt(x,y,...rest);
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);

test('enemy string pulling keeps actual bridge support and recomputes walking cost',()=>{
  const map=cteRuntimeMap(packet),world=createWorldCombat(map,packet),space=terrainSpace(map,world);
  const from=world.toLegacy(at(35.7,26.5),at(35.7,26.5)),to=world.toLegacy(at(46,27),at(46,27));
  const raw=space.plan(from,to,.2*world.scale);
  const smoothed=space.plan(from,to,.2*world.scale,Infinity,undefined,{smoothRoute:true});
  assert(smoothed.points.length<raw.points.length);
  let previous=from,cost=0;
  for(const point of smoothed.points){
    const leg=space.walk(previous,point,.2*world.scale);
    assert(leg.complete,'shortcut crossed an unsupported or blocked span');cost+=leg.cost;previous=point;
  }
  near(cost,smoothed.cost);
});

test('canonical source, gzip packet and visual triangles round trip', async()=>{
  const reordered=loadCteMap(serializeCteMap({...source,extension:{unknown:['한글',7]}}));
  assert.deepEqual(reordered.locations,source.locations);
  assert.deepEqual(reordered.extension,{unknown:['한글',7]});
  const decoded=JSON.parse(gunzipSync(await readFile(labPacket)));
  assert.equal(JSON.stringify(decoded),JSON.stringify(packet));
  // Scenery is drawn by instanced authored models; HPX prop proxies are not terrain meshes.
  const props=packet.collision.surfaces.filter(s=>s.kind==='prop');
  assert.ok(props.length>0);
  for(const face of props)assert.ok(packet.placements.some(p=>p.id===face.id),face.id);
  for(const [material,positions] of Object.entries(packet.surfaces)){
    const expected=packet.collision.surfaces.filter(s=>s.material===material&&s.kind!=='prop').flatMap(s=>{
      const xyz=s.points,three=[];
      for(let i=0;i<xyz.length;i+=9)for(const j of [i,i+6,i+3])three.push(xyz[j],xyz[j+2],xyz[j+1]);
      return three;
    });
    const triangles=rows=>Array.from({length:rows.length/9},(_,i)=>rows.slice(i*9,i*9+9).join(',')).sort();
    assert.deepEqual(triangles(positions),triangles(expected),material);
  }
});

test('barycentric support, variable cliffs, and swept first contact',()=>{
  for(const [x,expected] of [[1.6,1.05],[20.8,6],[27.2,9],[33.6,12]]){
    const high=at(x,11.2-.00001),low=at(x,11.2+.00001);
    near(high.z-low.z,expected,.0001);
    const z=low.z+expected/2;
    const wall=collision.sweep({x,y:12,z},{x,y:10,z},.06);
    assert.equal(wall.kind,'cliff');
    near(wall.point.y,11.2);
    near(wall.normal.y,1);
  }
  const a=at(5.0,26.8),b=at(5.1,26.8);
  assert.equal(a.triangleId,b.triangleId);
  near((b.z-a.z)/.1,-a.normal.x/a.normal.z);
  const p=at(40,30.4);
  assert.equal(p.surfaceId,'east-bridge');
  near(p.z,0);
  const bed=at(p.x,p.y,-.7);
  assert.equal(bed.surfaceId,'lab-ground');
  near(bed.z,-1.6);
  near(collision.support(p.x,p.y,-.1).z,-.45);
  assert.equal(nav.canStand(bed,.15),false);
  const hit=collision.sweep({x:p.x,y:p.y,z:-.4},{x:p.x,y:p.y,z:1},.01);
  assert.equal(hit.id,'east-bridge');
  assert.equal(hit.landable,false);
});

test('cost and speed share direction, budget, radius, and explicit surface transitions',()=>{
  const a=at(4.8,26.8),b=at(22.4,26.8);
  assert.ok(b.z-a.z>6);
  const up=nav.walk(a,b,.34),down=nav.walk(b,a,.34);
  assert.equal(up.complete,true);
  assert.equal(down.complete,true);
  assert.ok(up.cost>down.cost&&down.cost>up.distance);
  near(slopeCost(Math.tan(10*Math.PI/180)),1);
  const prefix=nav.walk(a,b,.34,{budget:6});
  near(prefix.cost,6);
  assert.ok(prefix.distance<6&&prefix.distance>4);
  const tail=nav.walk(prefix.point,b,.34);
  near(prefix.cost+tail.cost,up.cost);
  const blocked=nav.walk(at(29,12),at(29,10),.34);
  assert.equal(blocked.complete,false);
  near(blocked.point.y,11.54);
  assert.equal(nav.walk(at(12.5,17.6),at(20,17.6),.34).complete,false);
  assert.equal(nav.walk(at(35.7,30.4),at(46,30.4),.34).complete,true);
  assert.equal(nav.walk(at(35.7,28.8),at(46,28.8),.34).complete,false);
  assert.equal(nav.walk(at(7.2,18),at(7.2,10),.34).complete,true);
  assert.equal(nav.walk(at(7.2,10),at(7.2,18),.34).complete,true);
  const route=nav.route(at(35.7,26.5),at(46,27),.2);
  assert.ok(route.points.some(p=>p.surfaceId==='east-bridge'));
  let prev=at(35.7,26.5),cost=0;
  for(const p of route.points){
    const seg=nav.walk(prev,p,.2);
    assert.equal(seg.complete,true);
    cost+=seg.cost;prev=p;
  }
  near(cost,route.cost);
});

test('cooperative route planning keeps the real bridge path and distinguishes its search limit',()=>{
  const from=at(35.7,26.5),to=at(46,27),radius=.2;
  const steps=nav.routeSteps(from,to,radius);
  let next=steps.next(),yields=0;
  while(!next.done){yields++;next=steps.next();}
  assert.ok(yields>1,'a blocked direct path must yield its edge searches');
  assert.deepEqual(next.value,nav.route(from,to,radius));
  assert.ok(next.value.points.some(p=>p.surfaceId==='east-bridge'));
  const limited=nav.route(from,to,radius,{maxVisited:1});
  assert.equal(limited.limited,true,'a bounded search is not proof that the destination is unreachable');
  assert.equal(limited.points.length,0);
  const partial=nav.route(from,to,radius,{maxVisited:1,allowPartial:true});
  assert.equal(partial.limited,true);
  assert.equal(partial.partial,true);
  assert.ok(partial.points.length);
  let previous=from,cost=0;
  for(const point of partial.points){
    const segment=nav.walk(previous,point,radius);
    assert.equal(segment.complete,true,'a partial route must still be fully walkable to its reached endpoint');
    cost+=segment.cost;previous=point;
  }
  near(cost,partial.cost);
});

test('invalid endpoints and occupied placements identify authored IDs',()=>{
  const bad=structuredClone(source);
  bad.structures[1].start=[40,30.4];
  assert.throws(()=>buildCtePacket(bad,catalog),/east-bridge: endpoint 1/);
  const wet=structuredClone(source);
  wet.entities[0].x=40;
  assert.throws(()=>buildCtePacket(wet,catalog),/p-archer: footprint touches water/);
});

test('a reversing cliff drop compiles on both sides of the zero crossing without changing the source',()=>{
  const reverse=structuredClone(source);
  reverse.terrain.splitVertices.find(v=>v.x===20&&v.cellY===6).z=-.25;
  const original=structuredClone(reverse),result=buildCtePacket(reverse,catalog);
  assert.deepEqual(reverse,original);
  const id='cliff:x:19:7',wall=result.collision.surfaces.find(row=>row.id===id);
  const render=result.surfaces.cliff;
  const field=buildWorldCollision(result);
  const [[left,y],[right]]=result.cte.cliffs.find(row=>row.id===id).ends;
  const crossing=left+(right-left)*10.5/10.75;
  assert.ok(wall.points.length>=18&&wall.points.length%9===0);
  const sharesCrossing=points=>points.some((x,i)=>i%3===0&&Math.abs(x-crossing)<1e-7
    &&Math.abs(points[i+1]-y)<1e-7&&Math.abs(points[i+2])<1e-7);
  // A conforming wall can also have subdivisions at adjoining fans.
  for(const sign of [1,-1])assert.ok(wall.points.some((_,i)=>{
    if(i%9)return false;
    const tri=wall.points.slice(i,i+9);
    return sharesCrossing(tri)&&[0,3,6].some(j=>sign*(crossing-tri[j])>1e-7);
  }));
  assert.ok(render.some((x,i)=>i%3===0&&Math.abs(x-crossing)<1e-7
    &&Math.abs(render[i+1])<1e-7&&Math.abs(render[i+2]-y)<1e-7));
  const faces=[...field.faces(left,y-.1,right,y+.1)].filter(face=>face.id===id);
  assert.deepEqual([...new Set(faces.sort((a,b)=>a.min.x-b.min.x).map(face=>face.n.y))],[1,-1]);
  for(const face of faces)assert.ok(face.n.y>0?face.max.x<=crossing+1e-7:face.min.x>=crossing-1e-7);
  const cast=(x,z)=>field.sweep({x,y:y-1,z},{x,y:y+1,z},0,face=>face.id===id);
  assert.equal(cast((left+crossing)/2,1)?.id,id);
  assert.equal(cast((crossing+right)/2,-.06)?.id,id);
  assert.ok(!cast((crossing+right)/2,1));
});

test('a 25 mm deck footing lift remains walkable from either dry bank',()=>{
  const copy=structuredClone(source);
  const bridge=copy.structures.find(row=>row.id==='east-bridge');
  bridge.deckLift=.025;
  const raised=buildCtePacket(copy,catalog);
  const navigation=createCteMovement(raised,buildWorldCollision(raised));
  const from=navigation.surfaceAt(35.7,30.4),to=navigation.surfaceAt(46,30.4);
  near(navigation.surfaceAt(40,30.4).z,.025);
  assert.ok(navigation.walk(from,to,.34).complete);
  assert.ok(navigation.walk(to,from,.34).complete);
  bridge.deckLift=.051;
  assert.throws(()=>buildCtePacket(copy,catalog),/east-bridge: only a bridge/);
});

test('nonzero world origin and the 30Hz XYZ adapter preserve support identity',()=>{
  const width=4,cellMeters=1.6,origin=[-20,4],base=-1,rise=.1;
  const shifted={
    schemaVersion:1,mapId:'offset-world',grid:{width,height:width,cellMeters,origin},
    terrain:{surfaceId:'ground',heights:Array.from({length:(width+1)**2},(_,i)=>base+rise*(i%(width+1))),
      materials:Array(width**2).fill('grass'),voidMask:Array(width**2).fill(false),cliffEdges:[],splitVertices:[]},
    water:[],structures:[],entities:[],locations:[]
  };
  const p=buildCtePacket(shifted),world=createWorldCombat(cteRuntimeMap(p),p);
  // The refined continuous terrain owns its actual floor height, not an arbitrary Z.
  const standing=world.support(-19.2,4.8);
  assert.equal(standing.surfaceId,'ground');
  const from=world.toLegacy(standing,standing);
  assert.equal(from.surfaceId,'ground');
  const q=world.toWorld(from.x,from.y,0,from.surfaceId);
  near(q.x,-19.2);near(q.y,4.8);near(q.z,standing.z);
  assert.equal(world.step,1/30);
  assert.equal(world.support(q.x,q.y).surfaceId,'ground');
});
