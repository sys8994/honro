import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {THREE} from '../characters/world-api.mjs';
import {rearArtilleryEye,rearArtilleryFov} from '../src/world3d-view.mjs';
import {artilleryCameraPitch} from '../src/tactical-camera.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {placeMapRest} from '../src/rest-layout.mjs';
import {convoyLanterns} from '../src/convoy-lanterns.mjs';
import {WorldProjectiles} from '../src/world3d-projectiles.mjs';
import {LodgedProjectiles} from '../src/world3d-vfx-lodged.mjs';
import {displayScale,arrowShaftLength} from '../src/world3d-vfx-scale.mjs';

test('elevation moves the eye around the body and keeps the torso and near arrow in frame',()=>{
  const engine={sweepTerrain:()=>null};let prior=Infinity;
  for(const elevation of [-60,-30,0,40,80]){
    const pitch=artilleryCameraPitch(elevation);
    const {position}=rearArtilleryEye(engine,{x:0,y:0,z:1.35},0,4.25,'right',pitch);
    assert(position.y<prior);prior=position.y;
    assert(position.y>=.34,'high-angle eye stays above the local floor');
    for(const aspect of [1.5,.6]){
      const camera=new THREE.PerspectiveCamera(rearArtilleryFov(pitch),aspect,.08,200);
      camera.position.copy(position);
      camera.lookAt(0,position.y-Math.tan(pitch)*(position.z+7.5),-7.5);
      camera.updateMatrixWorld();
      for(const height of [1,1.5,1.85]){
        const p=new THREE.Vector3(0,height,0).project(camera);
        assert(Math.abs(p.x)<.95&&Math.abs(p.y)<.65,`${elevation}° ${aspect}: torso ${height}m`);
      }
    }
  }
});

test('the real tavern pelvis, interaction root and first grounded step agree',async()=>{
  const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-01-world3d.json.gz',import.meta.url))));
  const spatial=createWorldCombat(cteCampaignMap(packet,packet.campaign.manifest),packet);
  const rest=placeMapRest(packet,spatial,['archer']);
  assert(Math.hypot(rest.tavernSeat.x-rest.seatedPose.hip.x,rest.tavernSeat.y-rest.seatedPose.hip.z)<.001);
  assert(Math.hypot(rest.innkeeper.x-rest.tavernSeat.x,rest.innkeeper.y-rest.tavernSeat.y)>2.3);
  assert(rest.seatedPose.forward.dot(new THREE.Vector3(Math.sin(rest.tavernDaybed.rotation),0,Math.cos(rest.tavernDaybed.rotation)))>.999);
  assert(Math.hypot(rest.route[0].x-rest.seatedPose.feet[0].x,rest.route[0].y-rest.seatedPose.feet[0].z)<.2);
});

test('flying arrows use the launch scale once and preserve the tip origin',()=>{
  const before={...arrowShaftLength},world=new THREE.Group();
  const draw=new WorldProjectiles(world,{},112.5,undefined,false,false,true,false,false,false);
  const p={id:1,skill:'A01',xyz:{x:1,y:2,z:3,vx:10,vy:0,vz:0},trail:[]};
  draw.shot(p,1/30);
  // R5 M3 removed a second 0.8 multiplier. A01 stays 728 mm in flight.
  assert.equal(draw.pose.scale.x,displayScale.arrow);
  assert(Math.abs(.910*draw.pose.scale.x-.728)<1e-9);
  assert.deepEqual(draw.pose.position.toArray(),[1,3,2]);
  assert.deepEqual(arrowShaftLength,before);
  draw.dispose();
});

test('old and new attached-arrow saves use the same 30 percent reduction once',()=>{
  const lodged=new LodgedProjectiles(),rig=new THREE.Group(),entry={root:rig,rig,kind:'seolo'};
  for(const reduced of [false,true]){
    const local=new THREE.Matrix4().makeScale(reduced?.56:.8,reduced?.56:.8,reduced?.56:.8);
    local.setPosition(1,2,3);
    const row={record:{presentation:{model:'seolo',local:local.toArray(),...(reduced?{arrowScale:.7}:{})}}};
    lodged.bind(row,entry);
    assert(Math.abs(row.local.getMaxScaleOnAxis()-.56)<1e-9);
    assert.deepEqual(new THREE.Vector3().setFromMatrixPosition(row.local).toArray(),[1,2,3]);
  }
});

