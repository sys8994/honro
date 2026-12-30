import {pilotEvent} from "./fixtures/cte-a2-events.mjs";
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {campaign,cteCampaignPacketPath,cteCampaignStages,matchesCteCampaignPacket} from '../src/cte/campaign-pilot.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {cteRuntimeMap,serializeCteMap} from '../src/cte/map.mjs';
import {compileRestMetadata,departureLength,placeMapRest,sampleDeparture} from '../src/rest-layout.mjs';
import {createWorldCombat,integrateWorld} from '../src/world3d-combat.mjs';
import {inverseBallistics} from '../src/inverse-ballistics.mjs';

// REBIRTH MAP M1: the pass is a field of its own, west and north of zero.
const PLAY=[-36,-51,49,45.5],START=[31,38.5];
const packet=stage=>readFile(new URL('../'+cteCampaignPacketPath(stage),import.meta.url))
  .then(bytes=>JSON.parse(gunzipSync(bytes)));

test('the published practice stairs cover their cut with terrain on both shoulders',async()=>{
  const bytes=await readFile(new URL('../data/cte-lab-world3d.json.gz',import.meta.url));
  const data=JSON.parse(gunzipSync(bytes));
  const {movement,collision}=createWorldCombat(cteRuntimeMap(data),data);
  const stair=data.cte.links.find(link=>link.id==='west-stairs');
  assert.deepEqual(stair.endZ,[0,1.05]);
  for(const y of [11.8,13,15.4]){
    for(const x of [5.35,9.05])assert.equal(collision.support(x,y)?.kind,'ground');
    assert.equal(collision.support(7.2,y)?.surfaceId,'west-stairs');
  }
  for(const x of [5.65,8.75]){
    const side=collision.sweep({x,y:13,z:.20},{x:7.2,y:13,z:.20});
    assert.equal(side?.id,'west-stairs');
    assert.equal(side.landable,false);
  }
  const low=movement.surfaceAt(7.2,16.35),high=movement.surfaceAt(7.2,10.85);
  assert(movement.walk(low,high,.26).complete);
  assert(movement.walk(high,low,.26).complete);
});

test('the ordinary campaign ships all ten fields with a rest at each chapter boundary',async()=>{
  for(const stage of cteCampaignStages){
    const data=await packet(stage),map=cteCampaignMap(data,data.campaign.manifest);
    const world=createWorldCombat(map,data);
    if([5,6].includes(stage))pilotEvent(map,world);
    assert.equal(map.meta.stage,stage);
    assert.equal(map.meta.cteCampaign,true);
    const {movement}=world, at=data.campaign.manifest.anchors.start, start=movement.surfaceAt(...(at.xy??at));
    assert([[2,0],[-2,0],[0,2],[0,-2]].some(([dx,dy])=>
      movement.walk(start,{x:start.x+dx,y:start.y+dy},.26).complete),stage+' initial walking');
    const [x0,y0]=data.cte.grid.origin,units=map.campaignPlacement.unitsPerMeter;
    const convoy=map.convoy.map(({x,y,surfaceId})=>movement.surfaceAt(x/units+x0,y/units+y0,Infinity,surfaceId));
    for(let leg=1;leg<convoy.length;leg++){
      const [a,b]=convoy.slice(leg-1,leg+1);
      assert(movement.route(a,b,.50).points.length,stage+' convoy leg '+leg);
    }
    if(stage===7){
      const crossings=map.crossingMarkers;
      for(const leg of [0,1]){
        const forward=crossings['site-stairs-'+leg],reverse=crossings['site-down-'+leg];
        assert.deepEqual(forward,reverse.toReversed());
        const [a,b]=forward.map(({x,y})=>movement.surfaceAt(x/units+x0,y/units+y0));
        assert(movement.route(a,b,.26).points.length);
      }
      assert.notDeepEqual(crossings['site-stairs-0'],crossings['site-stairs-1']);
    }
    const cast=['archer',...(stage>=3?['mage']:[]),...(stage>=6?['knight']:[])];
    const rest=placeMapRest(data,world,cast);
    assert.equal(rest.rest.stage,stage);
    assert.equal(rest.rest.departureMode,stage===1?'authored-cinematic':'direct');
    assert.equal(rest.rest.type,stage===10?'preparation':'rest');
    for(const id of ['journal',stage===10?'supplies':'campfire','departure'])
      assert(!world.movement.withinPlay(rest[id],.22),stage+' '+id+' stays outside combat');
    if([1,2,10,19,25,26,27,28].includes(stage))assert.equal(rest.practice,null);
    else assert(!world.movement.withinPlay(rest.practice,.22),stage+' practice stays outside combat');
    if(stage===1){
      assert(rest.innkeeper&&rest.rest.lamps.length>=2&&rest.rest.lamps.length<=3);
      assert(rest.tavernSeat&&Math.hypot(rest.tavernSeat.x-rest.route[0].x,rest.tavernSeat.y-rest.route[0].y)<2,
        'the daybed has a seated foot socket within a step of the authored ascent');
      const length=departureLength(rest.route),first=rest.route[0];
      assert(length>=62&&length<=74,'REBIRTH MAP M1 walk '+length);
      assert(rest.route.at(-1).z-first.z>=2.5);
      const cues=rest.rest.departure,edge=sampleDeparture(rest.route,cues.knotStop,rest.floor);
      assert.equal(cues.version,4);
      assert(cues.knotStop<cues.boundary&&cues.boundary<cues.presence&&cues.presence<cues.silhouette);
      assert(sampleDeparture(rest.route,cues.silhouette,rest.floor).z-edge.z>1,'II climbs into the hillside');
      assert(cues.targets.knot?.id&&cues.targets.lantern?.id);
      // What walks ahead of 설오 is a beast of the opening field, and it ends at its own place.
      const deer=data.campaign.manifest.actorSites[cues.deer.actor];
      assert.equal(deer.role,'E1');
      assert.deepEqual([cues.deer.route.at(-1).x,cues.deer.route.at(-1).y],deer.site);
      assert.deepEqual(data.cte.playBounds,PLAY);
      assert(data.bounds[3]>62.4);
      assert(data.placements.filter(p=>p.asset.startsWith('soul-knot-')&&p.mount).length>=2);
      const {x,y,z}=rest.route.at(-1);
      assert.deepEqual({x,y},{x:START[0],y:START[1]});
      assert(Math.abs(z-start.z)<1e-6);
      assert(Math.abs(z-movement.surfaceAt(x,y,Infinity,'ground').z)<1e-6);
    }
  }
});

