import {THREE} from '../../characters/world-api.mjs';
import {wind} from './foliage.mjs';
import {addLight} from './water.mjs';

const {lerp,smoothstep}=THREE.MathUtils;

// Lamps seen from across a valley. By then each is smaller than a pixel and
// stands behind a hundred boughs, yet a flame carries: the light is drawn a few
// steps from the lens, so only what is close can hide it, and the shape of the
// ground decides whether it is seen at all.
//   lights: {at, kind, power, near:[none,full]}, `near` in metres from the lens
//   kinds: 1 a lantern in a hand or under eaves, 2 the glow of a yard, 3 a stone lamp
export function createFarLights(lights,ground){
  for(const l of lights)Object.assign(l,{open:0,seen:0,jump:true});
  const beacon=new THREE.InstancedBufferGeometry();
  const spot=new THREE.InstancedBufferAttribute(new Float32Array(lights.length*4),4),kind=new THREE.InstancedBufferAttribute(new Float32Array(lights.map(l=>l.kind)),1);
  beacon.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));beacon.setIndex([0,1,2,0,2,3]);
  beacon.setAttribute('spot',spot);beacon.setAttribute('kind',kind);beacon.instanceCount=lights.length;spot.setUsage(THREE.DynamicDrawUsage);
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,...addLight,uniforms:wind,vertexShader:`
    uniform vec4 rbWind;attribute vec4 spot;attribute float kind;varying vec2 vAt;varying vec2 vGain;
    void main(){vec4 v=viewMatrix*vec4(spot.xyz,1.);float far=length(v.xyz),t=rbWind.z;
      vAt=position.xy;vGain=vec2(spot.w*(.92+.05*sin(t*5.1+spot.x)+.03*sin(t*11.7+spot.z)),kind);
      vec2 size=kind>2.5?vec2(max(1.6,far*.042)):kind>1.5?vec2(9.,4.2):vec2(far*.012);
      float near_=min(15.,far*.4)/far;v.xyz*=near_;v.xy+=position.xy*size*near_;
      gl_Position=projectionMatrix*v;if(spot.w<=.002)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec2 vAt;varying vec2 vGain;
    void main(){float r=length(vAt);if(r>1.)discard;float f=1.-r,a;vec3 c=vec3(1.,.50,.17);
      if(vGain.y>2.5)a=f*f*(.20+.80*exp(-r*r*14.))+3.4*exp(-r*r*210.);
      else if(vGain.y>1.5)a=f*f*.27;
      else a=f*f*.34+(1.-smoothstep(.10,.36,r))*1.9;
      gl_FragColor=vec4(c*a*vGain.x,1.);}`});
  const mesh=new THREE.Mesh(beacon,material);
  mesh.name='REBIRTH far lamps';mesh.renderOrder=6;mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.visible=false;mesh.userData.overAir=true;
  const lens=new THREE.Vector3(Infinity,0,0);let turn=0,last=0;
  return {mesh,
    update(time,camera){
      const eye=camera.position,dt=Math.min(.1,Math.max(0,time-last));last=time;
      if(!(lens.distanceToSquared(eye)<=400))for(const l of lights)l.jump=true; // a cut, not a walk
      lens.copy(eye);
      lights.forEach((l,i)=>{
        const on=l.power>0?smoothstep(l.at.distanceTo(eye),...l.near):0;
        if(on>0&&(l.jump||i===turn%lights.length)){
          let clear=9;
          for(let k=1;k<30;k++){const t=k/30*.97,x=lerp(eye.x,l.at.x,t),y=lerp(eye.z,l.at.z,t);clear=Math.min(clear,lerp(eye.y,l.at.y,t)-ground.height(x,y));}
          l.open=smoothstep(clear,-.5,.5);
        }
        l.seen=l.jump?l.open:l.seen+Math.max(-dt*2.5,Math.min(dt*2.5,l.open-l.seen));if(on>0)l.jump=false;
        spot.setXYZW(i,l.at.x,l.at.y,l.at.z,on*l.seen*l.power);
      });
      turn++;spot.needsUpdate=true;mesh.visible=spot.array.some((v,i)=>i%4===3&&v>.002);
    },
    dispose(){beacon.dispose();material.dispose();},
  };
}
