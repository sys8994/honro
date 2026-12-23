// Late-autumn zelkova: twig sprays, litter and loose leaves, drawn as vectors.
// node tools/rebirth/map-m1/hero/leaf-atlas.mjs  ->  topview/assets/rebirth/pass/zelkova_leaf{,_n}.webp
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
import {clamp,lerp,mix,rng,TAU,unit} from './kit.mjs';
const need=createRequire(import.meta.url),{createCanvas}=need('@napi-rs/canvas'),sharp=need('sharp');
const out=fileURLToPath(new URL('../../../../topview/assets/rebirth/pass/',import.meta.url));

export const SIZE=2048,CELL=[512,682];
const K=2,W=CELL[0],H=CELL[1];
const color=createCanvas(SIZE*K,SIZE*K),bump=createCanvas(SIZE*K,SIZE*K),c=color.getContext('2d'),b=bump.getContext('2d');
// Aged ember, rust, wine-brown, ochre; a few leaves never turned.
const tones=[[[152,80,40],5],[[168,102,48],4],[[122,60,36],4],[[100,62,43],3.4],[[178,130,64],2.6],[[92,44,36],1.6],[[112,98,50],1.3]];
const total=tones.reduce((s,t)=>s+t[1],0),tone=q=>{let v=q()*total;for(const [t,w] of tones)if((v-=w)<0)return t;return tones[0][0];};
const css=(v,a=1)=>`rgba(${v.map(x=>Math.round(clamp(x,0,255))).join()},${a})`;
const encode=n=>{const u=unit(n);return css(u.map(v=>(v*.5+.5)*255));};

