// One small night: a low moon behind the pass, mist in the valley, a warm lantern and cold soul-lights.
const night=`
precision highp float;
uniform float clock,flame;
uniform vec3 moonDir,lamp,eyeAt;
uniform sampler2D grain;
const vec3 MOON=vec3(.60,.74,.95);
const vec3 LAMP=vec3(1.,.44,.14);
const vec3 SOUL=vec3(.40,.70,.62);
vec4 g(vec2 p){return texture(grain,p);}
vec3 mistTint(vec3 ray){return mix(vec3(.026,.043,.056),vec3(.135,.180,.225),pow(max(dot(ray,moonDir),0.),9.));}
vec3 veil(vec3 c,vec3 p){
  vec3 ray=p-eyeAt;float far=length(ray);ray/=far;
  float haze=1.-exp(-pow(far*.0145,1.75));
  float drift=g(p.xz*.018+vec2(clock*.0035,clock*.0012)).r;
  float low=exp(-max(p.y,0.)*.34)*smoothstep(11.,52.,far)*(.30+1.05*drift);
  return mix(c,mistTint(ray),clamp(max(haze,low),0.,1.));
}
vec4 film(vec3 c){
  c*=1.12;
  c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
  // The whole picture lives in the dark end. Dither it, or the sky bands.
  float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  return vec4(c+(d-.5)/255.,1.);
}
`;
const lit=`
uniform highp sampler2D shade;uniform mat4 shadeFrom;
float moonlit(vec3 p){
  vec3 s=(shadeFrom*vec4(p,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(s-.5),vec3(.49))))return 1.;
  float a=0.;
  for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,(i&1)==0?-1.:1.)*.0013;
    a+=step(s.z-.0035,texture(shade,s.xy+o).r);}
  return a/5.;
}
vec3 light(vec3 n,vec3 p,float shaded){
  vec3 c=mix(vec3(.010,.014,.017),vec3(.030,.046,.062),n.y*.5+.5);
  c+=MOON*1.25*max(dot(n,moonDir)*.85+.15,0.)*shaded;
  vec3 l=lamp-p;float d=length(l);
  c+=LAMP*flame*2.3*max(dot(n,l/d)*.75+.25,0.)/(.5+d*d*.46);
  return c;
}
`;
const course=`
vec2 stream(float z){float d=8.-z;return vec2(-2.7+2.9*sin(d*.082-.35)+d*.052+4.2*smoothstep(30.,78.,d)*sin(d*.05+1.2),2.75+d*.022+.5*sin(d*.19));}
`;
const heavens=`
uniform sampler2D ridges;
vec3 heaven(vec3 d,float detail){
  float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z),m=max(dot(d,moonDir),0.);
  vec3 c=mix(vec3(.040,.064,.082),vec3(.0040,.0082,.0165),pow(clamp(d.y*1.75,0.,1.),.60));
  vec2 p=d.xz/(max(d.y,0.)+.20);
  float n=g(p*.085+clock*vec2(.0010,.0004)).r*.60+g(p*vec2(.21,.27)-clock*vec2(.0013,.0002)).g*.40;
  float cloud=smoothstep(.46,.74,n)*smoothstep(.03,.17,d.y);
  float thick=smoothstep(.55,.85,n);
  c+=MOON*(.13*pow(m,90.)+.055*pow(m,14.));
  float disc=smoothstep(.99885,.99905,m);
  if(detail>.5&&m>.99){
    vec3 side=normalize(cross(moonDir,vec3(0.,1.,0.)));vec2 q=vec2(dot(d,side),dot(d,cross(side,moonDir)))*2.6;
    disc*=.74+.42*smoothstep(.36,.62,g(q+.31).r);
  }
  c+=vec3(1.,.93,.78)*disc*1.7*(1.-cloud*.72);
  vec3 lining=vec3(.016,.025,.033)+MOON*(.52*pow(m,48.)+.085*pow(m,9.))*(1.15-thick*.75);
  c=mix(c,lining,cloud*.86);
  float soft=mix(.022,.0011,detail);
  for(int i=0;i<5;i++){
    if(detail<.5&&i==3)break;
    float k=float(i),h=texture(ridges,vec2(az/3.2+.5,(k+.5)/5.)).r;
    float edge=smoothstep(-soft,soft,h-el);
    vec3 dark=mix(vec3(.034,.053,.068),vec3(.0045,.0080,.0095),pow(k/4.,.72));
    float foot=smoothstep(-.02,1.02,el/max(h,.01)-.12*(g(vec2(az*1.3+k*.37+clock*.0008,el*2.2+k*.2)).g-.5));
    vec3 body=mix(mistTint(d)*(1.-k*.085),dark,foot*(.72+.065*k));
    body+=MOON*.085*exp(-max(h-el,0.)*95.)*pow(m,5.);
    c=mix(c,body,edge);
  }
  return el<0.?mistTint(d):c;
}
`;
const flat=`
in vec3 position;in vec3 normal;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
`;
export const sky={
  vertex:`in vec3 position;out vec2 st;void main(){st=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
  fragment:night+heavens+`in vec2 st;out vec4 ink;uniform mat4 unproject;
  void main(){vec4 p=unproject*vec4(st,1.,1.);ink=film(heaven(normalize(p.xyz/p.w-eyeAt),1.));}`,
};
export const ground={
  vertex:flat+`in float bank;out vec3 at,nor;out float edge;
  void main(){at=position;nor=normal;edge=bank;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragment:night+lit+`in vec3 at,nor;in float edge;out vec4 ink;
  void main(){
    float far=length(at-eyeAt),near=1.-smoothstep(9.,30.,far);
    vec4 a=g(at.xz*.043),b=g(at.xz*.31+.2),f=g(at.xz*1.15),k=g(at.zx*vec2(4.3,3.7));
    vec3 n=normalize(normalize(nor)+vec3(f.r-f.g+k.r-k.g,0.,f.b-f.r+k.b-k.r)*.75*near+vec3(b.r-b.g,0.,b.b-b.r)*.55);
    vec3 soil=vec3(.095,.077,.060),moss=vec3(.062,.070,.040),straw=vec3(.135,.116,.074);
    vec3 c=mix(moss,straw,smoothstep(.42,.64,a.r+(b.g-.5)*.4));
    c=mix(c,soil,smoothstep(.50,.66,b.b+.12*(1.-near)));
    c*=(.55+.75*f.r)*(.50+1.0*mix(.5,k.r,near));
    // Wet shingle at the lip of the water.
    float wet=1.-smoothstep(.05,.85,edge+(b.r-.5)*.7);
    c=mix(c,vec3(.050,.050,.047)*(.45+1.2*f.g),wet);
    float open=moonlit(at);
    vec3 v=normalize(eyeAt-at);
    vec3 o=c*light(n,at,open);
    o+=MOON*open*wet*.22*pow(max(dot(reflect(-v,n),moonDir),0.),22.);
    o+=c*SOUL*.55*exp(-max(edge,0.)*.62);
    ink=film(veil(o,at));
  }`,
};
export const water={
  vertex:flat+`in float bank;out vec3 at;out float edge;
  void main(){at=position;edge=bank;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragment:night+heavens+`in vec3 at;in float edge;out vec4 ink;
  void main(){
    vec3 ray=at-eyeAt;float far=length(ray);ray/=far;
    vec2 p=at.xz;
    vec4 a=g(p*vec2(.21,.115)+clock*vec2(.004,-.020)),b=g(p*vec2(.62,.33)+clock*vec2(-.007,-.043)+.4),d=g(p*vec2(1.7,1.0)+clock*vec2(.010,-.071));
    vec2 w=(a.rg-a.ba)*.034+(b.rg-b.ba)*.046+(d.rg-d.ba)*.034;
    w/=1.+far*.055;
    vec3 n=normalize(vec3(w.x,1.,w.y));
    vec3 r=reflect(ray,n);r.y=abs(r.y)+.004;
    float f=.035+.965*pow(1.-max(dot(-ray,n),0.),5.);
    vec3 c=mix(vec3(.0045,.0105,.0125),heaven(normalize(r),0.),clamp(f*1.35,0.,1.));
    float m=max(dot(normalize(r),moonDir),0.);
    c+=vec3(.95,.92,.82)*(.55*pow(m,900.)+.085*pow(m,90.));
    // Banks stand in the stream.
    c*=mix(.28,1.,smoothstep(.0,2.1,-edge));
    vec3 l=lamp-at;float dl=length(l);
    c+=LAMP*flame*(1.35*pow(max(dot(normalize(r),l/dl),0.),70.)+.016/(1.+dl*dl*.2));
    float lip=smoothstep(.16,.0,abs(edge+.09+(b.g-.5)*.22))*smoothstep(.45,.95,d.r+b.r*.35);
    c+=vec3(.06,.08,.09)*lip*.5;
    ink=film(veil(c,at));
  }`,
};
export const thing={
  vertex:`in vec3 position;in vec3 normal;in vec2 uv;
  #ifdef MANY
  in vec4 stand;in vec2 turn;
  #endif
  uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 frame;uniform vec4 cut;uniform float clock,limber;
  out vec3 at,nor;out vec2 st;out float high;
  void main(){
    vec3 p=position*frame.w+frame.xyz,n=normal;st=uv*cut.zw+cut.xy;high=p.y;
    p.x+=limber*smoothstep(1.5,7.5,p.y)*(sin(clock*.9+p.x*.55+p.z*.3)*.060+sin(clock*2.1+p.z*.9+p.y)*.018);
    p.z+=limber*smoothstep(1.5,7.5,p.y)*sin(clock*.73+p.x*.4)*.035;
  #ifdef MANY
    vec2 c=turn;p=vec3(p.x*c.x+p.z*c.y,p.y,p.z*c.x-p.x*c.y)*stand.w+stand.xyz;n=vec3(n.x*c.x+n.z*c.y,n.y,n.z*c.x-n.x*c.y);
  #else
    p=(modelMatrix*vec4(p,1.)).xyz;n=mat3(modelMatrix)*n;
  #endif
    at=p;nor=n;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragment:night+lit+`in vec3 at,nor;in vec2 st;in float high;out vec4 ink;
  uniform sampler2D skin;uniform vec3 tint;uniform float glow;
  void main(){
    vec3 v=normalize(eyeAt-at),n=normalize(nor);
    #ifdef SKIN
    vec4 t=texture(skin,st);
    #else
    vec4 t=vec4(vec3(.55+.75*g(at.xz*.8+at.y*.6).r)*(.6+.8*g(at.xy*2.1+at.z).g),1.);
    #endif
    float solid=1.;
    #ifdef NEEDLES
    solid=clamp((t.a-.38)/max(fwidth(t.a),.0001)+.5,0.,1.);
    if(solid<.04)discard;
    n=normalize(n+vec3(0.,.25,0.));
    #else
    if(!gl_FrontFacing)n=-n;
    #endif
    #ifdef RELIEF
    vec3 dx=dFdx(at),dy=dFdy(at);vec2 ux=dFdx(st),uy=dFdy(st);
    vec3 px=cross(n,dx),py=cross(dy,n),tx=py*ux.x+px*uy.x,ty=py*ux.y+px*uy.y;
    float inv=inversesqrt(max(max(dot(tx,tx),dot(ty,ty)),1e-12));
    vec3 k=texture(relief,st).xyz*2.-1.;n=normalize(tx*inv*k.x*1.3+ty*inv*k.y*1.3+n*k.z);
    #endif
    vec3 c=t.rgb*tint,o;
    float open=1.;
    #ifndef MANY
    open=mix(.35,1.,moonlit(at+n*.06));
    #endif
    o=c*light(n,at,open);
    float back=pow(max(dot(-v,moonDir),0.),5.);
    #ifdef NEEDLES
    o+=c*MOON*back*2.1*open;
    o+=c*LAMP*flame*.9/(1.+dot(lamp-at,lamp-at)*.6);
    #else
    o+=MOON*open*(.02+.34*back)*pow(1.-max(dot(n,v),0.),5.)*max(n.y*.5+.5,0.);
    #endif
    o+=c*SOUL*.35*exp(-max(at.y,0.)*.9)*exp(-length(at.xz-vec2(-1.,1.))*.18);
    o+=t.rgb*tint*glow*flame;
    vec4 f=film(veil(o,at));ink=vec4(f.rgb,solid);
  }`.replace('uniform sampler2D skin;','uniform sampler2D skin,relief;'),
};
export const cast={
  vertex:`in vec3 position;in vec2 uv;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 frame,cut;out vec2 st;
  void main(){st=uv*cut.zw+cut.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position*frame.w+frame.xyz,1.);}`,
  fragment:`precision highp float;in vec2 st;out vec4 ink;uniform sampler2D skin;uniform float leafy;
  void main(){if(leafy>.5&&texture(skin,st).a<.4)discard;ink=vec4(1.);}`,
};
export const grass={
  vertex:`in vec3 position;in vec4 stand;in vec4 trait;uniform mat4 projectionMatrix,viewMatrix;uniform float clock;out vec3 at;out vec3 look;out float up;
  void main(){
    float t=position.y,a=trait.x,tall=stand.w,gust=sin(clock*1.15+stand.x*.42+stand.z*.31)*.5+sin(clock*2.7+stand.x*1.7)*.18;
    vec2 dir=vec2(cos(a),sin(a));
    float width=trait.z*(1.-t*t)*position.x;
    #ifdef PLUME
    width=mix(trait.z*.35,trait.z*1.75*sin(3.1416*smoothstep(.66,1.06,t)),step(.66,t))*position.x;
    #endif
    float bend=t*t*(trait.y+gust*.17)*tall;
    at=stand.xyz+vec3(dir.y*width+dir.x*bend+t*t*gust*.05*tall,t*tall*(1.-.16*trait.y),-dir.x*width+dir.y*bend);
    look=vec3(dir.x*.5,.86,dir.y*.5);up=t;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
  }`,
  fragment:night+lit+`in vec3 at,look;in float up;out vec4 ink;uniform vec3 root,tip;
  void main(){
    vec3 v=normalize(eyeAt-at),c=mix(root,tip,up)*(.6+.8*g(at.xz*.21).r);
    float open=moonlit(at),back=pow(max(dot(-v,moonDir),0.),4.);
    vec3 o=c*light(normalize(look),at,open)*(.32+.68*up);
    o+=c*MOON*back*open*2.6*up*up;
    #ifdef PLUME
    o+=c*MOON*back*open*.5*smoothstep(.6,.8,up);
    #endif
    ink=film(veil(o,at));
  }`,
};
const flight=course+`
in vec3 position;in vec4 seed;
uniform mat4 projectionMatrix,viewMatrix;uniform float clock,surge,pixel;uniform vec3 eyeAt;
out vec2 st;out float bright,own;
vec3 soulAt(out float u){
  u=fract(seed.x+clock*(.0060+.0045*seed.y)+surge*(.10+.12*seed.z));
  float z=mix(10.,-78.,pow(u,1.25)),r=smoothstep(.50,1.,u);vec2 s=stream(z);
  vec3 p=vec3(s.x+(seed.y*2.-1.)*s.y*(.86+.35*seed.w),.24+.75*seed.w*seed.w,z);
  p.x+=sin(clock*.31+seed.z*40.)*.32;p.y+=sin(clock*.57+seed.x*70.)*.10;
  p.x=mix(p.x,8.5+(seed.z-.5)*(9.-6.*r),r*r);p.y+=r*r*(5.+20.*seed.w);
  return p;
}
`;
export const souls={
  vertex:flight+`void main(){
    float u;vec3 p=soulAt(u);st=position.xy;own=seed.w;
    vec4 c=viewMatrix*vec4(p,1.);float size=mix(.30,.62,seed.z*seed.z)*(1.+u*.9);
    size=max(size,-c.z*pixel*5.);
    bright=smoothstep(0.,.045,u)*(1.-smoothstep(.90,1.,u))*(.62+.38*sin(clock*(.9+seed.y)+seed.x*50.));
    c.xy+=position.xy*size;c.y+=size*.12;gl_Position=projectionMatrix*c;
  }`,
  fragment:`precision highp float;in vec2 st;in float bright,own;out vec4 ink;
  void main(){
    vec2 p=st;p.y=p.y>0.?p.y*.72:p.y*1.1;float d=length(p);
    float core=smoothstep(.17,.03,length(vec2(p.x*(1.+max(p.y,0.)*2.6),p.y*.62))),halo=pow(max(1.-d,0.),3.2);
    vec3 c=vec3(.93,.98,.86)*core*.95+mix(vec3(.20,.38,.35),vec3(.30,.42,.31),own)*halo*.62;
    ink=vec4(c*bright,1.);
  }`,
};
export const glints={
  vertex:flight+`void main(){
    float u;vec3 p=soulAt(u);st=position.xy;own=seed.x;
    float k=eyeAt.y/(eyeAt.y+p.y);vec3 w=eyeAt+(vec3(p.x,-p.y,p.z)-eyeAt)*k;
    vec4 c=viewMatrix*vec4(w,1.),mid=projectionMatrix*(c+vec4(0.,0.,.05,0.));float size=max(.20+.16*seed.z,-c.z*pixel*2.2);
    bright=smoothstep(0.,.045,u)*(1.-smoothstep(.55,.72,u))*(.62+.38*sin(clock*(.9+seed.y)+seed.x*50.));
    c.xy+=position.xy*vec2(size,size*2.7);gl_Position=projectionMatrix*c;gl_Position.z=mid.z/mid.w*gl_Position.w;
  }`,
  fragment:`precision highp float;in vec2 st;in float bright,own;out vec4 ink;uniform sampler2D grain;uniform float clock;
  void main(){
    float row=texture(grain,vec2(own*7.,st.y*.16+clock*.021)).g-.5;
    float x=abs(st.x+row*1.3),a=exp(-x*x*9.)*pow(max(1.-abs(st.y),0.),1.4)*smoothstep(-.18,.10,texture(grain,vec2(st.x*.03+own*3.,st.y*.42+clock*.035)).b-.5);
    ink=vec4(vec3(.42,.68,.60)*a*bright*.55,1.);
  }`,
};
export const strip={
  vertex:`in vec3 position;in vec2 uv;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform float clock,phase;out vec3 at;out vec2 st;
  void main(){vec3 p=position;float t=-p.y,w=t*t*(.12+.10*sin(clock*1.3+phase));
    p.x+=w*sin(clock*1.7+phase+t*2.6);p.z+=w*1.3*sin(clock*1.25+phase*1.7+t*3.4);st=uv;
    at=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
  fragment:night+lit+`in vec3 at;in vec2 st;out vec4 ink;uniform vec3 tint;
  void main(){vec3 n=normalize(cross(dFdx(at),dFdy(at))),v=normalize(eyeAt-at);if(dot(n,v)<0.)n=-n;
    vec3 c=tint*(.72+.5*g(st*vec2(.16,.9)).r);
    if(st.y>.93+.07*g(vec2(st.x*.4+at.x,.3)).r)discard;
    vec3 o=c*(light(n,at,1.)+MOON*.34*pow(max(dot(-v,moonDir),0.),4.));ink=film(veil(o,at));}`,
};
