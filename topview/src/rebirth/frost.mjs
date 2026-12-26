// What lies on a cold morning: snow or rime on every face that looks up.
// x how much of it there is (0 none, 1 a full coat), yzw its colour. A chapter
// names it as `traits.frost`; without one the uniform stays at nothing.
import {THREE} from '../../characters/world-api.mjs';
export const frost={rbFrost:{value:new THREE.Vector4(0,1,1,1)}};
export const setFrost=row=>frost.rbFrost.value.set(...(row??[0,1,1,1]));
export function addFrost(material){
  const {onBeforeCompile}=material,previous=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>previous+'|frost';
  material.onBeforeCompile=function(shader,renderer){
    onBeforeCompile?.call(this,shader,renderer);Object.assign(shader.uniforms,frost);
    shader.fragmentShader='uniform vec4 rbFrost;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(rbFrost.x>0.){float up=inverseTransformDirection(normal,viewMatrix).y,grain=dot(diffuseColor.rgb,vec3(1.4));
        diffuseColor.rgb=mix(diffuseColor.rgb,rbFrost.yzw,smoothstep(.62-.25*rbFrost.x,.95,up+(grain-.3)*.22)*min(1.,rbFrost.x*1.25)*.86);}`);
  };
  return material;
}
