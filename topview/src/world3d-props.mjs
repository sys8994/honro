import {THREE, GLTFLoader} from '../characters/world-api.mjs';
import {loadPropVariant,objectFinish} from './world3d-object-art.mjs';

const folder = new URL('../assets/world3d/props/', import.meta.url);
const files = ['structures', 'pine-compact', 'rock', 'shrine'];
const sharedMaps = new Set(['HONRO structure colours', 'weathered-red-pine-bark', 'pine-needle-mat']);
const rockForms = {
  rock_small: [1, .84, .92],
  rock_large: [1, 1, 1],
  schist: [1, .65, .67],
  bedrock: [1, .55, .92],
  washstones: [1, .59, .72],
};
const visualSize = {
  grain_cart: [136, 1],
  shrine: [184, 1],
  stone_lantern: [43, 1.26],
  shrub: [39, .95],
  stump: [52, 1.06],
};
const span = {bridge_ne: 10.544, bridge_se: 10.852};
const bridgeDeckClearance = .025;
let assetsPromise;

function meshes(scene) {
  const result = [];
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    if (object.isMesh) result.push(object);
  });
  return result;
}

function loadAssets() {
  if (!assetsPromise) {
    const loader = new GLTFLoader();
    assetsPromise = Promise.all(files.map(name => loader.loadAsync(new URL(name + '.glb', folder).href))).then(
      ([structures, pine, rock, shrine]) => {
        const entries = new Map();
        for (const object of meshes(structures.scene)) {
          const key = object.name.startsWith('stump_') ? 'stump' : object.name;
          if (!entries.has(key)) entries.set(key, []);
          entries.get(key).push(object);
        }
        for (const [name, model] of Object.entries({pine, rock, shrine})) {
          entries.set(name, meshes(model.scene));
        }
        const textures = new Map();
        // The generator copies these exact PoC texture bytes into each library.
        for (const entry of entries.values()) for (const object of entry) {
          const colorMap = object.material.map;
          if (!colorMap || !sharedMaps.has(colorMap.name)) continue;
          const shared = textures.get(colorMap.name);
          if (!shared) textures.set(colorMap.name, colorMap);
          else if (shared !== colorMap) {
            object.material.map = shared;
            colorMap.dispose();
          }
        }
        return entries;
      },
    ).catch(error => {
      assetsPromise = undefined;
      throw error;
    });
  }
  return assetsPromise;
}

function atlasPoint(map, terrain, [x, y], level) {
  const px = x * map.cell / map.tileWidth;
  const py = y * map.cell / map.tileHeight;
  return level === undefined ? terrain.position(px, py) : terrain.positionOnLevel(px, py, level);
}

function bridgeTransform(map, terrain, object) {
  const deck = map.decks.find(candidate => candidate.id === object.id);
  if (!deck || deck.broken) throw new Error('M1 bridge has no continuous authored deck: ' + object.id);
  const a = atlasPoint(map, terrain, deck.start, 0);
  const b = atlasPoint(map, terrain, deck.end, 0);
  const middle = a.clone().lerp(b, .5);
  const along = b.clone().sub(a);
  const yaw = -Math.atan2(along.z, along.x);
  const [dx, dy] = deck.offset;
  const side = atlasPoint(map, terrain, [
    (deck.start[0] + deck.end[0]) / 2 + dx, (deck.start[1] + deck.end[1]) / 2 + dy,
  ], 0).sub(middle);
  if (along.x * side.z - along.z * side.x < 0) side.negate();
  const lengthAxis = along.multiplyScalar(1 / span[object.asset]);
  const widthAxis = side.multiplyScalar(1 / 1.05);
  // Both legacy bridge edges form an authored parallelogram after conversion.
  // Use its two axes directly so the visible deck has exactly the walk corners.
  // The deck's thin separation above the walk datum keeps it visible at both banks.
  middle.y += bridgeDeckClearance;
  const matrix = new THREE.Matrix4().makeBasis(lengthAxis, new THREE.Vector3(0, 1, 0), widthAxis).setPosition(middle);
  return {at: middle, yaw, scale: [lengthAxis.length(), 1, widthAxis.length()], matrix};
}

function gateTransform(map, terrain, object) {
  const piers = object.foundations.map(ring => ring.reduce((center, point) => [
    center[0] + point[0] / ring.length, center[1] + point[1] / ring.length,
  ], [0, 0]));
  const a = atlasPoint(map, terrain, piers[0]);
  const b = atlasPoint(map, terrain, piers[1]);
  const d = b.clone().sub(a);
  const size = object.width / 176;
  return {at: a.lerp(b, .5), yaw: -Math.atan2(d.z, d.x), scale: [Math.hypot(d.x, d.z) / 1.55, size, size]};
}

