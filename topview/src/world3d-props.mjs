import {applyShadowPolicy} from './world3d-shadow.mjs';
import {caveMountRotation} from './world3d-cave-lights.mjs';
import {THREE, GLTFLoader} from '../characters/world-api.mjs';
import {loadPropVariant,objectFinish} from './world3d-object-art.mjs';
import {clonePropMaterial,worldPropBatches} from './world3d-prop-batches.mjs';
import {propLods} from './world3d-prop-lods.mjs';
import {pineModelScale,pineTrunkRange,supportsPineTrunk,vegetationProfile} from './cte/vegetation.mjs';
import {vegetationCoefficients} from './world3d-vegetation-deform.mjs';
import {cteGateBasis,rockForms} from './cte/solid-scenery.mjs';

const folder = new URL('../assets/world3d/props/', import.meta.url);
const act1Folder = new URL('../assets/world3d/act1/', import.meta.url);
const files = ['structures', 'pine-compact', 'rock', 'shrine'];
const sharedMaps = new Set(['HONRO structure colours', 'weathered-red-pine-bark', 'pine-needle-mat']);
const visualSize = {
  grain_cart: [136, 1],
  shrine: [184, 1],
  stone_lantern: [43, 1.26],
  shrub: [39, .95],
  stump: [52, 1.06],
};
const span = {bridge_ne: 10.544, bridge_se: 10.852};
const vegetationKinds={'red-pine':'pine','mountain-stone':'rock',undergrowth:'shrub'};
const bridgeDeckClearance = .025;
let assetsPromise;
const act1Assets=new Map();
const act1Props={hut:188,shed:214,lookout:138,cargo:85,palisade:140,guardtree:187,well:85,
  broken_pier:116,funeral_flags:28,bell_rack:140};

