// The seated Buddha cut from the cliff. Metres, Y up, +Z out of the cliff,
// foot of the rock at y=0. His right hand (-X) rests on the knee, his left
// hand (+X) lies open in the lap with the fingers toward -X.
import {abs,clamp,ell,facets,fbm,lerp,limb,max,min,noise,slab,smax,smin,sqrt,step} from './field.mjs';

// Seat of the head: bowed, turned a little toward his right hand, barely tilted.
export const headAt=[-.25,27.35,2.9],headScale=1.14;
const nod=.27,turn=-.16,lean=.035;
const cn=Math.cos(nod),sn=Math.sin(nod),ct=Math.cos(turn),st=Math.sin(turn),cl=Math.cos(lean),sl=Math.sin(lean);
// Rows of the inverse rotation: world offset -> head axes. Forward = nod, then turn.
const Rx=[ct*cl+st*sn*sl,cn*sl,-st*cl+ct*sn*sl],Ry=[-ct*sl+st*sn*cl,cn*cl,st*sl+ct*sn*cl],Rz=[st*cn,-sn,ct*cn];
export const headAxes={x:Rx,y:Ry,z:Rz};
export const toHead=(x,y,z)=>{x=(x-headAt[0])/headScale;y=(y-headAt[1])/headScale;z=(z-headAt[2])/headScale;return [Rx[0]*x+Rx[1]*y+Rx[2]*z,Ry[0]*x+Ry[1]*y+Ry[2]*z,Rz[0]*x+Rz[1]*y+Rz[2]*z];};
export const fromHead=(x,y,z)=>[0,1,2].map(i=>headAt[i]+headScale*(Rx[i]*x+Ry[i]*y+Rz[i]*z));

export const lidLine=ax=>{const t=clamp((ax-.58)/1.98);return .15+.06*t-.19*Math.sin(Math.PI*Math.pow(t,.88));};
const hairLine=ax=>{const t=clamp(ax/3.35);return 2.72-.10*Math.exp(-ax*ax*2.2)-2.5*t*t*t*(1.25-.25*t);};
// One drawn arc from the bridge of the nose to the temple.
const browLine=ax=>{const t=(ax-1.72)/1.36;return ax<1.72?1.24-1.02*Math.pow(abs(t),2.3):1.24-.62*Math.pow(abs(t)*1.05,2.2);};

