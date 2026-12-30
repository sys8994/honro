import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {compileTitleKit} from '../tools/build-title-kit.mjs';
import {backdrop} from '../src/title/backdrop.mjs';
import {cameras,height,places,stream} from '../src/title/land.mjs';

const read=path=>readFile(new URL(path,import.meta.url));

test('the first page carries the painted range and one small content-addressed title kit',async()=>{
  const index=(await read('../../index.html')).toString();
  const [,file,key]=/data-dss-packet="(topview\/data\/title-kit\.([a-f0-9]{16})\.bin\.gz)"/.exec(index);
  const packed=await read('../../'+file),contents=gunzipSync(packed);
  assert.equal(createHash('sha256').update(contents).digest('hex').slice(0,16),key);
  assert.deepEqual(contents,await compileTitleKit());
  assert.ok(packed.length<600_000,'the first screen stays light');
  assert.ok(index.includes(backdrop()));
  assert.ok(Buffer.byteLength(index)<60_000);
});

test('the ferry keeps its viewer and boat clear of the ground and the lantern over the bank',()=>{
  for(const {eye} of Object.values(cameras))assert.ok(eye[1]>height(eye[0],eye[2])+1.2);
  const [x,z]=places.boat.at,s=stream(z);
  assert.ok(Math.abs(x-s.x)<s.half+1.4,'the boat rests at the water');
  assert.ok(places.hook[1]>height(places.hook[0],places.hook[2])+2.2);
});

test('title reads progress without changing the profile',async()=>{
  const context=vm.createContext({HonroRestJourney:{canSuspend:()=>true,currentId:()=>3,actOf:()=>1}});
  vm.runInContext(await readFile(new URL('../../shared/runtime/title-markup.js',import.meta.url),'utf8'),context);
  const {render,progress}=context.HonroTitleMarkup;
  const fresh=Object.freeze({cleared:Object.freeze({})});
  const initial=progress(fresh);
  assert.equal(initial.recorded,false);
  assert.match(render({dss:true,progress:initial}),/새 여정<\/button><button type="button" disabled[^>]*>이어하기<\/button><button[^>]*>설정<\/button>/);
  const profile=Object.freeze({honroBattle:Object.freeze({honroStage:3}),cleared:Object.freeze({1:true,2:true})});
  assert.equal(progress(profile).choose,true);
  assert.equal(progress(profile,{stage:10}).resume,'continue');
});
