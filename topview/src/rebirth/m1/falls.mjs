import {THREE} from '../../../characters/world-api.mjs';
import {waterNoiseGlsl} from '../../world3d-water-noise.mjs';
import {wind} from '../foliage.mjs';
import {seeded} from '../ground.mjs';
import {overWater} from '../water.mjs';

// The fall at the head of the gorge. Two sheets come down the real rock face:
// a thin film that hugs the stone and, a hand in front of it, the braided body
// that the ledges tear open. Breath of spray stands over the pool.
const {lerp,smoothstep}=THREE.MathUtils;
export function createFalls(falls,ground,look){
  const group=new THREE.Group(),owned=[];group.name='REBIRTH falls';
  const [lx,ly]=falls.lip,[fx,fy,fz]=falls.foot,length=Math.hypot(fx-lx,fy-ly),dx=(fx-lx)/length,dy=(fy-ly)/length,sx=-dy,sy=dx;
  // Walk the face under the middle of the water and keep its real profile.
  const start=-1.5,end=length+.45,face=[];
  for(let t=start;t<=end+1e-6;t+=.05)face.push([t,ground.height(lx+dx*t,ly+dy*t)]);
  const long=[0];for(let i=1;i<face.length;i++)long.push(long[i-1]+Math.hypot(face[i][0]-face[i-1][0],face[i][1]-face[i-1][1]));
  const total=long.at(-1),rows=46,cols=12,station=s=>{let i=1;while(i<long.length-1&&long[i]<s)i++;const f=(s-long[i-1])/(long[i]-long[i-1]||1);return lerp(face[i-1][0],face[i][0],f);};
  const at=[],sheet=[],out=[],index=[];
  for(const [layer,{wide,stand}] of [{wide:1.0,stand:.05},{wide:.80,stand:.26}].entries()){
    const first=at.length/3;
    for(let r=0;r<=rows;r++){
      const s=total*r/rows,t=station(s),drop=s/total,half=(.78+.62*smoothstep(drop,.0,.85)+.14*Math.sin(drop*9.4))*wide;
      for(let c=0;c<=cols;c++){
        const e=c/cols*2-1,u=e*half+.10*Math.sin(drop*7+1.3)*drop;
        const x=lx+dx*t+sx*u,y=ly+dy*t+sy*u,middle=ground.height(lx+dx*t,ly+dy*t),here=ground.height(x,y);
        // Falling water bridges what the rock does to either side of it.
        const push=stand*smoothstep(drop,.05,.30)*(1-.55*e*e);
        const h=Math.max(lerp(here,middle,.55),here)+.035+push*.35;
        at.push(x+dx*push,Math.max(h,fz-.12),y+dy*push);sheet.push(u,s,e,layer);out.push(dx,.45,dy);
      }
      if(r)for(let c=0;c<cols;c++){const a=first+(r-1)*(cols+1)+c,b=a+cols+1;index.push(a,b,a+1,a+1,b,b+1);}
    }
  }
  const g=new THREE.BufferGeometry();owned.push(g);
  g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(out,3));g.setAttribute('sheet',new THREE.Float32BufferAttribute(sheet,4));g.setIndex(index);
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.55,metalness:0,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,...overWater,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  owned.push(m);m.name='REBIRTH falls';m.customProgramCacheKey=()=>'rebirth-falls';
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind);
    shader.vertexShader='attribute vec4 sheet;varying vec4 vSheet;varying vec3 vFallAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSheet=sheet;vFallAt=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=`uniform vec4 rbWind;varying vec4 vSheet;varying vec3 vFallAt;
      ${waterNoiseGlsl}\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float fallT=rbWind.z,front=vSheet.w,s=vSheet.y,down=clamp(s/${total.toFixed(2)},0.,1.);
        // Constant phase follows what fell together: streaks stretch as they gain speed.
        float travel=sqrt(1.1+s*.62)*2.1-fallT*mix(1.5,2.1,front);
        float wob=waterNoise(vec2(vSheet.x*1.9+front*7.,travel*.8));
        float u=vSheet.x+(wob-.5)*.22*down+front*13.7;
        float braid=waterNoise(vec2(u*3.1,travel*.62)),strand=waterNoise(vec2(u*10.5+braid,travel*1.5)),thread=waterNoise(vec2(u*31.,travel*3.4+strand));
        float body=braid*.46+strand*.34+thread*.20;
        // Two ledges in the rock beat the water white and wider.
        float ledge=exp(-pow((down-.34)*13.,2.))+exp(-pow((down-.71)*11.,2.))*.8;
        float lip=1.-smoothstep(.0,.10,down),foot=smoothstep(.80,1.,down);
        float open=mix(.34,.47,down)-ledge*.14-foot*.20+(1.-front)*.02;
        float white=smoothstep(open,open+.25,body);
        float torn=1.-smoothstep(.52,1.,abs(vSheet.z)+(strand-.5)*.55+(braid-.5)*.5);
        float relief=(strand-.5)*1.1+(thread-.5)*.9;
        diffuseColor.rgb=mix(vec3(.030,.040,.044),vec3(.46,.50,.51)*mix(.62,1.18,thread),white*mix(.55,1.,front));
        diffuseColor.a=torn*mix(mix(.34,.62,white),white*.90,front)*smoothstep(0.,.055,down);
        diffuseColor.a=max(diffuseColor.a,torn*foot*.55*smoothstep(.35,.7,body));`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(vec3('+dx.toFixed(3)+',.62,'+dy.toFixed(3)+')+vec3('+sx.toFixed(3)+',0.,'+sy.toFixed(3)+')*relief*1.5),0.)).xyz);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.42,.80,white);')
      .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=.35;reflectedLight.indirectDiffuse*=mix(.70,1.,white);');
  };
  const water=new THREE.Mesh(g,m);water.name='falls sheets';water.receiveShadow=true;water.renderOrder=4;group.add(water);

  // Spray and hanging mist: one batch of soft cards in the colour of the air.
  const cards=[],put=(x,h,y,size,kind,seed)=>cards.push(x,h,y,size,kind,seed);
  for(let i=0;i<26;i++){const a=seeded(i,1,401),b=seeded(i,2,401);put(fx-dx*.35+sx*(a-.5)*2.7+dx*b*.5,fz+.05,fy-dy*.35+sy*(a-.5)*2.7+dy*b*.5,.16+.30*seeded(i,3,401),0,seeded(i,4,401));}
  for(let i=0;i<6;i++){const a=seeded(i,5,401)-.5;put(fx+sx*a*3.4+dx*(i%3)*.9,fz+.55+.45*(i%3),fy+sy*a*3.4+dy*(i%3)*.9,2.0+1.5*seeded(i,6,401),1,seeded(i,7,401));}
  for(let i=0;i<5;i++){const t=station(total*(i<3?.34:.71));put(lx+dx*(t+.2)+sx*(seeded(i,8,401)-.5)*1.7,ground.height(lx+dx*t,ly+dy*t)+.05,ly+dy*(t+.2)+sy*(seeded(i,8,401)-.5)*1.7,.30,0,seeded(i,9,401));}
  const mg=new THREE.InstancedBufferGeometry();owned.push(mg);
  mg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));mg.setIndex([0,1,2,0,2,3]);
  const rowsOf=new THREE.InstancedInterleavedBuffer(new Float32Array(cards),6);
  mg.setAttribute('spot',new THREE.InterleavedBufferAttribute(rowsOf,4,0));mg.setAttribute('kind',new THREE.InterleavedBufferAttribute(rowsOf,2,4));mg.instanceCount=cards.length/6;
  const mist=new THREE.ShaderMaterial({name:'REBIRTH falls mist',transparent:true,depthWrite:false,...overWater,uniforms:{...wind,air:look.fog.fogColor},
    vertexShader:`uniform vec4 rbWind;attribute vec4 spot;attribute vec2 kind;varying vec3 vMist;varying vec2 vCard;varying float vOver;
      void main(){
        float t=rbWind.z,age=fract(kind.y+t*mix(.75+kind.y*.5,.045,kind.x));
        vec3 at=spot.xyz;float size=spot.w,fade;
        if(kind.x<.5){
          at+=vec3(${dx.toFixed(3)},0.,${dy.toFixed(3)})*age*(.25+kind.y*.75)+vec3(${sx.toFixed(3)},0.,${sy.toFixed(3)})*(kind.y-.5)*age*1.1;
          at.y+=age*(1.-age)*(1.5+2.*kind.y);size*=.45+1.2*age;fade=smoothstep(0.,.12,age)*(1.-age)*.55;
        }else{
          at+=vec3(${dx.toFixed(3)},.12,${dy.toFixed(3)})*(age-.3)*2.6;size*=.8+.5*age;fade=sin(age*3.1416)*.26;
        }
        vec4 v=viewMatrix*vec4(at,1.);v.xy+=position.xy*size;
        // Thin towards the water, so no card is seen to stand in it.
        vOver=at.y+(position.x*viewMatrix[1][0]+position.y*viewMatrix[1][1])*size-${fz.toFixed(2)};
        vCard=position.xy;vMist=vec3(fade,kind);gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`uniform vec3 air;uniform vec4 rbWind;varying vec3 vMist;varying vec2 vCard;varying float vOver;
      ${waterNoiseGlsl}
      void main(){
        float r=dot(vCard,vCard);if(r>1.)discard;
        float puff=waterNoise(vCard*2.3+vMist.z*31.+rbWind.z*vec2(.13,-.21))*.6+waterNoise(vCard*5.1+vMist.z*17.)*.4;
        gl_FragColor=vec4(air*1.9+.018,(1.-r)*(1.-r)*smoothstep(.18,.75,puff)*vMist.x*smoothstep(-.02,.65,vOver));
      }`});
  owned.push(mist);
  const veil=new THREE.Mesh(mg,mist);veil.name='falls mist';veil.renderOrder=7;group.add(veil);
  group.traverse(o=>{o.raycast=()=>{};o.matrixAutoUpdate=false;o.castShadow=false;});
  veil.frustumCulled=false;
  return {group,dispose(){for(const o of owned)o.dispose();}};
}
