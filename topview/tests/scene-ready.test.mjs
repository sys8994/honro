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
  valid=true;second.paint();raf.shift()();
  assert.equal(holdScene(app),false);
  assert.equal(shown,1);
  assert.ok(!app.root.inert&&!app.modal.inert&&!listeners.size);
});
