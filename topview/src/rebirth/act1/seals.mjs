import {THREE} from '../../../characters/world-api.mjs';
import {waterNoiseGlsl} from '../../world3d-water-noise.mjs';

// 진: a round of stone let into the ground, cut with the way something is asked
// to go. On 물길진 the lines part to both sides; on 받이진 they wind inward. Two
// hollows worn by those who stood there before show where the feet belong.
// `lit(v)` lets the cut lines fill, from the feet outward. `drawn(v)`: how far out they
// have been laid yet; until then it is an old round of stone with two hollows in it.
const kinds={
  water:{color:[.17,.62,.52],cut:`
    float across=abs(p.x),lane=p.y+across*across*.55;
    float wave=sin(across*17.-1.2)*.022*smoothstep(.10,.34,across);
    d=min(d,abs(mod(lane+wave+.075,.15)-.075)+step(.60,r)*.2+step(across,.13)*.2);
    float notch=abs(mod(a/6.28318*24.+.5,1.)-.5)*6.28318/24.*r;
    d=min(d,notch+step(r,.70)*.2+step(.86,r)*.2);`},
  soul:{color:[.60,.58,.33],cut:`
    float turn=fract((r-.20)/.135-a/6.28318);
    d=min(d,min(turn,1.-turn)*.135+step(r,.20)*.2+step(.655,r)*.2);
    float eye=length(vec2(mod(a/6.28318*8.,1.)-.5,0.))*6.28318/8.*r;
    d=min(d,abs(length(vec2(eye,r-.78))-.042));`},
};
export function createSeal({kind='water',at,radius=1.3,turn=0,seed=3},ground){
  const {color,cut}=kinds[kind],rings=[0,.16,.34,.52,.70,.84,.93,.985,1,1.01],n=84,position=[],index=[];
  const chip=a=>1-.030*Math.sin(a*5+seed)-.022*Math.sin(a*13+seed*2)-.10*Math.max(0,Math.cos(a-seed*1.7)-.93)/.07;
  const lift=(x,y)=>ground?.lift?.(at[0]+x,at[1]+y)??0;
  for(const [i,t] of rings.entries())for(let k=0;k<n;k++){
    const a=k/n*Math.PI*2,r=radius*t*(t>.8?chip(a):1),x=Math.cos(a)*r,z=Math.sin(a)*r;
    const top=.030+.006*Math.sin(x*3.1+seed)*Math.cos(z*2.7);
    position.push(x,i===rings.length-1?-.16:top-(t>=1?.016:0)+Math.min(0,lift(x,z)),z);
    if(i){const p=(i-1)*n+k,q=(i-1)*n+(k+1)%n,u=i*n+k,v=i*n+(k+1)%n;index.push(p,q,u,q,v,u);}
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geometry.setIndex(index);geometry.computeVertexNormals();
  const uniforms={sealGlow:{value:new THREE.Vector4(...color,0)},sealClock:{value:0},sealRadius:{value:radius},sealDrawn:{value:1}};
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.93,metalness:0});
  material.userData.rbDressed=true;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 vSeal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSeal=position;');
    shader.fragmentShader=`varying vec3 vSeal;uniform vec4 sealGlow;uniform float sealClock,sealRadius,sealDrawn;
      ${waterNoiseGlsl}
      float foot(vec2 q){q.x+=.16*q.y*q.y*6.;return length(q*vec2(1.,.44+.10*step(0.,q.y)))-.047;}
      float sealCut(vec2 p){
        float r=length(p),a=atan(p.y,p.x),d=min(abs(r-.655),abs(r-.905));
        ${cut}
        return d;
      }
      `+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 sealAt=vSeal.xz/sealRadius;float sealSize=max(fwidth(sealAt.x),fwidth(sealAt.y));
        float sealGrain=waterNoise(vSeal.xz*9.)*.6+waterNoise(vSeal.xz*31.)*.4;
        vec2 sealFeet=vec2(abs(sealAt.x)-.085,sealAt.y)*sealRadius/1.3;
        float sealHollow=1.-smoothstep(-.022,.012,foot(sealFeet));
        float sealLine=(1.-smoothstep(.0045,.0125+sealSize,sealCut(sealAt)))*(1.-sealHollow)*mix(.55,1.,smoothstep(.25,.55,sealGrain))*(1.-smoothstep(sealDrawn*1.2-.14,sealDrawn*1.2,length(sealAt)));
        float sealMoss=smoothstep(.52,.80,waterNoise(vSeal.xz*2.3+7.)+.42*smoothstep(.72,1.,length(sealAt))+.10*sealLine-.10*sealHollow);
        diffuseColor.rgb=mix(vec3(.118,.112,.100),vec3(.215,.205,.185),sealGrain);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.050,.066,.026)*(.7+.6*sealGrain),sealMoss*.85);
        diffuseColor.rgb*=1.-.62*sealLine;diffuseColor.rgb*=1.-.30*sealHollow;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.52,sealHollow);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {float h=-.011*sealLine-.014*sealHollow+.006*sealGrain*(1.-sealHollow)+.008*sealMoss;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 tilt=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-tilt);}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float sealFill=smoothstep(length(sealAt)-.25,length(sealAt)+.05,sealGlow.a*1.35);
        float sealRun=.72+.28*sin(length(sealAt)*21.-sealClock*3.1);
        totalEmissiveRadiance+=sealGlow.rgb*sealFill*(sealLine*sealRun*1.25+sealHollow*.10);`);
  };
  material.customProgramCacheKey=()=>'rebirth-seal-'+kind;
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='REBIRTH seal';mesh.position.set(at[0],at[2],at[1]);mesh.rotation.y=turn;mesh.receiveShadow=true;
  return {mesh,lit(v,clock){uniforms.sealGlow.value.w=v;uniforms.sealClock.value=clock;},drawn(v){uniforms.sealDrawn.value=v;},
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();}};
}
