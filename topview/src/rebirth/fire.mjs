import {THREE} from '../../characters/world-api.mjs';
import {seeded} from './ground.mjs';
import {addLight} from './water.mjs';
import {wind} from './foliage.mjs';

const noise=`
float rbHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rbNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rbHash(i),rbHash(i+vec2(1.,0.)),f.x),mix(rbHash(i+vec2(0.,1.)),rbHash(i+vec2(1.,1.)),f.x),f.y);}
float rbFbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*rbNoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return v;}
`;
// Upright card that turns about its own foot toward the lens.
const upright=air=>`
uniform vec4 rbWind,rbAir;uniform float lean;
uniform vec2 size;uniform float lift;varying vec2 vAt;varying float vSeed;attribute vec4 card;
void main(){
  vAt=position.xy;vSeed=card.w;
  vec4 foot=modelMatrix*vec4(card.xyz,1.);
  vec3 toEye=cameraPosition-foot.xyz;toEye.y=0.;toEye=normalize(toEye);
  vec3 side=vec3(toEye.z,0.,-toEye.x);
  float scale=length(modelMatrix[0].xyz);
  vec3 world=foot.xyz+(side*position.x*size.x*.5+vec3(0.,1.,0.)*(position.y*size.y+lift))*scale*(.8+.35*fract(card.w*7.3));
  world.xz+=${air}*lean*(world.y-foot.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
function cards(rows){
  const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
  g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('card',new THREE.InstancedBufferAttribute(new Float32Array(rows.flat()),4));
  g.instanceCount=rows.length;
  return g;
}

export function createFlame(own,{width=.62,height=.92,gain=.60}={}){
  const uniforms={...wind,time:{value:0},size:{value:new THREE.Vector2(width,height)},lift:{value:0},lean:{value:.17},gain:{value:gain}};
  const material=own(new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,...addLight,vertexShader:upright('rbWind.xy*rbWind.w'),fragmentShader:`
    uniform float time,gain;varying vec2 vAt;varying float vSeed;${noise}
    void main(){
      float x=vAt.x,y=vAt.y,t=time*1.15+vSeed*13.;
      float sway=(rbNoise(vec2(vSeed*9.,y*1.7-t*1.4))-.5)*1.15*y+(rbNoise(vec2(x*2.+vSeed,y*4.2-t*2.8))-.5)*.42*sqrt(y);
      float px=x+sway;
      float reach=.70*pow(max(0.,1.-y),.62)*(.42+.58*smoothstep(0.,.16,y));
      float body=1.-abs(px)/max(reach,.001);
      float lick=rbFbm(vec2(px*3.4+vSeed*5.,y*2.5-t*2.35));
      float split=rbFbm(vec2(px*6.5-vSeed*3.,y*3.6-t*3.3));
      float v=body*.95+(lick-.50)*(1.05+2.0*y)+(split-.5)*.85*y;
      v*=smoothstep(0.,.05,y);
      float edge=smoothstep(.10,.42,v);
      if(edge<=.002)discard;
      float core=smoothstep(.42,1.05,v)*(1.-.62*y);
      vec3 c=mix(vec3(.84,.075,.006),vec3(2.1,.46,.038),smoothstep(.16,.66,v));
      c=mix(c,vec3(3.3,1.32,.24),core);
      gl_FragColor=vec4(c*edge*(1.-.55*smoothstep(.55,1.,y))*gain,1.);
    }`}));
  const flame=new THREE.Mesh(own(cards([[0,0,.04,.13],[-.11,.0,-.05,.41],[.12,.01,-.03,.77],[.02,.02,-.10,.92]])),material);
  flame.frustumCulled=false;flame.raycast=()=>{};flame.name='REBIRTH flame';
  return {mesh:flame,update(t){uniforms.time.value=t;}};
}

export function createEmbers(own,count=46){
  const g=own(new THREE.BufferGeometry()),seed=new Float32Array(count*4);
  for(let i=0;i<count*4;i++)seed[i]=seeded(i,5,301);
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));
  g.setAttribute('seed',new THREE.BufferAttribute(seed,4));
  const uniforms={...wind,time:{value:0},px:{value:720}};
  const material=own(new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,...addLight,vertexShader:`
    uniform vec4 rbAir;uniform float time,px;attribute vec4 seed;varying float vHeat;
    void main(){
      float life=fract(time*(.10+.16*seed.x)+seed.y),h=life*(1.1+2.6*seed.z);
      float a=seed.w*6.283,r=.05+.20*seed.x+life*life*.55;
      vec3 p=vec3(cos(a)*r+sin(h*2.7+seed.y*20.+time*.7)*.16*life,.22+h,sin(a)*r+cos(h*2.2+seed.x*20.)*.14*life);
      vHeat=(1.-life)*(1.-life)*smoothstep(0.,.06,life)*(.55+.45*sin(time*9.*(1.+seed.z)+seed.w*30.));
      vec4 at=modelMatrix*vec4(p,1.);
      at.xz+=rbAir.zw*h*(.18+.48*life)*length(modelMatrix[0].xyz);
      vec4 v=viewMatrix*at;gl_Position=projectionMatrix*v;
      gl_PointSize=max(1.2,px*.0085*(.5+seed.z)/-v.z);
    }`,fragmentShader:`varying float vHeat;void main(){vec2 d=gl_PointCoord-.5;float a=(1.-smoothstep(.1,.5,length(d)));gl_FragColor=vec4(vec3(7.,2.3,.42)*vHeat*a,1.);}`}));
  const points=new THREE.Points(g,material);points.frustumCulled=false;points.raycast=()=>{};points.name='REBIRTH embers';
  return {mesh:points,update(t){uniforms.time.value=t;}};
}

// Chimney smoke and pot steam: soft columns that take the evening's own light.
export function createPlume(own,look,{width=1.1,height=4.2,strength=.5,speed=.5,lean=.5}={}){
  const uniforms={...wind,time:{value:0},size:{value:new THREE.Vector2(width,height)},lift:{value:0},strength:{value:strength},speed:{value:speed},lean:{value:lean*.85},air:look.fog.fogColor,glow:look.fog.fogGlow};
  const material=own(new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:upright('rbAir.zw'),fragmentShader:`
    uniform float time,strength,speed;uniform vec3 air,glow;varying vec2 vAt;varying float vSeed;${noise}
    void main(){
      float y=vAt.y,t=time*speed+vSeed*17.;
      float drift=(rbNoise(vec2(vSeed,y*2.1-t*.55))-.5)*.7*y;
      float x=vAt.x-drift,w=.10+.46*pow(y,.72);
      float shape=exp(-x*x/(w*w)*1.7);
      float curl=rbFbm(vec2(x*2.6/(.35+y),y*4.4-t*1.1)+vSeed*4.);
      float a=shape*smoothstep(.26,.82,curl+.18*(1.-y))*smoothstep(0.,.05,y)*pow(1.-y,1.25)*strength;
      if(a<.004)discard;
      vec3 c=air*1.35+glow*(.35+.65*curl)*.75;
      gl_FragColor=vec4(c,a);
    }`}));
  const mesh=new THREE.Mesh(own(cards([[0,0,0,.21],[.06,.05,.05,.68]])),material);
  mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=4;mesh.name='REBIRTH plume';
  return {mesh,update(t){uniforms.time.value=t;}};
}
