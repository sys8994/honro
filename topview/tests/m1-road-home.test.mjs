import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {cteCampaignPacketPath} from '../src/cte/campaign-pilot.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {placeMapRest,restCameraPose} from '../src/rest-layout.mjs';
import {homecoming} from '../src/rest-idle.mjs';
import {PASS} from '../src/rebirth/m1/pass.mjs';
import {keepLamps,lampsLeft} from '../src/rebirth/m1/pass-rules.mjs';
import {createRoadHome,minute,overTheBrow,road} from '../src/rebirth/m1/road-home.mjs';

const frame=1/60,order=road.map(row=>row.id);
function play(tale,seconds){
  const burns=[],heard=[];let before=tale.now.level.map(Boolean);
  for(let t=0;t<seconds;t+=frame){
    const {level,cues}=tale.step(frame);
    level.forEach((l,i)=>{if(l>0&&!before[i])burns.push({id:order[i],t:t+frame});});
    for(const sound of cues)heard.push({sound,t:t+frame});
    before=level.map(Boolean);
  }
  return {burns,heard};
}

test('he goes home down the pass she came up, lighting only what is dark',()=>{
  assert.deepEqual([...order].reverse(),PASS.lamps.map(row=>row.id));
  const dark=createRoadHome({lit:[]}),{burns,heard}=play(dark,120);
  assert.deepEqual(burns.map(row=>row.id),order);
  assert(burns[0].t>1&&burns[0].t<minute.turn-3,'she sees the first one take: '+burns[0].t);
  assert.equal(heard.filter(row=>row.sound==='shake').length,order.length);
  assert.equal(dark.now.man,null,'he is over the brow in the end');
  assert(dark.now.level.every(l=>l>.99&&l<1.01));

  const some=createRoadHome({lit:['lamp-crest','lamp-bridge']});
  assert.deepEqual(some.now.level,[1,0,0,0,1,0]);
  const rest=play(some,120);
  assert.deepEqual(rest.burns.map(row=>row.id),['lamp-shelter','lamp-falls','lamp-yard','lamp-foot']);
  assert.equal(rest.heard.filter(row=>row.sound==='shake').length,4);
});

test('what she lit is remembered for the way home and not saved; unknown means all of them burn',()=>{
  const markers=lit=>PASS.lamps.map(({id})=>({id,type:'rest',collected:lit.includes(id)}));
  assert.equal(lampsLeft(),null);
  const unknown=createRoadHome({lit:lampsLeft()}),{burns,heard}=play(unknown,70);
  assert.equal(burns.length,0);
  assert(heard.length>8&&heard.every(row=>row.sound==='walk'),'he only walks by');
  const battle={honroStage:1,honroMarkers:markers(['lamp-foot'])},saved=JSON.stringify(battle);
  keepLamps(battle);
  assert.deepEqual([...lampsLeft()],['lamp-foot']);
  assert.equal(JSON.stringify(battle),saved);
  keepLamps({honroStage:5,honroMarkers:markers(order)});
  assert.deepEqual([...lampsLeft()],['lamp-foot'],'another chapter has no say in it');
});

test('on any later evening he is home: the lamps burn, no one walks, nothing rings',()=>{
  const home=createRoadHome({lit:[],gone:true}),{burns,heard}=play(home,30);
  assert.equal(burns.length+heard.length,0);
  assert.deepEqual(home.now.level,order.map(()=>1));
  assert.equal(home.now.man,null);
  assert(overTheBrow>50);
});

test('she can walk from the ledge to the fire, and sits before the chapter speaks',async()=>{
  const packet=JSON.parse(gunzipSync(await readFile(new URL('../'+cteCampaignPacketPath(2),import.meta.url))));
  const world=createWorldCombat(cteCampaignMap(packet,packet.campaign.manifest),packet);
  const layout=placeMapRest(packet,world,['archer']),{arrival}=layout,seat=layout.actors.get('archer');
  assert.equal(arrival.cls,'archer');
  const [to]=arrival.points,from=arrival.points.at(-1);
  assert(Math.hypot(to.x-seat.x,to.y-seat.y)<.7,'the walk ends at her log');
  assert(arrival.length>1&&arrival.length<4,'a few steps: '+arrival.length);
  // placeMapRest refuses blocked steps; what is left is one even stretch.
  arrival.points.slice(1).forEach((at,i)=>assert(Math.abs(at.z-arrival.points[i].z)<.08&&Math.abs(at.z-layout.floor(at.x,at.y).z)<.02));
  assert(homecoming.walk[1]<homecoming.sit[0]&&homecoming.sit[1]<homecoming.settled);
  assert(minute.turn+homecoming.sit[1]<minute.line,'she sits before the line');
  // Standing there she has her back to us, and the pass is before both of us.
  for(const aspect of [16/9,844/390,390/844]){
    const {eye:[x,y],target,fov}=restCameraPose(layout,aspect),view=Math.atan2(target[0]-x,target[1]-y);
    const off=yaw=>Math.abs(Math.atan2(Math.sin(yaw-view),Math.cos(yaw-view)));
    const edge=Math.atan(Math.tan(fov*Math.PI/360)*aspect);
    assert(off(arrival.look)<1,'her back is to the lens: '+off(arrival.look));
    assert(off(Math.atan2(from.x-x,from.y-y))<edge);
    const seen=road.filter(lamp=>off(Math.atan2(lamp.x-x,lamp.y-y))<edge).length;
    assert(seen>=(aspect<1?4:order.length),aspect.toFixed(2)+' shows '+seen+' lamps');
  }
});
