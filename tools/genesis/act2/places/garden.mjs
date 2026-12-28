// 15장 운상정 · what grows above the clouds: cherry in flower, young maple,
// azalea on the rocks, asters and iris in the grass, lilies on the pond.
import {add,block,clamp,cross,curve,dryWall,fbm,frame,leafCard,lerp,len,mix,Model,mul,noise,range,rng,round,smooth,sub,sweep,TAU,unit} from './lib.mjs';
import {limb,plates,rod,shoots,skin} from './wood.mjs';
import {mass} from './works.mjs';
import {cloud} from './summit.mjs';

const leafy='A2_leaf_garden',cherry=[[0,0,.5,.5],[.5,0,1,.5]],maple=[0,1,2,3].map(i=>[i*.25,.5,i*.25+.25,.75]),azaleas=[[0,.75,.25,1],[.25,.75,.5,1]],aster=[.5,.75,.75,1],iris=[.75,.75,1,1];
const spray=(m,q,at,out,size,cell,{from,shade,sway=.5,hue=q(),soft=.72})=>{const f=unit(add(unit(out),[q.in(-.5,.5),q.in(-.3,.6),q.in(-.5,.5)])),[x,,z]=frame(f,q()*TAU),y=Math.abs(z[1])>Math.abs(x[1])?z:x,w=y===z?x:z;leafCard(m,leafy,at,mul(w,size),mul(y,size*(y[1]<0?-1:1)),cell,{from,shade,sway,hue,soft});};
const bark=(dark,cool)=>(p,n)=>{const g=noise(p[0]*2.1,p[1]*1.3,p[2]*2.1),band=noise(p[0]*1.5,p[1]*13,p[2]*1.5),v=dark*(.74+.40*g+.18*(band-.5)),m=.55*smooth(.75-p[1]+(g-.5),.05,.8);return mix([v*1.02,v*(1-.04*cool),v*(1-.09*cool)],[v*.50,v*.66,v*.32],m);};
// Mountain cherry: a leaning trunk that parts low, a wide loose crown lying in clouds.
export function cherryTree(cells=cherry){
  const body=new Model(),leaf=new Model(),q=rng(1571),L=(p,k=.16)=>limb(p,{tiles:2,k});
  const strands=[L([[0,-.5,0,.40],[.02,.10,0,.31],[.16,.75,.04,.245],[.42,1.35,.08,.225],[.62,1.85,.06,.20]],.24)];
  for(const [a,l,r] of [[.3,1.15,.15],[1.6,.95,.13],[2.7,1.1,.15],[4.0,1.0,.13],[5.2,1.1,.14]])strands.push(L([[Math.cos(a)*.10,.45,Math.sin(a)*.10,r],[Math.cos(a)*.32,.12,Math.sin(a)*.32,r*.9],[Math.cos(a+.2)*l*.65,.02,Math.sin(a+.2)*l*.65,r*.5],[Math.cos(a)*l,-.14,Math.sin(a)*l,r*.2]],.14));
  const mains=[
    [[.58,1.75,.06,.18],[1.25,2.45,.25,.145],[2.05,3.05,.35,.11],[2.85,3.30,.62,.07],[3.45,3.30,.80,.025]],
    [[.55,1.70,.05,.17],[.35,2.60,-.25,.14],[.45,3.55,-.35,.11],[.20,4.35,-.20,.07],[.35,4.95,-.35,.025]],
    [[.50,1.60,.10,.155],[-.25,2.35,.55,.125],[-1.10,2.90,.80,.09],[-1.95,3.05,1.25,.055],[-2.45,3.00,1.45,.02]],
    [[.46,1.95,-.12,.14],[.95,2.70,-1.00,.11],[1.35,3.35,-1.75,.08],[1.85,3.55,-2.35,.045],[2.1,3.5,-2.7,.02]],
    [[.38,2.55,-.24,.13],[-.55,3.20,-.75,.10],[-1.40,3.65,-1.15,.065],[-2.10,3.70,-1.60,.025]],
    [[.42,3.30,-.32,.10],[1.10,3.95,.25,.075],[1.65,4.30,.70,.045],[2.0,4.35,1.0,.018]],
    [[.10,2.75,.28,.09],[.35,3.35,1.10,.07],[.45,3.65,1.85,.045],[.60,3.65,2.35,.018]],
  ].map(p=>L(p,.15));
  strands.push(...mains);const tint=bark(.92,1.1);
  skin(body,'A2_bark',strands,{h:.045,tris:5200,error:.012,relief:plates({deep:.40,fine:.7,burls:[[.40,1.30,.24,.12]]}),tint});
  const twigs=mains.flatMap(m=>shoots(m,q,{from:.26,to:1,gap:.34,length:1.05,taper:.35,lift:.30,wild:.34,min:.010,n:4,thick:.5}));
  for(const s of twigs)rod(body,'A2_bark',s.pts,{sides:4,tint:p=>tint(p),step:.4});
  // Flowers sit along the outer wood, denser where the light is.
  const heart=[.4,2.9,0];
  for(const [n,s] of [...twigs,...mains.map(m=>({pts:m.pts.slice(m.pts.length*.55|0)}))].entries()){const many=n<twigs.length?7:12;
    for(let k=0;k<many;k++){const u=lerp(.18,1.02,(k+q())/many),i=Math.min(1,u)*(s.pts.length-1),j=Math.min(s.pts.length-2,i|0),p=add(mix(s.pts[j].slice(0,3),s.pts[j+1].slice(0,3),i-j),[q.in(-.20,.20),q.in(-.08,.22),q.in(-.20,.20)]),out=sub(p,heart);
      spray(leaf,q,p,out,q.in(.27,.40),cells[q()*cells.length|0],{from:heart,shade:clamp(.62+.38*smooth(p[1]*.5+len(out)*.5,1.7,3.1)-q()*.10),sway:.35+.4*u});}}
  return {body,leaves:leaf};
}
// Maple in its first green: thin limbs, foliage in level floors with air between.
export function mapleTree(){
  const body=new Model(),leaf=new Model(),q=rng(1583),L=(p,k=.14)=>limb(p,{tiles:1,k});
  const strands=[L([[0,-.4,0,.28],[-.02,.10,.02,.21],[-.12,.70,.06,.17],[-.02,1.30,.02,.155],[.22,1.90,-.05,.135],[.16,2.55,.02,.105],[-.05,3.20,.05,.07],[.02,3.80,0,.025]],.18)];
  const mains=[[1.15,.2,1.9,.40],[1.45,2.4,1.7,.35],[1.80,4.3,1.85,.45],[2.15,1.2,1.6,.35],[2.45,5.4,1.5,.4],[2.75,3.3,1.45,.35],[3.10,.4,1.05,.3],[3.35,2.2,.95,.3],[3.55,4.6,.85,.25]].map(([y,a,l,up])=>{const o=[Math.cos(a),0,Math.sin(a)],b=strands[0].pts.reduce((m,p)=>Math.abs(p[1]-y)<Math.abs(m[1]-y)?p:m);return L([[b[0],y,b[2],.085],[b[0]+o[0]*l*.35,y+up*.75,b[2]+o[2]*l*.35,.062],[b[0]+o[0]*l*.72+.1,y+up,b[2]+o[2]*l*.72,.036],[b[0]+o[0]*l,y+up*.92,b[2]+o[2]*l+.1,.014]],.10);});
  strands.push(...mains);const tint=bark(.98,.3);
  skin(body,'A2_bark',strands,{h:.04,tris:3000,error:.012,relief:plates({deep:.22,fine:.4}),tint});
  const twigs=mains.flatMap(m=>shoots(m,q,{from:.30,to:1,gap:.24,length:.72,taper:.35,lift:.06,wild:.20,min:.007,n:3,thick:.5}));for(const s of twigs)rod(body,'A2_bark',s.pts,{sides:3,tint:p=>tint(p),step:.4});
  for(const s of twigs)for(let k=0;k<5;k++){const u=(k+q())/5,i=u*(s.pts.length-1),j=Math.min(s.pts.length-2,i|0),p=add(mix(s.pts[j].slice(0,3),s.pts[j+1].slice(0,3),i-j),[q.in(-.10,.10),q.in(-.03,.06),q.in(-.10,.10)]),a=q()*TAU,w=q.in(.23,.33),tilt=[q.in(-.35,.35),1,q.in(-.35,.35)],x=unit(cross([Math.sin(a),0,Math.cos(a)],tilt)),z=unit(cross(x,tilt));
    leafCard(leaf,leafy,p,mul(x,w),mul(z,w),maple[q()*4|0],{from:[p[0]*.6,p[1]-1.2,p[2]*.6],shade:clamp(.55+.45*smooth(Math.hypot(p[0],p[2])+p[1]*.25,.5,2.2)),sway:.4+.4*u,hue:q(),soft:.8});}
  return {body,leaves:leaf};
}
export function azalea(){
  const body=new Model(),leaf=new Model(),q=rng(1597);
  for(let i=0;i<11;i++){const a=i*2.4,r=.18+.42*q(),h=q.in(.45,.82)*(1.12-r*.7),p=[[Math.cos(a)*.10,-.05,Math.sin(a)*.10,.018],[Math.cos(a)*r*.55,h*.5,Math.sin(a)*r*.55,.012],[Math.cos(a)*r,h,Math.sin(a)*r,.006]];rod(body,'A2_bark',p,{sides:4,tint:()=>[.62,.52,.44],step:.3});}
  for(let i=0;i<74;i++){const a=i*2.39996,t=Math.sqrt((i+.5)/74),wob=1+.30*(noise(Math.cos(a)*1.4+3,1,Math.sin(a)*1.4)-.5)*2,p=[Math.cos(a)*t*.66*wob,.20+.58*(1-t**2.4)+q.in(-.05,.07),Math.sin(a)*t*.58*wob];spray(leaf,q,p,sub(p,[0,-.1,0]),q.in(.17,.25),azaleas[q()*2|0],{from:[0,-.15,0],shade:clamp(.58+.42*smooth(p[1],.15,.75)),sway:.30});}
  return {body,leaves:leaf};
}
// A drift of flowers: standing cards, lowest at the rim.
const drift=(seed,cell,n,[rx,rz],size)=>()=>{const leaf=new Model(),q=rng(seed);
  for(let i=0;i<n;i++){const a=i*2.39996+q.in(-.3,.3),t=Math.sqrt((i+.5)/n),p=[Math.cos(a)*t*rx,0,Math.sin(a)*t*rz],s=q.in(...size)*(1.05-.35*t)*(i%3?1:.72),b=q()*TAU,x=[Math.cos(b),0,Math.sin(b)],y=unit([q.in(-.30,.30)+p[0]*.22,1,q.in(-.30,.30)+p[2]*.22]);leafCard(leaf,leafy,add(p,y,s*q.in(.62,.98)),mul(x,s),mul(y,s),cell,{from:[p[0],-1.5,p[2]],shade:q.in(.80,1),sway:.35,hue:q(),soft:.9});}
  return {leaves:leaf};};