function sceneryTransform(map, terrain, object) {
  const {asset} = object;
  if (Object.hasOwn(span, asset)) {
    return {key: asset, ...bridgeTransform(map, terrain, object)};
  }
  if (asset === 'ruin_gate') {
    return {key: asset, ...gateTransform(map, terrain, object)};
  }
  const at = terrain.position(object.x * map.cell, object.y * map.cell);
  // Repeat only the silhouette grammar. Individual rotations follow stable
  // authored positions instead of the order of Tiled objects.
  const phase = (object.x * 11.388 + object.y * 7.347) % (2 * Math.PI);
  if (asset === 'pine_a' || asset === 'pine_b') {
    const size = object.height / 197.86;
    // Keep the authored root beside the old watchpost. A narrower, west-facing
    // canopy leaves the stair entrance visible from the battle camera.
    if (object.id === 'wood-1-3') {
      return {key: 'pine', at, yaw: -Math.PI / 8, scale: [size, size, size], crownWidth: .54};
    }
    return {key: 'pine', at, yaw: phase, scale: [size, size, size]};
  }
  if (Object.hasOwn(rockForms, asset)) {
    const size = object.width / 95.04;
    return {key: 'rock', at, yaw: phase, scale: rockForms[asset].map(axis => axis * size)};
  }
  const proportions = visualSize[asset];
  if (!proportions) throw new Error('M1 environment model missing for ' + object.id + ' (' + asset + ')');
  const [referenceWidth, modelSize] = proportions;
  const size = modelSize * object.width / referenceWidth;
  if (asset === 'shrub') at.y -= size * .086;
  const slope = asset === 'shrub' ? terrain.normalAt(object.x * map.cell, object.y * map.cell) : null;
  const yaw = asset === 'shrub' || asset === 'stump' ? phase : 0;
  return {key: asset, at, yaw, slope, scale: [size, size, size]};
}

export async function buildWorldProps(map, group, terrain, art) {
  const [entries,canopy,granite] = await Promise.all([
    loadAssets(),loadPropVariant(art?.pine?'pine-canopy-'+art.pine:null,folder),
    loadPropVariant(art?.rock?(art.q2?'rock-q2':'rock-q'):null,folder),
  ]);
  const finishes=new Map();
  if(art?.finish){
    await terrain.ready;
    const stone=terrain.textures.get('cc0-granite-color');
    const normal=art.rockMaps?terrain.textures.get('cc0-granite-normal'):null;
    const rough=art.rockMaps?terrain.textures.get('cc0-granite-rough'):null;
    for(const [kind,parts] of entries){
      for(const part of parts)finishes.set(part,objectFinish(part,kind,stone,art.q2));
    }
    for(const part of granite??[]){
      const material=part.material.clone();
      if(stone)material.map=stone;
      else material.color.setHex(0x9f9f92);
      if(normal&&rough){
        // The same OpenGL normal and roughness maps are already loaded for cliffs.
        material.normalMap=normal;
        material.roughnessMap=rough;
        material.normalScale.setScalar(.56);
      }
      finishes.set(part,material);
    }
  }
  const batches = new Map(), rockInstances = [];
  const placed = new Map();
  const up = new THREE.Vector3(0, 1, 0);
  const rotation = new THREE.Quaternion();
  const slopeRotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  for (const object of map.objects) {
    const transform = sceneryTransform(map, terrain, object);
    const models = entries.get(transform.key);
    if (!models?.length) throw new Error('Missing Yeonmok GLB mesh for ' + transform.key);
    rotation.setFromAxisAngle(up, transform.yaw);
    if (transform.slope) rotation.premultiply(slopeRotation.setFromUnitVectors(up, transform.slope));
    scale.fromArray(transform.scale);
    const matrix = transform.matrix ?? new THREE.Matrix4().compose(transform.at, rotation, scale);
    if(granite&&transform.key==='rock')rockInstances.push(matrix);
    for (const model of models) {
      if (!batches.has(model)) batches.set(model, []);
      const instance = new THREE.Matrix4().multiplyMatrices(matrix, model.matrixWorld);
      if (transform.crownWidth && model.name.includes('needle_cohorts')) {
        for (const axis of [0, 4, 8]) instance.elements[axis] *= transform.crownWidth;
      }
      batches.get(model).push(instance);
    }
    placed.set(object.id, {asset: object.asset, transform, modelCount: models.length});
  }
  let triangles=0,drawBatches=0,alphaTriangles=0;
  function instanceBatch(model,instances,lookupOnly=false,displayOnly=false){
    const material=finishes.get(model)??model.material;
    const mesh = new THREE.InstancedMesh(model.geometry, material, instances.length);
    mesh.name = 'Yeonmok · ' + model.name;
    mesh.castShadow = !lookupOnly;
    mesh.receiveShadow = true;
    mesh.visible = !lookupOnly;
    if(displayOnly)mesh.raycast=()=>{};
    instances.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
    if(!lookupOnly){
      const count=(mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)/3*mesh.count;
      drawBatches++;
      triangles+=count;
      if(material.alphaTest>0)alphaTriangles+=count;
    }
  }
  const preservedCrown=canopy&&entries.get('pine').find(model=>model.name.includes('needle_cohorts'));
  if(canopy&&!preservedCrown)throw Error('Pine selection mesh missing');
  const preservedRock=new Set(granite?entries.get('rock'):[]);
  for(const [model,instances] of batches){
    const isCrown=model===preservedCrown;
    // Three.js still raycasts original hidden meshes for both form studies.
    instanceBatch(model,instances,isCrown||preservedRock.has(model));
    if(isCrown)for(const display of canopy)instanceBatch(display,instances,false,true);
  }
  for(const display of granite??[]){
    if(rockInstances.length)instanceBatch(display,rockInstances.map(matrix=>
      new THREE.Matrix4().multiplyMatrices(matrix,display.matrixWorld)),false,true);
  }
  return {placed,instances:placed.size,batches:drawBatches,triangles,alphaTriangles};
}
