import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {geometryEditor, sourceDeltas, unpackBasis} from '../face-editor/shape.mjs';
import {candidates, chooseCandidate, commitParameters, newSession, validateSession, visitHistory} from '../face-editor/state.mjs';
import {bakeGlb, bindVertices, parseModel, readGlb, sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';

const read = path => readFile(new URL(path, import.meta.url));
const [metadata, fields, original, manifest] = await Promise.all([
  read('../face-editor/seolo-basis.json'), read('../face-editor/seolo-basis.bin'),
  read('../assets/characters3d/seolo.glb'), read('../assets/characters3d/manifest.json')
]);
const basis = unpackBasis(JSON.parse(metadata), new Uint8Array(fields).buffer, sha256(Buffer.concat([metadata, fields])));
const model = await parseModel(original);
const mesh = model.scene.getObjectByName(basis.mesh);
const base = mesh.geometry;
const initial = newSession(basis, 742031611);

test('reject, adopt, undo, redo, branch and restore an identical seeded round trip', () => {
  const state = {...initial, comparison: 4, activeGroup: 'jaw', variation: 1,
    lockedIds: ['jawWidth'], history: [{...initial.history[0], lockedIds: ['jawWidth']}]};
  const list = candidates(state, basis);
  assert.equal(list.length, 4);
  assert.equal(new Set(list.map(value => JSON.stringify(value))).size, 4);
  assert.ok(list.every(p => p.jawWidth === 0 && p.outerLid === 0 && p.mouthDepth === 0));
  assert.equal(candidates({...state, lockedIds: ['jawWidth', 'jawAngle', 'chinDepth', 'chinHeight']}, basis).length, 1);
  const rejection = chooseCandidate(state, list, 0);
  assert.equal(rejection.rejected, 1);
  assert.equal(rejection.history, state.history);
  assert.notDeepEqual(candidates(rejection, basis), list);
  const adopted = chooseCandidate(rejection, candidates(rejection, basis), 2);
  assert.equal(adopted.generation, 2);
  assert.equal(adopted.history.length, 2);
  const restored = validateSession(JSON.parse(JSON.stringify(adopted)), basis);
  assert.deepEqual(candidates(restored, basis), candidates(adopted, basis));
  const [prior] = basis.compatibleSessions;
  assert.deepEqual(validateSession({...restored, ...prior}, basis), restored);
  assert.throws(() => validateSession({...restored, basisHash: prior.basisHash}, basis));
  const undone = visitHistory(restored, 0);
  assert.deepEqual(undone.parameters, initial.parameters);
  assert.deepEqual(visitHistory(undone, 1).parameters, restored.parameters);
  const branched = commitParameters(undone, {...undone.parameters, mouthDepth: -.4}, 'adjust');
  assert.equal(branched.history.length, 2);
  assert.equal(branched.parameters.mouthDepth, -.4);
  for (const invalid of [
    {...restored, characterId: 'hwigyeom'}, {...restored, basisHash: 'other'}, {...restored, baseAssetHash: 'other'},
    {...restored, parameters: {...restored.parameters, jawWidth: Infinity}},
    {...restored, parameters: {...restored.parameters, jawWidth: 2}},
    {...restored, parameters: {...restored.parameters, extra: 0}},
    {...restored, history: [{...restored.history[0], parameters: {}}], cursor: 0},
    {...restored, lockedIds: ['jawWidth', 'jawWidth']}
  ]) assert.throws(() => validateSession(invalid, basis));
});

test('every parameter has two measurable directions, and the collar and untouched parts stay fixed', () => {
  assert.equal(sha256(original), basis.baseAssetHash);
  assert.equal(JSON.parse(manifest).seolo.glbSha256, basis.baseAssetHash);
  assert.ok(basis.mapping.filter(index => index >= 0).length > 4000);
  const editor = geometryEditor(mesh, basis);
  const buffer = editor.createBuffer();
  assert.equal(editor.apply(buffer, initial.parameters), base);
  const {points} = bindVertices(model, mesh);
  const position = base.getAttribute('position');
  const displacements = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const {id} of basis.controls) {
    const measured = [-1, 1].map(value => {
      const parameters = {...initial.parameters, [id]: value};
      const geometry = editor.apply(buffer, parameters);
      const delta = geometry.getAttribute('position');
      let peak = 0;
      for (const [i, point] of points.entries()) {
        a.fromBufferAttribute(position, i);
        b.fromBufferAttribute(delta, i);
        const displacement = a.distanceTo(b) * basis.scale;
        if (point[2] < 1.455 || basis.mapping[i] < 0) assert.ok(displacement < 1e-7);
        peak = Math.max(peak, displacement);
      }
      assert.ok(peak > .001, `${id} displaced only ${peak} metres`);
      return peak;
    });
    displacements.push(...measured);
  }
  assert.equal(displacements.length, 2 * basis.controls.length);
});

