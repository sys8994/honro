import {pilotEvent} from "./fixtures/cte-a2-events.mjs";
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {CTE_CAMPAIGN,cteCampaignPacketPath,cteCampaignStages,matchesCteCampaignPacket} from '../src/cte/campaign-pilot.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {cteRuntimeMap,serializeCteMap} from '../src/cte/map.mjs';
import {compileRestMetadata,departureFrameStep,departureLength,departurePace,departureWords,placeMapRest,sampleDeparture,tavernV4PreparationSeconds} from '../src/rest-layout.mjs';
import {createWorldCombat,integrateWorld} from '../src/world3d-combat.mjs';
import {frameTavernPortrait,tavernGlimpsePosition,tavernV4Beats} from '../src/tavern-v4-route.mjs';
import {THREE} from '../characters/world-api.mjs';
import {inverseBallistics} from '../src/inverse-ballistics.mjs';

const pilots=process.env.CTE_A2_PILOTS==='1'?[2,4,5,6]:null;
const packet=stage=>readFile(new URL((pilots?.includes(stage)?'../../_local/cte-a2/':'../')+cteCampaignPacketPath(stage),import.meta.url))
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

test(pilots?'A2 pilot campaign, escort and rest':'the ordinary campaign ships all ten fields with a rest at each chapter boundary',async()=>{
  for(const stage of pilots??cteCampaignStages){
    const data=await packet(stage),map=cteCampaignMap(data,data.campaign.manifest);
    const world=createWorldCombat(map,data);
    if(pilots&&[5,6].includes(stage))pilotEvent(map,world);
    assert.equal(map.meta.stage,stage);
    assert.equal(map.meta.cteCampaign,true);
    const {movement}=world, start=movement.surfaceAt(...data.campaign.manifest.anchors.start);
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
    for(const id of [rest.rest.journalRole,'departure'])
      assert(!world.movement.withinPlay(rest[id],.22),stage+' '+id+' stays outside combat');
    if([1,2,10].includes(stage))assert.equal(rest.practice,null);
    else assert(!world.movement.withinPlay(rest.practice,.22),stage+' practice stays outside combat');
    if(stage===1){
      assert(rest.innkeeper&&rest.rest.lamps.length>=2&&rest.rest.lamps.length<=3);
      assert(rest.tavernSeat&&Math.hypot(rest.tavernSeat.x-rest.route[0].x,rest.tavernSeat.y-rest.route[0].y)<2,
        'the daybed has a seated foot socket within a step of the authored ascent');
      const length=departureLength(rest.route),first=rest.route[0];
      assert(length>=97&&length<=106);
      assert(rest.route.at(-1).z-first.z>=2.5);
      const cues=rest.rest.departure,edge=sampleDeparture(rest.route,cues.knotStop,rest.floor);
      assert.equal(cues.version,4);
      assert(cues.knotStop<cues.boundary&&cues.boundary<cues.presence&&cues.presence<cues.silhouette);
      assert(sampleDeparture(rest.route,cues.boundary+6,rest.floor).z-edge.z>1.5,'II climbs into the hillside');
      assert(cues.targets.lantern?.id&&cues.targets.presence?.id&&cues.targets.silhouette?.id);
      assert.deepEqual(data.cte.playBounds,[6.4,6.4,65.6,56.8]);
      assert(data.bounds[3]>62.4);
      assert(data.placements.filter(p=>p.asset.startsWith('soul-knot-')&&p.mount).length>=6);
      const {x,y,z}=rest.route.at(-1);
      assert.deepEqual({x,y},{x:11.2,y:46.8});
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

test('the 01 departure holds the boundary during stalls and hands off at the battle gait',async()=>{
  const data=await packet(1), world=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
  const rest=placeMapRest(data,world,['archer']);
  const staging=rest.rest.departure,length=departureLength(rest.route),pace=departurePace(length,staging);
  const pause=pace.timeAt(staging.knotStop),listen=pace.timeAt(staging.presence),slowing=pace.timeAt(staging.tacticalStart);
  assert(pace.seconds+tavernV4PreparationSeconds>=44&&pace.seconds+tavernV4PreparationSeconds<=50);
  assert.equal(pace.sample(pause+.1).speed,0);
  assert.equal(pace.sample(pause+1.40).meters,staging.knotStop);
  assert.equal(pace.sample(listen+.6).meters,staging.presence);
  const beat=tavernV4Beats(pace,staging),crossing=pace.timeAt(staging.boundary);
  assert.equal(beat(pause).lantern,1);
  assert.equal(beat(crossing+.68).lantern,0);
  assert.equal(beat(listen-.1).ready,0);
  assert.equal(beat(listen+1.3).ready,1);
  assert.equal(beat(listen+1.3).night,1);
  assert(beat(pace.timeAt(staging.silhouette)+.30).silhouette>0);
  assert.equal(beat(pace.seconds).silhouette,null);
  assert(pace.sample(slowing).speed>pace.sample(pace.seconds).speed);
  assert.equal(pace.sample(pace.seconds).speed,305/world.scale);
  const dialogue=departureWords(staging,pace),seen=new Set();
  const end=tavernV4PreparationSeconds+pace.seconds;
  assert(dialogue.at(-1).to<=end);
  let elapsed=0,distance=0,stopped=0,previousSpeed=Infinity;
  while(elapsed<end){
    // Inject long frames throughout the scene, including the discovery and handoff.
    elapsed+=departureFrameStep(elapsed,5,end);
    const line=dialogue.find(row=>elapsed>=row.from&&elapsed<row.to);
    if(line)seen.add(line);
    const walking=elapsed-tavernV4PreparationSeconds,sample=pace.sample(walking);
    assert(sample.meters-distance<=.141);
    if(sample.speed===0&&sample.meters===staging.knotStop)stopped++;
    if(walking>=slowing){
      assert(sample.speed<=previousSpeed+1e-8);
      previousSpeed=sample.speed;
    }
    distance=sample.meters;
  }
  assert.equal(seen.size,dialogue.length);
  assert(stopped>=30);
  assert(Math.abs(distance-length)<1e-8);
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
  assert.deepEqual(read().targets.presence,baseline.targets.presence);
  assert.throws(()=>compile(edited.locations.filter(row=>row.id!==listening.id)),/missing Location.*presence/);
  assert.throws(()=>compile(edited.locations,data.placements.filter(row=>row.id!==baseline.targets.lantern.id)),
    /missing lantern scenery/);
  edited.locations.find(row=>row.id===listening.id).rect.y+=4;
  data.campaign.rest=compile();
  assert.throws(read,/v4-event-presence must cross one contiguous route segment/);
  data.campaign.rest.route[3]=[-19.38,59.34];
  assert.throws(read,/Rest route blocked/);
});

test('the narrow event lens keeps Seolo and authored targets in the frame',async()=>{
  const data=await packet(1),world=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
  const {rest,route,floor}=placeMapRest(data,world,['archer']),cues=rest.departure;
  const aspect=390/844, lens=new THREE.PerspectiveCamera(63,aspect,.08,200);
  // The follow lens was measured at these two portrait events before
  // re-centring and widening for the authored actors.
  for(const [cue,from,look,targets] of [
    ['knotStop',[-8.94,-.66,75.77],[-5.78,-.90,73.03],[cues.targets.knot,cues.targets.lantern]],
    ['silhouette',[15.38,2.12,61.27],[11.02,1.17,63.06],[0,1].map(phase=>({
      ...tavernGlimpsePosition(cues.targets.silhouette,phase),z:cues.targets.silhouette.z+1.45,
    }))],
  ]){
    const actor=sampleDeparture(route,cues[cue],floor);
    const points=[{...actor,z:actor.z+1},...targets];
    lens.position.fromArray(from);
    const target=new THREE.Vector3().fromArray(look);
    lens.fov=frameTavernPortrait(lens.position,target,points,aspect,1);
    lens.updateProjectionMatrix();
    lens.lookAt(target);lens.updateMatrixWorld();
    for(const p of points){
      const at=new THREE.Vector3(p.x,p.z,p.y).project(lens);
      assert(Math.abs(at.x)<.94&&Math.abs(at.y)<.99,`${cue}: ${p.id??'Seolo'} ${at.toArray()}`);
    }
  }
});

test('01 only accepts the previous trail battle on its original piecewise-planar destination',async()=>{
  const data=await packet(1);
  const manifest=JSON.parse(await readFile(new URL('../editable/cte/act1-01/campaign.json',import.meta.url),'utf8'));
  const {from,to}=manifest.battleSaveCompatibility;
  const saved={
    honroStage:1,tvCteCampaign:CTE_CAMPAIGN,tvCteMapId:data.cte.mapId,
    tvElevationRevision:from.elevationRevision,tvCteBindingRevision:from.bindingRevision,
  };
  const flat={...data,elevationRevision:to.elevationRevision,campaign:{...data.campaign,
    bindingRevision:to.bindingRevision,compatibleBattle:from}};
  assert(matchesCteCampaignPacket(saved,flat));
  assert.equal(data.cte.groundSurfaceVersion,2);
  assert.equal(data.campaign.compatibleBattle,undefined);
  assert(!matchesCteCampaignPacket(saved,data));
  assert(!matchesCteCampaignPacket({...saved,tvElevationRevision:to.elevationRevision,tvCteBindingRevision:to.bindingRevision},data));
  assert(matchesCteCampaignPacket({...saved,tvElevationRevision:data.elevationRevision,tvCteBindingRevision:data.campaign.bindingRevision},data));
});

test('09 and 10 share terrain and fixed objects while retaining separate play bounds',async()=>{
  const [a,b]=await Promise.all([packet(9),packet(10)]);
  assert.deepEqual(a.cte.grid,b.cte.grid);
  assert.deepEqual(a.cte.voidMask,b.cte.voidMask);
  assert.deepEqual(a.surfaces,b.surfaces);
  assert.deepEqual(a.placements.filter(p=>p.kind==='doodad'),b.placements.filter(p=>p.kind==='doodad'));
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
