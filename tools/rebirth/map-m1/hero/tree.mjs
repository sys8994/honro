// The sacred zelkova of the crest. One authored figure: a fluted trunk on
// rock, a great arm reaching west over the trail, a crown thinned by autumn.
import {add,bakeAO,clamp,cross,curve,dot,fbm,frame,len,lerp,mix,mul,Model,noise,Rays,rng,smooth,sub,sweep,round,TAU,unit} from './kit.mjs';
import {largest,meshField,smin,Wood} from './sdf.mjs';
import {boulder} from './stones.mjs';

const R=rng(7340);
// ---------------------------------------------------------------- the figure
const trunk=[[-.15,-.8,.05,1.55],[-.05,0,.02,1.34],[.10,1.0,0,1.14],[.22,2.0,-.04,1.08],[.28,2.9,-.06,1.10],[.30,3.5,-.05,.98]];
const primaries=[
  // The arm over the trail: sinks under its own age, then turns up again.
  {name:'arm',tiles:4,pts:[[.05,2.7,.05,.72],[-1.0,4.1,.40,.56],[-2.5,4.85,.95,.47],[-3.7,5.32,.86,.42],[-5.1,5.02,1.16,.37],[-6.5,4.92,1.02,.30],[-7.7,5.55,.55,.23],[-8.8,5.95,.85,.17],[-9.8,7.0,.62,.10],[-10.7,7.9,.86,.04]]},
  {name:'west',tiles:4,pts:[[.10,3.0,-.15,.66],[-.62,4.8,-.62,.52],[-1.75,6.4,-.42,.43],[-2.05,8.0,-.85,.34],[-3.05,9.7,-.40,.26],[-3.15,11.5,-.75,.18],[-4.15,13.0,-.25,.11],[-4.4,14.9,-.45,.035]]},
  {name:'lead',tiles:4,pts:[[.40,3.1,-.05,.70],[1.05,5.0,.22,.57],[.82,6.8,-.05,.47],[1.62,8.5,.30,.37],[1.35,10.4,-.15,.28],[2.15,12.2,-.35,.20],[1.85,14.2,.05,.12],[2.35,16.3,-.10,.035]]},
  {name:'east',tiles:4,pts:[[.55,2.9,.15,.64],[1.85,4.55,.50,.48],[3.15,5.35,1.05,.40],[4.55,6.35,.75,.32],[5.8,6.42,.20,.25],[7.1,7.55,.55,.18],[8.2,8.0,.25,.11],[9.3,9.6,.55,.035]]},
  {name:'south',tiles:3,pts:[[.25,3.0,.50,.52],[.62,4.9,1.75,.38],[.05,6.5,2.75,.30],[.60,7.7,4.0,.22],[.15,9.0,5.1,.15],[.75,10.1,6.3,.09],[.5,11.6,6.9,.035]]},
  {name:'north',tiles:3,pts:[[.15,3.0,-.55,.54],[-.15,5.1,-1.85,.40],[.65,6.9,-3.0,.31],[.25,8.7,-4.4,.22],[1.0,10.2,-5.5,.14],[.8,12.4,-6.9,.035]]},
  // Forks of the leaders close the dome between the great limbs.
  {name:'west2',tiles:3,pts:[[-1.45,6.0,-.45,.36],[-2.75,7.3,.15,.27],[-4.15,8.2,-.35,.215],[-5.3,9.6,.15,.16],[-6.8,10.4,-.30,.105],[-7.7,12.0,.05,.035]]},
  {name:'west3',tiles:3,pts:[[-.85,5.3,-.55,.33],[-1.75,6.5,1.05,.25],[-3.0,7.5,2.35,.19],[-3.7,9.0,3.5,.13],[-5.0,9.9,4.4,.08],[-5.4,11.3,4.7,.03]]},
  {name:'east2',tiles:3,pts:[[1.0,5.6,.10,.38],[2.35,7.2,-.50,.285],[3.55,8.3,-.15,.225],[4.55,9.9,-.75,.16],[6.0,10.8,-.45,.105],[6.6,12.6,-.75,.035]]},
  {name:'east3',tiles:3,pts:[[.95,6.0,.05,.32],[1.95,7.3,1.35,.24],[3.3,8.4,2.25,.185],[4.0,10.0,3.1,.125],[5.2,10.9,4.0,.075],[5.4,12.3,4.2,.03]]},
];
// A great limb fell in some storm; the collar has grown half over the hollow.
const stub={tiles:3,pts:[[.75,2.45,.62,.46],[1.28,3.02,1.22,.41],[1.58,3.24,1.55,.39],[1.74,3.33,1.72,.31]]};
// A wide dome, notched: old crowns are several crowns.
const crown=(p)=>{const x=p[0]-.2,z=p[2]+.1,y=p[1]-6.4,a=Math.atan2(z,x),lobe=1+.09*Math.sin(a*3+.8)+.06*Math.sin(a*5+y*.7)+.05*Math.sin(y*1.7+a*2);return Math.sqrt((x/11)**2+(z/8.4)**2+(y>0?(y/10.3)**2:(y/2.6)**2))/lobe;};

