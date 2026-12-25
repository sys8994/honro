// Turns a sculpted field into something a game can hold: a thinned mesh, a
// packed atlas, and pictures of what the thinning lost.
import {createRequire} from 'node:module';
import path from 'node:path';
import {Band,abs,clamp,max,min,sqrt} from './field.mjs';
const need=createRequire(path.resolve(process.env.GLB_DEPS??process.argv[2]??'.','x.js'));
export const sharp=need('sharp');
export const {MeshoptSimplifier,MeshoptEncoder}=need('meshoptimizer');
await MeshoptSimplifier.ready;await MeshoptEncoder.ready;

export function gradient(field,x,y,z,e,out=[0,0,0]){
  const a=field(x+e,y,z)-field(x-e,y,z),b=field(x,y+e,z)-field(x,y-e,z),c=field(x,y,z+e)-field(x,y,z-e),l=sqrt(a*a+b*b+c*c)||1;
  out[0]=a/l;out[1]=b/l;out[2]=c/l;return out;
}
// `regions(x,y,z)` names a part; `budget[name]` is its share of triangles.
export function thin({position,index},regions,budget,{error=.05}={}){
  const lists=new Map(),kept=[];
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,n=regions((position[a]+position[b]+position[c])/3,(position[a+1]+position[b+1]+position[c+1])/3,(position[a+2]+position[b+2]+position[c+2])/3);
    if(!n)continue;let l=lists.get(n);if(!l)lists.set(n,l=[]);l.push(index[i],index[i+1],index[i+2]);
  }
  for(const [n,l] of lists){
    let part=Uint32Array.from(l);const goal=budget[n]*3;
    if(goal<part.length)[part]=MeshoptSimplifier.simplify(part,position,3,goal,error,['LockBorder']);
    console.log('  part',n,l.length/3,'->',part.length/3);for(const i of part)kept.push(i);
  }
  return compact({position,index:Uint32Array.from(kept)});
}
export function compact({position,index}){
  const map=new Int32Array(position.length/3).fill(-1),p=[],out=new Uint32Array(index.length);
  for(let i=0;i<index.length;i++){const v=index[i];if(map[v]<0){map[v]=p.length/3;p.push(position[v*3],position[v*3+1],position[v*3+2]);}out[i]=map[v];}
  return {position:Float32Array.from(p),index:out};
}
// Splits a mesh by the part each triangle belongs to.
export function divide({position,index},which,n=2){
  const lists=Array.from({length:n},()=>[]);
  for(let i=0;i<index.length;i+=3){const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;lists[which((position[a]+position[b]+position[c])/3,(position[a+1]+position[b+1]+position[c+1])/3,(position[a+2]+position[b+2]+position[c+2])/3)].push(index[i],index[i+1],index[i+2]);}
  return lists.map(l=>compact({position,index:Uint32Array.from(l)}));
}
// Every loose chip smaller than `least` triangles goes.
export function chips({position,index},least=60){
  const parent=Int32Array.from({length:position.length/3},(_,i)=>i),find=a=>{while(parent[a]!==a)a=parent[a]=parent[parent[a]];return a;};
  for(let i=0;i<index.length;i+=3){const a=find(index[i]);parent[find(index[i+1])]=a;parent[find(index[i+2])]=a;}
  const n=new Map();for(let i=0;i<index.length;i+=3){const r=find(index[i]);n.set(r,(n.get(r)??0)+1);}
  return {position,index:index.filter((_,i)=>n.get(find(index[i-i%3]))>=least)};
}

