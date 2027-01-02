import {THREE} from '../../../characters/world-api.mjs';

// Dust that stands up where something heavy comes down, and drifts off.
const DUST=72;
export function createDust(look){
  const made=[],own=o=>{made.push(o);return o;};
  const puffAt=new THREE.InstancedBufferAttribute(new Float32Array(DUST*4),4),puffLook=new THREE.InstancedBufferAttribute(new Float32Array(DUST*4),4);
  puffAt.setUsage(THREE.DynamicDrawUsage);puffLook.setUsage(THREE.DynamicDrawUsage);
  const puffShape=own(new THREE.InstancedBufferGeometry());
  puffShape.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));puffShape.setIndex([0,1,2,0,2,3]);
  puffShape.setAttribute('spot',puffAt);puffShape.setAttribute('look',puffLook);puffShape.instanceCount=0;
  const puffMaterial=own(new THREE.ShaderMaterial({uniforms:{air:look.fog.fogColor,glow:look.fog.fogGlow},transparent:true,depthWrite:false,vertexShader:`
    attribute vec4 spot,look;varying vec2 vAt;varying vec4 vLook;
    void main(){vAt=position.xy;vLook=look;vec4 eye=viewMatrix*vec4(spot.xyz,1.);eye.xy+=position.xy*spot.w*vec2(1.,.72);gl_Position=projectionMatrix*eye;}`,fragmentShader:`
    uniform vec3 air,glow;varying vec2 vAt;varying vec4 vLook;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    void main(){
      float r=length(vAt);if(r>=1.)discard;
      float curl=n(vAt*2.3+vLook.zz*17.+vec2(0.,vLook.y*1.1))*.62+n(vAt*5.1-vLook.zz*9.)*.38;
      float a=(1.-smoothstep(.15,1.,r+.42*(curl-.42)))*vLook.x;
      if(a<.006)discard;
      gl_FragColor=vec4(mix(vec3(.17,.135,.098),air*1.15+glow*.22,.52)*(.80+.40*curl),a);
    }`}));
  const dust=new THREE.Mesh(puffShape,puffMaterial);dust.name='REBIRTH pass dust';dust.frustumCulled=false;dust.raycast=()=>{};dust.renderOrder=5;dust.visible=false;
  const puffs=[];
  function puff(x,y,z,size,strength,seed){
    if(puffs.length>=DUST)puffs.shift();
    puffs.push({x,y,z,size,strength,seed:seed%1,age:0,life:.85+.75*(seed*7%1),drift:.25+.3*(seed*3%1)});
  }
  return {
    mesh:dust,puff,clear(){puffs.length=0;},
    // `warm`: draw the empty mesh once, so that its first use compiles nothing.
    update(dt,warm=false){
      let k=0;
      for(let i=puffs.length-1;i>=0;i--)if((puffs[i].age+=dt)>=puffs[i].life)puffs.splice(i,1);
      for(const p of puffs){
        const t=p.age/p.life,open=1-Math.pow(1-t,2.4);
        puffAt.setXYZW(k,p.x+p.drift*t*.8,p.y+p.size*.5+.42*open*p.size,p.z,p.size*(.55+2.1*open));
        puffLook.setXYZW(k++,p.strength*Math.pow(1-t,1.5)*Math.min(1,t*14),p.age,p.seed,0);
      }
      puffShape.instanceCount=k;dust.visible=k>0||warm;
      if(k)puffAt.needsUpdate=puffLook.needsUpdate=true;
    },
    dispose(){dust.removeFromParent();for(const o of made)o.dispose();},
  };
}
