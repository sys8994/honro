import {THREE} from '../../../characters/world-api.mjs';
import {waterNoiseGlsl} from '../../world3d-water-noise.mjs';
import {wind} from '../foliage.mjs';
import {seeded} from '../ground.mjs';
import {overWater} from '../water.mjs';

// The falls of the later chapters. The map gives each one as a cloth measured in
// metres: how far across the lip, how far fallen. On it hang a thin film that
// keeps to the stone, the body thrown a little clear of it, and off a high lip a
// veil that the drop pulls apart. Where a cave lies behind the water, `part`
// draws the fall aside like a curtain: 0 closed, 1 open.
const {clamp,smoothstep}=THREE.MathUtils;
function cloth(rows){
  const faces=[];let across=0,drop=0;
  for(const {curtain:c,uv} of rows)for(let i=0;i<c.length/9;i++){
    const face=[0,1,2].map(k=>{const p=(i*3+k)*3,q=(i*3+k)*2;return [uv[q],uv[q+1],c[p],c[p+1],c[p+2]];});
    faces.push(face);for(const [u,v] of face){across=Math.max(across,u);drop=Math.max(drop,v);}
  }
  const inside=(u,v)=>{
    let best=null,least=-Infinity;
    for(const [a,b,c] of faces){
      const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-9)continue;
      const i=((b[1]-c[1])*(u-c[0])+(c[0]-b[0])*(v-c[1]))/d,j=((c[1]-a[1])*(u-c[0])+(a[0]-c[0])*(v-c[1]))/d,k=1-i-j,near=Math.min(i,j,k);
      if(near>least){least=near;best=[2,3,4].map(n=>a[n]*i+b[n]*j+c[n]*k);if(near>-1e-6)break;}
    }
    return best;
  };
  const along=u=>{const a=inside(clamp(u-.7,0,across),drop*.5),b=inside(clamp(u+.7,0,across),drop*.5),l=Math.hypot(b[0]-a[0],b[2]-a[2])||1;return [(b[0]-a[0])/l,(b[2]-a[2])/l];};
  // Past its ends the cloth goes on straight.
  const at=(u,v)=>{const on=clamp(u,0,across),p=inside(on,clamp(v,0,drop)),t=along(on);return [p[0]+t[0]*(u-on),p[1],p[2]+t[1]*(u-on)];};
  let x=0,y=0;for(const row of rows)for(const {flow,width} of row.impacts??[]){x+=flow[0]*width;y+=flow[1]*width;}
  const middle=along(across/2),side=Math.sign(-middle[1]*x+middle[0]*y)||1;
  const out=u=>{const t=along(clamp(u,0,across));return [-t[1]*side,t[0]*side];};
  return {across,drop,at,out};
}

