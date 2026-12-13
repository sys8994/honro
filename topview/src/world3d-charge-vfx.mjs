import {THREE} from '../characters/world-api.mjs';

// The aim-view charge sigil. One shader-drawn disc faces down the launch axis
// at the real launch point, and a few motes gather into it. Its motif follows
// the companion, the skill branch, and the stance locked for this cast; the
// filled share of the motif is always the real charge power.
//
// Palette and restraint follow WORLD_3D_SKILL_REDESIGN §7: Seolo ivory/brass
// hairlines, Damheo grey ink strokes and thin wavefronts, Hwigyeom silver
// blade marks, Sodan ash-violet spirit smoke. No bloom, no neon.

const kinds={archer:0,mage:1,knight:2,occultist:3};
const palette={archer:'#efe2bd',mage:'#d3dee0',knight:'#e9ecea',occultist:'#c4bbd4'};
// Branch tints mirror the training-tree headers in shared/engine/src/progression.ts.
const branchTint={
  archer:['#efe2bd','#bfc8ae','#bbc9cb','#b9a28a'],
  mage:['#d3dee0','#b98a61','#bbc9cb','#a9b496'],
  knight:['#e9ecea','#cbd2c6','#c1aa8d','#a9c5c7'],
  occultist:['#c4bbd4','#aebfb3','#c1a88e','#9fb5aa']
};
const stanceAccent={focus:'#ec7f5f',weight:'#93a9b6',blood:'#c9463a',sight:'#a9e2da'};
const classAccent={archer:'#fff3c5',mage:'#f3fbff',knight:'#ffffff',occultist:'#e9defa'};
const moteCount=32;

let branches;
/** 0 for a basic attack, 1..3 for the three active training branches. */
export function chargeBranch(skill){
  if(!branches){
    branches=new Map();
    for(const talent of globalThis.HONRO_CORE?.TALENTS??[])if(talent.branch<3)branches.set(talent.id,talent.branch+1);
  }
  return branches.get(skill?.id)??0;
}

const sigilVertex=`
varying vec2 vUv;
void main(){
  vUv=uv*2.-1.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const sigilFragment=`
precision highp float;
varying vec2 vUv;
uniform float uPower,uTime,uAlpha,uFull,uPing,uStance,uKind,uBranch;
uniform vec3 uColor,uAccent,uInk,uBright;
const float PI=3.14159265,TAU=6.2831853;
float sharp,halo,warm,AA;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
vec2 turn(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
// A stroke centred on distance zero.
void mark(float d,float w,float a){
  sharp=max(sharp,(1.-smoothstep(w-AA,w+AA,abs(d)))*a);
  halo=max(halo,(1.-smoothstep(w,w+.075,abs(d)))*a);
}
void markWarm(float d,float w,float a){
  float s=(1.-smoothstep(w-AA,w+AA,abs(d)))*a;
  warm=max(warm,s);mark(d,w,a);
}
// A filled shape: negative distance is inside.
void fill(float d,float a){
  sharp=max(sharp,(1.-smoothstep(-AA,AA,d))*a);
  halo=max(halo,(1.-smoothstep(0.,.075,d))*a);
}
void fillWarm(float d,float a){warm=max(warm,(1.-smoothstep(-AA,AA,d))*a);fill(d,a);}
void glow(float v){sharp=max(sharp,v);}
float reveal(float t,float p){return 1.-smoothstep(p*1.02-.012,p*1.02+.012,t);}
float segment(vec2 p,vec2 a,vec2 b){
  vec2 pa=p-a,ba=b-a;
  return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));
}

