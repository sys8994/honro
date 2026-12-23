import {waterStrandsGlsl} from './world3d-water-noise.mjs';
import {CAVE_MATERIALS} from './cte/environment-catalog.mjs';
import {installEnvironmentZones} from './world3d-environment-zones.mjs';
import {THREE} from '../characters/world-api.mjs';
import {artFrequency,landArt} from './world3d-surface-art.mjs';

const assets = new URL('../assets/world3d/materials/', import.meta.url);
const artAssets = new URL('../assets/world3d/art3/', import.meta.url);

// Cache the immutable decoded image only. Each terrain still owns its
// Texture wrapper, environment bindings and time-dependent uniforms.
const images=new Map();
async function terrainTexture(loader,url){
  let image=images.get(url);
  if(!image){
    image=loader.loadAsync(url).then(texture=>texture.image).catch(error=>{
      if(images.get(url)===image)images.delete(url);
      throw error;
    });
    images.set(url,image);
    if(images.size>32)images.delete(images.keys().next().value);
  }
  const texture=new THREE.Texture(await image);
  texture.needsUpdate=true;
  return texture;
}

const land = {
  grass: ['forest', 0xcdd2c0, 0x525944],
  valley: ['forest', 0xc5cbbd, 0x485449],
  path: ['track', 0xd5c8b1, 0x81765e],
  pathEdge: ['track', 0xd5c8b1, 0x736e58],
  dirt: ['track', 0xd5c8b1, 0x7d725d],
  rock: ['granite', 0xc9cbc2, 0x65665a],
  cliff: ['granite', 0xc6c6bc, 0x5b5c50],
  ramp: ['track', 0xd5c8b1, 0x81765e],
  caveDeckStone: ['granite', 0xa8aba5, 0x626662],
  caveTrimStone: ['granite', 0x969b95, 0x555b58],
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
const stoneFaces = new Set(['cliff', 'riser', 'caveTrimStone']);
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

function cteGroundShader(material,ground,track,stone,art,mosaic,cave=false) {
  const frequency=art?artFrequency:tileFrequency;
  const finish=art?.materialFinish;
  material.onBeforeCompile=shader=>{
    const forestDetail=landArt(shader,'grass',mosaic,art?.quality,finish);
    shader.uniforms.honroPaint=ground.paint;
    shader.uniforms.honroPaintGrid=ground.grid;
    shader.uniforms.honroPaintWorld=ground.world;
    for(const [name,maps] of [['Track',track],['Stone',stone]]) {
      for(const [i,channel] of ['Color','Normal','Rough'].entries())
        shader.uniforms['honro'+name+channel]={value:maps[i]};
    }
    for(const key of ['grass','path','dirt','rock'])
      shader.uniforms['honroTint_'+key]={value:new THREE.Color(finish?finishedTints[key]:land[key][1])};
    shader.fragmentShader=`
      uniform sampler2D honroPaint, honroTrackColor, honroTrackNormal, honroTrackRough;
      uniform sampler2D honroStoneColor, honroStoneNormal, honroStoneRough;
      uniform vec4 honroPaintGrid;
      uniform vec3 honroPaintWorld;
      uniform vec3 honroTint_grass, honroTint_path, honroTint_dirt, honroTint_rock;

      vec4 ctePaintCell(vec2 cell) {
        float index=cell.y*honroPaintGrid.x+cell.x;
        vec2 pixel=vec2(mod(index,honroPaintGrid.z),floor(index/honroPaintGrid.z));
        return floor(texelFetch(honroPaint,ivec2(pixel),0)*255.+.5);
      }
      // The authored neighborhood mask marks uniform cells. Their palette
      // never depends on either warp noise field.
      float honroGroundNoise(vec2 p);
      vec2 ctePaintWarp(vec2 p) {
        return (vec2(honroGroundNoise(p*1.19),honroGroundNoise(p*1.32+vec2(13.2,8.7)))-.5)*.29;
      }
      vec4 ctePalette(float i) {
        return max(1.-abs(vec4(1.,2.,3.,4.)-i),0.);
      }
      float ctePaintWeight(vec2 offset) {
        float q=length(offset)/1.40;
        float t=max(0.,1.-q);
        t*=t;
        return t*t*(4.*q+1.);
      }
      ${cave?`
      vec4 cteCavePalette(float i){return max(1.-abs(vec4(5.,6.,7.,8.)-i),0.);}
      void ctePaintMix(vec2 world,out vec4 paint,out vec4 cavePaint){
        vec2 local=(world-honroPaintWorld.xy)/honroPaintWorld.z;
        vec2 cell=clamp(floor(local),vec2(0.),honroPaintGrid.xy-1.);
        vec4 center=ctePaintCell(cell);
        paint=ctePalette(max(center.r,1.));cavePaint=cteCavePalette(center.r);
        if(center.a>0.||center.b<1.)return;
        vec2 offset=local-cell-.5+ctePaintWarp(world);
        float w=ctePaintWeight(offset);paint*=w;cavePaint*=w;
        int mask=int(center.b);
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
          if(x==0&&y==0)continue;
          if((mask&1)!=0){
            vec2 neighbor=vec2(float(x),float(y));
            float weight=ctePaintWeight(offset-neighbor),code=ctePaintCell(cell+neighbor).r;
            paint+=ctePalette(code)*weight;cavePaint+=cteCavePalette(code)*weight;
          }
          mask>>=1;
        }
        paint*=paint;cavePaint*=cavePaint;
        float sum=dot(paint+cavePaint,vec4(1.));paint/=sum;cavePaint/=sum;
      }
      `:`
      vec4 ctePaintMix(vec2 world) {
        vec2 local=(world-honroPaintWorld.xy)/honroPaintWorld.z;
        vec2 cell=clamp(floor(local),vec2(0.),honroPaintGrid.xy-1.);
        vec4 center=ctePaintCell(cell), base=ctePalette(max(center.r,1.));
        if(center.a>0.||center.b<1.)return base;
        // Radius + warp stays under 1.5 cells. A tile leaving the available
        // 3×3 neighborhood has zero weight at an ordinary cell boundary.
        vec2 offset=local-cell-.5+ctePaintWarp(world);
        vec4 weights=base*ctePaintWeight(offset);
        int mask=int(center.b);
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
          if(x==0&&y==0)continue;
          if((mask&1)!=0){
            vec2 neighbor=vec2(float(x),float(y));
            float weight=ctePaintWeight(offset-neighbor);
            if(weight>0.)weights+=ctePalette(ctePaintCell(cell+neighbor).r)*weight;
          }
          mask>>=1;
        }
        weights*=weights;
        return weights/dot(weights,vec4(1.));
      }
      `}
      #define HONRO_GROUND_SAMPLE(tex, rate) texture2DGradEXT(tex, groundXY*rate, groundDx*rate, groundDy*rate)
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 groundXY=vHonroSurface.xz;
      vec2 groundDx=dFdx(groundXY), groundDy=dFdy(groundXY);
      ${cave?'vec4 paint,cavePaint;ctePaintMix(groundXY,paint,cavePaint);':'vec4 paint=ctePaintMix(groundXY);'}

        // Blend the heightfield into a vertical granite projection by
        // interpolated slope. No face-level switch along the gorge.
        vec3 cliffAxis=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
        float cliffShare=1.-smoothstep(.31,.76,cliffAxis.y);
        vec2 cliffUV=vHonroSurface.zy*vec2(.46,.32);
        vec2 cliffST=vHonroSurface.xy*vec2(.46,.32);
        vec2 cliffDx=dFdx(cliffUV),cliffDy=dFdy(cliffUV);
        vec2 cliffSx=dFdx(cliffST),cliffSy=dFdy(cliffST);

      ${cave?`
        float soil=honroGroundNoise(groundXY*.36);
        // Broad slabs weather along the inclined bedding direction.
        float slateBand=dot(groundXY,vec2(.29,.54))+.19*soil;
        float parting=1.-smoothstep(.015,.087,abs(fract(slateBand)-.5));
      `:''}
      float trackShare=paint.y+paint.z;
      diffuseColor.rgb=vec3(0.);
      if(paint.x>.001)diffuseColor.rgb+=HONRO_GROUND_SAMPLE(map,${frequency.forest}).rgb*honroTint_grass*paint.x;
      if(trackShare>.001){
        ${cave?'':'float soil=paint.z>0.?honroGroundNoise(groundXY*.36):0.;'}
        vec3 clay=HONRO_GROUND_SAMPLE(honroTrackColor,${frequency.track}).rgb;
        ${finish?'clay=mix(clay,vec3(1.08,1.,.91)*dot(clay,vec3(.2126,.7152,.0722)),.38);':''}
        diffuseColor.rgb+=clay*(honroTint_path*paint.y+honroTint_dirt*vec3(1.,.9,.78)*(.87+soil*.25)*paint.z);
      }
      if(paint.w>.001)diffuseColor.rgb+=HONRO_GROUND_SAMPLE(honroStoneColor,${frequency.granite}).rgb*honroTint_rock*paint.w;
      ${cave?Object.values(CAVE_MATERIALS).map((p,i)=>`if(cavePaint[${i}]>.001)diffuseColor.rgb+=HONRO_GROUND_SAMPLE(${p.physical==='dirt'?'honroTrackColor':'honroStoneColor'},${(p.rate*(p.physical==='dirt'?frequency.track:frequency.granite)).toFixed(4)}).rgb*${p.physical==='dirt'?'honroTint_dirt':'honroTint_rock'}*vec3(${p.tint.map(n=>n.toFixed(3)).join(',')})*cavePaint[${i}];`).join('\n'):''}

        if(cliffShare>.001){
          vec3 granite=mix(texture2DGradEXT(honroStoneColor,cliffUV,cliffDx,cliffDy).rgb,
                           texture2DGradEXT(honroStoneColor,cliffST,cliffSx,cliffSy).rgb,
                           smoothstep(-.35,.35,cliffAxis.z-cliffAxis.x));
          vec3 rockTint=honroTint_rock;
          ${cave?'rockTint*=vec3(1.)+vec3(.18,.12,-.04)*cavePaint.x-vec3(.35,.28,.30)*cavePaint.y;':''}
          diffuseColor.rgb=mix(diffuseColor.rgb,granite*rockTint,cliffShare);
        }

      ${cave?'diffuseColor.rgb*=1.-cavePaint.w*(.19*parting+.064*fract(slateBand));':''}
      diffuseColor.rgb*=vec3(.83,.87,.86);
      ${art?`if(paint.x>.001){
        const float exposure=0.,damp=0.;
        vec3 baseGround=diffuseColor.rgb;
        ${forestDetail}
        diffuseColor.rgb=mix(baseGround,diffuseColor.rgb,paint.x);
      }`:''}
    `).replace('#include <normal_fragment_maps>',`
      vec3 groundN=vec3(0.);
      if(paint.x>.001)groundN+=((HONRO_GROUND_SAMPLE(normalMap,${frequency.forest}).xyz*2.-1.)*vec3(.28,.28,1.))*paint.x;
      if(trackShare>.001)groundN+=((HONRO_GROUND_SAMPLE(honroTrackNormal,${frequency.track}).xyz*2.-1.)*vec3(vec2(mix(.48,.19,paint.y)),1.))*trackShare;
      if(paint.w>.001)groundN+=((HONRO_GROUND_SAMPLE(honroStoneNormal,${frequency.granite}).xyz*2.-1.)*vec3(.55,.55,1.))*paint.w;
      ${cave?Object.values(CAVE_MATERIALS).map((p,i)=>`if(cavePaint[${i}]>.001)groundN+=((HONRO_GROUND_SAMPLE(${p.physical==='dirt'?'honroTrackNormal':'honroStoneNormal'},${(p.rate*(p.physical==='dirt'?frequency.track:frequency.granite)).toFixed(4)}).xyz*2.-1.)*vec3(${p.normal.toFixed(3)},${p.normal.toFixed(3)},1.))*cavePaint[${i}];`).join('\n'):''}
      groundN.xy*=1.-cliffShare*.82;
      normal=normalize(tbn*groundN);
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=0.;
      if(paint.x>.001)roughnessFactor+=HONRO_GROUND_SAMPLE(roughnessMap,${frequency.forest}).g*paint.x;
      if(trackShare>.001)roughnessFactor+=HONRO_GROUND_SAMPLE(honroTrackRough,${frequency.track}).g*trackShare;
      if(paint.w>.001)roughnessFactor+=HONRO_GROUND_SAMPLE(honroStoneRough,${frequency.granite}).g*paint.w;
      ${cave?Object.values(CAVE_MATERIALS).map((p,i)=>`if(cavePaint[${i}]>.001)roughnessFactor+=HONRO_GROUND_SAMPLE(${p.physical==='dirt'?'honroTrackRough':'honroStoneRough'},${(p.rate*(p.physical==='dirt'?frequency.track:frequency.granite)).toFixed(4)}).g*${p.rough.toFixed(3)}*cavePaint[${i}];`).join('\n'):''}
      roughnessFactor*=roughness*(1.-.13*paint.y);
    `);
  };
  material.customProgramCacheKey=()=>`terrain-cte-ground-context-${finish?'artq2':art?.quality?'artq':art?'art3':'original'}${cave?'-cave':''}`;
}

