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
import {createWalk,cueMarks,passBegins,scenes,themeLeft,walkCues,walkLine,walkWords} from '../src/rebirth/m1/walk.mjs';
import {tavernV4Beats} from '../src/tavern-v4-route.mjs';

const packet=JSON.parse(gunzipSync(await readFile(new URL('../'+cteCampaignPacketPath(1),import.meta.url))));
const world=createWorldCombat(cteCampaignMap(packet,packet.campaign.manifest),packet);
const rest=placeMapRest(packet,world,['archer']),{route,floor}=rest,cues=rest.rest.departure;
const start=options=>createWalk({route,floor,cues,...options});
const frame=1/60;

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

test('the walk goes by itself, at a walking pace, picture by picture to the battle start',()=>{
  const walk=start(),length=departureLength(route),marks=cueMarks(cues),order=[],lines=[],seen=[walk.scene];
  let seconds=0,before=walk.point,crossed=0;
  while(!walk.done){
    assert(seconds<60);
    const p=walk.step(frame);seconds+=frame;
    for(const key of walkCues.filter(walk.crossed).slice(crossed)){order.push(key);assert(key==='boundary'||walk.distance>=marks[key]);crossed++;}
    const line=walkLine(walk,seconds);if(line&&line!==lines.at(-1))lines.push(line);
    if(walk.cut){
      seen.push(walk.scene);
      assert(walk.travel===0&&walk.gone>0);
    }else assert(Math.hypot(p.x-before.x,p.y-before.y)<=1.55*frame,'no jump within a picture at '+walk.distance);
    assert(walk.speed<=1.5&&floor(p.x,p.y)&&Math.abs(floor(p.x,p.y).z-p.z)<1e-6);
    before=p;
  }
  assert.deepEqual(seen,scenes.map(row=>row.id));
  assert.deepEqual(order,walkCues);
  assert(seconds>26&&seconds<36,'long enough to see, short enough to like: '+seconds);
  const end=sampleDeparture(route,length,floor);
  assert.deepEqual([walk.point.x,walk.point.y,walk.point.heading,walk.speed],[end.x,end.y,end.heading,0]);
  assert.deepEqual(lines.map(line=>line.id),walkWords.filter(row=>row.cue!=='sight').map(row=>row.id),'each line is heard where it belongs');
});

test('the evening of the inn lasts over the bridge; the road turns only after a long way unseen',()=>{
  const walk=start(),at={},hours={};let left=0;
  while(!walk.done){
    walk.step(frame);if(walk.cut)left=walk.gone;
    hours[walk.scene]=walk.hour;
    for(const key of walkCues)if(walk.crossed(key))at[key]??=[walk.scene,walk.seconds,left];
    if(['yard','knot','gorge'].includes(walk.scene))assert(themeLeft(walk.age('boundary'))===1&&walk.hour===0);
  }
  assert.equal(at.boundary[0],'hollow');assert(at.boundary[2]>=30,'a long way goes by in the cut');
  assert(hours.gorge===0&&hours.hollow>.4);
  // The wind comes into a picture that has been seen, and there is time to see what it did.
  const hollow=scenes.find(row=>row.id==='hollow');
  assert(at.boundary[1]>1&&hollow.seconds-at.boundary[1]>passBegins+.5,String(at.boundary));
  assert.equal(at.presence[0],'call');
  assert(scenes.find(row=>row.id==='call').seconds-at.presence[1]>3.3);
});

test('the theme of the inn is whole until the wind takes the evening, and gone before the pass has its own',()=>{
  const walk=start();
  while(!walk.crossed('boundary')){assert.equal(themeLeft(walk.age('boundary')),1);walk.step(frame);}
  let left=1;
  while(walk.age('boundary')<passBegins){const now=themeLeft(walk.age('boundary'));assert(now<=left);left=now;walk.step(frame);}
  assert.equal(left,0);assert.equal(walk.scene,'hollow');
});

test('waving the walk on ends in the same place with every beat spent',()=>{
  const walked=start(),waved=start();
  while(!walked.done)walked.step(frame);
  for(let i=0;i<300;i++)waved.step(frame);
  waved.finish();
  assert.deepEqual(waved.point,walked.point);
  assert(waved.done&&!waved.cut&&walkCues.every(waved.crossed)&&walkLine(waved,99)===undefined);
  const beats=tavernV4Beats({crossing:waved.age('boundary'),listening:waved.age('presence'),sighting:waved.age('silhouette')});
  assert.deepEqual([beats.night,beats.listen,beats.glance],[1,0,0]);
});
