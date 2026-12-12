import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readF03Glb,bakeF03Glb,neutralSodanGlb} from '../face-editor/sodan-f03.mjs';
import {localCandidate,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {materializeR3} from '../face-editor/sodan-surface-r3.mjs';
import {softenSodanSkin} from '../face-editor/sodan-skin-tone.mjs';
import {SODAN_USER_PRESET} from '../face-editor/sodan-user-preset.mjs';
test('finished skin preserves face coordinates and moves the new scalp border with user coefficients',async()=>{
 const c=await localCandidate('sodan'),base=softenSodanSkin(materializeR3(await read(c.source))),finish=await read('topview/face-editor/'+c.finishAsset);
 assert.equal(sha256(finish),c.finishSha256);
 const neutral=neutralSodanGlb(finish);
 assert.equal(sha256(neutral),c.neutralSha256);
 assert.equal(sha256(bakeF03Glb(neutral,SODAN_USER_PRESET)),sha256(finish));
 const a=readF03Glb(base),b=readF03Glb(neutral);
 for(const key of ['POSITION','NORMAL'])assert.deepEqual(a.floats(a.primitive.attributes[key]).values,b.floats(b.primitive.attributes[key]).values);
 const game=readF03Glb(await read('topview/assets/characters3d/sodan.glb'));
 assert.deepEqual(game.document.animations,b.document.animations);
 assert.deepEqual(a.document.skins,b.document.skins);
 assert.deepEqual(game.document.nodes,b.document.nodes);
 assert.equal(b.document.animations.length,52);
 const damaged=Uint8Array.from(finish);
 const raw=readF03Glb(damaged),at=raw.document.bufferViews[raw.primitive.extras.sodanNeutralView].byteOffset;
 new DataView(damaged.buffer).setFloat32(damaged.length-raw.bin.length+at,NaN,true);
 assert.throws(()=>neutralSodanGlb(damaged));
 const cap=b.document.meshes[4].primitives[4],mapping=cap.extras.sodanFaceBoundary;
 assert(mapping.length>100);
 for(const parameters of [SODAN_USER_PRESET,{...SODAN_USER_PRESET,faceWidth:.5},{...SODAN_USER_PRESET,foreheadProjection:1}]){
  const baked=readF03Glb(bakeF03Glb(neutral,parameters)),p=baked.floats(baked.primitive.attributes.POSITION).values,q=baked.floats(cap.attributes.POSITION).values;
  for(const [j,i] of mapping)assert.deepEqual(q.slice(3*j,3*j+3),p.slice(3*i,3*i+3));
 }
});