// Seolo — a drawn bow: both limbs fill from the nock upward while the sight
// ring tightens onto the arrow line.
void archer(vec2 p){
  float P=uPower,heavy=uBranch>2.5?1.75:1.;
  p/=mix(1.,.80,uStance);
  float r=length(p),a=atan(p.x,p.y),w=.013*heavy;
  float side=1.-abs(a)/PI;
  mark(r-.80,w*.55,.24);
  mark(r-.80,w*1.35,reveal(side,P));
  float tipAngle=PI*(1.-P);
  vec2 tip=vec2(sin(tipAngle),cos(tipAngle))*.80;
  if(uStance>.5)fillWarm(length(vec2(abs(p.x),p.y)-tip)-.032*heavy,step(.02,P));
  else fill(length(vec2(abs(p.x),p.y)-tip)-.030*heavy,step(.02,P));
  float ring=mix(.58,.23,P);
  float sight=uStance>.5?(abs(p.x)+abs(p.y))*.7071-ring*.86:r-ring;
  mark(sight,w,.8);
  vec2 q=abs(p);
  if(uBranch>1.5&&uBranch<2.5){
    // Lofted shots: three rising chevrons count the charge instead of ticks.
    for(int i=0;i<3;i++){
      float base=ring+.10+float(i)*.105;
      float d=abs(p.y-base+q.x*.62)*.85;
      float lit=smoothstep(float(i)/3.,float(i+1)/3.,P);
      mark(d,w,(.22+.70*lit)*(1.-smoothstep(.13,.15,q.x)));
    }
    mark(q.x,w,(1.-smoothstep(ring+.02,ring+.04,-p.y))*smoothstep(ring+.15,ring+.13,-p.y)*.8);
  }else{
    float len=uBranch>.5&&uBranch<1.5?.30:.13;
    float along=uBranch>.5&&uBranch<1.5?q.x:max(q.x,q.y);
    float across=uBranch>.5&&uBranch<1.5?q.y:min(q.x,q.y);
    float gate=smoothstep(ring+.025,ring+.045,along)*(1.-smoothstep(ring+.03+len,ring+.05+len,along));
    mark(across,w,gate*.82);
    if(uBranch>.5&&uBranch<1.5)mark(r-ring*.5,w*.6,.45);
  }
  if(uBranch>2.5){
    float phase=fract(uTime*.9);
    mark(r-mix(.80,ring,phase),w*.5,.42*P*(1.-phase));
  }
  float bead=.022+.016*uFull+(uStance>.5?.012:0.);
  if(uStance>.5)fillWarm(r-bead,.35+.65*P);
  else fill(r-bead,max(uFull,uBranch>.5&&uBranch<1.5?.4+.6*P:0.));
}

// Damheo — one loaded brush stroke closing its circle while breath gathers in.
void mage(vec2 p){
  float P=uPower,S=uStance,thick=mix(1.,1.65,S),time=uTime*mix(1.,.6,S);
  p/=mix(1.,1.16,S);
  float r=length(p),a=atan(p.x,p.y),t=fract(a/TAU);
  vec2 unit=vec2(cos(a),sin(a));
  float shape=r-.74;
  if(uBranch>2.5){
    // Array staves stand on an eight-sided ground.
    float sector=mod(a+PI/8.,PI/4.)-PI/8.;
    shape=r*cos(sector)/cos(PI/8.)-.74;
  }
  float pressure=noise(unit*2.3+7.);
  float w=(.020+.038*pressure)*thick;
  float dry=mix(.52,1.,smoothstep(.22,.55,noise(vec2(a*2.5,r*70.))));
  mark(shape,.008,.20);
  mark(shape,w,reveal(t,P)*dry);
  if(P>.02&&P<.995){
    float head=TAU*P;
    fill(length(p-vec2(sin(head),cos(head))*.74)-.050*thick,.95);
  }
  float count=uBranch>1.5&&uBranch<2.5?3.:2.;
  for(int i=0;i<3;i++){
    if(float(i)>=count)break;
    float phase=fract(time*.55+float(i)/count);
    float rr=length(p+vec2(0.,S*.13*phase));
    mark(rr-mix(.64,.12,phase),(uBranch>1.5&&uBranch<2.5?.009:.015)*thick,P*.60*sin(PI*phase));
  }
  if(uBranch>.5&&uBranch<1.5){
    // The gourd draws its charge in as a two-armed whirl.
    float arm=sin(2.*a+10.*r-time*3.2);
    float band=smoothstep(.12,.22,r)*(1.-smoothstep(.50,.62,r));
    float whirl=smoothstep(.80,.97,arm)*band*P*.62;
    warm=max(warm,whirl);glow(whirl);halo=max(halo,whirl*.7);
  }
  if(uBranch>2.5){
    vec2 q=abs(turn(p,PI/8.));
    float stave=smoothstep(.30,.32,max(q.x,q.y))*(1.-smoothstep(.50,.52,max(q.x,q.y)));
    mark(min(q.x,q.y),.011*thick,stave*(.25+.6*P));
  }
  float sigma=.05+.085*P;
  float core=exp(-r*r/(2.*sigma*sigma))*(.30+.60*P);
  glow(core);halo=max(halo,core*.6);
}

