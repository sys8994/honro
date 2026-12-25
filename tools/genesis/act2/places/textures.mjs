#!/usr/bin/env node
// node tools/genesis/act2/places/textures.mjs <folder with node_modules>
// The few pictures the act 2 places need beyond those of props/props.glb.
// Stone, thatch, bark, jar glaze, needles and moss are resized from pictures the
// repository already holds (their sources: topview/assets/rebirth/SOURCES.md);
// iron, the sealed plate and window paper are drawn here.
import {createRequire} from 'node:module';
import {mkdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {clamp,fbm,lerp,noise,smooth,TAU,rng} from '../../../rebirth/map-m1/hero/kit.mjs';

const need=createRequire(path.resolve(process.argv[2]??'.','x.js')),sharp=need('sharp');
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptDecoder}=need('meshoptimizer');
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const root=fileURLToPath(new URL('../../../../',import.meta.url)),art=root+'topview/assets/rebirth/',out=art+'act2/places/tex/';
mkdirSync(out,{recursive:true});
const only=process.argv.slice(3),wanted=name=>!only.length||only.some(o=>name.startsWith(o));
const save=async(name,image,quality,more={})=>{if(!wanted(name))return;await image.webp({quality,...more}).toFile(out+name+'.webp');console.log(name.padEnd(16),(statSync(out+name+'.webp').size/1e3).toFixed(0)+' kB');};

const pictures=async file=>new Map((await io.read(art+file)).getRoot().listTextures().map(t=>[t.getName(),Buffer.from(t.getImage())]));
if(!only.length||only.some(o=>/stone|thatch|onggi|clay|bark|needles|moss/.test(o))){
  const inn=await pictures('tavern/tavern_set.glb'),shrubs=await pictures('flora/shrubs.glb'),pine=await pictures('flora/pine.glb');
  const size=(b,w,h=w)=>sharp(b).resize(w,h,{fit:'fill'});
  await save('stone_c',size(inn.get('rock_col'),1024),80);await save('stone_n',size(inn.get('rock_nor'),1024),78);
  await save('thatch_c',size(inn.get('thatch_col'),1024),76);await save('thatch_n',size(inn.get('thatch_nor'),1024),72);
  await save('clay_c',size(inn.get('plaster_col'),512).modulate({saturation:.52,brightness:.94}),78);await save('clay_n',size(inn.get('plaster_nor'),512),74);
  await save('onggi_c',size(inn.get('onggi_col'),512,1024),86);await save('onggi_n',size(inn.get('onggi_nor'),512,1024),82);
  await save('bark_c',size(shrubs.get('maple_bark_color'),1024),78);await save('bark_n',size(shrubs.get('maple_bark_normal'),1024),76);
  await save('needles_c',size(pine.get('needles_color'),1024),82,{alphaQuality:90});await save('needles_n',size(pine.get('needles_normal'),512),78);
  await save('moss_c',size(art+'terrain/1a.webp',512),80);
  // Terrain layers keep height in blue; an ordinary normal map wants z there.
  const {data,info}=await size(art+'terrain/1b.webp',512).removeAlpha().raw().toBuffer({resolveWithObject:true});
  for(let i=0;i<data.length;i+=info.channels){const x=data[i]/127.5-1,y=data[i+1]/127.5-1;data[i+2]=Math.round((Math.sqrt(Math.max(.05,1-x*x-y*y))+1)*127.5);}
  await save('moss_n',sharp(data,{raw:info}),76);
}

