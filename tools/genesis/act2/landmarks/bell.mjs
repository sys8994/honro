// act2-mukjong: the bell a valley poured from its own kitchens.
// Lip centre at the origin, 7.5 m across, 10 m to the top of the loop.
import {abs,clamp,fbm,hash,lerp,max,min,noise,smax,smin,sqrt,step} from './field.mjs';
import {carve} from './carve.mjs';
import {writeGLB} from './glb.mjs';
const TAU=Math.PI*2,U0=3.6; // items are laid out on a sheet as long as the girth at this radius

// ---- the shell ------------------------------------------------------------
const knots=[[0,3.72],[.5,3.80],[1.6,3.92],[2.8,3.90],[4.6,3.66],[6.2,3.32],[7.4,2.98],[8.3,2.66],[9.5,2.2]];
export const radius=y=>{ // smooth through the knots
  let i=0;while(i<knots.length-2&&y>knots[i+1][0])i++;const a=knots[max(0,i-1)],b=knots[i],c=knots[i+1],d=knots[min(knots.length-1,i+2)],h=c[0]-b[0],t=clamp((y-b[0])/h,-.3,1),m=(c[1]-a[1])/(c[0]-a[0])*h,n=(d[1]-b[1])/(d[0]-b[0])*h;
  const u=t*t,v=u*t;return (2*v-3*u+1)*b[1]+(v-2*u+t)*m+(3*u-2*v)*c[1]+(v-u)*n;
};
const cap=r=>8.52-.018*r*r-.0045*r*r*r*r;
// ---- what went into the pot ----------------------------------------------
// Each is a small relief: where, and how high it still stands.
const dome=(d,r)=>d<r?sqrt(1-(d/r)*(d/r)):0;
const ridge=(d,w)=>d<w?sqrt(1-(d/w)*(d/w)):0;
const seg=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));return Math.hypot(x-ax-dx*t,y-ay-dy*t);};
const things={
  pot(x,y){const d=Math.hypot(x,y);if(d>.96)return 0;let h=.24*dome(d,.70)+.10*ridge(abs(d-.72),.10)+.05*step(d,.83,.72);h=max(h,.10*ridge(seg(x,y,-.94,.0,.94,.0),.075)*(d>.72?1:0));return h+.035*ridge(abs(d-.26),.03);},      // cooking pot, mouth to the core
  basin(x,y){const d=Math.hypot(x,y);if(d>.62)return 0;return .115*ridge(abs(d-.52),.075)+.05*step(d,.52,.44)-.055*dome(d,.46);},          // washbasin, open
  bowl(x,y){const d=Math.hypot(x,y);if(d>.34)return 0;return .125*dome(d,.31)+.045*ridge(abs(d-.13),.032)-.02*step(d,.12,.08);},            // rice bowl, foot out
  cup(x,y){const d=Math.hypot(x,y);if(d>.36)return 0;return .085*ridge(abs(d-.28),.055)-.05*dome(d,.24);},                                    // rice bowl, open
  dish(x,y){const d=Math.hypot(x,y);if(d>.42)return 0;return .035*step(d,.40,.36)+.045*ridge(abs(d-.36),.045);},
  ring(x,y){const d=Math.hypot(x,y+.05);let h=.085*ridge(abs(d-.27),.052);const b=Math.hypot(x,y-.24);h=max(h,.10*dome(b,.12));if(abs(x)<.17&&abs(y-.26)<.20)h=max(h,.035);return h;},                                              // door ring on its plate
  spoon(x,y){const e=Math.hypot(x/.115,(y-.38)/.165);let h=e<1?.065*sqrt(1-e*e)-.045*dome(e,.72):0;const s=abs(x)-.024-.018*step(y,-.35,-.55);if(y<.27&&y>-.56&&s<.02)h=max(h,.052*step(s,.02,-.01));return h;},
  sticks(x,y){return .045*max(ridge(seg(x,y,-.05,-.5,-.02,.5),.030),ridge(seg(x,y,.09,-.48,.03,.5),.030));},
  hoe(x,y){const t=clamp((y+.42)/.46),w=.23*(1-t)**.8+.015,skew=.10*(1-t);let h=y>-.42&&y<.06?.06*step(abs(x-skew),w,w-.05)+.02*step(abs(x-skew),.05,0):0;h=max(h,.07*ridge(seg(x,y,0,.02,-.10,.24),.04));return max(h,.075*ridge(seg(x,y,-.10,.24,-.06,.56),.055));},
  sickle(x,y){const d=Math.hypot(x-.02,y),a=Math.atan2(y,x);let h=a>-.4&&a<2.5?.055*step(abs(d-.36+.05*(a-1)),.075*(1-abs(a-1)/1.7)+.008,.01):0;return max(h,.07*ridge(seg(x,y,.33,-.12,.36,-.62),.05));},
  lock(x,y){let h=abs(x)<.27&&abs(y)<.085?.085:0;h=max(h,.075*ridge(abs(Math.hypot(x*.62,y-.03)-.19)+(y<.02?1:0),.035));return h;},
  kettle(x,y){const d=Math.hypot(x,y+.08);let h=.17*dome(d,.40);h=max(h,.085*ridge(seg(x,y,.30,.02,.60,.26),.062));h=max(h,.055*ridge(abs(Math.hypot(x,y-.12)-.40)+(y<.16?1:0),.035));return h+(d<.2?.03*ridge(abs(d-.17),.03):0);},
};
const layers=[ // cell, columns round the girth, chance, list with reach
  {n:9,cell:2.35,chance:.62,seed:3,reach:1,size:[.92,1.15],kinds:['pot','pot','basin']},
  {n:18,cell:1.24,chance:.78,seed:11,reach:1,size:[.95,1.25],kinds:['kettle','basin','ring','hoe','dish','ring','sickle','hoe']},
  {n:23,cell:.98,chance:.80,seed:41,reach:1,size:[.95,1.35],kinds:['dish','spoon','cup','hoe','bowl','basin','lock','spoon']},
  {n:30,cell:.75,chance:.92,seed:23,reach:1,size:[.92,1.3],kinds:['bowl','cup','spoon','bowl','spoon','ring','lock','sticks','spoon','cup','dish','spoon']},
];
export let hot=0; // 1 where the metal ran smooth
const runs=(a,y)=>fbm(Math.sin(a)*1.7+3,y*.30,Math.cos(a)*1.7,3);
// Height of the skin over the plain shell, in metres.
export function relief(x,y,z){
  const a=Math.atan2(x,z),u=(a<0?a+TAU:a)*U0,L=TAU*U0;
  const patch=noise(Math.sin(a)*1.7+9,y*.36,Math.cos(a)*1.7),struck=Math.hypot(min(u,L-u)/.78,(y-2.35)/.78);   // the beam's place, front
  hot=clamp(step(patch,.50,.70)*.85+step(y,7.3,8.2)*.7+step(y,.95,.55)*.9+step(struck,1.5,1.05));
  let h=0;const k=1-hot*.86;
  if(k>.03)for(const l of layers){
    const w=L/l.n,cu=Math.floor(u/w),cy=Math.floor(y/l.cell);
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const ci=(cu+i+l.n)%l.n,cj=cy+j;if(cj<0||hash(ci,cj,l.seed)>l.chance)continue;
      const r=hash(ci,cj,l.seed+1),s=hash(ci,cj,l.seed+2),t=hash(ci,cj,l.seed+3),size=lerp(...l.size,t);
      let dx=u-(cu+i+.5+(r-.5)*.72)*w,dy=y-(cj+.5+(s-.5)*.72)*l.cell;if(abs(dx)>1.25*size||abs(dy)>1.25*size)continue;
      // Half sunk, tipped, and sagging toward the lip.
      const turn=hash(ci,cj,l.seed+4)*TAU,c=Math.cos(turn)/size,n=Math.sin(turn)/size;dy*=dy<0?.86:1.06;dx+=.05*(noise(u*3,y*3,2)-.5);
      const kind=l.kinds[(hash(ci,cj,l.seed+5)*l.kinds.length)|0],lies=kind==='pot'||kind==='basin'?lerp(-.5,.5,t)*.3:0;
      let v=things[kind](c*dx+n*dy,c*dy-n*dx)*size;if(!v)continue;const deep=hash(ci,cj,l.seed+6);v=v>0?max(0,v-deep*deep*.055*(1+.8*(noise(u*2.2,y*2.2,ci)-.5)))*lerp(1.12,.72,deep):v;v+=lies*(c*dx)*.06;
      h=v>0?smax(h,v,.035):h+v*(1-clamp(h*12));
    }
  }
  h*=k;
  // Where it ran: sheets, drips, and the level line of every pour.
  h+=(runs(a,y)-.5)*.24*lerp(.45,1,hot);
  const seamY=[3.35,6.05];let s=0;for(const [i,at] of seamY.entries()){const wob=.10*(fbm(Math.sin(a)*2.4+i*7,Math.cos(a)*2.4,3,3)-.5)*4,q=y-at-wob;s+=.050*Math.exp(-((q/.055)**2))-.035*Math.exp(-(((q+.10)/.06)**2));}
  h+=s*step(noise(Math.sin(a)*2.2+4,y*.2,Math.cos(a)*2.2),.38,.62);
  h+=.10*step(y,.62,.50)*step(y,-.4,.0)+.05*step(abs(y-7.85),.26,.19);                             // lip band, shoulder band
  if(struck<1.12)h=lerp(h,.055,step(struck,1.1,.95))+.03*Math.exp(-(((struck-1.02)/.05)**2));          // rubbed flat by the beam
  return h;
}
const thick=y=>lerp(.40,.27,step(y,.4,2.4));
const loop=(x,y,z)=>{ // plain bar bent over, thick feet run into the crown
  const top=y-9.02,q=top>0?Math.hypot(x,top)-.70:abs(x)-.70-.12*step(top,0,-.5);return Math.hypot(q,z*.78)-(.275+.14*step(top,.1,-.5));
};
export function shell(x,y,z){
  const r=sqrt(x*x+z*z),R=radius(y),slope=.985;
  let near=max((r-R)*slope,y-cap(r)),h=0;
  if(near>-.5&&near<.5&&y>-.6&&r>1.2)h=relief(x,y,z)*step(r,1.6,2.7);
  const out=smax((r-R)*slope-h,y-cap(r)-(fbm(x*.9,y,z*.9,2)-.5)*.10,.34);
  const rough=near<0&&near>-.9?(fbm(x*1.1,y*.7,z*1.1,2)-.5)*.07:0,inner=smax((r-R+thick(y))*slope,y-cap(r)+.34,.5)-rough;
  let d=smax(out,-inner,.10);d=smax(d,-y+.05*(noise(x*1.3,0,z*1.3)-.5),.12);
  return smin(d,loop(x,y,z),.28);
}
const patina=async out=>{
  const rough=(x,y,z)=>{let d=shell(x,y,z);if(d>.3||d<-.3)return d;const pit=noise(x*7,y*7,z*7);return d-(fbm(x*4.2,y*4.2,z*4.2,3)-.5)*.026+.012*step(pit,.70,.82);};
  const skin=(p,n,open,cav)=>{
    const [x,y,z]=p,r=Math.hypot(x,z),inside=r<radius(y)-.18&&y<cap(r)-.16,h=inside?0:relief(x,y,z),melt=hot,big=fbm(x*.33,y*.33,z*.33+2,3),mid=fbm(x*1.3,y*1.3,z*1.3,3),fine=fbm(x*6,y*6,z*6,2);
    const col=[.046,.036,.026],over=(c,a)=>{a=clamp(a);for(let k=0;k<3;k++)col[k]=lerp(col[k],c[k],a);};let wet=.68;
    if(inside){over([.014,.0135,.012],.8);over([.016,.030,.024],step(mid,.48,.62)*.6);const s=lerp(.4,1,open);return [...col.map(v=>v*s),.88];}
    // Brown bronze where hands and rain rub, green where water sits, soot from under.
    over([.019,.036,.029],step(mid*.6+big*.4,.42,.56)*.80);
    over([.036,.062,.049],step(fbm(x*2.6,y*.9,z*2.6,3),.55,.68)*step(n[1],-.7,.4)*.60);
    const steep=1-step(abs(n[1]),.6,.9);over([.060,.088,.071],steep*step(noise(x*2.6,y*.10,z*2.6),.62,.78)*step(y,1,5)*.42);  // runs
    over([.008,.012,.010],(1-step(cav,.45,.86))*.85);
    const edge=step(cav,.86,.99)*step(h,.03,.10);over([.098,.070,.042],edge*(.20+.55*step(fine,.45,.6)));wet=lerp(wet,.50,edge);
    // Iron things bled rust into the bronze.
    over([.070,.032,.016],step(noise(x*.9+20,y*.55,z*.9),.66,.80)*step(fine,.35,.6)*.55);
    over([.008,.0075,.007],step(y+mid*3.4,4.6,.3)*.85+step(big,.56,.70)*.6);wet=lerp(wet,.92,step(y+mid*2.6,3.6,.2)*.8);
    const at=Math.hypot(x/.78,(y-2.35)/.78);if(z>0)over([.105,.078,.048],step(at,1.0,.6)*(.45+.35*fine));
    const s=lerp(.45,1,Math.pow(cav,1.1))*lerp(.62,1,open)*.92;return [col[0]*s,col[1]*s,col[2]*s,wet];
  };
  const quick=process.argv.includes('--quick'),made=await carve({field:shell,rough,skin,name:'mukjong',material:'A2_bell',lo:[-4.5,-.35,-4.5],hi:[4.5,10.3,4.5],pitch:quick?.09:.055,
    region:(x,y,z)=>{const r=Math.hypot(x,z);return y>8.2&&r<1.3?'loop':r<radius(y)-.2&&y<cap(r)-.2?'core':y>7.9?'crown':'skin';},
    budget:{skin:19000,core:1500,crown:1700,loop:1300},error:.02,size:quick?1024:2048,weight:(x,y,z)=>{const r=Math.hypot(x,z);return r<radius(y)-.2&&y<cap(r)-.2?.28:y>8.4?.8:1;},split:(x,y,z)=>Math.hypot(x,z)<radius(y)-.2&&y<cap(Math.hypot(x,z))-.2?1:0,
    e:.012,soft:.05,reach:2.4,cavity:.34,snap:.08,grid:.12,low:1024,quality:86,bumpQuality:88});
  return writeGLB(out,{nodes:[{name:'act2-mukjong',parts:[made.part]}],materials:made.materials,images:made.images});
};
export const buildBell=patina;
if(import.meta.url===`file://${process.argv[1]}`)await patina(process.argv[3]);
