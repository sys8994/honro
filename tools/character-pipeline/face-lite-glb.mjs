import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {GLTFLoader, MeshoptDecoder, THREE} from '../../topview/characters/world-api.mjs';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const parseModel = bytes => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .register(()=>({name:"CharacterToolTextures",loadTexture:()=>Promise.resolve(new THREE.Texture())}))
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');

export function readGlb(bytes) {
  const size = bytes.readUInt32LE(12);
  if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 ||
      bytes.readUInt32LE(8) !== bytes.length || bytes.toString('ascii', 16, 20) !== 'JSON' ||
      bytes.toString('ascii', 24 + size, 28 + size) !== 'BIN\0' ||
      bytes.readUInt32LE(20 + size) !== bytes.length - 28 - size) {
    throw new Error('Expected a single-buffer GLB 2.0 file.');
  }
  return {document: JSON.parse(bytes.subarray(20, 20 + size)), bin: bytes.subarray(28 + size)};
}

export function bakeGlb(bytes, nodeName, geometry, primitiveIndex = 0) {
  const {document, bin} = readGlb(bytes);
  const node = document.nodes.find(node => node.name === nodeName);
  const primitive = document.meshes[node.mesh].primitives[primitiveIndex];
  const chunks = [bin];
  let offset = bin.length;
  for (const [semantic, attr] of [['POSITION', 'position'], ['NORMAL', 'normal']]) {
    const {array, count} = geometry.getAttribute(attr);
    const data = Buffer.alloc(array.length * 4);
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < array.length; i++) {
      data.writeFloatLE(array[i], i * 4);
      min[i % 3] = Math.min(min[i % 3], array[i]);
      max[i % 3] = Math.max(max[i % 3], array[i]);
    }
    const bufferView = document.bufferViews.push({
      buffer: 0, byteOffset: offset, byteLength: data.length, target: 34962
    }) - 1;
    primitive.attributes[semantic] = document.accessors.push({
      bufferView, count, componentType: 5126, type: 'VEC3', ...(attr === 'position' ? {min, max} : {})
    }) - 1;
    offset += data.length;
    chunks.push(data);
  }
  document.buffers[0].byteLength = offset;
  let json = JSON.stringify(document);
  json += ' '.repeat((4 - Buffer.byteLength(json) % 4) % 4);
  const header = Buffer.alloc(20);
  header.write('glTF');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + Buffer.byteLength(json) + offset, 8);
  header.writeUInt32LE(Buffer.byteLength(json), 12);
  header.write('JSON', 16);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(offset);
  binHeader.write('BIN\0', 4);
  return Buffer.concat([header, Buffer.from(json), binHeader, ...chunks]);
}

export function bindVertices(model, mesh) {
  model.scene.updateMatrixWorld(true);
  const bind = new THREE.Matrix4().multiplyMatrices(mesh.skeleton.bones[0].matrixWorld, mesh.skeleton.boneInverses[0]);
  const position = mesh.geometry.getAttribute('position');
  const point = new THREE.Vector3();
  const skinned = new THREE.Vector3();
  const scale = new THREE.Vector3().setFromMatrixScale(bind).x;
  let maxError = 0;
  const points = Array.from({length: position.count}, (_, i) => {
    point.fromBufferAttribute(position, i).applyMatrix4(bind);
    skinned.fromBufferAttribute(position, i);
    mesh.applyBoneTransform(i, skinned);
    maxError = Math.max(maxError, point.distanceTo(skinned));
    return [point.x, -point.z, point.y];
  });
  if (maxError > 0.000005 || !bind.elements.every((n, i) => i >= 12 || Math.abs(n - (i % 5 === 0 ? scale : 0)) < 1e-6)) {
    throw new Error('Expected the shipping skinned body’s uniform quantization transform.');
  }
  return {points, scale};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [input, output, ...extra] = process.argv.slice(2);
  if (!input || !output || extra.length) throw new Error('Usage: node face-lite-glb.mjs seolo.glb bind.json');
  const glb = await readFile(input);
  const model = await parseModel(glb);
  const node = 'Seolo | skinned body';
  const {document} = readGlb(glb);
  const meshIndex = document.nodes.find(entry=>entry.name===node).mesh;
  const mesh = [...model.parser.associations]
    .find(([object, association])=>object.isSkinnedMesh && association.meshes===meshIndex && !object.material.map)[0];
  const data = {...bindVertices(model, mesh), baseAssetHash: sha256(glb), node, mesh: mesh.name};
  await writeFile(output, JSON.stringify(data));
}