float crescent(vec2 p,float radius,float offset){
  return max(length(p)-radius,-(length(p-vec2(offset,0.))-radius*.97));
}
float bladeStroke(vec2 p,float radius,float offset,float span,float power,float ghost){
  float d=crescent(p,radius,offset);
  float along=(atan(p.y,-p.x)+span)/(2.*span);
  mark(d,.006,ghost);
  fill(d,reveal(along,power));
  return d;
}
// Hwigyeom — a blade edge catching light along its length.
float knight(vec2 p){
  float P=uPower,S=uStance;
  float beat=S*(.035*pow(max(0.,sin(uTime*5.2)),8.)+.022*pow(max(0.,sin(uTime*5.2-.9)),8.));
  p/=1.+beat;
  float r=length(p),a=atan(p.x,p.y),d;
  if(uBranch>1.5&&uBranch<2.5){
    // Charges: stacked spearheads fill toward the leap, wind streaming past.
    d=1.;
    for(int i=0;i<3;i++){
      float base=-.46+float(i)*.36,reach=.26+float(i)*.07;
      float c=abs(p.y-base+abs(p.x)*.95)*.72;
      float lit=smoothstep(float(i)/3.,float(i+1)/3.,P);
      float gate=1.-smoothstep(reach,reach+.02,abs(p.x));
      mark(c,.020+.012*lit,(.20+.80*lit)*gate);
      d=min(d,c+(1.-gate));
    }
    float lane=pow(noise(vec2(a*7.,3.)),5.);
    float rush=fract(r*1.6+uTime*2.1);
    glow(lane*smoothstep(.55,.70,r)*(1.-smoothstep(.92,1.,r))*sin(PI*rush)*P*.9);
  }else if(uBranch>2.5){
    // Sword-pressure: paired edges wheel around the launch axis.
    vec2 q=turn(p,uTime*(.5+1.1*P));
    d=min(bladeStroke(turn(q,.5),.74,.13,1.50,P,.28),bladeStroke(turn(q,.5+PI),.74,.13,1.50,P,.28));
    mark(r-.93,.006,.34*P);
  }else{
    float size=uBranch<.5?.84:1.;
    vec2 q=turn(p,-.62)/size;
    d=bladeStroke(q,.76,.18,1.58,P,.30);
    if(uBranch>.5)mark(crescent(q*1.22+vec2(.10,0.),.76,.18),.005,.34*P);
    float tipAngle=-1.58+3.16*P;
    vec2 tip=q-vec2(-cos(tipAngle),sin(tipAngle))*.76;
    float star=exp(-abs(tip.x*tip.y)*1400.)*exp(-dot(tip,tip)*26.)*step(.03,P);
    glow(star);
  }
  return d;
}

