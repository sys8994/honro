import {test} from 'node:test';
import assert from 'node:assert/strict';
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
    assert.equal(count,30);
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
    for(const event of ['pointerdown','pointermove','keydown','visibilitychange','resize','change']){
      const p=new FramePacer({fps:30,idle:true});
      for(let t=0;t<=3000;t+=10)if(p.due(t,true))p.presented(t);
      assert.equal(p.due(3001,true),false);
      events[event]();
      assert.equal(p.due(3002,true),true);
      assert.ok(!p.sleeping);
      p.presented(3002);
      assert.equal(p.holdMenu(3003,true),false);
      assert.ok(p.holdMenu(3503,true));
      events[event]();
      assert.equal(p.holdMenu(3504,true),false);
      assert.ok(p.due(3504,false));
      assert.equal(p.holdMenu(4005,false),false);
      p.settings.idle=false;
      assert.equal(p.holdMenu(4505,true),false);
      assert.equal(p.holdMenu(5505,true),false);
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

test('a held sight rests, a turn wakes on the same tick and a charge cannot coalesce',()=>{
  const p=new FramePacer({fps:30,idle:true});
  const scene={actors3d:{pending:new Set()},pacer:p,aimMode:()=>true,artilleryPose:{view:'focus'}};
  const app={canInput:()=>true,engine:{active:{angle:120}},tvFirstPerson:true};
  const b={phase:'aim',side:0,units:[],projectiles:[]};
  let count=0;
  for(let t=0;t<11000;t+=10)if(p.due(t,quietBattle(scene,app,b,t))){
    if(t>=9000)count++;
    p.presented(t);
  }
  assert.equal(count,24);assert.ok(p.sleeping);
  app.engine.active.angle+=.01;
  assert.ok(p.due(11000,quietBattle(scene,app,b,11000)));
  assert.ok(p.coast&&!p.sleeping);
  app.charging=true;
  assert.equal(quietBattle(scene,app,b,11001),false);
  assert.equal(p.coast,false);
});
