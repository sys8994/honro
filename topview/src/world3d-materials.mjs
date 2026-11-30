import {THREE} from '../characters/world-api.mjs';

const assets = new URL('../assets/world3d/materials/', import.meta.url);

const land = {
  grass: ['forest', 0xcdd2c0, 0x525944],
  valley: ['forest', 0xc5cbbd, 0x485449],
  path: ['track', 0xd7cab3, 0x81765e],
  pathEdge: ['track', 0xd7cab3, 0x736e58],
  dirt: ['track', 0xb9ac98, 0x7d725d],
  rock: ['granite', 0xc9cbc2, 0x65665a],
  cliff: ['granite', 0xc6c6bc, 0x5b5c50],
  ramp: ['track', 0xd7cab3, 0x81765e],
  stairs: ['granite', 0xc4bba8, 0x7a7567],
  riser: ['granite', 0xaaa89e, 0x57594a],
  bank: ['granite', 0xa7aaa0, 0x49554d],
  riverbed: ['track', 0x8c9690, 0x374947],
};
const stoneFaces = new Set(['cliff', 'riser']);
const stoneGround = new Set(['rock', 'bank', 'stairs']);
const featheredTrack = new Set(['pathEdge', 'ramp']);

function shaderFields(shader) {
  shader.vertexShader = 'attribute vec4 terrainField; varying vec4 vTerrainField;\n'
    + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvTerrainField = terrainField;');
  shader.fragmentShader = 'varying vec4 vTerrainField;\n' + shader.fragmentShader;
}

