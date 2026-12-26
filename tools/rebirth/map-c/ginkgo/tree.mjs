// The tree of the upper yard: a ginkgo older than the houses. Many stems have
// grown into one foot, the lowest limbs reach out level over the water and lift
// again at their ends, and stone-coloured teats of wood hang from their undersides.
import {add,clamp,cross,curve,dot,fbm,frame,len,lerp,mix,mul,noise,rng,smooth,sub,TAU,unit} from '../../map-m1/hero/kit.mjs';
import {largest,meshField,Wood} from '../../map-m1/hero/sdf.mjs';

export const FOOT=1.95,TOP=30;
// Height of the dome over a point beside the axis; low limbs leave it below.
const dome=p=>{const a=Math.atan2(p[2],p[0]),lobe=1+.08*Math.sin(a*3+.4)+.05*Math.sin(a*5+p[1]*.3),y=p[1]-11;return Math.sqrt((p[0]/18.6)**2+(p[2]/16.4)**2+(y>0?(y/19.4)**2:(y/8.2)**2))/lobe;};
// [name, azimuth, reach, height, thickness, how it leaves the foot]: east 0, south a quarter turn.
const stems=[
  ['lead',.5,1.6,30.2,1.02,.5],['twin',2.7,4.0,28.4,.86,.7],['back',4.5,5.2,27.2,.80,.8],
  ['ne',5.7,8.4,24.6,.70,1.0],['se',.75,8.8,23.0,.68,1.0],['s',1.72,8.0,24.0,.66,1.0],['sw',2.45,9.2,22.4,.68,1.0],['w',3.35,9.0,23.6,.70,1.0],['nw',4.1,8.8,22.8,.62,1.0],
];
// Limbs that lie: [name, azimuth, reach, rise from the stem, end height, thickness]
const lying=[
  ['low-s',1.34,16.2,3.5,8.2,.58],['low-sw',2.28,17.2,4.4,9.6,.56],['low-w',3.22,17.4,3.9,8.8,.54],['low-e',.12,17.8,4.0,9.4,.58],['low-se',.70,15.8,5.4,10.8,.46],
  ['low-n',4.72,15.0,5.2,10.6,.48],['low-ne',5.52,16.4,4.7,10.0,.50],['low-nw',3.95,15.2,6.0,11.6,.44],
];
const arc=L=>{const s=[0];for(let i=1;i<L.length;i++)s.push(s[i-1]+len(sub(L[i],L[i-1])));return s;};

