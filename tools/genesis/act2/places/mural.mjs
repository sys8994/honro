#!/usr/bin/env node
// node tools/genesis/act2/places/mural.mjs <folder with node_modules>
// 진서문 천장화: a dragon turning in five-coloured cloud, seen by whoever stops
// under the arch and looks up. Drawn here, aged here → tex/mural_c.webp.
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const sharp=createRequire(path.resolve(process.argv[2],'x.js'))('sharp'),W=1024,H=1536;
let s=977;const q=()=>(s=(s*16807)%2147483647)/2147483647,lerp=(a,b,t)=>a+(b-a)*t;
const spine=[];for(let i=0;i<=220;i++){const t=i/220,a=t*Math.PI*3.5+.5,R=lerp(330,150,t);spine.push([W*.5+Math.cos(a)*R*(1-.15*t)+Math.sin(t*9)*24,H*lerp(.80,.36,t)+Math.sin(a)*R*.86]);}
const width=t=>t<.12?lerp(5,38,t/.12):t>.86?lerp(52,40,(t-.86)/.14):lerp(38,54,(t-.12)/.74);
const side=(k,o=1)=>spine.map((p,i)=>{const a=spine[Math.max(0,i-1)],b=spine[Math.min(220,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [p[0]-(b[1]-a[1])/l*width(i/220)*k*o,p[1]+(b[0]-a[0])/l*width(i/220)*k*o];});
const line=p=>'M'+p.map(v=>v.map(n=>n.toFixed(1)).join(' ')).join('L');
const L=side(1),R=side(-1),belly=side(-.35),out=[];
const cloud=(x,y,k,c)=>{let d='';for(let i=0;i<4;i++){const cx=x+(i-1.5)*46*k,cy=y+(i%2?-10:8)*k,r=(34+q()*12)*k;d+=`<g transform="translate(${cx} ${cy})">`;for(const [f,w] of [[1,c],[.74,'#d8cda9'],[.60,c],[.36,'#d8cda9'],[.22,c]])d+=`<circle r="${r*f}" fill="${w}"/>`;d+='</g>';}d+=`<path d="M${x-120*k} ${y+18*k}q${60*k} ${34*k} ${130*k} ${16*k}q${70*k} ${-14*k} ${170*k} ${10*k}q${-90*k} ${22*k} ${-150*k} ${26*k}q${-90*k} ${10*k} ${-150*k} ${-52*k}z" fill="${c}" stroke="#d8cda9" stroke-width="${4*k}"/>`;return d;};
const cols=['#7c3a2a','#355f58','#8a6a34','#3a4c66','#6d4a3e'];
for(let i=0;i<34;i++){const x=q()*W,y=q()*H,near=Math.min(...spine.map(p=>Math.hypot(p[0]-x,p[1]-y)));if(near<96)continue;out.push(cloud(x,y,.62+q()*.6,cols[i%5]));}
const body=`<path d="${line(L)}L${line([...R].reverse()).slice(1)}Z" fill="#2f6a66" stroke="#1b1712" stroke-width="7"/><path d="${line(belly)}L${line([...R].reverse()).slice(1)}Z" fill="#b99a5a"/>`;
let scales='';for(let i=6;i<214;i+=3){const p=spine[i],a=spine[i+1],w=width(i/220),ang=Math.atan2(a[1]-p[1],a[0]-p[0]);for(let k=0;k<4;k++){const o=lerp(.86,-.22,(k+(i%2)*.5)/4)*w,x=p[0]-Math.sin(ang)*o,y=p[1]+Math.cos(ang)*o;scales+=`<path d="M-9 -8Q8 -9 10 0Q8 9 -9 8" transform="translate(${x} ${y}) rotate(${ang*57.3})" fill="none" stroke="#173733" stroke-width="3.4"/><path d="M-6 -5Q4 -6 6 0" transform="translate(${x} ${y}) rotate(${ang*57.3})" fill="none" stroke="#8fb3a0" stroke-width="1.6"/>`;}
  if(i%6===0){const o=-w*.70;scales+=`<path d="M${p[0]-Math.sin(ang)*-w} ${p[1]+Math.cos(ang)*-w}L${p[0]-Math.sin(ang)*o*.5} ${p[1]+Math.cos(ang)*o*.5}" stroke="#7c5a2e" stroke-width="3"/>`;}
  if(i%5===1){const x=p[0]-Math.sin(ang)*w,y=p[1]+Math.cos(ang)*w;scales+=`<path d="M-13 0Q-6 26 -20 30Q8 26 13 0Z" transform="translate(${x} ${y}) rotate(${ang*57.3})" fill="#9a4a2c" stroke="#1b1712" stroke-width="3"/>`;}}
const leg=(i,s)=>{const p=spine[i],ang=Math.atan2(spine[i+1][1]-p[1],spine[i+1][0]-p[0])*57.3;let c='';for(let k=0;k<5;k++){const a=-60+k*32;c+=`<path d="M0 0q18 -12 34 0q8 6 3 15q-14 -14 -34 -6z" transform="translate(118 26) rotate(${a})" fill="#e2d3a6" stroke="#1b1712" stroke-width="3"/>`;}return `<g transform="translate(${p[0]} ${p[1]}) rotate(${ang+s*72}) scale(1 ${s})"><path d="M0 -26Q60 -40 84 -8Q96 12 124 14L122 38Q84 44 62 26Q30 26 0 26Z" fill="#2f6a66" stroke="#1b1712" stroke-width="6"/>${c}<path d="M40 -26q14 -30 -8 -44M62 -24q18 -22 6 -40" stroke="#9a4a2c" stroke-width="7" fill="none"/></g>`;};
const h=spine[220],pv=spine[214],ha=Math.atan2(h[1]-pv[1],h[0]-pv[0])*57.3;
const head=`<g transform="translate(${h[0]} ${h[1]}) rotate(${ha}) scale(1.34)">
<path d="M-40 -34Q-96 -72 -150 -52M-40 -20Q-110 -40 -160 -12M-40 26Q-100 60 -150 44M-36 38Q-80 86 -128 84" stroke="#9a4a2c" stroke-width="11" fill="none" stroke-linecap="round"/>
<path d="M-26 -30Q-50 -84 -104 -104M-60 -72Q-66 -96 -88 -118" stroke="#d9c48c" stroke-width="10" fill="none" stroke-linecap="round"/>
<path d="M-46 -38Q0 -62 44 -34Q82 -36 104 -18Q112 -2 92 4L44 6L96 20Q88 38 46 32Q-6 52 -46 38Z" fill="#2f6a66" stroke="#1b1712" stroke-width="6"/>
<path d="M44 6L98 6L94 18Z" fill="#8c2f22"/><path d="M56 6l5 9l5 -9M72 6l5 8l5 -8" fill="#efe5c4" stroke="#1b1712" stroke-width="1.5"/>
<circle cx="24" cy="-20" r="14" fill="#efe5c4" stroke="#1b1712" stroke-width="5"/><circle cx="27" cy="-19" r="5.5" fill="#15110d"/>
<path d="M6 -40Q24 -52 46 -36" stroke="#9a4a2c" stroke-width="8" fill="none"/><path d="M96 -14Q140 -34 176 -2M92 -8Q132 2 150 38" stroke="#d9c48c" stroke-width="5" fill="none"/></g>`;
const pearl=`<g transform="translate(${W*.86} ${H*.31})"><circle r="40" fill="#c9a24e" stroke="#1b1712" stroke-width="5"/><path d="M0 -40Q26 0 0 40Q-26 0 0 -40" fill="#9a4a2c"/><path d="M-20 -46Q-46 -92 -16 -128M12 -44Q36 -82 18 -116M42 -20Q84 -48 92 -88" stroke="#9a4a2c" stroke-width="10" fill="none" stroke-linecap="round"/></g>`;
const boards=Array.from({length:16},(_,i)=>`<path d="M${i*W/15+q()*4} 0V${H}" stroke="#0d0a07" stroke-width="${2+q()*3}" opacity=".55"/>`).join('');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#4a2f25"/>${out.join('')}${leg(52,1)}${leg(84,-1)}${leg(150,1)}${leg(172,-1)}${body}${scales}${head}${pearl}<rect x="16" y="16" width="${W-32}" height="${H-32}" fill="none" stroke="#355f58" stroke-width="26"/><rect x="34" y="34" width="${W-68}" height="${H-68}" fill="none" stroke="#c9a24e" stroke-width="5"/>${boards}</svg>`;
// Three hundred winters: soot from torches, flaked paint, water that came through.
const px=await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
const grid=(n)=>{const g=Float32Array.from({length:(n+2)*(n+2)},q);return (u,v)=>{const x=u*n,y=v*n,i=x|0,j=y|0,f=x-i,h2=y-j,a=f*f*(3-2*f),b=h2*h2*(3-2*h2),G=(p,r)=>g[r*(n+2)+p];return lerp(lerp(G(i,j),G(i+1,j),a),lerp(G(i,j+1),G(i+1,j+1),a),b);};},n1=grid(5),n2=grid(23),n3=grid(120),n4=grid(400);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/W,v=y/H,i=(y*W+x)*3,f=n1(u,v)*.45+n2(u,v)*.35+n3(u,v)*.2,flake=n2(v,u)*.4+n3(u,v)*.35+n4(u,v)*.25>.655+.06*n1(v,u)?1:0,soot=.62+.55*f;for(let c=0;c<3;c++){let k=px[i+c]*soot;k=lerp(k,(k+[96,84,70][c])/2,.30);if(flake)k=lerp(k,[104,88,70][c]*(.7+.5*n4(u,v)),.75);px[i+c]=Math.min(255,k*.96);}}
await sharp(px,{raw:{width:W,height:H,channels:3}}).resize(768,1152).webp({quality:84}).toFile(fileURLToPath(new URL('../../../../topview/assets/rebirth/act2/places/tex/mural_c.webp',import.meta.url)));
