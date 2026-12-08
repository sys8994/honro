import {THREE} from '../characters/world-api.mjs';
import {cloudPixels,mountainBand,mountainPixels,skylinePixels,starPixels} from './world3d-sky-art.mjs';
import {buildWorldHorizon} from './world3d-horizon.mjs';

const vertexShader=`
varying vec3 worldRay;
void main() {
  // Reconstruct the world ray from the actual perspective, including off-axis
  // camera impulses. Camera translation never enters this calculation.
  vec2 xy=(position.xy+projectionMatrix[2].xy)/
    vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  worldRay=vec3(xy,-1.0)*mat3(viewMatrix);
  gl_Position=vec4(position.xy,1.0,1.0);
}
`;

const fragmentShader=`
varying vec3 worldRay;
uniform vec3 zenith,horizon,air,ridgeTint,ridgeShade,ridgeMist,accent,lightTint,lightDirection;
uniform vec3 sunDirection,moonDirection,glowDirection;
uniform sampler2D skyline,mountains,clouds,stars;
uniform vec3 skyWeights;
uniform vec2 ridgeShape;
uniform float cloudTime,openSky,warmth,moonPhase,spiritSight,spiritTime;
uniform vec4 weatherSky; // cloud threshold, cloud opacity, mist, halo spread
const float PI=3.14159265;

float disk(vec3 delta,float radius) {
  float distanceToCenter=length(delta);
  float edge=max(.0004,fwidth(distanceToCenter)*.65);
  return 1.0-smoothstep(radius-edge,radius+edge,distanceToCenter);
}

vec3 mountain(vec3 behind,float top,float elevation,float depth,float band,float u,
  float reliefLight,float ember,float width) {
  float coverage=1.-smoothstep(top-width,top+width,elevation);
  if(coverage<=0.)return behind;
  float downhill=clamp((top-elevation)/(top+.128),0.,1.);
  vec4 mask=texture2D(mountains,vec2(u,(band+.045+downhill*.91)/3.));
  float face=clamp(.47+(mask.r-.5)*(.93+reliefLight),.08,.91);
  float woods=smoothstep(.25,.77,mask.b);
  vec3 land=mix(ridgeShade,ridgeTint,face);
  land*=.67+.67*woods;
  vec3 stone=mix(ridgeShade,ridgeMist,.36+face*.36);
  land=mix(land,stone,mask.g*(.37+depth*.56));
  land=mix(land,accent*.37,ember*warmth*(.12+face*.27));
  float distanceMist=1.-depth;
  float valleyMist=smoothstep(.31,.97,downhill)*(.38+mask.a*.37);
  land=mix(land,ridgeMist,clamp(distanceMist*(.63+weatherSky.z*.34)+valleyMist,0.,.96));
  return mix(behind,land,coverage);
}

void main() {
  if(openSky<.5) {
    gl_FragColor=vec4(mix(air,vec3(.13,.043,.062),spiritSight*.68),1.);
  } else {
    vec3 ray=normalize(worldRay);
    float elevation=asin(clamp(ray.y,-1.,1.));
    vec2 horizontal=ray.xz/max(length(ray.xz),.00001);
    float bearing=atan(horizontal.y,horizontal.x+1e-8)/(2.0*PI);
    vec3 color=mix(horizon,zenith,pow(max(ray.y,0.),.52));
    color=mix(color,air,smoothstep(.015,.27,-elevation));
    float facing=dot(horizontal,normalize(glowDirection.xz));
    float ember=pow(max(.0,facing),3.)*exp(-abs(elevation-.034)*4.8);
    color=mix(color,accent,ember*warmth);

    vec3 bodies=vec3(0.);
    if(skyWeights.z>.001 && elevation>0.) {
      float light=texture2D(stars,vec2(bearing,elevation/PI)).r;
      bodies+=vec3(.63,.74,.87)*light*skyWeights.z*smoothstep(.05,.29,elevation)*.31;
    }
    float haloSpread=weatherSky.w;
    float sunHalo=0., moonHalo=0.;
    if(skyWeights.x>.001) {
      vec3 offset=ray-sunDirection;
      sunHalo=skyWeights.x*exp(-length(offset)*mix(15.,6.,haloSpread));
      bodies+=lightTint*(sunHalo*.23+skyWeights.x*disk(offset,.0115)*.77*(1.-haloSpread));
    }
    if(skyWeights.y>.001) {
      vec3 offset=ray-moonDirection;
      moonHalo=skyWeights.y*exp(-length(offset)*mix(27.,9.,haloSpread));
      vec3 east=normalize(cross(vec3(0.,1.,0.),moonDirection));
      vec2 face=vec2(dot(offset,east),dot(offset,cross(moonDirection,east)))/.0105;
      float terminator=(1.-2.*moonPhase)*sqrt(max(0.,1.-face.y*face.y));
      float phase=smoothstep(terminator-.04,terminator+.04,face.x);
      float seas=.15*exp(-14.*dot(face+vec2(.20,-.24),face+vec2(.20,-.24)))+
        .20*exp(-9.*dot(face-vec2(.34,-.22),face-vec2(.34,-.22)));
      bodies+=vec3(.76,.86,1.)*(moonHalo*.085+
        skyWeights.y*disk(offset,.0105)*phase*(.66-seas)*(1.-haloSpread));
    }
    if(elevation>.005) {
      // The same cloud mask attenuates stars, discs and the bright halo core.
      vec2 uv=ray.xz/(ray.y+.29)*vec2(.36,.53)+vec2(.22,.68);
      uv+=vec2(cloudTime,-.31*cloudTime);
      float broad=texture2D(clouds,uv).r;
      float tendrils=texture2D(clouds,uv*1.76+vec2(.23,.14)).r;
      float density=broad*.77+tendrils*.23;
      float layer=smoothstep(.005,.15,elevation);
      float cloud=smoothstep(weatherSky.x,weatherSky.x+.18,density);
      float cover=cloud*layer*weatherSky.y;
      vec3 litCloud=mix(zenith,horizon,.53);
      litCloud=mix(litCloud,accent,warmth*ember*(.25+broad*.44));
      litCloud=mix(litCloud,zenith*.81,smoothstep(.43,.63,broad)*.55);
      float lining=cloud*(1.-cloud)*layer*(1.-haloSpread);
      litCloud+=(lightTint*sunHalo*.26+vec3(.58,.70,.86)*moonHalo*.22)*lining;
      color=mix(color,litCloud,cover);
      bodies*=1.-cloud*layer*mix(.64,.995,weatherSky.y);
    }
    color+=bodies;

    if(elevation<.36) {
      float u=bearing+ridgeShape.x;
      vec3 peaks=texture2D(skyline,vec2(u,.5)).rgb;
      vec3 height=(peaks*18.-2.)*(PI/180.)*ridgeShape.y;
      float edge=max(.00065,fwidth(elevation)*.84);
      float reliefLight=dot(lightDirection.xz,vec2(-horizontal.y,horizontal.x));
      color=mountain(color,height.b,elevation,.33,2.,u,reliefLight,ember,edge);
      color=mountain(color,height.g,elevation,.58,1.,u,reliefLight,ember,edge);
      color=mountain(color,height.r,elevation,.86,0.,u,reliefLight,ember,edge);
      color=mix(color,air,smoothstep(.11,.38,-elevation));
    }
    if(spiritSight>.5){
      // World-anchored, slow-moving red veils. No camera-space flash or blur.
      float drift=spiritTime*.12;
      float warp=sin(bearing*38.+elevation*10.+drift)*.045;
      float veins=texture2D(clouds,vec2(bearing*3.+warp+drift*.012,elevation*.9+warp)).r;
      float bands=smoothstep(.35,.76,veins);
      vec3 blood=mix(vec3(.065,.012,.023),vec3(.46,.068,.038),bands);
      float glow=pow(max(0.,sin(bearing*16.+elevation*12.+drift)),7.);
      blood+=vec3(.095,.022,.012)*glow;
      color=mix(color,blood,.66*smoothstep(-.25,.35,elevation)+.22);
    }
    gl_FragColor=vec4(color,1.);
  }
  #include <colorspace_fragment>
}
`;

