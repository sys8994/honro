import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {advanceRest,restGesture,restIdle,restSeats,showRestLight} from '../src/rest-idle.mjs';
import {compileRestMetadata,placeMapRest,restCameraPose,visibleWatchPath} from '../src/rest-layout.mjs';
import {tavernSeatPose} from '../src/cutscene-poses.mjs';
import {matchesCteCampaignPacket,campaign} from '../src/cte/campaign-pilot.mjs';

const packet=async id=>JSON.parse(gunzipSync(await readFile(new URL(`../data/cte-act1-${String(id).padStart(2,'0')}-world3d.json.gz`,import.meta.url))));

test('every campaign camp uses natural relief and class-owned positions in the same left-to-right order',async()=>{
  for(const stage of [3,4,5,6,7,8,9]){
    const data=await packet(stage),spatial=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
    const order=['archer','mage','occultist','knight'];
    const rest=placeMapRest(data,spatial,order),reverse=placeMapRest(data,spatial,[...order].reverse());
    assert.deepEqual(rest.actors,reverse.actors,`stage ${stage} recruitment ordering cannot move roles`);
    const [x,y]=rest.rest.center;
    assert(rest.logSeats.has('mage'),'Damheo has a real seat descriptor');
    if(stage===8)assert.equal(rest.logSeats.size,4);
    for(const seat of rest.logSeats.values()){
      assert.equal(seat.pose.hip.y,seat.z+2*seat.radius+.105);
      for(const foot of seat.pose.feet)assert.equal(foot.y,rest.floor(foot.x,foot.z).z+.069);
      for(const other of rest.logSeats.values())if(other!==seat)
        assert(Math.hypot(seat.x-other.x,seat.y-other.y)>(seat.length+other.length)/2);
    }
    if(stage===9){
      const archer=rest.logSeats.get('archer').stand,mage=rest.logSeats.get('mage');
      assert(archer&&Math.hypot(archer.x-mage.x,archer.y-mage.y)>1.5,
        'standing beside the log keeps Seolo clear of the seated mage');
    }
    const heights=[];
    for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)heights.push(rest.floor(x+dx,y+dy).z);
    assert(Math.max(...heights)-Math.min(...heights)>.08,`stage ${stage} camp is not a flattened pad`);
    for(const [width,height] of [[960,640],[390,844],[844,390]]){
      const pose=restCameraPose(rest,width/height),[ex,ey,ez]=pose.eye,[tx,ty,tz]=pose.target;
      const camera=new THREE.PerspectiveCamera(pose.fov,width/height,.08,200);
      camera.position.set(ex,ez,ey);camera.lookAt(tx,tz,ty);camera.updateMatrixWorld();
      const project=p=>new THREE.Vector3(p.x,p.z+.7,p.y).project(camera);
      if(stage===7)assert(visibleWatchPath(rest,camera,rest.stroll),'the walk still starts in frame beside the log');
      if(stage===8){
        const path=visibleWatchPath(rest,camera);
        // The woods may leave no walk in the picture. One that is in it is long enough to be a walk.
        if(path)assert(path.length>=1.5&&path.length<=2);
        for(const p of path?.points??[]){
          assert(Math.hypot(p.x-rest.campfire.x,p.y-rest.campfire.y)>.95);
          assert(Math.hypot(p.x-rest.departure.x,p.y-rest.departure.y)>.75);
          assert.equal(p.z,rest.floor(p.x,p.y).z);
        }
        assert(!visibleWatchPath({...rest,sweep:()=>true},camera));
      }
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
      assert.deepEqual(recruited.actors.get(cls),rest.actors.get(cls),stage+' a missing companion keeps each remaining role in its slot');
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
    const previous={honroStage:id,tvCteCampaign:campaign.entry(id).campaign,tvCteMapId:data.cte.mapId,tvElevationRevision,tvCteBindingRevision};
    assert.equal(matchesCteCampaignPacket(previous,data),false,'pre-morphology battle needs a chapter restart');
    assert.ok(matchesCteCampaignPacket({...previous,tvElevationRevision:data.elevationRevision,
      tvCteBindingRevision:data.campaign.bindingRevision},data));
    if(id===10){
      assert(layout.journal);
      assert.equal(layout.campfire,null);
      assert.equal(layout.logSeats.size,0);
      assert.equal(layout.watchPaths.length,0);
      assert.equal(layout.rest.departureMode,'direct');
    }else{
      const seat=layout.logSeats.get('archer');
      assert(layout.campfire&&seat?.cls==='archer');
      const log={...seat,rotation:seat.heading,visual:{act1Model:{solid:[seat.length,2*seat.radius,2*seat.radius],scale:1}}};
      assert(tavernSeatPose(log,{x:seat.x,z:seat.y},seat.heading,layout.floor));
      // The funeral is found across the river, never from the camp: the ground
      // hides it, or it is behind the lens however far that is turned.
      for(const aspect of [21/9,960/640,390/844]){
        const {eye:[x,y,z],target,fov}=restCameraPose(layout,aspect),view=Math.atan2(target[0]-x,target[1]-y);
        const edge=Math.atan(Math.tan(fov*Math.PI/360)*aspect)+.30;
        for(const slot of ['procession','leadBearer','rearBearer','priest','family']){
          const [ax,ay]=data.campaign.manifest.anchors[slot],az=spatial.support(ax,ay).z,off=Math.atan2(ax-x,ay-y)-view;
          assert(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))>edge+.2||
            spatial.collision.sweep({x,y,z},{x:ax,y:ay,z:az+1.2},0,face=>face.kind!=='water'),slot);
        }
      }
    }
  }
});

