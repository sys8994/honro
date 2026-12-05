import assert from 'node:assert/strict';
import test from 'node:test';
import {restObjectTarget,restPersonTarget} from '../src/rest-targets.mjs';

const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);

test('seated boot contact determines the body bottom and speech remains independently selectable',()=>{
  const t=restPersonTarget({root:{x:160,y:442},head:{x:158,y:400},feet:[{x:172,y:447},{x:166,y:452}],width:48,viewportWidth:390});
  assert.equal(t.body.bottom,458);
  assert(t.height>=44);
  assert(t.talk.rect.bottom<=t.body.top-8,'speech has at least an 8px gap from the whole selection target');
  assert.equal(overlap(t.body,t.talk.rect),false);
});

test('a head near the top edge keeps a 44px speech target beside the body',()=>{
  const t=restPersonTarget({root:{x:150,y:90},head:{x:150,y:20},width:48,viewportWidth:390});
  assert.equal(t.talk.rect.top,2);
  assert.equal(overlap(t.body,t.talk.rect),false);
});

test('actual chapter09 portrait departure shifts only its label and clears the whole knight target',()=>{
  const knight={left:239.703,top:361.438,right:287.703,bottom:438.781};
  const t=restObjectTarget({x:302.906,y:416.078,width:44,height:44,viewportWidth:390,viewportHeight:844,occupied:[knight]});
  assert(t.clear);
  assert.equal(t.x,313.703);
  assert.equal(t.y,416.078);
  assert.equal(overlap(t.rect,knight),false);
});

test('clear world labels stay on their original anchor and crowded viewports report no fit',()=>{
  const options={x:150,y:350,width:44,height:44,viewportWidth:390,viewportHeight:844,occupied:[]};
  assert.deepEqual(restObjectTarget(options),{x:150,y:350,rect:{left:128,top:328,right:172,bottom:372},clear:true});
  assert.equal(restObjectTarget({...options,occupied:[{left:0,top:0,right:390,bottom:844}]}).clear,false);
});

test('chapter04 portrait practice clears Seolo by a subpixel lateral correction instead of dropping below its prop',()=>{
  const body={left:78.75,top:381.156,right:126.75,bottom:471.875};
  const t=restObjectTarget({x:52,y:437.938,width:46.78125,height:44,viewportWidth:390,viewportHeight:844,occupied:[body]});
  assert(t.clear);
  assert.equal(t.y,437.938);
  assert(Math.abs(t.x-52)<1,'the real prop and its label stay adjacent');
  assert(t.rect.left>=8,'the whole44px target keeps a screen-edge margin');
  assert.equal(overlap(t.rect,body),false);
});
