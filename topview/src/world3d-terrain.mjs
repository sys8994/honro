import {THREE, toCreasedNormals} from '../characters/world-api.mjs';

import {worldCoordinates} from './world3d-coordinates.mjs';
import {terrainMaterials, terrainUV} from './world3d-materials.mjs';

const heights = new Set(['grass','path','pathEdge','dirt','rock','stairs','ramp','bridgeSupport']);
const screenBlockers = new Set(['cliff','riser','bank']);
function geometryFor(positions, key, fields, surfaceUVs, normals) {
  const geometry=new THREE.BufferGeometry();
  if (fields && fields.length!==positions.length/3*4) throw Error('3D terrain field size: '+key);
  if (surfaceUVs && surfaceUVs.length!==positions.length/3*2) throw Error('3D terrain UV size: '+key);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(terrainUV(positions,key,surfaceUVs),2));
  if (fields) geometry.setAttribute('terrainField',new THREE.Float32BufferAttribute(fields,4));
  if (normals) geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  else if(key==='cliff'||key==='bank')toCreasedNormals(geometry,36*Math.PI/180);
  else geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Adapt the authored projected XY game positions to the M1 XYZ review world. */
export function buildWorldTerrain(map,packet,group,spatial){
  if(packet.version!==1||packet.visualHash!==map.meta.visualHash)throw Error('연목 3D 지형 원천이 바뀌었습니다. Tiled 지도를 다시 컴파일하세요.');
  const {scale,stepHeight,rise,yPerMeter,toWorld,toLegacy,levelAt,groundSurface}=spatial??worldCoordinates(map,packet);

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
  const materials=terrainMaterials();
  for(const [key,positions] of Object.entries(packet.surfaces)){
    const fields=packet.surfaceFields?.[key];
    if(key!=='bridgeSupport'&&!fields)throw Error('3D terrain is missing surface fields: '+key);
    const geometry=geometryFor(positions,key,fields,packet.surfaceUVs?.[key],packet.surfaceNormals?.[key]);
    const {material,ready:materialReady}=materials.create(key);
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=key;
    mesh.userData.terrain=key;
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
    mesh.receiveShadow=key!=='water';
    meshes.push(mesh);
    group.add(mesh);
  }
  const ready=Promise.all(pending);
  function dispose(){
    for(const mesh of new Set([...meshes,...ground])){
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.removeFromParent();
    }
    materials.dispose();
  }
  return {position,positionOnLevel,legacy,normalAt,
    levelAt,
    scale,bounds:packet.bounds,ground,water,occlusion,textures:materials.textures,
    ready,update:materials.update,dispose};
}
