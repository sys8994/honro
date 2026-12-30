// Rules of the pass: lamps that catch when 설오 comes near, and felled logs
// that an arrow lets go. Plain data in the battle, stepped with its bodies.
//
//   b.honroMarkers  {id:'lamp-…',type:'rest',collected}   lit = collected
//   b.m1.logs[id]   {owner,shot,t,logs,bumps,hits}        while they roll
//                   {owner,rest:[[x,up,y,qx,qy,qz,qw]|null,…]}   where they lie
import {PASS} from './pass.mjs';
import {LOG_TICK,releasePile,restRows,siteLayout,stepLogs} from './log-sim.mjs';
import {fieldLevel,GIMMICKS,growth} from '../../gimmicks/kinds.mjs';

export const LAMP_REACH=2.2,LAMP_LEVEL=1.7;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// --- Which lamps burn. Everything else asks here -------------------------
const lampSet=new Set(PASS.lamps.map(l=>l.id));
const lampMarkers=b=>(b?.honroMarkers??[]).filter(m=>m.type==='rest'&&lampSet.has(m.id));
export const hasLamps=b=>lampMarkers(b).length>0;
export const lampLit=(b,id)=>lampMarkers(b).some(m=>m.id===id&&m.collected===true);
// In route order, from the start to the crest.
export const litLamps=b=>{const lit=new Set(lampMarkers(b).filter(m=>m.collected).map(m=>m.id));return PASS.lamps.filter(l=>lit.has(l.id)).map(l=>l.id);};
export const lampCount=b=>litLamps(b).length;
// As he left them, for the camp beyond the crest. The battle is gone by then,
// and nothing of this is saved: after a reload nobody knows, and null says so.
let left=null;
export const keepLamps=b=>{if(b.honroStage===1)left=litLamps(b);};
export const lampsLeft=()=>left;

// Fresh deployment only. The lamps take the place, the healing and the minimap
// row of the chapter's three rest markers; other maps have no such anchors.
export function placeLamps(b,map){
  const lamps=PASS.lamps.filter(l=>map.anchors?.[l.id]);
  if(b.honroStage!==1||!lamps.length)return;
  const old=b.honroMarkers.filter(m=>m.type==='rest');
  if(!old.length)return;
  b.honroMarkers=b.honroMarkers.filter(m=>m.type!=='rest');
  lamps.forEach((lamp,i)=>{
    const like=old[Math.min(i,old.length-1)];
    b.honroMarkers.push({...like,id:lamp.id,x:0,y:0});
  });
}

// --- Logs ----------------------------------------------------------------
const finiteRow=r=>r===null||Array.isArray(r)&&r.length===7&&r.every(Number.isFinite);
export const restingLogs=(b,id)=>{const r=b?.m1?.logs?.[id]?.rest;return Array.isArray(r)&&r.every(finiteRow)?r:null;};
export const rollingLogs=b=>Object.entries(b?.m1?.logs??{}).filter(([,s])=>s.logs);
export const pileCount=id=>PASS.logs.find(l=>l.id===id)?.count??7;
/** A placement as the roll knows it: seven logs, or one boulder. */
export function rollSite(p){
  const kind=GIMMICKS[p.asset];
  if(kind?.law!=='roll')return null;
  const boulder=kind.r?{r:kind.r,l:kind.l}:undefined;
  return {id:p.id,x:p.x,y:p.y,z:p.z,yaw:p.rotation??0,scale:p.scale??1,count:boulder?1:pileCount(p.id),...(boulder&&{boulder})};
}

// What a square hit is worth, before the target's own guard.
const HIT=180,FULL=5.6,SLOW=1.25,CAP=195;
export const logDamage=speed=>speed<=SLOW?0:Math.round(HIT*clamp((speed-SLOW*.5)/(FULL-SLOW*.5),.6,1.12));
const ROLL_SHARE=.45;     // each further log of the same pile
const PROP_LIMIT=150;     // N·s a log may put into scenery: fences and crates go, trees hold

const segment=(p,a,l,low,high,at)=>{
  // Closest points of the log's axis and an upright capsule.
  const dx=p[0]-at.x,dz=p[2]-at.y,k=a[1],den=1-k*k;
  const da=a[0]*dx+a[2]*dz;
  let s=0,h=clamp(p[1],low,high);
  for(let i=0;i<3;i++){
    s=clamp(-(da+a[1]*(p[1]-h)),-l,l);
    h=clamp(p[1]+a[1]*s,low,high);
    if(den<1e-3)break;
  }
  const c=[p[0]+a[0]*s,p[1]+a[1]*s,p[2]+a[2]*s];
  return {c,gap:[c[0]-at.x,c[1]-h,c[2]-at.y]};
};

