import test from 'node:test';
import assert from 'node:assert/strict';
import {beginScene,holdScene,readyBattle} from '../src/scene-ready.mjs';

test('only the current connected submission unlocks play, even after a lost frame or superseded request',t=>{
  const raf=[],listeners=new Set();
  const element=()=>({dataset:{},append(){},remove(){},setAttribute(){}});
  Object.assign(globalThis,{
    document:{body:element(),createElement:element},
    window:{addEventListener:(type,listener)=>listeners.add(listener),removeEventListener:(type,listener)=>listeners.delete(listener)},
    requestAnimationFrame:fn=>raf.push(fn),HonroTopview:{}
  });
  let valid=false,shown=0,frames=0;
  const app={root:{inert:false},modal:{inert:false},keys:new Set(['z']),cancelInput(){},
    scene:{canvas:{isConnected:true},presented:()=>valid},engine:{},
    frame(){frames++;},updateHUD(){shown++;},
    renderBattleFrame(e,dt,effectDt,paused){
      assert.equal(e,this.engine);
      assert.deepEqual([dt,effectDt,paused],[0,0,true]);
    }};
  t.after(()=>{
    app.sceneEntry?.cancel();
    for(const name of ['window','document','requestAnimationFrame','HonroTopview'])delete globalThis[name];
  });
  const first=beginScene(app,()=>true);
  first.presented(()=>true,()=>assert.fail('stale reveal'));
  const second=readyBattle(app,false);
  raf.shift()();
  assert.equal(app.sceneEntry,second);
  assert.ok(app.root.inert&&app.modal.inert&&!app.keys.size);
  assert.equal(holdScene(app),true);
  assert.equal(raf.length,1);
  raf.shift()(100);
  assert.equal(frames,1);
  valid=true;second.paint();
  valid=false;raf.shift()();
  assert.ok(app.root.inert&&!shown);
  let waits=0,deleted=0;
  app.scene.entryContext=()=>({
    fenceSync:()=>({}),flush(){},isContextLost:()=>false,isSync:()=>true,TIMEOUT_EXPIRED:1,
    clientWaitSync(sync,flags,timeout){assert.equal(timeout,0);return ++waits===1?1:2;},
    deleteSync(){deleted++;}
  });
  valid=true;second.paint();raf.shift()();
  assert.ok(second.submitted&&app.root.inert&&!shown&&!deleted);
  raf.shift()();
  assert.equal(deleted,1);
  assert.equal(holdScene(app),false);
  assert.equal(shown,1);
  assert.ok(!app.root.inert&&!app.modal.inert&&!listeners.size);
});

test('the loader hands its exact cover to the same destination without regressing progress',t=>{
  const element=()=>({dataset:{},append(){},remove(){this.removed=true;},setAttribute(){}});
  Object.assign(globalThis,{window:{addEventListener(){},removeEventListener(){}},
    document:{body:element(),createElement:element}});
  const app={root:{inert:false},modal:{inert:false},keys:new Set(),cancelInput(){}};
  t.after(()=>{app.sceneEntry?.cancel();delete globalThis.document;delete globalThis.window;});
  const start=id=>beginScene(app,()=>true,{id,kind:'practice'});
  const loader=start(1);
  assert.equal(loader.view.node.dataset.reading,undefined);
  loader.progress('source');
  loader.view.read();
  const mount=loader.transfer(()=>start(1));
  assert.equal(mount.view,loader.view);
  assert.equal(mount.view.node.dataset.step,'source');
  assert.ok(!mount.view.node.removed&&app.root.inert&&!loader.current());
  const other=mount.transfer(()=>start(2));
  assert.notEqual(other.view,mount.view);
  assert.ok(mount.view.node.removed);
  // A ready dialog must not be obscured by an outgoing reading.
  app.modal.classList={contains:name=>name==='open'};
  other.view.read();
  other.view.complete=true;
  other.cancel();
  assert.ok(other.view.node.removed);
  assert.ok(!app.root.inert&&!app.modal.inert);
});

test('an input release exception during handoff leaves no inert screen, cover or keyboard trap',t=>{
  const keys=new Set(),element=()=>({dataset:{},append(){},remove(){this.removed=true;},setAttribute(){}});
  Object.assign(globalThis,{document:{body:element(),createElement:element},
    window:{addEventListener:k=>keys.add(k),removeEventListener:k=>keys.delete(k)}});
  t.after(()=>{delete globalThis.document;delete globalThis.window;});
  const app={root:{inert:false},modal:{inert:true},keys:new Set(),cancelInput(){}};
  const begin=()=>beginScene(app,()=>true);
  const first=begin();
  app.cancelInput=()=>{throw Error('release');};
  assert.throws(()=>first.transfer(begin),/release/);
  assert.ok(first.view.node.removed&&!app.sceneTransfer&&!app.sceneEntry);
  assert.ok(!app.root.inert&&app.modal.inert&&!keys.size);
  app.cancelInput=()=>{};
  begin().cancel();
  assert.ok(!app.root.inert&&app.modal.inert&&!keys.size);
});

test('readings respect arrival knowledge, debug isolation, safe fallback and session history',async()=>{
  const {reading}=await import('../src/scene-readings.mjs');
  const profile={seen:{'rest-interlude-v1-10':true}};
  const last=()=>.9999;
  assert.doesNotMatch(reading(1,profile,true,last),/받이진/);
  assert.doesNotMatch(reading(1,{},false,last),/받이진/);
  assert.match(reading(1,profile,false,last),/받이진/);
  for(const act of [1,2,3,4,5,6,99]){
    const recent=[];
    for(let n=0;n<18;n++){
      const line=reading(act,{},false,()=>0);
      assert.ok(line&&!recent.includes(line));
      recent.push(line);
      if(recent.length>5)recent.shift();
    }
  }
});
