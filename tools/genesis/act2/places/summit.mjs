// 15장 운상정 · a tiled pavilion, one pine, a stone over the gap and a little water.
import {add,beam,block,boulder,clamp,coil,cord,cross,curve,dot,dress,fbm,fibre,frame,hoop,lathe,leafCard,lerp,len,lighten,mix,Model,moss,mul,noise,pole,range,Rays,rng,rock,rope,round,sheet,smooth,stoneTint,sub,sweep,TAU,turner,unit,woods} from './lib.mjs';
import {limb,plates,rod,shoots,skin} from './wood.mjs';
import {mass} from './works.mjs';

// ------------------------------------------------------------------ 정자
// A six-sided pavilion as any Korean valley has one: a granite base, red posts,
// a raised floor with its rail, green beams, and a grey tiled roof whose corners
// lift. The entrance looks along +Z.
const pigment=(m,[r,g,b],wear=.16)=>{for(const p of m.parts.values())for(let i=0;i<p.position.length;i+=3){
  const [x,y,z]=p.position.slice(i,i+3),l=(p.color[i]+p.color[i+1]+p.color[i+2])/3,old=wear*smooth(noise(x*2.1+7,y*3,z*2.1)*.6+noise(x*9,y*6,z*9)*.4,.50,.80);
  [r,g,b].forEach((c,k)=>p.color[i+k]=lerp(c*(.45+.62*l),l*.95,old));}return m;};
