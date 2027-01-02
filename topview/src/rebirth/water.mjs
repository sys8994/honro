import {THREE} from '../../characters/world-api.mjs';
import {waterNoiseGlsl} from '../world3d-water-noise.mjs';
import {wind} from './foliage.mjs';
import {glintGLSL,glints} from './glints.mjs';

// Mountain stream over the compiled water surface: its depth, shoreline,
// current and impact fields drive ripples, clarity and foam. The stream runs
// in a cut: low reflections meet dark banks, only steep ones find the sky.
// `falls` (PASS.falls) names the drop that m1/falls.mjs draws itself. Other
// rivers name the feet of their falls: [x,y,strength,radius], at most eight.
// The scene's alpha tells the screen-space shade how much a surface takes. It
// reads the bed below, so the water that covers it takes that away again.
export const overWater={blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
// Light added to the picture. The frame's alpha tells how much a surface may be darkened in its creases, and light has no say in that:
// plain additive blending adds to it over the whole square of a mote.
export const addLight={blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
const feet=8;
// Ambient light is measured for the ground. What a river mirrors is the sky itself.
export const mirror={rbMirror:{value:1}};
// `water` gives a river its own colour over the shallows and in the depth, and
// `open` 0..1: how much of the low sky its banks leave free. `glass` (act1/mere.mjs)
// is a picture of what stands round it: still water shows that and nothing else.
export function waterMaterial(falls=null,plunges=[],{shallow=[.016,.023,.020],deep=[.004,.009,.010],open=0,glass=null}={}){
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2,metalness:0,transparent:true,depthWrite:false,...overWater});
  material.name='REBIRTH water';
  material.customProgramCacheKey=()=>falls?'rebirth-water-m1':glass?'rebirth-water-glass':'rebirth-water';
  const uniforms=falls?{rbFall:{value:new THREE.Vector4(falls.lip[0],falls.lip[1],falls.foot[0],falls.foot[1])},rbFoot:{value:falls.foot[2]}}:
    {rbPlunges:{value:Array.from({length:feet},(_,i)=>new THREE.Vector4(...plunges[i]??[0,0,0,1]))},rbShallow:{value:new THREE.Color(...shallow)},rbDeep:{value:new THREE.Color(...deep)},rbOpen:{value:open}};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind,uniforms,falls?{}:{...mirror,...glints},glass??{});
    shader.vertexShader=`attribute vec4 terrainField;attribute vec2 waterCurrent,waterVelocity;attribute float waterShore,waterImpact;
      varying vec4 vRbFlow;varying vec4 vRbWater;varying vec3 vRbAt,vRbUp;\n`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vRbFlow=vec4(waterVelocity,waterCurrent);vRbWater=vec4(max(terrainField.w,0.),waterShore,waterImpact,0.);vRbAt=(modelMatrix*vec4(position,1.)).xyz;vRbUp=mat3(modelMatrix)*normal;`);
    shader.fragmentShader=`uniform vec4 rbWind;${falls?'uniform vec4 rbFall;uniform float rbFoot;':glintGLSL.head+'uniform float rbMirror,rbOpen;uniform vec3 rbShallow,rbDeep;uniform vec4 rbPlunges['+feet+'];'}varying vec4 vRbFlow;varying vec4 vRbWater;varying vec3 vRbAt,vRbUp;${glass?`uniform sampler2D rbGlass;uniform mat4 rbGlassAt;uniform float rbGlassLevel;uniform vec4 rbRings[${glass.rbRings.value.length}];`:''}
      ${waterNoiseGlsl}
      // Threads of a fall, read along one axis of the world: a direction taken from each face would shear them far from the origin.
      float rbThreads(float u,float fall){return waterNoise(vec2(u*8.3,fall*.42))*.30+waterNoise(vec2(u*23.,fall*.9))*.40+waterNoise(vec2(u*51.,fall*2.2))*.30;}
      float rbWave(vec2 p){return waterNoise(p)*.66+waterNoise(p*2.7+7.7)*.34;}
      // Height of a patch that travels with the current; two phases hide its reset.
      float rbRipple(vec2 at,vec2 velocity,float t){
        const float span=1.6;
        float a=fract(t/span),b=fract(a+.5),w=1.-abs(a*2.-1.);
        return mix(rbWave((at-velocity*b*span)*3.1+5.3),rbWave((at-velocity*a*span)*3.1),w);
      }
      // Foam is drawn out along the current: the same froth smeared downstream.
      float rbLace(vec2 at,vec2 velocity,vec2 along,float t){
        const float span=2.1;
        float a=fract(t/span),b=fract(a+.5),w=1.-abs(a*2.-1.),s=0.;
        // The squares of the noise may not lie along the stream: turned, and bent differently from pace to pace.
        const mat2 turn=mat2(.81,.59,-.59,.81);at=turn*at+vec2(waterNoise(at*1.7+4.),waterNoise(at*1.7+9.))*.42;velocity=turn*velocity;along=turn*along;
        for(int i=0;i<6;i++){
          vec2 p=at+along*(float(i)-2.5)*.115;
          s+=mix(waterNoise((p-velocity*b*span)*10.5+3.1),waterNoise((p-velocity*a*span)*10.5),w);
        }
        return s*.16667;
      }\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float rbT=rbWind.z,rbDepth=vRbWater.x,rbShore=clamp(vRbWater.y,0.,1.),rbSpeed=length(vRbFlow.xy),rbRough=clamp(vRbFlow.w,0.,1.),rbHit=clamp(vRbWater.z,0.,1.);
        ${falls?passFlow:riverFlow}
        float h0=rbRipple(vRbAt.xz,rbMove,rbT),hx=rbRipple(vRbAt.xz+vec2(e,0.),rbMove,rbT),hz=rbRipple(vRbAt.xz+vec2(0.,e),rbMove,rbT);
        vec2 rbTilt=vec2(h0-hx,h0-hz)/e*rbSwell*.30;
        rbTilt/=1.+length(vRbAt-cameraPosition)*.035;
        ${glass?stirred(glass.rbRings.value.length):''}
        ${foam(falls)}${glass?'if(rbHere>.5){rbFoam=0.;diffuseColor.rgb=body;diffuseColor.a=mix(.80,.985,clear)*rbEdge;}else rbFoam*=smoothstep(.04,.30,rbSpeed);':''}`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        {vec3 up=normalize((viewMatrix*vec4(rbTilt.x,1.,rbTilt.y,0.)).xyz);normal=normalize(mix(normal,up,.92-.5*rbSteep));}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.17+.10*rbSwell,.85,max(rbFoam,rbSteep*.6));')
      .replace('#include <aomap_fragment>',`
        {
          vec3 away=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          reflectedLight.indirectSpecular*=${falls?'mix(.15,.40,smoothstep(.30,.98,away.y))':'rbMirror*mix(mix(.55,1.5,rbOpen),1.,smoothstep(.06,.50,away.y))'};
          // The moon lies on moving water as threads, not as a plate.
          float peak=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));
          vec2 aside=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])),place=vec2(dot(vRbAt.xz,aside),dot(vRbAt.xz,vec2(-aside.y,aside.x)));
          float thread=waterNoise(vec2(place.x*3.1+rbT*.12,place.y*15.-rbT*.75))*.62+waterNoise(vec2(place.x*8.3-rbT*.2,place.y*38.+rbT*1.2))*.38;
          reflectedLight.directSpecular*=smoothstep(.58,.78,thread+(h0-.5)*.35)*1.15/(1.+peak*1.1)*mix(.30,1.,smoothstep(.02,.14,rbSpeed)); // still water has nothing to break it on
          ${falls?'':glintGLSL.light}
          ${glass?reflected:''}
        }`)
      .replace('#include <opaque_fragment>',`
        {float facing=1.-saturate(dot(normal,normalize(vViewPosition)));diffuseColor.a=max(diffuseColor.a,(.04+.80*pow(facing,4.5))*rbEdge*(1.-rbSteep));}
        #include <opaque_fragment>`);
  };
  return material;
}