export function skeleton(){
  const strands=[],limbs=[],second=[],third=[];
  const put=(pts,o)=>{const s={pts:(o.raw?pts:curve(pts,o.step??.30)).map(p=>[p[0],p[1],p[2],Math.max(.014,p[3])]),...o};strands.push(s);return s;};
  // Old wood is never straight, and swells where something once broke away.
  const gnarl=(pts,amount,seed)=>{let s=0;return curve(pts,.28).map((p,i,a)=>{if(i)s+=len(sub(p,a[i-1]));const w=smooth(s,.8,3.5)*amount*Math.min(1,p[3]*4),g=(o,f)=>(noise(s*f+seed,o,seed)-.5)*2,k=1+.16*smooth(noise(s*.5+seed,3,7),.60,.82);return [p[0]+(g(1,.42)+.35*g(4,1.3))*w,p[1]+(g(2,.40)+.3*g(5,1.2))*w*.7,p[2]+(g(3,.42)+.35*g(6,1.3))*w,p[3]*k];});};
  put([[0,-1.2,0,2.25],[0,0,0,FOOT],[.05,1.4,.02,1.62],[.10,2.8,0,1.52],[.06,4.2,0,1.40],[.10,5.4,0,1.05]],{kind:'trunk',tiles:11,k:.7});
  for(const [i,[name,a,reach,height,r,off]] of stems.entries()){
    const q=rng(70+i),c=Math.cos(a),s=Math.sin(a),side=q.in(-.9,.9),n=7,pts=[];
    for(let k=0;k<=n;k++){
      const t=k/n,out=off*.72+(reach-off*.72)*(t**1.35),y=lerp(1.2,height,t**.92),w=side*Math.sin(t*Math.PI*1.25)*1.1;
      pts.push([c*out-s*w,y,s*out+c*w,k===n?.04:r*lerp(1,.10,t**.82)]);
    }
    limbs.push(put(gnarl(pts,.34,i*7.7+2),{raw:true,kind:'limb',name,tiles:r>.8?5:4,k:.55,level:0,seed:i}));
  }
  for(const [i,[name,a,reach,from,end,r]] of lying.entries()){
    const q=rng(170+i),c=Math.cos(a),s=Math.sin(a),n=9,pts=[],wave=q.in(.5,1.0)*q.sign();
    for(let k=0;k<=n;k++){
      const t=k/n,out=.4+(reach-.4)*t,w=wave*Math.sin(t*4.4+i)*1.0*smooth(t,.1,.5);
      // It leaves climbing, sinks under its own age, and turns up to the light at last.
      const y=from+1.5*smooth(t,0,.20)-1.15*smooth(t,.20,.58)+(end-from)*t**3.0;
      pts.push([c*out-s*w,y,s*out+c*w,k===n?.035:r*lerp(1,.13,t**.78)]);
    }
    limbs.push(put(gnarl(pts,.40,i*5.3+40),{raw:true,kind:'limb',name,tiles:3,k:.45,level:0,low:true,seed:20+i}));
  }
  // Teats: where a lying limb is thickest its underside runs down like wax.
  const teats=[];
  for(const l of limbs.filter(l=>l.low)){
    const q=rng(900+l.seed),L=arc(l.pts),many=l.name==='low-s'||l.name==='low-w'?5:3;
    for(let i=0;i<many;i++){
      const at=q.in(1.6,7.6),k=Math.max(1,L.findIndex(v=>v>=at)),p=l.pts[k],long=q.in(.35,1)*(at<5?1.5:.8),r=q.in(.09,.17)*(at<5?1.15:.8),bend=[q.in(-.12,.12),q.in(-.12,.12)];
      put([[p[0],p[1]-p[3]*.35,p[2],r*1.5],[p[0]+bend[0]*.3,p[1]-p[3]-long*.30,p[2]+bend[1]*.3,r*1.05],[p[0]+bend[0]*.7,p[1]-p[3]-long*.68,p[2]+bend[1]*.7,r*.92],[p[0]+bend[0],p[1]-p[3]-long,p[2]+bend[1],r*.42]],{kind:'teat',tiles:1,k:.22,step:.12});
      teats.push([p[0]+bend[0],p[1]-p[3]-long,p[2]+bend[1]]);
    }
  }
  // Fourteen roots: each climbs the foot as a rib and runs out into the water.
  for(let i=0;i<14;i++){
    const q=rng(290+i),a=i/14*TAU+q.in(-.12,.12),reach=q.in(4.6,8.4),r=q.in(.36,.58),pts=[];
    for(const [y,out,s] of [[4.2,1.18,.50],[3.0,1.30,.62],[2.0,1.46,.76],[1.15,1.72,.90],[.48,2.20,1]]){const b=a+.22*(1-(4.2-y)/3.8);pts.push([Math.cos(b)*out,y,Math.sin(b)*out,r*s]);}
    const run=(start,heading,length,thick,wild,seed)=>{
      const out=[],steps=Math.max(4,Math.round(length/.55));let x=start[0],z=start[2],h=heading;
      for(let j=1;j<=steps;j++){const t=j/steps;h+=wild*((noise(j*.7,seed,2)-.5)*1.5+.32*Math.sin(j*.9+seed));x+=Math.cos(h)*length/steps;z+=Math.sin(h)*length/steps;
        const s=thick*lerp(1,.14,t**.66),low=lerp(start[1]*.5,0,smooth(t,0,.45))-s*lerp(.20,.62,smooth(t,.05,.6))-smooth(t,.72,1)*.34+.09*(noise(j*.8,seed,8)-.35);out.push([x,low,z,s]);}
      return out;
    };
    const tail=run(pts.at(-1),a+.02,reach-2.2,r*.92,.34,i*3.1+1);pts.push(...tail);put(pts,{kind:'root',tiles:r>.46?3:2,k:.42,step:.2});
    for(const [n,k] of [[2,.68],[5,.60]]){
      const p=tail[n],e=tail[n-1];if(!p||q()<.2)continue;const h=Math.atan2(p[2]-e[2],p[0]-e[0])+(n%4?1:-1)*(i%2?1:-1)*q.in(.5,.9),fork=run([p[0],p[1]*.5,p[2]],h,q.in(1.6,3.2),p[3]*k,.44,i*5.3+n);
      put([[p[0],p[1]-p[3]*.15,p[2],p[3]*k],...fork],{kind:'root',tiles:1,k:.16,step:.2});
    }
  }
  // Shoots: they leave at a sharp angle and hold it, as this tree's do.
  const grow=(parent,{from,to,gap,angle,share,level,min})=>{
    const L=parent.pts,total=arc(L),long=total.at(-1),q=rng(500+parent.seed*31+level*977+Math.round(long*100));let side=q.sign(),roll=q()*TAU;
    for(let s=from*long;s<to*long;s+=gap(s/long)*q.in(.75,1.3)){
      const i=Math.max(1,total.findIndex(v=>v>=s)),p=L[i],d=unit(sub(L[Math.min(L.length-1,i+1)],L[i-1])),rest=long-s,[x,,z]=frame(d),out=unit([p[0],0,p[2]+.01]);roll+=2.4+q.in(-.5,.5);side=-side;
      const a=angle*q.in(.8,1.2),w=add(mul(x,Math.cos(roll)),z,Math.sin(roll));
      let g=unit(add(add(mul(d,Math.cos(a)),w,Math.sin(a)),[out[0]*.24,level===1?.42:.22,out[2]*.24]));
      if(p[1]<9&&g[1]<.12)g=unit([g[0],Math.abs(g[1])+.32,g[2]]);
      let reach=(rest*share[0]+share[1])*q.in(.74,1.2);const r=Math.max(min,Math.min(p[3]*.60,reach*(level===1?.026:.017))),pts=[[...p.slice(0,3),r*1.25]];let at=p,h=g;const n=level===1?6:4;
      for(let j=1;j<=n;j++){
        h=unit([h[0]+q.in(-.17,.17),h[1]+q.in(-.08,.18)+(level===1?.05:.02),h[2]+q.in(-.17,.17)]);const next=add(at,h,reach/n);
        if(dome(next)>1.03){reach*=.62;h=unit([h[0],h[1]+.25,h[2]]);if(dome(add(at,h,reach/n))>1.10)break;at=add(at,h,reach/n);}else at=next;
        pts.push([...at,lerp(r,level===1?.028:.012,(j/n)**.8)]);
      }
      if(pts.length<4)continue;
      (level===1?second:third).push({pts:curve(pts,level===1?.36:.45).map(v=>[v[0],v[1],v[2],Math.max(.011,v[3])]),level,seed:q()*1e6|0,parent});
    }
  };
  for(const l of limbs)grow(l,{from:l.low?.34:.30,to:.97,gap:t=>lerp(1.75,.95,t),angle:.72,share:[.26,1.5],level:1,min:.045});
  for(const l of [...limbs,...second])grow(l,{from:l.level?.26:.60,to:.99,gap:t=>l.level?lerp(.92,.58,t):.95,angle:.74,share:l.level?[.34,.72]:[.06,1.5],level:2,min:.020});
  for(const s of second)if(s.pts[1][3]>.085){s.kind='branch';s.tiles=s.pts[1][3]>.17?2:1;s.k=.18;s.fused=true;strands.push(s);}
  return {strands,limbs,second,third,teats};
}

