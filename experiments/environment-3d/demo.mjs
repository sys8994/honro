import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { paintField } from './painted.mjs';

const field = document.getElementById('field');
const live = document.getElementById('live');
const plate = document.getElementById('plate');
const status = document.getElementById('status');
const [layout, sections] = await Promise.all(
  ['layout.json', 'river-sections.json'].map(async file => {
    const response = await fetch(file);
    if (!response.ok) throw new Error(`Failed to load ${file} (${response.status})`);
    return response.json();
  }),
).catch(error => {
  status.textContent = error.message;
  throw error;
});
const settings = layout.camera;
const query = new URLSearchParams(location.search);
const solo = query.get('asset');
const headlessCapture = query.has('capture');
const snapshot = headlessCapture && !query.has('perf');
const soloTargets = {
  pine: [0, 0, 2.55], rock: [0, 0, .55], shrine: [0, 0, 1.5], bridge: [0, 0, .23],
  cliff: [-6.8, 0, .55], river: [-.4, 0, .25],
};
const toWorld = ([x, y, z]) => new THREE.Vector3(x, z, -y);
const baseTarget = toWorld(soloTargets[solo] || settings.target);
const target = baseTarget.clone();
let azimuth = settings.azimuth;
let zoom = settings.defaultZoom;
let mode = 'live';
let drawStats = null;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#3a4740');
scene.fog = new THREE.Fog('#3a4740', 24, 71);
const camera = new THREE.OrthographicCamera(-10, 10, 7, -7, .05, 125);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({canvas: live, antialias: true, powerPreference: 'high-performance'});
} catch (error) {
  status.textContent = '실시간 3D에는 WebGL 2가 필요합니다.';
  throw error;
}
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const sky = new THREE.HemisphereLight('#c8d2d2', '#786b58', 1.95);
const sun = new THREE.DirectionalLight('#fff3d9', 1.70);
sun.position.copy(toWorld([1, -9, 18]));
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.radius = 2.8;
Object.assign(sun.shadow.camera, {left: -16, right: 16, top: 14, bottom: -14, near: .25, far: 44});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -.0005;
sun.shadow.normalBias = .024;
scene.add(sky, sun);

const loader = new GLTFLoader();
const movingMaterials = new Set();
async function loadModel(name, placements) {
  const gltf = await loader.loadAsync(`assets/runtime/${name}.glb`);
  const source = gltf.scene;
  source.traverse(object => {
    if (!object.isMesh) return;
    object.receiveShadow = true;
    object.castShadow = name !== 'ground' && name !== 'river';
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (name === 'river' && /^(Current|Fall veil)/i.test(material.name) && material.map) {
        material.map.wrapS = material.map.wrapT = THREE.RepeatWrapping;
        movingMaterials.add(material);
      }
    }
  });
  for (const placement of placements) {
    // The only skinned GLB is used once, preserving the original bound skeleton.
    const object = placements.length === 1 ? source : source.clone(true);
    object.position.copy(toWorld(placement.at));
    object.rotation.y = THREE.MathUtils.degToRad(placement.angle || 0);
    object.scale.setScalar(placement.scale || 1);
    scene.add(object);
    if (name === 'seolo') {
      const mixer = new THREE.AnimationMixer(object);
      const idle = gltf.animations.find(clip => /^idle$/i.test(clip.name));
      if (idle) {
        mixer.clipAction(idle).play();
        mixer.setTime(.28);
      }
    }
  }
}
const modelEntries = solo ? [[solo, [{at: [0, 0, 0]}]]] : Object.entries(layout.models);
try {
  await Promise.all(modelEntries.map(([name, placements]) => loadModel(name, placements)));
} catch (error) {
  status.textContent = `3D 자산 로드 실패 · ${error.message}`;
  throw error;
}
renderer.shadowMap.needsUpdate = true;

let paintedImages;
let bakedImage;
const readImage = src => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(`Failed to load ${src}`));
  image.src = src;
});
async function referenceImages() {
  const props = '../../topview/assets/props/';
  const terrain = '../../topview/assets/terrain/';
  const assets = {
    pine: props + 'pine_a.png', rock: props + 'rock_large.webp', shrine: props + 'shrine.png',
    bridge: props + 'bridge_ne.png', fall: props + 'fall_veil.webp',
    grass: terrain + 'grass_texture.png', dirt: terrain + 'dirt_texture.png',
    stone: terrain + 'rock_texture.png', water: terrain + 'water_texture.png',
    seolo: '../../topview/assets/actors/party-seolo.webp',
  };
  return Object.fromEntries(await Promise.all(Object.entries(assets).map(async ([key, src]) => [key, await readImage(src)])));
}

function orientCamera() {
  const az = THREE.MathUtils.degToRad(azimuth);
  const el = THREE.MathUtils.degToRad(settings.elevation);
  camera.position.copy(target).addScaledVector(
    new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)), 38,
  );
  camera.lookAt(target);
  camera.updateMatrixWorld();
}

