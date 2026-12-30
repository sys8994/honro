// The mine's possessed tools: ore cart, water wheel, stone lantern.
//   node tools/character-pipeline/act2_rigid.mjs [kind ...] [--out <dir>]
// With no --out the GLBs and their manifest rows are the shipped ones.
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Rig,TAU,add,atlas,clamp,curve,fbm,lerp,noise,rng,smooth,sub} from './rigid-rig.mjs';

const root=new URL('../../',import.meta.url);
const CLIPS={Idle:2.4,Walk:.8,Prepare:.6,Attack:.36,Recover:.72,Hurt:.47,Death:1.2};
const wave=(t,k=1,p=0)=>Math.sin((t*k+p)*TAU),bump=t=>Math.sin(Math.PI*clamp(t))**2,ease=t=>smooth(t,0,1);
// A dull knock that dies away.
const ring=(t,k,d=4)=>Math.sin(t*k*TAU)*Math.exp(-d*t);

/* ------------------------------------------------------------------ cart */
async function minecart({household=false}={}){
  const sheet=await atlas(1024,[['wood',0,0,512,1024,{saturation:.72,brightness:.74}],['stone',512,0,512,512,{saturation:.5,brightness:.92}],
    ['iron',512,512,512,512,{saturation:.35,gain:[.62,.54,.50],lift:[8,3,0]}]]);
  const g=new Rig('minecart',sheet,41),r=rng(5);
  g.bone('core',null,[0,.34,0]).bone('load','core',[0,.80,0]).bone('tail','core',[0,.62,-.62]);
  const wheels=[['wheelFL',.40,.42],['wheelFR',-.40,.42],['wheelBL',.40,-.40],['wheelBR',-.40,-.40]];
  for(const [n,x,z] of wheels)g.bone(n,'core',[x,.25,z]);
  g.glow('cold',[.20,.46,.52]);
  const old=[.86,.80,.74],pale=[1.12,1.04,.94],dark=[.42,.38,.36],rust=[.70,.62,.57];
  // Hopper: sides lean out, three uneven boards each.
  const side=(y,z)=>lerp(.35,.50,(y-.40)/.55),end=y=>lerp(.56,.74,(y-.40)/.55);
  for(let k=0;k<3;k++){
    const y=.485+k*.185,h=.088-.004*k;
    for(const s of [1,-1]){
      const z=end(y)+.05+r.in(-.02,.05),sag=r.in(-.012,.012);
      g.stick('core','wood',[[s*side(y),y+sag,-z],[s*(side(y)+.014),y,0],[s*side(y),y-sag,z-.03*k]],[h,.030],{up:[-s*.27,.96,0],tint:k===2?pale:old,ends:[1.2,1.1,1],roll:Math.PI/2});
    }
    // Back wall whole; the front one has burst inward around a black gap.
    g.stick('core','wood',[[-side(y)-.03,y,-end(y)],[side(y)+.03,y+.01,-end(y)]],[.030,h],{up:[0,.96,.27],tint:old,roll:0});
  }
  const front=(x,y)=>[x,y,end(y)+.005];
  g.stick('core','wood',[front(-.40,.48),front(.40,.47)],[.032,.086],{up:[0,.96,-.27],tint:old});
  for(const [x0,x1,y0,y1] of [[-.45,-.12,.665,.635],[.47,.20,.68,.71]])
    g.stick('core','wood',[front(x0,y0),front(lerp(x0,x1,.6),lerp(y0,y1,.6)),front(x1,y1)],[.032,.086],{up:[0,.96,-.27],tint:old,taper:t=>t>.8?.45:1});
  g.stick('core','wood',[front(-.50,.862),front(.02,.842),front(.51,.872)],[.034,.080],{up:[0,.96,-.27],tint:pale});
  // The hollow behind it, and one thin line of cold light.
  g.turn('core','wood',[[.42,.47],[.80,.60]],4,{phase:.5,tint:[.05,.05,.05],shape:([x,y,z])=>[x*.92,y,z*1.12],capped:[true,true]});
  g.shine('core','cold',[[-.10,.60,.585],[.03,.634,.600],[.17,.70,.622],[.155,.712,.628],[.00,.648,.606],[-.09,.608,.590]],[0,.2,1]);
  // Posts and straps hold the corners; they stand proud like broken shoulders.
  for(const [sx,sz,top] of [[1,1,1.03],[-1,1,1.13],[1,-1,1.05],[-1,-1,.99]]){
    const foot=[sx*.335,.33,sz*.53],head=[sx*(side(top)+.01),top,sz*(end(top)+.02)];
    g.stick('core','wood',[foot,add(foot,sub(head,foot),.5),head],[.050,.050],{tint:dark.map(v=>v*1.5),ends:[1.5,1.4,1.3]});
    for(const y of [.50,.86])g.stick('core','iron',[[sx*(side(y)+.052),y,sz*(end(y)-.18)],[sx*(side(y)+.058),y+.006,sz*(end(y)+.058)],[sx*(side(y)-.17),y,sz*(end(y)+.062)]],[.008,.030],{up:[0,1,0],tint:rust});
  }
  // Frame: two long timbers run out in front as a blunt ram.
  for(const s of [1,-1]){
    g.stick('core','wood',[[s*.235,.335,-.80],[s*.235,.335,.1],[s*(.235+.012*s),.345,.92+.05*s]],[.062,.070],{tint:dark.map(v=>v*1.35),ends:[1.7,1.5,1.4]});
    g.stick('core','iron',[[s*.235+.012,.345,.76+.05*s],[s*.235+.012,.345,.95+.05*s]],[.074,.082],{tint:rust});
  }
  for(const z of [.42,-.40]){
    g.stick('core','wood',[[-.30,.295,z],[.30,.295,z]],[.055,.055],{tint:dark});
    g.turn('core','iron',[[-.47,.028],[.47,.028]],8,{at:[0,.25,z],axis:'x',tint:rust});
  }
  g.stick('core','wood',[[-.36,.345,.70],[.36,.345,.70]],[.055,.060],{tint:dark.map(v=>v*1.3),ends:[1.6,1.5,1.4]});
  // Plank wheels under an iron tyre.
  for(const [n,x,z] of wheels){
    const at=[x,.25,z],s=Math.sign(x);
    g.turn(n,'iron',[[-.052,.215],[-.052,.250],[.052,.250],[.052,.215]],20,{at,axis:'x',faceted:false,tint:rust.map(v=>v*.95),capped:[false,false]});
    g.turn(n,'wood',[[-.034,.222],[.034,.222]],16,{at,axis:'x',tint:old});
    for(const y of [-.072,.074]){const w=Math.sqrt(.214**2-y*y);g.stick(n,'wood',[[x+s*.0335,.25+y,z-w],[x+s*.0335,.25+y+.006,z+w]],[.0025,.006],{up:[0,1,0],tint:[.16,.14,.13]});}
    g.stick(n,'wood',[[x+s*.045,.25-.17,z+.07],[x+s*.045,.25+.17,z-.07]],[.017,.036],{up:[0,0,1],tint:dark.map(v=>v*1.3)});
    g.turn(n,'iron',[[-.075,.052],[.075,.052]],8,{at,axis:'x',tint:rust});
  }
  // 읍성의 짐수레: what one house owned, wrapped and tied, a wooden tag on each.
  if(household){
    const wrap=(x,y,z,s,k,turn)=>{const flat=([a,b,c])=>[a,b,c],h=s*.72,e=.30;
      g.turn('load','stone',[[y-h*.5,s*.36],[y-h*.40,s*.47],[y,s*.52],[y+h*.40,s*.46],[y+h*.52,s*.20]],12,{at:[x,0,z],phase:turn,faceted:false,tint:[k*1.02,k*.92,k*.74],
        shape:([px,py,pz])=>flat([x+Math.sign(px-x)*Math.abs((px-x)/(s*.52))**(1-e)*s*.52,py,z+Math.sign(pz-z)*Math.abs((pz-z)/(s*.52))**(1-e)*s*.46])});
      for(const [ux,uz] of [[1,0],[0,1]])g.cord('load',curve([[x-ux*s*.53,y,z-uz*s*.48],[x-ux*s*.42,y+h*.45,z-uz*s*.38],[x,y+h*.56,z],[x+ux*s*.42,y+h*.45,z+uz*s*.38],[x+ux*s*.53,y,z+uz*s*.48]],.12),.011,{tint:[.36,.30,.21]});
      g.stick('load','wood',[[x+.02,y+h*.10,z+s*.50],[x+.03,y-h*.26,z+s*.54]],[.032,.006],{up:[0,0,1],tint:[1.6,1.4,1.05]});};
    for(const [x,y,z,s,k,t] of [[-.20,.90,.34,.42,.95,.1],[.22,.92,.30,.40,.76,.4],[-.22,.92,-.14,.44,.82,.2],[.22,.90,-.20,.42,1.02,.6],[-.02,.90,-.50,.36,.74,.3],[-.04,1.22,.14,.42,.88,.5],[.10,1.20,-.26,.36,.70,.1],[.02,1.47,-.02,.30,.96,.7]])wrap(x,y,z,s,k,t);
  }else{
  // Ore: dark lumps, shouldered up to the front.
  for(const [x,y,z,s,k] of [[-.20,.93,.30,.25,1],[.20,.95,.18,.27,.82],[-.05,1.05,-.02,.27,1.12],[-.27,.92,-.20,.22,.7],[.25,.90,-.28,.23,.95],[.02,.90,-.45,.22,.8],[.05,.92,.46,.17,1.2],[-.30,.95,.02,.17,1.05]])
    g.lump('load','stone',[x,y,z],[s,s*.82,s],{tint:[.66*k,.64*k,.66*k]});
  }
  // What drives it: old hauling cord grown through the boards, its end trailing.
  g.cord('core',curve([[.10,.70,.50],[.05,.66,.66],[-.16,.60,.70],[-.36,.55,.62],[-.48,.60,.42],[-.53,.80,.18],[-.44,1.00,.10],[-.20,1.18,.02],[.12,1.20,-.10],[.42,1.04,-.12],[.545,.82,-.20],[.47,.58,-.36],[.40,.48,-.52],[.18,.55,-.68],[0,.62,-.70]],.07),.021);
  g.cord('core',curve([[-.06,.64,.52],[.10,.58,.68],[.30,.66,.70],[.49,.78,.58],[.56,.90,.30],[.44,1.02,.22],[.16,1.17,.20],[-.18,1.08,.36],[-.40,.99,.36],[-.52,.86,.40],[-.46,.60,.50],[-.33,.40,.60]],.07),.017);
  g.cord('tail',curve([[0,.62,-.70],[.04,.44,-.84],[-.03,.14,-.99],[.06,.026,-1.20],[-.05,.022,-1.46],[.03,.018,-1.66]],.08),.022,{taper:t=>1.05-.5*t});
  g.cord('tail',curve([[.03,.60,-.70],[-.10,.35,-.82],[-.16,.05,-.98],[-.24,.020,-1.18],[-.18,.018,-1.36]],.08),.015,{taper:t=>1.05-.6*t});
  g.finish({grime:(p,n)=>{const low=smooth(p[1],.62,.05),dust=smooth(n[1],.4,1)*.16;return [1-.40*low+dust*1.1,1-.44*low+dust,1-.47*low+dust*.9];}});
  // It stands on its lowest wheel, whatever way the box leans, and the cord
  // behind lies on the ground.
  const lean=([x,y,z],[p,,r])=>{const cr=Math.cos(r),sr=Math.sin(r),u=x*cr-y*sr,v=x*sr+y*cr;return [u,v*Math.cos(p)-z*Math.sin(p),v*Math.sin(p)+z*Math.cos(p)];};
  const cord=[[0,.44,-.84,.022],[-.03,.14,-.99,.022],[-.16,.05,-.98,.018],[.06,.026,-1.20,.022],[-.05,.022,-1.46,.020],[.03,.018,-1.66,.018],[-.24,.020,-1.18,.014],[-.18,.018,-1.36,.012]];
  const stand=b=>{
    const {at,turn}=b.core,low=Math.min(...wheels.map(([,x,z])=>lean([x,-.09,z],turn)[1]-.25*Math.abs(Math.cos(turn[2]))-.052*Math.abs(Math.sin(turn[2]))));
    at[1]+=-.34-low;
    const lowest=pitch=>Math.min(...cord.map(([x,y,z,r])=>{const p=lean([x,y-.62,z+.62],[pitch,0,b.tail.turn[2]]);return .34+at[1]+lean([p[0],p[1]+.28,p[2]-.62],turn)[1]-r;}));
    let up=.7,down=-.7;for(let i=0;i<24;i++){const mid=(up+down)/2;lowest(mid)>.002?up=mid:down=mid;}
    b.tail.turn[0]=up;
  };
  const pose=(clip,t)=>{
    const c={at:[0,0,0],turn:[0,0,0]},b={core:c,load:{at:[0,0,0],turn:[0,0,0]},tail:{turn:[0,0,0]}};
    if(clip==='Idle'){
      // Mostly still. Then one corner lifts, as if something shifted its weight inside.
      const jerk=bump((t-.55)/.16)*(1+.4*wave(t,9)),settle=t>.71?ring((t-.71)/.29,2.2,4):0;
      c.at=[0,0,.014*wave(t)];c.turn=[.010*wave(t)-.035*jerk,0,.060*jerk+.016*settle];b.load.turn=[.02*jerk,0,-.05*jerk];
      b.tail.turn=[.02*wave(t,2),.05*wave(t)+.22*jerk,0];
      b.wheelFL={turn:[0,.05*jerk,0]};
    }else if(clip==='Walk'){
      c.at=[0,0,0];c.turn=[.016*wave(t,2,.1),0,.020*wave(t)];b.load.at=[0,.018*Math.abs(wave(t,1,.15)),0];b.load.turn=[.03*wave(t,2),0,.025*wave(t,1,.2)];
      b.tail.turn=[.05*wave(t,2),.16*wave(t),0];b.wheelFL={turn:[0,.05*wave(t),.03*wave(t)]};
    }else if(clip==='Prepare'){
      const q=ease(t/.72),shake=q*.010*wave(t,7);
      // Drawn back, nose down, the rear wheels off the ground.
      c.at=[0,0,-.16*q];c.turn=[.150*q+shake,0,shake*1.4];b.load.at=[0,0,-.05*q];b.tail.turn=[-.30*q,.05*wave(t,3)*q,0];
    }else if(clip==='Attack'){
      const q=ease(t/.45),back=1-q;
      c.at=[0,.018*bump(t/.8),-.16*back+.20*q*(1-.35*ease((t-.5)/.5))];c.turn=[.150*back-.090*bump((t-.1)/.75),0,.02*wave(t,2)];b.load.at=[0,.06*bump((t-.2)/.7),.05*q-.05];
      b.tail.turn=[-.30*back+.14*q,0,0];
    }else if(clip==='Recover'){
      const k=1-ease(t);c.at=[0,0,.13*k];c.turn=[.045*ring(t,2.4,3.4),0,.030*ring(t,1.8,3)];b.load.at=[0,.02*Math.max(0,ring(t,3,5)),0];b.load.turn=[.05*ring(t,2,3),0,0];b.tail.turn=[.14*k,.1*ring(t,1.5,3),0];
    }else if(clip==='Hurt'){
      const k=bump(t);c.at=[0,0,-.07*k];c.turn=[-.060*k,.06*k,.13*k];b.load.at=[0,.05*bump(t*1.4),0];b.tail.turn=[0,-.2*k,0];
    }else{
      // The front axle goes: the box drops on its ram, wheels splay, the ore slides out of it.
      const drop=ease((t-.10)/.24)**2,knock=t>.34?ring((t-.34)/.4,1.6,4):0,spill=ease((t-.24)/.44);
      c.at=[.02*drop,-.026*drop+.020*Math.max(0,knock),.05*drop];c.turn=[.215*drop-.03*knock,.05*drop,-.075*drop];
      b.load.at=[.03*spill,-.09*spill,.30*spill];b.load.turn=[.42*spill,.1*spill,-.12*spill];
      b.wheelFL={at:[.16*drop,.068*drop,.10*drop],turn:[-.22*drop,.34*drop,-1.20*drop]};
      b.wheelFR={at:[-.17*drop,-.014*drop,-.02*drop],turn:[-.22*drop,-.42*drop,1.22*drop]};
      b.wheelBL={at:[0,-.026*drop,0],turn:[-.2*drop,.04*drop,-.07*drop]};b.wheelBR={at:[0,-.088*drop,0],turn:[-.2*drop,-.05*drop,.10*drop]};
      b.tail.turn=[.235*drop,0,.04*drop];b.tail.at=[0,-.02*drop,0];
    }
    if(clip!=='Death')stand(b);
    return b;
  };
  return {rig:g,pose,manifest:{creatureFamily:'frame',strideM:.9,rolling:{bones:wheels.map(w=>w[0]),radius:.25}},
    envelope:household?[.04,1.40,.40,.42]:[.04,1.08,.40,.42],center:household?.66:.55,downed:[[0,-.46,.36,.30],[0,-.02,.42,.32],[0,.44,.36,.30]]};
}

