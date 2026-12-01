import {THREE} from '../characters/world-api.mjs';

export function terrainArt(search){
  const query=new URLSearchParams(search), mode=query.get('art3');
  if(mode==='0')return null;
  const quality=mode!=='material'&&query.get('artq')!=='0';
  return {color:query.get('art3Color')==='scan'?'scan':'balanced',
    relief:mode!=='material',scatter:mode!=='material',water:mode!=='material',
    quality,materialFinish:quality&&query.get('artq2')!=='0',rockRamp:query.get('artq2Ramp')==='rock',
    qualityRelief:query.get('artqRelief')!=='0',
    qualityWater:query.get('artqWater')!=='0'};
}

export const artFrequency={forest:.37,track:.57,granite:.53,moss:.44,wet:.69};

const groundNoise=`
  float honroHash(vec2 p){
    vec3 v=fract(vec3(p.xyx)*.1031);
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float honroGroundNoise(vec2 p){
    vec2 base=floor(p), a=fract(p);
    a=a*a*(3.0-2.0*a);
    return mix(mix(honroHash(base),honroHash(base+vec2(1.,0.)),a.x),
      mix(honroHash(base+vec2(0.,1.)),honroHash(base+1.0),a.x),a.y);
  }
`;

export function landArt(shader,key,samples,quality,finish){
  shader.vertexShader='varying vec3 vHonroSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvHonroSurface=position;');
  shader.fragmentShader='varying vec3 vHonroSurface;\n'+groundNoise+shader.fragmentShader;
  const mosaic=Boolean(samples);
  if(mosaic){
    const [leaves,stone]=samples;
    shader.uniforms.honroLeafLitter={value:leaves};
    shader.uniforms.honroExposedStone={value:stone};
    shader.fragmentShader='uniform sampler2D honroLeafLitter, honroExposedStone;\n'+shader.fragmentShader;
    const share=key==='pathEdge'||key==='ramp'?'coverMix':'1.0';
    const rampStone=finish&&key==='ramp';
    if(rampStone){
      const varying='varying float vHonroConnectorStone;\n';
      shader.vertexShader='attribute float connectorStone;\n'+varying+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvHonroConnectorStone=connectorStone;');
      shader.fragmentShader=varying+shader.fragmentShader;
    }
    if(quality)return `
      vec2 g=vHonroSurface.xz;
      // The large patches cross mesh borders and are sampled at the same world scale.
      float shoulder=honroGroundNoise(g*vec2(.21,.29)+vec2(-1.8,3.4));
      float seam=honroGroundNoise(vec2(g.x+g.y*.33,g.y-g.x*.18)*.63);
      float grouping=shoulder*.77+seam*.23;
      float footing=smoothstep(${finish?'.62,.82':'.58,.79'},grouping+(exposure-.5)*.16)*${share};
      float litter=smoothstep(.37,.62,1.0-grouping)*${share}*(1.0-footing);
      vec3 needles=texture2D(honroLeafLitter,g*.42).rgb*vec3(${finish?'.91,.95,.92':'.99,.93,.82'});
      vec3 weathered=texture2D(honroExposedStone,g*.38).rgb*vec3(${finish?'.84,.90,.91':'.76,.83,.79'});
      diffuseColor.rgb=mix(diffuseColor.rgb,needles,litter*${finish?'.54':'.62'});
      diffuseColor.rgb=mix(diffuseColor.rgb,weathered,footing*${finish?'.48':'.63'});
      ${rampStone?'diffuseColor.rgb=mix(diffuseColor.rgb,weathered*1.18,clamp(vHonroConnectorStone,0.0,1.0)*.93);':''}
      diffuseColor.rgb*=mix(vec3(${finish?'.90,.95,.94':'.93,.97,.88'}),vec3(${finish?'1.11,1.12,1.09':'1.12,1.11,1.06'}),smoothstep(.22,.72,grouping));
    `;
    return `
      vec2 g=vHonroSurface.xz;
      float groundMass=honroGroundNoise(g*vec2(.49,.36));
      float groundEdge=honroGroundNoise(g*1.28+vec2(9.4,-6.));
      float mass=groundMass*.74+groundEdge*.26;
      float slab=smoothstep(.59,.78,mass+(exposure-.5)*.16)*${share};
      float litter=smoothstep(.37,.59,1.0-mass+damp*.12)*${share}*(1.0-slab);
      vec3 groundLeaf=texture2D(honroLeafLitter,g*.49).rgb*vec3(.96,.94,.85);
      vec3 groundStone=texture2D(honroExposedStone,g*.41).rgb*vec3(.61,.72,.64);
      diffuseColor.rgb=mix(diffuseColor.rgb,groundLeaf,litter*.55);
      diffuseColor.rgb=mix(diffuseColor.rgb,groundStone,slab*.47);
      diffuseColor.rgb*=mix(vec3(.89,.96,.88),vec3(1.10,1.06,1.00),smoothstep(.19,.75,mass));
    `;
  }
  if(key==='cliff'||key==='riser'){
    if(quality)return `
      vec3 p=vHonroSurface;
      float seam=(p.x+p.z*.51)*.40 + p.y*.39;
      float block=honroGroundNoise(vec2(seam,p.z*.27-p.x*.23));
      float face=smoothstep(.20,.74,block);
      // Keep the scan visible in the larger granite planes and break their
      // shallow joints in irregular groups rather than drawing continuous bands.
      float joint=smoothstep(.89,.995,abs(sin(seam*6.7+p.y*1.7+block*2.7)));
      joint*=smoothstep(.29,.49,block)*(1.0-smoothstep(.64,.84,block));
      vec3 granite=mix(vec3(${finish?'.133,.148,.143':'.13,.137,.119'}),vec3(${finish?'.25,.25,.244':'.265,.253,.216'}),face);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(${finish?'1.17,1.21,1.23':'1.25,1.27,1.23'}),granite,${finish?'.19':'.31'})*(1.0-joint*${finish?'.13':'.16'});
    `;
    return `
      vec3 p=vHonroSurface;
      float strata=honroGroundNoise(vec2((p.x+p.z*.59)*.88,p.y*.91+p.x*.21));
      float flake=smoothstep(.27,.73,strata);
      diffuseColor.rgb*=mix(vec3(.95,1.02,1.12),vec3(1.48,1.53,1.52),flake);
    `;
  }
  if(key==='bank'){
    if(quality)return `
      vec2 p=vHonroSurface.xz;
      float shelf=honroGroundNoise(p*vec2(.80,.91));
      float wet=1.0-smoothstep(${finish?'-.48,.07':'-.49,-.02'},vHonroSurface.y+(shelf-.5)*${finish?'.27':'.19'});
      vec3 gravel=mix(vec3(${finish?'.178,.175,.16':'.18,.169,.134'}),vec3(${finish?'.087,.102,.098':'.109,.125,.111'}),wet);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(${finish?'.99,1.03,1.04':'1.04,1.08,.99'}),gravel,${finish?'.23':'.29'});
      diffuseColor.rgb*=mix(${finish?'.87,1.13':'.82,1.18'},smoothstep(.21,.79,shelf));
    `;
    return `
      vec2 p=vHonroSurface.xz;
      float shelf=honroGroundNoise(p*vec2(1.29,.91))*.78+honroGroundNoise(p*2.4)*.22;
      diffuseColor.rgb*=mix(vec3(.9,1.04,1.05),vec3(1.64,1.53,1.31),
        smoothstep(.22,.79,shelf));
    `;
  }
  if(quality&&(key==='path'||key==='dirt'))return `
    float worn=honroGroundNoise(vHonroSurface.xz*vec2(.45,.61));
    diffuseColor.rgb*=mix(vec3(.98,.97,.92),vec3(1.15,1.12,1.08),smoothstep(.18,.82,worn));
  `;
  return `
    float worn=honroGroundNoise(vHonroSurface.xz*vec2(.79,.64));
    diffuseColor.rgb*=mix(.84,1.13,smoothstep(.17,.85,worn));
  `;
}

