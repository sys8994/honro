import {uploadPrefix} from './world3d-instance-upload.mjs';
import {THREE} from '../characters/world-api.mjs';
import {stakeColors} from './world3d-stake-marks.mjs';

// Damheo's tool motion: what the held tool itself does while he readies and
// charges an art. It is separate from the charge-amount sigil
// (world3d-charge-vfx.mjs), which reports the real power; this layer only
// gives the tool a body: the staff's coil draws breath in, the gourd stirs
// with what it holds, the stake's carved marks wake.
//
// Restraint (WORLD_3D_SKILL_REDESIGN §7, user note 2026-12-13): smoke, ash,
// ember and dull light. No bloom, no neon, no crisp geometric lines; the only
// lines are the thunder gourd's short crackle, which is broken and brief.

const maxMotes=180;
const staffSkills=new Set(['M01','M03','M11','M12','M14','M15']);
const gourdKinds={M06:'fire',M13:'burst',M02:'ice',M04:'thunder',M05:'sky'};
const stakeKinds={M07:0,M08:1,M09:2,M10:3,M99:4};
// The carved marks take the planted stake's own colour (world3d-stake-marks).
const stakeTint=['M07','M08','M09','M10','M99'].map(id=>new THREE.Color(stakeColors[id]));
const gourdTint={fire:'#e0763a',burst:'#c9542c',ice:'#bcdbe6',thunder:'#c7bdf2',sky:'#dcd6ff'};

