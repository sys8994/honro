import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';
import {fogGLSL} from '../pipeline.mjs';

// 운해. Noon above a sea of cloud, with granite standing in it.
//   const sea=createCloudSea(ctx,{at,level,facing,peaks,amount})
// at      anchor or [x,y]: where the view was composed from
// level   height of the cloud's calm surface, in map metres; else `drop` below the terrace
// swell   how high it heaps, soft how sharp its edge is against clear air
// facing  bearing of the open view in degrees (0 east, 90 south, -90 north)
// amount  ()=>0..1, how much of this world is in the air right now
// The cloud is marched after the film has its depth, so it lies softly against
// every rock, pine and pillar without knowing any of them. The peaks are real
// bodies painted like ink on silk: a pale wash, plumb-line strokes down the
// face, dots of pine on each ledge, and a foot that was never drawn.
const rad=Math.PI/180;
// Bearing from the open view, metres away, height of the summit above the eye,
// girth, companions, and how many kilometres of air the painter put before it.
export const folding=[
  {a:-33,d:98,h:30,r:10.5,n:9,air:.13},
  {a:-54,d:80,h:14,r:7.5,n:6,air:.05},
  {a:-15,d:140,h:15,r:8.5,n:7,air:.40},
  {a:24,d:176,h:23,r:10,n:10,air:.74},
  {a:7,d:182,h:10,r:9,n:6,air:.80},
  {a:47,d:120,h:19,r:8,n:6,air:.30},
  {a:66,d:84,h:24,r:8.5,n:5,air:.08},
  {a:-76,d:150,h:22,r:11,n:9,air:.58},
  {a:92,d:146,h:20,r:10,n:8,air:.56},
  {a:-108,d:118,h:17,r:9,n:7,air:.40},
  {a:122,d:164,h:19,r:10,n:8,air:.70},
  {a:-140,d:170,h:21,r:11,n:8,air:.72},
  {a:155,d:150,h:16,r:9,n:7,air:.62},
  // Summits that only just come up for air.
  {a:14,d:66,h:-4.2,r:3.4,n:3,air:.07,low:true},
  {a:-7,d:96,h:-2.5,r:4.2,n:4,air:.22,low:true},
  {a:34,d:148,h:1.5,r:6,n:4,air:.56,low:true},
];

const strokes=`
  uniform vec3 peakLit,peakShade,peakInk,peakPine,peakAir;uniform vec3 sunDir;uniform sampler2D cloudMap;uniform float level;`;