export function head(x,y,z){
  const ax=abs(x);
  // Mass: a full, broad face with little depth change, as Korean cliff carvers left it.
  let d=ell(x,y-.95,z+1.25,3.25,3.75,3.62);
  d=smin(d,ell(ax-.90,y+1.42,z-.06,2.18,2.12,2.50),1.2);
  d=smin(d,ell(x,y+2.78,z-.60,1.70,1.10,1.92),.9);
  if(z>-.6&&y<3.4&&y>-4.2){
    // Apple of the cheek, lifted a little by the smile.
    d=smin(d,ell(ax-1.80,y+1.42,z-1.35,1.20,.98,1.20),.9);
    // Orbit: under the brow line the stone drops, then swells again to the lid.
    const by=browLine(ax)-y,wide=step(ax,.30,.62)*step(ax,3.02,2.5);
    if(wide>0&&by>-.7&&by<1.7)d+=wide*(.36*step(by,-.03,.10)*step(by,1.35,.12)-.09*Math.exp(-(((by+.12)/.17)**2)));
    // Eyes: the lid rolls down over the ball and leaves a long dark line.
    const lid=lidLine(ax),span=clamp((ax-.58)/1.98),open=Math.sin(Math.PI*span)**.7,gap=.30*open;
    const eye=ell(ax-1.54,y-.04,z-1.76,1.30,.60,.62),near=smax(ax-2.72,.44-ax,.1);
    d=smin(d,smax(eye,near,.2),y<.1?.34:lerp(.34,.12,step(y,.1,.35)));
    d=smin(d,smax(smax(eye-.13,lid-y+.02,.07),near,.2),.05);                      // upper lid
    d=smin(d,smax(smax(eye-.07,y-lid+gap,.05),near,.2),.08);                        // lower lid
    if(open>.02)d=smax(d,-smax(abs(y-lid+gap*.5)-gap*.52,-(eye+.12),.05),.05);      // the dark line
    // Nose: wide flat ridge running out of the brows, blunt tip, plain wings.
    let nose=limb(x,y,z,0,.85,2.20,.32,0,-1.08,2.98,.43);
    nose=smax(nose,(z-2.62)*.92+(y-.62)*.36-.02,.16);
    nose=smin(nose,ell(x,y+1.20,z-3.04,.46,.40,.40),.18);
    nose=smin(nose,ell(ax-.47,y+1.34,z-2.74,.31,.27,.42),.14);
    nose=smax(nose,-(y+1.62)-(z-3)*.12,.10);
    d=smin(d,nose,.26);
    d=smax(d,-ell(ax-.26,y+1.62,z-3.02,.14,.12,.18),.05);
    // Mouth: closed, the corners lifted only as far as a thought.
    const curl=.12*((ax/1.08)**2)-.045*Math.exp(-ax*ax*18),line=-2.30+curl;
    d=smax(d,-limb(x,y,z,0,-1.72,2.98,.10,0,-2.00,2.98,.15),.14);
    let lips=smin(ell(ax-.38,y+2.14-curl*.9,z-2.46,.70,.18,.40),ell(ax-.08,y+2.53-curl*.6,z-2.42,.74,.23,.44),.03);
    lips=smax(lips,ax-1.07,.12);
    d=smin(d,lips,.12);
    if(ax<1.2)d=smax(d,-smax(smax(abs(y-line)-.055,z<2?1:-(z-2.50+.20*ax*ax),.04),ax-1.02,.12),.06);
    d=smax(d,-ell(ax-1.13,y+2.13,z-2.40,.14,.15,.20),.22);
    d=smax(d,-ell(x,y+2.95,z-2.94,.66,.15,.30),.22);
    d=smin(d,ell(x,y+3.28,z-1.96,.86,.58,.62),.35);
    // Empty setting between the brows, once held a crystal.
    d=smax(d,-ell(x,y-1.62,z-2.50,.22,.22,.26),.05);
  }
  // Hair: a plain cap with a clear edge, and the low crown bone.
  let cap=ell(x,y-1.02,z+1.30,3.50,3.92,3.86);
  cap=smax(cap,(hairLine(ax)-y)*.7,.12);
  cap=smin(cap,ell(x,y-4.45,z+1.30,2.05,1.42,2.05),.30);
  d=smin(d,cap,.04);
  // Ears: long slabs turned to the front, rim, hollow and a slit lobe.
  if(ax>2.2&&y>-5&&y<2.8){
    const px=ax-3.52,pz=z+.30,u=px*.90-pz*.436,w=px*.436+pz*.90,v=y+.98,half=v>0?lerp(.62,.90,step(v,.2,1.7)):lerp(.62,.50,step(-v,.2,1.6));
    const top=v>0?2.50:2.75,o=sqrt((u/half)**2+(v/top)**4);
    let ear=smax((o-1)*half*.9,abs(w)-.30,.16);
    ear=smax(ear,-smax((sqrt((u/(half*.68))**2+((v-.70)/1.45)**2)-1)*.42,.06-w,.06),.10);
    ear=smin(ear,smax(limb(u,v,w,.05,1.6,.16,.13,-half*.34,-.1,.20,.15),-w,.05),.12);
    ear=smax(ear,-smax((sqrt((u/.12)**2+((v+1.85)/.55)**2)-1)*.12,-w-.1,.05),.05);
    d=smin(d,ear,.10);
  }
  return d;
}

// ---- body ----------------------------------------------------------------
// Neck opening of the robe: >0 bare chest, <0 cloth. The folds run beside it.
export const opening=(x,y)=>{const q=abs(x-.35);slope=sqrt(1+(q*(5.1+q*.34)/(2.55+q*.34)**2)**2);return y-(14.9+q*q/(2.55+q*.34));};
let slope=1; // turns the last opening() into metres
// Carved cloth steps: a broad flat tread, then a short fall.
const tread=t=>{t-=Math.floor(t);return t<.74?t/.74*.62:.62-.62*step(t,.74,1);};
// Rain and frost have not taken every fold alike.
const worn=(x,y,z)=>.42+.58*step(noise(x*.23+2,y*.19,z*.2),.26,.50);
export let figure=0; // 1 where the last point belongs to the carving

