// Felled pines let go at the head of a chute. Rigid cylinders on the battle's
// own collision surface, stepped at the HPX tick, no randomness: the same pile
// on the same ground always ends the same way.
//
// Vectors are [x east, up, y south] so a row can be drawn without conversion.
const GRAVITY=9.81,SUBSTEPS=4,PASSES=5;
export const LOG_TICK=1/30;
// Rolling time the turn may wait for, and the grace a log still in the air gets.
export const ROLL_LIMIT=6,AIR_LIMIT=7.4;
const DENSITY=690;               // green pine, kg/m³
const GRIP=.62,REST=.24;         // bark on earth
const STATIONS=[-.94,-.47,0,.47,.94];

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
const length=a=>Math.sqrt(dot(a,a));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const grain=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
const seedOf=id=>{let h=7;for(const c of id)h=(h*31+c.charCodeAt(0))%99991;return h;};

// The stack in its own frame: x along the logs, y up, z downhill. Both the
// standing model and the first tick read this one table.
export const BEARER=.10;
export function pileLayout(count=7,seed=0){
  let base=2;
  while(base*3-3<count&&base*2-1<count)base++;
  const logs=[];
  for(let i=0;i<count;i++){
    const r=.166+.034*grain(seed+i*3.1);
    logs.push({r,l:1.52+.11*grain(seed+i*7.7),x:.16*(grain(seed+i*5.3)-.5),spin:6.283*grain(seed+i*2.9),flip:grain(seed+i*4.1)<.5});
  }
  let row=[],below=null,i=0;
  while(i<count){
    const n=Math.min(below?below.length-1:base,count-i),here=[];
    if(!below){
      let z=0;
      for(let k=0;k<n;k++){
        const log=logs[i+k];
        if(k)z+=2*Math.sqrt(log.r*logs[i+k-1].r)+.004;
        log.z=z;log.y=BEARER+log.r;here.push(log);
      }
      const mid=(here[0].z-here[0].r+here[n-1].z+here[n-1].r)/2;
      for(const log of here)log.z-=mid;
    }else{
      // A short last row lies against the downhill stakes.
      const first=below.length-1-n;
      for(let k=0;k<n;k++){
        const log=logs[i+k],a=below[first+k],b=below[first+k+1];
        const ra=a.r+log.r+.002,rb=b.r+log.r+.002,dz=b.z-a.z,dy=b.y-a.y,d=Math.hypot(dz,dy);
        const along=(d*d+ra*ra-rb*rb)/(2*d),rise=Math.sqrt(Math.max(0,ra*ra-along*along));
        log.z=a.z+dz*along/d-dy*rise/d;log.y=a.y+dy*along/d+dz*rise/d;here.push(log);
      }
    }
    here.forEach(log=>{log.level=row.length;});
    row.push(here);below=here;i+=n;
  }
  const depth=Math.max(...logs.map(l=>Math.abs(l.z)+l.r)),height=Math.max(...logs.map(l=>l.y+l.r));
  return {logs,depth,height};
}
export const pileSeed=id=>seedOf(id)%97;

// The bodies of one site: a stack of logs, or one boulder on its wedge, at the
// size the placement was given.
export function siteLayout(site){
  const k=site.scale??1;
  if(site.boulder){
    const r=site.boulder.r*k,l=site.boulder.l*k;
    return {logs:[{r,l,x:0,y:r+.10*k,z:0,spin:0,level:1}],depth:r,height:2*r};
  }
  const made=pileLayout(site.count,pileSeed(site.id));
  return k===1?made:{logs:made.logs.map(o=>({...o,r:o.r*k,l:o.l*k,x:o.x*k,y:o.y*k,z:o.z*k})),depth:made.depth*k,height:made.height*k};
}

