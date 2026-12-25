import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {THREE} from '../characters/world-api.mjs';
import {cteCampaignPacketPath} from '../src/cte/campaign-pilot.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {placeMapRest} from '../src/rest-layout.mjs';
import {createFirstSight,sighting} from '../src/rebirth/m1/first-sight.mjs';
import {firstBeasts} from '../src/rebirth/m1/herd.mjs';
import {createWalk,trailWidth,walkLine} from '../src/rebirth/m1/walk.mjs';
import {createWalkCamera} from '../src/rebirth/m1/walk-camera.mjs';
import {tavernV4Beats} from '../src/tavern-v4-route.mjs';

const packet=JSON.parse(gunzipSync(await readFile(new URL('../'+cteCampaignPacketPath(1),import.meta.url))));
const {manifest}=packet.campaign,map=cteCampaignMap(packet,manifest),world=createWorldCombat(map,packet);
const rest=placeMapRest(packet,world,['archer']),{route,floor}=rest,cues=rest.rest.departure;
const width=trailWidth(route,floor,{standable:foot=>world.movement.canStand(foot,.28,undefined,false,undefined,true)});
const field=()=>firstBeasts(manifest,(x,y)=>world.collision.support(x,y,Infinity,p=>p.landable&&p.kind!=='water'));
const frame=1/60,on={x:0,y:1},off={x:0,y:0};
const turned=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

// The walk and what is met on it, stepped the way the scene steps them.
function journey({push=()=>on,quiet=false,each}={}){
  const walk=createWalk({route,floor,cues,width}),sight=createFirstSight({herd:field(),deer:cues.deer,end:walk.end,quiet});
  const {now}=sight,log={closest:Infinity,stopped:undefined,raised:[],stride:0};
  let t=0,before={...now.deer};
  while(!now.done&&t<240){
    t+=frame;
    const from=walk.point,far=()=>Math.hypot(now.deer.x-from.x,now.deer.y-from.y);
    walk.step(frame,push(t,walk),walk.heading,far());
    if(walk.done)log.stopped??=t;
    const asleep=now.herd.filter(row=>!row.aware).map(row=>row.id);
    sight.step(frame,{since:walk.crossed('silhouette')?walk.age('silhouette'):-1,stood:walk.done});
    for(const id of asleep)if(now.time&&now.herd.find(row=>row.id===id).aware)log.raised.push(id);
    log.closest=Math.min(log.closest,far());
    log.stride=Math.max(log.stride,Math.hypot(now.deer.x-before.x,now.deer.y-before.y)/frame);before={...now.deer};
    each?.({t,walk,sight,now});
  }
  return {t,walk,sight,now,log};
}

test('the beasts on the road are the ones the field opens with, where and as it has them',()=>{
  const {now,log,t}=journey(),rows=field();
  assert(now.done);
  assert.deepEqual(now.herd.map(row=>row.id),rows.map(row=>row.id));
  for(const row of now.herd){
    const site=map.actorSites[row.id],at=rows.find(other=>other.id===row.id),heading=site.heading;
    assert(heading,row.id+' has something on its mind');
    assert(Math.hypot(row.x-at.x,row.y-at.y)<.02&&Math.abs(row.z-at.z)<.05,row.id+' stands at its place');
    assert(turned(row.yaw,Math.atan2(heading.x,heading.y))<.01,row.id+' faces what it is at');
    assert(row.aware,row.id+' has seen him');
  }
  // The bell is at the harness: that head comes up first, the deer's last.
  assert.equal(log.raised[0],rows.find(row=>row.bell).id);
  assert.equal(log.raised.at(-1),cues.deer.actor);
  assert(log.stride<1.5,'the deer walks: '+log.stride);
  assert(t-log.stopped<9.5,'he is not held for long: '+(t-log.stopped));
});

test('the deer keeps ahead and nobody at the wreck stirs before 설오 stands still',()=>{
  const {log}=journey({each({walk,now}){
    if(!walk.done)for(const row of now.herd)if(row.id!==cues.deer.actor)assert(!row.aware,row.id+' at '+walk.distance);
    if(!walk.crossed('silhouette'))assert(!now.deer.aware&&now.deer.travel===0,'it grazes until it is seen');
  }});
  assert(log.closest>9,'he never comes up with it: '+log.closest);
});

test('standing about, going back or being waved on ends with the same field',()=>{
  const straight=journey(),places=run=>run.now.herd.map(({id,x,y,yaw,aware})=>[id,x.toFixed(2),y.toFixed(2),yaw.toFixed(2),aware]);
  let from;
  const waited=journey({push(t,walk){if(walk.crossed('silhouette'))from??=t;return from&&t-from<45?off:on;}});
  assert.deepEqual(places(waited),places(straight));
  assert(waited.t-waited.log.stopped<straight.t-straight.log.stopped+.01,'it does not wait for a deer that is already there');
  let turnedAt;
  const back=journey({push(t,walk){if(walk.crossed('tacticalStart'))turnedAt??=t;return turnedAt&&t-turnedAt<6?{x:0,y:-1}:on;}});
  assert.deepEqual(places(back),places(straight));
  const waved=createFirstSight({herd:field(),deer:cues.deer,end:straight.walk.end});
  waved.finish();
  assert(waved.now.done&&waved.now.rise===1&&!waved.now.hoof&&!waved.now.pull);
  assert.deepEqual(places({now:waved.now}),places(straight));
  assert.equal(walkLine(straight.walk,99,straight.now.time),undefined,'nothing is still being said');
});