export function skeleton(){
  const strands=[];
  const put=(pts,o)=>{const s={pts:(o.raw?pts:curve(pts,o.step??.22)).map(p=>[p[0],p[1],p[2],Math.max(.012,p[3])]),...o};strands.push(s);return s;};
  // Old wood turns where a twin once broke away, and swells at the scar.
  const gnarl=(pts,amount,seed)=>{let s=0;return curve(pts,.2).map((p,i,a)=>{if(i)s+=len(sub(p,a[i-1]));const w=smooth(s,.6,2)*amount*Math.min(1,p[3]*4.5),g=(o,f)=>(noise(s*f+seed,o,seed)-.5)*2,k=1+.20*smooth(noise(s*.85+seed,3,7),.58,.80)-.07*g(4,1.4);return [p[0]+(g(1,.62)*.75+g(11,1.7)*.30)*w,p[1]+(g(2,.62)*.6+g(12,1.7)*.26)*w,p[2]+(g(5,.62)*.75+g(15,1.7)*.30)*w,p[3]*k];});};
  put(trunk,{kind:'trunk',tiles:8,k:.5});
  // Rocks first: the roots are led over them.
  const rocks=[{at:[1.75,-.10,1.55],size:[.95,.72,.80],seed:3},{at:[-1.95,-.16,1.30],size:[1.15,.66,.85],seed:5},{at:[-1.7,-.12,-1.75],size:[.9,.75,1.0],seed:8},{at:[2.35,-.20,-.75],size:[.85,.62,1.05],seed:9},{at:[.10,-.24,2.75],size:[.72,.46,.62],seed:12},{at:[-3.3,-.28,.15],size:[.62,.50,.66],seed:14}];
  const over=(x,z)=>{let h=-1;for(const r of rocks){const u=((x-r.at[0])/r.size[0])**2+((z-r.at[2])/r.size[2])**2;if(u<1)h=Math.max(h,r.at[1]+r.size[1]*Math.sqrt(1-u)*.92);}return h;};
  // Ten buttresses. Each climbs the trunk as a flute and runs out as a root.
  const roots=[[.42,5.6,.50],[.98,3.9,.38],[1.52,6.0,.47],[2.18,4.4,.42],[2.72,6.6,.52],[3.42,4.3,.40],[4.05,5.4,.46],[4.72,4.0,.38],[5.25,5.3,.48],[5.86,4.4,.40]];
  for(const [i,[a,reach,r]] of roots.entries()){
    const q=rng(90+i),bend=q.in(-.42,.42),pts=[],twist=.30;
    for(const [y,out,s] of [[3.35,.86,.42],[2.5,.86,.52],[1.6,.92,.66],[.95,1.06,.86],[.42,1.36,.98]]){const b=a+twist*(1-(3.35-y)/2.9)*.9;pts.push([.2*smooth(y,0,2.6)+Math.cos(b)*out,y,Math.sin(b)*out,r*s]);}
    const run=(start,heading,length,thick,wild,seed)=>{
      const out=[],steps=Math.max(4,Math.round(length/.48));let x=start[0],z=start[2],h=heading;
      for(let j=1;j<=steps;j++){
        const t=j/steps;h+=wild*((noise(j*.8,seed,2)-.5)*1.5+.35*Math.sin(j*1.1+seed));x+=Math.cos(h)*length/steps;z+=Math.sin(h)*length/steps;
        const s=thick*lerp(1,.12,t**.62),ride=over(x,z),low=lerp(start[1]*.45,0,smooth(t,0,.42))-s*lerp(.25,.62,smooth(t,.05,.5))-smooth(t,.78,1)*.22+.075*(noise(j*.9,seed,8)-.35);
        out.push([x,Math.max(low,ride>-.9?ride+s*.12:-9),z,s]);
      }
      return out;
    };
    const tail=run(pts.at(-1),a+.03,reach-1.36,r*.90,.42,i*3.1+1);pts.push(...tail);
    put(pts,{kind:'root',tiles:r>.44?3:2,k:.34,step:.16});
    // They part again and again, thinner each time, and go under.
    for(const [n,k] of [[2,.70],[4,.62],[6,.55]]){
      const p=tail[n],e=tail[n-1];if(!p||q()<.18)continue;const side=(n%4?1:-1)*(i%2?1:-1),h=Math.atan2(p[2]-e[2],p[0]-e[0])+side*q.in(.55,.95);
      const fork=run([p[0],p[1]*.5,p[2]],h,q.in(1.2,2.5),p[3]*k,.5,i*5.3+n);
      put([[p[0],p[1]-p[3]*.15,p[2],p[3]*k],...fork],{kind:'root',tiles:1,k:.13,step:.16});
    }
  }
  const limbs=[];
  for(const [i,b] of primaries.entries())limbs.push(put(gnarl(b.pts,.24,i*7.7+2),{raw:true,kind:'limb',name:b.name,tiles:b.tiles,k:i<6?.40:.22,level:0,seed:i}));
  put(stub.pts,{kind:'stub',tiles:3,k:.30});
  // Second order: alternate, zigzag, turning to the light.
  const second=[],third=[];
  const grow=(parent,{from,to,gap,angle,share,level,min})=>{
    const L=parent.pts,total=arc(L),q=rng(500+parent.seed*31+level*977+Math.round(total[total.length-1]*100));let side=q.sign(),roll=q()*TAU;
    for(let s=from*total.at(-1);s<to*total.at(-1);s+=gap(s/total.at(-1))*q.in(.72,1.3)){
      const i=Math.max(1,total.findIndex(v=>v>=s)),p=L[i],d=unit(sub(L[Math.min(L.length-1,i+1)],L[i-1])),t=s/total.at(-1),rest=total.at(-1)-s;
      const [x,,z]=frame(d),out=unit([p[0]-.2,.0,p[2]+.05]);roll+=2.4+q.in(-.5,.5);side=-side;
      const a=angle*q.in(.75,1.25),w=add(mul(x,Math.cos(roll)),z,Math.sin(roll));
      let g=unit(add(add(mul(d,Math.cos(a)),w,Math.sin(a)),[out[0]*.22,level===1?.34:.12,out[2]*.22]));
      if(p[1]<6.4&&g[1]<.05)g=unit([g[0],Math.abs(g[1])+.25,g[2]]);
      let reach=(rest*share[0]+share[1])*q.in(.72,1.2);const r=Math.max(min,Math.min(p[3]*.62,reach*(level===1?.034:.021)));
      const pts=[[...p.slice(0,3),r*1.25]];let at=p,h=g;const n=level===1?6:5;
      for(let j=1;j<=n;j++){
        h=unit([h[0]+q.in(-.30,.30),h[1]+q.in(-.16,.24)+(level===1?.05:.0),h[2]+q.in(-.30,.30)]);
        const next=add(at,h,reach/n);if(crown(next)>1.04){reach*=.6;h=unit([h[0],h[1]+.3,h[2]]);if(crown(add(at,h,reach/n))>1.12)break;at=add(at,h,reach/n);}else at=next;
        pts.push([...at,lerp(r,level===1?.022:.010,(j/n)**.8)]);
      }
      if(pts.length<4)continue;
      const row={pts:curve(pts,level===1?.24:.30).map(v=>[v[0],v[1],v[2],Math.max(.009,v[3])]),level,seed:q()*1e6|0,parent};
      (level===1?second:third).push(row);
    }
  };
  for(const l of limbs)grow(l,{from:l.name==='arm'?.36:/\d/.test(l.name)?.24:.42,to:.97,gap:t=>lerp(1.05,.50,t),angle:.84,share:[.36,.85],level:1,min:.030});
  for(const l of [...limbs,...second])grow(l,{from:l.level?.24:.55,to:.98,gap:t=>l.level?lerp(.52,.30,t):.52,angle:.80,share:l.level?[.44,.34]:[.10,.95],level:2,min:.014});
  // Stout secondaries join the living mass; the rest are drawn as rods.
  for(const s of second)if(s.pts[1][3]>.058){s.kind='branch';s.tiles=s.pts[1][3]>.12?2:1;s.k=.13;s.fused=true;strands.push(s);}
  return {strands,limbs,second,third,rocks};
}
const arc=L=>{const s=[0];for(let i=1;i<L.length;i++)s.push(s[i-1]+len(sub(L[i],L[i-1])));return s;};

