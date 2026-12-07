#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {geometryEditor, sourceDeltas, unpackBasis} from '../../topview/face-editor/shape.mjs';
import {MAX_FILE_BYTES, validateSession} from '../../topview/face-editor/state.mjs';
import {bakeGlb, parseModel, sha256} from './face-lite-glb.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const location = (...parts) => join(root, ...parts);

async function main() {
  const [file, flag, outputPath, ...extra] = process.argv.slice(2);
  if (!file || flag !== '--output' || !outputPath || extra.length) {
    throw new Error('Usage: node tools/character-pipeline/bake-face-lite.mjs preset.json --output new-directory');
  }
  const output = resolve(outputPath);
  if (existsSync(output)) throw new Error('Use a new output directory so existing files are preserved.');
  const metadata = readFileSync(location('topview/face-editor/seolo-basis.json'));
  const binary = readFileSync(location('topview/face-editor/seolo-basis.bin'));
  const basis = unpackBasis(JSON.parse(metadata),
    binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength),
    sha256(Buffer.concat([metadata, binary])));
  const input = statSync(file);
  if (!input.isFile() || input.size > MAX_FILE_BYTES) throw new Error('Use a JSON file of at most 32 MiB.');
  const preset = readFileSync(file);
  if (preset.length > MAX_FILE_BYTES) throw new Error('The preset exceeds 32 MiB.');
  const {parameters} = validateSession(JSON.parse(preset), basis);

  const modelFile = location('topview/assets/characters3d/seolo.glb');
  const sourceFile = location('art/characters3d/seolo/seolo.blend');
  const model = readFileSync(modelFile);
  const source = readFileSync(sourceFile);
  if (sha256(model) !== basis.baseAssetHash || sha256(source) !== basis.sourceHash) {
    throw new Error('The shipping Seolo GLB or Blender source has changed. Rebuild the basis.');
  }
  const zero = Object.values(parameters).every(value => value === 0);
  mkdirSync(dirname(output), {recursive: true});
  const stage = mkdtempSync(join(dirname(output), '.face-lite-'));
  try {
    const blendPath = join(stage, 'seolo.blend');
    const glbPath = join(stage, 'seolo.glb');
    if (zero) {
      writeFileSync(blendPath, source);
      writeFileSync(glbPath, model);
    } else {
      const gltf = await parseModel(model);
      const editor = geometryEditor(gltf.scene.getObjectByName(basis.mesh), basis);
      const edited = editor.apply(editor.createBuffer(), parameters);
      writeFileSync(glbPath, bakeGlb(model, basis.node, edited));
      const changes = join(stage, 'deltas.json');
      writeFileSync(changes, JSON.stringify({
        parts: basis.parts, deltas: Array.from(sourceDeltas(basis, parameters))
      }));
      const result = spawnSync(process.env.BLENDER || 'blender', [
        '-b', '-t', '2', sourceFile, '--python-exit-code', '1',
        '-P', location('tools/character-pipeline/face_lite_write.py'), '--', changes, blendPath
      ], {stdio: 'inherit'});
      if (result.error || result.status !== 0) throw result.error || new Error('Blender could not bake the face.');
      rmSync(changes);
    }
    const outputHash = sha256(readFileSync(glbPath));
    if (existsSync(output)) throw new Error('The output directory was created while baking.');
    renameSync(stage, output);
    console.log(`Baked ${output}/seolo.blend and seolo.glb\nGLB SHA-256 ${outputHash}`);
  } finally {
    rmSync(stage, {recursive: true, force: true});
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
