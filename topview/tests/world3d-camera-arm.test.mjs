import assert from 'node:assert/strict';
import test from 'node:test';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {cameraArm,rearArtilleryEye} from '../src/world3d-view.mjs';
import {createLand} from '../src/world3d-land.mjs';
import {createCameraCutaway,tacticalCutawayTarget,layeredCameraFloor,observedLayer,openSky,sightHidden,sightGrazes,structureBetween,earthen} from '../src/world3d-camera-cutaway.mjs';
import {THREE} from '../characters/world-api.mjs';
import {artilleryCameraPitch,cameraSeesBody,actingFieldUnit,actingMarkerAnchor,unitAt} from '../src/tactical-camera.mjs';
import {followField} from '../src/field-camera.mjs';
import {encounterCues,encounterEdge,followEncounter,observeEncounter,suspendEncounter} from '../src/encounter-camera.mjs';
import {spriteSize} from '../src/body.mjs';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

function field(surfaces){
  return buildWorldCollision({bounds:[0,0,10,10],collision:{version:1,surfaces}});
}
const floor={id:'floor',kind:'ground',landable:true,points:[0,0,0,10,0,0,0,10,0]};
const wall=x=>({id:'cliff',kind:'cliff',landable:false,points:[x,0,0,x,10,0,x,0,8,x,10,0,x,10,8,x,0,8]});

test('rear and chase eyes can cross a field edge or corner',()=>{
  const collision=field([floor]), engine={sweepTerrain:collision.sweep};
  const start={x:.8,y:.65,z:1.35};
  const rear=rearArtilleryEye(engine,start,-Math.PI*.75);
  assert.ok(rear.position.x<0&&rear.position.z<0&&!rear.cutaway);
  for(const arm of [4.75,8.075,3.05]){
    const eye=cameraArm(engine,start,-Math.PI*.75,arm,.65,1.45,1.1);
    assert.ok(eye.x<0&&eye.z<0);
  }
  assert.ok(cameraArm(engine,start,0,4.75,.65,1.45,1.45).z>start.y);
  assert.ok(cameraArm(engine,start,Math.PI/2,4.75,0,1.45,1.45).x>start.x);
  assert.equal(collision.support(-1,-1),undefined);
  assert.equal(cameraArm(engine,start,NaN,4.75,.65,1.45,1.45),null);
});

test('real cliffs still shorten the arm or block an unsafe eye',()=>{
  const start={x:2,y:3,z:1.35};
  const near=field([floor,wall(2.6)]),far=field([floor,wall(5)]);
  assert.equal(cameraArm({sweepTerrain:near.sweep},start,Math.PI/2,4.75,0,1.45,1.45),null);
  const eye=cameraArm({sweepTerrain:far.sweep},start,Math.PI/2,4.75,0,1.45,1.45);
  assert.ok(eye.x>4&&eye.x<4.74);
});

test('rear aim keeps the same lens across obstacles and mirrors only the shoulder offset',()=>{
  const start={x:2,y:3,z:1.35},yaw=Math.PI/2;
  const clear=rearArtilleryEye({sweepTerrain:field([floor]).sweep},start,yaw);
  assert.equal(clear.cutaway,false);
  for(const x of [2.6,5]){
    const near=field([floor,wall(x)]),e={sweepTerrain:near.sweep};
    const right=rearArtilleryEye(e,start,yaw,undefined,'right');
    const left=rearArtilleryEye(e,start,yaw,undefined,'left');
    assert.equal(right.cutaway,true);
    assert.equal(left.cutaway,true);
    assert.deepEqual(right.position,clear.position);
    assert.ok(right.position.x>x);
    assert.equal(left.position.x,right.position.x);
    assert.equal(left.position.y,right.position.y);
    assert.ok(Math.abs(left.position.z+right.position.z-2*start.y)<1e-10);
  }
});

test('the cutaway leaves the actor floor, forward terrain and off-axis instances opaque',()=>{
  const mask=createCameraCutaway();
  const eye=new THREE.Vector3(0,2,-5),target={point:new THREE.Vector3(0,1.35,0),floor:.12,yaw:Math.PI};
  mask.update(eye,target,1,1,.2,false);
  assert.ok(mask.faded(0,1.6,-2));
  assert.ok(mask.faded(0,1.6,-2,true),'the rear artillery mask still opens rock');
  for(const [x,y,z] of [[0,0,-2],[0,1.4,.3],[0,2,-6],[3,1.6,-2]])assert.equal(mask.faded(x,y,z),false);
  mask.update(eye,target,1,0,.2,false);
  assert.equal(mask.faded(1.35,2,-4.6),false);
  mask.update(eye,null);
  assert.equal(mask.faded(0,1.6,-2),false);
});

test('enemy bars follow partial body visibility across a real finite wall and the active cutaway',()=>{
  const eye={x:1,y:3,z:1.4};
  const samples=[.15,.8,1.7].map(z=>({x:5,y:3,z}));
  const blocked=field([floor,wall(2.6)]);
  assert.equal(cameraSeesBody(blocked,eye,samples),false);
  const shortWall=wall(2.6);
  shortWall.points=shortWall.points.map((value,i)=>i%3===2?value/8:value);
  assert.equal(cameraSeesBody(field([floor,shortWall]),eye,samples),true);
  assert.equal(cameraSeesBody(blocked,eye,samples,()=>true),true);
  assert.equal(cameraSeesBody(field([floor]),eye,samples),true);
});

