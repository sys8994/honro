import {THREE} from '../../../characters/world-api.mjs';

// All of a crown at once. Every leaf has its own moment, its own way down and the
// place where it stays, so what was gold overhead ends as gold on the ground.
const mix=THREE.MathUtils.lerp,rand=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);};
export const FALL={first:.6,last:13,ends:24};

// `from`: {x,z,foot} of the trunk; `floor(x,z)` where a leaf comes to rest; `cell` its corner in `map`.
export function createLeafFall({map,cell=[.125,.125,.75,0],from,floor,look,tone,count=5200,radius=9.2,low=5,high=14,drift=[4.2,1.2]}){
  const g=new THREE.InstancedBufferGeometry(),a=new Float32Array(count*3),b=new Float32Array(count*3),s=new Float32Array(count*4);
  for(let i=0;i<count;i++){
    const t=rand(i,1)*6.2832,r=Math.sqrt(rand(i,2))*radius,x=from.x+Math.cos(t)*r,z=from.z+Math.sin(t)*r*.9,y=from.foot+mix(low,high,rand(i,3)*(1-.4*(r/radius)**2)),far=(.35+rand(i,4))*(y-from.foot)/high;
    const lx=x+drift[0]*far+1.6*(rand(i,5)-.5),lz=z+drift[1]*far+1.6*(rand(i,6)-.5);
    a.set([x,y,z],i*3);b.set([lx,floor(lx,lz)+.012+.02*rand(i,7),lz],i*3);
    s.set([mix(FALL.first,FALL.last,rand(i,8)**1.35),rand(i,9),rand(i,10),1.0+.7*rand(i,11)],i*4);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,.08,.5,-.5,.08,.5,.5,-.02,-.5,.5,-.02],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('from',new THREE.InstancedBufferAttribute(a,3));g.setAttribute('rest',new THREE.InstancedBufferAttribute(b,3));g.setAttribute('seed',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=count;
  const since={value:-1},material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{since,leaf:{value:map},tone:{value:new THREE.Vector3(...tone)},air:look.fog.fogColor,glow:look.fog.fogGlow,sunDir:look.fog.sunDir},
    vertexShader:`uniform float since;uniform vec3 sunDir;attribute vec3 from,rest;attribute vec4 seed;varying vec2 vAt;varying float vLight;
      void main(){
        float t=since-seed.x,down=(from.y-rest.y)/seed.w,k=clamp(t/down,0.,1.),air=1.-smoothstep(.93,1.,k);
        vec3 at=mix(from,rest,vec3(k*k*(3.-2.*k)*.4+k*.6,k,k));
        float swing=t*(1.7+seed.y)+seed.z*40.;at.xz+=vec2(sin(swing),cos(swing*.83))*.42*air*smoothstep(0.,.1,k);
        float roll=swing*1.5*air+seed.y*6.2832,tip=mix(1.5+.14*(seed.z-.5),sin(swing*1.3)*1.2,air);
        mat3 turn=mat3(cos(roll),0.,sin(roll),0.,1.,0.,-sin(roll),0.,cos(roll))*mat3(1.,0.,0.,0.,cos(tip),-sin(tip),0.,sin(tip),cos(tip));
        vec3 world=at+turn*position*(.17+.07*seed.z)*step(0.,t);
        vAt=(uv+vec2(mod(floor(seed.y*16.),2.),floor(seed.z*1.999)))*vec2(${cell[0].toFixed(6)},${cell[1].toFixed(6)})+vec2(${cell[2].toFixed(6)},${cell[3].toFixed(6)});
        vec3 n=turn*vec3(0.,0.,1.);vLight=(.46+.62*abs(dot(n,sunDir)))*(.72+.5*seed.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`varying vec2 vAt;varying float vLight;uniform sampler2D leaf;uniform vec3 air,glow,tone;
      void main(){vec4 c=texture2D(leaf,vAt);if(c.a<.4)discard;gl_FragColor=vec4(c.rgb*tone*(air*2.8+glow*1.7)*vLight,1.);}`});
  const mesh=new THREE.Mesh(g,material);mesh.name='REBIRTH the leaves come down';mesh.frustumCulled=false;mesh.visible=false;mesh.raycast=()=>{};
  return {mesh,at(t){since.value=t;mesh.visible=t>0;},dispose(){mesh.removeFromParent();g.dispose();material.dispose();}};
}
