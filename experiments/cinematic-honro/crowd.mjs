// 망자의 무리. 게임의 주민과 혼 스무 남짓의 몸과 걸음을 그대로 구워, 한 사람씩 다른 옷빛·키·걸음으로 세운다.
// 몸은 온전히 빛을 받는 형체이고, 발치만 안개로 풀린다.
import {THREE,GLTFLoader,MeshoptDecoder} from '../../topview/characters/world-api.mjs';
import {MeshoptSimplifier} from './vendor/meshopt_simplifier.module.js';

const WALK=32,STAND=12,ROWS=WALK+STAND,LODS=[{tris:3200},{tris:850},{tris:190,sloppy:true}];
const folder=new URL('../../topview/assets/characters3d/',import.meta.url);
export const KINDS=['npc_townswoman','npc_townsman','npc_nosung','npc_okbun','npc_porter','npc_resident11','npc_cave_woman','npc_cave_man','npc_boatman','npc_mansu','village_woman','woodcutter','mourner','npc_child','npc_soldier','npc_cave_elder'];

function pixels(texture,cache){
  if(!texture?.image)return null;let p=cache.get(texture.image);
  if(!p){const c=document.createElement('canvas'),i=texture.image;c.width=Math.min(512,i.width);c.height=Math.min(512,i.height);const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,c.width,c.height);p={w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data};cache.set(texture.image,p);}
  return p;
}
async function bake(kind,loader){
  const gltf=await loader.loadAsync(new URL(kind+'.glb',folder).href),scene=gltf.scene,cache=new Map(),v=new THREE.Vector3(),color=new THREE.Color();
  const parts=[];scene.traverse(o=>{if(o.isMesh&&o.visible)parts.push(o);});
  const mixer=new THREE.AnimationMixer(scene),clip=n=>gltf.animations.find(a=>a.name===n);
  let total=0;for(const m of parts)total+=m.geometry.attributes.position.count;
  const col=new Float32Array(total*3),head=new Float32Array(total),index=[];let from=0;
  for(const m of parts){
    const g=m.geometry,n=g.attributes.position.count,mat=[m.material].flat()[0],map=pixels(mat.map,cache),uv=g.attributes.uv,vc=g.attributes.color,sk=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    const heads=m.skeleton?new Set(m.skeleton.bones.flatMap((b,i)=>{for(let p=b;p;p=p.parent)if(/^head/i.test(p.name))return [i];return [];})):new Set();
    for(let i=0;i<n;i++){
      color.copy(mat.color??color.set(0xffffff));
      if(map&&uv){const x=Math.floor((((uv.getX(i)%1)+1)%1)*(map.w-1)),y=Math.floor((((mat.map.flipY?1-uv.getY(i):uv.getY(i))%1+1)%1)*(map.h-1)),k=(y*map.w+x)*4;color.multiply(new THREE.Color().setRGB(map.d[k]/255,map.d[k+1]/255,map.d[k+2]/255,THREE.SRGBColorSpace));}
      if(vc)color.multiply(new THREE.Color(vc.getX(i),vc.getY(i),vc.getZ(i)));
      col.set([color.r,color.g,color.b],(from+i)*3);
      if(sk)for(let k=0;k<4;k++)if(heads.has(sk.getComponent(i,k)))head[from+i]+=sw.getComponent(i,k);
    }
    const ix=g.index;for(let i=0;i<(ix?ix.count:n);i++)index.push(from+(ix?ix.getX(i):i));from+=n;
  }
  const sample=()=>{scene.updateMatrixWorld(true);const out=new Float32Array(total*3);let k=0;for(const m of parts){m.skeleton?.update();const n=m.geometry.attributes.position.count;for(let i=0;i<n;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);out[k++]=v.x;out[k++]=v.y;out[k++]=v.z;}}return out;};
  const frames=[];
  for(const [name,count] of [['Walk',WALK],['Idle',STAND]]){const c=clip(name)??clip('Idle');mixer.stopAllAction();const a=mixer.clipAction(c);a.reset().play();for(let i=0;i<count;i++){mixer.setTime(0);a.time=i/count*c.duration;mixer.update(0);frames.push(sample());}}
  // 목의 자리: 머리 무게가 절반인 점들의 평균.
  let neck=[0,0,0],nn=0;for(let i=0;i<total;i++)if(head[i]>.3&&head[i]<.7){for(let k=0;k<3;k++)neck[k]+=frames[WALK][i*3+k];nn++;}
  if(nn)neck=neck.map(x=>x/nn);else{let top=0;for(let i=0;i<total;i++)top=Math.max(top,frames[WALK][i*3+1]);neck=[0,top-.27,0];}
  let top=0;for(let i=0;i<total;i++)top=Math.max(top,frames[WALK][i*3+1]);
  // 같은 자리의 꼭짓점을 묶어야 줄일 수 있다.
  const rest=frames[0],weld=new Map(),same=new Uint32Array(total);for(let i=0;i<total;i++){const k=Math.round(rest[i*3]*2e3)+','+Math.round(rest[i*3+1]*2e3)+','+Math.round(rest[i*3+2]*2e3);if(!weld.has(k))weld.set(k,i);same[i]=weld.get(k);}
  const all=new Uint32Array(index.map(i=>same[i])),lods=[];
  for(const lod of LODS){
    const want=Math.min(all.length,lod.tris*3);let [ids]=lod.sloppy?MeshoptSimplifier.simplifySloppy(all,rest,3,null,want,1):MeshoptSimplifier.simplify(all,rest,3,want,1,[]);
    if(!ids.length)[ids]=MeshoptSimplifier.simplify(all,rest,3,want,1,[]);
    const map=new Map(),order=[],ix=new Uint32Array(ids.length);ids.forEach((v0,i)=>{let k=map.get(v0);if(k===undefined){k=order.length;map.set(v0,k);order.push(v0);}ix[i]=k;});
    const n=order.length,W=Math.min(2048,n),per=Math.ceil(n/W),pos=new Float32Array(W*per*ROWS*4),nor=new Float32Array(W*per*ROWS*4),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    for(let f=0;f<ROWS;f++){
      const F=frames[f],N=new Float32Array(n*3),P=i=>i*3;
      for(let i=0;i<ix.length;i+=3){const p=order[ix[i]],q=order[ix[i+1]],r=order[ix[i+2]];a.fromArray(F,P(p));b.fromArray(F,P(q)).sub(a);c.fromArray(F,P(r)).sub(a);b.cross(c);for(let k=0;k<3;k++){const w=ix[i+k]*3;N[w]+=b.x;N[w+1]+=b.y;N[w+2]+=b.z;}}
      for(let i=0;i<n;i++){const at=(f*per*W+i)*4;pos.set([F[order[i]*3],F[order[i]*3+1],F[order[i]*3+2],1],at);a.fromArray(N,i*3).normalize();nor.set([a.x,a.y,a.z,0],at);}
    }
    const tex=d=>{const t=new THREE.DataTexture(d,W,per*ROWS,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t;};
    const base=new Float32Array(n*4);order.forEach((o,i)=>base.set([col[o*3],col[o*3+1],col[o*3+2],head[o]],i*4));
    lods.push({index:ix,base,position:tex(pos),normal:tex(nor),W,per,n});
  }
  return {kind,lods,neck,top};
}