// Rings run out from every step taken in it, and lie down again.
// The picture belongs to one level: other water of the same land (a brook, a field) keeps its own look.
const stirred=count=>`
  float rbHere=1.-step(.12,abs(vRbAt.y-rbGlassLevel));
  rbTilt*=mix(1.,.16,rbHere);
  for(int i=0;i<${count};i++){
    vec4 q=rbRings[i];if(q.w<.004)continue;
    vec2 d=vRbAt.xz-q.xy;float l=length(d),k=l-q.z*1.15-.10,wide=.28+q.z*.22;
    rbTilt+=d/(l+.02)*sin(k*15./(1.+q.z*.35))*exp(-k*k/(wide*wide))*q.w*.30/(1.+l*.35);
  }`;
// The picture is held a little darker than what it shows, and clearest where the eye looks along the water.
const reflected=`
          if(rbHere>.5){
          vec4 seen=rbGlassAt*vec4(vRbAt,1.);
          vec2 pull=(viewMatrix*vec4(rbTilt.x,0.,rbTilt.y,0.)).xy;
          vec3 glass=texture2D(rbGlass,seen.xy/seen.w+vec2(pull.x,pull.y)*.42).rgb;
          float along=1.-saturate(dot(normalize(vViewPosition),normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));
          reflectedLight.indirectSpecular=glass*mix(.46,.94,pow(along,2.2));reflectedLight.directSpecular*=.12;}else reflectedLight.directSpecular*=smoothstep(.12,.60,rbSpeed);`;