const legLine=(x,y)=>{ // level sets that round the knees and run level across the shins
  const ax=abs(x),q=max(0,ax-9.6),v=max(0,y-2.3+.030*(9.6-min(ax,9.6))**1.35);return sqrt(q*q+v*v);
};
function legs(x,y,z){
  const ax=abs(x),side=x<0?-1:1;
  let d=limb(ax,y,z,3.0,5.0,1.6,3.6,10.3,4.6,4.9,3.25);
  // Knee blocks: broad, almost flat on top.
  const kx=ax-10.0,kz=z-4.9,u=kx*.90+kz*.436,w=-kx*.436+kz*.90;
  d=smin(d,slab(u,y-4.3,w,4.1,2.75,3.9,2.2),1.0);
  d=smin(d,slab(x,y-3.4,z-3.2,9.6,2.6,4.0,1.4),1.0);
  // Shins, his right one laid over the left, its foot turned up on the far thigh.
  d=smin(d,limb(x,y,z,10.6,4.2,5.4,2.6,-3.6,3.0,7.4,1.45),.45);
  d=smin(d,limb(x,y,z,-10.6,4.5,5.6,2.6,3.4,5.05,8.2,1.62),.40);
  let foot=smin(limb(x,y,z,2.6,5.95,8.35,1.15,5.9,6.05,7.75,1.10),ell(x-6.3,y-6.05,z-7.65,1.3,.98,1.30),.4);
  for(let i=0;i<5;i++)foot=smin(foot,limb(x,y,z,7.0,6.2,8.55-i*.50,.33-.02*i,7.85-i*.10,6.35,8.62-i*.52,.27-.015*i),.09);
  d=smin(d,smax(foot,y-7.18,.3),.16);
  // Level the terraces.
  d=smax(d,(y-(abs(x-5)<4.2&&z>6.1?7.4:6.85+.05*Math.sin(x*.9)*1.0-max(0,z-5.2)**2*.035))*.97,.45);
  return d;
}
function torso(x,y,z){
  const ax=abs(x);
  let d=ell(x,y-9.8,z-.7,7.4,6.6,5.2);
  d=smin(d,ell(x,y-15.6,z-.2,8.6,7.2,5.2),1.6);
  d=smin(d,ell(ax-3.0,y-17.2,z-1.0,3.8,2.7,4.05),1.6);          // breast planes
  d=smin(d,limb(ax,y,z,1.5,21.6,.2,2.7,7.9,19.6,.0,3.05),1.6);  // yoke of the shoulders
  d=smin(d,limb(x,y,z,-.05,20.2,.7,2.8,-.15,25.0,1.45,2.6),1.0); // neck
  d=smin(d,ell(x,y-13.2,z+2.2,12.6,9.0,4.0),1.2);               // stone left between arm and side
  return d;
}
const armsR=(x,y,z)=>{ // his right arm: down and forward onto the knee
  let d=limb(x,y,z,-8.75,19.0,.35,3.05,-11.0,12.5,1.6,2.65);
  d=smin(d,limb(x,y,z,-11.0,12.3,1.7,2.65,-9.95,8.9,5.2,2.0),1.0);
  return d;
};
const armsL=(x,y,z)=>{ // his left arm: down and across into the lap
  let d=limb(x,y,z,8.75,19.0,.35,3.05,11.1,12.3,1.8,2.65);
  d=smin(d,limb(x,y,z,11.1,12.0,2.0,2.6,5.4,8.45,6.0,1.8),1.0);
  return d;
};
// Open hand in the lap. The palm is a shallow dish 6 m long and 4 m deep.
export const palm={at:[.2,7.95,6.6],half:[3.0,2.0],top:7.95};
function handL(x,y,z){
  const X=x-palm.at[0],Y=y-palm.at[1],Z=z-palm.at[2];
  let d=slab(X-1.5,Y+.62,Z,2.35,.62,2.05,.5);                       // palm
  d=smin(d,limb(X,Y,Z,3.4,-.2,-.1,1.15,6.0,.55,-.9,1.35),.8);       // heel into the wrist
  for(let i=0;i<4;i++){
    const w=-1.52+i*1.0,l=[-3.15,-3.95,-4.15,-3.55][i],bow=[.10,.0,.0,.06][i];
    const f=min(limb(X,Y,Z,-.2,-.50,w,.55,l*.62,-.52-bow,w*1.02,.53),limb(X,Y,Z,l*.62,-.52-bow,w*1.02,.53,l,-.30,w*.98,.44));
    d=smin(d,f,.10);
  }
  d=smin(d,min(limb(X,Y,Z,2.7,-.25,1.7,.85,.55,.02,2.45,.62),limb(X,Y,Z,.55,.02,2.45,.62,-1.45,.06,2.28,.46)),.28); // thumb: a low kerb
  // Dish and level.
  d=smax(d,-ell(X-1.2,Y-2.3,Z+.1,4.2,2.55,2.6),.5);
  if(Z<1.75)d=smax(d,Y-.16-max(0,X-3)*.5,.3);
  return d;
}
// Hand over the knee, fingers lying down the front of the shin.
function handR(x,y,z){
  const X=x+9.6,Y=y-7.5,Z=z-7.0;
  let d=limb(X,Y,Z,-.2,1.25,-2.1,1.75,.0,.45,.1,1.45);
  d=smin(d,slab(X-.05,Y-.05+Z*.18,Z-.75,2.05,.92,1.75,.8),.6);
  for(let i=0;i<4;i++){
    const w=-1.55+i*1.05,l=[-2.95,-3.75,-3.95,-3.40][i],o=w*1.10;
    const f=min(limb(X,Y,Z,w,-.05,1.6,.62,o,-1.35,2.72,.57),limb(X,Y,Z,o,-1.35,2.72,.57,o*1.02,l,2.95,.41));
    d=smin(d,f,.09);
  }
  d=smin(d,min(limb(X,Y,Z,1.5,.25,-.3,.85,2.95,-.50,1.35,.64),limb(X,Y,Z,2.95,-.50,1.35,.64,3.35,-1.75,2.15,.46)),.2);
  return d;
}