test('high artillery aim visibly raises the camera instead of retaining the old floor clamp',()=>{
  const angles=[-30,0,40,60,80];
  const pitches=angles.map(angle=>artilleryCameraPitch(angle));
  for(let i=1;i<pitches.length;i++)assert.ok(pitches[i]<pitches[i-1]);
  // CAMERA_BOUNDS: the upward shoulder pitch saturates at about 12° to
  // keep the lens above the floor; it does not follow the ballistic elevation.
  assert.ok(pitches.at(-1)<-10*Math.PI/180&&pitches.at(-1)>-12*Math.PI/180);
  assert.ok(pitches[0]>24*Math.PI/180&&pitches[0]<34*Math.PI/180);
});

test('turn markers resolve the actual ally and summon queue actor independently of the player active id',()=>{
  const units=[{id:'player'},{id:'ally'},{id:'summon'}],e={active:units[0],b:{units,phase:'ally',
    honroState:{allyQueue:{ids:['ally'],index:0}},summonTurn:{queue:['summon'],index:0}}};
  assert.equal(actingFieldUnit(e).id,'ally');
  e.b.phase='summon';assert.equal(actingFieldUnit(e).id,'summon');
  e.b.phase='enemy';e.active=units[1];assert.equal(actingFieldUnit(e).id,'ally');
});

test('a large actor keeps its upper marker below the real HUD in a short landscape viewport',()=>{
  const cover=[{left:60,right:570,bottom:50},{left:12,right:325,bottom:112}];
  const marker=actingMarkerAnchor({x:400,y:-20,depth:4},{x:400,y:215,depth:5},844,284,cover);
  assert.ok(marker.y-32>50);assert.ok(marker.y<215);assert.notEqual(marker.x,400);
  assert.ok(actingMarkerAnchor({x:200,y:70,depth:4},{x:200,y:250,depth:5},844,284,cover).y-32>112);
  assert.equal(actingMarkerAnchor({x:400,y:-90,depth:4},{x:400,y:-10,depth:5},844,284,cover),null);
});

test('the recorded native01 head and full stroked acting arrow stay clear of the upper live bark',()=>{
  // Actual run5 first native camera/foot/head and unchanged 416.36 x78px card.
  const camera=new THREE.PerspectiveCamera(38,960/530,.08,200);
  camera.position.fromArray([11.464418319654236,6.620519277211273,53.173129803982306]);
  camera.lookAt(11.464418319654236,.1833499999999999,46.02392904463748);camera.updateMatrixWorld();
  const project=z=>{
    const point=new THREE.Vector3(11.2,z,46.8).project(camera);
    return {x:(point.x+1)*480,y:(1-point.y)*265,depth:10};
  };
  const head=project(.18335+spriteSize('seolo')/40+.3),foot=project(.18335);
  const bark={left:271.8203125,right:688.1796875,top:60,bottom:138};
  const marker=actingMarkerAnchor(head,foot,960,530,[{left:64,right:684,top:10,bottom:54},bark]);
  assert.ok(203.9947224184612>bark.bottom+6,'actual model head has clear space below the card');
  assert.ok(marker.y-33>=bark.bottom+6,'the complete 5px stroked arrow clears the actual card');
  assert.ok(marker.y+3<203.9947224184612,'the arrow remains above the actual model head');
});

test('a live card below an actor cannot drag its upper marker down toward the footer',()=>{
  const head={x:460,y:170,depth:4},foot={x:460,y:310,depth:5};
  const marker=actingMarkerAnchor(head,foot,960,530,[{left:272,right:688,top:330,bottom:408}]);
  assert.deepEqual(marker,{x:460,y:166});
});

test('a group holds its shot across actors and attack IDs, with manual and story priority',async()=>{
  const before=globalThis.HonroAttackCamera;
  try{
    vm.runInThisContext(await readFile('shared/runtime/attack-camera.js','utf8'));
    const first={id:'foe-1',x:100,y:100,h:80,hp:100,side:1};
    const second={...first,id:'foe-2',x:125};
    const group={members:[first.id,second.id],solo:false},actions=group.members.map(owner=>({owner,state:'ready'}));
    const e={usesWorldCombat:true,active:first,enemyGroup:group,combat3d:{scale:40},unit:id=>[first,second].find(u=>u.id===id),
      actorWorld:u=>({x:u.x/40,y:u.y/40,z:0}),enemyGroupTarget:()=>null,b:{round:2,side:1,phase:'enemy',
        units:[first,second],active:first.id,projectiles:[],enemyTurn:{groups:[group],cursor:0,actions}}};
    const scene={x:100,y:100,cx:100,cy:100,scale:1,zoomLevel:1,reducedMotion:{matches:false},
      fieldCoverage:()=>({coverage:1,occluded:false}),currentLens:()=>({elevation:0}),
      placeCamera(x,y){this.x=this.cx=x;this.y=this.cy=y;}};
    const projection={forward:(x,y)=>({x,y}),inverse:(x,y)=>({x,y})};
    const camera=globalThis.HonroAttackCamera;
    camera.prime(scene,e.b);
    followField(scene,e,1/30,projection,960,640);
    assert.equal(scene.fieldCameraTransition,'HOLD');
    assert.equal(scene.fieldCameraOwner,'encounter');
    e.active=second;e.b.active=second.id;e.b.shot++;e.b.projectiles=[{owner:second.id}];
    followField(scene,e,1/30,projection,960,640);
    assert.equal(scene.x,100);
    camera.manual(scene,true);scene.x=-500;
    followField(scene,e,1/30,projection,960,640);
    assert.equal(scene.fieldCameraOwner,'manual');assert.equal(scene.x,-500);
    scene.cutscene={camera:()=>true};
    followField(scene,e,1/30,projection,960,640);
    assert.equal(scene.fieldCameraOwner,'cutscene');
  }finally{
    globalThis.HonroAttackCamera=before;
  }
});

