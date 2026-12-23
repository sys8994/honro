#!/usr/bin/env node
// Bakes the 360° far mountain panorama used by the REBIRTH sky.
// R = low sun light on the slope, G = sky light + forest texture, B = encoded distance (255 = open sky).
// node tools/rebirth/panorama.cjs [out.webp]
const path=require('path');
const sharp=require(path.resolve(__dirname,'../../node_modules/sharp'));
const out=process.argv[2]||path.resolve(__dirname,'../../topview/assets/rebirth/sky/mountains.webp');
const W=8192,H=704,LOW=-3,HIGH=17,NEAR=230,FAR=14000,EYE=24;
// The first kilometre belongs to the painted ranks of m1/vista.mjs. NEAR stays
// the zero of the distance code that the sky shader reads.
const FIRST=1050;
const sun=[-.72*Math.cos(.24),-.69*Math.cos(.24),Math.sin(.24)*1.5];{const l=Math.hypot(...sun);sun.forEach((v,i)=>sun[i]=v/l);}
function hash(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;}
// value noise with analytic derivative (quintic)
const nd=new Float64Array(3);
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;
 const u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10),du=30*f*f*(f*(f-2)+1),dv=30*g*g*(g*(g-2)+1);
 const a=hash(i,j,s),b=hash(i+1,j,s),c=hash(i,j+1,s),d=hash(i+1,j+1,s),k1=b-a,k2=c-a,k3=a-b-c+d;
 nd[0]=a+k1*u+k2*v+k3*u*v;nd[1]=du*(k1+k3*v);nd[2]=dv*(k2+k3*u);return nd[0];}
const lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
// Erosion-style fbm: octaves lose strength on steep ground, so ridges stay crisp and valleys fill.
function relief(x,y){let sx=x/4200,sy=y/4200,amp=1,sum=0,dx=0,dy=0,norm=0;
 const wx=noise(sx*.7+9,sy*.7-4,11)-.5,wy=noise(sx*.7-3,sy*.7+7,12)-.5;sx+=wx*.9;sy+=wy*.9;
 for(let o=0;o<9;o++){noise(sx,sy,20+o);let n=nd[0],a=nd[1],b=nd[2];
  // rounded crest: |x| -> sqrt(x²+e) keeps the slope continuous, so erosion never tears the ground
  const q=2*n-1,m=Math.sqrt(q*q+.012),r=1.006-m,sg=-2*q/m;const ridge=o<4?.62:.25;n=lerp(n,r,ridge);a*=lerp(1,sg,ridge);b*=lerp(1,sg,ridge);
  dx+=a*amp*.5;dy+=b*amp*.5;sum+=amp*n/(1+.55*(dx*dx+dy*dy));norm+=amp;amp*=.47;
  const tx=sx*1.6-sy*1.2,ty=sx*1.2+sy*1.6;sx=tx+3.1;sy=ty-1.7;}
 return sum/norm;}
function ridge(x,y,s,seed){let sum=0,amp=1,f=1/s,n=0;
 for(let o=0;o<6;o++){noise(x*f+seed*3.7,y*f-seed*2.1,seed+o);const q=2*nd[0]-1,m=1.01-Math.sqrt(q*q+.02);
  sum+=amp*(o<2?m*m*1.15:lerp(nd[0],m,.4));n+=amp;amp*=.44;f*=2.07;const t=x*.8-y*.6;y=x*.6+y*.8;x=t;}
 return sum/n;}