export function createPassRules(packet,world){
  const placed=packet?.placements??[],sites=new Map();
  for(const p of placed){
    const site=rollSite(p);
    if(site)sites.set(p.id,site);
  }
  const power=growth(fieldLevel(packet));
  const lamps=PASS.lamps.map(l=>placed.find(p=>p.id===l.id&&p.asset==='pass-lamp')).filter(Boolean);
  if(!sites.size&&!lamps.length)return null;
  const {collision}=world,solid=f=>f.kind!=='water'&&f.id!=='waterfall-window';
  const flip=n=>[n.x,n.z,n.y];
  const ground={
    low:Math.min(-24,collision.stats.minZ-24),
    floor(x,y,ceiling){
      const f=collision.support(x,y,ceiling,solid);
      return f&&{point:[x,f.z,y],normal:flip(f.normal),id:f.id,kind:f.kind,material:f.material};
    },
    wall(a,b,r){
      const hit=collision.sweep({x:a[0],y:a[2],z:a[1]},{x:b[0],y:b[2],z:b[1]},r,f=>solid(f)&&(f.kind==='prop'||f.n.z<.5));
      return hit&&{point:flip(hit.point),normal:flip(hit.normal),id:hit.id,kind:hit.kind,material:hit.material};
    },
    water:(x,y,ceiling)=>collision.support(x,y,ceiling,f=>f.kind==='water')?.z,
  };
  const shapes=new Map([...sites.keys()].map(id=>[id,siteLayout(sites.get(id)).logs]));

  function lightLamps(engine){
    const b=engine.b;
    const dark=b.honroMarkers?.filter(m=>m.type==='rest'&&!m.collected&&!m.honroPending&&lampSet.has(m.id));
    if(!dark?.length)return;
    for(const u of engine.heroesAlive()){
      if(u.summoned||u.enthrall)continue;
      const at=engine.actorWorld(u);
      for(const m of dark){
        const lamp=lamps.find(l=>l.id===m.id);
        if(lamp&&Math.hypot(at.x-lamp.x,at.y-lamp.y)<=LAMP_REACH+(lamp.radius??0)*.5&&Math.abs(at.z-lamp.z)<=LAMP_LEVEL)
          m.honroPending=true;   // the mission's own rest rule takes it from here
      }
    }
  }

  // A pile is let go by whatever broke its rope: the scenery record says so.
  function loose(b){
    const list=[];
    if(sites.size&&b.sceneryDamage)for(const {id} of b.sceneryDamage)if(sites.has(id)&&!b.m1?.logs?.[id])list.push(id);
    return list;
  }
  function release(engine,id){
    const b=engine.b,{owner,shot}=b.sceneryDamage.find(row=>row.id===id);
    const state=releasePile(sites.get(id));
    ((b.m1??={}).logs??={})[id]={owner:owner??'',shot:shot??b.shot,hits:{},...state};
  }

  const immune=u=>u.honroCivilian||u.honroProtected||u.honroObjectiveTarget||u.honroNonlethal;
  const absent=u=>u.eaterCapturedBy||u.carriedBy!==undefined||u.honroVisualOnly||u.summonDismissed||u.fixed||
    u.honroMonsterState?.mergedInto||u.honroMonsterState?.attachedTo||u.hpx?.removed;
  function strike(engine,state,log){
    const {row,i,mass,a,l,r}=log;
    for(const u of engine.b.units){
      if(u.dead||absent(u)||!u.hpx?.position)continue;
      const known=state.hits[u.id];
      if(known?.logs.includes(i))continue;
      const at=u.hpx.position;
      if(Math.hypot(at.x-row.p[0],at.y-row.p[2])>l+1.6)continue;
      const shape=engine.actorShape(u,at);
      let near;
      for(const part of shape.parts??[shape]){
        // A beast's barrel is carried on legs: a log does not pass beneath it.
        const q=segment(row.p,a,l,part.footZ===undefined?part.low:Math.min(part.low,part.footZ+part.radius),part.high,part),d=Math.hypot(...q.gap)-r-part.radius;
        if(d<.02&&(!near||d<near.d))near={...q,d};
      }
      if(!near)continue;
      const o=near.c.map((v,k)=>v-row.p[k]),w=row.w;
      const v=[row.v[0]+w[1]*o[2]-w[2]*o[1],row.v[1]+w[2]*o[0]-w[0]*o[2],row.v[2]+w[0]*o[1]-w[1]*o[0]];
      const n=near.gap.map(x=>-x/(Math.hypot(...near.gap)||1)),body=u.hpx.velocity;
      const speed=(v[0]-body.x)*n[0]+(v[1]-body.z)*n[1]+(v[2]-body.y)*n[2];
      if(speed<SLOW*.6)continue;
      const profile=engine.worldBodies.profile(u),m=profile.mass||60;
      const j=Math.min(1150,mass*m/(mass+m)*speed*1.12);
      // Along the roll, a little off the ground, so a ledge or a bank counts.
      const flat=Math.hypot(v[0],v[2])>.4?Math.atan2(v[2],v[0]):Math.atan2(n[2],n[0]);
      const cause={owner:state.owner,skill:'',shot:state.shot};
      // The log pays for the shove, at the point that struck.
      const pay=j/mass*.8;
      row.v=[row.v[0]-n[0]*pay,row.v[1],row.v[2]-n[2]*pay];
      (state.hits[u.id]??={taken:0,logs:[]}).logs.push(i);
      const book=state.hits[u.id];
      state.bumps.push([state.t,near.c[0],near.c[1],near.c[2],clamp(speed/6,.2,1),3]);
      engine.applyAttackImpulse(u,{x:Math.cos(flat)*j*.96,y:Math.sin(flat)*j*.96,z:j*.27},cause,{coupling:1});
      if(u.dead||immune(u))continue;
      const owner=state.owner;
      const full=logDamage(speed),share=book.logs.length>1?ROLL_SHARE:1;
      const amount=Math.min(Math.round(full*share*power),Math.round(CAP*power)-book.taken);
      if(amount<=0)continue;
      book.taken+=amount;
      const xyz={x:near.c[0],y:near.c[2],z:near.c[1],vx:v[0],vy:v[2],vz:v[1]};
      engine.hurt(u,amount,owner,false,undefined,undefined,'environment',undefined,{...cause,owner,hpxImpact:true,surfaceImpact:false,xyz});
    }
  }

  function step(engine,dt){
    if(engine.previewing)return;
    const b=engine.b;
    lightLamps(engine);
    for(const id of loose(b))release(engine,id);
    const book=b.m1?.logs;
    if(!book)return;
    for(const [id,state] of Object.entries(book)){
      if(!state.logs||!sites.has(id))continue;
      state.carry=(state.carry??0)+dt;
      let done=false;
      while(!done&&state.carry>=LOG_TICK-1e-6){
        state.carry-=LOG_TICK;
        done=stepLogs(state,shapes.get(id),ground,{
          meet:log=>strike(engine,state,log),
          touch(log,face,into,v){
            if(face.kind!=='prop')return;
            const j=Math.min(PROP_LIMIT,log.mass*into),s=Math.hypot(...v)||1;
            world.scenery?.contact(engine,{point:{x:face.point[0],y:face.point[2],z:face.point[1]},id:face.id,kind:face.kind,material:face.material},
              {x:v[0]/s*j,y:v[2]/s*j,z:v[1]/s*j},state);
          },
        });
      }
      if(done)book[id]={owner:state.owner,rest:restRows(state)};
      else watch(engine,state);
    }
  }
  // The review camera already follows b.reviewFocus; let it see the roll out.
  function front(b){
    let best;
    for(const [,s] of rollingLogs(b)){
      const live=s.logs.filter(l=>!l.gone&&l.still<12);
      if(!live.length)continue;
      const sum=live.reduce((a,l)=>{const w=.2+Math.hypot(...l.v);return [a[0]+l.p[0]*w,a[1]+l.p[1]*w,a[2]+l.p[2]*w,a[3]+w];},[0,0,0,0]);
      best={x:sum[0]/sum[3],y:sum[2]/sum[3],z:sum[1]/sum[3]};
    }
    return best??null;
  }
  function watch(engine,state){
    const b=engine.b,at=b.side===0&&front(b);
    if(at&&state.t>.25){const p=world.toLegacy(at);b.reviewFocus={x:p.x,y:p.y};}
  }
  const busy=b=>sites.size>0&&(rollingLogs(b).length>0||loose(b).length>0);
  return {sites,lamps,step,busy,front,ground};
}
