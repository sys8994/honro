// 기예마다 다른 장면을 한 붓결로 그린다. 모든 획은 WorldInk의 한 묶음에 실리며,
// 위치와 시각은 엔진이 판정한 값에서만 읽는다. 여기서 정하는 힘이나 피해는 없다.
import {THREE} from '../characters/world-api.mjs';
import {add,sub} from './world3d-skill-geometry.mjs';

const tone=hex=>new THREE.Color(hex);
const paper=tone(0xfffaf0),pale=tone(0xdfe6df),mist=tone(0xb4c3c0),soot=tone(0x1b1d20),dust=tone(0x9b8f7b),dustPale=tone(0xcabfa8);
const thread=tone(0xb2322c),threadHot=tone(0xff8d73),ember=tone(0xf2c27a),frostPale=tone(0xe4f4f5),frostDeep=tone(0x7fa8b4);
const ghost=tone(0xc5c1dc),ghostDeep=tone(0x5b5574),cinnabar=tone(0x9c2f22),umber=tone(0x5f452b);
const rad=Math.PI/180,TAU=Math.PI*2;
const sat=t=>Math.max(0,Math.min(1,t));
const smooth=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t);};
const out=t=>1-(1-sat(t))**3;
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const unit=v=>{const n=Math.hypot(v.x,v.y,v.z)||1;return {x:v.x/n,y:v.y/n,z:v.z/n};};
const polar=(at,r,a,z=0)=>({x:at.x+Math.cos(a)*r,y:at.y+Math.sin(a)*r,z:at.z+z});

/** 칼면의 좌표축. world3d-combat의 bladeFan과 같은 정의를 쓴다. */
export function bladeFrame({angle=0,pitch=0,roll=0}){
  const h=angle,p=pitch*rad,r=roll*rad;
  const forward={x:Math.cos(h)*Math.cos(p),y:Math.sin(h)*Math.cos(p),z:Math.sin(p)},right={x:Math.sin(h),y:-Math.cos(h),z:0};
  const up=cross(right,forward);
  return {forward,side:add(add({x:0,y:0,z:0},right,Math.cos(r)),up,Math.sin(r))};
}

// 한 번의 칼질: 날이 지나간 넓은 면은 먹빛으로 가라앉고, 날 끝의 결만 밝게 남아 갈라진다.
const bladeRows=[[.40,0],[.55,.10],[.70,.26],[.82,.50],[.91,.86],[.965,1],[1,0]];
export function bladePlane(ink,shape,age,growth){
  const {at,radius,from=-60,to=60,stroke=0}=shape,{forward,side}=bladeFrame(shape);
  const heavy=shape.skill==='S05'||stroke===2,sweep=heavy?.105:.085,life=artLife.blade;
  const head=out(age/sweep),fade=1-smooth(sweep,life,age),steps=Math.max(14,Math.ceil(Math.abs(to-from)/4.4));
  const width=(shape.gain??1)*(heavy?1.12:1),drift=1+.045*smooth(sweep,life,age);
  const rows=bladeRows.map(()=>[]);
  const reach=from+(to-from)*head;
  for(let i=0;i<=steps;i++){
    const share=i/steps,theta=(from+(reach-from)*share)*rad;
    const d=add(add({x:0,y:0,z:0},forward,Math.cos(theta)),side,Math.sin(theta));
    for(const [k,[r]] of bladeRows.entries())rows[k].push(add(at,d,radius*(1-(1-r)*width)*drift));
  }
  // 획의 꼬리부터 말라 간다.
  const wet=share=>Math.pow(share,1.25)*smooth(0,.10,share)*sat(1.18-smooth(sweep*.7,life,age)*(1.55-share*.55));
  for(let k=1;k<rows.length;k++){
    const [,low]=bladeRows[k-1],[,high]=bladeRows[k],body=k<4,color=body?mist:k===4?pale:paper;
    for(let i=1;i<=steps;i++){
      const a=wet((i-1)/steps),b=wet(i/steps),grain=.62+.38*noise(k*17.3+Math.floor(i/2)*3.1+stroke*7.7);
      const power=(body?.46:.92)*growth.alpha*fade*grain;
      ink.quad(rows[k-1][i-1],rows[k-1][i],rows[k][i],rows[k][i-1],color,
        Math.min(1,low*power*a),Math.min(1,low*power*b),Math.min(1,high*power*b),Math.min(1,high*power*a));
    }
  }
  // 짙은 먹선 하나가 밝은 날의 안쪽을 받친다. 밝은 하늘 앞에서도 칼면이 읽힌다.
  ink.line(rows[3],.030*width,.62*fade,soot,true,wet);
  ink.line(rows[5],(heavy?.036:.026)*growth.width,Math.min(1,1.25*fade*growth.glow),paper,true,wet);
  // 비백: 붓이 마르며 갈라진 가는 결.
  const dry=smooth(sweep*.5,sweep*1.6,age)*fade;
  if(dry>0)for(let n=0;n<(heavy?6:4);n++){
    const row=rows[2+n%4],start=Math.floor(steps*(.16+.34*noise(n+stroke*5))),end=Math.min(steps,start+Math.ceil(steps*(.22+.30*noise(n*2.7+1))));
    if(end-start>2)ink.line(row.slice(start,end),.011,.55*dry,n%2?soot:paper,true);
  }
  // 칼끝에서 떨어지는 먹 방울은 칼이 가던 쪽으로 흩어진다.
  const late=age-sweep*.75;
  if(late>0)for(let n=0;n<(heavy?9:5);n++){
    const share=.45+.55*noise(n*3.3+stroke),theta=(from+(to-from)*share)*rad,turn=Math.sign(to-from)||1;
    const d=add(add({x:0,y:0,z:0},forward,Math.cos(theta)),side,Math.sin(theta));
    const go=add(add({x:0,y:0,z:0},forward,-Math.sin(theta)*turn),side,Math.cos(theta)*turn);
    const speed=1.6+3.4*noise(n*9.1),p=add(add(at,d,radius*(.86+.12*noise(n))),go,speed*late*(1-.7*late));
    p.z-=4.2*late*late;
    const tail=add(p,go,-.10-.12*noise(n*5));
    ink.line([tail,p],.016+.014*noise(n*7),.8*fade,n%3?paper:soot,false,f=>f);
  }
}

/** 결사일섬. 부채 없이 곧은 한 점으로 꿰뚫는다. */
export function bladeThrust(ink,shape,age,growth){
  const {at,radius}=shape,{forward,side}=bladeFrame(shape),up=cross(side,forward);
  const life=artLife.thrust,go=out(age/.07),fade=1-smooth(.08,life,age),tip=add(at,forward,radius*go);
  const heel=add(at,forward,radius*(.18+.52*smooth(.05,life,age)));
  ink.line([heel,mix(heel,tip,.5),tip],.085*growth.width,.34*fade,cinnabar,true,f=>.25+.75*f);
  ink.line([heel,mix(heel,tip,.6),tip],.030*growth.width,Math.min(1,1.15*fade*growth.glow),paper,true,f=>.2+.8*f);
  // 끝의 사분지 일은 방어를 뚫는 자리다. 좁은 마름쇠 자국이 그곳에만 남는다.
  const bite=smooth(.04,.08,age)*fade,root=add(at,forward,radius*.75);
  if(bite>0)for(let n=0;n<4;n++){
    const a=n*Math.PI/2+.4,d=add(add({x:0,y:0,z:0},side,Math.cos(a)),up,Math.sin(a)),wide=.05+.16*out((age-.05)/.18);
    ink.line([add(root,d,.03),add(mix(root,tip,.6),d,wide),tip],.017,.9*bite,n%2?paper:threadHot,true);
  }
  for(let n=0;n<5;n++){
    const s=(noise(n)+age*3.2)%1,a=noise(n*3)*TAU,d=add(add({x:0,y:0,z:0},side,Math.cos(a)),up,Math.sin(a)),p=add(add(at,forward,radius*(.2+.8*s)),d,.10+.10*noise(n*7));
    ink.line([p,add(p,forward,.22)],.011,.5*fade,paper);
  }
}

