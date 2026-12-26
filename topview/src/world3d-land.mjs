import {THREE} from '../characters/world-api.mjs';

const step=.4,none=-9999;

// The top of the earth over the whole map, as one small height picture. The
// tactical view asks it, pixel by pixel, whether open space lies behind a slope.
// `accept` picks the collision kinds that are earth (not rock bodies or props).
export function createLand(packet,accept){
  const surfaces=(packet?.collision?.surfaces??[]).filter(s=>accept(s)&&s.points?.length);
  if(!surfaces.length)return null;
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const {points:p} of surfaces)for(let i=0;i<p.length;i+=3){
    if(p[i]<x0)x0=p[i];if(p[i]>x1)x1=p[i];if(p[i+1]<y0)y0=p[i+1];if(p[i+1]>y1)y1=p[i+1];
  }
  const nx=Math.round((x1-x0)/step)+1,ny=Math.round((y1-y0)/step)+1,top=new Float32Array(nx*ny).fill(none);
  for(const {points:p} of surfaces)for(let i=0;i<p.length;i+=9){
    const ax=(p[i]-x0)/step,ay=(p[i+1]-y0)/step,az=p[i+2],bx=(p[i+3]-x0)/step,by=(p[i+4]-y0)/step,bz=p[i+5],cx=(p[i+6]-x0)/step,cy=(p[i+7]-y0)/step,cz=p[i+8];
    const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(Math.abs(area)<1e-9)continue;
    const i0=Math.ceil(Math.min(ax,bx,cx)-1e-4),i1=Math.floor(Math.max(ax,bx,cx)+1e-4),j0=Math.ceil(Math.min(ay,by,cy)-1e-4),j1=Math.floor(Math.max(ay,by,cy)+1e-4);
    for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){
      const u=((k-ax)*(cy-ay)-(cx-ax)*(j-ay))/area,v=((bx-ax)*(j-ay)-(k-ax)*(by-ay))/area;
      if(u<-1e-3||v<-1e-3||u+v>1.001)continue;
      const at=j*nx+k,z=az+(bz-az)*u+(cz-az)*v;
      if(z>top[at])top[at]=z;
    }
  }
  const half=Uint16Array.from(top,THREE.DataUtils.toHalfFloat),texture=new THREE.DataTexture(half,nx,ny,THREE.RedFormat,THREE.HalfFloatType);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
  const height=(x,y)=>{
    const u=Math.min(nx-1.001,Math.max(0,(x-x0)/step)),v=Math.min(ny-1.001,Math.max(0,(y-y0)/step)),i=Math.floor(u),j=Math.floor(v),k=j*nx+i,fu=u-i,fv=v-j;
    return (top[k]*(1-fu)+top[k+1]*fu)*(1-fv)+(top[k+nx]*(1-fu)+top[k+nx+1]*fu)*fv;
  };
  // uv = (xy + offset) * scale
  return {texture,height,frame:new THREE.Vector4(step/2-x0,step/2-y0,1/(nx*step),1/(ny*step))};
}
