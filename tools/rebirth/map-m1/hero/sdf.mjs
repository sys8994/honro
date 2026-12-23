// Living wood and rock as one distance field: strands of tapering segments
// melt into each other, then the zero surface is meshed on sparse blocks.
import {clamp,lerp,unit,sub,add,mul,dot,cross,len,fbm,noise,smooth,TAU} from './kit.mjs';

export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
export const smax=(a,b,k)=>-smin(-a,-b,k);

export class Wood{
  // strand: {pts:[x,y,z,r][], k: blend width, tiles: bark repeats round the limb, kind}
  constructor(strands,{relief=()=>0,carve=[]}={}){
    this.relief=relief;this.carve=carve;this.strands=strands;const S=[];
    for(const [id,s] of strands.entries()){
      s.id=id;s.length=[0];s.flow=[0];s.frames=[];let side=null;
      for(let i=0;i<s.pts.length;i++){
        const d=unit(sub(s.pts[Math.min(s.pts.length-1,i+1)],s.pts[Math.max(0,i-1)]));
        side??=Math.abs(d[1])>.9?[1,0,0]:cross([0,1,0],d);
        const x=unit(sub(side,mul(d,dot(side,d))));side=x;s.frames.push([x,cross(d,x),d]);
        if(i){const l=len(sub(s.pts[i],s.pts[i-1])),r=(s.pts[i][3]+s.pts[i-1][3])/2;s.length.push(s.length[i-1]+l);s.flow.push(s.flow[i-1]+l*s.tiles/(TAU*Math.max(r,.02)));
          S.push([...s.pts[i-1],...s.pts[i],id,i-1]);}
      }
    }
    this.S=S;this.n=S.length;this.f=Float64Array.from(S.flatMap(s=>s.slice(0,8)));this.who=Int32Array.from(S.map(s=>s[8]));this.k=strands.map(s=>s.k??.2);
    this.mid=S.map(s=>[(s[0]+s[4])/2,(s[1]+s[5])/2,(s[2]+s[6])/2]);this.half=S.map(s=>Math.hypot(s[0]-s[4],s[1]-s[5],s[2]-s[6])/2);this.fat=S.map(s=>Math.max(s[3],s[7]));
  }
  near(p,reach){const out=[];for(let i=0;i<this.n;i++){const m=this.mid[i],d=Math.hypot(p[0]-m[0],p[1]-m[1],p[2]-m[2])-this.half[i]-this.fat[i];if(d<reach)out.push(i);}return out;}
  segment(i,x,y,z){
    const f=this.f,j=i*8,ax=f[j],ay=f[j+1],az=f[j+2],dx=f[j+4]-ax,dy=f[j+5]-ay,dz=f[j+6]-az;
    let t=((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz||1);t=t<0?0:t>1?1:t;this.t=t;
    return Math.hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t)-(f[j+3]+(f[j+7]-f[j+3])*t);
  }
  // `list` is sorted by strand, because near() walks strands in order.
  distance(x,y,z,list,plain=false){
    let d=1e3,own=1e3,who=-1,near=1e3,r=0;
    for(let q=0;q<list.length;q++){
      const i=list[q],w=this.who[i];
      if(w!==who){if(who>=0)d=smin(d,own,this.k[who]);who=w;own=1e3;}
      const e=this.segment(i,x,y,z);if(e<own)own=e;
      if(e<near){near=e;r=this.f[i*8+3]+(this.f[i*8+7]-this.f[i*8+3])*this.t;}
    }
    if(who>=0)d=smin(d,own,this.k[who]);
    if(!plain&&d<.5)d-=this.relief(x,y,z,r);
    for(const c of this.carve)d=smax(d,-c.at(x,y,z),c.k);
    return d;
  }
  gradient(x,y,z,list,e=.02){
    const g=[this.distance(x+e,y,z,list)-this.distance(x-e,y,z,list),this.distance(x,y+e,z,list)-this.distance(x,y-e,z,list),this.distance(x,y,z+e,list)-this.distance(x,y,z-e,list)];return unit(g);
  }
  // Bark coordinates of a point on one strand: turns round, flow along.
  bark(id,p,list){
    const s=this.strands[id];let best=1e9,at=0,t=0;
    for(const i of list)if(this.who[i]===id){const e=this.segment(i,...p);if(e<best){best=e;at=this.S[i][9];t=this.t;}}
    if(best>=1e9)for(let i=0;i<s.pts.length-1;i++){const k=this.S.findIndex(q=>q[8]===id)+i,e=this.segment(k,...p);if(e<best){best=e;at=i;t=this.t;}}
    const c=[0,1,2].map(k=>lerp(s.pts[at][k],s.pts[at+1][k],t)),f=s.frames[at],g=s.frames[at+1],v=sub(p,c);
    const x=lerp(dot(v,f[0]),dot(v,g[0]),t),y=lerp(dot(v,f[1]),dot(v,g[1]),t);
    // Past either end the bark keeps running, or it would smear into spokes.
    const last=s.pts.length-2,past=at===0&&t===0?dot(v,f[2]):at===last&&t===1?dot(v,g[2]):0;
    // Round a bend several stretches of the limb claim the point: they agree on a mean.
    let sum=0,weight=0;const soft=.16*lerp(s.pts[at][3],s.pts[at+1][3],t)+.004;
    for(let i=Math.max(0,at-5);i<=Math.min(last,at+5);i++){
      const a=s.pts[i],b=s.pts[i+1],e=sub(b,a),l=dot(e,e)||1,r=dot(sub(p,a),e)/l,q=clamp(r),c=[a[0]+e[0]*q,a[1]+e[1]*q,a[2]+e[2]*q],w=Math.exp(-(Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])-lerp(a[3],b[3],q)-best)/soft);
      sum+=w*(s.flow[i]+clamp(r,i?-3:-60,i<last?4:60)*(s.flow[i+1]-s.flow[i]));weight+=w;
    }
    return {d:best+Math.abs(past)*.6,turn:Math.atan2(y,x)/TAU*s.tiles,flow:sum/weight,along:lerp(s.length[at],s.length[at+1],t),tiles:s.tiles};
  }
}

