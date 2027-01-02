import {THREE} from '../../characters/world-api.mjs';
import {fogGLSL} from './pipeline.mjs';
import {seaward} from './shore.mjs';

const asset=name=>new URL('../../assets/rebirth/sky/'+name,import.meta.url).href;
async function bitmap(name){
  const response=await fetch(asset(name));
  if(!response.ok)throw Error('하늘 그림을 읽지 못했습니다: '+name);
  return createImageBitmap(await response.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
}
export async function loadSky(){
  const [mountains,clouds,crowns]=await Promise.all(['mountains.webp','clouds.webp','crowns.webp'].map(bitmap));
  return {mountains,clouds,crowns};
}

// The light in the sky, before any ground, ridge or haze in front of it.
export const airGLSL=`
uniform vec3 zenith,middle,rim,glow,ember,cloudLit,cloudShade,sunDisk;
uniform vec3 skySun;
uniform vec4 cloudShape;      // coverage, density, drift, high cirrus
uniform float starlight,moonlight;
uniform vec3 moonAt;
uniform sampler2D cloudMap;
vec3 clearSky(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(rim,middle,1.-exp(-h*6.2));
  c=mix(c,zenith,smoothstep(.10,.86,pow(h,.72)));
  vec2 a=normalize(d.xz+1e-5),b=normalize(skySun.xz);
  float side=clamp(dot(a,b)*.5+.5,0.,1.);
  float low=exp(-h*4.4),lower=exp(-h*13.);
  c+=glow*pow(side,3.2)*low;
  c+=ember*pow(side,9.)*lower;
  float s=max(0.,dot(d,normalize(skySun)));
  c+=glow*(pow(s,24.)*.55+pow(s,160.)*1.1);
  float m=max(0.,dot(d,moonAt));
  c+=moonlight*(vec3(.10,.15,.26)*pow(m,10.)+vec3(.20,.27,.40)*pow(m,90.)+vec3(.5,.6,.8)*pow(m,900.));
  return c;
}
vec3 skyLight(vec3 d,bool fine){
  vec3 c=clearSky(d);
  if(d.y<=.004)return c;
  float s=max(0.,dot(d,normalize(skySun)));
  if(fine){
    c+=sunDisk*smoothstep(.99990,.99996,s);
    if(starlight>0.){
      vec3 q=d*170.;vec3 cell=floor(q);vec3 f=fract(q)-.5;
      float r=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
      float star=step(.9935,r)*(1.-smoothstep(.0,.34,length(f)))*(.35+1.4*fract(r*917.));
      c+=star*starlight*smoothstep(.10,.45,d.y);
    }
    if(moonlight>0.){
      // A disc a little larger than life, with the grey seas just readable.
      vec3 e=normalize(cross(vec3(0.,1.,0.),moonAt)),f=cross(moonAt,e);
      vec2 q=vec2(dot(d,e),dot(d,f))/.021;float r=length(q);
      if(r<1.1&&dot(d,moonAt)>0.){
        float seas=texture2D(cloudMap,q*.09+.37).g*.7+texture2D(cloudMap,q*.23+.11).r*.3;
        c=mix(c,vec3(3.6,3.9,4.2)*mix(.45,1.05,smoothstep(.25,.62,seas)),moonlight*(1.-smoothstep(.94,1.02,r)));
      }
    }
  }
  // Two sheets: thin streaks far above, broken strato below, lit from the sun's side.
  vec2 toward=normalize(skySun.xz);
  vec2 high=d.xz/(d.y+.16);
  float streak=texture2D(cloudMap,high*vec2(.085,.21)*mat2(.83,.56,-.56,.83)+cloudShape.z*.35).r;
  float veil=smoothstep(.40,.86,streak)*cloudShape.w*smoothstep(.02,.16,d.y);
  float sideLight=.35+.65*pow(clamp(dot(normalize(d.xz),toward)*.5+.5,0.,1.),2.);
  c=mix(c,mix(cloudShade*1.25,cloudLit,sideLight),veil*.62);
  vec2 uv=d.xz/(d.y+.085)*.052+vec2(cloudShape.z,.31);
  vec4 n=texture2D(cloudMap,uv),m=texture2D(cloudMap,uv*2.7+.37);
  float body=n.g*.72+m.g*.20+m.b*.08;
  float cover=1.-cloudShape.x;
  float a=smoothstep(cover-.10,cover+.17,body);
  float ahead=texture2D(cloudMap,uv+toward*.018).g*.72+m.g*.20+m.b*.08;
  float thick=smoothstep(cover,cover+.30,body);
  float edge=clamp(.5+(body-ahead)*5.2,0.,1.);
  float silver=pow(s,10.)*(1.-thick);
  vec3 cloud=mix(cloudShade,cloudLit,clamp(edge*(.35+.65*sideLight)*(1.-thick*.55)+silver,0.,1.));
  cloud=mix(cloud,clearSky(vec3(d.x,.03,d.z)),(1.-smoothstep(.015,.17,d.y))*.85);
  c=mix(c,cloud,a*cloudShape.y*smoothstep(.0,.05,d.y));
  return c;
}
`;

// Under the ground there is no sky: only air that loses itself, and at most one
// opening overhead. `zenith` is the light in that opening, `middle` the dark
// above the lamps, `rim` the far air, `glow` what falls from the opening.
const hollowGLSL=`
uniform float closed;
vec3 hollowAir(vec3 d,vec3 far_){
  vec3 c=mix(far_,rim,smoothstep(-.30,.10,d.y));
  c=mix(c,middle,smoothstep(.02,.55,d.y));
  float s=max(0.,dot(d,normalize(skySun)));
  c+=glow*(pow(s,5.)*.35+pow(s,40.)*.65)*smoothstep(.10,.5,d.y);
  return mix(c,zenith,smoothstep(.50,.86,d.y));
}`;
const vertexShader=`
varying vec3 worldRay;
void main(){
  vec2 xy=(position.xy+projectionMatrix[2].xy)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  worldRay=vec3(xy,-1.)*mat3(viewMatrix);
  gl_Position=vec4(position.xy,1.,1.);
}`;
const fragmentShader=`
varying vec3 worldRay;
uniform sampler2D mountainMap;
uniform vec3 ridgeAlbedo,ridgeSun,ridgeSky;
uniform vec4 ridgeHaze;       // extinction per metre, power, valley mist, lift
uniform float spiritSight;uniform vec4 rbSeaward;
${airGLSL}${fogGLSL}
const float PI=3.14159265;
void main(){
  vec3 d=normalize(worldRay);
  vec3 color=skyLight(d,true);
  float elevation=asin(clamp(d.y,-1.,1.))*180./PI+ridgeHaze.w;
  float u=atan(d.z,d.x)/(2.*PI)+.5;
  if(elevation<17.){
    vec2 uv=vec2(u,1.-(17.-max(elevation,-2.95))/20.);
    vec2 x=dFdx(uv),y=dFdy(uv);
    // Keep both the samples and the gradients adjacent across the panorama
    // seam. Anisotropic filtering can span the atlas even with corrected LOD.
    if(max(abs(x.x),abs(y.x))>.5)uv.x-=step(.5,uv.x);
    if(abs(x.x)>.5)x.x-=sign(x.x);
    if(abs(y.x)>.5)y.x-=sign(y.x);
    vec4 m=textureGrad(mountainMap,uv,x*.8,y*.8);
    float far_=textureLod(mountainMap,uv,0.).b*255.;
    float solid=1.-smoothstep(251.,254.,m.b*255.);
    solid*=1.-rbSeaward.w*smoothstep(rbSeaward.z,min(1.,rbSeaward.z+.42),dot(normalize(d.xz+1e-5),rbSeaward.xy));
    if(solid>0.){
      float metres=exp(5.438+4.1087*min(far_,250.)/250.);
      vec3 land=ridgeAlbedo*(ridgeSky*m.g*1.5+ridgeSun*m.r*1.0);
      float haze=1.-exp(-pow(metres*ridgeHaze.x,ridgeHaze.y));
      // Mist pools at the foot of every rank of hills.
      haze=max(haze,ridgeHaze.z*(1.-smoothstep(-1.,2.6,elevation))*smoothstep(200.,900.,metres));
      // The painting ends three degrees down. Seen from a height, the valleys below it are full of mist.
      haze=max(haze,1.-smoothstep(-5.,-1.6,elevation));
      vec3 air=mix(fogRadiance(d),clearSky(vec3(d.x,.06,d.z)),smoothstep(700.,7000.,metres)*.75);
      land=mix(land,air,clamp(haze,0.,elevation<-1.6?1.:.985));
      color=mix(color,land,solid);
    }
  }
  color=mix(color,dot(color,vec3(.33))*vec3(1.1,.42,.5),spiritSight*.6);
  gl_FragColor=vec4(color,1.);
}`;

// Light arriving from every direction: the same sky, with dark wooded hills
// around the horizon and the earth below. Drifting cloud is left out: the
// filtered light must not depend on when it was filtered.
const environmentShader=`
varying vec3 worldRay;
uniform vec3 earth,woods;
${airGLSL}
void main(){
  vec3 d=normalize(worldRay);
  vec3 up=clearSky(normalize(vec3(d.x,max(d.y,.01),d.z)));
  vec3 low=mix(woods,earth,(1.-smoothstep(-.35,-.02,d.y)));
  gl_FragColor=vec4(min(mix(low,up,smoothstep(.06,.26,d.y)),vec3(6.)),1.);
}`;

// The two shaders of a chapter that goes underground: the same sky while
// `closed` is 0, nothing of it at 1.
const hollowSky=source=>source.replace('const float PI=3.14159265;',hollowGLSL+'\nconst float PI=3.14159265;')
  .replace('  vec3 color=skyLight(d,true);',`  if(closed>.995){gl_FragColor=vec4(hollowAir(d,fogRadiance(d)),1.);return;}
  vec3 color=skyLight(d,true);`)
  .replace('  gl_FragColor=vec4(color,1.);',`  if(closed>0.)color=mix(color,hollowAir(d,fogRadiance(d)),closed);
  gl_FragColor=vec4(color,1.);`);
const hollowEnvironment=environmentShader.replace('void main(){',hollowGLSL+'\nvoid main(){')
  .replace('  gl_FragColor=',`  // One side of a hall is always nearer to its light than the other.
  if(closed>0.){
    float s=dot(d,normalize(skySun))*.5+.5,w=dot(d,normalize(vec3(-skySun.x,-.55*length(skySun.xz)-.05,-skySun.z)))*.5+.5;
    vec3 hall=mix(mix(earth,rim,smoothstep(-.75,.05,d.y)),middle,smoothstep(.0,.8,d.y))+glow*pow(s,4.)+ember*pow(w,5.);
    low=mix(low,hall,closed);up=mix(up,hall,closed);
  }
  gl_FragColor=`);
export function createRebirthSky(world,art,shared,hollow=false){
  const repeat=(image,mips=true)=>{
    const t=new THREE.Texture(image);
    t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.colorSpace=THREE.NoColorSpace;
    t.minFilter=mips?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.magFilter=THREE.LinearFilter;
    t.anisotropy=4;t.flipY=false;t.needsUpdate=true;
    return t;
  };
  const uniforms={...shared.sky,...shared.fog,...seaward,spiritSight:{value:0}};
  uniforms.mountainMap={value:repeat(art.mountains)};
  uniforms.cloudMap.value=repeat(art.clouds);uniforms.cloudMap.value.wrapT=THREE.RepeatWrapping;
  // createImageBitmap rows run downwards: row 0 is the top of the panorama.
  const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader:(hollow?hollowSky(fragmentShader):fragmentShader).replace('1.-(17.-max(elevation,-2.95))/20.','(17.-max(elevation,-2.95))/20.'),
    depthWrite:false,toneMapped:false,fog:false});
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='REBIRTH sky';mesh.renderOrder=1e6;mesh.frustumCulled=false;mesh.raycast=()=>{};
  world.add(mesh);
  let previous;
  return {
    look(){},
    render(time,frozen,sight=false){
      uniforms.spiritSight.value=sight?1:0;
      const delta=frozen||previous===undefined?0:THREE.MathUtils.clamp(time-previous,0,.12);
      shared.sky.cloudShape.value.z+=delta*.00042;
      previous=frozen?undefined:time;
    },
    detach(){mesh.removeFromParent();},
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();uniforms.mountainMap.value.dispose();uniforms.cloudMap.value.dispose();},
  };
}