test('newcomers with a scene of their own are not cut in under the words before it',()=>{
  const before=globalThis.HonroReinforcementCamera,calls=[];
  globalThis.HonroReinforcementCamera={active:()=>false,checkpoint(){},interrupt:()=>calls.push('left out'),update:()=>{calls.push('looked for');return true;}};
  try{
    const u={id:'hero',x:100,y:100,h:80,hp:100,side:0};
    const e={active:u,b:{round:1,side:0,phase:'transition',units:[u],projectiles:[],honroState:{}}};
    const scene={x:100,y:100,cx:100,cy:100,scale:1,storyFrame:{},reducedMotion:{matches:false},placeCamera(){}};
    const projection={forward:(x,y)=>({x,y}),inverse:(x,y)=>({x,y})};
    const step=queue=>{calls.length=0;e.b.honroState.storyQueue=queue;followField(scene,e,1/30,projection,960,640);return calls.join();};
    const arrival=['설오','……',{reinforcementIds:['event-1']}];
    assert.equal(step([arrival]),'left out,looked for');
    assert.equal(step([['설오','……',{}]]),'looked for');
    assert.equal(step([]),'looked for');
    scene.storyFrame=null;
    assert.equal(step([arrival]),'looked for','with nobody speaking the field shows them as before');
  }finally{
    globalThis.HonroReinforcementCamera=before;
  }
});

test('field grammar uses projected distance and dialogue reverse shots stay on one side of the axis',async()=>{
  const {fieldTransition}=await import('../src/encounter-camera.mjs');
  assert.equal(fieldTransition(1,0,false),'HOLD');
  assert.equal(fieldTransition(.5,.25,false),'PAN');
  assert.equal(fieldTransition(.5,.25,true),'REFRAME');
  assert.equal(fieldTransition(.5,1.3,true),'CUT');
  assert.equal(fieldTransition(.5,.1,false,true),'CUT');
  const {dialogueEye}=await import('../src/world3d-view.mjs');
  const first={x:3,y:1},second={x:9,y:13};
  const side=p=>Math.sign((second.x-first.x)*(p.y-first.y)-(second.y-first.y)*(p.x-first.x));
  assert.equal(side(dialogueEye(first,second,true,1,2,1)),1);
  assert.equal(side(dialogueEye(first,second,false,1,2,1)),1);
});


test('a resting enemy group holds, a travelling pack is followed continuously, and a distant handoff is cued',t=>{
  let time=0;
  t.mock.method(performance,'now',()=>time);
  const f=encounterFixture();
  f.sample(time);
  assert.equal(f.scene.fieldCameraTransition,'HOLD');
  assert.equal(f.scene.cx,0);
  for(const u of f.units.slice(0,3))u.world.x+=34;
  f.sample(time=150);
  // The pack is followed from the first sample that sees it leave, not after it has left the screen.
  assert.equal(f.scene.fieldCameraTransition,'PAN');
  let last=f.scene.cx;
  assert.ok(last>0&&last<35);
  for(let i=0;i<8;i++){
    f.sample(time+=33);
    assert.ok(f.scene.cx>last&&f.scene.cx<35);
    last=f.scene.cx;
  }
  while(time<4000)f.sample(time+=33);
  assert.ok(Math.abs(f.scene.cx-35)<.5);
  assert.equal(f.scene.fieldCameraTransition,'HOLD');
  const camera=f.scene.cx;
  f.e.b.enemyTurn.cursor++;
  for(const u of f.units.slice(0,3))u.world.x+=140;
  f.sample(time+=10);
  assert.equal(f.scene.fieldCameraTransition,'CUT');
  assert.equal(f.scene.cx,camera);
  assert.equal(encounterCues(f.scene,f.e,time)[0].kind,'direction');
  const right=encounterEdge({depth:-2,right:4,down:-.5},100,80);
  assert.ok(right.x>50&&right.y>40);
  f.sample(time+=210);
  assert.ok(f.scene.cx>150);
  assert.equal(encounterCues(f.scene,f.e,time).length,0);
  suspendEncounter(f.scene);
  f.sample(time+=80,120);
  assert.equal(f.scene.fieldCameraTransition,'HOLD');
});

test('the engagement frame holds attacker and victim together, narrows to the victim when the lens cannot, and returns the player zoom',async t=>{
  const {enterActor}=await import('../src/encounter-camera.mjs');
  let time=0;
  t.mock.method(performance,'now',()=>time);
  const f=encounterFixture(),[a,, ,far,victim]=f.units;
  victim.world.x=9;victim.side=0;
  f.e.enemyGroupTarget=()=>victim;
  f.sample(time);
  // Before any telegraph the intended victim is already part of the frame.
  assert.ok(f.framed.at(-1).includes(victim.id));
  a.aiAim={target:victim.id,angle:0,age:0};
  f.sample(time=150);
  assert.equal(f.scene.fieldCameraOwner,'encounter-impact');
  assert.deepEqual(f.framed.at(-1).slice(0,2),[victim.id,a.id]);
  // A victim the lens cannot hold with its attackers is framed alone rather than lost.
  a.aiAim={target:far.id,angle:0,age:0};far.side=0;
  f.fits=points=>points.length===1;
  f.sample(time=300);
  assert.deepEqual(f.framed.at(-1),[far.id]);
  assert.equal(f.scene.encounterHome.zoom,1);
  // The widened automated lens hands the player's own zoom back on their turn.
  f.scene.zoomLevel=.7;f.scene.fieldCoverage=()=>({coverage:1,occluded:false});
  const hero={id:'hero',hp:100,side:0,world:{x:0,y:0,z:0}};
  enterActor(f.scene,f.e,hero,'k',{forward:(x,y)=>({x,y}),inverse:(x,y)=>({x,y})},100,80);
  assert.equal(f.scene.cameraArrival.shot.to.zoom,1);
  assert.equal(f.scene.cameraArrival.shot.mode,'REFRAME');
  assert.equal(f.scene.encounterHome,null);
});

