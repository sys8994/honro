import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';

// A town is hundreds of different houses made of the same ten materials. Drawn house by house it costs a draw for the
// stone, the timber, the clay and the tiles of every one. Here all shapes of one material stand in one buffer, and what
// the lens sees of them goes out in one submission, nearest first. Detail tiers, shadows, picking and contact stay
// where they were: this only changes how the same triangles are handed over.
export const gathers=material=>!!material.userData.gather;
const white=new THREE.Color(1,1,1),roofPart=name=>/roof|thatch|eaves/i.test(name);

// `visit(frustum,take)` names the entries in sight; `hidden(entry,part)` what is left out of a room somebody stands in.
export function gatheredProps(group,{renderMaterial,cutTall,visit,hidden}){
  const lots=new Map(),matrix=new THREE.Matrix4(),lens=new THREE.Matrix4(),last=new THREE.Matrix4(),frustum=new THREE.Frustum(),eye=new THREE.Vector3();
  let revision=0,seen=-1;const near=[];

  function shapeOf(model,tiers){
    const source=model.geometry,shape=new THREE.BufferGeometry(),{count}=source.attributes.position;
    for(const [name,attribute] of Object.entries(source.attributes))if(!attribute.isInstancedBufferAttribute)shape.setAttribute(name,attribute);
    shape.setAttribute('cutTall',new THREE.BufferAttribute(new Float32Array(count).fill(cutTall(tiers)),1));
    shape.setIndex(source.index);
    shape.boundingBox=source.boundingBox;shape.boundingSphere=source.boundingSphere;
    return shape;
  }
  function room(lot,{slots,vertices,indices}){
    const {mesh}=lot,free=mesh.maxInstanceCount-mesh.instanceCount;
    if(slots>free)mesh.setInstanceCount(Math.ceil((mesh.instanceCount+slots)*1.25)+16);
    if(vertices>mesh.unusedVertexCount||indices>mesh.unusedIndexCount){
      const v=mesh._maxVertexCount-mesh.unusedVertexCount+vertices,i=mesh._maxIndexCount-mesh.unusedIndexCount+indices;
      mesh.setGeometrySize(Math.max(mesh._maxVertexCount,Math.ceil(v*1.2)),Math.max(mesh._maxIndexCount,Math.ceil(i*1.2)));
    }
  }
  function open(material,{slots,vertices,indices}){
    const mesh=new THREE.BatchedMesh(slots+16,vertices,indices,renderMaterial(material));
    mesh.name='Yeonmok · gathered '+material.name;
    mesh.matrixAutoUpdate=mesh.frustumCulled=mesh.sortObjects=mesh.perObjectFrustumCulled=false;
    mesh.raycast=()=>{};
    applyShadowPolicy(mesh,'color',material);
    mesh.onBeforeRender=fill;
    group.add(mesh);
    const lot={material,mesh,shapes:new Map(),drawn:0};
    lots.set(material,lot);
    return lot;
  }
  // Room for everything a change brings, before the first of it is placed.
  function reserve(descriptions){
    const need=new Map(),counted=new Set();
    for(const {tiers} of descriptions)for(const {model,material} of tiers.flat()){
      if(!gathers(material))continue;
      let n=need.get(material);
      if(!n)need.set(material,n={slots:0,vertices:0,indices:0});
      n.slots++;
      if(counted.has(model)||lots.get(material)?.shapes.has(model))continue;
      counted.add(model);
      n.vertices+=model.geometry.attributes.position.count;n.indices+=model.geometry.index.count;
    }
    for(const [material,n] of need){const lot=lots.get(material);if(lot)room(lot,n);else open(material,n);}
  }

  function place(entry,slot){
    const {mesh}=slot.lot;
    matrix.multiplyMatrices(entry.matrix,slot.local);
    if(entry.delta&&(!entry.roofOnly||slot.roof))matrix.premultiply(entry.delta);
    mesh.setMatrixAt(slot.id,matrix);
  }
  function attach(entry){
    const slots=[];
    entry.gathered=entry.tiers.map(parts=>{
      const taken=new Set();
      return parts.filter(({material})=>gathers(material)).map(({model,material})=>{
        const lot=lots.get(material),{mesh}=lot,roof=roofPart(model.name),local=model.matrixWorld;
        let shape=lot.shapes.get(model);
        if(!shape){
          const id=mesh.addGeometry(shapeOf(model,entry.tiers)),{start,count}=mesh.getGeometryRangeAt(id);
          lot.shapes.set(model,shape={id,start,count});
        }
        // Tiers of one thing mostly stand in the same place: they share it.
        let slot=slots.find(s=>s.lot===lot&&s.roof===roof&&!taken.has(s)&&s.local.equals(local));
        if(!slot){
          slots.push(slot={lot,roof,local,id:mesh.addInstance(shape.id)});
          place(entry,slot);
        }
        taken.add(slot);
        return {slot,shape,part:model.name};
      });
    });
    entry.places=slots;
    revision++;
  }
  function detach(entry){
    for(const {lot,id} of entry.places??[])lot.mesh.deleteInstance(id);
    entry.places=entry.gathered=undefined;
    revision++;
  }
  function pose(entry){
    for(const slot of entry.places??[])place(entry,slot);
    revision++;
  }
  function tint(entry,stainOf){
    for(const {lot,id,roof} of entry.places??[]){
      const stain=stainOf(roof);
      if(stain||lot.mesh._colorsTexture)lot.mesh.setColorAt(id,stain??white);
    }
  }

  // The actual lens of the pass (shake, mirror), not the one that chose the tiers. A still lens costs nothing.
  function look(camera){
    lens.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(seen===revision&&lens.equals(last))return;
    last.copy(lens);seen=revision;
    frustum.setFromProjectionMatrix(lens);eye.setFromMatrixPosition(camera.matrixWorld);
    near.length=0;
    visit(frustum,entry=>{
      if(!entry.gathered||entry.replaced)return;
      entry.reach=entry.center.distanceToSquared(eye);near.push(entry);
    });
    near.sort((a,b)=>a.reach-b.reach);
    for(const lot of lots.values())lot.drawn=0;
    for(const entry of near)for(const {slot,shape,part} of entry.gathered[entry.tier]){
      if(hidden(entry,part))continue;
      const {lot}=slot,{mesh}=lot,n=lot.drawn++;
      mesh._multiDrawStarts[n]=shape.start*mesh.geometry.index.array.BYTES_PER_ELEMENT;
      mesh._multiDrawCounts[n]=shape.count;
      mesh._indirectTexture.image.data[n]=slot.id;
    }
    for(const {mesh,drawn} of lots.values()){
      mesh._multiDrawCount=drawn;
      if(drawn)mesh._indirectTexture.needsUpdate=true;
    }
  }
  function fill(renderer,scene,camera){
    look(camera);
    // The entry pass only wants the program and the buffers.
    if(renderer.honroWarmTarget&&renderer.honroWarmTarget===renderer.getRenderTarget()){
      this._multiDrawCount=Math.min(1,this._multiDrawCount);
      seen=-1;
    }
  }

  return {
    reserve,attach,detach,pose,tint,
    touch(){revision++;},
    remake(){for(const {mesh,material} of lots.values())mesh.material=renderMaterial(material);},
    stats(){
      let batches=0,bytes=0;
      for(const {mesh,drawn} of lots.values()){if(drawn)batches++;bytes+=mesh._matricesTexture.image.data.byteLength;}
      return {lots:lots.size,batches,bytes};
    },
    releaseGpu(){
      for(const {mesh} of lots.values()){
        mesh.geometry.dispose();
        for(const texture of [mesh._matricesTexture,mesh._indirectTexture,mesh._colorsTexture])texture?.dispose();
      }
    },
    dispose(){
      for(const {mesh} of lots.values()){mesh.removeFromParent();mesh.dispose();}
      lots.clear();
    },
  };
}
