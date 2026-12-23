import {THREE} from '../../../characters/world-api.mjs';
import {seeded} from '../ground.mjs';

// Thin things that lie on the soil itself: litter, chips, marks.
const n=new THREE.Vector3();
function made(p,normal,uv,c,index,size=3){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,size));g.setIndex(index);return g;
}
// Patches draped over the ground in map space. Each: x, y, size, spin and,
// if it differs, its own picture cell [u0,v0,u1,v1].
export function layOn(ground,spots,cell,cuts=3,lift=.022){
  const p=[],uv=[],nor=[],c=[],index=[];
  for(const s of spots){
    const [u0,v0,u1,v1]=s.cell??cell,base=p.length/3,a=Math.cos(s.spin),b=Math.sin(s.spin);
    for(let j=0;j<=cuts;j++)for(let i=0;i<=cuts;i++){
      const u=(i/cuts-.5)*s.size,w=(j/cuts-.5)*s.size*(s.stretch??1),x=s.x+u*a-w*b,y=s.y+u*b+w*a;
      ground.normalAt(x,y,n);p.push(x,ground.height(x,y)+lift,y);nor.push(n.x,n.y,n.z);
      uv.push(u0+(u1-u0)*i/cuts,v0+(v1-v0)*j/cuts);if(s.rgb)c.push(...s.rgb);else c.push(s.tone??1,0,s.hue??.5);
    }
    for(let j=0;j<cuts;j++)for(let i=0;i<cuts;i++){const q=base+j*(cuts+1)+i;index.push(q,q+cuts+1,q+cuts+2,q,q+cuts+2,q+1);}
  }
  return made(p,nor,uv,c,index);
}

// Furrows torn by a rim or a hoof: dark wet bed, soil thrown up at both lips.
// Drawn over the finished ground; the depth and shade it had stay as they are.
let grit=null;
function gritMap(){
  if(grit)return grit;
  const w=64,h=128,d=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let v=0,k=1;for(const f of [4,9,21]){const sx=x/w*f,sy=y/h*f*.7,i=Math.floor(sx),j=Math.floor(sy),a=sx-i,b=sy-j,at=(p,q)=>seeded(((p%f)+f)%f,((q%Math.ceil(f*.7))+Math.ceil(f*.7))%Math.ceil(f*.7),f);v+=k*((at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b);k*=.6;}
    d.fill(Math.round(v/1.96*255),(y*w+x)*4,(y*w+x)*4+3);d[(y*w+x)*4+3]=255;
  }
  grit=new THREE.DataTexture(d,w,h);grit.wrapS=grit.wrapT=THREE.RepeatWrapping;grit.magFilter=THREE.LinearFilter;grit.minFilter=THREE.LinearMipmapLinearFilter;grit.generateMipmaps=true;grit.needsUpdate=true;return grit;
}
const profile=[[-1.45,.0,.0,0],[-.95,.030,1.25,.75],[-.55,.012,.55,.95],[0,.006,.34,1],[.55,.012,.55,.95],[.95,.030,1.25,.75],[1.45,.0,.0,0]];
export function furrows(ground,tracks){
  const p=[],uv=[],nor=[],c=[],index=[],side=new THREE.Vector3();
  for(const [k,{points,width,strength=1}] of tracks.entries()){
    const path=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x,0,y))),L=path.getLength(),count=Math.max(4,Math.ceil(L/.16)),m=profile.length;
    for(let i=0;i<=count;i++){
      const t=i/count,q=path.getPointAt(t),d=path.getTangentAt(t),base=p.length/3,w=width*(.75+.5*seeded(i>>1,k,91)),ends=Math.min(1,t*L/.7,(1-t)*L/.9)*strength*(.62+.38*seeded(i>>2,k,92));side.set(-d.z,0,d.x);
      for(const [j,[u,h,tone,a]] of profile.entries()){
        const x=q.x+side.x*u*w,y=q.z+side.z*u*w,lean=(profile[Math.max(0,j-1)][1]-profile[Math.min(m-1,j+1)][1])*14;
        ground.normalAt(x,y,n);p.push(x,ground.height(x,y)+.014+h*ends,y);const l=new THREE.Vector3(n.x+side.x*lean,n.y,n.z+side.z*lean).normalize();nor.push(l.x,l.y,l.z);
        uv.push(u*.5,t*L*.9);c.push(.118*tone,.088*tone,.062*tone,a*ends);
      }
      if(i)for(let j=0;j<m-1;j++){const a=base-m+j,b=base+j;index.push(a,b,b+1,a,b+1,a+1);}
    }
  }
  return made(p,nor,uv,c,index,4);
}
export function furrowMaterial(){
  const m=new THREE.MeshStandardMaterial({name:'HR_furrow',vertexColors:true,alphaMap:gritMap(),roughness:.95,metalness:0,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
  m.customProgramCacheKey=()=>'rebirth-furrow';
  m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>','{float g=texture2D(alphaMap,vAlphaMapUv).g;diffuseColor.rgb*=.55+g*.95;diffuseColor.a*=smoothstep(.16,.52,g*.75+diffuseColor.a*.42-.06);}');};
  return m;
}
