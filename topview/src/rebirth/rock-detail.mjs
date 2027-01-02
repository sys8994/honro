import {THREE} from '../../characters/world-api.mjs';

// Granite grain and moss tufts for every RB_rock_* material close to the eye.
// The atlases hold 150 to 400 px a metre; these tiles add 1700.
const blank=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);blank.needsUpdate=true;
const grain={value:blank},cushions={value:blank};
let asked=false;
export function loadRockDetail(){
  if(asked)return;asked=true;
  const loader=new THREE.TextureLoader();
  for(const [slot,name] of [[grain,'rock_detail.webp'],[cushions,'moss_detail.webp']])
    loader.load(new URL('../../assets/rebirth/ground/'+name,import.meta.url).href,map=>{
      map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.NoColorSpace;map.anisotropy=8;slot.value=map;
    },undefined,()=>{asked=false;});
}
const pars=`
varying vec3 vRockAt;
uniform sampler2D rockGrain,rockMoss;
uniform vec4 rockDetail; // start and end of the fade, relief, albedo
vec3 rockLayer(sampler2D map,vec3 p,vec3 dx,vec3 dy,vec3 w,float relief,inout float tone){
  vec3 push=vec3(0.),d;float t=0.;
  if(w.x>.02){d=textureGrad(map,p.zy,dx.zy,dy.zy).xyz-.5;push+=vec3(0.,d.y,d.x)*w.x;t+=d.z*w.x;}
  if(w.y>.02){d=textureGrad(map,p.xz,dx.xz,dy.xz).xyz-.5;push+=vec3(d.x,0.,d.y)*w.y;t+=d.z*w.y;}
  if(w.z>.02){d=textureGrad(map,p.xy,dx.xy,dy.xy).xyz-.5;push+=vec3(d.x,d.y,0.)*w.z;t+=d.z*w.z;}
  tone=t*2.;
  return push*2.*relief;
}
`;
const body=`#include <normal_fragment_maps>
{
  float rockFade=1.-smoothstep(rockDetail.x,rockDetail.y,length(vViewPosition));
  vec3 dx=dFdx(vRockAt),dy=dFdy(vRockAt);
  if(rockFade>0.){
    vec3 w=pow(abs(inverseTransformDirection(normal,viewMatrix)),vec3(5.));w/=w.x+w.y+w.z;w=max(w-.02,0.);w/=w.x+w.y+w.z;
    // Moss and ochre lichen are the only things on these maps with little blue.
    float cushion=1.-smoothstep(.34,.52,diffuseColor.b/max(max(diffuseColor.r,diffuseColor.g),1e-3));
    float a=0.,b=0.;vec3 push=vec3(0.);
    if(cushion<.98)push+=rockLayer(rockGrain,vRockAt/.6,dx/.6,dy/.6,w,1.,a)*(1.-cushion);
    if(cushion>.02)push+=rockLayer(rockMoss,vRockAt/.3,dx/.3,dy/.3,w,1.,b)*cushion;
    normal=normalize(normal+(viewMatrix*vec4(push,0.)).xyz*rockDetail.z*rockFade);
    diffuseColor.rgb*=max(.25,1.+(a*(1.-cushion)+b*cushion)*rockDetail.w*rockFade);
  }
}`;
export function addRockDetail(material,{near=8,far=15,relief=1.15,albedo=.62}={}){
  const {onBeforeCompile}=material,previous=material.customProgramCacheKey();
  const uniforms={rockGrain:grain,rockMoss:cushions,rockDetail:{value:[near,far,relief,albedo]}};
  material.customProgramCacheKey=()=>previous+'|rock-detail';
  material.onBeforeCompile=function(shader,renderer){
    onBeforeCompile?.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 vRockAt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {
        mat4 place=modelMatrix;
        #ifdef USE_INSTANCING
          place=modelMatrix*instanceMatrix;
        #endif
        #ifdef USE_BATCHING
          place=modelMatrix*batchingMatrix;
        #endif
        vRockAt=(place*vec4(transformed,1.)).xyz;
      }`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_pars_fragment>','#include <normal_pars_fragment>'+pars).replace('#include <normal_fragment_maps>',body);
  };
  material.needsUpdate=true;
  return material;
}
