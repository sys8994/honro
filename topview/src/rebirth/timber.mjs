// Bridges and field fences keep their collision-true boards and poles; the
// weathered scan simply follows each member's own fibre direction.
export function timberMaterial(material,source){
  Object.assign(material,{map:source.map,normalMap:source.normalMap,roughnessMap:source.roughnessMap,roughness:1,metalness:0});
  for(const map of [source.map,source.normalMap,source.roughnessMap])if(map)map.anisotropy=8;
  material.color.setRGB(1,1,1);
  material.name='REBIRTH timber';material.userData.rbSolid=true;
  material.customProgramCacheKey=()=>'rebirth-timber';
  material.onBeforeCompile=shader=>{
    shader.vertexShader=`attribute vec3 fibre;varying vec3 vRbFibre,vRbAt,vRbFace;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRbFibre=fibre;vRbAt=position;vRbFace=normal;');
    shader.fragmentShader=`varying vec3 vRbFibre,vRbAt,vRbFace;\nvec2 rbGrain;vec3 rbAlong,rbAcross;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>',`
        rbAlong=normalize(vRbFibre);
        vec3 rbFace=normalize(vRbFace);
        bool rbEnd=abs(dot(rbFace,rbAlong))>.8;
        if(rbEnd)rbAlong=normalize(abs(rbFace.y)>.9?vec3(1.,0.,.2):vec3(.1,1.,0.));
        rbAlong=normalize(rbAlong-rbFace*dot(rbAlong,rbFace));
        rbAcross=cross(rbFace,rbAlong);
        rbGrain=vec2(dot(vRbAt,rbAcross)*.62+dot(vRbFibre,vec3(3.1,1.7,2.3)),dot(vRbAt,rbAlong)*.46);
        vec3 rbWood=texture2D(map,rbGrain).rgb;
        float rbWet=smoothstep(.2,1.,rbFace.y);
        float rbTone=dot(vColor,vec3(.30,.55,.15));
        diffuseColor.rgb*=rbWood*(.62+3.2*rbTone)*mix(vec3(.86,.88,.90),vec3(1.),1.-rbWet)*(rbEnd?.8:1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.80,.46),.55*rbWet*smoothstep(.45,.75,texture2D(map,rbGrain.yx*.23+.3).g));`)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.72,.98,texture2D(roughnessMap,rbGrain).g);')
      .replace('#include <normal_fragment_maps>',`
        vec3 rbBump=texture2D(normalMap,rbGrain).xyz*2.-1.;
        normal=normalize(normal+(viewMatrix*vec4((rbAcross*rbBump.x+rbAlong*rbBump.y)*1.15,0.)).xyz);`)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>`);
  };
  material.needsUpdate=true;
  return material;
}
export const timberMaps=source=>source?.map&&source.normalMap&&source.roughnessMap?source:null;