test('watch duty pauses in place, sits back down and yields to a different companion',()=>{
  const knight={entry:{kind:'hwigyeom',root:new THREE.Group()},face:0,locomotion:{strideM:1.2},
    seated:{},site:{kind:'hwigyeom',phase:.5,seatRole:'log',x:0,z:0,height:0}};
  const mage={site:{kind:'damheo',phase:.3,seatRole:'log'},seated:{}};
  const cast=new Map([['mage',mage],['knight',knight]]),scene=restIdle(.9);
  scene.next=.1;scene.random=()=>.5;
  const path={points:[{x:0,y:.5,z:0},{x:1.67,y:.5,z:0}],length:1.67,heading:Math.PI/2};
  const step=(count,blocked=false,quiet=false)=>{
    for(let i=0;i<count;i++)advanceRest(scene,cast,.05,blocked,quiet,path);
    const subject={clip:'Sit'};
    restGesture(knight,scene,subject,{gestures:[]},null,0,0,quiet);
    return subject;
  };
  step(100,false,true);
  assert.equal(scene.time,0);
  assert.equal(step(70).blend.name,'Walk');
  const position=knight.entry.root.position.clone();
  assert(position.x>0&&position.x<path.length);
  assert.equal(step(80,true).blend.amount,0);
  assert.deepEqual(knight.entry.root.position,position);
  assert.equal(step(138).clip,'Sit');
  assert(knight.entry.root.position.length()<1e-6);
  step(5);
  assert.equal(scene.actor,null);
  step(46);
  assert.equal(scene.actor,mage);
  assert.equal(scene.path,null);
});

test('chapter posture and action draws respect the story, cast and available routes',()=>{
  const roles=['archer','mage','knight','occultist'];
  const patterns=new Set(),solo=new Set(),singleSeats=new Set();
  for(let i=0;i<100;i++){
    for(const stage of [1,2,3,6,7,8,9,10]){
      const scene=restIdle(i/100,stage);
      const roster=roles.slice(0,stage<=2?1:stage<=6?2:stage===7?4:3);
      const seats=restSeats(scene,new Map(roster.map(k=>[k,{stand:true}])));
      if(stage===2)singleSeats.add(seats.size);
      if(stage===10||stage===1)assert.equal(seats.size,0);
      if([3,7,8,9].includes(stage))assert(seats.size>0&&seats.size<roster.length);
      const cast=new Map(roster.map(k=>[k,{seated:stage===1||seats.has(k),locomotion:{}}]));
      const series=[];
      for(let j=0;j<5;j++){
        scene.time=Math.max(scene.end??0,scene.next);
        advanceRest(scene,cast,0,false,false,null);
        advanceRest(scene,cast,2.1,false,false,null);
        if(!scene.actor)continue;
        const name=scene.action;
        if(stage===1)solo.add(name);
        if(stage===8||stage===9)assert(!['stretch','nap','stone','mark','leaves','flame'].includes(name));
        if(stage===10)assert(['scan','listen'].includes(name));
        assert(!scene.path);
        series.push(roster.find(k=>cast.get(k)===scene.actor));
      }
      if(stage===7)patterns.add(series.slice(0,3).join());
    }
  }
  assert.equal(singleSeats.size,2);
  assert.deepEqual([...solo].sort(),['host','shift']);
  assert(patterns.size>4);
  const empty=restIdle(0,6);
  advanceRest(empty,new Map(),5,false,false,null);
  assert(!empty.actor&&empty.next>5);
});

test('tree play requires Sodan standing, a clear route and a playful visit',()=>{
  const tree={tree:{x:1,y:1,z:0}},actor={locomotion:{}};
  const visit=(stage,seated,path)=>{
    const scene=restIdle(.1,stage);
    scene.tree=path;scene.random=()=>.98;
    actor.seated=seated;
    advanceRest(scene,new Map([['occultist',actor]]),10,false,false);
    return scene;
  };
  assert.equal(visit(7,false,tree).path,tree);
  assert.equal(visit(7,false,null).action,'flame');
  assert.notEqual(visit(7,true,tree).action,'tree');
  assert.notEqual(visit(9,false,tree).action,'tree');
});

