import {THREE} from '../characters/world-api.mjs';
import {artFrequency,landArt} from './world3d-surface-art.mjs';

const assets = new URL('../assets/world3d/materials/', import.meta.url);
const artAssets = new URL('../assets/world3d/art3/', import.meta.url);

const land = {
  grass: ['forest', 0xcdd2c0, 0x525944],
  valley: ['forest', 0xc5cbbd, 0x485449],
  path: ['track', 0xd5c8b1, 0x81765e],
  pathEdge: ['track', 0xd5c8b1, 0x736e58],
  dirt: ['track', 0xd5c8b1, 0x7d725d],
  rock: ['granite', 0xc9cbc2, 0x65665a],
  cliff: ['granite', 0xc6c6bc, 0x5b5c50],
  ramp: ['track', 0xd5c8b1, 0x81765e],
  stairs: ['granite', 0xc4bba8, 0x7a7567],
  riser: ['granite', 0xaaa89e, 0x57594a],
  bank: ['granite', 0xa7aaa0, 0x49554d],
  riverbed: ['track', 0x8c9690, 0x374947],
};
// One tint per substrate, drawn over the existing shared PBR maps.
const finishedTints = {
  grass: 0xbccbc5, valley: 0xb1c7c0,
  path: 0xd4cec8, pathEdge: 0xd4cec8, dirt: 0xd0c9c3, ramp: 0xd4cec8,
  rock: 0xc6c9cf, cliff: 0xbfc6cd, stairs: 0xbac3c8, riser: 0xa8afb2,
  bank: 0xa2abb1, riverbed: 0x8c9796,
};
const stoneFaces = new Set(['cliff', 'riser']);
const stoneGround = new Set(['rock', 'bank', 'stairs']);
const featheredTrack = new Set(['pathEdge', 'ramp']);
const surfaceCover = {cliff: 'moss', bank: 'wet'};
const tileFrequency = {forest: .45, track: .68, granite: .66, moss: .48, wet: .77};

function shaderFields(shader) {
  shader.vertexShader = 'attribute vec4 terrainField; varying vec4 vTerrainField;\n'
    + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvTerrainField = terrainField;');
  shader.fragmentShader = 'varying vec4 vTerrainField;\n' + shader.fragmentShader;
}