// The pass has its own falling sheets and plunge pool.
const passFlow=`
  vec3 rbFace=normalize(cross(dFdx(vRbAt),dFdy(vRbAt)));
  float rbSteep=1.-smoothstep(.52,.86,abs(rbFace.y));
  vec2 rbLine=rbFall.zw-rbFall.xy,rbFrom=vRbAt.xz-rbFall.xy;
  float rbAlong=dot(rbFrom,rbLine)/max(dot(rbLine,rbLine),1e-3),rbOff=length(rbFrom-rbLine*clamp(rbAlong,0.,1.));
  // The great fall has its own sheets; here only its wet rock remains.
  float rbOwn=(1.-smoothstep(2.6,3.4,rbOff))*smoothstep(-.22,-.02,rbAlong)*(1.-smoothstep(.96,1.04,rbAlong))*smoothstep(.06,.40,vRbAt.y-rbFoot);
  float rbPlunge=exp(-dot(vRbAt.xz-rbFall.zw,vRbAt.xz-rbFall.zw)*.34)*(1.-rbOwn);
  rbHit=rbPlunge;
  vec2 rbCalm=vec2(.05,.13),rbMove=vRbFlow.xy+rbCalm+normalize(rbFrom-rbLine+1e-3)*rbPlunge*.8;
  float e=.045,rbSwell=.10+.30*smoothstep(0.,1.4,rbSpeed)+.30*rbRough+.55*rbHit;`;
// A long fall is read from the smoothed slope, so its threads run on from face to face; a low step only from its own face.
const faceOf=`vec3 rbFace=normalize(cross(dFdx(vRbAt),dFdy(vRbAt)));rbFace*=sign(rbFace.y+1e-6);rbFace=normalize(mix(normalize(vRbUp+vec3(0.,1e-5,0.)),rbFace,.55));`;
const riverFlow=`
  ${faceOf}
  float rbSteep=1.-smoothstep(.52,.86,abs(rbFace.y)),rbOwn=0.,rbPlunge=0.;
  vec2 rbAway=vec2(0.);
  for(int i=0;i<${feet};i++){
    vec2 d=vRbAt.xz-rbPlunges[i].xy;float k=rbPlunges[i].z*exp(-dot(d,d)/(rbPlunges[i].w*rbPlunges[i].w));
    rbPlunge+=k;rbAway+=d/(length(d)+.01)*k;
  }
  rbHit=min(1.,rbPlunge);
  vec2 rbCalm=vec2(.045*sin(rbT*.21)+.05,.04),rbMove=vRbFlow.xy+rbCalm+rbAway*.8;
  float e=.045,rbSwell=.10+.34*smoothstep(0.,1.4,rbSpeed)+.38*rbRough+.42*rbHit;`;
