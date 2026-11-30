import {THREE} from '../characters/world-api.mjs';

const fieldAssets = new URL('../assets/terrain/',import.meta.url);
const terrainAssets = new URL('../../experiments/environment-3d/assets/textures/',import.meta.url);
export const worldTerrainTextureURLs = {
  earth:new URL('bank-earth.png',terrainAssets),
  rock:new URL('terrain-granite.png',terrainAssets),
  creek:new URL('terrain-current.png',terrainAssets),
  track:new URL('path_texture.png',fieldAssets),
  dirt:new URL('dirt_texture.png',fieldAssets),
};
const profiles = {
  grass:['earth',0xd9ded5,0x59614a,1.2],
  valley:['earth',0xcbd6cc,0x485449,1.1],
  path:['track',0xd8d0c2,0x81765e,1.06],
  pathEdge:['track',0xffffff,0x81765e,1.06],
  dirt:['dirt',0xcac1a7,0x7d725d,1.02],
  rock:['rock',0x9fa29a,0x65665a,1.12],
  cliff:['rock',0x8f9283,0x5b5c50,1.03],
  ramp:['rock',0x969982,0x6c6b5a,1.06],
  stairs:['rock',0xacaa96,0x7a7567,1.06],
  riser:['rock',0x858775,0x57594a,1.06],
  bank:['dirt',0x758073,0x494d3e,1.02],
  riverbed:['dirt',0x64766f,0x374947,1.14],
  water:['creek',0xa8d2c7,0x415d59,1.04],
};
const heights = new Set(['grass','path','pathEdge','dirt','rock','stairs','ramp','bridgeSupport']);
const vertical = new Set(['riser','bank','cliff']);
const snap = n=>Math.min(1,Math.max(0,n));

function inRing(x,y,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,ay]=ring[j],[bx,by]=ring[i];
    if(Math.abs((x-ax)*(by-ay)-(y-ay)*(bx-ax))<1e-6&&
       x>=Math.min(ax,bx)-1e-6&&x<=Math.max(ax,bx)+1e-6&&y>=Math.min(ay,by)-1e-6&&y<=Math.max(ay,by)+1e-6)return true;
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

function along([a,b,,c],x,y){
  const sx=b[0]-a[0],sy=b[1]-a[1],dx=c[0]-a[0],dy=c[1]-a[1];
  return snap(((x-a[0])*sy-(y-a[1])*sx)/(dx*sy-dy*sx));
}