test('only a nearby mark ahead of Sodan diverts the palm light, which then returns',()=>{
  const palm=new THREE.Object3D(),camera=new THREE.PerspectiveCamera();
  palm.position.set(0,1,.4);
  const sodan={site:{x:0,z:0,height:0,phase:0},face:0,entry:{kind:'sodan'},palm,
    effect:{position:new THREE.Vector3(),quaternion:new THREE.Quaternion(),scale:new THREE.Vector3(),
      material:{uniforms:{uAlpha:{},uTime:{},uPower:{}}}}};
  const mark=new THREE.Vector3(1,1,1.4),mage={effect:{position:mark}};
  function visit(include,layout){
    const scene=restIdle(.1,15),cast=new Map();
    scene.layout=layout;
    if(include)cast.set('mage',mage);
    cast.set('occultist',sodan);
    scene.random=()=>.99;
    advanceRest(scene,cast,4,false,false);
    assert.equal(scene.action,'flame');
    const at=(age,quiet=false)=>{
      scene.time=scene.start+age;
      restGesture(sodan,scene,{}, {gestures:[]},null,0,0,quiet);
      showRestLight(sodan,camera,scene.time);
      return sodan.effect.position.clone();
    };
    return {scene,at};
  }
  const {scene,at}=visit(true);
  assert.equal(scene.partner,mage);
  const close=at(3.45),startled=at(3.96),home=at(4.65);
  assert.ok(close.x>.6&&close.distanceTo(mark)<.5);
  assert.ok(startled.y>close.y+.3&&startled.x<close.x);
  assert.equal(home.x,palm.position.x);
  assert.equal(home.z,palm.position.z);
  at(3.45,true);
  assert.equal(sodan.effect.visible,false);
  assert.equal(visit(false).at(3.45).x,-.34);
  const between={x:.56,y:.96,z:0};
  for(const layout of [{campfire:between},{practice:between},{visual:{first:()=>between}},{sweep:()=>true}]){
    const alone=visit(true,layout);
    assert.equal(alone.scene.partner,null);
    assert.equal(alone.at(3.45).x,-.34);
  }
  let probes=0;
  const open=visit(true,{campfire:{x:2,y:2},sweep:()=>{probes++;return false;}});
  assert.equal(open.scene.partner,mage);
  open.at(3);open.at(4);
  assert.equal(probes,1);
  mark.z=-1;
  assert.equal(visit(true).scene.partner,null);
  mark.z=4;
  assert.equal(visit(true).scene.partner,null);
});

test('a camp under a roof stands on its own floor',async()=>{
  const data=await packet(4),open=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
  // A long road out climbs far above the camp; a cave camp leaves by its own floor.
  delete data.campaign.rest.route;
  const cast=['archer','mage','knight','occultist'],site=placeMapRest(data,open,cast);
  const z=site.campfire.z,roof=z+7;
  // Rock over everything, walkable on top: what a cave's upper level looks like.
  const vaulted=Object.create(open,{support:{value:(x,y,ceiling,accept)=>ceiling>roof?
    {x,y,z:roof,kind:'terrain',landable:true,surfaceId:'upper'}:open.support(x,y,ceiling,accept)}});
  assert.throws(()=>placeMapRest(data,vaulted,cast),/No dry, visible/);
  const {rest:own}=data.campaign,at=extra=>placeMapRest({...data,campaign:{...data.campaign,rest:{...own,...extra}}},vaulted,cast);
  assert.deepEqual(at({z,surfaceId:site.floor(site.campfire.x,site.campfire.y).surfaceId}).actors,site.actors);
  assert.throws(()=>at({z,surfaceId:'upper'}),/No dry, visible/);
});

test('an act 2 camp is found by its own folder and carries its height',()=>{
  const locations=[{id:'rest-act2-04',name:'돌집 앞마당',rect:{x:0,y:0,width:8,height:8}}];
  const manifest=rest=>({anchors:{start:[20,4]},rest});
  const rest=compileRestMetadata(14,locations,manifest({center:[4,4],z:-12.5,surfaceId:'ground'}),[]);
  assert.deepEqual([rest.id,rest.name,rest.z,rest.surfaceId,rest.stage],['rest-act2-04','돌집 앞마당',-12.5,'ground',14]);
  assert.throws(()=>compileRestMetadata(14,locations,manifest({center:[4,4],surfaceId:'ground'}),[]),/Invalid rest height/);
  const moods=Array.from({length:10},(_,i)=>restIdle(0,11+i).mood);
  assert(moods.every(Boolean)&&new Set(moods).size>3);
});
