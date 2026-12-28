import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../characters/world-api.mjs';
import {FramePacer,frameOptions,quietBattle} from '../src/frame-pacing.mjs';

test('caps use the submission clock at 60/90/120 Hz, with no accumulated drift',()=>{
  for(const hz of [60,90,120])for(const fps of [0,30,60]){
    const pacer=new FramePacer(frameOptions(String(fps),'0'));
    const timestamps=[];
    for(let i=0;i<=hz*60;i++){
      const t=Math.round(i*10000/hz)/10;
      if(pacer.due(t,true)){pacer.presented(t);timestamps.push(t);}
    }
    const expected=fps||hz;
    assert.equal(timestamps.length,expected*60+1);
    for(let i=0;i<timestamps.length;i++)
      assert.ok(Math.abs(timestamps[i]-1000*i/expected)<1000/hz+.1);
  }
  assert.deepEqual(frameOptions('24','true'),{fps:0,idle:false});
});

test('idle is independent of the cap. Missing a frame, waking and resuming never accrue debt',()=>{
  for(const fps of [0,30,60]){
    const p=new FramePacer({fps,idle:true});
    let count=0;
    for(let i=0;i<600;i++){
      const t=i*1000/120;
      if(p.due(t,true)){p.presented(t);if(t>=3000)count++;}
    }
    assert.equal(count,40);
    assert.ok(p.sleeping);
    assert.ok(p.due(5000,false));
    p.presented(5000);
    assert.equal(p.due(5001,false),!fps);
    p.effects=.02;
    assert.ok(p.due(15000,true));
    assert.equal(p.effects,0);
    assert.ok(p.due(15001,true)); // 15000 did not present
    p.presented(15001);
    assert.equal(p.due(15002,true),!fps);
  }
});

test('touch, drag and key input wake immediately, visibility clears pending time',async()=>{
  const events={};
  globalThis.window=globalThis.document={addEventListener(type,handler){events[type]=handler;}};
  try{
    const {FramePacer}=await import('../src/frame-pacing.mjs?events');
    for(const event of ['pointerdown','pointermove','keydown','visibilitychange']){
      const p=new FramePacer({fps:30,idle:true});
      for(let t=0;t<=3000;t+=10)if(p.due(t,true))p.presented(t);
      assert.equal(p.due(3001,true),false);
      events[event]();
      assert.equal(p.due(3002,true),true);
      assert.ok(!p.sleeping);
    }
  }finally{delete globalThis.window;delete globalThis.document;}
});

test('unattended action, presentation and loading are not quiet turns',()=>{
  const scene={actors3d:{pending:new Set()},cx:0,cy:0,focusHeight:1,pacer:new FramePacer()};
  const app={keys:new Set(),canInput:()=>true},b={phase:'aim',side:0,units:[],projectiles:[]};
  const quiet=()=>quietBattle(scene,app,b,100);
  assert.equal(quiet(),false);
  assert.equal(quiet(),true);
  for(const [where,changes] of [[scene,{storyTween:{},pendingLaunch:{},artilleryTransition:{},cutscene:{},
    aimMode:()=>true,shakeInput:()=>true,reviewFrame:{effects:true},focusUntil:200}],
    [app,{charging:true,sceneEntry:{},dialogue:{},keys:new Set(['KeyW'])}],
    [b,{phase:'review',side:1,projectiles:[{}],units:[{moving:1}]}]]){
    for(const [key,value] of Object.entries(changes)){
      const old=where[key];where[key]=value;
      assert.equal(quiet(),false,key);where[key]=old;
    }
  }
  scene.viewYaw=1;
  assert.equal(quiet(),false);
});

test('refreshes that will not be drawn end before any work, with the same frames as before',async()=>{
  const events={};
  globalThis.window=globalThis.document={addEventListener(type,handler){events[type]=handler;}};
  try{
    const {FramePacer}=await import('../src/frame-pacing.mjs?early');
    for(const hz of [60,90,120])for(const [fps,idle] of [[0,false],[30,false],[60,false],[30,true],[0,true]]){
      const plain=new FramePacer({fps,idle}),gated=new FramePacer({fps,idle}),a=[],b=[];
      let work=0;
      for(let i=0;i<hz*6;i++){
        const t=i*1000/hz;
        if(plain.due(t,true)){plain.presented(t);a.push(t);}
        if(gated.early(t))continue;
        work++;
        if(gated.due(t,true)){gated.presented(t);b.push(t);}
      }
      assert.deepEqual(b,a,`${hz}/${fps}/${idle}`);
      if(!idle)assert.equal(work,b.length);
    }
    // A touch reaches a sleeping scene, and one behind a menu, on the next refresh.
    for(const ceiling of [0,5]){
      const p=new FramePacer({fps:30,idle:true});
      let t=0;for(;t<=3000;t+=10)if(!p.early(t)&&p.due(t,true,ceiling))p.presented(t);
      while(!p.early(t))t++,p.due(t,true,ceiling)&&p.presented(t);
      events.pointerdown();
      assert.equal(p.early(t+1),false);
      assert.equal(p.due(t+1,false),true);
    }
    const p=new FramePacer({fps:30,idle:false});
    p.due(0,false);p.presented(0);assert.equal(p.early(10),true);
    assert.equal(p.early(400),false,'a stall never holds a frame back');
    events.visibilitychange();assert.equal(p.early(11),false);
  }finally{delete globalThis.window;delete globalThis.document;}
});

test('a menu holds five frames a second whatever the cap, and lets go at once',()=>{
  for(const fps of [0,30,60]){
    const p=new FramePacer({fps,idle:false});let count=0;
    for(let i=0;i<600;i++){const t=i*1000/120;if(p.due(t,false,5)){p.presented(t);count++;}}
    assert.equal(count,25);
    assert.ok(p.due(5001,false,0));
  }
});

test('held aim rests only while the shown lens is still',()=>{
  const lens={position:new THREE.Vector3(),rotation:new THREE.Quaternion(),fov:50};
  const scene={actors3d:{pending:new Set()},cx:0,cy:0,focusHeight:1,pacer:new FramePacer(),
    aimMode:()=>true,artilleryView:true,artilleryDisplay:lens};
  const app={keys:new Set(),canInput:()=>true},b={phase:'aim',side:0,units:[],projectiles:[]};
  const quiet=()=>quietBattle(scene,app,b,100);
  quiet();assert.equal(quiet(),false);assert.equal(quiet(),true);
  lens.rotation.setFromEuler(new THREE.Euler(0,.01,0));
  assert.equal(quiet(),false);assert.equal(quiet(),true);
  lens.position.x=.05;assert.equal(quiet(),false);assert.equal(quiet(),true);
  lens.fov=40;assert.equal(quiet(),false);assert.equal(quiet(),true);
  app.charging=true;assert.equal(quiet(),false);app.charging=false;
  scene.artilleryTransition={};assert.equal(quiet(),false);
});