test('a route is authoring data and only explicit chapter 01 V4 can stage departure',async()=>{
  const data=await packet(2),manifest=structuredClone(data.campaign.manifest);
  const source=JSON.parse(await readFile(new URL('../editable/cte/act1-02/campaign.json',import.meta.url)));
  manifest.rest=source.rest;
  const {locations}=JSON.parse(await readFile(new URL('../editable/cte/act1-02/final.hmap.json',import.meta.url)));
  const compile=()=>compileRestMetadata(2,locations,manifest,data.placements);
  assert.equal(compile().departureMode,'direct');
  assert.deepEqual(compile().route,source.rest.departure.route);
  manifest.rest.departureMode='authored-cinematic';
  manifest.rest.departure.version=4;
  assert.throws(compile,/Unapproved rest departure mode/);
});

test('V4 recompiles edited Locations and reports unavailable scenery and blocked routes',async()=>{
  const data=await packet(1);
  const source=JSON.parse(await readFile(new URL('../editable/cte/act1-01/final.hmap.json',import.meta.url),'utf8'));
  const manifest=JSON.parse(await readFile(new URL('../editable/cte/act1-01/campaign.json',import.meta.url),'utf8'));
  const world=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
  const read=()=>placeMapRest(data,world,['archer']).rest.departure;
  const baseline=read();
  const listening=source.locations.find(row=>row.id===manifest.rest.departure.cues.presence);
  listening.rect.x+=.42;
  const edited=JSON.parse(serializeCteMap(source));
  const compile=(locations=edited.locations,placements=data.placements)=>
    compileRestMetadata(1,locations,manifest,placements);
  data.campaign.rest=compile();
  assert.notEqual(read().presence,baseline.presence);
  assert.deepEqual(read().targets.lantern,baseline.targets.lantern);
  assert.throws(()=>compile(edited.locations.filter(row=>row.id!==listening.id)),/missing Location.*presence/);
  assert.throws(()=>compile(edited.locations,data.placements.filter(row=>row.id!==baseline.targets.lantern.id)),
    /missing lantern scenery/);
  edited.locations.find(row=>row.id===listening.id).rect.y+=4;
  data.campaign.rest=compile();
  assert.throws(read,/v4-event-presence must cross one contiguous route segment/);
  data.campaign.rest.route[3]=[-19.38,59.34];
  assert.throws(read,/Rest route blocked/);
});

test('all chapters require their exact live terrain and deployment revisions',async()=>{
  for(const id of cteCampaignStages){
    const data=await packet(id);
    const b={honroStage:id,tvCteCampaign:campaign.entry(id).campaign,tvCteMapId:data.cte.mapId,
      tvElevationRevision:data.elevationRevision,tvCteBindingRevision:data.campaign.bindingRevision};
    assert(matchesCteCampaignPacket(b,data));
    for(const k of Object.keys(b))assert(!matchesCteCampaignPacket({...b,[k]:'stale'},data),id+' '+k);
  }
});

