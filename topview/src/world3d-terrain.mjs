import {THREE, toCreasedNormals} from '../characters/world-api.mjs';

import {worldCoordinates} from './world3d-coordinates.mjs';
import {buildWorldCollision} from './world3d-collision.mjs';
import {GROUND_MATERIALS} from './cte/map.mjs';
import {cteTerrainFinish} from './cte/terrain-finish.mjs';
import {terrainMaterials, terrainUV} from './world3d-materials.mjs';
import {sculptCliff} from './world3d-surface-art.mjs';
import {dressConnector,dressRampLanding,isConnectorSurface} from './world3d-connector-art.mjs';

const heights = new Set(['grass','path','pathEdge','dirt','rock','stairs','ramp','bridgeSupport','cteDeck','cteGround','cteSteep']);
const screenBlockers = new Set(['cliff','riser','bank']);

function addFalls(falls,group,meshes,cte){
  const time={value:0},windows=[];
  for(const fall of falls??[]){
    for(const key of ['curtain','window','surface']){
      const points=fall[key],uv=[];
      if(!points)continue;
      const geometry=new THREE.BufferGeometry(),segments=key==='curtain'?fall.segments:null;
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      if(segments?.length){
        // Continue the same streaks and foam around a bend. Local XY axes
        // reverse at corners, but the distance along the lip never does.
        let across=0;
        for(const {start,end,upperZ,lowerZ} of segments){
          const next=across+Math.hypot(end[0]-start[0],end[1]-start[1]);
          const drop=upperZ-lowerZ;
          uv.push(across,0,next,0,next,drop,across,0,next,drop,across,drop);
          across=next;
        }
      }else{
        for(let i=0;i<points.length;i+=3)
          uv.push((points[i]-points[i+2])*.7071,key==='surface'?(points[i]+points[i+2])*.7071:points[i+1]);
      }
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      const connected=segments?.length>0,fallHeight=connected?segments[0].upperZ-segments[0].lowerZ:0;
      const material=new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{time,fallHeight:{value:fallHeight}},
        ...(cte?{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}:null),
        vertexShader:`varying vec2 fallUv;
          void main(){ fallUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader:`varying vec2 fallUv; uniform float time,fallHeight;
          void main(){
            float x=fallUv.x, y=fallUv.y+time*5.8;
            float threads=sin(x*25.+sin(y*.93+x*4.)*.65)*sin(x*9.6+y*.44);
            float flow=sin(y*2.1-x*5.9)+.65*sin(y*4.6+x*10.3);
            float streak=smoothstep(.18,.88,threads*.78+flow*.25);
            float foam=${connected?`(1.-smoothstep(0.,max(.03,min(.85,fallHeight*.28)),fallUv.y))*.76+
              smoothstep(max(0.,fallHeight-.28),fallHeight,fallUv.y)*.34`:`
              (1.-smoothstep(-.28,1.1,fallUv.y))*.76+smoothstep(13.8,14.68,fallUv.y)*.60`};
            vec3 color=mix(vec3(.28,.47,.48),vec3(.82,.91,.86),min(1.,streak+foam));
            gl_FragColor=vec4(color,.64+streak*.22+foam*.10);
          }`
      });
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name=connected?'수계 낙수 '+fall.id:'돌당골 낙수 '+key;
      meshes.push(mesh);
      if(key==='window')windows.push(mesh);
      group.add(mesh);
    }
  }
  return (seconds,open)=>{
    time.value=seconds;
    for(const mesh of windows)mesh.visible=!open;
  };
}
function geometryFor(positions, key, fields, surfaceUVs, normals, art) {
  const geometry=new THREE.BufferGeometry();
  if (fields && fields.length!==positions.length/3*4) throw Error('3D terrain field size: '+key);
  if (surfaceUVs && surfaceUVs.length!==positions.length/3*2) throw Error('3D terrain UV size: '+key);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(terrainUV(positions,key,surfaceUVs,art),2));
  if (fields) geometry.setAttribute('terrainField',new THREE.Float32BufferAttribute(fields,4));
  if (normals) geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  else if(key==='cliff'||key==='bank')toCreasedNormals(geometry,36*Math.PI/180);
  else geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// The editor replaces terrain meshes while keeping existing materials, texture
// uploads and shader programs alive. A mounted battle owns its own library.
export function createTerrainMaterialPool(art) {
  const library=terrainMaterials(art), materials=new Map();
  return {
    ...library,
    create(key) {
      if(!materials.has(key))materials.set(key,library.create(key));
      return materials.get(key);
    },
    dispose() {
      for(const {material} of materials.values()) material.dispose();
      library.dispose();
      const pending=[...materials.values()].map(row=>row.ready);
      Promise.allSettled(pending).then(()=>library.dispose());
      materials.clear();
    },
  };
}

/** Adapt the authored projected XY game positions to the M1 XYZ review world. */
export function buildWorldTerrain(map,packet,group,art=null,spatial,materialPool){
  if(packet.cte){
    if(packet.version!==2||packet.cte.schemaVersion!==1||!map.meta.cte)throw Error('CTE 지형과 물리 패킷 판본이 다릅니다.');
  }else if(packet.version!==1||packet.visualHash!==map.meta.visualHash){
    throw Error('연목 3D 지형 원천이 바뀌었습니다. Tiled 지도를 다시 컴파일하세요.');
  }
  const {scale,stepHeight,rise,yPerMeter,toWorld,toLegacy,levelAt,groundSurface}=spatial??
    worldCoordinates(map,packet,packet.cte?buildWorldCollision(packet):undefined);

  function positionOnLevel(x,y,level,extraMeters=0,out=new THREE.Vector3()){
    return out.set(x/scale,level*stepHeight+extraMeters,y/scale+level*rise/yPerMeter);
  }
  function position(x,y,extraMeters=0,out=new THREE.Vector3()){
    const q=toWorld(x,y,extraMeters);
    return out.set(q.x,q.z,q.y);
  }
  function legacy(p){return toLegacy({x:p.x,y:p.z,z:p.y},true);}
  function normalAt(x,y,out=new THREE.Vector3()){
    const {x:wx,y:wy}=toWorld(x,y),floor=groundSurface(wx,wy,levelAt(x,y));
    return floor?out.set(floor.normal.x,floor.normal.z,floor.normal.y):out.set(0,1,0);
  }

  const ground=[],water=[],occlusion=[],meshes=[],pending=[];
  const materials=materialPool??terrainMaterials(art);
  const pooled=new Set();
  const finish=packet.cte?cteTerrainFinish(packet):null;
  const surfaces=Object.entries(packet.surfaces).filter(([key])=>!finish||!GROUND_MATERIALS.includes(key));
  if(finish?.ground.positions.length)surfaces.push(['cteGround',finish.ground.positions]);
  if(finish?.steep.positions.length)surfaces.push(['cteSteep',finish.steep.positions]);
  let paint;
  for(const [key,positions] of surfaces){
    const fields=key==='cteGround'?finish.ground.fields:key==='cteSteep'?finish.steep.fields:packet.surfaceFields?.[key];
    if(key!=='bridgeSupport'&&!fields)throw Error('3D terrain is missing surface fields: '+key);
    const geometry=geometryFor(positions,key==='cteSteep'?'cliff':key,fields,packet.surfaceUVs?.[key],packet.surfaceNormals?.[key],art);
    const connector=!packet.cte&&art?.materialFinish&&!map.meta.map3&&(packet.elevationRevision?(key==='ramp'):isConnectorSurface(key));
    const rockRamp=connector&&key==='ramp'&&art.rockRamp;
    const materialKey=key==='water'&&packet.cte?.waterDepthLimit!==undefined?'cteWater':key==='cteSteep'?'cliff':key;
    const {material,ready:materialReady,bindGroundPaint}=materials.create(rockRamp?'rock':materialKey);
    if(materialPool)pooled.add(material);
    if(key==='ramp'&&(map.meta.map3||packet.cte)&&art?.materialFinish&&!rockRamp){
      geometry.setAttribute('connectorStone',new THREE.BufferAttribute(new Float32Array(positions.length/3),1));
    }
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=key;
    mesh.userData.terrain=key;
    if(bindGroundPaint){
      paint=new THREE.DataTexture(finish.paint,finish.textureWidth,finish.textureHeight);
      paint.needsUpdate=true;
      mesh.onBeforeRender=()=>bindGroundPaint(paint,packet.cte.grid);
    }
    let visible=mesh;
    if(!packet.cte&&art?.relief&&!map.meta.map3&&key==='cliff'){
      const sculpt=art.quality&&art.qualityRelief;
      const skin=sculptCliff(geometry,packet,map,sculpt);
      toCreasedNormals(skin,(sculpt?41:36)*Math.PI/180);
      visible=new THREE.Mesh(skin,material);
      visible.name=key;
      visible.userData.terrain=key;
      mesh.updateMatrixWorld();
    }
    const landing=art?.materialFinish&&key==='pathEdge'&&!art.rockRamp&&!packet.elevationRevision?
      dressRampLanding(geometry,packet,map):geometry;
    if(connector||landing!==geometry){
      material.vertexColors=!!connector;
      const skin=connector?dressConnector(geometry,key,packet,map,rockRamp):landing;
      visible=new THREE.Mesh(skin,material);
      visible.name=key;
      visible.userData.terrain=key;
      visible.raycast=()=>{};
      mesh.updateMatrixWorld();
    }
    if(heights.has(key))ground.push(mesh);
    if(screenBlockers.has(key))occlusion.push(mesh);
    if(key==='water'){
      const count=geometry.getAttribute('position').count;
      const impact=packet.surfaceEffects?.water ?? new Float32Array(count);
      if(impact.length!==count)throw Error('3D terrain impact field size: water');
      geometry.setAttribute('waterImpact',new THREE.Float32BufferAttribute(impact,1));
      water.push(mesh);
    }
    if(key==='bridgeSupport'){
      // Rendered decks use the bridge GLB. The invisible copy is only a picking surface.
      mesh.updateMatrixWorld();
      continue;
    }
    if(materialReady)pending.push(materialReady);
    visible.receiveShadow=key!=='water'||art?.water===true;
    meshes.push(visible);
    group.add(visible);
  }
  const updateFalls=addFalls(packet.falls,group,meshes,!!packet.cte);
  const ready=Promise.all(pending);
  function dispose(){
    paint?.dispose();
    const used=new Set([...meshes,...ground,...occlusion]);
    for(const mesh of used){
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    for(const material of new Set([...used].map(mesh=>mesh.material)))if(!pooled.has(material))material.dispose();
    if(!materialPool)materials.dispose();
  }
  return {position,positionOnLevel,legacy,normalAt,
    levelAt,
    scale,bounds:packet.bounds,ground,water,occlusion,textures:materials.textures,
    ready,update(seconds,open){materials.update(seconds);updateFalls(seconds,open);},dispose};
}