test('group flight prepares a result shot before damage and keeps real multi-contact receipts',t=>{
  let time=0;
  t.mock.method(performance,'now',()=>time);
  const f=encounterFixture(),[a,, ,target,second]=f.units;
  f.sample(time);
  f.e.b.enemyTurn.actions[0].state='flight';f.e.b.enemyTurn.actions[0].shot=1;
  f.e.b.projectiles=[{id:10,owner:a.id,shot:1,targetId:target.id,xyz:{x:14,y:0,z:1,vx:40,vy:0,vz:0}}];
  f.sample(time=210);
  assert.equal(f.scene.fieldCameraOwner,'encounter-impact');
  assert.equal(encounterCues(f.scene,f.e,time)[0].kind,'direction');
  assert.equal(f.scene.encounterFrame.events.size,0);
  f.sample(time=410);
  assert.ok(f.scene.cx>120);
  const hit=(u,actual)=>observeEncounter(f.scene,f.e,{name:'worldDamage',xyz:u.world,hit:{targetId:u.id,owner:a.id,shot:1,actual}});
  observeEncounter(f.scene,f.e,{type:'encounterContact',kind:'contact',xyz:target.world,targetId:target.id});
  hit(target,27);second.hp=0;hit(second,9);
  f.e.worldBodies={motionState:u=>u===target&&{forced:true,airborne:true,position:{...u.world,z:-2}}};
  observeEncounter(f.scene,f.e,{type:'encounterContact',kind:'terrain',xyz:{x:20,y:50,z:1},owner:a.id,shot:1});
  observeEncounter(f.scene,f.e,{type:'encounterContact',kind:'end',xyz:{x:70,y:80,z:1},owner:a.id,shot:2});
  f.sample(time=450);
  const cues=encounterCues(f.scene,f.e,time);
  assert.ok(cues.some(c=>c.outcome==='fall'&&c.damage===27));
  assert.ok(cues.some(c=>c.outcome==='death'&&c.damage===9));
  assert.ok(cues.some(c=>c.kind==='terrain'&&!c.damage));
  assert.ok(cues.some(c=>c.kind==='end'&&!c.damage));
  const left=encounterEdge({depth:2,x:-25,y:40},210,100,[{left:0,right:90,top:25,bottom:75}]);
  assert.ok(left===null||left.y<25||left.y>75);
  f.e.enemyGroup={solo:true};
  assert.deepEqual(encounterCues(f.scene,f.e,time),[]);
});

function encounterFixture(){
  const world=x=>({x,y:0,z:0});
  const units=[0,1,2,150,-130].map((x,i)=>({id:String(i),hp:100,world:world(x)}));
  const actions=units.slice(0,3).map(u=>({owner:u.id,state:'ready'}));
  const e={b:{session:1,round:1,enemyTurn:{actions,cursor:0},projectiles:[]},combat3d:{scale:1},
    enemyGroup:{solo:false},unit:id=>units.find(u=>u.id===id),actorWorld:u=>u.world};
  const projection={forward:(x,y)=>({x,y}),inverse:(x,y)=>({x,y})};
  const scene={x:0,y:0,scale:1,viewPitch:1,viewYaw:0,reducedMotion:{matches:false},zoomLevel:1,
    get cx(){return this.x;},get cy(){return this.y;}, currentLens:()=>({elevation:0}),
    fieldCoverage(points){return {coverage:points.filter(p=>Math.abs(p.world.x-this.cx)<=20).length/points.length,occluded:false};},
    frameCutscene(points){
      const x=points.reduce((sum,p)=>sum+p.world.x,0)/points.length;
      fixture.framed.push(points.map(p=>p.u?.id));
      return {x,y:0,z:0,zoom:this.zoomLevel,fit:fixture.fits(points)};
    }};
  const fixture={scene,e,units,framed:[],fits:()=>true,sample:(_,w=100)=>followEncounter(scene,e,projection,w,80)};
  return fixture;
}

test('the view returns from a scene near by in one move, and cuts back from another place',()=>{
  const u={id:'hero',x:0,y:0,h:80,hp:100,side:0},e={active:u,combat3d:{scale:100},b:{round:1,side:0,phase:'aim',units:[u],projectiles:[]}};
  const projection={forward:(x,y)=>({x,y}),inverse:(x,y)=>({x,y})};
  const first=(metres,width,cutscene=true)=>{
    const away=metres*100;
    const scene={x:away,y:0,scale:1.25,reducedMotion:{matches:false},placeCamera(x,y,zoom){Object.assign(this,{x,y,scale:zoom??this.scale});},
      storyTween:{kind:'static',released:true,cutscene,start:performance.now(),duration:450,from:{x:away,y:0,scale:1.25},to:{x:0,y:0,scale:1}}};
    followField(scene,e,1/60,projection,width,600);
    return [Math.round(scene.x),!!scene.storyTween];
  };
  // The same on a phone and on a wide desk screen, which shows six times as much ground.
  for(const width of [390,2560]){
    const [near,moving]=first(4,width);
    assert(near>380&&moving,'on its way');
    assert.deepEqual(first(33,width),[0,false]);
  }
  assert.equal(first(50,960,false)[1],true,'a wide view keeps closing in on whoever stands in it');
});