// Living rock round the figure: niche dressed with the point, raw cliff outside.
export const niche=(x,y)=>{ // <0 inside the carved recess
  const a=sqrt((x/16.2)**2+((y-9.5)/14.5)**2)-1,b=sqrt(((x-.1)/7.6)**2+((y-28.1)/8.2)**2)-1,c=sqrt((x/12.4)**2+((y-17.5)/9.4)**2)-1;
  return smin(smin(a*13,b*7.6,2.2),c*10,2.2)+(fbm(x*.22+3,y*.22,5,3)-.5)*3.0+(noise(x*.9,y*.9,2)-.5)*.5;
};
const bed=(x,y,k)=>{ // broken beds: level ledges that come and go
  const t=y/k+(noise(x*.13,y*.05,7)-.5)*1.4,f=t-Math.floor(t);return (f<.8?f/.8:1-(f-.8)/.2)*step(noise(x*.16+9,Math.floor(t)*1.7,3),.30,.62);
};
export function cliff(x,y,z){
  const wx=x+(noise(x*.21,y*.21,1.7)-.5)*3.4,wy=y+(noise(x*.21+7,y*.21,4.1)-.5)*3.4;
  let raw=2.6+(facets(wx/7.5+3,wy/9.5,5)-.5)*4.0+(facets(wx/2.9,wy/3.9+5,9)-.5)*1.25+(facets(x/1.15+wx*.2,y/1.5,15)-.5)*.34;
  raw+=.55*bed(x,y,3.4)-.25;
  // A few old joints run through the whole cliff.
  const j1=abs(x+11.6+y*.10+(noise(y*.35,1,2)-.5)*1.5),j2=abs(x-12.9+y*.07+(noise(y*.35,5,2)-.5)*1.7);
  raw-=.9*Math.exp(-((j1/.22)**2))+.8*Math.exp(-((j2/.20)**2));
  // Outer rim falls back into the mountain; the brow of rock leans out over the head.
  const n=niche(x,y),edge=max(abs(x)-15.2+(wx-x)*1.3,(y-36.0)+(wy-y)*1.1+abs(x)*.16);
  raw+=1.3*step(y,31.5,36)*(1-step(abs(x),5,13))-.42*max(0,edge+1.2)-4.5*step(edge,1.6,5.2);
  const back=-1.15+(facets(wx/2.6,wy/2.6,33)-.5)*.42+(noise(x*.9,y*.9,9)-.5)*.10;
  // The halo is one worn line, lost where water ran.
  const r=sqrt((x-headAt[0])**2+(y-28.3)**2),worn=step(fbm(x*.21,y*.21,31,3),.36,.56);
  const ring=.24*worn*(step(abs(r-6.5),.34,.14)-.8*step(abs(r-5.95),.18,.07));
  const f=lerp(back+ring,raw,step(n,-.35,1.1));
  return (z-f)*.72;
}
function pedestal(x,y,z){
  const wx=x+(noise(x*.2,z*.2,3)-.5)*3,q=y+z*.5;
  let d=slab(x,y+.4,z-3.2,16.2,2.35,7.4+(noise(x*.16,2,8)-.5)*2.6-abs(x)*.06,.4);
  d-=(facets(wx/3.6,q/3.1,41)-.5)*1.5*step(y,1.7,.6)+(facets(wx/1.4,q/1.3,43)-.5)*.34;
  return d*.8;
}
export const ground=-2.2;

