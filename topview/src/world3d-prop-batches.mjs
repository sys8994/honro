import {applyShadowPolicy,dynamicShadowLayer,propShadowLayer,invalidateStaticShadows,shadowParticipation} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';
import {needleMargin,primeNeedles} from './rebirth/foliage.mjs';
import {gatheredProps,gathers} from './world3d-prop-gather.mjs';
import {deformVegetationBounds,deformVegetationPoint,deformVegetationProxy,patchVegetationShader} from './world3d-vegetation-deform.mjs';

const sectorMeters=18,beaconMeters=12;
const lodPixels=[120,45,16];
const hysteresis=.12;
export {propShadowLayer} from './world3d-shadow.mjs';

const triangles=({geometry})=>(geometry.index?.count??geometry.attributes.position.count)/3;
// Small light things (a wall piece, a tuft, a step) cost more as a draw of their own than as a few triangles
// beyond the edge of the picture: they gather over a wider square. Heavy crowns and houses keep the close one.
const lightTriangles=2600,lightMeters=36,sectorByTiers=new WeakMap();
function sectorSize(tiers){
  let size=sectorByTiers.get(tiers);
  if(!size){
    size=tiers[0].reduce((n,{model})=>n+triangles(model),0)<=lightTriangles?lightMeters:sectorMeters;
    sectorByTiers.set(tiers,size);
  }
  return size;
}
const getSector=({x,z},tiers)=>{const m=sectorSize(tiers);return m+':'+Math.floor(x/m)+':'+Math.floor(z/m);};
// What is drawn together is not what is looked for together. A far tree is a few hundred triangles; a wood of ten kinds in three
// tiers, cut into close squares, would be a draw for nearly every tree. The lighter a tier is, the wider the square it gathers over.
const plotSteps=[[2600,72],[9000,36]],crowd=24,plotByParts=new WeakMap();
function plotSize(parts){
  let size=plotByParts.get(parts);
  if(!size){
    const n=parts.reduce((n,{model})=>n+triangles(model),0);
    size=plotSteps.find(([most])=>n<=most)?.[1]??sectorMeters;
    plotByParts.set(parts,size);
  }
  return size;
}
const skipRaycast=()=>{};
const unitSphere=new THREE.Sphere(new THREE.Vector3(),1);
const coverPart=name=>/^Front|roof|thatch|eaves/i.test(name);
const zeroCoefficients=[0,0,0,0];
const boundsByTiers=new WeakMap();

export function clonePropMaterial(source){
  const material=source.clone();
  material.onBeforeCompile=source.onBeforeCompile;
  material.customProgramCacheKey=source.customProgramCacheKey.bind(source);
  return material;
}

function shapeBounds(parts) {
  const box=new THREE.Box3(),partBox=new THREE.Box3();
  for(const {model} of parts){
    if(!model.geometry.boundingBox)model.geometry.computeBoundingBox();
    box.union(partBox.copy(model.geometry.boundingBox).applyMatrix4(model.matrixWorld));
  }
  return box;
}

function tierBounds(tiers){
  let envelope=boundsByTiers.get(tiers);
  if(!envelope){
    envelope=shapeBounds(tiers.flat());
    boundsByTiers.set(tiers,envelope);
  }
  return envelope;
}

// How high a slender thing stands, one number for all its parts: the sight window opens a mast whole and leaves a lamp whole. Broad ones: -1.
function tallness(tiers){
  const {min,max}=tierBounds(tiers),wide=Math.max(-min.x,max.x,-min.z,max.z);
  return wide<Math.min(2.6,Math.max(1.3,max.y*.6))?max.y:-1;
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
      ellipsoid(box,[.50,.09,.50],[.047,.13,.055]),
      ellipsoid(box,[.50,.25,.50],[.047,.13,.055]),
      ellipsoid(box,[.50,.43,.50],[.047,.13,.055]),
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
  const last=entry.displayTier??entry.tier;
  if(!frame||entry.tiers.length===1)return 0;
  // Near-plane intersections take the best available tier. The projected bound
  // also accounts for short, wide assets and the editor's top-down projection.
  const {x,y,z}=entry.center,e=frame.view.elements;
  const extent=entry.size,a=frame.axes;
  const horizontal=a[0]*extent.x+a[4]*extent.y+a[8]*extent.z;
  const vertical=a[1]*extent.x+a[5]*extent.y+a[9]*extent.z;
  const closestDepth=-(e[2]*x+e[6]*y+e[10]*z+e[14])-
    (a[2]*extent.x+a[6]*extent.y+a[10]*extent.z)*.5;
  // Author-defined detail in perspective must not step when the viewer
  // merely turns. Use the same projected diameter at every azimuth.
  const radius=Math.max(extent.x,extent.y,extent.z)*.5;
  const pixels=frame.perspective&&entry.tiers.pixels
    ? 2*radius*frame.pixelsPerMeter/Math.max(.01,frame.eye.distanceTo(entry.center)-radius)
    : Math.max(horizontal,vertical)*frame.pixelsPerMeter/(frame.perspective?Math.max(.01,closestDepth):1);
  // Richer sculpts name their own switch points; the default suits the shipped set.
  const steps=entry.tiers.pixels??lodPixels;
  let tier=last??0;
  while(tier<entry.tiers.length-1&&pixels<steps[tier]*(last===undefined?1:1-hysteresis))tier++;
  while(tier>0&&pixels>steps[tier-1]*(last===undefined?1:1+hysteresis))tier--;
  return tier;
}