test('a result up the slope is watched at the height of whoever was hit, until the next turn begins',()=>{
  const hero={id:'hero',x:100,y:900,h:80,hp:100,side:0},foe={id:'foe',x:600,y:200,h:80,hp:0,dead:true,side:1};
  const e={usesWorldCombat:true,active:hero,combat3d:{scale:40},actorWorld:u=>({x:u.x/40,y:u.y/40,z:u===foe?4:0}),
    b:{round:1,side:0,phase:'review',units:[hero,foe],projectiles:[],reviewFocus:{x:foe.x,y:foe.y-foe.h*.7}}};
  const projection={forward:(x,y)=>({x,y}),inverse:(x,y)=>({x,y})};
  const watch=(frames,scene)=>{
    const heights=[];
    for(let i=0;i<frames;i++){
      followField(scene,e,1/60,projection,960,640);
      if(Number.isFinite(scene.artilleryTrackingZ))scene.focusHeight=scene.artilleryTrackingZ;
      heights.push(scene.artilleryTrackingZ);
    }
    return heights;
  };
  const lens=()=>({x:560,y:200,scale:1,focusHeight:5.5,reducedMotion:{matches:false},placeCamera(){}});
  let scene=lens(),heights=watch(50,scene);
  assert.equal(scene.fieldCameraOwner,'impact-review');
  assert.ok(heights.every((z,i)=>z>=4&&(!i||heights[i-1]-z<.3&&heights[i-1]>=z)),'it settles without a jump');
  assert.ok(Math.abs(heights.at(-1)-4)<.02);
  const {x,y}=scene,held=heights.at(-1);
  e.b.phase='transition';
  assert.deepEqual([...new Set(watch(10,scene))],[held]);
  assert.deepEqual([scene.x,scene.y],[x,y],'the blink between the turns does not pull it back to the shooter');
  // Nothing hit: it comes home to the one who loosed, at their own height.
  e.b.phase='review';e.b.reviewFocus={x:hero.x,y:hero.y-hero.h};
  assert.ok(Math.abs(watch(90,lens()).at(-1))<.02);
  // Nobody there: the ground at that place decides.
  e.b.reviewFocus={x:2000,y:2000};
  assert.equal(watch(1,lens())[0],undefined);
});

test('automated camera ownership returns 750ms after the actual gesture, within the same group',async()=>{
  const scope={performance:{now:()=>0}};
  vm.runInNewContext(await readFile('shared/runtime/attack-camera.js','utf8'),scope);
  const camera=scope.HonroAttackCamera,scene={},b={round:3,side:1,phase:'enemy',active:'foe'};
  const e={usesWorldCombat:true,b};
  camera.prime(scene,b);
  camera.manual(scene,true,500);
  camera.update(scene,e,'group',3000);
  assert.equal(camera.blocksFocus(scene),true);
  camera.endGesture(scene,3100);
  camera.begin(scene,'foe');
  camera.update(scene,e,'group',3849);
  assert.equal(camera.blocksFocus(scene),true);
  camera.update(scene,e,'group',3850);
  assert.equal(camera.blocksFocus(scene),false);
  assert.equal(scene.manual,false);

  b.side=0;b.phase='ally';
  camera.manual(scene,false,4000);
  camera.manual(scene,false,4550);
  camera.update(scene,e,'allied-group',5100);
  assert.equal(camera.blocksFocus(scene),true);
  camera.update(scene,e,'allied-group',5300);
  assert.equal(camera.blocksFocus(scene),false);

  b.phase='aim';
  camera.update(scene,e,undefined,5400);
  camera.manual(scene,false,5500);
  camera.update(scene,e,undefined,6500);
  assert.equal(camera.blocksFocus(scene),true);
});

test('an entry shot acknowledges actual displayed coverage and yields to manual or reduced motion',async t=>{
  const {groupEntryReady}=await import('../src/encounter-camera.mjs');
  let now=0;
  t.mock.method(performance,'now',()=>now);
  const u={id:'npc',x:2100,y:100,h:80,hp:100,side:2};
  const request={key:'turn:3:ally:1',members:[u.id],phase:'ally',solo:true};
  const e={b:{round:3,side:0,phase:'ally',active:u.id,units:[u],projectiles:[]},usesWorldCombat:true,active:u,
    automatedEntry:request,combat3d:{scale:40},unit:()=>u,actorWorld:()=>({x:50,y:3,z:0})};
  const scene={x:100,y:100,cx:100,cy:100,scale:1,zoomLevel:1,reducedMotion:{matches:false},viewport:{w:960,h:640},
    fieldCoverage(){return {coverage:this.cx>2000?1:0,occluded:false};},
    currentLens:()=>({elevation:0}),frameCutscene:()=>({x:2100,y:100,zoom:1,z:0}),
    placeCamera(x,y){this.x=this.cx=x;this.y=this.cy=y;}};
  const projection={forward:(x,y)=>({x,y}),inverse:(x,y)=>({x,y})};
  assert.equal(groupEntryReady(scene,e,request),false);
  followField(scene,e,1/30,projection,960,640);
  assert.equal(scene.fieldCameraOwner,'encounter-entry');
  assert.equal(scene.fieldCameraTransition,'CUT');
  now=149;followField(scene,e,1/30,projection,960,640);
  assert.equal(groupEntryReady(scene,e,request),false);
  now=150;followField(scene,e,1/30,projection,960,640);
  assert.equal(groupEntryReady(scene,e,request),true);
  assert.equal(scene.cx,2100);
  scene.groupArrival=null;
  assert.equal(groupEntryReady(scene,e,request),true);
  scene.cx=100;scene.manual=true;
  assert.equal(groupEntryReady(scene,e,request),true);
  scene.manual=false;scene.reducedMotion.matches=true;
  assert.equal(groupEntryReady(scene,e,request),true);
});

