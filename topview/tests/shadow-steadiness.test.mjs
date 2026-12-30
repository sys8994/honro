import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {THREE as T} from '../characters/world-api.mjs';
import {sunGlide} from '../src/world3d-sun.mjs';
import {createLook} from '../src/rebirth/look.mjs';

const polar=(a,h)=>{const r=Math.PI/180;return new T.Vector3(Math.sin(a*r)*Math.cos(h*r),Math.sin(h*r),Math.cos(a*r)*Math.cos(h*r));};
const tip=(a,b)=>Math.hypot(a.x/a.y-b.x/b.y,a.z/a.y-b.z/b.y)*8;

test('a turning hour never throws a tree shadow across the ground',()=>{
  const glide=sunGlide(),shown=polar(-157,16),wanted=polar(-152,20);
  let most=0,redraws=0,t=0;
  for(;t<240&&!shown.equals(wanted);t+=1/60){const before=shown.clone();if(glide(shown,wanted,t)){redraws++;most=Math.max(most,tip(before,shown));}}
  assert.ok(shown.equals(wanted),'it arrives');
  assert.ok(most<.13,`one step moved the tip ${most.toFixed(2)} m`);
  assert.ok(redraws/t<2,`${(redraws/t).toFixed(1)} redraws a second`);
  assert.equal(glide(shown,wanted,t+1),false,'a still sun costs nothing');
});
test('another light, and a cut, come at once',()=>{
  const glide=sunGlide(),shown=polar(-155,24),moon=polar(-64,33),near=polar(-60,33);
  assert.equal(glide(shown,moon,0),true);assert.ok(shown.equals(moon));
  assert.equal(glide(shown,near,0,true),true);assert.ok(shown.equals(near));
});
test('the walk up the pass keeps one low sun until the moon takes over in the dark',()=>{
  const look=createLook('inn');
  assert.ok(look.key(0).angleTo(look.key(1))<1e-6,'the yard and the first bend share it');
  assert.ok(look.key(1).angleTo(look.key(2))<7*Math.PI/180);
  let at=0,last=look.key(2);
  for(let t=2;t<=3;t+=.01){const k=look.key(t);if(k.angleTo(last)>.5)at=t;last=k;}
  assert.ok(at>2);assert.ok(look.strength(at)<look.strength(2)*.05,'the change of light is unseen');
});
test('the distance of the lens never decides what casts a shadow',async()=>{
  for(const file of ['rebirth/tavern.mjs','rebirth/m1/hero.mjs']){
    const source=await readFile(new URL('../src/'+file,import.meta.url),'utf8');
    assert.doesNotMatch(source,/invalidateStaticShadows/,file);assert.match(source,/'proxy'/,file);
  }
});
