import {THREE} from '../characters/world-api.mjs';

// Display response only. A breeze must be legible without saturating every
// stronger turn. The actual acceleration stays in the engine.
export const windBend=speed=>Math.sign(speed)*Math.min(1,Math.sqrt(Math.abs(speed)/20));

const capacity=640;
const vertexShader=`
attribute vec4 seed;
uniform vec3 center, extent, drift, velocity;
uniform float scale, rain;
varying vec2 corner;
varying float edgeFade;
void main(){
  vec3 cell=fract(seed.xyz+(drift-center)/extent+.5);
  vec3 point=center+(cell-.5)*extent;
  vec3 rim=1.-smoothstep(vec3(.36),vec3(.5),abs(cell-.5));
  vec3 eye=(viewMatrix*vec4(point,1.)).xyz;
  edgeFade=rim.x*rim.y*rim.z*smoothstep(2.,7.,-eye.z)*(1.-smoothstep(29.,48.,-eye.z));
  corner=position.xy;
  vec3 flow=(viewMatrix*vec4(velocity,0.)).xyz;
  vec2 along=normalize(flow.xy+vec2(.001,0.));
  float width=mix(.035,.012,rain)*(.73+seed.w*.60)*scale;
  float length=mix(width,.24+seed.w*.24,rain);
  // Keep a positive screen-space winding for Three's front-face culling.
  eye.xy+=vec2(along.y,-along.x)*corner.x*width+along*corner.y*length;
  gl_Position=projectionMatrix*vec4(eye,1.);
}
`;

const fragmentShader=`
uniform vec3 tint;
uniform float opacity,rain;
varying vec2 corner;
varying float edgeFade;
void main(){
  float streak=(1.-smoothstep(.08,1.,abs(corner.x)))*(1.-smoothstep(.25,1.,abs(corner.y)));
  float mote=1.-smoothstep(.04,1.,dot(corner,corner));
  gl_FragColor=vec4(tint,mix(mote,streak,rain)*edgeFade*opacity);
  #include <colorspace_fragment>
}
`;

export function createEnvironmentParticles(world,renderer){
  const center=new THREE.Vector3(),flow=new THREE.Vector3(),drift=new THREE.Vector3();
  const touch=matchMedia('(pointer: coarse)');
  let mesh,uniforms,lastTime,kind,wind=0,count=0;
  function create(){
    const seeds=new Float32Array(capacity*4);
    let state=5537;
    for(let i=0;i<seeds.length;i++){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      seeds[i]=state/4294967296;
    }
    const geometry=new THREE.InstancedBufferGeometry();
    geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(seeds,4));
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([
      -1,-1,0,1,-1,0,1,1,0,-1,1,0,
    ],3));
    geometry.setIndex([0,1,2,0,2,3]);
    uniforms={
      center:{value:center},extent:{value:new THREE.Vector3(28,14,28)},drift:{value:drift},
      velocity:{value:flow},scale:{value:1},rain:{value:0},opacity:{value:0},tint:{value:new THREE.Color()},
    };
    const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,
      transparent:true,depthWrite:false,toneMapped:false});
    mesh=new THREE.Mesh(geometry,material);
    mesh.name='Environment particles';
    mesh.renderOrder=10;
    mesh.frustumCulled=false;
    mesh.raycast=()=>{};
    world.add(mesh);
  }
  return {
    render(camera,weather,time,fieldWind,reduced,departure){
      const next=departure||document.hidden?null:weather.particle;
      if(!next){
        if(mesh)mesh.visible=false;
        kind=null;count=0;lastTime=undefined;
        return;
      }
      if(!mesh)create();
      const rain=next==='rain', extent=uniforms.extent.value;
      if(next!==kind){
        kind=next;
        drift.set(0,0,0);wind=0;lastTime=undefined;
        extent.set(28,rain?14:9,28);
        uniforms.tint.value.setHex(rain?0xb2c4cf:0xb9a3c6);
        uniforms.rain.value=Number(rain);
      }
      const initial=reduced||lastTime===undefined||time<lastTime;
      const dt=initial?0:Math.min(time-lastTime,.065);
      lastTime=reduced?undefined:time;
      const field=Number.isFinite(fieldWind),target=field?windBend(fieldWind):0;
      wind=initial?target:THREE.MathUtils.lerp(wind,target,dt*4);
      // Keep their own fall or rise. A fixed eastward offset used to send
      // motes east even with the strongest westward wind.
      // Rain keeps leaning past that response: a gale drives it well off the plumb line.
      if(field)flow.set(wind*(rain?1.65:.35)+(rain?fieldWind*.13:0),rain?-10.5:.34,0);
      else flow.set(rain?.75:.22,rain?-10.5:.34,rain?.19:.12);
      drift.addScaledVector(flow,dt);
      drift.set(drift.x%extent.x,drift.y%extent.y,drift.z%extent.z);
      // A steep tactical lens looks through the ground beyond its focus.
      // Keep the weather volume around the visible air above that slope.
      camera.getWorldDirection(center).multiplyScalar(13);
      center.y=Math.max(-4,center.y);
      center.add(camera.position);
      center.y-=rain ? .25 : 1.45;
      const mobile=touch.matches||Math.min(renderer.domElement.width,renderer.domElement.clientWidth||Infinity)<880;
      // Above a steady rain the air fills quickly; the cloudburst is twice as thick.
      const burst=rain?1+1.2*THREE.MathUtils.smoothstep(weather.strength,.75,1):1;
      const budget=rain?(mobile?144:288)*burst:(mobile?44:80);
      count=Math.round(budget*weather.strength*(reduced ? .33 : 1));
      mesh.geometry.instanceCount=count;
      mesh.visible=count>0;
      uniforms.scale.value=mobile?1.18:1;
      uniforms.opacity.value=rain?(reduced ? .24 : .42):.46;
    },
    get count(){return count;},
    dispose(){
      if(!mesh)return;
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh=undefined;kind=null;lastTime=undefined;count=0;
    },
  };
}
