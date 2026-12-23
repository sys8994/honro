// Small workshop shared by the kit builder (tools/rebirth/map-m1/hero) and by
// what the game shapes at load to fit the real ground: seeded noise, parts by
// material, bars swept along a path. Plain arrays, metres, Y up.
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
