import assert from 'node:assert/strict';
import {test} from 'node:test';
import {captureRestProfile} from '../src/rest-view-owner.mjs';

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
