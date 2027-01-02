import {option,sharedGraphics,textureScale} from './options.mjs';
import {graphics,detailLevel} from '../graphics-settings.mjs';
import {THREE} from '../../characters/world-api.mjs';
import {beam,beamGLSL} from './act2/beam.mjs';
import {sunTiles,sunBlend,sunGLSL} from '../world3d-sun.mjs';

// HDR frame for the REBIRTH maps: scene (RGBA16F, optional MSAA) → half-resolution
// occlusion and light shafts → fog, haze and lamp glow → bloom → grade → canvas.
// Every pass rebuilds view rays from the live projection, including the
// off-axis departure and camera-shake lenses.
const vertexShader=`varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;

const lens=`
uniform sampler2D depthMap;
uniform vec4 project;   // P[0], P[5], P[8], P[9]
uniform vec2 clip;      // near, far
float eyeDepth(float d){return clip.x*clip.y/(clip.y-(clip.y-clip.x)*d);}
float depthAt(vec2 uv){return eyeDepth(textureLod(depthMap,uv,0.).r);}
vec3 viewRay(vec2 uv){return vec3((uv*2.-1.+project.zw)/project.xy,-1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;

export const fogGLSL=`
uniform vec3 fogColor,fogGlow,fogSun,sunDir;
uniform vec4 fogShape;  // ground density, height falloff, reference height, base density
uniform vec3 fogPhase;  // forward g, glow gain, distance offset
float fogDepth(float eyeY,float rayY,float t){
  // Closed form of a density that thins out with height, along the ray.
  t=max(0.,t-fogPhase.z);
  float k=fogShape.y*rayY*t;
  float low=fogShape.x*exp(-clamp(fogShape.y*(eyeY-fogShape.z),-3.,12.));
  float slope=abs(k)<1e-3?1.-k*.5:(1.-exp(-clamp(k,-12.,12.)))/k;
  return t*(low*slope+fogShape.w);
}
vec3 fogRadiance(vec3 dir){
  float c=max(0.,dot(normalize(vec3(dir.x,dir.y*.55,dir.z)),normalize(vec3(sunDir.x,sunDir.y*.55,sunDir.z))));
  return mix(fogColor,fogGlow,pow(c,3.)*fogPhase.y);
}
`;

const halfPass=`
precision highp float;
varying vec2 uv0;
uniform vec2 texel;           // full resolution
uniform mat4 viewToWorld,shadowMatrix;
${beamGLSL}
${sunGLSL}
uniform highp sampler2D shadowMap;
uniform vec4 shaft;           // range, height falloff, reference height, enabled
uniform vec2 occlusion;       // radius, strength
uniform int rbDetail;
${lens}
const float PI=3.14159265;
float unpackDepth(vec4 v){return dot(v,vec4(255./256.,(255./256.)/256.,(255./256.)/65536.,1./16777216.));}
// Always the centre of a real depth texel: at a grazing angle half a pixel of
// error is centimetres of false wall, and turns every field and path black.
vec2 centre(vec2 uv){return (floor(uv/texel)+.5)*texel;}
vec3 at(vec2 uv){uv=centre(uv);return viewRay(uv)*depthAt(uv);}
void main(){
  vec2 home=centre(uv0);
  float raw=textureLod(depthMap,home,0.).r;
  float z=eyeDepth(raw);
  vec3 ray=viewRay(home),p=ray*z;
  float noise=ign(gl_FragCoord.xy);
  float ao=1.;
  if(raw<1.&&z<70.){
    // Pick the flatter neighbour on each axis so silhouettes keep their own normal.
    vec3 r=at(home+vec2(texel.x,0.))-p,l=p-at(home-vec2(texel.x,0.));
    vec3 u=at(home+vec2(0.,texel.y))-p,d=p-at(home-vec2(0.,texel.y));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
    vec3 v=normalize(-p);
    // Blade and needle edges give slopes that face away; no visible surface does.
    n=normalize(n+v*max(0.,.12-dot(n,v)));
    float reach=min(.17,occlusion.x*project.y*.5/z);
    float sum=0.;
    int slices=rbDetail==2?2:3,steps=5-rbDetail;
    for(int i=0;i<3;i++){
      if(i>=slices)break;
      float a=(float(i)+noise)*PI/float(slices);
      vec2 w=vec2(cos(a),sin(a)),step2=vec2(w.x*texel.x/texel.y,w.y)*reach;
      vec3 axis=vec3(w,0.),ortho=axis-v*dot(axis,v),side=normalize(cross(ortho,v));
      vec3 flat_=n-side*dot(n,side);
      float len=length(flat_)+1e-5;
      float gamma=sign(dot(ortho,flat_))*acos(clamp(dot(flat_,v)/len,-1.,1.));
      float c0=cos(gamma+PI*.5),c1=cos(gamma-PI*.5);
      vec2 best=vec2(c1,c0);
      for(int j=0;j<5;j++){
        if(j>=steps)break;
        float s=(float(j)+.35+.65*fract(noise*7.13+float(i)*.37))/float(steps);s*=s;
        vec2 o=step2*s;o*=max(1.,(1.5+float(j))/max(1e-3,length(o/texel)));
        vec3 q0=at(home-o)-p,q1=at(home+o)-p;
        float l0=length(q0)+1e-5,l1=length(q1)+1e-5;
        float k0=1.-smoothstep(occlusion.x*.35,occlusion.x*1.15,l0),k1=1.-smoothstep(occlusion.x*.35,occlusion.x*1.15,l1);
        best.x=max(best.x,mix(c1,dot(q0,v)/l0-.035,k0));
        best.y=max(best.y,mix(c0,dot(q1,v)/l1-.035,k1));
      }
      float h0=-acos(clamp(best.x,-1.,1.)),h1=acos(clamp(best.y,-1.,1.));
      h0=gamma+max(h0-gamma,-PI*.5);h1=gamma+min(h1-gamma,PI*.5);
      sum+=len*.25*((cos(gamma)+2.*h0*sin(gamma)-cos(2.*h0-gamma))+(cos(gamma)+2.*h1*sin(gamma)-cos(2.*h1-gamma)));
    }
    ao=clamp(sum/float(slices),0.,1.);
    ao=mix(ao,1.,smoothstep(38.,70.,z));
  }
  float light=0.;
  if(shaft.w>0.){
    vec3 eye=viewToWorld[3].xyz,dir=mat3(viewToWorld)*ray;   // dir is per metre of eye depth
    float stop=min(z,shaft.x),weight=0.;
    int samples=rbDetail==0?18:rbDetail==1?12:8;
    for(int i=0;i<18;i++){
      if(i>=samples)break;
      float t=stop*(float(i)+noise)/float(samples);
      vec3 q=eye+dir*t;
      float density=exp(-max(0.,(q.y-shaft.z)*shaft.y));
      vec4 s=shadowMatrix*vec4(q,1.);s.xyz/=s.w;
      float open=shaft.w>1.5?rbBeamAt(s.xy):1.;
      if(hrTiles.x>0.){
        vec2 uv=hrField(s.xy);
        float blend=hrWide(s.xy);
        if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))&&s.z<1.)
          open=step(s.z-.0005,unpackDepth(textureLod(shadowMap,hrTile(uv,1.),0.)));
        if(blend<1.)open=mix(step(s.z-.0005,unpackDepth(textureLod(shadowMap,hrTile(s.xy,0.),0.))),open,blend);
      }else if(all(greaterThan(s.xy,vec2(0.)))&&all(lessThan(s.xy,vec2(1.)))&&s.z<1.)
        open=step(s.z-.0012,unpackDepth(textureLod(shadowMap,s.xy,0.)));
      light+=open*density;
    }
    light=light/float(samples)*stop/shaft.x;
  }
  gl_FragColor=vec4(ao,light,z,1.);
}`;

const blurPass=`
precision highp float;
varying vec2 uv0;
uniform sampler2D source;
uniform ivec2 axis;
void main(){
  // Use exact texels for both passes. The horizontal result shares a
  // linear-filtered target with bloom after this depth-aware blur.
  ivec2 p=ivec2(gl_FragCoord.xy),last=textureSize(source,0)-1;
  vec4 c=texelFetch(source,p,0);
  vec2 sum=c.rg;float weight=1.;
  for(int i=1;i<=3;i++)for(int s=-1;s<=1;s+=2){
    vec4 q=texelFetch(source,clamp(p+axis*(i*s),ivec2(0),last),0);
    float w=exp(-float(i*i)*.13)*exp(-abs(q.b-c.b)*18./(c.b+.6));
    sum+=q.rg*w;weight+=w;
  }
  gl_FragColor=vec4(sum/weight,c.b,1.);
}`;

const lampCount=6;
const composePass=`
precision highp float;
varying vec2 uv0;
uniform sampler2D scene,half_;
uniform vec2 halfTexel;
uniform mat4 viewToWorld;
uniform vec3 shaftColor,aoTint;
uniform float aoStrength,poolGain;
uniform vec3 poolAt;
uniform vec4 lamps[${lampCount}];      // world position, inscatter radius
uniform vec3 lampColors[${lampCount}];
uniform int lampTotal;
uniform vec4 farWood;   // from, to, depth of shade, loss of colour in the near dark
uniform float waterline;  // level of the broad river: the air ends on the water, not on its bed
uniform vec4 hollow;    // top of the lying mist, softness, density per metre, unevenness
float lattice(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
${lens}${fogGLSL}
void main(){
  vec4 source=textureLod(scene,uv0,0.);
  vec3 color=min(max(source.rgb,0.),vec3(64.));
  float raw=textureLod(depthMap,uv0,0.).r,z=eyeDepth(raw);
  // Depth-aware upsampling of occlusion and shafts.
  vec2 g=uv0/halfTexel-.5,f=fract(g),base=(floor(g)+.5)*halfTexel;
  vec2 ls=vec2(0.);float total=1e-4;
  for(int i=0;i<4;i++){
    vec2 o=vec2(float(i&1),float(i>>1));
    vec4 q=textureLod(half_,base+o*halfTexel,0.);
    vec2 b=mix(1.-f,f,o);
    float w=(b.x*b.y+.002)/(abs(q.b-z)/(z*.02+.03)+.08);
    ls+=q.rg*w;total+=w;
  }
  ls/=total;
  vec3 dir=mat3(viewToWorld)*viewRay(uv0),eye=viewToWorld[3].xyz;
  float stretch=length(dir);vec3 unit=dir/stretch;
  float t=z*stretch;
  if(raw<1.){
    // Leaves and blades carry their own depth in their shading (alpha < 1).
    float ao=pow(ls.r,aoStrength*clamp(source.a,0.,1.));
    // Occlusion belongs to the ambient light: spare what the fire or key lights strongly.
    float lit=smoothstep(.35,2.4,max(color.r,max(color.g,color.b)));
    ao=mix(ao,1.,lit*.55);
    color*=mix(aoTint,vec3(1.),ao)*ao/max(.0001,mix(dot(aoTint,vec3(.33333)),1.,ao))*mix(dot(aoTint,vec3(.33333)),1.,ao);
    if(poolGain>0.){
      vec2 off=(eye+unit*t).xz-poolAt.xz;
      color*=1.+poolGain*(1.35*exp(-dot(off,off)/34.)-.28);
    }
    vec3 at_=eye+unit*t;
    // Past the reach of the shadow map every tree would stand in full moonlight.
    // Far woods keep their own shade, and lose colour as eyes do at night;
    // only what a flame lights stays warm.
    float l=dot(color,vec3(.24,.62,.14)),warm=smoothstep(2.6,5.,color.r/(color.b+.001)-1.)*smoothstep(.02,.12,color.r);
    float shade=smoothstep(farWood.x,farWood.y,t)*farWood.z;
    color=mix(color,l*vec3(.72,.93,1.22),farWood.w*(1.-warm)*(1.-smoothstep(.10,.60,l)));
    color=mix(color,mix(color,l*vec3(.70,.92,1.24),.5)*.34,shade*(1.-warm));
    bool onWater=at_.y<waterline&&eye.y>waterline;
    if(onWater){t=(waterline-eye.y)/unit.y;at_=eye+unit*t;}
    float through=exp(-fogDepth(eye.y,unit.y,t));
    // Mist lies in the hollows: a slab with an uneven top that the ray enters late.
    if(hollow.z>0.){
      float top=hollow.x+hollow.w*(lattice(at_.xz*.032)*.66+lattice(at_.xz*.091+7.)*.34-.5)*2.,drop_=top-at_.y;
      if(drop_>0.)through*=exp(-hollow.z*t*min(1.,drop_/max(.01,eye.y-at_.y))*smoothstep(0.,hollow.y,drop_)*smoothstep(18.,46.,t));
    }
    // A resolved pixel holds one depth but many surfaces. Beside or behind a
    // blade most of its light came from farther away, so it takes that air.
    vec2 px=1./vec2(textureSize(depthMap,0));
    vec4 beside=vec4(depthAt(uv0-vec2(px.x,0.)),depthAt(uv0+vec2(px.x,0.)),depthAt(uv0-vec2(0.,px.y)),depthAt(uv0+vec2(0.,px.y)));
    vec4 beyond=onWater?vec4(0.):smoothstep(vec4(1.12),vec4(1.45),beside/z);
    float thin=max(beyond.x*beyond.y,beyond.z*beyond.w),rim=max(max(beyond.x,beyond.y),max(beyond.z,beyond.w));
    if(rim>0.){
      float behind=max(max(beside.x,beside.y),max(beside.z,beside.w))*stretch;
      through=mix(through,exp(-fogDepth(eye.y,unit.y,min(behind,200.))),max(.92*thin,.5*rim));
    }
    color=mix(fogRadiance(unit),color,through);
  }
  float c=dot(unit,sunDir),g2=fogPhase.x*fogPhase.x;
  float phase=(1.-g2)/pow(1.+g2-2.*fogPhase.x*c,1.5);
  color+=shaftColor*(phase*.22+.10)*ls.g;
  for(int i=0;i<${lampCount};i++){
    if(i>=lampTotal)break;
    vec3 to=lamps[i].xyz-eye;
    float b=dot(to,unit),h=sqrt(max(dot(to,to)-b*b,.0009)+.02);
    float glow=(atan((t-b)/h)+atan(b/h))/h;
    float far_=exp(-h/lamps[i].w);
    color+=lampColors[i]*glow*far_;
  }
  gl_FragColor=vec4(color,1.);
}`;

const downPass=`
precision highp float;
varying vec2 uv0;
uniform sampler2D source;
uniform vec2 texel;
uniform float first;
uniform vec2 threshold;
vec3 tap(vec2 o){return textureLod(source,uv0+o*texel,0.).rgb;}
float karis(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
void main(){
  vec3 a=tap(vec2(-2,-2)),b=tap(vec2(0,-2)),c=tap(vec2(2,-2)),d=tap(vec2(-2,0)),e=tap(vec2(0)),f=tap(vec2(2,0));
  vec3 g=tap(vec2(-2,2)),h=tap(vec2(0,2)),i=tap(vec2(2,2)),j=tap(vec2(-1,-1)),k=tap(vec2(1,-1)),l=tap(vec2(-1,1)),m=tap(vec2(1,1));
  vec3 color;
  if(first>.5){
    // Weigh each block by its brightness: one hot spark must not flicker across the frame.
    vec3 p=(j+k+l+m)*.25,q=(a+b+d+e)*.25,r=(b+c+e+f)*.25,s=(d+e+g+h)*.25,t=(e+f+h+i)*.25;
    float wp=karis(p)*4.,wq=karis(q),wr=karis(r),ws=karis(s),wt=karis(t);
    color=(p*wp+q*wq+r*wr+s*ws+t*wt)/(wp+wq+wr+ws+wt);
    float v=max(color.r,max(color.g,color.b));
    color*=clamp((v-threshold.x)/threshold.y,0.,1.)*.92+.08;
  }else color=e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125;
  gl_FragColor=vec4(color,1.);
}`;
const upPass=`
precision highp float;
varying vec2 uv0;
uniform sampler2D source;
uniform vec2 texel;
uniform float gain;
// A bilinear 1:2:1 tent spans four neighbours per axis at fractional
// source phase f. Pair their weights (1-f,2-f) and (1+f,f). This also
// handles odd mip sizes, where a fixed half-texel offset is incorrect.
void main(){
  vec2 p=uv0/texel-.5,f=fract(p),base=floor(p)+.5;
  vec2 a=3.-2.*f,b=1.+2.*f;
  vec2 lo=(base-1.+(2.-f)/a)*texel,hi=(base+1.+f/b)*texel;
  vec3 x=textureLod(source,lo,0.).rgb*a.x+textureLod(source,vec2(hi.x,lo.y),0.).rgb*b.x;
  vec3 y=textureLod(source,vec2(lo.x,hi.y),0.).rgb*a.x+textureLod(source,hi,0.).rgb*b.x;
  gl_FragColor=vec4((x*a.y+y*b.y)/16.*gain,1.);
}`;

const gradePass=`
precision highp float;
varying vec2 uv0;
uniform sampler2D source,bloom;
uniform float exposure,bloomGain,saturation,contrast,vignette,spirit;
uniform vec3 shadowsTint,lightsTint;
uniform float aspect;
// AgX (Troy Sobotka), polynomial fit by Benjamin Wrensch, with a stronger look.
vec3 agx(vec3 v){
  const mat3 inset=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  const mat3 outset=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  v=inset*v;
  v=clamp((log2(max(v,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);
  vec3 x2=v*v,x4=x2*x2;
  v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
  // look, applied in log space
  float l=dot(v,vec3(.2126,.7152,.0722));
  v=pow(max(v,0.),vec3(contrast));
  l=dot(v,vec3(.2126,.7152,.0722));
  v=l+saturation*(v-l);
  v=outset*v;
  return pow(clamp(v,0.,1.),vec3(2.2));
}
void main(){
  vec3 color=textureLod(source,uv0,0.).rgb+textureLod(bloom,uv0,0.).rgb*bloomGain;
  vec2 q=(uv0-.5)*vec2(mix(1.,aspect,.45),1.);
  color*=exposure*mix(1.,(1.-smoothstep(.22,1.02,length(q))),vignette);
  if(spirit>0.){
    float l=dot(color,vec3(.3,.6,.1));
    color=mix(color,l*vec3(1.05,.70,.78),spirit*.45);
  }
  color=agx(color);
  vec3 s=pow(color,vec3(1./2.2));
  float l=dot(s,vec3(.2126,.7152,.0722));
  s+=shadowsTint*(1.-smoothstep(0.,.55,l))*smoothstep(0.,.10,l+.02)+lightsTint*smoothstep(.45,1.,l);
  gl_FragColor=vec4(clamp(s,0.,1.),1.);
}`;

const finishPass=`
precision highp float;
varying vec2 uv0;
uniform sampler2D source;
uniform vec2 texel;
uniform float sharpness,seed;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 at(vec2 o){return textureLod(source,uv0+o*texel,0.).rgb;}
void main(){
  vec3 m=at(vec2(0.)),n=at(vec2(0.,1.)),s=at(vec2(0.,-1.)),e=at(vec2(1.,0.)),w=at(vec2(-1.,0.));
  float lm=luma(m),ln=luma(n),ls=luma(s),le=luma(e),lw=luma(w);
  float hi=max(lm,max(max(ln,ls),max(le,lw))),lo=min(lm,min(min(ln,ls),min(le,lw))),range=hi-lo;
  vec3 color=m;
  if(range>max(.045,hi*.16)){
    // Soften high-contrast edges in the tone-mapped image, including at 1x.
    float nw=luma(at(vec2(-1.,1.))),ne=luma(at(vec2(1.,1.))),sw=luma(at(vec2(-1.,-1.))),se=luma(at(vec2(1.,-1.)));
    vec2 dir=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));
    float shrink=1./(min(abs(dir.x),abs(dir.y))+.02);
    dir=clamp(dir*shrink,-6.,6.);
    vec3 a=.5*(at(dir*(1./3.-.5))+at(dir*(2./3.-.5)));
    vec3 b=a*.5+.25*(at(dir*-.5)+at(dir*.5));
    float lb=luma(b);
    color=lb<lo||lb>hi?a:b;
  }else{
    // Contrast-adaptive sharpening restores the detail lost by canvas scaling.
    vec3 mn=min(m,min(min(n,s),min(e,w))),mx=max(m,max(max(n,s),max(e,w)));
    vec3 amp=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.));
    vec3 k=-amp*mix(.0,.17,sharpness);
    color=clamp((m+(n+s+e+w)*k)/(1.+4.*k),0.,1.);
  }
  vec2 p=gl_FragCoord.xy+seed;
  float grain=fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5;
  color+=grain*(1./255.+.010*(1.-luma(color)));
  gl_FragColor=vec4(color,1.);
}`;

// `veil`: weather of one place that has to know the depth of everything in it
// ({fragment,uniforms,on()}); drawn between the air and the marks over it.
// One that needs no more than the depth is an `inlay` ({head,body} GLSL) of the air itself.
export function createPipeline(renderer,fog,veil=null){
  const own=[],keep=o=>{own.push(o);return o;};
  const target=(options={})=>keep(new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,
    minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false,...options}));
  const samples=Number(option('msaa')??0),scale=Number(option('rbscale'))||1;
  const shared=sharedGraphics(renderer.getContext()),tex=textureScale();
  const scene=target({depthBuffer:true,samples});
  const depth=scene.depthTexture=keep(new THREE.DepthTexture(4,4,THREE.UnsignedIntType));
  depth.minFilter=depth.magFilter=THREE.NearestFilter;
  // The same formats at 4×4: shader and pipeline warm-up without touching the live frame.
  const warm=target({depthBuffer:true,samples});
  warm.depthTexture=keep(new THREE.DepthTexture(4,4,THREE.UnsignedIntType));
  const halfA=target(),hdr=target(),ldr=target({type:THREE.UnsignedByteType});
  halfA.texture.minFilter=halfA.texture.magFilter=THREE.NearestFilter;
  const mips=Array.from({length:6},()=>target());
  // Aim guides, marks and light effects are drawn over the finished air: the
  // composed picture again, tested against the depth of the scene.
  const over=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,generateMipmaps:false,depthBuffer:true});
  over.texture=hdr.texture;over.depthTexture=depth;
  const camera=new THREE.Camera(),stage=new THREE.Scene();
  const geometry=keep(new THREE.BufferGeometry());
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const quad=new THREE.Mesh(geometry);quad.frustumCulled=false;stage.add(quad);
  const material=(fragmentShader,uniforms,extra)=>keep(new THREE.ShaderMaterial({vertexShader,fragmentShader,
    uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,v])=>[k,v?.shared?v.shared:{value:v}])),
    depthTest:false,depthWrite:false,toneMapped:false,fog:false,...extra}));
  const share=value=>({shared:{value}});
  const blank=keep(new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1));blank.needsUpdate=true;
  const common={depthMap:share(depth),project:share(new THREE.Vector4()),clip:share(new THREE.Vector2()),
    viewToWorld:share(new THREE.Matrix4()),texel:share(new THREE.Vector2())};
  const half=material(halfPass,{...common,rbDetail:{shared:detailLevel},shadowMatrix:new THREE.Matrix4(),shadowMap:blank,
    shaft:new THREE.Vector4(34,.09,-3,0),occlusion:new THREE.Vector2(1.15,1),rbBeam:beam.value,hrTiles:sunTiles,hrBlend:sunBlend});
  const blur=material(blurPass,{source:null,axis:new THREE.Vector2()});
  const bind=uniforms=>Object.fromEntries(Object.entries(uniforms).map(([k,v])=>[k,{shared:v}])),inlay=veil?.inlay;
  const air=inlay?composePass.replace('void main(){',()=>inlay.head+'\nvoid main(){').replace('  gl_FragColor=',()=>`  ${inlay.body}\n  gl_FragColor=`):composePass;
  const compose=material(air,{...common,...inlay&&bind(veil.uniforms),...bind(fog),scene:scene.texture,half_:halfA.texture,halfTexel:new THREE.Vector2(),
    shaftColor:new THREE.Color(0),aoTint:new THREE.Color(.42,.36,.40),aoStrength:.88,poolGain:0,poolAt:new THREE.Vector3(),
    lamps:Array.from({length:lampCount},()=>new THREE.Vector4()),lampColors:Array.from({length:lampCount},()=>new THREE.Color()),lampTotal:0,waterline:-1e4});
  const spare=veil&&!inlay?target():null,veilPass=spare?material(veil.fragment.replace('LENS',lens),{...common,...bind(veil.uniforms),scene:spare.texture}):null;
  const down=material(downPass,{source:null,texel:new THREE.Vector2(),first:0,threshold:new THREE.Vector2(.55,1.1)});
  const up=material(upPass,{source:null,texel:new THREE.Vector2(),gain:1},{blending:THREE.AdditiveBlending,transparent:true});
  const grade=material(gradePass,{source:hdr.texture,bloom:mips[0].texture,exposure:1,bloomGain:.11,saturation:1.2,contrast:1.2,
    vignette:.35,spirit:0,shadowsTint:new THREE.Vector3(),lightsTint:new THREE.Vector3(),aspect:1.78});
  const finish=material(finishPass,{source:ldr.texture,texel:common.texel,sharpness:.32,seed:0});
  const size=new THREE.Vector2();
  let width=0,height=0,shadowLight=null,frame=0,beyond=1;
  const cost={calls:0};
  function resize(){
    renderer.getDrawingBufferSize(size);
    const w=Math.max(8,size.x*scale|0),h=Math.max(8,size.y*scale|0);
    if(w===width&&h===height)return;
    width=w;height=h;
    scene.setSize(w,h);hdr.setSize(w,h);over.setSize(w,h);ldr.setSize(w,h);
    for(const t of [scene,hdr,over])renderer.initRenderTarget(t);
    const hw=Math.ceil(w/2),hh=Math.ceil(h/2);
    halfA.setSize(hw,hh);
    let mw=hw,mh=hh;
    for(const m of mips){m.setSize(mw,mh);mw=Math.max(2,mw>>1);mh=Math.max(2,mh>>1);}
    common.texel.shared.value.set(1/w,1/h);
    compose.uniforms.halfTexel.value.set(1/hw,1/hh);
    grade.uniforms.aspect.value=w/h;
  }
  function pass(mat,to,clear=true){
    quad.material=mat;
    renderer.setRenderTarget(to);
    renderer.autoClear=clear;
    renderer.render(stage,camera);
    cost.calls++;
  }
  function post(cam,drawOver){
    const P=cam.projectionMatrix.elements;
    common.project.shared.value.set(P[0],P[5],P[8],P[9]);
    common.clip.shared.value.set(cam.near,cam.far);
    common.viewToWorld.shared.value.copy(cam.matrixWorld);
    const map=shadowLight?.castShadow?shadowLight.shadow.map?.texture:null;
    half.uniforms.shaft.value.w=map&&(compose.uniforms.shaftColor.value.r+compose.uniforms.shaftColor.value.b)>0?beyond:0;
    half.uniforms.shadowMap.value=map??blank;
    if(map)half.uniforms.shadowMatrix.value.copy(shadowLight.shadow.matrix);
    pass(half,halfA);
    blur.uniforms.source.value=halfA.texture;blur.uniforms.axis.value.set(1,0);pass(blur,mips[0]);
    blur.uniforms.source.value=mips[0].texture;blur.uniforms.axis.value.set(0,1);pass(blur,halfA);
    if(veilPass&&veil.on()){
      if(spare.width!==width||spare.height!==height)spare.setSize(width,height);
      pass(compose,spare);pass(veilPass,hdr);
    }else{
      if(spare?.width>4)spare.setSize(4,4);
      pass(compose,hdr);
    }
    if(drawOver){renderer.setRenderTarget(over);renderer.autoClear=false;drawOver();}
    let from=hdr;
    for(const [i,m] of mips.entries()){
      down.uniforms.source.value=from.texture;down.uniforms.texel.value.set(1/from.width,1/from.height);
      down.uniforms.first.value=i?0:1;
      pass(down,m);from=m;
    }
    for(let i=mips.length-1;i>0;i--){
      up.uniforms.source.value=mips[i].texture;up.uniforms.texel.value.set(1/mips[i].width,1/mips[i].height);
      up.uniforms.gain.value=.86;
      pass(up,mips[i-1],false);
    }
    pass(grade,ldr);
    finish.uniforms.seed.value=(frame++%8)*5.588;
    pass(finish,null);
  }
  // Queue full-screen programs together before PMREM work. The final
  // triangle is the only one using the canvas output colour space.
  if(renderer.extensions.has('KHR_parallel_shader_compile')){
    const active=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(warm);
      for(const mat of [half,blur,compose,...(veilPass?[veilPass]:[]),down,up,grade,finish]){
        if(mat===finish)renderer.setRenderTarget(null);
        quad.material=mat;renderer.compile(stage,camera);
      }
    }finally{renderer.setRenderTarget(active);}
  }
  const compile=renderer.compile;
  renderer.compile=function(...args){
    const active=renderer.getRenderTarget();
    renderer.setRenderTarget(warm);
    try{return compile.apply(renderer,args);}
    finally{renderer.setRenderTarget(active);}
  };
  renderer.honroWarmTarget=warm;
  return {
    warm,compose:compose.uniforms,half:half.uniforms,grade:grade.uniforms,finish:finish.uniforms,down:down.uniforms,
    set shadowLight(light){shadowLight=light;},
    // What lies past the shadow map: 1 open day, 2 the inside of a mountain.
    set beyond(kind){beyond=kind;},
    // `draw` renders the world into the bound target.
    render(draw,cam,drawOver){
      resize();
      const {autoClear}=renderer,info=renderer.info.render;
      let calls,triangles;
      try{
        renderer.setRenderTarget(scene);
        draw();
        ({calls,triangles}=info);
        cost.calls=0;
        post(cam,drawOver);
      }finally{
        renderer.autoClear=autoClear;
        renderer.setRenderTarget(null);
        if(calls!==undefined){info.calls=calls;info.triangles=triangles;}
      }
    },
    stats:()=>({width,height,scale,shared,tex,passes:cost.calls,samples,quality:graphics.quality}),
    release(){
      if(renderer.honroWarmTarget===warm)delete renderer.honroWarmTarget;
      renderer.compile=compile;
      for(const o of own)o.dispose();
      over.dispose();
    },
  };
}