const moteVertex=`
attribute vec3 tint;
attribute vec2 look;
uniform float uViewHeight;
varying vec3 vTint;
varying vec2 vLook;
void main(){
  vTint=tint;vLook=look;
  vec4 view=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*view;
  float size=look.y>0.?abs(look.y):0.;
  gl_PointSize=size<=0.?0.:clamp(size*projectionMatrix[1][1]*uViewHeight*.5/max(.04,-view.z),1.,160.);
}`;
// look.x: alpha + shape*2 (0 smoke/ash, 1 flame, 2 ink fleck, 3 glow).
const moteFragment=`
precision highp float;
varying vec3 vTint;
varying vec2 vLook;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
void main(){
  float shape=floor(vLook.x*.5),alpha=vLook.x-shape*2.;
  vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;
  float a;
  vec3 c=vTint;
  if(shape<.5){
    // Ash and breath: a soft blot with a torn edge.
    float r=length(p)+.28*(noise(p*3.1+vTint.xy*9.)-.5);
    a=1.-smoothstep(.15,1.,r);
  }else if(shape<1.5){
    // A tongue of flame: narrow at the top, a hot root, a smoky tip.
    float w=mix(.62,.12,clamp((p.y+1.)*.5,0.,1.));
    float edge=abs(p.x+.12*sin(p.y*4.+vTint.r*20.))/w;
    a=(1.-smoothstep(.55,1.,edge))*(1.-smoothstep(.55,1.,p.y))*smoothstep(-1.,-.6,p.y);
    c=mix(c*1.35,c*.45,smoothstep(-.4,.9,p.y));
  }else if(shape<2.5){
    // An ink fleck: dense, irregular, dry at the rim.
    float r=length(p*vec2(1.,1.4))+.45*(noise(p*4.+vTint.zx*7.)-.5);
    a=1.-smoothstep(.35,.75,r);
  }else{
    // Dull light: no hard core, a slow falloff.
    float r=length(p);
    a=exp(-r*r*3.2)*(.85+.15*noise(p*5.+vTint.xy*3.));
  }
  a*=alpha;
  if(a<.01)discard;
  gl_FragColor=vec4(c,a);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

// The stake's carved marks. The planted stake's ground mark for each art
// (world3d-stake-marks.mjs: six cuts, a whorl, paired squares, four petals,
// five diamonds) is cut down the hexagonal stake in three columns:
// the mark in its broken ring, a spine, a node, the mark again.
// damheo-stake-marks.png holds only the shape (one 128x512 column per art);
// the cut is made in the stake's own material, not on a sheet over it: the
// groove's walls turn the real surface normal, its floor is dark and keeps
// a rub of pigment, and the charge lights it from the bottom of the cut.
const marksUrl=new URL('../assets/world3d/vfx/damheo-stake-marks.png',import.meta.url).href;
let marksTexture=null;
function stakeMarks(){
  if(marksTexture)return marksTexture;
  // Headless tools (the motion audit) run without a document: no picture.
  if(typeof document==='undefined')return marksTexture=new THREE.Texture();
  marksTexture=new THREE.TextureLoader().load(marksUrl);
  marksTexture.colorSpace=THREE.NoColorSpace;
  marksTexture.anisotropy=4;
  return marksTexture;
}
// Totem-bone space (metres): the hexagonal shaft runs y -.15 (point) to .035
// (head), corner radius .013; the column sits on the open shaft below the
// paper slip, from the point end upward.
const carve={from:-.142,to:-.040,radius:.013,depth:.0016};
const carveVertexHead=`
uniform mat4 uCarveBone;
varying vec3 vCarve;
`;
const carveVertexBody=`
vCarve=(uCarveBone*vec4(position,1.)).xyz;
`;
const carveFragmentHead=`
uniform sampler2D uCarveMarks;
uniform float uCarveColumn,uCarveGlow,uCarveTime,uCarveFrom,uCarveTo,uCarveRadius,uCarveDepth;
uniform vec3 uCarveColor;
varying vec3 vCarve;
float carveCut;
float carveAt(vec2 uv){
  if(uv.x<.03||uv.x>.97||uv.y<0.||uv.y>1.)return 0.;
  return smoothstep(.18,.62,texture2D(uCarveMarks,vec2((uCarveColumn+uv.x)/5.,uv.y)).r);
}
vec2 carveUv(vec3 p){
  // Three columns round the hexagonal shaft, each across two flat faces and
  // centred on one, so the spine runs down a face, not an edge.
  float a=atan(p.z,p.x)-.5235988;
  float u=fract(a/2.0943951);
  // Read from the point end (image top) toward the head.
  return vec2(u,(uCarveTo-p.y)/(uCarveTo-uCarveFrom));
}
`;
const carveColor=`
vec2 carveUV=carveUv(vCarve);
carveCut=carveAt(carveUV);
// The floor of the cut: darker wood with pigment rubbed in unevenly.
float carveRub=.55+.45*fract(sin(dot(floor(carveUV*vec2(9.,60.)),vec2(12.9898,78.233)))*43758.5453);
vec3 carveWood=diffuseColor.rgb;
diffuseColor.rgb=mix(carveWood,mix(carveWood*.30,carveWood*.30+uCarveColor*.10,carveRub),carveCut);
// The walls: light falls from above (the point end, +v), so the wall under
// the upper lip is in shadow and the lower wall catches a little light; the
// wood just outside the cut is crushed darker.
float carveUp=carveAt(carveUV+vec2(0.,.010)),carveDown=carveAt(carveUV-vec2(0.,.010));
float carveSide=carveAt(carveUV+vec2(.04,0.))+carveAt(carveUV-vec2(.04,0.));
diffuseColor.rgb*=1.-.55*clamp(carveCut-carveUp,0.,1.);
diffuseColor.rgb+=carveWood*.45*clamp(carveCut-carveDown,0.,1.);
diffuseColor.rgb*=1.-.35*clamp(max(carveUp,max(carveDown,carveSide*.5))-carveCut,0.,1.);
`;
const carveNormal=`
{
  // The cut's walls: a height field (the shape sunk by uCarveDepth) turns
  // the surface normal, so the real light shades one wall and catches the other.
  float h=-uCarveDepth*carveCut;
  vec3 vSigmaX=dFdx(-vViewPosition),vSigmaY=dFdy(-vViewPosition),vN=normal;
  vec3 R1=cross(vSigmaY,vN),R2=cross(vN,vSigmaX);
  float fDet=dot(vSigmaX,R1);
  vec3 vGrad=sign(fDet)*(dFdx(h)*R1+dFdy(h)*R2);
  normal=normalize(abs(fDet)*vN-vGrad);
}
`;
const carveEmissive=`
// Light from inside the cut: strongest at the floor, a breath along the column.
float carveBreath=.86+.14*sin(uCarveTime*2.3+vCarve.y*90.);
totalEmissiveRadiance+=uCarveColor*carveCut*uCarveGlow*carveBreath*(1.+.8*smoothstep(.75,1.,carveCut));
`;

// Cut the marks into the stake's own (cloned) material.
function carveStake(mesh){
  const index=mesh.skeleton.bones.findIndex(bone=>bone.name==='Totem');
  if(index<0)return null;
  const uniforms={uCarveMarks:{value:stakeMarks()},uCarveColumn:{value:0},uCarveGlow:{value:0},uCarveTime:{value:0},
    uCarveFrom:{value:carve.from},uCarveTo:{value:carve.to},uCarveRadius:{value:carve.radius},uCarveDepth:{value:carve.depth},
    uCarveColor:{value:new THREE.Color()},
    uCarveBone:{value:mesh.skeleton.boneInverses[index].clone().multiply(mesh.bindMatrix)}};
  const material=mesh.material.clone();
  carveMaterial(material,uniforms);
  mesh.material=material;
  return {uniforms,material,mesh};
}
function carveMaterial(material,uniforms){
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=carveVertexHead+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+carveVertexBody);
    shader.fragmentShader=carveFragmentHead+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+carveColor)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+carveNormal)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+carveEmissive);
  };
  material.customProgramCacheKey=()=>'damheo-stake-carve';
  // The actor's hover/selected/hurt tints clone the material; the clones
  // keep the cut and share its uniforms.
  const clone=material.clone;
  material.clone=function(){return carveMaterial(clone.call(this),uniforms);};
  return material;
}
// A point on the carved column (Totem space), for motes leaving the cut.
function carvePoint(){
  const k=Math.floor(rand()*6),a0=k*Math.PI/3,u=.2+.6*rand();
  const x=Math.cos(a0)*(1-u)+Math.cos(a0+Math.PI/3)*u,z=Math.sin(a0)*(1-u)+Math.sin(a0+Math.PI/3)*u;
  return new THREE.Vector3(x*carve.radius*1.02,carve.from+(carve.to-carve.from)*rand(),z*carve.radius*1.02);
}

// The gourd's charge skin: a second skin on the gourd's own skinned mesh,
// pushed a few millimetres out, that carries what the gourd holds. Fire
// licks up over it, the burst gourd smoulders and flares, ice frosts it from
// the bottom, thunder runs in veins. More of it, faster, as the charge fills.
const shellVertex=`
#include <common>
#include <skinning_pars_vertex>
uniform float uPush;
varying vec3 vLocal;
varying vec3 vRel;
varying vec3 vNormal;
varying vec3 vView;
uniform vec3 uCenter;
void main(){
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  transformed+=normalize(objectNormal)*uPush;
  vLocal=position;
  vec4 world=modelMatrix*vec4(transformed,1.);
  vRel=world.xyz-uCenter;
  vec4 view=viewMatrix*world;
  vNormal=normalize(normalMatrix*objectNormal);
  vView=-view.xyz;
  gl_Position=projectionMatrix*view;
}`;
const shellFragment=`
precision highp float;
varying vec3 vLocal;
varying vec3 vRel;
varying vec3 vNormal;
varying vec3 vView;
uniform float uKind,uPower,uHold,uTime,uRadius,uHalf,uLayer,uSeed;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){
  float s=0.,a=.5;
  for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}
  return s;
}
// Cell edges for frost: distance to the nearest two jittered points.
float cells(vec3 p){
  vec3 i=floor(p),f=fract(p);
  float d1=8.,d2=8.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 g=vec3(x,y,z),o=vec3(hash(i+g),hash(i+g+11.3),hash(i+g+27.1));
    float d=length(g+o-f);
    if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;
  }
  return d2-d1;
}
void main(){
  vec3 q=vRel/max(uRadius,.01);
  float h=clamp(vRel.y/max(uHalf,.01)*.5+.5,0.,1.);
  float facing=clamp(dot(normalize(vNormal),normalize(vView)),0.,1.);
  float rim=pow(1.-facing,2.);
  float p=uPower,t=uTime;
  vec3 c=vec3(0.);float a=0.;
  if(uKind<1.5){
    // Fire (0) and the smothered burst fire (1).
    bool burst=uKind>.5;
    float speed=(burst?.9:1.3)*(1.+1.8*p);
    vec3 d=q*vec3(1.6,.75,1.6)*(uLayer>.5?.8:1.)+vec3(0.,-t*speed,uSeed);
    float n=fbm(d*1.6);
    float tongue=n+.35*h+.18*rim-.08;
    float cover=burst?.67-.16*p:.71-.18*p;
    float flame=smoothstep(cover,cover+.16,tongue);
    float core=smoothstep(cover+.10,cover+.30,tongue);
    vec3 deep=burst?vec3(.30,.06,.02):vec3(.42,.09,.02);
    vec3 mid=burst?vec3(.78,.24,.06):vec3(.92,.38,.10);
    vec3 top=vec3(1.,.78,.42);
    c=mix(deep,mid,flame);c=mix(c,top,core*(.5+.5*p));
    a=flame*(.45+.35*p);
    if(burst){
      // Char and smoke sit in patches; a slow flare runs through the embers.
      float char=smoothstep(.45,.65,fbm(q*2.2+vec3(uSeed,-t*.35,0.)));
      float flare=pow(.5+.5*sin(t*(3.+7.*p)+n*6.),6.)*(.4+.6*p);
      c=mix(c,vec3(.05,.035,.03),char*.75);
      a=max(a*(1.-.4*char),char*(.35+.15*p));
      c+=vec3(.9,.42,.14)*flare*flame*.6;
    }
    if(uLayer>.5){a*=smoothstep(.35,.9,rim)*smoothstep(.45,.85,h+.25*n)*.8;}
  }else if(uKind<2.5){
    // Ice: rime creeps up from the bottom of the gourd; feathered, broken,
    // a white bloom on the skin rather than a lattice over it.
    float reach=.20+.75*p+.06*sin(t*.8);
    float body=fbm(q*2.4+uSeed);
    float frost=smoothstep(reach,reach-.30,h+.35*(body-.5));
    float edge=cells(q*3.1+uSeed+.6*fbm(q*5.+uSeed));
    float vein=(1.-smoothstep(.03,.12,edge))*smoothstep(.45,.62,fbm(q*7.+uSeed*2.));
    float feather=smoothstep(.48,.78,fbm(q*9.+vec3(0.,uSeed,0.)));
    c=mix(vec3(.66,.80,.86),vec3(.94,.98,1.),max(vein,feather*.6));
    a=frost*(.16+.40*feather+.45*vein)*(.65+.35*p);
    if(uLayer>.5)a=0.;
  }else{
    // Thunder (3) and the sky thunder (4): veins that jump between beats.
    bool sky=uKind>3.5;
    float beat=floor(t*(7.+13.*p));
    vec3 jump=vec3(hash(vec3(beat,1.,uSeed)),hash(vec3(beat,2.,uSeed)),hash(vec3(beat,3.,uSeed)))*9.;
    float n=fbm(q*(sky?1.9:2.3)+jump);
    float vein=1.-abs(n-.5)*2.;
    float width=(sky?.965:.975)-.02*p;
    float line=smoothstep(width,1.,vein);
    float live=step(.30-.22*p,hash(vec3(beat,7.,uSeed)));
    // Only a patch or two of the skin carries a vein at once.
    float zone=smoothstep(.52-.12*p,.66-.12*p,noise(q*1.3+jump*.7));
    line*=zone;
    float halo=smoothstep(width-.10,1.,vein)*.28*zone;
    vec3 tint=sky?vec3(.88,.86,1.):vec3(.78,.72,1.);
    c=mix(tint*.55,mix(tint,vec3(1.),.6),line);
    a=(line*(.65+.30*p)+halo*(.35+.35*p))*live;
    if(uLayer>.5)a=0.;
  }
  a*=uHold;
  if(a<.01)discard;
  gl_FragColor=vec4(c,min(a,.95));
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;
const shellKinds={fire:0,burst:1,ice:2,thunder:3,sky:4};

const color=new THREE.Color(),toward=new THREE.Color(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3();
let seed=0x2f6e2b1;
function rand(){
  seed=Math.imul(seed^seed>>>15,seed|1);seed^=seed+Math.imul(seed^seed>>>7,seed|61);
  return ((seed^seed>>>14)>>>0)/4294967296;
}
function sphere(out,r=1){
  const z=rand()*2-1,a=rand()*Math.PI*2,s=Math.sqrt(1-z*z);
  return out.set(Math.cos(a)*s*r,z*r,Math.sin(a)*s*r);
}

// The centre and half size of the vertices a bone carries, in that bone's frame.
function boneBounds(root,boneName){
  const box=new THREE.Box3(),p=new THREE.Vector3(),n=new THREE.Vector3(),m=new THREE.Matrix4(),r=new THREE.Matrix3(),points=[],normals=[];
  root.traverse(part=>{
    if(!part.isSkinnedMesh)return;
    const index=part.skeleton.bones.findIndex(bone=>bone.name===boneName);
    if(index<0)return;
    const skin=part.geometry.getAttribute('skinIndex'),weight=part.geometry.getAttribute('skinWeight');
    const position=part.geometry.getAttribute('position'),normal=part.geometry.getAttribute('normal');
    m.copy(part.skeleton.boneInverses[index]).multiply(part.bindMatrix);
    r.getNormalMatrix(m);
    for(let i=0;i<position.count;i++){
      let w=0;
      for(let j=0;j<4;j++)if(skin.getComponent(i,j)===index)w+=weight.getComponent(i,j);
      if(w<.5)continue;
      p.fromBufferAttribute(position,i).applyMatrix4(m);
      box.expandByPoint(p);
      points.push(p.x,p.y,p.z);
      if(normal){n.fromBufferAttribute(normal,i).applyMatrix3(r).normalize();normals.push(n.x,n.y,n.z);}else normals.push(0,1,0);
    }
  });
  return box.isEmpty()?null:{center:box.getCenter(new THREE.Vector3()),size:box.getSize(new THREE.Vector3()),points,normals};
}

class Motes {
  constructor(){
    const geometry=new THREE.BufferGeometry();
    this.position=new Float32Array(maxMotes*3);
    this.tint=new Float32Array(maxMotes*3);
    this.look=new Float32Array(maxMotes*2);
    geometry.setAttribute('position',new THREE.BufferAttribute(this.position,3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('tint',new THREE.BufferAttribute(this.tint,3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('look',new THREE.BufferAttribute(this.look,2).setUsage(THREE.DynamicDrawUsage));
    this.points=new THREE.Points(geometry,new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
      uniforms:{uViewHeight:{value:720}},vertexShader:moteVertex,fragmentShader:moteFragment}));
    this.points.frustumCulled=false;
    this.points.renderOrder=38;
    this.list=[];
  }
  // kind 'free' moves by velocity; 'gather' closes on an anchor.
  add(m){
    if(this.list.length>=maxMotes-2)this.list.shift();
    this.list.push({age:0,size1:m.size0,alpha:1,shape:0,drag:0,lift:0,...m});
  }
  step(dt,anchors){
    for(const m of this.list){
      m.age+=dt;
      if(m.gather){
        const anchor=anchors[m.gather];
        if(!anchor){m.age=m.life;continue;}
        const t=Math.min(1,m.age/m.life),close=1-Math.pow(1-t,2.2);
        const turn=m.curl*t;
        const c=Math.cos(turn),s=Math.sin(turn);
        const ox=m.offset.x*c-m.offset.z*s,oz=m.offset.x*s+m.offset.z*c;
        m.at??=new THREE.Vector3();
        m.at.set(ox,m.offset.y,oz).multiplyScalar(1-close).add(anchor);
      }else if(m.bone){
        // Rides on the tool: a point of its skin, plus a drift in the world.
        m.vel.y+=m.lift*dt;
        m.vel.multiplyScalar(Math.max(0,1-m.drag*dt));
        m.offset.addScaledVector(m.vel,dt);
        m.at??=new THREE.Vector3();
        m.bone.localToWorld(m.at.copy(m.local)).add(m.offset);
      }else{
        m.vel.y+=m.lift*dt;
        m.vel.multiplyScalar(Math.max(0,1-m.drag*dt));
        m.at.addScaledVector(m.vel,dt);
      }
    }
    this.list=this.list.filter(m=>m.age<m.life);
  }
  write(heldAlpha){
    let i=0;
    for(const m of this.list){
      const t=Math.min(1,m.age/m.life);
      const fade=m.gather?Math.min(1,t*4)*(1-Math.pow(t,6)):Math.min(1,t*6)*(1-t);
      this.position.set([m.at.x,m.at.y,m.at.z],i*3);
      color.set(m.color);
      if(m.to)color.lerp(toward.set(m.to),t);
      this.tint.set([color.r,color.g,color.b],i*3);
      const alpha=Math.max(0,Math.min(.999,m.alpha*fade*heldAlpha));
      this.look[i*2]=m.shape*2+alpha;
      this.look[i*2+1]=m.size0+(m.size1-m.size0)*t;
      i++;
    }
    const g=this.points.geometry;
    for(const attr of Object.values(g.attributes))uploadPrefix(attr,i);
    g.setDrawRange(0,i);
  }
}

class Crackle {
  constructor(){
    this.count=4*8;
    const geometry=new THREE.BufferGeometry();
    this.position=new Float32Array(this.count*2*3);
    geometry.setAttribute('position',new THREE.BufferAttribute(this.position,3).setUsage(THREE.DynamicDrawUsage));
    this.lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:'#cfc6ff',transparent:true,
      opacity:0,depthWrite:false,toneMapped:false}));
    this.lines.frustumCulled=false;
    this.lines.renderOrder=39;
    this.next=0;this.used=0;
  }
  // Short broken arcs hugging the gourd; one may climb from the mouth.
  strike(point,radius,mouth,arcs,climb){
    let k=0;
    const write=(a,b)=>{if(k>=this.count)return;this.position.set([a.x,a.y,a.z,b.x,b.y,b.z],k*6);k++;};
    for(let n=0;n<arcs;n++){
      // Between two nearby points of the skin, kinked and lifted off it.
      const from=point();
      let to=point();
      for(let tries=0;tries<4&&from.distanceTo(to)>radius*1.1;tries++)to=point();
      let prev=from;
      const pieces=6;
      for(let i=1;i<=pieces;i++){
        const t=i/pieces;
        const p=new THREE.Vector3().lerpVectors(from,to,t);
        const kink=radius*.10*Math.sin(Math.PI*t);
        p.x+=(rand()-.5)*kink*2;p.y+=(rand()-.5)*kink*2;p.z+=(rand()-.5)*kink*2;
        write(prev,p);prev=p;
      }
    }
    if(climb&&mouth){
      let prev=mouth.clone();
      const reach=radius*(.6+.7*rand());
      for(let i=1;i<=6;i++){
        const p=mouth.clone();p.y+=reach*i/6;
        p.x+=(rand()-.5)*radius*.3;p.z+=(rand()-.5)*radius*.3;
        write(prev,p);prev=p;
      }
    }
    this.used=k;
    for(let j=k*6;j<this.position.length;j++)this.position[j]=0;
    uploadPrefix(this.lines.geometry.attributes.position,k*2);
    this.lines.geometry.setDrawRange(0,k*2);
  }
}

export class ToolVfx {
  constructor(group){
    this.group=new THREE.Group();
    this.group.name='damheo-tool-vfx';
    this.motes=new Motes();
    this.crackle=new Crackle();
    this.group.add(this.motes.points,this.crackle.lines);
    group.add(this.group);
    this.hold=0;this.charge=0;this.power=0;this.spawn={};this.flash=0;
    this.anchors={};
  }

  // `skill` is the art being readied (null when not), `power` the real
  // charge (null when not charging).
  update(entry,skill,power,dt,time,camera,viewHeight,reduced){
    const step=Math.max(0,Math.min(.1,dt||0));
    const tool=!skill?null:staffSkills.has(skill)?'staff':gourdKinds[skill]?'gourd':stakeKinds[skill]!==undefined?'stake':null;
    if(tool&&tool!==this.tool){this.tool=tool;}
    if(skill)this.skill=skill;
    const ease=(value,target,rise,fall)=>target>value?Math.min(target,value+step/rise):Math.max(target,value-step/fall);
    this.hold=ease(this.hold,tool?1:0,.25,.18);
    const charging=tool&&power!==null&&power!==undefined;
    this.charge=ease(this.charge,charging?1:0,.12,.22);
    if(charging)this.power=power;else this.power=Math.max(0,this.power-step*2);
    const rig=entry.rig;
    entry.toolFrame??={
      gourd:boneBounds(rig,'Gourd'),
    };
    const anchors=this.anchors;
    anchors.fork=this.bonePoint(rig,'StaffFork',null,anchors.fork);
    const gourd=entry.toolFrame.gourd;
    anchors.gourd=gourd?this.bonePoint(rig,'Gourd',gourd.center,anchors.gourd):null;
    anchors.mouth=this.bonePoint(rig,'GourdMouth',null,anchors.mouth);
    const scale=entry.root.scale.y;
    const gourdRadius=gourd?Math.min(gourd.size.x,gourd.size.y,gourd.size.z)*.5*scale:.05;
    this.stakeGlyphs(entry,this.tool==='stake'?this.skill:null,time,reduced);
    this.gourdShell(entry,this.tool==='gourd'?gourdKinds[this.skill]:null,gourd,anchors.gourd,scale,time,reduced);

    const visible=this.hold>.001||this.motes.list.length>0;
    this.group.visible=visible||this.crackle.used>0;
    if(!visible){this.crackle.lines.material.opacity=0;this.crackle.used=0;return;}
    if(reduced){this.motes.list.length=0;this.crackle.lines.material.opacity=0;this.motes.write(0);return;}
    const p=this.power*this.charge,h=this.hold;
    const emit=(key,rate,make)=>{
      if(rate<=0)return;
      this.spawn[key]=(this.spawn[key]??rand())+rate*step;
      while(this.spawn[key]>=1){this.spawn[key]-=1;make();}
    };
    if(this.tool==='staff'&&anchors.fork&&h>.01)this.staff(anchors,p,h,emit,scale);
    if(this.tool==='gourd'&&anchors.gourd&&h>.01)this.gourd(anchors,gourdKinds[this.skill],p,h,emit,gourdRadius,time,step,gourd,rig.getObjectByName('Gourd'),camera);
    else{
      this.crackle.lines.material.opacity=Math.max(0,this.crackle.lines.material.opacity-step*8);
      if(!this.crackle.lines.material.opacity&&this.crackle.used){this.crackle.used=0;this.crackle.lines.geometry.setDrawRange(0,0);}
    }
    if(this.tool==='stake'&&entry.stakeCarve&&h>.01)this.stake(entry,p,emit,scale);
    this.motes.step(step,anchors);
    this.motes.points.material.uniforms.uViewHeight.value=viewHeight||720;
    this.motes.write(1);
  }

  bonePoint(rig,name,local,out){
    const bone=rig.getObjectByName(name);
    if(!bone)return null;
    out??=new THREE.Vector3();
    return local?bone.localToWorld(out.copy(local)):bone.getWorldPosition(out);
  }

  // The coil's eye draws breath: ash-pale motes and a few dry ink flecks
  // close in on it, and a dull light rises there with the charge.
  staff(anchors,p,h,emit,scale){
    const c=this.charge;
    if(c>.01){
      emit('staffMote',(22+60*p)*c,()=>{
        const r=(.11+.15*rand())*scale,offset=sphere(new THREE.Vector3(),r);
        offset.y=offset.y*.7+.03*scale;
        const ink=rand()<.45;
        this.motes.add({gather:'fork',offset,curl:(rand()-.5)*2.4,life:.55+.45*rand()-.2*p,
          size0:(ink?.010:.006+.005*rand())*scale,size1:.003*scale,alpha:ink?.8:.6+.3*p,
          color:ink?'#1a1816':'#d8d4c6',shape:ink?2:0});
      });
      emit('staffGlow',(10+22*p)*c,()=>{
        this.motes.add({at:anchors.fork.clone(),vel:new THREE.Vector3(),life:.16+.08*rand(),gather:null,
          size0:(.05+.09*p)*scale*(.8+.4*rand()),size1:(.055+.10*p)*scale,alpha:(.16+.38*p)*c,
          color:p>.9?'#f2ead6':'#cfcbbd',shape:3});
      });
    }
  }

  gourd(anchors,kind,p,h,emit,radius,time,step,frame,bone,camera){
    const center=anchors.gourd,mouth=anchors.mouth??center;
    const lively=1+1.6*p,big=1+.6*p;
    // A point on the gourd's own skin (in the Gourd bone's frame), lifted a
    // little off it along its outward direction. `upper` favours points
    // facing up in the world, where fire would sit.
    // A point of the gourd's own skin, favouring the side the lens sees so
    // the effect is never hidden behind the gourd itself, and (for fire) the
    // side facing up. It is lifted `out` metres off the skin.
    const points=frame.points,normals=frame.normals,count=points.length/3;
    const eye=camera?.position;
    const skin=(upper=0,out=0)=>{
      let best=-1,score=-Infinity;
      for(let k=0;k<5;k++){
        const i=Math.floor(rand()*count)*3;
        const at=bone.localToWorld(v3.set(points[i],points[i+1],points[i+2]));
        const normal=v2.set(normals[i],normals[i+1],normals[i+2]).transformDirection(bone.matrixWorld);
        const s=(eye?normal.dot(v1.copy(eye).sub(at).normalize()):0)+upper*.6*normal.y+rand()*.25;
        if(s>score){score=s;best=i;}
      }
      return new THREE.Vector3(points[best],points[best+1],points[best+2])
        .addScaledVector(v2.set(normals[best],normals[best+1],normals[best+2]),out);
    };
    const on=(local,extra)=>({bone,local,offset:new THREE.Vector3(),...extra});
    const world=local=>bone.localToWorld(local.clone());
    if(kind!=='thunder'&&kind!=='sky'&&this.crackle.used){
      this.crackle.used=0;this.crackle.lines.geometry.setDrawRange(0,0);
    }
    if(kind==='fire'||kind==='burst'){
      const dark=kind==='burst';
      emit('ember',(1.5+7*p)*h,()=>{
        const at=world(skin(1,.004));
        this.motes.add({at,vel:new THREE.Vector3((rand()-.5)*.06,.07+.10*rand(),(rand()-.5)*.06),
          lift:.05,drag:.8,life:.35+.3*rand(),size0:radius*.14,size1:radius*.05,alpha:.9,color:'#ffc36e',to:'#5a2410',shape:0});
      });
      emit('smoke',(dark?5:1.6)*(1+p)*h,()=>{
        const at=world(skin(1,.004));at.y+=radius*.3;
        this.motes.add({at,vel:new THREE.Vector3((rand()-.5)*.015,.035+.03*rand(),(rand()-.5)*.015),
          lift:.01,drag:.4,life:.6+.4*rand(),size0:radius*.45,size1:radius*(dark?1.5:1.1),alpha:dark?.30:.16,color:'#2a2522',shape:0});
      });
      if(dark){
        // Smothered sputter: a few sparks jump at once, more often as it fills.
        emit('pop',(.9+2.6*p)*h,()=>{
          const from=skin(1,.004);
          for(let i=0;i<4;i++)this.motes.add(on(from.clone(),{vel:sphere(new THREE.Vector3(),.12+.10*rand()).add(v1.set(0,.04,0)),
            lift:-.2,drag:1.5,life:.16+.14*rand(),size0:radius*.16,size1:radius*.04,alpha:1,color:'#ffd08a',to:'#7a2a10',shape:0}));
        });
      }
    }else if(kind==='ice'){
      emit('mist',(9+12*p)*h,()=>{
        this.motes.add(on(skin(0,.006),{vel:new THREE.Vector3((rand()-.5)*.012,-.012-.015*rand(),(rand()-.5)*.012),
          lift:-.01,drag:.5,life:.7+.5*rand(),size0:radius*.40,size1:radius*(1.0+.4*p),alpha:.22+.14*p,color:'#cfe2e8',shape:0}));
      });
      emit('glint',(4+12*p)*h,()=>{
        this.motes.add(on(skin(0,.002),{vel:new THREE.Vector3(),life:.10+.10*rand(),size0:radius*.20,size1:radius*.04,
          alpha:.9,color:'#f2fbff',shape:3}));
      });
    }else{
      const sky=kind==='sky';
      // Crackle: brief, broken arcs; quicker and more of them as it fills.
      this.next=(this.next??0)-step;
      if(this.next<=0){
        const live=rand()<.55+.4*p;
        // The veins run in the gourd's skin; only now and then, late in the
        // charge, does one leave the mouth.
        const climb=this.charge>.5&&rand()<(sky?.25:.10)+.45*p;
        if(live&&climb)this.crackle.strike(()=>world(skin(0,.006)),radius,mouth,0,true);
        else{this.crackle.used=0;this.crackle.lines.geometry.setDrawRange(0,0);}
        this.next=(.05+.10*rand())/(1+2.2*p);
        this.flash=live&&climb?1:0;
      }
      const material=this.crackle.lines.material;
      material.color.set(sky?'#e6e0ff':'#c9bff6');
      this.flash=Math.max(0,this.flash-step*9);
      material.opacity=h*(.45+.45*p)*(.4+.6*this.flash);
      emit('spark',(3+12*p)*h,()=>{
        this.motes.add(on(skin(0,.004),{vel:sphere(new THREE.Vector3(),.03),life:.07+.07*rand(),size0:radius*.22,size1:radius*.06,
          alpha:.9,color:sky?'#f1eeff':'#ddd6ff',shape:3}));
      });
    }
    if(this.charge>.01){
      // While it fills, the gourd draws its element in: a slow whorl that
      // narrows on the mouth, and a dull light there that swells with it.
      const tint=gourdTint[kind],c=this.charge;
      emit('gather',(16+46*p)*c,()=>{
        const r=radius*(1.6+1.4*rand()),a=rand()*Math.PI*2;
        const offset=new THREE.Vector3(Math.cos(a)*r,radius*(.2+1.2*rand())-radius*.3,Math.sin(a)*r);
        this.motes.add({gather:'mouth',offset,curl:(2.4+2.2*rand())*(1+p),life:.55+.35*rand()-.15*p,
          size0:radius*(.10+.08*rand()),size1:radius*.03,alpha:.45+.45*p,color:tint,
          to:kind==='fire'||kind==='burst'?'#ffd9a0':null,shape:kind==='ice'||kind==='thunder'||kind==='sky'?3:0});
      });
      emit('mouthGlow',(10+16*p)*c,()=>{
        this.motes.add({gather:null,at:mouth.clone(),vel:new THREE.Vector3(),life:.18+.08*rand(),
          size0:radius*(.5+1.4*p)*(.85+.3*rand()),size1:radius*(.6+1.6*p),alpha:(.10+.32*p)*c,color:tint,shape:3});
      });
    }
  }

  // Glow rises in the carved marks, and a few motes leave them.
  stake(entry,p,emit,scale){
    const cut=entry.stakeCarve,c=this.charge,totem=cut?.bone;
    if(c<.01||!totem||totem.scale.y<.5)return;
    const tint=stakeTint[stakeKinds[this.skill]??0];
    emit('stakeMote',(8+30*p)*c,()=>{
      const at=totem.localToWorld(carvePoint());
      this.motes.add({at,vel:new THREE.Vector3((rand()-.5)*.03,.05+.08*rand(),(rand()-.5)*.03),lift:.05,drag:.8,
        life:.4+.4*rand(),size0:(.010+.008*rand())*scale,size1:.002*scale,alpha:.5+.45*p,color:tint.getStyle(),shape:0});
    });
  }

  // The marks are cut into the stake itself (once per actor); readying an
  // art picks its column and colour, charging lights the cut.
  stakeGlyphs(entry,skill,time,reduced){
    if(entry.stakeCarve===undefined){
      let mesh=null;
      entry.rig.traverse(o=>{if(!mesh&&o.isSkinnedMesh&&/^Totem/.test(o.name))mesh=o;});
      const cut=mesh&&carveStake(mesh);
      // The actor restores each part's base material from entry.meshes.
      const record=cut&&entry.meshes?.find(m=>m.part===mesh);
      if(record)record.material=cut.material;
      entry.stakeCarve=cut?{...cut,bone:entry.rig.getObjectByName('Totem')}:null;
      if(cut)this.usedCarving=true;
    }
    const cut=entry.stakeCarve;
    if(!cut)return;
    const u=cut.uniforms;
    if(skill){
      const index=stakeKinds[skill]??0;
      u.uCarveColumn.value=index;
      u.uCarveColor.value.copy(stakeTint[index]);
    }
    // Readied, the cut only holds a dull ember of the colour; charging, it glows.
    const target=skill?.02+this.charge*(.04+1.25*this.power*this.power):0;
    u.uCarveGlow.value+=(target-u.uCarveGlow.value)*.2;
    u.uCarveTime.value=reduced?0:time;
  }

  // A second skin over the waist gourd, a few millimetres off it. (An outer
  // silhouette layer read as a glass bubble and was dropped; uLayer stays
  // for a later one.)
  prepareGourd(entry){
    if(!entry.gourdShells){
      let part=null;
      entry.rig.traverse(o=>{if(!part&&o.isSkinnedMesh&&/^Gourd.*waist/.test(o.name))part=o;});
      entry.gourdShells=part?[0].map(layer=>{
        const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
          uniforms:{uKind:{value:0},uPower:{value:0},uHold:{value:0},uTime:{value:0},uRadius:{value:.05},uHalf:{value:.08},
            uLayer:{value:layer},uSeed:{value:layer*3.7},uPush:{value:0},uCenter:{value:new THREE.Vector3()}},
          vertexShader:shellVertex,fragmentShader:shellFragment});
        const shell=new THREE.SkinnedMesh(part.geometry,material);
        shell.name=`GourdCharge${layer}`;
        shell.bindMode=part.bindMode;
        shell.bind(part.skeleton,part.bindMatrix);
        shell.position.copy(part.position);shell.quaternion.copy(part.quaternion);shell.scale.copy(part.scale);
        shell.frustumCulled=false;shell.renderOrder=36+layer;shell.visible=false;
        part.parent.add(shell);
        shell.userData.part=part;
        return shell;
      }):[];
    }
    return entry.gourdShells;
  }
  gourdShell(entry,kind,frame,center,scale,time,reduced){
    if(kind&&frame)this.prepareGourd(entry);
    if(!entry.gourdShells?.length)return;
    if(kind)this.shellKind=kind;
    const shown=!reduced&&this.hold>.01&&this.shellKind&&entry.gourdShells[0].userData.part.visible!==false;
    const p=this.power*this.charge;
    for(const shell of entry.gourdShells){
      shell.visible=!!shown;
      if(!shown)continue;
      const u=shell.material.uniforms,partScale=shell.userData.part.getWorldScale(v1).y||1;
      u.uKind.value=shellKinds[this.shellKind];
      u.uPower.value=p;
      // Readied, the gourd only stirs; the charge brings it over the skin.
      u.uHold.value=this.hold*(.45+.55*Math.max(this.charge,p));
      u.uTime.value=time;
      u.uRadius.value=Math.min(frame.size.x,frame.size.z)*.5*scale;
      u.uHalf.value=frame.size.y*.5*scale;
      if(center)u.uCenter.value.copy(center);
      const push=u.uLayer.value?.010+.008*p:.0025;
      u.uPush.value=push*scale/partScale;
    }
  }

  releaseActor(entry){
    for(const shell of entry.gourdShells??[]){shell.removeFromParent();shell.material.dispose();}
    entry.stakeCarve?.material.dispose();
  }

  dispose(){
    this.group.removeFromParent();
    this.motes.points.geometry.dispose();this.motes.points.material.dispose();
    this.crackle.lines.geometry.dispose();this.crackle.lines.material.dispose();
    // Injected through onBeforeCompile, outside the ordinary material maps.
    // Retire the renderer listener and upload, retaining the decoded image.
    if(this.usedCarving)marksTexture.dispose();
  }
}
