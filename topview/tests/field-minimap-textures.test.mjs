import assert from 'node:assert/strict';
import test from 'node:test';
import {fieldTextures,minimapTextures} from '../src/field-textures.mjs';

test('full 3D requests only legacy sheets reachable by placed minimap objects',()=>{
  const objects=[{asset:'pine_a'},{asset:'binding'},{asset:'binding'}];
  const original=fieldTextures({objects:[]},5);
  assert.ok(original.has('party-seolo'));
  assert.deepEqual([...minimapTextures({objects},5)],[['binding',original.get('binding')]]);
  assert.equal(minimapTextures({objects:[]},5).size,0);
});
