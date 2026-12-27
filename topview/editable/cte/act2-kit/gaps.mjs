// Where is there nothing? Walkable ground far from any thing, wall, rock, crop, water or break of slope.
// node topview/editable/cte/act2-kit/gaps.mjs act3-02 [act4-01 …] [--far 7] [--image out.ppm]
// It finds places to look at. It does not say whether a quiet place is meant to be quiet.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {nearest,curve} from './form.mjs';

const root=fileURLToPath(new URL('../../../../',import.meta.url));
const doodads=JSON.parse(fs.readFileSync(root+'topview/editable/terrain/doodads.json'));
export function gapsOf(name,{far=7}={}){
  const folder=root+'topview/editable/cte/'+name+'/',map=JSON.parse(fs.readFileSync(folder+'final.hmap.json')),c=map.grid.cellMeters,w=map.grid.width,h=map.grid.height,[ox,oy]=map.grid.origin??[0,0];
  const camp=fs.existsSync(folder+'campaign.json')?JSON.parse(fs.readFileSync(folder+'campaign.json')):{},z=map.terrain.heights,W=w+1,at=(i,j)=>z[Math.max(0,Math.min(h,j))*W+Math.max(0,Math.min(w,i))];
  const X=i=>ox+(i+.5)*c,Y=j=>oy+(j+.5)*c,[x0,y0,x1,y1]=map.playBounds,tide=camp.sea?camp.sea.levels[camp.sea.start]-.5:-1e9,wet=new Set(map.water.flatMap(r=>r.cells??[]).map(q=>Array.isArray(q)?q[1]*w+q[0]:q));
  const slope=(i,j)=>Math.hypot((at(i+1,j)+at(i+1,j+1)-at(i,j)-at(i,j+1))/2,(at(i,j+1)+at(i+1,j+1)-at(i,j)-at(i+1,j))/2)/c;
  const D=new Float32Array(w*h).fill(99),mark=(x,y,r=0)=>{const i=Math.floor((x-ox)/c),j=Math.floor((y-oy)/c);if(i>=0&&j>=0&&i<w&&j<h)D[j*w+i]=Math.min(D[j*w+i],-r);};
  for(const e of map.entities){const d=doodads[e.asset];if(e.kind!=='doodad'||!d)continue;const s=e.scale??1,size=(d.act1Model?.solid??[d.rx/20,d.ry/14,d.height/40]).map(v=>v*s);if(Math.max(...size)<.75)continue;mark(e.x,e.y,Math.min(8,Math.max(size[0],size[1])/2));}
  for(const f of map.fences??[])for(const [x,y] of curve(f.points,.6))mark(x,y);
  for(const s of map.structures??[])for(let t=0;t<=1;t+=.05)mark(s.start[0]+(s.end[0]-s.start[0])*t,s.start[1]+(s.end[1]-s.start[1])*t);
  for(const b of map.terrainBodies??[]){const p=b.vertices??b.positions??[];if(typeof p[0]==='number')for(let q=0;q<p.length;q+=3)mark(p[q],p[q+1]);else for(const v of p)mark(v[0],v[1]);}
  const land=root+`topview/src/rebirth/act${name[3]}/lands/${name.slice(-2)}.mjs`;let crops=[];if(fs.existsSync(land)){const m=/"?crops"?:(\[.*?\])(?:,"sea"|\})/.exec(fs.readFileSync(land,'utf8'));try{crops=JSON.parse(m[1]);}catch{}}
  const inside=(poly,x,y)=>{let r=false;for(let a=0,b=poly.length-1;a<poly.length;b=a++){const [p,q]=poly[a],[s,t]=poly[b];if(q>y!==t>y&&x<(s-p)*(y-q)/(t-q)+p)r=!r;}return r;};
  const open=new Uint8Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=j*w+i,s=slope(i,j),x=X(i),y=Y(j);if(s>.7||wet.has(q)||at(i,j)<tide||crops.some(r=>inside(r.poly??[],x,y)&&(!r.between||at(i,j)>r.between[0]&&at(i,j)<r.between[1])))D[q]=Math.min(D[q],0);if(s<.7&&!wet.has(q)&&at(i,j)>=tide&&!map.terrain.voidMask?.[q])open[q]=1;}
  // Chamfer distance, both ways.
  for(const [a,b,s] of [[0,w*h,1],[w*h-1,-1,-1]])for(let q=a;q!==b;q+=s){const i=q%w,j=(q/w)|0;for(const [u,v,d] of [[-s,0,1],[0,-s,1],[-s,-s,1.414],[s,-s,1.414]]){const m=i+u,n=j+v;if(m>=0&&n>=0&&m<w&&n<h)D[q]=Math.min(D[q],D[n*w+m]+d*c);}}
  // Only where one can walk from the start.
  const flood=new Uint8Array(w*h),todo=Object.values(camp.anchors??{}).map(r=>[r,r?.xy,r?.at,r?.site?.xy].find(v=>Array.isArray(v)&&typeof v[0]==='number')).filter(Boolean).map(([x,y])=>Math.floor((y-oy)/c)*w+Math.floor((x-ox)/c)).filter(q=>open[q]);for(const q of todo)flood[q]=1;
  while(todo.length){const q=todo.pop(),i=q%w,j=(q/w)|0;for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const m=i+u,n=j+v,r=n*w+m;if(m<0||n<0||m>=w||n>=h||flood[r]||!open[r]||X(m)<x0||X(m)>x1||Y(n)<y0||Y(n)>y1)continue;flood[r]=1;todo.push(r);}}
  let total=0,empty=0;for(let q=0;q<w*h;q++)if(flood[q]){total++;if(D[q]>far)empty++;}
  const left=Float32Array.from(D,(d,q)=>flood[q]?d:0),holes=[];
  for(;;){let best=-1;for(let q=0;q<w*h;q++)if(left[q]>far&&(best<0||left[q]>left[best]))best=q;if(best<0||holes.length>11)break;const x=X(best%w),y=Y((best/w)|0),r=left[best];holes.push([+x.toFixed(0),+y.toFixed(0),+r.toFixed(1)]);for(let q=0;q<w*h;q++)if(Math.hypot(X(q%w)-x,Y((q/w)|0)-y)<r*1.5)left[q]=0;}
  return {name,title:map.environment?.title??'',walk:Math.round(total*c*c),share:total?empty/total:0,holes,D,flood,w,h};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2),opt=n=>{const i=args.indexOf('--'+n);return i<0?undefined:args.splice(i,2)[1];},far=+(opt('far')??7),image=opt('image');
  for(const name of args){const g=gapsOf(name,{far});console.log(`${name} ${g.title} · 걷는 땅 ${g.walk} m² · ${far} m 안에 아무것도 없는 곳 ${(g.share*100).toFixed(0)}% · ${g.holes.map(([x,y,r])=>`(${x},${y}) ${r}`).join(' ')}`);
    if(image){const px=Buffer.alloc(g.w*g.h*3);for(let q=0;q<g.w*g.h;q++){const d=g.D[q],f=g.flood[q],v=Math.min(1,Math.max(0,d)/14);px.set(f?[60+195*v,90-50*v+(d<2?70:0),70-40*v]:[24,26,30],q*3);}fs.writeFileSync(image.replace('.ppm',`-${name}.ppm`),Buffer.concat([Buffer.from(`P6 ${g.w} ${g.h} 255\n`),px]));}}
}