/** 파진연격의 착지. 몸을 한 바퀴 돌린 검기가 지면을 따라 퍼진다. */
export function bladeRing(ink,shape,age,growth){
  const {at,radius}=shape,life=artLife.ring,go=out(age/.17),fade=1-smooth(.12,life,age),turn=-out(age/.20)*TAU*1.05;
  const r=radius*(.20+.80*go),steps=88,wide=.10+.34*radius/3*(1-.5*go);
  const lane=(k,z)=>Array.from({length:steps+1},(_,i)=>{const a=(shape.angle??0)+turn+i/steps*TAU;return polar(at,r*k,a,z+.09*Math.sin(a*2+radius));});
  // 닫힌 고리가 아니라 칼끝이 한 바퀴 끌고 간 획이다. 머리에서 서고 꼬리에서 사라진다.
  const edge=lane(1,0),body=lane(1-wide/r,.05),low=lane(1-wide*2.4/r,.02);
  const bright=f=>smooth(0,.035,f)*Math.pow(1-f,.85);
  for(let i=1;i<=steps;i++){
    const a=bright((i-1)/steps)*fade,b=bright(i/steps)*fade,g=.7+.3*noise(i);
    ink.quad(body[i-1],body[i],edge[i],edge[i-1],pale,.34*a*g,.34*b*g,.85*b,.85*a);
    ink.quad(low[i-1],low[i],body[i],body[i-1],mist,0,0,.34*b*g,.34*a*g);
  }
  ink.line(edge,.070*growth.width,Math.min(1,1.25*fade),paper,false,bright);
  // 앞선 획의 여운이 반 박자 뒤에서 더 높고 가늘게 따라 돈다.
  for(const [k,z,w] of [[.93,.22,.030],[.84,-.10,.020]])ink.line(lane(k,z),w*growth.width,.62*fade,z>0?paper:soot,false,f=>bright(Math.min(1,f*1.35))*(.55+.45*Math.sin(f*23)**2));
  // 발밑의 흙이 회전 방향으로 쓸려 나간다.
  const floor=at.z-(shape.lift??.95);
  for(let n=0;n<18;n++){
    const a=n/18*TAU+noise(n)*.4,dist=r*(.55+.42*noise(n*3)),rise=.10+.55*noise(n*5)*Math.sin(Math.PI*sat(age/life));
    const p={...polar(at,dist,a+turn*.16),z:floor+rise},q={...polar(at,dist+.30+.25*noise(n*7),a+turn*.16-.16),z:floor+rise*.55};
    ink.line([q,p],.045+.05*noise(n*11),.34*fade,n%2?dust:dustPale,true);
  }
}

/**
 * 지주참. 떠가는 기운이 아니라 땅을 가르고 나아가는 칼이다. 선 날 하나가 앞장서고,
 * 그 뒤로 갈라진 흙이 양옆으로 뒤집히며 검은 골이 남는다.
 */
const furrowLife=1.5;
export function groundBlades(ink,e,time){
  const rows=ink.furrows??=new Map(),half=globalThis.HONRO_CORE.groundBladeRule.height*.5;
  for(const p of e.b.projectiles)if(p.mode==='bladeGround'&&p.xyz){
    const row=rows.get(p.id)??{points:[],rank:p.skillRank},at={x:p.xyz.x,y:p.xyz.y,z:p.xyz.z-half},last=row.points.at(-1);
    if(!last||Math.hypot(at.x-last.x,at.y-last.y)>.16)row.points.push({...at,t:time});
    row.head=at;row.seen=time;row.d=unit({x:p.xyz.vx,y:p.xyz.vy,z:0});rows.set(p.id,row);
  }
  for(const [id,row] of rows){
    if(time<row.seen||time-row.seen>furrowLife||!row.points.length){rows.delete(id);continue;}
    furrow(ink,row,time);
  }
}
function furrow(ink,{points,head,seen,d},time){
  const s={x:d.y,y:-d.x,z:0},live=1-smooth(0,.16,time-seen);
  // 갈라진 골. 가장자리가 들쭉날쭉하고 오래된 쪽부터 메워진다.
  const edge=(p,i,k)=>add({...p,z:p.z+.035},s,k*(.07+.13*noise(i*3.7+k))+.06*Math.sin(i*1.9));
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],p=1-smooth(.5,furrowLife,time-a.t),q=1-smooth(.5,furrowLife,time-b.t);
    ink.quad(edge(a,i-1,-1),edge(b,i,-1),edge(b,i,1),edge(a,i-1,1),soot,.92*p,.92*q,.92*q,.92*p);
  }
  for(let i=0;i<points.length;i++){
    const c=points[i],age=time-c.t,up=out(age/.13),gone=1-smooth(.45,furrowLife,age);
    if(gone<=.02)continue;
    // 골 양옆으로 들려 넘어가는 흙덩이.
    for(const k of [-1,1]){
      const n=noise(i*5.1+k*2),tall=(.16+.34*n)*up*(1-.45*smooth(.2,.8,age)),wide=.09+.09*noise(i*2.3+k),root=add(c,s,k*(.13+.05*n));
      const tip={...add(add(root,s,k*(.10+.32*up*n)),d,.10*(n-.5)),z:c.z+tall};
      ink.tri(add(root,d,-wide),add(root,d,wide),tip,soot,soot,i%2?umber:dust,.95*gone,.95*gone,.80*gone);
      // 튀어 오르는 잔돌과 마른 흙먼지.
      if((i+k)%2===0){
        const t=age,go=k*(.25+1.5*n*t),z=c.z+.2+(2.4+2.2*n)*t-4.9*t*t;
        if(z>c.z&&t<.75){const g=add({...c,z},s,go);ink.line([add(g,s,-k*.05),{...add(g,s,k*.05),z:z+.05}],.05+.04*n,.9*gone,n>.5?dust:soot,false);}
        const puff=sat(age/.5),low=add({...c,z:c.z+.10+.34*puff},s,k*(.22+.75*puff));
        ink.line([add(low,d,-.22-.2*puff),low,add(low,d,.22+.2*puff)],.16+.34*puff,.26*(1-puff)*gone,n>.4?dustPale:dust,true);
      }
    }
  }
  if(live<=.02)return;
  // 앞장선 칼날. 땅에서 비스듬히 솟아 뒤로 젖혀진 얇은 초승달이다.
  const face=(h,back)=>{const lean=.62*Math.sin(h*Math.PI*.62)-.95*h*h,thick=back*.40*(1-h)**.7;return {...add(head,d,lean+.28-thick),z:head.z-.04+2.05*h};};
  const steps=14,bright=h=>Math.sin(Math.PI*(.12+.80*h))**.7;
  for(let i=1;i<=steps;i++){
    const a=(i-1)/steps,b=i/steps;
    ink.quad(face(a,1),face(b,1),face(b,0),face(a,0),mist,0,0,.62*live*bright(b),.62*live*bright(a));
    ink.quad(face(a,1.9),face(b,1.9),face(b,1),face(a,1),soot,0,0,.50*live*bright(b),.50*live*bright(a));
  }
  const rail=k=>Array.from({length:steps+1},(_,i)=>face(i/steps,k));
  ink.line(rail(0),.055,live,paper,false,bright);ink.line(rail(.45),.035,.75*live,soot,false,bright);
  // 날에 밀려 양옆으로 갈라지는 흙의 결. 뒤에서 보아도 폭이 읽힌다.
  for(const k of [-1,1])for(let n=0;n<4;n++){
    const wob=.5+.5*Math.sin(time*34+n*2.1+k),tail=.35+.28*n;
    const root={...add(head,d,.22-.16*n),z:head.z+.03},mid={...add(add(root,d,-tail*.5),s,k*(.20+.10*n)),z:head.z+.30+.16*wob+.06*n},end={...add(add(root,d,-tail),s,k*(.48+.20*n)),z:head.z+.10+.10*wob};
    ink.line([root,mid,end],.075-.010*n,.80*live,n%2?dust:n?dustPale:soot,true,f=>1-.7*f);
  }
}

