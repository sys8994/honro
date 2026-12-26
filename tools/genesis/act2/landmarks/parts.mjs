// Timber, hewn stone, iron and rope for the act 2 structures. Shapes come from
// the pass kit's sweep; pictures are four small tiles shared by every GLB.
import {fbm as smoothFbm,noise as smoothNoise,rng,round,square,sweep,Model,add,sub,mul,unit,len,cross,dot,frame,curve,lerp,clamp,TAU} from '../../../../topview/src/rebirth/m1/hero-mesh.mjs';
import {Rays} from '../../../rebirth/map-m1/hero/kit.mjs';
import {facets,noise,step} from './field.mjs';
import {linear,sharp} from './bake.mjs';
import {repo} from './stone.mjs';
import path from 'node:path';
export {Model,add,sub,mul,unit,len,cross,dot,frame,curve,lerp,clamp,rng,round,square,sweep,TAU};

const source='experiments/environment-3d/assets/textures/cave-r2-sources/';
const read=async(file,size)=>{const {data}=await sharp(path.join(repo,file)).resize(size,size,{kernel:'lanczos3'}).removeAlpha().raw().toBuffer({resolveWithObject:true});return data;};
const webp=(data,size,quality)=>sharp(Buffer.from(data),{raw:{width:size,height:size,channels:3}}).webp({quality,effort:5}).toBuffer();
const S=512;
const bumpFrom=(height,size,depth)=>{const out=Buffer.alloc(size*size*3);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const h=(a,b)=>height[(a+size)%size+size*((b+size)%size)],dx=(h(x+1,y)-h(x-1,y))*depth,dy=(h(x,y+1)-h(x,y-1))*depth,l=Math.hypot(dx,dy,1),o=(x+size*y)*3;out[o]=128-127*dx/l;out[o+1]=128+127*dy/l;out[o+2]=128+127/l;}return out;};
// Colour maps are levelled round .5 grey so that vertex colour carries the tone.
const levelled=(data,{wash=.5,gain=1,to=.36}={})=>{
  const n=data.length/3,m=[0,0,0];for(let i=0;i<data.length;i++)m[i%3]+=linear(data[i])/n;const mean=(m[0]+m[1]+m[2])/3,out=Buffer.alloc(data.length);
  for(let i=0;i<n;i++){const c=[0,1,2].map(k=>linear(data[i*3+k])),g=(c[0]+c[1]+c[2])/3;for(let k=0;k<3;k++){let v=lerp(c[k]/m[k]*mean,g,wash)/mean;v=1+(v-1)*gain;v=clamp(v*to);out[i*3+k]=Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055));}}
  return out;
};
export async function tiles(names){
  const images={},materials={};
  const make={
    async wood(){images.wood_color=await webp(levelled(await read(source+'wood-color.png',S),{wash:.35,gain:1.15}),S,82);images.wood_normal=await webp(await read(source+'wood-normal.png',S),S,86);materials.A2_wood={map:'wood_color',normal:'wood_normal',bump:1.35,rough:.90};},
    async stone(){images.stone_color=await webp(levelled(await read('topview/assets/rebirth/terrain/4a.webp',S),{wash:.55,gain:.95}),S,82);
      const n=await read('topview/assets/rebirth/terrain/4b.webp',S),out=Buffer.alloc(n.length);for(let i=0;i<n.length;i+=3){out[i]=n[i];out[i+1]=n[i+1];const a=n[i]/127.5-1,b=n[i+1]/127.5-1;out[i+2]=Math.round(127.5+127.5*Math.sqrt(Math.max(.05,1-a*a-b*b)));}
      images.stone_normal=await webp(out,S,86);materials.RB_rock_dressed={map:'stone_color',normal:'stone_normal',bump:1.1,rough:.93};},
    async iron(){const s=256,h=new Float32Array(s*s),c=Buffer.alloc(s*s*3),T=(x,y,f,o)=>{ // hammered, scaled with rust; tiles
        const a=x/s*f,b=y/s*f,w=(i,j)=>smoothFbm(a+i*f,b+j*f,o,4),u=x/s,v=y/s;return (w(0,0)*(1-u)+w(-1,0)*u)*(1-v)+(w(0,-1)*(1-u)+w(-1,-1)*u)*v;};
      for(let y=0;y<s;y++)for(let x=0;x<s;x++){const a=T(x,y,5,1),b=T(x,y,14,7);h[x+s*y]=a*.7+b*.3;const r=step(b*.6+a*.5,.50,.66),v=.30+.28*b;for(let k=0;k<3;k++)c[(x+s*y)*3+k]=Math.round(255*clamp(v*lerp(1,[1.5,1.0,.72][k],r)));}
      images.iron_color=await webp(c,s,82);images.iron_normal=await webp(bumpFrom(h,s,7),s,86);materials.A2_iron={map:'iron_color',normal:'iron_normal',bump:.9,rough:.62,metal:.35};},
    async rope(){const s=128,h=new Float32Array(s*s),c=Buffer.alloc(s*s*3);
      for(let y=0;y<s;y++)for(let x=0;x<s;x++){const t=((x+y)/s*3)%1,strand=Math.sin(Math.PI*t)**.6,f=((x*5+y*1.5)/s*8)%1,fibre=smoothNoise(x*.9,y*.35,2);h[x+s*y]=strand*1.2+.16*fibre;const v=(.30+.62*strand)*(.78+.34*fibre);c[(x+s*y)*3]=255*clamp(v*.86);c[(x+s*y)*3+1]=255*clamp(v*.80);c[(x+s*y)*3+2]=255*clamp(v*.68);}
      images.rope_color=await webp(c,s,84);images.rope_normal=await webp(bumpFrom(h,s,3.2),s,86);materials.A2_rope={map:'rope_color',normal:'rope_normal',bump:1.2,rough:.96};},
    async tile(){const s=256,h=new Float32Array(s*s),c=Buffer.alloc(s*s*3);          // fired clay: three courses to a repeat, each lip over the next
      const wrap=(x,y,f,o)=>{const u=x/s,v=y/s,w=(i,j)=>smoothFbm((u-i)*f,(v-j)*f,o,3);return (w(0,0)*(1-u)+w(1,0)*u)*(1-v)+(w(0,1)*(1-u)+w(1,1)*u)*v;};
      for(let y=0;y<s;y++)for(let x=0;x<s;x++){const course=Math.floor(y/s*3),t=(y/s*3)%1,grain=wrap(x,y,22,3),blot=wrap(x,y,5,9);h[x+s*y]=t*1.5+grain*.9;
        const lichen=step(blot*.75+grain*.25,.52,.62),v=(.40+.30*grain+.10*(course%2))*(t<.08?.45:1)*(1+.25*t);const k=[1,1,1].map((q,i)=>lerp(v*[.98,1,1.03][i],[.78,.80,.66][i]*(.7+.5*grain),lichen*.55));for(let i=0;i<3;i++)c[(x+s*y)*3+i]=255*clamp(k[i]);}
      images.tile_color=await webp(c,s,82);images.tile_normal=await webp(bumpFrom(h,s,2.2),s,86);materials.A2_tile={map:'tile_color',normal:'tile_normal',bump:1.1,rough:.88};},
  };
  for(const n of names)await make[n]();return {images,materials};
}

