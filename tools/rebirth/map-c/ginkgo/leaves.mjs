// Ginkgo in its last week: sprays of spur shoots with fan leaves, litter and loose leaves, drawn as vectors.
// node tools/rebirth/map-c/ginkgo/leaves.mjs <folder with node_modules>  ->  topview/assets/rebirth/act1/ginkgo_leaf{,_n}.webp
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
import {clamp,lerp,mix,rng,TAU,unit} from '../../map-m1/hero/kit.mjs';
const root=fileURLToPath(new URL('../../../../',import.meta.url)),here=createRequire(import.meta.url),deps=createRequire((process.argv[2]??root)+'/package.json');
const {createCanvas}=here('@napi-rs/canvas'),sharp=deps('sharp'),out=root+'topview/assets/rebirth/act1/';

const SIZE=2048,CELL=[512,682],K=2,[W,H]=CELL;
const color=createCanvas(SIZE*K,SIZE*K),bump=createCanvas(SIZE*K,SIZE*K),c=color.getContext('2d'),b=bump.getContext('2d');
// Old gold, a few still green at the heart, a few already brown at the rim.
const tones=[[[202,164,62],6],[[184,144,50],5],[[214,182,90],3.4],[[166,138,54],2.6],[[146,138,64],1.1],[[150,112,50],1.0]];
const total=tones.reduce((s,t)=>s+t[1],0),tone=q=>{let v=q()*total;for(const [t,w] of tones)if((v-=w)<0)return t;return tones[0][0];};
const css=(v,a=1)=>`rgba(${v.map(x=>Math.round(clamp(x,0,255))).join()},${a})`,encode=n=>css(unit(n).map(v=>(v*.5+.5)*255));

