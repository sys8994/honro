import {GLTFLoader, MeshoptDecoder, THREE} from '../characters/world-api.mjs';
import {fieldZoom} from '../src/perspective.mjs';
import {artilleryCameraPitch, artilleryFov, defaultArtilleryArm, tacticalFov, tacticalMapPixelsPerMeter, tacticalPitch} from '../src/tactical-camera.mjs';
import {actorFinish} from '../src/world3d-object-art.mjs';
import {geometryEditor, unpackBasis} from './shape.mjs';

const assets = new URL('../assets/characters3d/', import.meta.url);

async function bytes(url) {
  const response = await fetch(url, {cache: 'no-cache'});
  if (!response.ok) throw new Error(`파일을 열 수 없습니다. ${url.pathname ?? url} (HTTP ${response.status})`);
  return response.arrayBuffer();
}

async function digest(data) {
  if (!globalThis.crypto?.subtle) throw new Error('HTTPS 또는 localhost에서 얼굴 에디터를 열어 주세요.');
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('');
}

export async function loadSeolo() {
  const [manifestBytes, metadata, binary] = await Promise.all([
    bytes(new URL('manifest.json', assets)), bytes(new URL('seolo-basis.json', import.meta.url)),
    bytes(new URL('seolo-basis.bin', import.meta.url))
  ]);
  const decoder = new TextDecoder();
  const {seolo} = JSON.parse(decoder.decode(manifestBytes));
  const data = JSON.parse(decoder.decode(metadata));
  if (seolo.glbSha256 !== data.baseAssetHash) throw new Error('출고 설오 모델과 얼굴 기저의 버전이 다릅니다.');
  const combined = new Uint8Array(metadata.byteLength + binary.byteLength);
  combined.set(new Uint8Array(metadata));
  combined.set(new Uint8Array(binary), metadata.byteLength);
  const modelUrl = new URL('seolo.glb', assets);
  modelUrl.searchParams.set('v', seolo.glbSha256.slice(0, 12));
  const [basisHash, asset] = await Promise.all([digest(combined), bytes(modelUrl)]);
  if (await digest(asset) !== data.baseAssetHash) throw new Error('받은 설오 GLB의 SHA-256이 기준 모델과 다릅니다.');
  const basis = unpackBasis(data, binary, basisHash);
  const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(asset, assets.href);
  const clips = new Map(model.animations.map(clip => [clip.name, clip]));
  if (clips.size !== model.animations.length || clips.size !== Object.keys(seolo.clips).length ||
      Object.entries(seolo.clips).some(([name, duration]) => Math.abs((clips.get(name)?.duration ?? -1) - duration) > 1e-4)) {
    throw new Error('설오 GLB와 등록 모션 목록이 일치하지 않습니다.');
  }
  return {basis, model, clips, height: seolo.heightM};
}

export const initialCamera = () => ({yaw: 0, pitch: .025, zoom: 1, panX: 0, panY: 0, framing: 'face'});
export const cameraAngles = {
  front: [0, .025], threeQuarter: [Math.PI / 4, .04], side: [Math.PI / 2, .025],
  back: [Math.PI, .025], tactical: [0, tacticalPitch], aim: [Math.PI - .18, artilleryCameraPitch(0)]
};

export function makeViewer(canvas, {basis, model, clips, height}) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true});
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .95;
  const scene = new THREE.Scene();
  scene.add(model.scene);
  actorFinish(model.scene, 'seolo');
  model.scene.traverse(part => { if (part.isSkinnedMesh) part.frustumCulled = false; });
  const mesh = model.scene.getObjectByName(basis.mesh);
  const head = model.scene.getObjectByName('head');
  const geometry = geometryEditor(mesh, basis);
  const buffers = Array.from({length: 4}, geometry.createBuffer);
  const shown = new Array(4);
  const applied = new Array(4);
  const portrait = new THREE.OrthographicCamera(-1, 1, 1, -1, .05, 100);
  const gameLens = new THREE.PerspectiveCamera(tacticalFov, 1, .05, 100);
  const hemi = new THREE.HemisphereLight(0xeae5dc, 0x797983, 1.72);
  const key = new THREE.DirectionalLight(0xffebe0, 2.05);
  const fill = new THREE.DirectionalLight(0xd8e5ff, .57);
  scene.add(hemi, key, fill);
  const mixer = new THREE.AnimationMixer(model.scene);
  const target = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  const faceTarget = head.worldToLocal(new THREE.Vector3(0, height - .091, .039));
  let action;

  function pose(clip, time) {
    if (action?.getClip() !== clips.get(clip)) {
      mixer.stopAllAction();
      action = mixer.clipAction(clips.get(clip)).reset();
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
    }
    action.time = Math.min(time, action.getClip().duration);
    mixer.update(0);
    scene.updateMatrixWorld(true);
  }

  function draw(cards, variants, view) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const resolution = Math.min(window.devicePixelRatio || 1, 1.35, 1420 / bounds.width, 1120 / bounds.height);
    const width = Math.max(1, Math.round(resolution * bounds.width));
    const heightPx = Math.max(1, Math.round(resolution * bounds.height));
    if (canvas.width !== width || canvas.height !== heightPx) renderer.setSize(width, heightPx, false);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, heightPx);
    renderer.clear();
    renderer.setScissorTest(true);
    for (const [i, card] of cards.entries()) {
      if (!variants[i]) continue;
      if (shown[i] !== variants[i]) {
        applied[i] = geometry.apply(buffers[i], variants[i]);
        shown[i] = variants[i];
      }
      mesh.geometry = applied[i];
      const rect = card.getBoundingClientRect();
      const x = Math.round((rect.left - bounds.left) * width / bounds.width);
      const y = Math.round((bounds.bottom - rect.bottom) * heightPx / bounds.height);
      const w = Math.max(1, Math.round(rect.width * width / bounds.width));
      const h = Math.max(1, Math.round(rect.height * heightPx / bounds.height));
      const aspect = w / h;
      const tactical = view.framing === 'tactical';
      const aimed = view.framing === 'aim';
      const camera = tactical || aimed ? gameLens : portrait;
      let half;
      let distance;
      if (camera === gameLens) {
        camera.fov = tactical ? tacticalFov : artilleryFov;
        camera.aspect = aspect;
        const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const gameDistance = tactical
          ? rect.height / (2 * slope * fieldZoom(rect.width, rect.height).normal * tacticalMapPixelsPerMeter)
          : defaultArtilleryArm;
        distance = gameDistance / view.zoom;
        half = distance * slope;
      } else {
        half = (view.framing === 'face' ? Math.max(.164, .108 / aspect) : Math.max(.99, .67 / aspect)) / view.zoom;
        distance = 8;
        camera.left = -half * aspect;
        camera.right = half * aspect;
        camera.top = half;
        camera.bottom = -half;
      }
      if (view.framing === 'face') head.localToWorld(target.copy(faceTarget));
      else target.set(0, height * .49, 0);
      normal.set(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch));
      right.set(Math.cos(view.yaw), 0, -Math.sin(view.yaw));
      up.crossVectors(normal, right);
      target.addScaledVector(right, view.panX * half).addScaledVector(up, view.panY * half);
      camera.position.copy(target).addScaledVector(normal, distance);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      key.position.copy(normal).multiplyScalar(3).addScaledVector(right, -1.75);
      key.position.y += 2.6;
      fill.position.copy(normal).addScaledVector(right, 2);
      fill.position.y += .55;
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.render(scene, camera);
    }
  }

  return {draw, pose, restore() { shown.fill(null); }};
}
