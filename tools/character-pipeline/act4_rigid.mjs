// The act 4 shore's own things: fiddler crab, sea lamp, and the hull that carries its nets like arms.
//   node tools/character-pipeline/act4_rigid.mjs [kind ...] [--out <dir>]
// With no --out the GLBs and their manifest rows are the shipped ones.
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Rig,TAU,atlas,clamp,curve,fbm,lerp,rng,smooth} from './rigid-rig.mjs';

const root=new URL('../../',import.meta.url);
const CLIPS={Idle:2.4,Walk:.8,Prepare:.6,Attack:.36,Recover:.72,Hurt:.47,Death:1.2};
const wave=(t,k=1,p=0)=>Math.sin((t*k+p)*TAU),bump=t=>Math.sin(Math.PI*clamp(t))**2,ease=t=>smooth(t,0,1);
const ring=(t,k,d=4)=>Math.sin(t*k*TAU)*Math.exp(-d*t);

/* ------------------------------------------------------------------ crab */
async function mudCrab(){
  const sheet=await atlas(1024,[['shell',0,0,1024,768,{file:'stone',saturation:.5,brightness:1.1,size:[1.2,.9]}],['stone',0,768,512,256,{saturation:.4,brightness:.8}]].map(([n,...r])=>[n==='shell'?'stone':'wood',...r]));
  const g=new Rig('mudCrab',sheet,31),H=.46;
  g.bone('core',null,[0,H,0]).bone('claw','core',[-.46,.50,.34]).bone('pincer','claw',[-.50,.86,.84]).bone('small','core',[.42,.44,.36]).bone('eyes','core',[0,.66,.36]);
  const legs=[];for(const s of [1,-1])for(let i=0;i<4;i++){const n='leg'+(s>0?'L':'R')+i,z=.24-.17*i;legs.push([n,s,i,z]);g.bone(n,'core',[s*.44,.42,z]);}
  g.glow('cold',[.24,.60,.62]);
  const mud=[.34,.40,.42],shell=[.40,.52,.58],pale=[1.30,1.08,.84],rust=[1.34,.66,.38],dark=[.24,.27,.29];
  // A trapezoid shell: broad shoulders, narrow behind, a dome crusted with barnacles.
  const wide=([x,y,z])=>{const f=clamp((z+.42)/.84);return [x*(1.02+.34*f),y+.05*f,z*.80];};
  g.turn('core','stone',[[.30,.26],[.37,.44],[.47,.52],[.56,.49],[.66,.36],[.71,.16]],14,{tint:shell,shape:wide,shade:j=>j<2?.6:1});
  for(const [x,y,z,s] of [[-.30,.67,-.08,.10],[-.18,.72,.10,.07],[.26,.69,-.12,.12],[.12,.725,.02,.06],[.40,.62,.12,.08],[-.06,.70,-.22,.08],[-.46,.60,.06,.08]])g.lump('core','stone',[x,y,z],[s,s*.7,s],{tint:[.95,.92,.84]});
  // Black cord grown under the rim; one cold seam where the shell has been prised open.
  g.cord('core',curve(Array.from({length:19},(_,i)=>{const a=i/18*TAU;return wide([Math.sin(a)*.525,.49+.03*Math.sin(i*2.3),Math.cos(a)*.525]);}),.06),.020);
  g.shine('core','cold',[[-.24,.648,.30],[-.05,.694,.27],[.17,.668,.31],[.10,.655,.33],[-.06,.668,.31],[-.18,.638,.325]],[0,.75,.65]);
  for(const s of [1,-1]){g.stick('eyes','stone',[[s*.11,.60,.36],[s*.13,.76,.42],[s*.12,.88,.43]],[.024,.024],{tint:mud,taper:t=>1-.2*t});g.lump('eyes','stone',[s*.12,.91,.44],[.055,.075,.055],{tint:[.10,.11,.12],rough:.1});}
  // Jointed legs: up to a knee, then a spike into the mud.
  for(const [n,s,i,z] of legs){
    const out=[.42,.52,.50,.40][i],zz=z+[.16,.05,-.10,-.24][i];
    g.stick(n,'stone',[[s*.44,.42,z],[s*(.50+out*.5),.70-.03*i,lerp(z,zz,.5)]],[.062,.046],{tint:shell.map(v=>v*.9),taper:t=>1-.18*t});
    g.stick(n,'stone',[[s*(.50+out*.5),.71-.03*i,lerp(z,zz,.5)],[s*(.58+out*.9),.30,lerp(z,zz,.9)],[s*(.60+out),.0,zz]],[.046,.034],{tint:mud,taper:t=>1-.78*t});
    g.lump(n,'stone',[s*(.50+out*.5),.71-.03*i,lerp(z,zz,.5)],[.066,.062,.062],{tint:shell});
  }
  // The great claw, carried across the front like a door. Pale and orange: seen from far off.
  g.stick('claw','stone',[[-.42,.48,.34],[-.66,.62,.50],[-.62,.74,.72]],[.10,.09],{tint:rust.map(v=>v*.8)});
  g.lump('claw','stone',[-.42,.68,.80],[.36,.27,.18],{tint:rust,rough:.18});
  g.stick('claw','stone',[[-.22,.60,.84],[.14,.52,.88],[.46,.60,.84],[.56,.72,.82]],[.115,.085],{tint:pale,taper:t=>1.1-.86*t});
  g.stick('pincer','stone',[[-.38,.86,.84],[-.04,.99,.90],[.34,.94,.88],[.54,.78,.84]],[.105,.080],{tint:pale,taper:t=>1.1-.84*t});
  for(let k=0;k<5;k++)g.lump('claw','stone',[-.05+k*.12,.62-.005*k,.87],[.030,.040,.030],{tint:[1.4,1.25,1.05]});
  g.stick('small','stone',[[.40,.44,.36],[.56,.40,.56],[.42,.34,.66]],[.055,.050],{tint:rust.map(v=>v*.6)});g.stick('small','stone',[[.44,.34,.65],[.28,.30,.76]],[.050,.040],{tint:pale.map(v=>v*.8),taper:t=>1-.7*t});
  // A torn piece of net dragged behind.
  for(let k=0;k<3;k++)g.cord('core',curve([[-.2+k*.2,.56,-.32],[-.24+k*.24,.34,-.52],[-.18+k*.2,.04,-.74],[-.3+k*.3,.02,-1.02]],.07),.011,{tint:[.50,.44,.34],taper:t=>1-.4*t});
  for(let k=0;k<3;k++)g.cord('core',curve([[-.26,.34-.13*k,-.52-.14*k],[0,.31-.13*k,-.56-.14*k],[.27,.34-.13*k,-.52-.14*k]],.05),.009,{tint:[.50,.44,.34]});
  g.finish({grime:(p,n)=>{const low=smooth(p[1],.46,.06),wet=smooth(fbm(p[0]*5,p[1]*5,p[2]*5+4),.5,.7)*.3;return [1-.5*low-wet,1-.46*low-wet*.9,1-.42*low-wet*.8];}});
  const pose=(clip,t)=>{
    const b={core:{at:[0,0,0],turn:[0,0,0]},claw:{turn:[0,0,0]},pincer:{turn:[0,0,0]},small:{turn:[0,0,0]},eyes:{turn:[0,0,0]}};
    const step=(n,s,i,k,up,swing)=>{const p=wave(t,k,(i%2?.5:0)+(s>0?.25:0));b[n]={turn:[0,swing*p,s*up*Math.max(0,wave(t,k,(i%2?.5:0)+(s>0?.5:.25)))]};};
    for(const [n] of legs)b[n]={turn:[0,0,0]};
    if(clip==='Idle'){const flick=bump((t-.6)/.18);b.core.at=[0,-.02+.012*wave(t),0];b.claw.turn=[-.05*wave(t)-.30*flick,.03*wave(t,2),0];b.pincer.turn=[0,0,.16*Math.max(0,wave(t,2))];b.eyes.turn=[.10*wave(t,1,.3),0,.08*wave(t,2)];b.small.turn=[-.3*Math.max(0,wave(t,3)),0,0];}
    else if(clip==='Walk'){for(const [n,s,i] of legs)step(n,s,i,2,.34,.22);b.core.at=[0,.018*Math.abs(wave(t,2)),0];b.core.turn=[0,0,.03*wave(t,2)];b.claw.turn=[-.10+.04*wave(t,2),0,0];}
    else if(clip==='Prepare'){const q=ease(t/.75);b.core.at=[0,.05*q,-.14*q];b.core.turn=[-.20*q,0,.012*wave(t,7)*q];b.claw.turn=[-.80*q,.30*q,0];b.pincer.turn=[-.05*q,0,.42*q];b.eyes.turn=[.2*q,0,0];for(const [n,s] of legs)b[n].turn=[0,0,-s*.10*q];}
    else if(clip==='Attack'){const q=ease(t/.42),k=1-q;b.core.at=[0,.05*k,-.14*k+.26*q*(1-.4*ease((t-.5)/.5))];b.core.turn=[-.20*k+.10*bump(t/.8),0,0];b.claw.turn=[-.80*k+.28*q,.30*k-.40*q,0];b.pincer.turn=[-.05*k,0,.42*k];for(const [n,s] of legs)b[n].turn=[0,.18*q*s,-s*.10*k];}
    else if(clip==='Recover'){const k=1-ease(t);b.core.at=[0,-.05*bump(t/.8),.156*k];b.core.turn=[.06*ring(t,1.6,3),0,0];b.claw.turn=[.28*k+.10*bump(t/.7),-.40*k,0];}
    else if(clip==='Hurt'){const k=bump(t);b.core.at=[0,-.05*k,-.10*k];b.core.turn=[-.10*k,.08*k,-.10*k];b.claw.turn=[-.25*k,0,0];b.eyes.turn=[.7*k,0,0];}
    else{ // Legs fold inward and the shell settles into the mud, the great claw last.
      const q=ease(t/.5),fall=clamp((t-.10)/.32)**2;b.core.at=[0,-.27*fall,0];b.core.turn=[.05*q,0,.16*q];for(const [n,s,i] of legs)b[n].turn=[0,.1*(i-1.5)*q,s*.55*q];b.claw.turn=[.36*ease((t-.35)/.4),-.25*q,0];b.claw.at=[0,-.02*q,0];b.pincer.turn=[0,0,.24*q];b.eyes.turn=[.9*q,0,0];}
    return b;
  };
  return {rig:g,pose,options:{roughness:.62},manifest:{creatureFamily:'frame',strideM:.8},envelope:[.04,.98,.46,.50],center:.55,downed:[[0,-.2,.40,.26],[0,.35,.44,.26]]};
}