// A fan on a long stalk, split once in the middle; the two lobes lie at their own angle.
function leaf(q,x,y,angle,length,{tint=null,tilt=null,open=q.in(.78,1.12),squeeze=q.in(.62,1),stalk=q.in(.34,.52)}={}){
  const lit=q.in(.80,1.12),base=(tint??tone(q)).map(v=>v*lit*q.in(.97,1.03)),n=tilt??[q.in(-.5,.5),q.in(-.5,.5),1],s0=length*stalk,r=length-s0,ca=Math.cos(angle),sa=Math.sin(angle),bow=q.in(-.10,.10)*length;
  const at=([u,v])=>{const w=v*squeeze;return [(x+ca*u-sa*w)*K,(y+sa*u+ca*w)*K];},foot=[s0,bow],cut=q.in(.10,.46),wave=q.in(3,5),phase=q()*TAU;
  for(const [g,style] of [[c,css(base.map(v=>v*.82))],[b,encode(n)]]){g.strokeStyle=style;g.lineWidth=Math.max(1.1,length*.030)*K;g.lineCap='round';g.beginPath();g.moveTo(...at([0,0]));g.quadraticCurveTo(...at([s0*.5,bow*.2]),...at(foot));g.stroke();}
  for(const [k,s] of [-1,1].entries()){
    const rim=[];for(let i=0;i<=12;i++){const t=i/12,a=s*lerp(.05,open,t),edge=r*(1-cut*Math.exp(-((t/.16)**2)))*(1+.035*Math.sin(t*wave*TAU+phase+k)-.10*t**3);rim.push([s0+Math.cos(a)*edge,bow+Math.sin(a)*edge]);}
    for(const g of [c,b]){g.beginPath();g.moveTo(...at(foot));const e=rim.at(-1);g.quadraticCurveTo(...at([lerp(s0,e[0],.55),lerp(bow,e[1],.40)]),...at(e));for(const p of rim.toReversed())g.lineTo(...at(p));g.closePath();}
    const p=at(foot),far=at([s0+r,bow]),grad=c.createRadialGradient(...p,0,...p,Math.hypot(far[0]-p[0],far[1]-p[1])),shade=k?1.08:.84,brown=q()<.22?.55:.16;
    grad.addColorStop(0,css(mix(base,[132,128,52],.35).map(v=>v*shade*.80)));grad.addColorStop(.5,css(base.map(v=>v*shade)));grad.addColorStop(.86,css(base.map(v=>v*shade*1.06)));grad.addColorStop(1,css(mix(base,[128,82,34],brown).map(v=>v*shade)));
    c.fillStyle=grad;c.fill();const across=[-sa*s*.34,-(ca*s*.34)];b.fillStyle=encode([n[0]+across[0],n[1]+across[1],n[2]]);b.fill();
    c.lineWidth=.42*K;c.strokeStyle=css(base.map(v=>v*.70),.40);c.beginPath();for(let i=1;i<6;i++){const a=s*open*i/6.4;c.moveTo(...at(foot));c.lineTo(...at([s0+Math.cos(a)*r*.86,bow+Math.sin(a)*r*.86]));}c.stroke();
    c.lineWidth=.42*K;c.strokeStyle=css(base.map(v=>v*1.30+16),.45);c.beginPath();for(let i=1;i<6;i++){const a=s*open*(i-.45)/6.4;c.moveTo(...at([s0+Math.cos(a)*r*.2,bow+Math.sin(a)*r*.2]));c.lineTo(...at([s0+Math.cos(a)*r*.92,bow+Math.sin(a)*r*.92]));}c.stroke();
  }
}
function twig(points,from,to,dark=1){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i],w=lerp(from,to,i/points.length)*K,l=Math.hypot(u-x,v-y)||1,nx=-(v-y)/l,ny=(u-x)/l;
    for(const [g,style] of [[c,css([84*dark,72*dark,58*dark])],[b,encode([0,0,1])]]){g.lineCap='round';g.lineWidth=w;g.strokeStyle=style;g.beginPath();g.moveTo(x*K,y*K);g.lineTo(u*K,v*K);g.stroke();}
    if(w>2.4)for(const s of [-1,1]){const o=s*w*.27/K;for(const [g,style] of [[c,css((s*nx-ny*s*.6>0?[124,108,86]:[52,44,38]).map(v=>v*dark),.85)],[b,encode([s*nx*1.1,-s*ny*1.1,.7])]]){g.lineWidth=w*.42;g.strokeStyle=style;g.beginPath();g.moveTo((x+nx*o)*K,(y+ny*o)*K);g.lineTo((u+nx*o)*K,(v+ny*o)*K);g.stroke();}}
  }
}
const wander=(q,x,y,a,l,step,bend,jitter)=>{const p=[[x,y]];for(let s=0;s<l;s+=step){a+=bend+jitter*q.in(-1,1);x+=Math.cos(a)*step;y+=Math.sin(a)*step;p.push([x,y]);}return p;};
// Straight shoots, and on them short spurs that each carry a tuft.
function spray(seed,cx,cy,{tufts,size=86,shoots=6}){
  const q=rng(seed);c.save();b.save();for(const g of [c,b]){g.beginPath();g.rect(cx*K,cy*K,W*K,H*K);g.clip();}
  const inside=([x,y],m=14)=>x>cx+m&&x<cx+W-m&&y>cy+m&&y<cy+H,axis=wander(q,cx+W/2,cy+H-2,-Math.PI/2+q.in(-.05,.05),H*.84,20,q.in(-.003,.003),.03),rods=[[axis,6.4,2.0]];
  let side=q.sign();for(let i=0;i<shoots;i++){const k=Math.round(lerp(4,axis.length*.78,(i+q.in(.1,.7))/shoots));side=-side;const p=wander(q,...axis[k],-Math.PI/2+side*q.in(.50,.86),H*lerp(.44,.22,i/shoots)*q.in(.75,1.1),15,-side*q.in(.006,.022),.04).filter(v=>inside(v));if(p.length>3)rods.push([p,3.4,1.3]);}
  for(const [p,a,e] of rods)twig(p,a,e,q.in(.82,1.12));
  const list=[];
  for(const [p] of rods){let s=q.sign();for(let j=2;j<p.length;j+=q()<.42?2:1){
    s=-s;if(q()>tufts)continue;const d=Math.atan2(p[j][1]-p[j-1][1],p[j][0]-p[j-1][0]),a=d+s*q.in(.8,1.5),l=q.in(5,12),o=[p[j][0]+Math.cos(a)*l,p[j][1]+Math.sin(a)*l];twig([p[j],o],4.2,4.6,.8);
    const n=q()<.45?4:q()<.6?3:2;for(let k=0;k<n;k++)list.push([o,a+(k-(n-1)/2)*q.in(.55,.95)+q.in(-.2,.2),size*q.in(.62,1.08)]);}
    if(q()<tufts*1.3){const e=p.length-1,d=Math.atan2(p[e][1]-p[e-1][1],p[e][0]-p[e-1][0]);for(const k of [-1,0,1])list.push([p[e],d+k*q.in(.6,.9),size*q.in(.7,1.05)]);}}
  for(let i=list.length-1;i>0;i--){const j=q()*(i+1)|0;[list[i],list[j]]=[list[j],list[i]];}
  for(const [p,a,l] of list){
    // The stalk is long and soft: the fan hangs from it.
    const down=Math.atan2(Math.sin(Math.PI/2-a),Math.cos(Math.PI/2-a)),t=a+down*q.in(.05,.42),e=[p[0]+Math.cos(t)*l,p[1]+Math.sin(t)*l];
    if(e[0]<cx+26||e[0]>cx+W-26||e[1]<cy+26||e[1]>cy+H-6)continue;leaf(q,...p,t,l);
  }
  c.restore();b.restore();
}
c.clearRect(0,0,SIZE*K,SIZE*K);b.fillStyle='rgb(128,128,255)';b.fillRect(0,0,SIZE*K,SIZE*K);
[[{tufts:.98,shoots:7},{tufts:.90,shoots:6},{tufts:.94,shoots:8,size:78},{tufts:.72}],[{tufts:.62,shoots:5},{tufts:.50},{tufts:.34,shoots:7},{tufts:.22,shoots:7}],[{tufts:.10,shoots:8},{tufts:0,shoots:9}]]
  .forEach((row,j)=>row.forEach((o,i)=>spray(300+j*10+i,i*W,j*H,o)));
{ // litter: every leaf whole, laid over one another
  const q=rng(77),x=2*W,y=2*H,drifts=Array.from({length:6},()=>[q.in(-.5,.5),q.in(-.42,.42),q.in(.14,.30)]);
  for(let i=0;i<430;i++){const g=()=>(q()+q()+q()-1.5)*.9,[u,v,s]=q()<.6?q.pick(drifts):[0,0,.62],p=[u+g()*s,v+g()*s];if(Math.hypot(...p)>.90)continue;leaf(q,x+W/2+p[0]*W*.46,y+W/2+p[1]*W*.46,q()*TAU,q.in(30,46),{tilt:[q.in(-.35,.35),q.in(-.35,.35),1]});}
}
{ // loose leaves, 2 x 2, point up
  const q=rng(31),x=3*W,y=2*H;for(const [i,t] of [[214,168,54],[192,142,40],[226,186,80],[170,138,48]].entries())leaf(q,x+W/4+(i%2)*W/2,y+W/2-10+(i>>1)*W/2,-Math.PI/2,W*.46,{tint:t,open:1.0,squeeze:1,stalk:.40,tilt:[0,0,1]});
}
mkdirSync(out,{recursive:true});
const {data}=await sharp(color.toBuffer('image/png')).resize(SIZE,SIZE,{kernel:'lanczos3'}).raw().toBuffer({resolveWithObject:true});
// Colour under the holes: a pyramid of what surrounds them.
let level={w:SIZE,h:SIZE,p:new Float32Array(SIZE*SIZE*4)};for(let i=0;i<SIZE*SIZE;i++){const a=data[i*4+3]/255;for(let k=0;k<3;k++)level.p[i*4+k]=data[i*4+k]*a;level.p[i*4+3]=a;}
const stack=[level];while(level.w>1){const w=level.w/2,h=level.h/2,p=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<4;k++){const o=(y*2*level.w+x*2)*4+k,e=level.w*4;p[(y*w+x)*4+k]=(level.p[o]+level.p[o+4]+level.p[o+e]+level.p[o+e+4])/4;}stack.push(level={w,h,p});}
for(let l=stack.length-2;l>=0;l--){const a=stack[l],d=stack[l+1];for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){const o=(y*a.w+x)*4,s=((y>>1)*d.w+(x>>1))*4,m=a.p[o+3],under=d.p[s+3]||1;for(let k=0;k<3;k++)a.p[o+k]+=d.p[s+k]/under*(1-m);a.p[o+3]=1;}}
const rgba=Buffer.alloc(SIZE*SIZE*4);for(let i=0;i<SIZE*SIZE;i++){for(let k=0;k<3;k++)rgba[i*4+k]=clamp(stack[0].p[i*4+k],0,255);rgba[i*4+3]=data[i*4+3];}
const a=await sharp(rgba,{raw:{width:SIZE,height:SIZE,channels:4}}).webp({quality:80,alphaQuality:86,exact:true,effort:6}).toFile(out+'ginkgo_leaf.webp');
const n=await sharp(bump.toBuffer('image/png')).removeAlpha().resize(1024,1024,{kernel:'lanczos3'}).webp({quality:78,effort:6}).toFile(out+'ginkgo_leaf_n.webp');
console.log('leaf atlas',a.size,n.size);
