// Material-only treatment for the verified F03 user R3 geometry. No mesh edits.
export const SOFT_TONE_HASH='2ed729223514a6b33db31023d0a86aad9ad361f98efbffb0d08d188594f609f0';
export function softenSodanSkin(input){
  const bytes=input instanceof ArrayBuffer?new Uint8Array(input):new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=v.getUint32(12,true);
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(8,true)!==bytes.length||v.getUint32(16,true)!==0x4e4f534a||v.getUint32(24+n,true)!==0x004e4942)throw Error('Invalid F03 skin GLB');
  const document=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+n))),bin=bytes.subarray(28+n);
  const face=document.materials[document.meshes[4].primitives[2].material],nape=document.materials[document.meshes[4].primitives[3].material],skin=document.materials[document.meshes[4].primitives[1].material];
  if(face.name!=='Sodan_F03_R6_SkinInk'||nape.name!=='F03_NapeSkin_Match'||skin.name!=='Sodan_F03_Matched_ExposedSkin'||!face.pbrMetallicRoughness.baseColorTexture||!face.normalTexture)throw Error('Invalid F03 skin material contract');
  const diffuse=[.82,.89,.94,1],fill=[.38,.43,.47],skinLinear=[.51491767,.29613832,.20863689];
  for(const m of [face,nape,skin]){
    m.pbrMetallicRoughness.baseColorFactor=[...diffuse];
    m.pbrMetallicRoughness.metallicFactor=0;
    m.extensions={...m.extensions,KHR_materials_specular:{specularFactor:.35}};
    if(m===face){
      // Reuse the albedo texture for low-contrast fill so eyes, brows and lips retain their pigment.
      m.emissiveTexture={...m.pbrMetallicRoughness.baseColorTexture};m.emissiveFactor=[...fill];m.normalTexture.scale=.25;
    }else{
      // These two materials have the same constant linear vertex colour as the face boundary.
      m.emissiveFactor=skinLinear.map((c,i)=>c*fill[i]);m.pbrMetallicRoughness.roughnessFactor=217/255;
    }
  }
  const js=new TextEncoder().encode(JSON.stringify(document)),l=(js.length+3)&~3;
  const out=new Uint8Array(28+l+bin.length),h=new DataView(out.buffer);
  h.setUint32(0,0x46546c67,true);h.setUint32(4,2,true);h.setUint32(8,out.length,true);h.setUint32(12,l,true);h.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+l);out.set(js,20);h.setUint32(20+l,bin.length,true);h.setUint32(24+l,0x004e4942,true);out.set(bin,28+l);return out;
}