/** 비연참. 정점에서 한쪽만 길게 가른다. */
export function flankArc(ink,{at,side,heading,radius},age,growth){
  const out2={x:Math.sin(heading)*side,y:-Math.cos(heading)*side,z:-.16};
  const angle=Math.atan2(out2.y,out2.x);
  bladePlane(ink,{at,angle,pitch:-9,roll:0,radius,from:-78*side,to:78*side,stroke:2,skill:'S04',gain:1.2},age,growth);
}

/** 돌격이 스친 몸. 지나간 쪽으로 긴 실금이 열리고 양옆으로 밀려난 바람이 갈라진다. */
export function rushSlit(ink,{at,heading,side},age,growth){
  const life=artLife.slit,go=out(age/.06),fade=1-smooth(.09,life,age),f={x:Math.cos(heading),y:Math.sin(heading),z:.10},s={x:Math.sin(heading)*side,y:-Math.cos(heading)*side,z:0};
  const a=add(at,f,-.95*go),b=add(at,f,1.25*go);
  ink.line([a,add(mix(a,b,.5),s,.05),b],.060*growth.width,.55*fade,soot);
  ink.line([a,add(mix(a,b,.5),s,.03),b],.027*growth.width,Math.min(1,1.2*fade),paper);
  for(let n=0;n<5;n++){
    const root=add(at,f,-.3+.22*n),reach=.22+.42*out(age/.22)+.10*n;
    ink.line([add(root,s,.12),add(add(root,s,reach),f,.24)],.018,.62*fade,n%2?paper:mist);
  }
}

/** 응수세. 받은 힘이 칼을 타고 온 길로 되돌아간다. */
export function returnedBlow(ink,a,b,age,growth){
  const life=artLife.returned,go=out(age/.16),fade=1-smooth(.12,life,age),d=sub(b,a),n=Math.hypot(d.x,d.y,d.z)||1,f=unit(d);
  const side=unit(cross(f,{x:0,y:0,z:1})),head=add(a,f,n*go),tail=add(a,f,n*out((age-.08)/.22));
  ink.line([tail,mix(tail,head,.6),head],.030*growth.width,fade,paper,true,t=>t);
  const arc=[-1,-.5,0,.5,1].map(k=>add(add(head,side,k*.42),f,-.34*k*k));
  ink.line(arc,.055*growth.width,.95*fade,paper);ink.line(arc.map(p=>add(p,f,-.09)),.05,.5*fade,soot);
}

const boltPale=tone(0xf4f8ff),boltCore=tone(0xbfd4ff),boltHalo=tone(0x7f98d8);
/** 갈라지며 내려오는 번개의 등뼈. 마디마다 새로 꺾여 매끈한 곡선이 되지 않는다. */
function jagged(from,to,seed,sway,n){
  const d=unit(sub(to,from)),s=unit(cross(d,Math.abs(d.z)>.8?{x:1,y:0,z:0}:{x:0,y:0,z:1})),r=cross(d,s);
  return Array.from({length:n+1},(_,i)=>{
    const k=i/n,free=Math.min(1,k*5,(1-k)*4),a=(noise(seed+i*3.7)-.5)*2,b=(noise(seed+i*5.3+9)-.5)*2;
    const slow=Math.sin(k*6.1+seed)*.55;
    return add(add(mix(from,to,k),s,sway*free*(a+slow)),r,sway*free*b);
  });
}
/** 병이 깨진 뒤 0.35초. 발밑의 기운이 한 점으로 조이고 머리 위에서 마른 실오라기가 내려온다. */
export function skyGather(ink,at,radius,k,time,reduced){
  const pull=1-.62*smooth(0,1,k),n=40,spin=reduced?0:time*2.2;
  for(let j=0;j<3;j++){
    const arc=Array.from({length:n/2|0},(_,i)=>polar(at,radius*pull*(1-.04*j),spin*(j%2?-1:1)+j*TAU/3+i*.075,.06));
    ink.line(arc,.030,.22+.55*k,j?boltCore:boltPale,true,swell);
  }
  for(let i=0;i<7;i++){
    const drop=sat(k*1.5-noise(i*7)*.45);if(!drop)continue;
    const p=polar(at,radius*(.25+.7*noise(i*3)),i*2.4+k,0),top=11-3*noise(i);
    ink.line(jagged({...p,z:p.z+top},{...p,z:p.z+top*(1-.72*drop)},i*13+Math.floor(time*24),.07,7),.012,.20+.34*k,boltCore,true,swell);
  }
}
/** 하늘에서 한 번에 떨어지는 기둥. 첫 섬광, 다시 이어지는 두 번째 획, 땅을 기는 잔류 순으로 식는다. */
export function skyFall(ink,shape,age,growth,reduced){
  const {at,radius,height}=shape,seed=Math.round(at.x*17+at.y*31),beat=age<.075?0:age<.15?1:2;
  const life=artLife.sky,flash=age<.075?1:age<.11?.30:age<.26?.86*(1-smooth(.12,.26,age)):0,after=1-smooth(.10,life,age);
  const top={x:at.x+(noise(seed)-.5)*2.4,y:at.y+(noise(seed+4)-.5)*2.4,z:at.z+height},glow=Math.min(1.25,growth.glow);
  if(flash>.02){
    const spine=jagged(top,at,seed+beat*57,.42,19);
    ink.line(spine,.62,.20*flash*glow,boltHalo,false);
    ink.line(spine,.20,.52*flash*glow,boltCore,false);
    ink.line(spine,.075,Math.min(1,1.1*flash),boltPale,false);
    for(let i=0;i<9;i++){
      const from=spine[2+Math.floor(noise(seed+i*2+beat)*14)],a=noise(seed+i*9+beat*3)*TAU,l=.7+2.1*noise(i*5+seed);
      const twig=jagged(from,{x:from.x+Math.cos(a)*l,y:from.y+Math.sin(a)*l,z:from.z-l*(.55+.6*noise(i))},seed+i*31+beat,.16,6);
      ink.line(twig,.026,.72*flash,boltPale,true,f=>(1-f)**.7);
    }
  }
  // 땅에 꽂힌 자리에서 바깥으로 기어 나가는 방전.
  const crawl=out(age/.16),flick=reduced?0:Math.floor(age*26);
  for(let i=0;i<11;i++){
    const a=i/11*TAU+noise(seed+i)*.5,r=radius*(.55+.45*noise(i*3+seed))*crawl,burn=after*(.55+.45*noise(i*11+flick));
    const vein=jagged({...at,z:at.z+.05},polar(at,r,a,.05),seed+i*17+flick*(i%3===0?1:0),.13,8).map(p=>({...p,z:at.z+.05+Math.abs(p.z-at.z-.05)*.5}));
    ink.line(vein,.030*growth.width,.82*burn,i%3?boltCore:boltPale,true,f=>(1-f)**.55);
  }
  // 그을린 고리와 튀어 오른 흙.
  const ring=radius*(.35+.65*out(age/.20));
  ink.line(Array.from({length:49},(_,i)=>polar(at,ring,i*TAU/48,.04)),.11*(1-.6*sat(age/life)),.34*after,soot,false);
  for(let i=0;i<13;i++){
    const a=i*2.399,t=age*(.8+.5*noise(i)),r=radius*(.12+.55*noise(i*4))*out(t/.5),z=2.6*t-4.9*t*t+.05;
    if(z<=0)continue;
    const p=polar(at,r,a,z);ink.line([p,{...p,z:p.z+.10+.16*noise(i*2)}],.020,.60*after,i%3?dust:soot,true);
  }
}
/** 표적마다 이어지는 가는 획. 몸을 지나 발밑까지 닿는다. */
export function skyStrand(ink,from,to,seed,age){
  const beat=Math.floor(age/.05),fade=1-smooth(.03,.24,age);if(fade<=.02)return;
  const spine=jagged(from,to,seed+beat*23,.24,13);
  ink.line(spine,.17,.30*fade,boltHalo,false);ink.line(spine,.040,.95*fade,boltPale,false);
}
const swell=f=>Math.sin(Math.PI*f)**.8;
/**
 * 선풍호. 바람은 스스로 빛나지 않는다. 마른 붓으로 몇 번 감아 올린 먹결과, 그 결을 타고
 * 도는 흙·마른 잎·댓잎·한지 조각으로만 보인다. 붓결 사이는 비워 두어 안의 적이 읽힌다.
 */
