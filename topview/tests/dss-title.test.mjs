import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {compileDssScenery} from '../tools/build-dss-scenery.mjs';
import {titleScene} from '../src/dss-scenes.mjs';

const read=path=>readFile(new URL(path,import.meta.url));

test('title uses an independently authored CTE reach and a content-addressed scenery packet',async()=>{
  const index=(await read('../../index.html')).toString();
  const [,file,key]=/data-dss-packet="(topview\/data\/dss-title-naru\.([a-f0-9]{16})\.json\.gz)"/.exec(index);
  const contents=gunzipSync(await read('../../'+file));
  assert.equal(createHash('sha256').update(contents).digest('hex').slice(0,16),key);
  const actual=JSON.parse(contents),source=await compileDssScenery();
  assert.deepEqual(actual,JSON.parse(JSON.stringify(source)));
  assert.equal(actual.cte.mapId,titleScene.sourceMapId);
  assert.equal(actual.location.id,titleScene.locationId);
  for(const file of Object.values(actual.textures)){
    const bytes=await read('../assets/world3d/dss/'+file);
    assert.ok(file.includes(createHash('sha256').update(bytes).digest('hex').slice(0,16)));
  }
  assert.notDeepEqual(actual.scene.cameras.landscape,actual.scene.cameras.portrait);
  assert.match(actual.sceneRevision,/^dss-[a-f0-9]{16}$/);
  for(const key of ['campaign','collision','actors','editorActors','spatial'])
    assert.equal(actual[key],undefined,key);
  assert(actual.placements.every(row=>row.kind==='doodad'));
  const xs=actual.surfaces.water.filter((_,index)=>index%3===0);
  const {origin,width,cellMeters}=actual.cte.grid;
  assert.equal(Math.min(...xs),origin[0]);
  assert.ok(Math.max(...xs)<origin[0]+width*cellMeters);
  assert.equal(actual.surfaceEffects.waterCurrent.length,xs.length*2);
  for(const [kind,faces] of Object.entries(actual.surfaces))
    assert.equal(actual.surfaceFields[kind].length*3,faces.length*4);
  assert.deepEqual(actual.location.props.filter(prop=>prop.motion==='cloth').map(prop=>prop.parent),
    ['pine','pine']);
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
  const restart=Object.freeze({...profile,honroMapRestart:3});
  assert.equal(progress(restart).choose,false);
  assert.equal(progress(restart).resume,'continue');
});