/* ----------------------------------------------------------------- wheel */
async function waterwheel(){
  const sheet=await atlas(1024,[['wood',0,0,512,1024,{saturation:.62,brightness:.66}],['iron',512,0,512,512,{saturation:.35,gain:[.62,.54,.50],lift:[8,3,0]}],['stone',512,512,512,512,{saturation:.4,brightness:.8}]]);
  const g=new Rig('waterwheel',sheet,23),r=rng(12),H=1.03;
  g.bone('core',null,[0,H,0]).bone('wheel','core',[0,H,0]);
  g.glow('cold',[.22,.52,.56]);
  const at=(a,rad,x)=>[x,H+Math.cos(a)*rad,Math.sin(a)*rad],old=[.80,.80,.74],wet=[.46,.50,.44],cut=[1.45,1.28,1.05],rust=[.70,.63,.58];
  const N=10;
  // Two rims of cut felloes. One has lost a piece, so it never rolls true.
  for(const x of [.235,-.235])for(let i=0;i<N;i++){
    const gone=x>0&&i===3,a=i/N*TAU+(x>0?0:TAU/N/2),e=gone?a+TAU/N*.42:a+TAU/N-.018,rad=.90+r.in(-.012,.012);
    g.stick('wheel','wood',Array.from({length:4},(_,k)=>at(lerp(a+.018,e,k/3),rad,x+r.in(-.004,.004))),[.082,.050],{up:[1,0,0],tint:i%3?old:wet.map(v=>v*1.3),ends:cut,roll:0,wear:.14,taper:gone?t=>1-.55*t:null});
    if(!gone)g.stick('wheel','iron',[at(e-.07,rad,x+Math.sign(x)*.054),at(e+.10,rad,x+Math.sign(x)*.054)],[.050,.008],{up:[1,0,0],tint:rust,roll:0});
  }
  // Spokes in pairs, thick at the hub.
  for(const x of [.215,-.215])for(let i=0;i<8;i++){
    const a=i/8*TAU+.12+(x>0?0:.02),snapped=x<0&&i===5;
    g.stick('wheel','wood',[at(a,.13,x*.92),at(a+.01,.5,x),at(a,snapped?.60:.88,x)],[.050,.036],{up:[1,0,0],tint:i%2?old:wet.map(v=>v*1.5),ends:cut,taper:t=>1.12-.3*t-(snapped&&t>.8?.45:0),roll:Math.PI/2});
  }
  // Paddles stand past the rim; that is what bites the ground.
  for(let i=0;i<10;i++){
    const a=i/10*TAU+.31,out=[1.035,1.03,1.04,.98,1.035,1.03,1.04,1.025,1.035,1.03][i],w=i===6?[.31,-.02]:[.325,-.325],lean=.10;
    const mid=[(at(a-lean,.74,0)[1]+at(a,out,0)[1])/2,(at(a-lean,.74,0)[2]+at(a,out,0)[2])/2],d=[at(a,out,0)[1]-at(a-lean,.74,0)[1],at(a,out,0)[2]-at(a-lean,.74,0)[2]],l=Math.hypot(...d);
    g.stick('wheel','wood',[[w[1],mid[0],mid[1]],[w[0],mid[0],mid[1]]],[.021,l/2],{up:[0,d[0]/l,d[1]/l],tint:wet.map(v=>v*(1.15+.3*r())),ends:cut.map(v=>v*.8),wear:.16});
    // Weed plastered flat over some of the boards and round the rim behind them.
    if(i%3===0)for(let k=0;k<3;k++){const x=[-.20,.03,.24][k]+r.in(-.05,.05),n=r.in(.05,.13);
      g.stick('wheel','wood',[at(a-lean*.5-.012,out-.12,x),at(a-.022,out-.005,x+.01),at(a-n*.9,.965,x+.02),at(a-n*2.4,.955,x+.03)],[.050,.010],{up:[1,0,0],tint:[.24,.33,.17],wear:.3,taper:t=>1.1-.8*t});}
  }
  // The hub is what holds it: a pale cut trunk bound in cord, split at both ends.
  g.turn('wheel','wood',[[-.40,.155],[-.385,.185],[-.13,.205],[.13,.205],[.385,.185],[.40,.155]],10,{at:[0,H,0],axis:'x',tint:[1.34,1.16,.94],capped:[true,true]});
  for(const x of [-.33,.33])g.turn('wheel','iron',[[x-.035,.196],[x-.035,.214],[x+.035,.214],[x+.035,.196]],10,{at:[0,H,0],axis:'x',tint:rust,capped:[false,false]});
  for(const s of [1,-1]){
    g.turn('wheel','iron',[[.38,.062],[.52,.056],[.535,.040]].map(([y,q])=>[y*s,q]).sort((a,b)=>a[0]-b[0]),8,{at:[0,H,0],axis:'x',tint:rust.map(v=>v*1.15)});
    for(const [a,l,w] of [[.5,.150,.016],[2.9,.135,.013],[4.6,.145,.015]]){
      const p=(rad,o)=>[s*.4035,H+Math.cos(a)*rad-Math.sin(a)*o,Math.sin(a)*rad+Math.cos(a)*o];
      g.shine('wheel','cold',[p(.066,w),p(.11,w*.9),p(l,.002),p(l,-.002),p(.10,-w*.6),p(.066,-w*.7)],[s,0,0]);
    }
  }
  const coil=(x0,x1,turns,rad,ph)=>Array.from({length:turns*9+1},(_,i)=>{const t=i/(turns*9);return at(t*turns*TAU+ph,rad+.008*Math.sin(i*2.1),lerp(x0,x1,t));});
  g.cord('wheel',coil(-.25,-.03,3,.222,0),.021);g.cord('wheel',coil(.02,.26,3,.220,1.4),.019);
  for(const [a,x,out] of [[.12+TAU/8*1,.215,.86],[.12+TAU/8*4,-.215,.80],[.14+TAU/8*6,-.215,.90]])
    g.cord('wheel',curve([at(a+.5,.225,x*.6),at(a+.16,.30,x),at(a-.10,.40,x*1.18),at(a+.09,.52,x*1.22),at(a-.05,.66,x*1.2),at(a+.04,out,x*1.24),at(a-.10,out+.05,x*1.1)],.06),.017,{taper:t=>1-.45*t});
  g.finish({ao:{ground:false},grime:(p,n)=>{const rad=Math.hypot(p[1]-H,p[2]),w=smooth(rad,.45,.95);return [1-.34*w,1-.26*w,1-.32*w];}});
  const pose=(clip,t)=>{
    // Tilts about the ground under it: hub offset follows the lean.
    const lean=(roll,pitch=0,x=0,y=0,z=0)=>({at:[x-H*Math.sin(roll),y+H*(Math.cos(roll)-1),z+pitch*H],turn:[pitch,0,roll]});
    if(clip==='Idle'){const jerk=bump((t-.62)/.14);return {core:lean(.030*wave(t)+.02*jerk,.050*wave(t,1,.25)-.03*jerk)};}
    if(clip==='Walk')return {core:lean(.045*wave(t),0,0,.012*Math.abs(wave(t)))};
    if(clip==='Prepare'){const q=ease(t/.8);return {core:lean(.075*q+.008*q*wave(t,6),-.24*q)};}
    if(clip==='Attack'){const q=ease(t/.5);return {core:lean(.075*(1-q),-.24*(1-q)+.20*q*(1-.4*ease((t-.5)/.5)))};}
    if(clip==='Recover')return {core:lean(.05*ring(t,1.6,2.8),.12*(1-ease(t))+.05*ring(t,1.6,3))};
    if(clip==='Hurt'){const k=bump(t);return {core:lean(-.13*k,-.10*k,0,.01*k)};}
    // It loses its balance like any wheel: a wobble, then flat on its side.
    const sway=.10*Math.sin(clamp(t/.34)*TAU)*(1-ease((t-.2)/.2)),fall=clamp((t-.30)/.40)**2.2,knock=t>.70?ring((t-.70)/.30,1.5,4.5):0;
    const roll=sway-fall*(Math.PI/2-.045)+.075*Math.max(0,knock);
    const c=lean(roll);c.at[1]=H*Math.cos(roll)+.53*Math.abs(Math.sin(roll))-H;return {core:c};
  };
  return {rig:g,pose,options:{roughness:.66,keys:{Death:37}},manifest:{creatureFamily:'frame',strideM:1.1,rolling:{bones:['wheel'],radius:1.03}},
    envelope:[.04,2.06,.34,.62],center:1.03,downed:[[.40,-.55,.30,.28],[.40,.55,.30,.28],[1.0,0,.30,.30],[1.55,-.5,.30,.28],[1.55,.5,.30,.28]]};
}

