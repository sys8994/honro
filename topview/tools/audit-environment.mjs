// Run after npm run build. Optional Git ref supplies the comparison HMAPs.
import {createSceneryField,sceneryRows} from '../src/hpx-scenery.mjs';
import assert from 'node:assert/strict';
import timeline from '../../shared/data/timeline.json' with {type:'json'};
import {environmentSiteStatus,fixtureAssets,lightingStatus,nightHours} from '../editor/environment-layout.mjs';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {cteCampaignStages,cteCampaignPacketPath} from '../src/cte/campaign-pilot.mjs';
import {BRIDGES,FENCES} from '../src/cte/boundaries.mjs';
import {boundaryMesh} from '../src/world3d-boundaries.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';

const cwd=fileURLToPath(new URL('../../',import.meta.url)),ref=process.argv[2];
const load=(file,previous=false)=>previous?execFileSync('git',['show',ref+':'+file],{cwd,maxBuffer:32e6}):readFileSync(cwd+file);
const count=rows=>Object.fromEntries(Object.keys(rows).map(id=>[id,0]));
const usedBridges=count(BRIDGES),usedFences=count(FENCES);
const living=rows=>rows.filter(r=>/^(firewood-stack|cargo_(crate|sack|basket)|stone_lantern|jangseung-.+|seonang-cairn|ritual_rope)$/.test(r.asset));
const manifest=JSON.parse(load('topview/generated/native.json'));
let shared,bytes=0,before=0,torches=0,rooms=0;
function totals(rows){
  const homes=rows.filter(p=>['hut','shed'].includes(p.asset));
  const goods=rows.filter(p=>/^(firewood-stack|cargo_(crate|sack|basket))$/.test(p.asset));
  const dark=homes.filter(h=>!goods.some(g=>Math.hypot(g.x-h.x,g.y-h.y)<=6));
  return [homes.length,goods.length,dark.length,rows.filter(p=>fixtureAssets.has(p.asset)).length].join('/');
}
const assets=rows=>rows.filter(e=>e.kind==='doodad').map(({id,asset,interior})=>[id,asset,!!interior]).sort();
const response={},damage={};
for(const stage of cteCampaignStages){
  const source='topview/editable/cte/act1-'+String(stage).padStart(2,'0')+'/final.hmap.json';
  const file='topview/'+cteCampaignPacketPath(stage),buffer=load(file);
  const p=JSON.parse(gunzipSync(buffer)),map=JSON.parse(load(source)),old=ref&&JSON.parse(load(source,true));
  const rev=manifest.campaignRevisions[stage];
  assert.equal(rev.elevationRevision,p.elevationRevision);
  assert.equal(rev.bindingRevision,p.campaign.bindingRevision);
  assert.deepEqual(map.entities.map(e=>e.id).sort(),p.placements.map(e=>e.id).sort());
  assert.deepEqual(assets(map.entities),assets(p.placements),stage+' · 소품과 출입');
  const cabins=p.placements.filter(e=>e.interior);
  rooms+=cabins.length;
  assert.deepEqual(cabins.map(e=>e.id),stage===7?['stage-7-prop-6']:[]);
  torches+=p.placements.filter(e=>e.asset==='pine-torch').length;
  if(old){
    if(stage===7)old.entities.find(r=>r.id==='stage-7-prop-6').interior=true;
    for(const key of ['grid','terrain','terrainBodies','water','locations','playBounds','campaign'])
      assert.deepEqual(map[key],old[key],stage+' · '+key);
    const original=new Set(old.entities.map(r=>r.id));
    assert.deepEqual(map.entities.filter(r=>original.has(r.id)),old.entities,stage+' · 원래 배치');
    assert.deepEqual(map.entities.filter(r=>r.kind==='unit'),old.entities.filter(r=>r.kind==='unit'));
    assert.deepEqual(map.structures.map(({id,start,end,width})=>[id,start,end,width]),
      old.structures.map(({id,start,end,width})=>[id,start,end,width]));
  }
  if(stage===9)shared=[p.cte.fences,p.placements.filter(r=>r.kind==='doodad')];
  if(stage===10)assert.deepEqual([p.cte.fences,p.placements.filter(r=>r.kind==='doodad')],shared);
  const bridges=p.cte.links.filter(l=>l.kind==='bridge'),fences=p.cte.fences??[],lengths=count(FENCES);
  assert.deepEqual(fences.map(r=>[r.id,r.style]),(map.fences??[]).map(r=>[r.id,r.style]));
  assert.deepEqual(bridges.map(r=>[r.id,r.style]),map.structures.filter(r=>r.kind==='bridge').map(r=>[r.id,r.style]));
  assert.deepEqual(living(p.placements).map(r=>r.asset).sort(),living(map.entities).map(r=>r.asset).sort());
  const solids=new Set(p.collision.surfaces.filter(f=>f.kind==='prop').map(f=>f.id));
  for(const path of fences){
    usedFences[path.style]++;
    for(const {id,a,b} of path.segments){
      assert.ok(solids.has(id),id);
      lengths[path.style]+=Math.hypot(a[0]-b[0],a[1]-b[1]);
    }
  }
  if(bridges.length){
    const c=buildWorldCollision(p),m=createCteMovement(p,c);
    const field=createSceneryField(p,{collision:c,movement:m});
    for(const link of bridges){
      assert.ok(Object.hasOwn(usedBridges,link.style),link.id);
      usedBridges[link.style]++;
      assert.ok(link.members.length);
      const deck=field.lookup(link.id),hits=[];
      assert.equal(deck.limit,Infinity);
      const btl={units:[]};
      field.burst({b:btl,unit:()=>null,emit:(_,ev)=>hits.push(...ev.hits)},
        {skill:'M13'}, {x:deck.x,y:deck.y,z:deck.z+.12},.56);
      assert.ok(hits.some(h=>h.id===link.id&&h.family===link.style&&!h.destroy));
      assert.ok(!field.broken.has(link.id));
      const a=m.surfaceAt(...link.start),b=m.surfaceAt(...link.end);
      assert.ok(m.walk(a,b,.21).complete&&m.walk(b,a,.21).complete,link.id);
    }
  }
  const mesh=boundaryMesh(p.cte),triangles=(mesh?.geometry.attributes.position.count??0)/3;
  mesh?.material.dispose();mesh?.geometry.dispose();
  bytes+=buffer.length;
  if(ref)before+=load(file,true).length;
  const rows=sceneryRows(p),canBreak=rows.filter(r=>Number.isFinite(r.limit));
  for(const r of rows)response[r.family]=(response[r.family]??0)+1;
  for(const r of canBreak){
    damage[r.family]=(damage[r.family]??0)+1;
    assert.ok(solids.has(r.id),r.id);
    assert.ok(!r.id.startsWith('rest-')&&!r.id.startsWith('grove-vow-'));
  }
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  const idsInUse=new Set(rows.map(r=>r.id));
  const unmapped=p.placements.filter(q=>q.kind==='doodad'&&!idsInUse.has(q.id));
  if(unmapped.length)console.warn(stage,'response missing',...new Set(unmapped.map(q=>q.asset)));
  const sites=environmentSiteStatus(map);
  const ids=state=>sites.filter(s=>s.state.startsWith(state)).map(s=>s.id).join(',')||'–';
  const missing=nightHours(timeline.stages[stage])?lightingStatus(map).filter(r=>r.state==='pending'||r.state.startsWith('failed:')):[];
  console.log(stage,'houses/goods/bare/fixtures='+(old?totals(old.entities)+'→':'')+totals(p.placements),
    'check-light='+ (missing.map(r=>r.id+'('+r.state+')').join(',')||'–'),'responses='+rows.length,'damage='+canBreak.length,'styles='+new Set(bridges.map(l=>l.style)).size,'failed='+ids('failed:'),'pending='+ids('pending'),
    'legacy='+sites.filter(s=>s.state==='legacy').length,bridges.map(l=>l.id+'='+l.style).join(' ')||'–',
    Object.entries(lengths).filter(([,m])=>m).map(([k,m])=>k+'='+m.toFixed(1)+'m').join(' ')||'–',
    (old?living(old.entities).length+'→':'')+living(p.placements).length,triangles+'△',buffer.length+'B');
}
assert.ok(Object.values(usedBridges).every(n=>n>0)&&Object.values(usedFences).every(n=>n>0));
assert.ok(torches&&rooms===1,'출고 횃불 또는 민가 누락');
console.log(JSON.stringify({torches,rooms,usedBridges,usedFences,response,damage,bytes,before}));
