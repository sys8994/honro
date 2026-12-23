// Shared shop of the pass kit: seeded noise, parts with baked occlusion, GLB out.
// Metres, Y up, foot at the origin. Material names (HR_*) carry no pictures:
// the game binds them to the R2 sets it already holds (rebirth/m1/hero-kit.mjs).
import {writeFileSync} from 'node:fs';
import {add,clamp,frame,lerp} from '../../../../topview/src/rebirth/m1/hero-mesh.mjs';
export * from '../../../../topview/src/rebirth/m1/hero-mesh.mjs';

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
