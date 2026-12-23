// Shared shop of the pass kit: seeded noise, parts with baked occlusion, GLB out.
// Metres, Y up, foot at the origin. Material names (HR_*) carry no pictures:
// the game binds them to the R2 sets it already holds (rebirth/m1/hero-kit.mjs).
import {writeFileSync} from 'node:fs';

export const TAU=Math.PI*2;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]);
export const unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function rng(seed){let a=seed>>>0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  f.in=(a,b)=>a+(b-a)*f();f.pick=l=>l[Math.min(l.length-1,f()*l.length|0)];f.sign=()=>f()<.5?-1:1;return f;}
const hash=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
export function noise(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=x-i,g=y-j,h=z-k,u=f*f*(3-2*f),v=g*g*(3-2*g),w=h*h*(3-2*h);
  const e=(a,b)=>lerp(hash(i,j+a,k+b),hash(i+1,j+a,k+b),u),r=b=>lerp(e(0,b),e(1,b),v);return lerp(r(0),r(1),w);}
export function fbm(x,y,z,o=3){let s=0,a=1,n=0;for(let i=0;i<o;i++){s+=a*noise(x,y,z);n+=a;a*=.5;x=x*2.03+17.1;y=y*2.03-9.7;z=z*2.03+4.3;}return s/n;}
// Rotation carrying +Y onto d, then a roll about it: columns x, y, z.
export function frame(d,roll=0){
  const y=unit(d),ref=Math.abs(y[1])>.95?[1,0,0]:[0,1,0];let x=unit(cross(ref,y)),z=cross(x,y);
  if(roll){const c=Math.cos(roll),s=Math.sin(roll);[x,z]=[add(mul(x,c),z,s),add(mul(z,c),x,-s)];}
  return [x,y,z];
}
export const place=(at,[x,y,z],p)=>[at[0]+x[0]*p[0]+y[0]*p[1]+z[0]*p[2],at[1]+x[1]*p[0]+y[1]*p[1]+z[1]*p[2],at[2]+x[2]*p[0]+y[2]*p[1]+z[2]*p[2]];
export const turn=(p,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [c*p[0]+s*p[2],p[1],c*p[2]-s*p[0]];};

// Triangles sorted by material. Every vertex: position, normal, uv, tint.
export class Model{
  constructor(){this.parts=new Map();}
  part(name){let p=this.parts.get(name);if(!p)this.parts.set(name,p={position:[],normal:[],uv:[],color:[],index:[],extra:{}});return p;}
  vertex(name,p,n,uv,c=[1,1,1]){const m=this.part(name);m.position.push(p[0],p[1],p[2]);m.normal.push(n[0],n[1],n[2]);m.uv.push(uv[0],uv[1]);m.color.push(c[0],c[1],c[2]);return m.position.length/3-1;}
  face(name,...i){const m=this.part(name);for(let k=1;k<i.length-1;k++)m.index.push(i[0],i[k],i[k+1]);}
  get triangles(){let t=0;for(const p of this.parts.values())t+=p.index.length/3;return t;}
  // Appends another model, moved by a point function and a direction function.
  add(other,at=p=>p,direct=n=>n,tint=null){
    for(const [name,s] of other.parts){
      const d=this.part(name),base=d.position.length/3;
      for(let i=0;i<s.position.length;i+=3){
        d.position.push(...at([s.position[i],s.position[i+1],s.position[i+2]]));d.normal.push(...unit(direct([s.normal[i],s.normal[i+1],s.normal[i+2]])));
        d.color.push(s.color[i]*(tint?tint[0]:1),s.color[i+1]*(tint?tint[1]:1),s.color[i+2]*(tint?tint[2]:1));
      }
      d.uv.push(...s.uv);for(const i of s.index)d.index.push(i+base);
    }
    return this;
  }
  stand(other,{at=[0,0,0],yaw=0,pitch=0,roll=0,scale=1,tint=null}={}){
    const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll),k=Array.isArray(scale)?scale:[scale,scale,scale];
    const r=([x,y,z])=>{[x,y]=[cr*x-sr*y,sr*x+cr*y];[y,z]=[cp*y-sp*z,sp*y+cp*z];return [c*x+s*z,y,c*z-s*x];};
    return this.add(other,p=>add(at,r([p[0]*k[0],p[1]*k[1],p[2]*k[2]])),n=>r([n[0]/k[0],n[1]/k[1],n[2]/k[2]]),tint);
  }
  bounds(){const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const p of this.parts.values())for(let i=0;i<p.position.length;i++){a[i%3]=Math.min(a[i%3],p.position[i]);b[i%3]=Math.max(b[i%3],p.position[i]);}return [a,b];}
}