// Keep the small, deterministic source rasters in memory. Each mounted
// scene owns and releases its own WebGL textures.
let sourcePixels;
function texture(data,width,height,format,wrapT=THREE.ClampToEdgeWrapping,mipmaps=false){
  const result=new THREE.DataTexture(data,width,height,format);
  result.wrapS=THREE.RepeatWrapping;
  result.wrapT=wrapT;
  result.magFilter=THREE.LinearFilter;
  result.minFilter=mipmaps?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;
  result.generateMipmaps=mipmaps;
  result.needsUpdate=true;
  return result;
}

let canopyLoad;
export function prepareForestCanopy(){
  if(!canopyLoad){
    const loader=new THREE.ImageLoader();
    const maps=['canopy-albedo','canopy-normal-ao'].map(role=>
      loader.loadAsync(new URL('../assets/world3d/forest/'+role+'.webp',import.meta.url).href));
    canopyLoad=Promise.all(maps).then(([albedo,detail])=>{
      const canvas=document.createElement('canvas');
      const size=128;
      canvas.width=canvas.height=size;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(albedo,0,0,size,size);
      const leaves=ctx.getImageData(0,0,size,size).data;
      ctx.clearRect(0,0,size,size);
      ctx.drawImage(detail,0,0,size,size);
      const occlusion=ctx.getImageData(0,0,size,size).data;
      // Filter the same bake into the angular atlas. No new far-sky sample.
      function crown(u,v){
        const x=Math.floor(u*size)&(size-1),y=Math.floor(v*size)&(size-1);
        const i=(y*size+x)*4;
        return leaves[i+3]/255*(.29+.71*occlusion[i+2]/255);
      }
      return {albedo,detail,ridge:skylinePixels(2048,crown),mountains:mountainPixels(1024,crown)};
    }).catch(error=>{
      console.warn('Full 3D forest canopy maps unavailable',error);
      canopyLoad=null;
      return null;
    });
  }
  return canopyLoad;
}

