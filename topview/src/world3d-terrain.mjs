import {THREE, toCreasedNormals} from '../characters/world-api.mjs';

import {terrainMaterials, terrainUV} from './world3d-materials.mjs';

const heights = new Set(['grass','path','pathEdge','dirt','rock','stairs','ramp','bridgeSupport']);
const screenBlockers = new Set(['cliff','riser','bank']);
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

function geometryFor(positions, key, fields, surfaceUVs) {
  const geometry=new THREE.BufferGeometry();
  if (fields && fields.length!==positions.length/3*4) throw Error('3D terrain field size: '+key);
  if (surfaceUVs && surfaceUVs.length!==positions.length/3*2) throw Error('3D terrain UV size: '+key);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(terrainUV(positions,key,surfaceUVs),2));
  if (fields) geometry.setAttribute('terrainField',new THREE.Float32BufferAttribute(fields,4));
  if(key==='cliff'||key==='bank')toCreasedNormals(geometry,36*Math.PI/180);
  else geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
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

  const ground=[],water=[],occlusion=[],meshes=[],pending=[];
  const materials=terrainMaterials();
  for(const [key,positions] of Object.entries(packet.surfaces)){
    const fields=packet.surfaceFields?.[key];
    if(key!=='bridgeSupport'&&!fields)throw Error('3D terrain is missing surface fields: '+key);
    const geometry=geometryFor(positions,key,fields,packet.surfaceUVs?.[key]);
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
  return {position,positionOnLevel,legacy,
    levelAt:(x,y)=>support(x*atlasX,y*atlasY).level,
    scale,bounds:packet.bounds,ground,water,occlusion,textures:materials.textures,
    ready,update:materials.update,dispose};
}