test('tactical cutaway is gated by actual occlusion, independent of aim range, and does not change physics',()=>{
  // A canopy or roof prop opens round the actor; rock is the sight window's.
  const flat=(z,kind='prop')=>({id:'roof',kind,landable:false,points:[0,0,z,10,0,z,0,10,z,10,0,z,10,10,z,0,10,z]});
  const eye=new THREE.Vector3(1,11,1),foot={x:5,y:5,z:0},height=2;
  const clear=field([floor,flat(14)]),blocked=field([floor,flat(5)]);
  assert.equal(tacticalCutawayTarget(clear,eye,foot,height,.3),null);
  assert.equal(tacticalCutawayTarget(field([floor,flat(5,'ground')]),eye,foot,height,.3),null);
  const target=tacticalCutawayTarget(blocked,eye,foot,height,.3);
  assert.ok(target&&eye.distanceTo(target.point)>10.5);
  // Needles stand in no collision packet. A map that knows them opens the same mask, and the earth still does not.
  assert.deepEqual(tacticalCutawayTarget(clear,eye,foot,height,.3,(from,to)=>from.z===11&&Math.abs(to.z-1.2)<1e-9),target);
  assert.equal(tacticalCutawayTarget(clear,eye,foot,height,.3,()=>false),null);
  assert.equal(tacticalCutawayTarget(field([floor,flat(5,'ground')]),eye,foot,height,.3,()=>true),null);
  const mask=createCameraCutaway();mask.update(eye,target,1,0,.2,false);
  const hit=blocked.sweep({x:1,y:1,z:11},{x:5,y:5,z:1.2});
  assert.ok(hit);assert.ok(mask.faded(hit.point.x,hit.point.z,hit.point.y));
  // TCR-Q P1-02: the same mask never opens structural terrain, for drawing or picking.
  assert.equal(mask.faded(hit.point.x,hit.point.z,hit.point.y,'rock'),false);
  for(const kind of ['terrainBody','ground','cliff','bank'])assert.equal(mask.faded(hit.point.x,hit.point.z,hit.point.y,{kind}),false);
  for(const kind of ['prop','deck','bridgeTrim'])assert.equal(mask.faded(hit.point.x,hit.point.z,hit.point.y,{kind}),true);
  assert.equal(mask.faded(9,5,9),false);
  assert.equal(mask.faded(5,0,5),false);
  assert.deepEqual(blocked.sweep({x:1,y:1,z:11},{x:5,y:5,z:1.2}),hit);
  mask.update(eye,null);assert.equal(mask.active,false);
});
test('a free-space tactical eye below an actual compiled cave roof retains the lower floor',async()=>{
  const {buildCtePacket}=await import('../src/cte/map.mjs');
  const {createCteX3CaveLab}=await import('../editor/terrain-x3-labs.mjs');
  const c=buildWorldCollision(buildCtePacket(createCteX3CaveLab()));
  const spans=c.supportSpans(10,7.5);
  assert.ok(spans.length>=2);
  assert.equal(c.solidAt({x:10,y:7.5,z:2}),false);
  assert.equal(layeredCameraFloor(c,10,7.5,2).z,spans[0].z);
  assert.equal(tacticalCutawayTarget(c,new THREE.Vector3(9,2,7.5),{x:10,y:7.5,z:spans[0].z},1.75,.25),null);
  const inside={x:10,y:7.5,z:4};
  assert.equal(c.solidAt(inside),true);
  assert.ok(Math.abs(layeredCameraFloor(c,inside.x,inside.y,inside.z).z-spans.at(-1).z)<1e-6);
});

test('a real compiled cave: the focus keeps the observed layer, and the arm its length',async()=>{
  const {buildCtePacket}=await import('../src/cte/map.mjs');
  const {createCteX3CaveLab}=await import('../editor/terrain-x3-labs.mjs');
  const c=buildWorldCollision(buildCtePacket(createCteX3CaveLab()));
  const spans=c.supportSpans(10,7.5),low=spans[0].z,top=spans.at(-1).z;
  assert.ok(spans.length>=2&&top>low+2);
  // Manual exploration keeps the layer it is on; only an unknown height takes the top.
  assert.equal(observedLayer(spans,low+.4),low);
  assert.equal(observedLayer(spans,top+3),top);
  assert.equal(observedLayer(spans,undefined),top);
  assert.equal(observedLayer([],low),undefined);
  const start={x:10,y:7.5,z:low+.35},d=30,p=44*Math.PI/180;
  const end={x:10,y:7.5+Math.cos(p)*d,z:low+Math.sin(p)*d},roof={x:10,y:7.5,z:top+.35};
  assert.equal(sightHidden(c,end,[start]),true,'the hill over the cave floor opens');
  assert.equal(sightHidden(c,{...end,z:top+Math.sin(p)*d},[roof]),false,'nothing opens for someone on top of it');
  assert.equal(structureBetween(c,start,roof),true,'cave floor and roof top are separate layers');
  assert.equal(structureBetween(c,start,{...start,z:start.z+1}),false);
});