// A bent bar with any cross-section ring: beams, poles, rope, limbs.
// path: [x,y,z][], size(t)->[halfWidth,halfHeight] or radius, ring: unit [x,y][] counter-clockwise.
export const round=n=>Array.from({length:n},(_,i)=>[Math.cos(i*TAU/n),Math.sin(i*TAU/n)]);
export const square=(bevel=.12)=>{const b=1-bevel;return [[1,-b],[1,b],[b,1],[-b,1],[-1,b],[-1,-b],[-b,-1],[b,-1]];};
export function sweep(model,name,path,{size=()=>.05,ring=round(8),up=null,uv=null,tint=()=>[1,1,1],caps=null,wrap=1,metre=1,soft=null,roll=0,jitter=null}={}){
  const n=path.length,m=ring.length,smoothRing=soft??m!==8;let along=0,side=null;const rows=[];
  for(let i=0;i<n;i++){
    const t=i/(n-1),d=unit(sub(path[Math.min(n-1,i+1)],path[Math.max(0,i-1)]));
    if(i)along+=len(sub(path[i],path[i-1]));
    const ref=up??side??(Math.abs(d[1])>.9?[1,0,0]:[0,1,0]);
    let y=unit(sub(ref,mul(d,dot(ref,d)))),x=cross(y,d);if(!up)side=y;
    if(roll){const a=typeof roll==='function'?roll(t):roll,c=Math.cos(a),s=Math.sin(a);[x,y]=[add(mul(x,c),y,s),add(mul(y,c),x,-s)];}
    let s=size(t);if(!Array.isArray(s))s=[s,s];
    rows.push({at:path[i],d,x,y,s,along,t});
  }
  // Corner normals: smooth pipes, or flat faces with small bevels for timber.
  const nor=ring.map(([a,b],i)=>{const [c,d]=ring[(i+1)%m],[e,f]=ring[(i+m-1)%m];return smoothRing?[a,b]:[(d-b)+(b-f),-(c-a)-(a-e)].map(v=>v);});
  const perimeter=[0];for(let j=0;j<m;j++){const a=ring[j],b=ring[(j+1)%m];perimeter.push(perimeter[j]+Math.hypot(a[0]-b[0],a[1]-b[1]));}
  const ids=rows.map(row=>Array.from({length:m+1},(_,j)=>{
    const [a,b]=ring[j%m],k=jitter?jitter(row.t,j%m):1,p=add(add(row.at,row.x,a*row.s[0]*k),row.y,b*row.s[1]*k);
    const [na,nb]=nor[j%m],q=unit(add(mul(row.x,na/row.s[0]*Math.max(...row.s)),row.y,nb/row.s[1]*Math.max(...row.s)));
    const v=uv?uv(perimeter[j]/perimeter[m],row.along,row.t,j):[perimeter[j]/perimeter[m]*wrap,row.along*metre];
    return model.vertex(name,p,q,v,tint(row.t,j%m,p));
  }));
  for(let i=0;i<n-1;i++)for(let j=0;j<m;j++)model.face(name,ids[i][j],ids[i][j+1],ids[i+1][j+1],ids[i+1][j]);
  // caps: {name,cell:[u,v,ru,rv]} disc of an end-grain picture, or 'flat'.
  if(caps)for(const end of [0,n-1]){
    const row=rows[end],q=mul(row.d,end?1:-1),mat=caps.name??name,[u,v,ru,rv]=caps.cell??[.5,.5,.1,.1],c=caps.tint??tint(row.t,0,row.at);
    const loop=ring.map(([a,b],j)=>{const k=jitter?jitter(row.t,j):1;return model.vertex(mat,add(add(row.at,row.x,a*row.s[0]*k),row.y,b*row.s[1]*k),q,[u+a*ru,v+b*rv],c);});
    model.face(mat,...(end?loop:loop.toReversed()));
  }
  return along;
}
export function curve(points,step=.2){
  const out=[],n=points.length,p=i=>points[clamp(i,0,n-1)];
  for(let i=0;i<n-1;i++){
    const a=p(i-1),b=p(i),c=p(i+1),d=p(i+2),k=Math.max(1,Math.ceil(len(sub(c,b))/step));
    for(let j=0;j<k;j++){const t=j/k,u=t*t,v=u*t;out.push(b.map((_,q)=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*u+(3*b[q]-a[q]-3*c[q]+d[q])*v)));}
  }
  out.push([...points[n-1]]);return out;
}

