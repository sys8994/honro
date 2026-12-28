#!/usr/bin/env node
// node tools/genesis/act2/places/textures.mjs <folder with node_modules>
// The few pictures the act 2 places need beyond those of props/props.glb.
// Stone, thatch, bark, jar glaze, needles and moss are resized from pictures the
// repository already holds (their sources: topview/assets/rebirth/SOURCES.md);
// iron, the sealed plate, window paper, leaves and flowers are drawn here.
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

// Drawn sprays: empty pixels take the colour of their neighbourhood, so no dark rim when small.
async function sprays(name,out,limit=110){
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">${out.join('')}</svg>`),{data,info}=await sharp(svg).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const flat=Buffer.alloc(info.width*info.height*3);for(let i=0;i<info.width*info.height;i++){const a=data[i*4+3]/255;for(let c=0;c<3;c++)flat[i*3+c]=data[i*4+c]*a;}
  const mask=Buffer.alloc(info.width*info.height);for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3];
  const raw={raw:{width:info.width,height:info.height,channels:3}},one={raw:{width:info.width,height:info.height,channels:1}};
  const wide=await sharp(flat,raw).blur(14).raw().toBuffer(),under=await sharp(mask,one).blur(14).toColourspace('b-w').raw().toBuffer();
  for(let i=0;i<mask.length;i++){const a=mask[i]/255,w=Math.max(1,under[i])/255;for(let c=0;c<3;c++)data[i*4+c]=Math.min(255,data[i*4+c]*(a>.02?1:0)*a+(1-a)*Math.min(limit,wide[i*3+c]/w));}
  await save(name,sharp(data,{raw:{width:info.width,height:info.height,channels:4}}),84,{alphaQuality:88});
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
  await sprays('leaf_c',out);
}
// What grows above the clouds. Upper half: two sprays of mountain cherry in full
// flower. Then four of young maple; then azalea twice, white asters, wild iris.
if(wanted('garden_c')){
  let seed=20261517;const q=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;},r=(a,b)=>a+(b-a)*q();
  const hsl=(h,s,l)=>`hsl(${((h%360)+360).toFixed(1)%360} ${s.toFixed(1)}% ${l.toFixed(1)}%)`,out=[],n1=v=>v.toFixed(1);
  const line=(pts,w,c)=>out.push(`<path d="M${pts.map(p=>p.map(n1).join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  const leaf=(x,y,a,l,w,h,s,v)=>{const c=Math.cos(a),d=Math.sin(a),P=(t,o)=>`${n1(x+c*l*t-d*w*o)} ${n1(y+d*l*t+c*w*o)}`;
    out.push(`<path d="M${P(0,0)}Q${P(.4,1)} ${P(1,0)}L${P(0,0)}" fill="${hsl(h,s,v*1.12)}"/><path d="M${P(0,0)}Q${P(.4,-1)} ${P(1,0)}L${P(0,0)}" fill="${hsl(h-3,s,v*.86)}"/>`);};
  // Five petals, seen a little from one side.
  const flower=(x,y,R,{turn=q()*6.28,tilt=r(.62,1),axis=q()*6.28,petal,heart,notch=.16,wide=.62,n=5,stamens=0,dust})=>{
    const ca=Math.cos(axis),sa=Math.sin(axis),at=(a,d)=>{const u=Math.cos(a)*d,v=Math.sin(a)*d*tilt;return [x+(u*ca-v*sa)*R,y+(u*sa+v*ca)*R];},w=6.283/n*wide;
    for(let i=0;i<n;i++){const a=turn+i/n*6.283,[p0,p1,p2,p3,p4,p5,p6]=[at(a,.04),at(a-w*.95,.55),at(a-w*.62,1.02),at(a,1-notch),at(a+w*.62,1.02),at(a+w*.95,.55),at(a,.62)],s=p=>p.map(n1).join(' ');
      out.push(`<path d="M${s(p0)}Q${s(p1)} ${s(p2)}L${s(p3)}L${s(p4)}Q${s(p5)} ${s(p0)}Z" fill="${petal(i)}" stroke="${heart(.55)}" stroke-width="${n1(R*.022)}" stroke-opacity=".5"/>`);
      const [h0,h1,h2]=[at(a-w*.5,.40),at(a,.60),at(a+w*.5,.40)];out.push(`<path d="M${s(p0)}L${s(h0)}Q${s(h1)} ${s(h2)}Z" fill="${heart(1)}" fill-opacity=".62"/>`);}
    for(let i=0;i<stamens;i++){const a=q()*6.28,p=at(a,r(.20,.42));line([at(0,0),p],R*.028,heart(.8));out.push(`<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(R*.045)}" fill="${dust}"/>`);}
  };
  for(let k=0;k<2;k++){
    const ox=k*512,root=[ox+256,500],main=t=>[root[0]+Math.sin(t*3+k)*26*t,root[1]-t*440],spots=[];
    line(Array.from({length:12},(_,i)=>main(i/11)),8,hsl(14,22,22));let side=1;
    for(let t=.10;t<1;t+=r(.075,.11)){side=-side;const b=main(t),a=-Math.PI/2+side*r(.75,1.15),l=(1-Math.abs(t-.48)*1.05)*r(170,215),tw=u=>[b[0]+Math.cos(a+u*.3*side)*l*u,b[1]+Math.sin(a+u*.3*side)*l*u];
      line(Array.from({length:6},(_,i)=>tw(i/5)),3.4,hsl(14,22,24));for(let u=.2;u<=1.04;u+=r(.13,.19)){const p=tw(u);for(let j=0;j<3;j++)spots.push([p[0]+r(-26,26),p[1]+r(-26,26)]);}}
    for(let j=0;j<10;j++)spots.push([ox+256+r(-60,60),r(40,150)]);
    // Bronze young leaves come with the flowers.
    for(const [x,y] of spots)if(q()<.20)leaf(x,y,r(0,6.28),r(34,52),r(9,13),r(16,34),r(38,52),r(38,50));
    for(const [x,y] of spots){const cx=Math.max(ox+34,Math.min(ox+478,x)),cy=Math.max(34,Math.min(480,y)),pale=r(88,95),blush=r(336,350);
      flower(cx,cy,r(23,33),{petal:i=>hsl(blush,r(50,74),pale-3.5+r(-4,2)),heart:v=>hsl(blush-8,58,79-10*v),stamens:7,dust:hsl(44,82,62)});}
  }
  for(let k=0;k<4;k++){
    const ox=k*256,oy=512,root=[ox+128,oy+250],main=t=>[root[0]+Math.sin(t*3+k*2)*12*t,root[1]-t*226];line(Array.from({length:8},(_,i)=>main(i/7)),3,hsl(20,26,30));
    const spots=[];for(let t=.14,side=1;t<=1.01;t+=r(.09,.13)){side=-side;const b=main(t),a=-Math.PI/2+side*r(.8,1.2),l=(1-Math.abs(t-.5)*1.1)*r(78,104),tw=u=>[b[0]+Math.cos(a)*l*u,b[1]+Math.sin(a)*l*u];line([b,tw(1)],1.6,hsl(20,28,34));for(let u=.3;u<=1.05;u+=.34)spots.push([...tw(u),a]);}
    for(const [x0,y0,a] of spots){const x=Math.max(ox+24,Math.min(ox+232,x0)),y=Math.max(oy+24,Math.min(oy+236,y0)),R=r(21,29),turn=a+r(-.5,.5),h=q()<.06?r(24,40):r(72,94),v=r(40,56);
      // Seven narrow lobes, the middle one longest.
      for(let i=-3;i<=3;i++)leaf(x,y,turn+i*.52,R*(1-Math.abs(i)*.16),R*.20,h+i,r(46,58),v+r(-4,4));}
  }
  for(let k=0;k<2;k++){
    const ox=k*256,oy=768,spots=[];for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*.36+r(-.08,.08),l=r(150,205),tip=[ox+128+Math.cos(a)*l*.62,oy+250+Math.sin(a)*l];line([[ox+128,oy+252],[ox+128+Math.cos(a)*l*.25,oy+250+Math.sin(a)*l*.5],tip],3,hsl(18,24,28));for(let j=0;j<7;j++)spots.push([tip[0]+r(-46,46),tip[1]+r(-30,58)]);}
    for(const [x,y] of spots)leaf(Math.max(ox+20,Math.min(ox+236,x)),Math.max(oy+20,y),r(-3,.2),r(24,38),r(7,10),r(84,104),r(38,50),r(30,42));
    for(const [x,y] of spots)if(q()<.86){const h=r(322,334);flower(Math.max(ox+28,Math.min(ox+228,x)),Math.max(oy+28,Math.min(oy+226,y)),r(19,27),{notch:-.06,wide:.60,petal:()=>hsl(h,r(46,60),r(64,75)),heart:v=>hsl(h-4,56,64-13*v),stamens:5,dust:hsl(330,40,40)});}
  }
  {const ox=512,oy=768;for(let i=0;i<11;i++){const x=ox+128+r(-34,34),top=[ox+r(30,226),oy+r(30,120)],bend=[(x+top[0])/2+r(-14,14),oy+180];line([[x,oy+254],bend,top],2.6,hsl(92,34,32));for(let j=0;j<4;j++)leaf(lerp(x,bend[0],j/4),oy+250-j*22,r(-2.8,-.3),r(20,34),r(4,7),r(84,100),40,r(30,42));
    flower(...top,r(17,24),{n:13,wide:.52,notch:-.05,petal:()=>hsl(300,r(4,16),r(92,97)),heart:v=>hsl(52,70,74),stamens:0});out.push(`<ellipse cx="${n1(top[0])}" cy="${n1(top[1])}" rx="6.4" ry="5.6" fill="${hsl(46,88,56)}"/>`);}}
  {const ox=768,oy=768;for(let i=0;i<13;i++)leaf(ox+128+r(-50,50),oy+254,-Math.PI/2+r(-.42,.42),r(110,215),r(7,11),r(92,112),r(30,42),r(30,42));
    for(let i=0;i<7;i++){const x=ox+r(40,216),y=oy+r(36,110),b=[ox+128+r(-20,20),oy+252];line([b,[(b[0]+x)/2,oy+170],[x,y+16]],3,hsl(98,32,34));flower(x,y,r(24,30),{n:3,wide:.50,notch:-.18,turn:1.57+r(-.2,.2),tilt:.86,axis:0,petal:()=>hsl(r(252,266),r(48,62),r(58,68)),heart:v=>hsl(48,74,72)});flower(x,y-6,r(13,17),{n:3,wide:.36,notch:-.2,turn:-1.57,tilt:1,axis:0,petal:()=>hsl(262,56,r(70,78)),heart:v=>hsl(258,50,62)});}}
  await sprays('garden_c',out,205);
}
// Old plum in the cold: four crooked black twigs, single flowers and round buds
// set straight on the wood, more air than white.
if(wanted('plum_c')){
  let seed=20261228;const q=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;},r=(a,b)=>a+(b-a)*q(),out=[],n1=v=>v.toFixed(1);
  const line=(pts,w,c)=>out.push(`<path d="M${pts.map(p=>p.map(n1).join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  const flower=(x,y,R)=>{
    const turn=q()*6.28,tilt=r(.62,1),axis=q()*6.28,ca=Math.cos(axis),sa=Math.sin(axis),at=(a,d)=>{const u=Math.cos(a)*d,v=Math.sin(a)*d*tilt;return [x+(u*ca-v*sa)*R,y+(u*sa+v*ca)*R];};
    for(let i=0;i<5;i++){const c=at(turn+i*1.2566,.60),v=r(86,95);out.push(`<ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="${n1(R*.47)}" ry="${n1(R*.47*(.6+.4*tilt))}" transform="rotate(${n1(axis*57.3)} ${n1(c[0])} ${n1(c[1])})" fill="hsl(${n1(r(50,75))} 16% ${n1(v)}%)" stroke="hsl(80 10% 66%)" stroke-width="1"/>`);}
    out.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(R*.20)}" fill="hsl(82 30% 62%)"/>`);
    for(let i=0;i<9;i++){const a=q()*6.28,p=at(a,r(.30,.56));line([[x,y],p],1.1,'hsl(70 22% 74%)');out.push(`<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="1.9" fill="hsl(44 66% 58%)"/>`);}
  };
  for(let k=0;k<4;k++){
    const ox=k%2*512,oy=(k>>1)*512,spots=[],keep=([x,y])=>[Math.max(ox+30,Math.min(ox+482,x)),Math.max(oy+30,Math.min(oy+500,y))];
    const grow=(p,a,l,w,deep)=>{let d=a;const pts=[p],steps=Math.max(3,l/34|0);for(let i=0;i<steps;i++){d+=r(-.34,.34);let to=[p[0]+Math.cos(d)*l/steps,p[1]+Math.sin(d)*l/steps];if(keep(to).some((v,n)=>v!==to[n])){if(i)break;d=Math.atan2(oy+230-p[1],ox+256-p[0]);to=[p[0]+Math.cos(d)*l/steps,p[1]+Math.sin(d)*l/steps];}pts.push(p=to);
        if(w<8&&q()<.62)spots.push([p[0]+r(-9,9),p[1]+r(-9,9)]);
        if(deep&&q()<.66)grow(p,d+(q()<.5?-1:1)*r(.6,1.15),l*r(.34,.56),w*.55,deep-1);}
      line(pts,w,`hsl(18 14% ${n1(r(13,19))}%)`);};
    grow([ox+256,oy+506],-Math.PI/2+r(-.2,.2),430,8.5,2);
    for(const [x,y] of spots){const c=q();if(c<.66)flower(...keep([x,y]),r(17,25));else if(c<.9)out.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r(5,8.5))}" fill="hsl(60 14% ${n1(r(76,90))}%)"/><circle cx="${n1(x)}" cy="${n1(y+5)}" r="4" fill="hsl(350 30% 34%)"/>`);}
  }
  await sprays('plum_c',out,205);
}