// Deform the interior of the existing visual skin. The support and pick meshes
// retain all the original vertices, including the bridge and stair boundaries.
export function sculptCliff(source,packet,map,quality=false){
  const geometry=source.clone();
  const points=geometry.getAttribute('position');
  const bands=packet.metersPerLevel;
  const junction=new Set();
  const joinKey=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1e4)).join(',');
  if(packet.elevationRevision){
    // Hybrid Minor elevations move the cap and toe off the old Major plane.
    // Pin any vertex touching the compiled support, bank, or water by position.
    for(const [kind,xyz] of Object.entries(packet.surfaces)){
      if(kind==='cliff'||kind==='valley')continue;
      for(let i=0;i<xyz.length;i+=3)junction.add(joinKey(xyz[i],xyz[i+1],xyz[i+2]));
    }
  }
  const faces=packet.connectors.concat(packet.bridges).map(link=>link.sides.flat().map(
    ([x,z])=>[x*packet.metersPerCell/map.tileWidth,z*packet.metersPerCell/map.tileHeight]));
  function nearJunction(x,z){
    return faces.some(corners=>[0,1,3,2].some((corner,i,ring)=>{
      const [a,b]=corners[corner], [c,d]=corners[ring[(i+1)%ring.length]];
      const u=c-a,v=d-b,t=THREE.MathUtils.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);
      return Math.hypot(x-a-t*u,z-b-t*v)<.88;
    }));
  }
  const normals=new Map();
  const key=i=>[points.getX(i),points.getY(i),points.getZ(i)].join(',');
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(let i=0;i<points.count;i+=3){
    a.fromBufferAttribute(points,i);
    b.fromBufferAttribute(points,i+1).sub(a);
    c.fromBufferAttribute(points,i+2).sub(a);
    b.cross(c);
    if(Math.abs(b.y)>.7*b.length())continue;
    for(let j=i;j<i+3;j++){
      const id=key(j), sum=normals.get(id)??new THREE.Vector3();
      sum.add(b);
      normals.set(id,sum);
    }
  }
  const direction=new THREE.Vector3();
  for(let i=0;i<points.count;i++){
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i), normal=normals.get(key(i));
    if(!normal||y<.10)continue;
    if(nearJunction(x,z)||junction.has(joinKey(x,y,z)))continue;
    const vertical=(y%bands)/bands;
    const envelope=THREE.MathUtils.smoothstep(vertical,.09,.30)*
      (1-THREE.MathUtils.smoothstep(vertical,.67,.91));
    if(!envelope)continue;
    direction.set(normal.x,0,normal.z).normalize();
    if(quality||packet.elevationRevision){
      const seam=x*.89+z*.68+y*.75;
      const slab=THREE.MathUtils.smoothstep(Math.sin(seam),-.68,.6);
      const fold=THREE.MathUtils.smoothstep(Math.sin(x*.48-z*.73),-.72,.60);
      const mantle=THREE.MathUtils.smoothstep(vertical,.24,.49)*(1-THREE.MathUtils.smoothstep(vertical,.80,.93));
      // A broad recessed rounded face and shallow diagonal breaks. The cap, toe, and
      // the rims of all passages retain the authored edge exactly.
      const carve=-(.033+.102*slab+.042*fold)*envelope-(.026*fold)*mantle;
      const offset=packet.elevationRevision?Math.max(carve,-.10):carve;
      points.setXYZ(i,x+direction.x*offset,y,z+direction.z*offset);
      continue;
    }
    const weather=Math.sin(x*1.48+z*1.83)*.6+Math.sin(x*3.71-z*2.30+y*3.75)*.4;
    const toe=THREE.MathUtils.smoothstep(vertical,.09,.22)*
      (1-THREE.MathUtils.smoothstep(vertical,.27,.54));
    const shift=(weather*.135-.045)*envelope+(.050+.035*weather)*toe;
    points.setXYZ(i,x+direction.x*shift,y+.053*weather*envelope,z+direction.z*shift);
  }
  geometry.computeBoundingSphere();
  return geometry;
}
