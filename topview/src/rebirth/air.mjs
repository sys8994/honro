import {THREE} from '../../characters/world-api.mjs';
import {seeded} from './ground.mjs';
import {wind} from './foliage.mjs';
import {addLight} from './water.mjs';

// What the evening air carries: slow leaves and lit dust in a box that wraps
// around the lens, so a handful of instances fills the whole walk.
export function createAir(look,{leaves:falling=true}={}){
  const group=new THREE.Group(),owned=[];group.name='REBIRTH air';
  const eye={value:new THREE.Vector3()},span={value:new THREE.Vector3(18,8,18)};
  const drift=`uniform vec4 rbWind;uniform vec3 eye,span;
    vec3 rbCarry(vec4 seed,vec3 fall,float sway){
      float t=rbWind.z;
      vec3 p=seed.xyz*span+fall*t*(.65+.7*seed.w);
      p+=vec3(sin(t*.7+seed.w*40.),sin(t*.45+seed.x*30.)*.35,cos(t*.6+seed.y*50.))*sway;
      return eye+mod(p-eye,span)-span*.5;
    }`;
  const seeds=(count,salt)=>{const a=new Float32Array(count*4);for(let i=0;i<a.length;i++)a[i]=seeded(i,salt,401);return new THREE.InstancedBufferAttribute(a,4);};
  if(falling){
    const g=new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([0,-1,0, .52,-.25,.10, .40,.45,.05, 0,1,0, -.40,.45,.05, -.52,-.25,.10],3));
    g.setIndex([0,1,5, 1,2,5, 5,2,4, 2,3,4]);g.setAttribute('seed',seeds(34,3));g.instanceCount=34;
    const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...wind,eye,span,air:look.fog.fogColor,glow:look.fog.fogGlow},vertexShader:`
      ${drift}attribute vec4 seed;varying vec3 vTone;varying float vLight;uniform vec3 air,glow;
      void main(){
        float air_=smoothstep(.02,.3,rbWind.w);
        vec3 at=rbCarry(seed,vec3(rbWind.x*.42,-.36,rbWind.y*.42),.35);
        float a=rbWind.z*(1.1+seed.x*1.4)+seed.y*20.,b=rbWind.z*(.8+seed.z)+seed.w*20.;
        mat3 turn=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),-sin(b),0.,sin(b),cos(b));
        float d=distance(at,eye),keep=smoothstep(.9,1.8,d)*(1.-smoothstep(7.,9.,d))*air_;
        vec3 p=at+turn*position*(.018+.016*seed.w)*keep;
        vTone=mix(vec3(.30,.105,.025),vec3(.42,.27,.07),seed.x);
        vLight=.55+.45*abs((turn*vec3(0.,0.,1.)).y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:`varying vec3 vTone;varying float vLight;uniform vec3 air,glow;
      void main(){gl_FragColor=vec4(vTone*(air*2.1+glow*1.1)*vLight,1.);}`});
    owned.push(g,material);
    const leaves=new THREE.Mesh(g,material);leaves.name='REBIRTH drifting leaves';group.add(leaves);
  }
  {
    const count=150,g=new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('seed',seeds(count,7));g.instanceCount=count;
    const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,...addLight,uniforms:{...wind,eye,span,glow:look.fog.fogGlow,sunDir:look.fog.sunDir},vertexShader:`
      ${drift}attribute vec4 seed;varying vec2 vAt;varying float vGain;uniform vec3 sunDir;
      void main(){
        vec3 at=rbCarry(seed,vec3(rbWind.x*.07,.018,rbWind.y*.07),.22);
        vec4 v=viewMatrix*vec4(at,1.);float d=-v.z;
        float toward=pow(max(0.,dot(normalize(at-eye),sunDir)),3.);
        vGain=smoothstep(.02,.3,rbWind.w)*(.10+1.5*toward)*smoothstep(.5,1.6,d)*(1.-smoothstep(6.,9.,d))*(.6+.4*sin(rbWind.z*1.3+seed.w*30.));
        vAt=position.xy;v.xy+=position.xy*(.0045+.006*seed.w);gl_Position=projectionMatrix*v;
      }`,fragmentShader:`varying vec2 vAt;varying float vGain;uniform vec3 glow;
      void main(){float a=smoothstep(1.,.0,length(vAt));gl_FragColor=vec4(glow*a*a*vGain*.9,1.);}`});
    owned.push(g,material);
    const dust=new THREE.Mesh(g,material);dust.name='REBIRTH dust';dust.renderOrder=5;group.add(dust);
  }
  group.traverse(o=>{o.frustumCulled=false;o.raycast=()=>{};o.matrixAutoUpdate=false;});
  return {group,update(camera){eye.value.copy(camera.position);},dispose(){for(const o of owned)o.dispose();}};
}
