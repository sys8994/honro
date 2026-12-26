// act2-stone-gate: a slab hung in a slot of the living rock, and the stone that
// lifts it by falling. Opening 7 x 8 m. Origin: middle of the sill, front face z=0.
import {abs,clamp,facets,fbm,lerp,max,min,noise,slab,smax,smin,step} from './field.mjs';
import {carve} from './carve.mjs';
import {three,tile} from './stone.mjs';
import * as P from './parts.mjs';
import {writeGLB} from './glb.mjs';

export const gate={open:[7,8],slot:-1.35,lift:5.4,channel:5.55,drop:7.1,wheel:[12.15,-.16],boss:6.27};
const box=(x,y,z,ax,bx,ay,by,az,bz,r=.06)=>slab(x-(ax+bx)/2,y-(ay+by)/2,z-(az+bz)/2,(bx-ax)/2,(by-ay)/2,(bz-az)/2,r);
const wob=(x,y,z,k,a)=>(noise(x*k,y*k,z*k)-.5)*a;
// The face of rock, cut square only where it had to be.
export function frame(x,y,z){
  const wx=x+(noise(x*.2,y*.2,3)-.5)*1.6,wy=y+(noise(x*.2,y*.2,17)-.5)*1.6;
  const edge=abs(x-.55)-8.6-(facets(y/3.4,z/2.6,5)-.5)*1.5-(fbm(y*.3,z*.3,7,3)-.5)*1.6,top=y-15.7-(facets(x/3.4,z/2.6,9)-.5)*2.2+.09*max(0,abs(x-.5)-4)**1.5;
  const wide=max(abs(x)-3.5,y-8,0),raw=step(max(abs(x-.6)-5.9,y-10.6),-.4,1.6);
  let face=z-lerp(.0,(facets(wx/3.1,wy/3.6,21)-.42)*2.2+(facets(wx/1.3,wy/1.5,25)-.5)*.6,raw)-(facets(x/1.9,y/1.7,31)-.5)*.10-(fbm(x*1.3,y*1.3,z,3)-.5)*.08;
  let d=smax(smax(face,edge,.8),top,.8);d=smax(d,-z-3.1+(facets(x/2,y/2,3)-.5)*.5,.4);
  // Hewn border round the opening, a hand proud.
  const rim=max(abs(x)-4.45,y-9.05);d=smin(d,smax(smax(rim,-(max(abs(x)-3.5,y-8)),.05),abs(z+.35)-.62-wob(x,y,1,1.1,.10),.10),.06);
  const chip=wob(x,y,z,1.7,.16)+wob(x,y,z,.6,.18);
  d=smax(d,-box(x,y,z,-3.5+chip*.4,3.5+chip*.4,-3,8+chip*.4,-9,9),.12);                                          // the way through
  d=smax(d,-box(x,y,z,-3.98,3.98,-3,30,gate.slot-.60,gate.slot+.60),.06);                                         // slab slot
  d=smax(d,-box(x,y,z,-2.55+chip*.3,7.05+chip*.3,10.3,13.25+chip*.5,gate.slot-.1,9),.12);                        // wheel gallery
  d=smax(d,-box(x,y,z,gate.channel-.95,gate.channel+1.02,-.05,12.6,gate.slot-.18,9),.08);                         // counterweight channel
  for(const s of [-1,1])d=smax(d,-box(x,y,z,s>0?gate.channel+.95:gate.channel-1.25,s>0?gate.channel+1.27:gate.channel-.90,.3,11.4,-.95,-.55,.03),.04); // its side grooves
  return smax(d,-y-1.6,.2);
}
const slabHalf=[3.86,4.22,.42];
export function leaf(x,y,z){ // origin: middle of its foot
  y-=4.17;const n=(facets(x/2.2,y/2.4,z>0?51:77)-.5)*.10+(fbm(x*1.1,y*1.1,z*1.1,3)-.5)*.09;
  let d=slab(x,y,z,slabHalf[0],slabHalf[1],slabHalf[2],.10)-n;
  // Border dressed back; four lewis bosses; a scar where it was once forced.
  if(z>0){const b=max(abs(x)-3.05,abs(y+.1)-3.35);d+=.10*step(b,.05,-.05);
    for(const [a,c] of [[-1.85,2.1],[1.85,2.1],[-1.85,-2.0],[1.85,-2.0]])d=smin(d,smax(Math.hypot(x-a,y-c)-.36,abs(z-.3)-.36,.10),.08);
    d+=.09*Math.exp(-(((x+y*.45+wob(x,y,3,1.2,.9)-1.35)/.045)**2))*step(y,-1.2,.2);}
  for(const s of [-1,1])d=smax(d,-max(Math.hypot(x-s*2.0,z)-.17,3.3-y),.05); // rope holes in the top edge
  return d;
}
export function weight(x,y,z){ // origin: middle of its top eye
  y+=1.75;const n=(facets(x/1.1,y/1.2+z,61)-.5)*.10+(fbm(x*1.6,y*1.6,z*1.6,3)-.5)*.08;let d=slab(x,y,z,.80,1.45,.52,.14)-n;
  d=smax(d,-(Math.hypot(y-1.0,z)-.19),.06);return d+.05*step(abs(y+.55),.16,.10)+.05*step(abs(y-.35),.16,.10);
}
const colour=await tile('topview/assets/rebirth/terrain/4a.webp',128),wide=await tile('topview/assets/rebirth/terrain/4a.webp',256),relief=await tile('topview/assets/rebirth/terrain/4b.webp',256,false);
// Same granite as the caves; hewn faces paler, wet at the foot, soot over lamps.
export const granite=({hewn=()=>0,wet=1.6,tone=1,moss=.6}={})=>(p,n,open,cav)=>{
  const [x,y,z]=p,f=hewn(x,y,z),big=fbm(x*.2,y*.2,z*.2+3,3),mid=fbm(x*.8,y*.8,z*.8,3),c=[0,0,0];
  for(let k=0;k<3;k++)c[k]=three(colour,x,y,z,...n,.34,k)*lerp(1,three(wide,x+3,y,z,...n,.085,k)*7,.55);const g=(c[0]+c[1]+c[2])/3,iron=step(big,.52,.7)*.45;
  for(let k=0;k<3;k++)c[k]=lerp(lerp(g,c[k],.6)*lerp(1,[1.3,.9,.6][k],iron)*(.50+.62*mid),(lerp(g,c[k],.5)*.66+[.050,.046,.039][k])*(.62+.62*mid),f);
  const over=(q,a)=>{a=clamp(a);for(let k=0;k<3;k++)c[k]=lerp(c[k],q[k],a);};let r=.93;
  over([.120,.104,.080],step(n[1],.62,.95)*(.35+.4*mid));
  const steep=1-step(abs(n[1]),.55,.9),dark=steep*step(noise(x*1.1+noise(x,y*.1,1),y*.04,z)*.8+noise(x*3,y*.07,z*2)*.2,.48,.66);over([.026,.027,.029],dark*.62);r=lerp(r,.65,dark*.6);
  over([.225,.215,.185],steep*step(noise(x*2+5,y*.05,z*1.4),.68,.82)*.35);
  const damp=step(y+mid*1.6,wet,.0);for(let k=0;k<3;k++)c[k]*=lerp(1,.58,damp);r=lerp(r,.66,damp*.8);over([.050,.060,.030],moss*(damp*.6+step(n[1],.4,.9)*.6)*step(fbm(x*1.6,y*1.6,z*1.6,3),.50,.64));
  const s=lerp(.42,1,Math.pow(cav,1.1))*lerp(.62,1,open)*tone;return [c[0]*s,c[1]*s,c[2]*s,r];
};
const chisel=(d,x,y,z,f)=>{const u=x*.62+y*.78+z*.3,v=y*.62-x*.78+z*.35,row=Math.floor(v*4.2),s=noise(u*2.8+row*7.3,row*1.7,2);
  return d-(relief(x*.17+z*.06,-y*.17+z*.1,2)-.5)*lerp(.20,.07,f)-(fbm(x*3.1,y*3.1,z*3.1,3)-.5)*lerp(.07,.035,f)-f*.020*(s-.5);};

