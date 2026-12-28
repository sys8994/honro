// 20장 · what holds the last stretch of dark up and what is left of the inn outside it.
// `root-fall`: roots of the wood that came through the roof, down the wall and out over the floor (front +z, wall behind).
// `inn-floor`: the raised floor (기단) the inn stood on, with its edge stones, a doorstep, the corner of a wall and the
// flues of its one warm room. The cornerstones and the hearth inside it are `tavern-ruin`. Rows: catalog.mjs.
import {block,boulder,fbm,lerp,mix,Model,noise,rng,smooth} from './lib.mjs';
import {limb as L,skin,rod} from './wood.mjs';

// [x on the wall, height it comes from, thickness, where it ends x, z, which way it swings]
export const falls=[[-1.7,5.4,.30,-3.6,4.6,.5],[-.55,6.0,.46,-.9,6.4,-.7],[.75,5.6,.36,2.5,5.2,.6],[1.9,5.0,.26,4.4,2.9,-.4],[-2.6,4.6,.20,-4.4,1.7,.3]];
export const spineOf=([x,h,r,ex,ez,s])=>[[x*.8,h,-1.3,r*.9],[x*.9,h*.72,-.75,r],[x*1.02,h*.42,-.42,r*1.05],[x*1.05,h*.17,.02,r*1.15],[lerp(x,ex,.16),.30,.75,r*1.1],[lerp(x,ex,.36)+s*.35,.14,1+(ez-1)*.30,r*.86],[lerp(x,ex,.60)-s*.30,.07,1+(ez-1)*.56,r*.62],[lerp(x,ex,.82)+s*.18,.02,1+(ez-1)*.80,r*.40],[ex,-.12,ez,r*.16]];
function rootFall(){
  const m=new Model(),q=rng(2020),mains=falls.map(f=>L(spineOf(f),{tiles:3,k:.22})),strands=[...mains];
  // They fork where the floor stops them.
  for(const [i,f] of falls.entries()){const p=spineOf(f);for(const [n,a,l,k] of [[4,-1,1.5,.5],[5,1,1.7,.55],[6,-1,1.2,.5]]){if(i===4&&n>4)continue;const [x,y,z,r]=p[n],s=a*(i%2?1:-1);
    strands.push(L([[x,y,z,r*k],[x+s*l*.34,y*.6,z+l*.30,r*k*.85],[x+s*l*.72,.03,z+l*.62+q.in(-.2,.2),r*k*.5],[x+s*l*1.0,-.12,z+l*1.05,r*k*.16]],{tiles:1,k:.12}));}}
  const tint=([x,y,z],n)=>{const g=noise(x*1.7,y*1.5,z*1.7),v=.50+.42*g,clay=smooth(.5-y+(g-.5)*.5,.05,.45)*.55,damp=smooth(n[1]+(g-.5)*1.2,.3,.95)*smooth(y,2.2,.2);return mix(mix([v*1.12,v*.86,v*.62],[v*.90,v*.62,v*.40],clay),[v*.50,v*.62,v*.26],damp*.45);};
  skin(m,'A2_wood',strands,{h:.075,tris:4200,error:.016,relief:(x,y,z,r)=>((1-Math.abs(2*noise(x*5,y*1.1,z*5)-1))**2-.3)*.07*Math.min(1,.25+r/.35)+(fbm(x*2,y*1.3,z*2,2)-.5)*.10*Math.min(1,r/.3),tint,mode:'bare'});
  // Hair of the roots, hanging free of the wall.
  for(let i=0;i<26;i++){const x=q.in(-3,2.6),y=q.in(2.6,5),l=q.in(.7,2.0),z=-.75+q.in(-.15,.55);rod(m,'A2_wood',[[x,y,z-.25,.022],[x+q.in(-.12,.12),y-l*.5,z+.05,.016],[x+q.in(-.25,.25),y-l,z+q.in(0,.18),.005]],{tint,mode:'bare',sides:3,step:.6});}
  return {body:m};
}

// `root-run`: the same roots where they only cross the ground, from the foot of a tree outward.
function rootRun(){
  const m=new Model(),strands=[];
  for(const [i,f] of falls.entries()){const p=spineOf(f).slice(4).map(([x,y,z,r],n)=>[x,y*.8-.02+(n===1?.05:0),z-.5,r*.85]);p.unshift([p[0][0]*.55,.18,-.6,p[0][3]*1.05]);strands.push(L(p,{tiles:2,k:.2}));
    for(const [n,a,l] of [[2,1,1.4],[3,-1,1.2]]){const [x,y,z,r]=p[n],s=a*(i%2?1:-1);strands.push(L([[x,y,z,r*.5],[x+s*l*.5,y*.6,z+l*.5,r*.4],[x+s*l,-.12,z+l,r*.1]],{tiles:1,k:.1}));}}
  strands.push(L([[-2.2,-.05,-.5,.3],[-.8,.12,-.6,.34],[.8,.12,-.6,.34],[2.2,-.05,-.5,.26]],{tiles:2,k:.2}));
  const tint=([x,y,z],n)=>{const g=noise(x*1.7,y*1.5,z*1.7),v=.36+.34*g,green=smooth(n[1]+(g-.5)*1.4,.35,1);return mix([v*1.08,v*.94,v*.80],[v*.56,v*.72,v*.28],green*.7);};
  skin(m,'A2_wood',strands,{h:.07,tris:2200,error:.018,relief:(x,y,z,r)=>((1-Math.abs(2*noise(x*3,y*3,z*3)-1))**2-.3)*.06*Math.min(1,.25+r/.35),tint,mode:'bare'});
  return {body:m};
}

