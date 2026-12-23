import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {cteCampaignPacketPath} from '../src/cte/campaign-pilot.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {departureLength,placeMapRest,sampleDeparture} from '../src/rest-layout.mjs';
import {createCameraPath} from '../src/rebirth/m1/camera-path.mjs';
import {createOpening,openingKeys} from '../src/rebirth/m1/opening.mjs';
import {createWalk,cueMarks,trailWidth,walkCues,walkLine,walkWords} from '../src/rebirth/m1/walk.mjs';
import {tavernV4Beats} from '../src/tavern-v4-route.mjs';

const packet=JSON.parse(gunzipSync(await readFile(new URL('../'+cteCampaignPacketPath(1),import.meta.url))));
const world=createWorldCombat(cteCampaignMap(packet,packet.campaign.manifest),packet);
const rest=placeMapRest(packet,world,['archer']),{route,floor}=rest,cues=rest.rest.departure;
const width=trailWidth(route,floor,{standable:foot=>world.movement.canStand(foot,.28,undefined,false,undefined,true)});
const start=options=>createWalk({route,floor,cues,width,...options});
const frame=1/60,on={x:0,y:1},off={x:0,y:0},back={x:0,y:-1};

test('a camera path passes its keys at rest and keeps its height over a ridge',()=>{
  const ridge=(x,y)=>12*Math.exp(-((x-20)**2)/18);
  const keys=[{at:0,eye:[0,0,14],target:[60,0,0],fov:35},{at:3,eye:[18,2,7],target:[60,0,1],fov:38},{at:6,eye:[52,4,2],target:[60,0,1],fov:42}];
  const path=createCameraPath({keys,height:ridge,clearance:1.5});
  const first=path.sample(0),last=path.sample(6);
  assert.deepEqual(first.eye.toArray(),[0,14,0]);assert.deepEqual(last.eye.toArray(),[52,2,4]);assert.equal(last.fov,42);
  let before=path.sample(0),speed=0;
  for(let t=frame;t<=6;t+=frame){
    const now=path.sample(t),moved=now.eye.distanceTo(before.eye)/frame;
    assert(now.eye.y-ridge(now.eye.x,now.eye.z)>=(t>.8&&t<5.2?1.49:.4),'clearance at '+t);
    assert(Math.abs(moved-speed)<2.2,'no jolt at '+t);
    before=now;speed=moved;
  }
  assert(speed<.2,'it comes to rest');
  assert.throws(()=>createCameraPath({keys:[keys[1],keys[0]]}),/rising times/);
});

test('the opening lands exactly on the inn and can be waved on without a cut',()=>{
  const pose={eye:rest.rest.camera.eye,target:rest.rest.camera.target,fov:41};
  const options={pose,from:rest.rest.start,height:(x,y)=>floor(x,y)?.z??-4};
  const keys=openingKeys(options),opening=createOpening(options);
  assert(keys[0].eye[2]-pose.eye[2]>15&&Math.hypot(keys[0].eye[0]-pose.target[0],keys[0].eye[1]-pose.target[1])>35);
  assert(keys.at(-1).at>=9&&keys.at(-1).at<=11);
  let shot;
  while(!opening.done)shot=opening.step(frame);
  const [x,y,z]=pose.eye;
  assert(shot.eye.distanceTo({x,y:z,z:y})<1e-6&&shot.fov===41);
  const waved=createOpening(options);
  for(let i=0;i<180;i++)waved.step(frame);
  const held=waved.step(0).eye.clone();
  waved.skip();
  assert(waved.step(frame).eye.distanceTo(held)<.5,'it leaves from where it was');
  let frames=0;
  while(!waved.done){shot=waved.step(frame);frames++;}
  assert(frames<=44&&shot.eye.distanceTo({x,y:z,z:y})<1e-6);
  const authored=openingKeys({...options,authored:[{at:0,eye:[1,2,30],target:[0,0,0],fov:30}]});
  assert.deepEqual(authored[0].eye,[1,2,30]);assert.deepEqual(authored.at(-1).eye,pose.eye);
});

