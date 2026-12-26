import {THREE} from '../../../characters/world-api.mjs';
import {dressMaterial} from '../props.mjs';
import {curve,fbm,Model,noise,rng,round,smooth,square,sweep} from '../m1/hero-mesh.mjs';

// Pieces for the places off the road that nobody is sent to. Each function
// adds to a `Model`; the scene of the chapter raises it (spans.mjs `raise`).
// Points are map metres as [east, south, height].
const lift=p=>[p[0],p[2],p[1]];
const wood=(v,g=0)=>[v,v*(.97-g*.03),v*(.92-g*.08)];

// Roots of a tree that lost the ground under it: `line` from the trunk outward,
// `thick` at the trunk, `thin` at the tip. Hair hangs where it spans the air.
export function roots(model,rows,seed=1){
  const q=rng(910+seed*31);
  const strand=(points,thick,thin,s)=>{
    // It has felt its way for a hundred years: it winds, swells at every turn and is never quite round.
    const wild=Math.min(1,thick*7),path=curve(points,.13).map((p,i,all)=>{const k=Math.min(1,i/5,(all.length-1-i)/5)*wild;return p.map((v,c)=>v+k*(.34*(noise(i*.11,s,c*9+1)-.5)+.13*(noise(i*.42,s,c*9+4)-.5)));});
    sweep(model,'HR_bark',path,{ring:round(thick>.05?11:6),size:t=>{const k=(thin+(thick-thin)*Math.pow(1-t,.85))*(.80+.46*noise(t*path.length*.16,s,31));return [k*(1.02+.20*noise(t*9,s,3)),k*(.86+.24*noise(t*11,s,9))];},uv:(p,l)=>[p*(thick>.09?2:1),l*.8+s],
      jitter:(t,j)=>1+.42*(noise(t*path.length*.12,j*1.1+s,5)-.5),tint:(t,j)=>{const g=.24+.26*noise(t*path.length*.2,j*.9+s,21);return [g,g*.93,g*.82];}});
    return path;
  };
  for(const {line,thick=.16,thin=.03,hair=0,fork=0} of rows){
    const path=strand(line.map(lift),thick,thin,q()*40),pick=t=>path[Math.floor(t*(path.length-1))];
    for(let h=0;h<fork;h++){
      const t=(.22+.6*(h+q()*.7)/fork),a=pick(t),b=pick(Math.min(1,t+.12)),drop=q.in(.7,1.9),side=q.in(-.55,.55),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
      strand([a,[a[0]+d[0]*.8+side*.25,a[1]+d[1]*.7-drop*.16,a[2]+d[2]*.8-side*.25],[a[0]+d[0]*1.2+side*.7,a[1]-drop*.62,a[2]+d[2]*1.2-side*.6],[a[0]+d[0]*1.3+side,a[1]-drop,a[2]+d[2]*1.3-side*.8]],thick*q.in(.24,.42),.008,q()*40);
    }
    for(let h=0;h<hair;h++){
      const at=pick(.16+.70*(h+q()*.8)/hair),long=q.in(.18,.78),b=q.in(-.10,.10),c=q.in(-.10,.10);
      sweep(model,'HR_bark',curve([[at[0],at[1]-thick*.3,at[2]],[at[0]+b*.5,at[1]-long*.55,at[2]+c*.4],[at[0]+b,at[1]-long,at[2]+c]],.09),{ring:round(4),size:t=>.0085*(1-.72*t),uv:(p,l)=>[p,l*2],tint:()=>[.22,.19,.15]});
    }
  }
  return model;
}
// Rope lying along the ground or hanging: `line` its points.
export function rope(model,line,{thick=.017,tone=.78,seed=1}={}){
  const path=curve(line.map(lift),.07);
  sweep(model,'HR_fibre',path,{ring:round(6),size:()=>thick,uv:(p,l)=>[p+l*4,l*5],jitter:(t,j)=>1+.22*Math.sin(t*path.length*1.35+j*1.05+seed),tint:t=>wood(tone*(.8+.3*noise(t*path.length*.3,seed,2)),.8)});
  return model;
}
export function stake(model,[x,y,z],{height=.7,thick=.05,lean=[0,0],seed=1}={}){
  sweep(model,'HR_log',Array.from({length:6},(_,i)=>[x+lean[0]*i/5,z-.3+(height+.3)*i/5,y+lean[1]*i/5]),{ring:round(9),size:()=>thick,uv:(p,l)=>[p*.5+seed*.37,l*.7],jitter:(t,j)=>1+.12*(noise(t*3+seed,j,4)-.5),tint:()=>wood(.7),caps:{name:'HR_heart',cell:[.5,.5,.08,.08]}});
  return model;
}
// 삿갓: a wide hat plaited of reed, `turn` the way its brim dips.
export function hat(model,[x,y,z],{size=.36,turn=0,dip=.3,tone=1}={}){
  const own=new Model(),n=26,rows=7,ids=[];
  for(let i=0;i<=rows;i++){const r=size*i/rows,h=.52*size*(1-Math.pow(i/rows,.92));ids.push(Array.from({length:n+1},(_,j)=>{const a=j/n*Math.PI*2,w=1+.02*Math.sin(a*7);return own.vertex('HR_weave',[Math.cos(a)*r*w,h,Math.sin(a)*r*w],[Math.cos(a)*.46,.88,Math.sin(a)*.46],[j/n*5,i/rows*1.1],wood(tone*(.70+.24*noise(j*.5,i*.9,3)),1));}));}
  for(let i=0;i<rows;i++)for(let j=0;j<n;j++){own.face('HR_weave',ids[i][j],ids[i][j+1],ids[i+1][j+1],ids[i+1][j]);own.face('HR_weave',ids[i+1][j],ids[i+1][j+1],ids[i][j+1],ids[i][j]);}
  return model.stand(own,{at:[x,z,y],yaw:turn,pitch:dip});
}
// 노: the long oar of a ferry, blade first.
export function oar(model,a,b,{seed=1}={}){
  const A=lift(a),B=lift(b),along=t=>A.map((v,i)=>v+(B[i]-v)*t);
  sweep(model,'HR_wood',Array.from({length:22},(_,i)=>along(i/21)),{ring:square(.4),up:[0,1,0],size:t=>t<.34?[.082-.030*smooth(t,.22,.34),.013+.014*smooth(t,.22,.34)]:[.026,.024],soft:true,uv:(p,l)=>[p*.4+seed,l*.6],tint:t=>wood(.66+.2*fbm(t*6,seed,2))});
  return model;
}
// 띠배: a boat as long as a forearm, bound of new straw, with a stick for a mast
// and a rag of paper. What ails a house is put on board and given to the river.
export function strawBoat(model,[x,y,z],{turn=0,tilt=0,roll=0,scale=1,rag=true,doll=false,tone=1,seed=1}={}){
  const own=new Model(),q=rng(5100+seed*17),L=.36,shade=t=>{const g=tone*(.62+.30*noise(t*6,seed,1));return [g,g*.93,g*.74];};
  const hull=(side,up,thick)=>curve([[-L*1.12,.115+up*.5,side*.012],[-L*.82,.045+up*.75,side*.62*.13],[-L*.3,.012+up,side*.13],[L*.3,.012+up,side*.13],[L*.82,.05+up*.75,side*.62*.13],[L*1.18,.150+up*.5,side*.010]],.07).map((p,i)=>[p[0],p[1]+thick*.1*Math.sin(i*2.1+seed),p[2]]);
  for(const [side,up,r] of [[0,0,.044],[-.60,.014,.040],[.60,.014,.040],[-1,.050,.034],[1,.050,.034],[-1.04,.098,.026],[1.04,.098,.026]])
    sweep(own,'HR_thatch',hull(side,up,r),{ring:round(6),size:t=>r*(1-.5*Math.pow(Math.abs(t*2-1),3)),uv:(p,l)=>[l*1.4+seed*.3,p*.35],jitter:(t,j)=>1+.16*Math.sin(j*2.3+t*31+seed),tint:shade,caps:{cell:[.5,.5,.06,.06]}});
  // Bound in four places; the ends of the binding stand out.
  for(const t of [-.74,-.28,.28,.74]){
    const w=.15*(1-Math.pow(Math.abs(t),2.6)*.55),ring=Array.from({length:13},(_,i)=>{const a=i/12*Math.PI*2;return [L*t,.045+Math.sin(a)*(.052+.018*Math.abs(t)),Math.cos(a)*w];});
    sweep(own,'HR_fibre',ring,{ring:round(4),size:()=>.0055,uv:(p,l)=>[p,l*9],tint:()=>[.60*tone,.52*tone,.38*tone]});
  }
  // Loose ears of straw at both ends.
  for(let i=0;i<14;i++){const e=i<7?-1:1,a=q()*6.3,b=[e*L*1.0,.115,0],l=q.in(.05,.13);sweep(own,'HR_thatch',[b,[b[0]+e*l*.6,b[1]+.02+.03*Math.sin(a),b[2]+.03*Math.cos(a)],[b[0]+e*l,b[1]+.02+.055*Math.sin(a),b[2]+.055*Math.cos(a)]],{ring:round(3),size:t=>.0042*(1-.6*t),uv:(p,v)=>[v*1.4,p*.3],tint:shade});}
  if(rag){
    const lean=q.in(-.09,.09),h=q.in(.26,.36);
    sweep(own,'HR_twig',[[.02,.03,0],[.02+lean*.5,h*.5,.004],[.02+lean,h,0]],{ring:round(5),size:t=>.0055*(1-.4*t),uv:(p,l)=>[p,l*3],tint:()=>[.55,.46,.34]});
    const w=q.in(.055,.085),l=q.in(.12,.19),n=5,ids=[],grey=q.in(.55,.80)*tone;
    for(let i=0;i<=n;i++){const v=i/n;ids.push([-1,1].map(k=>own.vertex('HR_hemp',[.02+lean*(1-v*.4)+.026*Math.sin(v*4+seed)*v,h-.01-l*v,k*w*.5+.03*Math.sin(v*3+seed*2)*v],[1,.1,0],[k*.05+.5+seed*.07,v*.2],[grey,grey*.95,grey*.84])));}
    for(let i=0;i<n;i++)own.face('HR_hemp',ids[i][0],ids[i][1],ids[i+1][1],ids[i+1][0]);
  }
  if(doll){ // 허재비: a body and two arms of twisted straw.
    const s=(path,r)=>sweep(own,'HR_thatch',path,{ring:round(6),size:t=>r*(.7+.5*Math.sin(t*3.1)),uv:(p,l)=>[l*2,p*.3],tint:shade});
    s([[-.10,.05,0],[-.10,.12,.004],[-.095,.20,0]],.026);s([[-.10,.145,-.075],[-.098,.155,0],[-.10,.14,.075]],.012);s([[-.095,.20,0],[-.094,.225,0],[-.092,.25,.002]],.024);
  }
  return model.stand(own,{at:[x,z,y],yaw:turn,pitch:tilt,roll,scale});
}
// A saucer of oil with its wick, for a boat or a stone.
export function saucer(model,[x,y,z],{size=.036}={}){
  const own=new Model(),n=14,rows=[[.35,0],[.9,.010],[1,.022],[.86,.018],[0,.009]].map(([r,h])=>Array.from({length:n+1},(_,j)=>{const a=j/n*Math.PI*2;return own.vertex('HR_onggi',[Math.cos(a)*r*size,h,Math.sin(a)*r*size],[Math.cos(a)*.5,.8,Math.sin(a)*.5],[.4+j/n*.1,.5+r*.1],[.8,.7,.6]);}));
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++)own.face('HR_onggi',rows[i][j+1],rows[i][j],rows[i+1][j],rows[i+1][j+1]);
  return model.stand(own,{at:[x,z,y]});
}
// 솟대: a slim pole with wooden ducks on its fork, looking the way help comes from.
// `birds` 1..3, `face` the yaw they look along, `tone` old grey .5 .. new wood 1.2.
export function duck(model,at,{face=0,tone=1,scale=1,seed=1,pitch=0,roll=0}={}){
  const own=new Model(),fresh=tone>1,grain=t=>{const g=tone*(.52+.16*noise(t*7,seed,2));return fresh?[g*1.25,g*1.06,g*.78]:[g,g*.98,g*.94];};
  const mat=fresh?'HR_heart':'HR_log';
  sweep(own,mat,curve([[0,.055,-.25],[0,.035,-.15],[0,.022,0],[0,.040,.13],[0,.085,.19]],.03),{ring:round(9),up:[0,1,0],size:t=>{const k=Math.sin(Math.min(1,t*1.12+.04)*Math.PI);return [.012+.058*Math.pow(k,.75),.010+.046*Math.pow(k,.8)];},uv:(p,l)=>[p*.4,l*1.6],jitter:(t,j)=>1+.12*(noise(t*5,j,seed)-.5),tint:grain});
  sweep(own,mat,curve([[0,.055,.15],[0,.12,.185],[0,.175,.20],[0,.195,.225],[0,.185,.27],[0,.172,.33]],.02),{ring:round(8),size:t=>t<.45?.028-.012*Math.sin(t*3.4):t<.72?.031:.031-.075*(t-.72),uv:(p,l)=>[p*.3+.4,l*1.6],tint:grain});
  return model.stand(own,{at:[at[0],at[2],at[1]],yaw:face,pitch,roll,scale});
}
export function sotdae(model,[x,y,z],{height=4,birds=1,face=0,tone=.8,lean=[0,0],seed=1}={}){
  const q=rng(6100+seed*13),path=curve([[x,z-.3,y],[x+lean[0]*.2+q.in(-.04,.04),z+height*.36,y+lean[1]*.2+q.in(-.04,.04)],[x+lean[0]*.55+q.in(-.05,.05),z+height*.7,y+lean[1]*.55+q.in(-.05,.05)],[x+lean[0],z+height,y+lean[1]]],.3);
  const g=t=>{const v=tone*(.50+.18*noise(t*9,seed,4));return tone>1?[v*1.2,v*1.04,v*.78]:[v,v*.98,v*.93];};
  sweep(model,'HR_log',path,{ring:round(8),size:t=>.046-.021*t,uv:(p,l)=>[p*.4+seed*.23,l*.7],jitter:(t,j)=>1+.10*(noise(t*12,j,seed)-.5),tint:g});
  const top=path.at(-1),side=[Math.cos(face),0,-Math.sin(face)],s=q.in(1.15,1.42),sit=(u,h)=>duck(model,[top[0]+side[0]*u,top[2]+side[2]*u,top[1]+h],{face:face+q.in(-.12,.12),tone,scale:s,seed:seed*3+Math.round(u*10)});
  if(birds===1)sit(0,.0);
  else{
    const w=birds===2?.26:.42;
    sweep(model,'HR_twig',curve([[top[0]-side[0]*w,top[1]+.17,top[2]-side[2]*w],[top[0]-side[0]*w*.5,top[1]+.03,top[2]-side[2]*w*.5],[top[0],top[1]-.02,top[2]],[top[0]+side[0]*w*.5,top[1]+.03,top[2]+side[2]*w*.5],[top[0]+side[0]*w,top[1]+.17,top[2]+side[2]*w]],.06),{ring:round(6),size:t=>.020-.012*Math.abs(t*2-1),uv:(p,l)=>[p*.5,l*2],tint:g});
    sit(-w,.17);sit(w,.17);if(birds===3)sit(0,.0);
  }
  return model;
}
// What a knife leaves on the ground round somebody who sat and carved.
export function shavings(model,[x,y],ground,{count=40,spread=.6,seed=1}={}){
  const q=rng(6900+seed);
  for(let i=0;i<count;i++){
    const a=q()*6.3,r=spread*Math.sqrt(q()),u=x+Math.cos(a)*r,v=y+Math.sin(a)*r,h=ground.height(u,v)+.008,t=q()*6.3,l=q.in(.02,.055),w=q.in(.006,.012),c=Math.cos(t),s=Math.sin(t),n=4,ids=[],g=q.in(.8,1.15);
    for(let k=0;k<=n;k++){const e=k/n-.5,b=.018*(1-4*e*e)*q.in(.5,1);ids.push([-1,1].map(d=>model.vertex('HR_heart',[u+c*e*l*2-s*d*w,h+b,v+s*e*l*2+c*d*w],[0,1,0],[.4+e*.1,.4+d*.02],[g,g*.88,g*.66])));}
    for(let k=0;k<n;k++){model.face('HR_heart',ids[k][0],ids[k][1],ids[k+1][1],ids[k+1][0]);model.face('HR_heart',ids[k+1][0],ids[k+1][1],ids[k][1],ids[k][0]);}
  }
  return model;
}