// Image-based light. Each mood is filtered once; the walk out of the yard
// cross-fades the two filtered maps in place, so no frame pays for a rebuild.
export function createSkyEnvironment(renderer,shared,moods,hollow=false){
  const generator=new THREE.PMREMGenerator(renderer);
  const box=new THREE.Mesh(new THREE.SphereGeometry(10,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false,
    uniforms:{...shared.sky,earth:{value:new THREE.Color()},woods:{value:new THREE.Color()}},
    vertexShader:'varying vec3 worldRay;void main(){worldRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:hollow?hollowEnvironment:environmentShader}));
  const stage=new THREE.Scene();stage.add(box);
  const filtered=moods.map(({apply,earth,woods})=>{
    apply();
    box.material.uniforms.earth.value.copy(earth);box.material.uniforms.woods.value.copy(woods);
    return generator.fromScene(stage,.012,.1,40);
  });
  generator.dispose();
  if(filtered.length===1)return {texture:filtered[0].texture,blend(){},dispose(){
    filtered[0].dispose();box.geometry.dispose();box.material.dispose();
  }};
  const {width,height,texture}=filtered[0];
  const mixed=new THREE.WebGLRenderTarget(width,height,{type:texture.type,format:texture.format,colorSpace:texture.colorSpace,
    minFilter:texture.minFilter,magFilter:texture.magFilter,generateMipmaps:false,depthBuffer:false});
  mixed.texture.mapping=THREE.CubeUVReflectionMapping;mixed.texture.name='PMREM.cubeUv';mixed.texture.isPMREMTexture=true;
  mixed.scissorTest=false;
  const material=new THREE.ShaderMaterial({uniforms:{a:{value:filtered[0].texture},b:{value:filtered[0].texture},t:{value:0}},
    vertexShader:'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 at;uniform sampler2D a,b;uniform float t;void main(){gl_FragColor=mix(texture2D(a,at),texture2D(b,at),t);}',
    depthTest:false,depthWrite:false,fog:false,toneMapped:false});
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const quad=new THREE.Mesh(geometry,material),screen=new THREE.Scene(),camera=new THREE.Camera();
  quad.frustumCulled=false;screen.add(quad);
  let shown=-1;
  function blend(t){
    t=Math.round(t*240)/240;
    if(t===shown)return;
    shown=t;const i=Math.min(filtered.length-2,Math.floor(t));
    material.uniforms.a.value=filtered[i].texture;material.uniforms.b.value=filtered[i+1].texture;material.uniforms.t.value=t-i;
    const target=renderer.getRenderTarget(),{autoClear}=renderer;
    renderer.autoClear=true;
    renderer.setRenderTarget(mixed);renderer.render(screen,camera);
    renderer.setRenderTarget(target);renderer.autoClear=autoClear;
  }
  blend(0);
  return {texture:mixed.texture,blend,dispose(){
    for(const t of filtered)t.dispose();
    mixed.dispose();material.dispose();geometry.dispose();box.geometry.dispose();box.material.dispose();
  }};
}