function creekShader(material, time, bed, art, quality, finish, substrates, hasCurrent, polished) {
  const waterLook=art?.waterLook;
  material.onBeforeCompile = shader => {
    shaderFields(shader);
    shader.vertexShader = 'attribute float waterImpact; varying float vWaterImpact;\n'
      + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWaterImpact = waterImpact;');
    if(hasCurrent){
      shader.vertexShader = `attribute vec2 waterCurrent;
        varying vec2 vWaterCurrent;
        varying vec2 vWaterXZ;
      ` + shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vWaterCurrent = waterCurrent;
        vWaterXZ = position.xz;`);
    }
    if(polished){
      shader.vertexShader = `attribute vec2 waterVelocity;
        attribute float waterShore;
        attribute vec3 waterRibbon;
        varying vec3 vRibbon;
        varying vec2 vWaterVelocity;
        varying float vWaterShore;
      ` + shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vRibbon = waterRibbon;
        vWaterVelocity = waterVelocity;
        vWaterShore = waterShore;`);
      shader.uniforms.honroCreekTint = {value: new THREE.Color(waterLook?.current??0x478480)};
      shader.uniforms.honroCreamFoam = {value: new THREE.Color(0xdde7db)};
    }
    shader.uniforms.honroWaterTime = time;
    shader.uniforms.honroBed = {value: bed};
    shader.uniforms.honroShallows = {value: new THREE.Color(waterLook?.shallows??(substrates?0x63847a:finish?0x7e8074:quality?0x818274:art?0x657469:0x4a574e))};
    shader.uniforms.honroChannel = {value: new THREE.Color(waterLook?.channel??(substrates?0x314f59:finish?0x495853:quality?0x425850:art?0x374942:0x2b3e3e))};
    if(polished&&waterLook?.aerial)shader.uniforms.honroWaterAerial={value:new THREE.Color(waterLook.aerial)};
    shader.uniforms.honroFoam = {value: new THREE.Color(quality?0xb9bbb0:0xa7b3a8)};
    if(substrates){
      for(const [index,name] of ['Forest','Track','Stone'].entries())
        shader.uniforms['honroBed'+name]={value:substrates[index]};
    }
    shader.fragmentShader = `
      varying float vWaterImpact;
      ${hasCurrent?'varying vec2 vWaterCurrent, vWaterXZ;':''}
      uniform float honroWaterTime;
      uniform sampler2D honroBed;
      uniform vec3 honroShallows, honroChannel, honroFoam;
      ${polished&&waterLook?.aerial?'uniform vec3 honroWaterAerial;':''}
      ${substrates?'uniform sampler2D honroBedForest, honroBedTrack, honroBedStone;':''}
      ${polished?`
        uniform vec3 honroCreekTint, honroCreamFoam;
        varying vec3 vRibbon;
        ${waterStrandsGlsl}
        varying vec2 vWaterVelocity;
        varying float vWaterShore;
        vec4 advectedReach(sampler2D detail, vec2 world, vec2 along, float elongation) {
          vec3 head=texture2D(detail,world*1.02).xyz*2.0-1.0;
          vec3 wake=texture2D(detail,(world+along*elongation)*1.02).xyz*2.0-1.0;
          float coarse=dot(head.xy,vec2(.65,.76));
          float tail=dot(wake.xy,vec2(.47,.89));
          float mark=max(coarse,tail*.78);
          return vec4(mix(head,wake,.36),.72*mark+.28*(coarse+tail)*.5);
        }
      `:hasCurrent?`
        float waterVein(vec2 world, vec2 axis) {
          float lane=dot(world,vec2(-axis.y,axis.x)), along=dot(world,axis);
          return sin(lane*11.3+sin(along*3.1+lane*2.0)*.83)*.64
            + sin(lane*22.9+along*1.13)*.36;
        }
      `:''}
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
      ${polished?`
        float speed=max(0.0,vWaterCurrent.x);
        float turbulence=clamp(vWaterCurrent.y,0.0,1.0);
        float running=smoothstep(.04,.41,speed);
        float movingFoam=0.0;
        if(running>0.0){
          vec2 downstream=flow*inversesqrt(max(dot(flow,flow),.0001));
          // Both samples advect at local surface speed. Each sample has
          // zero weight on its phase wrap, including at the fastest reaches.
          const float interval=.86;
          float runA=fract(honroWaterTime/interval),runB=fract(runA+.5);
          float weightA=smoothstep(0.,1.,1.-abs(runA*2.-1.));
          float elongation=mix(.11,.62,smoothstep(.28,1.,turbulence));
          vec4 streakA=advectedReach(normalMap,vWaterXZ-vWaterVelocity*(runA*interval),downstream,elongation);
          vec4 streakB=advectedReach(normalMap,vWaterXZ-vWaterVelocity*(runB*interval)+vec2(.39,.53),downstream,elongation);
          reachNormal=mix(reachNormal,mix(streakB.xyz,streakA.xyz,weightA),running*.74);
          // Shape the brightness of each translating patch before the
          // crossfade. A whitecap moves with it as it enters and fades out.
          float limit=mix(.135,.045,sqrt(turbulence));
          float contrast=mix(.12,.08,turbulence);
          movingFoam=mix(smoothstep(limit,limit+contrast,streakB.w),
            smoothstep(limit,limit+contrast,streakA.w),weightA);
        }
        float shoreWater=smoothstep(0.0,.84,clamp(vWaterShore,0.,1.));
        float edgeDepth=smoothstep(.005,.11,depth);
        float wetEdge=mix(shoreWater*.44,1.0,edgeDepth)*mix(.3,1.,shoreWater);
      `:hasCurrent?`
        float speed = clamp(vWaterCurrent.x,0.0,8.0);
        float turbulence = clamp(vWaterCurrent.y,0.0,1.0);
        float running = smoothstep(.03,.85,speed);
        float streak = 0.0;
        if(running>0.0){
          vec2 downstream = flow * inversesqrt(max(dot(flow,flow),.0001));
          vec2 across = vec2(-downstream.y,downstream.x);
          // Only the advection offset depends on the local flow vector.
          // Fixed phase axes keep changing directions from slicing the texture.
          vec2 drift = downstream*min(1.6,speed*.53);
          float runA=fract(honroWaterTime*.74),runB=fract(runA+.5);
          vec3 streamA=texture2D(normalMap,(vWaterXZ-drift*runA)*.83).xyz*2.0-1.0;
          vec3 streamB=texture2D(normalMap,(vWaterXZ-drift*runB)*.83+vec2(.49,.33)).xyz*2.0-1.0;
          vec3 streamNormal=mix(streamA,streamB,abs(runA*2.0-1.0));
          reachNormal=mix(reachNormal,streamNormal,running*.62);
          vec2 ne=vec2(.707107),nw=vec2(-.707107,.707107);
          vec4 weights=max(vec4(0.0),abs(vec4(downstream,dot(downstream,ne),dot(downstream,nw)))-.62);
          weights*=weights;
          // Crossfade stationary, elongated strands as the channel bends.
          // The advecting normal samples light up different parts along them.
          float veins=dot(weights,vec4(waterVein(vWaterXZ,vec2(1.,0.)),waterVein(vWaterXZ,vec2(0.,1.)),
            waterVein(vWaterXZ,ne),waterVein(vWaterXZ,nw)))/max(.001,dot(weights,vec4(1.)));
          streak=smoothstep(.32,.96,veins+.78*dot(streamNormal.xy,across));
        }
        float whitewater = smoothstep(.16,.88,turbulence)*running;
        float wetEdge = smoothstep(.006,.07,depth);
      `:''}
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
      ${polished?`
        float flowColor=running*wetEdge*(.26+.31*turbulence);
        waterColor=mix(waterColor,honroCreekTint,flowColor);
        float dryBlend=(1.-shoreWater)*(1.-smoothstep(.06,.38,depth));
        waterColor=mix(waterColor,bedColor*vec3(.81,.88,.87),dryBlend*.87);
        // Only the physical bank's narrow fringe reveals the lit terrain.
        float shoreFade=mix(1.-smoothstep(.025,.20,depth),1.,running);
        diffuseColor.a*=1.-(1.-shoreWater)*shoreFade*(.72-.22*smoothstep(.25,.84,depth));
        foam=foam*mix(.22,1.,wetEdge)*mix(1.,.33,running);
        // Signed travel time reaches zero at the same station as the
        // curtain. Blend the shared crest noise into the existing foam.
        vec4 crestSample=vec4(0.);
        float crestWeight=0.;
        if(vRibbon.z>0. && vRibbon.y> -1.45){
          float phase=vRibbon.y/1.6-honroWaterTime;
          vec3 ribbon=waterStrands(vRibbon.x+vRibbon.z*53.,phase);
          crestSample=waterCrest(ribbon);
          crestWeight=1.-smoothstep(0.,.52,-vRibbon.y);
          float ridge=clamp(ribbon.z*.94+smoothstep(.18,.84,ribbon.x)*.38,0.,1.);
          movingFoam=mix(movingFoam,ridge,smoothstep(-1.45,0.,vRibbon.y));
        }
        float whitewater=movingFoam*running*wetEdge*(.20+.63*smoothstep(.1,.88,turbulence));
        waterColor=mix(waterColor,honroCreamFoam,whitewater${waterLook?`*${waterLook.foam.toFixed(3)}`:''});
        reachNormal=mix(vec3(0.,0.,1.),reachNormal,mix(.27,1.,wetEdge));
      `:hasCurrent?`
        float thinWater = 1.0-smoothstep(.025,.25,depth);
        waterColor = mix(waterColor,bedColor*.88,thinWater*running*.21);
        waterColor = mix(waterColor,honroShallows*.91,running*wetEdge*(.18+.34*turbulence));
        waterColor *= 1.0 + streak*running*wetEdge*(.07+.24*turbulence);
        foam += streak*whitewater*wetEdge*.65;
      `:''}
      ${polished&&waterLook?.aerial?`
        vec2 viewReach=cameraPosition.xz-vWaterXZ;
        float sheen=pow(1.-clamp(cameraPosition.y*inversesqrt(dot(viewReach,viewReach)+cameraPosition.y*cameraPosition.y),0.,1.),4.);
        waterColor=mix(waterColor,honroWaterAerial,sheen*.42*(.85+current*.34));
      `:''}
      diffuseColor.rgb = mix(waterColor * (1.0+current*${quality?'.48':art?'.40':'.31'}), honroFoam, foam${waterLook?`*${waterLook.foam.toFixed(3)}`:''});
    `).replace('#include <normal_fragment_maps>', `
      normal = normalize(tbn * vec3(reachNormal.xy * normalScale * (.75+vWaterImpact*.24)${waterLook?`*${waterLook.normal.toFixed(3)}`:''}, max(.4, reachNormal.z)));
    `);
    if(polished)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      #include <opaque_fragment>
      gl_FragColor=mix(gl_FragColor,crestSample,crestWeight);
    `);
  };
  material.customProgramCacheKey = () => 'terrain-creek'+(substrates?'-depth':'')+(hasCurrent?'-current':'')+(polished?'-polish':'')+
    (finish?'-artq2':quality?'-artq':art?'-art3':'')+(waterLook?`-${waterLook.foam}-${waterLook.normal}-${!!waterLook.aerial}`:'');
}

// Projection follows world axes across adjoining outcrops. Never use a
// triangle's dominant axis as a UV seam. The low-frequency mineral wash
// follows bedding; the normal map supplies grain, not the major creases.
function stoneShader(material){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vStonePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStonePoint=position;');
    shader.fragmentShader='varying vec3 vStonePoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 axis=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
      vec3 w=axis*axis; w*=w; w/=dot(w,vec3(1.));
      vec3 uvw=vStonePoint*vec3(.46,.32,.46);
      vec3 stone=texture2D(map,uvw.zy).rgb*w.x+texture2D(map,uvw.xz).rgb*w.y+texture2D(map,uvw.xy).rgb*w.z;
      vec2 strata=vec2(uvw.x+.57*uvw.z,uvw.y+uvw.z*.21-uvw.x*.14);
      float stain=texture2D(map,strata*vec2(.32,.19)).g;
      vec3 rind=mix(vec3(.86,.95,1.03),vec3(1.30,1.29,1.23),smoothstep(.055,.44,stain));
      diffuseColor.rgb*=stone*rind*mix(1.02,1.09,axis.y);
    `).replace('#include <normal_fragment_maps>',`
      vec2 nx=texture2D(normalMap,uvw.zy).xy*2.-1.;
      vec2 ny=texture2D(normalMap,uvw.xz).xy*2.-1.;
      vec2 nz=texture2D(normalMap,uvw.xy).xy*2.-1.;
      vec3 grain=vec3(0.,nx.yx)*w.x+vec3(ny.x,0.,ny.y)*w.y+vec3(nz,0.)*w.z;
      normal=normalize(normal+mat3(viewMatrix)*grain*.33);
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=roughness*texture2D(roughnessMap,strata).g;
    `);
  };
  material.customProgramCacheKey=()=>'cte-stone';
}