const axes=[[0,0,1],[0,1,0],[1,0,0],[-1,0,0],[0,-1,0],[0,0,-1]];
const flat=[[[1,0,0],[0,1,0]],[[1,0,0],[0,0,-1]],[[0,0,-1],[0,1,0]],[[0,0,1],[0,1,0]],[[1,0,0],[0,0,1]],[[-1,0,0],[0,1,0]]];
// Charts are flat projections along the main axes, packed by their real outline.
export function unwrap({position,index},{size=2048,pad=5,weight=()=>1,split=()=>0,front=1.25}={}){
  const count=index.length/3,side=new Uint8Array(count),group=new Int32Array(count),dens=new Float32Array(count),N=new Float32Array(count*3),edge=new Map(),near=Array.from({length:count},()=>[]);
  const P=(t,k)=>{const i=index[t*3+k]*3;return [position[i],position[i+1],position[i+2]];};
  for(let t=0;t<count;t++){
    const [a,b,c]=[P(t,0),P(t,1),P(t,2)],u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
    N.set(n.map(q=>q/l),t*3);const m=a.map((q,i)=>(q+b[i]+c[i])/3);dens[t]=weight(...m);group[t]=split(...m);
    for(let k=0;k<3;k++){const p=index[t*3+k],q=index[t*3+(k+1)%3],e=p<q?p*1e7+q:q*1e7+p,o=edge.get(e);if(o===undefined)edge.set(e,t);else{near[t].push(o);near[o].push(t);}}
  }
  // Parts keep whole outlines: a triangle surrounded by another part joins it.
  for(let pass=0;pass<10;pass++)for(let t=0;t<count;t++){const n=near[t];if(n.length<2)continue;let same=0,other=-1,votes=0;for(const o of n){if(group[o]===group[t])same++;else{votes=n.filter(q=>group[q]===group[o]).length;if(votes>1)other=group[o];}}if(other>=0&&votes>same)group[t]=other;}
  const face=(t,s)=>N[t*3]*axes[s][0]+N[t*3+1]*axes[s][1]+N[t*3+2]*axes[s][2];
  const score=(t,s)=>face(t,s)*(s===0?front:1);
  for(let t=0;t<count;t++){let best=-9;for(let s=0;s<6;s++){const v=score(t,s);if(v>best){best=v;side[t]=s;}}}
  // Neighbours vote, so a chart does not break up on every ripple.
  for(let pass=0;pass<14;pass++){let moved=0;
    for(let t=0;t<count;t++){let best=-9,pick=side[t];for(let s=0;s<6;s++){if(face(t,s)<.22)continue;let v=score(t,s);for(const o of near[t])if(group[o]===group[t]&&side[o]===s)v+=.42;if(v>best){best=v;pick=s;}}if(pick!==side[t]){side[t]=pick;moved++;}}
    if(!moved)break;}
  const chart=new Int32Array(count),charts=[];
  const grow=()=>{chart.fill(-1);charts.length=0;for(let t=0;t<count;t++){if(chart[t]>=0)continue;const id=charts.length,list=[t];chart[t]=id;for(let i=0;i<list.length;i++)for(const o of near[list[i]])if(chart[o]<0&&side[o]===side[t]&&group[o]===group[t]){chart[o]=id;list.push(o);}charts.push(list);}};
  grow();
  // Slivers lean onto the chart beside them, even at a slant.
  for(let pass=0;pass<8;pass++){
    let moved=0;
    for(const list of charts){
      if(list.length>(pass<4?14:40))continue;const votes=new Map();
      for(const t of list)for(const o of near[t])if(chart[o]!==chart[t]&&group[o]===group[t])votes.set(side[o],(votes.get(side[o])??0)+1);
      let pick=-1,best=0;for(const [s,v] of votes){let worst=1;for(const t of list)worst=min(worst,face(t,s));const w=v*(worst>.12?1:worst>.02?.25:0);if(w>best){best=w;pick=s;}}
      if(pick>=0&&pick!==side[list[0]]){for(const t of list)side[t]=pick;moved++;}
    }
    grow();if(!moved)break;
  }
  const rows=charts.map(list=>{
    const s=side[list[0]],k=dens[list[0]],[ux,vx]=flat[s],uv=new Map();let a=1e9,b=1e9,c=-1e9,d=-1e9;
    for(const t of list)for(let q=0;q<3;q++){const i=index[t*3+q];if(uv.has(i))continue;const p=[position[i*3],position[i*3+1],position[i*3+2]],u=k*(p[0]*ux[0]+p[1]*ux[1]+p[2]*ux[2]),v=-k*(p[0]*vx[0]+p[1]*vx[1]+p[2]*vx[2]);uv.set(i,[u,v]);a=min(a,u);b=min(b,v);c=max(c,u);d=max(d,v);}
    for(const p of uv.values()){p[0]-=a;p[1]-=b;}
    return {list,uv,w:c-a,h:d-b};
  }).sort((p,q)=>q.w*q.h-p.w*p.h);
  // Pack on a grid of 8 px cells.
  const cell=8,G=size/cell;
  const place=scale=>{
    const busy=new Uint8Array(G*G),low=new Int32Array(1);
    for(const c of rows){
      const w=Math.ceil((c.w*scale+pad*2)/cell),h=Math.ceil((c.h*scale+pad*2)/cell);if(w>G||h>G)return false;
      const mask=new Uint8Array(w*h);
      for(const t of c.list){
        const q=[0,1,2].map(k=>c.uv.get(index[t*3+k]).map(v=>v*scale+pad)),x0=Math.floor((min(q[0][0],q[1][0],q[2][0])-pad)/cell),x1=Math.floor((max(q[0][0],q[1][0],q[2][0])+pad)/cell),y0=Math.floor((min(q[0][1],q[1][1],q[2][1])-pad)/cell),y1=Math.floor((max(q[0][1],q[1][1],q[2][1])+pad)/cell);
        for(let y=max(0,y0);y<=min(h-1,y1);y++)for(let x=max(0,x0);x<=min(w-1,x1);x++)mask[x+w*y]=1;
      }
      const cells=[];for(let i=0;i<mask.length;i++)if(mask[i])cells.push(i%w,i/w|0);
      let ok=false;
      for(let y=0;y<=G-h&&!ok;y++)for(let x=0;x<=G-w;x++){let free=true;for(let i=0;i<cells.length;i+=2)if(busy[x+cells[i]+G*(y+cells[i+1])]){free=false;break;}if(free){for(let i=0;i<cells.length;i+=2)busy[x+cells[i]+G*(y+cells[i+1])]=1;c.at=[x*cell,y*cell];ok=true;break;}}
      if(!ok)return false;
    }
    return true;
  };
  let area=0;for(const c of rows)area+=c.w*c.h;let scale=sqrt(size*size/area)*1.15;while(!place(scale))scale*=.965;
  const out={position:[],uv:[],index:[],source:[]};
  for(const c of rows){const ids=new Map();for(const t of c.list)for(let k=0;k<3;k++){const i=index[t*3+k];let j=ids.get(i);if(j===undefined){ids.set(i,j=out.source.length);out.source.push(i);out.position.push(position[i*3],position[i*3+1],position[i*3+2]);const [u,v]=c.uv.get(i);out.uv.push((c.at[0]+pad+u*scale)/size,(c.at[1]+pad+v*scale)/size);}out.index.push(j);}}
  let sum=0;for(let t=0;t<count;t++){const [a,b,c]=[P(t,0),P(t,1),P(t,2)],u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);sum+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2*dens[t]**2;}
  console.log('  fill',(sum*scale*scale/size/size).toFixed(2),'atlas',rows.length,'charts',scale.toFixed(1),'px/m',out.source.length,'vertices');
  return {position:Float32Array.from(out.position),uv:Float32Array.from(out.uv),index:Uint32Array.from(out.index),source:out.source,scale};
}

