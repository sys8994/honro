import {THREE} from '../../characters/world-api.mjs';
import {detailLevel} from '../graphics-settings.mjs';

// Keep the engine's packed depth, bias, frustum and cave beam. Only change
// the receiver kernel on layered ground and leaves, never the caster list.
export function filterEnvironmentShadow(shader){
  const source=THREE.ShaderChunk.shadowmap_pars_fragment;
  const start=source.indexOf('shadow = (',source.indexOf('float getShadow('));
  const end=source.indexOf('#elif',start);
  if(start<0||end<0||!source.slice(start,end).includes('1.0 / 17.0'))return;
  const kernel=`
    if(rbDetail==0){
      ${source.slice(start,end)}
    }else{
      vec2 uv=shadowCoord.xy;
      float z=shadowCoord.z;
      vec2 d=vec2(dx1,dy1)*(rbDetail==1?.83:.66);
      shadow=texture2DCompare(shadowMap,uv,z)
            +texture2DCompare(shadowMap,uv+d,z)+texture2DCompare(shadowMap,uv-d,z)
            +texture2DCompare(shadowMap,uv+vec2(d.x,-d.y),z)+texture2DCompare(shadowMap,uv+vec2(-d.x,d.y),z);
      if(rbDetail==1){
        shadow+=texture2DCompare(shadowMap,uv+vec2(d.x,0.),z)+texture2DCompare(shadowMap,uv-vec2(d.x,0.),z)
               +texture2DCompare(shadowMap,uv+vec2(0.,d.y),z)+texture2DCompare(shadowMap,uv-vec2(0.,d.y),z);
        shadow*=1./9.;
      }else shadow*=.2;
    }
  `;
  shader.uniforms.rbDetail=detailLevel;
  // Very rough surfaces see an almost diffuse environment. Share the
  // irradiance lookup, retaining the actual BRDF and sharp wet reflections.
  const lighting=THREE.ShaderChunk.lights_fragment_maps.replace('radiance += getIBLRadiance',
    'if(rbDetail>0 && material.roughness>.65)radiance+=iblIrradiance*RECIPROCAL_PI;else radiance += getIBLRadiance');
  shader.fragmentShader='uniform int rbDetail;\n'+shader.fragmentShader
    .replace('#include <lights_fragment_maps>',lighting)
    .replace('#include <shadowmap_pars_fragment>',source.slice(0,start)+kernel+source.slice(end));
}