const shared={cwTime:{value:0},cwCold:{value:new THREE.Color(.42,.66,.80)},cwWarm:{value:new THREE.Color(1.,.60,.20)},cwBody:{value:1}};
function skin(lod,neck,top){
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0,side:THREE.FrontSide});m.userData.rbDressed=true;m.name='넋';
  const own={cwPos:{value:lod.position},cwNor:{value:lod.normal},cwSize:{value:new THREE.Vector2(lod.W,lod.per)},cwNeck:{value:new THREE.Vector4(...neck,top)}};
  m.customProgramCacheKey=()=>'honro-cine-soul';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,own);
    s.vertexShader=`attribute vec4 base,at,go,look,hue;uniform sampler2D cwPos,cwNor;uniform vec2 cwSize;uniform vec4 cwNeck;varying vec4 vSoul;varying vec3 vBase,vRest;varying vec2 vHue;varying float vHead;
      vec3 cwRow(sampler2D t,int f){int i=gl_VertexID,w=int(cwSize.x);return texelFetch(t,ivec2(i%w,f*int(cwSize.y)+i/w),0).xyz;}
      vec3 cwPose(sampler2D t,float walk,float stand,float k){float a=fract(walk)*${WALK}.,b=fract(stand)*${STAND}.;int i=int(a),j=int(b);
        vec3 p=mix(cwRow(t,i),cwRow(t,(i+1)%${WALK}),fract(a)),q=mix(cwRow(t,${WALK}+j),cwRow(t,${WALK}+(j+1)%${STAND}),fract(b));return mix(q,p,k);}
      mat3 cwTurn(vec3 r){float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y),e=cos(r.z),f=sin(r.z);return mat3(c,0.,-d,0.,1.,0.,d,0.,c)*mat3(1.,0.,0.,0.,a,b,0.,-b,a)*mat3(e,f,0.,-f,e,0.,0.,0.,1.);}
      `+s.vertexShader.replace('#include <beginnormal_vertex>',`
      vec3 cwN=cwPose(cwNor,go.x,go.y,go.z),cwP=cwPose(cwPos,go.x,go.y,go.z);
      { // 고개
        float h=base.w;mat3 H=cwTurn(vec3(look.y*h,look.x*h,look.z*h*.6));vec3 pv=cwNeck.xyz;cwP=H*(cwP-pv)+pv;cwN=H*cwN;
        // 몸이 앞으로 쏠린다
        float ln=go.w*smoothstep(.1,1.3,cwP.y);float c=cos(ln),d=sin(ln);cwP.yz=vec2(cwP.y*c-cwP.z*d*.0,cwP.z+cwP.y*d);
      }
      vRest=cwP;float cwC=cos(at.w),cwS=sin(at.w);mat3 cwR=mat3(cwC,0.,-cwS,0.,1.,0.,cwS,0.,cwC);
      vec3 objectNormal=cwR*cwN;`).replace('#include <begin_vertex>',`vec3 transformed=cwR*(cwP*look.w)+at.xyz;vBase=base.rgb;vHue=hue.xy;vHead=base.w;vSoul=vec4(cwP.y/cwNeck.w,hue.z,hue.w,at.x*.37+at.z*.71);`);
    s.fragmentShader=`varying vec4 vSoul;varying vec3 vBase,vRest;varying vec2 vHue;varying float vHead;uniform float cwTime,cwBody;uniform vec3 cwCold,cwWarm;
      float cwH(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*45758.5453);}
      float cwNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(cwH(i),cwH(i+vec3(1,0,0)),f.x),mix(cwH(i+vec3(0,1,0)),cwH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cwH(i+vec3(0,0,1)),cwH(i+vec3(1,0,1)),f.x),mix(cwH(i+vec3(0,1,1)),cwH(i+vec3(1,1,1)),f.x),f.y),f.z);}
      `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float cwA=cwNoise(vRest*vec3(5.,3.5,5.)+vec3(vSoul.w,-cwTime*.55,vSoul.w*.3)),cwB=cwNoise(vRest*13.+vec3(0.,-cwTime*1.1,vSoul.w));
      float cwVeil=smoothstep(.02,.40,vSoul.x+(cwA-.5)*.30)*vSoul.y;
      if(cwVeil+(cwB-.5)*.45<.30)discard;
      float cwL=dot(vBase,vec3(.3,.6,.1));vec3 cwCloth=mix(vec3(cwL),vBase,.34);
      // 삼베와 무명: 모두 바랬지만 저마다 다르게 바랬다.
      cwCloth=mix(cwCloth*1.1+.02,vec3(.42,.41,.38)*(.18+1.05*cwL/(cwL+.22)),.42)*(.30+.62*vHue.x);cwCloth=mix(cwCloth,cwCloth*vec3(.72,.86,1.05),.6);
      float cwFold=cwNoise(vec3(vRest.x*17.+vSoul.w*3.,vRest.y*2.6,vRest.z*17.)),cwWeave=cwNoise(vRest*vec3(90.,60.,90.)),cwDirt=cwNoise(vRest*4.+vSoul.w*7.);
      cwCloth*=mix(1.,(.52+.80*cwFold)*(.86+.28*cwWeave)*(.62+.62*cwDirt),1.-vHead*.7);cwCloth*=mix(.45,1.,smoothstep(.03,.40,vSoul.x));
      {float sk=vHead*smoothstep(.02,.10,vBase.r-vBase.b)*smoothstep(.10,.25,cwL);cwCloth=mix(cwCloth,vec3(.40,.44,.46)*(.45+.9*cwL),sk*.8);}
      diffuseColor.rgb=cwCloth*cwBody*(.55+.45*smoothstep(.1,.8,vSoul.x));`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 q=vec3(vRest.x*17.+vSoul.w*3.,vRest.y*2.6,vRest.z*17.);float e=.25,a=cwNoise(q);vec3 g=vec3(cwNoise(q+vec3(e,0,0))-a,0.,cwNoise(q+vec3(0,0,e))-a)/e;normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.75*(1.-vHead));}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 V=normalize(vViewPosition);float f=1.-abs(dot(normalize(normal),V));vec3 tone=mix(cwCold,cwWarm,vHue.y);
       float inner=exp(-pow((vSoul.x-.66)*7.,2.))*.035+.06*(1.-smoothstep(.02,.45,vSoul.x));
       totalEmissiveRadiance+=tone*(pow(f,3.6)*(.07+.9*vHue.y)+inner*(.3+cwA)+vHue.y*vHue.y*1.25*(.25+cwA)*(.35+.65*smoothstep(.15,.9,vSoul.x)))*vSoul.z;}`);
  };
  return m;
}

