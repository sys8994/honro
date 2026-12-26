import {add,clamp,curve,lerp,mix,Model,noise,rng,round,smooth,square,sweep,TAU,unit} from './hero-mesh.mjs';

// Long timber that has to meet the ground where it really is: the footbridge
// over the gorge and the woodcutters' chute.
export const ends=[[.875,.125,.112,.112],[.875,.375,.112,.112],[.875,.875,.112,.112]];
export const grey=(v,moss=0)=>mix([v,v*.985,v*.95],[v*.52,v*.66,v*.30],clamp(moss));
export const strand=(m,points,r,turns,tone)=>{
  const path=curve(points,.10),long=[0];for(let i=1;i<path.length;i++)long.push(long[i-1]+Math.hypot(...path[i].map((v,k)=>v-path[i-1][k])));
  for(const k of [0,1])sweep(m,'HR_thatch',path.map((p,i)=>{const a=-long[i]*turns+k*Math.PI;return [p[0]+Math.cos(a)*r*.5,p[1]+Math.sin(a)*r*.5,p[2]+Math.cos(a+1.3)*r*.35];}),{ring:round(5),size:()=>r*.62,uv:(u,l)=>[u*.3+k*.4+l*.3,l*1.2],tint:t=>{const v=tone*(.85+.25*noise(t*30,k,2));return [v,v*.95,v*.84];}});
};