// The two summits the pass looks out on, and one behind the inn's valley.
// Bearing from north, distance, height and breadth in metres.
const peaks=[[-15,6400,760,1250,91],[-27,7600,560,1500,92],[33,8200,640,1700,93],[52,6900,420,1500,94],[197,7400,620,1700,95],[158,8600,560,1900,96]].map(([b,r,h,w,k])=>({c:Math.sin(b*Math.PI/180),s:-Math.cos(b*Math.PI/180),r,h,w,k}));
function height(x,y,r){
 // Ranks of overlapping ridges: near wooded spurs, foothills, the main range, the far watershed.
 let h=relief(x*2,y*2)*18*sm(150,700,r)-sm(150,500,r)*9;
 h+=sm(420,1100,r)*(ridge(x,y,980,31)*175-62)*(1-.35*sm(2500,5000,r));
 h+=sm(1500,3400,r)*(ridge(x,y,2300,57)*560-190);
 h+=sm(4200,8200,r)*(ridge(x,y,4300,83)*1550-420);
 for(const p of peaks){const u=(x*p.c+y*p.s-p.r)/p.w,v=(y*p.c-x*p.s)/p.w,d=Math.hypot(u,v);if(d>2.6)continue;
  // A crowned massif: steep shoulders, broken along its own ridge lines.
  h+=p.h*Math.exp(-Math.pow(d,1.35)*1.5)*(.62+.62*ridge(x,y,p.w*.62,p.k));}
 return h;}
const FN=Math.log(NEAR),FS=Math.log(FIRST),FF=Math.log(FAR);
function trees(x,y,r){ // conifer crowns, only where a crown covers pixels
 const k=1-sm(2600,5200,r);if(k<=0)return 0;
 const s=7.2,i=Math.floor(x/s),j=Math.floor(y/s);let best=0;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const p=i+a,q=j+b,cx=(p+.2+.6*hash(p,q,3))*s,cy=(q+.2+.6*hash(p,q,4))*s,hh=6+8*hash(p,q,5),w=2.6+2.2*hash(p,q,6);
  const d=Math.hypot(x-cx,y-cy)/w;if(d<1){const h=hh*(1-d*d)**.7;if(h>best)best=h;}}
 return best*k;}
const px=Buffer.alloc(W*H*3);for(let i=2;i<px.length;i+=3)px[i]=255;
const STEPS=2200;
for(let c=0;c<W;c++){
 const a=(c+.5)/W*Math.PI*2-Math.PI,ca=Math.cos(a),sa=Math.sin(a);let top=H; // rows counted from the top
 let prevE=-90;
 for(let k=0;k<STEPS&&top>0;k++){
  const r=Math.exp(lerp(FS,FF,(k+hash(c,k,77)*.5)/STEPS)),x=ca*r,y=sa*r;
  const g=height(x,y,r),t=trees(x,y,r),e=Math.atan2(g+t-EYE,r)*180/Math.PI;
  if(e<=prevE)continue;prevE=e;
  const row=Math.max(0,Math.ceil((HIGH-e)/(HIGH-LOW)*H));if(row>=top)continue;
  const d=Math.max(4,r*.004),gx=(height(x+d,y,r)-g)/d,gy=(height(x,y+d,r)-g)/d,l=1/Math.hypot(gx,gy,1);
  let nx=-gx*l,ny=-gy*l,nz=l;
  const lit=Math.max(0,nx*sun[0]+ny*sun[1]+nz*sun[2]);
  const crown=t>0?Math.min(1,t/12):0,near=1-sm(2600,5200,r);
  const tex=lerp(.82+.3*noise(x/90,y/90,40),.38+.85*crown,near)*(.8+.4*noise(x/26,y/26,41));
  const slope=1-nz,sky=(.55+.45*nz)*tex*(1-slope*.25);
  const R=Math.min(255,255*lit*(.45+.55*tex)),G=Math.min(255,170*sky),B=Math.min(250,Math.round(250*(Math.log(r)-FN)/(FF-FN)));
  // Under the first rank there is no more ground to draw: let it go flat, not streaky.
  const last=top===H?1:0;
  for(let q=row;q<top;q++){const i=(q*W+c)*3,f=Math.min(1,(q-row)/18),g=last*Math.min(1,(q-row)/7);px[i]=lerp(R*lerp(1,.8,f*near),46,g);px[i+1]=lerp(G*lerp(1,.72,f*near),52,g);px[i+2]=B;}
  top=row;
 }
}
sharp(px,{raw:{width:W,height:H,channels:3}}).webp({nearLossless:true,quality:40,effort:5}).toFile(out).then(i=>console.log(out,i.width,i.height,(i.size/1e6).toFixed(2)+' MB'));