const galeDeep=tone(0x56544c),galeMid=tone(0x8a8475),galePale=tone(0xcbbfa3),leafDry=tone(0x6e4a2b),leafRed=tone(0x8b3f2b),bamboo=tone(0x5c6844),bambooPale=tone(0x8b8f5e);
export function whirl(ink,w,age,seconds,reduced){
  const {center,radius,height}=w,grow=out(age/.50),fade=1-smooth(seconds-.70,seconds,age),power=grow*fade;
  if(power<=.01)return;
  // 바람은 고르지 않다. 한 번씩 세게 몰아쳤다 늦춰진다.
  const spin=reduced?0:age*6.1+.55*Math.sin(age*2.3),sway=reduced?0:.11*radius;
  const axis=z=>({x:center.x+sway*z*Math.sin(age*1.7+z*2.4),y:center.y+sway*z*Math.cos(age*1.35+z*2.1),z:center.z+height*z});
  const throat=z=>radius*(.20+.26*(1-z)**3+.52*z**1.3);
  const lane=(phase,from,to,k,turns,n)=>Array.from({length:n+1},(_,i)=>{const z=from+(to-from)*i/n;return polar(axis(z),throat(z)*k*(.70+.30*grow),phase+turns*TAU*(z-from)/(to-from)+spin);});
  // 흙을 머금은 바람의 몸. 먼 결이 가까운 결보다 어두워 둥근 기둥으로 읽힌다.
  for(let n=0;n<9;n++){
    const cycle=(n/9+(reduced?0:age*.31))%1,from=cycle*.72,body=Math.sin(Math.PI*Math.min(1,cycle+.06))**.7*power;
    ink.line(lane(n*2.1,from,from+.28,.90+.10*noise(n),.72,16),.62*(.6+.4*radius/4)*(.7+.5*from),.17*body,n%2?dust:galeMid,true,swell);
  }
  // 갈필로 감아 올린 큰 결. 한 획은 굵기가 다른 붓털 다섯 가닥으로 갈라지고 저마다 다른 데서 마른다.
  for(let n=0;n<11;n++){
    const cycle=(n/11+(reduced?0:age*.24))%1,from=.01+cycle*.62,to=from+.30,body=Math.sin(Math.PI*Math.min(1,cycle*1.02+.04))**.5*power,phase=n*2.618-cycle*1.2;
    for(let h=0;h<5;h++){
      const q=(h-2)/2,s=noise(n*7+h*3),a=from+.022*q+.04*s,b=to-.06*noise(n*5+h)+.022*q,wide=h===2?.26:h%2?.13:.060;
      const dry=f=>Math.min(1,f*7)*(1-f)**.45*(h===2?1:.45+.55*Math.sin(f*(17+9*s)+n*3+h)**2);
      ink.line(lane(phase+.05*q,a,b,1+.035*q,.62+.07*s,18),wide*(.55+.45*radius/4),(h===2?.42:h%2?.58:.74)*body,[galeDeep,galePale,dustPale,galeMid,soot][h],true,dry);
    }
  }
  // 결 사이를 앞질러 가는 마른 획 몇 줄.
  for(let n=0;n<10;n++){
    const cycle=(noise(n*3.1)+(reduced?0:age*(.42+.20*noise(n))))%1,from=cycle*.84,to=Math.min(1,from+.12+.07*noise(n*7));
    ink.line(lane(n*2.4+spin*.45,from,to,.62+.44*noise(n*5),.40,9),.034,.72*power*Math.sin(Math.PI*cycle),n%3?galePale:galeDeep,true,swell);
  }
  // 발치의 흙먼지. 안으로 끌려 들다가 목을 타고 오른다.
  for(let n=0;n<18;n++){
    const cycle=(noise(n*1.7)+(reduced?0:age*.62))%1,r=radius*(1.12-.84*cycle),a=n*2.399+cycle*3.1+spin*.5,z=.08+.13*height*cycle**2.4;
    ink.line(Array.from({length:7},(_,i)=>polar(center,r+.11*i,a-.15*i,z*(1-.10*i))),.28+.22*noise(n*3),.46*power*Math.sin(Math.PI*cycle),n%3?dust:umber,true,f=>(1-f)**.8);
  }
  // 바람에 실린 것들. 잎은 길고 접혀 있으며 낮게 무겁게, 한지는 높고 느리게 돈다.
  for(let n=0;n<54;n++){
    const scrap=n%9===4,cycle=(noise(n*4.9)+(reduced?0:age*(scrap?.17:.26+.20*noise(n*2))))%1,c=axis(cycle),a=n*1.9+spin*(.72+.34*noise(n)),r=throat(cycle)*(.90+.34*noise(n*8));
    const p=polar(c,r,a,.10*Math.sin(age*4+n)),tumble=reduced?n:age*(3.1+3*noise(n*3))+n,alpha=.94*power*Math.min(1,cycle*9,(1-cycle)*6);
    const along={x:-Math.sin(a),y:Math.cos(a),z:.34*Math.sin(tumble)},out2={x:Math.cos(a)*Math.cos(tumble),y:Math.sin(a)*Math.cos(tumble),z:Math.sin(tumble)};
    if(scrap){const s=.12+.05*noise(n);ink.quad(add(add(p,along,-s),out2,-s*.55),add(add(p,along,s),out2,-s*.55),add(add(p,along,s),out2,s*.55),add(add(p,along,-s),out2,s*.55),dustPale,alpha,alpha,alpha*.9,alpha*.9);continue;}
    const blade=n%3===0,l=blade?.25+.11*noise(n*6):.14+.08*noise(n*6),wide=blade?.034:.070,tint=blade?[bamboo,bambooPale]:n%3===1?[leafDry,dust]:[leafRed,leafDry];
    const tip=add(p,along,l),stem=add(p,along,-l),fold=add(p,{x:0,y:0,z:1},wide*.5);
    ink.tri(stem,add(fold,out2,wide),tip,tint[0],tint[0],tint[0],alpha);ink.tri(stem,tip,add(fold,out2,-wide),tint[1],tint[1],tint[1],alpha);
  }
}