/* -------------------------------------------------------------- sea lamp */
async function seaLamp(){
  const sheet=await atlas(1024,[['stone',0,0,1024,768,{saturation:.08,brightness:1.8,size:[14,10]}],['wood',0,768,512,256,{saturation:.5,brightness:.6}]]);
  const g=new Rig('seaLamp',sheet,19),H=1.30;
  g.bone('core',null,[0,H,0]).bone('bell','core',[0,H,0]);
  const arms=[];for(let i=0;i<7;i++){const a=i/7*TAU+.2,n='arm'+i;arms.push([n,a,i]);g.bone(n,'core',[Math.sin(a)*.24,H-.04,Math.cos(a)*.24]);}
  g.glow('pale',[.34,.92,.88]).glow('deep',[.07,.26,.30]);
  const skin=[.46,.80,.82],rim=[.78,.98,.96];
  // The bell, thin and folded, like a paper lamp that has been under water.
  const fold=([x,y,z],j,i)=>{const k=j<3?(i%2?.90:1.05):1;return [x*k,y,z*k];};
  g.turn('bell','stone',[[H-.10,.30],[H-.05,.40],[H+.06,.435],[H+.20,.37],[H+.31,.23],[H+.36,.05]],20,{faceted:false,tint:skin,shape:fold,capped:[false,true]});
  g.turn('bell','stone',[[H-.09,.29],[H+.10,.36],[H+.26,.20]],14,{faceted:false,tint:[.10,.20,.22],capped:[true,true]});
  for(let i=0;i<10;i++){const a=i/10*TAU,p=(y,r,o)=>[Math.sin(a+o)*r,y,Math.cos(a+o)*r],n=[Math.sin(a),.25,Math.cos(a)];
    g.shine('bell',i%2?'deep':'pale',[p(H-.03,.444,-.035),p(H-.03,.444,.035),p(H+.08,.452,.030),p(H+.21,.386,.012),p(H+.21,.386,-.012),p(H+.08,.452,-.030)],n);}
  // The light it swallowed: small, hanging under the bell.
  g.turn('core','stone',[[H-.30,.04],[H-.24,.13],[H-.13,.15],[H-.05,.08]],10,{faceted:false,tint:[.7,1.05,1.0]});
  for(let i=0;i<5;i++){const a=i/5*TAU;g.shine('core','pale',[[Math.sin(a-.5)*.150,H-.16,Math.cos(a-.5)*.150],[Math.sin(a+.5)*.150,H-.16,Math.cos(a+.5)*.150],[Math.sin(a+.3)*.120,H-.245,Math.cos(a+.3)*.120],[Math.sin(a-.3)*.120,H-.245,Math.cos(a-.3)*.120]],[Math.sin(a),-.2,Math.cos(a)]);}
  for(const [n,a,i] of arms){const l=.62+.16*(i%3),x=Math.sin(a),z=Math.cos(a),path=curve([[x*.24,H-.04,z*.24],[x*.30,H-.04-l*.3,z*.30],[x*.22+z*.05,H-.04-l*.65,z*.22-x*.05],[x*.28,H-.04-l,z*.28]],.06);
    g.stick(n,'stone',path,[.026,.026],{tint:i%2?rim:skin,taper:t=>1.15-.85*t});if(i%2)g.cord(n,path.map(([px,y,pz],k)=>[px+.03*Math.sin(k),y+.05,pz+.03*Math.cos(k*1.3)]),.013,{tint:[.9,1.5,1.5],taper:t=>1-.7*t});}
  g.finish({ao:{ground:false}});
  const pose=(clip,t)=>{
    const b={core:{at:[0,0,0],turn:[0,0,0]},bell:{at:[0,0,0],turn:[0,0,0]}};
    const sway=(k,amp,lift=0)=>{for(const [n,a,i] of arms){const w=amp*wave(t,k,i/7*2);b[n]={turn:[lift*Math.cos(a)*-1+w*Math.cos(a),0,lift*Math.sin(a)+w*Math.sin(a)]};}};
    if(clip==='Idle'){b.core.at=[0,.06*wave(t),0];b.bell.at=[0,.025*wave(t,2,.2),0];sway(1,.14,.10);}
    else if(clip==='Walk'){const p=bump(t);b.core.at=[0,.08*p,0];b.core.turn=[.16,0,.05*wave(t)];b.bell.at=[0,.04*p,0];sway(1,.12,-.10+.35*p);}
    else if(clip==='Prepare'){const q=ease(t/.8);b.core.at=[0,.20*q,0];b.bell.at=[0,-.05*q,0];sway(2,.04*q,.75*q);}
    else if(clip==='Attack'){const q=ease(t/.4);b.core.at=[0,.20*(1-q)-.14*q*(1-ease((t-.5)/.5)*.5),0];b.bell.at=[0,-.05+.13*bump(t/.7),0];sway(2,0,.75*(1-q)-.18*q);}
    else if(clip==='Recover'){const k=1-ease(t);b.core.at=[0,-.07*k,0];b.bell.at=[0,-.05*k,0];sway(1,.12*(1-k),-.18*k+.10*(1-k));}
    else if(clip==='Hurt'){const k=bump(t);b.core.at=[0,-.05*k,-.12*k];b.core.turn=[-.35*k,0,.2*k];b.bell.at=[0,-.06*k,0];sway(3,.2*k,.4*k);}
    else{const f=clamp((t-.12)/.5)**2;b.core.at=[0,-1.16*f,0];b.core.turn=[.15*f,.3*f,.12*f];b.bell.at=[0,-.12*f,0];sway(1,.05,1.35*f);}
    return b;
  };
  return {rig:g,pose,options:{roughness:.34},manifest:{creatureFamily:'frame',strideM:.8},envelope:[.55,1.70,.40],center:1.24,downed:[[0,0,.30,.22]]};
}

