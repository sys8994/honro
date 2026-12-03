import assert from 'node:assert/strict';
import {test} from 'node:test';
import {draftRoutes,assessDraftRoutes,assessForbiddenRoute} from '../editor/map-draft-routes.mjs';
import {createMap,createTerrainStroke} from '../editor/terrain-edit.mjs';
import {buildCtePacket,previewCteFlood} from '../src/cte/map.mjs';

const map=()=>createMap({width:27,height:22,cellMeters:1});
const point=(x,y,z=0)=>({x,y,z,surfaceId:'ground'});
const road={id:'road',from:'start',to:'end',width:2,corridorMeters:5};
const plan=(route=road)=>({routes:[route]});

test('natural routes visit each named waypoint with no earthwork and protect materials',()=>{
  const source=map(),report={};
  const anchors={start:point(4,4),via:point(9,14),end:point(23,14)};
  const recipe=plan({...road,via:['via'],corridorMeters:3});
  const next=draftRoutes(source,recipe,report,{anchors,protectedAt:(x,y,layer)=>layer==='materials'&&x>=6&&x<=8});
  const [route]=report.routes;
  assert.equal(route.connected,true);
  assert.equal(route.earthwork.changedVertices,0);
  assert.deepEqual(source.terrain.heights,next.terrain.heights);
  assert.ok(route.points.some(p=>p.x===9&&p.y===14));
  assert.ok(route.paintedCells>0);
  assert.ok(next.terrain.materials.every((material,i)=>
    material!=='path'||i%27<6||i%27>=8));
  assert.ok(assessDraftRoutes(next,recipe,buildCtePacket(next),anchors,report.routes)[0].connected);
});

test('a short steep band is graded locally, then measured on actual CTE support',()=>{
  const source=map(),report={};
  for(let y=0;y<=22;y++)for(let x=11;x<=14;x++)source.terrain.heights[y*28+x]=1;
  const anchors={start:point(4,10),end:point(23,10)};
  const next=draftRoutes(source,plan(),report,{anchors});
  const [route]=report.routes;
  assert.equal(route.connected,true);
  assert.ok(route.maxGrade<=22.01,route.maxGrade);
  assert.ok(route.earthwork.changedVertices>0&&route.earthwork.changedVertices<90);
  assert.ok(route.earthwork.cut>0&&route.earthwork.fill>0);
  assert.equal(next.terrain.heights[11],1);
});

test('a declared bridge has two-way walk support across the native flooded terrain',()=>{
  const source=map(),report={};
  const cells=Array.from({length:49},(_,i)=>[8+i%7,6+Math.floor(i/7)]);
  createTerrainStroke(source).apply(cells,{tool:'plateau',level:-1});
  const fill=previewCteFlood(source,{x:10.25,y:10.25},-.25);
  source.water.push({id:'pond',level:-.25,flow:[0,0],cells:fill.cells,halves:fill.halves,seed:fill.seed});
  const recipe=plan({...road,crossing:{kind:'bridge',start:[6.1,10],end:[16.2,10],width:2}});
  const anchors={start:point(2,10),end:point(23,10)};
  const next=draftRoutes(source,recipe,report,{anchors});
  const [route]=report.routes;
  assert.equal(route.connected,true);
  assert.equal(route.forward&&route.backward,true);
  assert.ok(route.points.some(p=>p.surfaceId===route.crossing.id));
  assert.ok(assessDraftRoutes(next,recipe,buildCtePacket(next),anchors,report.routes)[0].connected);
  assert.equal(assessDraftRoutes(source,recipe,buildCtePacket(source),anchors,report.routes)[0].connected,false);
  assert.equal(assessForbiddenRoute(next,recipe,buildCtePacket(next),anchors,{ref:road.id}).status,'fail');
});

test('an impossible required height pin rolls back every trial modification',()=>{
  const source=map(),report={};
  const recipe=plan({...road,pins:[[10,10,9]]});
  const anchors={start:point(5,10),end:point(15,10)};
  const next=draftRoutes(source,recipe,report,{anchors});
  assert.equal(next,source);
  assert.equal(report.routes[0].connected,false);
  assert.ok(report.routes[0].issues.some(issue=>issue.minimumLength>20));
});
