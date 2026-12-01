import {THREE, GLTFLoader} from '../characters/world-api.mjs';

const folder = new URL('../assets/world3d/props/', import.meta.url);
const act1Folder = new URL('../assets/world3d/act1/', import.meta.url);
const files = ['structures', 'pine-compact', 'rock', 'shrine'];
const sharedMaps = new Set(['HONRO structure colours', 'weathered-red-pine-bark', 'pine-needle-mat']);
const rockForms = {
  rock_small: [1, .84, .92],
  rock_large: [1, 1, 1],
  schist: [1, .65, .67],
  bedrock: [1, .55, .92],
  washstones: [1, .59, .72],
  erratic: [1.07, .80, .93],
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
const act1Assets=new Map();
const act1Props={hut:188,shed:214,lookout:138,cargo:85,palisade:140,guardtree:187,well:85,
  broken_pier:116,funeral_flags:28,bell_rack:140};

function loadAct1Prop(asset){
  if(!act1Assets.has(asset)){
    const loader=new GLTFLoader();
    const task=loader.loadAsync(new URL(asset+'.glb',act1Folder).href)
      .then(model=>meshes(model.scene)).catch(error=>{
        act1Assets.delete(asset);
        throw error;
      });
    act1Assets.set(asset,task);
  }
  return act1Assets.get(asset);
}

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
  if (!deck || deck.broken && !map.meta.map3) throw new Error('M1 bridge has no continuous authored deck: ' + object.id);
  const level = deck.level ?? 0;
  const a = atlasPoint(map, terrain, deck.start, level);
  const b = atlasPoint(map, terrain, deck.end, level);
  const middle = a.clone().lerp(b, .5);
  const along = b.clone().sub(a);
  const yaw = -Math.atan2(along.z, along.x);
  const [dx, dy] = deck.offset;
  const side = atlasPoint(map, terrain, [
    (deck.start[0] + deck.end[0]) / 2 + dx, (deck.start[1] + deck.end[1]) / 2 + dy,
  ], level).sub(middle);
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
  if(asset==='broken_pier'&&object.deck){
    const deck=map.decks.find(row=>row.id===object.id);
    const start=atlasPoint(map,terrain,deck.start,deck.level);
    const end=atlasPoint(map,terrain,deck.end,deck.level);
    const outward=end.clone().sub(start);
    const offset=atlasPoint(map,terrain,deck.start.map((n,i)=>n+deck.offset[i]),deck.level).sub(start);
    if(outward.x*offset.z-outward.z*offset.x>0)offset.negate();
    start.y+=bridgeDeckClearance;
    const matrix=new THREE.Matrix4().makeBasis(offset.multiplyScalar(1/1.375),
      new THREE.Vector3(0,1,0),outward.multiplyScalar(1/2.63)).setPosition(start);
    return {key:'act1:broken_pier',at:start,scale:[1,1,1],yaw:0,matrix};
  }
  // Repeat only the silhouette grammar. Individual rotations follow stable
  // authored positions instead of the order of Tiled objects.
  const phase = (object.x * 11.388 + object.y * 7.347) % (2 * Math.PI);
  if(object.act1Model){
    const {scale:size,axes}=object.act1Model;
    return {key:'act1:'+asset,at,yaw:phase,scale:axes.map(axis=>axis*size)};
  }
  if(map.meta.map3&&map.meta.stage>=4&&Object.hasOwn(act1Props,asset)){
    const size=object.width/act1Props[asset]*(asset==='guardtree'?.56:1);
    return {key:'act1:'+asset,at,yaw:object.yaw??(asset==='palisade'?0:phase),scale:[size,size,size]};
  }
  if(asset==='terrace_wall'){
    const size=object.width/126;
    return {key:'rock',at,yaw:-Math.atan2(29.76/88,46.55/128),scale:[1.52*size,.45*size,.26*size]};
  }
  if (asset === 'pine_a' || asset === 'pine_b' || asset === 'guardtree') {
    const size = asset==='guardtree'?object.width/187*1.18:object.height/197.86;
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
  const shelters={hut:[188,1.32,.78,1.1],shed:[214,1.57,.85,1.18],lookout:[138,.71,1.05,.72]};
  if(Object.hasOwn(shelters,asset)){
    const [reference,...axes]=shelters[asset];
    return {key:'shrine',at,yaw:phase,scale:axes.map(axis=>axis*object.width/reference)};
  }
  if(asset==='cargo'){
    const size=object.width/136;
    return {key:'grain_cart',at,yaw:phase,scale:[size,size,size]};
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

export async function buildWorldProps(map, group, terrain) {
  const entries = await loadAssets();
  const act1Entries=new Map();
  if(map.meta.map3){
    const assets=[...new Set(map.objects.filter(o=>o.act1Model||map.meta.stage>=4&&Object.hasOwn(act1Props,o.asset)).map(o=>o.asset))];
    await Promise.all(assets.map(async asset=>act1Entries.set('act1:'+asset,await loadAct1Prop(asset))));
  }
  const batches = new Map();
  const sectors = map.meta.map3 ? 18 : Infinity;
  const placed = new Map();
  const up = new THREE.Vector3(0, 1, 0);
  const rotation = new THREE.Quaternion();
  const slopeRotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  for (const object of map.objects) {
    const transform = sceneryTransform(map, terrain, object);
    const models = act1Entries.get(transform.key)??entries.get(transform.key);
    if (!models?.length) throw new Error('Missing Yeonmok GLB mesh for ' + transform.key);
    rotation.setFromAxisAngle(up, transform.yaw);
    if (transform.slope) rotation.premultiply(slopeRotation.setFromUnitVectors(up, transform.slope));
    scale.fromArray(transform.scale);
    const matrix = transform.matrix ?? new THREE.Matrix4().compose(transform.at, rotation, scale);
    for (const model of models) {
      if (!batches.has(model)) batches.set(model, new Map());
      const groups=batches.get(model);
      const key=Math.floor(transform.at.x/sectors)+':'+Math.floor(transform.at.z/sectors);
      if(!groups.has(key))groups.set(key,[]);
      const instance = new THREE.Matrix4().multiplyMatrices(matrix, model.matrixWorld);
      if (transform.crownWidth && model.name.includes('needle_cohorts')) {
        for (const axis of [0, 4, 8]) instance.elements[axis] *= transform.crownWidth;
      }
      groups.get(key).push(instance);
    }
    placed.set(object.id, {asset: object.asset, transform, modelCount: models.length});
  }
  let triangles = 0, drawBatches = 0;
  for (const [model, groups] of batches) for(const instances of groups.values()) {
    drawBatches++;
    const mesh = new THREE.InstancedMesh(model.geometry, model.material, instances.length);
    mesh.name = 'Yeonmok · ' + model.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    instances.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
    triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3 * mesh.count;
  }
  return {placed, instances: placed.size, batches: drawBatches, triangles};
}