export async function buildGate(out,{quick=false}={}){
  const k=quick?.5:1,hewn=(x,y,z)=>clamp(step(max(abs(x)-4.45,y-9.05),.08,-.04)+(z<-.12?step(max(abs(x)-7.2,y-14.6),.2,-.1):0)*.8);
  const a=await carve({field:frame,rough:(x,y,z)=>{const d=frame(x,y,z);return d>.4||d<-.4?d:chisel(d,x,y,z,hewn(x,y,z));},skin:granite({hewn}),name:'gate',lo:[-11,-1.8,-3.9],hi:[12,18,2.6],pitch:quick?.14:.09,
    region:(x,y,z)=>z<-2.7||y<-1.5?null:z<-.9?'slot':max(abs(x)-7.4,y-13.8)<.1?'cut':'raw',budget:{cut:7000,raw:4200,slot:2600},size:1024*k,weight:(x,y,z)=>z<-1?.45:1,split:(x,y)=>Math.floor((x+12)/6)+5*Math.floor((y+3)/6),e:.03,reach:4,cavity:.7,snap:.2,grid:.2,low:512*k,quality:84});
  const b=await carve({field:leaf,rough:(x,y,z)=>{const d=leaf(x,y,z);return d>.3||d<-.3?d:chisel(d,x,y,z,1);},skin:granite({hewn:()=>.9,wet:2.2,moss:.28,tone:.94}),name:'slab',lo:[-4.2,-.4,-.8],hi:[4.2,8.8,1.05],pitch:quick?.1:.06,
    region:()=>'slab',budget:{slab:3000},size:1024*k,weight:(x,y,z)=>z>.2?1:.45,e:.02,reach:1.2,cavity:.5,snap:.1,grid:.12,low:512*k});
  const c=await carve({field:weight,rough:(x,y,z)=>{const d=weight(x,y,z);return d>.3||d<-.3?d:chisel(d,x,y,z,1);},skin:granite({hewn:()=>.8,wet:-9}),name:'weight',lo:[-1.2,-3.6,-.9],hi:[1.2,.2,.9],pitch:.05,
    region:()=>'weight',budget:{weight:900},size:256,e:.02,reach:.8,cavity:.4,snap:.1,grid:.1,low:256,ormSize:128});
  const t=await P.tiles(['wood','iron','rope']),q=P.rng(211),[wy,wz]=gate.wheel,s=gate.slot;
  // Timber in the gallery: two wheels on one shaft over the slab, one over the channel.
  // The wheels stand clear in front of the slab, so that it can rise behind them.
  const works=new P.Model(),wheels=[-1.85,1.85],R=.60,line=wz-R-.09;
  P.log(works,[-2.5,wy,wz],[6.9,wy,wz],.19,.18,{q,tone:'old',sides:10});
  const wheel=x=>{for(const k of [-.17,.17])P.hoop(works,[x+k,wy,wz],[1,0,0],R+.08,.09,.16,{tone:[.20,.18,.165],sides:18});const n=18,row=Array.from({length:n+1},(_,i)=>[x,wy+Math.cos(i/n*P.TAU)*R*.55,wz+Math.sin(i/n*P.TAU)*R*.55]);
    P.sweep(works,'A2_wood',row,{up:[1,0,0],ring:P.square(.1),soft:false,size:()=>[R*.44,.13],uv:(u,l)=>[u*.8,l/1.5],tint:(k,j)=>P.tones.old.map(v=>v*(.8+.4*noise(k*30,j,3)))});};
  for(const x of [...wheels,gate.channel])wheel(x);
  for(const x of [-2.32,0,3.95])P.beam(works,[x,10.35,wz],[x,wy-.08,wz],.40,.44,{q,tone:'old',up:[1,0,0]});P.beam(works,[6.22,wy-.36,wz],[8.4,wy-.40,wz-.2],.44,.36,{q,tone:'old'});
  for(const x of [-2.32,0,3.95,6.5])P.iron(works,[[x,wy-.12,wz+.25],[x,wy+.22,wz+.05],[x,wy+.22,wz-.05],[x,wy-.12,wz-.25]],.05,{ring:P.square(.1),size:()=>[.12,.03],up:[1,0,0]});
  const ropes=new P.Model(),tail=new P.Model(),over=(m,x,r,down)=>P.rope(m,[...Array.from({length:7},(_,i)=>{const a=i/6*Math.PI;return [x,wy+Math.sin(a)*(R+.09),wz+Math.cos(a)*(R+.09)];}),...down],r,{q,step:.45});
  for(const x of wheels){over(works,x,.085,[]);P.rope(ropes,[[x,wy,line],[x,(wy+gate.boss)/2,line-.02],[x,gate.boss,line]],.085,{q,step:.9});P.iron(ropes,[[x-.36,gate.boss+.05,line],[x,gate.boss-.02,line+.08],[x+.36,gate.boss+.05,line]],.06,{sides:6});}
  over(tail,gate.channel,.11,[[gate.channel,wy-3,line+.02],[gate.channel,6,line-.02],[gate.channel,2.4,line+.05],[gate.channel+.05,.35,line+.12]]);
  P.shadeAll([works],{reach:1,floor:.35});
  const parts=(m,o=[0,0,0])=>[...m.parts].map(([n,p])=>[n,{...p,position:p.position.map((v,i)=>v-o[i%3])}]);
  const hang=[gate.channel,10.6,line];
  const triangles=writeGLB(out,{nodes:[
    {name:'frame',parts:[a.part]},
    {name:'slab',at:[0,0,s],parts:[b.part]},
    {name:'slab-ropes',at:[0,wy,line],parts:parts(ropes,[0,wy,line])},
    {name:'counterweight',at:hang,parts:[c.part]},
    {name:'counterweight-rope',parts:parts(tail)},
    {name:'works',parts:parts(works)},
  ],materials:{...a.materials,...b.materials,...c.materials,...t.materials},images:{...a.images,...b.images,...c.images,...t.images}});
  return {triangles,hang,line};
}
if(import.meta.url===`file://${process.argv[1]}`)console.log(await buildGate(process.argv[3],{quick:process.argv.includes('--quick')}));
