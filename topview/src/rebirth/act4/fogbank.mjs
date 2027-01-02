import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';
import {airGLSL} from '../sky.mjs';

// 해무. A bank of sea fog that stands round the map and never on it: the painter's
// unpainted band. It hides the foot of the far cape and the line between water and
// sky, and leaves the tower's upper floors, and every shot on the field, in clear air.
//   top    how high it stands over the water, in metres
//   ragged 0..1, how much its upper edge rises and sinks
//   dense  how much is lost per metre inside it
//   reach  metres past the map's edge before it is whole
//   tone   its colour against the chapter's own far air, lift: light on its upper edge
// Each may be one value, or one for every mood of the chapter.
export const bankGLSL=`
uniform vec4 bankShape,bankLight; // top, ragged, dense, reach; tone, lift
uniform vec2 bankFoot;            // the water under it, drift
// wide: metres between two looks. Nothing finer is read, or still fog turns to grain.
// A look from so high (y, and the softness over it) that no wisp could reach it reads the broad swell only.
float bankTop(vec2 p,float wide,float y){
  vec2 d=vec2(.9,.35)*bankFoot.y;float fine=log2(max(1.,wide*512.));
  float a=textureLod(cloudMap,(p+d)*vec2(.0021,.0034)+.21,max(2.,fine-8.6)).g,swell=bankFoot.x+bankShape.x*(1.+bankShape.y*(a-.5)*2.6);
  if(y>swell+bankShape.x*bankShape.y*.7)return swell;
  float b=textureLod(cloudMap,mat2(.8,.6,-.6,.8)*(p+d*1.8)*.0083+.6,max(2.,fine-6.9)).g;
  // From looks some forty metres apart the finest wisps are one even grey: the picture's own mean.
  float c=fine<14.5?textureLod(cloudMap,(p+d*2.6)*.027,max(2.,fine-5.2)).r:.473;
  return swell+bankShape.x*bankShape.y*((b-.5)*1.1+(c-.5)*.30);
}
/** Colour and share of the bank on the ray, as far as \`stop\`. */
vec4 bankAlong(vec3 eye,vec3 unit,float stop){
  if(bankShape.z<=0.)return vec4(0.);
  float roof=bankFoot.x+bankShape.x*(1.+1.5*bankShape.y),from=0.,to=min(stop,620.);
  if(eye.y>roof){if(unit.y>=-.0005)return vec4(0.);from=(roof-eye.y)/unit.y;}
  else if(unit.y>.0005)to=min(to,(roof-eye.y)/unit.y);
  vec2 lo=bedArea.xy,hi=lo+1./bedArea.zw,ray=unit.xz+step(abs(unit.xz),vec2(1e-5))*1e-5;
  // Out of the map first; there is none of it over the field.
  if(all(greaterThan(eye.xz,lo))&&all(lessThan(eye.xz,hi))){vec2 a=(lo-eye.xz)/ray,b=(hi-eye.xz)/ray,c=max(a,b);from=max(from,min(c.x,c.y));}
  if(from>=to)return vec4(0.);
  float left=1.,crown=0.,noise=ign(gl_FragCoord.xy);
  // Even steps as far as the cape, longer ones out to sea; little noise, or it shows as grain on still cloud.
  float run=to-from,bend=smoothstep(90.,320.,run);
  for(int i=0;i<8;i++){
    float s=(float(i)+.3+.4*noise)/8.,t=from+run*mix(s,s*s,bend),wide=run*mix(.125,(float(i)*2.+1.)/64.,bend);
    vec3 q=eye+unit*t;vec2 past=max(max(lo-q.xz,q.xz-hi),0.);
    float soft=bankShape.x*.62+wide*abs(unit.y)*.6,top=bankTop(q.xz,wide,q.y-soft*.35),in_=(1.-smoothstep(top-soft,top+soft*.35,q.y))*smoothstep(0.,bankShape.w,length(past));
    float a=1.-exp(-in_*bankShape.z*wide);
    crown+=left*a*smoothstep(top-soft*1.6,top,q.y);left*=1.-a;
    if(left<.003)break; // nothing behind it is seen
  }
  float whole=1.-left;if(whole<.003)return vec4(0.);
  vec3 air=mix(fogRadiance(unit),clearSky(normalize(vec3(unit.x,.05,unit.z))),.45)*bankLight.rgb;
  return vec4(air*(1.+bankLight.w*crown/whole),whole);
}`;
const lerp=(v,m)=>{const list=Array.isArray(v)?v:[v],i=Math.min(list.length-1,Math.floor(m)),j=Math.min(list.length-1,i+1);return list[i]+(list[j]-list[i])*(m-i);};
const plain=v=>Array.isArray(v[0])?v:[v];
export function bankOf(ctx,{top=9,ragged=.5,dense=.05,reach=26,tone=[1,1,1],lift=.25,level=0}={},on=true){
  const shape={value:new THREE.Vector4()},light={value:new THREE.Vector4()},foot={value:new THREE.Vector2(level,0)},tones=plain(tone);
  return {uniforms:{bankShape:shape,bankLight:light,bankFoot:foot},update(at=level){
    const m=ctx.mood;shape.value.set(lerp(top,m),lerp(ragged,m),on?lerp(dense,m):0,lerp(reach,m));
    light.value.set(...[0,1,2].map(k=>lerp(tones.map(t=>t[k]),m)),lerp(lift,m));foot.value.set(at,ctx.time%7200);
  }};
}
/** The bank alone, for a chapter behind the cape that has no sea of its own. */
export function createBank(ctx,spec){
  const bank=bankOf(ctx,spec),{look}=ctx;
  const uniforms={...look.sky,...wind,...bank.uniforms,bedArea:ctx.ground.uniforms.rbArea};
  // It reads only the depth, so it goes in with the air: no second picture, no pass of its own.
  ctx.pass.veil={uniforms,inlay:{head:`uniform vec4 bedArea;\n${airGLSL}\n${bankGLSL}`,
    body:'{vec4 b=bankAlong(eye,unit,raw<1.?t:4000.);color=mix(color,b.rgb,b.a);}'}};
  bank.update();return {update:()=>bank.update()};
}