// Pads lie on the water at y 0; three flowers stand among them.
export function lilies(){
  const body=new Model(),q=rng(1613),pads=[];
  for(let i=0;i<60&&pads.length<13;i++){const a=q()*TAU,t=Math.sqrt(q()),r=q.in(.13,.25),p=[Math.cos(a)*t*1.15,0,Math.sin(a)*t*.80];if(pads.every(([o,s])=>Math.hypot(o[0]-p[0],o[2]-p[2])>(r+s)*.93))pads.push([p,r]);}
  for(const [p,r] of pads){const turn=q()*TAU,n=20,hue=q(),c=(k,e)=>mix(mix([.105,.215,.060],[.200,.300,.085],hue),[.24,.15,.08],e*.35*hue).map(v=>v*k),mid=body.vertex('A2_pad',add(p,[0,.012,0]),[0,1,0],[0,0],c(1.15,0)),rim=range(n+1,i=>{const a=turn+.17+i/n*(TAU-.34),k=1+.03*Math.sin(a*5),up=.010+.012*Math.max(0,noise(a*2,r*9,1)-.4);return body.vertex('A2_pad',[p[0]+Math.cos(a)*r*k,up,p[2]+Math.sin(a)*r*k],unit([Math.cos(a)*.12,1,Math.sin(a)*.12]),[0,0],c(.86+.22*(i%2),1));});for(let i=0;i<n;i++)body.face('A2_pad',mid,rim[i+1],rim[i]);}
  for(const [x,z,s] of [[.24,.30,1],[-.52,-.18,.86],[.62,-.38,.72]])for(let ring=0;ring<3;ring++)for(let i=0;i<8;i++){
    const a=(i+ring*.5)/8*TAU+x,tilt=[.42,.80,1.15][ring],l=[.150,.128,.095][ring]*s,o=[Math.cos(a),0,Math.sin(a)],w=mul([-o[2],0,o[0]],l*.22),d=[o[0]*Math.cos(tilt),Math.sin(tilt),o[2]*Math.cos(tilt)],base=[x,.035,z],n=unit(add(mul(d,-.2),[o[0]*-.5,1,o[2]*-.5])),tone=t=>mix([.98,.90,.90],[.96,.62,.70],(1-t)*.0+.35*t*(ring===0?1:.5));
    const v=[[base,0],[add(add(base,d,l*.55),w),.5],[add(base,d,l),1],[add(add(base,d,l*.55),w,-1),.5]].map(([p,t])=>body.vertex('A2_petal',p,n,[0,0],tone(t)));body.face('A2_petal',v[0],v[1],v[2]);body.face('A2_petal',v[0],v[2],v[3]);}
  return {body};
}
// Pines the height of a person or two, on heads of rock where nothing else holds:
// one leans out over the drop, one stands crooked under a flat crown.
const cliffPine=(seed,spine,arms,tops)=>()=>{
  const body=new Model(),leaf=new Model(),q=rng(seed),L=(p,k=.12)=>limb(p,{tiles:2,k}),strands=[L(spine,.18),...arms.map(([p])=>L(p))];
  for(let i=0;i<5;i++){const a=i*1.26+q(),l=q.in(.55,.95),r=q.in(.07,.10);strands.push(L([[Math.cos(a)*.05,.30,Math.sin(a)*.05,r],[Math.cos(a)*.22,.08,Math.sin(a)*.22,r*.85],[Math.cos(a+.3)*l*.65,-.05,Math.sin(a+.3)*l*.65,r*.5],[Math.cos(a)*l,-.30,Math.sin(a)*l,r*.2]],.1));}
  const tint=p=>{const g=noise(p[0]*2.6+seed,p[1]*2,p[2]*2.6),v=.40+.34*g,up=smooth(p[1]+(g-.5),.9,2.1);return mix([v,v*.95,v*.92],[v*1.45,v*.88,v*.62],up*.8);};
  skin(body,'A2_bark',strands,{h:.035,tris:1900,error:.012,relief:plates({deep:.45,fine:.8}),tint});
  const put=(from,p,rx,rz,h,yaw=0)=>{cloud(leaf,q,p,rx,rz,h,{yaw});for(let j=0;j<4;j++){const a=j/4*TAU+q();rod(body,'A2_bark',[[...from.slice(0,3),.022],[p[0]+Math.cos(a)*rx*.55,p[1]-.02,p[2]+Math.sin(a)*rz*.55,.007]],{sides:4,tint,step:.4});}};
  for(const [p,rx,rz,h] of arms){const e=p.at(-1),b=p.at(-2);put(b,[e[0],e[1]+.12,e[2]],rx,rz,h,Math.atan2(-(e[2]-b[2]),e[0]-b[0]));}
  for(const [p,rx,rz,h] of tops)put(spine.at(-1),p,rx,rz,h,q()*3);
  return {body,needles:leaf};
};
const leaning=cliffPine(1621,[[0,-.35,0,.19],[.02,.15,0,.155],[.28,.62,.04,.14],[.78,.98,.02,.125],[1.18,1.42,-.06,.105],[1.12,1.92,-.02,.08],[1.36,2.34,.04,.045]],
  [[[[.80,.98,.02,.09],[1.55,.98,.20,.065],[2.25,1.16,.28,.03]],.80,.56,.24],[[[1.16,1.40,-.05,.075],[.62,1.72,-.42,.05],[.12,1.80,-.62,.022]],.66,.48,.21],[[[1.14,1.75,-.02,.065],[1.80,1.95,-.34,.04],[2.15,1.98,-.52,.02]],.60,.46,.20]],[[[1.32,2.50,.04],.74,.60,.30],[[.80,2.28,.30],.46,.38,.18]]);