// Where the crack runs, seen from the front.
export const crack=[[3.9,39],[3.3,36],[2.2,33.9],[1.75,32.2],[1.35,30.9],[2.05,29.6],[2.10,28.4],[2.78,27.2],[2.05,26.0],[2.12,25.0],[1.35,23.9],[1.75,22.4],[3.3,21.2],[3.1,19.6],[4.8,17.6],[4.4,15.4],[6.1,13.2],[6.4,11.2]];
export const crackAt=(x,y)=>{
  x+=(noise(x*1.1,y*1.1,3)-.5)*.62+(noise(x*3.7,y*3.7,9)-.5)*.20;let best=99,s=1,t0=0;
  for(let i=1;i<crack.length;i++){
    const a=crack[i-1],b=crack[i],dx=b[0]-a[0],dy=b[1]-a[1];let t=((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;
    const u=x-a[0]-dx*t,v=y-a[1]-dy*t,d=sqrt(u*u+v*v);if(d<best){best=d;s=u*-dy+v*dx>0?1:-1;t0=i-1+t;}
  }
  crackAlong=t0/(crack.length-1);return best*s;
};
export let crackAlong=0;

// The whole figure.
export function form(x,y,z){
  let rock=cliff(x,y,z),d=rock,p=0;
  if(y<3.4){const b=pedestal(x,y,z);if(b<d)p=0;d=smin(d,b,.6);}
  let body=60;
  if(y<12&&z>-4){
    let l=legs(x,y,z);
    if(l<2.2){
      const q=legLine(x,y),fan=step(abs(x),5.0,2.8)*step(y,4.4,3.0);
      const soft=step(y,6.75,6.0)*step(l,1.2,.2);
      l-=soft*(1-fan)*.40*worn(x,y,z)*tread(q/1.62+.2+(noise(x*.35,y*.3,8)-.5)*.3);
      // Cloth gathered below the crossed shins, spread like a shell.
      if(0){const a=Math.atan2(x+.2,6.9-y),r=sqrt((x+.2)**2+(6.9-y)**2);l-=fan*(.60+.46*Math.cos(a*13)*step(r,2.0,4.6));}
    }
    // Hem gathered below the crossed shins, spread like a shell.
    if(abs(x)<8&&y<7){
      const X=x+.2,Y=7.4-y,a=Math.atan2(X,Y),r=sqrt(X*X+Y*Y);
      let h=ell(X,y-2.4,z-6.2,5.6,2.9,3.0);h-=.34*Math.cos(a*12+.4)*step(r,2.2,5.2);
      l=smin(l,smax(h,r-5.9-.22*Math.cos(a*12+.4),.25),.22);
    }
    body=l;
  }
  if(y>5){
    let t=torso(x,y,z);
    if(t<2.5&&z>-1.5){
      const o=opening(x,y);
      if(o<.2){
        const near=o/slope,s=(-o-1.25)/(1.95*(1+.05*abs(x)));       // edge in metres, then the hanging folds
        t-=.38*step(near,.10,-.12);
        t-=o<-1.25?.60*worn(x,y,z)*tread(s+(noise(x*.3,y*.3,4)-.5)*.2)*step(-o,1.25,1.8)+.13*(1-step(-o,1.25,1.9)):.13*step(near,-.10,-.30);
        t+=.10*Math.exp(-(((near+1.05/slope)/.11)**2));
      }else if(y<18.4){
        // Edge of the inner cloth, slanting from his left shoulder.
        const e=(y-16.6)-(x-.6)*.42;if(e<0)t-=.17*step(e,0,-.12);
      }
      if(y>21.2&&y<24.6&&o>.2){const v=(y+z*.16-22.0)/.92,f=v-Math.floor(v);if(v>0&&v<3)t+=.13*step(abs(f-.5),.15,.0)*step(abs(x+.1),3.3,2.5);} // three lines of the neck
    }
    body=smin(body,t,1.1);
    let a=x<0?armsR(x,y,z):armsL(x,y,z);
    if(a<2.5){
      const f=x<0?(19.6-y)*.52+(x+10)*.34-z*.22:(19.6-y)*.52-(x-10)*.34-z*.22;
      a-=.58*worn(x+7,y,z)*tread(f*(y<13?.86:.72))*step(a,1.4,.2)*step(y,20.6,18.8);
      // Tread the forearm: the sleeve is stepped, and flat enough to climb.
      if(x>4&&y<13.4)a=smax(a,(y-stair(x,z))*.8,.30);
    }
    body=smin(body,a,.75);
  }
  if(body<1&&body>-1&&z>0){ // granite sheds its skin: a few shallow plates are gone
    const q=fbm(x*.21+11,y*.23,z*.21,4);if(q>.60)body+=(.07+.10*facets(x*.6,y*.6+z*.5,61))*step(q,.60,.625);
  }
  if(y>2&&y<11.5){
    const h=x<4&&y>5?handL(x,y,z):60,g=x<-4?handR(x,y,z):60;
    if(y>5)body=smin(body,limb(x,y,z,3.4,7.75,6.5,1.2,6.4,8.6,5.6,1.5),.5);
    body=smin(body,h,.10);body=smin(body,g,.10);
  }
  if(y>19.5){
    const dx=x-headAt[0],dy=y-headAt[1]-1.4,dz=z-headAt[2]+1.3,far=sqrt(dx*dx+dy*dy+dz*dz)-7.9;
    if(far<1.5){
      const X=dx/headScale,Y=(y-headAt[1])/headScale,Z=(z-headAt[2])/headScale;
      const h=head(Rx[0]*X+Rx[1]*Y+Rx[2]*Z,Ry[0]*X+Ry[1]*Y+Ry[2]*Z,Rz[0]*X+Rz[1]*Y+Rz[2]*Z)*headScale;
      body=smin(body,h,.35);
    }else body=min(body,far+.6);
  }
  if(body<1&&body>-1)body+=(fbm(x*.8,y*.8,z*.8+4,3)-.5)*(y>24?.11:.16);
  // Rock left standing against the arms, and the figure sinking into it below.
  figure=clamp((d-body)/.5+.5);d=smin(d,body,.55);
  if(y>10&&z>-3&&abs(d)<1.6){
    const c=crackAt(x,y),w=.10+.13*noise(y*.7,3,1)+.10*step(crackAlong,.75,.1);
    const depth=.62*step(z,-1.5,.5);
    if(c>0&&c<3)d+=.10*step(c,3,.0);                               // the far side has slipped back
    if(abs(c)<w+.3)d=smax(d,-max(abs(c)-w*(1-.25),-(d+depth)),.09);
  }
  return d;
}
// Treads of his left forearm, elbow to wrist.
export const treads=[[9.9,2.6,12.2],[8.7,3.7,11.3],[7.55,4.5,10.4],[6.4,5.25,9.5],[5.3,5.9,8.7]];
export const stair=(x,z)=>{
  // Distance down the arm from the elbow; every 1.45 m the sleeve falls .88 m.
  const s=((10.8-x)*5.6+(z-1.9)*4.1)/6.94,i=Math.floor(s/1.42),f=s/1.42-i;return 12.55-.88*(i+step(f,.70,1));
};
