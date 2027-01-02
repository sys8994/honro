import {THREE} from '../characters/world-api.mjs';

// Sodan's tool charge motion (SODAN-TOOL-1). Seolo pulls a string and the
// others move a weapon; Sodan's tools are a ghost-fire palm, a talisman and a
// shaman's bell, so their charge is told on the tool itself: the hand's
// ghost fire swells, the cinnabar script on the talisman smoulders, the bell
// trembles and rings out ink-ripples, and ash is drawn in from the air. It is
// separate from the charge-amount sigil (world3d-charge-vfx.mjs) and carries
// no rule: power only scales the look. Palette: ash, grey-violet, cinnabar;
// smoke, brush, dim light. No bloom, no hard geometry.
//
// Branch identity (progression.ts occultist rows):
//   혼행 (O01 basic, O02~O05, O16)  ghost fire, drawn out of the bell mouth
//     in the left hand for every art (user, 2026-12-15). The arts that were
//     cast from the right palm (O01, O02, O04, O05) keep their own fire
//     (`palmFire`), now held at the bell.
//   주박 (O06~O10)  the talisman's cinnabar script, one script per art.
//   초혼 (O11~O15)  a summoning knot of smoke over the palm; O13 a knot of
//     red thread, O15 the bell's echo.

// mode: 0 ghost fire, 1 phasing fire, 2 Hwangcheon spear, 3 returning pair,
//       4 wandering smoke, 5 lantern ember, 6 ink knot
// motes: 0 spiral in, 1 rise from below, 2 from every side, 3 echo shells, 4 orbit
const arts={
  O01:{tool:'bell',palmFire:1,mode:0,color:'#a99bc2',core:'#e2dbec',ash:'#3a3346'},
  O02:{tool:'bell',palmFire:1,mode:1,color:'#9fb2c9',core:'#e9f2ff',ash:'#2f3640'},
  O04:{tool:'bell',palmFire:1,mode:2,color:'#8c7350',core:'#d9c39b',ash:'#2a1d13'},
  O05:{tool:'bell',palmFire:1,mode:3,color:'#b3a6cf',core:'#f2edff',ash:'#383145',motes:4},
  O03:{tool:'bell',mode:0,color:'#b9addb',core:'#f1eaff',ash:'#3a3346',motes:1,rings:1},
  O16:{tool:'bell',mode:0,color:'#c4bbd4',core:'#fbf6ff',ash:'#3a3346',motes:2,rings:1,grand:1},
  O99:{tool:'bell',mode:0,color:'#c4bbd4',core:'#fbf6ff',ash:'#3a3346',motes:2,rings:1,grand:1},
  O06:{tool:'paper',script:1,ink:'#8e3b22',glow:'#c8612f',ash:'#2c211c'},
  O07:{tool:'paper',script:2,ink:'#9c1f1c',glow:'#d8392c',ash:'#2a1414'},
  O08:{tool:'paper',script:3,ink:'#a8402a',glow:'#e9c6a2',ash:'#2b2422'},
  O09:{tool:'paper',script:4,ink:'#6e2f5c',glow:'#b276c6',ash:'#261c2b'},
  O10:{tool:'paper',script:5,ink:'#5b3a1f',glow:'#a7773c',ash:'#1d150e',motes:1},
  O11:{tool:'palm',mode:4,color:'#aaa5b6',core:'#dcd8e4',ash:'#2e2b33'},
  O12:{tool:'palm',mode:5,color:'#a8763f',core:'#e6c48e',ash:'#2c2116'},
  O14:{tool:'palm',mode:6,color:'#5a4f66',core:'#b9aecb',ash:'#0f0c12',motes:1},
  O13:{tool:'palm',mode:6,color:'#8f2a26',core:'#e39a84',ash:'#210f10',motes:0},
  O15:{tool:'bell',mode:4,color:'#aebfb3',core:'#e4efe6',ash:'#28302b',motes:3,rings:2},
};
const sockets={palm:'SpiritPalm',bell:'BellLip',paper:'Paper'};
const castClips=new Set(['Spirit','Curse','Summon','BellRite']);
export const sodanToolArt=id=>arts[id?.startsWith?.('LO')?id.slice(1):id]??null;

