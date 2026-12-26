// What the zelkova wears: rods and leaf sprays, straw rope, paper, old cloth.
import {add,clamp,cross,curve,dot,fbm,frame,len,lerp,mix,mul,Model,noise,rng,smooth,sub,sweep,round,TAU,unit} from './kit.mjs';
import {crown} from './tree.mjs';

export function rods(plan,tint,{min=0,keep=1,sides=0}={}){
  const m=new Model();
  for(const [i,s] of [...plan.second.filter(s=>!s.fused),...plan.third].entries()){
    if(s.pts[0][3]<min||noise(i*.77,3,1)>keep)continue;
    const p=s.pts,r=p[0][3],n=sides||(r>.05?6:r>.022?5:4),step=r>.03?1:sides?3:2,path=p.filter((_,k)=>k%step===0||k===p.length-1);
    sweep(m,'HR_twig',path.map(v=>v.slice(0,3)),{ring:round(n),size:t=>path[Math.round(t*(path.length-1))][3]*(t===0?1.25:1),uv:(u,a)=>[u*(r>.05?1:.5)+i*.37,a*.9],tint:(t,j,q)=>tint(q,[0,.4,0],s)});
  }
  return m;
}

// Sprays: place, heading, size, atlas cell, light. The order is shuffled so
// that any prefix of the list is a thinner version of the whole crown.
export function sprays(plan){
  const q=rng(4242),list=[],put=(at,d,size,tier)=>list.push({at,d,size,tier});
  for(const s of plan.third){
    const p=s.pts,L=p.length;
    put(p[L-1],unit(sub(p[L-1],p[Math.max(0,L-3)])),q.in(.95,1.35),0);
    let side=q.sign();
    for(let i=Math.max(2,L*.22|0);i<L-1;i+=q()<.52?1:2){
      side=-side;const d=unit(sub(p[i+1],p[i-1])),[x,,z]=frame(d,i*1.9),w=add(mul(x,side),z,q.in(-.8,.8));
      put(p[i],unit(add(add(mul(d,.75),unit(w),q.in(.6,1.05)),[0,.16,0])),q.in(.75,1.15),1);
    }
  }
  for(const s of [...plan.second,...plan.limbs]){const p=s.pts,L=p.length;for(const k of [1,2,4])if(p[L-k]&&p[L-k][3]<.07)put(p[L-k],unit(add(sub(p[L-1],p[L-6]??p[0]),[q.in(-.5,.5),.2,q.in(-.5,.5)])),q.in(.95,1.3),0);}
  // Light comes in from above and the side; the inner crown darkens.
  const cell=.9,grid=new Map(),key=(x,y,z)=>Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell);
  for(const s of list){const k=key(...add(s.at,s.d,s.size*.5));grid.set(k,(grid.get(k)??0)+s.size);}
  const dirs=[[0,1,0],[.7,.7,0],[-.7,.7,0],[0,.7,.7],[0,.7,-.7],[.9,.2,.3],[-.9,.2,-.3],[.2,.1,.95],[-.2,.1,-.95]].map(unit);
  const cells={full:[0,1,2,3],half:[4,5,6],thin:[6,7,8],bare:[8,9,9]},out=[];
  for(const s of list){
    const c=add(s.at,s.d,s.size*.5);let light=0;
    for(const d of dirs){let depth=0;for(let k=1;k<7;k++)depth+=grid.get(key(...add(c,d,k*cell)))??0;light+=Math.exp(-depth*.075);}light/=dirs.length;
    // Wind stripped the west and the top; drifts of leaf stay low and in the lee.
    const stripped=.50*smooth(c[1],9.5,15.5)+.24*smooth(-c[0],3.5,9)+.14*smooth(crown(c),.72,1.02),drift=fbm(c[0]*.34+8,c[1]*.40,c[2]*.34,3);
    const leaf=clamp(.93-stripped-2.0*(.56-drift)+q.in(-.20,.20));
    const kind=leaf>.74?'full':leaf>.46?'half':leaf>.22?'thin':'bare';
    const list_=cells[kind],cellId=q.pick(list_);
    const v=lerp(.40,1.0,light)*q.in(.84,1.14),warm=clamp(.5+(fbm(c[0]*.5,c[1]*.5,c[2]*.5+9,2)-.5)*2.4);
    out.push({at:s.at,d:s.d,roll:q()*TAU,size:s.size*(kind==='bare'?1.05:1),cell:cellId,tint:mix([v*.86,v*.80,v*.80],[v*1.10,v*1.0,v*.86],warm),keep:q()});
  }
  for(let i=out.length-1;i>0;i--){const j=q()*(i+1)|0;[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
export function packSprays(list){
  const a=new Int16Array(list.length*12);
  for(const [i,s] of list.entries()){
    // Cards prefer to lie open to the sky, never all of them.
    const [x,y,z]=frame(s.d,(noise(i*3.7,1,1)-.5)*2.2),m=[x,y,z],t=m[0][0]+m[1][1]+m[2][2];let q;
    if(t>0){const k=.5/Math.sqrt(t+1);q=[(m[1][2]-m[2][1])*k,(m[2][0]-m[0][2])*k,(m[0][1]-m[1][0])*k,.25/k];}
    else if(m[0][0]>m[1][1]&&m[0][0]>m[2][2]){const k=2*Math.sqrt(1+m[0][0]-m[1][1]-m[2][2]);q=[.25*k,(m[1][0]+m[0][1])/k,(m[2][0]+m[0][2])/k,(m[1][2]-m[2][1])/k];}
    else if(m[1][1]>m[2][2]){const k=2*Math.sqrt(1+m[1][1]-m[0][0]-m[2][2]);q=[(m[1][0]+m[0][1])/k,.25*k,(m[2][1]+m[1][2])/k,(m[2][0]-m[0][2])/k];}
    else{const k=2*Math.sqrt(1+m[2][2]-m[0][0]-m[1][1]);q=[(m[2][0]+m[0][2])/k,(m[2][1]+m[1][2])/k,.25*k,(m[0][1]-m[1][0])/k];}
    const l=Math.hypot(...q);a.set([...s.at.slice(0,3).map(v=>Math.round(v*1000)),...q.map(v=>Math.round(v/l*32767)),Math.round(s.size*8192),s.cell,...s.tint.map(v=>Math.round(clamp(v,0,3.9)*8192))],i*12);
  }
  return a;
}

// Five colours once; rain and years have taken most of them.
export const dyes={rust:[.36,.142,.078],wine:[.225,.066,.070],indigo:[.080,.112,.185],bone:[.70,.64,.53],ochre:[.43,.285,.115]};
// Hanging cloth. _SWAY: metres from the knot, phase, slackness.
export function strip(model,at,{yaw,width,length,dye,phase,q,slack=1,name='HR_strip',clear=null,worn=null}){
  const part=model.part(name);part.extra._SWAY??={data:[],type:'VEC3'};
  const n=Math.max(3,Math.ceil(length/(length<.6?.09:.17))),rows=[],twist=q.in(-.5,.5),bow=q.in(-.05,.05),u0=q(),fade=worn??q.in(.05,.4);
  for(let i=0;i<=n;i++){
    const s=i/n*length,a=yaw+twist*s,c=[Math.cos(a),0,Math.sin(a)],f=[-c[2],0,c[0]],w=width*.5*(i===0?.42:i===1?.8:1)*(1+(noise(i*2.1,phase*9,1)-.5)*.16),o=(clear??(p=>p))(add(add(at,[0,-s,0]),f,bow*Math.sin(s*2.2+phase*6)));
    const col=mix(dye,dyes.bone.map(v=>v*.72),fade*smooth(s/length,.2,1)).map(v=>v*(i===0?.6:1)*(.86+.28*noise(s*3,phase*31,2)));
    const cut=i===n?.05+.06*noise(phase*7,1,1):0,row=[-1,1].map((k,j)=>{
      const p=add(add(o,c,k*w),[0,cut*(k<0?1:-.3),0]);part.extra._SWAY.data.push(s,phase,slack);
      return model.vertex(name,p,f,[(k*w)/.55+u0,s/.55],col);
    });
    rows.push(row);if(i)model.face(name,rows[i-1][0],row[0],row[1],rows[i-1][1]);
  }
}
// A band knotted round a limb, tails falling from its underside.
export function tie(model,p,d,r,{q,tails,dye,bare=false,wood=null}){
  const [x,,z]=frame(d),part=model.part('HR_strip');part.extra._SWAY??={data:[],type:'VEC3'};
  const n=bare?11:14,w=bare?.010:q.in(.022,.042),ids=[],tilt=q()*TAU;
  for(let i=0;i<=n;i++){const a=i/n*TAU,o=add(mul(x,Math.cos(a)),z,Math.sin(a));let e=r;if(wood)for(let j=0;j<6;j++){const c=add(p,o,e);e-=clamp(wood.field.distance(...c,wood.listAt(...c)),-.12,.12);}ids.push([-1,1].map(k=>{part.extra._SWAY.data.push(0,0,0);return model.vertex('HR_strip',add(add(p,o,e+.024),d,k*w*(.7+.5*noise(a*2,r*9,1))+.02*Math.sin(a*3+tilt)),unit(add(o,d,k*.5)),[a*.4,k*.1],dye.map(v=>v*.8));}));if(i)model.face('HR_strip',ids[i-1][0],ids[i][0],ids[i][1],ids[i-1][1]);}
  const down=unit(sub([0,-1,0],mul(d,-d[1]))),knot=add(p,down,r+.03);
  for(const t of tails)strip(model,add(knot,d,q.in(-.05,.05)),{...t,q});
}

export function dressLimbs(plan,wood){
  const m=new Model(),q=rng(615),spots=[];
  // Vows gather where a hand or a ladder could reach: knots of cloth, then bare bark.
  const hang=(limb,groups,long)=>{
    const L=limb.pts,total=[0];for(let i=1;i<L.length;i++)total.push(total[i-1]+len(sub(L[i],L[i-1])));
    const palette=['bone','rust','indigo','bone','wine','ochre','bone','rust','indigo'];
    for(const [centre,spread,count,share] of groups)for(let i=0;i<count;i++){
      const s=centre+(q()+q()-1)*spread,k=clamp(total.findIndex(v=>v>=s),1,L.length-2),p=L[k],d=unit(sub(L[k+1],L[k-1]));
      // The bark, not the skeleton, carries the band.
      const l=wood.listAt(...p);let r=p[3];for(let j=0;j<5;j++)r-=clamp(wood.field.distance(p[0],p[1]-r,p[2],l),-.1,.1);
      const main=dyes[q.pick(palette)],n=q()<.22?3:q()<.6?2:1,phase=q(),yaw=q()*TAU,low=q()<.24;
      tie(m,p.slice(0,3),unit(add(d,[q.in(-.3,.3),0,q.in(-.3,.3)])),Math.max(.03,r),{q,dye:main,bare:q()<.45,wood,tails:Array.from({length:n},(_,j)=>({yaw:yaw+j*q.in(.5,1.3),width:q.in(.07,.16),length:clamp(long*share*(low?q.in(1.0,1.25):q.in(.30,.88))*(j?q.in(.5,.95):1),.45,p[1]-r-1.9),dye:(j===2?dyes[q.pick(palette)]:main).map(v=>v*q.in(.78,1.2)),phase:phase+j*.13}))});
      spots.push(p.slice(0,3));
    }
  };
  const by=n=>plan.limbs.find(l=>l.name===n);
  hang(by('arm'),[[3.5,.75,6,1],[5.6,.55,7,1.05],[7.9,.8,5,.9],[9.7,.5,3,.6]],2.5);hang(by('east'),[[3.7,.6,5,.95],[6.4,.9,4,.75]],2.4);hang(by('south'),[[4.1,.5,3,.8]],2.2);
  // A few on the shoots that climb from the arm.
  for(const s of plan.second.filter(s=>s.parent===by('arm')).slice(0,7)){const k=Math.min(s.pts.length-2,(s.pts.length*q.in(.25,.6))|0),p=s.pts[k],d=unit(sub(s.pts[k+1],s.pts[k-1]));tie(m,p.slice(0,3),d,p[3]+.01,{q,dye:dyes.bone,tails:[{yaw:q()*TAU,width:q.in(.07,.12),length:q.in(.8,1.7),dye:dyes[q.pick(['bone','rust','indigo','wine'])],phase:q()}]});}
  return {model:m,spots};
}

// Geumjul: three strands laid to the left, tight over the ridges of the trunk.
export function geumjul(wood,{height=2.34,radius=.052,axis=[.24,-.05],from=2.9}={}){
  const m=new Model(),q=rng(88),ring=[];
  for(let i=0;i<96;i++){
    const a=i/96*TAU,y=height+.10*Math.sin(a+.6)+.045*Math.sin(a*3+1);let d=from;const c=[Math.cos(a),Math.sin(a)];
    for(let k=0;k<60&&d>.4;k++){const p=[axis[0]+c[0]*d,y,axis[1]+c[1]*d],e=wood.field.distance(...p,wood.listAt(...p));if(e<.004)break;d-=Math.max(.006,Math.min(.2,e*.8));}
    ring.push([axis[0]+c[0]*d,y,axis[1]+c[1]*d]);
  }
  // Rope spans the flutes: convex hull in plan.
  const order=ring.map((p,i)=>i).sort((a,b)=>ring[a][0]-ring[b][0]||ring[a][2]-ring[b][2]),turnOf=(o,a,b)=>(ring[a][0]-ring[o][0])*(ring[b][2]-ring[o][2])-(ring[a][2]-ring[o][2])*(ring[b][0]-ring[o][0]);
  const chain=l=>{const h=[];for(const i of l){while(h.length>1&&turnOf(h.at(-2),h.at(-1),i)<=0)h.pop();h.push(i);}h.pop();return h;},hull=[...chain(order),...chain(order.toReversed())];
  const pts=hull.map(i=>ring[i]),loop=[];
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],n=Math.max(1,Math.round(len(sub(b,a))/.055));for(let j=0;j<n;j++)loop.push(mix(a,b,j/n));}
  const path=loop.map((p,i)=>{let s=[0,0,0],w=0;for(let k=-4;k<=4;k++){const g=5-Math.abs(k);s=add(s,loop[(i+k+loop.length)%loop.length],g);w+=g;}const c=mul(s,1/w),o=unit([c[0]-axis[0],0,c[2]-axis[1]]);return add(c,o,radius*1.75);});
  const closed=[...path,path[0],path[1]];
  const turns=Math.round(path.length*.055/.34);
  for(let k=0;k<3;k++){
    const strand=closed.map((p,i)=>{const d=unit(sub(closed[Math.min(closed.length-1,i+1)],closed[Math.max(0,i-1)])),o=unit([p[0]-axis[0],0,p[2]-axis[1]]),up=cross(d,o),a=-(i/path.length)*turns*TAU+k*TAU/3;return add(add(p,o,Math.cos(a)*radius),up,Math.sin(a)*radius);});
    sweep(m,'HR_thatch',strand,{ring:round(6),size:t=>radius*.98*(1+.12*noise(t*160,k,1)),uv:(u,a)=>[u*.42+k*.3+a*.35,a*1.1],tint:(t,j)=>{const v=.80+.25*noise(t*60,k*3,j);return [v,v*.95,v*.84];}});
  }
  // Paper streamers and straw tails.
  const part=m.part('HR_strip');part.extra._SWAY??={data:[],type:'VEC3'};
  const total=path.length,count=19;
  for(let i=0;i<count;i++){
    const at=path[Math.round((i+q.in(.2,.8))/count*total)%total],o=unit([at[0]-axis[0],0,at[2]-axis[1]]),side=[-o[2],0,o[0]],phase=q(),clear=p=>{for(let j=0;j<8;j++){const e=wood.field.distance(...p,wood.listAt(...p));if(e>.05)break;p=add(p,o,Math.max(.01,.055-e));}return p;};
    if(i%3===2){strip(m,add(at,o,radius*2.1),{yaw:Math.atan2(side[2],side[0]),width:q.in(.07,.12),length:q.in(.5,1.0),clear,dye:dyes[q.pick(['rust','indigo','wine','bone'])],phase,q,slack:.55});continue;}
    // Plain slips of hanji, tucked through the lay of the rope.
    const n=q()<.4?2:1;for(let k=0;k<n;k++)strip(m,add(add(at,o,radius*2.1),side,(k-.3)*.07),{yaw:Math.atan2(side[2],side[0])+q.in(-.3,.3),width:q.in(.045,.075),length:q.in(.24,.50),dye:[.95,.93,.87],phase:phase+k*.2,q,slack:.65,worn:.10,clear});
  }
  for(let i=0;i<30;i++){
    const at=path[(q()*total)|0],o=unit([at[0]-axis[0],0,at[2]-axis[1]]),side=[-o[2],0,o[0]];
    for(let k=0;k<3;k++){const l=q.in(.12,.34),d=unit(add(add([0,-1,0],o,q.in(.1,.7)),side,q.in(-.6,.6))),b=add(at,o,.05),w=.006,ids=[[-w,0],[w,0],[0,1]].map(([a,t])=>m.vertex('HR_thatch',add(add(b,side,a),d,t*l),o,[a*4+.3,t*l],[.9,.84,.7]));m.face('HR_thatch',...ids);}
  }
  return m;
}