/* -------------------------------------------------------------- net hull */
async function netGhost(){
  const sheet=await atlas(1024,[['wood',0,0,640,1024,{saturation:.44,brightness:.70}],['iron',640,0,384,512,{saturation:.35,gain:[.62,.54,.50],lift:[8,3,0]}],['stone',640,512,384,512,{saturation:.4,brightness:.9}]]);
  const g=new Rig('netGhost',sheet,53),r=rng(8);
  g.bone('core',null,[0,.40,-.30]).bone('bow','core',[0,1.10,-.10]).bone('armL','bow',[.92,2.35,.10]).bone('armR','bow',[-.92,2.25,.10])
    .bone('netL','armL',[1.72,2.62,.72]).bone('netR','armR',[-1.70,2.40,.82]);
  g.glow('cold',[.20,.62,.66]);
  const old=[.88,.86,.80],wet=[.46,.52,.50],pale=[1.30,1.18,1.00],rust=[.80,.60,.48],weed=[.26,.38,.22],net=[.60,.52,.38];
  // A keel broken amidships and stood on end: the stem curves up and leans over whoever is before it.
  const stem=t=>[0,.10+3.55*t,-.55+.30*Math.sin(t*1.9)+1.05*t*t];
  const side=(t,k)=>{const [,y,z]=stem(t),w=(1-k)**.62*(1.08-.42*t)*(t<.12?.6+3.3*t:1);return [w,y-.25*(1-k)*t,z-1.05*(1-k)**1.25+.05];};
  g.stick('bow','wood',Array.from({length:13},(_,i)=>stem(i/12)),[.12,.15],{tint:pale.map(v=>v*.75),up:[1,0,0],ends:[1.4,1.2,1],taper:t=>1.15-.3*t});
  // Strakes: each side a fan of planks from the stem back, some sprung, some gone.
  for(const s of [1,-1])for(let k=0;k<9;k++){
    if(s>0&&(k===4)||s<0&&(k===6))continue;
    const t=.13+k*.097,sprung=(k*7+(s>0?1:4))%5===0,n=5,out=sprung?.16:0,cut=.02+.10*r();
    const path=Array.from({length:n},(_,i)=>{const q=lerp(.98,cut,i/(n-1)),[w,y,z]=side(t,q);return [s*(w+out*(i/(n-1))**2),y+(sprung?.06*i/(n-1):0),z];});
    g.stick('bow','wood',path,[.158,.030],{up:[s*.5,.25,1],tint:k%3===0?wet:old.map(v=>v*(.82+.3*r())),ends:pale,wear:.14});
  }
  // Ribs behind the planks, standing past the broken gunwale like fingers.
  for(const s of [1,-1])for(let i=0;i<5;i++){const t=.16+i*.17,q=.10+.06*(i%2),[w,y,z]=side(t,q),[w0,y0,z0]=side(t,.9);
    g.stick('bow','wood',[[s*w0,y0,z0-.10],[s*w*.72,lerp(y0,y,.5),lerp(z0,z,.55)-.10],[s*w*1.0,y,z-.08],[s*w*1.03,y+.12,z-.42-.06*i]],[.060,.050],{tint:wet.map(v=>v*1.2),ends:pale,taper:t=>1.1-.45*t});}
  // What is inside is only dark, and one line of cold water-light along the split.
  g.turn('bow','wood',[[.45,.30],[1.2,.62],[2.2,.66],[3.0,.34]],8,{tint:[.05,.06,.06],shape:([x,y,z])=>[x,y,z*.55-.62+.20*(y-1)*.9],capped:[true,true]});
  for(const [a,b,w] of [[.36,.56,.055],[.62,.74,.035]]){const p=(t,o)=>{const [w0,y,z]=side(t,.72);return [w0+.055+o*.2,y+o,z+.10];};g.shine('bow','cold',[p(a,0),p((a+b)/2,-w),p(b,0),p((a+b)/2,w)],[.75,0,.65]);
    const m=t=>{const [w0,y,z]=side(t,.66);return [-w0-.06,y,z+.10];};g.shine('bow','cold',[m(a+.12),[m(a+.16)[0],m(a+.16)[1]-w,m(a+.16)[2]],m(b+.06),[m(a+.16)[0],m(a+.16)[1]+w,m(a+.16)[2]]],[-.75,0,.65]);}
  // The foot: a heap of keel, ballast stones and rope it drags itself on.
  g.stick('core','wood',[[0,.20,-1.55],[.05,.16,-.6],[0,.22,.35]],[.17,.15],{tint:wet,ends:pale});
  for(const [x,y,z,s] of [[.45,.20,-.35,.42],[-.48,.22,-.20,.46],[.30,.18,.25,.34],[-.25,.16,.36,.32],[.62,.16,-.95,.38],[-.60,.18,-.92,.40],[.02,.24,-.85,.48]])g.lump('core','stone',[x,y,z],[s,s*.78,s],{tint:[.52,.58,.56]});
  for(let k=0;k<4;k++)g.stick('core','wood',[[-.85+k*.22,.10,-1.2+k*.5],[.10+k*.22,.30,-.9+k*.42],[.95,.08+.05*k,-.75+k*.35]],[.10,.03],{tint:old.map(v=>v*.8),ends:pale,wear:.2});
  // Arms: two broken yards lashed at the shoulders, a net slung from each like an open hand.
  const yard={armL:[[.55,2.20,-.10],[1.15,2.52,.32],[1.78,2.66,.80]],armR:[[-.55,2.12,-.10],[-1.12,2.36,.36],[-1.76,2.42,.92]]};
  for(const [n,path] of Object.entries(yard)){g.stick(n,'wood',path,[.085,.085],{tint:pale.map(v=>v*.7),ends:pale,taper:t=>1.12-.4*t});
    const s=n==='armL'?1:-1;for(let k=0;k<5;k++)g.cord(n,curve(Array.from({length:7},(_,i)=>{const a=i/6*TAU;return [path[0][0]+s*(.10+.06*k)+Math.cos(a)*.02,path[0][1]+.05*k+Math.sin(a)*.12,path[0][2]+.04*k+Math.cos(a)*.12];}),.05),.024,{tint:[.16,.15,.16]});}
  for(const [n,s,tip] of [['netL',1,[1.70,2.62,.74]],['netR',-1,[-1.68,2.40,.84]]]){
    const rows=8,cols=6,at=(u,v)=>{const x=(u-.5)*(1.05+.45*v)*(1-.25*v*v),drop=1.95*v+.15*Math.sin(u*Math.PI)*v;return [tip[0]-s*.25+s*x*.72,tip[1]-drop,tip[2]-.10-x*.55+.30*Math.sin(v*2.4)+.10*Math.sin(u*5+v*3)];};
    for(let i=0;i<=cols;i++)g.cord(n,Array.from({length:rows+1},(_,k)=>at(i/cols,k/rows)),.014,{tint:net});
    for(let k=1;k<=rows;k++){if(k===5&&s>0)continue;g.cord(n,Array.from({length:cols*2+1},(_,i)=>{const q=at(i/cols/2,k/rows);q[1]-=i%2?.045:0;return q;}),k===rows?.030:.012,{tint:k===rows?[.30,.26,.22]:net});}
    for(let i=0;i<=cols;i+=1)g.lump(n,'stone',at(i/cols,1.02),[.085,.10,.085],{tint:[.80,.76,.68]});
    for(let k=0;k<4;k++){const q=at(.15+.22*k,.25+.17*k);g.cord(n,curve([q,[q[0]+.03,q[1]-.25,q[2]+.05],[q[0]-.02,q[1]-.55,q[2]+.02]],.06),.026,{tint:weed,taper:t=>1.1-.8*t});}
  }
  // Rope and weed hanging off the hull.
  for(let i=0;i<9;i++){const s=i%2?1:-1,t=.35+.065*i,[w,y,z]=side(t,.25);g.cord('bow',curve([[s*w,y,z],[s*(w+.08),y-.35,z+.06],[s*(w+.02),y-.8-.08*i%3,z+.02]],.06),i%3?.026:.018,{tint:i%3?weed:[.20,.18,.18],taper:t=>1.1-.6*t});}
  g.finish({ao:{reach:.8},grime:(p,n)=>{const low=smooth(p[1],1.5,.1),m=smooth(fbm(p[0]*2.2,p[1]*2.2,p[2]*2.2+7),.5,.68)*.35;return [1-.42*low-m,1-.30*low-m*.55,1-.34*low-m*.8];}});
  const pose=(clip,t)=>{
    const b={core:{at:[0,0,0],turn:[0,0,0]},bow:{at:[0,0,0],turn:[0,0,0]},armL:{turn:[0,0,0]},armR:{turn:[0,0,0]},netL:{turn:[0,0,0]},netR:{turn:[0,0,0]}};
    const arms=(pitch,spread,yaw=0)=>{b.armL.turn=[pitch,yaw,spread];b.armR.turn=[pitch,-yaw,-spread];};
    if(clip==='Idle'){b.bow.turn=[.030*wave(t),0,.022*wave(t,1,.3)];arms(.05*wave(t,1,.2),.06*wave(t,1,.1));b.netL.turn=[.07*wave(t,1,.45),0,.05*wave(t,2)];b.netR.turn=[.07*wave(t,1,.6),0,-.05*wave(t,2,.2)];}
    else if(clip==='Walk'){const p=bump(t);b.core.at=[0,.03*p,0];b.bow.turn=[.16*p-.04,0,.05*wave(t)];arms(-.25*p,.05*wave(t));b.netL.turn=[.20*wave(t,1,.3),0,0];b.netR.turn=[.20*wave(t,1,.4),0,0];}
    else if(clip==='Prepare'){const q=ease(t/.8);b.bow.turn=[-.24*q,0,.010*wave(t,6)*q];arms(-.75*q,.38*q,-.15*q);b.netL.turn=[.45*q,0,0];b.netR.turn=[.45*q,0,0];}
    else if(clip==='Attack'){const q=ease(t/.45),k=1-q,on=q*(1-.35*ease((t-.55)/.45));b.bow.turn=[-.24*k+.30*on,0,0];b.core.at=[0,0,.16*on];arms(-.75*k+.55*on,.38*k-.10*on,-.15*k+.35*on);b.netL.turn=[.45*k-.80*bump(t/.8),0,0];b.netR.turn=[.45*k-.80*bump(t/.8),0,0];}
    else if(clip==='Recover'){const k=1-ease(t);b.bow.turn=[.195*k+.05*ring(t,1.4,3),0,0];b.core.at=[0,0,.104*k];arms(.3575*k,-.065*k,.2275*k);b.netL.turn=[.18*ring(t,1.6,2.6),0,0];b.netR.turn=[.18*ring(t,1.5,2.6),0,0];}
    else if(clip==='Hurt'){const k=bump(t);b.bow.turn=[-.10*k,.05*k,.08*k];arms(-.2*k,.12*k);b.netL.turn=[-.2*k,0,0];b.netR.turn=[.2*k,0,0];}
    else{ // The lashings go first, then the stem comes down across its own keel.
      const loose=ease(t/.35),f=clamp((t-.20)/.42)**2.2,hit=t>.62?ring((t-.62)/.38,1.4,5):0;b.bow.turn=[-.12*loose*(1-f)+1.18*f-.05*hit,.10*f,.10*f];b.bow.at=[0,-.62*f,-.25*f];arms(-.5*loose+.35*f,-.45*loose);b.netL.turn=[.5*loose-1.2*f,0,0];b.netR.turn=[.5*loose-1.2*f,0,0];}
    return b;
  };
  return {rig:g,pose,options:{roughness:.80,keys:{Death:31}},manifest:{creatureFamily:'frame',strideM:.9},
    envelope:[.04,3.30,.95,.80],center:1.7,downed:[[0,-.5,.8,.45],[0,.6,.75,.45],[0,1.7,.6,.40]]};
}