test('the moving bier carries two emissive lamps with actual nearby lights',()=>{
  const root=new THREE.Group(),dispose=convoyLanterns(root),lights=[];let paper;
  root.traverse(node=>{if(node.isPointLight)lights.push(node);if(node.isMesh&&node.material.emissiveIntensity>1)paper=node;});
  assert.equal(lights.length,2);assert(paper);
  for(const light of lights)assert(light.intensity>0&&light.distance>=4);
  const before=lights[0].getWorldPosition(new THREE.Vector3());root.position.x=4;
  assert.equal(lights[0].getWorldPosition(new THREE.Vector3()).x-before.x,4);
  dispose();assert.equal(root.children.length,0);
});

test('chapter clock runs forward through two days and nights without a step back',async()=>{
  const {stages}=JSON.parse(await readFile(new URL('../../shared/data/timeline.json',import.meta.url)));
  assert.equal(stages[1].start,'18:50');assert.equal(stages[2].start,'05:10');
  const at=(day,time)=>{const [h,m]=time.split(':').map(Number);return day*1440+h*60+m;};
  let before=0;
  for(let id=1;id<=10;id++){
    const {day,start,end,outro}=stages[id],from=at(day,start);
    let to=at(day,end);if(to<from)to+=1440;
    assert(from>before&&to>from,`${id}장 시각`);
    before=to;
    if(outro){let close=at(day,outro);if(close<from)close+=1440;assert(close>=to,`${id}장 맺음`);before=close;}
  }
});

test('rest departure opens a chooser only for a resumable saved battle',async()=>{
  let departing=0,modals=0,direct=0;
  const place={stageId:1,place:'연목'},context={console,performance,
    HONRO_CONTENT:{hero:{},stages:[{id:1,act:1,requires:[]}]},HONRO_CORE:{},
    HonroActionPrompts:{finalConsonant:()=>false,towards:x=>x},
    HonroTopview:{ui3b:true,campaignRests:{1:true},beginRestDeparture:()=>{departing++;return true;}},
    HonroJourneyContent:{at:id=>id===1?place:null,next:()=>place,restPolicy:()=>({departureMode:'authored-cinematic'})},
    HonroSplitCampaign:{allowLaunch:()=>true,locked:()=>false,canVisit:()=>true}};
  vm.runInNewContext(await readFile(new URL('../../shared/runtime/rest-journey.js',import.meta.url),'utf8'),context);
  const app={screen:'rest',profile:{cleared:{},honroBattle:null},close(){},
    modal:{classList:{contains:()=>false}},open(){modals++;},launch(){direct++;}};
  context.HonroRestJourney.openDeparture(app);
  assert.equal(departing,1);assert.equal(modals,0);
  app.profile.honroBattle={honroStage:1,phase:'aim',session:'saved',units:[]};
  context.HonroRestJourney.openDeparture(app);
  assert.equal(departing,1);assert.equal(modals,1);
  assert.equal(app.profile.honroBattle.phase,'aim');
  app.profile.honroBattle.phase='won';
  context.HonroRestJourney.openDeparture(app);
  assert.equal(modals,1);assert.equal(departing,1);assert.equal(direct,1);
  app.profile.honroBattle=null;
  app.profile.honroJourney.chapterOneEntered=true;
  context.HonroRestJourney.openDeparture(app);
  assert.equal(departing,1);assert.equal(direct,2);
});

test('chapter 03 camp actors and controls share one gently graded bench',async()=>{
  const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-03-world3d.json.gz',import.meta.url))));
  const spatial=createWorldCombat(cteCampaignMap(packet,packet.campaign.manifest),packet);
  const rest=placeMapRest(packet,spatial,['archer','mage','occultist','knight']);
  const heights=[...rest.actors.values(),rest.campfire,rest.practice,rest.departure].map(p=>p.z);
  assert(Math.max(...heights)-Math.min(...heights)<.4,'the sign or a companion is still below the camp bench');
});