// Height, colour and roughness by function; the normal follows the height.
async function draw(name,N,cell,{relief=1,wrap=true,q=[84,80,80]}={}){
  if(!wanted(name))return;
  const H=new Float32Array(N*N),C=Buffer.alloc(N*N*3),O=Buffer.alloc(N*N*3),L=Buffer.alloc(N*N*3);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=y*N+x,{h,c,r=.8,m=0}=cell((x+.5)/N,(y+.5)/N);H[i]=h;
    for(let k=0;k<3;k++)C[i*3+k]=Math.round(clamp(c[k])**(1/2.2)*255);
    O[i*3]=255;O[i*3+1]=Math.round(clamp(r)*255);O[i*3+2]=Math.round(clamp(m)*255);
  }
  const at=(x,y)=>H[wrap?((y+N)%N)*N+(x+N)%N:clamp(y,0,N-1)*N+clamp(x,0,N-1)];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const dx=(at(x-1,y)-at(x+1,y))*relief*N/512,dy=(at(x,y-1)-at(x,y+1))*-relief*N/512,l=Math.hypot(dx,dy,1),i=(y*N+x)*3;
    L[i]=Math.round((dx/l+1)*127.5);L[i+1]=Math.round((dy/l+1)*127.5);L[i+2]=Math.round((1/l+1)*127.5);
  }
  const raw=b=>sharp(b,{raw:{width:N,height:N,channels:3}});
  await save(name+'_c',raw(C),q[0]);await save(name+'_n',raw(L),q[1]);await save(name+'_r',raw(O).resize(N/2),q[2]);
}
// Noise on a lattice that closes on itself.
const spot=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const loop=(u,v,f,seed,o=4)=>{let s=0,a=1,n=0;for(let k=0;k<o;k++){const x=u*f,y=v*f,i=Math.floor(x),j=Math.floor(y),p=(x-i)**2*(3-2*(x-i)),q=(y-j)**2*(3-2*(y-j)),e=(c,d)=>spot((i+c)%f,(j+d)%f,seed*31+k);s+=a*lerp(lerp(e(0,0),e(1,0),p),lerp(e(0,1),e(1,1),p),q);n+=a;a*=.5;f*=2;}return s/n;};
const rust=[.120,.058,.032],flake=[.200,.100,.052],scale=[.052,.052,.056];
const blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],clamp(t)));
// Forged iron: dull scale, hammer marks, rust where water stands.
await draw('iron',512,(u,v)=>{
  const g=loop(u,v,5,1),f=loop(u,v,24,5,3),p=loop(u,v,64,9,2),old=smooth(g+(f-.5)*.55,.44,.70),pit=smooth(p,.62,.80)*old;
  const dent=loop(u,v,14,21,2);
  return {h:dent*5+f*2.6*(.4+old)-pit*3,c:blend(blend(scale.map(c=>c*(.7+f*.7)),rust,old),flake,smooth(p,.55,.85)*old*.7),r:lerp(.52,.94,old)+.05*(f-.5),m:lerp(.85,.12,old)};
},{relief:.9});
// A cast plate: a worn border, broken rings that once crossed one another and
// four columns of filled-in seal strokes. Nothing on it can still be read.
{
  const q=rng(77),glyphs=[];
  for(let c=0;c<4;c++)for(let r=0;r<5;r++){const x=.245+c*.17,y=.17+r*.165,s=[];for(let k=0;k<6;k++){const h=q()<.6,t=q.in(-.045,.045),a=q.in(-.05,-.015),b=q.in(.015,.05);s.push(h?[x+a,y+t,x+b,y+t]:[x+t,y+a,x+t,y+b]);}glyphs.push(...s.map(l=>({l,w:q.in(.25,1)})));}
  const seg=(x,y,[a,b,c,d])=>{const e=c-a,f=d-b,t=clamp(((x-a)*e+(y-b)*f)/(e*e+f*f||1));return Math.hypot(x-a-e*t,y-b-f*t);};
  await draw('plate',512,(u,v)=>{
    const g=fbm(u*7,v*7,3,4),f=fbm(u*30,v*30,8,3),edge=Math.min(u,1-u,v,1-v);
    let h=0;h+=smooth(edge,.050,.040)*.9+smooth(Math.abs(edge-.075),.008,.004)*.5;
    for(const [cx,cy,r,a0,a1] of [[.5,.5,.33,.2,5.0],[.44,.55,.21,1.4,6.6],[.57,.45,.15,3.1,7.9]]){const d=Math.abs(Math.hypot(u-cx,v-cy)-r),a=(Math.atan2(v-cy,u-cx)+TAU*2-a0)%TAU;if(a<a1-a0)h=Math.max(h,smooth(d,.0095,.0045)*.85*smooth(f,.18,.5));}
    let s=0;for(const {l,w} of glyphs)s=Math.max(s,smooth(seg(u,v,l),.0085,.004)*w);h=Math.max(h,s*.55*smooth(g,.28,.55));
    const old=smooth(g+(f-.5)*.4-h*.12,.40,.62);
    return {h:h*2.6+f*.9+g*1.2,c:blend(blend(scale.map(c=>c*(.75+f*.6+h*.55)),rust,old*.85),flake,smooth(f,.60,.8)*old*.6),r:lerp(.50,.93,old)-.10*h,m:lerp(.85,.15,old)};
  },{relief:.75,wrap:false});
}
// Window paper: mulberry fibre, a patch, and the light of one lamp standing low behind it.
if(wanted('paper')){
  const N=256,q=rng(12),lines=Array.from({length:110},()=>[q(),q(),q()*TAU,q.in(.05,.17),q()*.6]),C=Buffer.alloc(N*N*3),E=Buffer.alloc(N*N*3);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=(x+.5)/N,v=(y+.5)/N,g=fbm(u*5,v*5,2,4),f=fbm(u*40,v*40,6,2);let fibre=0;
    for(const [a,b,t,l,w] of lines){const dx=u-a,dy=v-b,s=dx*Math.cos(t)+dy*Math.sin(t);if(Math.abs(s)>l)continue;const d=Math.abs(-dx*Math.sin(t)+dy*Math.cos(t)+.006*Math.sin(s*17+w*30));fibre=Math.max(fibre,smooth(d,.005,.0008)*w);}
    const patch=u>.60&&u<.84&&v>.16&&v<.37?.84:1,stain=smooth(v+(g-.5)*.5,.78,1.02);
    const lamp=Math.exp(-(((u-.46)/.52)**2+((v-.66)/.50)**2)*1.15),glow=(.18+.95*lamp)*(.86+.28*g)*patch*(1-fibre*.28);
    const c=[.60,.52,.39].map(k=>k*(.80+.30*g+.08*f)*(patch<1?.93:1)*(1-.35*stain)*(1-fibre*.10)),e=[glow,glow*(.60+.14*lamp),glow*(.25+.17*lamp)];
    for(let k=0;k<3;k++){C[(y*N+x)*3+k]=Math.round(clamp(c[k])**(1/2.2)*255);E[(y*N+x)*3+k]=Math.round(clamp(e[k])**(1/2.2)*255);}
  }
  const raw=b=>sharp(b,{raw:{width:N,height:N,channels:3}});await save('paper_c',raw(C),84);await save('paper_e',raw(E),86);
}