// Paints an atlas. field: the full form with its finest marks; paint(p,n,open,cavity)->[r,g,b,rough] linear.
export function paint({position,uv,normal,index},{size,field,band,reach=6,paint,e=.02,snap=.3,rays=30,low=1024,cavity=.9}){
  const colour=new Float32Array(size*size*3),bump=new Uint8Array(size*size*3).fill(128),full=new Uint8Array(size*size),orm=new Float32Array(size*size*2),g=[0,0,0],ao=new Float32Array(size*size*2);
  for(let i=2;i<bump.length;i+=3)bump[i]=255;
  const each=(todo,stride)=>{
    for(let t=0;t<index.length;t+=3){
      const i=[index[t],index[t+1],index[t+2]],U=i.map(k=>uv[k*2]*size),V=i.map(k=>uv[k*2+1]*size),A=(U[1]-U[0])*(V[2]-V[0])-(U[2]-U[0])*(V[1]-V[0]);if(abs(A)<1e-9)continue;
      const x0=max(0,Math.floor(min(...U)-1.5)),x1=min(size-1,Math.ceil(max(...U)+1.5)),y0=max(0,Math.floor(min(...V)-1.5)),y1=min(size-1,Math.ceil(max(...V)+1.5));
      const P=i.map(k=>[position[k*3],position[k*3+1],position[k*3+2]]),N=i.map(k=>[normal[k*3],normal[k*3+1],normal[k*3+2]]);
      // Surface directions of growing u and v, as the renderer derives them.
      const du1=U[1]-U[0],du2=U[2]-U[0],dv1=V[1]-V[0],dv2=V[2]-V[0],q1=P[1].map((v,k)=>v-P[0][k]),q2=P[2].map((v,k)=>v-P[0][k]);
      const fn=[q1[1]*q2[2]-q1[2]*q2[1],q1[2]*q2[0]-q1[0]*q2[2],q1[0]*q2[1]-q1[1]*q2[0]],fl=Math.hypot(...fn)||1;
      const gu=grad(q1,q2,fn,fl,du1,du2),gv=grad(q1,q2,fn,fl,dv1,dv2);
      for(let y=y0-(y0%stride);y<=y1;y+=stride)for(let x=x0-(x0%stride);x<=x1;x+=stride){
        const px=x+.5*stride,py=y+.5*stride,b=((px-U[0])*(V[2]-V[0])-(U[2]-U[0])*(py-V[0]))/A,c=((U[1]-U[0])*(py-V[0])-(px-U[0])*(V[1]-V[0]))/A,a=1-b-c,edge=-1.45*stride/sqrt(abs(A));
        const inside=a>=-1e-4&&b>=-1e-4&&c>=-1e-4,o=x+size*y;if(!inside&&(a<edge||b<edge||c<edge||full[o]))continue;if(full[o]===2)continue;
        let p=[0,1,2].map(k=>P[0][k]*a+P[1][k]*b+P[2][k]*c),n=[0,1,2].map(k=>N[0][k]*a+N[1][k]*b+N[2][k]*c),l=Math.hypot(...n)||1;n=n.map(v=>v/l);
        full[o]=inside?2:1;todo(o,p,n,gu,gv);
      }
    }
  };
  const step=Math.max(1,size/low);
  each((o,p,n)=>{
    // Occlusion belongs to the form, not to the triangle that happens to cover it.
    for(let k=0;k<2;k++){const d=clamp(field(p[0],p[1],p[2]),-snap,snap)*.85;p=[p[0]-n[0]*d,p[1]-n[1]*d,p[2]-n[2]*d];}
    gradient(field,p[0],p[1],p[2],band.h*.5,g);if(g[0]*n[0]+g[1]*n[1]+g[2]*n[2]>.2)n=[g[0],g[1],g[2]];
    ao[o*2]=band.open(p[0]+n[0]*band.h*.6,p[1]+n[1]*band.h*.6,p[2]+n[2]*band.h*.6,...n,rays,reach);ao[o*2+1]=band.open(p[0]+n[0]*band.h*.3,p[1]+n[1]*band.h*.3,p[2]+n[2]*band.h*.3,...n,12,cavity);},step);
  const known=Uint8Array.from(full);full.fill(0);
  const shade=(o,k)=>{ // nearest baked block, softly averaged
    const x=o%size,y=o/size|0;let s=0,w=0;const fx=x/step-.5,fy=y/step-.5,i=Math.floor(fx),j=Math.floor(fy);
    for(let b=0;b<2;b++)for(let a=0;a<2;a++){const X=(i+a)*step,Y=(j+b)*step;if(X<0||Y<0||X>=size||Y>=size)continue;const q=X+size*Y;if(!known[q])continue;const m=(a?fx-i:1-fx+i)*(b?fy-j:1-fy+j)+1e-3;s+=ao[q*2+k]*m;w+=m;}
    return w?s/w:1;
  };
  each((o,p,n,gu,gv)=>{
    for(let k=0;k<2;k++){const d=clamp(field(p[0],p[1],p[2]),-snap,snap)*.85;p=[p[0]-n[0]*d,p[1]-n[1]*d,p[2]-n[2]*d];}
    gradient(field,p[0],p[1],p[2],e,g);if(g[0]*n[0]+g[1]*n[1]+g[2]*n[2]<.12){const s=.2;g[0]=g[0]*s+n[0];g[1]=g[1]*s+n[1];g[2]=g[2]*s+n[2];const l=Math.hypot(...g);g[0]/=l;g[1]/=l;g[2]/=l;}
    const m=tangent(g,gu,gv,n);bump[o*3]=Math.round(clamp(m[0]*.5+.5)*255);bump[o*3+1]=Math.round(clamp(-m[1]*.5+.5)*255);bump[o*3+2]=Math.round(clamp(m[2]*.5+.5)*255);
    const open=shade(o,0),cav=shade(o,1),c=paint(p,g,open,cav);colour[o*3]=c[0];colour[o*3+1]=c[1];colour[o*3+2]=c[2];orm[o*2]=open;orm[o*2+1]=c[3];
  },1);
  // Bleed every chart outward so mip levels stay clean.
  let ring=[];const done=Uint8Array.from(full,v=>v?1:0);
  for(let pass=0;pass<24;pass++){ring=[];for(let y=0;y<size;y++)for(let x=0;x<size;x++){const o=x+size*y;if(done[o])continue;for(const q of [x?o-1:-1,x<size-1?o+1:-1,y?o-size:-1,y<size-1?o+size:-1])if(q>=0&&done[q]){ring.push(o,q);break;}}
    for(let i=0;i<ring.length;i+=2){const o=ring[i],q=ring[i+1];done[o]=1;for(let k=0;k<3;k++){colour[o*3+k]=colour[q*3+k];bump[o*3+k]=bump[q*3+k];}orm[o*2]=orm[q*2];orm[o*2+1]=orm[q*2+1];}}
  return {colour,bump,orm,size};
}
const grad=(q1,q2,n,l,a,b)=>{ // gradient of a linear function over a triangle
  const c=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],p=c(q2,n),q=c(n,q1),k=1/(l*l);return [0,1,2].map(i=>(p[i]*a+q[i]*b)*k);
};
const tangent=(g,u,v,n)=>{ // the renderer's own frame: T and B square to n, one common scale
  const f=(w)=>{const d=w[0]*n[0]+w[1]*n[1]+w[2]*n[2];return [w[0]-n[0]*d,w[1]-n[1]*d,w[2]-n[2]*d];};
  // three builds T from cross(q1,N)·st: the reciprocal frame, which equals these gradients up to scale.
  let T=f(u),B=f(v);const s=1/sqrt(max(T[0]**2+T[1]**2+T[2]**2,B[0]**2+B[1]**2+B[2]**2)||1);T=T.map(q=>q*s);B=B.map(q=>q*s);
  const tt=T[0]*T[0]+T[1]*T[1]+T[2]*T[2],bb=B[0]*B[0]+B[1]*B[1]+B[2]*B[2],tb=T[0]*B[0]+T[1]*B[1]+T[2]*B[2],gt=g[0]*T[0]+g[1]*T[1]+g[2]*T[2],gb=g[0]*B[0]+g[1]*B[1]+g[2]*B[2],gn=g[0]*n[0]+g[1]*n[1]+g[2]*n[2],D=tt*bb-tb*tb||1e-9;
  const a=(gt*bb-gb*tb)/D,b=(gb*tt-gt*tb)/D,l=Math.hypot(a,b,gn)||1;return [a/l,b/l,gn/l];
};
const srgb=v=>{v=clamp(v);return Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055));};
export const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
export async function pictures({colour,bump,orm,size},{quality=84,bumpQuality=88,ormSize=512,name}){
  const c=Buffer.alloc(size*size*3),m=Buffer.alloc(size*size*3);
  for(let i=0;i<c.length;i++)c[i]=srgb(colour[i]);
  for(let i=0;i<size*size;i++){m[i*3]=Math.round(clamp(orm[i*2])*255);m[i*3+1]=Math.round(clamp(orm[i*2+1])*255);m[i*3+2]=0;}
  const raw={raw:{width:size,height:size,channels:3}};
  return {
    [name+'_color']:await sharp(c,raw).webp({quality,effort:5}).toBuffer(),
    [name+'_normal']:await sharp(Buffer.from(bump),raw).webp({quality:bumpQuality,effort:5}).toBuffer(),
    [name+'_orm']:await sharp(m,raw).resize(ormSize,ormSize).webp({quality:82,effort:5}).toBuffer(),
  };
}
