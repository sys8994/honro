// 되돌아오는 군세. 한 사람 한 사람이 제 자리·키·버릇을 갖고, 종이 칠 때만 걷는다. 걸음의 물결은 신수 쪽에서 밀려온다.
import {V,clamp,lerp,smooth} from './stage.mjs';
import {BASIN,TREE,wall} from './land.mjs';
export const rnd=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);};
// 짚옷 입은 상주와 도롱이는 드물어야 눈에 남는다.
const COMMON=[0,1,2,3,4,5,6,7,9,10,11,14,15],RARE=[8,12,13],kindOf=(r,i)=>rnd(i,21)<.09?RARE[r*3|0]:COMMON[r*13|0];
const X0=-140,Y0=-14,NX=400,NY=330;
export function createHost(s,count=34000){
  const grid=new Float32Array(NX*NY).fill(NaN);
  const cell=(i,j)=>{i=clamp(i,0,NX-1);j=clamp(j,0,NY-1);const k=j*NX+i;if(grid[k]!==grid[k])grid[k]=s.ground.height(X0+i,Y0+j);return grid[k];};
  const height=(x,y)=>{const u=x-X0,v=y-Y0,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;return lerp(lerp(cell(i,j),cell(i+1,j),a),lerp(cell(i,j+1),cell(i+1,j+1),a),b);};
  const people=[];
  // 앞줄은 촘촘하고 고르지 않다. 뒤로 갈수록 성기지만 안개가 메운다.
  for(let i=0,q=0,row=0;i<count;row++){
    const gap=.78+q*.0042,step=.84+q*.0045;
    for(let x=-74;x<194&&i<count;x+=step,i++)people.push({i,x:x+(rnd(i,1)-.5)*step*.9,q:q+(rnd(i,2)-.5)*gap*1.5,kind:kindOf(rnd(i,3),i),size:.92+.15*rnd(i,4),shade:rnd(i,5),yaw:Math.PI+(rnd(i,6)-.5)*.42,phase:(rnd(i,7)-.5)*.16,late:rnd(i,8),stand:rnd(i,9),habit:rnd(i,10)});q+=gap;
  }
  const H={people,height,hidden:null,
    // front(x): 맨 앞줄의 y. march(t): 그때까지 걸은 미터. warm/turn: 한 사람에게 묻는다.
    show(t,{front=()=>40,march=()=>0,pace=()=>0,warm=null,nod=.10,far=1,each=null,lean=.05,glow=1,min=-1e9,body=1.05}={}){
      const c=s.crowd;
      for(const p of people){
        const base=front(p.x),delay=clamp((262-(base+p.q))/262,0,1)*.75+p.late*.12;
        const m=march(t-delay),k=pace(t-delay),y0=base+p.q-m;if(y0<min||y0>330)continue;
        const x=p.x;if(y0>96&&wall(x,y0)>.62)continue;
        const o={walk:m/1.30+p.phase+ .5*(p.i%2),stand:t*.21+p.stand,k,lean:lean*k+.02,turn:(p.habit-.5)*.22,nod:nod+.16*p.stand*(1-k),tilt:(p.stand-.5)*.22,size:p.size,shade:p.shade,warm:warm?warm(p,x,y0):0,body,glow};
        let yaw=p.yaw,X=x,Y=y0;
        if(each){const e=each(p,X,Y,o,k);if(e===false)continue;if(e){X=e.x??X;Y=e.y??Y;yaw=e.yaw??yaw;}}
        c.put(p.kind,X,(o.z??height(X,Y))-.02,Y,yaw,o);
      }
    }};
  return H;
}
// 종 → 걸음. rows: [종 친 시각, 걷는 미터, 걷는 시간]
export function marching(rows){
  const at=t=>{let m=0;for(const [a,d,w=1.7] of rows){const u=clamp((t-a)/w,0,1);m+=d*(u*u*(3-2*u));}return m;};
  const pace=t=>{let k=0;for(const [a,,w=1.7] of rows){const u=(t-a)/w;if(u>0&&u<1)k=Math.max(k,smooth(u,0,.16)*(1-smooth(u,.80,1)));}return k;};
  return {at,pace};
}
// 배우의 몸을 넋으로 바꾼다. 얼굴과 옷감은 남기고, 빛바램과 가장자리의 숨만 얹는다.
export function soulify(entry){
  if(entry.soul)return entry.soul;const u={soK:{value:1},soWarm:{value:0},soTime:{value:0},soFoot:{value:0},soTop:{value:1.6},soFade:{value:1}},seen=new Map();
  entry.root.traverse(o=>{if(!o.isMesh)return;const list=[o.material].flat().map(m=>{if(!m.isMeshStandardMaterial)return m;if(seen.has(m))return seen.get(m);const c=m.clone();c.userData={...m.userData};const inner=m.onBeforeCompile,key=m.customProgramCacheKey();
    c.customProgramCacheKey=()=>key+'|soul';c.onBeforeCompile=function(sh,r){inner?.call(this,sh,r);Object.assign(sh.uniforms,u);
      sh.vertexShader='varying vec3 soAt;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nsoAt=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader=`varying vec3 soAt;uniform float soK,soWarm,soTime,soFoot,soTop,soFade;
        float soH(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*45758.5453);}
        float soN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(soH(i),soH(i+vec3(1,0,0)),f.x),mix(soH(i+vec3(0,1,0)),soH(i+vec3(1,1,0)),f.x),f.y),mix(mix(soH(i+vec3(0,0,1)),soH(i+vec3(1,0,1)),f.x),mix(soH(i+vec3(0,1,1)),soH(i+vec3(1,1,1)),f.x),f.y),f.z);}
        `+sh.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        float soY=(soAt.y-soFoot)/soTop,soA=soN(soAt*vec3(5.,3.5,5.)-vec3(0.,soTime*.55,0.)),soB=soN(soAt*13.-vec3(0.,soTime*1.1,0.));
        if((smoothstep(.02,.40,soY+(soA-.5)*.30)*soFade)+(soB-.5)*.45<.30)discard;
        {float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(l),diffuseColor.rgb,.42)*mix(vec3(.78,.90,1.04),vec3(1.1,.95,.74),soWarm)*.86,soK);}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        {float f=1.-abs(dot(normalize(normal),normalize(vViewPosition)));vec3 tone=mix(vec3(.42,.66,.80),vec3(1.,.60,.20),soWarm);totalEmissiveRadiance+=tone*soK*(pow(f,3.)*(.16+.9*soWarm)+(1.-smoothstep(.02,.45,soY))*.05+soWarm*.12*(.4+soA));}`);};
    c.needsUpdate=true;seen.set(m,c);return c;});o.material=Array.isArray(o.material)?list:list[0];});
  return entry.soul={set({k=1,warm=0,time=0,top=1.6,fade=1}={}){u.soK.value=k;u.soWarm.value=warm;u.soTime.value=time;u.soFoot.value=entry.root.position.y;u.soTop.value=top;u.soFade.value=fade;}};
}
