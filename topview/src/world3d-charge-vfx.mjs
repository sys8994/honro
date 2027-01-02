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

// A loaded brush: pressure swells and thins along the stroke, the edge
// bleeds, and a fast stroke leaves dry streaks.
float stroke(float d,float w,float a,float along){
  float press=.62+.76*noise(vec2(along*2.1,7.3));
  float ww=w*press,ad=abs(d);
  float body=1.-smoothstep(ww*.5,ww+AA+.014,ad);
  float streak=noise(vec2(along*3.4,d/w*4.+11.));
  float dry=mix(1.,smoothstep(.24,.62,streak),.6*smoothstep(.25,1.,ad/ww+.25));
  halo=max(halo,(1.-smoothstep(ww,ww+.06,ad))*a*.6);
  return body*dry*a;
}
void brush(float d,float w,float a,float along){sharp=max(sharp,stroke(d,w,a,along));}
void brushWarm(float d,float w,float a,float along){
  float v=stroke(d,w,a,along);
  warm=max(warm,v);sharp=max(sharp,v);
}
void orb(vec2 p,float size,float a){
  float g=exp(-dot(p,p)/(2.*size*size))*a;
  glow(g);halo=max(halo,g*.5);
}

// Seolo — a bow-bent ink arc closes from the nock while three wind
// currents coil in toward the arrow.
void archer(vec2 p){
  float P=uPower,heavy=uBranch>2.5?1.6:1.;
  p/=mix(1.,.82,uStance);
  float r=length(p),a=atan(p.x,p.y);
  float side=1.-abs(a)/PI;
  brush(r-.76,.016,.20,a*1.5);
  float taper=.35+.65*smoothstep(0.,.14,P*1.02-side);
  brush(r-.76,.034*heavy*taper,reveal(side,P),a*1.5);
  float inner=mix(.54,.22,P);
  float swirl=sin(3.*(a+r*3.6-uTime*.55));
  float band=smoothstep(inner-.10,inner,r)*(1.-smoothstep(inner+.10,inner+.26,r));
  float wind=smoothstep(.70,.98,swirl)*band*(.30+.62*P)*mix(.6,1.,noise(vec2(a*3.,r*30.)));
  glow(wind);halo=max(halo,wind*.6);
  if(uBranch>.5&&uBranch<1.5){
    // Killing shots: one level stroke across the line of sight.
    float gate=smoothstep(inner*.5,inner*.5+.06,abs(p.x))*(1.-smoothstep(.56,.66,abs(p.x)));
    brush(p.y,.020,gate*(.35+.60*P),p.x*2.);
  }else if(uBranch>1.5&&uBranch<2.5){
    // Lofted shots: a rising arc drawn over the crown.
    float span=(p.x+.46)/.92;
    float gate=step(0.,span)*step(span,1.);
    float lift=p.y-(.60-1.7*p.x*p.x);
    brush(lift*.8,.012,gate*.20,p.x*3.);
    brush(lift*.8,.024*(.4+.6*sin(PI*clamp(span,0.,1.))),gate*reveal(span,P),p.x*3.);
  }else if(uBranch>2.5){
    float phase=fract(uTime*.9);
    brush(r-mix(.76,inner,phase),.014,.45*P*(1.-phase),a*2.);
  }
  float seed=.030+.030*P+.016*uFull;
  if(uStance>.5){
    // Stillness: a single cinnabar point where the arrow will go.
    float g=exp(-r*r/(2.*seed*seed))*(.55+.45*P);
    warm=max(warm,g);glow(g);halo=max(halo,g*.5);
  }else orb(p,seed,.25+.55*P);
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
    brush(min(q.x,q.y),.020*thick,stave*(.25+.6*P),max(q.x,q.y)*5.);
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
  float turnAt=atan(p.y,-p.x);
  float along=(turnAt+span)/(2.*span);
  float streak=noise(vec2(turnAt*2.6,(length(p)-radius)*46.));
  float dry=mix(.42,1.,smoothstep(.22,.60,streak));
  halo=max(halo,(1.-smoothstep(0.,.05,d))*ghost*.5);
  sharp=max(sharp,(1.-smoothstep(-.004,.02,d))*ghost*.5);
  float body=(1.-smoothstep(-.012,.016,d))*reveal(along,power)*dry;
  sharp=max(sharp,body);halo=max(halo,(1.-smoothstep(0.,.07,d))*reveal(along,power)*.6);
  return d;
}
// Hwigyeom — one dry-brushed sword stroke laid along the edge.
float knight(vec2 p){
  float P=uPower,S=uStance;
  float beat=S*(.035*pow(max(0.,sin(uTime*5.2)),8.)+.022*pow(max(0.,sin(uTime*5.2-.9)),8.));
  p/=1.+beat;
  float r=length(p),a=atan(p.x,p.y),d;
  if(uBranch>1.5&&uBranch<2.5){
    // Charges: three wind-blown slashes fill in the direction of the leap.
    d=1.;
    for(int i=0;i<3;i++){
      float shift=-.34+float(i)*.30;
      vec2 from=vec2(shift-.16,-.46+float(i)*.06),to=vec2(shift+.20,.46+float(i)*.06);
      vec2 pa=p-from,ba=to-from;
      float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
      float c=length(pa-ba*h);
      float lit=smoothstep(float(i)/3.,float(i+1)/3.,P);
      brush(c,(.022+.030*lit)*sin(PI*clamp(h,.04,.96)),.18+.82*lit*reveal(1.-h,lit),h*3.+float(i));
      d=min(d,c);
    }
    float lane=pow(noise(vec2(a*7.,3.)),5.);
    float rush=fract(r*1.6+uTime*2.1);
    glow(lane*smoothstep(.55,.70,r)*(1.-smoothstep(.92,1.,r))*sin(PI*rush)*P*.7);
  }else if(uBranch>2.5){
    // Sword-pressure: paired strokes wheel around the launch axis.
    vec2 q=turn(p,uTime*(.5+1.1*P));
    d=min(bladeStroke(turn(q,.5),.74,.13,1.50,P,.28),bladeStroke(turn(q,.5+PI),.74,.13,1.50,P,.28));
    brush(r-.93,.010,.30*P,a*2.);
  }else{
    float size=uBranch<.5?.84:1.;
    vec2 q=turn(p,-.62)/size;
    d=bladeStroke(q,.76,.18,1.58,P,.30);
    if(uBranch>.5)brush(crescent(q*1.22+vec2(.10,0.),.76,.18),.008,.34*P,atan(q.y,-q.x)*2.);
    float tipAngle=-1.58+3.16*P;
    vec2 tip=q-vec2(-cos(tipAngle),sin(tipAngle))*.76;
    glow(exp(-dot(tip,tip)*120.)*step(.03,P)*.9);
  }
  return d;
}