function geometryFor(positions, key){
  const geometry=new THREE.BufferGeometry();
  const uv=[];
  for(let i=0;i<positions.length;i+=3){
    const x=positions[i],y=positions[i+1],z=positions[i+2];
    if(key==='water')uv.push(x*.64,z*.39);
    else if(vertical.has(key))uv.push((x+z*.69)*.46,y*.84);
    else uv.push(x*.35,z*.35);
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// The PoC earth atlas includes its test track. Mirroring a clean part of the
// atlas tiles the actual grass without repeating the original brown line.
const earthUV=`
vec2 honroEarthUV(vec2 uv) {
  vec2 mirror=1.0-abs(2.0*fract(uv*.5)-1.0);
  return vec2(.045,.50)+mirror*vec2(.263,.41);
}
`;
function earthSurface(material){
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=earthUV+shader.fragmentShader.replace('#include <map_fragment>',
      THREE.ShaderChunk.map_fragment.replaceAll('vMapUv','honroEarthUV(vMapUv)'));
  };
  material.customProgramCacheKey=()=> 'honro-earth-crop';
}
function trackEdge(material,earth){
  material.onBeforeCompile=shader=>{
    shader.uniforms.honroEarth={value:earth};
    shader.uniforms.honroGrassTint={value:new THREE.Color(profiles.grass[1])};
    shader.uniforms.honroPathTint={value:new THREE.Color(profiles.path[1])};
    shader.vertexShader='attribute float pathBlend; varying float edgeBlend;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\nedgeBlend=pathBlend;');
    shader.fragmentShader=`uniform sampler2D honroEarth;
      uniform vec3 honroGrassTint, honroPathTint;
      varying float edgeBlend;
      ${earthUV}`+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 grass=texture2D(honroEarth,honroEarthUV(vMapUv)).rgb*honroGrassTint;
      vec3 track=texture2D(map,vMapUv).rgb*honroPathTint;
      diffuseColor.rgb*=mix(grass,track,smoothstep(0.0,1.0,edgeBlend));
    `);
  };
  material.customProgramCacheKey=()=> 'honro-path-feather';
}

/** Adapt the authored projected XY game positions to the M1 XYZ review world. */
export function buildWorldTerrain(map,packet,group){
  if(packet.version!==1||packet.visualHash!==map.meta.visualHash)throw Error('연목 3D 지형 원천이 바뀌었습니다. Tiled 지도를 다시 컴파일하세요.');
  const scale=map.cell/packet.metersPerCell, rise=map.relief.rise;
  const atlasX=map.tileWidth/map.cell, atlasY=map.tileHeight/map.cell;
  const xPerMeter=scale*atlasX,zPerMeter=scale*atlasY;
  const stepHeight=packet.metersPerLevel;
  const tiers=Object.entries(map.relief.levels).map(([level,regions])=>[Number(level),regions]).sort((a,b)=>b[0]-a[0]);
  const links=[...packet.connectors,...packet.bridges].map(link=>{
    const [[a,b],[c,d]]=link.sides;
    const [lo,hi]=link.levels;
    return {...link,flatRing:[a,b,d,c],atlasRing:[[a[0],a[1]-rise*lo],[b[0],b[1]-rise*lo],[d[0],d[1]-rise*hi],[c[0],c[1]-rise*hi]]};
  });

  const support=(x,y)=>{
    const link=links.find(q=>inRing(x,y,q.atlasRing));
    if(link){
      const [lo,hi]=link.levels;
      const t=along(link.atlasRing,x,y);
      const step=link.steps>1?Math.min(link.steps-1,Math.floor(t*link.steps))/(link.steps-1):t;
      return {level:lo+(hi-lo)*t,height:(lo+(hi-lo)*step)*stepHeight};
    }
    const level=tiers.find(([,regions])=>regions.some(([outline,...holes])=>inRing(x,y,outline)&&!holes.some(h=>inRing(x,y,h))))?.[0]??0;
    return {level,height:level*stepHeight};
  };

  function positionOnLevel(x,y,level,extraMeters=0,out=new THREE.Vector3()){
    return out.set(x/scale,level*stepHeight+extraMeters,y/scale+level*rise/zPerMeter);
  }
  function position(x,y,extraMeters=0,out=new THREE.Vector3()){
    const {level,height}=support(x*atlasX,y*atlasY);
    return out.set(x/scale,height+extraMeters,y/scale+level*rise/zPerMeter);
  }
  function legacy(p){
    const x=p.x*xPerMeter,y=p.z*zPerMeter;
    const link=links.find(q=>inRing(x,y,q.flatRing));
    let level=Math.round(p.y/stepHeight);
    if(link){
      const t=along(link.flatRing,x,y);
      level=link.levels[0]+(link.levels[1]-link.levels[0])*t;
    }
    return {x:p.x*scale,y:(p.z-level*rise/zPerMeter)*scale};
  }

  const ground=[],water=[],meshes=[],textures=new Map(),loading=new Map();
  const loader=typeof document==='undefined'?null:new THREE.TextureLoader();
  const load=name=>{
    if(!loading.has(name)){
      loading.set(name,loader.loadAsync(worldTerrainTextureURLs[name].href).then(texture=>{
        texture.colorSpace=THREE.SRGBColorSpace;
        texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
        texture.anisotropy=4;
        textures.set(name,texture);
        return texture;
      }));
    }
    return loading.get(name);
  };
  const promises=[];
  for(const [key,positions] of Object.entries(packet.surfaces)){
    const mesh=new THREE.Mesh(geometryFor(positions,key));
    mesh.name=key;
    mesh.userData.terrain=key;
    if(heights.has(key))ground.push(mesh);
    if(key==='water')water.push(mesh);
    if(key==='bridgeSupport'){
      // Bridge assets own the rendered decks and rails; this matching 3D
      // support is only raycast so it never adds a render pass.
      mesh.updateMatrixWorld();
      continue;
    }
    if(key==='pathEdge')mesh.geometry.setAttribute('pathBlend',new THREE.Float32BufferAttribute(packet.pathBlend,1));
    const [texture,tint,solid,roughness]=profiles[key];
    mesh.material=new THREE.MeshStandardMaterial({
      color:solid,roughness:key==='water'?.47:Math.min(roughness,1),
      metalness:key==='water'?.20:0,
      side:vertical.has(key)?THREE.DoubleSide:THREE.FrontSide,
    });
    mesh.receiveShadow=key!=='water';
    meshes.push(mesh);
    group.add(mesh);
    if(loader)promises.push(Promise.all([load(texture),key==='pathEdge'?load('earth'):null]).then(([map,earth])=>{
      mesh.material.map=map;
      mesh.material.color.set(tint);
      if(texture==='earth')earthSurface(mesh.material);
      if(earth)trackEdge(mesh.material,earth);
      mesh.material.needsUpdate=true;
    }));
  }
  const ready=Promise.all(promises);
  function update(seconds){
    const creek=textures.get('creek');
    if(creek)creek.offset.y=-(seconds*.075%1);
  }
  function dispose(){
    for(const mesh of new Set([...meshes,...ground])){
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.removeFromParent();
    }
    for(const texture of textures.values())texture.dispose();
  }
  return {position,positionOnLevel,legacy,
    levelAt:(x,y)=>support(x*atlasX,y*atlasY).level,
    scale,bounds:packet.bounds,ground,water,textures,ready,update,dispose};
}