export function loadAct1Prop(asset){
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
  const asset=map.meta.cte?(object.modelAsset??object.asset):object.asset;
  if (Object.hasOwn(span, asset)) {
    return {key: asset, ...bridgeTransform(map, terrain, object)};
  }
  if (asset === 'ruin_gate'&&!map.meta.cte) {
    return {key: asset, ...gateTransform(map, terrain, object)};
  }
  const anchor=object.cteAnchor;
  const at=Number.isFinite(anchor?.x)&&Number.isFinite(anchor?.y)
    ?new THREE.Vector3(anchor.x,anchor.z,anchor.y)
    :terrain.position(object.x*map.cell,object.y*map.cell);
  if(anchor)at.y=anchor.z;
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
  const cteYaw=Number.isFinite(object.cteAnchor?.rotation)?object.cteAnchor.rotation:undefined;
  const phase = cteYaw??(object.x * 11.388 + object.y * 7.347) % (2 * Math.PI);
  if(object.act1Model){
    const {scale:size,axes,model=asset,tint,library='act1'}=object.act1Model;
    const key=`${library}:${model}${tint===undefined?'':'@'+tint}`;
    const scale=axes.map(axis=>axis*size),pose=anchor?.terrainPose;
    if(pose){
      const {x,y,z}=pose.normal,normal=new THREE.Vector3(x,z,y).normalize();
      at.addScaledVector(normal,-pose.embed);
      const rotation=caveMountRotation(normal,phase);
      return {key,at,yaw:phase,scale,matrix:new THREE.Matrix4().compose(at,rotation,new THREE.Vector3(...scale))};
    }
    return {key,at,yaw:phase,scale};
  }
  if(map.meta.cte&&asset==='ruin_gate'){
    return {key:asset,at,...cteGateBasis(anchor,object.width/176,cteYaw??0)};
  }
  if(map.meta.cte&&asset==='altar'){
    const size=object.width/60;
    return {key:'act1:stone-offering-altar',at,yaw:cteYaw??0,scale:[size,size,size]};
  }
  if((map.meta.cte||map.meta.map3&&map.meta.stage>=4)&&Object.hasOwn(act1Props,asset)){
    const size=object.width/act1Props[asset]*(asset==='guardtree'?.56:1);
    const model=asset==='hut'&&anchor?.interior?'hut-room':asset;
    return {key:'act1:'+model,at,yaw:cteYaw??object.yaw??(asset==='palisade'?0:phase),scale:[size,size,size]};
  }
  if(asset==='terrace_wall'){
    const size=object.width/126;
    return {key:'rock',at,yaw:(cteYaw??0)-Math.atan2(29.76/88,46.55/128),scale:[1.52*size,.45*size,.26*size]};
  }
  if (asset === 'pine_a' || asset === 'pine_b' || asset === 'guardtree') {
    const size = asset==='guardtree'?object.width/187*1.18:pineModelScale(object.height);
    // Keep the authored root beside the old watchpost. A narrower, west-facing
    // canopy leaves the stair entrance visible from the battle camera.
    if (!map.meta.cte&&object.id === 'wood-1-3') {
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
  const slope = asset==='shrub'&&anchor?.slopeAdapt!==false&&!anchor?.vegetationPose
    ?terrain.normalAt(object.x*map.cell,object.y*map.cell):null;
  const yaw = cteYaw??(asset === 'shrub' || asset === 'stump' ? phase : 0);
  return {key: asset, at, yaw, slope, scale: [size, size, size]};
}

export function createWorldPropBatches(group,art,options={}){
  const profiles=new Map(),legacy=new Map(),owned=new Set();
  let disposed=false;
  function releaseMaterials(){
    for(const material of owned)material.dispose();
  }
  const useMaterial=(model,material)=>{
    if(model.material!==material){
      if(disposed)material.dispose();
      else owned.add(material);
    }
    return {model,material};
  };
  function profileFor(asset,transform){
    const levels=art?.q2&&propLods[asset];
    if(!levels?.length)return null;
    const tier=typeof options.fixedLod==='function'?options.fixedLod(asset,transform):options.fixedLod;
    const files=levels?.length&&tier!==undefined?[levels[Math.min(tier,levels.length-1)]]:levels;
    if(!files?.length)return null;
    const key=files[0];
    if(!profiles.has(key)){
      const task=Promise.all(files.map(async file=>{
        const models=await loadPropVariant(file.replace(/\.glb$/,''),folder);
        return models.map(model=>{
          if(!art.rockMaps&&asset.startsWith('rock')){
            const material=model.material.clone();
            material.normalMap=null;
            material.roughnessMap=null;
            return useMaterial(model,material);
          }
          return {model,material:model.material};
        });
      })).catch(error=>{profiles.delete(key);throw error;});
      profiles.set(key,task);
    }
    return profiles.get(key);
  }
  let places;
  function fallbackFor(key,terrain){
    if(!legacy.has(key)){
      const task=(async()=>{
        // What people left standing in act 2 keeps its own shelf of shapes.
        if(key.startsWith('act2:')){
          const shelf=options.artSet?.shelf; // the map's own, and the map lets it go
          if(shelf)return shelf.tiers(key.slice(5).split('@')[0]);
          places??=import('./rebirth/act2/places.mjs').then(m=>m.createPlaces(options.artSet?.models??null));
          return (await places).tiers(key.slice(5).split('@')[0]);
        }
        if(key.startsWith('act1:')||key.startsWith('props:')){
          const [library,name]=key.split(':');
          const [file,tint]=name.split('@');
          const models=await (library==='props'?loadPropVariant(file,folder):loadAct1Prop(file));
          return [models.map(model=>{
            if(tint===undefined)return {model,material:model.material};
            const material=clonePropMaterial(model.material);
            material.color.multiply(new THREE.Color(tint));
            return useMaterial(model,material);
          })];
        }
        let models;
        const granite=key==='rock'&&art?.rock;
        if(granite)models=await loadPropVariant(art.q2?'rock-q2':'rock-q',folder);
        else models=(await loadAssets()).get(key);
        if(!models?.length)throw Error('Missing Yeonmok GLB mesh for '+key);
        if(key==='pine'&&art?.pine){
          const canopy=await loadPropVariant('pine-canopy-'+art.pine,folder);
          models=[...models.filter(model=>!model.name.includes('needle_cohorts')),...canopy];
        }
        if(!art?.finish)return [models.map(model=>({model,material:model.material}))];
        await terrain.ready;
        const stone=terrain.textures.get('cc0-granite-color');
        const normal=art.rockMaps?terrain.textures.get('cc0-granite-normal'):null;
        const rough=art.rockMaps?terrain.textures.get('cc0-granite-rough'):null;
        return [models.map(model=>{
          if(!granite)return useMaterial(model,objectFinish(model,key,stone,art.q2));
          const material=model.material.clone();
          if(stone)material.map=stone;
          else material.color.setHex(0x9f9f92);
          if(normal&&rough){
            material.normalMap=normal;
            material.roughnessMap=rough;
            material.normalScale.setScalar(.56);
          }
          return useMaterial(model,material);
        })];
      })().catch(error=>{legacy.delete(key);throw error;});
      legacy.set(key,task);
    }
    return legacy.get(key);
  }
  const controller=worldPropBatches(group,async(map,terrain,object)=>{
    const transform=sceneryTransform(map,terrain,object);
    const swapped=options.artSet?.resolve(object,transform);
    const tiers=swapped??await (profileFor(object.modelAsset??object.asset,transform)??fallbackFor(transform.key,terrain));
    if(!swapped)options.artSet?.crown?.(object,tiers,transform);
    const profile=vegetationProfile(object.asset)??vegetationProfile(object.modelAsset);
    const extension=object.cteAnchor?.trunkExtension;
    const trunkExtension=supportsPineTrunk(object.asset)&&Number.isFinite(extension)&&
      extension>0&&extension<=pineTrunkRange.maxExtension?extension:0;
    const kind=profile?vegetationKinds[profile.id]:trunkExtension?'pine':undefined;
    const pose=profile&&object.cteAnchor?.vegetationPose;
    if(pose){
      const {x,y,z}=pose.normal,normal=new THREE.Vector3(x,z,y);
      transform.at.addScaledVector(normal,-pose.embed);
      if(profile.mode==='surface-align'){
        if(transform.key==='shrub'){
          // The old shrub's mesh starts .086 m above its model origin.
          const rise=transform.scale[1]*.086;
          transform.at.y+=rise;
          transform.at.addScaledVector(normal,-rise);
        }
        transform.slope=normal;
      }
    }
    const authored=object.cteAnchor?.variation;
    const variation=authored?.profile===profile?.id&&authored?.version===profile?.version?authored:undefined;
    const coefficients=kind?vegetationCoefficients(kind,{vegetationPose:pose,variation,
      trunkExtension:trunkExtension/transform.scale[1]},transform.yaw):null;
    return {transform,tiers,kind,coefficients,shadow:tiers.shadow??tiers[Math.min(2,tiers.length-1)]};
  },{
    ...options,
    releaseMaterials,
    disposeMaterials(){
      disposed=true;
      releaseMaterials();
      owned.clear();
      places?.then(shelf=>shelf.dispose()).catch(()=>{});
    },
  });
  controller.preload=asset=>profileFor(asset);
  return controller;
}

async function buildHangingProps(map,group,terrain,objects,{lanternId,artSet}){
  const moving=new THREE.Group(),materials=new Set();
  moving.name='Mounted scenery';
  try{
    const loaded=await Promise.allSettled(objects.map(async (object,index)=>{
      const {mount,mountPoint,vegetationPose}=object.cteAnchor;
      const transform=sceneryTransform(map,terrain,object);
      const {model=object.asset,library='act1',tint,mount:style}=object.act1Model;
      const sculpt=artSet?.parts(object);
      const parts=sculpt??await (library==='props'?loadPropVariant(model,folder):loadAct1Prop(model));
      const root=new THREE.Group(),swing=new THREE.Group(),local=new THREE.Group(),paper=[];
      root.name=object.id;
      if(mountPoint){
        root.position.set(mountPoint.x,mountPoint.z,mountPoint.y);
        if(artSet&&mount?.parent)root.position.copy(artSet.tie(mount.parent,root.position));
      }
      else root.position.copy(transform.at);
      root.rotation.y=transform.yaw;
      local.scale.fromArray(transform.scale);
      local.position.fromArray(mount?.pivot??[0,0,0]).multiply(local.scale).negate();
      if(!mountPoint&&vegetationPose){
        const {x,y,z}=vegetationPose.normal,normal=new THREE.Vector3(x,z,y);
        root.position.addScaledVector(normal,-vegetationPose.embed);
        root.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),normal));
      }
      root.add(swing);swing.add(local);moving.add(root);
      for(const part of parts){
        let material=part.material;
        const lantern=style==='eave'&&material.name==='Warm hanji paper';
        const dye=sculpt?undefined:tint;
        if(lantern||dye!==undefined){
          material=clonePropMaterial(material);
          materials.add(material);
          if(dye!==undefined)material.color.multiply(new THREE.Color(dye));
          if(lantern){material.emissive.setHex(0xffa255);paper.push(material);}
        }
        const mesh=new THREE.Mesh(part.geometry,material);
        mesh.applyMatrix4(part.matrixWorld);
        applyShadowPolicy(mesh);
        local.add(mesh);
      }
      return {root,parent:style==='eave'?mount?.parent:null,swing,paper,phase:index*.91,amplitude:style==='eave'?.027:.078,
        controlled:object.id===lanternId};
    }));
    const failed=loaded.find(result=>result.status==='rejected');
    if(failed)throw failed.reason;
    const mounts=loaded.map(result=>result.value);
    group.add(moving);
    return {
      draw(time,lantern=0,gust=0,broken){
        for(const {root,parent,swing,paper,phase,amplitude,controlled} of mounts){
          if(parent)root.visible=!broken?.has(parent);
          const blown=controlled?gust:0;
          swing.rotation.z=amplitude*Math.sin(time*1.5+phase)+.44*blown*Math.sin(time*5.1+phase);
          swing.rotation.x=amplitude*.6*Math.sin(time*1.9+phase)+.21*blown*Math.sin(time*4.3+phase);
          const glow=(controlled?lantern:1)*.57*(1+.066*Math.sin(time*2.13+phase));
          for(const material of paper){
            material.emissiveIntensity=glow;
            // Paper with no flame behind it is dull even where the last sun falls on it.
            if(controlled)material.color.setScalar(.42+.58*lantern);
          }
        }
      },
      dispose(){moving.removeFromParent();for(const material of materials)material.dispose();},
    };
  }catch(error){
    for(const material of materials)material.dispose();
    throw error;
  }
}

