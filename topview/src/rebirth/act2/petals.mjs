// Petals let go of a tree, turn in the wind, and rest where they come down.
import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';

/** from [x,y,z] middle of the crown, reach [x,y,z] its half size, drift [x,y] how far the wind takes them. */
export function createPetals(ctx,{from,reach,drift=[5,2],floor,count=40,color=0xffdfe6,amount=({mood})=>mood}={}){
  const seed=new Float32Array(count*4);for(let i=0;i<seed.length;i++)seed[i]=ctx.rng(i,151);
  const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,-.62,1,0,-.62,1,0,.62,-1,0,.62],3));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=count;
  const uniforms={...wind,sunDir:ctx.look.fog.sunDir,from:{value:new THREE.Vector3(from[0],from[2],from[1])},reach:{value:new THREE.Vector3(reach[0],reach[2],reach[1])},
    drift:{value:new THREE.Vector3(drift[0],floor,drift[1])},tone:{value:new THREE.Color(color)},gain:{value:1}};
  const material=ctx.own(new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`uniform vec4 rbWind;uniform vec3 from,reach,drift,sunDir;attribute vec4 seed;varying vec2 vAt;varying float vLit,vGain;
      void main(){
        float life=.42+.30*seed.w,t=fract(seed.x+rbWind.z*life*.16),air=min(1.,t/.72),still=step(.72,t);
        vec3 start=from+(seed.yzw*2.-1.)*reach,at=start;
        at.xz+=drift.xz*air*(.45+.8*seed.z)+vec2(sin(air*9.+seed.x*40.),cos(air*7.+seed.y*40.))*.34*air;
        at.y=mix(start.y,drift.y,air*(.55+.45*air));
        float a=(1.-still)*(air*(9.+7.*seed.y))+seed.x*31.,b=(1.-still)*sin(air*13.+seed.z*20.)*1.1;
        vec3 x=vec3(cos(a),sin(b)*.8,sin(a)),z=normalize(cross(x,vec3(0.,1.,0.)));x=normalize(x);
        vec3 n=normalize(cross(z,x)),p=at+(x*position.x+z*position.z)*(.030+.012*seed.w);
        vAt=position.xz;vLit=.55+.45*abs(dot(n,sunDir));vGain=smoothstep(0.,.05,t)*(1.-smoothstep(.93,1.,t));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform vec3 tone;uniform float gain;varying vec2 vAt;varying float vLit,vGain;
      void main(){float d=length(vAt*vec2(1.,1.5));if(d>1.||vAt.x>.72&&abs(vAt.y)<.16)discard;gl_FragColor=vec4(tone*1.55*vLit,vGain*gain);}`}));
  const o=ctx.mesh(g,material,{role:'none'});o.name='petals';o.frustumCulled=false;o.renderOrder=8;o.raycast=()=>{};
  const api={update(){uniforms.gain.value=THREE.MathUtils.clamp(amount(ctx),0,1);o.visible=uniforms.gain.value>.01;}};
  api.update();return api;
}