function updateView(now = 0) {
  const width = live.width;
  const height = live.height;
  const pixelScale = zoom * settings.mapPixelsPerMeter;
  camera.left = -width / (2 * pixelScale);
  camera.right = -camera.left;
  camera.top = height / (2 * pixelScale);
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  orientCamera();
  if (mode === 'live') {
    for (const material of movingMaterials) {
      const time = snapshot ? 1 : now / 1000;
      if (/^Current/i.test(material.name)) material.map.offset.x = -time * .11;
      else material.map.offset.y = time * .44;
    }
    renderer.render(scene, camera);
    drawStats = {...renderer.info.render, ...renderer.info.memory};
    return;
  }
  const context = plate.getContext('2d');
  if (mode === 'painted' && paintedImages) {
    const project = point => {
      const v = toWorld(point).project(camera);
      return [(v.x + 1) * width / 2, (1 - v.y) * height / 2];
    };
    paintField(context, {project, sections, layout, width, height, pixelScale, images: paintedImages});
  } else if (mode === 'baked' && bakedImage) {
    const scale = zoom / settings.farZoom;
    const offset = baseTarget.clone().project(camera);
    const w = 1180 * scale;
    const h = 760 * scale;
    context.fillStyle = '#343c32';
    context.fillRect(0, 0, width, height);
    context.drawImage(bakedImage, (width - w) / 2 + offset.x * width / 2,
      (height - h) / 2 - offset.y * height / 2, w, h);
  }
}

function resize() {
  const width = headlessCapture ? 1180 : Math.max(1, field.clientWidth);
  const height = headlessCapture ? 760 : Math.max(1, field.clientHeight);
  renderer.setSize(width, height, false);
  plate.width = width;
  plate.height = height;
  updateView(performance.now());
}

async function setMode(next) {
  status.hidden = false;
  status.textContent = '비교 자료를 불러오는 중';
  if (next === 'painted' && !paintedImages) paintedImages = await referenceImages();
  if (next === 'baked' && !bakedImage) bakedImage = await readImage('evidence/baked-far.webp');
  mode = next;
  if (mode !== 'live') azimuth = settings.azimuth;
  live.hidden = mode !== 'live';
  plate.hidden = mode === 'live';
  document.getElementById('rotate').disabled = mode !== 'live';
  for (const button of document.querySelectorAll('[data-mode]')) {
    button.setAttribute('aria-pressed', button.dataset.mode === mode);
  }
  status.hidden = true;
  updateView(performance.now());
}

function setZoom(next) {
  zoom = THREE.MathUtils.clamp(next, .95, 2.55);
  for (const button of document.querySelectorAll('[data-view]')) {
    const level = button.dataset.view === 'far' ? settings.farZoom : settings.defaultZoom;
    button.setAttribute('aria-pressed', Math.abs(level - zoom) < .001);
  }
  updateView(performance.now());
}

function pan(dx, dy) {
  const az = THREE.MathUtils.degToRad(azimuth);
  const pixelScale = zoom * settings.mapPixelsPerMeter;
  const right = new THREE.Vector3(-Math.sin(az), 0, -Math.cos(az));
  const away = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
  target.addScaledVector(right, -dx / pixelScale);
  target.addScaledVector(away, -dy / (pixelScale * .5));
  target.x = THREE.MathUtils.clamp(target.x, baseTarget.x - 5.8, baseTarget.x + 5.8);
  target.z = THREE.MathUtils.clamp(target.z, baseTarget.z - 5.8, baseTarget.z + 5.8);
  updateView(performance.now());
}

document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
  setMode(button.dataset.mode).catch(error => {
    status.hidden = false;
    status.textContent = error.message;
  });
}));
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
  setZoom(button.dataset.view === 'far' ? settings.farZoom : settings.defaultZoom);
}));
document.getElementById('rotate').onclick = () => {
  azimuth = (azimuth + 30) % 360;
  updateView();
};
document.getElementById('reset').onclick = () => {
  target.copy(baseTarget);
  azimuth = settings.azimuth;
  setZoom(settings.defaultZoom);
};
let drag;
field.addEventListener('pointerdown', event => {
  if (drag) return;
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
  field.setPointerCapture(event.pointerId);
});
field.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  pan(event.clientX - drag.x, event.clientY - drag.y);
  drag.x = event.clientX;
  drag.y = event.clientY;
});
field.addEventListener('lostpointercapture', () => { drag = null; });
field.addEventListener('wheel', event => {
  event.preventDefault();
  setZoom(zoom * Math.exp(-event.deltaY * .0012));
}, {passive: false});
window.addEventListener('keydown', event => {
  const offsets = {ArrowLeft: [32, 0], ArrowRight: [-32, 0], ArrowUp: [0, 32], ArrowDown: [0, -32]};
  const step = offsets[event.key];
  if (!step) return;
  event.preventDefault();
  pan(...step);
});
new ResizeObserver(resize).observe(field);
resize();
setZoom(query.get('zoom') === 'far' ? settings.farZoom : settings.defaultZoom);
if (query.has('angle')) {
  azimuth = Number(query.get('angle'));
  updateView();
}
status.hidden = true;

function tick(now) {
  if (mode === 'live' && !snapshot) updateView(now);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.environmentPoC = {
  setMode, setZoom, pan, stats: () => drawStats,
  state: () => ({mode, azimuth, zoom, target: target.toArray()}),
  webglRenderer: () => {
    const gl = renderer.getContext();
    const extension = gl.getExtension('WEBGL_debug_renderer_info');
    return extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  },
};