const BUILD={mudCrab,seaLamp,netGhost};
const args=process.argv.slice(2),out=args.includes('--out')?args[args.indexOf('--out')+1]:null;
const kinds=args.filter((a,i)=>BUILD[a]&&args[i-1]!=='--out');
for(const kind of kinds.length?kinds:Object.keys(BUILD)){
  const {rig,pose,options,manifest,envelope,center,downed}=await BUILD[kind]();
  const asset=`topview/assets/characters3d/${kind}.glb`,file=out?`${out}/${kind}.glb`:fileURLToPath(new URL(asset,root));
  const made=rig.write(file,CLIPS,pose,options);
  console.log(kind,made.triangles,'tris',made.bytes,'bytes');
  if(out)continue;
  const path=new URL('topview/assets/characters3d/manifest.json',root),all=JSON.parse(readFileSync(path,'utf8'));
  all[kind]={geometry:{version:1,profile:kind,root:[0,0,0],envelope,effectCenter:center,downAxis:[1,0,0],
    source:'authored with the model, metres, foot-relative',sockets:{source:'HPX aim origin'},legacyAttackProxy:true,asset,downed:{parts:downed}},
    source:'tools/character-pipeline/act4_rigid.mjs',glb:asset,glbSha256:made.sha256,triangles:made.triangles,clips:CLIPS,...manifest};
  writeFileSync(path,JSON.stringify(all,null,2)+'\n');
  const run=spawnSync('node',[fileURLToPath(new URL('topview/tools/sample-actor-geometry.mjs',root)),'--model',kind],{encoding:'utf8'});
  if(run.status)throw Error(run.stderr);
}
