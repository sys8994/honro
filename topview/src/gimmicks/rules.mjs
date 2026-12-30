// What a loosed thing does to whoever is there. Rolling is stepped by
// rebirth/m1/pass-rules.mjs with the bodies; everything else is one fall, one
// blow and the shake it leaves. No randomness and no clock but the battle's.
//
//   b.gimmicks[id]  {t,owner,shot,yaw?}   while it falls
//                   {done:true}           afterwards
import {dropTime,fieldLevel,GIMMICKS,growth,hangPoint,TOPPLE_TIME,TREE} from './kinds.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LINGER=.55;      // the eye gets this long with what came of it
const TREE_LIMIT=5;    // m; a shrub-sized stem is no weight
const immune=u=>u.honroCivilian||u.honroProtected||u.honroObjectiveTarget||u.honroNonlethal;
const absent=u=>u.dead||u.eaterCapturedBy||u.carriedBy!==undefined||u.honroVisualOnly||u.summonDismissed||u.fixed||
  u.honroMonsterState?.mergedInto||u.honroMonsterState?.attachedTo||u.hpx?.removed||!u.hpx?.position;

export function createGimmicks(packet,world){
  const sites=new Map(),scenery=world.scenery;
  if(!scenery)return null;
  for(const p of packet?.placements??[]){
    const kind=GIMMICKS[p.asset];
    if(kind)sites.set(p.id,{...kind,id:p.id,asset:p.asset,x:p.x,y:p.y,z:p.z,yaw:p.rotation??0,scale:p.scale??1,placement:p});
  }
  const power=growth(fieldLevel(packet)),{collision}=world;
  const floor=(x,y,z)=>collision.support(x,y,z,f=>f.kind!=='prop'&&f.kind!=='water')??null;
  for(const s of sites.values())if(s.hang){
    const at=hangPoint(s.placement);
    s.at={...at,z:floor(at.x,at.y,s.z+s.hang*s.scale)?.z??s.z};
    s.fall=Math.max(.6,s.z+s.hang*s.scale-s.at.z);
  }
  const kindOf=id=>sites.get(id)??(scenery.lookup(id)?.family==='tree'?TREE:null);
  /** Things whose breaker must be remembered: the blow comes after the shot. */
  const owns=id=>{const k=kindOf(id);return !!k&&(k!==TREE||scenery.lookup(id).height>=TREE_LIMIT*.8);};

  function blow(engine,row,u,{away,share,damage,push,lift=.24,point}){
    const cause={owner:row.owner,skill:'',shot:row.shot},[ax,ay]=away,j=push*Math.sqrt(share);
    engine.applyAttackImpulse(u,{x:ax*j,y:ay*j,z:j*lift},cause,{coupling:1});
    if(u.dead||immune(u))return;
    const amount=Math.round(damage*share*power);
    if(amount>0)engine.hurt(u,amount,row.owner,false,undefined,undefined,'environment',undefined,
      {...cause,hpxImpact:true,surfaceImpact:false,xyz:{...point,vx:ax*4,vy:ay*4,vz:-4}});
  }
  // A round of ground: full weight in the middle, about half at the rim.
  function round(engine,row,at,{radius,damage,push,rim=.5,high=2.1,cover=false}){
    for(const u of [...engine.b.units]){
      if(absent(u))continue;
      const p=u.hpx.position,r=engine.worldBodies.profile(u).radius??.35,d=Math.hypot(p.x-at.x,p.y-at.y);
      if(d>radius+r||p.z>at.z+high||p.z<at.z-1.6)continue;
      if(cover&&d>.6&&collision.sweep({...at,z:at.z+.7},{x:p.x,y:p.y,z:p.z+.7},0,f=>f.kind!=='water'&&f.id!==row.id&&f.kind!=='prop'))continue;
      const k=clamp((d-r)/radius,0,1),away=d>.05?[(p.x-at.x)/d,(p.y-at.y)/d]:[Math.sin(row.yaw??0),Math.cos(row.yaw??0)];
      blow(engine,row,u,{away,share:1-(1-rim)*k,damage,push,point:{x:p.x,y:p.y,z:p.z+.7}});
    }
  }
  // Along a fallen trunk or pillar: harder toward the head, which comes from higher.
  function line(engine,row,at,{length,rise,yaw,radius,damage,push}){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for(const u of [...engine.b.units]){
      if(absent(u))continue;
      const p=u.hpx.position,r=engine.worldBodies.profile(u).radius??.35,x=p.x-at.x,y=p.y-at.y,along=x*c+y*s,side=y*c-x*s;
      if(along<.35||along>length+r||Math.abs(side)>radius+r)continue;
      const bed=at.z+rise*along/Math.max(.1,length);
      if(p.z>bed+2.2||p.z<bed-1.4)continue;
      const way=side<0?-1:1,ax=-s*way*.75+c*.66,ay=c*way*.75+s*.66,n=Math.hypot(ax,ay);
      blow(engine,row,u,{away:[ax/n,ay/n],share:.55+.45*clamp(along/length,0,1),damage,push,point:{x:p.x,y:p.y,z:p.z+.8}});
    }
  }
  function strike(engine,id,row,kind){
    const cause={owner:row.owner,skill:'',shot:row.shot},emit=(name,at,extra)=>engine.emit('fx',{name:'gimmick',event:name,id,xyz:at,...extra});
    if(kind.law==='drop'||kind.law==='ring'){
      const at={...kind.at},size=kind.scale;
      round(engine,row,at,{...kind,radius:kind.radius*size});
      emit('land',{...at,z:at.z+.1},{power:1});
      scenery.shock(engine,{...at,z:at.z+.4},kind.radius*size+.5,150,cause,id);
      if(kind.law==='ring'){
        emit('ring',{...at,z:at.z+.6},{reach:kind.reach});
        for(const u of engine.b.units){
          if(absent(u)||immune(u)||u.side!==1||u.boss||Math.hypot(u.hpx.position.x-at.x,u.hpx.position.y-at.y)>kind.reach||Math.abs(u.hpx.position.z-at.z)>4)continue;
          delete u.honroMonsterWindup;(u.honroMonsterState??={}).recovery=true;
        }
      }
    }else if(kind.law==='burst'){
      const at={x:kind.x,y:kind.y,z:kind.z+.35},radius=kind.radius*kind.scale;
      round(engine,row,at,{...kind,radius,rim:.42,cover:true});
      emit('burst',at,{radius});
      scenery.shock(engine,at,radius*.9,190,cause,id);
      for(const [dx,dy] of [[0,0],[1.15,.3],[-.5,1.1],[-.7,-1]]){
        const bed=floor(at.x+dx*kind.scale,at.y+dy*kind.scale,at.z+.6);
        if(bed)scenery.fire.ignite(engine,{x:at.x+dx*kind.scale,y:at.y+dy*kind.scale,z:bed.z+.1},dx?.7:radius*.6,true);
      }
    }else{
      const p=scenery.lookup(id),fall=scenery.broken.get(id)?.fall;
      if(!p||!fall)return;
      const size=kind===TREE?clamp(p.height/6.5,.7,1.25):kind.scale,at={x:p.x,y:p.y,z:p.z};
      line(engine,row,at,{...fall,radius:kind.radius*size,damage:kind.damage*size,push:kind.push*size});
      const c=Math.cos(fall.yaw),s=Math.sin(fall.yaw);
      if(kind!==TREE)emit('land',{x:at.x+c*fall.length*.7,y:at.y+s*fall.length*.7,z:at.z+fall.rise*.7+.1},{power:.8});
      for(let d=1.2;d<=fall.length+.1;d+=1.4)
        scenery.shock(engine,{x:at.x+c*d,y:at.y+s*d,z:at.z+fall.rise*d/fall.length+.4},.75,kind===TREE?60:120,cause,id);
    }
  }
  const timeOf=kind=>kind.law==='drop'||kind.law==='ring'?dropTime(kind.fall):kind.law==='burst'?.09:TOPPLE_TIME;
  // The scenery record says what gave way; `owner` says a live blow did it.
  function fresh(b){
    const list=[];
    for(const d of b.sceneryDamage??[])if(d.owner!==undefined&&!b.gimmicks?.[d.id]){
      const kind=kindOf(d.id);
      if(kind&&kind.law!=='roll')list.push([d,kind]);
    }
    return list;
  }
  function step(engine,dt){
    if(engine.previewing)return;
    const b=engine.b;
    for(const [d] of fresh(b))(b.gimmicks??={})[d.id]={t:0,owner:d.owner,shot:d.shot,yaw:d.yaw};
    if(!b.gimmicks)return;
    for(const [id,row] of Object.entries(b.gimmicks)){
      if(row.done)continue;
      const kind=kindOf(id);
      if(!kind){b.gimmicks[id]={done:true};continue;}
      const at=timeOf(kind),before=row.t;
      row.t+=dt;
      if(before<at&&row.t>=at)strike(engine,id,row,kind);
      if(row.t>=at+LINGER)b.gimmicks[id]={done:true};
    }
    const look=b.side===0&&front(b);
    if(look){const p=world.toLegacy(look);b.reviewFocus={x:p.x,y:p.y};}
  }
  /** Where to look while something is coming down. */
  function front(b){
    for(const [id,row] of Object.entries(b.gimmicks??{})){
      if(row.done)continue;
      const kind=kindOf(id);
      if(!kind)continue;
      if(kind.at)return {...kind.at,z:kind.at.z+.6};
      if(kind.law==='burst')return {x:kind.x,y:kind.y,z:kind.z+.6};
      const p=scenery.lookup(id),fall=scenery.broken.get(id)?.fall;
      if(p&&fall)return {x:p.x+Math.cos(fall.yaw)*fall.length*.55,y:p.y+Math.sin(fall.yaw)*fall.length*.55,z:p.z+fall.rise*.55+.6};
    }
    return null;
  }
  const busy=b=>fresh(b).length>0||Object.values(b.gimmicks??{}).some(r=>!r.done);
  return {sites,owns,step,busy,front,power};
}
