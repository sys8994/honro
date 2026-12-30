// The end of a grey day: a covered sky, mist lying on the river, and one lantern somebody has lit.
const dusk=`
precision highp float;
uniform float clock,flame;
uniform vec3 dayDir,lamp,eyeAt;
uniform sampler2D grain;
const vec3 DAY=vec3(.66,.74,.78);
const vec3 LAMP=vec3(1.,.50,.20);
vec4 g(vec2 p){return texture(grain,p);}
vec3 mistTint(vec3 ray){return mix(vec3(.074,.091,.098),vec3(.052,.067,.075),smoothstep(.0,.30,abs(ray.y)));}
vec3 veil(vec3 c,vec3 p){
  vec3 ray=p-eyeAt;float far=length(ray);ray/=far;
  float haze=1.-exp(-pow(far*.0190,2.));
  float drift=g(p.xz*.018+vec2(clock*.0035,clock*.0012)).r;
  float low=exp(-max(p.y,0.)*.42)*smoothstep(12.,40.,far)*(.45+.95*drift);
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
float daylit(vec3 p){
  vec3 s=(shadeFrom*vec4(p,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(s-.5),vec3(.49))))return 1.;
  float a=0.;
  for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,(i&1)==0?-1.:1.)*.0013;
    a+=step(s.z-.0035,texture(shade,s.xy+o).r);}
  return a/5.;
}
vec3 light(vec3 n,vec3 p,float shaded){
  vec3 c=mix(vec3(.024,.029,.031),vec3(.092,.110,.119),n.y*.5+.5);
  c+=DAY*.30*max(dot(n,dayDir)*.8+.2,0.)*shaded;
  vec3 l=lamp-p;float d=length(l);
  c+=LAMP*flame*3.4*max(dot(n,l/d)*.75+.25,0.)/(.5+d*d*.50);
  return c;
}
`;
const heavens=`
uniform sampler2D ridges;
vec3 heaven(vec3 d,float detail){
  float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z);
  vec3 c=mix(vec3(.088,.107,.114),vec3(.021,.029,.035),pow(clamp(d.y*1.35,0.,1.),.72));
  vec2 p=d.xz/(max(d.y,0.)+.34);
  float n=g(p*.060+clock*vec2(.0007,.0002)).r*.62+g(p*vec2(.13,.21)-clock*vec2(.0008,.0001)).g*.38;
  c*=1.+(n-.5)*.85*smoothstep(.04,.30,d.y);
  float soft=mix(.026,.0013,detail);
  for(int i=0;i<4;i++){
    float k=float(i),h=texture(ridges,vec2(az/3.2+.5,(k+.5)/4.)).r;
    float edge=smoothstep(-soft*(1.8-k*.3),soft,h-el);
    // Like ink let into wet paper: darkest at the crest, gone at the foot.
    float up=smoothstep(.0,1.05,el/max(h,.01)-.30*(g(vec2(az*.8+k*.37+clock*.0005,el*1.6+k*.2)).g-.5));
    // Spurs come down from the crest to both sides; a little light on one flank of each.
    vec2 s=vec2(az*(2.1+.5*k)+k*.31+(h-el)*(g(vec2(az*.9+k*.2,.3)).b-.5)*5.,el*.55);
    float gully=(g(s).r-g(s+vec2(.014,0.)).r)*.8+(g(s*2.3).b-g(s*2.3+vec2(.02,0.)).b)*.35;
    float woods=g(vec2(az*(14.+6.*k),el*(20.+6.*k))).g-.5;
    vec3 rock=mix(vec3(.062,.078,.086),vec3(.030,.040,.043),k/3.);
    rock*=1.+detail*(gully*(.7+.35*k)+woods*(.20+.28*k/3.));
    c=mix(c,mix(mistTint(d),rock,up*(.60+.10*k)),edge);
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
  fragment:dusk+heavens+`in vec2 st;out vec4 ink;uniform mat4 unproject;
  void main(){vec4 p=unproject*vec4(st,1.,1.);ink=film(heaven(normalize(p.xyz/p.w-eyeAt),1.));}`,
};
export const ground={
  vertex:flat+`in float bank,worn;out vec3 at,nor;out float edge,path;
  void main(){at=position;nor=normal;edge=bank;path=worn;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragment:dusk+lit+`in vec3 at,nor;in float edge,path;out vec4 ink;
  uniform sampler2D litter,gravel;
  void main(){
    float far=length(at-eyeAt),near=1.-smoothstep(12.,34.,far);
    vec4 a=g(at.xz*.041),b=g(at.xz*.27+.2),f=g(at.xz*1.1);
    // Two turns of the same picture, so that no square shows.
    vec2 p=at.xz*.36,q=mat2(.80,.60,-.60,.80)*at.xz*.23+.37;
    vec3 leaves=mix(texture(litter,p).rgb,texture(litter,q).rgb,smoothstep(.35,.65,b.r));leaves=mix(vec3(dot(leaves,vec3(.3,.5,.2))),leaves,.62);
    vec3 stones=mix(texture(gravel,p*1.15).rgb,texture(gravel,q*1.3).rgb,smoothstep(.4,.6,b.g));stones=mix(vec3(dot(stones,vec3(.3,.5,.2))),stones,.70);
    float shore=1.-smoothstep(.15,1.35,edge+(b.r-.5)*1.1);
    float trod=1.-smoothstep(.30,1.05,path+(b.g-.5)*.75+(f.r-.5)*.35);
    float bare=max(trod*.92,smoothstep(.56,.72,b.b+.25*(a.g-.5)));
    vec3 c=leaves*mix(vec3(.62,.60,.50),vec3(.86,.78,.64),smoothstep(.35,.65,a.r));
    c=mix(c,stones*vec3(1.25,1.12,.96),bare);
    c=mix(c,stones*vec3(.62,.64,.64),shore);
    c=mix(c,vec3(.055,.060,.040)*(.5+f.g),.55*smoothstep(.54,.72,a.b+.3*(f.b-.5))*(1.-trod)*(1.-shore));
    c*=.72+.56*b.a;
    float tall=dot(mix(leaves,stones,max(bare,shore)),vec3(.6));
    vec3 n=normalize(nor),dx=dFdx(at),dy=dFdy(at),px=cross(dy,n),py=cross(n,dx);
    float det=dot(dx,px);
    n=normalize(abs(det)*n-sign(det)*(dFdx(tall)*px+dFdy(tall)*py)*.085*near);
    n=normalize(n+vec3(b.r-b.g,0.,b.b-b.r)*.30);
    float open=daylit(at);
    vec3 v=normalize(eyeAt-at);
    // Leaves and stones keep their own small shade.
    vec3 o=c*light(n,at,open)*mix(1.,smoothstep(.02,.30,tall)*.65+.5,near);
    o+=mistTint(v)*shore*.30*pow(1.-max(dot(n,v),0.),3.);
    ink=film(veil(o,at));
  }`,
};
export const water={
  vertex:flat+`in float bank;out vec3 at;out float edge;
  void main(){at=position;edge=bank;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragment:dusk+heavens+`in vec3 at;in float edge;out vec4 ink;
  void main(){
    vec3 ray=at-eyeAt;float far=length(ray);ray/=far;
    vec2 p=at.xz;
    vec4 a=g(p*vec2(.21,.115)+clock*vec2(.002,-.010)),b=g(p*vec2(.62,.33)+clock*vec2(-.004,-.021)+.4),d=g(p*vec2(1.7,1.0)+clock*vec2(.006,-.035));
    vec2 w=(a.rg-a.ba)*.022+(b.rg-b.ba)*.026+(d.rg-d.ba)*.016;
    w/=1.+far*.055;
    vec3 n=normalize(vec3(w.x,1.,w.y));
    vec3 r=reflect(ray,n);r.y=abs(r.y)+.004;
    float f=.035+.965*pow(1.-max(dot(-ray,n),0.),5.);
    vec3 c=mix(vec3(.0085,.0140,.0155),heaven(normalize(r),0.),clamp(f*1.35,0.,1.));
    // Banks stand in the stream.
    c*=mix(.42,1.,smoothstep(.0,1.7,-edge));
    vec3 l=lamp-at;float dl=length(l);
    c+=LAMP*flame*(1.5*pow(max(dot(normalize(r),l/dl),0.),55.)+.030/(1.+dl*dl*.2));
    ink=film(veil(c,at));
  }`,
};
export const thing={
  vertex:`in vec3 position;in vec3 normal;in vec2 uv;out vec3 tone;
  #ifdef DYED
  in vec3 dye;
  #endif
  #ifdef MANY
  in vec4 stand;in vec2 turn;
  #endif
  uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 frame;uniform vec4 cut;uniform float clock,limber;
  out vec3 at,nor;out vec2 st;out float high;
  void main(){
    vec3 p=position*frame.w+frame.xyz,n=normal;st=uv*cut.zw+cut.xy;high=p.y;tone=vec3(1.);
  #ifdef DYED
    tone=dye;
  #endif
    p.x+=limber*smoothstep(1.5,7.5,p.y)*(sin(clock*.9+p.x*.55+p.z*.3)*.060+sin(clock*2.1+p.z*.9+p.y)*.018);
    p.z+=limber*smoothstep(1.5,7.5,p.y)*sin(clock*.73+p.x*.4)*.035;
  #ifdef MANY
    tone*=.72+.56*fract(sin(dot(stand.xz,vec2(12.9898,78.233)))*43758.5453);
  #ifdef BLADES
    p.xz+=p.y*vec2(sin(clock*1.05+stand.x*.4+stand.z*.3),cos(clock*.8+stand.x*.5))*.045;
  #endif
    vec2 c=turn;p=vec3(p.x*c.x+p.z*c.y,p.y,p.z*c.x-p.x*c.y)*stand.w+stand.xyz;n=vec3(n.x*c.x+n.z*c.y,n.y,n.z*c.x-n.x*c.y);
  #else
    p=(modelMatrix*vec4(p,1.)).xyz;n=mat3(modelMatrix)*n;
  #endif
    at=p;nor=n;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragment:dusk+lit+`in vec3 at,nor,tone;in vec2 st;in float high;out vec4 ink;
  uniform sampler2D skin;uniform vec3 tint;uniform float glow;
  void main(){
    vec3 v=normalize(eyeAt-at),n=normalize(nor);
    #ifdef WORLD
    vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 q=at*.62;
    vec4 t=vec4((texture(skin,q.zy).rgb*w.x+texture(skin,q.xz).rgb*w.y+texture(skin,q.xy).rgb*w.z)*(.55+.9*g(at.xz*.31+at.y*.23).r),1.);
    #elif defined(SKIN)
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
    #ifdef FADED
    t.rgb=mix(vec3(dot(t.rgb,vec3(.3,.5,.2))),t.rgb,.46);
    #endif
    vec3 c=t.rgb*tint*tone,o;
    float open=1.;
    #ifndef MANY
    open=mix(.55,1.,daylit(at+n*.06));
    #endif
    o=c*light(n,at,open);
    #ifdef NEEDLES
    o+=c*LAMP*flame*.55/(1.+dot(lamp-at,lamp-at)*.75);
    #endif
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
