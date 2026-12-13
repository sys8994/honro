import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {geometryEditor, sourceDeltas, unpackBasis} from '../face-editor/shape.mjs';
import {zeroParameters} from '../face-editor/state.mjs';
import {bakeGlb, bindVertices, parseModel, readGlb, sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';

const read = path => readFile(new URL(path, import.meta.url));
const [metadata, fields, original, manifest] = await Promise.all([
  read('../face-editor/seolo-basis.json'), read('../face-editor/seolo-basis.bin'),
  read('../face-editor/candidates/seolo.glb'), read('../face-editor/candidates.json')
]);
const basis = unpackBasis(JSON.parse(metadata), new Uint8Array(fields).buffer, sha256(Buffer.concat([metadata, fields])));
const model = await parseModel(original);
const mesh = model.scene.getObjectByName(basis.mesh);
const base = mesh.geometry;
const initial = {parameters:zeroParameters(basis)};

test('every parameter has two measurable directions, and the collar and untouched parts stay fixed', () => {
  assert.equal(sha256(original), basis.baseAssetHash);
  assert.equal(JSON.parse(manifest).seolo.legacy.glbSha256, basis.baseAssetHash);
  assert.ok(basis.mapping.filter(index => index >= 0).length > 3750);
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
