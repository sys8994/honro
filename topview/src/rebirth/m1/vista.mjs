import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';

// What lies beyond the pass: the ground falls away north of the crest to a
// river, and on its far bank a line of small lights is walking.
const {smoothstep,lerp}=THREE.MathUtils;
const edge=-66,level=-8.4;
export const riverAt=x=>-113+9*Math.sin(x*.028+.6)+4*Math.sin(x*.071+2);
export function farGround(x,y,hill,rough){
  if(y>=edge)return hill;
  const d=edge-y,off=Math.abs(y-riverAt(x)),beyond=smoothstep(riverAt(x)-y,16,74);
  const floor=-6.4+rough*2.6+beyond*(16+rough*22);
  const valley=lerp(floor,-11,1-smoothstep(off,7.5,13));
  return lerp(hill,valley,smoothstep(d,2,34));
}

export function createVista(ground){
  const group=new THREE.Group(),owned=[];group.name='REBIRTH far river';
  {
    const at=[],index=[],x0=-120,x1=150,step=3;
    for(let x=x0,i=0;x<=x1;x+=step,i++){
      const y=riverAt(x);at.push(x,level,y-14,x,level,y+14);
      if(i){const k=i*2;index.push(k-2,k-1,k,k,k-1,k+1);}
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setIndex(index);
    const n=new Float32Array(at.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new THREE.BufferAttribute(n,3));
    const m=new THREE.MeshStandardMaterial({color:new THREE.Color(.012,.018,.022),roughness:.16,metalness:0,side:THREE.DoubleSide});
    m.name='REBIRTH far river';m.customProgramCacheKey=()=>'rebirth-far-river';
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,wind);
      shader.vertexShader='varying vec3 vRbAt;\n'+shader.vertexShader.replace('#include <project_vertex>','vRbAt=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
      shader.fragmentShader='uniform vec4 rbWind;varying vec3 vRbAt;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        {float t=rbWind.z;vec2 p=vRbAt.xz;
        vec2 w=vec2(sin(p.x*.9+t*.7+sin(p.y*.6+t*.3)*1.7),cos(p.y*1.7-t*.5+sin(p.x*.4)*2.1))*.030+vec2(sin(p.x*2.7-t),cos(p.y*3.9+t*1.3))*.016;
        normal=normalize((viewMatrix*vec4(w.x,1.,w.y,0.)).xyz);}`);
    };
    owned.push(g,m);
    const river=new THREE.Mesh(g,m);river.name='far river';river.receiveShadow=false;group.add(river);
  }
  {
    // Bearers' lanterns, two by two, and the glint each one leaves on the water.
    const count=17,g=new THREE.InstancedBufferGeometry(),row=new Float32Array(count*4);
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    for(let i=0;i<count;i++)row.set([i*2.3+(i%3)*.5,(i*.618)%1,i%5===2?1.35:1,(i*.377)%1],i*4);
    g.setAttribute('seed',new THREE.InstancedBufferAttribute(row,4));g.instanceCount=count;
    const material=glint=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...wind},
      vertexShader:`uniform vec4 rbWind;attribute vec4 seed;varying vec2 vAt;varying float vGain;
      float bank(float x){return -113.+9.*sin(x*.028+.6)+4.*sin(x*.071+2.);}
      void main(){
        float t=rbWind.z,x=mod(62.-seed.x-t*.32,104.)-32.;
        vec3 at=vec3(x,${glint?(level+.05).toFixed(2):'-4.9+.10*sin(t*1.9+seed.y*30.)'},bank(x)-${glint?'9.5':'15.5-seed.y*1.6'});
        vec4 v=viewMatrix*vec4(at,1.);
        vAt=position.xy;vGain=seed.z*(.82+.18*sin(t*(5.+seed.w*3.)+seed.y*40.))*smoothstep(-32.,-22.,x)*smoothstep(72.,62.,x);
        v.xy+=position.xy*vec2(${glint?'.42,3.0':'1.15,1.15'});
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:`varying vec2 vAt;varying float vGain;
      void main(){float r=length(vAt);if(r>1.)discard;
        ${glint?'float a=pow(1.-r,2.)*.9;gl_FragColor=vec4(vec3(1.5,.62,.20)*a*vGain,1.);'
          :'float core=smoothstep(.26,.10,r),halo=pow(1.-r,3.);gl_FragColor=vec4((vec3(16.,8.6,3.6)*core+vec3(2.2,.92,.30)*halo)*vGain,1.);'}}`});
    for(const glint of [false,true]){
      const m=material(glint);owned.push(m);
      const lights=new THREE.Mesh(g,m);lights.name=glint?'far lights on water':'far lights';lights.renderOrder=6;group.add(lights);
    }
    owned.push(g);
  }
  group.traverse(o=>{o.frustumCulled=false;o.raycast=()=>{};o.matrixAutoUpdate=false;});
  return {group,dispose(){for(const o of owned)o.dispose();}};
}