export function bark(strands){
  const relief=(x,y,z,r)=>{
    let d=(fbm(x*.62+3,y*.42,z*.62,3)-.5)*.24;const bend=1.4*noise(y*.32,x*.5,z*.5);
    // Corky ridges that run up the foot and wander.
    d+=((1-Math.abs(2*noise(x*1.75+bend,y*.30,z*1.75)-1))**1.6-.35)*.150;
    d+=((1-Math.abs(2*noise(x*4.1+bend*2.,y*.72,z*4.1)-1))**2-.3)*.060;
    return d*Math.min(1,.10+r/.55);
  };
  // One old cleft in the foot, on the side that faces the hill.
  const cleft={k:.22,at:(x,y,z)=>{const a=x-.25-.10*Math.sin(y*2.1),b=y-1.15,c=z+1.95;return (Math.hypot(a/.46,b/1.30,c/.95)-1)*.44+.05*(noise(x*4,y*2,z*4)-.5);}};
  return new Wood(strands,{relief,carve:[cleft]});
}

export async function buildWood(simplifier,targets,h=.09){
  const plan=skeleton(),field=bark(plan.strands),near=(p,r)=>field.near(p,r);
  const raw=largest(meshField((x,y,z,l)=>field.distance(x,y,z,l),near,[[-18.6,-1.2,-16.8],[19.2,30.6,17.2]],h));
  const P=raw.position,cells=new Map(),size=.6,listAt=(x,y,z)=>{const c=[x,y,z].map(v=>Math.floor(v/size)),k=c.join();let l=cells.get(k);if(!l)cells.set(k,l=field.near(c.map(v=>(v+.5)*size),size*.87+.75));return l;};
  for(let i=0;i<P.length;i+=3)for(let k=0;k<2;k++){const l=listAt(P[i],P[i+1],P[i+2]);if(!l.length)continue;const d=field.distance(P[i],P[i+1],P[i+2],l),g=field.gradient(P[i],P[i+1],P[i+2],l);for(let a=0;a<3;a++)P[i+a]-=g[a]*clamp(d,-h*.6,h*.6);}
  const levels=targets.map(([count,error])=>simplifier.simplify(raw.index,P,3,count*3,error,['LockBorder'])[0]);
  return {plan,field,position:P,levels,listAt,raw:raw.index.length/3};
}