const burls=[[-.98,1.15,.62,.30],[1.22,1.9,.30,.26],[.35,2.35,.98,.24],[-.72,2.5,-.72,.33],[1.0,.95,.95,.22],[-3.4,4.72,1.02,.24],[2.35,4.62,.55,.22],[.95,6.1,.45,.24],[-1.5,6.0,-.35,.22]];
export function bark(strands){
  const relief=(x,y,z,r)=>{
    let d=(fbm(x*.95+3,y*.75,z*.95,3)-.5)*.15;
    const low=1-smooth(Math.hypot(x,z),2.2,4.5)*.55,bend=1.6*noise(y*.55,x*.8,z*.8);
    d+=((1-Math.abs(2*noise(x*2.7+bend,y*.50,z*2.7)-1))**1.6-.35)*.105*low;
    d+=((1-Math.abs(2*noise(x*6.3+bend*2.,y*1.15,z*6.3)-1))**2-.3)*.042;
    d+=(noise(x*9,y*3.2,z*9)-.5)*.030;
    d*=Math.min(1,.10+r/.34);
    for(const [a,b,c,r] of burls){const q=Math.hypot(x-a,(y-b)*1.1,z-c);if(q<r*2)d+=r*.62*(1-smooth(q,r*.25,r*1.5))*(.8+.5*noise(x*8,y*8,z*8));}
    return d;
  };
  // The hollow where offerings were once left, with a swollen lip.
  const hollow={k:.16,at:(x,y,z)=>{const a=(x+.62)*.86-(z-1.10)*.18,b=y-1.62-.10*Math.sin(x*5),c=(z-1.02)*.95+(x+.62)*.25;return (Math.hypot(a/.24,b/.62,c/.62)-1)*.24+.03*(noise(x*6,y*3,z*6)-.5);}};
  const torn={k:.07,at:(x,y,z)=>{
    const a=x-1.86,b=y-3.44,c=z-1.86,t=a*.62+b*.44+c*.65,r=Math.hypot(a-t*.62,b-t*.44,c-t*.65);
    return Math.max(Math.abs(t+.10)-.52,r-.225+.05*noise(x*7,y*7,z*7));
  }};
  return new Wood(strands,{relief,carve:[hollow,torn]});
}