export async function buildWorldProps(map,group,terrain,art,animatedGate,options){
  if(!map.meta.cte)return buildLegacyWorldProps(map,group,terrain,art,animatedGate);
  const controller=createWorldPropBatches(group,art,{...options,animatedGate});
  try{
    const hanging=options?.animatedMounts?
      map.objects.filter(object=>object.act1Model&&
        object.cteAnchor?.mountPoint&&object.act1Model.mount):[];
    if(hanging.length){
      await controller.setMap({...map,objects:map.objects.filter(object=>!hanging.includes(object))},terrain);
      const moving=await buildHangingProps(map,options.dynamicGroup??group,terrain,hanging,options);
      const dispose=controller.dispose;
      controller.animateMounts=moving.draw;
      controller.dispose=()=>{moving.dispose();dispose();};
    }else await controller.setMap(map,terrain);
    return controller;
  }catch(error){
    controller.dispose();
    throw error;
  }
}

async function buildLegacyWorldProps(map, group, terrain, art, animatedGate) {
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
  const act1Entries=new Map();
  if(map.meta.map3||map.meta.cte){
    const assets=[...new Set(map.objects.map(o=>{
      const asset=map.meta.cte?(o.modelAsset??o.asset):o.asset;
      if(map.meta.cte&&asset==='altar')return 'stone-offering-altar';
      if(o.act1Model||(map.meta.cte||map.meta.stage>=4)&&Object.hasOwn(act1Props,asset))return asset;
    }).filter(Boolean))];
    await Promise.all(assets.map(async asset=>act1Entries.set('act1:'+asset,await loadAct1Prop(asset))));
  }
  const batches=new Map(), rockInstances=new Map();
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
    const sector=Math.floor(transform.at.x/sectors)+':'+Math.floor(transform.at.z/sectors);
    if(object.id===animatedGate){
      placed.set(object.id,{asset:object.asset,transform,modelCount:models.length});
      continue;
    }
    if(granite&&transform.key==='rock'){
      if(!rockInstances.has(sector))rockInstances.set(sector,[]);
      rockInstances.get(sector).push({matrix,id:object.id});
    }
    for (const model of models) {
      if (!batches.has(model)) batches.set(model, new Map());
      const groups=batches.get(model);
      if(!groups.has(sector))groups.set(sector,[]);
      const instance = new THREE.Matrix4().multiplyMatrices(matrix, model.matrixWorld);
      if (transform.crownWidth && model.name.includes('needle_cohorts')) {
        for (const axis of [0, 4, 8]) instance.elements[axis] *= transform.crownWidth;
      }
      groups.get(sector).push({matrix:instance,id:object.id});
    }
    placed.set(object.id, {asset: object.asset, transform, modelCount: models.length});
  }
  let triangles=0,drawBatches=0,alphaTriangles=0;
  const built=[],rendered=[],cutawayMaterials=new Map(),visualHits=[];
  const visualBounds=new THREE.Box3(),visualEnd=new THREE.Vector3();
  function instanceBatch(model,instances,lookupOnly=false,displayOnly=false){
    const material=finishes.get(model)??model.material;
    const mesh = new THREE.InstancedMesh(model.geometry, material, instances.length);
    mesh.name = 'Yeonmok · ' + model.name;
    applyShadowPolicy(mesh,lookupOnly?'none':'surface');
    mesh.visible = !lookupOnly;
    if(displayOnly)mesh.raycast=()=>{};
    instances.forEach(({matrix}, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
    built.push(mesh);
    if(!lookupOnly){
      rendered.push(mesh);
      const count=(mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)/3*mesh.count;
      drawBatches++;
      triangles+=count;
      if(material.alphaTest>0)alphaTriangles+=count;
    }
  }
  const preservedCrown=canopy&&entries.get('pine').find(model=>model.name.includes('needle_cohorts'));
  if(canopy&&!preservedCrown)throw Error('Pine selection mesh missing');
  const preservedRock=new Set(granite?entries.get('rock'):[]);
  for(const [model,groups] of batches)for(const instances of groups.values()){
    const isCrown=model===preservedCrown;
    // Three.js still raycasts original hidden meshes for both form studies.
    instanceBatch(model,instances,isCrown||preservedRock.has(model));
    if(isCrown)for(const display of canopy)instanceBatch(display,instances,false,true);
  }
  for(const display of granite??[]){
    for(const matrices of rockInstances.values())instanceBatch(display,matrices.map(({matrix,id})=>({
      matrix:new THREE.Matrix4().multiplyMatrices(matrix,display.matrixWorld),id
    })),false,true);
  }
  function cutawayMaterial(source,install){
    let material=cutawayMaterials.get(source);
    if(!material){
      // The GLB library shares source materials with the editor and other scenes.
      material=clonePropMaterial(source);
      install(material);
      cutawayMaterials.set(source,material);
    }
    return material;
  }
  return {
    placed,
    instances:placed.size,batches:drawBatches,triangles,alphaTriangles,
    installCutaway(install){
      const variant=source=>cutawayMaterial(source,install);
      for(const mesh of rendered)mesh.material=variant(mesh.material);
      return variant;
    },
    visualOccluded(caster,firstVisible,distance){
      const far=caster.far;
      caster.far=distance;
      visualBounds.makeEmpty().expandByPoint(caster.ray.origin).expandByPoint(caster.ray.at(distance,visualEnd));
      try{
        for(const mesh of rendered){
          if(!mesh.visible)continue;
          // The sector box is already in world coordinates for these placed batches.
          // Use the visible variant in place of the hidden editor lookup mesh.
          if(!visualBounds.intersectsBox(mesh.boundingBox)||!caster.ray.intersectsBox(mesh.boundingBox))continue;
          visualHits.length=0;
          THREE.InstancedMesh.prototype.raycast.call(mesh,caster,visualHits);
          if(firstVisible(visualHits))return true;
        }
        return false;
      }finally{
        visualHits.length=0;
        caster.far=far;
      }
    },
    dispose() {
      for(const mesh of built){mesh.removeFromParent();mesh.dispose();}
      for(const [model,material] of finishes)if(material!==model.material)material.dispose();
      for(const material of cutawayMaterials.values())material.dispose();
    },
  };
}