// Surface nets over sparse blocks.
export function meshField(distance,near,[lo,hi],h,block=8){
  const n=[0,1,2].map(a=>Math.ceil((hi[a]-lo[a])/h/block)),size=block+1,verts=new Map(),position=[],index=[],diag=h*block*.87;
  const blocks=[];
  for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++){
    const c=[lo[0]+(i+.5)*block*h,lo[1]+(j+.5)*block*h,lo[2]+(k+.5)*block*h],list=near(c,diag+.75);
    if(!list.length)continue;const d=distance(...c,list);if(Math.abs(d)>diag+.14)continue;
    blocks.push([i,j,k,list]);
  }
  const values=new Map(),key=(i,j,k)=>i+j*4096+k*16777216;
  const field=new Float32Array(size*size*size);
  const W=n[0]*block+2,H=n[1]*block+2,id=(i,j,k)=>i+W*(j+H*k);
  for(const [bi,bj,bk,list] of blocks){
    for(let k=0;k<size;k++)for(let j=0;j<size;j++)for(let i=0;i<size;i++)field[i+size*(j+size*k)]=distance(lo[0]+(bi*block+i)*h,lo[1]+(bj*block+j)*h,lo[2]+(bk*block+k)*h,list);
    for(let k=0;k<block;k++)for(let j=0;j<block;j++)for(let i=0;i<block;i++){
      const at=i+size*(j+size*k);let mask=0,sx=0,sy=0,sz=0,count=0;
      const c=[0,1,size,size+1,size*size,size*size+1,size*size+size,size*size+size+1].map(o=>field[at+o]);
      for(let q=0;q<8;q++)if(c[q]<0)mask|=1<<q;
      if(!mask||mask===255)continue;
      for(const [a,b] of edges)if((c[a]<0)!==(c[b]<0)){const t=c[a]/(c[a]-c[b]);sx+=lerp(a&1,b&1,t);sy+=lerp(a>>1&1,b>>1&1,t);sz+=lerp(a>>2&1,b>>2&1,t);count++;}
      const I=bi*block+i,J=bj*block+j,K=bk*block+k;
      verts.set(id(I,J,K),position.length/3);position.push(lo[0]+(I+sx/count)*h,lo[1]+(J+sy/count)*h,lo[2]+(K+sz/count)*h);
      values.set(id(I,J,K),mask);
    }
  }
  for(const [k0,mask] of values){
    const I=k0%W,J=Math.floor(k0/W)%H,K=Math.floor(k0/W/H);
    const solid=mask&1;
    for(const [axis,bit,u,v] of [[0,2,[0,1,0],[0,0,1]],[1,4,[0,0,1],[1,0,0]],[2,16,[1,0,0],[0,1,0]]]){
      if(!!solid===!!(mask&bit))continue;
      const a=k0,b=id(I-u[0],J-u[1],K-u[2]),c=id(I-u[0]-v[0],J-u[1]-v[1],K-u[2]-v[2]),d=id(I-v[0],J-v[1],K-v[2]);
      const q=[a,b,c,d].map(x=>verts.get(x));if(q.some(x=>x===undefined))continue;
      if(solid)index.push(q[0],q[1],q[2],q[0],q[2],q[3]);else index.push(q[0],q[2],q[1],q[0],q[3],q[2]);
    }
  }
  return {position:Float32Array.from(position),index:Uint32Array.from(index)};
}
const edges=[];for(let a=0;a<8;a++)for(const b of [1,2,4])if(!(a&b))edges.push([a,a|b]);

// Keeps the largest connected pieces only.
export function largest({position,index},keep=1){
  const parent=Int32Array.from({length:position.length/3},(_,i)=>i),find=a=>{while(parent[a]!==a)a=parent[a]=parent[parent[a]];return a;};
  for(let i=0;i<index.length;i+=3){const a=find(index[i]);parent[find(index[i+1])]=a;parent[find(index[i+2])]=a;}
  const count=new Map();for(let i=0;i<index.length;i+=3){const r=find(index[i]);count.set(r,(count.get(r)??0)+1);}
  const good=new Set([...count].sort((a,b)=>b[1]-a[1]).slice(0,keep).map(v=>v[0]));
  return {position,index:index.filter((_,i)=>good.has(find(index[i-i%3])))};
}
