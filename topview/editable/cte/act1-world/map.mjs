// The drawn map of the valley: ink and wash over the real ground, one point for every
// 0.4 m. Writes raw RGBA to the path given; the picture is packed as webp from there.
import fs from 'node:fs';
import zlib from 'node:zlib';
import {decodeWorld} from '../../../src/openworld/codec.mjs';
import {buildWorldCollision} from '../../../src/world3d-collision.mjs';
import {createCteMovement} from '../../../src/cte/movement.mjs';
import {worldLand} from '../../../src/openworld/land.mjs';

const home=new URL('../../../data/openworld/',import.meta.url),list=JSON.parse(fs.readFileSync(new URL('act1-world.json',home)));
const p=decodeWorld(new Uint8Array(zlib.gunzipSync(Buffer.concat(Array.from({length:list.parts},(_,i)=>fs.readFileSync(new URL(`act1-world.${i}.bin`,home)))))));
const c=buildWorldCollision(p,0,{prepareSweeps:false}),m=createCteMovement(p,c);
const W=1620,H=1120,S=.4,{nx,raw,road}=p.ground,ny=raw.length/nx;
const z=new Float32Array(raw.length);for(let i=0,v=0;i<raw.length;i++){v=i%nx?v+raw[i]:raw[i];z[i]=v/1000;}
const h=(x,y)=>z[Math.max(0,Math.min(ny-1,y))*nx+Math.max(0,Math.min(nx-1,x))];
// Water on a net of 0.8 m.
const w2=W/2,h2=H/2,wet=new Float32Array(w2*h2);
for(let j=0;j<h2;j++)for(let i=0;i<w2;i++){const f=c.support(Math.min(647,i*.8+.4),Math.min(447,j*.8+.4),Infinity,q=>q.landable);wet[j*w2+i]=f?m.waterDepth(f):1;}
const water=(x,y)=>{const u=Math.min(w2-1.01,Math.max(0,x/2-.5)),v=Math.min(h2-1.01,Math.max(0,y/2-.5)),i=u|0,j=v|0,a=u-i,b=v-j,g=(i,j)=>Math.min(.5,wet[j*w2+i]);
  return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b;};
const out=new Float32Array(W*H*3);
let s=7;const rnd=()=>((s=Math.imul(s^s>>>13,1274126177)+0x6D2B79F5|0)>>>0)/4294967296;
const noise=(()=>{const g=new Float32Array(256*256).map(rnd);return (x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,q=(i,j)=>g[(j&255)*256+(i&255)],u=a*a*(3-2*a),v=b*b*(3-2*b);return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v;};})();
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const paper=[214,199,165],low=[196,186,146],high=[168,154,128],ink=[44,42,38],stream=[104,128,130],way=[232,216,178];
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const e=h(x,y),dx=(h(x+2,y)-h(x-2,y))/(4*S),dy=(h(x,y+2)-h(x,y-2))/(4*S),slope=Math.hypot(dx,dy);
  let col=mix(low,high,Math.min(1,Math.max(0,e/54)));
  col=mix(col,paper,.35+.2*(noise(x/90,y/90)-.5)*2);
  // Light from the north-west, and ink where the ground breaks.
  const light=(-dx*-.62-dy*-.62+1)/Math.hypot(dx,dy,1);
  const shade=Math.min(1.16,Math.max(.62,.66+.4*light));col=col.map(v=>v*shade);
  col=mix(col,ink,Math.min(.55,Math.max(0,slope-.75)*.42)*(.75+.5*noise(x/3,y/7)));
  const line=e/4,near=Math.abs(line-Math.round(line))/Math.max(.02,slope*S/4);
  if(slope>.04&&near<.8)col=mix(col,ink,.13);
  const wd=water(x,y);
  const r=(road[Math.min(ny-1,y)*nx+Math.min(nx-1,x)]??1e4)/100;
  if(r<2.6&&wd<.1)col=mix(col,r>1.7?ink:way,r>1.7?.22:.74);
  if(wd>.05){const t=Math.min(1,(wd-.05)*6);col=mix(col,mix(stream,[72,96,104],Math.min(1,wd*1.6)),t*.92);if(t<.75)col=mix(col,ink,.3);}
  col=col.map(v=>v+(noise(x/1.7,y/1.7)-.5)*9);
  out.set(col,(y*W+x)*3);
}
const blot=(x,y,r,col,a)=>{for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){if(i<0||j<0||i>=W||j>=H)continue;const d=Math.hypot(i+.5-x,j+.5-y)/r;if(d>1)continue;const k=(j*W+i)*3,t=a*Math.min(1,(1-d)*2.4);for(let n=0;n<3;n++)out[k+n]+=(col[n]-out[k+n])*t;}};
const tint={pine:[62,74,56],cherry:[176,128,124],maple:[150,92,62],persimmon:[128,96,62],bamboo:[86,104,68],ginkgo:[176,146,74]};
for(const t of [...p.placements].sort((a,b)=>a.y-b.y)){
  const key=Object.keys(tint).find(k=>t.asset.includes(k)),x=t.x/S,y=t.y/S;
  if(key){const r=(key==='pine'?4.4:5)*(t.scale??1);blot(x+1.2,y+1.6,r,ink,.30);blot(x,y,r*.92,tint[key],.72);blot(x-1,y-1.2,r*.45,mix(tint[key],paper,.35),.5);}
  else if(/rock_large|erratic/.test(t.asset))blot(x,y,2.4,[112,106,96],.6);
  else if(/house|hut|shed|dangjip|shop|granary|inn|tavern-ruin|port-house|shrine$/.test(t.asset)&&!/hives/.test(t.asset)){
    const a=t.rotation??0,ca=Math.cos(a),sa=Math.sin(a),hw=(/house|shop|port/.test(t.asset)?8.5:5.4)*(t.scale??1),hd=hw*.68;
    for(let v=-hd-1;v<=hd+1;v+=.6)for(let u=-hw-1;u<=hw+1;u+=.6){const i=Math.round(x+u*ca-v*sa),j=Math.round(y+u*sa+v*ca),k=(j*W+i)*3;if(k<0||k>=out.length)continue;const edge=Math.abs(u)>hw-.4||Math.abs(v)>hd-.4,col=edge?ink:Math.abs(v)<.8?[70,62,54]:v<0?[122,106,84]:[98,84,68];for(let n=0;n<3;n++)out[k+n]=col[n];}
  }else if(/terrace_wall|town-wall|palisade/.test(t.asset))blot(x,y,2.6,ink,.7);
}
const rgb=Buffer.alloc(W*H*3);for(let i=0;i<rgb.length;i++)rgb[i]=Math.max(0,Math.min(255,out[i]));
fs.writeFileSync(process.argv[2],rgb);
