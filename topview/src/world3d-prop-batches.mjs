import {THREE} from '../characters/world-api.mjs';

const sectorMeters=18;
const lodPixels=[120,45,16];
const hysteresis=.12;
export const propShadowLayer=7;

const getSector=({x,z})=>Math.floor(x/sectorMeters)+':'+Math.floor(z/sectorMeters);
const triangles=({geometry})=>(geometry.index?.count??geometry.attributes.position.count)/3;
const skipRaycast=()=>{};
const unitSphere=new THREE.Sphere(new THREE.Vector3(),1);

function shapeBounds(parts) {
  const box=new THREE.Box3(),partBox=new THREE.Box3();
  for(const {model} of parts){
    if(!model.geometry.boundingBox)model.geometry.computeBoundingBox();
    box.union(partBox.copy(model.geometry.boundingBox).applyMatrix4(model.matrixWorld));
  }
  return box;
}

function ellipsoid(box,center,scale){
  const size=box.getSize(new THREE.Vector3());
  const at=new THREE.Vector3().fromArray(center).multiply(size).add(box.min);
  const axes=new THREE.Vector3().fromArray(scale).multiply(size).max(new THREE.Vector3(.025,.025,.025));
  const matrix=new THREE.Matrix4().makeScale(axes.x,axes.y,axes.z).setPosition(at);
  return {matrix,inverse:matrix.clone().invert()};
}

const proxyByParts=new WeakMap();
function selectionShape(parts,kind){
  let shape=proxyByParts.get(parts);
  if(shape)return shape;
  const box=shapeBounds(parts);
  let proxies;
  if(kind==='pine'){
    // Trunk and three overlapping crown masses leave open air below and between branches.
    proxies=[
      ellipsoid(box,[.50,.27,.50],[.047,.34,.055]),
      ellipsoid(box,[.30,.58,.43],[.30,.18,.31]),
      ellipsoid(box,[.69,.72,.61],[.28,.19,.33]),
      ellipsoid(box,[.47,.86,.48],[.27,.15,.28]),
    ];
  }else if(kind==='rock'||kind==='shrub'){
    proxies=[ellipsoid(box,[.50,.44,.50],[.49,.56,.49])];
  }
  shape={box,proxies};
  proxyByParts.set(parts,shape);
  return shape;
}

function projectedTier(entry,frame){
  const last=entry.tier;
  if(!frame||entry.tiers.length===1)return 0;
  // Near-plane intersections take the best available tier. The projected bound
  // also accounts for short, wide assets and the editor's top-down projection.
  const {x,y,z}=entry.center,e=frame.view.elements;
  const extent=entry.size;
  const horizontal=Math.abs(e[0])*extent.x+Math.abs(e[4])*extent.y+Math.abs(e[8])*extent.z;
  const vertical=Math.abs(e[1])*extent.x+Math.abs(e[5])*extent.y+Math.abs(e[9])*extent.z;
  const closestDepth=-(e[2]*x+e[6]*y+e[10]*z+e[14])-
    (Math.abs(e[2])*extent.x+Math.abs(e[6])*extent.y+Math.abs(e[10])*extent.z)*.5;
  const pixels=Math.max(horizontal,vertical)*frame.pixelsPerMeter/
    (frame.perspective?Math.max(.01,closestDepth):1);
  let tier=last??0;
  while(tier<entry.tiers.length-1&&pixels<lodPixels[tier]*(last===undefined?1:1-hysteresis))tier++;
  while(tier>0&&pixels>lodPixels[tier-1]*(last===undefined?1:1+hysteresis))tier--;
  return tier;
}

