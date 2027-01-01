import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createMap} from '../editor/terrain-edit.mjs';
import {prepareMap3,projectBattle} from '../src/campaign-field.mjs';
import {installChapterMotion} from '../src/chapter-motion.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {center,terrainSpace} from '../src/terrain.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';

const read=path=>readFile(new URL(path,import.meta.url),'utf8').then(JSON.parse);
const manifest=stage=>read(`../editable/cte/act1-0${stage}/campaign.json`);

function fixture(stage,mapId){
  const source=createMap({id:mapId,width:90,height:110,cellMeters:1});
  source.campaign={stage};
  for(let y=0;y<=110;y++)for(let x=0;x<=90;x++)
    source.terrain.heights[y*91+x]=2+x*.06;
  return buildCtePacket(source);
}

test('campaign manifests preserve the approved CTE roster, actor bindings and wave IDs',async()=>{
  for(const stage of [1,2]){
    const target=await manifest(stage);
    const {stages}=await read('../../tests/fixtures/cte-campaign-identities.json');
    const old=stages[stage];
    assert.deepEqual(Object.keys(target.placements),old.placements);
    // Stable contribution IDs survive the GROWTH cuts, including sparse wave indices.
    const removed=stage===1?['cart-wave/2','cart-wave/3','ridge/1','ridge/2','ridge/3']:
      ['foe-0-cluster','foe-4-cluster','road-pressure/1','last-flight/0','last-flight/1'];
    for(const table of ['actorSites','spawnSites']){
      assert.deepEqual(Object.keys(old[table]).filter(id=>!(id in target[table])).sort(),
        removed.filter(id=>id in old[table]).sort());
      const added=Object.keys(target[table]).filter(id=>!Object.hasOwn(old[table],id));
      if(table==='spawnSites')assert.deepEqual(added,[]);
      else assert(added.every(id=>id.startsWith('eco-')&&/^E\d+$/.test(target[table][id].role)));
      for(const id of Object.keys(old[table]).filter(id=>!removed.includes(id))){
        assert.equal(target[table][id].kind,old[table][id].kind,id);
        assert.equal(target[table][id].role,old[table][id].role,id);
      }
    }
  }
});