function peakMaterial(uniforms){
  const m=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,vertexShader:`
    attribute vec4 rock;varying vec4 vRock;varying vec3 vAt,vN;
    void main(){vRock=rock;vAt=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`
    varying vec4 vRock;varying vec3 vAt,vN; // round, up, seed, air
    ${strokes}
    void main(){
      vec3 n=normalize(vN),toEye=normalize(cameraPosition-vAt);float air=vRock.w,seed=vRock.z;
      float round_=vRock.x,up=vAt.y;
      if(round_<-8.){
        float bright=clamp(dot(n,sunDir)*.55+.40,0.,1.);
        vec3 p=mix(peakPine*.42,peakPine*2.5,bright);
        float rise=(1.-smoothstep(level-7.,level+2.,up));
        gl_FragColor=vec4(mix(p,peakAir,clamp(air+(1.-air)*rise*.8,0.,1.)),.12);return;
      }
      // Long plumb lines: they start together on a ledge and thin out on the way down.
      vec2 uv=vec2(round_*.052+seed,up*.0060+seed*.7);
      float line=texture2D(cloudMap,uv*vec2(1.,.55)).b,fold=texture2D(cloudMap,uv*vec2(.42,.9)+.31).g;
      float brush=texture2D(cloudMap,vec2(round_*.0125+seed*.3,up*.021)).r;
      float light=dot(n,sunDir)*.62+.34+(fold-.5)*.75;
      float lit=smoothstep(.20,.60,light);
      vec3 c=mix(peakShade,peakLit,lit);
      float ink=(1.-smoothstep(.18,.60,line))*smoothstep(.26,.58,fold+.12)*(1.-.35*lit);
      c=mix(c,peakInk,ink*.78);
      // Edges that turn from the eye take the wet brush.
      float turn_=1.-abs(dot(n,toEye));
      c=mix(c,peakInk,smoothstep(.55,.98,turn_)*.55);
      // Pines hold on wherever rock lies back.
      float shelf=smoothstep(.02,.40,n.y+(brush-.5)*1.05+(line-.5)*.30+smoothstep(level+2.,level+30.,up)*.10);
      float dots=smoothstep(.40,.58,texture2D(cloudMap,vec2(round_*.11,up*.13)+seed).g+(brush-.5)*.3);
      c=mix(c,peakPine*mix(.7,1.7,lit*.6+line*.4),shelf*dots*.92);
      // The foot was left unpainted.
      float foot=(1.-smoothstep(level-8.,level+5.,up+(brush-.5)*5.+(fold-.5)*3.));
      c=mix(c,peakAir,clamp(air+(1.-air)*foot*.80,0.,1.));
      gl_FragColor=vec4(c,.12);
    }`});
  m.name='REBIRTH ink peaks';return m;
}

// One granite column: a plumb shaft of many faces, shoulders broken at ledges, a blunt head.
function spire(out,{x,z,base,top,r,seed,air,squat=0,pines=3},rng){
  const rounds=28,rows=20,high=top-base,start=out.position.length/3,T=Math.PI*2;
  const sides=5+Math.floor(rng(seed,6)*4),phase=rng(seed,1)*T,oval=.60+.40*rng(seed,2),turn=rng(seed,3)*3.14,lean=[(rng(seed,4)-.5)*.13,(rng(seed,5)-.5)*.13];
  const cap=.15+.16*rng(seed,7),slim=.10+.20*rng(seed,8),tilt=rng(seed,9)*T;
  const ledges=Array.from({length:4},(_,i)=>({v:.30+.55*rng(seed,10+i),cut:.05+.17*rng(seed,20+i),side:rng(seed,30+i)*T,open:.4+1.4*rng(seed,40+i)}));
  const cos=Math.cos(turn),sin=Math.sin(turn);
  const P=(i,j)=>{
    const v=j/rows,a=i/rounds*T,f=((a+phase)%(T/sides)+T/sides)%(T/sides)-T/sides/2;
    let w=(1-slim*v+.55*Math.pow(Math.max(0,1-v/.45),2))*(1+squat*(1-v));
    const crown=v-.05*Math.cos(a-tilt);if(crown>1-cap)w*=Math.sqrt(Math.max(0,1-((crown-1+cap)/cap)**2)*.96+.0);
    for(const l of ledges)w*=1-l.cut*Math.min(1,Math.max(0,(v-l.v)*30))*Math.pow(.5+.5*Math.cos(a-l.side),l.open);
    w*=.84*Math.cos(Math.PI/sides)/Math.cos(f)+.16;
    w*=1-.16*Math.pow(1-Math.abs(Math.sin(a*sides+phase+Math.sin(v*4+phase)*.5)),3)-.05*Math.abs(Math.sin(a*9+phase*2.3));
    if(j===rows)w=0;
    const cx=Math.cos(a)*w*r,cz=Math.sin(a)*w*r*oval,y=base+high*v+(v>.7?(rng(seed*3+Math.round(a*2),90)-.5)*r*.10:0);
    return [x+cx*cos-cz*sin+lean[0]*(y-base),y,z+cx*sin+cz*cos+lean[1]*(y-base)];
  };
  // A normal uses the same four neighbours as the next rings. Evaluate
  // the cut ledges once per vertex, including the two seam neighbours.
  const rings=Array.from({length:rows+1},(_,j)=>Array.from({length:rounds+3},(_,i)=>P(i-1,j)));
  for(let j=0;j<=rows;j++)for(let i=0;i<=rounds;i++){
    const p=rings[j][i+1],e=rings[j][i+2],w=rings[j][i],u=j<rows?rings[j+1][i+1]:p,d=j?rings[j-1][i+1]:p;
    const ax=e[0]-w[0],ay=e[1]-w[1],az=e[2]-w[2],bx=u[0]-d[0],by=u[1]-d[1],bz=u[2]-d[2];
    let nx=by*az-bz*ay,ny=bz*ax-bx*az,nz=bx*ay-by*ax;const l=Math.hypot(nx,ny,nz);
    if(l<1e-6){nx=0;ny=1;nz=0;}else{nx/=l;ny/=l;nz/=l;}
    out.position.push(...p);out.normal.push(nx,ny,nz);out.rock.push(i/rounds*T*r,p[1],(seed*.6180339)%1,air);
    if(i&&j){const k=start+j*(rounds+1)+i;out.index.push(k-rounds-2,k-rounds-1,k,k-rounds-2,k,k-1);}
  }
  // Pines on the head and in the breaks of the face.
  for(let k=0;k<pines;k++){
    const i=Math.floor(rng(seed,60+k)*rounds),j=k||rng(seed,59)<.6?Math.round(rows*(.46+.40*rng(seed,70+k))):rows-2,p=P(i,j),q=P(i,Math.max(0,j-1));
    const away=[p[0]-x-lean[0]*(p[1]-base),p[2]-z-lean[1]*(p[1]-base)],l=Math.hypot(...away)||1;
    pine(out,p[0],p[1]-.2,p[2],[away[0]/l,away[1]/l],(1.0+1.5*rng(seed,80+k)**1.5)*Math.min(1.5,.6+r*.12),seed*7+k,air,rng);
  }
}
// A pine as a brush sees one: a bent stroke and three pressed dots.
function pine(out,x,y,z,[ax,az],size,seed,air,rng){
  const id=(seed*.6180339)%1,start=()=>out.position.length/3,put=(p,n)=>{out.position.push(...p);out.normal.push(...n);out.rock.push(-9,p[1],id,air);};
  const reach=.10+.34*rng(seed,1),tall=size*(.62+.42*rng(seed,2)),tip=[x+ax*reach*size,y+tall,z+az*reach*size],w=.055*size;
  {const s=start();for(const [o,h] of [[-w,0],[w,0],[-w*.5,1],[w*.5,1]])put([x+(tip[0]-x)*h-az*o,y+tall*h,z+(tip[2]-z)*h+ax*o],[ax,.2,az]);out.index.push(s,s+1,s+3,s,s+3,s+2);}
  for(let k=0;k<3;k++){
    const h=.52+.24*k,b=rng(seed,10+k)*6.283,off=(.34-.12*k)*size,c=[x+(tip[0]-x)*h+Math.cos(b)*off,y+tall*h+.10*size,z+(tip[2]-z)*h+Math.sin(b)*off],wide=(.74-.15*k)*size,thick=.21*size,s=start(),n=8;
    for(let j=0;j<=4;j++)for(let i=0;i<=n;i++){
      const t=j/4*Math.PI,a=i/n*Math.PI*2,q=1+.22*Math.sin(a*3+seed+k),nx=Math.sin(t)*Math.cos(a),ny=Math.cos(t),nz=Math.sin(t)*Math.sin(a);
      put([c[0]+nx*wide*q,c[1]+ny*thick*(ny<0?.45:1),c[2]+nz*wide*q],[nx*.55,ny*.9,nz*.55]);
      if(i&&j){const m=s+j*(n+1)+i;out.index.push(m-n-2,m-n-1,m,m-n-2,m,m-1);}
    }
  }
}

const marchPass=(uniforms,ink)=>({uniforms,fragment:`
precision highp float;
varying vec2 uv0;
uniform sampler2D scene,cloudMap;uniform mat4 viewToWorld;
uniform vec3 cloudLit,cloudShade,seaFar,seaGlow;uniform vec4 rbWind;
uniform vec4 sea; // level, swell, softness, amount
uniform vec3 home;// centre and radius of the terrace the cloud keeps from
LENS
${fogGLSL}
float billow(vec2 p,float lod){
  vec2 d=vec2(.62,.24)*rbWind.z;
  float a=textureLod(cloudMap,(p+d*.7)*.00185+.13,max(1.,lod-4.)).g,b=textureLod(cloudMap,mat2(.83,.56,-.56,.83)*(p+d)*.0061+.47,max(1.5,lod-2.3)).g;
  float c=textureLod(cloudMap,mat2(.6,-.8,.8,.6)*(p+d*1.7)*.0185,max(1.,lod-.7)).g,e=textureLod(cloudMap,(p+d*2.6)*.053+.7,max(1.,lod+.8)).g;
  // Cloud folds over itself: round above, creased where two swells meet.
  float heap=1.-abs(b*2.-1.),puff=1.-abs(c*2.-1.);
  float s=(a-.5)*1.35+heap*(2.-heap)*.66+(puff*(2.-puff)-.62)*.34+(e-.5)*.15;
  return sea.x+sea.y*(s-.40);
}
void main(){
  vec4 color=textureLod(scene,uv0,0.);
  float raw=textureLod(depthMap,uv0,0.).r;
  vec3 dir=mat3(viewToWorld)*viewRay(uv0),eye=viewToWorld[3].xyz;float stretch=length(dir);vec3 unit=dir/stretch;
  float far_=raw<1.?eyeDepth(raw)*stretch:3200.;
  float hi=sea.x+sea.y*1.25+sea.z,lo=sea.x-sea.y*1.9;
  float from=0.,to=far_;
  if(eye.y>hi){if(unit.y>=-.0004){gl_FragColor=color;return;}from=(hi-eye.y)/unit.y;}
  if(unit.y<0.)to=min(to,(lo-eye.y)/unit.y);else if(eye.y<hi)to=min(to,(hi-eye.y)/max(1e-4,unit.y));
  if(from>=to){gl_FragColor=color;return;}
  float left=1.,noise=ign(gl_FragCoord.xy),hit=0.,sum=0.,last=from;vec3 at=vec3(0.);
  float span=to-from;
  for(int i=0;i<16;i++){
    float s=(float(i)+noise)/16.,t=from+span*s*sqrt(s);
    vec3 q=eye+unit*t;
    float lod=log2(max(1.,t*.0014*18.9*(1.+.35/max(.05,-unit.y))));
    float top=billow(q.xz,lod);
    // It thins against the warm rock of the terrace.
    float keep=smoothstep(home.z-3.,home.z+16.,distance(q.xz,home.xy));
    top-=(1.-keep)*sea.y*1.15;
    float dens=(1.-smoothstep(-sea.z*1.6,sea.z,q.y-top));
    float a=1.-exp(-dens*(t-last+.25)*.34);
    last=t;a*=left;sum+=a;hit+=a*t;left-=a;
    if(left<.02)break;
  }
  if(sum<.003){gl_FragColor=color;return;}
  float t=hit/sum;at=eye+unit*t;
  // Settle on the surface itself: the grain of the march must not show in its light.
  if(unit.y<-.03)for(int i=0;i<3;i++){t=mix(t,clamp((billow(at.xz,2.)-sea.z*.3-eye.y)/unit.y,from,to),.55);at=eye+unit*t;}
  float lod=log2(max(1.,t*.0014*18.9*(1.+.35/max(.05,-unit.y))));
  vec2 sun=normalize(sunDir.xz);
  float here=billow(at.xz,lod),near_=billow(at.xz+sun*4.5,lod),wide=billow(at.xz+sun*17.,max(lod,3.));
  float lit=clamp(.60+(here-near_)*.30+(here-wide)*.095,0.,1.);
  float crest=clamp((here-sea.x)/(sea.y*1.6)+.5,0.,1.);
  lit=mix(lit,crest,.42);
  lit=smoothstep(.20,.94,lit);
  // Light goes into cloud and comes out blue; toward the sun its edges burn white.
  vec3 c=mix(cloudShade,cloudLit,lit);
  float ahead=pow(max(0.,dot(normalize(unit.xz),sun)),4.)*exp(unit.y*2.2);
  c+=seaGlow*ahead*(.25+.75*crest);
  // Fold the distant edge into the sky, behind the last ink ridges.
  c=mix(c,seaFar,1.-exp(-pow(t/520.,1.5)));
  float a=min(1.,sum)*sea.w;
  ${ink?'if(raw>=1.)a*=1.-smoothstep(215.,870.,t);':''}
  gl_FragColor=vec4(mix(color.rgb,c,a),1.);
}`});

export function createCloudSea(ctx,{at='cloudsea',level,facing=-90,peaks=folding,swell=6.2,soft=.75,keep=15,drop=14,air=.62,amount=()=>1,seed=15,ink=false}={}){
  const {look,rng}=ctx,spot=Array.isArray(at)?{x:at[0],y:at[1],z:ctx.land(at[0],at[1])}:typeof at==='string'?ctx.anchor(at):at;
  if(!spot)return null;
  const eye=spot.z+1.7;level??=spot.z-drop;
  const group=new THREE.Group();group.name='cloud sea';ctx.group.add(group);
  const sky=look.sky,color=(...v)=>({value:new THREE.Color(...v)});
  const shared={sunDir:look.fog.sunDir,cloudMap:sky.cloudMap,
    peakLit:color(1.02,.90,.72),peakShade:color(.215,.285,.400),peakInk:color(.075,.090,.120),peakPine:color(.050,.112,.034),peakAir:color(.52,.74,1.02),level:{value:level}};
  if(ink){
    shared.peakLit.value.setRGB(.64,.59,.47);
    shared.peakShade.value.setRGB(.042,.094,.14);
    shared.peakInk.value.setRGB(.018,.044,.066);
    shared.peakPine.value.setRGB(.013,.052,.041);
    shared.peakAir.value.setRGB(.36,.59,.82);
  }
  const material=ctx.own(peakMaterial(shared));
  peaks.forEach((p,k)=>{
    // Cull only complete groups outside the frustum. No distance LOD or
    // changes to the ink, wind, shadows or silhouettes as the eye turns.
    const out={position:[],normal:[],rock:[],index:[]};
    const b=(p.a+facing)*rad,cx=spot.x+Math.cos(b)*p.d*.90,cz=spot.y+Math.sin(b)*p.d*.90,side=[-Math.sin(b),Math.cos(b)],away=[Math.cos(b),Math.sin(b)];
    const scale=p.r/9;
    // A body of columns shoulder to shoulder, highest a little off the middle.
    const wide=p.r*(p.low?1.1:1.75),lead=(rng(seed+k,50)-.5)*.5,base=level-20,count=Math.round(p.n*1.3)+2;
    for(let i=0;i<=count;i++){
      const s=seed*1000+k*60+i,u=i?(i/count*2-1)*1.05+(rng(s,52)-.5)*.16:lead,deep=(rng(s,53)-.5)*p.r*1.5;
      const x=cx+side[0]*u*wide+away[0]*deep,z=cz+side[1]*u*wide+away[1]*deep,off=Math.abs(u-lead);
      const share=i?Math.max(.10,(1-Math.pow(off/1.35,1.25)*.86)*(.70+.30*rng(s,54))-(deep<0?.10:0)):1;
      if(Math.hypot(x-spot.x,z-spot.y)>176)continue;
      spire(out,{x,z,base,top:level-1+(eye+p.h-level+1)*share,r:p.r*(i?.34+.34*rng(s,55)**1.4:.58)*(p.low?1.5:1),seed:s,air:Math.min(.93,p.air*air+(deep>0?.05:-.01)),squat:p.low?.7:.25,pines:p.air<.5?4+Math.floor(rng(s,56)*4):2},rng);
    }
    if(!out.index.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(out.position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(out.normal,3));
    g.setAttribute('rock',new THREE.Float32BufferAttribute(out.rock,4));g.setIndex(out.index);
    const mesh=ctx.mesh(g,material,{role:'none',parent:group});
    mesh.name='ink peaks';mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;
  });
  const sea={value:new THREE.Vector4(level,swell,soft,0)};
  ctx.pass.veil={...marchPass({cloudMap:sky.cloudMap,cloudLit:sky.cloudLit,cloudShade:sky.cloudShade,seaFar:ink?color(.75,1.05,1.4):color(1.95,2.12,2.34),seaGlow:ink?color(.42,.32,.21):color(.75,.66,.46),
    ...wind,...look.fog,sea,home:{value:new THREE.Vector3(spot.x,spot.y,keep)}},ink),on:()=>sea.value.w>.004};
  const api={group,level,uniforms:{...shared,sea},update(){sea.value.w=THREE.MathUtils.clamp(amount(ctx),0,1);group.visible=sea.value.w>.004;}};
  api.update();
  return api;
}