// 그네. `top` [east, south, height] is where the rope goes round a limb that runs
// north and south and is `limb` thick; the board hangs `down` metres below it.
export function swing(kit,raise,{top:[x,y,z],spread=.54,down=3.7,limb=.3,rise=.2}){
  const still=new Model(),free=new Model(),tie=s=>[0,s>0?rise:0,s*spread/2];
  for(const s of [-1,1]){
    const [,h,k]=tie(s);
    sweep(still,'HR_fibre',Array.from({length:43},(_,i)=>{const a=i/42*Math.PI*6;return [Math.cos(a)*limb,h+Math.sin(a)*limb,k-.045+.09*i/42];}),{ring:round(6),size:()=>.019,uv:(p,l)=>[p+l*4,l*5],tint:()=>wood(.62,.8)});
    sweep(free,'HR_fibre',Array.from({length:24},(_,i)=>{const t=i/23;return [.012*Math.sin(t*19+s),h-limb*.8+(-down-h+limb*.8)*t,k*(1-.04*t)];}),{ring:round(6),size:()=>.017,uv:(p,l)=>[p+l*4,l*5],jitter:(t,j)=>1+.2*Math.sin(t*120+j*1.05),tint:t=>wood(.60+.12*noise(t*9,s,2),.8)});
    sweep(free,'HR_fibre',Array.from({length:15},(_,i)=>{const a=i/14*Math.PI*2;return [Math.cos(a)*.105,-down+.012+Math.sin(a)*.032,k*.96];}),{ring:round(6),size:()=>.016,uv:(p,l)=>[p,l*5],tint:()=>wood(.62,.8)});
  }
  // The middle of the board is worn pale and dipped by all who sat there.
  sweep(free,'HR_heart',Array.from({length:9},(_,i)=>{const t=i/8-.5;return [0,-down-.006*Math.cos(t*Math.PI),t*(spread+.16)];}),{ring:square(.18),up:[0,1,0],size:t=>[.098+.006*Math.sin(t*31),.017],uv:(p,l)=>[p*.4,l*1.1],tint:t=>wood(.74+.30*Math.sin(t*Math.PI)**3),caps:{name:'HR_heart',cell:[.5,.5,.05,.05]}});
  const a=raise(still,kit.binder,'swing knots'),b=raise(free,kit.binder,'swing');
  for(const g of [a.group,b.group])g.position.set(x,z,y);
  const pace=Math.sqrt(9.81/down);
  return {group:[a.group,b.group],
    // It has not quite come to rest, and the wind sees to it that it never does.
    update(clock){const w=.045+.050*(.5+.5*Math.sin(clock*.21))*(.5+.5*Math.sin(clock*.083+1));b.group.rotation.z=w*Math.sin(clock*pace);b.group.rotation.y=.03*Math.sin(clock*.61);},
    dispose(){a.dispose();b.dispose();}};
}
// Lines drawn in bare earth with a stick. `lines` of [east, south].
export function scratch(model,lines,ground,{wide=.030,tone=1.45,seed=1}={}){
  for(const [n,line] of lines.entries()){
    const path=[];for(let i=1;i<line.length;i++){const [a,b]=[line[i-1],line[i]],k=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.09));for(let j=i>1?1:0;j<=k;j++)path.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]);}
    let was=null;
    for(let i=0;i<path.length;i++){
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,q=.022*(noise(i*.5,n+seed,3)-.5),w=wide*(.35+1.1*noise(i*.35,n*3+seed,5))*(i&&i<path.length-1?1:.2),v=tone*(.8+.4*noise(i*.8,n,7));
      const row=[-1,1].map(s=>{const px=path[i][0]+nx*(q+s*w/2),py=path[i][1]+ny*(q+s*w/2);return model.vertex('HR_mud',[px,ground.height(px,py)+.007,py],[0,1,0],[px*.7,py*.7],[v,v*.96,v*.88]);});
      if(was)model.face('HR_mud',was[0],was[1],row[1],row[0]);was=row;
    }
  }
  return model;
}

// A young tree or bush out of the common set, in leaf. `at` [east, south, height].
export function sapling(kit,name,{at:[x,y,z],turn=0,scale=1,lean=[0,0]}){
  const root=new THREE.Group();root.name='REBIRTH '+name;
  for(const {geometry,material} of kit.wild?.get(name)?.[0]??[]){const m=new THREE.Mesh(geometry,dressMaterial(material));m.castShadow=m.receiveShadow=true;m.raycast=()=>{};root.add(m);}
  root.position.set(x,z,y);root.rotation.set(lean[1],turn,-lean[0]);root.scale.setScalar(scale);return root;
}