export async function createCrowd(world,{kinds=KINDS,limits=[260,3600,30000]}={}){
  await MeshoptSimplifier.ready;await MeshoptDecoder.ready;MeshoptSimplifier.useExperimentalFeatures=true;
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const baked=await Promise.all(kinds.map(k=>bake(k,loader)));
  const group=new THREE.Group();group.name='망자의 무리';world.add(group);
  const sets=baked.map(b=>b.lods.map((lod,l)=>{
    const g=new THREE.InstancedBufferGeometry(),max=Math.ceil(limits[l]/kinds.length*2.2),row=()=>new THREE.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(THREE.DynamicDrawUsage);
    g.setIndex(new THREE.BufferAttribute(lod.index,1));g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(lod.n*3),3));g.setAttribute('base',new THREE.BufferAttribute(lod.base,4));
    const at=row(),go=row(),look=row(),hue=row();g.setAttribute('at',at);g.setAttribute('go',go);g.setAttribute('look',look);g.setAttribute('hue',hue);g.instanceCount=0;
    const mesh=new THREE.Mesh(g,skin(lod,b.neck,b.top));mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.castShadow=false;mesh.receiveShadow=l<2;mesh.name='넋 '+b.kind+l;group.add(mesh);
    return {mesh,g,at,go,look,hue,max,n:0};
  }));
  const frustum=new THREE.Frustum(),m=new THREE.Matrix4(),ball=new THREE.Sphere(new THREE.Vector3(),1.6);let eye=new THREE.Vector3(),near=[14,60],scale=1;
  return {group,kinds,shared,count:0,
    begin(camera,height){for(const s of sets.flat())s.n=0;this.count=0;frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));eye=camera.position;scale=height*camera.projectionMatrix.elements[5]/2;near=[scale/75,scale/20];},
    // 한 사람. walk 걸음 위상, stand 숨 위상, k 걷는 정도, lean 쏠림, turn/nod/tilt 고개, body 몸의 짙기, glow 빛, warm 0 차갑다 → 1 금빛
    put(kind,x,y,z,yaw,{walk=0,stand=0,k=1,lean=0,turn=0,nod=0,tilt=0,size=1,shade=.5,warm=0,body=1,glow=1}){
      ball.center.set(x,y+.9,z);if(!frustum.intersectsSphere(ball))return;
      const d=ball.center.distanceTo(eye);let l=d<near[0]?0:d<near[1]?1:2,s=sets[kind%sets.length][l];while(s.n>=s.max&&l<2)s=sets[kind%sets.length][++l];if(s.n>=s.max)return;
      const i=s.n++*4;s.at.array.set([x,y,z,yaw],i);s.go.array.set([walk,stand,k,lean],i);s.look.array.set([turn,nod,tilt,size],i);s.hue.array.set([shade,warm,body,glow],i);this.count++;
    },
    end(time){shared.cwTime.value=time;for(const s of sets.flat()){s.g.instanceCount=s.n;s.mesh.visible=s.n>0;if(s.n)for(const a of [s.at,s.go,s.look,s.hue]){a.clearUpdateRanges();a.addUpdateRange(0,s.n*4);a.needsUpdate=true;}}},
  };
}
