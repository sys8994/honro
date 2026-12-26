// Strict Act 1 parity audit. Export the reference packets as in the A3 execution log.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {triangles,junctions,lip,seam,obstruction,openings} from './cte-a-bench.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {compareA4,directory} from './cte-a4-versions.mjs';
import {featureChains} from '../src/cte/adaptive-features.mjs';
import {streamSeed} from '../src/cte/fall-flow.mjs';
import {matchesCteCampaignPacket,campaign} from '../src/cte/campaign-pilot.mjs';
import {loadCteEditorField} from '../src/cte/editor-playtest.mjs';
import {THREE} from '../characters/world-api.mjs';
import {hash} from './fixtures/cte-a-metrics.mjs';

const packet=(stage,version)=>JSON.parse(gunzipSync(readFileSync(new URL(
  '../'+directory(version)+'data/cte-act1-'+stage+'-world3d.json.gz',import.meta.url))));
const near=(t,x,y,r)=>[t.a,t.b,t.c].some(p=>Math.abs(p.x-x)<r&&Math.abs(p.y-y)<r);
const key=p=>p.map(v=>Math.round(v*1e6)).join(',');
const epsilon=1e-6;
function cataract(p){
  const {fallId}=p.campaign.grotto;
  const window=p.falls.find(f=>f.ritualWindow),fall=p.falls.find(f=>f.id===fallId);
  assert.equal(window.stream,fall.id);
  const surfaces=p.collision.surfaces;
  const physical=(kind,id)=>surfaces.filter(s=>s.kind===kind&&(!id||s.id===id)).flatMap(s=>triangles(s.points));
  const curtain=p.falls.flatMap(f=>triangles(f.curtain,true));
  const wall=physical('cliff'),ground=physical('ground'),water=surfaces.filter(s=>s.kind==='water'&&s.material).flatMap(s=>triangles(s.points));
  const delays=obstruction(p,curtain);
  assert.ok(delays.every(v=>v<0));
  const rail=new Map();
  let matches=0,protrusion=0;
  for(const f of p.falls){
    const body=surfaces.find(s=>s.id===f.id&&s.kind==='water'&&!s.material);
    assert.equal(body.points.length,f.curtain.length);
    const sheet=triangles(f.curtain,true),hit=new THREE.Vector3();
    for(const {x,y,z} of f.impacts){
      const p=new THREE.Vector3(x,y,z);
      assert.ok(sheet.some(t=>t.closestPointToPoint(p,hit).distanceTo(p)<epsilon),'impact detached '+f.id);
      assert.ok(water.some(t=>t.closestPointToPoint(p,hit).distanceTo(p)<epsilon),'receiver gap '+f.id);
    }
    const local=new Map();
    for(let i=0;i<f.curtain.length;i+=3){
      const [x,z,y]=f.curtain.slice(i,i+3),point=[x,y,z],k=key(point),uv=f.uv.slice(i/3*2,i/3*2+2);
      assert.deepEqual(body.points.slice(i,i+3),point);
      if(f===fall||f===window){
        const prior=rail.get(k);
        if(prior){
          assert.ok(Math.hypot(...uv.map((v,j)=>v-prior.uv[j]))<epsilon,'sheet seam '+k);
          if(f!==prior.f)matches++;
        }else rail.set(k,{uv,f});
        const u=uv[0].toFixed(6);
        if(!local.has(u))local.set(u,[]);
        local.get(u).push({x,y,z});
      }
    }
    if(f===fall)for(const list of local.values()){
      const top=list.sort((a,b)=>b.z-a.z)[0];
      if(Math.abs(top.z-15)>epsilon)continue;
      for(const v of list)protrusion=Math.max(protrusion,Math.hypot(v.x-top.x,v.y-top.y));
    }
  }
  assert.ok(protrusion>.1&&protrusion<=.32+epsilon&&matches>=4);
  const {waterRibbon:r,waterCurrent:c}=p.surfaceEffects;
  const speed=[[],[],[]],vertices=new Map(),flow=new Map(),seed=streamSeed(fall.id);
  for(let i=0;i<r.length;i+=3){
    const [u,v,s]=r.slice(i,i+3);
    if(s!==seed)continue;
    const [x,z,y]=p.surfaces.water.slice(i,i+3);
    if(!v){
      const k=key([x,y,z]);
      vertices.set(k,u);
      flow.set(k,p.surfaceFields.water.slice(i/3*4+1,i/3*4+3));
      assert.ok(Math.abs(rail.get(k).uv[0]-u)<epsilon);
    }
    speed[v===0?0:v> -2?1:2].push(c[i/3*2]);
  }
  // Reconstruct complete stations from both parts of the emitted curtain.
  const sections=[];let free=0;
  for(const [k,u] of vertices){
    const points=[...rail].filter(([,v])=>Math.abs(v.uv[0]-u)<epsilon)
      .sort((a,b)=>a[1].uv[1]-b[1].uv[1]).map(([key])=>key.split(',').map(v=>v/1e6));
    const [x,y,z]=points[0],[ex,ey,ez]=points.at(-1),r=Math.hypot(ex-x,ey-y);
    assert.equal(key([x,y,z]),k);
    assert.ok(r<=.32+epsilon&&ez===0);
    const [dx,dy]=flow.get(k);
    if(r>epsilon)assert.ok((ex-x)*dx+(ey-y)*dy>0);
    if(r>epsilon)free++;else assert.ok(points.every(p=>p[0]===x&&p[1]===y));
    let prior=0;
    for(const [a,b,c] of points){
      const d=r?((a-x)*(ex-x)+(b-y)*(ey-y))/r:0;
      assert.ok(Math.abs((a-x)*(ey-y)-(b-y)*(ex-x))<epsilon);
      assert.ok(d>=prior-2*epsilon&&d<=r+2*epsilon);
      if(z-c>=.85-epsilon)assert.ok(Math.abs(d-r)<2*epsilon);
      prior=d;
    }
    sections.push({u,points});
  }
  assert.ok(sections.length>=10&&free>=8);
  if(process.argv.includes('--sections'))console.log(JSON.stringify({sections}));
  const means=speed.map(a=>a.reduce((s,v)=>s+v,0)/a.length);
  console.log({protrusion,matches,lipVertices:vertices.size,speed:means,delays});
  assert.ok(means[0]>means[1]&&means[1]>means[2]&&means[2]>0);
  for(const row of p.hydrology.outlets.filter(o=>o.id===fallId||o.upperZ===26)){
    for(const chain of featureChains(row.segments).chains){
      const [x,y]=chain[0],local=t=>near(t,x,y,7);
      const gaps=seam(chain,row.upperZ,ground.filter(local),wall.filter(local),water.filter(local),curtain.filter(local));
      const solid=junctions([...ground,...wall].filter(local)),liquid=junctions([...water,...curtain].filter(local));
      console.log(row.id,lip(chain),{gaps,solid,liquid});
      assert.equal(lip(chain).rightAngles,0);
      assert.ok(Math.max(...gaps)<epsilon);
      assert.equal(solid+liquid,0);
    }
  }
}
function verifyPaint(stage,read,folder){
  const source=JSON.parse(read(folder+'final.hmap.json')),catalog=JSON.parse(read('terrain/doodads.json'));
  const cache={},materials=source.terrain.materials;
  const cell=materials.findIndex((v,i)=>!source.terrain.voidMask[i]&&['grass','dirt','rock'].includes(v));
  assert.ok(cell>=0);
  const old=materials[cell],paint=old==='dirt'?'grass':'dirt';
  const evaluate=cache=>hash(buildCtePacket(source,catalog,{draft:true,cache}));
  const before=evaluate(cache);
  materials[cell]=paint;
  const after=evaluate(cache);
  assert.notEqual(before,after);
  assert.equal(after,evaluate(),stage+' uncached paint');
  materials[cell]=old;
  assert.equal(evaluate(cache),before,stage+' undo');
  materials[cell]=paint;
  assert.equal(evaluate(cache),after,stage+' redo');
  console.log(stage,'paint',cell,after);
}
const selected=process.argv.slice(2).filter(x=>/^\d\d$/.test(x));
const chapters=Array.from({length:10},(_,i)=>String(i+1).padStart(2,'0'));
for(const stage of selected.length?selected:chapters){
  const a=packet(stage,'grid'),p=packet(stage,'v4');
  assert.ok(p.cte.adaptiveVersion);
  if(compareA4){
    const previous=packet(stage,'v3');
    assert.equal(previous.cte.adaptiveVersion,3);
    assert.equal(p.cte.adaptiveVersion,4);
    for(const select of [p=>p.falls,p=>p.surfaces.water,p=>p.surfaceFields.water,
      p=>p.collision.surfaces.filter(s=>s.kind==='water')]){
      assert.equal(hash(select(p)??null),hash(select(previous)??null),stage+' A3 water '+select);
    }
  }
  {
    const read=path=>readFileSync(new URL('../editable/'+path,import.meta.url),'utf8');
    const folder='cte/act1-'+stage+'/';
    if(process.argv.includes('--paint'))verifyPaint(stage,read,folder);
    const f5=await loadCteEditorField(JSON.parse(read('terrain/doodads.json')),read(folder+'final.hmap.json'),
      async()=>JSON.parse(read(folder+'campaign.json')));
    assert.equal(f5.elevationRevision,p.elevationRevision);
    for(const key of ['cte','surfaces','collision','surfaceFields','surfaceEffects','falls','hydrology','placements'].filter(k=>p[k]!==undefined||f5[k]!==undefined))
      assert.equal(hash(f5[key]),hash(p[key]),stage+' F5 '+key);
    console.log(stage,'F5',f5.elevationRevision);
  }
  assert.deepEqual(p.placements.map(row=>[row.id,row.surfaceId]),a.placements.map(row=>[row.id,row.surfaceId]));
  assert.deepEqual(p.campaign.manifest,a.campaign.manifest);
  assert.deepEqual(p.campaign.rest,a.campaign.rest);
  assert.deepEqual(p.cte.voidMask,a.cte.voidMask);
  assert.deepEqual(p.hydrology?.diagnostics,a.hydrology?.diagnostics);
  assert.deepEqual(p.cte.links,a.cte.links);
  const saved=data=>({tvCteCampaign:campaign.entry(+stage).campaign,honroStage:+stage,tvCteMapId:data.cte.mapId,
    tvElevationRevision:data.elevationRevision,tvCteBindingRevision:data.campaign.bindingRevision});
  assert.ok(matchesCteCampaignPacket(saved(p),p)&&!matchesCteCampaignPacket(saved(a),p));
  for(const [k,positions] of Object.entries(p.surfaces))assert.equal(p.surfaceFields[k].length,positions.length/3*4);
  for(const s of p.collision.surfaces)assert.equal(new Set(s.triangleIds).size,s.points.length/9);
  if(stage==='05')cataract(p);
  if(stage==='06')console.log('openings',openings(p,p.collision));
  console.log(stage,p.elevationRevision,hash(p));
}
