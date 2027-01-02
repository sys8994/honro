import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';
import {fogGLSL} from '../pipeline.mjs';
import {airGLSL} from '../sky.mjs';
import {levelOf} from '../../cte/sea.mjs';
import {bankGLSL,bankOf} from './fogbank.mjs';

// The sea of a coast chapter.
//   ctx.sea=createSea(ctx,{deep,shallow,foam,swell,chop,clear,surf})   in dress
//   ctx.sea.update()                                                  in update
// It is not a mesh. The film already has the depth of every rock, boat and body,
// so the water is laid over the finished picture: it knows by itself where it is
// thin, where it breaks and what stands in it. The level is the one the feet and
// the shots use (campaign.json `sea`), and it goes where the tide flag says.
// dune  [metres above high water, amount, paleness] of the sand the wind has carried inland
// deep/shallow  colour of deep and of thin water; clear: metres one sees into it
// swell         height of the long waves, chop: of the short ones; surf 0..1 how much it breaks
// bank          sea fog standing round the map (fogbank.mjs)
// film          0..1 how much of the bared flats stays under a skin of water
// Colours and numbers may be given as [mood 0, mood 1, …].
const passSource=`
precision highp float;
varying vec2 uv0;
uniform sampler2D scene,bedMap;uniform mat4 viewToWorld;uniform vec4 rbWind,rbSeaward;
uniform vec3 seaDeep,seaShallow,seaFoam,seaSun;
uniform vec4 seaShape;   // level, swell, chop, clear
uniform vec4 seaSurf;    // surf, flow of the tide, dry hollows, moonlit glitter
uniform vec2 seaFilm;   // how much water the ebb leaves standing on the flats, the high-water mark
uniform vec4 bedArea;uniform vec4 dryAt[4];uniform float closed;
LENS
${airGLSL}
${fogGLSL}
${bankGLSL}
float px=0.;
// Every picture is read as wide as one pixel is there: the far sea is smooth, not grainy.
vec4 N(vec2 p,float k){return textureLod(cloudMap,p*k,max(0.,log2(px*k*1024.)));}
vec2 warpOf(vec2 p){return (N(p,.03).rg-.5)*14.;}
// Six wave trains bent by slow noise. Height in w, slope in xy.
vec3 trains(vec2 p,float fine,float time){
  vec2 warp=(textureLod(cloudMap,p*.0037+time*.0006,2.).rg-.5)*9.;
  // The long coastal swell keeps its authored bearing across turns and lulls.
  vec2 q=p+warp;vec2 w=normalize(vec2(.82,.57));mat2 turn=mat2(w.x,w.y,-w.y,w.x);
  vec3 s=vec3(0.);
  #define TRAIN(ax,az,k,amp,speed,ph) {vec2 d=turn*vec2(ax,az);float a=dot(q,d)*k-time*speed+ph;float c=cos(a),e=exp(sin(a)-1.);s+=vec3(d*(k*amp*c*e),amp*(e-.45));}
  TRAIN(.96,.28,.21,seaShape.y,.95,0.)
  TRAIN(.80,-.60,.33,seaShape.y*.55,1.25,1.7)
  TRAIN(.99,.10,.62,seaShape.y*.28,1.75,4.1)
  if(fine>.02){
    TRAIN(.55,.83,1.35,seaShape.z*.5*fine,2.5,.6)
    TRAIN(.88,-.47,2.3,seaShape.z*.32*fine,3.3,2.2)
    TRAIN(.20,.98,3.7,seaShape.z*.19*fine,4.3,5.3)
    vec2 r=q+vec2(time*.21,-time*.14);float e=.057;
    float a=N(r,.21).b,b=N(r+vec2(e,0.),.21).b,c=N(r+vec2(0.,e),.21).b;
    s.xy+=vec2(b-a,c-a)*seaShape.z*9.*fine;
  }
  return s;
}
void water(out float seen){
  seen=4000.;
  vec4 color=textureLod(scene,uv0,0.);gl_FragColor=color;
  vec3 dir=mat3(viewToWorld)*viewRay(uv0),eye=viewToWorld[3].xyz;float stretch=length(dir);vec3 unit=dir/stretch;
  float level=seaShape.x,time=rbWind.z;
  float raw=textureLod(depthMap,uv0,0.).r,far_=raw<1.?eyeDepth(raw)*stretch:4000.;seen=far_;
  if(eye.y<level+.12||unit.y>-.0006)return;
  float t=(level-eye.y)/unit.y;
  // The flats the ebb has bared: in every hollow a skin of water, and the sky in it.
  if(seaFilm.x>0.&&raw<1.&&far_<t){
    vec3 w=eye+unit*far_;for(int i=0;i<4;i++)if(float(i)<seaSurf.z&&distance(w.xz,dryAt[i].xy)<dryAt[i].z)return;vec2 at=(w.xz-bedArea.xy)*bedArea.zw;
    if(w.y<seaFilm.y&&min(min(at.x,at.y),min(1.-at.x,1.-at.y))>0.){
      px=far_*.0013/max(.03,-unit.y);
      vec2 e=bedArea.zw*1.7;float h=textureLod(bedMap,at,0.).r,l=textureLod(bedMap,at-vec2(e.x,0.),0.).r,r_=textureLod(bedMap,at+vec2(e.x,0.),0.).r,u=textureLod(bedMap,at-vec2(0.,e.y),0.).r,d=textureLod(bedMap,at+vec2(0.,e.y),0.).r;
      float slope=length(vec2(r_-l,d-u))/3.4,ground=1.-smoothstep(.07,.20,abs(w.y-h));
      float lies=(l+r_+u+d)*.25-h,skin=lies*8.+(N(w.xz,.031).g-.5)*3.4+(N(w.xz*vec2(1.,2.2),.13).r-.5)*1.5+seaFilm.x*.34-smoothstep(.10,.75,w.y-level)*.9;
      float film=smoothstep(.06,.17,skin)*ground*(1.-smoothstep(.07,.17,slope))*(1.-smoothstep(seaFilm.y-.35,seaFilm.y,w.y));
      if(film>.01){
        vec3 n=normalize(vec3((N(w.xz+time*.05,.33).r-.5)*.05,1.,(N(w.xz-time*.04,.29).g-.5)*.05)),r=reflect(unit,n),sun=normalize(skySun);
        float f=.24+.76*pow(1.-max(0.,dot(n,-unit)),2.6);
        vec3 sky_=skyLight(normalize(vec3(r.x,max(.02,r.y),r.z)),false);
        float road=pow(max(0.,dot(r,sun)),90.)*2.2+pow(max(0.,dot(r,sun)),12.)*.16;
        gl_FragColor.rgb=mix(color.rgb,color.rgb*.40+sky_*f+seaSun*road,film);
      }
    }
  }
  if(far_<t-1.6)return;
  float open=smoothstep(rbSeaward.z,min(1.,rbSeaward.z+.12),dot(normalize(unit.xz),rbSeaward.xy))*rbSeaward.w;
  // Past the last ground there is sea only where the chapter opens to it.
  if(raw>=1.&&open<=0.)return;
  vec3 p=eye+unit*t;px=t*.0013/max(.03,-unit.y);
  for(int i=0;i<4;i++)if(float(i)<seaSurf.z&&distance(p.xz,dryAt[i].xy)<dryAt[i].z)return;
  // Depth of the bed under the surface, from the map; and what the eye really sees through it.
  vec2 at=(p.xz-bedArea.xy)*bedArea.zw;float edge_=min(min(at.x,at.y),min(1.-at.x,1.-at.y)),inside=step(0.,edge_),charted=smoothstep(-.06,0.,edge_);
  float seenY=raw<1.?eye.y+unit.y*far_:level-30.;
  float bed=mix(level-seenY,level-textureLod(bedMap,at,0.).r,inside);
  // The map knows the bed only in steps: breakers read it a little blurred.
  vec4 near4=vec4(textureLod(bedMap,at+vec2(.8,.3)*bedArea.zw,0.).r,textureLod(bedMap,at+vec2(-.3,.8)*bedArea.zw,0.).r,textureLod(bedMap,at-vec2(.8,.3)*bedArea.zw,0.).r,textureLod(bedMap,at+vec2(.3,-.8)*bedArea.zw,0.).r);
  // Waves need water to come over: a pool or a narrow gut among rocks lies still, and a level bed turns no breaker.
  float reachable=0.;for(int i=0;i<8;i++){float a=(float(i)+.5)*.7853982;reachable+=smoothstep(.2,1.1,level-textureLod(bedMap,at+vec2(cos(a),sin(a))*(i%2==0?6.5:10.)*bedArea.zw,0.).r)*.125;}
  float exposed=mix(1.,smoothstep(.22,.60,reachable),charted),falls_=smoothstep(.03,.16,length(vec2(near4.x-near4.z,near4.y-near4.w))/1.7)*charted;
  float soft_=mix(bed,level-dot(near4,vec4(.25)),inside)+(N(p.xz,.09).g-.5)*.5;
  float calm=smoothstep(.0,2.4,soft_),fine=1.-smoothstep(.05,.42,px);
  vec3 wave=trains(p.xz,fine,time);
  // On the shallows the long waves turn to face the land and stand up.
  float swash=textureLod(cloudMap,p.xz*.013,2.).g*6.2832;
  float lap=sin(time*.62+swash)*.055+sin(time*1.13+swash*2.3)*.02;
  float rise=wave.z*mix(.18,1.,calm)+lap*(1.-calm);
  t=(level+rise-eye.y)/unit.y;
  if(far_<t)return;
  seen=t;
  p=eye+unit*t;
  float under=max(0.,level+rise-seenY),thick=raw<1.?far_-t:4000.;
  vec3 n=normalize(vec3(-wave.x*mix(.25,1.,calm),1.,-wave.y*mix(.25,1.,calm)));
  n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(60.,900.,t)*.82));
  if(dot(n,unit)>-.02)n=normalize(n-unit*(dot(n,unit)+.02));
  // What lies below, bent by the surface; never something that stands before it.
  vec2 bent=uv0+n.xz*vec2(.030,-.030)*min(1.,under*.9)/max(1.,t*.06);
  float braw=textureLod(depthMap,bent,0.).r;vec3 bdir=mat3(viewToWorld)*viewRay(bent);
  float bfar=braw<1.?eyeDepth(braw)*length(bdir):4000.;
  vec3 floor_=color.rgb;if(bfar>t){floor_=textureLod(scene,bent,0.).rgb;thick=max(.02,bfar-t);}
  vec3 toEye=-unit;float facing=max(0.,dot(n,toEye)),fresnel=.02+.98*pow(1.-facing,5.);
  // At the last of the charted bed the sea is already deep: no seam where the map ends.
  float rim=mix(1.,smoothstep(.0,.075,min(min(at.x,at.y),min(1.-at.x,1.-at.y))),inside)*inside;
  rim=mix(1.,rim,max(open,smoothstep(1.4,3.6,under)));under=mix(max(under,8.5),under,rim);
  float path=min(mix(max(thick,24.),thick,rim),under*2.6+.4);
  vec3 keep=exp(-path*vec3(1.9,.72,.62)/seaShape.w);
  float murk=1.-exp(-path*1.05/seaShape.w);
  vec3 sun=normalize(skySun);
  // Light that has gone through the back of a wave comes out green.
  float through=pow(max(0.,dot(unit,normalize(vec3(sun.x,sun.y*.4,sun.z)))),3.)*max(0.,wave.z/max(.02,seaShape.y))*calm;
  // Bands of current: the sea is never one colour, and every small face leans to the light or away.
  float band=N(p.xz*vec2(1.,1.7)+vec2(time*.10,0.),.011).g-.5,vein=N(p.xz+wave.xy*3.+vec2(-time*.06,time*.04),.047).r-.5;
  float lit=dot(n.xz,sun.xz)*2.6+(vein*.5+band*.8);
  vec3 body=mix(seaShallow,seaDeep,clamp(smoothstep(.3,7.,under)-band*.55,0.,1.))*max(.35,.92+lit)+seaShallow*through*.9;
  vec3 water=floor_*keep*(1.-murk*.55)+body*murk;
  vec3 r=reflect(unit,n);r.y=abs(r.y);
  vec3 mirror=skyLight(normalize(vec3(r.x,max(.012,r.y),r.z)),false);
  mirror=mix(mirror,fogRadiance(r)*1.2,closed);
  // Cliffs, towers and lamps stand in the water too, torn sideways by the chop and fading with their height.
  if(fresnel>.045&&t<170.){
    mat4 toView=inverse(viewToWorld);vec3 v=(toView*vec4(p,1.)).xyz,rv=mat3(toView)*normalize(r+vec3(-unit.z,0.,unit.x)*((N(p.xz*vec2(1.,1.4)+time*.07,.19).g-.5)*.62+(N(p.xz-time*.05,.62).r-.5)*.40+(wave.x-wave.y)*.8)*min(1.,seaShape.z*14.));
    float step_=.6+t*.05,go=step_*(.4+ign(gl_FragCoord.xy));
    for(int i=0;i<14;i++){
      vec3 q=v+rv*go;if(q.z>-.1)break;
      vec2 s=((q.xy/-q.z)*project.xy-project.zw)*.5+.5;
      if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)break;
      float d=textureLod(depthMap,s,0.).r;
      if(d<1.){float gap=-q.z-eyeDepth(d);if(gap>0.&&gap<step_*2.2+1.){float edge=smoothstep(0.,.10,min(min(s.x,1.-s.x),1.-s.y));mirror=mix(mirror,textureLod(scene,s,0.).rgb,edge*.92*(1.-.7*smoothstep(6.,34.,go)));break;}}
      step_*=1.22;go+=step_;
    }
  }
  float lost=fogDepth(eye.y,unit.y,t);
  // The sun lies on the water as a road of sparks.
  vec3 h=normalize(sun+toEye);float gloss=mix(420.,46.,smoothstep(.02,.6,px));
  float spark=pow(max(0.,dot(n,h)),gloss)*(gloss+8.)*.030;
  float road=pow(max(0.,dot(normalize(vec3(r.x,max(0.,r.y)*.8,r.z)),sun)),48.);
  vec3 c=mix(water,mirror,fresnel*.94)+seaSun*(min(spark,9.)+road*.5)*(.25+.75*fresnel*3.);
  // Foam: a net that the waves tear and close again.
  vec2 f=p.xz+wave.xy*1.4;
  float net=abs(N(f+vec2(time*.05,0.),.083).g-.5)*2.,lace=abs(N(f-vec2(0.,time*.022),.31).b-.5)*2.;
  float web=1.-smoothstep(.0,.34,min(net,lace*1.15)),grain=mix(N(f,.9).b,.5,smoothstep(.2,1.2,px));
  float near_=1.-smoothstep(70.,170.,t);
  // Lines of breakers walk in over the shallows and thin out on the sand.
  float shoal=smoothstep(.02,.22,soft_)*(1.-smoothstep(1.1,2.7,soft_));
  float march_=soft_*2.7+time*.50+swash*.55,front=fract(march_/6.2832*1.35);
  float breaker=smoothstep(.70,.97,front)*(1.-smoothstep(.97,1.,front)),wake=smoothstep(.25,.97,front)*(1.-smoothstep(.97,1.,front));
  float foam=shoal*seaSurf.x*exposed*falls_*(breaker*(.75+.5*grain)+wake*wake*web*.75);
  foam+=(1.-smoothstep(.0,.10+.10*grain+lap*.8,under))*(.55+.45*web)*(1.-seaFilm.x*.80)*mix(.30,1.,exposed);                      // the lip of the water
  foam+=(1.-smoothstep(.0,.42,thick*-unit.y*1.5))*smoothstep(.35,1.1,bed)*(.35+.65*web)*.9*mix(.25,1.,exposed);  // round everything that stands in it
  float crest=smoothstep(.36,.58,wave.z/max(.05,seaShape.y)*.42+(N(p.xz+time*.17,.006).g-.5)*.9);
  foam+=crest*calm*seaSurf.x*mix(.1,1.,exposed)*(.35*web+.45*smoothstep(.55,.8,grain))*(1.-smoothstep(200.,900.,t));
  // Old foam lies out in long combed lines.
  foam+=smoothstep(.80,1.,1.-abs(N(p.xz*vec2(1.,2.6)+warpOf(p.xz)+time*.05,.021).b-.5)*7.)*calm*seaSurf.x*(.10+.30*web)*(1.-smoothstep(60.,160.,t));
  c=mix(c,seaFoam*(.72+.5*grain)*(.8+.3*clamp(dot(n,sun),0.,1.)),clamp(foam,0.,.94)*mix(.55,1.,near_));
  // The rim where water ends is a film, not a cut.
  c=mix(color.rgb*vec3(.80,.82,.84),c,smoothstep(.0,.035,under));
  vec3 flatDir=normalize(vec3(unit.x,.012,unit.z));
  vec3 haze=mix(fogRadiance(unit),clearSky(flatDir),smoothstep(260.,2600.,t)*.85);
  c=mix(c,haze,1.-exp(-lost*min(1.,220./t)-smoothstep(700.,5200.,t)*3.));
  float show=raw>=1.?open:1.;
  gl_FragColor=vec4(mix(color.rgb,c,show),color.a);
}
void main(){
  float seen;water(seen);
  if(bankShape.z>0.){vec4 b=bankAlong(viewToWorld[3].xyz,normalize(mat3(viewToWorld)*viewRay(uv0)),seen);gl_FragColor.rgb=mix(gl_FragColor.rgb,b.rgb,b.a);}
}`;