const turn=(yaw,[x,y,z])=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [c*x+s*z,y,c*z-s*x];};
function axisOf([x,y,z,w]){return [1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)];}
function product([ax,ay,az,aw],[bx,by,bz,bw]){
  return [aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz];
}
export function pilePose(site,log){
  const p=turn(site.yaw,[log.x,log.y,log.z]);
  const h=site.yaw/2,k=log.spin/2,q=product([0,Math.sin(h),0,Math.cos(h)],[Math.sin(k),0,0,Math.cos(k)]);
  return {p:[site.x+p[0],site.z+p[1],site.y+p[2]],q};
}
// site: {id,x,y,z,yaw,count}. The first tick starts from the drawn stack.
export function releasePile(site){
  const seed=pileSeed(site.id),{logs}=siteLayout(site);
  const out=turn(site.yaw,[0,0,1]);
  return {t:0,bumps:[],logs:logs.map((log,i)=>{
    const {p,q}=pilePose(site,log),jitter=grain(seed+i*9.7);
    // The rope parts and the upper rows push the lower ones out.
    const go=1.75+.6*log.level+.55*jitter,skew=.34*(grain(seed+i*6.1)-.5);
    return {p,q,v:[out[0]*go,.25*log.level,out[2]*go],w:[0,skew,0],still:0};
  })};
}

const bodyOf=(shape,row)=>{
  const mass=Math.PI*shape.r**2*2*shape.l*DENSITY;
  return {row,r:shape.r,l:shape.l,mass,a:axisOf(row.q),
    ia:2/(mass*shape.r**2),it:12/(mass*(3*shape.r**2+4*shape.l**2))};
};
const turnBy=(b,x)=>mix([x[0]*b.it,x[1]*b.it,x[2]*b.it],b.a,dot(b.a,x)*(b.ia-b.it));
const speedAt=(b,o)=>{const c=cross(b.row.w,o);return [b.row.v[0]+c[0],b.row.v[1]+c[1],b.row.v[2]+c[2]];};
const give=(b,o,n)=>{const c=cross(o,n);return 1/b.mass+dot(cross(turnBy(b,c),o),n);};
function push(b,o,j){
  const {row}=b;
  row.v=mix(row.v,j,1/b.mass);
  row.w=mix(row.w,turnBy(b,cross(o,j)),1);
}

function bearing(b,station,normal){
  // Contact on the round flank; a log standing on its end meets it at the rim.
  const along=dot(b.a,normal),side=mix(normal,b.a,-along),s=length(side);
  return mix([b.a[0]*station,b.a[1]*station,b.a[2]*station],side,s>1e-4?-b.r/s:0);
}
function between(a,b){
  // Closest points of the two axes; side by side they meet mid-overlap.
  const d=mix(a.row.p,b.row.p,-1),k=dot(a.a,b.a),da=dot(a.a,d),db=dot(b.a,d),den=1-k*k;
  let s=den>.02?clamp((k*db-da)/den,-a.l,a.l):
    clamp((Math.max(-a.l,-da-b.l)+Math.min(a.l,b.l-da))/2,-a.l,a.l);
  const t=clamp(k*s+db,-b.l,b.l);
  s=clamp(k*t-da,-a.l,a.l);
  const gap=mix(mix(mix(a.row.p,a.a,s),b.row.p,-1),b.a,-t),dist=length(gap);
  if(dist>=a.r+b.r+.01)return null;
  const n=dist>1e-5?gap.map(v=>v/dist):[0,1,0];
  return {n,depth:a.r+b.r-dist,oa:mix(a.a.map(v=>v*s),n,-a.r),ob:mix(b.a.map(v=>v*t),n,b.r)};
}