// Uniform-grid ray casting for baked occlusion.
export class Rays{
  constructor(models,cell){
    const t=[];
    for(const m of models)for(const [name,p] of m.parts)if(!/leaf|fringe|needle/.test(name))for(let i=0;i<p.index.length;i++){const k=p.index[i]*3;t.push(p.position[k],p.position[k+1],p.position[k+2]);}
    this.t=Float32Array.from(t);this.count=t.length/9;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
    for(let i=0;i<t.length;i++){lo[i%3]=Math.min(lo[i%3],t[i]);hi[i%3]=Math.max(hi[i%3],t[i]);}
    this.lo=lo.map(v=>v-1e-3);this.hi=hi;this.cell=cell??Math.max(.03,Math.cbrt((hi[0]-lo[0])*(hi[1]-lo[1])*(hi[2]-lo[2])/Math.max(1,this.count))*1.6);
    this.n=[0,1,2].map(a=>Math.max(1,Math.ceil((hi[a]-this.lo[a])/this.cell)));this.grid=new Map();this.mark=new Int32Array(this.count);this.stamp=0;
    for(let i=0;i<this.count;i++){
      const a=[0,1,2].map(k=>Math.floor((Math.min(t[i*9+k],t[i*9+3+k],t[i*9+6+k])-this.lo[k])/this.cell)),b=[0,1,2].map(k=>Math.floor((Math.max(t[i*9+k],t[i*9+3+k],t[i*9+6+k])-this.lo[k])/this.cell));
      for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++)for(let x=a[0];x<=b[0];x++){const k=x+this.n[0]*(y+this.n[1]*z);(this.grid.get(k)??this.grid.set(k,[]).get(k)).push(i);}
    }
  }
  hit(o,d,reach){
    const {cell,lo,n,grid,t}=this;let p=o,start=0;
    const c=[0,1,2].map(k=>Math.floor((p[k]-lo[k])/cell)),step=d.map(v=>v>0?1:-1),next=[0,1,2].map(k=>d[k]?((c[k]+(d[k]>0?1:0))*cell+lo[k]-o[k])/d[k]:Infinity),delta=d.map(v=>v?cell/Math.abs(v):Infinity);
    const s=++this.stamp;let best=reach;
    while(start<best){
      if(c[0]>=0&&c[1]>=0&&c[2]>=0&&c[0]<n[0]&&c[1]<n[1]&&c[2]<n[2]){
        const list=grid.get(c[0]+n[0]*(c[1]+n[1]*c[2]));
        if(list)for(const i of list){
          if(this.mark[i]===s)continue;this.mark[i]=s;const j=i*9;
          const e0=t[j+3]-t[j],e1=t[j+4]-t[j+1],e2=t[j+5]-t[j+2],f0=t[j+6]-t[j],f1=t[j+7]-t[j+1],f2=t[j+8]-t[j+2];
          const h0=d[1]*f2-d[2]*f1,h1=d[2]*f0-d[0]*f2,h2=d[0]*f1-d[1]*f0,a=e0*h0+e1*h1+e2*h2;if(Math.abs(a)<1e-12)continue;
          const s0=o[0]-t[j],s1=o[1]-t[j+1],s2=o[2]-t[j+2],u=(s0*h0+s1*h1+s2*h2)/a;if(u<0||u>1)continue;
          const q0=s1*e2-s2*e1,q1=s2*e0-s0*e2,q2=s0*e1-s1*e0,v=(d[0]*q0+d[1]*q1+d[2]*q2)/a;if(v<0||u+v>1)continue;
          const w=(f0*q0+f1*q1+f2*q2)/a;if(w>1e-4&&w<best)best=w;
        }
      }
      const k=next[0]<next[1]?next[0]<next[2]?0:2:next[1]<next[2]?1:2;start=next[k];next[k]+=delta[k];c[k]+=step[k];
      if(step[k]>0?c[k]>=n[k]:c[k]<0)break;
    }
    return best;
  }
}
const dome=Array.from({length:64},(_,i)=>{const z=Math.sqrt(1-(i+.5)/64),a=i*2.399963,r=Math.sqrt(1-z*z);return [Math.cos(a)*r,Math.sin(a)*r,z];});
// Multiplies vertex colour by sky visibility. `ground`: the soil also shades.
export function bakeAO(model,{rays=28,reach=.6,ground=true,floor=.18,strength=1,against=[],skip=null}={}){
  const world=new Rays([model,...against]);
  for(const [name,p] of model.parts){
    if(skip?.test(name))continue;
    const cache=new Map();
    for(let i=0;i<p.position.length;i+=3){
      const n=[p.normal[i],p.normal[i+1],p.normal[i+2]],key=[p.position[i],p.position[i+1],p.position[i+2],...n].map(v=>Math.round(v*200)).join();
      let v=cache.get(key);
      if(v===undefined){
        const [x,y,z]=frame(n),o=[p.position[i]+n[0]*.012,p.position[i+1]+n[1]*.012,p.position[i+2]+n[2]*.012];let open=0;
        for(let r=0;r<rays;r++){
          const q=dome[(r*64/rays)|0],d=[x[0]*q[0]+z[0]*q[1]+y[0]*q[2],x[1]*q[0]+z[1]*q[1]+y[1]*q[2],x[2]*q[0]+z[2]*q[1]+y[2]*q[2]];
          let w=world.hit(o,d,reach);if(ground&&d[1]<-1e-3&&o[1]>-.02)w=Math.min(w,(o[1]+.02)/-d[1]);
          open+=Math.min(1,w/reach)**.7;
        }
        v=lerp(1,Math.max(floor,open/rays),strength);cache.set(key,v);
      }
      for(let k=0;k<3;k++)p.color[i+k]*=v;
    }
  }
  return model;
}