// Sodan — spirit smoke closing a ring around a small soul flame.
void occult(vec2 p){
  float P=uPower,S=uStance;
  float r=length(p),a=atan(p.x,p.y),t=fract(a/TAU);
  vec2 unit=vec2(cos(a),sin(a));
  float veil=mix(1.,.70,S);
  if(uBranch>1.5&&uBranch<2.5){
    // A paper charm, its cinnabar script written downward by the charge.
    vec2 q=p;q.x+=sin(q.y*3.+uTime*2.)*.016;
    vec2 box=abs(q)-vec2(.30,.74);
    float frame=length(max(box,0.))+min(max(box.x,box.y),0.);
    float paper=(1.-smoothstep(-.03,.03,frame))*(.16+.10*noise(q*9.))*veil;
    glow(paper);halo=max(halo,paper*.8);
    float written=mix(.60,-.58,P);
    float script=q.x-.13*sin(q.y*9.5)*(1.-smoothstep(.40,.62,abs(q.y)));
    float gate=step(written,q.y)*(1.-smoothstep(.58,.62,q.y));
    brushWarm(script,.030,gate*.95*veil*step(.02,P),q.y*4.);
    brushWarm(q.y-.52,.022,(1.-smoothstep(.13,.19,abs(q.x)))*smoothstep(.02,.12,P)*veil,q.x*5.);
  }else if(uBranch>2.5){
    // Soul-lights on one thread; each kindles as the charge passes it.
    float spin=a-uTime*.25,step6=TAU/6.;
    float index=floor(spin/step6+.5);
    float lit=smoothstep(0.,.05,P-(mod(index,6.)+.6)/6.4);
    vec2 node=turn(vec2(0.,.66),-(index*step6+uTime*.25));
    float wobble=(noise(unit*2.2+uTime*.2)-.5)*.05;
    brush(r-.66-wobble,.010,.40*veil,a*2.);
    vec2 at=p-node;at.y-=.03*lit;
    orb(at*vec2(1.,mix(1.,.62,step(0.,at.y)*lit)),.030+.034*lit,(.30+.70*lit)*veil);
  }else{
    float wobble=(noise(unit*1.7+vec2(0.,uTime*.35))-.5)*.14;
    float d=r-(.70+wobble);
    brush(d,.012,.20*veil,a*1.3);
    brush(d,.046,reveal(t,P)*.9*veil,a*1.3+uTime*.1);
    float wisps=uBranch>.5?3.:2.;
    for(int i=0;i<3;i++){
      if(float(i)>=wisps)break;
      float head=uTime*.7+float(i)*TAU/wisps;
      float behind=mod(head-a,TAU);
      brush(d,.030,P*exp(-behind*2.4)*veil,a*1.3);
    }
  }
  float flicker=noise(vec2(uTime*2.3,p.x*5.));
  vec2 f=p-vec2(0.,.04*flicker);
  float sx=.045+.05*P,sy=sx*(f.y>0.?1.9:1.);
  float flame=exp(-(f.x*f.x/(2.*sx*sx)+f.y*f.y/(2.*sy*sy)))*(.30+.55*P)*(1.-.5*S);
  glow(flame);halo=max(halo,flame*.6);
  if(S>.5){
    // The opened eye: two brushed lids part around a soul-light, no drawn iris.
    float open=mix(.06,.33,P),span=.78;
    float radius=(span*span+open*open)/(2.*open),lift=radius-open;
    float thin=max(0.,1.-pow(abs(p.x)/span,2.));
    float gate=1.-smoothstep(span-.04,span,abs(p.x));
    float upper=length(p-vec2(0.,-lift))-radius,lower=length(p-vec2(0.,lift))-radius;
    if(p.y>-.02)brushWarm(upper,.012+.040*thin,gate*.95,p.x*2.4);
    if(p.y<.02)brushWarm(lower,.008+.018*thin,gate*.60,p.x*2.4+5.);
    float light=min(.15,open*.62);
    float g=exp(-r*r/(2.*light*light))*smoothstep(.04,.3,P)*(.75+.2*sin(uTime*3.));
    warm=max(warm,g);glow(g);halo=max(halo,g*.5);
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
  if(uPing>0.&&uPing<1.)brush(r-mix(.78,1.0,uPing),.016,(1.-uPing)*.9,atan(p.x,p.y)*2.);
  float fade=1.-smoothstep(.98,1.06,r);
  float alpha=max(sharp,halo*.40)*fade;
  float lit=clamp(sharp/max(alpha,1e-4),0.,1.);
  float accent=clamp(warm/max(sharp,1e-4),0.,1.);
  vec3 tone=mix(uColor,uAccent,accent);
  tone=mix(tone,uBright,uFull*(.34+.14*sin(uTime*7.))*(1.-.6*accent));
  gl_FragColor=vec4(mix(uInk,tone,lit),alpha*uAlpha*.5);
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
  float a=(1.-smoothstep(.12,.5,d))*vAlpha*.55;
  if(a<.01)discard;
  gl_FragColor=vec4(mix(uColor,uAccent,vWarm),a);
  #include <colorspace_fragment>
}`;

const forward=new THREE.Vector3(0,0,1),view=new THREE.Vector3(),scratch=new THREE.Color();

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
    const distance=camera?Math.max(.55,camera.position.distanceTo(origin)):3;
    this.size=Math.max(.05,Math.min(.345,distance*.0975));
    this.place(origin,camera);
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

  /** Put the sigil on a world point, kept inside the frame. */
  place(point,camera){
    this.object.position.copy(point);
    if(!camera)return;
    // Up close (the eye-level lens) the launch point can sit beside or
    // behind the lens. Keep the sigil on screen, on the launch point's side.
    const at=view.copy(point).applyMatrix4(camera.matrixWorldInverse);
    const depth=Math.min(at.z,-.55),m=camera.projectionMatrix.elements;
    const reach=depth/Math.min(at.z,-.05);
    const x=(m[0]*at.x*reach+m[8]*depth)/-depth,y=(m[5]*at.y*reach+m[9]*depth)/-depth;
    const cx=Math.max(-.66,Math.min(.66,x)),cy=Math.max(-.60,Math.min(.52,y));
    if(at.z>-.55||cx!==x||cy!==y){
      at.set((cx*-depth-m[8]*depth)/m[0],(cy*-depth-m[9]*depth)/m[5],depth);
      this.object.position.copy(at.applyMatrix4(camera.matrixWorld));
    }
  }

  dispose(){
    this.object.removeFromParent();
    this.sigil.geometry.dispose();this.sigil.material.dispose();
    this.motes.geometry.dispose();this.motes.material.dispose();
  }
}