test('the last pull of the bell comes before the first head goes up',()=>{
  const pulls=[];let first;
  journey({each({now}){if(now.pull)pulls.push(now.time);if(now.time&&now.herd.some(row=>row.aware))first??=now.time;}});
  assert.equal(pulls.length,1);
  assert(first-pulls[0]>1&&first-pulls[0]<2.6,'a held breath between: '+(first-pulls[0]));
  assert.equal(first>=sighting.first,true);
});

test('wide or narrow, the lens has the deer, the wreck and 설오 in the picture when they matter',()=>{
  const point=new THREE.Vector3();
  for(const [width,height] of [[1280,720],[844,390],[390,844],[768,1024]]){
    const camera=new THREE.PerspectiveCamera(44,width/height,.08,400),{eye,target,fov}=rest.rest.camera;
    const first=route[0],begin={eye:new THREE.Vector3(eye[0],eye[2],eye[1]),target:new THREE.Vector3(target[0],target[2],target[1]),fov:fov??44};
    const end={eye:new THREE.Vector3(34.4,8.6,43.8),target:new THREE.Vector3(31.7,5.05,39.8),fov:38,near:.1,far:400};
    let lens,seen=0,passed=0,last;
    const inside=(x,y,z,edge=1)=>{point.set(x,z,y).project(camera);return point.z<1&&Math.abs(point.x)<edge&&Math.abs(point.y)<edge;};
    const what=`${width}x${height}`;
    journey({each({t,walk,now}){
      lens??=createWalkCamera({route,floor,cues,length:walk.length,start:begin,ground:(x,z)=>floor(x,z)?.z??-4,clearEye(){}});
      camera.aspect=width/height;
      const beats=tavernV4Beats({crossing:walk.age('boundary'),listening:walk.age('presence'),sighting:walk.age('silhouette')});
      lens.update(camera,{walk,elapsed:t,dt:frame,width,height,beats,things:{bell:now.bell,deer:now.deer},rise:now.rise,end});
      const {deer}=now,{x,y,z}=walk.point,where=`${what} at ${walk.distance.toFixed(1)} m, ${now.time.toFixed(2)} s`;
      if(walk.crossed('silhouette')&&walk.age('silhouette')>.5&&!now.rise){
        seen++;if(inside(deer.x,deer.y,deer.z+1.1,.97))passed++;
      }
      if(now.time>.3&&!now.rise){
        for(const row of now.herd)assert(inside(row.x,row.y,row.z+.7,.97),row.id+' '+where+' '+point.toArray());
        assert(inside(x,y,z+1.6,1.02),'the head '+where+' '+point.toArray());
      }
      assert(camera.position.y-(floor(camera.position.x,camera.position.z)?.z??-4)>.4,'above the ground '+where);
      if(last){
        const step=camera.position.distanceTo(last.position)/frame,swing=camera.quaternion.angleTo(last.quaternion)/frame;
        assert(step<(now.rise?16:9),'no jump '+where+' '+step);assert(swing<(now.rise?2.4:2),'no whip '+where+' '+swing);
      }
      last={position:camera.position.clone(),quaternion:camera.quaternion.clone()};
    }});
    assert(seen>400&&passed/seen>.97,`${what}: the deer is in sight ${passed}/${seen}`);
    assert(camera.position.distanceTo(end.eye)<1e-6&&camera.fov===end.fov,what+' ends on the field lens');
    assert(first);
  }
});

test('wherever he stops, the lens looks over the grass on the banks to his knees',()=>{
  const height=(x,y)=>floor(x,y)?.z??-4;
  for(const [width,tall] of [[1280,720],[390,844]]){
    const camera=new THREE.PerspectiveCamera(44,width/tall,.08,400),{eye,target,fov}=rest.rest.camera;
    const begin={eye:new THREE.Vector3(eye[0],eye[2],eye[1]),target:new THREE.Vector3(target[0],target[2],target[1]),fov:fov??44};
    const end={eye:new THREE.Vector3(34.4,8.6,43.8),target:new THREE.Vector3(31.7,5.05,39.8),fov:38,near:.1,far:400};
    let lens,stops=0;
    journey({push:t=>t%2.6<.6?on:off,each({t,walk,now}){
      lens??=createWalkCamera({route,floor,cues,length:walk.length,start:begin,ground:height,clearEye(){}});
      const beats=tavernV4Beats({crossing:walk.age('boundary'),listening:walk.age('presence'),sighting:walk.age('silhouette')});
      lens.update(camera,{walk,elapsed:t,dt:frame,width,height:tall,beats,things:{bell:now.bell,deer:now.deer},rise:now.rise,end});
      // The last bend settles on the picture composed for the first sight.
      if(t<6||t%2.6<2.58||walk.distance>cues.tacticalStart)return;
      stops++;
      const {x,y,z}=walk.point,{position:from}=camera;
      for(let n=0;n<.76;n+=.05){
        const over=THREE.MathUtils.lerp(from.y,z+.5,n)-height(THREE.MathUtils.lerp(from.x,x,n),THREE.MathUtils.lerp(from.z,y,n));
        assert(over>.42,`${width}x${tall} at ${walk.distance.toFixed(1)} m: ${over.toFixed(2)} m over the ground`);
      }
    }});
    assert(stops>15,'stops '+stops);
  }
});