const screenSlots=blocks=>Array.from({length:blocks},(_,i)=>({s:((i+.5)/blocks-.5)*.92,lean:(noise(i*5.3+2)-.5)*.9,high:.34+.40*noise(i*3.7),long:.50+.32*noise(i*2.2)}));
/**
 * 검막. 벽을 칠하지 않는다. 막을 수 있는 수만큼의 가는 검흔이 허공에 걸려 있고,
 * 하나를 막을 때마다 하나씩 사라진다. 마지막 라운드의 검흔은 짧고 흐리다.
 */
export function bladeScreen(ink,screen,time,round,age=Infinity){
  const {origin,normal,width,height,left,blocks}=screen,side={x:normal.y,y:-normal.x,z:0},last=screen.until<=round,raise=age===Infinity?1:out(age/.34);
  const slots=screenSlots(blocks),spent=blocks-left;
  // 바닥의 짧은 눈금만으로 막의 폭을 알린다.
  for(const k of [-1,1]){
    const p=add(origin,side,k*width*.5);
    ink.line([{...p,z:p.z+.03},{...p,z:p.z+.03+.42*raise}],.020,.55,pale);
    ink.line([{...p,z:p.z+.04},{...add(p,side,-k*Math.min(.9,width*.13)),z:p.z+.04}],.018,.42,pale);
  }
  for(let i=spent;i<blocks;i++){
    const {s,lean,high,long}=slots[i],show=sat(raise*1.6-(Math.abs(s)*1.1)),len=height*long*1.12*(last?.55:1)*show;
    if(len<=.02)continue;
    const c=add(origin,side,s*width),mid={...c,z:c.z+height*high},dx=lean*len*.42,glint=Math.max(0,Math.sin(time*.9+i*2.3))**18;
    // 붓으로 그은 초승달 하나가 칼자국 하나다. 등은 두껍고 끝은 바늘처럼 빠진다.
    const bow=(.10+.08*noise(i*7))*(i%2?1:-1)*len*.55,breath=.012*Math.sin(time*1.3+i);
    const at=(q,out=0)=>{const h=q-.5,c=Math.cos(h*Math.PI);return {...add(add(mid,side,dx*2*h+(bow+out)*c),normal,.10*c+breath),z:mid.z+len*h};};
    const rail=out=>Array.from({length:12},(_,n)=>at(n/11,out)),power=(last?.42:.74)+.26*glint,belly=q=>Math.sin(Math.PI*q)**1.5;
    const edge=rail(0),back=rail(-Math.sign(bow)*.15*(last?.6:1));
    for(let n=1;n<edge.length;n++){const p=belly((n-1)/11),q=belly(n/11);ink.quad(back[n-1],back[n],edge[n],edge[n-1],mist,0,0,.46*power*q,.46*power*p);}
    ink.line(edge,.052,power,paper,false,belly);
    ink.line(back,.016,.34*power,soot,false,belly);
  }
}
export function screenRise(ink,{at,normal,width,height},age){
  const life=artLife.rise,side={x:normal.y,y:-normal.x,z:0},go=out(age/.22),fade=1-smooth(.16,life,age);
  for(let n=0;n<5;n++){
    const z=height*(.14+.18*n),k=n%2?1:-1,a=add(at,side,-k*width*.5),b=add(at,side,k*width*.5),tip=mix(a,b,out((age-n*.022)/.20));
    const pts=[0,.35,.7,1].map(t=>{const p=mix(a,tip,t);return {...add(p,normal,.12*Math.sin(Math.PI*t)),z:p.z+z+.35*Math.sin(Math.PI*t)*(n%3-1)};});
    ink.line(pts,.028,.9*fade*go,n===2?soot:paper,true,f=>.2+.8*f);
  }
}
/** 막에 걸린 탄이 두 쪽으로 갈라지는 순간. */
export function screenHit(ink,{at,normal,v},age){
  const life=artLife.screenHit,fade=1-smooth(.05,life,age),side={x:normal.y,y:-normal.x,z:0},open=out(age/.05),tilt=noise(at.x*3+at.y*7)*1.4-.7;
  const d={x:side.x*Math.cos(tilt),y:side.y*Math.cos(tilt),z:.6+Math.sin(tilt)*.5},a=add(at,d,-.95*open),b=add(at,d,.95*open);
  ink.line([a,at,b],.040,Math.min(1,1.3*fade),paper);ink.line([a,at,b].map(p=>add(p,normal,.05)),.05,.55*fade,soot);
  const go=v?unit(v):normal;
  for(const k of [-1,1]){
    const t=age,p=add(add(at,go,1.6*t),d,k*(.10+1.9*t));p.z-=4.5*t*t;
    ink.line([add(p,go,-.17),add(p,go,.17)],.026,.9*fade,k>0?ember:pale,false);
  }
  for(let n=0;n<6;n++){
    const a2=n*1.05+at.x,q=add(at,{x:side.x*Math.cos(a2),y:side.y*Math.cos(a2),z:Math.sin(a2)},.12+1.5*age*(.5+noise(n)));
    ink.line([mix(at,q,.55),q],.011,.85*fade,n%2?ember:paper,false,f=>f);
  }
}

