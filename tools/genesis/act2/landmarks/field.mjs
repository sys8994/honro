// Distance-field sculpting for the act 2 landmarks: allocation-free primitives,
// a sparse surface-net mesher and a cached narrow band for occlusion rays.
export const sqrt=Math.sqrt,abs=Math.abs,min=Math.min,max=Math.max;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const step=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const smin=(a,b,k)=>{const h=k-abs(a-b);return (a<b?a:b)-(h>0?h*h/(4*k):0);};
export const smax=(a,b,k)=>{const h=k-abs(a-b);return (a>b?a:b)+(h>0?h*h/(4*k):0);};
// Ellipsoid centred at the origin of the given offsets.
export const ell=(x,y,z,a,b,c)=>{
  const p=x/a,q=y/b,r=z/c,k0=sqrt(p*p+q*q+r*r),u=p/a,v=q/b,w=r/c,k1=sqrt(u*u+v*v+w*w);
  return k1<1e-9?-min(a,b,c):k0*(k0-1)/k1;
};
export const ball=(x,y,z,r)=>sqrt(x*x+y*y+z*z)-r;
// Limb between two points with two radii; `at` keeps the last parameter.
export let at=0;
export const limb=(x,y,z,ax,ay,az,ra,bx,by,bz,rb)=>{
  const dx=bx-ax,dy=by-ay,dz=bz-az,px=x-ax,py=y-ay,pz=z-az;
  let t=(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz);t=t<0?0:t>1?1:t;at=t;
  const u=px-dx*t,v=py-dy*t,w=pz-dz*t;return sqrt(u*u+v*v+w*w)-(ra+(rb-ra)*t);
};
export const slab=(x,y,z,a,b,c,r=0)=>{
  const p=abs(x)-a+r,q=abs(y)-b+r,s=abs(z)-c+r,u=max(p,0),v=max(q,0),w=max(s,0);
  return sqrt(u*u+v*v+w*w)+min(max(p,q,s),0)-r;
};
const hash=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
export {hash};
export const noise=(x,y,z)=>{
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=x-i,g=y-j,h=z-k,u=f*f*(3-2*f),v=g*g*(3-2*g),w=h*h*(3-2*h);
  const a=hash(i,j,k),b=hash(i+1,j,k),c=hash(i,j+1,k),d=hash(i+1,j+1,k),e=hash(i,j,k+1),l=hash(i+1,j,k+1),m=hash(i,j+1,k+1),n=hash(i+1,j+1,k+1);
  const p=a+(b-a)*u,q=c+(d-c)*u,r=e+(l-e)*u,s=m+(n-m)*u,o=p+(q-p)*v;return o+(r+(s-r)*v-o)*w;
};
export const fbm=(x,y,z,o=4)=>{let s=0,a=1,n=0;for(let i=0;i<o;i++){s+=a*noise(x,y,z);n+=a;a*=.5;x=x*2.03+17.1;y=y*2.03-9.7;z=z*2.03+4.3;}return s/n;};
// Broken stone: every cell of a jittered lattice is one tilted plane.
// Returns the height; `seam` keeps the distance to the nearest joint.
export let seam=1,plate=0;
export const plates=(x,y,size,tilt,seed=0)=>{
  const u=x/size,v=y/size,i=Math.floor(u),j=Math.floor(v);let d1=9,d2=9,hx=0,hy=0,px=0,py=0;
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
    const cx=i+a,cy=j+b,sx=cx+.15+.7*hash(cx,cy,seed),sy=cy+.15+.7*hash(cx,cy,seed+7),d=(u-sx)*(u-sx)+(v-sy)*(v-sy);
    if(d<d1){d2=d1;d1=d;hx=cx;hy=cy;px=sx;py=sy;}else if(d<d2)d2=d;
  }
  seam=(sqrt(d2)-sqrt(d1))*size*.5;plate=hash(hx,hy,seed+13);
  return (plate-.5)*size*tilt+((u-px)*(hash(hx,hy,seed+17)-.5)+(v-py)*(hash(hx,hy,seed+23)-.5))*size*tilt*2;
};

// Faceted rock: linear interpolation over a skewed lattice gives flat faces
// that meet in creases, without the paving look of cells.
export const facets=(x,y,seed)=>{
  const s=(x+y)*.3660254,i=Math.floor(x+s),j=Math.floor(y+s),t=(i+j)*.21132487,u=x-i+t,v=y-j+t;
  const a=x+s-i,b=y+s-j,low=a>b,p=hash(i,j,seed),q=hash(i+(low?1:0),j+(low?0:1),seed),r=hash(i+1,j+1,seed);
  return low?p+(q-p)*(a-b)+(r-p)*b:p+(q-p)*(b-a)+(r-p)*a;
};