const noiseGLSL=`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
`;
const quadVertex=`varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

// The fire: a pale core in a cold tongue, its edge eaten by noise so it never
// reads as a clean orb. Flicker is irregular; charge quickens and swells it.
const fireFragment=`
precision highp float;varying vec2 vUv;
uniform float uTime,uPower,uAlpha,uMode,uRelease,uSeed;uniform vec3 uColor,uCore,uAsh;
${noiseGLSL}
float tongue(vec2 p,float t,float stretch){
  vec2 q=p;q.x+=(fbm(vec2(p.y*2.2-t*1.7,uSeed))-.5)*.55*(p.y+1.);
  q.y+=.25;q.x*=1.+max(0.,q.y)*1.4/stretch;q.y/=mix(1.,1.45,step(.5,q.y))*stretch;
  float d=length(q*vec2(1.,.8));
  float edge=fbm(p*3.4+vec2(0.,-t*2.4)+uSeed);
  return 1.-smoothstep(.22,.62,d+(edge-.5)*.5);
}
void main(){
  vec2 p=vUv;float t=uTime*(.8+1.9*uPower);
  float flick=.72+.28*noise(vec2(t*3.1,uSeed))+.16*noise(vec2(t*9.,uSeed+3.))*uPower;
  float body=0.,core=0.,dark=0.;
  if(uMode<.5||abs(uMode-1.)<.5||abs(uMode-5.)<.5){
    body=tongue(p,t,1.);core=tongue(p*1.9+vec2(0.,.18),t*1.3,.85);
    if(abs(uMode-1.)<.5){ // a phasing fire thins in and out of the world
      float phase=smoothstep(.15,.85,noise(vec2(t*1.3,uSeed+7.)));
      body*=mix(.35,1.,phase);core*=phase;
      body*=.75+.25*sin(p.y*28.-t*6.);
    }
    if(abs(uMode-5.)<.5){core*=1.2;body*=1.05;}
  }else if(abs(uMode-2.)<.5){ // a long Hwangcheon spear, dark at the root
    vec2 q=vec2(p.x*2.4,p.y*.62);
    body=tongue(q,t,1.6);core=tongue(q*1.8+vec2(0.,.12),t*1.2,1.6);
    dark=(1.-smoothstep(.1,.7,length(p-vec2(0.,-.5))))*.8;
  }else if(abs(uMode-3.)<.5){ // two returning souls circle the palm
    for(int k=0;k<2;k++){
      float a=t*1.6+float(k)*3.14159;vec2 c=vec2(cos(a)*.42,sin(a)*.16+.05);
      float lag=a-.5;vec2 c2=vec2(cos(lag)*.42,sin(lag)*.16+.05);
      vec2 d=p-c,dt=c2-c;float h=clamp(dot(d,dt)/dot(dt,dt),0.,1.);float trail=length(d-dt*h);
      body=max(body,exp(-trail*trail/.014)*(1.-.5*h));
      core=max(core,exp(-dot(d,d)/.004));
    }
    body=max(body,tongue(p*1.8,t,1.)*.35);
  }else{ // smoke knots: wandering grey, or summoned ink
    vec2 q=p;float a=atan(q.y,q.x),r=length(q);
    float swirl=fbm(vec2(a*1.6+t*(1.+uPower*1.6)+r*3.,r*4.-t*.8)+uSeed);
    body=(1.-smoothstep(.18,.7,r+(swirl-.5)*.55))*.9;
    core=(1.-smoothstep(.0,.32,r+(swirl-.5)*.3))*.65;
    if(uMode>5.5){dark=body;body*=.35;core*=.5;q.y+=t*.2;
      dark+=(1.-smoothstep(.0,.06,abs(p.x+.1*sin(p.y*7.+uSeed))))*(1.-smoothstep(-.8,.0,p.y))*step(.6,noise(vec2(p.x*9.,uSeed)))*.7;}
  }
  float release=uRelease;
  body*=flick*(1.-release);core*=flick*(1.-release*1.3);
  float smoke=(1.-smoothstep(.3,1.,length(p-vec2(0.,.35))+(fbm(p*2.5+vec2(0.,-uTime*.6))-.5)*.6))*.38*(.4+.6*uPower);
  vec3 col=mix(uColor,uCore,clamp(core*1.2,0.,1.));
  float a=clamp(body*.78+core*.4,0.,1.);
  float ash=max(smoke*(1.-a),dark);
  vec3 outc=mix(uAsh,col,a/(a+ash+1e-4));
  float alpha=clamp(a+ash*.6,0.,1.)*uAlpha;
  if(alpha<.004)discard;
  gl_FragColor=vec4(outc,alpha);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

// Ink ripples off the bell mouth: brush rings that swell and dry out.
const ringFragment=`
precision highp float;varying vec2 vUv;
uniform float uTime,uAge,uAlpha,uSeed;uniform vec3 uColor;
${noiseGLSL}
void main(){
  float r=length(vUv),a=atan(vUv.y,vUv.x);
  float press=.55+.9*noise(vec2(a*2.3+uSeed,uSeed));
  float w=.07*press*(1.-uAge*.6);
  float rad=mix(.18,.92,uAge);
  float band=1.-smoothstep(w*.4,w,abs(r-rad));
  float dry=smoothstep(.25,.7,noise(vec2(a*9.+uSeed*3.,r*14.)));
  float gap=smoothstep(.12,.4,noise(vec2(a*1.3+uSeed*5.,1.7)));
  float alpha=band*mix(1.,dry,.6)*gap*(1.-uAge)*uAlpha;
  if(alpha<.004)discard;
  gl_FragColor=vec4(uColor,alpha);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

// Cinnabar script on the talisman. A common frame and seal, and each art's
// own figure under them (경신부 loosened feather, 증오부 thorned zig-zag,
// 현형부 open eye, 섭혼부 spiral, 지박부 staked lattice), drawn with a
// loaded brush.
// Charge lights the script like embers and chars the paper's edges.
const scriptFragment=`
precision highp float;varying vec2 vUv;
uniform float uTime,uPower,uAlpha,uScript,uRelease;uniform vec3 uInk,uGlow,uAsh;
${noiseGLSL}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float brush(float d,float w,float along){
  float press=.6+.8*noise(vec2(along*3.,uScript*7.));
  return 1.-smoothstep(w*press*.55,w*press,d);
}
float h1(float n){return fract(sin(n*91.7+uScript*13.1)*4375.5);}
void main(){
  // Paper quad: x across (-1..1), y along (-1..1), aspect ~ .36.
  vec2 p=vec2(vUv.x*.36,vUv.y);
  float ink=0.;
  // frame
  float fx=.36-.05,fy=.93;
  ink=max(ink,brush(abs(abs(p.x)-fx)*step(abs(p.y),fy),.018,p.y)*step(abs(p.y),fy));
  ink=max(ink,brush(abs(p.y-fy)+step(fx,abs(p.x)),.02,p.x));
  // head mark: the art's seal
  vec2 hc=vec2(0.,.68);
  float hr=.13+.03*h1(1.);
  float ring=abs(length((p-hc)*vec2(1.,1.25))-hr);
  ink=max(ink,brush(ring,.022,atan(p.y-hc.y,p.x-hc.x))*step(.15+.5*h1(2.),fract(atan(p.y-hc.y,p.x-hc.x)/6.283+.5+h1(3.))));
  ink=max(ink,brush(seg(p,hc+vec2(-.07,-.02*h1(4.)),hc+vec2(.07,.03*h1(5.))),.02,p.x));
  // The body of the script is the art's own figure (user, 2026-12-15:
  // every talisman reads differently), under the common frame and seal.
  float S=uScript;
  if(S<1.5){
    // 경신부 (lightening): one feather loosed upward, three breaths lifting it.
    float q=clamp((p.y+.34)/.82,0.,1.);float spine=p.x-.13*(q-.35)*(q-.35)+.02;
    ink=max(ink,brush(abs(spine)+step(.50,p.y)*9.+step(p.y,-.46)*9.,.020,p.y));
    for(int i=0;i<5;i++){float fi=float(i);float y=-.20+fi*.13;float w=.20-.022*fi;float side=mod(fi,2.)<.5?1.:-1.;
      ink=max(ink,brush(seg(p,vec2(-.01,y),vec2(w*side,y+.15)),.018,p.x+fi));
      ink=max(ink,brush(seg(p,vec2(-.01,y+.04),vec2(-.72*w*side,y+.16)),.013,p.x-fi));}
    for(int i=0;i<3;i++){float fi=float(i);float y=-.58-fi*.12;float l=.21-.055*fi;
      ink=max(ink,brush(abs(p.y-y-.55*p.x*p.x)+step(l,abs(p.x))*9.,.016,p.x+fi*3.));}
  }else if(S<2.5){
    // 증오부 (hatred): a thorned zig-zag struck through by two hard slashes.
    for(int i=0;i<6;i++){float fi=float(i);vec2 a=vec2(mod(fi,2.)<.5?-.19:.19,.42-fi*.22),b=vec2(mod(fi,2.)<.5?.19:-.19,.42-(fi+1.)*.22);
      ink=max(ink,brush(seg(p,a,b),.021,p.y+fi));
      ink=max(ink,brush(seg(p,a,a+vec2(a.x>0.?.07:-.07,.06)),.014,fi));}
    ink=max(ink,brush(seg(p,vec2(-.26,.3),vec2(.24,-.55)),.026,p.x));
    ink=max(ink,brush(seg(p,vec2(.26,.22),vec2(-.22,-.7)),.024,p.x+2.));
  }else if(S<3.5){
    // 현형부 (revealing): an open eye with its pupil, and rays it casts.
    vec2 c=vec2(0.,-.05);float e=abs(p.x)/.25;
    float lid=abs(abs(p.y-c.y)-.16*(1.-e*e))+step(1.,e)*9.;
    ink=max(ink,brush(lid,.022,p.x));
    ink=max(ink,brush(abs(length(p-c)-.075),.02,atan(p.y-c.y,p.x-c.x)));
    ink=max(ink,1.-smoothstep(.025,.04,length(p-c)));
    for(int i=0;i<5;i++){float fi=float(i);float an=-1.05+fi*.52;vec2 d=vec2(sin(an),-cos(an));
      ink=max(ink,brush(seg(p,c+d*vec2(.27,.3),c+d*vec2(.33,.58)),.016,fi));}
    ink=max(ink,brush(seg(p,vec2(0.,.12),vec2(0.,.48)),.02,p.y));
  }else if(S<4.5){
    // 섭혼부 (soul-drawing): a spiral wound in to a held point.
    vec2 c=vec2(0.,-.1);vec2 q=(p-c)*vec2(1.,.62);float r=length(q),an=atan(q.y,q.x);
    float turn=(an+3.14159)/6.28318;float band=fract((r/.055)-turn);
    float coil=abs(band-.5)*.055+step(.27,r)*9.;
    ink=max(ink,brush(coil,.016,an));
    ink=max(ink,1.-smoothstep(.022,.034,length(p-c)));
    ink=max(ink,brush(seg(p,vec2(0.,.17),vec2(0.,.5)),.02,p.y));
    ink=max(ink,brush(seg(p,vec2(0.,-.48),vec2(-.06,-.86)),.017,p.y));ink=max(ink,brush(seg(p,vec2(0.,-.48),vec2(.07,-.84)),.017,p.y+1.));
  }else{
    // 지박부 (earth-binding): a stake driven through a bound lattice into
    // ground lines.
    ink=max(ink,brush(abs(p.x)*step(-.62,p.y)*step(p.y,.5)+step(.5,p.y)+step(p.y,-.62),.026,p.y));
    ink=max(ink,brush(seg(p,vec2(-.05,-.62),vec2(0.,-.74)),.02,1.));ink=max(ink,brush(seg(p,vec2(.05,-.62),vec2(0.,-.74)),.02,2.));
    for(int i=0;i<2;i++){float fi=float(i);float x=-.1+fi*.2;ink=max(ink,brush(seg(p,vec2(x,.3),vec2(x,-.3)),.018,fi+3.));}
    for(int i=0;i<2;i++){float fi=float(i);float y=.12-fi*.24;ink=max(ink,brush(seg(p,vec2(-.22,y),vec2(.22,y)),.018,fi+5.));}
    for(int i=0;i<3;i++){float fi=float(i);float y=-.8-fi*.045;float l=.25-fi*.06;ink=max(ink,brush(seg(p,vec2(-l,y),vec2(l,y)),.013,fi+7.));}
  }
  float dry=mix(1.,smoothstep(.2,.65,noise(vec2(p.x*40.,p.y*14.))),.45);
  ink*=dry;
  float P=uPower;
  // the script kindles from the seal down as the charge fills
  float lit=smoothstep(-.1,.1,(1.-(p.y*.5+.5))-(1.-P*1.15));
  float flick=.75+.25*noise(vec2(uTime*5.,p.y*6.));
  float glow=ink*mix(.0,1.,lit)*flick*P;
  // char at the edges with charge (and through the release)
  float edge=min(.36-abs(p.x),1.-abs(p.y));
  float burn=(P*.06+uRelease*.4)+(noise(p*vec2(30.,12.)+uTime*.3)-.5)*.04;
  float charred=1.-smoothstep(burn-.012,burn+.012,edge);
  float ember=(1.-smoothstep(0.,.012,abs(edge-burn)))*step(.02,burn)*(.6+.4*noise(vec2(p.y*30.,uTime*4.)));
  vec3 col=mix(uInk,uGlow,clamp(glow*1.3,0.,1.));
  col=mix(col,uAsh,charred*(1.-ink*.5));
  col=mix(col,uGlow*1.25,ember);
  // The card's own printed mark is the same on every talisman: a fresh
  // sheet of paper is laid over it so only the art's figure reads.
  vec3 sheet=vec3(.62,.5,.31)*(.92+.16*noise(p*vec2(18.,7.)));
  float inkA=max(max(ink*.92,charred*.85),ember);
  col=mix(sheet,col,clamp(inkA+glow*.35,0.,1.));
  float alpha=uAlpha;
  if(alpha<.004)discard;
  gl_FragColor=vec4(col,alpha);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

const moteVertex=`
attribute float aSize;attribute vec4 aColor;varying vec4 vColor;uniform float uScale;
void main(){vColor=aColor;vec4 mv=modelViewMatrix*vec4(position,1.);
  gl_PointSize=aSize*uScale/max(.05,-mv.z);gl_Position=projectionMatrix*mv;}`;
const moteFragment=`
precision highp float;varying vec4 vColor;
void main(){vec2 c=gl_PointCoord*2.-1.;float r=dot(c,c);
  float a=(1.-smoothstep(.15,1.,r))*vColor.a;if(a<.01)discard;gl_FragColor=vec4(vColor.rgb,a);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

const MOTES=44,RINGS=4;
const color=hex=>new THREE.Color(hex);
const ease=t=>t*t*(3-2*t);

export function spiritFlame(){
  return new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,
      vertexShader:quadVertex,fragmentShader:fireFragment,
      uniforms:{uTime:{value:0},uPower:{value:0},uAlpha:{value:0},uMode:{value:0},uRelease:{value:0},uSeed:{value:3.7},
        uColor:{value:new THREE.Color()},uCore:{value:new THREE.Color()},uAsh:{value:new THREE.Color()}}}));
}

export class SodanToolVfx{
  constructor(){
    const options={transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide};
    this.object=new THREE.Group();
    this.object.name='SodanToolVfx';
    this.fire=spiritFlame();
    this.rings=Array.from({length:RINGS},(_,i)=>new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({...options,
      vertexShader:quadVertex,fragmentShader:ringFragment,
      uniforms:{uTime:{value:0},uAge:{value:0},uAlpha:{value:0},uSeed:{value:i*2.31+.7},uColor:{value:new THREE.Color()}}})));
    this.scriptMaterial=new THREE.ShaderMaterial({...options,
      vertexShader:quadVertex,fragmentShader:scriptFragment,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      uniforms:{uTime:{value:0},uPower:{value:0},uAlpha:{value:0},uScript:{value:1},uRelease:{value:0},
        uInk:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uAsh:{value:new THREE.Color()}}});
    // Both faces of the paper carry the script; the far one is hidden by depth.
    this.script=new THREE.Group();this.script.matrixAutoUpdate=false;
    this.scriptQuad=new THREE.PlaneGeometry(1,1);
    for(const z of [.0034,-.0042]){
      const face=new THREE.Mesh(this.scriptQuad,this.scriptMaterial);face.position.z=z;face.renderOrder=36;this.script.add(face);
    }
    const cloud=new THREE.BufferGeometry();
    this.motePositions=new Float32Array(MOTES*3);this.moteColors=new Float32Array(MOTES*4);this.moteSizes=new Float32Array(MOTES);
    cloud.setAttribute('position',new THREE.BufferAttribute(this.motePositions,3));
    cloud.setAttribute('aColor',new THREE.BufferAttribute(this.moteColors,4));
    cloud.setAttribute('aSize',new THREE.BufferAttribute(this.moteSizes,1));
    this.motes=new THREE.Points(cloud,new THREE.ShaderMaterial({...options,vertexShader:moteVertex,fragmentShader:moteFragment,
      uniforms:{uScale:{value:1}}}));
    this.motes.frustumCulled=false;
    this.seeds=Array.from({length:MOTES},(_,i)=>{
      const r=k=>{const x=Math.sin((i+1)*(12.9898+k*7.13))*43758.5453;return x-Math.floor(x);};
      return {phase:r(1),speed:.55+.9*r(2),theta:r(3)*Math.PI*2,lift:r(4)*2-1,dist:.55+.45*r(5),light:r(6)<.42,size:r(7)};
    });
    this.object.add(this.fire,...this.rings,this.motes);
    this.fire.renderOrder=this.motes.renderOrder=38;
    for(const ring of this.rings)ring.renderOrder=37;
    this.object.visible=false;
    this.center=new THREE.Vector3();this.up=new THREE.Vector3(0,1,0);
    this.tmp=new THREE.Vector3();this.tmp2=new THREE.Vector3();this.tmpQ=new THREE.Quaternion();
    this.bellTurn=new THREE.Quaternion();this.bellBase=null;this.bellShake=0;
    this.state={weight:0,power:0,release:0,ringClock:0,ringNext:0,ringSlot:0,ringAges:new Float32Array(RINGS).fill(1)};
  }

  // state: {art, power (0..1 while charging, null when only aiming), release
  // (0..1 through the cast clip, null otherwise), firstPerson, aim}
  update(entry,state,dt,seconds,reduced){
    const s=this.state;
    const art=state?.art??s.art;
    const showing=!!state&&!!art;
    s.weight+=((showing?1:0)-s.weight)*Math.min(1,dt/.18);
    if(showing){s.art=art;s.id=state.id;}
    if(s.weight<.01||!s.art||!entry){this.hide(entry);return;}
    const A=s.art,P=state?.power??0;
    s.power+=(P-s.power)*Math.min(1,dt/.12);
    const release=state?.release??null;
    s.release=release??0;
    const socket=entry.rig.getObjectByName(sockets[A.tool]);
    if(!socket){this.hide(entry);return;}
    const time=reduced?0:seconds;
    const scale=entry.root.scale.y*(state?.firstPerson?1:1.7);
    // The bell lip moves with the chime. Sample it after that motion so
    // the flame, the trajectory and the release share the same contact.
    const power=s.power,charged=state?.power!=null;
    this.bellTremble(entry,A,power,charged,!state||release!==null,reduced?0:dt);
    socket.getWorldPosition(this.center);
    // A summoning palm faces down: the knot gathers under and before it.
    // The ghost fire sits over the cupped palm.
    if(A.tool==='palm'&&A.mode>=4&&state?.aim)this.center.addScaledVector(state.aim,.05*scale).y-=.03*scale;
    else if(A.tool==='palm')this.center.y+=.045*scale;
    this.object.visible=true;
    this.object.position.set(0,0,0);
    const fade=s.weight*(1-ease(Math.min(1,s.release*1.15)));
    // Fire (ghost fire, smoke knot, bell-mouth fire)
    const fireShown=A.tool!=='paper';
    this.fire.visible=fireShown;
    if(fireShown){
      const u=this.fire.material.uniforms;
      u.uTime.value=time;u.uPower.value=power;u.uMode.value=A.mode;u.uRelease.value=ease(s.release);
      u.uColor.value.set(A.color);u.uCore.value.set(A.core);u.uAsh.value.set(A.ash);
      u.uSeed.value=(A.mode+1)*2.17;
      const bell=A.tool==='bell';
      // aiming: a small dim tongue; charging: it swells and quickens
      const base=bell&&!A.palmFire?.05:A.mode===2?.08:A.mode>=4?.11:.065;
      const size=base*scale*(1+.85*power+.6*ease(s.release))*(A.grand?1.15:1);
      u.uAlpha.value=s.weight*(A.mode>=4?.75+.25*power:.5+.35*power)*(1-ease(s.release));
      this.fire.position.copy(this.center);
      if(bell)this.fire.position.y-=.02*scale;
      else this.fire.position.y+=size*.22;
      this.fire.scale.set(size,size*(A.mode===2?1.5:1.2),1);
      if(s.release>0&&state?.aim)this.fire.position.addScaledVector(state.aim,ease(s.release)*.35*scale);
    }
    // Bell rings and the bell's own tremble
    const ringRate=A.rings?.55+(charged?2.4*power:0):0;
    s.ringClock+=dt*ringRate;
    if(A.rings&&s.ringClock>=s.ringNext){
      s.ringNext=s.ringClock+1;s.ringAges[s.ringSlot]=0;s.ringSlot=(s.ringSlot+1)%RINGS;
      if(A.rings===2){const echo=(s.ringSlot)%RINGS;s.ringAges[echo]=-.28;s.ringSlot=(s.ringSlot+1)%RINGS;}
    }
    this.rings.forEach((ring,i)=>{
      s.ringAges[i]=Math.min(1,s.ringAges[i]+dt/(.9-.3*power));
      const age=s.ringAges[i];
      ring.visible=!!A.rings&&age>=0&&age<1;
      if(!ring.visible)return;
      const u=ring.material.uniforms;
      u.uAge.value=age;u.uColor.value.set(A.core);
      u.uAlpha.value=fade*(.32+.38*power)*(A.rings===2&&i%2?.55:1);
      const r=(.16+.12*power)*scale*(A.grand?1.3:1);
      ring.position.copy(this.center);ring.position.y-=.03*scale;
      ring.scale.set(r,r,1);
    });
    // Talisman script (the paper stays where the fingers hold it)
    this.updateScript(entry,A,power,time,s.weight,s.release);
    // Motes
    this.updateMotes(A,power,charged,time,scale,fade,state?.aim,s.release);
  }

  faceCamera(camera){
    if(!camera||!this.object.visible)return;
    if(this.fire.visible)this.fire.quaternion.copy(camera.quaternion);
    for(const ring of this.rings)if(ring.visible)ring.quaternion.copy(camera.quaternion);
  }

  updateMotes(A,power,charged,time,scale,fade,aim,release){
    const ash=color(A.ash),light=color(A.tool==='paper'?A.glow:A.core);
    const count=Math.round(MOTES*(charged?.35+.65*power:.22));
    this.motes.material.uniforms.uScale.value=scale*(A.tool==='paper'?2.6:3.2);
    const pos=this.motePositions,col=this.moteColors,size=this.moteSizes,c=this.center;
    for(let i=0;i<MOTES;i++){
      const seed=this.seeds[i];
      const on=i<count;
      const rate=charged?(.45+1.5*power)*seed.speed:.18*seed.speed;
      const t=(seed.phase+time*rate)%1;
      let x,y,z;
      const reach=(charged?.26+.14*power:.12)*seed.dist*scale*(A.grand?1.6:1);
      const mode=A.motes??0;
      if(!charged||mode===4){
        // idle drift or orbit: slow circling, ash lifting off the tool
        const a=seed.theta+time*(mode===4?1.4+1.5*power:.35)*seed.speed*(i%2?1:-1);
        const r=(mode===4?.07+.04*seed.dist:.04+.06*seed.dist)*scale*(1+.6*power);
        x=Math.cos(a)*r;z=Math.sin(a)*r;y=(mode===4?seed.lift*.03:t*.14-.03)*scale;
      }else if(mode===1){
        // rising from below (Yeokcheon, Jibak, ink): drawn up into the tool
        const k=1-ease(t);const a=seed.theta+t*2.2;
        x=Math.cos(a)*reach*.55*k;z=Math.sin(a)*reach*.55*k;y=-reach*1.2*k;
      }else{
        // spiral in from the air around
        const k=1-ease(t);const a=seed.theta+t*(mode===2?1.2:2.6);
        const lift=mode===2?seed.lift:seed.lift*.6;
        x=Math.cos(a)*reach*k;z=Math.sin(a)*reach*k;y=lift*reach*.8*k;
      }
      if(release>0&&aim){
        const burst=ease(release)*(.25+.35*seed.dist)*scale;
        x+=aim.x*burst+Math.cos(seed.theta)*burst*.4;y+=aim.y*burst+seed.lift*burst*.4;z+=aim.z*burst+Math.sin(seed.theta)*burst*.4;
      }
      pos[i*3]=c.x+x;pos[i*3+1]=c.y+y;pos[i*3+2]=c.z+z;
      const tone=seed.light?light:ash;
      col[i*4]=tone.r;col[i*4+1]=tone.g;col[i*4+2]=tone.b;
      // fade in at the edge, out as it reaches the tool
      const life=charged&&mode!==4?Math.sin(Math.PI*Math.min(1,t*1.05)):1;
      col[i*4+3]=on?fade*life*(seed.light?.75:.6)*(1-release*.6):0;
      size[i]=(seed.light?.010:.014)*(.6+.8*seed.size);
    }
    const g=this.motes.geometry;
    g.attributes.position.needsUpdate=g.attributes.aColor.needsUpdate=g.attributes.aSize.needsUpdate=true;
  }

  // The bell is a real object in the hand: charging makes it shake, faster
  // and wider with power. The pose layer rewrites the bone every frame; if a
  // clip leaves it untouched, the previous offset is taken off first.
  // Once the spell has left, the shake dies away and the clip's own ring is seen.
  bellTremble(entry,A,power,charged,released,dt){
    const bell=entry.rig.getObjectByName('Held');
    if(!bell||A.tool!=='bell'){this.releaseBell(entry);return;}
    if(this.bellBase&&this.bellLast&&bell.quaternion.equals(this.bellLast))bell.quaternion.copy(this.bellBase);
    this.bellBase=bell.quaternion.clone();
    this.bellShake+=((released?0:charged?.05+.2*power:.03)-this.bellShake)*Math.min(1,dt/.08);
    const amp=this.bellShake*this.state.weight;
    const freq=charged?4+15*power:1.4;
    // Changing frequency must not retime the entire scene's elapsed time.
    const cycles=this.bellCycles=(this.bellCycles??0)+dt*freq;
    const a=Math.sin(cycles*Math.PI*2)*amp+Math.sin(cycles*4.3)*amp*.35;
    const b=Math.cos(cycles*Math.PI*1.7)*amp*.6;
    this.bellTurn.setFromEuler(new THREE.Euler(b,0,a));
    bell.quaternion.multiply(this.bellTurn);
    this.bellLast=bell.quaternion.clone();
    bell.updateMatrixWorld(true);
  }
  releaseBell(entry){
    const bell=entry?.rig.getObjectByName('Held');
    if(bell&&this.bellBase&&this.bellLast&&bell.quaternion.equals(this.bellLast))bell.quaternion.copy(this.bellBase);
    this.bellBase=this.bellLast=null;
  }

  updateScript(entry,A,power,time,weight,release){
    const paper=entry.rig.getObjectByName('Paper');
    if(A.tool!=='paper'||!paper){this.script.visible=false;return;}
    if(this.script.parent!==paper){
      // The talisman's bind quad (actor-geometry: x .418-.465, y .841-.975,
      // z .219) is placed in the Paper bone's frame from its bind inverse.
      const skinned=entry.meshes.map(r=>r.part).find(p=>p.isSkinnedMesh&&p.skeleton.bones.includes(paper));
      const index=skinned?.skeleton.bones.indexOf(paper);
      if(index===undefined||index<0){this.script.visible=false;return;}
      const inverse=skinned.skeleton.boneInverses[index];
      const quad=new THREE.Matrix4().compose(new THREE.Vector3(-.4415,.908,.2195),new THREE.Quaternion(),new THREE.Vector3(.044,.128,1));
      this.script.matrix.copy(inverse).multiply(quad);
      this.script.removeFromParent();paper.add(this.script);
      this.script.matrixWorldNeedsUpdate=true;
    }
    this.script.visible=true;
    const u=this.scriptMaterial.uniforms;
    u.uTime.value=time;u.uPower.value=power;u.uAlpha.value=Math.min(1,weight*1.2);u.uScript.value=A.script;
    u.uRelease.value=release;
    u.uInk.value.set(A.ink);u.uGlow.value.set(A.glow);u.uAsh.value.set(A.ash);
  }

  hide(entry){
    this.object.visible=false;
    this.script.visible=false;
    if(entry)this.releaseBell(entry);
    this.state.ringAges.fill(1);
  }

  dispose(){
    this.object.removeFromParent();this.script.removeFromParent();
    for(const mesh of [this.fire,...this.rings,this.motes]){mesh.geometry.dispose();mesh.material.dispose();}
    this.scriptQuad.dispose();this.scriptMaterial.dispose();
  }
}

// What the tool shows this frame for one Sodan actor.
export function sodanToolState({skill,aiming,charging,power,clip,phase,firstPerson,aim}){
  const art=sodanToolArt(skill);
  if(!art)return null;
  if(aiming&&!castClips.has(clip))return {art,id:skill,power:charging?power:null,release:null,firstPerson,aim};
  if(castClips.has(clip)&&Number.isFinite(phase))return {art,id:skill,power:1,release:Math.min(1,phase/.62),firstPerson,aim};
  return null;
}