test('pilot binds exact support and real ordered waypoint indices for native convoy events',async()=>{
  const authored=await manifest(2),packet=fixture(2,authored.mapId);
  const map=cteCampaignMap(packet,authored);
  const world=createWorldCombat(map,packet),space=terrainSpace(map,world);
  assert.equal(map.meta.map3,undefined);
  assert.equal(map.meta.cteCampaign,true);
  const start=space.point('start');
  assert.equal(start.surfaceId,'ground');
  assert.ok(Math.abs(space.surface(start).z-start.z)<1e-7);
  assert.deepEqual(map.convoy[0],space.point('procession'));
  assert.deepEqual(map.convoy.at(-1),space.point('exit'));

  const prior=structuredClone(authored);
  const road=prior.convoy.indexOf('road-pressure'),sniper=prior.convoy.indexOf('sniper-seen');
  [prior.convoy[road],prior.convoy[sniper]]=[prior.convoy[sniper],prior.convoy[road]];
  assert.throws(()=>cteCampaignMap(packet,prior),/경유점과 순서/);
  const wrong=structuredClone(authored);
  wrong.anchors.start={xy:authored.anchors.start.xy??authored.anchors.start,surfaceId:'missing'};
  assert.throws(()=>cteCampaignMap(packet,wrong),/CTE의 유효한 지지면/);

  const archetypes=Object.fromEntries(['hound','stag','boar','ghost','crow','bat'].map(kind=>
    [kind,{flying:kind==='crow'||kind==='bat'}]));
  globalThis.HonroWorld={archetypes,createEnemy:(b,{kind,level,x,y})=>{
    assert.ok(Number.isInteger(level),'every placed monster carries its authored level');
    return {x,y,r:24,h:48,hp:10,maxHp:10,side:1,honroType:kind,level};
  }};
  globalThis.HONRO_CORE={makePhysics:spec=>spec,flightClear:()=>true};
  const unit=(id,side)=>({id,side,x:520,y:400,r:20,h:56,hp:50});
  const b={honroStage:2,tvCteCampaign:'cte2-pilot',honroMapAnchors:{start:{x:520,y:300},exit:{x:4800,y:460}},
    honroMarkers:[{id:'marker-0',x:420,y:400}],honroMap:{flightRegion:{}},sceneVersion:0,
    units:[unit('p-archer',0),unit('objective',2),...['ally-bokman','ally-baeksan','npc-damheo','npc-yeonsil'].map(id=>unit(id,2))],
    honroEvents:[{id:'procession-seen',when:{progress:420}},
      ...['road-pressure','sniper-seen','right-cliff','last-flight'].map(id=>({id,when:{progress:850}}))]};
  prepareMap3(b,space,{id:2});
  projectBattle(b,space);
  assert.equal(b.units.filter(u=>u.side===1).length,10);
  const carrier=b.units.find(u=>u.id==='objective');
  assert.ok(Math.hypot(center(carrier).x-map.convoy[0].x,center(carrier).y-map.convoy[0].y)<1e-7);
  assert.equal(carrier.tvCteSupport.surfaceId,'ground');
  assert.deepEqual(b.honroMap.flightRegion,map.campaignPlacement.flightRegion);
  assert.equal(b.honroEvents[0].when.region.tvCteSite,true);
  for(const event of b.honroEvents.slice(1)){
    if(authored.eventRounds?.[event.id]){assert.equal(event.when.round,authored.eventRounds[event.id]);continue;}
    assert.equal(event.when.any[0].progress,map.convoy.findIndex(p=>
      p.x===space.point(event.id).x&&p.y===space.point(event.id).y));
  }
  const crow=b.units.find(u=>u.id==='foe-1');
  assert.equal(crow.honroType,'crow');
  assert.equal(crow.tvCteAirZ,space.point('archerPerch').z+1.8);
  assert.equal(b.honroEvents[1].action.actions.length,1);
  assert.equal(b.honroEvents[1].action.actions[0].tvSurface.surfaceId,'ground');
  assert.equal(b.honroEvents[2].action.actions[1].kind,'bat');

  const product={space:{...space,move(){assert.fail('Pilot procession must use CTE walking');}}};
  installChapterMotion(product);
  const engine={b,walkOrigin:u=>u.tvCteSupport??center(u),face(){}};
  for(let n=0;n<200&&carrier.tvConvoyStep!==2;n++)product.escortAdvance(engine,carrier,64);
  assert.equal(carrier.tvConvoyStep,2);
  assert.deepEqual(center(carrier),{x:carrier.tvCteSupport.x,y:carrier.tvCteSupport.y});
  assert.ok(Math.abs(space.surface(carrier.tvCteSupport).z-carrier.tvCteSupport.z)<1e-7);
});

test('CTE procession civilians keep to the bier when their turn targets a foe across the river',()=>{
  const product={space:{free(){assert.fail('A civilian beside the bier needs no movement route');}}};
  installChapterMotion(product);
  const ally={x:1100,y:1050,h:100,hp:50,moveLeft:700,honroCivilian:true};
  const bier={x:1200,y:1050,h:100,hp:1700};
  const foe={x:7000,y:1050,h:100,hp:100};
  const b={tvCteCampaign:'cte2-pilot',honroStage:2};
  const engine={b,unit:id=>id==='objective'?bier:foe,heroesAlive:()=>[]};
  const order={targetId:'opposite-bank'};
  assert.equal(product.allyWalk(engine,ally,order,1/30),true);

  let approach;
  product.space.free=point=>{approach=point;return null;};
  product.allyWalk(engine,{...ally,honroCivilian:false},order,1/30);
  assert.deepEqual(approach,{x:6310,y:1000});
  delete b.tvCteCampaign;
  approach=null;
  product.allyWalk(engine,ally,order,1/30);
  assert.deepEqual(approach,{x:6310,y:1000});
});

test('assignment overrides are checked for both authored and wave actors',async()=>{
  const m=await manifest(2),packet=fixture(2,m.mapId);
  m.behaviors={'foe-0':{mission:'defend',radius:8,anchor:'start'},'road-pressure/0':{mission:'escort',target:'objective'}};
  assert.deepEqual(cteCampaignMap(packet,m).behaviors,m.behaviors);
  m.behaviors['road-pressure/0'].target='missing';
  assert.throws(()=>cteCampaignMap(packet,m),/target/);
});
