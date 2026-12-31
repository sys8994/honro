// 먼 신수. 게임의 큰 은행나무를 골짜기 끝에 우람하게 세우고, 빛이 뿌리에서 우듬지로 타오르게 한다.
import {THREE} from '../../topview/characters/world-api.mjs';
import {loadTree,createTree} from '../../topview/src/rebirth/m1/hero-tree.mjs';
export async function plantTree(stage,{at,scale=5.4,yaw=.6}){
  const {rebirth,world}=stage,wood=await loadTree('ginkgo'),tree=createTree(wood,{binder:rebirth.kit.binder,look:rebirth.look,ground:rebirth.ground,at,yaw,scale,litter:false,plain:true,tone:[.80,.70,.50]});
  const light={trDim:{value:0},trRise:{value:0},trPower:{value:0},trTime:{value:0},trHit:{value:new THREE.Vector4(0,0,0,0)},trFoot:{value:new THREE.Vector4(at[0],stage.floor(...at),at[1],scale)}},seen=new Set();
  tree.group.traverse(o=>{if(!o.isMesh)return;for(const m of [o.material].flat()){if(seen.has(m)||!m.isMeshStandardMaterial)continue;seen.add(m);const inner=m.onBeforeCompile,key=m.customProgramCacheKey(),leaf=/foliage/.test(m.name);
    m.customProgramCacheKey=()=>key+'|cine';m.onBeforeCompile=function(s,r){inner?.call(this,s,r);Object.assign(s.uniforms,light);
      s.vertexShader='varying vec3 trAt;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        {vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        #endif
        trAt=(modelMatrix*q).xyz;}`);
      s.fragmentShader=`varying vec3 trAt;uniform float trDim,trRise,trPower,trTime;uniform vec4 trFoot,trHit;
        float trH(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*45758.5453);}
        float trN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(trH(i),trH(i+vec3(1,0,0)),f.x),mix(trH(i+vec3(0,1,0)),trH(i+vec3(1,1,0)),f.x),f.y),mix(mix(trH(i+vec3(0,0,1)),trH(i+vec3(1,0,1)),f.x),mix(trH(i+vec3(0,1,1)),trH(i+vec3(1,1,1)),f.x),f.y),f.z);}
        `+s.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        {float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.50,.74)*l*.34,trDim);}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        {vec3 p=(trAt-trFoot.xyz)/trFoot.w;float road=mix(p.y+length(p.xz)*.55,distance(trAt,trHit.xyz)/trFoot.w,trHit.w),front=trRise*26.-road;float on=smoothstep(0.,2.2,front),edge=exp(-front*front*(front<0.?9.:1.1));
        float vein=${leaf?'.55+.45*sin(p.x*3.1+p.y*2.3+trTime*.7)*sin(p.z*2.7-trTime*.5)':'pow(1.-abs(2.*trN(p*vec3(6.5,.55,6.5)+vec3(trN(p*2.)*1.1,-trTime*.07,trN(p*1.7+7.)*1.1))-1.),9.)*2.1*smoothstep(.25,.75,trN(p*1.9))+.035+.05*trN(p*9.)'};
        totalEmissiveRadiance+=trPower*(on*vein+edge*${leaf?'1.6':'(.10+1.6*pow(1.-abs(2.*trN(p*vec3(11.,2.6,11.))-1.),5.))'})*${leaf?'diffuseColor.rgb*vec3(2.6,1.55,.42)':'vec3(1.,.50,.13)*.5'};}`);};m.needsUpdate=true;}});
  world.add(tree.group);if(tree.carpet)world.add(tree.carpet);
  return {tree,light,at,set(rise,power,time,dim=0){light.trDim.value=dim;light.trRise.value=rise;light.trPower.value=power;light.trTime.value=time;},update(camera,h){tree.update?.(camera,h);}};
}