const foam=falls=>`
  float lace=rbLace(vRbAt.xz,rbMove,normalize(rbMove)*(1.+min(rbSpeed,1.4)*.5),rbT);
  float rim=(1.-smoothstep(.0,.16,rbShore))*(.30+.70*smoothstep(.0,.5,rbSpeed));
  float froth=clamp(${falls?'rbRough*.55+rim*.45+smoothstep(.35,1.7,rbSpeed)*.50':'rbRough*.95+rim*.50+smoothstep(.45,1.2,rbSpeed)*.80'}+rbSteep*.45,0.,1.);
  float rbFoam=smoothstep(.66-.21*froth,.76-.12*froth,lace*.72+h0*.34)*smoothstep(.02,.30,froth);
  // Under the fall the water is beaten to froth that tears as it drifts out.
  float churn=waterNoise(vRbAt.xz*6.3-rbMove*rbT*2.)*.58+waterNoise(vRbAt.xz*16.+vec2(rbT*.7,-rbT*.5))*.42;
  rbFoam=max(rbFoam,smoothstep(.70-.42*rbHit,.84-.36*rbHit,churn)*smoothstep(.04,.45,rbHit)*.9);
  // A step in the bed: the film breaks into falling threads.
  if(rbSteep>.01){
    float turned=smoothstep(.35,.65,rbFace.x*rbFace.x/(dot(rbFace.xz,rbFace.xz)+1e-5)),fall=vRbAt.y*1.35+rbT*2.6;
    float threads=mix(rbThreads(vRbAt.x,fall),rbThreads(vRbAt.z,fall),turned);
    rbFoam=mix(rbFoam,smoothstep(.40,.62,threads)*.80,rbSteep);
  }
  // Clear over the stones, tea-dark in the pools.
  // Even where it is calm, drawn-out threads of froth show which way it goes.
  rbFoam=max(rbFoam,smoothstep(.585,.68,lace)*smoothstep(.42,.66,waterNoise(vRbAt.xz*.8+3.))*.42*smoothstep(.03,.09,rbDepth)*(1.-rbSteep));
${falls?'':`  // Near the eye froth is a mesh of bubbles, not a white patch.
  float rbNear=1.-smoothstep(.010,.040,length(fwidth(vRbAt.xz)));
  if(rbNear*rbFoam>.01){
    float mesh=waterNoise(vRbAt.xz*23.+vec2(rbT*.9,-rbT*.6))*.55+waterNoise(vRbAt.xz*53.-vec2(rbT*.8,rbT*1.1))*.45;
    rbFoam*=mix(1.,.30+.80*smoothstep(.30,.68,mesh+.20*rbFoam),rbNear);
  }
`}  vec3 body=mix(${falls?'vec3(.016,.023,.020),vec3(.004,.009,.010)':'rbShallow,rbDeep'},smoothstep(.05,.75,rbDepth));
  float clear=1.-exp(-rbDepth*6.5);
  diffuseColor.rgb=mix(body,vec3(.30,.335,.34),rbFoam);
  float rbEdge=smoothstep(0.,.10,rbShore+rbDepth*1.8)*(1.-rbOwn);
${falls?'':`  // A running film is thin at its sides and tears there; only standing water lies full against its bank.
  {float film=smoothstep(.22,.55,rbSpeed),torn=waterNoise(vRbAt.xz*3.7+vec2(vRbAt.y*2.1,-rbT*.5))*.7+waterNoise(vRbAt.xz*11.+vec2(rbT*.9,vRbAt.y*5.))*.3;
   float side=smoothstep(.0,.07,rbShore-torn*mix(.05,.02,rbSteep));rbEdge*=mix(1.,.45+.55*side,film);rbFoam*=mix(1.,smoothstep(.0,.16,rbShore-torn*.08),film*.4*(1.-rbSteep));
   diffuseColor.rgb=mix(body,vec3(.30,.335,.34),rbFoam);}`}
  diffuseColor.a=max(mix(.42,.96,clear)*(1.-.62*rbSteep),rbFoam*.86)*rbEdge;`;
