import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {placeMapRest,restCameraPose} from '../src/rest-layout.mjs';

import {tavernSeatPose} from '../src/cutscene-poses.mjs';
import {matchesCteCampaignPacket,CTE_CAMPAIGN} from '../src/cte/campaign-pilot.mjs';

const packet=async id=>JSON.parse(gunzipSync(await readFile(new URL(`../data/cte-act1-${String(id).padStart(2,'0')}-world3d.json.gz`,import.meta.url))));

test('every campaign camp uses natural relief and class-owned positions in the same left-to-right order',async()=>{
  for(const stage of [3,4,5,6,7,8,9]){
    const data=await packet(stage),spatial=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
    const order=['archer','mage','occultist','knight'];
    const rest=placeMapRest(data,spatial,order),reverse=placeMapRest(data,spatial,[...order].reverse());
    assert.deepEqual(rest.actors,reverse.actors,`stage ${stage} recruitment ordering cannot move roles`);
    const [x,y]=rest.rest.center;
    assert(rest.logSeat&&rest.logSeat.length>1,'Damheo has a real seat descriptor');
    const heights=[];
    for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)heights.push(rest.floor(x+dx,y+dy).z);
    assert(Math.max(...heights)-Math.min(...heights)>.08,`stage ${stage} camp is not a flattened pad`);
    for(const [width,height] of [[960,640],[390,844],[844,390]]){
      const pose=restCameraPose(rest,width/height),[ex,ey,ez]=pose.eye,[tx,ty,tz]=pose.target;
      const camera=new THREE.PerspectiveCamera(pose.fov,width/height,.08,200);
      camera.position.set(ex,ez,ey);camera.lookAt(tx,tz,ty);camera.updateMatrixWorld();
      const project=p=>new THREE.Vector3(p.x,p.z+.7,p.y).project(camera);
      const positions=order.map(cls=>project(rest.actors.get(cls)).x);
      assert(positions.every((v,i)=>!i||v>positions[i-1]),`stage ${stage} projected party order at ${width}x${height}`);
      assert(project(rest.practice).x<positions[0],`stage ${stage} practice belongs behind Seolo on the left`);
      assert(project(rest.departure).x>positions.at(-1),`stage ${stage} departure belongs to Hwigyeom's right`);
      for(const foot of rest.actors.values()){
        for(const up of [0,2.05]){
          const screen=new THREE.Vector3(foot.x,foot.z+up,foot.y).project(camera);
          assert(Math.abs(screen.x)<=.801&&Math.abs(screen.y)<=.681,`stage ${stage} party stays inside the safe frame`);
        }
      }
    }
    for(const cls of order.slice(1)){
      const recruited=placeMapRest(data,spatial,[cls]);
      assert.deepEqual(recruited.actors.get(cls),rest.actors.get(cls),'a missing companion keeps each remaining role in its slot');
    }
  }
});

test('V4 is unchanged and new rests meet terrain, cast, visibility and snapshot contracts',async()=>{
  const one=await packet(1),world=createWorldCombat(cteCampaignMap(one,one.campaign.manifest),one);
  const rest=placeMapRest(one,world,['archer']);
  assert(rest.tavernSeat&&rest.innkeeper&&rest.rest.departure.version===4);
  assert.equal(rest.practice,null);
  const versions={
    2:['cte1-3bdfbc25b10b1903','cte-act1-c35510859834c16c'],
    10:['cte1-33cede68a382177b','cte-act1-6ef0077e9d39d3d0']
  };
  for(const id of [2,10]){
    const data=await packet(id),spatial=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
    const cast=id===2?['archer']:['archer','mage','knight'],layout=placeMapRest(data,spatial,cast);
    const last=layout.route.at(-1);
    assert.deepEqual([last.x,last.y],data.campaign.manifest.anchors.start);
    assert.deepEqual([...layout.actors.keys()],cast);
    assert.equal(layout.practice,null);
    const [tvElevationRevision,tvCteBindingRevision]=versions[id];
    const previous={honroStage:id,tvCteCampaign:CTE_CAMPAIGN,tvCteMapId:data.cte.mapId,tvElevationRevision,tvCteBindingRevision};
    assert.equal(matchesCteCampaignPacket(previous,data),false,'pre-morphology battle needs a chapter restart');
    assert.ok(matchesCteCampaignPacket({...previous,tvElevationRevision:data.elevationRevision,
      tvCteBindingRevision:data.campaign.bindingRevision},data));
    if(id===10){
      assert(layout.journal);
      assert.equal(layout.campfire,null);
      assert.equal(layout.logSeat,null);
      assert.equal(layout.rest.departureMode,'direct');
    }else{
      const seat=layout.logSeat;
      assert(layout.campfire&&seat?.cls==='archer');
      const log={...seat,rotation:seat.heading,visual:{act1Model:{solid:[seat.length,2*seat.radius,2*seat.radius],scale:1}}};
      assert(tavernSeatPose(log,{x:seat.x,z:seat.y},seat.heading,layout.floor));
      const [x,y,z]=restCameraPose(layout,960/640).eye;
      for(const slot of ['procession','leadBearer','rearBearer','priest','family']){
        const [ax,ay]=data.campaign.manifest.anchors[slot],az=spatial.support(ax,ay).z;
        assert(spatial.collision.sweep({x,y,z},{x:ax,y:ay,z:az+1.2},0,face=>face.kind!=='water'),slot);
      }
    }
  }
});