/* --------------------------------------------------------------- lantern */
async function stoneLantern(){
  const sheet=await atlas(1024,[['stone',0,0,1024,768,{saturation:.32,brightness:1.18,size:[1.9,1.4]}],['wood',0,768,512,256,{saturation:.6,brightness:.7,size:[1.1,.6]}],['iron',512,768,512,256]]);
  const g=new Rig('stoneLantern',sheet,77);
  g.bone('core',null,[0,.20,0]).bone('shaft','core',[0,.30,0]).bone('crown','shaft',[.02,.74,.01]).bone('lid','crown',[.03,1.17,-.12]);
  g.glow('ember',[1.25,.42,.09]).glow('warm',[.34,.115,.030]);
  const stone=[1.02,1.0,.95],worn=[.90,.90,.86];
  const oct=(a,b)=>r=>r;
  // Foot: a square slab with one corner gone, then a low lotus.
  g.turn('core','stone',[[0,.475],[.115,.470],[.135,.440]],4,{phase:.5,tint:worn,shape:([x,y,z],j,i)=>i===1?[x*.80,y*.86,z*.93]:[x,y,z]});
  g.turn('core','stone',[[.13,.285],[.165,.330],[.205,.320],[.262,.205],[.285,.180]],16,{faceted:true,tint:stone,shape:([x,y,z],j,i)=>{const k=j===1||j===2?(i%2?.95:1.02):1;return [x*k,y,z*k];}});
  // Shaft, snapped across: the upper half sits a hand off its line.
  const cutY=(x,z)=>.52+.17*x+.10*z;
  g.turn('shaft','stone',[[.27,.150],[.36,.138],[.52,.128]],8,{tint:stone,shape:([x,y,z],j)=>j===2?[x,cutY(x,z),z]:[x,y,z],shade:j=>j===2?.72:1});
  g.turn('crown','stone',[[.52,.128],[.66,.130],[.735,.146]],8,{tint:stone,shape:([x,y,z],j)=>[x+(j===0?.062:.050),(j===0?cutY(x,z)+.022:y),z+(j===0?.020:.012)],shade:j=>j===0?.72:1});
  // Upper lotus and platform.
  g.turn('crown','stone',[[.725,.165],[.765,.210],[.815,.300],[.850,.312]],16,{at:[.030,0,.008],tint:stone,shape:([x,y,z],j,i)=>{const k=j===1||j===2?(i%2?.92:1.04):1;return [x*k,y,z*k];}});
  g.turn('crown','stone',[[.845,.318],[.892,.322],[.900,.300]],8,{at:[.030,0,.008],tint:worn});
  // Fire chamber: eight posts, four of them wide, a dark inside.
  const C=[.030,0,.008],R=.225;
  for(let i=0;i<8;i++){
    const a=(i+.5)/8*TAU,b=(i-.5)/8*TAU,open=i%2===0,mid=i/8*TAU,half=R*Math.sin(TAU/16),n=[Math.sin(mid),0,Math.cos(mid)],e=[Math.cos(mid),0,-Math.sin(mid)],d=R*Math.cos(TAU/16);
    const p=(u,y,o=0)=>add(add([C[0],y,C[2]],n,d-o),e,u*half);
    if(open){
      for(const u of [-.80,.80])g.stick('crown','stone',[p(u,.895),p(u,1.155)],[.022,.030],{up:n,tint:stone.map(v=>v*.92)});
      g.stick('crown','stone',[p(-1,.915),p(1,.915)],[.030,.026],{up:n,tint:stone,roll:Math.PI/2});g.stick('crown','stone',[p(-1,1.140),p(1,1.140)],[.030,.024],{up:n,tint:stone,roll:Math.PI/2});
    }else g.stick('crown','stone',[p(0,.895),p(0,1.155)],[half*1.02,.030],{up:n,tint:stone});
  }
  g.turn('crown','stone',[[.897,.168],[1.152,.168]],8,{at:C,phase:.5,tint:[.10,.085,.075],capped:[true,true]});
  // The ember lies deep; its light stays on the back wall and the sill.
  for(let i=0;i<4;i++){
    const mid=i/4*TAU,n=[Math.sin(mid),0,Math.cos(mid)],e=[Math.cos(mid),0,-Math.sin(mid)],q=(u,y,o)=>add(add([C[0],y,C[2]],n,o),e,u);
    g.shine('crown','warm',[q(-.060,.945,.1575),q(.060,.945,.1575),q(.052,1.075,.1570),q(.018,1.112,.1568),q(-.030,1.105,.1568),q(-.056,1.05,.1570)],n);
    g.shine('crown','ember',[q(-.034,.945,.1600),q(.036,.945,.1600),q(.026,.985,.1598),q(.008,1.030,.1596),q(-.012,.998,.1598),q(-.030,.978,.1598)],n);
  }
  // Roof: heavy eaves lifted at the corners, one bitten off.
  const roof=([x,y,z],j,i)=>{const k=j===1||j===2?1:0,up=k*(i%2?.0:.018),bite=i===3&&k?.80:1;return [x*bite,y+up-(bite<1?.012:0),z*bite];};
  g.turn('lid','stone',[[1.150,.235],[1.172,.415],[1.212,.425],[1.275,.285],[1.345,.155],[1.368,.120]],8,{at:C,phase:.5,tint:stone.map(v=>v*1.02),shape:roof});
  g.turn('lid','stone',[[1.362,.085],[1.392,.118],[1.412,.100],[1.425,.058]],8,{at:C,tint:stone});
  g.turn('lid','stone',[[1.420,.040],[1.450,.076],[1.492,.070],[1.545,.020],[1.556,.004]],10,{at:[C[0]+.004,0,C[2]],faceted:false,tint:worn});
  // Black cord through the break and up into the fire.
  const lap=(y,rad,a,cx=.02)=>[cx+Math.sin(a)*rad,y,Math.cos(a)*rad];
  g.cord('crown',curve(Array.from({length:25},(_,i)=>lap(.455+i*.0068+.018*Math.sin(i*1.9),.158+.012*(i%3),i*.92,.012+i*.0012)),.09),.0175);
  g.cord('crown',curve([lap(.60,.165,2.0,.04),[.20,.70,.10],[.33,.80,.12],[.36,.90,.10],[.27,.955,.055],[.20,.96,.02]],.05),.015);
  g.cord('shaft',curve([lap(.47,.165,-.6),[-.19,.40,.16],[-.22,.31,.22],[-.27,.245,.27],[-.33,.150,.31],[-.40,.10,.40]],.05),.016,{taper:t=>1-.5*t});
  g.cord('shaft',curve([lap(.46,.165,3.4),[-.08,.38,-.20],[-.05,.29,-.28],[.03,.215,-.33],[.05,.145,-.38]],.05),.013,{taper:t=>1-.5*t});
  g.finish({ao:{reach:.45},grime:(p,n)=>{
    const m=smooth(fbm(p[0]*4+3,p[1]*4,p[2]*4+9),.50,.66)*smooth(n[1],-.1,.7),wetFoot=smooth(p[1],.30,.02),soot=p[1]>.90&&p[1]<1.21?smooth(p[1],.98,1.20)*.55:0;
    const k=1-.28*wetFoot-soot;return [k*(1-.40*m),k*(1-.24*m),k*(1-.52*m)];}});
  const pose=(clip,t)=>{
    const b={core:{at:[0,0,0],turn:[0,0,0]},shaft:{turn:[0,0,0]},crown:{turn:[0,0,0],at:[0,0,0]},lid:{turn:[0,0,0],at:[0,0,0]}};
    const bend=(x,z=0,y=0)=>{b.shaft.turn=[x*.35,0,z*.35];b.crown.turn=[x*.65,y,z*.65];};
    if(clip==='Idle'){
      // Stone does not breathe. The upper half settles, grates, settles back.
      const grate=smooth(t,.30,.40)-smooth(t,.78,.86);bend(-.012*wave(t),.018*grate,.075*grate+.004*wave(t,14)*bump((t-.34)/.1));b.lid.turn=[0,.05*grate,0];
    }else if(clip==='Walk'){
      // A hop. The foot stays put while it stands: .55 m of ground passes under each jump.
      const S=.55,stand=.46;
      if(t<stand){const q=t/stand;b.core.at=[0,0,S*(stand/2-t)];bend(.20*Math.sin(q*Math.PI)**2*(q<.5?-.55:1)+.10*(q-.5),.02*wave(q));b.crown.at=[0,-.012*bump(q/.4),0];b.lid.turn=[.05*bump(q/.35),0,0];}
      else{const q=(t-stand)/(1-stand);b.core.at=[0,.155*Math.sin(Math.PI*q),S*(stand/2-t)+S*ease(q)];b.core.turn=[.10*Math.sin(q*TAU),0,0];bend(.05-.10*q,0);b.lid.at=[0,.020*bump(q),0];}
    }else if(clip==='Prepare'){
      const q=ease(t/.75);bend(-.30*q,.03*q);b.core.turn=[-.05*q,0,0];b.lid.at=[0,.055*q,-.02*q];b.lid.turn=[-.42*q,0,.02*q*wave(t,5)];
    }else if(clip==='Attack'){
      const q=ease(t/.42),k=1-q,on=q*(1-.35*ease((t-.55)/.45));bend(-.30*k+.27*on,.03*k);b.core.turn=[-.05*k+.05*on,0,0];b.lid.at=[0,.055*k+.03*bump(t/.6),-.02*k];b.lid.turn=[-.42*k-.35*bump((t-.05)/.5),0,0];
    }else if(clip==='Recover'){
      const k=1-ease(t/.7);bend(.175*k+.03*ring(t,2,4),0);b.core.turn=[.03*k,0,0];b.lid.turn=[-.08*bump(t/.3),0,.03*ring(t,2.6,5)];
    }else if(clip==='Hurt'){
      const k=bump(t);bend(-.12*k,-.12*k,.14*k);b.core.turn=[-.04*k,0,-.02*k];b.lid.at=[0,.02*k,0];
    }else{
      // The cord lets go: the upper half slides off the break, falls, and the roof rolls clear.
      const slide=ease((t-.06)/.26),fall=clamp((t-.24)/.30)**2,hit=t>.54?ring((t-.54)/.46,1.4,5):0,roofFall=clamp((t-.20)/.36)**2;
      b.shaft.turn=[0,0,.03*slide];
      b.crown.at=[.09*slide+.40*fall,-.02*slide-.378*fall+.03*Math.max(0,hit),.02*fall];b.crown.turn=[.12*fall,.25*fall,-.16*slide-1.36*fall+.05*hit];
      b.lid.at=[-.070*roofFall,.02*bump(t/.3)+.07*roofFall,-.06*roofFall];b.lid.turn=[.25*roofFall,.55*roofFall,.36*roofFall-.06*hit];
    }
    return b;
  };
  return {rig:g,pose,options:{roughness:.93,keys:{Walk:25,Death:31}},manifest:{creatureFamily:'frame',strideM:.55},
    envelope:[.04,1.50,.30],center:.98,downed:[[0,0,.20,.20],[.32,0,.24,.20],[.66,.02,.26,.24],[.98,.03,.28,.26]]};
}