export async function buildWood(simplifier,targets,h=.05){
  const plan=skeleton(),field=bark(plan.strands);
  const near=(p,r)=>field.near(p,r),raw=largest(meshField((x,y,z,l)=>field.distance(x,y,z,l),near,[[-11.6,-1,-8.6],[10.6,17,8.6]],h));
  // Settle the vertices on the true surface.
  const P=raw.position,cells=new Map(),listAt=(x,y,z)=>{const k=Math.floor(x/.4)+','+Math.floor(y/.4)+','+Math.floor(z/.4);let l=cells.get(k);if(!l)cells.set(k,l=field.near([(Math.floor(x/.4)+.5)*.4,(Math.floor(y/.4)+.5)*.4,(Math.floor(z/.4)+.5)*.4],1.1));return l;};
  for(let i=0;i<P.length;i+=3)for(let k=0;k<2;k++){const l=listAt(P[i],P[i+1],P[i+2]),d=field.distance(P[i],P[i+1],P[i+2],l),g=field.gradient(P[i],P[i+1],P[i+2],l);for(let a=0;a<3;a++)P[i+a]-=g[a]*clamp(d,-h*.6,h*.6);}
  const levels=[];
  for(const [count,error] of targets){
    let index=simplifier.simplify(raw.index,P,3,count*3,error,['LockBorder'])[0];
    levels.push(index);
  }
  return {plan,field,position:P,levels,listAt,raw:raw.index.length/3};
}