function leaf(q,x,y,angle,length,{tint=null,wide=q.in(.36,.46),curl=q.in(.45,1),tilt=null}={}){
  const base=(tint??tone(q)).map(v=>v*q.in(.78,1.2)),n=tilt??[q.in(-.55,.55),q.in(-.55,.55),1],teeth=9,w=length*wide*curl;
  const half=s=>{const p=[];for(let i=0;i<=teeth*2;i++){const t=i/(teeth*2),r=Math.sin(Math.PI*Math.min(1,t**.78*.985+.012))**.86*(1-t*.16);p.push([t*length,s*w*.5*r*(1+(i%2?.10:-.06))+Math.sin(t*3.1)*length*.045]);}p.push([length*1.06,Math.sin(3.1)*length*.045]);return p;};
  const ca=Math.cos(angle),sa=Math.sin(angle),at=([u,v])=>[(x+ca*u-sa*v)*K,(y+sa*u+ca*v)*K];
  for(const [k,s] of [-1,1].entries()){
    const p=half(s).map(at),spine=Array.from({length:10},(_,i)=>at([(9-i)/9*length,Math.sin((9-i)/9*3.1)*length*.045]));
    for(const g of [c,b]){g.beginPath();[...p,...spine].forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();}
    const a=at([0,0]),e=at([length,0]),grad=c.createLinearGradient(...a,...e),shade=k?1.12:.80;
    grad.addColorStop(0,css(base.map(v=>v*shade*.72)));grad.addColorStop(.45,css(base.map(v=>v*shade)));grad.addColorStop(1,css(mix(base,[92,52,34],.55).map(v=>v*shade)));
    c.fillStyle=grad;c.fill();
    // Page space runs down; the picture's green runs up.
    const across=[-sa*s*.42,-(ca*s*.42)];b.fillStyle=encode([n[0]+across[0],n[1]+across[1],n[2]]);b.fill();
  }
  c.lineWidth=.9*K;c.strokeStyle=css(base.map(v=>v*1.45+14),.8);c.beginPath();for(let i=0;i<10;i++){const p=at([i/9*length,Math.sin(i/9*3.1)*length*.045]);i?c.lineTo(...p):c.moveTo(...p);}c.stroke();
  c.lineWidth=.5*K;c.strokeStyle=css(base.map(v=>v*.62),.55);c.beginPath();
  for(let i=1;i<7;i++)for(const s of [-1,1]){const t=i/7.4;c.moveTo(...at([t*length,0]));c.lineTo(...at([(t+.13)*length,s*w*.40*Math.sin(Math.PI*Math.min(1,t+.1))]));}
  c.stroke();
  if(q()<.35){c.fillStyle=css([58,34,26],.5);const p=at([q.in(.3,.9)*length,q.in(-.2,.2)*w]);c.beginPath();c.arc(...p,q.in(1.2,3.2)*K,0,TAU);c.fill();}
}
function twig(points,from,to,dark=1){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i],w=lerp(from,to,i/points.length)*K,l=Math.hypot(u-x,v-y)||1,nx=-(v-y)/l,ny=(u-x)/l;
    for(const [g,style] of [[c,css([74*dark,60*dark,52*dark])],[b,encode([0,0,1])]]){g.lineCap='round';g.lineWidth=w;g.strokeStyle=style;g.beginPath();g.moveTo(x*K,y*K);g.lineTo(u*K,v*K);g.stroke();}
    if(w>2.4)for(const s of [-1,1]){const o=s*w*.27/K;for(const [g,style] of [[c,css((s*nx-ny*s*.6>0?[112,94,82]:[48,39,36]).map(v=>v*dark),.85)],[b,encode([s*nx*1.1,-s*ny*1.1,.7])]]){g.lineWidth=w*.42;g.strokeStyle=style;g.beginPath();g.moveTo((x+nx*o)*K,(y+ny*o)*K);g.lineTo((u+nx*o)*K,(v+ny*o)*K);g.stroke();}}
  }
}
function wander(q,x,y,a,l,step,droop,jitter){const p=[[x,y]];let k=q.sign();for(let s=0;s<l;s+=step){a+=k*jitter*q.in(.5,1)+droop*Math.cos(a);k=-k;x+=Math.cos(a)*step;y+=Math.sin(a)*step;p.push([x,y]);}return p;}
function spray(seed,cx,cy,{leaves,fine=1,size=43,span=1}){
  const q=rng(seed);c.save();b.save();for(const g of [c,b]){g.beginPath();g.rect(cx*K,cy*K,W*K,H*K);g.clip();}
  const x0=cx+W/2,y0=cy+H-2,axis=wander(q,x0,y0,-Math.PI/2+q.in(-.05,.05),H*.86,22,q.in(-.004,.004),.10);
  const twigs=[],shoots=[];let side=q.sign();
  const inside=([x,y])=>x>cx+14&&x<cx+W-14&&y>cy+14&&y<cy+H;
  for(let i=3;i<axis.length-1;i+=1){
    if(q()>.80*fine+.1&&i<axis.length-3)continue;side=-side;const t=i/axis.length,[x,y]=axis[i];
    const l=(W*.47)*span*lerp(1.02,.34,t**1.3)*q.in(.66,1.12),p=wander(q,x,y,-Math.PI/2+side*q.in(.72,1.12),l,13,-side*.012+.010*side,.16).filter(inside);
    if(p.length<3)continue;twigs.push([p,2.7,1.0]);shoots.push([p,1]);
    let s2=q.sign();for(let j=3;j<p.length-1;j+=q()<.5*fine?1:2){s2=-s2;const a=Math.atan2(p[j][1]-p[j-1][1],p[j][0]-p[j-1][0]),r=wander(q,...p[j],a+s2*q.in(.5,.95),l*q.in(.16,.40),9,0,.17).filter(inside);if(r.length>2){twigs.push([r,1.5,.75]);shoots.push([r,.9]);}}
  }
  for(const [p,a,e] of twigs)twig(p,a,e,q.in(.8,1.15));
  twig(axis,6.2,1.9);
  const list=[];
  for(const [p,s] of [...shoots,[axis.slice(axis.length*.55|0),1]]){let sd=q.sign();for(let j=1;j<p.length;j++){sd=-sd;if(q()>leaves)continue;const a=Math.atan2(p[j][1]-p[j-1][1],p[j][0]-p[j-1][0]);list.push([p[j],a+sd*q.in(.35,1.2),size*q.in(.62,1.14)*s]);}
    if(q()<leaves*1.4){const n=p.length-1,a=Math.atan2(p[n][1]-p[n-1][1],p[n][0]-p[n-1][0]);list.push([p[n],a+q.in(-.4,.4),size*q.in(.7,1.1)]);}}
  for(let i=list.length-1;i>0;i--){const j=q()*(i+1)|0;[list[i],list[j]]=[list[j],list[i]];}
  // Neighbours on one shoot turn together.
  for(const [p,a,l] of list){
    // Tired leaves hang.
    const hang=q()<.35?q.in(.2,.6):0,at=a+Math.atan2(Math.sin(Math.PI/2-a),Math.cos(Math.PI/2-a))*hang*.4;
    const e=[p[0]+Math.cos(at)*l*1.1,p[1]+Math.sin(at)*l*1.1];if(e[0]<cx+6||e[0]>cx+W-6||e[1]<cy+6||e[1]>cy+H-4)continue;
    leaf(q,p[0],p[1],at,l);
  }
  c.restore();b.restore();
}
c.clearRect(0,0,SIZE*K,SIZE*K);b.fillStyle='rgb(128,128,255)';b.fillRect(0,0,SIZE*K,SIZE*K);
const rows=[
  [{leaves:.80},{leaves:.66},{leaves:.72,size:47},{leaves:.40}],
  [{leaves:.34},{leaves:.26,fine:1.2},{leaves:.15,fine:1.25},{leaves:.09,fine:1.3}],
  [{leaves:.035,fine:1.5},{leaves:0,fine:1.6,span:1.08}],
];
rows.forEach((row,j)=>row.forEach((o,i)=>spray(100+j*10+i,i*W,j*H,o)));
{ // litter: blown together, frayed at the rim
  const q=rng(77),x=2*W,y=2*H,drifts=Array.from({length:7},()=>[q.in(-.55,.55),q.in(-.42,.42),q.in(.10,.26)]);
  for(let i=0;i<620;i++){const g=()=>(q()+q()+q()-1.5)*.9,[u,v,s]=q()<.62?q.pick(drifts):[0,0,.62],a=u+g()*s,b=v+g()*s;if(Math.hypot(a,b)>.94)continue;leaf(q,x+W/2+a*W*.46,y+W/2+b*W*.46,q()*TAU,q.in(15,27),{curl:q.in(.5,1),tilt:[q.in(-.4,.4),q.in(-.4,.4),1]});}
}
{ // loose leaves, 2 x 2, point up
  const q=rng(31),x=3*W,y=2*H;for(const [i,t] of [[176,92,38],[136,60,34],[190,130,58],[112,46,34]].entries())leaf(q,x+W/4+(i%2)*W/2,y+W/2-14+(i>>1)*W/2,-Math.PI/2,W*.44,{tint:t,wide:.44,curl:1,tilt:[0,0,1]});
}
async function finish(){
  mkdirSync(out,{recursive:true});
  const {data}=await sharp(color.toBuffer('image/png')).resize(SIZE,SIZE,{kernel:'lanczos3'}).raw().toBuffer({resolveWithObject:true});
  // Colour under the holes: a pyramid of what surrounds them.
  let level={w:SIZE,h:SIZE,p:new Float32Array(SIZE*SIZE*4)};for(let i=0;i<SIZE*SIZE;i++){const a=data[i*4+3]/255;for(let k=0;k<3;k++)level.p[i*4+k]=data[i*4+k]*a;level.p[i*4+3]=a;}
  const stack=[level];while(level.w>1){const w=level.w/2,h=level.h/2,p=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<4;k++){const o=(y*2*level.w+x*2)*4+k,e=level.w*4;p[(y*w+x)*4+k]=(level.p[o]+level.p[o+4]+level.p[o+e]+level.p[o+e+4])/4;}stack.push(level={w,h,p});}
  for(let l=stack.length-2;l>=0;l--){const a=stack[l],d=stack[l+1];for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){const o=(y*a.w+x)*4,s=((y>>1)*d.w+(x>>1))*4,m=a.p[o+3];const under=d.p[s+3]||1;for(let k=0;k<3;k++)a.p[o+k]+=d.p[s+k]/under*(1-m);a.p[o+3]=1;}}
  const rgba=Buffer.alloc(SIZE*SIZE*4);for(let i=0;i<SIZE*SIZE;i++){for(let k=0;k<3;k++)rgba[i*4+k]=clamp(stack[0].p[i*4+k],0,255);rgba[i*4+3]=data[i*4+3];}
  const a=await sharp(rgba,{raw:{width:SIZE,height:SIZE,channels:4}}).webp({quality:82,alphaQuality:88,exact:true,effort:6}).toFile(out+'zelkova_leaf.webp');
  const n=await sharp(bump.toBuffer('image/png')).removeAlpha().resize(1024,1024,{kernel:'lanczos3'}).webp({quality:80,effort:6}).toFile(out+'zelkova_leaf_n.webp');
  console.log('leaf atlas',a.size,n.size);
}
await finish();
