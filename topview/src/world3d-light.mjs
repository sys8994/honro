import {localEnvironmentLighting} from './world3d-environment-zones.mjs';
import {cavePracticalLights} from './world3d-cave-lights.mjs';
import {THREE} from '../characters/world-api.mjs';
import {compileView,drained,drawInParts} from './world3d-renderer.mjs';
import {afternoon,readWorldLook,yeonmokNight} from './world3d-look.mjs';
import {celestialAt,resolveWeather} from './world3d-weather.mjs';
import {createEnvironmentParticles} from './world3d-environment-particles.mjs';
import {propShadowLayer,dynamicShadowLayer,refineShadowFrustum} from './world3d-shadow.mjs';
import {picture} from './actor-lods.mjs';
import {fieldSun,sunGlide,sunTiles} from './world3d-sun.mjs';

const reference={
  sun:0xf5ecd8, strength:2.12, direction:[-15,26,8],
  sky:0xe3e4d8, ground:0x57655a, fill:1.49, exposure:.88,
  fog:0x46544d, near:28, far:106,
};

const firstAfternoon={
  sun:0xffead0, strength:2.26, direction:[-.65,.93,-.54],
  sky:0xdbe4ec, ground:0x7f8e8b, fill:1.23, exposure:.92,
  fog:0x626f71, near:23, far:89,
};
const tavern={
  ...yeonmokNight,
  sun:0xe6ccac,strength:1.29,direction:[-.75,.7,.52],
  sky:0xc6c4d6,ground:0x9b9582,fill:1.32,exposure:.99,
  fog:0x6b6469,near:17,far:70,shadow:.74,practical:.90,
  backdrop:{...yeonmokNight.backdrop,zenith:0x4e4d61,horizon:0x9c7c77,ridgeTint:0x635c63,
    ridgeShade:0x2b3844,ridgeMist:0x79696d,accent:0xc7a38c,stars:0,warmth:.48,moon:false},
};

// Actor skins disable ordinary frustum culling (their bind-pose sphere is
// stale). A weighted vertex lies inside the union box of all its transformed
// influences. Bound once per pose, then test the six existing USP frusta.
const influenceBoxes=new WeakMap(),morphExtents=new WeakMap();
const vertex=new THREE.Vector3(),boneBox=new THREE.Box3(),boneMatrix=new THREE.Matrix4(),morphPad=new THREE.Vector3();
export function shadowSkinBounds(part,out){
  const geometry=part.geometry,{position,skinIndex,skinWeight}=geometry.attributes;
  if(!skinIndex||!skinWeight)return null;
  const morph=geometry.morphAttributes.position;
  morphPad.setScalar(0);
  if(morph?.length){
    const weights=part.morphTargetInfluences;
    if(weights?.length!==morph.length)return null;
    let extents=morphExtents.get(geometry);
    if(!extents){
      // Morphing precedes skinning. Bound positive and negative deltas
      // in bind space, then expand each influence before its bone matrix.
      const base=new THREE.Vector3();
      extents=morph.map(target=>{
        const d=new THREE.Vector3();
        for(let i=0;i<position.count;i++){
          vertex.fromBufferAttribute(target,i);
          if(!geometry.morphTargetsRelative)vertex.sub(base.fromBufferAttribute(position,i));
          d.x=Math.max(d.x,Math.abs(vertex.x));
          d.y=Math.max(d.y,Math.abs(vertex.y));
          d.z=Math.max(d.z,Math.abs(vertex.z));
        }
        return d;
      });
      morphExtents.set(geometry,extents);
    }
    for(let i=0;i<weights.length;i++)if(weights[i])morphPad.addScaledVector(extents[i],Math.abs(weights[i]));
  }
  let boxes=influenceBoxes.get(geometry);
  if(!boxes){
    boxes=[];
    for(let i=0;i<position.count;i++){
      vertex.fromBufferAttribute(position,i);
      for(let j=0;j<4;j++)if(skinWeight.getComponent(i,j)>0){
        const index=skinIndex.getComponent(i,j);
        (boxes[index]??=new THREE.Box3()).expandByPoint(vertex);
      }
    }
    influenceBoxes.set(geometry,boxes);
  }
  const {bones,boneInverses}=part.skeleton;
  out.makeEmpty();
  for(let i=0;i<boxes.length;i++)if(boxes[i]){
    boneMatrix.multiplyMatrices(part.matrixWorld,part.bindMatrixInverse)
      .multiply(bones[i].matrixWorld).multiply(boneInverses[i]).multiply(part.bindMatrix);
    out.union(boneBox.copy(boxes[i]).expandByVector(morphPad).applyMatrix4(boneMatrix));
  }
  return out.expandByScalar(.01);
}

