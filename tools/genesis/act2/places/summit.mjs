// 15장 운상정 · one open roof, one pine, a stone over the gap and a little water.
import {add,beam,block,boulder,clamp,coil,cord,cross,curve,dot,dress,fbm,fibre,frame,hoop,lathe,leafCard,lerp,len,lighten,mix,Model,moss,mul,noise,pole,range,Rays,rng,rock,rope,round,sheet,smooth,stoneTint,sub,sweep,TAU,turner,unit,woods} from './lib.mjs';
import {limb,plates,rod,shoots,skin} from './wood.mjs';
import {mass} from './works.mjs';

// ------------------------------------------------------------------ 정자
// Six posts on field stones, a low floor, a thatch gone the colour of rock.
export function pavilion(){
  const body=new Model(),roof=new Model(),q=rng(1550),R=1.82,F=.46,E=2.42,at=(i,r,y)=>{const a=(i+.5)/6*TAU;return [Math.cos(a)*r,y,Math.sin(a)*r];};
  for(let i=0;i<6;i++){
    const p=at(i,R,0);block(body,q,[p[0],.06,p[2]],[.25,.15,.24],{yaw:q()*3,bevel:.34,chips:6,rough:.05,n:[2,2,2],moss:.35,dark:.95});
    // Posts keep the bend they grew with.
    const w=[q.in(-.045,.045),0,q.in(-.045,.045)];pole(body,q,[add(p,[0,.17,0]),add(add(at(i,R,1.25),w),[0,0,0]),at(i,R-.03,E+.06)],.098,.082,{kind:'grey',sides:12,step:.28,knots:.14,dark:q.in(.86,1.0)});
  }
  // Plate, tie beams, floor frame.
  for(let i=0;i<6;i++){
    const a=at(i,R-.03,E),b=at(i+1,R-.03,E),d=unit(sub(b,a));beam(body,q,add(a,d,-.24),add(b,d,.24),.13,.17,{kind:'grey',dark:.84,step:.5,hewn:.04,bevel:.14});
    const c=at(i,R,F-.10),e=at(i+1,R,F-.10);beam(body,q,c,e,.13,.17,{kind:'grey',dark:.80,step:.5,hewn:.03,bevel:.12});
    // One brace each side, pegged; no carving anywhere.
    for(const [s,k] of [[a,d],[b,mul(d,-1)]])beam(body,q,add(add(s,[0,-.42,0]),k,.06),add(add(s,[0,-.05,0]),k,.42),.065,.075,{kind:'grey',dark:.8});
  }
  for(const z of [-.75,0,.75])beam(body,q,[-Math.sqrt(R*R*.98-z*z)*.98,F-.12,z],[Math.sqrt(R*R*.98-z*z)*.98,F-.12,z],.12,.13,{kind:'grey',dark:.7,step:.8});
  {const n=13,H=R*Math.cos(Math.PI/6)+.07,span=z=>{const t=Math.abs(z);return Math.min(R*.965,(R*1.0-t*Math.tan(Math.PI/6))*1.0);};let z=-H;for(let i=0;i<n;i++){const w=2*H/n,c=z+w/2,l=span(Math.max(0,Math.abs(c)-w*.3))+.05;beam(body,q,[-l+q.in(-.02,.02),F+.012*(noise(i*1.7,2,2)-.5)*2,c],[l+q.in(-.02,.02),F+.012*(noise(i*1.7,5,2)-.5)*2,c],w*.972,.052,{kind:i%4===1?'brown':'grey',dark:q.in(.92,1.12),step:.5,hewn:.02,bevel:.10});z+=w;}}
  // Rafters round the hexagon, meeting at a king post.
  const apex=[0,4.10,0];pole(body,q,[[0,3.0,0],[0,4.2,0]],.10,.085,{kind:'grey',sides:8,dark:.7});
  for(let i=0;i<30;i++){const a=(i+.5)/30*TAU,hx=Math.cos(Math.PI/6)/Math.cos(((a/TAU*6+.5+30)%1-.5)*TAU/6),r=lerp(1,hx,.72)*2.52;pole(body,q,[add(apex,[Math.cos(a)*.12,-.10,Math.sin(a)*.12]),[Math.cos(a)*r,E-.12+.0,Math.sin(a)*r]],.046,.040,{kind:'grey',sides:6,dark:.66,step:1.2});}
  // Thatch. Rounded hexagon; three visible layings; eave a hand thick, drooping.
  const NU=66,rowsT=[0,.05,.12,.20,.28,.335,.345,.42,.50,.58,.655,.665,.74,.82,.90,.965,1.0],top=4.72,seed=q()*30;
  const form=(a,t)=>{const k=((a/TAU*6+.5+60)%1-.5)*TAU/6,hx=Math.cos(Math.PI/6)/Math.cos(k),R1=2.88*lerp(1,hx/.93,.62*t),r=.05+R1*t**.93*1.0,step=(t>.34?-.075:0)+(t>.66?-.075:0),y=top-2.05*t**1.10-.10*Math.sin(t*Math.PI)-.10*smooth(t,.88,1)+.045*Math.cos(k*6)*t*t;
    const n=.10*(fbm(Math.cos(a)*r*1.5+seed,y*1.2,Math.sin(a)*r*1.5,3)-.5)*Math.min(1,t*4);return [Math.cos(a)*r,y+step+n,Math.sin(a)*r];};
  const tint=(a,t,p,n)=>{const g=noise(p[0]*2.2+seed,p[1]*2,p[2]*2.2),f=noise(p[0]*11,p[1]*6,p[2]*11),lay=t>.665?(t-.665)/.335:t>.345?(t-.345)/.32:t/.335,v=(.66+.34*g+.16*(f-.5))*lerp(.92,.60,smooth(lay,.35,1)),c=[v*.93,v*.93,v*.90];return mix(c,[v*.44,v*.56,v*.24],.62*smooth(g+(f-.5)*.4-(n[2]>0?.10:0),.52,.80)*smooth(t,.1,.5));};
  const rows=rowsT.map((t,j)=>range(NU+1,i=>{const a=i/NU*TAU,p=form(a,t),u=form(a+.01,t),d=form(a,Math.min(1,t+.02)),e=form(a,Math.max(0,t-.02));let n=unit(cross(sub(u,p),sub(e,d)));if(n[1]<0)n=mul(n,-1);return roof.vertex('A2_thatch',p,n,[i/NU*9,t*2.1+seed],tint(a,t,p,n));}));
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<NU;i++)roof.face('A2_thatch',rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]);
  // Cut edge and the underside running back to the plate.
  const under=[[1,.0,0],[1.0,-.13,.0],[.985,-.235,.01],[.93,-.265,.04],[.60,-.23,.0],[.10,-.40,0]],lows=under.map(([k,dy],j)=>range(NU+1,i=>{const a=i/NU*TAU,p=form(a,Math.min(1,Math.max(.02,k))),y=p[1]+dy+(j===1||j===2?.035*(noise(i*.9,j,seed)-.5)*2:0),r=j===1?1.008+.012*(noise(i*1.7,3,seed)-.5):1,o=[Math.cos(a),0,Math.sin(a)],n=j<2?unit(add(o,[0,-.1,0])):j<3?unit(add(o,[0,-1,0])):[0,-1,0],v=j<3?(.60+.5*noise(i*1.3,j,2)):.34;return roof.vertex('A2_thatch',[p[0]*r,y,p[2]*r],n,[i/NU*9,2.1+seed+j*.12],[v*.95,v*.92,v*.84]);}));
  for(let j=0;j<lows.length-1;j++)for(let i=0;i<NU;i++)roof.face('A2_thatch',lows[j][i],lows[j][i+1],lows[j+1][i+1],lows[j+1][i]);
  // Straw lines that hold it, and the bound knot on top.
  const skinAt=(a,t,o=.022)=>add(form(a,t),[Math.cos(a)*o*.6,o,Math.sin(a)*o*.6]);
  for(const t of [.31,.93])rope(roof,q,range(91,i=>skinAt(i/90*TAU,t,.024)),.015,{strands:1,sides:4,step:.25,dark:.92});
  for(let i=0;i<6;i++){const a=(i+.62)/6*TAU;rope(roof,q,range(25,k=>skinAt(a+.05*Math.sin(k/3+i),lerp(.05,.995,k/24),.022)),.013,{strands:1,sides:4,step:.3,dark:.95});}
  lathe(roof,'A2_thatch',[0,top-.16,0],[[.34,-.06],[.30,.10],[.20,.24],[.125,.33],[.15,.42],[.21,.52],[.16,.60],[.001,.63]],{sides:14,wobble:.16,seed:3,uv:(u,i)=>[u*1.6,i*.13],tint:p=>{const v=.62+.4*noise(p[0]*9,p[1]*9,p[2]*9);return [v*.95,v*.92,v*.86];}});rope(roof,q,coil([0,top+.13,0],[0,top+.21,0],.145,3,12),.017,{strands:1,sides:4});
  // Step stone, straw mats worn at one side, a gourd hung on a post.
  block(body,q,[0,.10,R+.34],[.44,.16,.24],{yaw:.06,bevel:.3,chips:6,rough:.05,n:[3,2,2],moss:.4});
  for(const [x,z,y] of [[-.72,.10,.2],[.74,-.06,-.15]]){const P=(r,a,h)=>[x+Math.cos(a)*r,F+.028+h,z+Math.sin(a)*r];rope(body,q,range(101,i=>{const a=i/20*TAU;return P(.035+i/100*.235,a,.012);}),.027,{strands:1,sides:4,step:.12,dark:.95});}
  {const p=at(4,R,1.62);cord(body,q,[add(p,[.10,.20,.02]),add(p,[.125,.05,.03])],.006);lathe(body,'A2_ceramic',add(p,[.13,-.25,.03]),[[.001,0],[.055,.012],[.075,.07],[.055,.13],[.028,.165],[.040,.205],[.036,.245],[.014,.285],[.012,.31]],{sides:12,uv:u=>[u*.4,.62],tint:()=>[1.05,.88,.58]});}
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