test('holding on walks the whole trail, fires every cue once in order and settles on the battle start',()=>{
  const walk=start(),length=departureLength(route),marks=cueMarks(cues),order=[],lines=[];
  let seconds=0,held=0,before=walk.point;
  while(!walk.done){
    assert(seconds<90);
    const crossed=walkCues.filter(walk.crossed).length,p=walk.step(frame,on);seconds+=frame;
    for(const key of walkCues.slice(crossed))if(walk.crossed(key)){order.push(key);assert(walk.best>=marks[key]);}
    const line=walkLine(walk,seconds+3);if(line&&line!==lines.at(-1))lines.push(line);
    assert(Math.hypot(p.x-before.x,p.y-before.y)<=2.75*frame,'no jump at '+walk.distance);before=p;
    if(Math.abs(walk.speed)<.05&&walk.distance>.5&&walk.distance<length-.5)held+=frame;
  }
  assert.deepEqual(order,walkCues);
  assert(held<1.2,'nothing takes the walk away for long: '+held);
  const pace=length/seconds;
  assert(pace>=2.2&&pace<=2.7,'an easy pace: '+pace);
  const end=sampleDeparture(route,length,floor);
  assert.deepEqual([walk.point.x,walk.point.y,walk.point.heading,walk.side,walk.speed],[end.x,end.y,end.heading,0,0]);
  assert.deepEqual(lines.map(line=>line.id),walkWords.map(row=>row.id).slice(1),'each line is heard where it belongs');
});

test('letting go stops her within a step, and a long wait changes nothing',()=>{
  const walk=start();
  for(let i=0;i<240;i++)walk.step(frame,on);
  const at=walk.distance;
  for(let i=0;i<30;i++)walk.step(frame,off);
  assert(walk.speed===0&&!walk.going&&walk.distance-at<.35);
  const stood={...walk.point};
  for(let i=0;i<60*600;i++)walk.step(frame,off);
  assert(Math.hypot(walk.point.x-stood.x,walk.point.y-stood.y)<1e-9&&walk.still>590);
  for(let i=0;i<30;i++)walk.step(frame,on);
  assert(walk.distance>at+.5);
});

test('turning back goes a little way, faces that way, and never replays or rewinds a cue',()=>{
  const walk=start();
  while(!walk.crossed('boundary'))walk.step(frame,on);
  const best=walk.best,age=walk.age('boundary');
  for(let i=0;i<60*12;i++)walk.step(frame,back);
  assert(best-walk.distance>5&&best-walk.distance<=7.01);
  assert(Math.cos(walk.facing-walk.heading)<0||walk.still>1.3);
  assert(walk.age('boundary')>age+11,'the night goes on falling');
  const {crossing}={crossing:walk.age('boundary')};
  assert.equal(tavernV4Beats({crossing,listening:walk.age('presence'),sighting:walk.age('silhouette')}).night,1);
  while(!walk.done)walk.step(frame,on);
  assert(walkCues.every(walk.crossed));
});

test('steering keeps to walkable ground and always finds its way on',()=>{
  for(const push of [t=>({x:1,y:0}),t=>({x:-1,y:.2}),t=>({x:Math.sin(t*1.7),y:.6}),t=>({x:0,y:.4})]){
    const walk=start();
    let t=0,lens=walk.heading,widest=0;
    while(!walk.done){
      t+=frame;assert(t<220,'it gets there');
      lens+=Math.atan2(Math.sin(walk.heading-lens),Math.cos(walk.heading-lens))*.04;
      const p=walk.step(frame,push(t),lens),[left,right]=width(walk.distance);
      assert(walk.side>=-left-1e-9&&walk.side<=right+1e-9);
      assert(floor(p.x,p.y)&&Math.abs(floor(p.x,p.y).z-p.z)<1e-6);
      widest=Math.max(widest,Math.abs(walk.side));
    }
    if(push(1).x)assert(widest>.45,'there is room to stray');
    assert.equal(walk.side,0);
  }
});

test('waving the walk on ends in the same place with every beat spent',()=>{
  const walked=start(),waved=start();
  while(!walked.done)walked.step(frame,on);
  for(let i=0;i<300;i++)waved.step(frame,on);
  waved.finish();
  assert.deepEqual(waved.point,walked.point);
  assert(walkCues.every(waved.crossed)&&walkLine(waved,99)===undefined);
  const beats=tavernV4Beats({crossing:waved.age('boundary'),listening:waved.age('presence'),sighting:waved.age('silhouette')});
  assert.deepEqual([beats.night,beats.lantern,beats.ready,beats.silhouette,beats.listen,beats.glance],[1,0,1,null,0,0]);
});