/** 매혼령의 붉은 실. 평소에는 늘어져 있고 당기는 순간 곧게 선다. 먹빛 그림자를 함께 두어 밝은 땅에서도 읽힌다. */
export function soulLine(ink,a,b,time,taut=0,power=1){
  const d=sub(b,a),length=Math.hypot(d.x,d.y,d.z),n=Math.max(10,Math.min(40,Math.ceil(length*1.6))),slack=Math.min(.55,length*.05)*(1-taut);
  const pts=Array.from({length:n+1},(_,i)=>{const t=i/n,p=mix(a,b,t),w=Math.sin(Math.PI*t);p.z-=slack*w;p.x+=.035*w*Math.sin(time*2.1+i*.9)*(1-taut);p.y+=.035*w*Math.cos(time*1.7+i*.7)*(1-taut);return p;});
  ink.line(pts,.040+.018*taut,.34*power,soot,false);
  ink.line(pts,.020+.016*taut,(.78+.22*taut)*power,taut>.6?threadHot:thread,false);
}
/** 벽에 박힌 뼈바늘과 바늘귀의 붉은 매듭, 거기 매인 종이 한 가닥. 실마다 하나씩 서 있다. */
export function soulNeedle(ink,at,toward,time,seed=0,taut=0){
  const d=unit(sub(toward,at)),side=unit(cross(d,{x:0,y:0,z:1})),eye=add(at,d,.30),root=add(at,d,-.16);
  ink.line([root,add(at,d,.08),eye],.062,.80,soot,true);ink.line([root,add(at,d,.08),eye],.036,.98,dustPale,true);
  const r=.075;ink.line(Array.from({length:13},(_,i)=>{const t=i/12*TAU;return add({...eye,z:eye.z+r*Math.sin(t)},side,r*Math.cos(t));}),.024,.95,thread,false);
  for(let n=0;n<2;n++)ink.line(Array.from({length:7},(_,i)=>{const t=i/6,sway=.05*t*Math.sin(time*2.4+t*3+n+seed);return {...add(eye,side,(n?.05:-.05)*t+sway),z:eye.z-r-.26*t*(1-.5*taut)};}),.020,.85,thread,true,f=>1-.5*f);
  const top={...eye,z:eye.z-r};for(let k=0;k<4;k++){
    const w=.050,step=.115,row=q=>{const s=.07*q*Math.sin(time*2.1+q*1.3+seed);return add({...top,z:top.z-step*q},side,s);},p=row(k),q=row(k+1);
    ink.quad(add(p,side,-w),add(p,side,w),add(q,side,w),add(q,side,-w),k%2?pale:paper,.92,.92,.88,.88);
  }
}
/** 당겨진 실. 곧게 선 실이 크게 울고, 고정점에서 소단의 손으로 혼의 결이 훑어 온다. */
export function threadPull(ink,a,b,age){
  const life=artLife.thread,fade=1-smooth(.16,life,age),d=sub(b,a),length=Math.hypot(d.x,d.y,d.z)||1,f=unit(d),side=unit(cross(f,{x:0,y:0,z:1})),up=cross(side,f);
  const ring=.17*Math.exp(-age*5.5),n=Math.max(16,Math.min(56,Math.ceil(length*3)));
  const wire=(phase,amp)=>Array.from({length:n+1},(_,i)=>{const t=i/n,w=Math.sin(Math.PI*t)*amp*Math.sin(t*Math.PI*5+phase);return add(add(mix(a,b,t),side,w*Math.cos(age*52+phase)),up,w*Math.sin(age*47));});
  ink.line(wire(0,ring),.095,.52*fade,soot,false);
  ink.line(wire(0,ring),.046,fade,threadHot,false);ink.line(wire(2.1,ring*1.5),.016,.72*fade,thread,false);ink.line(wire(4.2,ring*1.5),.016,.72*fade,thread,false);
  // 실을 따라 선 얇은 칼바람. 이 선분이 곧 베는 자리다.
  const go=out(age/.15),head=length*go,tail=length*out((age-.10)/.24);
  if(head-tail>.05)for(const [v,w,p,c] of [[up,.20,.62,paper],[up,-.20,.62,paper],[up,.34,.36,soot]]){
    const from=add(a,f,tail),to=add(a,f,head),mid=add(mix(from,to,.62),v,w);ink.tri(from,mid,to,c,c,c,0,p*fade,.95*p*fade);
  }
  for(let i=0;i<9;i++){
    const t=(i+.5)/9,p=mix(a,b,t),s=noise(i*3.1)-.5,drop=age*(1.2+noise(i))-.5*9.8*age*age*.35,q=add({...p,z:p.z+drop*.35},side,s*1.1*out(age/.4));
    ink.line([q,add(q,f,.10+.10*noise(i)),{...add(q,f,.20),z:q.z-.06}],.016,.9*fade,thread,true);
  }
}
/** 실에 걸린 몸이 베인 자리. 먹으로 벌어진 틈 위에 흰 날과 끊긴 붉은 실이 튄다. */
export function threadCut(ink,{at,to,size},age){
  const life=artLife.threadCut,f=unit(sub(to,at)),side=unit(cross(f,{x:0,y:0,z:1})),open=out(age/.07),fade=1-smooth(.12,life,age),r=Math.max(.55,Math.min(1.5,size));
  for(const [lean,w] of [[.52,1],[-.38,.72]]){
    const d=unit(add({x:f.x,y:f.y,z:lean},side,.20*Math.sign(lean))),n=unit(cross(d,side)),a=add(at,d,-r*open*w),b=add(at,d,r*open*w),gap=.11*w*(1-.55*smooth(.05,life,age));
    for(const s of [1,-1]){const m=add(at,n,gap*s);ink.tri(a,m,b,soot,soot,soot,0,.88*fade,0);}
    ink.line([a,at,b],.046*w,fade,paper,true);
  }
  for(let i=0;i<14;i++){
    const a=i*2.399,v=1.1+1.7*noise(i*3),t=out(age/.34),p={x:at.x+f.x*.5*t+Math.cos(a)*v*.34*t,y:at.y+f.y*.5*t+Math.sin(a)*v*.34*t,z:at.z+(.55*noise(i*5)+.1)*t-2.6*age*age};
    const q={x:p.x-Math.cos(a)*.16,y:p.y-Math.sin(a)*.16,z:p.z+.05*Math.sin(i+age*14)};
    ink.line([q,mix(q,p,.5),p],i%3?.022:.030,.95*fade,i%4?thread:paper,true);
  }
}

/** 지박령이 붙든 자리. 부적이 스민 원과 땅에서 뻗은 그을음. */
export function graveGround(ink,grave,time,floor){
  const {xyz:at,radius}=grave,steps=56,rim=[];
  for(let i=0;i<=steps;i++){const a=i/steps*TAU,p=floor(at.x+Math.cos(a)*radius,at.y+Math.sin(a)*radius,at.z+.9);if(p)rim.push(p);else{if(rim.length>2)ink.line(rim.splice(0),.034,.5,cinnabar,false);rim.length=0;}}
  if(rim.length>2)ink.line(rim,.034,.55,cinnabar,false,f=>.55+.45*Math.sin(f*41)**2);
  for(let n=0;n<9;n++){
    const a=n*2.399,r=radius*(.18+.74*noise(n*3)),p=floor(at.x+Math.cos(a)*r,at.y+Math.sin(a)*r,at.z+.9);if(!p)continue;
    const t=(time*.22+noise(n))%1,h=.35+.75*noise(n*7),sway=.12*Math.sin(time*1.4+n);
    ink.line([p,{x:p.x+sway*.4,y:p.y,z:p.z+h*.5*t},{x:p.x+sway,y:p.y+.06,z:p.z+h*t}],.055,.50*Math.sin(Math.PI*t),n%3?soot:umber,true,f=>1-f*.8);
  }
}

