import {THREE} from '../characters/world-api.mjs';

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
// Carved-mark colours: cinnabar, amber lure, slate indigo, jade, ochre seal.
const stakeTint=['#c4452f','#d49a3e','#8296c4','#79b08c','#d2b25e'];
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
}`;

// The stake's carved marks: per-art brush strokes cut down the narrow faces.
const glyphVertex=`
varying vec2 vUv;
varying float vFace;
attribute float face;
void main(){
  vUv=uv;vFace=face;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const glyphFragment=`
precision highp float;
varying vec2 vUv;
varying float vFace;
uniform float uGlyph,uGlow,uTime,uAspect;
uniform vec3 uColor;
float hash(float n){return fract(sin(n)*43758.5453);}
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.,1.)),f.x),f.y);
}
float seg(vec2 p,vec2 a,vec2 b){
  vec2 pa=p-a,ba=b-a;
  return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));
}
// One character-like cluster of 3-5 brush strokes, fixed per art and cell.
float glyph(vec2 p,float seed){
  float ink=0.;
  for(int i=0;i<5;i++){
    float s=seed*13.7+float(i)*3.1;
    if(i>2&&hash(s+.7)<.45)continue;
    float kind=hash(s);
    vec2 a=vec2(hash(s+1.)*1.2-.6,hash(s+2.)*1.2-.6);
    vec2 d=kind<.4?vec2(1.,(hash(s+3.)-.5)*.3):kind<.75?vec2((hash(s+3.)-.5)*.35,1.):normalize(vec2(hash(s+3.)-.5,hash(s+4.)-.5));
    float len=.45+.55*hash(s+5.);
    vec2 b=a+d*len;
    vec2 pa=p-a,ba=b-a;
    float t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
    // Brush pressure: heavy entry, thinning exit, a little dry break.
    float w=.17*(1.15-.55*t)*(.8+.4*noise(vec2(t*6.,s)));
    float d0=length(pa-ba*t);
    ink=max(ink,(1.-smoothstep(w*.6,w,d0))*(.65+.35*step(.3,noise(vec2(t*9.,s+d0*20.)))));
  }
  return ink;
}
void main(){
  // Three marks down the face; the two broad faces carry different ones.
  float rows=3.;
  float v=vUv.y*rows,cell=floor(v);
  vec2 p=vec2((vUv.x-.5)*2.,(fract(v)-.5)*2.*uAspect);
  float ink=cell>=0.&&cell<rows?glyph(p*1.08,uGlyph*7.+cell*1.9+vFace*5.3):0.;
  // Cut edges are worn; the paint sits in the cut unevenly.
  ink*=.7+.3*noise(vUv*vec2(9.,40.));
  float breathe=.9+.1*sin(uTime*2.3+vUv.y*6.);
  vec3 dull=uColor*.42;
  vec3 lit=mix(uColor,vec3(1.,.96,.86),.22*uGlow);
  vec3 c=mix(dull,lit*(1.+.55*uGlow),clamp(uGlow*breathe,0.,1.));
  float a=ink*mix(.82,1.,uGlow);
  if(a<.02)discard;
  gl_FragColor=vec4(c,a);
}`;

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
    for(let j=i;j<maxMotes;j++){this.look[j*2]=0;this.look[j*2+1]=0;}
    const g=this.points.geometry;
    g.attributes.position.needsUpdate=g.attributes.tint.needsUpdate=g.attributes.look.needsUpdate=true;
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
    this.lines.geometry.attributes.position.needsUpdate=true;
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
      totem:boneBounds(rig,'Totem'),
    };
    const anchors=this.anchors;
    anchors.fork=this.bonePoint(rig,'StaffFork',null,anchors.fork);
    const gourd=entry.toolFrame.gourd;
    anchors.gourd=gourd?this.bonePoint(rig,'Gourd',gourd.center,anchors.gourd):null;
    anchors.mouth=this.bonePoint(rig,'GourdMouth',null,anchors.mouth);
    const scale=entry.root.scale.y;
    const gourdRadius=gourd?Math.min(gourd.size.x,gourd.size.y,gourd.size.z)*.5*scale:.05;
    this.stakeGlyphs(entry,this.tool==='stake'?this.skill:null,time,reduced);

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
    if(this.tool==='stake'&&entry.stakeGlyph&&h>.01)this.stake(entry,p,emit,scale);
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
      // Low tongues licking over the upper skin, not a bonfire.
      emit('flame',(dark?30:40)*lively*h,()=>{
        this.motes.add(on(skin(1,.006),{vel:new THREE.Vector3((rand()-.5)*.010,(.018+.022*rand())*big,(rand()-.5)*.010),
          lift:.03,drag:.8,life:(.20+.16*rand())*(1+.2*p),size0:radius*(.45+.25*rand())*big,size1:radius*.15,
          alpha:.50+.25*p,color:dark?'#c9542a':'#e47c38',to:'#3a1a10',shape:1}));
      });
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
        if(live)this.crackle.strike(()=>world(skin(0,.006)),radius,mouth,1+Math.round(rand()*(1+2*p)),sky&&rand()<.35+.5*p);
        else{this.crackle.used=0;this.crackle.lines.geometry.setDrawRange(0,0);}
        this.next=(.05+.10*rand())/(1+2.2*p);
        this.flash=live?1:0;
      }
      const material=this.crackle.lines.material;
      material.color.set(sky?'#e6e0ff':'#c9bff6');
      this.flash=Math.max(0,this.flash-step*9);
      material.opacity=h*(.45+.45*p)*(.4+.6*this.flash);
      emit('spark',(3+12*p)*h,()=>{
        this.motes.add(on(skin(0,.004),{vel:sphere(new THREE.Vector3(),.03),life:.07+.07*rand(),size0:radius*.22,size1:radius*.06,
          alpha:.9,color:sky?'#f1eeff':'#ddd6ff',shape:3}));
      });
      emit('static',(2+4*p)*h,()=>{
        this.motes.add(on(frame.center.clone(),{vel:new THREE.Vector3(),life:.10,size0:radius*(1.5+.8*p),size1:radius*(1.6+.9*p),
          alpha:.05+.08*p,color:sky?'#b7b0ff':'#8f86c8',shape:3}));
      });
    }
    if(this.charge>.01){
      // While it fills, the gourd draws its own element in at the mouth.
      const tint=gourdTint[kind];
      emit('gather',(10+40*p)*this.charge,()=>{
        const offset=sphere(new THREE.Vector3(),radius*(1.5+1.1*rand()));
        this.motes.add({gather:'mouth',offset,curl:(rand()-.5)*2,life:.45+.35*rand(),size0:radius*(.15+.10*rand()),
          size1:radius*.04,alpha:.5+.4*p,color:tint,shape:kind==='ice'?3:0});
      });
    }
  }

  // Glow rises in the carved marks, and a few motes leave them.
  stake(entry,p,emit,scale){
    const glyph=entry.stakeGlyph,c=this.charge;
    if(c<.01||!glyph.visible)return;
    const tint=stakeTint[stakeKinds[this.skill]??0];
    emit('stakeMote',(8+30*p)*c,()=>{
      const local=glyph.userData.surface();
      const at=glyph.localToWorld(local);
      this.motes.add({at,vel:new THREE.Vector3((rand()-.5)*.03,.05+.08*rand(),(rand()-.5)*.03),lift:.05,drag:.8,
        life:.4+.4*rand(),size0:(.010+.008*rand())*scale,size1:.002*scale,alpha:.5+.45*p,color:tint,shape:0});
    });
  }

  // A thin sleeve over the stake's faces carries the marks, parented to the
  // Totem bone so it shows and hides with the stake itself.
  stakeGlyphs(entry,skill,time,reduced){
    let glyph=entry.stakeGlyph;
    if(!glyph&&skill){
      const totem=entry.rig.getObjectByName('Totem'),bounds=entry.toolFrame?.totem;
      if(!totem||!bounds)return;
      glyph=entry.stakeGlyph=stakeSleeve(bounds);
      totem.add(glyph);
    }
    if(!glyph)return;
    const u=glyph.material.uniforms;
    if(skill){
      const index=stakeKinds[skill]??0;
      u.uGlyph.value=index;
      u.uColor.value.set(stakeTint[index]);
    }
    const target=skill?.12+1.0*this.charge*(.25+.75*this.power):0;
    u.uGlow.value+=(target-u.uGlow.value)*.2;
    u.uTime.value=reduced?0:time;
    glyph.visible=!!skill||u.uGlow.value>.01;
  }

  dispose(){
    this.group.removeFromParent();
    this.motes.points.geometry.dispose();this.motes.points.material.dispose();
    this.crackle.lines.geometry.dispose();this.crackle.lines.material.dispose();
  }
}