// Sodan — spirit smoke closing a ring around a small soul flame.
void occult(vec2 p){
  float P=uPower,S=uStance;
  float r=length(p),a=atan(p.x,p.y),t=fract(a/TAU);
  vec2 unit=vec2(cos(a),sin(a));
  float veil=mix(1.,.80,S);
  if(uBranch>1.5&&uBranch<2.5){
    // A paper talisman: the frame is brushed round, the three strokes are written.
    vec2 q=p;q.x+=sin(q.y*3.+uTime*2.)*.014;
    vec2 box=abs(q)-vec2(.33,.74);
    float frame=length(max(box,0.))+min(max(box.x,box.y),0.);
    mark(frame,.007,.22*veil);
    mark(frame,.016,reveal(t,P)*veil);
    for(int i=0;i<3;i++){
      float y=.40-float(i)*.33;
      float lit=smoothstep(float(i)/3.,float(i+1)/3.,P);
      markWarm(segment(q,vec2(-.17,y),vec2(.17,y-.03)),.022,(.16+.80*lit)*veil);
    }
    markWarm(segment(q,vec2(0.,.56),vec2(0.,mix(.56,-.50,P))),.016,.85*veil*step(.02,P));
  }else if(uBranch>2.5){
    // Soul-knots on one thread; each knot ties as the charge passes it.
    float spin=a-uTime*.25,step6=TAU/6.;
    float index=floor(spin/step6+.5);
    float lit=smoothstep(0.,.05,P-(mod(index,6.)+.6)/6.4);
    vec2 node=turn(vec2(0.,.66),-(index*step6+uTime*.25));
    mark(r-.66,.007,.48*veil);
    mark(length(p-node)-.062,.009,.70*veil);
    fill(length(p-node)-.062,lit*veil);
  }else{
    float wobble=(noise(unit*1.7+vec2(0.,uTime*.35))-.5)*.14;
    float d=r-(.70+wobble);
    float w=.018+.034*noise(unit*2.6-uTime*.2);
    mark(d,.007,.20*veil);
    mark(d,w,reveal(t,P)*.9*veil);
    float wisps=uBranch>.5?3.:2.;
    for(int i=0;i<3;i++){
      if(float(i)>=wisps)break;
      float head=uTime*.7+float(i)*TAU/wisps;
      float behind=mod(head-a,TAU);
      mark(d,.020,P*exp(-behind*2.4)*veil);
    }
  }
  float flicker=noise(vec2(uTime*2.3,p.x*5.));
  vec2 f=p-vec2(0.,.04*flicker);
  float sx=.045+.05*P,sy=sx*(f.y>0.?1.9:1.);
  float flame=exp(-(f.x*f.x/(2.*sx*sx)+f.y*f.y/(2.*sy*sy)))*(.30+.55*P)*(1.-.6*S);
  glow(flame);halo=max(halo,flame*.6);
  if(S>.5){
    // The opened eye: lids part with the charge around a steady iris.
    float open=mix(.07,.36,P),span=.80;
    float radius=(span*span+open*open)/(2.*open),lift=radius-open;
    float lids=max(length(p-vec2(0.,-lift))-radius,length(p-vec2(0.,lift))-radius);
    markWarm(lids,.013,.95);
    float iris=min(.16,open*.82);
    markWarm(r-iris,.011,smoothstep(.05,.25,P));
    fillWarm(r-iris*.36,smoothstep(.05,.25,P));
  }
}