// `link` is the compiler's own row: deck line, width, and the members that are
// solid. Tops of the boards lie on that line; posts and rails wrap theirs.
export function bridgeModel(link,ground,seed=1){
  const {width,length,dir,across,start,endZ,members=[]}=link,m=new Model(),q=rng(9100+seed*17);
  const fall=(endZ[1]-endZ[0])/length,deck=t=>endZ[0]+fall*t,at=(t,u,z)=>[start[0]+dir[0]*t+across[0]*u,deck(t)+z,start[1]+dir[1]*t+across[1]*u];
  // The frame may be left-handed on the map; mirrored pieces keep their skin out.
  const fibre=t=>noise(t*2.3,seed,4);
  // Three pines felled for this, hewn flat where the boards sit, let into the banks.
  for(const [i,[u,r]] of [[-width*.335,.215],[width*.02,.245],[width*.34,.205]].entries()){
    const n=Math.ceil(length/.8)+3,flip=i%2,a=-.75-q()*.35,b=length+.75+q()*.35,s=q()*50;
    const path=Array.from({length:n+1},(_,k)=>{const t=lerp(a,b,k/n),out=Math.max(0,-t,t-length);return at(clamp(t,-.0,length),u,-.105-r-.045*Math.sin(clamp(t/length)*Math.PI)-out*.30).map((v,j)=>v+(j===0?dir[0]:j===2?dir[1]:0)*(t-clamp(t,0,length))+.03*(noise(t*.8+s,j,1)-.5));});
    sweep(m,'HR_pine',path,{ring:round(11),up:[0,1,0],size:t=>r*lerp(1.10,.86,flip?1-t:t),jitter:(t,j)=>(j>=1&&j<=4?.93:1)*(1+.10*(noise(t*length*.9+s,j*1.7,3)-.5)),uv:(w,l)=>[w*2+s,l/.75],
      tint:(t,j)=>grey((j>=1&&j<=5?.50:.34+.10*fibre(t*length))*1.35,.65*smooth(noise(t*5+s,j*.8,6),.50,.75)*(j<6?1:.3)),caps:{name:'HR_old',cell:ends[i%3],tint:grey(.62)}});
  }
  // Split logs, flat side up, laid by hand: no two the same length.
  let t=.02,k=0;
  while(t<length-.06){
    const w=Math.min(q.in(.19,.31),length-t),mid=t+w/2,worn=1-.55*smooth(Math.abs(q()-.5),.2,.5),L=[-width/2-q.in(.02,.17),width/2+q.in(.02,.17)],skew=q.in(-.018,.018),drop=q.in(-.012,.003),v=q.in(.62,.98),s=q()*40,moss=.85*smooth(noise(mid*.9,seed,8),.45,.78);
    const old=q()<.10,half=w/2-q.in(.004,.012),deep=q.in(.075,.115);
    // Cross-section: flat worn top, round belly.
    const ring=[[1,.0],[.94,1],[-.94,1],[-1,.0],[-.72,-.75],[0,-1.05],[.72,-.75]];
    const path=Array.from({length:6},(_,j)=>{const u=lerp(L[0],L[1],j/5);return at(mid+skew*(j-2.5),u,drop-deep*.5+(old?-.004:0)-.010*Math.cos(u/width*2.4));});
    sweep(m,'HR_heart',path,{ring,up:[0,1,0],soft:false,size:()=>[half,deep*.5],jitter:(e,j)=>1+.05*(noise(e*3+s,j,2)-.5),uv:(p,l)=>[p*1.0+s,l*.85+s],
      tint:(e,j)=>{const u=Math.abs(e*2-1),top=j===1||j===2;return grey(v*(top?lerp(.88,1.10,worn*(1-smooth(u,.35,.9)))*(.88+.24*noise(e*4+s,j,1)):.42),moss*(top?smooth(u,.35,.95)*.9+.10:.5));},caps:{name:'HR_old',cell:[...ends[k%3].slice(0,2),.10,.055],tint:grey(v*.78)}});
    t+=w;k++;
  }
  // Trestles where the gorge is deep, each leg down to rock.
  const piers=members.filter(p=>p.kind==='pier'),bents=new Map();
  for(const p of piers){const c=at(p.t+p.l/2,p.u,0),d=deck(p.t+p.l/2),foot=d+p.z,topAt=d+p.z+p.h+.10,splay=Math.sign(p.u)*Math.min(.0,0);
    sweep(m,'HR_pine',[[c[0]+across[0]*splay,foot-.15,c[2]+across[1]*splay],[c[0],lerp(foot,topAt,.5),c[2]],[c[0],topAt,c[2]]],{ring:round(9),up:[dir[0],0,dir[1]],size:e=>lerp(.135,.110,e),jitter:(e,j)=>1+.10*(noise(e*7+c[0],j,2)-.5),uv:(w,l)=>[w+c[0],l/.75],tint:e=>grey(lerp(.42,.66,e),.7*(1-e)),caps:{name:'HR_old',cell:ends[0]}});
    (bents.get(p.t)??bents.set(p.t,[]).get(p.t)).push({c,foot,topAt});}
  for(const p of members.filter(p=>p.kind==='cross')){const e=at(p.t+p.l/2,0,p.z+p.h/2);
    sweep(m,'HR_pine',[-1,0,1].map(s=>add(e,[across[0]*s*(width*.5+.10),0,across[1]*s*(width*.5+.10)])),{ring:round(9),up:[0,1,0],size:()=>.105,uv:(w,l)=>[w+e[0],l/.75],tint:()=>grey(.50,.3),caps:{name:'HR_old',cell:ends[1],tint:grey(.6)}});}
  for(const legs of bents.values())if(legs.length===2&&legs[0].topAt-legs[0].foot>1.6)for(const [a,b] of [[legs[0],legs[1]],[legs[1],legs[0]]]){
    const y0=Math.max(a.foot,b.foot)+.35,y1=Math.min(a.topAt,b.topAt)-.25;for(let y=y0;y+1.0<y1+.6;y+=2.1){const z=Math.min(y+1.9,y1);sweep(m,'HR_heart',[[a.c[0]+dir[0]*.13,y,a.c[2]+dir[1]*.13],[b.c[0]+dir[0]*.13,z,b.c[2]+dir[1]*.13]],{ring:round(6),size:()=>.045,uv:(w,l)=>[w*.4,l],tint:()=>grey(.55,.2),caps:{name:'HR_old',cell:ends[2]}});}
  }
  // Posts, hand-worn rail and rope, only where the map is solid too.
  const posts=members.filter(p=>p.kind==='post'),rails=members.filter(p=>p.kind==='rail');
  for(const p of posts){const s=q()*30,mid=p.t+p.l/2,top=p.h+.04+q.in(-.03,.07),lean=q.in(-.02,.02);
    sweep(m,'HR_heart',[at(mid,p.u,-.36),at(mid+lean*.4,p.u,.2),at(mid+lean,p.u,top)],{ring:round(8),up:[dir[0],0,dir[1]],size:e=>lerp(.074,.058,e),jitter:(e,j)=>1+.12*(noise(e*3+s,j,2)-.5),uv:(w,l)=>[w*.5+s,l*.9],tint:e=>grey(lerp(.52,.84,smooth(e,.25,.6)),.5*(1-smooth(e,.2,.6))),caps:{name:'HR_old',cell:ends[(s|0)%3],tint:grey(.74)}});
    const y=.665;strand(m,Array.from({length:12},(_,j)=>{const a=j/11*TAU*1.9;return at(mid+lean*.7+Math.cos(a)*.082,p.u+Math.sin(a)*.082,y+.05+(j/11-.5)*.09);}),.013,30,.85);}
  for(const side of [-1,1]){
    const run=rails.filter(p=>Math.sign(p.u)===side).sort((a,b)=>a.t-b.t);if(!run.length)continue;
    const inner=run[0].u-side*.075,knots=[];
    for(const p of run)knots.push([p.t,0],[p.t+p.l*.5,-.022+q.in(-.012,.012)]);knots.push([run.at(-1).t+run.at(-1).l,0]);
    const s=q()*40;sweep(m,'HR_heart',curve([at(knots[0][0]-.30,inner,.715),...knots.map(([e,z])=>at(e,inner,.715+z)),at(knots.at(-1)[0]+.30,inner,.70)],.5),{ring:round(8),up:[0,1,0],size:e=>.050-.010*e,jitter:(e,j)=>1+.10*(noise(e*length*1.4+s,j,2)-.5),uv:(w,l)=>[w*.45+s,l*.9],tint:(e,j)=>grey((j<5?.98:.60)*(.86+.2*noise(e*9+s,j,3))),caps:{name:'HR_old',cell:ends[0],tint:grey(.8)}});
    const low=[];for(const p of run){low.push(at(p.t,p.u,.40));low.push(at(p.t+p.l*.5,p.u,.30+q.in(-.03,.03)));}low.push(at(run.at(-1).t+run.at(-1).l,p_u(run),.40));strand(m,low,.017,24,.80);
    // A long pole laid along the ends of the boards keeps them down.
    sweep(m,'HR_pine',Array.from({length:9},(_,j)=>at(lerp(-.15,length+.15,j/8),run[0].u-side*.115,.052+.012*(noise(j*1.7+s,2,2)-.5))),{ring:round(7),up:[0,1,0],size:()=>.050,jitter:(e,j)=>1+.12*(noise(e*8+s,j,2)-.5),uv:(w,l)=>[w+s,l/.75],tint:e=>grey(.60,.7*noise(e*6,s,1)),caps:{name:'HR_old',cell:ends[1]}});
  }
  return m;
}
const p_u=run=>run[0].u;