// ---- timber ---------------------------------------------------------------
export const tones={old:[.30,.255,.205],damp:[.165,.140,.112],soot:[.115,.098,.082],new:[.50,.375,.25],worn:[.42,.355,.28],grey:[.40,.385,.35]};
const shade=(c,v)=>[c[0]*v,c[1]*v,c[2]*v];
// Squared beam, hewn: edges wander, faces keep the adze.
export function beam(m,a,b,w,h,{q,tone='old',up=[0,1,0],taper=1,hewn=.035,bow=0,bevel=.13,parts=null}={}){
  const L=len(sub(b,a)),n=parts??Math.max(2,Math.ceil(L/1.6)),seed=q()*90,c=shade(tones[tone]??tone,q.in(.86,1.14)),u0=q()*4,v0=q()*4,d=unit(sub(b,a));
  let y=sub(up,mul(d,dot(up,d)));y=len(y)<.05?frame(d)[0]:unit(y);const x=cross(y,d);
  const path=Array.from({length:n+1},(_,i)=>{const t=i/n,k=Math.sin(Math.PI*t);return add(add(add(a,sub(b,a),t),y,-bow*L*k+(noise(t*L*.7,seed,1)-.5)*w*.10),x,(noise(t*L*.7,seed,5)-.5)*w*.10);});
  sweep(m,'A2_wood',path,{up:y,ring:square(bevel),soft:false,size:t=>{const s=lerp(1,taper,t);return [w/2*s,h/2*s];},jitter:(t,j)=>1+hewn*2*(noise(t*L*1.3+seed,j*2.7,3)-.5),
    uv:(p,l)=>[u0+p*(w+h)*2/1.5,v0+l/1.5],tint:(t,j)=>shade(c,.80+.40*noise(t*L*.8+seed,j*.9,8)),caps:{name:'A2_wood',cell:[u0,v0,w*.33,h*.06],tint:shade(c,.72)}});
  return m;
}
export function log(m,a,b,r0,r1,{q,tone='old',sides=12,bend=.012,parts=null}={}){
  const L=len(sub(b,a)),n=parts??Math.max(2,Math.ceil(L/1.4)),[x,,z]=frame(sub(b,a)),seed=q()*90,c=shade(tones[tone]??tone,q.in(.88,1.12)),wrap=Math.max(1,Math.round(TAU*r0/1.5)),u0=q()*4;
  const path=Array.from({length:n+1},(_,i)=>{const t=i/n,w=Math.sin(t*Math.PI)*bend*L;return add(add(add(a,sub(b,a),t),x,w*(noise(seed,t*2,1)-.5)*3),z,w*(noise(seed,t*2,7)-.5)*3);});
  sweep(m,'A2_wood',path,{ring:round(sides),size:t=>lerp(r0,r1,t),jitter:(t,j)=>1+.07*(noise(t*L*.9+seed,(j%sides)*1.1,3)-.5),uv:(u,l)=>[u0+u*wrap,l/1.5+seed],tint:(t,j)=>shade(c,.80+.40*noise(t*L*.8+seed,(j%sides)*.7,8)),caps:{name:'A2_wood',cell:[u0,seed,r0*.6,r0*.08],tint:shade(c,.7)}});
  return m;
}
export function rope(m,points,r,{q,tone=[.56,.50,.405],sides=8,step=.5}={}){
  const path=curve(points,step),wrap=1;sweep(m,'A2_rope',path,{ring:round(sides),size:()=>r,uv:(u,l)=>[u*wrap,l/(r*7)],tint:t=>shade(tone,.84+.3*noise(t*20,q()*0+r*9,2)),caps:{name:'A2_rope',cell:[.5,.5,.1,.1],tint:shade(tone,.6)}});return m;
}
export function iron(m,points,r,{sides=8,ring=null,size=null,tone=[.30,.27,.25],up=null,caps=true}={}){
  sweep(m,'A2_iron',points,{ring:ring??round(sides),size:size??(()=>r),up,uv:(u,l)=>[u*Math.max(1,Math.round(r*8)),l*1.1],tint:(t,j)=>shade(tone,.84+.3*noise(t*7,j,3)),caps:caps?{name:'A2_iron',cell:[.5,.5,.1,.1],tint:shade(tone,.9)}:null});return m;
}
export const hoop=(m,at,axis,r,w,t,{sides=20,tone}={})=>{ // iron band round a post
  const [x,y,z]=frame(axis),row=Array.from({length:sides+1},(_,i)=>{const a=i/sides*TAU;return add(add(at,x,Math.cos(a)*r),z,Math.sin(a)*r);});
  sweep(m,'A2_iron',row.slice(0,sides).concat([row[0]]),{up:y,ring:square(.2),soft:false,size:()=>[t/2,w/2],uv:(u,l)=>[u*.6,l*1.1],tint:(k,j)=>shade(tone??[.27,.24,.22],.84+.3*noise(k*9,j,3))});return m;
};
// ---- hewn stone -----------------------------------------------------------
// A block with broken arrises and dished faces. moss: 0..1, grows on ledges.
export function block(m,[cx,cy,cz],[sx,sy,sz],{q,yaw=0,cell=.45,rough=.045,edge=.10,tone=[.40,.385,.35],moss=0,damp=0,skip=[]}={}){
  const seed=(q()*900)|0,c=Math.cos(yaw),s=Math.sin(yaw),v=q.in(.86,1.12),h=[sx/2,sy/2,sz/2];
  const place=p=>[cx+c*p[0]+s*p[2],cy+p[1],cz+c*p[2]-s*p[0]],turnN=p=>[c*p[0]+s*p[2],p[1],c*p[2]-s*p[0]];
  const warp=p=>{ // one displacement for a point, whatever face asks: no seams
    const e=[0,1,2].map(k=>h[k]-Math.abs(p[k])),near=e.map(d=>Math.max(0,edge*1.6-d)),corner=near[0]*near[1]+near[1]*near[2]+near[0]*near[2],chip=.75+.9*noise(p[0]*1.9+seed,p[1]*1.9,p[2]*1.9);
    const n=[0,1,2].map(k=>p[k]/h[k]),out=n.map(t=>Math.sign(t)*Math.abs(t)**7),l=Math.hypot(...out)||1;
    const push=(facets(p[0]*1.1+p[2]*.7+seed,p[1]*1.1+p[2]*.6,seed)-.5)*rough*2+(noise(p[0]*3.1+seed,p[1]*3.1,p[2]*3.1)-.5)*rough-corner/(edge*1.6)*chip*1.1;
    return [0,1,2].map(k=>p[k]+out[k]/l*push);
  };
  for(const [i,[ax,sg]] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]].entries()){
    if(skip.includes(i))continue;const u=(ax+1)%3,w=(ax+2)%3,nu=Math.max(1,Math.ceil(h[u]*2/cell)),nw=Math.max(1,Math.ceil(h[w]*2/cell)),grid=[];
    const cuts=(n,half)=>{const inner=Array.from({length:n+1},(_,k)=>-half+2*half*k/n);if(edge>0&&half*2>edge*3)inner.splice(1,0,-half+edge),inner.splice(inner.length-1,0,half-edge);return inner;};
    const U=cuts(nu,h[u]),W=cuts(nw,h[w]);
    for(const a of U)for(const b of W){
      const p=[0,0,0];p[ax]=sg*h[ax];p[u]=a;p[w]=b;const at=warp(p),e=Math.min(.12,h[u]*.3,h[w]*.3),q1=[...p],q2=[...p];q1[u]+=a>0?-e:e;q2[w]+=b>0?-e:e;const du=mul(sub(warp(q1),at),a>0?-1:1),dw=mul(sub(warp(q2),at),b>0?-1:1);
      let n=unit(mul(cross(du,dw),sg));if(n[ax]*sg<.55){n[ax]=sg*.55;n=unit(n);}const N=turnN(n),P=place(at),top=step(N[1],.2,.75),g=moss*top*step(noise(P[0]*1.3+seed,P[1]*1.3,P[2]*1.3),.30,.62)+moss*.55*step(noise(P[0]*.9,P[1]*.9+seed,P[2]*.9),.55,.75);
      const grain=v*(.80+.40*noise(P[0]*.8+seed,P[1]*.8,P[2]*.8))*(1-damp*step(P[1],1.6,-.2)*.5),t=[0,1,2].map(k=>lerp(tone[k]*grain,[.155,.180,.075][k]*(.7+.5*noise(P[0]*5,P[1]*5,P[2]*5)),clamp(g)));
      const uv=ax===0?[P[2],-P[1]]:ax===1?[P[0],P[2]]:[P[0],-P[1]];grid.push(m.vertex('RB_rock_dressed',P,N,[uv[0]/2.4+seed*.13,uv[1]/2.4+seed*.29],t));
    }
    const R=W.length;for(let a=0;a<U.length-1;a++)for(let b=0;b<R-1;b++){const i0=a*R+b,i1=i0+R,i2=i1+1,i3=i0+1;if(sg>0)m.face('RB_rock_dressed',grid[i0],grid[i1],grid[i2],grid[i3]);else m.face('RB_rock_dressed',grid[i0],grid[i3],grid[i2],grid[i1]);}
  }
  return m;
}
// Occlusion over several parts at once, kept in the vertex colour.
const dome=Array.from({length:64},(_,i)=>{const z=Math.sqrt(1-(i+.5)/64),a=i*2.399963,r=Math.sqrt(1-z*z);return [Math.cos(a)*r,Math.sin(a)*r,z];});
export function shadeAll(models,{reach=1.6,floor=.30,rays=24,against=[],ground=null,lift=.03}={}){
  const world=new Rays([...models,...against]);
  for(const m of models)for(const [name,p] of m.parts){
    const cache=new Map();for(let i=0;i<p.position.length;i+=3){
      const n=[p.normal[i],p.normal[i+1],p.normal[i+2]],key=[p.position[i],p.position[i+1],p.position[i+2],...n].map(v=>Math.round(v*40)).join();let v=cache.get(key);
      if(v===undefined){const [x,y,z]=frame(n),o=[0,1,2].map(k=>p.position[i+k]+n[k]*lift);let open=0;
        for(let r=0;r<rays;r++){const e=dome[(r*64/rays)|0],d=[0,1,2].map(k=>x[k]*e[0]+z[k]*e[1]+y[k]*e[2]);let w=world.hit(o,d,reach);if(ground!==null&&d[1]<-1e-3&&o[1]>ground)w=Math.min(w,(o[1]-ground)/-d[1]);open+=Math.min(1,w/reach)**.7;}
        v=Math.max(floor,open/rays);cache.set(key,v);}
      for(let k=0;k<3;k++)p.color[i+k]*=v;
    }
  }
}
// ---- collision ------------------------------------------------------------
const f4=v=>Math.round(v*1e3)/1e3;
// Straight prism between two points: size along the two cross axes, as 2 rings.
export const bar=(a,b,w,h,up=[0,1,0])=>{
  if(a[1]>b[1])[a,b]=[b,a];const d=unit(sub(b,a)),steep=Math.abs(d[1])>.5;
  if(steep){const o=[[1,0],[0,1],[-1,0],[0,-1]];return [a,b].map(p=>[[w/2,-h/2],[w/2,h/2],[-w/2,h/2],[-w/2,-h/2]].map(([x,z])=>[f4(p[0]+x),f4(p[1]),f4(p[2]+z)]));}
  const side=unit(cross([0,1,0],d));const c=[[a,-1],[b,-1],[b,1],[a,1]];return [-1,1].map(s=>c.map(([p,k])=>[f4(p[0]+side[0]*k*w/2),f4(p[1]+s*h/2),f4(p[2]+side[2]*k*w/2)]));
};
export const box=([x,y,z],[w,h,d],yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [y-h/2,y+h/2].map(Y=>[[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>{const X=a*w/2,Z=b*d/2;return [f4(x+c*X+s*Z),f4(Y),f4(z+c*Z-s*X)];}));};
// Rings round a cloud of points, sampled by bearing at the given heights.
export function rings(points,levels,{sides=12,centre=null,band=.6,inset=0}={}){
  const c=centre??[0,1].map(k=>{let a=1e9,b=-1e9;for(const p of points){const v=p[k*2];a=Math.min(a,v);b=Math.max(b,v);}return (a+b)/2;});
  return levels.map(y=>{
    const near=points.filter(p=>Math.abs(p[1]-y)<band).map(p=>[p[0]-c[0],p[2]-c[1]]),hull=convex(near);
    return Array.from({length:sides},(_,i)=>{const a=(i+.5)/sides*TAU,dx=Math.cos(a),dz=Math.sin(a);let r=0;for(let k=0;k<hull.length;k++){const p=hull[k],q=hull[(k+1)%hull.length],ex=q[0]-p[0],ez=q[1]-p[1],D=dx*-ez+dz*ex;if(Math.abs(D)<1e-9)continue;const t=(p[0]*-ez+p[1]*ex)/D,s=Math.abs(ex)>Math.abs(ez)?(dx*t-p[0])/ex:(dz*t-p[1])/ez;if(t>r&&s>=-1e-6&&s<=1+1e-6)r=t;}r=Math.max(.05,r-inset);return [f4(c[0]+dx*r),f4(y),f4(c[1]+dz*r)];});
  });
}
const convex=p=>{p=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=l=>{const o=[];for(const q of l){while(o.length>1&&(o.at(-1)[0]-o.at(-2)[0])*(q[1]-o.at(-2)[1])-(o.at(-1)[1]-o.at(-2)[1])*(q[0]-o.at(-2)[0])<=0)o.pop();o.push(q);}o.pop();return o;};return half(p).concat(half(p.reverse()));};
export const scatter=(...models)=>{const out=[];for(const m of models)for(const p of m.parts.values())for(let i=0;i<p.position.length;i+=3)out.push([p.position[i],p.position[i+1],p.position[i+2]]);return out;};