void main(){
  vec2 p=vUv*1.06;
  AA=fwidth(p.x)*1.2+.0015;
  sharp=0.;halo=0.;warm=0.;
  float edge=1.;
  if(uKind<.5)archer(p);
  else if(uKind<1.5)mage(p);
  else if(uKind<2.5)edge=knight(p);
  else occult(p);
  float r=length(p);
  if(uKind>1.5&&uKind<2.5&&uStance>.5){
    // Burning blood licks off the edge.
    float lick=noise(vec2(atan(p.x,p.y)*2.6,r*4.-uTime*2.2));
    float aura=(1.-smoothstep(0.,.15,max(edge,0.)))*smoothstep(.40,.80,lick)*(.35+.65*uPower);
    warm=max(warm,aura);sharp=max(sharp,aura*.85);halo=max(halo,aura*.5);
  }
  if(uPing>0.&&uPing<1.)mark(r-mix(.80,1.02,uPing),.010,(1.-uPing)*.9);
  float fade=1.-smoothstep(.98,1.06,r);
  float alpha=max(sharp,halo*.40)*fade;
  float lit=clamp(sharp/max(alpha,1e-4),0.,1.);
  float accent=clamp(warm/max(sharp,1e-4),0.,1.);
  vec3 tone=mix(uColor,uAccent,accent);
  tone=mix(tone,uBright,uFull*(.34+.14*sin(uTime*7.))*(1.-.6*accent));
  gl_FragColor=vec4(mix(uInk,tone,lit),alpha*uAlpha);
  #include <colorspace_fragment>
}`;

const moteVertex=`
attribute vec4 seed;
uniform float uPower,uTime,uAlpha,uStance,uKind,uViewHeight;
varying float vAlpha,vWarm;
const float PI=3.14159265,TAU=6.2831853;
void main(){
  float rate=uKind<.5?1.1:uKind<1.5?.5:uKind<2.5?1.5:.36;
  float t=fract(seed.x+uTime*rate*mix(1.,.7,uStance*step(.5,uKind)*step(uKind,1.5)));
  float angle=seed.z*TAU;
  vec3 at;
  if(uKind<.5){
    float reach=mix(1.15,.72,uStance)*pow(1.-t,1.6);
    at=vec3(cos(angle)*reach,sin(angle)*reach,-1.3*(1.-t));
  }else if(uKind<1.5){
    angle+=t*3.;
    at=vec3(cos(angle),sin(angle)-uStance*.25*(1.-t),0.)*1.05*(1.-t);
  }else if(uKind<2.5){
    float reach=mix(.98,.34,t);
    at=vec3(cos(angle)*reach,sin(angle)*reach+uStance*t*.5,0.);
  }else{
    float sway=sin(uTime*.8+seed.w*6.)*.12;
    at=vec3(((seed.z-.5)*1.5+sway)*(1.-t*.82),mix(-.95,.12,t),0.);
  }
  vAlpha=sin(PI*t)*(.30+.70*uPower)*step(seed.y,.18+.82*uPower)*uAlpha;
  vWarm=uStance*step(.55,seed.w);
  vec4 view=modelViewMatrix*vec4(at,1.);
  gl_Position=projectionMatrix*view;
  float metres=(.030+.030*seed.w)*length(modelMatrix[0].xyz);
  gl_PointSize=max(1.5,metres*projectionMatrix[1][1]*uViewHeight*.5/max(.05,-view.z));
}`;

const moteFragment=`
precision highp float;
uniform vec3 uColor,uAccent;
varying float vAlpha,vWarm;
void main(){
  float d=length(gl_PointCoord-.5);
  float a=smoothstep(.5,.12,d)*vAlpha;
  if(a<.01)discard;
  gl_FragColor=vec4(mix(uColor,uAccent,vWarm),a);
  #include <colorspace_fragment>
}`;

const forward=new THREE.Vector3(0,0,1),scratch=new THREE.Color();

export class ChargeVfx {
  constructor(){
    const shared={
      uPower:{value:0},uTime:{value:0},uAlpha:{value:0},uStance:{value:0},uKind:{value:0},
      uColor:{value:new THREE.Color()},uAccent:{value:new THREE.Color()}
    };
    const options={transparent:true,depthWrite:false,depthTest:false,toneMapped:false,side:THREE.DoubleSide};
    this.sigil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({...options,
      uniforms:{...shared,uFull:{value:0},uPing:{value:1},uBranch:{value:0},
        uInk:{value:new THREE.Color('#0c100f')},uBright:{value:new THREE.Color()}},
      vertexShader:sigilVertex,fragmentShader:sigilFragment}));
    const seeds=new Float32Array(moteCount*4);
    // A fixed sequence keeps captures and reduced-motion frames repeatable.
    let state=0x9e3779b9;
    for(let i=0;i<seeds.length;i++){
      state=Math.imul(state^state>>>15,state|1);state^=state+Math.imul(state^state>>>7,state|61);
      seeds[i]=((state^state>>>14)>>>0)/4294967296;
    }
    const cloud=new THREE.BufferGeometry();
    cloud.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(moteCount*3),3));
    cloud.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,4));
    this.motes=new THREE.Points(cloud,new THREE.ShaderMaterial({...options,
      uniforms:{...shared,uViewHeight:{value:720}},vertexShader:moteVertex,fragmentShader:moteFragment}));
    this.motes.frustumCulled=false;
    this.object=new THREE.Group();
    this.object.name='aim3d-charge';
    this.object.renderOrder=40;
    this.sigil.renderOrder=40;this.motes.renderOrder=41;
    this.object.add(this.sigil,this.motes);
    this.object.visible=false;
    this.uniforms=shared;
    this.alpha=0;this.full=0;this.fullAt=null;this.size=.3;
  }

  /** `charge` is null once the hold ends, and the sigil lets go on its own. */
  update(charge,dt,time,camera,viewHeight,reduced){
    const u=this.uniforms,own=this.sigil.material.uniforms,step=Math.max(0,Math.min(.1,dt||0));
    if(!charge){
      if(!this.object.visible)return;
      this.alpha-=step/.16;
      if(this.alpha<=0||reduced||!step&&!dt){this.alpha=0;this.object.visible=false;this.full=0;this.fullAt=null;return;}
      this.object.scale.setScalar(this.size*(1+.35*(1-this.alpha)));
      u.uAlpha.value=this.alpha*this.alpha;
      return;
    }
    const {origin,direction,power,cls,branch,stance,color}=charge;
    const distance=camera?camera.position.distanceTo(origin):3;
    this.size=Math.max(.07,Math.min(.46,distance*.13));
    this.object.position.copy(origin).addScaledVector(direction,Math.min(.19,this.size*.6));
    this.object.quaternion.setFromUnitVectors(forward,direction);
    this.object.scale.setScalar(this.size);
    this.object.visible=true;
    this.alpha=reduced?1:Math.min(1,this.alpha+step/.10);
    const full=power>=1;
    this.full=reduced?+full:Math.max(0,Math.min(1,this.full+(full?step/.12:-step/.2)));
    if(full&&this.fullAt===null)this.fullAt=time;
    if(!full)this.fullAt=null;
    u.uPower.value=power;
    u.uTime.value=reduced?0:time;
    u.uAlpha.value=this.alpha*(reduced?.9:1);
    u.uStance.value=stance?1:0;
    u.uKind.value=kinds[cls]??0;
    const tint=branchTint[cls]?.[branch]??palette[cls]??'#ddc798';
    u.uColor.value.set(palette[cls]??tint).lerp(scratch.set(tint),.55);
    if(color)u.uColor.value.lerp(scratch.set(color),.22);
    u.uAccent.value.set(stanceAccent[stance]??classAccent[cls]??'#ffffff');
    own.uBranch.value=branch;
    own.uFull.value=this.full;
    own.uPing.value=this.fullAt===null||reduced?1:Math.min(1,(time-this.fullAt)/.45);
    own.uBright.value.set(classAccent[cls]??'#fff3c5');
    this.motes.visible=!reduced;
    this.motes.material.uniforms.uViewHeight.value=viewHeight||720;
  }

  dispose(){
    this.object.removeFromParent();
    this.sigil.geometry.dispose();this.sigil.material.dispose();
    this.motes.geometry.dispose();this.motes.material.dispose();
  }
}