function landShader(material, key, cover, art, mosaic) {
  const edge = featheredTrack.has(key);
  const stone = stoneFaces.has(key) || stoneGround.has(key);
  const forest = key === 'grass' || key === 'valley';
  const finish = art?.materialFinish;
  const plantColor = finish ? 'mix(vec3(.98,1.0,.98),vec3(.79,.97,.87),smoothstep(.13,.80,growth))'
    : 'mix(vec3(1.05,.99,.91),vec3(.81,.99,.76),smoothstep(.13,.80,growth))';
  const compactClay = finish && land[key][0] === 'track' && key !== 'riverbed';
  const temperClay = pigment => compactClay
    ? `
${pigment} = mix(${pigment}, vec3(1.08,1.0,.91)
      * dot(${pigment}, vec3(.2126,.7152,.0722)), .38);
` : '';
  material.onBeforeCompile = shader => {
    shaderFields(shader);
    let albedo = THREE.ShaderChunk.map_fragment + temperClay('diffuseColor.rgb');
    let normal = THREE.ShaderChunk.normal_fragment_maps;
    let rough = THREE.ShaderChunk.roughnessmap_fragment;
    if (cover) {
      const [base, detail, response] = cover;
      shader.uniforms.honroCover = {value: base};
      shader.uniforms.honroCoverNormal = {value: detail};
      shader.uniforms.honroCoverRoughness = {value: response};
      const tint = edge ? (finish ? finishedTints.grass : land.grass[1])
        : key === 'bank' ? (finish ? 0xacb6af : 0xb2b5a9) : (finish ? 0x919d88 : 0x989c86);
      shader.uniforms.honroCoverTint = {value: new THREE.Color(tint)};
      const frequency=art?artFrequency:tileFrequency;
      const baseRole=land[key][0], coverRole=edge?'forest':surfaceCover[key];
      shader.fragmentShader = `
        uniform sampler2D honroCover, honroCoverNormal, honroCoverRoughness;
        uniform vec3 honroCoverTint;
      ` + shader.fragmentShader;
      albedo = `
        vec2 coverUV = vMapUv * ${edge ? frequency.forest/frequency.track :
          art ? frequency[coverRole]/frequency[baseRole] : (key==='bank'?.77:.48)/.66};
        float coverMix = ${edge
          ? '1.0 - smoothstep(.06, .92, vTerrainField.w)'
          : key === 'bank'
            ? (finish ? 'smoothstep(.24,.87,vTerrainField.y + (vTerrainField.z-.5)*.28)*.82'
              : 'smoothstep(.31,.91,vTerrainField.y + (vTerrainField.z-.5)*.21)*.76')
            : 'smoothstep(.34,.82,vTerrainField.x + (vTerrainField.z-.5)*.17)*.47'};
        vec3 baseColor = diffuseColor.rgb * texture2D(map, vMapUv).rgb;${temperClay('baseColor')}
        vec3 coverColor = texture2D(honroCover, coverUV).rgb * honroCoverTint;
        diffuseColor.rgb = mix(baseColor, coverColor, coverMix);
      `;
      normal = `
        vec3 baseN = 2.0 * texture2D(normalMap, vNormalMapUv).xyz - 1.0;
        vec3 coverN = 2.0 * texture2D(honroCoverNormal, coverUV).xyz - 1.0;
        baseN.xy *= normalScale;
        coverN.xy *= .34;
        normal = normalize(tbn * mix(baseN, coverN, coverMix));
      `;
      rough = `
        float roughnessFactor = roughness * mix(texture2D(roughnessMap, vRoughnessMapUv).g,
          texture2D(honroCoverRoughness, coverUV).g, coverMix);
      `;
    }
    const artColor=art?landArt(shader,key,mosaic,art.quality,finish):'';
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      ${albedo}
      float growth = clamp(vTerrainField.x, 0.0, 1.0);
      float damp = clamp(vTerrainField.y, 0.0, 1.0);
      float exposure = clamp(vTerrainField.z, 0.0, 1.0);
      diffuseColor.rgb *= mix(vec3(.83,.87,.86), vec3(1.11,1.09,1.06), exposure);
      ${stone && !cover
        ? `diffuseColor.rgb *= mix(vec3(1.0),vec3(${finish ? '.84,.92,.81' : '.80,.88,.70'}),growth*.56);`
        : edge
          ? `diffuseColor.rgb *= mix(vec3(1.0),${plantColor},coverMix);`
          : forest
            ? `diffuseColor.rgb *= ${plantColor};`
            : ''}
      diffuseColor.rgb *= mix(vec3(1.0), vec3(.58,.65,.65), damp * ${key === 'bank' ? (finish?'.49':art?.quality?'.42':art?'.62':'.87') : '.59'});
      ${artColor}
    `).replace('#include <normal_fragment_maps>', normal)
      .replace('#include <roughnessmap_fragment>', `
      ${rough}
      roughnessFactor *= 1.0 - damp * ${key === 'bank' ? (art?'.24':'.42') : '.22'};
    `);
  };
  material.customProgramCacheKey = () => `terrain-${key}-${finish?'artq2':art?.quality?'artq':art?'art3':'original'}`;
}

function creekShader(material, time, bed, art, quality, finish, substrates) {
  material.onBeforeCompile = shader => {
    shaderFields(shader);
    shader.vertexShader = 'attribute float waterImpact; varying float vWaterImpact;\n'
      + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWaterImpact = waterImpact;');
    shader.uniforms.honroWaterTime = time;
    shader.uniforms.honroBed = {value: bed};
    shader.uniforms.honroShallows = {value: new THREE.Color(substrates?0x63847a:finish?0x7e8074:quality?0x818274:art?0x657469:0x4a574e)};
    shader.uniforms.honroChannel = {value: new THREE.Color(substrates?0x314f59:finish?0x495853:quality?0x425850:art?0x374942:0x2b3e3e)};
    shader.uniforms.honroFoam = {value: new THREE.Color(quality?0xb9bbb0:0xa7b3a8)};
    if(substrates){
      for(const [index,name] of ['Forest','Track','Stone'].entries())
        shader.uniforms['honroBed'+name]={value:substrates[index]};
    }
    shader.fragmentShader = `
      varying float vWaterImpact;
      uniform float honroWaterTime;
      uniform sampler2D honroBed;
      uniform vec3 honroShallows, honroChannel, honroFoam;
      ${substrates?'uniform sampler2D honroBedForest, honroBedTrack, honroBedStone;':''}
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      float depth = ${substrates?'max(vTerrainField.w, 0.0)':'clamp(vTerrainField.w, 0.0, 1.0)'};
      vec2 flow = vTerrainField.yz;
      // Two crossfading, slowly drifting samples in fixed axes. Local flow
      // advects the pattern without twisting its UVs at bends.
      vec2 uv = vNormalMapUv;
      float phaseA = fract(honroWaterTime*.19);
      float phaseB = fract(phaseA+.5);
      vec2 waveUV = uv * ${quality?'vec2(.81,1.57)':'vec2(1.0)'};
      vec3 rippleA = texture2D(normalMap, waveUV*.83 - flow*(.38*phaseA)).xyz*2.0-1.0;
      vec3 rippleB = texture2D(normalMap, waveUV*1.19 + vec2(.29,.23) - flow*(.46*phaseB)).xyz*2.0-1.0;
      vec3 reachNormal = mix(rippleA, rippleB, abs(phaseA*2.0-1.0));
      ${substrates?`
        // The CTE face carries its actual bottom material and depth in metres.
        vec2 bedUV = uv + reachNormal.xy*.012;
        float substrate = vTerrainField.x;
        vec3 bedColor;
        if(substrate>2.5) bedColor=texture2D(honroBedStone, bedUV*.93).rgb;
        else if(substrate>.5){
          bedColor=texture2D(honroBedTrack, bedUV*.97).rgb;
          if(substrate>1.5)bedColor*=vec3(.91,.89,.79);
        }else bedColor=texture2D(honroBedForest, bedUV*.69).rgb*vec3(.88,.96,.87);
        float bedVisible = 1.0-smoothstep(.16,.61,depth);
        vec3 shoalColor = mix(honroShallows, bedColor, .80*bedVisible);
        vec3 waterColor = mix(shoalColor, honroChannel, smoothstep(.30,1.4,depth));
      `:`
        vec3 bedColor = texture2D(honroBed, uv*1.08 + reachNormal.xy*.012).rgb;
        float bedVisible = 1.0-smoothstep(${finish?'.21':quality?'.23':'.07'},${finish?'.84':quality?'.87':art?'.88':'.75'},depth);
        vec3 waterColor = mix(honroChannel, mix(honroShallows, bedColor*${finish?'vec3(.97,.93,.84)':quality?'vec3(.91,.87,.77)':'vec3(.71,.78,.70)'}, ${quality?'.67':art?'.72':'.58'}), bedVisible);
      `}
      float current = dot(reachNormal.xy, vec2(.76,.46));
      float eddy = smoothstep(.045,.19, current + reachNormal.x*.43);
      float foam = eddy * smoothstep(.15,.80,vWaterImpact) * ${art?'.47':'.37'};
      ${quality?`
        // Use the authored bathymetry as a taper. Longer current marks in the
        // pool and small broken light bands follow the moving normal samples.
        float shoal = 1.0-smoothstep(.26,.61,depth);
        float lightBands = smoothstep(.05,.26, current + reachNormal.y*.32);
        float pool = smoothstep(.46,.87,depth);
        waterColor = mix(waterColor,waterColor*vec3(${finish?'1.03,1.07,1.06':'1.03,1.14,1.12'}),pool*.72);
        foam += shoal*lightBands*${finish?'.075':'.092'} + pool*lightBands*${finish?'.035':'.045'};
      `:art?`
        float edge = 1.0-smoothstep(.17,.46,depth);
        float seam = smoothstep(.08,.28,current) * (.85+.15*reachNormal.y);
        foam += edge*seam*.11;
      `:''}
      diffuseColor.rgb = mix(waterColor * (1.0+current*${quality?'.48':art?'.40':'.31'}), honroFoam, foam);
    `).replace('#include <normal_fragment_maps>', `
      normal = normalize(tbn * vec3(reachNormal.xy * normalScale * (.75+vWaterImpact*.24), max(.4, reachNormal.z)));
    `);
  };
  material.customProgramCacheKey = () => 'terrain-creek'+(substrates?'-depth':'')+
    (finish?'-artq2':quality?'-artq':art?'-art3':'');
}

export function terrainUV(positions, key, alongFace, art) {
  const uv = [];
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (alongFace) {
      const frequency=art?artFrequency.granite:.66;
      uv.push(alongFace[i / 3 * 2] * frequency, alongFace[i / 3 * 2 + 1] * frequency);
    } else if (key === 'water') {
      const frequency=art?.water?.61:.71;
      uv.push(x * frequency, z * frequency);
    } else if (stoneFaces.has(key)) {
      uv.push((x + z * .69) * .52, y * .66);
    } else {
      const frequencies=art?artFrequency:tileFrequency;
      const frequency = frequencies[land[key]?.[0]] ?? frequencies.forest;
      uv.push(x * frequency, z * frequency);
    }
  }
  return uv;
}

export function terrainMaterials(art) {
  const loader = typeof document === 'undefined' ? null : new THREE.TextureLoader();
  const textures = new Map(), pending = new Map(), waterTime = {value: 0};

  function load(family, channel) {
    const prefix = family === 'water' ? family : `cc0-${family}`;
    const name = `${prefix}-${channel}`;
    if (!pending.has(name)) {
      const derivative=art&&channel==='color'&&(['forest','track','granite','leaf'].includes(family));
      const file=derivative?(family==='leaf'?'leaf-color':`${art.color}-${family}-color`):name;
      pending.set(name, loader.loadAsync(new URL(file + '.webp', derivative?artAssets:assets).href).then(texture => {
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
    const depthWater = key === 'cteWater';
    const water = key === 'water'||depthWater;
    const material = new THREE.MeshStandardMaterial({
      color: profile?.[2] ?? (water ? 0x3d5349 : 0x59614a),
      roughness: water ? (art?.quality&&art.qualityWater ? .49 : art?.water ? .67 : .56) : 1,
      metalness: 0,
      side: stoneFaces.has(key) ? THREE.DoubleSide : THREE.FrontSide,
    });
    let ready;
    if (loader && profile) {
      const [family, tint] = profile;
      const secondary = featheredTrack.has(key) ? 'forest' : surfaceCover[key];
      const cover = secondary ? Promise.all(['color', 'normal', 'rough'].map(channel => load(secondary, channel))) : null;
      const artGround=art&&(['grass','valley','pathEdge','ramp'].includes(key));
      const mosaic=artGround?Promise.all([load('leaf','color'),load('granite','color')]):null;
      ready = Promise.all([load(family, 'color'), load(family, 'normal'), load(family, 'rough'), cover, mosaic])
        .then(([colorMap, normalMap, roughnessMap, coverMaps, samples]) => {
          material.map = colorMap;
          material.normalMap = normalMap;
          material.roughnessMap = roughnessMap;
          const finish=art?.materialFinish;
          const normalAmount = family === 'granite' ? (finish ? .57 : art?.quality ? .53 : .63)
            : finish ? (family === 'forest' ? .34 : .45) : .39;
          material.normalScale.setScalar(normalAmount);
          material.color.set(finish ? finishedTints[key] ?? tint : tint);
          landShader(material, key, coverMaps, art, samples);
          material.needsUpdate = true;
        });
    } else if(key==='cteDeck'){
      material.color.setHex(0x946e4e);
      if(loader){
        ready=loader.loadAsync(new URL('../assets/terrain/deck-grain.webp',import.meta.url).href).then(map=>{
          map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
          material.map=map;material.needsUpdate=true;textures.set('cteDeck',map);
        });
      }
    } else if (loader && water) {
      const bottom=depthWater
        ?Promise.all(['forest','track','granite'].map(family=>load(family,'color')))
        :load('wet','color');
      ready = Promise.all([load('water', 'normal'), bottom]).then(([normalMap, bed]) => {
        material.normalMap = normalMap;
        material.normalScale.setScalar(.49);
        // Use the normal texture for directional ripple and foam without a second material pass.
        const quality=art?.quality&&art.qualityWater;
        creekShader(material, waterTime, depthWater?null:bed, art?.water, quality, quality&&art.materialFinish,depthWater?bed:null);
        material.needsUpdate = true;
      });
    }
    return {material, ready};
  }

  return {textures, create, update(seconds){waterTime.value = seconds;},
    dispose(){for (const texture of textures.values()) texture.dispose();}};
}