/** 역천령. 발밑에서 솟은 혼의 실이 몸을 떠받친다. */
export function heldAloft(ink,at,floor,time,u=.32){
  const low={...at,z:floor??at.z-3};
  for(let n=0;n<4;n++){
    const phase=n*TAU/4+time*.9,pts=Array.from({length:14},(_,i)=>{const t=i/13,r=u*(1.75-1.05*t)+.05*Math.sin(t*9+time*2+n);return {...polar(low,r,phase+t*3.1),z:low.z+(at.z-low.z+.15)*t};});
    ink.line(pts,.026,.50,n%2?ghost:ghostDeep,true,f=>.12+.88*f);
  }
  const ring=Array.from({length:21},(_,i)=>polar(at,u*1.5+.03*Math.sin(i*2+time*3),i/20*TAU-time*.8,-.06));
  ink.line(ring,.030,.62,ghost,false);
}
/** 경신부. 무게를 잃은 옷깃과 흙이 천천히 떠오른다. */
export function lightened(ink,at,time,seed=0){
  for(let n=0;n<7;n++){
    const t=(time*(.24+.12*noise(n))+noise(n+seed))%1,a=n*2.4+time*.5,p=polar(at,.30+.20*noise(n*3),a,.05+1.75*t),s=.035+.03*noise(n*9),r=time*1.6+n;
    const u={x:Math.cos(r)*s,y:Math.sin(r)*s,z:s*.4},v={x:-Math.sin(r)*s*.5,y:Math.cos(r)*s*.5,z:s*1.1};
    const alpha=.72*Math.sin(Math.PI*t);ink.quad(add(p,u,-1),add(p,v,-1),add(p,u),add(p,v),n%2?dustPale:paper,alpha,alpha,alpha,alpha);
  }
}
/** 지박부. 발목을 땅에 꿰어 둔 붉은 줄 셋. */
export function rootedFeet(ink,at,time,floor){
  for(let n=0;n<3;n++){
    const a=n*TAU/3+.5,p=floor(at.x+Math.cos(a)*.85,at.y+Math.sin(a)*.85,at.z+.8)??polar(at,.85,a),top=polar(at,.12,a,.34);
    ink.line([top,{x:(top.x+p.x)/2,y:(top.y+p.y)/2,z:(top.z+p.z)/2+.02*Math.sin(time*5+n)},p],.020,.86,thread,false);
    ink.line([{...p,z:p.z+.17},p],.040,.9,umber,false);
  }
}
/** 섭혼부. 보이지 않는 손이 위에서 쥔 붉은 실이 두 손목과 어깨, 목덜미를 붙든다. */
export function puppeted(ink,at,heading,height,time,seed=0){
  const side={x:Math.sin(heading),y:-Math.cos(heading),z:0},ahead={x:Math.cos(heading),y:Math.sin(heading),z:0};
  const hand={x:at.x+.22*Math.sin(time*.5+seed)-ahead.x*.35,y:at.y+.22*Math.cos(time*.43+seed)-ahead.y*.35,z:at.z+height*1.95};
  for(const [n,[wide,high,out]] of [[-.27,.52,.10],[.27,.52,.10],[-.19,.80,-.02],[.19,.80,-.02],[0,.90,-.07]].entries()){
    const p={...add(add(at,side,wide*height*.62),ahead,out),z:at.z+height*high},tug=Math.max(0,Math.sin(time*1.1+n*1.9+seed))**6;
    const pts=Array.from({length:12},(_,i)=>{const q=i/11,m=mix(p,add(hand,side,(n-2)*.055),q),slack=(1-tug)*.13*Math.sin(Math.PI*q);
      return add(m,side,slack*Math.sin(time*.8+n*2.1));});
    ink.line(pts,.017,.86+.14*tug,tug>.4?threadHot:thread,false,q=>q<.72?1:1-(q-.72)/.28);
    ink.line(Array.from({length:7},(_,i)=>polar(p,.055,i/6*TAU)),.016,.9,thread,false);
  }
}
/** 빙호에 언 발. */
export function frozenFeet(ink,at,seed=0){
  for(let n=0;n<9;n++){
    const a=n*2.399+seed,r=.16+.26*noise(n+seed),p=polar(at,r,a),h=.20+.42*noise(n*4+seed),w=.05+.04*noise(n*6),tip={x:p.x+Math.cos(a)*h*.35,y:p.y+Math.sin(a)*h*.35,z:p.z+h};
    const l=polar(p,w,a+1.57),r2=polar(p,w,a-1.57);
    ink.tri(l,r2,tip,frostDeep,frostPale,paper,.55,.75,.95);
  }
}
/** 고운 매듭. 두 사람 사이에 걸린 붉은 매듭 하나. */
export function tiedKnot(ink,a,b,time){
  const mid=mix(a,b,.5),pts=Array.from({length:17},(_,i)=>{const t=i/16,p=mix(a,b,t);p.z-=.16*Math.sin(Math.PI*t);return p;});
  mid.z-=.16;ink.line(pts,.012,.62,thread,false);
  for(let k=0;k<2;k++)ink.line(Array.from({length:11},(_,i)=>{const t=i/10*TAU;return {x:mid.x+.075*Math.sin(t)*(k?1:-1)*Math.cos(time*.6),y:mid.y+.075*Math.sin(t)*Math.sin(time*.6),z:mid.z+.052*Math.sin(2*t)-.02};}),.016,.9,thread,false);
}
/** 잔혼. 모인 혼이 손끝을 돈다. 셋이 차면 한 점으로 다가선다. */
export function gatheredSouls(ink,at,count,time){
  const close=count>=3?.13:.25;
  for(let n=0;n<count;n++){
    const a=time*1.3+n*TAU/3,p=polar(at,close,a,.05*Math.sin(time*2+n)),trail=Array.from({length:7},(_,i)=>polar(at,close,a-i*.13,.05*Math.sin(time*2+n-i*.1)));
    ink.line(trail,.030,.55,ghost,true,f=>1-f);ink.bead(p.x,p.y,p.z-.03,0,.95,count>=3?.050:.040);
  }
}
/**
 * 반향령. 굿판에서 혼을 부르는 지전 한 묶음이다. 붉은 실로 맨 매듭 아래 길이가 다른
 * 종이 가닥이 저마다 비틀리며 흐르고, 뒤로는 먹 연기가 옅게 풀린다. 스스로 빛나지 않는다.
 */
const slip=tone(0xd9d0bc),slipShade=tone(0xa39a88);
export function echoSoul(ink,at,heading,time,seed=0){
  const turn=heading+.5*Math.sin(time*.8+seed*2.3),side={x:Math.sin(turn),y:-Math.cos(turn),z:0},back={x:-Math.cos(heading),y:-Math.sin(heading),z:0};
  const knot={...at,z:at.z+.15},put=(w,h,b)=>{const p=add(add(knot,side,w),back,b);p.z+=h;return p;};
  for(let n=0;n<3;n++)ink.line(Array.from({length:10},(_,i)=>{const t=i/9;return put((n-1)*.05+.11*t*Math.sin(time*1.9+n*2.1+seed-t*3.4),-.10-.20*t+.07*Math.sin(time*1.4+n-t*4),.04+(.34+.10*n)*t);}),.055,.30,n%2?ghostDeep:soot,true,f=>(1-f)**1.2);
  for(let n=0;n<5;n++){
    const long=.30+.16*noise(seed*3+n*1.7),lay=(n-2)*.026,phase=time*(2.1+.5*noise(n))+n*1.9+seed,steps=9;let prev=null;
    for(let k=0;k<=steps;k++){
      const t=k/steps,twist=Math.cos(t*2.6+phase*.8),w=.024*(.28+.72*Math.abs(twist))*(1-.35*t),x=lay*(1+1.5*t)+.060*t*Math.sin(phase-t*3),b=.012*n+.15*t*t+.05*t*Math.sin(phase*.9-t*2.4),h=-long*t;
      const row=[put(x-w,h,b),put(x+w,h-.006,b),put(x-w-.007,h,b+.004),put(x+w+.007,h-.006,b+.004)],lit=.94*(1-.50*t**3);
      if(prev){
        ink.quad(prev[2],prev[3],row[3],row[2],soot,.55*lit,.55*lit,.55*lit,.55*lit);
        const color=twist>0?(n%2?paper:slip):slipShade;ink.quad(prev[0],prev[1],row[1],row[0],color,lit,lit,lit,lit);
      }
      prev=row;
    }
  }
  // 매듭과 고리, 늘어진 실 끝.
  ink.line([put(-.055,.004,-.006),put(0,-.010,-.008),put(.055,.006,-.006)],.030,.95,thread,false);
  ink.line(Array.from({length:10},(_,i)=>{const a=i/9*TAU;return put(.026*Math.sin(a),.042-.036*Math.cos(a),0);}),.013,.92,thread,false);
  for(let n=0;n<2;n++)ink.line(Array.from({length:6},(_,i)=>{const t=i/5;return put((n?.045:-.045)+.05*t*Math.sin(time*2.6+n*2+seed-t),-.17*t,-.008+.07*t);}),.012,.9,thread,true);
}
/** 지전이 제 몫의 혼을 놓는 순간. 짧은 붓결 하나가 앞으로 나가고 종이 부스러기가 뒤로 진다. */
export function echoRelease(ink,{at,velocity},age){
  const life=artLife.echo,f=unit(velocity),side=unit(cross(f,{x:0,y:0,z:1})),go=out(age/.11),fade=1-smooth(.07,life,age);
  const stroke=k=>[add(at,f,.10+.25*go),add(add(at,f,.10+.62*go),side,k*.07),add(at,f,.10+1.05*go)];
  ink.line(stroke(1),.090,.60*fade,soot,true,t=>1-.5*t);ink.line(stroke(0),.042,.92*fade,pale,true);
  for(let i=0;i<5;i++){
    const t=out(age/.26),a=i*2.4,p=add(add(at,f,-.18*t-.05*i*t),side,.24*t*Math.cos(a)),s=.030;p.z+=.18*t*Math.sin(a)-.9*age*age;
    const u=add({x:0,y:0,z:0},side,s*Math.cos(a+age*9)),v={x:f.x*s*.6,y:f.y*s*.6,z:s*Math.sin(a+age*9)};
    ink.quad(add(p,u,-1),add(p,v,-1),add(p,u),add(p,v),paper,.9*fade,.9*fade,.9*fade,.9*fade);
  }
}
/** 회귀망령이 되짚는 길. 표적이 실제로 꺾은 곳마다 자국이 남는다. */
export function retraced(ink,points,age){
  const fade=1-smooth(.7,artLife.trace,age),show=out(age/.45)*(points.length-1);
  for(let i=1;i<points.length;i++){
    const k=sat(show-(i-1));if(k<=0)break;
    const a={...points[i-1],z:points[i-1].z+.14},b=mix(a,{...points[i],z:points[i].z+.14},k);
    ink.line([a,b],.028,.62*fade,ghost,false);
    ink.line(Array.from({length:9},(_,j)=>polar(a,.13,j/8*TAU)),.015,.8*fade,ghost,false);
  }
}
/** 갈무리령이 거둔 빛이 품으로 든다. */
export function gleaned(ink,a,b,color,age){
  const fade=1-smooth(.46,artLife.glean,age);
  for(let n=0;n<4;n++){
    const t=out((age-n*.05)/.46),lift=.8+.25*noise(n),swing=(noise(n*3)-.5)*1.1,at=k=>{const p=mix(a,b,k);p.z+=lift*Math.sin(Math.PI*k);p.x+=swing*Math.sin(Math.PI*k);p.y-=swing*.6*Math.sin(Math.PI*k);return p;};
    if(t<=0)continue;
    ink.line(Array.from({length:8},(_,i)=>at(Math.max(0,t-.18*(1-i/7)))),.034,.85*fade,color,true,f=>f);
    const p=at(t);ink.bead(p.x,p.y,p.z,0,fade,.045);
  }
}

