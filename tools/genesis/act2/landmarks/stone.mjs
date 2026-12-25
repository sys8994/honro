// Photo grain of the cave granite (rebirth/terrain/4, CC0, see
// tools/rebirth/ground/SOURCES.md), read at the pitch a baked atlas can hold.
import path from 'node:path';import {fileURLToPath} from 'node:url';
import {linear,sharp} from './bake.mjs';
export const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../..');
const load=async(file,size,colour)=>{
  const {data,info}=await sharp(path.join(repo,file)).resize(size,size,{kernel:'lanczos3'}).removeAlpha().raw().toBuffer({resolveWithObject:true});
  return {size,v:Float32Array.from(data,v=>colour?linear(v):v/255),n:info.channels};
};
export const tile=async(file,size,colour=true)=>{
  const {v,n}=await load(file,size,colour);
  return (u,w,k)=>{ // bilinear, wrapped
    u=(u-Math.floor(u))*size-.5;w=(w-Math.floor(w))*size-.5;const i=Math.floor(u),j=Math.floor(w),f=u-i,g=w-j,a=(i+size)%size,b=(a+1)%size,c=(j+size)%size*size,d=(j+1+size)%size*size;
    return (v[(a+c)*n+k]*(1-f)+v[(b+c)*n+k]*f)*(1-g)+(v[(a+d)*n+k]*(1-f)+v[(b+d)*n+k]*f)*g;
  };
};
export const three=(map,x,y,z,nx,ny,nz,s,k)=>{ // from the side it faces, softly mixed
  let a=nx*nx*nx*nx,b=ny*ny*ny*ny,c=nz*nz*nz*nz;const t=a+b+c;a/=t;b/=t;c/=t;let v=0;
  if(a>.03)v+=a*map(z*s,-y*s,k);if(b>.03)v+=b*map(x*s,z*s,k);if(c>.03)v+=c*map(x*s,-y*s,k);return v;
};