const red=[1.28,.42,.27],green=[.42,.86,.64],ochre=[1.42,1.02,.50];
export function pavilion(){
  const body=new Model(),reds=new Model(),greens=new Model(),golds=new Model(),roof=new Model(),q=rng(1550);
  const R=2.02,B=.30,F=.86,E=3.02,side=TAU/6,at=(i,r,y)=>{const a=i*side;return [Math.cos(a)*r,y,Math.sin(a)*r];},half=Math.PI/6;
  // Base: cut granite kerbs round a paved floor, one step in front.
  for(let i=0;i<6;i++){
    const a=at(i,2.62,0),b=at(i+1,2.62,0),mid=mix(a,b,.5),l=len(sub(b,a)),yaw=-Math.atan2(b[2]-a[2],b[0]-a[0]);
    for(const s of [-1,1])block(body,q,add(add(mid,unit(sub(b,a)),s*l*.25),unit([mid[0],0,mid[2]]),-.20).map((v,k)=>k===1?.10:v),[l*.25-.006,.20,.20],{yaw,bevel:.12,chips:3,rough:.012,n:[5,2,2],moss:.12,dark:1.18});
    for(const [r,k] of [[1.62,.5],[.70,.5]]){const c=[Math.cos((i+k)*side)*r,.20,Math.sin((i+k)*side)*r];block(body,q,c,[.46,.09,r>1?.72:.42],{yaw:-((i+k)*side),bevel:.10,chips:2,rough:.012,n:[2,1,2],moss:.10,dark:1.08});}
    const p=at(i,R,B+.09);lathe(body,'A2_stone',[p[0],B-.02,p[2]],[[.27,0],[.275,.10],[.23,.19],[.175,.205]],{sides:14,wobble:.03,seed:i,uv:(u,j)=>[u*1.2+i*.3,j*.14],tint:stoneTint(q,{moss:.05,dark:1.2})});
    // Post, straight and round.
    pole(reds,q,[at(i,R,B+.17),at(i,R,1.6),at(i,R,E)],.118,.104,{kind:'brown',sides:14,step:.7,knots:.02,dark:.95});
  }
  block(body,q,[0,.085,2.84],[.62,.115,.25],{bevel:.16,chips:3,rough:.02,n:[4,1,2],moss:.2,dark:1.1});block(body,q,[0,.50,2.03],[.46,.10,.22],{bevel:.14,chips:3,rough:.015,n:[3,1,2],moss:.06,dark:1.14});block(body,q,[0,.33,2.05],[.38,.10,.18],{bevel:.2,n:[2,1,1],dark:.9});
  const edge=(i,r,y)=>[at(i,r,y),at(i+1,r,y)],cut=(m,i,r,y,w,h,o={})=>{const [a,b]=edge(i,r,y),d=unit(sub(b,a));beam(m,q,add(a,d,-(o.past??0)),add(b,d,o.past??0),w,h,{kind:'brown',warp:.0015,step:.7,hewn:.006,bevel:.10,...o});};
  for(let i=0;i<6;i++){
    // Floor frame, head beam, plate; between them a small carved strut.
    cut(reds,i,R,F-.13,.15,.24,{dark:.9});cut(greens,i,R,E-.30,.13,.25,{dark:1});cut(greens,i,R,E+.03,.24,.11,{dark:1.05,past:.16});
    const [a,b]=edge(i,R,E-.10),d=unit(sub(b,a)),l=len(sub(b,a));for(const t of [.33,.67]){const p=add(a,d,l*t);block(golds,q,p,[.115,.075,.055],{name:'A2_wood',scale:.5,yaw:-Math.atan2(d[2],d[0]),bevel:.45,rough:0,chips:0,n:[2,1,1],tint:()=>[.9,.9,.9]});}
    // Wing brackets: one tongue out under the eave, one along each beam.
    const o=unit(at(i,1,0)),p=at(i,R,E-.02);for(const [len_,y,h] of [[.46,-.16,.13],[.34,-.32,.12]]){beam(greens,q,add([p[0],E+y,p[2]],o,-.10),add([p[0],E+y+.05,p[2]],o,len_),.085,h,{kind:'brown',step:.3,hewn:0,bevel:.2,taper:.62});}
    for(const [s,e] of [[a,d],[b,mul(d,-1)]])beam(greens,q,add([s[0],E-.47,s[2]],e,.05),add([s[0],E-.455,s[2]],e,.52),.07,.13,{kind:'brown',step:.3,hewn:0,bevel:.2,taper:.5});
    // Rail with its bowed brackets, open in front.
    if(i===1)continue;
    const [ra,rb]=edge(i,R+.02,F),rd=unit(sub(rb,ra)),rl=len(sub(rb,ra)),out=unit(add(ra,rb)),n=5;
    const along=(t,y,off=0)=>add(add([ra[0],F+y,ra[2]],rd,rl*t),out,off);
    beam(reds,q,along(.05,.10,.02),along(.95,.10,.02),.05,.17,{kind:'brown',step:.7,hewn:0,dark:.9});beam(reds,q,along(.05,.21,.03),along(.95,.21,.03),.10,.05,{kind:'brown',step:.7,hewn:0});
    pole(reds,q,[along(-.03,.52,.17),along(1.03,.52,.17)],.036,.036,{kind:'brown',sides:8,knots:.02,step:.8});
    for(let k=0;k<=n;k++){const t=lerp(.07,.93,k/n),path=[along(t,.02,.055),along(t,.20,.115),along(t,.34,.060),along(t,.49,.17)];sweep(greens,'A2_wood',curve(path,.13),{up:rd,ring:[[-1,-1],[1,-1],[1,1],[-1,1]],soft:false,size:s=>[.018,.034+.012*Math.sin(s*9)],uv:(u,l2)=>[.4+u*.1,l2*.6+k],tint:()=>[.85,.85,.85]});}
  }
  // Boards, all one way.
  {const n=15,H=R*Math.cos(half)-.02;for(let i=0;i<n;i++){const w=2*H/n,z=-H+w*(i+.5),l=R-Math.abs(Math.abs(z)-w*.2)*Math.tan(half)-.05;beam(body,q,[-l,F-.02,z],[l,F-.02,z],w-.006,.055,{kind:'brown',dark:q.in(.92,1.12),step:1.2,hewn:.004,bevel:.05,warp:.001,up:[0,1,0]});}}
  // ---- Roof. Straight to the middle of each side, longer and higher at the corners.
  const Re=3.42,top=5.18,eave=E+.10,fold=a=>{const k=((a/side%1)+1.5)%1-.5;return clamp(Math.abs(k)*2);}, // 0 at a corner, 1 mid side
    hex=a=>{const k=((((a/side)%1)+1)%1-.5)*side;return Math.cos(half)/Math.cos(k);},
    reachAt=a=>Re*hex(a)*(1+.045*(1-fold(a))**2.2),
    high=(a,t)=>{t=Math.max(0,t);const lift=(1-fold(a))**2.6;return eave+(top-eave)*(.50*(1-t)+.50*Math.max(0,1-t)**2.3)+.40*lift*t**3.2;},
    P=(a,t,o=0)=>{const r=.10+(reachAt(a)-.10)*t;return [Math.cos(a)*r,high(a,t)+o,Math.sin(a)*r];};
  const slate=(p,v=1)=>{const g=noise(p[0]*1.7,p[1]*2.2,p[2]*1.7),f=noise(p[0]*8,p[1]*8,p[2]*8),c=v*(.72+.40*g+.16*(f-.5));return [c*.60,c*.655,c*.72];};
  const NU=48,NV=7,skinOf=(mat,o,tint,flip)=>{const id=range(NV+1,j=>range(NU+1,i=>{const a=i/NU*TAU,t=j/NV,p=P(a,t,o),e=.02,u=sub(P(a+e,t),P(a-e,t)),v=sub(P(a,Math.min(1,t+e)),P(a,Math.max(0,t-e)));let n=unit(cross(v,u));if(n[1]<0!==flip)n=mul(n,-1);return roof.vertex(mat,p,n,[p[0]*.6,p[2]*.6],tint(p));}));
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const c=[id[j][i],id[j][i+1],id[j+1][i+1],id[j+1][i]];roof.face(mat,...(flip?c:c.reverse()));}};
  skinOf('A2_tile',.0,p=>slate(p,.50),false);skinOf('A2_wood',-.13,()=>[.62,.30,.20],true);
  // Edge board under the tiles.
  {const ring=range(NU+1,i=>P(i/NU*TAU,.985,-.085));sweep(reds,'A2_wood',ring,{up:[0,1,0],ring:[[-1,-1],[1,-1],[1,1],[-1,1]],soft:false,size:()=>[.028,.058],uv:(u,l)=>[.42+u*.05,l*.5],tint:()=>[.95,.95,.95]});}
  // Rafters: round, their ends green with a pale ring.
  for(let i=0;i<42;i++){const a=(i+.5)/42*TAU,c=Math.round(a/side)*side,k=1-fold(a),fan=lerp(a,c,.10*k),from=P(fan,.30,-.22),to=P(a,.955,-.20);pole(reds,q,[from,mix(from,to,.5).map((v,j)=>j===1?P(lerp(fan,a,.5),.63,-.205)[1]:v),to],.050,.046,{kind:'brown',sides:6,knots:0,step:1.4,dark:.9,caps:false});
    const d=unit(sub(to,from));pole(greens,q,[add(to,d,-.16),add(to,d,.012)],.052,.049,{kind:'brown',sides:6,knots:0,step:1});}
  // Round tiles, in straight courses down each of the six faces.
  const rows=17,gap=Re*1.02/rows,arc=[[1,-.25],[.86,.45],[.5,.87],[0,1],[-.5,.87],[-.86,.45],[-1,-.25]];
  for(let s=0;s<6;s++){
    const mid=(s+.5)*side,ux=[-Math.sin(mid),Math.cos(mid)],uz=[Math.cos(mid),Math.sin(mid)];
    for(let r=0;r<rows;r++){
      const x=(r-(rows-1)/2)*gap,low=Math.abs(x)/Math.tan(half)+.10,end=(()=>{let z=2;for(let k=0;k<14;k++){const a=Math.atan2(uz[1]*z+ux[1]*x,uz[0]*z+ux[0]*x);z*=reachAt(a)*1.012/Math.hypot(uz[0]*z+ux[0]*x,uz[1]*z+ux[1]*x);}return z;})();
      if(end-low<.10)continue;const n=Math.max(2,Math.ceil((end-low)/.55)),v=q.in(.86,1.14);
      const line=range(n+1,j=>{const z=lerp(low,end,j/n),X=uz[0]*z+ux[0]*x,Z=uz[1]*z+ux[1]*x,a=Math.atan2(Z,X),t=(Math.hypot(X,Z)-.10)/(reachAt(a)-.10);return [X,high(a,t)+.018,Z];});
      sweep(roof,'A2_tile',line,{up:[0,1,0],ring:arc,soft:true,size:()=>[.062,.070],uv:(u,l)=>[u*.5+r*.37,l*.7+r*.21],tint:(t,j,p)=>{const step=(t*(end-low)/.30)%1;return slate(p,v*(1.02-.30*smooth(step,.82,.98)));},caps:{name:'A2_tile',cell:[.5,.5,.06,.06],tint:[.74,.78,.82]}});
    }
    // Hip ridge: a course of flat tiles, a round one on top, lifted at its end.
    const a=s*side,hip=range(9,j=>{const t=lerp(.05,.985,j/8);return P(a,t,.075+.10*t**6);});
    sweep(roof,'A2_tile',hip,{up:[0,1,0],ring:[[-1,-1],[1,-1],[1,1],[-1,1]],soft:false,size:()=>[.085,.085],uv:(u,l)=>[u,l*.8],tint:(t,j,p)=>slate(p,.72+.2*(j%2)),caps:{name:'A2_tile',cell:[.5,.5,.06,.06],tint:[.62,.66,.70]}});
    sweep(roof,'A2_tile',hip.map(p=>add(p,[0,.105,0])),{up:[0,1,0],ring:arc,soft:true,size:()=>[.075,.075],uv:(u,l)=>[u*.5,l*.8],tint:(t,j,p)=>slate(p,1.02),caps:{name:'A2_tile',cell:[.5,.5,.06,.06],tint:[.74,.78,.82]}});
  }
  // The jar finial that closes the point.
  lathe(roof,'A2_tile',[0,top-.20,0],[[.40,-.05],[.36,.10],[.25,.20],[.23,.25],[.30,.29],[.30,.33],[.20,.37],[.155,.42],[.20,.50],[.235,.60],[.21,.71],[.13,.79],[.085,.83],[.12,.87],[.125,.93],[.075,1.01],[.028,1.08],[.001,1.10]],{sides:18,uv:(u,i)=>[u*1.2,i*.07],tint:p=>slate(p,1.0)});
  body.add(pigment(reds,red)).add(pigment(greens,green,.22)).add(pigment(golds,ochre));
  // Two mats, and a gourd on the post behind.
  for(const [x,z] of [[-.62,-.10],[.64,-.06]]){const Q=(r,a,h)=>[x+Math.cos(a)*r,F+.022+h,z+Math.sin(a)*r];rope(body,q,range(101,i=>{const a=i/20*TAU;return Q(.035+i/100*.235,a,.012);}),.027,{strands:1,sides:4,step:.12,dark:1.05});}
  {const p=at(4,R,1.92);cord(body,q,[add(p,[.10,.20,.10]),add(p,[.12,.05,.13])],.006);lathe(body,'A2_ceramic',add(p,[.12,-.25,.14]),[[.001,0],[.055,.012],[.075,.07],[.055,.13],[.028,.165],[.040,.205],[.036,.245],[.014,.285],[.012,.31]],{sides:12,uv:(u,i)=>[u*.4,.2+i*.02],tint:()=>[1.05,.86,.55]});}
  return {body,roof};
}
// ------------------------------------------------------------- 구름 소나무
const wide=[[.010,.725,.340,.836],[.004,.867,.348,.988]],clump=[.373,.697,.650,.975],tuft=[[.836,.727,.994,1],[.662,.758,.811,1]];
// One cloud of needles: a low dome, dense above, its rim feathered outwards.
export function cloud(m,q,at,rx,rz,h,{yaw=0,shade=1,n=null}={}){
  const area=rx*rz*Math.PI,count=n??Math.round(area*13+8),c=Math.cos(yaw),s=Math.sin(yaw),from=add(at,[0,-h*1.5-.35,0]),hue=q();
  for(let i=0;i<count;i++){
    const r=Math.sqrt((i+.5)/count),a=i*2.39996+hue*6,lx=Math.cos(a)*r*rx,lz=Math.sin(a)*r*rz,wob=1+.40*(noise(Math.cos(a)*1.5+hue*9,r*2,Math.sin(a)*1.5)-.5)*2,x=(c*lx+s*lz)*wob,z=(c*lz-s*lx)*wob,y=h*(1-r**2.4)+q.in(-.07,.07)+h*1.05*(noise(x*2.1+hue*7,1,z*2.1)-.5),p=add(at,[x,y,z]),out=unit([x/(rx*rx),(.9-r*.55)/Math.max(.25,h),z/(rz*rz)]);
    const size=q.in(.30,.42)*lerp(1.05,.86,r),light=shade*lerp(.42,.86,smooth(y/h+(noise(x*2+hue*5,2,z*2)-.5)*.6,-.1,.95)),t=q()*TAU,[ux,,uz]=frame(out,t);
    leafCard(m,'A2_needles',p,mul(ux,size),mul(uz,size),clump,{from,shade:light,sway:.35+.4*r,hue:clamp(hue*.4+q()*.6)});
    // Side sprays, standing: these draw the flat-bottomed outline.
    if(i%2===0){const b=a+q.in(-.5,.5),d=unit([c*Math.cos(b)+s*Math.sin(b),0,c*Math.sin(b)-s*Math.cos(b)]),side=[-d[2],0,d[0]],cell=wide[q()*2|0],w=q.in(.42,.60);leafCard(m,'A2_needles',add(add(at,[x*.94,y*.72+.035,z*.94]),[0,0,0]),mul(unit(add(side,d,q.in(-.5,.5))),w),add([0,.155*w/.5,0],d,.10),cell,{from,shade:light*.9,sway:.4,hue:clamp(hue*.4+q()*.6)});}
    // Young shoots stand up out of the dome here and there.
    if(i%5===2){const w=q.in(.17,.24),b=q()*TAU,up=unit([x*.25+q.in(-.3,.3),1,z*.25+q.in(-.3,.3)]);leafCard(m,'A2_needles',add(p,up,w*.55),mul(unit([Math.cos(b),0,Math.sin(b)]),w*.62),mul(up,w),tuft[q()*2|0],{from,shade:Math.min(1,light*1.15),sway:.6,hue:clamp(.3+q()*.6)});}
  }
}
export function cloudPine(){
  const body=new Model(),wood=new Model(),leaf=new Model(),q=rng(1560);
  // The rock it split and has held together since.
  mass(body,33,[.55,.18,.10],[1.75,1.05,1.30],{turn:[.3,.05,-.10],moss:.45,keep:1900,planes:12,rough:.06});mass(body,41,[-1.25,.02,-.25],[1.15,.82,1.05],{turn:[1.2,0,.10],moss:.5,keep:1200,planes:11,dark:.94});mass(body,52,[-.35,-.12,1.15],[.85,.52,.60],{turn:[2.1,0,0],moss:.5,keep:700,dark:.96});
  const spine=[[-.42,-.3,.02,.52],[-.40,.75,.06,.44],[-.22,1.55,.12,.40],[.42,2.20,.12,.38],[1.22,2.72,-.05,.355],[1.70,3.45,-.18,.325],[1.52,4.30,-.10,.285],[.82,4.95,.08,.250],[.05,5.55,.18,.215],[-.18,6.35,.08,.170],[.22,7.05,-.08,.125],[.72,7.55,-.12,.080],[.86,8.10,-.10,.035]];
  const L=(pts,tiles=2,k=.14)=>limb(pts,{tiles,k}),strands=[L(spine,4,.26)];
  const arms=[
    [[1.55,3.25,-.12,.23],[2.35,3.10,.28,.185],[3.20,3.42,.42,.145],[3.95,3.28,.78,.105],[4.75,3.62,.80,.065],[5.25,3.66,1.0,.03]],
    [[1.46,4.42,-.05,.19],[.70,4.30,.78,.145],[-.25,4.55,1.22,.11],[-1.10,4.40,1.52,.07],[-1.75,4.62,1.62,.03]],
    [[.92,4.92,.06,.18],[1.75,5.20,-.66,.135],[2.55,5.48,-.96,.095],[3.20,5.42,-1.32,.055],[3.6,5.58,-1.45,.025]],
    [[.05,5.62,.18,.165],[-.92,5.72,-.30,.125],[-1.72,6.12,-.34,.09],[-2.42,6.06,-.12,.05],[-2.85,6.22,-.08,.025]],
    [[-.12,6.45,.06,.135],[.72,6.55,.62,.095],[1.50,6.86,.82,.06],[2.05,6.86,.92,.028]],
    [[1.62,3.75,-.18,.14],[1.95,3.95,-1.05,.10],[1.75,4.18,-1.75,.06],[1.95,4.25,-2.15,.028]],
  ].map(p=>L(p));
  strands.push(...arms,L([[-.30,1.35,.05,.17],[-.78,1.72,-.16,.13],[-1.02,1.80,-.26,.115]],2,.08));
  // Roots grip the outside of the stone and go down in its cracks.
  const base=new Rays([body]),down=(x,z)=>{const h=base.hit([x,4,z],[0,-1,0],6);return h>=6?-.3:4-h;};
  for(const [a,l,r] of [[.15,1.95,.21],[1.05,1.75,.19],[1.95,1.55,.17],[2.9,1.6,.20],[4.1,1.45,.17],[5.2,1.85,.20]]){const pts=[[-.42+Math.cos(a)*.16,1.12,.03+Math.sin(a)*.16,r*1.1]];for(let i=1;i<=7;i++){const t=i/7,b=a+.5*Math.sin(t*3+a*3)*t,x=-.42+Math.cos(b)*(.20+l*t),z=.03+Math.sin(b)*(.20+l*t);pts.push([x,Math.min(1.12-.2*t,down(x,z)+r*(.42-.5*t)),z,Math.max(.03,r*lerp(1,.22,t))]);}strands.push(L(pts,1,.12));}
  const bare=p=>noise(p[0]*1.6+3,p[1]*1.2,p[2]*1.6),tint=(p,n,s)=>{const v=.36+.34*bare(p),up=smooth(p[1]+(bare(p)-.5)*1.6,2.4,5.2),c=mix([v,v*.96,v*.94],[v*1.50,v*.88,v*.60],up*.85);return mix(c,[v*.50,v*.62,v*.34],.5*smooth(.9-up+(bare(p)-.5),.55,1.1)*smooth(-n[2]+.5,.2,1));};
  skin(wood,'A2_bark',strands,{h:.05,tris:9000,error:.010,relief:plates({deep:.85,burls:[[.95,2.62,.28,.20],[1.30,4.52,.16,.18],[-.38,1.95,.30,.16]]}),tint});
  // Clouds: a shelf over every arm's outer half, the crown a little apart.
  const put=(p,rx,rz,h,yaw=0,o={})=>{cloud(leaf,q,add(p,[0,.10,0]),rx,rz,h,{yaw,...o});};
  const twig=(from,to,r)=>rod(wood,'A2_bark',[[...from.slice(0,3),r],[...add(mix(from.slice(0,3),to,.55),[0,-.06,0]),r*.7],[...to,r*.3]],{sides:4,tint:p=>tint(p,[0,0,1]),step:.4});
  const shelf=[[0,[[.50,.95,.72,.34],[.74,1.12,.82,.38],[.97,.86,.66,.30]]],[1,[[.55,.92,.70,.32],[.93,.98,.74,.34]]],[2,[[.52,.88,.70,.32],[.92,.96,.74,.32]]],[3,[[.50,.86,.70,.32],[.90,.98,.72,.34]]],[4,[[.50,.84,.70,.32],[.95,.90,.70,.32]]],[5,[[.80,.92,.74,.32]]]];
  for(const [k,list] of shelf)for(const [t,rx,rz,h] of list){const pts=arms[k].pts,i=Math.min(pts.length-1,Math.round(t*(pts.length-1))),p=pts[i],e=pts[Math.max(0,i-4)],yaw=Math.atan2(-(p[2]-e[2]),p[0]-e[0]),c=add(p.slice(0,3),[q.in(-.12,.12),.24+p[3],q.in(-.12,.12)]);
    put(c,rx,rz,h,yaw);for(let j=0;j<5;j++){const a=j/5*TAU+q(),o=add(c,[Math.cos(a)*rx*.62,.04,Math.sin(a)*rz*.62]);twig(pts[Math.max(0,i-2-(j%3)*2)],o,.026);}}
  for(const [p,rx,rz,h] of [[[.70,8.12,-.10],1.02,.88,.46],[[-.35,7.35,.20],.82,.70,.36],[[1.40,7.72,-.55],.70,.60,.30],[[-.15,6.95,-.62],.72,.62,.30]]){put(p,rx,rz,h,q()*3);for(let j=0;j<5;j++){const a=j/5*TAU+q();twig(strands[0].pts[Math.round(strands[0].pts.length*.90)],add(p,[Math.cos(a)*rx*.55,.05,Math.sin(a)*rz*.55]),.028);}}
  body.add(wood);return {body,needles:leaf};
}
// --------------------------------------------------------------- 돌다리
// Top of the slab is y = 0: it is laid along a walkable deck, not on the ground.
export function slabBridge(){
  const m=new Model(),q=rng(1570),W=.60,T=.17,cuts=[[-5.35,-1.72],[-1.66,1.98],[2.04,5.40]];
  for(const [i,[a,b]] of cuts.entries()){
    const shape=lighten(blockLong(q,(b-a)/2,T,W+[.02,-.03,.03][i]),900,.004),c=[(a+b)/2,-T+[0,.012,-.010][i],[.03,-.05,.04][i]],r=turner([.010,-.016,.012][i],[.012,-.010,.006][i],0),g=stoneTint(q,{moss:.42,dark:[1,.93,1.04][i],warm:.02});
    // Feet have kept the middle bare.
    dress(m,'A2_stone',shape,{at:p=>add(c,r(p)),direct:r,scale:.42,shift:[q()*3,q()*3],tint:(p,n)=>{const t=g(p,n),k=smooth(1-Math.abs(p[2])/.38,.0,.7)*smooth(n[1],.6,.95),v=1.02+.2*(noise(p[0]*3,1,p[2]*3)-.5);return mix(t,[v,v*.97,v*.92],k*.75);}});
  }
  // Two natural piers: what the gap left standing, levelled with wedges.
  for(const [x,s] of [[-1.69,91],[2.01,67]]){
    mass(m,s,[x,-1.02,0],[.66,.72,.72],{turn:[.4,0,.05],moss:.35,keep:700,planes:11});mass(m,s+4,[x+.08,-2.35,.06],[.92,1.02,.94],{turn:[1.9,.05,0],moss:.4,keep:800,planes:12,dark:.94});mass(m,s+9,[x-.10,-3.85,-.05],[1.25,1.05,1.20],{turn:[.9,0,.05],moss:.4,keep:700,dark:.88});
    for(const [dx,dz,k] of [[-.20,.34,.12],[.22,-.30,.13],[.05,.42,.09]])block(m,q,[x+dx,-2*T-.05,dz],[k,.055,k*.8],{yaw:q()*3,bevel:.3,n:[1,1,1],moss:.2});
  }
  for(const s of [-1,1]){boulder(m,120+s,[s*5.35,-.42,.55*s],[.55,.42,.50],{moss:.5,level:2});boulder(m,124+s,[s*5.25,-.50,-.62*s],[.50,.44,.46],{moss:.5,level:2});}
  return {body:m};
}
function blockLong(q,hx,hy,hz){
  // A split slab: long, never quite straight, its edges broken in shallow bites.
  const nx=34,nz=6,ny=2,pts=[],ids=new Map(),faces=[],s=q()*50,put=(i,j,k)=>{const key=[i,j,k].join();if(ids.has(key))return ids.get(key);const u=i/nx*2-1,v=j/ny*2-1,w=k/nz*2-1,edge=1-.16*(noise(u*6+s,Math.sign(w)*3,1)**1.5)-.05*Math.abs(v)-.06*smooth(Math.abs(u),.92,1),x=u*hx*(1-.012*noise(w*3+s,v,2)-.004*Math.abs(v)),z=w*hz*edge,round=Math.max(0,Math.abs(w)-.72)/.28,y=v*hy*(1-.22*round*round-.10*smooth(Math.abs(u),.95,1))+(v>0?.022*(fbm(x*1.6+s,1,z*2.2,3)-.5)*2-.018*(1-w*w):.05*(fbm(x+s,5,z*2,2)-.5)*2)-.022*(1-u*u);ids.set(key,pts.length);pts.push([x,y,z]);return pts.length-1;};
  const quad=(a,b,c,d)=>faces.push([a,b,c],[a,c,d]);
  for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){quad(put(i,ny,k),put(i,ny,k+1),put(i+1,ny,k+1),put(i+1,ny,k));quad(put(i,0,k),put(i+1,0,k),put(i+1,0,k+1),put(i,0,k+1));}
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){quad(put(i,j,nz),put(i+1,j,nz),put(i+1,j+1,nz),put(i,j+1,nz));quad(put(i,j,0),put(i,j+1,0),put(i+1,j+1,0),put(i+1,j,0));}
  for(let j=0;j<ny;j++)for(let k=0;k<nz;k++){quad(put(nx,j,k),put(nx,j+1,k),put(nx,j+1,k+1),put(nx,j,k+1));quad(put(0,j,k),put(0,j,k+1),put(0,j+1,k+1),put(0,j+1,k));}
  return {pts,faces};
}
// ----------------------------------------------------------------- 바둑판
export function baduk(){
  const m=new Model(),q=rng(1580),y=.262,W=.225,Z=.24;
  beam(m,q,[-W,y-.045,0],[W,y-.045,0],Z*2,.09,{kind:'brown',dark:1.05,step:.2,bevel:.06,hewn:0,warp:0});for(const x of [-1,1])for(const z of [-1,1])pole(m,q,[[x*.165,.0,z*.18],[x*.165,.05,z*.18],[x*.165,y-.085,z*.18]],.026,.036,{kind:'brown',sides:8,dark:.72,step:.06,knots:.02});
  // Nineteen lines each way, rubbed thin toward one corner.
  const ink=(a,b)=>{const d=unit(sub(b,a)),s=mul(cross(d,[0,1,0]),.0009),ids=[add(a,s),add(b,s),add(b,s,-1),add(a,s,-1)].map((p,i)=>m.vertex('A2_wood',p,[0,1,0],[.05+.01*i,.2],[.09,.08,.07]));m.face('A2_wood',ids[0],ids[1],ids[2],ids[3]);};
  const top=y+.0008,g=i=>-.198+i*.022,h=i=>-.212+i*.02355;for(let i=0;i<19;i++){ink([g(i),top,h(0)],[g(i),top,h(18)]);ink([g(0),top,h(i)],[g(18),top,h(i)]);}
  const stone=(x,z,white,yy=top)=>{const t=white?[1.45,1.42,1.34]:[.075,.075,.085];lathe(m,'A2_ceramic',[x+q.in(-.0012,.0012),yy,z+q.in(-.0012,.0012)],[[.001,0],[.0072,.0012],[.0102,.0042],[.0072,.0072],[.001,.0084]],{sides:9,uv:u=>[u*.2,white?.585:.62],tint:()=>t});};
  // An opening left where it was: white answers in one corner, then nothing.
  for(const [i,j,w] of [[3,3,0],[15,3,1],[3,15,1],[15,16,0],[2,5,1],[5,2,0],[2,13,0],[4,16,1],[5,14,0],[13,16,1],[16,14,1],[9,3,0]])stone(g(i),h(j),w);
  for(const [x,z,w,open] of [[.36,.10,1,true],[-.36,-.12,0,false]]){lathe(m,'A2_wood',[x,0,z],[[.045,0],[.066,.012],[.080,.045],[.074,.078],[.062,.092],[.058,.090]],{sides:18,uv:(u,i)=>[woods.brown[0]+woods.brown[1]*(u<.5?u*2:2-u*2),i*.05],tint:()=>[.62,.50,.42]});
    if(open){lathe(m,'A2_wood',[x,0,z],[[.058,.090],[.052,.062],[.001,.060]],{sides:18,uv:u=>[.5,u*.1],tint:()=>[.25,.2,.17]});for(let k=0;k<13;k++){const a=k*2.4,r=.011*Math.sqrt(k);stone(x+Math.cos(a)*r,z+Math.sin(a)*r,w,.060+.004*q());}lathe(m,'A2_wood',[x+.13,0,z+.07],[[.064,.004],[.066,.010],[.050,.020],[.012,.025],[.010,.034],[.001,.036]],{sides:18,uv:u=>[.5+u*.1,.3],tint:()=>[.66,.54,.45]});}
    else lathe(m,'A2_wood',[x,0,z],[[.066,.090],[.067,.098],[.048,.108],[.012,.113],[.010,.122],[.001,.124]],{sides:18,uv:u=>[.5+u*.1,.3],tint:()=>[.66,.54,.45]});}
  return {body:m};
}
// ---------------------------------------------------------------- 못가 돌
const pond=(seed,list)=>()=>{const m=new Model();for(const [i,[at,half,turn,o]] of list.entries())mass(m,seed+i*3,at,half,{turn,moss:.5,keep:500,planes:12,rough:.06,...o});for(const p of m.parts.values())for(let i=0;i<p.position.length;i+=3){const y=p.position[i+1],k=lerp(.46,1,smooth(y,.02,.16));for(let a=0;a<3;a++)p.color[i+a]*=k;}return {body:m};};
export default {
  pavilion:{make:pavilion,bake:{reach:1.1,rays:24}},
  'cloud-pine':{make:cloudPine,bake:{reach:.9,ratios:[.42,.12]}},
  'slab-bridge':{make:slabBridge,bake:{reach:.9,ground:false}},
  baduk:{make:baduk,bake:{reach:.09,floor:.3,ratios:[.40,.12],errors:[.04,.12]}},
  'pond-stone-a':{make:pond(150,[[[0,.05,0],[.92,.26,.62],[.2,.03,.02],{flat:.6,keep:800}],[[.78,.02,.42],[.34,.20,.28],[1,0,0]]]),bake:{reach:.5}},
  'pond-stone-b':{make:pond(171,[[[0,.36,0],[.42,.62,.34],[.5,.05,.12],{keep:800}],[[.42,.05,.20],[.36,.24,.30],[2,0,0]],[[-.36,.0,.26],[.26,.16,.22],[.4,0,0]]]),bake:{reach:.5}},
  'pond-stone-c':{make:pond(196,[[[-.55,.02,0],[.40,.20,.32],[.2,0,.04]],[[.05,.04,.12],[.34,.24,.30],[1.4,.05,0]],[[.58,.0,-.04],[.38,.17,.30],[2.6,0,0]],[[.18,-.02,-.34],[.22,.14,.20],[.9,0,0]]]),bake:{reach:.5}},
};