export const floor={half:[4.3,2.9],tall:.42};
function innFloor(){
  const m=new Model(),q=rng(2021),{half:[X,Z],tall:T}=floor;
  const edge=(ax,az,bx,bz,skip)=>{const l=Math.hypot(bx-ax,bz-az),yaw=-Math.atan2(bz-az,bx-ax);let s=0;while(s<l-.2){const w=Math.min(l-s,q.in(.62,1.25)),t=(s+w/2)/l;s+=w;const gone=skip(t,s);if(gone>1)continue;
    const out=gone*q.in(.15,.6),nx=(bz-az)/l,nz=-(bx-ax)/l;block(m,q,[lerp(ax,bx,t)-nx*-out,T/2-.16-gone*.16,lerp(az,bz,t)-nz*-out],[w/2-.02,T/2+.12,q.in(.20,.28)],{yaw:yaw+q.in(-.04,.04)+gone*q.in(-.4,.4),roll:gone*q.in(-.25,.25),pitch:gone*.25,bevel:.12,chips:5,rough:.035,n:[4,2,2],moss:.55,dark:.95});}};
  // South side, west, east, and the back; the southeast corner has slid into the field.
  edge(-X,Z,X,Z,t=>t>.36&&t<.52?2:t>.86?(q()<.4?2:1):0);edge(-X,-Z,-X,Z,t=>t>.55&&t<.7?1:0);edge(X,Z,X,-Z,t=>t<.3?1:t>.45&&t<.58?2:0);edge(X,-Z,-X,-Z,t=>t>.2&&t<.4?1:0);
  // 섬돌: one long stone, hollowed by shoes.
  block(m,q,[-.5,.07,Z+.42],[.98,.17,.34],{yaw:.03,roll:-.03,bevel:.16,chips:3,rough:.02,n:[6,2,3],moss:.3,dark:1.12});
  // The corner that still stands: earth and stone laid in courses, broken down in steps from it.
  const wall=(ax,az,bx,bz,h)=>{const l=Math.hypot(bx-ax,bz-az),yaw=-Math.atan2(bz-az,bx-ax);for(let c=0;c*.30<h(0)||c<2;c++){let s=(c%2)*-.2;while(s<l){const w=q.in(.42,.78),t=Math.max(0,s+w/2)/l;s+=w;if(t>1||c*.30>h(t)-.12)continue;
    block(m,q,[lerp(ax,bx,t),T+.10+c*.30,lerp(az,bz,t)],[w/2+.01,.165,.22],{yaw:yaw+q.in(-.06,.06),roll:q.in(-.03,.03),bevel:.22,chips:4,rough:.04,n:[2,2,2],moss:.5,dark:q.in(.78,1.05),warm:.06});}if(c>9)break;}};
  const lean=t=>1.75*(1-smooth(t+.10*noise(t*9,1,1),.12,.95))+.22;
  wall(-X+.65,-Z+.55,.2,-Z+.5,lean);wall(-X+.6,-Z+.75,-X+.7,.9,t=>lean(t)*.86);
  // Flat stones over the flues of the warm room; three have fallen in.
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){const sunk=(i*3+j)%5===2;if((i+j*2)%7===6)continue;block(m,q,[.35-2.9+i*.92+q.in(-.06,.06)-.3,T-.02-(sunk?.13:0),-1.15+j*.86+q.in(-.05,.05)],[.42,.075,.39],{yaw:q.in(-.12,.12),roll:sunk?q.in(-.22,.22):q.in(-.03,.03),pitch:sunk?.14:0,bevel:.2,chips:4,rough:.025,n:[3,2,3],moss:.45,dark:sunk?.6:.92});}
  // What fell from the wall.
  for(let i=0;i<13;i++){const a=q.in(-X-.9,-.4),s=q.in(.10,.23);boulder(m,2100+i,[a,q()<.5?T+s*.2:s*.25,a<-X?q.in(-Z,1):-Z-q.in(.35,1.1)],[s*1.3,s*.75,s],{moss:.5,dark:.92});}
  return {body:m};
}
export default {'root-fall':{make:rootFall,bake:{rays:14,reach:.8}},'root-run':{make:rootRun,bake:{rays:14,reach:.5}},'inn-floor':{make:innFloor,bake:{rays:14,reach:.6,first:[.24,.02],ratios:[.12,.05],errors:[.04,.12]}}};
