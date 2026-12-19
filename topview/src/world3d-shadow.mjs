// Physical participation belongs to mesh creation, not a light, asset ID or
// current camera. Call with the original optical material before visual fades.
export const propShadowLayer=7;
export const dynamicShadowLayer=8;

export function shadowParticipation(material,role='surface'){
  if(role==='none')return {cast:false,receive:false};
  if(role==='receiver')return {cast:false,receive:true};
  const materials=Array.isArray(material)?material:[material];
  const solid=materials.some(m=>m&&m.visible!==false&&
    !m.isShaderMaterial&&
    (m.alphaTest>0||(!(m.transmission>0)&&!(m.transparent&&
      (m.opacity<1||!m.depthWrite||m.map||m.alphaMap)))));
  const lit=materials.some(m=>m&&m.visible!==false&&!m.isShaderMaterial&&!m.isMeshBasicMaterial);
  return {cast:solid&&role!=='color',receive:lit&&role!=='proxy'};
}

export function applyShadowPolicy(mesh,role='surface',material=mesh.material){
  const {cast,receive}=shadowParticipation(material,role);
  mesh.castShadow=cast;
  mesh.receiveShadow=receive;
  if(role==='proxy')mesh.layers.set(propShadowLayer);
  return mesh;
}

// The group owns the depth-affecting revision. Producers signal at their
// existing mutation/upload boundaries; color-only changes do not invalidate.
export function invalidateStaticShadows(group){
  group.userData.shadowRevision=(group.userData.shadowRevision??0)+1;
}
