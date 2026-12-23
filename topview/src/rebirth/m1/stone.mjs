import {THREE} from '../../../characters/world-api.mjs';

// Boulders and slabs that have lain on this slope for centuries. The sculpts
// are round and stand on a tucked-in foot; here frost has split plates off
// them and the hill has crept up their sides. The collision hull keeps its
// straight, wide foot, so the skirt brings what is seen closer to what stops
// an arrow; no face moves inward by more than a hand's width.
const {smoothstep,lerp}=THREE.MathUtils;
const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const middle=new THREE.Vector3(-.08,.42,-.06),wide=1.03,deep=.87;

function spread(p){
  if(p.y>.5)return p;
  const x=(p.x+.08)/wide,z=(p.z+.08)/deep,r=Math.hypot(x,z);
  if(r<.45)return p;
  const k=lerp(Math.max(r,.99),r,smoothstep(p.y,.10,.5))/r;
  p.x=x*k*wide-.08;p.z=z*k*deep-.08;return p;
}
export function chisel(levels,seed){
  const r=random(seed*7919+13),planes=[],p=new THREE.Vector3(),n=new THREE.Vector3();
  const base=levels[0]?.[0]?.geometry.getAttribute('position');
  if(!base)return levels;
  // Joints run in families: a few directions, each split more than once.
  for(let i=0;i<15;i++){
    const turn=(i%5)*1.257+seed*.7+(r()-.5)*.55,rise=i<10?-.05+.55*r():.45+.5*r(),c=Math.sqrt(1-rise*rise);
    n.set(Math.cos(turn)*c,rise,Math.sin(turn)*c);
    let reach=-Infinity;
    for(let k=0;k<base.count;k++)reach=Math.max(reach,spread(p.fromBufferAttribute(base,k)).sub(middle).dot(n));
    planes.push({n:n.clone(),d:reach-(.055+.060*r())});
  }
  return levels.map(parts=>parts.map(part=>{
    const g=part.geometry.clone(),from=g.getAttribute('position'),old=g.getAttribute('normal'),index=g.index,count=from.count;
    const at=new Float32Array(count*3),hit=new Int8Array(count).fill(-1);
    for(let i=0;i<count;i++){
      spread(p.fromBufferAttribute(from,i)).sub(middle);
      for(let pass=0;pass<2;pass++)for(const [k,{n,d}] of planes.entries()){const over=p.dot(n)-d;if(over>0){p.addScaledVector(n,-over);hit[i]=k;}}
      p.add(middle);at.set([p.x,p.y,p.z],i*3);
    }
    // Seams of the picture repeat a corner: share the light over them.
    const key=i=>Math.round(from.getX(i)*500)+','+Math.round(from.getY(i)*500)+','+Math.round(from.getZ(i)*500),sums=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    for(let i=0;i<index.count;i+=3){
      const t=[index.getX(i),index.getX(i+1),index.getX(i+2)];
      a.fromArray(at,t[0]*3);b.fromArray(at,t[1]*3).sub(a);c.fromArray(at,t[2]*3).sub(a);b.cross(c);
      for(const q of t){const k=key(q);(sums.get(k)??sums.set(k,new THREE.Vector3()).get(k)).add(b);}
    }
    const nor=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      n.copy(sums.get(key(i))??p.fromBufferAttribute(old,i)).normalize();
      if(hit[i]>=0)n.lerp(planes[hit[i]].n,.86).normalize();
      nor.set([n.x,n.y,n.z],i*3);
    }
    g.setAttribute('position',new THREE.BufferAttribute(at,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
    g.computeBoundingSphere();g.computeBoundingBox();
    return {...part,geometry:g};
  }));
}

// Earth splashed up the foot, damp above it, moss where water lingers. Read
// against the real ground under each point, so a slope buries the uphill side.
export function seatStone(material,ground){
  if(material.userData.rbSeated)return material;
  material.userData.rbSeated=true;
  const {onBeforeCompile}=material,previous=material.customProgramCacheKey();
  const uniforms={rbFloor:{value:ground.floor},rbFloorArea:ground.uniforms.rbArea};
  material.customProgramCacheKey=()=>previous+'|seated';
  material.onBeforeCompile=function(shader,renderer){
    onBeforeCompile?.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_pars_fragment>','#include <normal_pars_fragment>\nuniform sampler2D rbFloor;uniform vec4 rbFloorArea;')
      .replace('#include <lights_physical_fragment>',`{
        vec2 seat=(vRockAt.xz-rbFloorArea.xy)*rbFloorArea.zw;
        if(min(seat.x,seat.y)>0.&&max(seat.x,seat.y)<1.){
          float high=vRockAt.y-texture2D(rbFloor,seat).r;
          if(high<1.3){
            vec2 q=vRockAt.xz*.83+vRockAt.y*vec2(.61,-.47);
            float rag=texture2D(rockMoss,q).z-.5+(texture2D(rockGrain,q*.31).z-.5)*1.3,up=inverseTransformDirection(normal,viewMatrix).y;
            float soil=1.-smoothstep(.01,.17,high+rag*.20),damp=1.-smoothstep(.05,.55,high+rag*.35);
            float moss=(1.-smoothstep(.10,.95,high+rag*.8))*smoothstep(-.35,.45,up+rag*.7);
            diffuseColor.rgb*=1.-.34*damp;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.070,.068,.024)*(1.+rag*1.4),moss*.82);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.082,.052)*(1.+rag),soil);
            roughnessFactor=mix(roughnessFactor,.96,max(soil,moss));
          }
        }
      }
      #include <lights_physical_fragment>`)
      .replace('#include <dithering_fragment>','gl_FragColor.a=.5;');
  };
  material.needsUpdate=true;
  return material;
}