// Still water under the ground: black where it is deep, and every lamp on the
// shore lies in it as a long broken thread. `deep`, `shallow`: linear colour;
// `clear`: metres one can see down; `mirror`: strength of the threads.
export function caveWater({deep=[.0035,.0085,.0095],shallow=[.0085,.021,.022],clear=1.1,mirror=1,swell=1,day}={}){
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.09,metalness:0,transparent:true,depthWrite:false,...overWater});
  material.name='REBIRTH cave water';
  material.customProgramCacheKey=()=>'rebirth-water-cave';
  const uniforms={rbDeep:{value:new THREE.Vector3(...deep)},rbShallow:{value:new THREE.Vector3(...shallow)},rbStill:{value:new THREE.Vector3(1/clear,mirror,swell)},
    // `day:{at,radius,soft,deep,shallow}`: a pool of the same map that lies under the open sky.
    rbSkyPool:{value:new THREE.Vector4(...(day?.at??[0,0]),day?.radius??-1e4,1/(day?.soft??4))},rbSkyDeep:{value:new THREE.Vector3(...(day?.deep??[.012,.070,.078]))},rbSkyShallow:{value:new THREE.Vector3(...(day?.shallow??[.060,.170,.140]))}};
  material.userData.water=uniforms;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind,uniforms);
    shader.vertexShader=`attribute vec4 terrainField;attribute vec2 waterCurrent,waterVelocity;attribute float waterShore,waterImpact;
      varying vec4 vRbFlow;varying vec4 vRbWater;varying vec3 vRbAt,vRbUp;\n`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vRbFlow=vec4(waterVelocity,waterCurrent);vRbWater=vec4(max(terrainField.w,0.),waterShore,waterImpact,0.);vRbAt=(modelMatrix*vec4(position,1.)).xyz;vRbUp=mat3(modelMatrix)*normal;`);
    shader.fragmentShader=`uniform vec4 rbWind;uniform vec3 rbDeep,rbShallow,rbStill,rbSkyDeep,rbSkyShallow;uniform vec4 rbSkyPool;varying vec4 vRbFlow;varying vec4 vRbWater;varying vec3 vRbAt,vRbUp;
      ${waterNoiseGlsl}
      // Threads of a fall, read along one axis of the world: a direction taken from each face would shear them far from the origin.
      float rbThreads(float u,float fall){return waterNoise(vec2(u*8.3,fall*.42))*.30+waterNoise(vec2(u*23.,fall*.9))*.40+waterNoise(vec2(u*51.,fall*2.2))*.30;}
      float rbWave(vec2 p){return waterNoise(p)*.62+waterNoise(p*2.31+7.7)*.38;}
      float rbRipple(vec2 at,vec2 velocity,float t){
        const float span=2.2;
        float a=fract(t/span),b=fract(a+.5),w=1.-abs(a*2.-1.);
        return mix(rbWave((at-velocity*b*span)*2.3+5.3),rbWave((at-velocity*a*span)*2.3),w);
      }\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float rbT=rbWind.z,rbDepth=vRbWater.x,rbShore=clamp(vRbWater.y,0.,1.),rbSpeed=length(vRbFlow.xy),rbRough=clamp(vRbFlow.w,0.,1.);
        vec2 rbMove=vRbFlow.xy+vec2(.030*sin(rbT*.19)+.03,.024);
        float e=.07,rbSwell=(.045+.34*smoothstep(0.,1.4,rbSpeed)+.38*rbRough)*rbStill.z;
        float h0=rbRipple(vRbAt.xz,rbMove,rbT),hx=rbRipple(vRbAt.xz+vec2(e,0.),rbMove,rbT),hz=rbRipple(vRbAt.xz+vec2(0.,e),rbMove,rbT);
        vec2 rbTilt=vec2(h0-hx,h0-hz)/e*rbSwell*.30;
        rbTilt/=1.+length(vRbAt-cameraPosition)*.03;
        float lace=rbRipple(vRbAt.xz*2.6+11.,rbMove*2.6,rbT),veins=rbRipple(vRbAt.xz*vec2(5.1,4.7)-3.,rbMove*5.,rbT);
        float rim=(1.-smoothstep(.0,.16,rbShore))*smoothstep(.05,.5,rbSpeed);
        float rbFoam=smoothstep(.58,.80,lace*.62+veins*.38+rbRough*.40+rim*.16)*clamp(rbRough*1.15+rim*.75+smoothstep(1.,2.4,rbSpeed)*.4,0.,1.)*mix(.2,1.,smoothstep(.38,.65,lace));
        // A step in its bed: threads, and an edge that tears.
        ${faceOf}float rbSteep=1.-smoothstep(.70,.96,abs(rbFace.y));
        if(rbSteep>.01){
          float turned=smoothstep(.35,.65,rbFace.x*rbFace.x/(dot(rbFace.xz,rbFace.xz)+1e-5)),fall=vRbAt.y*1.35+rbT*2.6;
          float threads=mix(rbThreads(vRbAt.x,fall),rbThreads(vRbAt.z,fall),turned);
          rbFoam=mix(rbFoam,smoothstep(.40,.62,threads)*.80,rbSteep);
        }
        float rbTorn=max(rbSteep,smoothstep(.12,.45,rbRough));rbFoam*=mix(1.,.35+.65*smoothstep(.0,.20,rbShore+(lace-.4)*.3),rbTorn);
        float rbEdge=smoothstep(0.,mix(.10,.16,rbTorn),rbShore+rbDepth*.6);
        float clear=1.-exp(-rbDepth*2.6*rbStill.x);
        float rbSky=clamp((rbSkyPool.z-distance(vRbAt.xz,rbSkyPool.xy))*rbSkyPool.w,0.,1.);
        diffuseColor.rgb=mix(mix(mix(rbShallow,rbSkyShallow,rbSky),mix(rbDeep,rbSkyDeep,rbSky),smoothstep(.0,mix(1.6,.62,rbSky),rbDepth*rbStill.x)),mix(vec3(.46,.52,.52),vec3(.80),rbSky),rbFoam);
        diffuseColor.a=max(mix(.30,.985,clear)*(1.-.62*rbSteep),rbFoam*.9)*rbEdge;`)
      .replace('#include <normal_fragment_maps>',`
        {vec3 up=normalize((viewMatrix*vec4(rbTilt.x,1.,rbTilt.y,0.)).xyz);normal=normalize(mix(normal,up,.94));}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.075+.05*rbSwell,.75,rbFoam);')
      .replace('#include <aomap_fragment>',`
        {
          // A flame in black water is drawn out toward the eye and broken by the swell.
          vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),eye=normalize(vViewPosition);
          vec3 back=normalize(eye-up*dot(eye,up)),side=cross(up,back),mirror_=reflect(-eye,up);
          float tremble=(h0-.5)*2.,thread=smoothstep(.34,.66,rbRipple(vRbAt.xz*vec2(1.9,1.9)+vec2(tremble*.2,0.),rbMove*2.,rbT));
          vec3 sheet=vec3(0.);
          #ifdef RE_Direct
          for(int i=0;i<honroPractical.count;i++){
            vec3 to=texelFetch(honroPractical.rows,ivec2(0,i),0).xyz+vViewPosition;
            float far_=length(to);to/=far_;
            if(dot(to,up)<=0.)continue;
            vec3 off=to-mirror_;float wide=.016+.055/(1.+far_*.25)+.02*rbSwell;
            float a=dot(off,side)+tremble*wide*.9,b=dot(off,back)*.62+dot(off,up)*.38;
            sheet+=texelFetch(honroPractical.rows,ivec2(1,i),0).rgb*exp(-a*a/(wide*wide)-b*b/.050)/(3.+far_*.55);
          }
          #endif
          float facing=pow(1.-saturate(dot(eye,up)),2.2);
          // What the hall gives back is mostly dark, and it breaks where the swell turns.
          reflectedLight.indirectSpecular*=mix((.12+.75*facing)*mix(.45,1.35,smoothstep(.30,.70,rbRipple(vRbAt.xz*.42,rbMove*.4,rbT)))*rbStill.y,.9+.5*facing,rbSky);
          reflectedLight.directSpecular=reflectedLight.directSpecular*.35+sheet*(.10+.90*facing)*mix(.22,1.,thread)*.42*rbStill.y*(1.-rbFoam);
        }`)
      .replace('#include <opaque_fragment>',`
        {float facing=1.-saturate(dot(normal,normalize(vViewPosition)));diffuseColor.a=max(diffuseColor.a,(.04+.96*pow(facing,4.5))*smoothstep(0.,.08,rbShore+rbDepth*.5));}
        #include <opaque_fragment>`);
  };
  return material;
}
