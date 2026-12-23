import {THREE} from '../../characters/world-api.mjs';
import {waterNoiseGlsl} from '../world3d-water-noise.mjs';
import {wind} from './foliage.mjs';

// Mountain stream over the compiled water surface: its depth, shoreline,
// current and impact fields drive ripples, clarity and foam. The stream runs
// in a cut: low reflections meet dark banks, only steep ones find the sky.
// `falls` (PASS.falls) names the drop that m1/falls.mjs draws itself.
export function waterMaterial(falls=null){
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2,metalness:0,transparent:true,depthWrite:false});
  material.name='REBIRTH water';
  material.customProgramCacheKey=()=>'rebirth-water-m1';
  const uniforms={rbFall:{value:new THREE.Vector4(...falls?[falls.lip[0],falls.lip[1],falls.foot[0],falls.foot[1]]:[1e4,1e4,1e4,1e4])}};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind,uniforms);
    shader.vertexShader=`attribute vec4 terrainField;attribute vec2 waterCurrent,waterVelocity;attribute float waterShore,waterImpact;
      varying vec4 vRbFlow;varying vec4 vRbWater;varying vec3 vRbAt;\n`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vRbFlow=vec4(waterVelocity,waterCurrent);vRbWater=vec4(max(terrainField.w,0.),waterShore,waterImpact,0.);vRbAt=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader=`uniform vec4 rbWind,rbFall;varying vec4 vRbFlow;varying vec4 vRbWater;varying vec3 vRbAt;
      ${waterNoiseGlsl}
      float rbWave(vec2 p){return waterNoise(p)*.66+waterNoise(p*2.7+7.7)*.34;}
      // Height of a patch that travels with the current; two phases hide its reset.
      float rbRipple(vec2 at,vec2 velocity,float t){
        const float span=1.6;
        float a=fract(t/span),b=fract(a+.5),w=1.-abs(a*2.-1.);
        return mix(rbWave((at-velocity*b*span)*3.1+5.3),rbWave((at-velocity*a*span)*3.1),w);
      }
      // Foam is drawn out along the current: the same froth smeared downstream.
      float rbLace(vec2 at,vec2 velocity,vec2 along,float t){
        const float span=2.1;
        float a=fract(t/span),b=fract(a+.5),w=1.-abs(a*2.-1.),s=0.;
        for(int i=0;i<4;i++){
          vec2 p=at+along*(float(i)-1.5)*.15;
          s+=mix(waterNoise((p-velocity*b*span)*6.7+3.1),waterNoise((p-velocity*a*span)*6.7),w);
        }
        return s*.25;
      }\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float rbT=rbWind.z,rbDepth=vRbWater.x,rbShore=clamp(vRbWater.y,0.,1.),rbSpeed=length(vRbFlow.xy),rbRough=clamp(vRbFlow.w,0.,1.),rbHit=clamp(vRbWater.z,0.,1.);
        vec3 rbFace=normalize(cross(dFdx(vRbAt),dFdy(vRbAt)));
        float rbSteep=1.-smoothstep(.52,.86,abs(rbFace.y));
        vec2 rbLine=rbFall.zw-rbFall.xy,rbFrom=vRbAt.xz-rbFall.xy;
        float rbAlong=dot(rbFrom,rbLine)/max(dot(rbLine,rbLine),1e-3),rbOff=length(rbFrom-rbLine*clamp(rbAlong,0.,1.));
        // The great fall has its own sheets; here only its wet rock remains.
        float rbOwn=(1.-smoothstep(2.6,3.4,rbOff))*smoothstep(-.22,-.02,rbAlong)*(1.-smoothstep(.96,1.04,rbAlong));
        float rbPlunge=exp(-dot(vRbAt.xz-rbFall.zw,vRbAt.xz-rbFall.zw)*.34)*(1.-rbOwn);
        rbHit=max(rbHit*.55,rbPlunge);
        vec2 rbCalm=vec2(.045*sin(rbT*.21)+.05,.04),rbMove=vRbFlow.xy+rbCalm+normalize(rbFrom-rbLine+1e-3)*rbPlunge*.8;
        float e=.045,rbSwell=.10+.30*smoothstep(0.,1.4,rbSpeed)+.30*rbRough+.55*rbHit;
        float h0=rbRipple(vRbAt.xz,rbMove,rbT),hx=rbRipple(vRbAt.xz+vec2(e,0.),rbMove,rbT),hz=rbRipple(vRbAt.xz+vec2(0.,e),rbMove,rbT);
        vec2 rbTilt=vec2(h0-hx,h0-hz)/e*rbSwell*.30;
        rbTilt/=1.+length(vRbAt-cameraPosition)*.035;
        float lace=rbLace(vRbAt.xz,rbMove,normalize(rbMove)*(.4+min(rbSpeed,1.4)),rbT);
        float rim=(1.-smoothstep(.0,.16,rbShore))*(.30+.70*smoothstep(.0,.5,rbSpeed));
        float froth=clamp(rbRough*.55+rbHit*1.15+rim*.45+smoothstep(.8,2.2,rbSpeed)*.35+rbSteep*.45,0.,1.);
        float rbFoam=smoothstep(.70-.24*froth,.86-.16*froth,lace*.72+h0*.34)*smoothstep(.02,.30,froth);
        // A step in the bed: the film breaks into falling threads.
        if(rbSteep>.01){
          vec2 across=normalize(vec2(-rbFace.z,rbFace.x)+1e-4);
          float u=dot(vRbAt.xz,across),fall=vRbAt.y*1.35+rbT*2.6;
          float threads=waterNoise(vec2(u*6.3,fall*.55))*.55+waterNoise(vec2(u*19.,fall*1.5))*.45;
          rbFoam=mix(rbFoam,smoothstep(.46,.74,threads)*.85,rbSteep);
        }
        // Clear over the stones, tea-dark in the pools.
        vec3 body=mix(vec3(.024,.032,.026),vec3(.005,.011,.012),smoothstep(.05,.75,rbDepth));
        float clear=1.-exp(-rbDepth*4.2);
        diffuseColor.rgb=mix(body,vec3(.30,.335,.34),rbFoam);
        float rbEdge=smoothstep(0.,.10,rbShore+rbDepth*.6)*(1.-rbOwn);
        diffuseColor.a=max(mix(.34,.95,clear)*(1.-.62*rbSteep),rbFoam*.86)*rbEdge;`)
      .replace('#include <normal_fragment_maps>',`
        {vec3 up=normalize((viewMatrix*vec4(rbTilt.x,1.,rbTilt.y,0.)).xyz);normal=normalize(mix(normal,up,.92-.5*rbSteep));}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.17+.10*rbSwell,.85,max(rbFoam,rbSteep*.6));')
      .replace('#include <aomap_fragment>',`
        {
          vec3 away=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          reflectedLight.indirectSpecular*=mix(.10,1.,smoothstep(.30,.96,away.y));
          // The moon lies on moving water as threads, not as a plate.
          float peak=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));
          reflectedLight.directSpecular*=smoothstep(.40,.66,h0*.6+lace*.5)/(1.+peak*1.1);
        }`)
      .replace('#include <opaque_fragment>',`
        {float facing=1.-saturate(dot(normal,normalize(vViewPosition)));diffuseColor.a=max(diffuseColor.a,(.04+.80*pow(facing,4.5))*rbEdge*(1.-rbSteep));}
        #include <opaque_fragment>`);
  };
  return material;
}