// One 1/30 s tick. `ground`: {floor(x,y,ceiling), wall(from,to,radius), water(x,y,ceiling), low}.
// `meet(log,index)` lets the battle put its actors and props in the way.
export function stepLogs(state,shapes,ground,{meet,touch}={}){
  state.t+=LOG_TICK;
  const late=state.t-ROLL_LIMIT+1.9;
  // Brush, ruts and the lie of the ground win in the end.
  const drag=late>0?1+late*7:Math.min(1,.45+state.t*.3),h=LOG_TICK/SUBSTEPS;
  const bodies=[];
  for(const [i,row] of state.logs.entries()){
    if(row.gone||row.still>=12)continue;
    const b=bodyOf(shapes[i],row);b.i=i;b.planes=[];b.load=0;
    bodies.push(b);
  }
  const fixed=state.logs.map((row,i)=>row.still>=12&&!row.gone?Object.assign(bodyOf(shapes[i],row),{i}):null).filter(Boolean);
  for(const b of bodies){
    const {row}=b,speed=length(row.v)+length(row.w)*b.l*.5;
    for(const s of STATIONS){
      const o=[b.a[0]*s*b.l,b.a[1]*s*b.l,b.a[2]*s*b.l],v=speedAt(b,o),c=mix(row.p,o,1);
      const next=mix(c,v,LOG_TICK);
      const floor=ground.floor(next[0],next[2],Math.max(c[1],next[1])+.34);
      if(floor)b.planes.push({s:s*b.l,q:floor.point,n:floor.normal,face:floor});
      if(speed>.5&&s!==STATIONS[1]&&s!==STATIONS[3]){
        const wall=ground.wall(c,next,b.r*.86);
        if(wall){
          b.planes.push({s:s*b.l,q:wall.point,n:wall.normal,face:wall,wall:true});
        }
      }
    }
    const pool=ground.water(row.p[0],row.p[2],row.p[1]+2.2);
    b.pool=pool>row.p[1]-b.r-.6?pool:undefined;
  }
  if(meet)for(const b of bodies)meet(b);
  const hit=new Set();
  for(let step=0;step<SUBSTEPS;step++){
    const contacts=[];
    for(const b of bodies){
      const {row}=b;
      b.a=axisOf(row.q);b.load=0;
      row.v[1]-=GRAVITY*h;
      if(b.pool!==undefined){
        const under=clamp((b.pool-row.p[1]+b.r)/(2*b.r),0,1);
        row.v[1]+=GRAVITY*1.42*under*h;
        const slow=1-h*3.1*under,soft=1-h*2.4*under;
        row.v=[row.v[0]*slow,row.v[1]*slow,row.v[2]*slow];row.w=[row.w[0]*soft,row.w[1]*soft,row.w[2]*soft];
      }
      for(const plane of b.planes){
        const {s,q,n}=plane,o=bearing(b,s,n),at=mix(row.p,o,1);
        const depth=dot(mix(q,at,-1),n);
        if(depth<=-.012||depth>.7)continue;
        const v=speedAt(b,o),vn=dot(v,n);
        contacts.push({b,o,n,plane,depth,jn:0,jt:[0,0,0],kn:give(b,o,n),
          goal:Math.max(vn<-.7?-vn*REST:0,Math.min(1.6,Math.max(0,depth-.008)*9)),first:vn});
      }
    }
    for(let i=0;i<bodies.length;i++){
      for(let j=i+1;j<bodies.length;j++)pair(bodies[i],bodies[j]);
      for(const still of fixed)pair(bodies[i],still,true);
    }
    function pair(a,b,held=false){
      const near=mix(a.row.p,b.row.p,-1);
      if(dot(near,near)>(a.l+b.l+.5)**2)return;
      const hit=between(a,b);
      if(!hit)return;
      const {n,oa,ob,depth}=hit,vn=dot(mix(speedAt(a,oa),speedAt(b,ob),-1),n);
      contacts.push({b:a,other:held?null:b,o:oa,oo:ob,n,depth,jn:0,jt:[0,0,0],
        kn:give(a,oa,n)+(held?0:give(b,ob,n)),first:vn,
        goal:Math.max(vn<-.7?-vn*REST:0,Math.min(1.2,Math.max(0,depth-.006)*8))});
      if(held&&vn<-1.2)b.row.still=0;
    }
    for(let pass=0;pass<PASSES;pass++)for(const c of contacts){
      const {b,other,o,oo,n}=c;
      let v=speedAt(b,o);
      if(other)v=mix(v,speedAt(other,oo),-1);
      const vn=dot(v,n),jn=Math.max(0,c.jn+(c.goal-vn)/c.kn),dn=jn-c.jn;
      c.jn=jn;
      if(dn){push(b,o,[n[0]*dn,n[1]*dn,n[2]*dn]);if(other)push(other,oo,[-n[0]*dn,-n[1]*dn,-n[2]*dn]);}
      v=speedAt(b,o);
      if(other)v=mix(v,speedAt(other,oo),-1);
      const vt=mix(v,n,-dot(v,n)),slide=length(vt);
      if(slide<1e-4)continue;
      const tangent=[vt[0]/slide,vt[1]/slide,vt[2]/slide];
      const kt=give(b,o,tangent)+(other?give(other,oo,tangent):0);
      const mu=(other?.12:GRIP)*Math.min(1.6,drag),before=c.jt;
      let jt=mix(before,tangent,-slide/kt);
      const size=length(jt),cap=mu*c.jn;
      if(size>cap)jt=[jt[0]*cap/size,jt[1]*cap/size,jt[2]*cap/size];
      c.jt=jt;
      const dj=mix(jt,before,-1);
      push(b,o,dj);if(other)push(other,oo,[-dj[0],-dj[1],-dj[2]]);
    }
    for(const c of contacts){
      if(!c.other)c.b.load+=c.jn;
      if(step===0&&c.first<-1.5&&c.jn>30)bump(state,c);
      // Fences and crates feel the log that ran into them, not the one lying there.
      if(step===0&&c.first<-1.1&&c.plane?.face.kind==='prop'&&!hit.has(c.plane.face.id)){
        hit.add(c.plane.face.id);touch?.(c.b,c.plane.face,-c.first,c.b.row.v);
      }
    }
    for(const b of bodies){
      const {row}=b;
      if(b.load>0){
        // Rolling resistance of a rough log on turf, scaled by the load it carries.
        const sink=Math.min(1,.055*drag*b.load/b.mass/Math.max(.12,length(row.v)));
        row.v=[row.v[0]*(1-sink),row.v[1],row.v[2]*(1-sink)];
        row.w=mix(row.w,row.w,-sink);
        const spin=dot(row.w,b.a),flat=1-Math.min(.5,h*(1.1+(drag-1)*1.4));
        row.w=mix([b.a[0]*spin,b.a[1]*spin,b.a[2]*spin],mix(row.w,b.a,-spin),flat);
      }
      const top=length(row.v);
      if(top>15)row.v=row.v.map(v=>v*15/top);
      row.p=mix(row.p,row.v,h);
      const [x,y,z]=row.w,dq=product([x*h/2,y*h/2,z*h/2,0],row.q);
      const q=[row.q[0]+dq[0],row.q[1]+dq[1],row.q[2]+dq[2],row.q[3]+dq[3]],k=1/Math.hypot(...q);
      row.q=q.map(v=>v*k);
    }
  }
  let moving=0;
  for(const b of bodies){
    const {row}=b,held=b.load>0||b.pool!==undefined;
    row.air=held?0:(row.air??0)+1;
    if(row.p[1]<ground.low){row.gone=true;continue;}
    if(length(row.v)<.45&&b.load>0){row.v=row.v.map(v=>v*.86);row.w=row.w.map(v=>v*.86);}
    // At rest once it has stayed within a few centimetres; a rocking log in a
    // heap never quite stops, and the turn must not wait for it.
    const mark=row.mark??=[...row.p];
    if(length(mix(row.p,mark,-1))>.045||row.air>6){row.mark=[...row.p];row.still=0;}
    else row.still++;
    if(row.still<12)moving++;
  }
  const flying=bodies.some(b=>!b.row.gone&&b.row.air>3);
  return moving===0||state.t>=(flying?AIR_LIMIT:ROLL_LIMIT);
}
function bump(state,c){
  const at=mix(c.b.row.p,c.o,1),force=Math.min(1,-c.first/6);
  const last=state.bumps.at(-1);
  if(last&&state.t-last[0]<.05&&last[4]>=force)return;
  state.bumps.push([round(state.t),round(at[0]),round(at[1]),round(at[2]),round(force),c.other||!c.plane?1:c.plane.wall?2:0]);
  if(state.bumps.length>24)state.bumps.shift();
}
const round=v=>Math.round(v*1000)/1000;
// What the battle keeps: where each log came to lie, or null for one the gorge took.
export const restRows=state=>state.logs.map(row=>row.gone?null:[...row.p,...row.q].map(round));