function forestTexture(image,colorSpace){
  if(!image)return null;
  const texture=new THREE.Texture(image);
  texture.colorSpace=colorSpace;
  texture.flipY=false;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

export function createWorldSky(world,stage,packet,ground,art,forest,textures){
  sourcePixels??={
    cloud:cloudPixels(256),star:starPixels(2048,1024)};
  const uniforms={
    skyline:{value:texture(forest?.ridge??skylinePixels(2048),2048,1,THREE.RGBAFormat)},
    mountains:{value:texture(forest?.mountains??mountainPixels(1024),1024,mountainBand*3,THREE.RGBAFormat,THREE.ClampToEdgeWrapping,true)},
    clouds:{value:texture(sourcePixels.cloud,256,256,THREE.RedFormat,THREE.RepeatWrapping,true)},
    canopyAlbedo:{value:forestTexture(forest?.albedo,THREE.SRGBColorSpace)},
    canopyDetail:{value:forestTexture(forest?.detail,THREE.NoColorSpace)},
    forestReady:{value:!!forest},
    stars:{value:texture(sourcePixels.star,2048,1024,THREE.RedFormat)},
    zenith:{value:new THREE.Color()}, horizon:{value:new THREE.Color()},
    air:{value:new THREE.Color()}, ridgeTint:{value:new THREE.Color()},
    ridgeShade:{value:new THREE.Color()}, ridgeMist:{value:new THREE.Color()},
    accent:{value:new THREE.Color()}, lightDirection:{value:new THREE.Vector3()},
    lightTint:{value:new THREE.Color()}, skyWeights:{value:new THREE.Vector3()},
    sunDirection:{value:new THREE.Vector3()}, moonDirection:{value:new THREE.Vector3()},
    glowDirection:{value:new THREE.Vector3()}, ridgeShape:{value:new THREE.Vector2()},
    cloudTime:{value:0}, openSky:{value:1}, warmth:{value:0},moonPhase:{value:1},
    weatherSky:{value:new THREE.Vector4()},spiritSight:{value:0},spiritTime:{value:0},
  };
  const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    depthWrite:false,toneMapped:false});
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='360° sky and distant ridges';
  // Draw after opaque scenery (early depth rejection), before transparent
  // batches. This triangle cannot affect raycasts, depth or shadow bounds.
  mesh.renderOrder=1e6;
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  world.add(mesh);
  const exterior=buildWorldHorizon(world,packet,stage,uniforms,ground,art,textures);

  const tint=new THREE.Color(), mixValue=THREE.MathUtils.lerp, smooth=THREE.MathUtils.smoothstep;
  let cloudSpeed=0,lastTime;
  function body(target,left,right,mix,direction,isMoon){
    const a=left.backdrop.moon===isMoon,b=right.backdrop.moon===isMoon;
    if(a===b){
      target.copy(direction);
      return Number(a);
    }
    target.fromArray(a?left.direction:right.direction).normalize();
    const weight=a?1-mix:mix;
    // Keep the two bodies at their respective authored light bearings during
    // a crossfade. Fade a disk when the actual key light has moved away.
    return THREE.MathUtils.smoothstep(weight,.48,1)*
      THREE.MathUtils.smoothstep(target.dot(direction),.978,.9996);
  }
  return {
    look(left,right,mix,profile,{direction,fog,sun,hemisphere,indoors,weather,celestial,warm,tavern,outputColorSpace}){
      const a=left.backdrop,b=right.backdrop;
      uniforms.openSky.value=indoors||a.closed||b.closed?0:1;
      exterior.show(!!uniforms.openSky.value);
      uniforms.air.value.copy(fog);
      if(!uniforms.openSky.value)return;
      function palette(key,fallback){
        const color=uniforms[key].value;
        color.setHex(a[key]??a[fallback]).lerp(tint.setHex(b[key]??b[fallback]),mix);
        if(warm>0)color.lerp(tint.setHex(tavern[key]??tavern[fallback]),warm);
      }
      palette('zenith');palette('horizon');palette('ridgeTint');
      palette('ridgeShade','ridgeTint');palette('ridgeMist','horizon');
      uniforms.horizon.value.lerp(fog,.06+weather.mist*.30);
      uniforms.ridgeMist.value.lerp(fog,.28+weather.mist*.53);
      uniforms.accent.value.copy(sun.color);
      if(a.accent&&b.accent)palette('accent');
      uniforms.lightTint.value.copy(sun.color);
      uniforms.lightDirection.value.copy(direction);
      exterior.look(hemisphere,sun,outputColorSpace);
      let solar,lunar;
      if(celestial){
        const sd=uniforms.sunDirection.value.fromArray(celestial.sun);
        const md=uniforms.moonDirection.value.fromArray(celestial.lunar);
        uniforms.glowDirection.value.fromArray(celestial.sunDisk>0?celestial.sun:celestial.twilight);
        solar=celestial.sunDisk*smooth(sd.dot(direction),.91,.999)*(1-warm)+warm;
        if(warm>0)sd.lerp(direction,warm).normalize();
        // A soft moon can emerge before it becomes the dominant direction.
        lunar=celestial.moonDisk*mixValue(.22,1,smooth(md.dot(direction),.93,.999))*(1-warm);
        uniforms.moonPhase.value=celestial.phase;
      }else{
        solar=body(uniforms.sunDirection.value,left,right,mix,direction,false)*(1-warm)+warm;
        lunar=body(uniforms.moonDirection.value,left,right,mix,direction,true)*(1-warm);
        uniforms.glowDirection.value.copy(uniforms.sunDirection.value);
        uniforms.moonPhase.value=1;
      }
      uniforms.weatherSky.value.set(weather.cloud,weather.opacity,weather.mist,weather.halo);
      cloudSpeed=weather.speed;
      uniforms.skyWeights.value.set(solar*(1-weather.halo*.46),lunar*(1-weather.halo*.6),
        mixValue(a.stars,b.stars,mix)*(1-warm)*(1-weather.halo*.86));
      uniforms.warmth.value=mixValue(mixValue(a.warmth,b.warmth,mix),tavern?.warmth??0,warm);
      if(profile==='coast'){
        uniforms.ridgeShape.value.set(.39,.38);
      }else if(profile==='uncanny'){
        uniforms.ridgeShape.value.set(.48,.64);
      }else if(stage===5){
        uniforms.ridgeShape.value.set(.17,1.23);
        uniforms.ridgeTint.value.lerp(tint.setHex(0x6e7880),.13);
      }else{
        uniforms.ridgeShape.value.set(0,1);
      }
    },
    render(time,frozen,sight=false){
      uniforms.spiritSight.value=sight?1:0;
      uniforms.spiritTime.value=frozen?0:time;
      exterior.fogRange?.(world.fog.near,world.fog.far);
      const delta=frozen||lastTime===undefined?0:THREE.MathUtils.clamp(time-lastTime,0,.12);
      uniforms.cloudTime.value+=delta*.0024*cloudSpeed;
      lastTime=frozen?undefined:time;
    },
    detach(){
      mesh.removeFromParent();
      exterior.detach();
    },
    dispose(){
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      exterior.dispose();
      uniforms.skyline.value.dispose();
      uniforms.mountains.value.dispose();
      uniforms.clouds.value.dispose();
      uniforms.stars.value.dispose();
      uniforms.canopyAlbedo.value?.dispose();
      uniforms.canopyDetail.value?.dispose();
    },
  };
}