test('the sight window opens rock before the look point, inside its frame, and nothing else',()=>{
  const camera=new THREE.PerspectiveCamera(38,16/9,.1,200);
  camera.position.set(5,9,12);camera.lookAt(5,0,3);camera.updateMatrixWorld();
  const mask=createCameraCutaway(),depth=camera.position.distanceTo(new THREE.Vector3(5,0,3)),view=hidden=>({floor:0,depth,hidden});
  mask.look(camera,view(false),1,true);assert.equal(mask.active,false);
  mask.look(camera,view(true),.1,false);assert.equal(mask.window,.5,'it opens over a fifth of a second');
  mask.look(camera,view(true),1,true);assert.equal(mask.tactical,true);
  const rock={kind:'terrainBody'};
  assert.equal(mask.faded(5,4,7,rock),true,'rock between the eye and the floor');
  assert.equal(mask.faded(5,.1,3.5,rock),false,'the floor one stands on stays');
  assert.equal(mask.faded(5,2,0,rock),false,'the wall behind stays');
  assert.equal(mask.faded(10,4,7,rock),false,'the walls round the view stay');
  assert.equal(mask.faded(5,4,7,{kind:'ground'}),false,'without a height picture no slope opens');
  assert.equal(mask.faded(5,4,7,{kind:'prop'}),true,'what hangs overhead opens too');
  assert.equal(mask.faded(5,1.5,4,{kind:'prop'}),false,'what stands beside one does not');
  mask.look(camera,null,1,true);assert.equal(mask.active,false);
});