const standing=cliffPine(1622,[[0,-.35,0,.20],[-.03,.2,0,.165],[-.20,.75,.05,.15],[-.10,1.35,.02,.135],[.18,1.90,-.03,.115],[.12,2.50,.02,.09],[-.06,3.05,.04,.05]],
  [[[[-.12,1.30,.03,.08],[-.78,1.55,.24,.055],[-1.35,1.62,.36,.025]],.72,.52,.22],[[[.16,1.86,-.02,.08],[.86,2.05,-.20,.055],[1.42,2.18,-.26,.025]],.78,.54,.23],[[[.14,2.35,.0,.065],[-.40,2.60,-.48,.04],[-.72,2.62,-.72,.02]],.60,.46,.20],[[[.12,2.45,.02,.06],[.42,2.70,.50,.04],[.55,2.74,.78,.02]],.56,.44,.20]],[[[-.02,3.22,.04],.86,.72,.34]]);
// Stones people stacked in passing, each with a wish of its own.
function cairn(){
  const m=new Model(),q=rng(1631);let y=-.12;
  for(const [i,[r,h]] of [[.46,.20],[.40,.17],[.35,.16],[.29,.14],[.245,.125],[.20,.11],[.155,.095],[.115,.08],[.08,.07],[.05,.055]].entries()){mass(m,300+i*7,[q.in(-.04,.04)*r*2,y+h,q.in(-.04,.04)*r*2],[r*q.in(.92,1.06),h,r*q.in(.82,.98)],{turn:[q()*TAU,q.in(-.05,.05),q.in(-.05,.05)],moss:i<3?.4:.1,keep:i<4?150:90,planes:10,rough:.05,flat:.7});y+=h*1.74;}
  for(const [i,[x,z,r,h]] of [[.70,.22,.20,.10],[.66,.26,.13,.06],[-.58,.46,.17,.08],[.12,-.66,.19,.09]].entries())mass(m,380+i*5,[x,(i===1?.19:.02)+h*.4,z],[r,h,r*.86],{turn:[q()*TAU,0,0],moss:.3,keep:90,planes:9});
  return {body:m};
}
// 홍예다리. One ring of cut stone springing from rock to rock, field stone packed
// over it, long edge stones on top. The walked deck is the map's own: its middle
// lies 1 m below the model's origin, which thus hangs in open air, and it climbs
// toward +x as the two banks do.
const bridgeRise=.112;
function rainbowBridge(){
  const m=new Model(),q=rng(1641),W=1.06,R=2.75,D=.46,cy=-.80-R,H=4.45,foot=-5.2,up=x=>x*bridgeRise,outer=x=>Math.abs(x)<R+D*.8?cy+Math.sqrt(Math.max(0,(R+D*.8)**2-x*x)):foot;
  const n=17,step=Math.PI/n,half=(R+D/2)*step/2;
  for(let i=0;i<n;i++){const a=(i+.5)*step,key=i===(n>>1);let z=-W;const cuts=i%2?[.62,.86,.64]:[.80,.60,.72];
    for(const [k,w] of cuts.entries()){const h=w*W/2.12*2/2,front=k===0?-.05:k===2?.05:0,out=key&&k!==1?.13*Math.sign(k-1):front;block(m,q,[Math.cos(a)*(R+D/2),cy+Math.sin(a)*(R+D/2)-(key?.05:0),z+h+out],[D/2+(key?.06:q.in(-.01,.02)),half*1.01,h*.985],{roll:a,bevel:.10,rough:.012,chips:2,n:[1,1,2],moss:.34,dark:q.in(.92,1.12),faces:44});z+=h*2;}}
  for(const s of [-1,1])for(let j=0;j<3;j++){let z=-W;for(const w of j%2?[.66,.80,.66]:[.80,.56,.76]){const h=w*W/2.12;block(m,q,[s*(R+D/2),cy-.26-j*.50,z+h],[D/2+.02,.245,h*.985],{bevel:.10,rough:.014,chips:2,n:[1,1,2],moss:.45,dark:q.in(.86,1.04),faces:44});z+=h*2;}}
  // What shows between the stones is only dark.
  for(const s of [-1,1]){const xs=range(37,i=>-H+i/36*2*H),v=xs.map(x=>[[x,outer(x)+.02,s*(W-.20)],[x,up(x)-.12,s*(W-.20)]].map(p=>m.vertex('A2_stone',p,[0,0,s],[p[0]*.42,p[1]*.42],[.17,.17,.16])));for(let i=0;i<36;i++){const [a,b]=v[i],[c,d]=v[i+1];if(s>0)m.face('A2_stone',a,c,d),m.face('A2_stone',a,d,b);else m.face('A2_stone',a,d,c),m.face('A2_stone',a,b,d);}}
  for(const s of [-1,1])dryWall(m,q,[-H*s,foot,s*(W-.17)],[H*s,foot,s*(W-.17)],{height:-foot,thick:.34,size:[.26,.62],batter:0,moss:.42,core:false,faces:20,top:t=>up((t*2-1)*H*s)-foot-.16,skip:(x,y)=>{const u=(x-H)*s;return y+foot<outer(u)-.03;}});
  // Edge stones, worn lowest where people turn to look down.
  const tilt=Math.atan(bridgeRise);
  for(const s of [-1,1]){let x=-H;for(const l of s>0?[1.7,1.5,2.1,1.9,1.7]:[1.5,2.0,1.6,2.1,1.7]){const c=x+l/2;block(m,q,[c,up(c)+q.in(-.012,.012),s*(W-.02)],[l/2-.012,.125,.15],{roll:tilt+q.in(-.006,.006),bevel:.16,rough:.02,n:[4,1,1],moss:.35,dark:q.in(1,1.14),faces:90});x+=l;}}
  for(const p of m.parts.values())for(let i=1;i<p.position.length;i+=3)p.position[i]-=1;
  return {body:m};
}
export default {
  'rainbow-bridge':{make:rainbowBridge,bake:{reach:.8,keep:.8,ground:false}},
  'cliff-pine-a':{make:leaning,bake:{reach:.6,ratios:[.42,.12]}},
  'cliff-pine-b':{make:standing,bake:{reach:.6,ratios:[.42,.12]}},
  cairn:{make:cairn,bake:{reach:.35}},
  'cherry-tree':{make:()=>cherryTree(),bake:{reach:.8,ratios:[.42,.13]}},
  'maple-tree':{make:mapleTree,bake:{reach:.7,ratios:[.42,.13]}},
  azalea:{make:azalea,bake:{reach:.4,ratios:[.42,.13]}},
  asters:{make:drift(1601,aster,17,[.62,.46],[.15,.21])},
  irises:{make:drift(1607,iris,13,[.50,.40],[.19,.27])},
  lilies:{make:lilies,bake:{reach:.2,ground:false,ratios:[.5,.2]}},
};
