import fs from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {terrainSpace} from '../src/terrain.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';

const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const chapters=[
  {id:'yeonmok',size:[32,24],elevation:2,initial:8,wave:4,roads:11},
  {id:'act1-02',size:[48,64],elevation:5,initial:12,wave:6,roads:21},
  {id:'act1-03',size:[64,40],elevation:4,initial:14,wave:4,roads:18},
];

for(const chapter of chapters)test(`${chapter.id} MAP-3 authored routes and XYZ supports`,()=>{
  const {id}=chapter;
  const source=read('../editable/terrain/'+id+'.tmj');
  const map=read('../data/'+id+'-map3.json');
  const packet=read('../data/'+id+'-world3d-map3.json');
  const space=terrainSpace(map),world=createWorldCombat(map,packet);
  const atlas=([x,y])=>({x:x*map.cell/map.tileWidth,y:y*map.cell/map.tileHeight});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  assert.deepEqual([map.width,map.height],chapter.size);
  assert.equal(Math.max(...Object.keys(map.relief.levels).map(Number)),chapter.elevation);
  assert.equal(packet.elevationRevision,map.meta.elevationRevision);
  assert.ok(world.elevated);
  assert.equal(Object.values(map.actorSites).filter(site=>site.role.startsWith('E')||site.role==='boss').length,chapter.initial);
  assert.equal(Object.keys(map.spawnSites).length,chapter.wave);

  const trails=source.layers.find(layer=>layer.name==='Trail').objects;
  assert.equal(trails.length,chapter.roads);
  for(const road of trails){
    const points=road.polyline.map(p=>atlas([p.x+road.x,p.y+road.y]));
    for(let i=1;i<points.length;i++){
      const start=points[i-1],end=points[i],route=space.route(start,end,34);
      assert.ok(route.length,`${road.name} segment ${i}`);
      const length=route.reduce((sum,point,j)=>sum+distance(point,j?route[j-1]:start),0);
      assert.ok(length<=distance(start,end)*1.15,`${road.name} detour`);
    }
  }
  for(const link of [...packet.connectors,...packet.bridges]){
    const [a,b]=link.sides.map(([p,q])=>atlas([(p[0]+q[0])/2,(p[1]+q[1])/2]));
    for(let i=0;i<=40;i++){
      const t=i/40,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
      const xyz=world.toWorld(x,y);
      const support=world.support(xyz.x,xyz.y,xyz.z+.05,s=>s.landable);
      assert.ok(support,`${link.id} support at ${i}/40`);
    }
    if(link.kind==='pier'){
      const x=a.x+(b.x-a.x)*.78,y=a.y+(b.y-a.y)*.78;
      assert.ok(space.route(a,{x,y},34).length);
      assert.equal(space.legal(b,34),false);
    }else assert.ok(space.route(a,b,34).length,link.id);
  }
  for(let i=1;i<map.convoy.length;i++){
    assert.equal(space.nearest(map.convoy[i-1],map.convoy[i],62),null,`convoy leg ${i}`);
  }
  for(const [id,site] of Object.entries({...map.actorSites,...map.spawnSites})){
    if(site.level===undefined)continue;
    const xyz=world.toWorld(site.x*map.cell,site.y*map.cell);
    const support=world.support(xyz.x,xyz.y,xyz.z+.035,s=>s.landable);
    assert.equal(support?.level,site.level,id);
    assert.ok(Math.abs(support.z-site.level*1.5)<=.25,id);
  }
});