// Two worn poles down the fall line, let into the hill on sleepers that have
// all but sunk from sight. `run` metres from `xy` along `dir`; every pole bends
// with the slope under it. Where the path crosses (`tread`: 0 to 1) feet have
// packed the earth level with the poles.
export function skidModel({xy,dir,run,gauge=1.5},height,seed=1,tread=()=>0){
  const m=new Model(),q=rng(7700+seed),[dx,dy]=unit([dir[0],dir[1],0]),sx=-dy,sy=dx,at=(t,u,z)=>{const x=xy[0]+dx*t+sx*u,y=xy[1]+dy*t+sy*u;return [x,height(x,y)+z,y];};
  for(let t=.25;t<run;t+=q.in(1.5,2.9)){
    const s=q()*50,wide=gauge/2+q.in(.16,.42),lift=q.in(-.098,-.060)-.05*tread(xy[0]+dx*t,xy[1]+dy*t),skew=q.in(-.16,.16);
    sweep(m,'HR_pine',[-1,-.5,0,.5,1].map(k=>at(t+skew*k,wide*k+q.in(-.02,.02),lift+(Math.abs(k)===1?-.03:0))),{ring:round(8),up:[0,1,0],size:()=>q.in(.088,.10),jitter:(e,j)=>1+.10*(noise(e*4+s,j,2)-.5),uv:(w,l)=>[w+s,l/.75],tint:e=>grey(.70*(1-.35*smooth(Math.abs(e*2-1),.5,.9)),.35*noise(e*4,s,1)),caps:{name:'HR_old',cell:ends[(s|0)%3],tint:grey(.66)}});
    if(q()<.30)for(const k of [-1,1]){const f=at(t+.13,k*(gauge/2+.14),-.25),h=at(t+.15,k*(gauge/2+.15),.13);sweep(m,'HR_heart',[f,h],{ring:round(5),size:()=>.026,uv:(w,l)=>[w*.3+s,l],tint:()=>grey(.72),caps:{name:'HR_old',cell:ends[0]}});}
  }
  for(const side of [-1,1]){
    for(let t=-.35-q()*.6,k=0;t<run-.4;k++){
      const L=Math.min(q.in(4.2,5.6),run+.35-t),s=q()*50,n=Math.max(3,Math.ceil(L/.42)),shift=q.in(-.035,.035)+(k%2?.045:-.045)*side;
      sweep(m,'HR_heart',Array.from({length:n+1},(_,i)=>{const e=i/n;return at(t+L*e,side*gauge/2+shift+.07*(noise(e*3+s,1,1)-.5),-.010-.034*noise(e*4+s,3,1)-.086*tread(xy[0]+dx*(t+L*e),xy[1]+dy*(t+L*e))+(e<.06?-.02:0));}),{ring:round(10),up:[0,1,0],size:e=>lerp(.108,.086,e),jitter:(e,j)=>(j===2||j===3?.94:1)*(1+.16*(noise(e*L*1.3+s,j,2)-.5)),uv:(w,l)=>[w*.62+s,l*.8+s],
        // Sixty winters of logs have polished the crown of the pole.
        tint:(e,j)=>{const top=j>=1&&j<=4;return top?mix(grey(1.02),[1.12,.94,.72],.6+.3*noise(e*7+s,j,3)):grey(.62*(.8+.3*noise(e*5+s,j,2)),.15);},caps:{name:'HR_old',cell:ends[k%3],tint:grey(.9)}});
      t+=L-.32;
    }
  }
  return m;
}