// Owned by the rest view, including when its renderer is handed to battle.
export function campfireShadow(light,own){
  const depth=light.shadow;
  light.castShadow=true;
  depth.mapSize.set(512,512);
  Object.assign(depth.camera,{near:.06,far:light.distance});
  depth.camera.updateProjectionMatrix();
  depth.autoUpdate=false;depth.bias=-.00065;depth.normalBias=.018;depth.radius=1.25;
  depth.restCache=own({map:null,transform:new THREE.Matrix4(),dispose(){
    this.map?.dispose();depth.dispose();
    // The light survives context restoration. Neither its baked atlas nor
    // the combined actor target belongs to the replacement GL generation.
    this.map=depth.map=null;
  }});
}

export function worldLight(world, renderer, landscape, props, artLamp=null, canonical=false, still=null, authoredLook=null, authoredPlacements=[],environmentZones=[],airReach=1,rebirth=null) {
  const query=new URLSearchParams(still?'':location.search);
  const pass=query.get('artPass')??'E';
  const artQ=query.get('artq')!=='0'&&query.get('artqLook')!=='0';
  const original=pass==='A';
  const casters=query.get('artCasters');
  const casting=!original&&pass!=='B'&&casters!=='off';
  const air=pass==='E';
  const initial=query.get('artGrade')==='initial';
  const followsClock=!query.has('artPass')&&!initial;
  const preview=still?.look.preset??query.get('look')??authoredLook;
  const liveCasters=casting&&(canonical||casters==='all'||initial&&casters!=='props');
  const style=original?reference:initial?firstAfternoon:afternoon;
  const fog=air?style:reference;
  world.fog=new THREE.Fog(fog.fog,fog.near,fog.far);
  // A very tall authored landscape may ask the haze to end farther away.
  const reach=Math.min(3,Math.max(1,Number(airReach)||1));
  let fogNear=fog.near,fogFar=fog.near+(fog.far-fog.near)*reach;
  world.fog.far=fogFar;
  const hemisphere=new THREE.HemisphereLight(style.sky,style.ground,style.fill);
  const sun=new THREE.DirectionalLight(style.sun,style.strength);
  sun.position.fromArray(style.direction);
  const particles=still?null:createEnvironmentParticles(world,renderer);
  world.add(hemisphere,sun);
  const caveLamps=cavePracticalLights(world,renderer);
  renderer.toneMapping=query.get('artTone')==='agx'?THREE.AgXToneMapping:THREE.NeutralToneMapping;
  renderer.toneMappingExposure=style.exposure;

  // HDR frame, sky light and evening looks of a REBIRTH map.
  const film=still?null:rebirth?.attach(renderer,world,props)??null;
  const depthSize=film?Math.min(2048,renderer.capabilities.maxTextureSize>>1):query.get('artShadow')==='2048'?2048:1024;
  let tiles;
  const receivers=new THREE.Frustum(),viewProjection=new THREE.Matrix4();
  // Share of flat-ground light a shadow removes in clear weather (see useLook).
  const shadowFloor=.36;
  const shadow=sun.shadow;
  const rejectedByShadowBounds=refineShadowFrustum(shadow);
  const direction=new THREE.Vector3().fromArray(style.direction).normalize();
  const viewDirection=new THREE.Vector3();
  const nearFocus=new THREE.Vector3();
  const shadowRight=new THREE.Vector3(),shadowUp=new THREE.Vector3(),shadowCenter=new THREE.Vector3(),shadowHalf=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0);
  let middleHeight=0,shadowExtent=0,lastRestDepth=-Infinity,projectionRevision=0;
  let lightDistance=1, minutes, profile, lastSky, lastBlend, lastClimb, lastWeather, lastEntry, lastTavern;
  const footprintMatrix=new THREE.Matrix4(),footprintDirection=new THREE.Vector3();
  let footprintCamera,footprintExtent;
  function focusDepth(camera){
    if(footprintCamera===camera&&footprintMatrix.equals(camera.matrixWorld)&&footprintDirection.equals(direction))return footprintExtent;
    footprintCamera=camera;footprintMatrix.copy(camera.matrixWorld);footprintDirection.copy(direction);
    camera.getWorldDirection(viewDirection);
    const centerHeight=middleHeight;
    const depth=THREE.MathUtils.clamp((camera.position.y-centerHeight)/Math.max(.38,-viewDirection.y),5,56);
    nearFocus.copy(camera.position).addScaledVector(viewDirection,depth);
    nearFocus.x=Math.round(nearFocus.x/4)*4;nearFocus.z=Math.round(nearFocus.z/4)*4;
    nearFocus.y=centerHeight;
    shadowRight.crossVectors(up,direction).normalize();
    shadowUp.crossVectors(direction,shadowRight);
    return footprintExtent=depth>32?40:27;
  }
  const overlaps=(axis,limit)=>Math.abs(shadowCenter.dot(axis))<=limit+
    Math.abs(axis.x)*shadowHalf.x+Math.abs(axis.y)*shadowHalf.y+Math.abs(axis.z)*shadowHalf.z;
  function shadowAffects(bounds,camera){
    if(!canonical||still||!sun.castShadow)return false;
    if(tiles){
      // A body outside the colour frustum may shade a visible surface.
      // Reject only if even its extrusion away from the sun stays outside.
      for(const plane of receivers.planes){
        const n=plane.normal;
        if(n.dot(direction)<0)continue;
        shadowCenter.set(n.x>0?bounds.max.x:bounds.min.x,n.y>0?bounds.max.y:bounds.min.y,n.z>0?bounds.max.z:bounds.min.z);
        if(plane.distanceToPoint(shadowCenter)<-1)return false;
      }
      return true;
    }
    const extent=focusDepth(camera);
    bounds.getCenter(shadowCenter).sub(nearFocus);
    bounds.getSize(shadowHalf).multiplyScalar(.5);
    // A small margin covers the same frame's celestial update and snapped focus.
    return overlaps(shadowRight,extent+1)&&overlaps(shadowUp,extent+1)&&overlaps(direction,extent*2+1);
  }
  let weather=resolveWeather(null,null,false);
  function projectDepth(extent){
    sun.position.copy(direction).multiplyScalar(lightDistance).add(sun.target.position);
    Object.assign(shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,
      near:Math.max(.2,lightDistance-extent*2),far:lightDistance+extent*2});
    shadow.camera.updateProjectionMatrix();
    projectionRevision++;
    shadow.needsUpdate=true;
  }
  if(casting){
    sun.castShadow=true;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFShadowMap;
    shadow.mapSize.set(depthSize,depthSize);
    shadow.bias=-.00018;
    shadow.normalBias=.034;
    shadow.radius=initial?1.25:1.05;
    shadow.intensity=initial?.87:.81;
    // World-space extents keep the light and its texels fixed while the player pans.
    const bounds=new THREE.Box3().setFromObject(landscape).expandByObject(props);
    const sphere=bounds.getBoundingSphere(new THREE.Sphere());
    const extent=still?.shadow.extent??sphere.radius+1;
    middleHeight=(bounds.min.y+bounds.max.y)*.5;
    if(still)sun.target.position.fromArray(still.shadow.center);
    else sun.target.position.copy(sphere.center);
    lightDistance=extent*2;
    if(canonical&&film){
      tiles=fieldSun(sun,landscape,props,depthSize);
      lightDistance=tiles.distance;
      tiles.align(direction);
    }
    world.add(sun.target);
    projectDepth(extent);
    shadow.autoUpdate=liveCasters&&!canonical;
    shadow.needsUpdate=true;
  }

  // CTE puts immutable ground and the prop shadow batches before actors.
  // Keep their packed PCF colour AND the depth test buffer at the original
  // resolution. The view of those groups does not reparent any objects.
  const fixed=new THREE.Group();
  fixed.children.push(landscape,props);
  let backdrop,terrainRevision,propRevision,bakedProjection,split=false,previousTime,checkPose=false;
  let staticBakes=0,directTerrainRevision,directPropRevision;
  // Stopped clocks can still receive new aim, gear or pose inputs. Compare
  // the actual transforms only on repeated times, never infer a hold from
  // an idle clip or a stationary foot. Keep no references to retired rigs.
  const pose=[];
  let count=-1,changed;
  function compare(part){
    if(!part.isBone&&!(part.isMesh&&part.castShadow))return;
    const row=pose[count++]??={matrix:new THREE.Matrix4()};
    if(part.isBone){
      if(row.id!==part.id||!row.matrix.equals(part.matrixWorld)){
        changed=true;row.id=part.id;row.matrix.copy(part.matrixWorld);
      }
      return;
    }
    const weights=part.morphTargetInfluences;
    if(weights){
      row.weights??=[];
      if(row.weights.length!==weights.length)changed=true;
      row.weights.length=weights.length;
      for(let i=0;i<weights.length;i++){
        if(row.weights[i]!==weights[i])changed=true;
        row.weights[i]=weights[i];
      }
    }
    const geometry=part.geometry,version=geometry?.attributes.position?.version;
    const instances=part.instanceMatrix?.version,instanceCount=part.count;
    const materials=part.material,array=Array.isArray(materials),length=array?materials.length:materials?1:0;
    const optical=row.optical??=[];
    if(optical.length!==length)changed=true;
    optical.length=length;
    for(let i=0;i<length;i++){
      const material=array?materials[i]:materials,alpha=material?.alphaToCoverage ? .5 : material?.alphaTest;
      const state=optical[i]??={};
      const map=alpha>0?material.map:null,alphaMap=alpha>0?material.alphaMap:null;
      if(state.visible!==material?.visible||state.alpha!==alpha||state.map!==map||state.alphaMap!==alphaMap||
        state.side!==material?.side||state.shadowSide!==material?.shadowSide||
        state.mapVersion!==map?.version||state.alphaVersion!==alphaMap?.version){
        changed=true;
        Object.assign(state,{visible:material?.visible,alpha,map,alphaMap,side:material?.side,shadowSide:material?.shadowSide,
          mapVersion:map?.version,alphaVersion:alphaMap?.version});
      }
    }
    const deformation=geometry?.attributes.propDeform?.version,contact=geometry?.attributes.propContact?.version,index=geometry?.index?.version;
    if(row.id!==part.id||row.geometry!==geometry?.id||row.version!==version||
      row.deformation!==deformation||row.contact!==contact||row.index!==index||
      row.instances!==instances||row.instanceCount!==instanceCount||
      row.start!==geometry?.drawRange.start||row.count!==geometry?.drawRange.count||
      !row.matrix.equals(part.matrixWorld)){
      changed=true;
      row.id=part.id;row.geometry=geometry?.id;row.version=version;
      row.deformation=deformation;row.contact=contact;row.index=index;
      row.instances=instances;row.instanceCount=instanceCount;
      row.start=geometry?.drawRange.start;row.count=geometry?.drawRange.count;
      row.matrix.copy(part.matrixWorld);
    }
  }
  function actorsMoved(scene){
    const last=count;
    if(!checkPose){count=-1;return true;}
    count=0;
    changed=false;
    for(const child of scene.children)if(child!==props&&child!==landscape)child.traverseVisible(compare);
    pose.length=count;
    return changed||count!==last;
  }
  // Both directional and point shadows use r179's single packed PCF target.
  // For a point light this is the entire 4x2 atlas, cleared once before face 0.
  function copyDepth(source,target){
    const gl=renderer.getContext(),{width,height}=source;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,renderer.properties.get(source).__webglFramebuffer);
    try{
      gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
    }finally{
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,renderer.properties.get(target).__webglFramebuffer);
    }
  }
  const originalProject=shadow.updateMatrices;
  const project=tiles?function(light,index){
    tiles.project(index);
    originalProject.call(shadow,light);
  }:originalProject;
  shadow.updateMatrices=project;
  const dynamic=new Map(),bounds=new THREE.Box3();
  function track(part){
    if(!part.isMesh||!part.castShadow)return;
    let box;
    if(part.isSkinnedMesh)box=shadowSkinBounds(part,bounds);
    else if(part.shadowCullBox)box=bounds.copy(part.shadowCullBox).applyMatrix4(part.matrixWorld);
    else if(!part.isInstancedMesh&&!part.customDepthMaterial&&!part.material?.displacementMap){
      const g=part.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      box=bounds.copy(g.boundingBox).applyMatrix4(part.matrixWorld);
    }
    if(!box||box.isEmpty())return;
    const mask=tiles.casterMask(box);
    if(mask!==3)dynamic.set(part,mask);
  }
  function projectOverScenery(light,index=0){
    project.call(shadow,light,index);
    if(!index)copyDepth(backdrop,shadow.map);
    for(const [part,mask] of dynamic)part.castShadow=!!(mask&(1<<index));
  }
  const skins=new Map();
  let pointBakes=0,pointUpdates=0,pointCalls=0,pointTriangles=0;
  function renderLocal(light,scene,camera,moved){
    const depth=light.shadow,cache=depth.restCache;
    const dirty=!cache.map||cache.terrain!==landscape.userData.shadowRevision||
      cache.props!==props.userData.shadowRevision||!cache.transform.equals(light.matrixWorld);
    // A body and its shade move on the same frame. Drawn ten times a second,
    // the shade of an arm slid over the clothes behind the arm itself. Thirty a
    // second keep the slip under a texel of this map at half the cost.
    cache.moved||=moved;
    if(!dirty&&depth.map&&(!cache.moved||previousTime>=cache.last&&previousTime-cache.last<1/32))return;
    const before=renderer.info.render,{calls,triangles}=before;
    const local=[light],project=depth.updateMatrices,visible=landscape.visible,mask=camera.layers.mask;
    try{
      if(dirty){
        const combined=depth.map;
        depth.map=cache.map;depth.needsUpdate=true;
        try{drawShadow.call(shadowMap,local,fixed,camera);}
        finally{cache.map=depth.map;depth.map=combined;}
        cache.terrain=landscape.userData.shadowRevision;
        cache.props=props.userData.shadowRevision;
        cache.transform.copy(light.matrixWorld);pointBakes++;
      }
      landscape.visible=false;camera.layers.disable(propShadowLayer);
      for(const child of scene.children)if(child!==props&&child!==landscape)child.traverseVisible(part=>{
        if(!part.isSkinnedMesh||!part.castShadow||part.frustumCulled)return;
        const bounds=shadowSkinBounds(part,new THREE.Box3());
        if(bounds)skins.set(part,bounds);
      });
      depth.updateMatrices=function(l,face=0){
        project.call(depth,l,face);
        if(!face)copyDepth(cache.map,depth.map);
        const frustum=depth.getFrustum();
        for(const [part,box] of skins)part.castShadow=frustum.intersectsBox(box);
      };
      depth.needsUpdate=true;
      drawShadow.call(shadowMap,local,scene,camera);
      cache.last=previousTime;cache.moved=false;pointUpdates++;
      pointCalls=before.calls-calls;pointTriangles=before.triangles-triangles;
    }finally{
      for(const part of skins.keys())part.castShadow=true;
      skins.clear();
      depth.updateMatrices=project;landscape.visible=visible;camera.layers.mask=mask;
    }
  }

  const cutFrom=new THREE.Vector3(1e9,0,0);let cutFov=0;
  let shadowCalls=0,shadowTriangles=0,shadowBakes=0,shadowBoundsRejects=0;
  let lastShadowCalls=0,lastShadowTriangles=0,shadowSubmitMs=0;
  const shadowMap=renderer.shadowMap,drawShadow=shadowMap.render;
  if(casting){
    renderer.info.autoReset=false;
    shadowMap.render=(lights,scene,camera)=>{
      // Full-screen passes own no lights and must not invalidate the caches.
      if(!lights.length)return;
      if(scene!==world){
        // Exercise the real instanced depth variants. The following world
        // pass must rebuild its depth, including the static backdrop.
        try{drawShadow.call(shadowMap,lights,scene,camera);}
        finally{shadow.needsUpdate=true;}
        return;
      }
      // The depth pass uses the light frustum, but Three checks layer masks
      // against the main camera. Keep static prop casters exclusive to this pass.
      const mask=camera.layers.mask;
      const start=performance.now();
      rejectedByShadowBounds();
      camera.layers.enable(propShadowLayer);
      camera.layers.enable(dynamicShadowLayer);
      const visible=landscape.visible;
      try{
        pointCalls=pointTriangles=0;
        const local=lights.find(light=>light.shadow?.restCache);
        let moved;
        if(local){
          checkPose=true;
          moved=actorsMoved(scene);
          renderLocal(local,scene,camera,moved);
          lights=lights.filter(light=>light!==local);
        }
        if(split&&lights.length===1&&lights[0]===sun){
          const resized=backdrop&&(backdrop.width!==shadow.mapSize.x*(tiles?2:1)||backdrop.height!==shadow.mapSize.y);
          const dirty=!backdrop||terrainRevision!==landscape.userData.shadowRevision||
            propRevision!==props.userData.shadowRevision||bakedProjection!==projectionRevision||resized;
          if(dirty){
            let combined=shadow.map;
            if(resized){
              backdrop.dispose();backdrop=null;
              combined?.dispose();combined=null;
            }
            shadow.map=backdrop??null;
            shadow.needsUpdate=true;
            try{drawShadow.call(shadowMap,lights,fixed,camera);}
            finally{backdrop=shadow.map;shadow.map=combined;}
            terrainRevision=landscape.userData.shadowRevision;
            propRevision=props.userData.shadowRevision;
            bakedProjection=projectionRevision;
            staticBakes++;
          }
          camera.layers.disable(propShadowLayer);
          landscape.visible=false;
          shadow.updateMatrices=projectOverScenery;
          shadow.needsUpdate=(moved??actorsMoved(scene))||dirty||!shadow.map||shadow.needsUpdate;
          if(tiles&&shadow.needsUpdate){
            for(const child of scene.children)if(child!==props&&child!==landscape)child.traverseVisible(track);
          }
        }else{
          if(split)shadow.needsUpdate=true;
          if(artLamp&&(directPropRevision!==props.userData.shadowRevision||
            directTerrainRevision!==landscape.userData.shadowRevision||actorsMoved(scene))){
            artLamp.refreshShadow?.();
            directPropRevision=props.userData.shadowRevision;
            directTerrainRevision=landscape.userData.shadowRevision;
          }
        }
        drawShadow.call(shadowMap,lights,scene,camera);
      }finally{
        for(const part of dynamic.keys())part.castShadow=true;
        dynamic.clear();
        shadow.updateMatrices=project;
        landscape.visible=visible;
        camera.layers.mask=mask;
      }
      shadowCalls=renderer.info.render.calls;
      shadowTriangles=renderer.info.render.triangles;
      shadowBoundsRejects=rejectedByShadowBounds();
      shadowSubmitMs=performance.now()-start;
      if(shadowCalls){
        shadowBakes++;
        lastShadowCalls=shadowCalls;
        lastShadowTriangles=shadowTriangles;
      }
    };
  }
  const nextDirection=new THREE.Vector3(), tint=new THREE.Color();
  const {lerp,clamp}=THREE.MathUtils;
  function toward(from,to,mix){
    // Interpolate azimuth along the shortest arc. Low dusk and rising lunar
    // vectors can nearly oppose one another without losing key-light altitude.
    const a=Math.atan2(from[2],from[0]),b=Math.atan2(to[2],to[0]);
    const azimuth=a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*mix;
    const altitude=lerp(Math.atan2(from[1],Math.hypot(from[0],from[2])),
      Math.atan2(to[1],Math.hypot(to[0],to[2])),mix);
    const horizontal=Math.cos(altitude);
    return [Math.cos(azimuth)*horizontal,Math.sin(altitude),Math.sin(azimuth)*horizontal];
  }
  // Act 1 mostly plays from dusk to night. There the sky fill (≈2.1) dwarfed
  // the low key (≈0.4 on flat ground), so a full-strength shadow darkened the
  // ground by only ~10% and actors, trees and props looked pasted on. Keep a
  // minimum ground-shadow contrast by moving light from the fill into the key
  // while the lit ground keeps its brightness. Fog and rain lower the target.
  function keepShadowReadable(height){
    const fill=hemisphere.intensity,slope=Math.max(.3,height),direct=sun.intensity*slope;
    if(shadow.intensity<=0||direct<=0)return;
    const total=fill+direct,darkening=shadowFloor*weather.key;
    let strength=shadow.intensity;
    if(strength*direct/total>=darkening)return;
    strength=Math.min(.88,Math.max(strength,darkening*total/direct));
    shadow.intensity=strength;
    const wanted=darkening*total/strength;
    if(wanted<=direct)return;
    const next=Math.min(wanted,direct*3.2,total-fill*.42);
    if(next<=direct)return;
    sun.intensity*=next/direct;
    hemisphere.intensity=total-next;
  }
  // Illumination and shadow projection turn together, on the same frame.
  const glide=sunGlide();
  let aimed=false;
  function turnSun(time,cut){
    if(!glide(direction,nextDirection,time,cut))return;
    sun.position.copy(direction).multiplyScalar(lightDistance).add(sun.target.position);
    projectionRevision++;
    shadow.needsUpdate=true;
  }
  let fixtureGain=1,preparedScene,preparedBattle,preparedSky;
  function useLook(scene,battle,sky){
    const clock=globalThis.HonroTimeOfDay;
    const onDeparture=!!scene?.tavernV3, blend=scene?.tavernBlend;
    let {left,right,mix,minutes:at,profile:name,indoors,entry,previewed}=readWorldLook(clock,scene,battle,onDeparture?null:preview,artQ);
    const authored=still||previewed?null:clock?.weather?.(battle);
    const climb=blend===undefined&&film?.climb?film.climb(battle):0;
    if(at===minutes&&name===profile&&sky===lastSky&&blend===lastBlend&&climb===lastClimb&&authored===lastWeather&&
      entry===lastEntry&&onDeparture===lastTavern)return;
    const arrival=blend===undefined?1:clamp(blend,0,1);
    if(still){
      const {backdrop,...overrides}=still.look;
      left={...left,...overrides,backdrop:{...left.backdrop,...backdrop}};
      right=left;
    }
    let warm=0;
    if(onDeparture){
      left=right=yeonmokNight;mix=0;
      warm=1-arrival;
    }else if(blend!==undefined){
      warm=1-arrival;
    }
    let gain=lerp(left.practical??0,right.practical??0,mix);
    if(!artQ&&artLamp&&!onDeparture&&!still){
      const keys=readWorldLook(clock,scene,battle,preview,true);
      gain=lerp(keys.left.practical??0,keys.right.practical??0,keys.mix);
    }
    fixtureGain=lerp(gain,tavern.practical,warm);
    artLamp?.update(fixtureGain);
    minutes=at;
    profile=name;
    lastSky=sky;
    lastBlend=blend;
    lastClimb=climb;
    lastWeather=authored;
    lastEntry=entry;
    lastTavern=onDeparture;

    indoors=indoors||left.backdrop.closed||right.backdrop.closed;
    weather=resolveWeather(authored,still||onDeparture?null:query.get('weather'),indoors,arrival);
    const number=key=>lerp(lerp(left[key]??0,right[key]??0,mix),tavern[key]??0,warm);
    const color=(target,key)=>target.setHex(left[key]).lerp(tint.setHex(right[key]),mix).lerp(tint.setHex(tavern[key]),warm);
    color(sun.color,'sun');
    color(hemisphere.color,'sky');
    color(hemisphere.groundColor,'ground');
    color(world.fog.color,'fog');
    let key=toward(left.direction,right.direction,mix), celestial;
    if(entry&&!indoors&&entry.sky!==false){
      celestial=celestialAt(at,clock.moon?.(entry,at));
      key=toward(celestial.twilight,celestial.sun,celestial.sunKey);
      if(celestial.moonKey>0){
        key=toward(key,celestial.lunar,celestial.moonKey);
        sun.color.lerp(tint.setHex(0xc5d8e9),celestial.moonKey*(1-warm));
      }
    }
    if(warm>0)key=toward(key,tavern.direction,warm);
    sun.intensity=number('strength')*weather.key;
    hemisphere.intensity=number('fill')*weather.fill;
    renderer.toneMappingExposure=number('exposure');
    fogNear=number('near')*lerp(1,weather.range,.42);
    fogFar=fogNear+(number('far')*weather.range-fogNear)*(indoors?1:reach);
    shadow.intensity=number('shadow')*lerp(1,weather.key,.64);
    if(film)key=film.apply(arrival+climb,{sun,hemisphere,fog:world.fog,shadow,resting:!!scene?.mapRest},at,weather);
    else if(casting)keepShadowReadable(key[1]);

    const shouldCast=casting&&shadow.intensity>0;
    if(shouldCast&&!sun.castShadow)shadow.needsUpdate=true;
    sun.castShadow=shouldCast;
    nextDirection.fromArray(key).normalize();
    if(!aimed||liveCasters&&!canonical){turnSun(previousTime??0,true);aimed=true;}
    sky.look(left,right,mix,name,{direction,fog:world.fog.color,sun,hemisphere,indoors,weather,
      celestial,warm,tavern:tavern.backdrop,outputColorSpace:renderer.outputColorSpace});
  }
  const naturalSun=new THREE.Color(),naturalSky=new THREE.Color(),naturalFog=new THREE.Color(),naturalGround=new THREE.Color();
  const spiritLight=new THREE.Color('#c1747e'),spiritFog=new THREE.Color('#63383f'),spiritGround=new THREE.Color('#57445f');
  return {
    prepareFixtures:caveLamps.prepareFixtures,
    compileOverlay:film?.compileOverlay,
    shadowAffects,
    prepareShadowView(camera,scene,battle,sky){
      if(!canonical||still)return;
      if(followsClock&&sky){
        useLook(scene,battle,sky);preparedScene=scene;preparedBattle=battle;preparedSky=sky;
      }
      if(tiles)receivers.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      else if(sun.castShadow)focusDepth(camera);
    },
    render(camera, _actors, _marks, scene, battle, sky, time, warmWhile, fogOffset=0,focus=null){
      if(followsClock){
        if(scene!==preparedScene||battle!==preparedBattle||sky!==preparedSky)useLook(scene,battle,sky);
        preparedScene=preparedBattle=preparedSky=undefined;
        turnSun(time);
      }
      else if(sky!==lastSky){
        const key={...style,backdrop:afternoon.backdrop};
        const indoors=globalThis.HonroTimeOfDay?.entry(battle)?.profile==='cave';
        sky.look(key,key,0,'default',{direction,fog:world.fog.color,sun,hemisphere,indoors,weather,warm:0,
          outputColorSpace:renderer.outputColorSpace});
        lastSky=sky;
      }
      caveLamps.update(authoredPlacements,camera,{battle,time,gain:fixtureGain,
        actors:film?scene?.actors3d?.entries:null,
        kept:rebirth?.pass?.level,scale:rebirth?.pass?.lampScale,lights:rebirth?.pass?.lights,scenery:scene?.scenery,field:scene?.scenery?.field,skip:!!(scene?.tavernV3||still)});
      scene?.scenery?.prepareFragments?.(renderer,camera,world);
      if(scene?.prepareEffects?.(battle)===false)return false;
      // Three's linear fog uses eye-space depth. Preserve the authored range
      // relative to the tactical focus when the player pulls the camera back.
      world.fog.near=fogNear+fogOffset;
      world.fog.far=fogFar+fogOffset;
      const reduced=scene?.environmentReduced?.matches??scene?.reducedMotion?.matches;
      sky.render(time,reduced||document.hidden,!!scene?.spiritViewing);
      particles?.render(camera,weather,time,battle?.wind,reduced,scene?.mapRest);
      checkPose=(split||!!artLamp)&&time===previousTime;
      previousTime=time;
      split=false;
      if(tiles){
        const engine=scene?.renderedEngine;
        const foot=engine?.active&&engine.actorWorld(engine.active);
        if(tiles.align(direction,foot)){
          projectionRevision++;
          shadow.needsUpdate=true;
        }
        split=sun.castShadow&&props.userData.shadowRevision!==undefined&&!artLamp;
        if(!split)shadow.needsUpdate=true;
      }else if(canonical&&!still&&sun.castShadow){
        const extent=focusDepth(camera);
        if(shadowExtent!==extent||!nearFocus.equals(sun.target.position)){
          shadowExtent=extent;
          sun.target.position.copy(nearFocus);
          projectDepth(extent);
        }
        if(scene?.tavernV3&&!film){
          bakedProjection=undefined;
          // After a stall the pose advances by one bounded step. Refreshing
          // depth on real time here would rebake an almost identical scene.
          if(time<lastRestDepth||time-lastRestDepth>=.215){shadow.needsUpdate=true;lastRestDepth=time;}
        }else{
          split=props.userData.shadowRevision!==undefined&&!artLamp;
          if(!split)shadow.needsUpdate=true;
        }
      }
      if(canonical&&still&&sun.castShadow)split=props.userData.shadowRevision!==undefined;

      // A cut: the shadow is drawn anew, and with it every figure as fine as
      // the new picture needs from its first frame (actor-lods.mjs).
      picture.camera=camera;
      if(cutFrom.distanceToSquared(camera.position)>1||Math.abs(cutFov-camera.fov)>4)shadow.needsUpdate=true;
      cutFrom.copy(camera.position);cutFov=camera.fov;
      const drawScene=()=>caveLamps.render(()=>renderer.render(world,camera));
      // The film pass adds distance itself, from depth.
      if(film){world.fog.near=1e6;world.fog.far=2e6;}
      const drawWorld=film?()=>film.render(drawScene,camera,{sun,windSpeed:battle?.wind,time:reduced?0:time+(scene?.airTime??0),clock:time+(scene?.airTime??0),spirit:!!scene?.spiritViewing,lamps:caveLamps.burning,above:battle&&!scene?.mapRest&&!scene?.artilleryPose&&!scene?.cutscene?.mediumPose?focus:null}):drawScene;
      if(casting)renderer.info.reset();
      if(warmWhile)return Promise.resolve().then(async()=>{
        if(!warmWhile())return;
        const linking=compileView(renderer,world,camera,scene?.warmProps,scene?.warmTextures?.());
        do await drained(renderer);while(warmWhile()&&linking?.());
        if(warmWhile())await drawInParts(renderer,world,()=>{shadow.needsUpdate=true;drawWorld();},warmWhile);
      });
      if(scene?.spiritViewing){
        naturalSun.copy(sun.color);naturalSky.copy(hemisphere.color);naturalFog.copy(world.fog.color);naturalGround.copy(hemisphere.groundColor);
        const key=sun.intensity,fill=hemisphere.intensity;
        sun.color.lerp(spiritLight,.60);hemisphere.color.lerp(spiritLight,.52);
        hemisphere.groundColor.lerp(spiritGround,.64);world.fog.color.lerp(spiritFog,.64);
        sun.intensity=key*.69;hemisphere.intensity=fill*.89;
        try{localEnvironmentLighting(environmentZones,focus,sun,hemisphere,drawWorld);}
        finally{sun.color.copy(naturalSun);hemisphere.color.copy(naturalSky);world.fog.color.copy(naturalFog);
          hemisphere.groundColor.copy(naturalGround);sun.intensity=key;hemisphere.intensity=fill;}
      }else localEnvironmentLighting(environmentZones,focus,sun,hemisphere,drawWorld);
    },

    get rain(){return weather.particle==='rain'?weather.strength:0;},
    releaseParticles(){particles?.dispose();},
    release(){
      if(tiles)sunTiles.x=0;
      if(casting)shadowMap.render=drawShadow;
      film?.release();
      lastSky=undefined;
      if(picture.camera===camera)picture.camera=null;
      particles?.dispose();backdrop?.dispose();shadow.dispose();caveLamps.dispose();
      world.remove(hemisphere,sun,sun.target);
    },
    stats(){
      const {calls,triangles}=renderer.info.render;
      return {calls:calls-shadowCalls,triangles:triangles-shadowTriangles,
        totalCalls:calls,totalTriangles:triangles,shadowCalls,shadowTriangles,
        pointBakes,pointUpdates,pointCalls,pointTriangles,
        shadowSize:sun.castShadow?depthSize:0,shadowBakes,staticBakes,lastShadowCalls,lastShadowTriangles,shadowSubmitMs,shadowBoundsRejects,
        practicals:caveLamps.stats(),artPass:pass,lookMinutes:minutes,lookProfile:profile,weather:weather.id,
        rain:weather.particle==='rain'?weather.strength:0,environmentParticles:particles?.count??0,...(film&&{film:film.stats()}),...(artLamp&&{artLamp:artLamp.stats()})};
    },
  };
}