export function worldPropBatches(group,describe,{animatedGate,shadows=false,ghost=false,releaseMaterials,disposeMaterials,dynamicGroup}={}){
  if(shadows)group.userData.shadowRevision??=0;
  const placed=new Map(),objects=new Map(),sectors=new Map(),plots=new Map(),batches=new Set(),dirty=new Set();
  const dirtySectors=new Set();
  const partKeys=new Map();
  const variants=new Map(),ghostColors=new Map();
  const ghostTint=new THREE.Color('#bde2d3');
  const matrix=new THREE.Matrix4();
  const rotation=new THREE.Quaternion(),slopeRotation=new THREE.Quaternion();
  const up=new THREE.Vector3(0,1,0),scale=new THREE.Vector3();
  const projectionView=new THREE.Matrix4(),frustum=new THREE.Frustum();
  const localRay=new THREE.Ray(),proxyRay=new THREE.Ray();
  const queryRaycaster=new THREE.Raycaster(),hits=[];
  const queryMesh=new THREE.Mesh(new THREE.BufferGeometry(),null);
  const point=new THREE.Vector3(),nearestPoint=new THREE.Vector3();
  const counters={meshAllocations:0,meshExpansions:0,slotWrites:0,partialRanges:0,deformationRangeWrites:0,pickCandidates:0};
  let pending=Promise.resolve(),disposed=false,frame,lastTerrain,lastCell,summary,distribution,cutaway,ghostValid=true;

  function renderMaterial(source,kind,pass='color'){
    const color=pass==='color',usesCutaway=color&&!!cutaway;
    if(!kind&&!usesCutaway&&!ghost)return source;
    let cached=variants.get(source);
    if(!cached)variants.set(source,cached=new Map());
    const key=[kind,pass,usesCutaway].join(':');
    let material=cached.get(key);
    if(!material){
      material=color?clonePropMaterial(source):pass==='depth'
        ?new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking})
        :new THREE.MeshDistanceMaterial();
      if(kind){
        const compile=material.onBeforeCompile,shaderKey=material.customProgramCacheKey();
        material.customProgramCacheKey=()=>`${shaderKey}:vegetation:${kind}:${pass}`;
        material.onBeforeCompile=function(shader,renderer){
          compile.call(this,shader,renderer);
          patchVegetationShader(shader,kind,{tint:color});
        };
      }
      if(usesCutaway)cutaway(material);
      if(color&&!ghost&&kind==='pine'&&source.name?.startsWith('RB_foliage_pine')&&source.rbSway){
        material.needleDepth=primeNeedles(material);
      }
      if(color&&ghost){
        material.transparent=true;
        material.depthWrite=false;
        material.opacity=.48;
        if(material.color){
          ghostColors.set(material,source.color);
          material.color.copy(source.color).multiply(ghostTint);
        }
      }
      cached.set(key,material);
    }
    return material;
  }

  // Houses, sheds and what stands about them; a thing set out by the dozen (paving, posts) is cheaper as instances of one shape.
  const crowds=new Map();
  const gathered=shadows&&!ghost?gatheredProps(group,{
    renderMaterial:material=>renderMaterial(material),
    cutTall:tallness,
    visit(frustum,take){
      for(const sector of sectors.values()){
        if(!frustum.intersectsBox(sector.bounds))continue;
        for(const entry of sector.objects)if(entry.gathered&&(entry.delta||frustum.intersectsBox(entry.drawBox)))take(entry);
      }
    },
    hidden:(entry,part)=>entry.inside&&coverPart(part),
  }):null;
  const gathersEntry=({tiers,kind})=>!!gathered&&!kind&&(crowds.get(tiers)??0)<=crowd;
  function countCrowds(details){
    for(const {description:{tiers}} of details)crowds.set(tiers,(crowds.get(tiers)??0)+1);
  }

  function releaseVariantMaterials(){
    for(const cached of variants.values())for(const material of cached.values())material.dispose();
  }

  function makeDynamic(attribute){
    attribute.setUsage(THREE.DynamicDrawUsage);
    // Initial WebGL buffer uploads already write the full allocation.
    attribute.onUpload(()=>attribute.clearUpdateRanges());
    return attribute;
  }

  function deformableGeometry(source,capacity){
    const geometry=new THREE.BufferGeometry();
    geometry.setIndex(source.index);
    geometry.attributes={...source.attributes};
    geometry.groups=source.groups;
    geometry.drawRange=source.drawRange;
    geometry.setAttribute('propDeform',makeDynamic(new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4)));
    geometry.setAttribute('propContact',makeDynamic(new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4)));
    return geometry;
  }

  function releaseBuffers(mesh,kind){
    mesh.dispose();
    if(!kind)return;
    const {geometry}=mesh,{attributes,index}=geometry;
    // Geometry wrappers borrow the GLB's immutable vertex buffers. Release only
    // their private instance attributes, including after capacity growth.
    geometry.setIndex(null);
    geometry.attributes={propDeform:attributes.propDeform,propContact:attributes.propContact};
    geometry.dispose();
    geometry.attributes=attributes;
    geometry.setIndex(index);
  }

  function sectorAt(key){
    let sector=sectors.get(key);
    if(!sector){
      sector={key,objects:new Set(),bounds:new THREE.Box3()};
      sectors.set(key,sector);
    }
    return sector;
  }

  function plotAt(entry,parts){
    const m=Math.max(plotSize(parts),sectorSize(entry.tiers)),{x,z}=entry.at,key=ghost?'preview':m+':'+Math.floor(x/m)+':'+Math.floor(z/m);
    let plot=plots.get(key);
    if(!plot)plots.set(key,plot={key,objects:new Set(),batches:new Map()});
    plot.objects.add(entry.id);entry.plots.add(plot);
    return plot;
  }

  // An 18 m sector may touch the lens with only a single tree. Trim the
  // invisible suffix of each pine draw, without shuffling slots or
  // uploading new matrices. Use the actual pass lens (including reflection
  // and shake), never the LOD camera. Enclose gusts, skip falls and shadows.
  const colorFrustum=new THREE.Frustum(),clip=new THREE.Matrix4(),box=new THREE.Box3();
  function trimPines(renderer,scene,camera){
    const {objectIds}=this.userData;
    this.fullCount=this.count;
    if(this.count!==objectIds.length||renderer.honroWarmTarget===renderer.getRenderTarget())return;
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld);
    colorFrustum.setFromProjectionMatrix(clip);
    while(this.count){
      const entry=objects.get(objectIds[this.count-1]);
      if(!entry||entry.delta)break;
      const margin=this.windMargin?needleMargin(this,this.count-1):.01;
      if(!Number.isFinite(margin)||colorFrustum.intersectsBox(box.copy(entry.drawBox).expandByScalar(margin)))break;
      this.count--;
    }
  }
  function restorePines(){this.count=this.fullCount;}

  function allocate(batch,capacity){
    const {model,material}=batch.part;
    const {kind,shadow}=batch;
    const geometry=kind?deformableGeometry(model.geometry,capacity):model.geometry;
    const mesh=new THREE.InstancedMesh(geometry,shadow?material:renderMaterial(material,kind),capacity);
    mesh.name='Yeonmok · '+model.name+(batch.shadow?' · shadow':'');
    mesh.matrixAutoUpdate=false; // Transform lives in the individual instance slots.
    makeDynamic(mesh.instanceMatrix);
    mesh.count=batch.ids.length;
    mesh.visible=mesh.count>0;
    applyShadowPolicy(mesh,ghost?'none':shadow?'proxy':shadows?'color':'surface',material);
    if(shadow){
      if(kind){
        mesh.customDepthMaterial=renderMaterial(material,kind,'depth');
        mesh.customDistanceMaterial=renderMaterial(material,kind,'distance');
      }
    }
    mesh.raycast=skipRaycast;
    // Opaque trunks and nearby cover hide many layers of cutout cards.
    // Draw needles after those blockers, before the equal-depth soil pass.
    if(!shadow&&material.name?.startsWith('RB_foliage_pine'))mesh.renderOrder=70;
    mesh.userData.objectIds=batch.ids;
    if(shadows&&!shadow&&!ghost&&kind==='pine'&&/^RB_(bark|foliage)_pine/.test(material.name)){
      mesh.windMargin=material.name.startsWith('RB_foliage')?material.rbSway??Infinity:0;
      mesh.onBeforeRender=trimPines;
      mesh.onAfterRender=restorePines;
    }
    mesh.boundingBox=batch.bounds;
    mesh.boundingSphere=new THREE.Sphere();
    if(batch.mesh){
      mesh.instanceMatrix.array.set(batch.mesh.instanceMatrix.array.subarray(0,mesh.count*16));
      if(kind)for(const name of ['propDeform','propContact']){
        mesh.geometry.attributes[name].array.set(batch.mesh.geometry.attributes[name].array.subarray(0,mesh.count*4));
      }
      if(batch.mesh.instanceColor){
        mesh.setColorAt(0,white);
        mesh.instanceColor.array.set(batch.mesh.instanceColor.array.subarray(0,mesh.count*3));
      }
      batch.mesh.removeFromParent();
      releaseBuffers(batch.mesh,kind);
      counters.meshExpansions++;
    }
    batch.mesh=mesh;
    counters.meshAllocations++;
    if(batch.movingIds?.size){mesh.layers.set(dynamicShadowLayer);dynamicGroup.add(mesh);}
    else group.add(mesh);
  }

  function batchFor(entry,part,tier,shadow,plot){
    if(!partKeys.has(part.model))partKeys.set(part.model,partKeys.size);
    // Shared A/B pine profiles use the same primitive and material objects.
    const kind=entry.kind,{attributes}=part.model.geometry;
    if(!shadow&&!attributes.cutTall){
      part.model.geometry.setAttribute('cutTall',new THREE.InstancedBufferAttribute(new Float32Array([tallness(entry.tiers)]),1,false,1e6));
    }
    const key=`${partKeys.get(part.model)}:${part.material.id}:${kind??''}:${shadow?'shadow':tier}`;
    let batch=plot.batches.get(key);
    if(!batch){
      batch={part,key,shadow,tier,kind,ids:[],slots:new Map(),changed:new Set(),
        changedDeform:new Set(),changedContact:new Set(),bounds:new THREE.Box3()};
      plot.batches.set(key,batch);
      batches.add(batch);
      allocate(batch,8);
    }
    return batch;
  }

  // A slot left behind by a compaction was never sent, though its values still
  // stand in the array: whoever takes a slot anew always sends its own.
  function writeCoefficients(attribute,slot,values,changed,fresh=false){
    const offset=slot*4,{array}=attribute;
    if(!fresh&&values.every((n,i)=>Math.fround(n)===array[offset+i]))return;
    array.set(values,offset);
    changed.add(slot);
    return true;
  }

  const smoked=new THREE.Color(.53,.39,.29),charcoal=new THREE.Color(.135,.092,.074),white=new THREE.Color(1,1,1);
  function tintSlot(batch,slot,entry){
    const mesh=batch.mesh;
    if(slot===undefined||batch.shadow||!entry.charred&&!entry.scorched&&!mesh.instanceColor)return;
    const roof=/roof|thatch|eaves/i.test(batch.part.model.name);
    mesh.setColorAt(slot,stainOf(entry,roof)??white);
    mesh.instanceColor.needsUpdate=true;
  }
  const stainOf=(entry,roof)=>entry.charred&&(!entry.roofOnly||roof)?charcoal:
    entry.scorched&&(entry.scorched!=='house'||roof)?smoked:null;
  function markDirty(batch){
    // Visual LOD never touches casters. Invalidate before freeSector
    // can remove the final shadow batch from the upload queue.
    if(batch.shadow&&!batch.movingIds?.size&&!dirty.has(batch))invalidateStaticShadows(group);
    dirty.add(batch);
  }

  function write(batch,entry,previousPose){
    const {model}=batch.part;
    let slot=batch.slots.get(entry.id);
    if(entry.replaced||entry.inside&&!batch.shadow&&coverPart(model.name)){
      // Physical removal affects both passes. Interior camera visibility
      // removes only color slots; the roof still blocks the light.
      if(slot!==undefined)removeSlot(batch,entry.id);
      return;
    }
    const fresh=slot===undefined;
    if(fresh){
      summary=undefined;
      slot=batch.ids.length;
      if(slot===batch.mesh.instanceMatrix.count)allocate(batch,slot*2);
      batch.slots.set(entry.id,slot);
      batch.ids.push(entry.id);
      batch.mesh.count=batch.ids.length;
      batch.mesh.visible=true;
    }
    let depthChanged=fresh;
    if(fresh||!previousPose?.equals(entry.matrix)){
      matrix.multiplyMatrices(entry.matrix,model.matrixWorld);
      if(entry.delta&&(!entry.roofOnly||/roof|thatch|eaves/i.test(model.name)))matrix.premultiply(entry.delta);
      const offset=slot*16,array=batch.mesh.instanceMatrix.array;
      if(fresh||matrix.elements.some((value,i)=>Math.fround(value)!==array[offset+i])){
        batch.mesh.setMatrixAt(slot,matrix);
        batch.changed.add(slot);
        counters.slotWrites++;
        depthChanged=true;
      }
      tintSlot(batch,slot,entry);
    }
    if(batch.kind){
      const {propDeform,propContact}=batch.mesh.geometry.attributes;
      if(writeCoefficients(propDeform,slot,entry.coefficients?.deform??zeroCoefficients,batch.changedDeform,fresh))depthChanged=true;
      if(writeCoefficients(propContact,slot,entry.coefficients?.contact??zeroCoefficients,batch.changedContact,fresh))depthChanged=true;
    }
    if(depthChanged)markDirty(batch);
  }

  function removeSlot(batch,id){
    const slot=batch.slots.get(id);
    if(slot===undefined)return;
    summary=undefined;
    const last=batch.ids.pop();
    batch.slots.delete(id);
    batch.mesh.count=batch.ids.length;
    if(slot<batch.ids.length){
      batch.ids[slot]=last;
      batch.slots.set(last,slot);
      if(batch.mesh.instanceColor)tintSlot(batch,slot,objects.get(last));
      const array=batch.mesh.instanceMatrix.array;
      array.copyWithin(slot*16,batch.ids.length*16,(batch.ids.length+1)*16);
      batch.changed.add(slot);
      if(batch.kind){
        const {propDeform,propContact}=batch.mesh.geometry.attributes;
        const start=batch.ids.length*4;
        writeCoefficients(propDeform,slot,propDeform.array.subarray(start,start+4),batch.changedDeform);
        writeCoefficients(propContact,slot,propContact.array.subarray(start,start+4),batch.changedContact);
      }
      counters.slotWrites++;
    }
    // Empty buckets stay warm while their square has resident objects. Crossing
    // a LOD boundary and returning does not repeatedly allocate a GPU buffer.
    if(!batch.mesh.count){
      batch.mesh.visible=false;
      batch.bounds.makeEmpty();
    }
    markDirty(batch);
  }

  function leavePlots(entry,keep){
    for(const plot of entry.plots){
      if(keep?.has(plot))continue;
      plot.objects.delete(entry.id);
      if(!plot.objects.size)freePlot(plot);
    }
  }
  function freePlot(plot){
    for(const batch of plot.batches.values()){
      batch.mesh.removeFromParent();
      releaseBuffers(batch.mesh,batch.kind);
      dirty.delete(batch);
      batches.delete(batch);
    }
    plots.delete(plot.key);
  }

  function freeSector(sector){
    if(sector.objects.size)return;
    sectors.delete(sector.key);
    dirtySectors.delete(sector);
  }

  function changeBatches(entry,parts,tier,shadow,previous=[],previousPose){
    if(!parts.length){for(const batch of previous)removeSlot(batch,entry.id);return [];}
    const plot=plotAt(entry,parts),next=parts.map(part=>batchFor(entry,part,tier,shadow,plot));
    for(const batch of previous)if(!next.includes(batch))removeSlot(batch,entry.id);
    for(const batch of next)write(batch,entry,previousPose);
    return next;
  }

  function flushAttribute(attribute,changed,count,counter){
    if(!changed.size)return;
    const slots=[...changed].filter(slot=>slot<count).sort((a,b)=>a-b);
    changed.clear();
    if(!slots.length)return;
    const width=attribute.itemSize;
    let start=slots[0],end=start;
    function range(){
      attribute.addUpdateRange(start*width,(end-start+1)*width);
      counters[counter]++;
    }
    for(let i=1;i<slots.length;i++){
      if(slots[i]===end+1){end++;continue;}
      range();
      start=end=slots[i];
    }
    range();
    attribute.needsUpdate=true;
  }

  function flush(){
    for(const batch of dirty){
      const {mesh,changed}=batch;
      flushAttribute(mesh.instanceMatrix,changed,mesh.count,'partialRanges');
      if(batch.kind){
        const {propDeform,propContact}=mesh.geometry.attributes;
        flushAttribute(propDeform,batch.changedDeform,mesh.count,'deformationRangeWrites');
        flushAttribute(propContact,batch.changedContact,mesh.count,'deformationRangeWrites');
      }
      batch.bounds.makeEmpty();
      let exact=!!batch.shadow;
      for(const id of batch.ids){
        const entry=objects.get(id);
        batch.bounds.union(entry.drawBox);
        // A moved proxy keeps Three's original sphere path. The color
        // bounds do not certify the transformed outline of every shadow LOD.
        if(entry.delta)exact=false;
      }
      mesh.shadowCullBox=exact?batch.bounds:null;
      batch.bounds.getBoundingSphere(mesh.boundingSphere);
    }
    dirty.clear();
    for(const sector of dirtySectors){
      sector.bounds.makeEmpty();
      for(const entry of sector.objects)sector.bounds.union(entry.drawBox);
    }
    dirtySectors.clear();
  }

  function setMoving(id,moving){
    const entry=objects.get(id);
    if(!dynamicGroup||!entry||!!entry.moving===moving)return;
    entry.moving=moving;
    for(const batch of entry.casters){
      const ids=batch.movingIds??=new Set(),before=ids.size;
      if(moving)ids.add(id);else ids.delete(id);
      if(!before&&ids.size){
        batch.mesh.layers.set(dynamicShadowLayer);dynamicGroup.add(batch.mesh);invalidateStaticShadows(group);
      }else if(before&&!ids.size){
        batch.mesh.layers.set(propShadowLayer);group.add(batch.mesh);invalidateStaticShadows(group);
      }
    }
  }
  function remove(id){
    const entry=objects.get(id);
    placed.delete(id);
    if(!entry)return;
    setMoving(id,false);
    gathered?.detach(entry);
    for(const batch of [...entry.visual,...entry.casters])removeSlot(batch,id);
    leavePlots(entry);
    entry.sector.objects.delete(entry);
    dirtySectors.add(entry.sector);
    freeSector(entry.sector);
    objects.delete(id);
  }

  const drawnAlone=(entry,tier)=>entry.gathered?entry.tiers[tier].filter(({material})=>!gathers(material)):entry.tiers[tier];

  function apply(object,{transform,tiers,shadow,kind,coefficients},stamp){
    const id=object.id,old=objects.get(id);
    if(old?.moving)setMoving(id,false);
    placed.set(id,{asset:object.asset,transform,modelCount:tiers[0].length});
    if(id===animatedGate)return;
    if(old)gathered?.detach(old);
    rotation.setFromAxisAngle(up,transform.yaw);
    if(transform.slope)rotation.premultiply(slopeRotation.setFromUnitVectors(up,transform.slope));
    const pose=transform.matrix??new THREE.Matrix4().compose(transform.at,rotation,scale.fromArray(transform.scale));
    const sector=sectorAt(ghost?'preview':getSector(transform.at,tiers));
    if(old&&old.sector!==sector){
      for(const batch of [...old.visual,...old.casters])removeSlot(batch,id);
      leavePlots(old);
      old.sector.objects.delete(old);
      dirtySectors.add(old.sector);
      freeSector(old.sector);
    }
    const shape=selectionShape(tiers[0],kind??transform.key);
    const box=deformVegetationBounds(shape.box,coefficients).applyMatrix4(pose);
    const drawBox=deformVegetationBounds(tierBounds(tiers),coefficients).applyMatrix4(pose);
    const proxies=coefficients?shape.proxies?.map(({matrix})=>{
      const deformed=deformVegetationProxy(matrix,coefficients);
      return {matrix:deformed,inverse:deformed.clone().invert()};
    }):shape.proxies;
    const entry={id,stamp,sector,at:transform.at,plots:new Set(),tiers,shape,proxies,kind,coefficients,box,drawBox,matrix:pose,inverse:pose.clone().invert(),
      center:box.getCenter(new THREE.Vector3()),size:box.getSize(new THREE.Vector3()),
      tier:old?.tiers===tiers?old.tier:undefined,visual:[],casters:[]};
    entry.tier=entry.displayTier=projectedTier(entry,frame);
    const sameSector=old?.sector===sector;
    if(gathersEntry(entry))gathered.attach(entry);
    entry.visual=changeBatches(entry,drawnAlone(entry,entry.tier),entry.tier,false,sameSector?old.visual:undefined,old?.matrix);
    if(shadows){
      entry.casters=changeBatches(entry,shadow.filter(part=>shadowParticipation(part.material,'surface',part.model.geometry).cast),0,true,sameSector?old.casters:undefined,old?.matrix);
    }
    if(sameSector){
      // The same spot of ground need not be the same square for every tier: what the old pose drew elsewhere goes.
      for(const batch of [...old.visual,...old.casters])if(!entry.visual.includes(batch)&&!entry.casters.includes(batch))removeSlot(batch,id);
      leavePlots(old,entry.plots);
      sector.objects.delete(old);
    }
    sector.objects.add(entry);
    dirtySectors.add(sector);
    objects.set(id,entry);
  }

  function stampOf(row){
    const p=row.cteAnchor,pose=p?.vegetationPose,v=p?.variation,parameters=v?.parameters;
    const foundations=row.modelAsset==='ruin_gate'||row.asset==='ruin_gate'?JSON.stringify(p?.foundations):'';
    return [row.asset,row.modelAsset,row.x,row.y,row.width,row.height,row.size,row.yaw,row.deck,
      p?.x,p?.y,p?.z,p?.rotation,p?.interior,foundations,row.act1Model?.scale,...(row.act1Model?.axes??[]),
      p?.slopeAdapt,p?.trunkExtension,pose?.normal?.x,pose?.normal?.y,pose?.normal?.z,pose?.embed,
      v?.profile,v?.version,v?.seed,v?.strength,parameters?.bend,parameters?.spread,parameters?.crown,
      parameters?.form,parameters?.tint].join('|');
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
      if(updates.length||removeIds.length||full)summary=distribution=undefined;
      if(full){
        const ids=new Set(rows.map(row=>row.id));
        for(const id of placed.keys())if(!ids.has(id))remove(id);
      }else for(const id of removeIds)remove(id);
      if(full||!crowds.size)countCrowds(details);
      gathered?.reserve(details.map(({description})=>description).filter(gathersEntry));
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
    if(!frame)frame={view:new THREE.Matrix4(),projection:new THREE.Matrix4(),axes:[],eye:new THREE.Vector3()};
    frame.eye.setFromMatrixPosition(camera.matrixWorld);
    frame.view.copy(view);
    // All projected boxes use the same nine absolute rotation coefficients.
    for(let i=0;i<11;i++)frame.axes[i]=Math.abs(view.elements[i]);
    frame.projection.copy(projection);
    frame.height=cssHeight;
    frame.perspective=camera.isPerspectiveCamera;
    frame.pixelsPerMeter=Math.abs(projection.elements[5])*cssHeight/2;
    frustum.setFromProjectionMatrix(projectionView.multiplyMatrices(projection,view));
    summary=undefined;
    for(const sector of sectors.values()){
      if(!frustum.intersectsBox(sector.bounds))continue;
      for(const entry of sector.objects){
        // A storey over the camera shares its batch with the one in view. What is
        // wholly out of the picture is drawn at its plainest until it comes back.
        const away=entry.tiers.pixels&&Math.max(entry.size.x,entry.size.y,entry.size.z)>beaconMeters&&!frustum.intersectsBox(entry.drawBox);
        // An invisible batch's temporary draw tier must not change the
        // hysteresis threshold on re-entry.
        const tier=away?entry.tiers.length-1:(entry.displayTier=projectedTier(entry,frame));
        if(tier===entry.tier)continue;
        entry.visual=changeBatches(entry,drawnAlone(entry,tier),tier,false,entry.visual);
        distribution=undefined;
        entry.tier=tier;
        if(entry.gathered)gathered.touch();
      }
    }
    flush();
  }

  function pick(ray,limit=Infinity,accept,exact=false){
    counters.pickCandidates=0;
    if(disposed||!group.visible)return null;
    let distance=limit,id=null;
    function consider(hit,hitId,d=ray.origin.distanceTo(hit)){
      if(d>=distance||accept&&!accept(hit))return;
      distance=d;id=hitId;nearestPoint.copy(hit);
    }
    queryRaycaster.ray.copy(ray);
    for(const sector of sectors.values()){
      if(!sector.bounds.containsPoint(ray.origin)&&
        (!ray.intersectBox(sector.bounds,point)||ray.origin.distanceTo(point)>distance))continue;
      for(const entry of sector.objects){
        if(entry.open)continue;
        if(!entry.box.containsPoint(ray.origin)&&
          (!ray.intersectBox(entry.box,point)||ray.origin.distanceTo(point)>distance))continue;
        counters.pickCandidates++;
        localRay.copy(ray).applyMatrix4(entry.inverse);
        if(entry.proxies&&!exact){
          for(const {matrix:primitive,inverse} of entry.proxies){
            proxyRay.copy(localRay).applyMatrix4(inverse);
            if(!accept){
              if(proxyRay.intersectSphere(unitSphere,point))consider(point.applyMatrix4(primitive).applyMatrix4(entry.matrix),entry.id);
              continue;
            }
            // An entry in the faded corridor can have an opaque exit. Check
            // both as well as any subsequent scenery along the same ray.
            const along=-proxyRay.origin.dot(proxyRay.direction);
            const delta=1-proxyRay.origin.lengthSq()+along*along;
            if(delta<0)continue;
            const radius=Math.sqrt(delta),near=along-radius,far=along+radius;
            if(near>=0)consider(proxyRay.at(near,point).applyMatrix4(primitive).applyMatrix4(entry.matrix),entry.id);
            if(far>near&&far>=0)consider(proxyRay.at(far,point).applyMatrix4(primitive).applyMatrix4(entry.matrix),entry.id);
          }
        }else{
          // Rare structures retain exact selection, but still use sector and
          // object bounds to avoid tracing every GLB in the whole scene.
          for(const {model,material} of entry.tiers[exact?entry.tier:0]){
            if(entry.inside&&coverPart(model.name))continue;
            if(exact&&(material.alphaTest>0||material.transparent))continue;
            const geometry=exact&&entry.coefficients?model.geometry.clone():model.geometry;
            if(geometry!==model.geometry){
              const positions=geometry.getAttribute('position');
              for(let i=0;i<positions.count;i++){
                point.fromBufferAttribute(positions,i);
                deformVegetationPoint(point,entry.coefficients,point);
                positions.setXYZ(i,point.x,point.y,point.z);
              }
              geometry.computeBoundingBox();geometry.computeBoundingSphere();
            }
            queryMesh.geometry=geometry;
            queryMesh.material=material;
            queryMesh.matrixWorld.multiplyMatrices(entry.matrix,model.matrixWorld);
            queryRaycaster.far=distance;
            queryMesh.raycast(queryRaycaster,hits);
            for(const hit of hits)consider(hit.point,entry.id,hit.distance);
            hits.length=0;
            if(geometry!==model.geometry)geometry.dispose();
          }
        }
      }
    }
    return id===null?null:{id,distance,point:nearestPoint.clone()};
  }

  // A changing camera only changes the distribution on actual LOD swaps.
  function modelCounts(){
    const lodCounts=[0,0,0,0];
    let deformedInstances=0;
    for(const entry of objects.values()){
      lodCounts[entry.tier]++;
      if(entry.coefficients)deformedInstances++;
    }
    return {lodCounts,deformedInstances};
  }

  function sceneStats(){
    let drawBatches=0,totalTriangles=0,alphaTriangles=0,shadowTriangles=0,visibleBatches=0,visibleTriangles=0;
    let matrixBytes=0,deformationBuffers=0,deformationBytes=0;
    const {lodCounts,deformedInstances}=distribution??=modelCounts();
    for(const {part,mesh,shadow,kind} of batches){
      matrixBytes+=mesh.instanceMatrix.array.byteLength;
      if(kind){
        deformationBuffers+=2;
        deformationBytes+=mesh.geometry.attributes.propDeform.array.byteLength*2;
      }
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
    const town=gathered?.stats();
    if(town){
      drawBatches+=town.lots;visibleBatches+=town.batches;matrixBytes+=town.bytes;
      for(const entry of objects.values())if(entry.gathered){
        const count=entry.gathered[entry.tier].reduce((n,{shape})=>n+shape.count/3,0);
        totalTriangles+=count;
        if(!frame||frustum.intersectsBox(entry.drawBox))visibleTriangles+=count;
      }
    }
    return {instances:placed.size,batches:drawBatches,triangles:totalTriangles,alphaTriangles,
      visibleBatches,visibleTriangles,shadowTriangles,matrixBytes,matrixBuffers:batches.size,sectors:sectors.size,lodCounts,
      deformationBuffers,deformationBytes,deformedInstances};
  }

  function stats(){
    summary??=sceneStats();
    return {...summary,...counters};
  }

  return {
    placed,stats,pick,updateCamera,
    // A change of lens can create new batches on the next frame. Submit
    // their material variants only, with no spare slots or instance uploads.
    prepareLods(group,inView=false){
      const sources=new Map();
      for(const {tiers,kind,drawBox,tier:current,gathered:one} of objects.values()){
        if(inView&&(!current||!frustum.intersectsBox(drawBox)))continue;
        if(tiers.length<2)continue;
        if(!sources.has(kind))sources.set(kind,new Set());
        const seen=sources.get(kind);
        // The visible pass already compiles the current tier. A turn
        // can bring the same object into the next finer tier.
        const samples=inView?[tiers[current-1]]:tiers;
        for(const tier of samples)for(const {model,material} of tier){
          if(seen.has(material)||one&&gathers(material))continue;
          seen.add(material);
          const variant=renderMaterial(material,kind);
          group.add(new THREE.InstancedMesh(model.geometry,variant,0));
          if(variant.needleDepth)group.add(new THREE.InstancedMesh(model.geometry,variant.needleDepth,0));
        }
      }
    },
    instance:id=>objects.get(id),
    pose(id,delta,open=false,roofOnly=false,charred=false,replaced=false){
      const entry=objects.get(id);
      if(!entry)return;
      if(replaced&&entry.replaced)return;
      const stained=!!entry.charred!==!!charred;
      entry.replaced=replaced;
      entry.delta=delta;entry.open=open;entry.roofOnly=roofOnly;entry.charred=charred;
      if(open&&delta&&!replaced){
        entry.drawBox.union(entry.box.clone().applyMatrix4(delta));
        entry.sector.bounds.union(entry.drawBox);
      }
      for(const batch of entry.visual)write(batch,entry);
      for(const batch of entry.casters)write(batch,entry);
      if(entry.gathered){gathered.pose(entry);if(stained)gathered.tint(entry,roof=>stainOf(entry,roof));}
    },
    scorch(id,family){
      const entry=objects.get(id);
      if(!entry||entry.scorched===family)return;
      entry.scorched=family;
      for(const batch of entry.visual)tintSlot(batch,batch.slots.get(id),entry);
      if(entry.gathered)gathered.tint(entry,roof=>stainOf(entry,roof));
    },
    revealRoom(id,inside){
      const entry=objects.get(id);
      if(!entry||!!entry.inside===inside)return;
      entry.inside=inside;
      for(const batch of entry.visual)write(batch,entry);
      gathered?.touch();
      flush();
    },
    setMoving,
    flushMotion:flush,
    installCutaway(install){
      cutaway=install;
      for(const batch of batches)if(!batch.shadow)batch.mesh.material=renderMaterial(batch.part.material,batch.kind);
      gathered?.remake();
      return source=>renderMaterial(source);
    },
    visualOccluded(caster,firstVisible,distance){
      return !!pick(caster.ray,distance,point=>firstVisible([{point}]));
    },
    get instances(){return placed.size;},
    get batches(){return stats().batches;},
    get triangles(){return stats().triangles;},
    get alphaTriangles(){return stats().alphaTriangles;},
    setMap(map,terrain){return queue(map,terrain,map.objects,[],true);},
    updateObjects(map,terrain,{upsert=[],remove=[]}){return queue(map,terrain,upsert,remove,false);},
    setGhostValid(valid){
      if(!ghost||(valid!==false)===ghostValid)return;
      ghostValid=valid!==false;
      ghostTint.set(ghostValid?'#bde2d3':'#ed6c60');
      for(const [material,base] of ghostColors)material.color.copy(base).multiply(ghostTint);
    },
    releaseGpu(){
      if(disposed)return;
      for(const {mesh,kind} of batches)releaseBuffers(mesh,kind);
      gathered?.releaseGpu();
      releaseVariantMaterials();
      releaseMaterials?.();
    },
    dispose(){
      disposed=true;
      for(const sector of sectors.values()){
        sector.objects.clear();
        freeSector(sector);
      }
      for(const plot of plots.values())freePlot(plot);
      gathered?.dispose();
      objects.clear();
      placed.clear();
      summary=distribution=undefined;
      releaseVariantMaterials();
      disposeMaterials?.();
      variants.clear();
      ghostColors.clear();
    },
  };
}
