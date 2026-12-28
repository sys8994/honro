// Bridges and field fences keep their collision-true boards and poles; the
// weathered scan simply follows each member's own fibre direction. Field stones
// and stone bridges share the mesh; what has no fibre wears the rock scan.
export function timberMaterial(material,source,rock=source){
  Object.assign(material,{map:source.map,normalMap:source.normalMap,roughnessMap:source.roughnessMap,roughness:1,metalness:0});
  for(const map of [source.map,source.normalMap,source.roughnessMap,rock.map,rock.normalMap])if(map)map.anisotropy=8;
  material.color.setRGB(1,1,1);
  material.name='REBIRTH timber';material.userData.rbSolid=true;
  material.customProgramCacheKey=()=>'rebirth-timber';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{rbStoneMap:{value:rock.map},rbStoneNormal:{value:rock.normalMap}});
    shader.vertexShader=`attribute vec3 fibre;varying vec3 vRbFibre,vRbAt,vRbFace;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRbFibre=fibre;vRbAt=position;vRbFace=normal;');
    shader.fragmentShader=`varying vec3 vRbFibre,vRbAt,vRbFace;\nuniform sampler2D rbStoneMap,rbStoneNormal;vec2 rbGrain,rbStoneAt;vec3 rbAlong,rbAcross;bool rbStone;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>',`
        rbStone=dot(vRbFibre,vRbFibre)<.2;
        rbAlong=rbStone?vec3(0.,0.,1.):normalize(vRbFibre);
        vec3 rbFace=normalize(vRbFace);
        bool rbEnd=abs(dot(rbFace,rbAlong))>.8;
        if(rbEnd)rbAlong=normalize(abs(rbFace.y)>.9?vec3(1.,0.,.2):vec3(.1,1.,0.));
        rbAlong=normalize(rbAlong-rbFace*dot(rbAlong,rbFace));
        rbAcross=cross(rbFace,rbAlong);
        rbGrain=vec2(dot(vRbAt,rbAcross)*.62+dot(vRbFibre,vec3(3.1,1.7,2.3)),dot(vRbAt,rbAlong)*.46);
        if(rbStone){
          // Laid on by the way each face looks; every stone takes its own piece of the scan.
          rbAcross=abs(rbFace.y)>.6||abs(rbFace.z)>abs(rbFace.x)?vec3(1.,0.,0.):vec3(0.,0.,1.);
          rbAlong=abs(rbFace.y)>.6?vec3(0.,0.,1.):vec3(0.,1.,0.);
          rbStoneAt=vec2(dot(vRbAt,rbAcross),dot(vRbAt,rbAlong))*.72+dot(vColor,vec3(97.,53.,29.))*vec2(.37,.61);
        }
        vec3 rbWood=texture2D(map,rbGrain).rgb;
        float rbWet=smoothstep(.2,1.,rbFace.y);
        float rbTone=dot(vColor,vec3(.30,.55,.15));
        diffuseColor.rgb*=rbWood*(.62+3.2*rbTone)*mix(vec3(.86,.88,.90),vec3(1.),1.-rbWet)*(rbEnd?.8:1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.80,.46),.55*rbWet*smoothstep(.45,.75,texture2D(map,rbGrain.yx*.23+.3).g));`)
      .replace('#include <color_fragment>',`if(rbStone){
          float tone=dot(vColor,vec3(.30,.55,.15))/.235;
          vec3 body=texture2D(rbStoneMap,rbStoneAt).rgb*mix(.8,1.2,texture2D(rbStoneMap,rbStoneAt*.23+.4).g/.25*.5)*clamp(tone,.55,1.5);
          float lichen=texture2D(rbStoneMap,rbStoneAt*.31+.7).g;
          body=mix(body,vec3(.060,.075,.028),(.10+.45*rbWet)*smoothstep(.10,.30,lichen));
          diffuseColor.rgb=body;}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.72,.98,texture2D(roughnessMap,rbGrain).g);')
      .replace('#include <normal_fragment_maps>',`
        vec3 rbBump=(rbStone?texture2D(rbStoneNormal,rbStoneAt):texture2D(normalMap,rbGrain)).xyz*2.-1.;
        normal=normalize(normal+(viewMatrix*vec4((rbAcross*rbBump.x+rbAlong*rbBump.y)*1.15,0.)).xyz);`)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>`);
  };
  material.needsUpdate=true;
  return material;
}
export const timberMaps=source=>source?.map&&source.normalMap&&source.roughnessMap?source:null;
