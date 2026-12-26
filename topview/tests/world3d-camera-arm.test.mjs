import assert from 'node:assert/strict';
import test from 'node:test';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {cameraArm,rearArtilleryEye} from '../src/world3d-view.mjs';
import {createCameraCutaway,tacticalCutawayTarget,layeredCameraFloor,observedLayer,openSky,structuralTerrain,structureBetween,tacticalArmReach,tacticalClearTilt,tacticalRoofTilt,roofRest,roofLeast} from '../src/world3d-camera-cutaway.mjs';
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
  // A canopy or roof prop opens locally; structural rock never does (CAMERA_BOUNDS 2026-12-14).
  const flat=(z,kind='prop')=>({id:'roof',kind,landable:false,points:[0,0,z,10,0,z,0,10,z,10,0,z,10,10,z,0,10,z]});
  const eye=new THREE.Vector3(1,11,1),foot={x:5,y:5,z:0},height=2;
  const clear=field([floor,flat(14)]),blocked=field([floor,flat(5)]);
  assert.equal(tacticalCutawayTarget(clear,eye,foot,height,.3),null);
  assert.equal(tacticalCutawayTarget(field([floor,flat(5,'terrainBody')]),eye,foot,height,.3),null);
  const target=tacticalCutawayTarget(blocked,eye,foot,height,.3);
  assert.ok(target&&eye.distanceTo(target.point)>10.5);
  // Needles stand in no collision packet. A map that knows them opens the same mask, and rock still does not.
  assert.deepEqual(tacticalCutawayTarget(clear,eye,foot,height,.3,(from,to)=>from.z===11&&Math.abs(to.z-1.2)<1e-9),target);
  assert.equal(tacticalCutawayTarget(clear,eye,foot,height,.3,()=>false),null);
  assert.equal(tacticalCutawayTarget(field([floor,flat(5,'terrainBody')]),eye,foot,height,.3,()=>true),null);
  const mask=createCameraCutaway();mask.update(eye,target,1,0,.2,false);
  const hit=blocked.sweep({x:1,y:1,z:11},{x:5,y:5,z:1.2});
  assert.ok(hit);assert.ok(mask.faded(hit.point.x,hit.point.z,hit.point.y));
  // TCR-Q P1-02: the same mask never opens structural terrain, for drawing or picking.
  assert.equal(mask.faded(hit.point.x,hit.point.z,hit.point.y,true),false);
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

test('the tactical arm stops under a real compiled cave roof and the focus keeps the observed layer',async()=>{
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
  // From the cave floor, a 44 degree arm into the hill (away from the mouth) stops before the roof.
  const start={x:10,y:7.5,z:low+.35},d=30,p=44*Math.PI/180;
  const end={x:10,y:7.5+Math.cos(p)*d,z:low+Math.sin(p)*d};
  const t=tacticalArmReach(c,start,end);
  assert.ok(t>0&&t<1);
  const eye={x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t,z:start.z+(end.z-start.z)*t};
  assert.ok(eye.z<top,'the eye stays inside the cave');
  assert.equal(c.solidAt(eye),false);
  assert.equal(c.occluded(start,eye,0,f=>f.kind!=='water'),false,'focus to eye is free');
  // From the roof top the same arm is open.
  const roof={x:10,y:7.5,z:top+.35};
  assert.equal(tacticalArmReach(c,roof,{...end,z:top+Math.sin(p)*d}),1);
  // TCR-Q P1-01: a focus blending between layers gets no bypass. In free
  // space it is swept like any other focus; inside rock it has no arm at all
  // and the view keeps a valid eye or cuts to the target layer.
  for(let z=low+.35;z<top+.35;z+=.25){
    const focus={x:10,y:7.5,z},far={...end,z:z+Math.sin(p)*d},reach=tacticalArmReach(c,focus,far);
    if(c.solidAt(focus,structuralTerrain)){assert.equal(reach,null,'a focus in rock has no arm');continue;}
    const at={x:focus.x+(far.x-focus.x)*reach,y:focus.y+(far.y-focus.y)*reach,z:focus.z+(far.z-focus.z)*reach};
    assert.equal(c.solidAt(at,structuralTerrain),false,'the eye of a free focus is never inside rock');
    assert.equal(c.occluded(focus,at,0,structuralTerrain),false,'the eye is reached through free space');
  }
  assert.equal(structureBetween(c,start,roof),true,'cave floor and roof top are separate layers');
  assert.equal(structureBetween(c,start,{...start,z:start.z+1}),false);
  // Water and props never shorten the arm.
  const pond={id:'pond',kind:'water',landable:false,points:[0,0,3,10,0,3,0,10,3,10,0,3,10,10,3,0,10,3]};
  // A ceiling faces down, toward the arm coming up from the focus.
  const canopy={id:'tree',kind:'prop',landable:false,points:[0,0,3,0,10,3,10,0,3,10,0,3,0,10,3,10,10,3]};
  assert.equal(tacticalArmReach(field([floor,pond,canopy]),{x:5,y:5,z:.35},{x:5,y:1,z:8}),1);
  assert.ok(tacticalArmReach(field([floor,{...canopy,kind:'terrainBody'}]),{x:5,y:5,z:.35},{x:5,y:1,z:8})<.5);
});