// Plain GLB; tools/rebirth/pack-glb.mjs compresses it afterwards.
export function writeGLB(file,models){
  const chunks=[],views=[],accessors=[],materials=[],meshes=[],nodes=[];let offset=0;const names=new Map();
  const put=(array,type,component,target,bounds)=>{
    const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength),pad=(4-b.length%4)%4;chunks.push(b,Buffer.alloc(pad));
    views.push({buffer:0,byteOffset:offset,byteLength:b.length,target});offset+=b.length+pad;
    const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type],a={bufferView:views.length-1,componentType:component,count:array.length/width,type};
    if(component===5121)a.normalized=true;
    if(bounds){a.min=Array(width).fill(Infinity);a.max=Array(width).fill(-Infinity);for(let i=0;i<array.length;i++){a.min[i%width]=Math.min(a.min[i%width],array[i]);a.max[i%width]=Math.max(a.max[i%width],array[i]);}}
    accessors.push(a);return accessors.length-1;
  };
  for(const [name,model] of Object.entries(models)){
    const primitives=[];
    for(const [mat,p] of model.parts){
      if(!p.index.length)continue;
      if(!names.has(mat)){names.set(mat,materials.length);// Distinct numbers keep the packer from merging names it takes for twins.
        materials.push({name:mat,pbrMetallicRoughness:{roughnessFactor:1-materials.length/256}});}
      const attributes={POSITION:put(Float32Array.from(p.position),'VEC3',5126,34962,true),NORMAL:put(Float32Array.from(p.normal),'VEC3',5126,34962),
        TEXCOORD_0:put(Float32Array.from(p.uv),'VEC2',5126,34962),COLOR_0:put(Float32Array.from({length:p.color.length},(_,i)=>clamp(p.color[i])),'VEC3',5126,34962)};
      for(const [k,{data,type}] of Object.entries(p.extra))attributes[k]=put(Float32Array.from(data),type,5126,34962);
      primitives.push({attributes,indices:put(Uint32Array.from(p.index),'SCALAR',5125,34963),material:names.get(mat)});
    }
    meshes.push({name,primitives});nodes.push({name,mesh:meshes.length-1});
  }
  const json=Buffer.from(JSON.stringify({asset:{version:'2.0',generator:'tools/rebirth/map-m1/hero'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials,accessors,bufferViews:views,buffers:[{byteLength:offset}]}));
  const pj=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),bin=Buffer.concat(chunks),head=Buffer.alloc(20),mid=Buffer.alloc(8);
  head.write('glTF',0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+pj.length+bin.length,8);head.writeUInt32LE(pj.length,12);head.write('JSON',16);mid.writeUInt32LE(bin.length,0);mid.write('BIN\0',4);
  writeFileSync(file,Buffer.concat([head,pj,mid,bin]));
}
