import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readF03Glb,bakeF03Glb} from '../face-editor/sodan-f03.mjs';
import {localCandidate,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {materializeR3} from '../face-editor/sodan-surface-r3.mjs';
import {softenSodanSkin} from '../face-editor/sodan-skin-tone.mjs';
import {SODAN_USER_PRESET} from '../face-editor/sodan-user-preset.mjs';
test('finished skin preserves face coordinates and moves the new scalp border with user coefficients',async()=>{
 const c=await localCandidate('sodan'),base=softenSodanSkin(materializeR3(await read(c.source))),finish=await read('topview/face-editor/'+c.finishAsset);
 assert.equal(sha256(finish),c.finishSha256);
 const a=readF03Glb(base),b=readF03Glb(finish);
 for(const key of ['POSITION','NORMAL'])assert.deepEqual(a.floats(a.primitive.attributes[key]).values,b.floats(b.primitive.attributes[key]).values);
 assert.deepEqual(a.document.animations,b.document.animations);assert.deepEqual(a.document.skins,b.document.skins);
 const cap=b.document.meshes[4].primitives[4],mapping=cap.extras.sodanFaceBoundary;
 assert(mapping.length>100);
 for(const parameters of [SODAN_USER_PRESET,{...SODAN_USER_PRESET,faceWidth:.5},{...SODAN_USER_PRESET,foreheadProjection:1}]){
  const baked=readF03Glb(bakeF03Glb(finish,parameters)),p=baked.floats(baked.primitive.attributes.POSITION).values,q=baked.floats(cap.attributes.POSITION).values;
  for(const [j,i] of mapping)assert.deepEqual(q.slice(3*j,3*j+3),p.slice(3*i,3*i+3));
 }
});