test('face extremes preserve triangle orientation above the minute fold area', () => {
  const editor = geometryEditor(mesh, basis);
  const buffer = editor.createBuffer();
  const index = base.index;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  function cross(position, i, output) {
    a.fromBufferAttribute(position, index.getX(i));
    b.fromBufferAttribute(position, index.getX(i + 1)).sub(a);
    c.fromBufferAttribute(position, index.getX(i + 2)).sub(a);
    return output.crossVectors(b, c);
  }
  const controls = basis.controls.flatMap(({id}) => [-1, 1].map(sign => ({...initial.parameters, [id]: sign})));
  const extremes = [-1, 1].map(sign => Object.fromEntries(basis.controls.map(({id}) => [id, sign])));
  const closedLids = {...initial.parameters, outerLid: -1, upperLid: -1, lowerLid: 1};
  const neutral = base.getAttribute('position');
  const triangles = [];
  for (let i = 0; i < index.count; i += 3) {
    const normal = cross(neutral, i, new THREE.Vector3());
    // Ignore tiny zero-area creases already present after export quantization.
    if (normal.length() * basis.scale ** 2 >= .00000065) triangles.push([i, normal]);
  }
  const sample = new THREE.Vector3();
  for (const values of [...controls, ...extremes, closedLids]) {
    const position = editor.apply(buffer, values).getAttribute('position');
    for (const [i, normal] of triangles) {
      assert.ok(normal.dot(cross(position, i, sample)) >= 0, `triangle ${i / 3} flipped`);
    }
  }
});

test('baked GLB preserves rigs, sockets and all clips, and reopens with the preview geometry', async () => {
  const preset = {...initial.parameters, jawWidth: .8, malarDepth: -.7, outerLid: .65, mouthDepth: -.8, noseTipDepth: .4};
  const editor = geometryEditor(mesh, basis);
  const preview = editor.apply(editor.createBuffer(), preset);
  const baked = bakeGlb(original, basis.node, preview);
  assert.deepEqual(bakeGlb(original, basis.node, editor.apply(editor.createBuffer(), preset)), baked);
  assert.ok(sourceDeltas(basis, preset).some(value => Math.abs(value) > .005));
  const old = readGlb(original), next = readGlb(baked);
  for (const key of ['nodes', 'skins', 'animations', 'materials', 'scenes']) {
    assert.deepEqual(next.document[key], old.document[key]);
  }
  assert.deepEqual(next.bin.subarray(0, old.bin.length), old.bin);
  const reopened = await parseModel(baked);
  const reopenedMesh = reopened.scene.getObjectByName(basis.mesh);
  for (const name of ['position', 'normal']) {
    assert.deepEqual(reopenedMesh.geometry.getAttribute(name).array, preview.getAttribute(name).array);
  }
  assert.equal(new Set(reopened.animations.map(clip => clip.name)).size, Object.keys(JSON.parse(manifest).seolo.clips).length);
  const nextMixer = new THREE.AnimationMixer(reopened.scene);
  const oldMixer = new THREE.AnimationMixer(model.scene);
  const edited = preview.getAttribute('position');
  const unchanged = base.getAttribute('position');
  const vertex = basis.mapping.findIndex((mapped, i) => mapped >= 0 && Math.abs(edited.getZ(i) - unchanged.getZ(i)) > .001);
  assert.ok(vertex >= 0);
  for (const [i, clip] of reopened.animations.entries()) {
    nextMixer.stopAllAction();
    oldMixer.stopAllAction();
    nextMixer.clipAction(clip).play();
    oldMixer.clipAction(model.animations[i]).play();
    for (const portion of [0, .35, .82]) {
      nextMixer.setTime(clip.duration * portion);
      oldMixer.setTime(clip.duration * portion);
      reopened.scene.updateMatrixWorld(true);
      model.scene.updateMatrixWorld(true);
      const oldPoint = mesh.getVertexPosition(vertex, new THREE.Vector3());
      const nextPoint = reopenedMesh.getVertexPosition(vertex, new THREE.Vector3());
      assert.ok(nextPoint.distanceTo(oldPoint) > .001, `${clip.name} @ ${portion} lost the face edit`);
      for (const name of ['SeoloArrowTip', 'SeoloGripContact', 'SeoloDrawContact']) {
        const expected = model.scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
        const observed = reopened.scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
        assert.ok(expected.distanceTo(observed) < 1e-8, `${clip.name} moved ${name}`);
      }
    }
  }
});