function caveBodyShader(material){
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey;
  material.onBeforeCompile=shader=>{
    previous(shader);
    shader.vertexShader='attribute float caveRoughness; varying float vCaveRoughness;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCaveRoughness=caveRoughness;');
    shader.fragmentShader='varying float vCaveRoughness;\n'+shader.fragmentShader.replace('#include <metalnessmap_fragment>','roughnessFactor*=vCaveRoughness;\n#include <metalnessmap_fragment>');
  };
  material.customProgramCacheKey=()=>key()+'-cave-body';
}
function wetBankShader(material, banks) {
  const prior=material.onBeforeCompile,cacheKey=material.customProgramCacheKey;
  material.onBeforeCompile=shader=>{
    prior.call(material,shader);
    shader.uniforms.honroWetBanks=banks.texture;
    shader.uniforms.honroWetBankTransform=banks.transform;
    shader.uniforms.honroWetBankCells=banks.cells;
    shader.vertexShader='varying vec2 vHonroWetWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvHonroWetWorld=position.xz;');
    shader.fragmentShader=`varying vec2 vHonroWetWorld;
      uniform sampler2D honroWetBanks;
      uniform vec4 honroWetBankTransform;
      uniform vec4 honroWetBankCells;
    `+shader.fragmentShader.replace('#include <alphamap_fragment>',`
      #include <alphamap_fragment>
      // Filter inside one authored cell before sampling the shore mask.
      // Texture interpolation must not carry damp across a split cliff fan.
      vec2 cell=(vHonroWetWorld-honroWetBankCells.xy)*honroWetBankCells.z;
      vec2 protectedWorld=honroWetBankCells.xy+(floor(cell)+clamp(fract(cell),
        vec2(honroWetBankCells.w),vec2(1.-honroWetBankCells.w)))/honroWetBankCells.z;
      vec2 wetUv=(protectedWorld-honroWetBankTransform.xy)*honroWetBankTransform.zw;
      float bankDamp=0.0;
      if(all(greaterThanEqual(wetUv,vec2(0.)))&&all(lessThanEqual(wetUv,vec2(1.))))
        bankDamp=texture2D(honroWetBanks,wetUv).r;
      diffuseColor.rgb*=mix(vec3(1.0),vec3(.56,.68,.71),bankDamp);
    `).replace('#include <metalnessmap_fragment>',`
      roughnessFactor*=1.0-bankDamp*.36;
      #include <metalnessmap_fragment>
    `);
  };
  material.customProgramCacheKey=()=>cacheKey.call(material)+'-wet-bank';
}