test('09 and 10 are one mountain: only the brook that has stopped in 09 runs again in 10',async()=>{
  const [a,b]=await Promise.all([packet(9),packet(10)]);
  const [A,B]=await Promise.all(['09','10'].map(id=>readFile(new URL(`../editable/cte/act1-${id}/final.hmap.json`,import.meta.url),'utf8').then(JSON.parse)));
  assert.deepEqual(a.cte.grid,b.cte.grid);
  assert.deepEqual(a.cte.voidMask,b.cte.voidMask);
  // The rock is the same rock; in 09 the bared bed of the brook lies on top of it.
  assert(B.terrainBodies.every((body,i)=>JSON.stringify(body)===JSON.stringify(A.terrainBodies[i])),'same rock');
  const {cell,width,origin}=A.grid,brook=B.water.filter(w=>w.id.startsWith('under-')).flatMap(w=>w.cells);
  A.terrain.heights.forEach((h,i)=>{
    if(Math.abs(h-B.terrain.heights[i])<=.12)return; // the mere's own sill settles by a hand's breadth
    const x=i%(width+1),y=Math.floor(i/(width+1));
    assert(brook.some(([u,v])=>Math.hypot(u-x,v-y)<7),`the ground moved outside the brook at ${origin[0]+x*cell},${origin[1]+y*cell}`);
  });
  const level=map=>Object.fromEntries(map.water.filter(w=>!w.id.startsWith('under-')).map(w=>[w.id,w.level]));
  assert.deepEqual(level(A),level(B),'still water stands at the same height');
  assert(A.water.filter(w=>w.id.startsWith('under-')).length<B.water.filter(w=>w.id.startsWith('under-')).length);
  // What stands on it stays: trees, walls, houses. Candles are lit and grass grows as the night asks.
  const fixed=p=>new Set(p.placements.filter(d=>d.kind==='doodad'&&!/^trap-|log-pile|candle|grass|fern|rock_large/.test(d.asset)).map(d=>[d.asset,d.x,d.y].join()));
  const [f,g]=[fixed(a),fixed(b)];
  assert.deepEqual([...f].filter(k=>!g.has(k)),[]);assert.deepEqual([...g].filter(k=>!f.has(k)),[]);
  assert.notDeepEqual(a.cte.playBounds,b.cte.playBounds);
  const [x,y]=a.campaign.rest.center,[left,top,right,bottom]=b.cte.playBounds;
  assert(x<left||x>right||y<top||y>bottom);
});

test('a normal-footprint path reaches the CTE firing point and the open water slot admits a basic arrow',async()=>{
  const data=await packet(5),{manifest}=data.campaign;
  const world=createWorldCombat(cteCampaignMap(data,manifest),data);
  const {movement,collision,waterfall}=world;
  const start=movement.surfaceAt(...manifest.anchors.start),shore=movement.surfaceAt(...manifest.anchors.shoreShot);
  assert(movement.route(start,shore,.26).points.length,'reachable firing shore');
  const goal={...waterfall.target,z:waterfall.target.z+1};
  const dx=goal.x-shore.x,dy=goal.y-shore.y,run=Math.hypot(dx,dy);
  const origin={x:shore.x+dx/run*.55,y:shore.y+dy/run*.55,z:shore.z+1.26};
  const displacement={x:goal.x-origin.x,y:goal.y-origin.y,z:goal.z-origin.z};
  const pitch=28*Math.PI/180,acceleration={x:0,y:0,z:-9.81};
  const [flight]=inverseBallistics(displacement,acceleration,.034,pitch,6.2,26,9).solutions;
  assert(flight,'the trajectory uses the normal basic-arrow speed range');
  const v={x:flight.speed*Math.cos(pitch)*Math.cos(flight.heading),
    y:flight.speed*Math.cos(pitch)*Math.sin(flight.heading),z:flight.speed*Math.sin(pitch)};
  let from=origin,closed;
  for(let step=1;step<=Math.ceil(flight.time*30);step++){
    const next=integrateWorld(origin,v,acceleration,.034,Math.min(step/30,flight.time));
    closed??=collision.sweep(from,next,.032);
    assert.equal(collision.sweep(from,next,.032,face=>face.id!=='waterfall-window'),undefined,'the open arc avoids the rock and remaining curtain');
    from=next;
  }
  assert.equal(closed?.id,'waterfall-window');
});