function stakeSleeve(bounds){
  const {center,size}=bounds;
  // Long axis of the stake in Totem space.
  const axis=size.x>size.y&&size.x>size.z?0:size.y>size.z?1:2;
  const across=[0,1,2].filter(i=>i!==axis);
  const length=size.getComponent(axis),lift=.0012;
  // Marks run the upper two thirds, clear of the point.
  const from=-length*.40,to=length*.36;
  const positions=[],uvs=[],faces=[],index=[];
  const put=(along,a,b)=>{
    const v=[0,0,0];v[axis]=center.getComponent(axis)+along;
    v[across[0]]=center.getComponent(across[0])+a;v[across[1]]=center.getComponent(across[1])+b;
    positions.push(...v);
  };
  const half=[size.getComponent(across[0])*.5+lift,size.getComponent(across[1])*.5+lift];
  for(let f=0;f<4;f++){
    const base=positions.length/3,sign=f<2?1:-1,primary=f%2===0;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const along=from+(to-from)*v,side=(u-.5)*2;
      if(primary)put(along,sign*half[0],side*half[1]*.86);
      else put(along,side*half[0]*.86,sign*half[1]);
      uvs.push(u,v);faces.push(f);
    }
    index.push(base,base+1,base+2,base,base+2,base+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('face',new THREE.Float32BufferAttribute(faces,1));
  geometry.setIndex(index);
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    uniforms:{uGlyph:{value:0},uGlow:{value:0},uTime:{value:0},uAspect:{value:(to-from)/3/(2*half[1]*.86)},uColor:{value:new THREE.Color()}},
    vertexShader:glyphVertex,fragmentShader:glyphFragment});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='StakeGlyphs';
  mesh.renderOrder=37;
  mesh.frustumCulled=false;
  mesh.userData.surface=()=>{
    const v=new THREE.Vector3();
    v.setComponent(axis,center.getComponent(axis)+from+(to-from)*rand());
    const face=Math.floor(rand()*4),primary=face%2===0,sign=face<2?1:-1;
    v.setComponent(across[0],center.getComponent(across[0])+(primary?sign*half[0]:(rand()-.5)*half[0]));
    v.setComponent(across[1],center.getComponent(across[1])+(primary?(rand()-.5)*half[1]:sign*half[1]));
    return v;
  };
  return mesh;
}
