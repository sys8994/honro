import {THREE} from '../characters/world-api.mjs';
import {ENVIRONMENT_ZONES,ZONE_LIMIT,localCaveWeight} from './cte/environment-zones.mjs';
// One small, fixed-size world-space region loop; no extra render passes or
// artificial floors. Depth tint follows the real surfaces, including water.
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
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float caveZone=0.,mountainZone=0.,abyssAmount=0.; vec3 abyssTint=vec3(.01,.012,.016);
      for(int i=0;i<${ZONE_LIMIT};i++){
        if(i>=honroZoneCount)break;
        vec4 l=honroZoneLo[i],h=honroZoneHi[i];
        vec3 p=vHonroZoneWorld;
        float w=1.-smoothstep(0.,3.,length(max(max(l.xyz-p,p-h.xyz),vec3(0.))));
        if(l.w<1.5)caveZone=max(caveZone,w);
        else if(l.w<2.5)mountainZone=max(mountainZone,w);
        else{
          caveZone=max(caveZone,w);
          float depth=1.-smoothstep(l.y,h.y,p.y);
          float a=w*smoothstep(.10,.84,depth);
          if(a>abyssAmount){
            abyssAmount=a;
            abyssTint=l.w<3.5?vec3(.006,.008,.012):l.w<4.5?vec3(.035,.064,.090):vec3(.085,.017,.024);
          }
        }
      }
      outgoingLight*=mix(vec3(1.),vec3(.52,.63,.77),caveZone*(1.-mountainZone)*.68);
      outgoingLight=mix(outgoingLight,abyssTint,abyssAmount*.90);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>key.call(material)+'-honro-local-environment-v1';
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
