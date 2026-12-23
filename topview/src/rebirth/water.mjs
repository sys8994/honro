import {THREE} from '../../characters/world-api.mjs';
import {waterNoiseGlsl} from '../world3d-water-noise.mjs';
import {wind} from './foliage.mjs';

// Mountain stream over the compiled water surface: its depth, shoreline,
// current and impact fields drive ripples, clarity and foam. The evening sky
// arrives through the environment map, the moon through the real light.
export function waterMaterial(cascade=false){
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.09,metalness:0,transparent:true,depthWrite:false});
  material.name='REBIRTH water';
  material.customProgramCacheKey=()=>cascade?'rebirth-water-cascade':'rebirth-water';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind);
    shader.vertexShader=`attribute vec4 terrainField;attribute vec2 waterCurrent,waterVelocity;attribute float waterShore,waterImpact;
      varying vec4 vRbFlow;varying vec4 vRbWater;varying vec3 vRbAt;\n`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vRbFlow=vec4(waterVelocity,waterCurrent);vRbWater=vec4(max(terrainField.w,0.),waterShore,waterImpact,0.);vRbAt=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader=`uniform vec4 rbWind;varying vec4 vRbFlow;varying vec4 vRbWater;varying vec3 vRbAt;
      ${waterNoiseGlsl}
      float rbWave(vec2 p){return waterNoise(p)*.56+waterNoise(p*2.13+7.7)*.29+waterNoise(p*4.7-3.1)*.15;}
      // Height of a patch that travels with the current; two phases hide its reset.
      float rbRipple(vec2 at,vec2 velocity,float t){
        const float span=1.6;
        float a=fract(t/span),b=fract(a+.5),w=1.-abs(a*2.-1.);
        return mix(rbWave((at-velocity*b*span)*3.1+5.3),rbWave((at-velocity*a*span)*3.1),w);
      }\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float rbT=rbWind.z,rbDepth=vRbWater.x,rbShore=clamp(vRbWater.y,0.,1.),rbSpeed=length(vRbFlow.xy),rbRough=clamp(vRbFlow.w,0.,1.),rbHit=clamp(vRbWater.z,0.,1.);
        vec2 rbCalm=vec2(.045*sin(rbT*.21)+.05,.04),rbMove=vRbFlow.xy+rbCalm;
        float e=.045,rbSwell=.10+.34*smoothstep(0.,1.4,rbSpeed)+.38*rbRough+.42*rbHit;
        float h0=rbRipple(vRbAt.xz,rbMove,rbT),hx=rbRipple(vRbAt.xz+vec2(e,0.),rbMove,rbT),hz=rbRipple(vRbAt.xz+vec2(0.,e),rbMove,rbT);
        vec2 rbTilt=vec2(h0-hx,h0-hz)/e*rbSwell*.30;
        rbTilt/=1.+length(vRbAt-cameraPosition)*.035;
        float lace=rbRipple(vRbAt.xz*2.6+11.,rbMove*2.6,rbT),veins=rbRipple(vRbAt.xz*vec2(5.1,4.7)-3.,rbMove*5.,rbT);
        float rim=(1.-smoothstep(.0,.16,rbShore))*(.45+.55*smoothstep(.0,.5,rbSpeed));
        float rbFoam=smoothstep(.58,.80,lace*.62+veins*.38+rbRough*.40+rbHit*.42+rim*.16)*clamp(rbRough*1.15+rbHit*1.2+rim*.75+smoothstep(1.,2.4,rbSpeed)*.4,0.,1.);
        // Clear over the stones, tea-dark in the pools.
        vec3 body=mix(vec3(.030,.040,.030),vec3(.006,.013,.014),smoothstep(.05,.75,rbDepth));
        // At the base of a cascade both impact and speed can saturate.
        // Break the white sheet with the same advected eddies as the spray.
        ${cascade?`
        rbFoam*=mix(.035,1.,smoothstep(.41,.65,lace*.64+veins*.36));
        body=mix(vec3(.024,.064,.061),vec3(.005,.027,.031),smoothstep(.05,.75,rbDepth));`:''}
        float clear=1.-exp(-rbDepth*4.2);
        diffuseColor.rgb=mix(body,vec3(.62,.67,.66),rbFoam);
        diffuseColor.a=max(mix(.34,.94,clear)*smoothstep(0.,.10,rbShore+rbDepth*.6),rbFoam*.9);`)
      .replace('#include <normal_fragment_maps>',`
        {vec3 up=normalize((viewMatrix*vec4(rbTilt.x,1.,rbTilt.y,0.)).xyz);normal=normalize(mix(normal,up,.92));}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.07+.05*rbSwell,.75,rbFoam);')
      .replace('#include <opaque_fragment>',`
        {float facing=1.-saturate(dot(normal,normalize(vViewPosition)));diffuseColor.a=max(diffuseColor.a,(.04+.96*pow(facing,4.5))*smoothstep(0.,.08,rbShore+rbDepth*.5));}
        #include <opaque_fragment>`);
  };
  return material;
}