const C=THREE.Color;
/** One value, or one for every mood the chapter's light passes through. */
function graded(value,colour){
  const list=Array.isArray(colour?value[0]:value)?value:[value],out=colour?new C():0;
  return mood=>{
    const i=Math.min(list.length-1,Math.floor(mood)),j=Math.min(list.length-1,i+1),t=mood-i;
    if(!colour)return list[i]+(list[j]-list[i])*t;
    return out.setRGB(...list[i].map((v,k)=>v+(list[j][k]-v)*t));
  };
}
export function createSea(ctx,{deep=[.012,.060,.072],shallow=[.10,.26,.245],foam=[.86,.90,.90],sun=[1,.9,.72],swell=.20,chop=.05,clear=1.6,surf=1,
  mud=0,sand=[.34,.29,.21],dune=[2.2,.9,1.25],seconds=16,film=mud>.5?mud:0,slate=null,bank=null}={}){
  const sea=ctx.packet.campaign?.manifest?.sea;if(!sea)return null;
  const land=ctx.ground.sea,{look}=ctx,start=levelOf(sea),lows=Object.values(sea.levels),low=Math.min(...lows),top=Math.max(...lows);
  const read={deep:graded(deep,true),shallow:graded(shallow,true),foam:graded(foam,true),sun:graded(sun,true),swell:graded(swell),chop:graded(chop),clear:graded(clear),surf:graded(surf)};
  const shape={value:new THREE.Vector4(start,.2,.05,1.6)},surfing={value:new THREE.Vector4(1,0,sea.dry?.length??0,0)};
  const mist=bankOf(ctx,bank??{},!!bank);
  const uniforms={...look.sky,...look.fog,...wind,...mist.uniforms,rbSeaward:{value:new THREE.Vector4(0,1,2,0)},
    bedMap:{value:ctx.ground.uniforms.rbFloor?.value??ctx.ground.floor},bedArea:ctx.ground.uniforms.rbArea,
    seaDeep:{value:new C()},seaShallow:{value:new C()},seaFoam:{value:new C()},seaSun:{value:new C()},seaShape:shape,seaSurf:surfing,seaFilm:{value:new THREE.Vector2(film,top+.3)},
    dryAt:{value:Array.from({length:4},(_,i)=>new THREE.Vector4(...(sea.dry?.[i]??[0,0,-1]),0))}};
  const [bearing,half]=land?.open??[90,90],rad=Math.PI/180;
  uniforms.rbSeaward.value.set(Math.cos(bearing*rad),Math.sin(bearing*rad),Math.cos(half*rad),1);
  ctx.shore={top,level:start,mud,sand,dune,slate,open:[bearing,half]};
  ctx.pass.veil={fragment:passSource,uniforms,on:()=>true};
  let level=start;
  const api={
    get level(){return level;},top,low,uniforms,
    /** Height of the surface at a place now: for whatever floats. */
    height(x,y){const t=wind.rbWind.value.z,s=shape.value.y;return level+s*(.34*Math.sin(x*.21+y*.09-t*.95)+.22*Math.sin(x*.27-y*.19-t*1.25+1.7));},
    update(){
      const goal=levelOf(sea,ctx.battle?.honroJourney?.flags);
      const span=Math.max(.01,top-low),t=ctx.follow('sea tide',(goal-low)/span,seconds);
      level=low+span*t;
      const m=ctx.mood;
      shape.value.set(level,read.swell(m),read.chop(m),read.clear(m));surfing.value.x=read.surf(m);
      uniforms.seaDeep.value.copy(read.deep(m));uniforms.seaShallow.value.copy(read.shallow(m));uniforms.seaFoam.value.copy(read.foam(m));uniforms.seaSun.value.copy(read.sun(m));
      ctx.shore.level=level;mist.update(low);
    },
  };
  api.update();
  return ctx.sea=api;
}