// Two bark projections per triangle: its own limb and the one it melts into.
export function dressWood(model,name,{field,position,index,listAt,tint}){
  const made=new Map(),part=model.part(name);part.extra.TEXCOORD_1={data:[],type:'VEC2'};part.extra._BLEND={data:[],type:'SCALAR'};
  const at=i=>[position[i*3],position[i*3+1],position[i*3+2]];
  const ranks=new Map(),rank=i=>{let r=ranks.get(i);if(!r){const p=at(i),l=listAt(...p),ids=[...new Set(l.map(k=>field.who[k]))];r=ids.map(id=>[id,field.bark(id,p,l)]).filter(v=>v[1].d<1.2).sort((a,b)=>a[1].d-b[1].d);ranks.set(i,r);}return r;};
  for(let i=0;i<index.length;i+=3){
    const tri=[index[i],index[i+1],index[i+2]],score=new Map();
    for(const v of tri)for(const [id,b] of rank(v).slice(0,6))score.set(id,(score.get(id)??0)+Math.exp(-Math.max(0,b.d)/.10));
    const lists=tri.map(v=>listAt(...at(v))),corner=tri.map(at);
    // Bark that would have to stretch or smear here gives way to its neighbour.
    if(score.size>1)for(const [id,w] of [...score].sort((a,b)=>b[1]-a[1]).slice(0,5)){
      const f=tri.map((v,k)=>field.bark(id,corner[k],lists[k])),e=sub(corner[1],corner[0]),g=sub(corner[2],corner[0]),turnTo=q=>q-Math.round(q/f[0].tiles)*f[0].tiles;
      const x=len(e),ux=mul(e,1/(x||1)),y1=dot(g,ux),y2=Math.sqrt(Math.max(1e-10,dot(g,g)-y1*y1)),a=[turnTo(f[1].turn-f[0].turn)/x,(f[1].flow-f[0].flow)/x],b=[(turnTo(f[2].turn-f[0].turn)-a[0]*y1)/y2,(f[2].flow-f[0].flow-a[1]*y1)/y2];
      const s=a[0]**2+a[1]**2+b[0]**2+b[1]**2,det=Math.abs(a[0]*b[1]-a[1]*b[0]),low=Math.sqrt(Math.max(0,(s-Math.sqrt(Math.max(0,s*s-4*det*det)))/2));
      score.set(id,w*clamp(low/.62,.02,1)**1.6);
    }
    const [A,B]=[...score].sort((a,b)=>b[1]-a[1]).map(v=>v[0]),second=B??A;
    const fa=tri.map((v,k)=>field.bark(A,at(v),lists[k])),fb=tri.map((v,k)=>field.bark(second,at(v),lists[k]));
    const fix=f=>{const base=f[0].turn;return f.map(q=>q.turn-Math.round((q.turn-base)/q.tiles)*q.tiles);};
    const ta=fix(fa),tb=fix(fb),ids=tri.map((v,k)=>{
      const wa=Math.exp(-Math.max(0,fa[k].d)/.10),wb=A===second?0:Math.exp(-Math.max(0,fb[k].d)/.10)*Math.min(1,score.get(second)/score.get(A)*2),w=clamp(wb/(wa+wb||1)),key=[v,A,second,Math.round(ta[k]*64),Math.round(tb[k]*64)].join();
      let id=made.get(key);
      if(id===undefined){
        const p=at(v),n=field.gradient(...p,lists[k],.028);
        id=model.vertex(name,p,n,[ta[k]+A*.37,fa[k].flow],tint(p,n,field.strands[A]));part.extra.TEXCOORD_1.data.push(tb[k]+second*.37,fb[k].flow);part.extra._BLEND.data.push(w);made.set(key,id);
      }
      return id;
    });
    if(ids[0]!==ids[1]&&ids[1]!==ids[2]&&ids[0]!==ids[2])part.index.push(...ids);
  }
  return model;
}
export {trunk,primaries,crown};
