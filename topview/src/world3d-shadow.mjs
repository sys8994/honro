import {THREE} from '../characters/world-api.mjs';

// Physical participation belongs to mesh creation, not a light, asset ID or
// current camera. Call with the original optical material before visual fades.
export const propShadowLayer=7;
export const dynamicShadowLayer=8;

// A blended/transmissive surface cannot be represented by the binary depth
// map. Cutout coverage, unlike a cosmetic fade, belongs to optical geometry.
function opticalCaster(m,geometry){
  return !!m&&m.visible!==false&&!m.isShaderMaterial&&!(m.transmission>0)&&
    !(m.transparent&&m.opacity<=0)&&
    (m.alphaTest>0||m.alphaToCoverage||!m.transparent||
      (m.opacity>=1&&m.depthWrite&&!m.map&&!m.alphaMap&&
        (!m.vertexColors||geometry&&geometry.attributes.color?.itemSize!==4)));
}

const groupPolicies=new WeakMap();
export function shadowParticipation(material,role='surface',geometry){
  if(role==='none')return {cast:false,receive:false};
  if(role==='receiver')return {cast:false,receive:true};
  const materials=Array.isArray(material)?material:[material];
  const solid=materials.some(m=>opticalCaster(m,geometry));
  const lit=materials.some(m=>m&&m.visible!==false&&!m.isShaderMaterial&&!m.isMeshBasicMaterial);
  return {cast:solid&&role!=='color',receive:lit&&role!=='proxy'};
}

export function applyShadowPolicy(mesh,role='surface',material=mesh.material){
  const {cast,receive}=shadowParticipation(material,role,mesh.geometry);
  mesh.castShadow=cast;
  mesh.receiveShadow=receive;
  // Three's castShadow is mesh-wide, but its depth draw is per material group.
  // Skip only non-optical groups (negative count means no draw in r179).
  // Restore the shared geometry immediately; never clone or mutate color data.
  const previous=groupPolicies.get(mesh);
  if(previous){
    mesh.onBeforeShadow=previous.before;mesh.onAfterShadow=previous.after;
    groupPolicies.delete(mesh);
  }
  if(cast&&Array.isArray(material)){
    const mask=material.map(m=>opticalCaster(m,mesh.geometry));
    if(mask.some(value=>!value)){
      const before=mesh.onBeforeShadow,after=mesh.onAfterShadow;
      let count;
      mesh.onBeforeShadow=function(...args){
        before.apply(this,args);
        const group=args[6];
        if(group&&!mask[group.materialIndex]){count=group.count;group.count=-1;}
      };
      mesh.onAfterShadow=function(...args){
        const group=args[6];
        if(group&&count!==undefined){group.count=count;count=undefined;}
        after.apply(this,args);
      };
      groupPolicies.set(mesh,{before,after});
    }
  }
  if(role==='proxy')mesh.layers.set(propShadowLayer);
  return mesh;
}

// The group owns the depth-affecting revision. Producers signal at their
// existing mutation/upload boundaries; color-only changes do not invalidate.
export function invalidateStaticShadows(group){
  group.userData.shadowRevision=(group.userData.shadowRevision??0)+1;
}
// Three r179 already visits these casters and checks their bounding sphere.
// Reject false positives using the authored conservative box in the same
// light-space traversal. Color-camera visibility never affects the test.
export function refineShadowFrustum(shadow){
  if(THREE.REVISION!=='179')return ()=>0;
  const frustum=shadow.getFrustum(),intersects=frustum.intersectsObject;
  const box=new THREE.Box3();
  let rejected=0;
  frustum.intersectsObject=function(mesh){
    if(!intersects.call(this,mesh))return false;
    if(!mesh.shadowCullBox||this.intersectsBox(box.copy(mesh.shadowCullBox).applyMatrix4(mesh.matrixWorld)))return true;
    rejected++;
    return false;
  };
  return ()=>{
    const count=rejected;
    rejected=0;
    return count;
  };
}