export function terrainUV(positions, key, alongFace, art) {
  const uv = [];
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (alongFace) {
      const frequency=art?artFrequency.granite:.66;
      uv.push(alongFace[i / 3 * 2] * frequency, alongFace[i / 3 * 2 + 1] * frequency);
    } else if (key==='caveTrimTimber') {
      uv.push((x+z*.69)*.67,y*.58);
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
      const source=art?.textureUrl?.(file)??new URL(file + '.webp', derivative?artAssets:assets);
      pending.set(name, terrainTexture(loader,source.href).then(texture => {
        texture.colorSpace = channel === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 4;
        // All roughness lookups (including custom ground blends) read .g.
        if(channel==='rough'&&texture.image.width%2===0)texture.format=THREE.RGFormat;
        textures.set(name, texture);
        return texture;
      }));
    }
    return pending.get(name);
  }

  function create(key) {
    const localZones=key.startsWith('zone:');
    if(localZones)key=key.slice(5);
    const caveWater=key.startsWith('cave-water:');
    if(caveWater)key=key.slice('cave-water:'.length);
    const polished=key==='ctePolishedWater';
    const caveGround=key==='cteCaveGround'||key==='cteCaveWetGround';
    const caveBody=key==='cteCaveBody'||key==='cteCaveWetRock';
    const wetGround=key==='cteWetGround'||key==='cteCaveWetGround',wetRock=key==='cteWetRock'||key==='cteCaveWetRock';
    const stone=key==='cteRock'||wetRock||caveBody;
    const profile = land[stone?'cliff':key];
    const hasCurrent = key === 'cteFlowWater'||polished;
    const depthWater = key === 'cteWater'||hasCurrent;
    const water = key === 'water'||depthWater;
    const material = new THREE.MeshStandardMaterial({
      color: profile?.[2] ?? (water ? 0x3d5349 : 0x59614a),
      roughness: water ? (art?.quality&&art.qualityWater ? .49 : art?.water ? .67 : .56) : 1,
      metalness: 0,
      transparent: polished,
      vertexColors:caveBody,
      side: stoneFaces.has(stone?'cliff':key) ? THREE.DoubleSide : THREE.FrontSide,
    });
    let ready,bindGroundPaint,bindWetBanks;
    let banks;
    if(wetGround||wetRock){
      banks={texture:{value:null},transform:{value:new THREE.Vector4()},cells:{value:new THREE.Vector4()}};
      bindWetBanks=({texture,x,y,width,height,origin,step,density})=>{
        banks.texture.value=texture;
        banks.transform.value.set(x,y,1/width,1/height);
        banks.cells.value.set(...origin,1/step,.5/density);
      };
    }
    if(key==='cteGround'||wetGround||caveGround){
      const ground={paint:{value:null},grid:{value:new THREE.Vector4()},world:{value:new THREE.Vector3()}};
      bindGroundPaint=(paint,{width,height,origin,cellMeters})=>{
        ground.paint.value=paint;
        ground.grid.value.set(width,height,paint.image.width,paint.image.height);
        ground.world.value.set(...origin,cellMeters);
      };
      if(loader){
        const maps=family=>Promise.all(['color','normal','rough'].map(channel=>load(family,channel)));
        const mosaic=art?Promise.all([load('leaf','color'),load('granite','color')]):null;
        ready=Promise.all([maps('forest'),maps('track'),maps('granite'),mosaic])
          .then(([forest,track,stone,samples])=>{
            [material.map,material.normalMap,material.roughnessMap]=forest;
            material.color.set(art?.materialFinish?finishedTints.grass:land.grass[1]);
            cteGroundShader(material,ground,track,stone,art,samples,caveGround);
            if(wetGround)wetBankShader(material,banks);
            material.needsUpdate=true;
          });
      }
    } else if(key==='caveDeckStone'||key==='caveTrimStone'){
      material.color.setHex(key==='caveDeckStone'?0xffffff:0xe1e0d9);
      material.roughness=1;
      if(loader){
        const maps=['color','normal','mr'].map(channel=>{
          const name='cave-r2-weathered-stone-'+channel;
          if(!pending.has(name))pending.set(name,terrainTexture(loader,new URL('../assets/terrain/'+name+'.png',import.meta.url).href).then(map=>{
            map.colorSpace=channel==='color'?THREE.SRGBColorSpace:THREE.NoColorSpace;
            map.flipY=false;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;textures.set(name,map);return map;
          }));
          return pending.get(name);
        });
        ready=Promise.all(maps).then(([color,normal,mr])=>{
          material.map=color;material.normalMap=normal;material.roughnessMap=mr;material.normalScale.setScalar(.55);material.needsUpdate=true;
        });
      }
    } else if (loader && profile) {
      const landKey=stone?'cliff':key;
      const [family, tint] = profile;
      const secondary = stone?null:featheredTrack.has(landKey) ? 'forest' : surfaceCover[landKey];
      const cover = secondary ? Promise.all(['color', 'normal', 'rough'].map(channel => load(secondary, channel))) : null;
      const artGround=art&&(['grass','valley','pathEdge','ramp'].includes(landKey));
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
          material.color.set(finish ? finishedTints[landKey] ?? tint : tint);
          if(stone)stoneShader(material);
          else landShader(material, landKey, coverMaps, art, samples);
          if(caveBody)caveBodyShader(material);
          if(wetRock)wetBankShader(material,banks);
          material.needsUpdate = true;
        });
    } else if(key==='caveDeckTimber'||key==='caveTrimTimber'){
      // R2 cave-only: share the same authored maps with cave prop GLBs. Walking surface and HPX are unchanged.
      material.color.setHex(key==='caveDeckTimber'?0xffffff:0xd7d5ce);
      material.roughness=1;
      if(loader){
        const maps=['color','normal','mr'].map(channel=>{
          const name='cave-r2-'+(key==='caveDeckTimber'?'deck-wood':'damp-wood')+'-'+channel;
          if(!pending.has(name))pending.set(name,terrainTexture(loader,new URL('../assets/terrain/'+name+'.png',import.meta.url).href).then(map=>{
            map.colorSpace=channel==='color'?THREE.SRGBColorSpace:THREE.NoColorSpace;
            map.flipY=false;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;textures.set(name,map);return map;
          }));
          return pending.get(name);
        });
        ready=Promise.all(maps).then(([color,normal,mr])=>{
          material.map=color;material.normalMap=normal;material.roughnessMap=mr;material.normalScale.setScalar(.45);material.needsUpdate=true;
        });
      }
    } else if(key==='cteDeck'){
      material.color.setHex(0x946e4e);
      if(loader){
        if(!pending.has('cteDeck'))pending.set('cteDeck',terrainTexture(loader,new URL('../assets/terrain/deck-grain.webp',import.meta.url).href));
        ready=pending.get('cteDeck').then(map=>{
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
        creekShader(material, waterTime, depthWater?null:bed, caveWater?{...art?.water,waterLook:{shallows:0x405b60,channel:0x263c46,current:0x4b7779,aerial:0x718895,foam:.55,normal:.72}}:art?.water, quality, quality&&art.materialFinish,
          depthWater?bed:null,hasCurrent,polished);
        material.needsUpdate = true;
      });
    }
    let bindEnvironment;
    if(localZones)ready=Promise.resolve(ready).then(()=>{bindEnvironment=installEnvironmentZones(material);});
    return {material,ready,bindGroundPaint,bindWetBanks,...(localZones?{bindEnvironment:zones=>bindEnvironment?.(zones)}:{})};
  }

  return {textures, create, update(seconds){waterTime.value = seconds;},
    dispose(){for (const texture of textures.values()) texture.dispose();}};
}
