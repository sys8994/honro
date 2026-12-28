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
import {createWalk,walkLine} from '../src/rebirth/m1/walk.mjs';
import {createWalkCamera} from '../src/rebirth/m1/walk-camera.mjs';

const packet=JSON.parse(gunzipSync(await readFile(new URL('../'+cteCampaignPacketPath(1),import.meta.url))));
const {manifest}=packet.campaign,map=cteCampaignMap(packet,manifest),world=createWorldCombat(map,packet);
const rest=placeMapRest(packet,world,['archer']),{route,floor}=rest,cues=rest.rest.departure;
const field=()=>firstBeasts(manifest,(x,y)=>world.collision.support(x,y,Infinity,p=>p.landable&&p.kind!=='water'));
const frame=1/60;
const turned=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

// The walk and what is met on it, stepped the way the scene steps them.
function journey({quiet=false,each}={}){
  const walk=createWalk({route,floor,cues}),sight=createFirstSight({herd:field(),deer:cues.deer,end:walk.end,quiet});
  const {now}=sight,log={closest:Infinity,stopped:undefined,raised:[],stride:0};
  let t=0,before={...now.deer};
  while(!now.done&&t<240){
    t+=frame;
    const from=walk.point,far=()=>Math.hypot(now.deer.x-from.x,now.deer.y-from.y);
    walk.step(frame);
    const cut=walk.cut;
    if(cut&&walk.crossed('silhouette')){sight.pass(walk.gone);before={...now.deer};}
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

test('waved on, it ends with the same field',()=>{
  const straight=journey(),places=run=>run.now.herd.map(({id,x,y,yaw,aware})=>[id,x.toFixed(2),y.toFixed(2),yaw.toFixed(2),aware]);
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

test('wide or narrow, every picture has 설오 in it, clear of the ground, and moves only by its own hand',()=>{
  const point=new THREE.Vector3(),height=(x,y)=>floor(x,y)?.z??-4;
  for(const [width,tall] of [[1280,720],[844,390],[390,844],[768,1024]]){
    const camera=new THREE.PerspectiveCamera(44,width/tall,.08,400);
    const end={eye:new THREE.Vector3(34.4,8.6,43.8),target:new THREE.Vector3(31.7,5.05,39.8),fov:38,near:.1,far:400};
    const lens=createWalkCamera({ground:height}),what=`${width}x${tall}`,shown=new Set();
    const inside=(x,y,z,edge=1)=>{point.set(x,z,y).project(camera);return point.z<1&&Math.abs(point.x)<edge&&Math.abs(point.y)<edge;};
    let last;
    journey({each({walk,now}){
      camera.aspect=width/tall;
      lens.update(camera,{walk,dt:frame,width,height:tall,deer:now.deer,rise:now.rise,end});
      const {deer}=now,{x,y,z}=walk.point,where=`${what} ${walk.scene} ${walk.seconds.toFixed(2)} s, ${now.time.toFixed(2)} s`;
      shown.add(walk.scene);
      // At the lamp he walks in past the lens.
      if(walk.scene==='lamp'?walk.seconds>1.6:walk.scene!=='brow'||now.time>.3&&!now.rise)assert(inside(x,y,z+1.5,1.02),'설오 '+where+' '+point.toArray());
      if(walk.scene==='lamp'){const {lantern}=cues.targets;assert(inside(lantern.x,lantern.y,lantern.z),'the lamp '+where+' '+point.toArray());}
      if(walk.scene==='deer')assert(inside(deer.x,deer.y,deer.z+1.1,.97),'the deer '+where+' '+point.toArray());
      if(now.time>.3&&!now.rise)for(const row of now.herd)assert(inside(row.x,row.y,row.z+.7,.97),row.id+' '+where+' '+point.toArray());
      assert(camera.position.y-height(camera.position.x,camera.position.z)>.38,'above the ground '+where);
      if(last&&!walk.cut){
        const step=camera.position.distanceTo(last.position)/frame,swing=camera.quaternion.angleTo(last.quaternion)/frame;
        assert(step<(now.rise?16:2.2),'no jump '+where+' '+step);assert(swing<(now.rise?2.4:.9),'no whip '+where+' '+swing);
      }
      last={position:camera.position.clone(),quaternion:camera.quaternion.clone()};
    }});
    assert.equal(shown.size,7);
    assert(camera.position.distanceTo(end.eye)<1e-6&&camera.fov===end.fov,what+' ends on the field lens');
  }
});
