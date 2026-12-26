import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {createCteMovement} from '../src/cte/movement.mjs';
import {defaultRockKind} from '../src/cte/rock-surface.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const read=name=>readFileSync(new URL(name,import.meta.url));
const packet=JSON.parse(gunzipSync(read('../'+'data/cte-act1-05-world3d.json.gz')));
const source=JSON.parse(read('../editable/cte/act1-05/final.hmap.json'));
const collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
const dry=f=>f.kind!=='water'&&f.landable;

test('P4A: four cataracts step down through their own pools to the ritual basin',()=>{
  const levels=Object.fromEntries(source.water.map(w=>[w.id,w.level]));
  assert.deepEqual(['sky-tarn','pot-pool','hanging-pool','upper-pool','deep-receiver'].map(id=>levels[id]),[88,54,26,15,0]);
  const falls=packet.falls.map(f=>f.id);
  for(const id of ['sky-tarn','pot-pool','hanging-pool','upper-pool'])
    assert.ok(falls.some(f=>f.startsWith('flow-'+id+'-')),id);
  // The basin itself spills on into the gorge one walks up along.
  assert.ok(packet.hydrology.outlets.some(o=>o.from==='deep-receiver'&&o.to==='gorge-run'));
  assert.ok(falls.includes(packet.campaign.grotto.fallId)&&falls.includes('waterfall-window'));
  assert.deepEqual(packet.hydrology?.diagnostics??[],[]);
});

test('P4A: the ritual recess, embedded granite and a through-cave share one battlefield',()=>{
  const {bounds:[x0,y0,,x1,y1],target:[x,y,z]}=packet.campaign.grotto;
  assert.ok(source.terrainBodies.filter(b=>b.embed).length>=12);
  assert.equal([source.terrain.volumeSculpt].flat().filter(Boolean).length,1);
  // No rock body or carved region reaches into the recess behind the curtain.
  for(const s of collision.faces(x0,y0,x1,y1))if(s.kind==='terrainBody')
    assert.ok(s.vertices.every(p=>p.x<x0-1||p.x>x1+1||p.y<y0-1||p.y>y1+1),s.id);
  const floor=collision.support(x,y,z+.5,()=>true);
  assert.equal(floor?.surfaceId,'ritual-grotto');
  // The cave by the falls has a real floor under a real roof.
  let cave=0;
  for(let cy=32;cy<=46;cy+=.5)for(let cx=78;cx<=93;cx+=.5){
    const top=collision.support(cx,cy,Infinity,dry),under=top&&collision.support(cx,cy,top.z-1.6,dry);
    if(under&&top.z-under.z>2.2&&!collision.solidAt?.({x:cx,y:cy,z:under.z+1}))cave++;
  }
  assert.ok(cave>=6,'through-cave samples '+cave);
});

test('P4A: water floods only the floor it stands on',()=>{
  const {target:[x,y,z]}=packet.campaign.grotto;
  const pool=collision.support(x,y,Infinity,f=>f.kind==='water');
  assert.ok(pool.z>z+8,'the upper pool lies over the recess');
  assert.equal(movement.waterDepth({x,y,z}),0);
  // Under the lip of the upper pool the basin keeps its own depth.
  // Keep the world lattice probes and follow the same half-edge samples
  // onto the actual lip. Interior points off the lip have only one bed.
  const points=new Map(),add=p=>points.set(p.join(','),p);
  for(let cy=32;cy<=38;cy+=.5)for(let cx=56;cx<=64;cx+=.5)add([cx,cy]);
  for(const {ends:[a,b],sourceEnds} of packet.cte.cliffs)if(sourceEnds&&
    sourceEnds.every(([x,y])=>x>=56&&x<=64&&y>=32&&y<=38)){
    add(a);add(b);add(a.map((v,i)=>(v+b[i])/2));
  }
  let checked=0;
  for(const [cx,cy] of points.values()){
    const high=collision.support(cx,cy,Infinity,f=>f.kind==='water');
    const bed=high&&collision.support(cx,cy,high.z+1e-6,dry),low=bed&&collision.support(cx,cy,bed.z-3,dry);
    const basin=low&&collision.support(cx,cy,bed.z-1e-3,f=>f.kind==='water');
    if(!basin||basin.z<=low.z)continue;
    assert.ok(Math.abs(movement.waterDepth(low)-(basin.z-low.z))<1e-6);
    assert.ok(Math.abs(movement.waterDepth(bed)-(high.z-bed.z))<1e-6);
    checked++;
  }
  assert.ok(checked>=17,'stacked water samples '+checked);
});

test('P4A: wetness is a finish, geology comes from the formation',()=>{
  assert.equal(defaultRockKind(undefined,'rock-wet'),defaultRockKind(undefined,'rock'));
  assert.equal(defaultRockKind('wall','rock-wet'),'vertical-joints');
  assert.equal(defaultRockKind(undefined,'limestone-dry'),'limestone-karst');
  assert.ok(packet.environment.airReach>1&&packet.environment.airReach<=3);
});