// Sprays: place, heading, size, cell, light, shuffled so that any prefix is a thinner crown.
export function sprays(plan){
  const q=rng(4242),list=[],put=(at,d,size)=>list.push({at,d,size});
  for(const s of plan.third){
    const p=s.pts,L=p.length;put(p[L-1],unit(sub(p[L-1],p[Math.max(0,L-3)])),q.in(1.35,1.85));let side=q.sign();
    for(let i=Math.max(1,L*.24|0);i<L-1;i++){if(q()<.24)continue;side=-side;const d=unit(sub(p[i+1],p[i-1])),[x,,z]=frame(d,i*1.9),w=add(mul(x,side),z,q.in(-.8,.8));put(p[i],unit(add(add(mul(d,.85),unit(w),q.in(.5,.9)),[0,.14,0])),q.in(1.10,1.55));}
  }
  for(const s of [...plan.second,...plan.limbs]){const p=s.pts,L=p.length;for(const k of [1,2,4,6])if(p[L-k]&&p[L-k][3]<.09)put(p[L-k],unit(add(sub(p[L-1],p[L-6]??p[0]),[q.in(-.5,.5),.3,q.in(-.5,.5)])),q.in(1.3,1.8));}
  const cell=1.5,grid=new Map(),key=p=>p.map(v=>Math.floor(v/cell)).join();
  for(const s of list){const k=key(add(s.at,s.d,s.size*.5));grid.set(k,(grid.get(k)??0)+s.size);}
  const dirs=[[0,1,0],[.7,.7,0],[-.7,.7,0],[0,.7,.7],[0,.7,-.7],[.9,.2,.3],[-.9,.2,-.3],[.2,.1,.95],[-.2,.1,-.95]].map(unit),cells={full:[0,1,2,2,3],half:[3,4,5],thin:[5,6,7],bare:[7,8]},out=[];
  for(const s of list){
    const c=add(s.at,s.d,s.size*.5);let light=0;for(const d of dirs){let depth=0;for(let k=1;k<7;k++)depth+=grid.get(key(add(c,d,k*cell)))??0;light+=Math.exp(-depth*.055);}light/=dirs.length;
    // It has not begun to let go. Only the very top is thin.
    const leaf=clamp(.92-.22*smooth(c[1],24,30)-1.25*(.50-fbm(c[0]*.2+8,c[1]*.24,c[2]*.2,3))+q.in(-.20,.20)),kind=leaf>.62?'full':leaf>.40?'half':leaf>.2?'thin':'bare';
    const v=lerp(.34,1.0,light)*q.in(.86,1.12),warm=clamp(.5+(fbm(c[0]*.3,c[1]*.3,c[2]*.3+9,2)-.5)*2.4);
    out.push({at:s.at,d:s.d,roll:q()*TAU,size:s.size,cell:q.pick(cells[kind]),tint:mix([v*.88,v*.88,v*.80],[v*1.08,v*1.0,v*.84],warm),keep:q()});
  }
  for(let i=out.length-1;i>0;i--){const j=q()*(i+1)|0;[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