export const artLife={sky:.78,blade:.46,thrust:.40,ring:.62,slit:.40,returned:.42,rise:.55,screenHit:.34,thread:.62,threadCut:.50,echo:.34,trace:1.25,glean:.72};
/** 한 번 받은 사건을 그 시각만큼 그린다. 이름과 수명은 여기 한곳에서 정한다. */
export const artEvents={
  flankCut:{life:.46,read:ev=>{const {side,heading}=JSON.parse(ev.text);return {at:{...ev.xyz,z:ev.xyz.z+1},side,heading};},
    draw:(ink,row,age,growth)=>flankArc(ink,{...row.data,radius:globalThis.HONRO_CORE.flankRule(growth.rank).reach},age,growth)},
  rushCut:{life:.40,read:ev=>{const {heading,direction}=JSON.parse(ev.text);return {at:ev.xyz,heading,side:Math.sign(direction?.x*Math.sin(heading)-direction?.y*Math.cos(heading))||1};},
    draw:(ink,row,age,growth)=>rushSlit(ink,row.data,age,growth)},
  guardReturn:{life:.42,read:ev=>({a:ev.xyz,b:ev.xyz2}),draw:(ink,{data},age,growth)=>returnedBlow(ink,data.a,data.b,age,growth)},
  screenRaise:{life:.55,read:ev=>({at:ev.xyz,...JSON.parse(ev.text)}),draw:(ink,{data},age)=>screenRise(ink,data,age)},
  screenCut:{life:.34,read:ev=>{const {normal,vx,vy,vz}=JSON.parse(ev.text);return {at:ev.xyz,normal,v:Number.isFinite(vx)?{x:vx,y:vy,z:vz}:null};},draw:(ink,{data},age)=>screenHit(ink,data,age)},
  threadCut:{life:.50,read:ev=>({at:ev.xyz,to:ev.xyz2,size:(ev.size??40)/globalThis.HONRO_CORE.COMBAT_UNITS_PER_METER}),draw:(ink,{data},age)=>threadCut(ink,data,age)},
  echoRelease:{life:.34,read:ev=>({at:ev.xyz,velocity:JSON.parse(ev.text)}),draw:(ink,{data},age)=>echoRelease(ink,data,age)},
  soulThread:{life:.62,read:ev=>({a:ev.xyz,b:ev.xyz2}),draw:(ink,{data},age)=>threadPull(ink,data.a,data.b,age)},
  wraithTrace:{life:1.25,read:ev=>({points:JSON.parse(ev.text)}),draw:(ink,{data},age)=>retraced(ink,data.points,age)},
  gleanLight:{life:.72,read:ev=>({a:ev.xyz,b:ev.xyz2,color:new THREE.Color(ev.color)}),draw:(ink,{data},age)=>gleaned(ink,data.a,data.b,data.color,age)}
};

/** 전투가 기억하는 동안 남아 있는 장면. 저장에서 돌아와도 같은 상태를 그대로 그린다. */
export function standingArts(ink,e,time,reduced,ground){
  const b=e.b,C=globalThis.HONRO_CORE,t=reduced?0:time;
  for(const w of b.whirls??[])whirl(ink,w,w.age,C.whirlRule(w.attack.skillRank).seconds,reduced);
  for(const p of b.projectiles)if(p.mode==='skyWait'&&p.xyz)skyGather(ink,p.xyz,p.blast/C.COMBAT_UNITS_PER_METER,sat(p.age/.35),t,reduced);
  for(const s of b.screens??[])bladeScreen(ink,s,t,b.round);
  groundBlades(ink,e,time);
  for(const g of b.graves??[])graveGround(ink,g,t,ground);
  for(const [i,u] of b.units.entries()){
    if(u.dead||u.honroHidden)continue;
    if(u.summonKind==='sew'&&u.threadAnchor){
      const owner=e.unit(u.summonOwner);if(!owner||owner.dead)continue;
      const draw=b.summonTurn,puller=draw&&e.unit(b.active),taut=puller?.summonKind==='sew'&&puller.summonOwner===owner.id?draw.stage==='approach'?sat(draw.elapsed/C.SEW_DRAW)**2:1:0;
      const from=e.actorPoint(u),to=e.actorPoint(owner);soulLine(ink,from,to,t+i,taut);soulNeedle(ink,from,to,t,i,taut);
      continue;
    }
    if(u.summonKind==='echo'){echoSoul(ink,e.actorPoint(u),-(e.unit(u.summonOwner)?.angle??0)*rad,t,i);continue;}
    const held=u.hoist,light=u.lightness,bound=u.earthbind,ice=u.frozen,knot=u.knot,thrall=u.enthrall;
    if(!held&&!light&&!bound&&!ice&&!knot&&!thrall&&!(u.soulRemnants>0))continue;
    const foot=e.actorWorld(u);
    if(held)heldAloft(ink,foot,ground(foot.x,foot.y,foot.z)?.z,t);
    if(light)lightened(ink,foot,t,i);
    if(bound)rootedFeet(ink,foot,t,ground);
    if(ice)frozenFeet(ink,foot,i);
    if(thrall)puppeted(ink,foot,u.tvHeading?Math.atan2(u.tvHeading.y,u.tvHeading.x):0,u.h/C.COMBAT_UNITS_PER_METER,t,i);
    if(knot){const ally=e.unit(knot.ally);if(ally&&!ally.dead)tiedKnot(ink,e.actorPoint(u),e.actorPoint(ally),t);}
    if(u.soulRemnants>0){const p=e.actorPoint(u);gatheredSouls(ink,{...p,z:p.z+.22},u.soulRemnants,t);}
  }
}
