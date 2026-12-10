import {THREE} from '../characters/world-api.mjs';
import {ENVIRONMENT_ZONES,ZONE_LIMIT,localCaveWeight} from './cte/environment-zones.mjs';
// One small, fixed-size world-space region loop; no extra render passes or
// artificial floors. Integrate low-cost local height fog along visible rays.
export function installEnvironmentZones(material){
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey;
  const lo=Array.from({length:ZONE_LIMIT},()=>new THREE.Vector4(0,0,0,0));
  const hi=Array.from({length:ZONE_LIMIT},()=>new THREE.Vector4(0,0,0,0));
  const count={value:0};
  material.onBeforeCompile=function(shader,renderer){
    previous?.call(this,shader,renderer);
    shader.uniforms.honroZoneLo={value:lo};shader.uniforms.honroZoneHi={value:hi};shader.uniforms.honroZoneCount=count;
    shader.vertexShader='varying vec3 vHonroZoneWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvHonroZoneWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`varying vec3 vHonroZoneWorld;
      uniform vec4 honroZoneLo[${ZONE_LIMIT}],honroZoneHi[${ZONE_LIMIT}];
      uniform int honroZoneCount;
      float honroAbyssDensity(vec3 p, vec3 lo, vec3 hi){
        float d=clamp((hi.y-p.y)/max(.01,hi.y-lo.y),0.,1.);
        vec2 edge=min(p.xz-lo.xz,hi.xz-p.xz);
        return smoothstep(0.,.6,min(edge.x,edge.y))*smoothstep(.02,.92,d);
      }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float caveZone=0.,mountainZone=0.,abyssAmount=0.; vec3 abyssTint=vec3(.01,.012,.016);
      vec3 ray=vHonroZoneWorld-cameraPosition;
      vec3 invRay=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))/max(abs(ray),vec3(.00001));
      float rayLength=length(ray);
      for(int i=0;i<${ZONE_LIMIT};i++){
        if(i>=honroZoneCount)break;
        vec4 l=honroZoneLo[i],h=honroZoneHi[i];
        vec3 p=vHonroZoneWorld;
        float w=1.-smoothstep(0.,3.,length(max(max(l.xyz-p,p-h.xyz),vec3(0.))));
        if(l.w<1.5)caveZone=max(caveZone,w);
        else if(l.w<2.5)mountainZone=max(mountainZone,w);
        else{
          caveZone=max(caveZone,w);
          // Clip the camera-to-fragment segment to the actual region AABB.
          vec3 ta=(l.xyz-cameraPosition)*invRay,tb=(h.xyz-cameraPosition)*invRay;
          vec3 nearT=min(ta,tb),farT=max(ta,tb);
          float enter=max(0.,max(nearT.x,max(nearT.y,nearT.z)));
          float leave=min(1.,min(farT.x,min(farT.y,farT.z)));
          float span=max(0.,leave-enter);
          float a=0.;
          if(span>0.){
            // Three interior samples approximate height-dependent extinction.
            float density=honroAbyssDensity(cameraPosition+ray*(enter+span/6.),l.xyz,h.xyz)
              +honroAbyssDensity(cameraPosition+ray*(enter+span*.5),l.xyz,h.xyz)
              +honroAbyssDensity(cameraPosition+ray*(leave-span/6.),l.xyz,h.xyz);
            float extinction=l.w<3.5?.55:l.w<4.5?.43:.48;
            a=1.-exp(-extinction*span*rayLength*density/3.);
          }
          if(a>abyssAmount){
            abyssAmount=a;
            abyssTint=l.w<3.5?vec3(.006,.008,.012):l.w<4.5?vec3(.035,.064,.090):vec3(.065,.014,.023);
          }
        }
      }
      outgoingLight*=mix(vec3(1.),vec3(.52,.63,.77),caveZone*(1.-mountainZone)*.68);
      outgoingLight=mix(outgoingLight,abyssTint,abyssAmount);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>key.call(material)+'-honro-local-environment-v2';
  material.needsUpdate=true;
  return zones=>{count.value=Math.min(ZONE_LIMIT,zones?.length??0);for(let i=0;i<count.value;i++){const z=zones[i];lo[i].set(z.min[0],z.min[2],z.min[1],ENVIRONMENT_ZONES.findIndex(([id])=>id===z.preset));hi[i].set(z.max[0],z.max[2],z.max[1],0);}};
}
// A bounded HLS adjustment at the actual 3D camera focus preserves existing
// clock and sun/sky state; local surface shader provides simultaneous contrast.
export function localEnvironmentLighting(zones,focus,sun,hemi,render){
  if(!zones?.length||!focus)return render();
  const w=localCaveWeight(zones,[focus.x,focus.z,focus.y]);
  if(w<=0)return render();
  const sunColor=sun.color.clone(),skyColor=hemi.color.clone(),ground=hemi.groundColor.clone(),key=sun.intensity,fill=hemi.intensity;
  sun.color.lerp(new THREE.Color(0x9bafce),w*.64);hemi.color.lerp(new THREE.Color(0x9eaec8),w*.65);
  hemi.groundColor.lerp(new THREE.Color(0x6e7a89),w*.58);sun.intensity=key*(1-w*.73);hemi.intensity=fill*(1-w*.18);
  try{return render();}finally{sun.color.copy(sunColor);hemi.color.copy(skyColor);hemi.groundColor.copy(ground);sun.intensity=key;hemi.intensity=fill;}
}
