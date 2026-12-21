import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {captureRestProfile} from '../src/rest-view-owner.mjs';

test('portrait slots reuse a canvas within a battle without keeping it on the application root',async()=>{
  const env=vm.createContext({document:{createElement:()=>({dataset:{},getContext:()=>({clearRect(){}})})}});
  vm.runInContext(await readFile(new URL('../../shared/runtime/portraits.js',import.meta.url),'utf8'),env);
  const app={selector:'#app'},first={selector:'.battle-screen'},next={selector:'.battle-screen'};
  function mount(screen){
    const host={
      closest(selectors){return [screen,app].find(node=>selectors.split(',').includes(node.selector));},
      appendChild(canvas){this.canvas=canvas;canvas.parentNode=this;},
    };
    env.HonroPortraits.mount(host,null,'mage');
    return host.canvas;
  }
  const portrait=mount(first);
  assert.ok(portrait);
  assert.equal(mount(first),portrait);
  assert.notEqual(mount(next),portrait);
});

test('equipment commits keep a rest load, while imports and mode/store switches cancel it',()=>{
  const normal={},debug={};
  const app={profile:{equipment:{}},debugMode:false,profileImportSequence:0,
    activeProfileStore(){return this.debugMode?debug:normal;}};
  const current=captureRestProfile(app);
  app.profile=structuredClone(app.profile);
  assert.equal(current(),true,'a saved equipment notice belongs to the same journey');
  app.profileImportSequence++;
  assert.equal(current(),false,'a newly imported profile cannot receive the old view');
  const imported=captureRestProfile(app);
  app.debugMode=true;
  assert.equal(imported(),false,'debug and normal storage stay isolated');
  const inDebug=captureRestProfile(app);
  app.activeProfileStore=()=>({});
  assert.equal(inDebug(),false,'replacing a store also invalidates its request');
});