export function worldPropBatches(group,describe,{animatedGate,shadows=false,releaseMaterials,disposeMaterials}={}){
  const placed=new Map(),objects=new Map(),sectors=new Map(),batches=new Set(),dirty=new Set();
  const partKeys=new Map();
  const matrix=new THREE.Matrix4(),bounds=new THREE.Box3();
  const rotation=new THREE.Quaternion(),slopeRotation=new THREE.Quaternion();
  const up=new THREE.Vector3(0,1,0),scale=new THREE.Vector3();
  const projectionView=new THREE.Matrix4(),frustum=new THREE.Frustum();
  const localRay=new THREE.Ray(),proxyRay=new THREE.Ray();
  const queryRaycaster=new THREE.Raycaster(),hits=[];
  const queryMesh=new THREE.Mesh(new THREE.BufferGeometry(),null);
  const point=new THREE.Vector3(),nearestPoint=new THREE.Vector3();
  const counters={meshAllocations:0,meshExpansions:0,slotWrites:0,partialRanges:0,pickCandidates:0};
  let pending=Promise.resolve(),disposed=false,frame,lastTerrain,lastCell,summary;

  function sectorAt(key){
    let sector=sectors.get(key);
    if(!sector){
      sector={key,objects:new Set(),batches:new Map(),bounds:new THREE.Box3()};
      sectors.set(key,sector);
    }
    return sector;
  }

  function allocate(batch,capacity){
    const {model,material}=batch.part;
    const mesh=new THREE.InstancedMesh(model.geometry,material,capacity);
    mesh.name='Yeonmok · '+model.name+(batch.shadow?' · shadow':'');
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // The first WebGL buffer upload writes the whole allocation. Clear its
    // pending ranges too, so the first later edit uploads only changed slots.
    mesh.instanceMatrix.onUpload(()=>mesh.instanceMatrix.clearUpdateRanges());
    mesh.count=batch.ids.length;
    mesh.visible=mesh.count>0;
    mesh.castShadow=batch.shadow;
    mesh.receiveShadow=!batch.shadow;
    if(batch.shadow)mesh.layers.set(propShadowLayer);
    mesh.raycast=skipRaycast;
    mesh.userData.objectIds=batch.ids;
    mesh.boundingBox=batch.bounds;
    mesh.boundingSphere=new THREE.Sphere();
    if(batch.mesh){
      mesh.instanceMatrix.array.set(batch.mesh.instanceMatrix.array.subarray(0,mesh.count*16));
      batch.mesh.removeFromParent();
      batch.mesh.dispose();
      counters.meshExpansions++;
    }
    batch.mesh=mesh;
    counters.meshAllocations++;
    group.add(mesh);
  }

  function batchFor(entry,part,tier,shadow){
    if(!part.model.geometry.boundingBox)part.model.geometry.computeBoundingBox();
    if(!partKeys.has(part.model))partKeys.set(part.model,partKeys.size);
    // Shared A/B pine profiles use the same primitive and material objects.
    const key=`${partKeys.get(part.model)}:${part.material.id}:${shadow?'shadow':tier}`;
    let batch=entry.sector.batches.get(key);
    if(!batch){
      batch={part,sector:entry.sector,key,shadow,tier,ids:[],slots:new Map(),changed:new Set(),bounds:new THREE.Box3()};
      entry.sector.batches.set(key,batch);
      batches.add(batch);
      allocate(batch,8);
    }
    return batch;
  }

  function write(batch,entry){
    const {model}=batch.part;
    let slot=batch.slots.get(entry.id);
    if(slot===undefined){
      slot=batch.ids.length;
      if(slot===batch.mesh.instanceMatrix.count)allocate(batch,slot*2);
      batch.slots.set(entry.id,slot);
      batch.ids.push(entry.id);
      batch.mesh.count=batch.ids.length;
      batch.mesh.visible=true;
    }
    matrix.multiplyMatrices(entry.matrix,model.matrixWorld);
    batch.mesh.setMatrixAt(slot,matrix);
    batch.bounds.union(bounds.copy(model.geometry.boundingBox).applyMatrix4(matrix));
    batch.changed.add(slot);
    dirty.add(batch);
    counters.slotWrites++;
  }

  function removeSlot(batch,id){
    const slot=batch.slots.get(id),last=batch.ids.pop();
    batch.slots.delete(id);
    batch.mesh.count=batch.ids.length;
    if(slot<batch.ids.length){
      batch.ids[slot]=last;
      batch.slots.set(last,slot);
      const array=batch.mesh.instanceMatrix.array;
      array.copyWithin(slot*16,batch.ids.length*16,(batch.ids.length+1)*16);
      batch.changed.add(slot);
      dirty.add(batch);
      counters.slotWrites++;
    }
    // Empty buckets stay warm while their sector has resident objects. Crossing
    // a LOD boundary and returning does not repeatedly allocate a GPU buffer.
    if(!batch.mesh.count){
      batch.mesh.visible=false;
      batch.bounds.makeEmpty();
    }
  }

  function freeSector(sector){
    if(sector.objects.size)return;
    for(const batch of sector.batches.values()){
      batch.mesh.removeFromParent();
      batch.mesh.dispose();
      dirty.delete(batch);
      batches.delete(batch);
    }
    sectors.delete(sector.key);
  }

  function changeBatches(entry,parts,tier,shadow,previous=[]){
    const next=parts.map(part=>batchFor(entry,part,tier,shadow));
    for(const batch of previous)if(!next.includes(batch))removeSlot(batch,entry.id);
    for(const batch of next)write(batch,entry);
    return next;
  }

  function flush(){
    for(const batch of dirty){
      const {mesh,changed}=batch;
      const slots=[...changed].filter(slot=>slot<mesh.count).sort((a,b)=>a-b);
      let start=slots[0],end=start;
      function range(){
        mesh.instanceMatrix.addUpdateRange(start*16,(end-start+1)*16);
        counters.partialRanges++;
      }
      for(let i=1;i<slots.length;i++){
        if(slots[i]===end+1){end++;continue;}
        range();
        start=end=slots[i];
      }
      if(slots.length){
        range();
        mesh.instanceMatrix.needsUpdate=true;
      }
      batch.bounds.getBoundingSphere(mesh.boundingSphere);
      changed.clear();
    }
    dirty.clear();
  }

  function remove(id){
    const entry=objects.get(id);
    placed.delete(id);
    if(!entry)return;
    for(const batch of [...entry.visual,...entry.casters])removeSlot(batch,id);
    entry.sector.objects.delete(entry);
    freeSector(entry.sector);
    objects.delete(id);
  }

  function apply(object,{transform,tiers,shadow},stamp){
    const id=object.id,old=objects.get(id);
    placed.set(id,{asset:object.asset,transform,modelCount:tiers[0].length});
    if(id===animatedGate)return;
    rotation.setFromAxisAngle(up,transform.yaw);
    if(transform.slope)rotation.premultiply(slopeRotation.setFromUnitVectors(up,transform.slope));
    const pose=transform.matrix??new THREE.Matrix4().compose(transform.at,rotation,scale.fromArray(transform.scale));
    const sector=sectorAt(getSector(transform.at));
    if(old&&old.sector!==sector){
      for(const batch of [...old.visual,...old.casters])removeSlot(batch,id);
      old.sector.objects.delete(old);
      freeSector(old.sector);
    }
    const shape=selectionShape(tiers[0],transform.key);
    const box=shape.box.clone().applyMatrix4(pose);
    const entry={id,stamp,sector,tiers,shape,box,matrix:pose,inverse:pose.clone().invert(),
      center:box.getCenter(new THREE.Vector3()),size:box.getSize(new THREE.Vector3()),
      tier:old?.tiers===tiers?old.tier:undefined,visual:[],casters:[]};
    entry.tier=projectedTier(entry,frame);
    const sameSector=old?.sector===sector;
    entry.visual=changeBatches(entry,tiers[entry.tier],entry.tier,false,sameSector?old.visual:undefined);
    if(shadows){
      entry.casters=changeBatches(entry,shadow,0,true,sameSector?old.casters:undefined);
    }
    if(sameSector)sector.objects.delete(old);
    sector.objects.add(entry);
    sector.bounds.union(box);
    objects.set(id,entry);
  }

  function stampOf(row){
    const p=row.cteAnchor;
    const foundations=row.modelAsset==='ruin_gate'||row.asset==='ruin_gate'?JSON.stringify(p?.foundations):'';
    return [row.asset,row.modelAsset,row.x,row.y,row.width,row.height,row.size,row.yaw,row.deck,
      p?.x,p?.y,p?.z,p?.rotation,foundations,row.act1Model?.scale,...(row.act1Model?.axes??[])].join('|');
  }

  function queue(map,terrain,rows,removeIds,full){
    const run=pending.then(async()=>{
      if(disposed)return;
      const terrainChanged=lastTerrain!==terrain,gridChanged=lastCell!==map.cell;
      const updates=rows.map(row=>({row,stamp:stampOf(row)})).filter(({row,stamp})=>
        gridChanged||terrainChanged&&['shrub','bridge_ne','bridge_se','broken_pier'].includes(row.modelAsset??row.asset)||
        stamp!==objects.get(row.id)?.stamp);
      const details=await Promise.all(updates.map(async item=>({...item,description:await describe(map,terrain,item.row)})));
      if(disposed)return;
      if(updates.length||removeIds.length||full)summary=undefined;
      if(full){
        const ids=new Set(rows.map(row=>row.id));
        for(const id of placed.keys())if(!ids.has(id))remove(id);
      }else for(const id of removeIds)remove(id);
      for(const {row,stamp,description} of details)apply(row,description,stamp);
      lastTerrain=terrain;
      lastCell=map.cell;
      flush();
    });
    // An unavailable resource can be retried by a later delta.
    pending=run.catch(()=>{});
    return run;
  }

  function updateCamera(camera,cssHeight){
    if(disposed||!cssHeight)return;
    camera.updateMatrixWorld();
    const view=camera.matrixWorldInverse,projection=camera.projectionMatrix;
    if(frame?.height===cssHeight&&frame.view.equals(view)&&frame.projection.equals(projection))return;
    if(!frame)frame={view:new THREE.Matrix4(),projection:new THREE.Matrix4()};
    frame.view.copy(view);
    frame.projection.copy(projection);
    frame.height=cssHeight;
    frame.perspective=camera.isPerspectiveCamera;
    frame.pixelsPerMeter=Math.abs(projection.elements[5])*cssHeight/2;
    frustum.setFromProjectionMatrix(projectionView.multiplyMatrices(projection,view));
    summary=undefined;
    for(const sector of sectors.values()){
      if(!frustum.intersectsBox(sector.bounds))continue;
      for(const entry of sector.objects){
        const tier=projectedTier(entry,frame);
        if(tier===entry.tier)continue;
        entry.visual=changeBatches(entry,entry.tiers[tier],tier,false,entry.visual);
        entry.tier=tier;
      }
    }
    flush();
  }

  function pick(ray,limit=Infinity){
    counters.pickCandidates=0;
    if(disposed||!group.visible)return null;
    let distance=limit,id=null;
    queryRaycaster.ray.copy(ray);
    for(const sector of sectors.values()){
      if(!sector.bounds.containsPoint(ray.origin)&&
        (!ray.intersectBox(sector.bounds,point)||ray.origin.distanceTo(point)>distance))continue;
      for(const entry of sector.objects){
        if(!entry.box.containsPoint(ray.origin)&&
          (!ray.intersectBox(entry.box,point)||ray.origin.distanceTo(point)>distance))continue;
        counters.pickCandidates++;
        localRay.copy(ray).applyMatrix4(entry.inverse);
        if(entry.shape.proxies){
          for(const {matrix:primitive,inverse} of entry.shape.proxies){
            proxyRay.copy(localRay).applyMatrix4(inverse);
            if(!proxyRay.intersectSphere(unitSphere,point))continue;
            point.applyMatrix4(primitive).applyMatrix4(entry.matrix);
            const candidate=ray.origin.distanceTo(point);
            if(candidate>=distance)continue;
            distance=candidate;id=entry.id;nearestPoint.copy(point);
          }
        }else{
          // Rare structures retain exact selection, but still use sector and
          // object bounds to avoid tracing every GLB in the whole scene.
          for(const {model,material} of entry.tiers[0]){
            queryMesh.geometry=model.geometry;
            queryMesh.material=material;
            queryMesh.matrixWorld.multiplyMatrices(entry.matrix,model.matrixWorld);
            queryRaycaster.far=distance;
            queryMesh.raycast(queryRaycaster,hits);
            for(const hit of hits){
              if(hit.distance>=distance)continue;
              distance=hit.distance;id=entry.id;nearestPoint.copy(hit.point);
            }
            hits.length=0;
          }
        }
      }
    }
    return id===null?null:{id,distance,point:nearestPoint.clone()};
  }

  function sceneStats(){
    let drawBatches=0,totalTriangles=0,alphaTriangles=0,shadowTriangles=0,visibleBatches=0,visibleTriangles=0;
    let matrixBytes=0;
    const lodCounts=[0,0,0,0];
    for(const entry of objects.values())lodCounts[entry.tier]++;
    for(const {part,mesh,shadow} of batches){
      matrixBytes+=mesh.instanceMatrix.array.byteLength;
      if(!mesh.count)continue;
      const count=triangles(part.model)*mesh.count;
      if(shadow){shadowTriangles+=count;continue;}
      drawBatches++;
      totalTriangles+=count;
      if(part.material.alphaTest>0)alphaTriangles+=count;
      if(!frame||frustum.intersectsSphere(mesh.boundingSphere)){
        visibleBatches++;
        visibleTriangles+=count;
      }
    }
    return {instances:placed.size,batches:drawBatches,triangles:totalTriangles,alphaTriangles,
      visibleBatches,visibleTriangles,shadowTriangles,matrixBytes,matrixBuffers:batches.size,sectors:sectors.size,lodCounts};
  }

  function stats(){
    summary??=sceneStats();
    return {...summary,...counters};
  }

  return {
    placed,stats,pick,updateCamera,
    get instances(){return placed.size;},
    get batches(){return stats().batches;},
    get triangles(){return stats().triangles;},
    get alphaTriangles(){return stats().alphaTriangles;},
    setMap(map,terrain){return queue(map,terrain,map.objects,[],true);},
    updateObjects(map,terrain,{upsert=[],remove=[]}){return queue(map,terrain,upsert,remove,false);},
    releaseGpu(){
      if(disposed)return;
      for(const {mesh} of batches)mesh.dispose();
      releaseMaterials?.();
    },
    dispose(){
      disposed=true;
      for(const sector of sectors.values()){
        sector.objects.clear();
        freeSector(sector);
      }
      objects.clear();
      placed.clear();
      summary=undefined;
      disposeMaterials?.();
    },
  };
}
