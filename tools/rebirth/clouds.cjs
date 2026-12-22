#!/usr/bin/env node
// Bakes the tiling cloud fields: R long cirrus streaks, G billows, B fine break-up.
const path=require('path'),sharp=require(path.resolve(__dirname,'../../node_modules/sharp'));
const N=1024,out=process.argv[2]||path.resolve(__dirname,'../../topview/assets/rebirth/sky/clouds.webp');
const hash=(x,y,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
function noise(x,y,px,py,s){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10);
 const w=(a,p)=>((a%p)+p)%p,a=hash(w(i,px),w(j,py),s),b=hash(w(i+1,px),w(j,py),s),c=hash(w(i,px),w(j+1,py),s),d=hash(w(i+1,px),w(j+1,py),s);
 return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,y,px,py,o,s,g=.5){let t=0,a=1,n=0;for(let k=0;k<o;k++){t+=a*noise(x*px,y*py,px,py,s+k);n+=a;a*=g;px*=2;py*=2;}return t/n;}
function billow(x,y,p,o,s){let t=0,a=1,n=0;for(let k=0;k<o;k++){t+=a*Math.abs(2*noise(x*p,y*p,p,p,s+k)-1);n+=a;a*=.52;p*=2;}return 1-t/n;}
const px=Buffer.alloc(N*N*3),f=[new Float32Array(N*N),new Float32Array(N*N),new Float32Array(N*N)];
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i/N,y=j/N,k=j*N+i;
 const wx=fbm(x,y,4,4,4,60)-.5,wy=fbm(x,y,4,4,4,70)-.5,X=x+wx*.16,Y=y+wy*.16;
 f[0][k]=fbm(X*1+wy*.05,Y+wx*.22,3,14,6,1,.56)*.75+fbm(X,Y,5,40,4,9)*.25;
 f[1][k]=fbm(X,Y,5,5,7,20,.52)*.62+billow(X+.13,Y,6,5,30)*.38;
 f[2][k]=billow(X*1,Y*1,22,4,40);}
for(let c=0;c<3;c++){const s=Float32Array.from(f[c]).sort(),lo=s[(N*N*.005)|0],hi=s[(N*N*.995)|0];for(let k=0;k<N*N;k++)px[k*3+c]=Math.max(0,Math.min(255,(f[c][k]-lo)/(hi-lo)*255));}
sharp(px,{raw:{width:N,height:N,channels:3}}).webp({quality:88,effort:5}).toFile(out).then(i=>console.log(out,i.size));