// Surface nets over blocks that the surface can cross. `spacing(x,y,z)` is not
// needed: call once per region with its own pitch and clip boxes.
export function mesh(field,lo,hi,h,{block=8,slack=4}={}){
  const n=[0,1,2].map(a=>Math.ceil((hi[a]-lo[a])/h/block)),size=block+1,diag=h*block*.87*slack,vert=new Map(),position=[],index=[];
  const W=n[0]*block+2,H=n[1]*block+2,id=(i,j,k)=>i+W*(j+H*k),cube=new Float32Array(size**3),marks=[];
  for(let bk=0;bk<n[2];bk++)for(let bj=0;bj<n[1];bj++)for(let bi=0;bi<n[0];bi++){
    if(abs(field(lo[0]+(bi+.5)*block*h,lo[1]+(bj+.5)*block*h,lo[2]+(bk+.5)*block*h))>diag)continue;
    for(let k=0;k<size;k++)for(let j=0;j<size;j++)for(let i=0;i<size;i++)cube[i+size*(j+size*k)]=field(lo[0]+(bi*block+i)*h,lo[1]+(bj*block+j)*h,lo[2]+(bk*block+k)*h);
    for(let k=0;k<block;k++)for(let j=0;j<block;j++)for(let i=0;i<block;i++){
      const o=i+size*(j+size*k);let mask=0,sx=0,sy=0,sz=0,c=0;
      for(let q=0;q<8;q++)if(cube[o+corner[q]]<0)mask|=1<<q;
      if(!mask||mask===255)continue;
      for(const [a,b] of edges){const p=cube[o+corner[a]],r=cube[o+corner[b]];if((p<0)===(r<0))continue;const t=p/(p-r);sx+=(a&1)+((b&1)-(a&1))*t;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;sz+=(a>>2&1)+((b>>2&1)-(a>>2&1))*t;c++;}
      const I=bi*block+i,J=bj*block+j,K=bk*block+k,e=id(I,J,K);
      vert.set(e,position.length/3);position.push(lo[0]+(I+sx/c)*h,lo[1]+(J+sy/c)*h,lo[2]+(K+sz/c)*h);marks.push(e,mask);
    }
  }
  const du=[1,W,W*H];
  for(let m=0;m<marks.length;m+=2){
    const e=marks[m],mask=marks[m+1],solid=mask&1;
    for(let a=0;a<3;a++){
      if(!!solid===!!(mask&(1<<(1<<a))))continue;
      const u=du[(a+1)%3],v=du[(a+2)%3],p=vert.get(e),q=vert.get(e-u),r=vert.get(e-u-v),s=vert.get(e-v);
      if(q===undefined||r===undefined||s===undefined)continue;
      if(solid)index.push(p,q,r,p,r,s);else index.push(p,r,q,p,s,r);
    }
  }
  return {position:Float32Array.from(position),index:Uint32Array.from(index)};
  }
const size9=9,corner=[0,1,size9,size9+1,size9*size9,size9*size9+1,size9*size9+size9,size9*size9+size9+1];
const edges=[];for(let a=0;a<8;a++)for(const b of [1,2,4])if(!(a&b))edges.push([a,a|b]);

// Dense copy of a field, clamped to a band: cheap to march for occlusion.
export class Band{
  constructor(field,lo,hi,h){
    this.lo=lo;this.h=h;this.n=[0,1,2].map(a=>Math.ceil((hi[a]-lo[a])/h)+1);const [X,Y,Z]=this.n;this.v=new Float32Array(X*Y*Z);
    // Coarse to fine: cells far from the surface keep the coarse distance.
    const c=4,far=h*c*1.9;
    for(let k=0;k<Z;k+=c)for(let j=0;j<Y;j+=c)for(let i=0;i<X;i+=c){
      const d=field(lo[0]+(i+1.5)*h,lo[1]+(j+1.5)*h,lo[2]+(k+1.5)*h),deep=abs(d)>far*1.8;
      for(let r=k;r<min(Z,k+c);r++)for(let q=j;q<min(Y,j+c);q++)for(let p=i;p<min(X,i+c);p++)
        this.v[p+X*(q+Y*r)]=deep?d-Math.sign(d)*far*.5:field(lo[0]+p*h,lo[1]+q*h,lo[2]+r*h);
    }
  }
  at(x,y,z){
    const {lo,h,n:[X,Y,Z],v}=this;let u=(x-lo[0])/h,q=(y-lo[1])/h,w=(z-lo[2])/h;
    if(u<0||q<0||w<0||u>=X-1||q>=Y-1||w>=Z-1)return 9;
    const i=u|0,j=q|0,k=w|0;u-=i;q-=j;w-=k;const o=i+X*(j+Y*k),A=X,B=X*Y;
    const a=v[o]+(v[o+1]-v[o])*u,b=v[o+A]+(v[o+A+1]-v[o+A])*u,c=v[o+B]+(v[o+B+1]-v[o+B])*u,d=v[o+A+B]+(v[o+A+B+1]-v[o+A+B])*u;
    const e=a+(b-a)*q;return e+(c+(d-c)*q-e)*w;
  }
  // Share of sky seen from a point, cosine weighted over 'rays' directions.
  open(px,py,pz,nx,ny,nz,rays,reach){
    const s=nz>=0?1:-1,a=-1/(s+nz),b=nx*ny*a,tx=1+s*nx*nx*a,ty=s*b,tz=-s*nx,ux=b,uy=s+ny*ny*a,uz=-ny,h=this.h;let sum=0;
    for(let i=0;i<rays;i++){
      const z=sqrt(1-(i+.5)/rays),r=sqrt(1-z*z),w=i*2.399963,c=Math.cos(w)*r,e=Math.sin(w)*r,dx=tx*c+ux*e+nx*z,dy=ty*c+uy*e+ny*z,dz=tz*c+uz*e+nz*z;
      let t=h*1.6,clear=1;
      while(t<reach){const d=this.at(px+dx*t,py+dy*t,pz+dz*t);if(d<h*.12){clear=t/reach;break;}t+=max(d*.9,h*.7);}
      sum+=clear;
    }
    return sum/rays;
  }
}
