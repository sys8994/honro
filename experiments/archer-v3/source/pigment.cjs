// Texture synthesis for the hand-sculpted mesh. The atlas spans one
// continuous surface under the jaw. No light direction is painted on the
// hidden side. The right cheek's scar remains unilateral.
const {PNG}=require('pngjs'), fs=require('fs')
const src=PNG.sync.read(fs.readFileSync('brief/references/portrait.png'))
const {grid,n,m}=JSON.parse(fs.readFileSync(0,'utf-8'))
const W=1024,H=1024,out=new PNG({width:W,height:H})
const clamp=t=>Math.max(0,Math.min(1,t))
function ramp(a,b,t){t=clamp((t-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a*(1-t)+b*t
function get(x,y,k){
 x-=.5;y-=.5
 const i=Math.floor(x),j=Math.floor(y),p=(j*src.width+i)*4+k,q=p+src.width*4
 return mix(mix(src.data[p],src.data[p+4],x-i),mix(src.data[q],src.data[q+4],x-i),y-j)
}
function g(x,y,k){
 const i=Math.floor(x),j=Math.floor(y),p=(j*n+i),q=p+n
 return mix(mix(grid[p][k],grid[p+1][k],x-i),mix(grid[q][k],grid[q+1][k],x-i),y-j)
}
function linear(a,t){
 for(let i=1;i<a.length;i++)if(t<=a[i][0]){
  const [x0,y0]=a[i-1],[x1,y1]=a[i]
  return mix(y0,y1,clamp((t-x0)/(x1-x0)))
 }
 return a.at(-1)[1]
}
const jaw=[[370,380],[398,387],[411,406],[427,441],[437,450],[460,463],[485,477],[507,488],[525,496],[544,499],[559,498],[579,492]]
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const s=(n-1)*clamp((i-2)/(W-5))*(1-1e-8), t=(m-1)*clamp((j-2)/(H-5))*(1-1e-8)
 const x=g(s,t,0),h=g(s,t,1),X=Math.abs(x),f=(n-1)/2-Math.abs(s-(n-1)/2)
 let u=g(f,t,2),v=g(f,t,3)
 const limit=linear(jaw,u)
 const d=v-382+.64*(u-449), scar=ramp(433,448,u)*ramp(513,495,u)*ramp(15,6,Math.abs(d))
 const k=4*(j*W+i)
 const skull=ramp(54,94,h),under=ramp(-97,-111,h)
 for(let c=0;c<3;c++){
   const base=[193,143,112][c], shade=[144,96,72][c]
   let skin=get(u,v,c)
   if(x>0){
     const clean=mix(get(u,v-d-8,c),get(u,v-d+9,c),clamp((d+8)/17))
     skin=mix(skin,clean,scar*.82)
   }
   const p=ramp(0,8,X)*ramp(19,6,X)*ramp(-21,-32,h)*ramp(-47,-39,h)
   if(x>0)skin=mix(skin,get(568+.73*X,v-1.5,c),p*.38)
   const lip=ramp(-43,-58,h)*ramp(-76,-68,h)*ramp(32,24,X)
   if(x>0){
     const u2=linear([[0,559],[5,566],[10,572],[15,577],[20,581],[25,585],[32,591]],X)
     skin=mix(skin,get(u2,v-.27*X,c)*1.06,ramp(1,10,X)*.69*lip)
   }
   // The thin foreground locks are separate geometry. Minimise duplicate
   // strands at the source hairline and retain the edge of the brows.
   const underHair=ramp(56,73,X)*ramp(-40,0,h)
   const temple=ramp(47,66,X)*ramp(47,12,h)*ramp(-55,-33,h)
   const line=ramp(23,35,h)*ramp(63,52,h)
   const cleanhair=ramp(30,108,base-skin)
   const arch=15+5*ramp(22,50,X)
   const clean=ramp(arch,arch+8,h)*(1-.87*ramp(54,67,X))
   const strand=ramp(6,49,X)*ramp(66,49,X)*ramp(2,13,h)*ramp(22,16,h)
   const texture=Math.sin(.91*X+1.37*h)+Math.cos(.7*h-1.2*X)+Math.sin(2.7*X+.48*h)
   const tone=.984-.18*ramp(20,68,X)-.23*ramp(21,62,h)+.04*Math.sin(.17*x-.03*h)+.012*texture
   skin=mix(skin,base*tone,clean*.9)
   if(x>0)skin=mix(skin,shade,.23*ramp(28,54,X)*ramp(66,59,X)*ramp(-9,-24,h)*ramp(-44,-29,h))
   if(X<16 && Math.abs(h+49)<12)skin=mix(skin,base*.92,.27*ramp(11,4,Math.abs(h+49))*ramp(15,3,X))
   skin=mix(skin,shade,temple*.69)
   const edge=Math.max(ramp(limit-16,limit-3,v)*ramp(-32,-65,h),ramp(61,76,X)*ramp(-14,-48,h),under)
   const beard=1-.085*ramp(-61,-91,h)
   skin=mix(skin,base*beard,edge*.84)
   skin=mix(skin,shade,ramp(60,78,X)*.72)
   skin=mix(skin,[105,72,54][c],under*.79)
   skin=mix(skin,[40,33,29][c],Math.max(skull,.7*underHair))
   const mid=ramp(-50,-21,h)*ramp(23,14,h)*ramp(35,14,X)
   skin=mix(skin,base,.082*mid)
   out.data[k+c]=Math.min(255,Math.max(1,skin*(1-.038*ramp(1,42,x))))
 }
 out.data[k+3]=255
}
fs.writeFileSync('portrait-atlas.png',PNG.sync.write(out))
// Low-contrast directional brush texture. Every flyaway has its own cross
// section. The texture contributes the finer variation between fibres.
const tuft=new PNG({width:512,height:512})
for(let j=0;j<512;j++)for(let i=0;i<512;i++){
 const v=j/512*Math.PI*2, u=i/512*Math.PI*2+.032*Math.sin(v*2)+.019*Math.sin(v+3*i/512*Math.PI*2)
 let t=1+.17*Math.sin(u*9+Math.sin(2*v))+.08*Math.sin(u*4-v)+.09*Math.sin(28*u+.42*Math.sin(3*v))+.06*Math.cos(81*u+Math.cos(v))
 for(let j=0;j<9;j++)t+=.053*Math.sin((51+j*13)*u+Math.cos(v+j)*Math.sin(j)*2+j*7)
 t+=.78*Math.pow(Math.max(0,Math.cos(u*23+Math.sin(v*2))),20)*Math.max(0,Math.sin(5*v+9*u))
 const k=(j*512+i)*4
 ;[47,44,44].forEach((c,l)=>tuft.data[k+l]=Math.round(c*t))
 tuft.data[k+3]=255
}
fs.writeFileSync('fibre.png',PNG.sync.write(tuft))