test('structural terrain materials keep the rear mask but skip the tactical mask in the shader',()=>{
  const mask=createCameraCutaway(),compiled=structural=>{
    const material=new THREE.MeshStandardMaterial();
    mask.install(material,structural);
    const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <alphatest_fragment>'};
    material.onBeforeCompile(shader);
    return {key:material.customProgramCacheKey(),fragment:shader.fragmentShader};
  };
  const rock=compiled(true),prop=compiled(false);
  assert.notEqual(rock.key,prop.key);
  assert.match(rock.fragment,/#define CUT_STRUCTURAL[\s\S]*cutOpen=cutOpen && cutRear\.w<=0\.0/);
  assert.doesNotMatch(prop.fragment,/#define CUT_STRUCTURAL/);
});

test('CAM-P0: terrain behind a slope tilts the arm at full distance; only a roof shortens it',()=>{
  const rad=Math.PI/180,d=12,yaw=0;
  // A ridge 4 m behind the focus (toward the eye), 6 m high, facing the arm.
  const ridge={id:'ridge',kind:'ground',landable:false,points:[0,4,0,10,4,0,0,4,6,10,4,0,10,4,6,0,4,6]};
  const open=field([floor,ridge]);
  const start={x:5,y:2,z:.35},endAt=p=>({x:5+Math.sin(yaw)*Math.cos(p)*d,y:2+Math.cos(yaw)*Math.cos(p)*d,z:Math.sin(p)*d});
  const reachAt=p=>tacticalArmReach(open,start,endAt(p));
  assert.ok(reachAt(42*rad)<1,'the requested arm crosses the ridge');
  const tilt=tacticalClearTilt(reachAt,42*rad);
  assert.ok(tilt>42*rad&&tilt<80*rad,'a steeper arm of the same length clears it');
  assert.equal(reachAt(tilt),1);
  assert.ok(tilt-Math.atan2(6-.35,2)<4*rad,'the least clearing tilt, not a jump to the top');
  assert.equal(openSky(open,start),true);
  // Under a roof no tilt clears: the caller shortens the arm as in a cave.
  const roof={id:'roof',kind:'terrainBody',landable:false,points:[0,0,3,0,10,3,10,0,3,10,0,3,0,10,3,10,10,3]};
  const cave=field([floor,roof]);
  assert.equal(tacticalClearTilt(p=>tacticalArmReach(cave,start,endAt(p)),42*rad),null);
  assert.equal(openSky(cave,start),false);
});

test('CAM-P0: a steep face touching the arm sphere at the focus is not a collapse to zero',()=>{
  // A leaning wall .15 m beside the focus column, along the arm direction.
  const face={id:'face',kind:'ground',landable:false,points:[4.85,0,0,4.85,10,0,4.85,0,9,4.85,10,0,4.85,10,9,4.85,0,9]};
  const c=field([floor,face]),start={x:5,y:2,z:.35},end={x:5,y:9,z:7};
  assert.ok(tacticalArmReach(c,start,end)>.9,'the arm runs along the face instead of stopping at its start');
});

test('the view of a result belongs to whoever was hit, or to nobody when the place is empty',()=>{
  const unit=(id,x,y)=>({id,x,y,h:100}),[near,far]=[unit('near',400,500),unit('far',700,500)];
  const e={combat3d:{scale:112.5},b:{units:[near,far]}},middle=u=>({x:u.x,y:u.y-u.h*.5});
  assert.equal(unitAt(e,middle(near)),near);
  assert.equal(unitAt(e,middle(far)),far);
  assert.equal(unitAt(e,{x:400,y:900}),undefined);
});

test('under a roof the arm lies down as far as it must, and climbs only a wall close behind',()=>{
  const deg=v=>v*Math.PI/180;
  assert.equal(tacticalRoofTilt(()=>1,deg(42)),roofRest);
  // A ceiling that lets nothing steeper than 20 degrees through.
  const low=tacticalRoofTilt(p=>p<=deg(20)?1:.4,deg(42));
  assert.ok(low<=deg(20)&&low>=roofLeast);
  // A wall right behind, a ceiling some metres up.
  assert.ok(tacticalRoofTilt(p=>Math.min(1,.05+Math.max(0,p-deg(30))*.7),deg(42))>deg(60));
  // A focus inside rock keeps the pitch at rest.
  assert.equal(tacticalRoofTilt(()=>null,deg(42)),roofRest);
});