// ------------------------------------------------------------ leaves, drawn
// Upper half: four hanging strands of willow. Lower half: eight thin sprays of an
// old broadleaf tree late in the year. 1024², colour bled under the alpha.
if(wanted('leaf_c')){
  let seed=20261225;const q=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;},r=(a,b)=>a+(b-a)*q();
  const hsl=(h,s,l)=>`hsl(${h.toFixed(1)} ${s.toFixed(1)}% ${l.toFixed(1)}%)`,out=[];
  const leaf=(x,y,a,l,w,h,s,v)=>{const c=Math.cos(a),d=Math.sin(a),P=(t,o)=>`${(x+c*l*t-d*w*o).toFixed(1)} ${(y+d*l*t+c*w*o).toFixed(1)}`;
    out.push(`<path d="M${P(0,0)}Q${P(.35,1)} ${P(1,0)}L${P(0,0)}" fill="${hsl(h,s,v*1.12)}"/><path d="M${P(0,0)}Q${P(.35,-1)} ${P(1,0)}L${P(0,0)}" fill="${hsl(h-3,s,v*.82)}"/><path d="M${P(0,0)}L${P(.9,0)}" stroke="${hsl(h+4,s*.8,v*1.4)}" stroke-width=".8"/>`);};
  const line=(pts,w,c)=>out.push(`<path d="M${pts.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  for(let k=0;k<4;k++)for(let s=0;s<5;s++){
    const x0=k*256+36+s*46+r(-10,10),end=r(330,500),sway=r(-16,16),ph=r(0,6),at=t=>[Math.max(k*256+18,Math.min(k*256+238,x0+sway*t*t+7*Math.sin(t*5+ph)*t)),4+t*end],pts=Array.from({length:22},(_,i)=>at(i/21));
    line(pts,2.2,hsl(48,28,30));let side=1;for(let t=r(.02,.06);t<1;t+=r(.018,.030)){side=-side;const [x,y]=at(t);if(q()<.12)continue;const h=r(50,74);leaf(x,y,Math.PI/2-side*r(.32,.72),r(26,40)*(1-.30*t),r(3.6,5.0),h,r(20,32),r(24,36));}
  }
  for(let j=0;j<2;j++)for(let k=0;k<4;k++){
    const ox=k*256,oy=512+j*256,full=[1,1,.8,.8,.55,.5,.32,.12][j*4+k],root=[ox+128,oy+250],tip=[ox+128+r(-14,14),oy+14],main=t=>[root[0]+(tip[0]-root[0])*t+6*Math.sin(t*4+k),root[1]+(tip[1]-root[1])*t];
    line(Array.from({length:12},(_,i)=>main(i/11)),3.4,hsl(28,20,20));let side=1;
    for(let t=.10;t<.99;t+=r(.055,.085)){side=-side;const b=main(t),a=-Math.PI/2+side*r(.72,1.02),l=(1-Math.abs(t-.42)*1.05)*r(82,112),tw=u=>[b[0]+Math.cos(a+u*.25*side)*l*u,b[1]+Math.sin(a+u*.25*side)*l*u];
      line(Array.from({length:6},(_,i)=>tw(i/5)),1.7,hsl(28,20,22));
      for(let u=.16,s2=1;u<=1.02;u+=r(.12,.17)){s2=-s2;if(q()>full)continue;const p=tw(u),old=q();leaf(p[0],p[1],a+s2*r(.45,.95),r(22,32),r(6.5,9),old<.5?r(58,76):old<.86?r(38,52):r(20,30),r(24,40),r(24,40));}}
  }
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">${out.join('')}</svg>`),{data,info}=await sharp(svg).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  // Empty pixels take the colour of their neighbourhood, so no dark rim when small.
  const flat=Buffer.alloc(info.width*info.height*3);for(let i=0;i<info.width*info.height;i++){const a=data[i*4+3]/255;for(let c=0;c<3;c++)flat[i*3+c]=data[i*4+c]*a;}
  const mask=Buffer.alloc(info.width*info.height);for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3];
  const raw={raw:{width:info.width,height:info.height,channels:3}},one={raw:{width:info.width,height:info.height,channels:1}};
  const wide=await sharp(flat,raw).blur(14).raw().toBuffer(),under=await sharp(mask,one).blur(14).toColourspace('b-w').raw().toBuffer();
  for(let i=0;i<mask.length;i++){const a=mask[i]/255,w=Math.max(1,under[i])/255;for(let c=0;c<3;c++)data[i*4+c]=Math.min(255,data[i*4+c]*(a>.02?1:0)*a+(1-a)*Math.min(110,wide[i*3+c]/w));}
  await save('leaf_c',sharp(data,{raw:{width:info.width,height:info.height,channels:4}}),84,{alphaQuality:88});
}