function landShader(material, key, forest) {
  const isPathEdge = featheredTrack.has(key);
  const isStone = stoneFaces.has(key) || stoneGround.has(key);
  const isForest = key==='grass' || key==='valley';
  material.onBeforeCompile = shader => {
    shaderFields(shader);
    let sample = THREE.ShaderChunk.map_fragment;
    if (isPathEdge) {
      shader.uniforms.honroForest = {value: forest};
      shader.uniforms.honroForestTint = {value: new THREE.Color(land.grass[1])};
      shader.fragmentShader = 'uniform sampler2D honroForest; uniform vec3 honroForestTint;\n'
        + shader.fragmentShader;
      sample = `
        vec3 forest = texture2D(honroForest, vMapUv * (0.45 / 0.68)).rgb * honroForestTint;
        vec3 track = diffuseColor.rgb * texture2D(map, vMapUv).rgb;
        diffuseColor.rgb = mix(forest, track, smoothstep(0.0, 1.0, vTerrainField.w));
      `;
    }
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      ${sample}
      float moss = clamp(vTerrainField.x, 0.0, 1.0);
      float damp = clamp(vTerrainField.y, 0.0, 1.0);
      float variation = clamp(vTerrainField.z, 0.0, 1.0);
      diffuseColor.rgb *= mix(vec3(.82, .84, .80), vec3(1.13, 1.10, 1.01), variation);
      ${isStone
        ? 'vec3 mineral = diffuseColor.rgb; diffuseColor.rgb = mix(mineral, mineral * vec3(.72, .84, .58), moss * .68);'
        : isForest || isPathEdge
          ? 'diffuseColor.rgb *= mix(vec3(1.14, 1.01, .91), vec3(.80, .99, .75), smoothstep(.12, .78, moss) * (1.0 - vTerrainField.w));'
          : 'diffuseColor.rgb *= mix(vec3(1.06, .99, .91), vec3(.84, .95, .82), moss * .70);'}
      diffuseColor.rgb *= mix(vec3(1.0), vec3(.65, .75, .76), damp * .72);
    `).replace('#include <roughnessmap_fragment>', `
      ${THREE.ShaderChunk.roughnessmap_fragment}
      roughnessFactor *= 1.0 - clamp(vTerrainField.y, 0.0, 1.0) * .19;
    `);
  };
  material.customProgramCacheKey = () => isPathEdge ? 'terrain-edge' : isStone ? 'terrain-stone' : isForest ? 'terrain-forest' : 'terrain-land';
}

function creekShader(material, time) {
  material.onBeforeCompile = shader => {
    shaderFields(shader);
    shader.uniforms.honroWaterTime = time;
    shader.uniforms.honroSilt = {value: new THREE.Color(0x626653)};
    shader.uniforms.honroShallows = {value: new THREE.Color(0x4d5d54)};
    shader.uniforms.honroChannel = {value: new THREE.Color(0x2e4340)};
    shader.uniforms.honroFoam = {value: new THREE.Color(0x9ba895)};
    shader.fragmentShader = `
      uniform float honroWaterTime;
      uniform vec3 honroSilt, honroShallows, honroChannel, honroFoam;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      float shore = clamp(vTerrainField.x, 0.0, 1.0);
      float depth = clamp(vTerrainField.w, 0.0, 1.0);
      vec2 flowVector = vTerrainField.yz;
      vec2 flow = length(flowVector) > .01 ? normalize(flowVector) : vec2(0.0, 1.0);
      // Advect stable world UVs. Rotating absolute UVs by the local heading
      // would squeeze them into pinstripes where the stream bends.
      vec2 ripples = vNormalMapUv * vec2(.98, .56);
      float phaseA = fract(honroWaterTime*.21);
      float phaseB = fract(phaseA+.5);
      vec3 rippleA = texture2D(normalMap, ripples - flow * (.56*phaseA)).xyz * 2.0 - 1.0;
      vec3 rippleB = texture2D(normalMap, ripples + vec2(.14,.22) - flow * (.56*phaseB)).xyz * 2.0 - 1.0;
      vec3 reachNormal = mix(rippleA, rippleB, abs(phaseA*2.0-1.0));
      float trough = smoothstep(.00, .58, depth);
      vec3 waterColor = mix(honroSilt, honroShallows, smoothstep(.015, .44, shore));
      waterColor = mix(waterColor, honroChannel, trough * .88);
      float seams = reachNormal.y * .73 + reachNormal.x * .27;
      float eddies = seams + .19 * sin(ripples.y * 2.1 + ripples.x * 5.3);
      float brokenRim = smoothstep(.12, .37, eddies) * smoothstep(.03, .13, shore)
        * (1.0 - smoothstep(.16, .32, shore));
      diffuseColor.rgb = mix(waterColor, honroFoam, brokenRim * .18) * (1.0 + seams * .06);
    `).replace('#include <normal_fragment_maps>', `
      normal = normalize(tbn * vec3(reachNormal.xy * normalScale, max(.4, reachNormal.z)));
    `);
  };
  material.customProgramCacheKey = () => 'terrain-creek';
}

export function terrainUV(positions, key, alongFace) {
  const uv = [];
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (alongFace) {
      uv.push(alongFace[i / 3 * 2] * .66, alongFace[i / 3 * 2 + 1] * .66);
    } else if (key === 'water') {
      uv.push(x * .84, z * .84);
    } else if (stoneFaces.has(key)) {
      uv.push((x + z * .69) * .52, y * .66);
    } else {
      const frequency = land[key]?.[0] === 'track' ? .68 : stoneGround.has(key) ? .58 : .45;
      uv.push(x * frequency, z * frequency);
    }
  }
  return uv;
}

export function terrainMaterials() {
  const loader = typeof document === 'undefined' ? null : new THREE.TextureLoader();
  const textures = new Map(), pending = new Map(), waterTime = {value: 0};

  function load(family, channel) {
    const name = family + '-' + channel;
    if (!pending.has(name)) {
      pending.set(name, loader.loadAsync(new URL(name + '.webp', assets).href).then(texture => {
        texture.colorSpace = channel === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 4;
        textures.set(name, texture);
        return texture;
      }));
    }
    return pending.get(name);
  }

  function create(key) {
    const profile = land[key];
    const water = key === 'water';
    const material = new THREE.MeshStandardMaterial({
      color: profile?.[2] ?? (water ? 0x3d5349 : 0x59614a),
      roughness: water ? .49 : 1,
      metalness: 0,
      side: stoneFaces.has(key) ? THREE.DoubleSide : THREE.FrontSide,
    });
    let ready;
    if (loader && profile) {
      const [family, tint] = profile;
      const forest = featheredTrack.has(key) ? load('forest', 'color') : null;
      ready = Promise.all([load(family, 'color'), load(family, 'normal'), load(family, 'rough'), forest])
        .then(([colorMap, normalMap, roughnessMap, forestMap]) => {
          material.map = colorMap;
          material.normalMap = normalMap;
          material.roughnessMap = roughnessMap;
          const normalAmount = forestMap ? .26 : family === 'granite' ? .56 : .39;
          material.normalScale.setScalar(normalAmount);
          material.color.set(tint);
          landShader(material, key, forestMap);
          material.needsUpdate = true;
        });
    } else if (loader && water) {
      ready = load('water', 'normal').then(normalMap => {
        material.normalMap = normalMap;
        material.normalScale.setScalar(.41);
        // Use the normal texture for directional ripple and foam without a second material pass.
        creekShader(material, waterTime);
        material.needsUpdate = true;
      });
    }
    return {material, ready};
  }

  return {textures, create, update(seconds){waterTime.value = seconds;},
    dispose(){for (const texture of textures.values()) texture.dispose();}};
}