export function createFalls(rows,look){
  const group=new THREE.Group(),owned=[],streams=new Map();group.name='REBIRTH falls';
  for(const row of rows??[])if(row.auto&&row.curtain?.length){const id=row.stream??row.id;streams.has(id)?streams.get(id).push(row):streams.set(id,[row]);}
  if(!streams.size)return null;
  const ids=new Set([...streams.values()].flat()),part={value:0},gap={value:new THREE.Vector4()},sunlit={value:new THREE.Color(0,0,0)},toSun={value:new THREE.Vector3(0,1,0)};
  const at=[],sheet=[],body=[],out=[],index=[],cards=[],feet=[];
  let n=0;
  for(const own of streams.values()){
    const c=cloth(own),tall=smoothstep(c.drop,8,30),steps=Math.round(clamp(c.drop*2.4,14,58)),seed=n++*.37+.13,window=own.find(r=>r.ritualWindow);
    if(window){const u=window.uv.filter((_,i)=>i%2===0),v=window.uv.filter((_,i)=>i%2);gap.value.set(Math.min(...u),Math.max(...u),Math.min(...v),Math.max(...v));}
    for(const [layer,{wide,stand}] of [{wide:.35,stand:.05},{wide:.12,stand:.16+.030*c.drop},{wide:.55,stand:.34+.040*c.drop}].entries()){
      if(layer===2&&c.drop<9)continue;
      const first=at.length/3,cols=Math.round(clamp((c.across+wide*2)*2.4,8,22));
      for(let r=0;r<=steps;r++){
        const s=c.drop*Math.pow(r/steps,1.15),down=s/c.drop,room=wide*(.25+.75*down)*(1+tall);
        for(let k=0;k<=cols;k++){
          const e=k/cols,u=-room+(c.across+room*2)*e,[x,h,y]=c.at(u,s),[nx,ny]=c.out(u);
          // Thrown clear at the lip, then straight down; fuller in the middle.
          const push=.05+stand*smoothstep(s,0,Math.min(5,c.drop*.6))*(1-.45*(e*2-1)**2);
          at.push(x+nx*push,h,y+ny*push);sheet.push(u,s,layer,seed);body.push(c.drop,c.across,room,window?1:0);out.push(nx,0,ny);
        }
        if(r)for(let k=0;k<cols;k++){const a=first+(r-1)*(cols+1)+k,b=a+cols+1;index.push(a,b,a+1,a+1,b,b+1);}
      }
    }
    // Where it lands.
    const foot=c.at(c.across/2,c.drop)[1]+.12,reach=clamp(c.drop*.16,.7,3.2);
    const put=(u,ahead,rise,size,kind,turn)=>{const [x,,y]=c.at(u,c.drop),[nx,ny]=c.out(u);cards.push(x+nx*ahead,foot+rise,y+ny*ahead,size,kind,turn,nx,ny,foot,reach);};
    feet.push({x:c.at(c.across/2,c.drop)[0],y:c.at(c.across/2,c.drop)[2],z:foot,reach});
    for(let i=0,m=Math.round(c.across*(4+c.drop*.35));i<m;i++)put(c.across*seeded(i,1,411+n),.1+.9*seeded(i,2,411+n),.02,(.22+.42*seeded(i,3,411+n))*(.7+reach*.35),0,seeded(i,4,411+n));
    for(let i=0,m=Math.round(4+c.across*.8);i<m;i++)put(c.across*(1.3*seeded(i,5,411+n)-.15),(.3+1.5*seeded(i,6,411+n))*reach*.6,(.25+.55*seeded(i,7,411+n))*reach*.62,(1.1+.9*seeded(i,8,411+n))*reach,1,seeded(i,9,411+n));
  }
  const g=new THREE.BufferGeometry();owned.push(g);
  for(const [name,data,size] of [['position',at,3],['normal',out,3],['sheet',sheet,4],['body',body,4]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
  g.setIndex(index);
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,metalness:0,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,...overWater,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  owned.push(m);m.name='REBIRTH falls';m.customProgramCacheKey=()=>'rebirth-falls-act1';
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind,{rbPart:part,rbGap:gap});
    shader.vertexShader='attribute vec4 sheet,body;varying vec4 vSheet,vBody;varying vec3 vOut;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSheet=sheet;vBody=body;vOut=normal;');
    shader.fragmentShader=`uniform vec4 rbWind,rbGap;uniform float rbPart;varying vec4 vSheet,vBody;varying vec3 vOut;
      ${waterNoiseGlsl}
      // Seconds since the lip. Broken water soon stops gaining speed.
      float fallAge(float s){return (sqrt(2.6+19.62*min(s,7.))-1.61)/9.81+max(0.,s-7.)/11.7;}\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float layer=vSheet.z,front=step(.5,layer),veil=step(1.5,layer),s=vSheet.y,down=clamp(s/vBody.x,0.,1.),room=vBody.z,wide=vBody.y+room*2.,on=vSheet.x+room;
        // The rock behind it is not even: it lets the water spread here and pinches it there.
        float ragged=(waterNoise(vec2(s*.42+vSheet.w*19.,2.3))-.32)*(.55+.9*down)+(waterNoise(vec2(s*1.6,vSheet.w*31.))-.5)*.35;
        float ragged2=(waterNoise(vec2(s*.38+vSheet.w*47.,8.1))-.32)*(.55+.9*down)+(waterNoise(vec2(s*1.7,vSheet.w*13.+5.))-.5)*.35;
        // The bent stream: all of the water passes on one side of the cave.
        float bend=vBody.w*rbPart*smoothstep(rbGap.z-1.5,rbGap.z+.5,s)*(1.-smoothstep(rbGap.w-.5,rbGap.w+2.6,s));
        float keep=mix(wide,rbGap.x+room-.15,bend),pressed=wide/keep,off=keep-on;on*=pressed;
        float age=fallAge(s)-rbWind.z,x=on+vSheet.w*53.+layer*13.7,grain=fwidth(x);
        x+=(waterNoise(vec2(x*.8,age*.9))-.5)*.5*down;
        // What leaves the lip together falls together, sharp below and drawn out above.
        float lump=max(waterNoise(vec2(x*1.25,age*2.1)),max(waterNoise(vec2(x*1.25,age*2.1+.34))*.87,waterNoise(vec2(x*1.25,age*2.1+.75))*.70));
        float strand=mix(waterNoise(vec2(x*4.7+lump,age*3.3)),.5,smoothstep(.12,.32,grain));
        float thread=mix(waterNoise(vec2(x*15.+strand*.7,age*7.9)),.5,smoothstep(.035,.10,grain));
        float mass=lump*.48+strand*.33+thread*.19;
        float lip=1.-smoothstep(.0,.9,s),foot=smoothstep(vBody.x-2.2,vBody.x,s);
        float open=mix(.33,.45,sqrt(down))-(pressed-1.)*.05-foot*.18-lip*.10+veil*.13;
        float white=smoothstep(open,open+.30,mass);
        float edge=min(on-ragged,off*pressed-ragged2),torn=smoothstep(.0,.16+.30*down,edge-(1.-strand)*.42*(.3+down)-(1.-lump)*.5*down);
        float relief=(strand-.5)*1.2+(thread-.5)*.8+(lump-.5)*.6;
        diffuseColor.rgb=mix(vec3(.050,.082,.084),vec3(.76,.81,.80)*mix(.70,1.12,thread),white*mix(.60,1.,front));
        diffuseColor.a=torn*mix(mix(.40,.72,white),white*mix(.92,.40,veil),front)*smoothstep(0.,mix(.12,.8,front),s);
        diffuseColor.a*=smoothstep(-.02,.10,off)*(1.-smoothstep(-.75,-.25,s-vBody.x+(strand-.5)*.5));`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(vOut+vec3(0.,.42,0.)+vec3(-vOut.z,0.,vOut.x)*relief*1.3),0.)).xyz);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.38,.85,white);')
      .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=.35;reflectedLight.indirectDiffuse*=mix(.70,1.05,white);');
  };
  const water=new THREE.Mesh(g,m);water.name='falls sheets';water.receiveShadow=true;water.renderOrder=4;group.add(water);

  // Spray that leaps and falls back, and mist that drifts off over the water.
  const mg=new THREE.InstancedBufferGeometry();owned.push(mg);
  mg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));mg.setIndex([0,1,2,0,2,3]);
  const spots=new THREE.InstancedInterleavedBuffer(new Float32Array(cards),10);
  mg.setAttribute('spot',new THREE.InterleavedBufferAttribute(spots,4,0));mg.setAttribute('kind',new THREE.InterleavedBufferAttribute(spots,4,4));mg.setAttribute('pool',new THREE.InterleavedBufferAttribute(spots,2,8));mg.instanceCount=cards.length/10;
  const mist=new THREE.ShaderMaterial({name:'REBIRTH falls mist',transparent:true,depthWrite:false,...overWater,uniforms:{...wind,air:look.fog.fogColor,sunlit,toSun},
    vertexShader:`uniform vec4 rbWind;attribute vec4 spot,kind;attribute vec2 pool;varying vec3 vMist,vRay;varying vec2 vCard;varying float vOver;
      void main(){
        float t=rbWind.z,seed=kind.y,age=fract(seed+t*mix(.62+seed*.45,.040,kind.x));
        vec3 at=spot.xyz,out3=vec3(kind.z,0.,kind.w),side=vec3(-kind.w,0.,kind.z);float size=spot.w,fade;
        if(kind.x<.5){
          at+=out3*age*(.25+seed*.9)*pool.y+side*(fract(seed*7.3)-.5)*age*pool.y;
          at.y+=age*(1.-age)*(1.7+2.2*seed)*pool.y;size*=.45+1.3*age;fade=smoothstep(0.,.10,age)*(1.-age)*.62;
        }else{
          at+=out3*(age-.2)*2.6*pool.y+side*(seed-.5)*age*2.*pool.y;at.y+=age*.55*pool.y;size*=.75+.6*age;fade=sin(age*3.1416)*.30;
        }
        vec4 v=viewMatrix*vec4(at,1.);v.xy+=position.xy*size;
        vOver=at.y+(position.x*viewMatrix[1][0]+position.y*viewMatrix[1][1])*size-pool.x;
        vRay=at+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x*size+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y*size-cameraPosition;
        vCard=position.xy;vMist=vec3(fade*smoothstep(.6,2.2,-v.z),kind.xy);gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`uniform vec3 air,sunlit,toSun;uniform vec4 rbWind;varying vec3 vMist,vRay;varying vec2 vCard;varying float vOver;
      ${waterNoiseGlsl}
      void main(){
        float r=dot(vCard,vCard);if(r>1.)discard;
        float puff=waterNoise(vCard*2.3+vMist.z*31.+rbWind.z*vec2(.13,-.21))*.6+waterNoise(vCard*5.1+vMist.z*17.)*.4;
        float much=(1.-r)*(1.-r)*smoothstep(.18,.75,puff)*vMist.x*smoothstep(-.02,.65,vOver);
        vec3 color=air*1.5+.018+sunlit*mix(1.,.55,vMist.y);
        // Sunlit drops send the light back at two and forty degrees: with the sun
        // behind them, whoever stands in the right place has a bow in the spray.
        vec3 ring=(vec3(acos(clamp(-dot(normalize(vRay),toSun),-1.,1.)))-vec3(.7400,.7245,.7070))/.0125;
        color+=exp(-ring*ring)*vec3(1.,.85,1.05)*sunlit*.6;
        gl_FragColor=vec4(color,much);
      }`});
  owned.push(mist);
  const veil=new THREE.Mesh(mg,mist);veil.name='falls mist';veil.renderOrder=7;group.add(veil);
  group.traverse(o=>{o.raycast=()=>{};o.matrixAutoUpdate=false;o.castShadow=false;});
  veil.frustumCulled=false;
  return {
    group,feet,owns:row=>ids.has(row),
    part(v){part.value=clamp(v,0,1);},
    // The sun as the ground has it: colour times strength, and where it stands.
    light(color,strength,direction){sunlit.value.copy(color).multiplyScalar(strength*.10);toSun.value.copy(direction).normalize();},
    dispose(){group.removeFromParent();for(const o of owned)o.dispose();},
  };
}