const BUILD={minecart,waterwheel,stoneLantern,haul_cart:()=>minecart({household:true})};
const args=process.argv.slice(2),out=args.includes('--out')?args[args.indexOf('--out')+1]:null;
const kinds=args.filter((a,i)=>BUILD[a]&&args[i-1]!=='--out');
for(const kind of kinds.length?kinds:Object.keys(BUILD)){
  const {rig,pose,options,manifest,envelope,center,downed}=await BUILD[kind]();
  const asset=`topview/assets/characters3d/${kind}.glb`,file=out?`${out}/${kind}.glb`:fileURLToPath(new URL(asset,root));
  const made=rig.write(file,CLIPS,pose,options);
  console.log(kind,made.triangles,'tris',made.bytes,'bytes');
  if(out)continue;
  // One short read-modify-write: the manifest is shared.
  const path=new URL('topview/assets/characters3d/manifest.json',root),all=JSON.parse(readFileSync(path,'utf8'));
  all[kind]={geometry:{version:1,profile:kind==='haul_cart'?'minecart':kind,root:[0,0,0],envelope,effectCenter:center,downAxis:[1,0,0],
    source:'authored with the model, metres, foot-relative',sockets:{source:'HPX aim origin'},legacyAttackProxy:true,asset,downed:{parts:downed}},
    source:'tools/character-pipeline/act2_rigid.mjs',glb:asset,glbSha256:made.sha256,triangles:made.triangles,clips:CLIPS,...manifest};
  writeFileSync(path,JSON.stringify(all,null,2)+'\n');
  const run=spawnSync('node',[fileURLToPath(new URL('topview/tools/sample-actor-geometry.mjs',root)),'--model',kind],{encoding:'utf8'});
  if(run.status)throw Error(run.stderr);
}