test('rock and earth keep the rear mask but skip the actor mask in the shader, and open by their role',()=>{
  const mask=createCameraCutaway(),compiled=role=>{
    const material=new THREE.MeshStandardMaterial();
    mask.install(material,role);
    const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <alphatest_fragment>'};
    material.onBeforeCompile(shader);
    return {key:material.customProgramCacheKey(),fragment:shader.fragmentShader};
  };
  const rock=compiled('rock'),earth=compiled('earth'),prop=compiled('prop');
  assert.equal(new Set([rock.key,earth.key,prop.key]).size,3);
  assert.match(earth.fragment,/!gl_FrontFacing/);assert.doesNotMatch(rock.fragment,/gl_FrontFacing/);
  assert.match(rock.fragment,/#define CUT_STRUCTURAL[\s\S]*cutOpen=cutOpen && cutRear\.w<=0\.0/);
  assert.doesNotMatch(prop.fragment,/#define CUT_STRUCTURAL/);
});

test('the shoulder view keeps the rise behind the actor while the eye looks over it, and opens it from inside',()=>{
  // Ground falls 1 m in 4 toward the actor at z=0 and stands level behind the eye.
  const at=(x,y)=>[x,y,Math.max(0,Math.min(1.5,y/4))],points=[];
  for(let y=-6;y<12;y++)points.push(...at(-9,y),...at(9,y),...at(9,y+1),...at(-9,y),...at(9,y+1),...at(-9,y+1));
  const land=createLand({collision:{surfaces:[{kind:'ground',points}]}},earthen),target={point:new THREE.Vector3(0,1.5,0),floor:.12,yaw:0};
  const seen=y=>{
    const mask=createCameraCutaway({clean:true,land});
    mask.update(new THREE.Vector3(0,y,4),target,1,0,.2,true);
    return [mask.faded(0,.8,2.4,'earth'),mask.faded(0,1.6,2.4,'rock'),mask.faded(0,1.6,2.4,'prop')];
  };
  assert.deepEqual(seen(2.1),[false,true,true],'the void under the ground stays covered; a rock and a post still open');
  assert.equal(seen(.6)[0],true,'an eye in the bank still finds the actor');
});
test('a slope before the look point opens where the played floor lies free behind it, and only there',()=>{
  // A bank 3 m high on the eye's side of a gully 4 m wide (y 0..4); the look point is in it.
  const quad=(x0,y0,x1,y1,za,zb)=>[x0,y0,za,x1,y0,za,x1,y1,zb,x0,y0,za,x1,y1,zb,x0,y1,zb];
  const packet={collision:{surfaces:[{kind:'ground',points:[...quad(0,0,20,4,0,0),...quad(0,4,20,4.4,0,3),...quad(0,4.4,20,20,3,3)]},{kind:'terrainBody',points:quad(0,0,20,20,30,30)}]}};
  const land=createLand(packet,earthen);
  assert.equal(land.height(10,2),0);assert.ok(Math.abs(land.height(10,12)-3)<1e-6,'rock bodies are no earth');
  const camera=new THREE.PerspectiveCamera(38,16/9,.1,200),aim=new THREE.Vector3(10,0,3.4);
  camera.position.set(10,7.5,11.8);camera.lookAt(aim);camera.updateMatrixWorld();
  const mask=createCameraCutaway({land}),window=hidden=>({floor:0,depth:camera.position.distanceTo(aim),hidden});
  mask.look(camera,window(true),1,true);
  const crossing=target=>{const t=(3-7.5)/(target.y-7.5);return [10,3,11.8+(target.z-11.8)*t];};
  const before=crossing(new THREE.Vector3(10,.9,3.2));
  assert.equal(mask.faded(...before,{kind:'ground'}),true,'the bank before a body in the gully');
  assert.equal(mask.faded(10,3,9,{kind:'ground'}),false,'its top stays where only earth lies behind');
  assert.equal(mask.faded(before[0],before[1]+.4,before[2],'prop'),true,'grass on the opened bank goes with it');
  assert.equal(mask.faded(10,3.4,9.2,'prop'),false,'grass on the rest stays');
  assert.equal(mask.faded(10,3,9,'earth',true),true,'from inside, earth is no wall');
  assert.equal(mask.faded(10,6.5,11,'prop'),true,'nothing stands right before the eye');
  mask.look(camera,window(false),1,true);
  assert.equal(mask.faded(...before,{kind:'ground'}),false,'nothing opens while nothing is hidden');
  mask.look(camera,null,1,true);assert.equal(mask.active,false);
  const eye={x:10,y:11.8,z:7.5};
  assert.equal(sightGrazes(land,eye,{x:10,y:3.4,z:1}),true);
  assert.equal(sightGrazes(land,{x:10,y:12,z:14},{x:10,y:10,z:4}),false);
});

test('blades of grass keep the point where the sight window discards',async()=>{
  const {foliageMaterial}=await import('../src/rebirth/foliage.mjs');
  const material=foliageMaterial(new THREE.MeshStandardMaterial(),{blade:true}),shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  createCameraCutaway().install(material);material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/cutOpen/);
});

test('the view of a result belongs to whoever was hit, or to nobody when the place is empty',()=>{
  const unit=(id,x,y)=>({id,x,y,h:100}),[near,far]=[unit('near',400,500),unit('far',700,500)];
  const e={combat3d:{scale:112.5},b:{units:[near,far]}},middle=u=>({x:u.x,y:u.y-u.h*.5});
  assert.equal(unitAt(e,middle(near)),near);
  assert.equal(unitAt(e,middle(far)),far);
  assert.equal(unitAt(e,{x:400,y:900}),undefined);
});

test('over the shoulder the inside of a bank is drawn, never the void under it',()=>{
  const land={texture:new THREE.Texture(),frame:new THREE.Vector4(),height:x=>x>2?8:0};
  const cut=createCameraCutaway({clean:true,land}),eye=new THREE.Vector3(4,3,0),point=new THREE.Vector3(0,1,0),camera=new THREE.PerspectiveCamera();
  camera.position.copy(eye);
  cut.update(eye,{point,yaw:Math.PI/2,floor:.1},1,1,1,true);cut.look(camera,null,1,true);cut.solid.userData.follow(point,40);
  assert.equal(cut.solid.visible,true);
  assert.ok(cut.solid.position.y<.1&&cut.solid.position.y>0); // under the feet, inside the hill
  cut.update(eye,null,0,0,1,true);cut.look(camera,null,1,true);cut.solid.userData.follow(point,40);
  assert.equal(cut.solid.visible,false);
});

test('a rock hung before the lens opens although it misses the actor, one off to the side does not',()=>{
  // Stand-in collision: a ball of hung rock on the way from the eye.
  const ball=(cx,cy,cz,r)=>({solidAt:()=>false,sweep:()=>null,occluded:(a,b,_r,accept)=>{
    if(!accept({kind:'terrainBody',n:{x:0,y:0,z:1}}))return false;
    const d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},l=d.x*d.x+d.y*d.y+d.z*d.z,t=Math.max(0,Math.min(1,((cx-a.x)*d.x+(cy-a.y)*d.y+(cz-a.z)*d.z)/l));
    return Math.hypot(a.x+d.x*t-cx,a.y+d.y*t-cy,a.z+d.z*t-cz)<r;
  }});
  const eye={x:0,y:14,z:14},look={x:0,y:0,z:.9},body={x:0,y:0,z:1};
  assert.equal(sightHidden(ball(-1.6,9,10,.9),eye,[look,body]),'rock');
  assert.equal(sightHidden(ball(-7,9,10,.9),eye,[look,body]),false);
  // The rock opens; a stair before the actor stays whole.
  const cut=createCameraCutaway({clean:true,land:{texture:new THREE.Texture(),frame:new THREE.Vector4(),height:()=>0}}),camera=new THREE.PerspectiveCamera(50,1,.1,100);
  camera.position.set(0,14,14);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  cut.look(camera,{floor:0,depth:19.8,hidden:'rock'},1,true);
  assert.equal(cut.faded(0,8,8,'rock'),true);assert.equal(cut.faded(0,3,3,'prop'),false);
  cut.look(camera,{floor:0,depth:19.8,hidden:true},1,true);
  assert.equal(cut.faded(0,3,3,'prop'),true);
});

test('the sight window fills the picture and its rim is never round',()=>{
  const mask=createCameraCutaway(),camera=new THREE.PerspectiveCamera(38,16/9,.1,200);
  camera.position.set(0,12,12);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const depth=camera.position.length();
  mask.look(camera,{floor:0,depth,hidden:true},1,true);
  const p=new THREE.Vector3(),open=(x,y)=>{p.set(x,y,.985).unproject(camera).sub(camera.position).setLength(10).add(camera.position);return mask.faded(p.x,p.y,p.z,'rock');};
  // How far it reaches along every ray from the middle, in shares of the half screen.
  const reach=Array.from({length:64},(_,i)=>{const a=i*Math.PI/32,x=Math.cos(a),y=Math.sin(a),m=Math.max(Math.abs(x),Math.abs(y));let d=0;while(d<1&&open(x/m*d,y/m*d))d+=.01;return {d,round:d*Math.hypot(x/m,y/m)};});
  assert.ok(reach.every(r=>r.d>.68),'open wherever one plays');
  const round=reach.map(r=>r.round);
  assert.ok(Math.max(...round)-Math.min(...round)>.25);
  let turns=0;for(let i=1;i<63;i++)if((reach[i].d-reach[i-1].d)*(reach[i+1].d-reach[i].d)<0)turns++;
  assert.ok(turns>4,'in and out with the stone');
});
