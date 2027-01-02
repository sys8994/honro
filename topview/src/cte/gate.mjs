// A sealed door that a crew hauls up on a rope (`gate` in a chapter's
// campaign.json). Its weight, whoever really has hold of the rope, and the
// wheel the rope runs over decide where it stands; nothing else does.
//   door, threshold     anchors: the slab, and the ground right before it
//   inset               how far behind that anchor the stone itself stands
//   from, to            where the head of the file stands with the door down,
//                       and its tail with the door all the way up
//   wheel, rope         the two things that can be broken for good
//   crew                who hauls, head of the file first, two abreast
//   least               fewer than this cannot hold it: it comes down
//   ajar, lift, rounds  how far up it starts (0–1), its height in metres, how
//                       many enemy turns a full crew needs from there
//   rush, rushAt        who makes for the gap, and how wide it has to be
const PACE=2.3,GRIP=1.15,SPACING=1.75,ABREAST=.95,HEAVES=3,BEAT=1.15,SETTLE=.5,SLIP=.055,LINGER=.9,UP=.4,CRUSH=340;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),alive=u=>!!u&&!u.dead&&u.hp>0;
const flagsOf=b=>(b.honroState??={}).flags??={};

export function readGate(manifest,{anchor,bad}){
  const g=manifest.gate;if(g===undefined)return undefined;
  for(const id of [g.door,g.threshold,g.from,g.to])anchor(id);
  for(const id of [g.wheel,g.rope])if(manifest.actorSites[id]?.kind!=='target')bad('gate','줄과 도르래가 부서질 자리를 지정하세요.');
  for(const id of [...g.crew??[],...g.rush??[]])if(!manifest.actorSites[id]?.level)bad(id,'문을 여는 몬스터 배치를 확인하세요.');
  if(!(g.crew?.length>g.least&&g.least>0)||!(g.ajar>=0&&g.ajar<.5)||!(g.lift>1&&g.lift<12)||!(g.rounds>=3&&g.rounds<=20)||!(g.rushAt>g.ajar&&g.rushAt<1))
    bad('gate','문을 끌 수와 높이, 걸리는 턴을 확인하세요.');
  return g;
}

export const gateState=b=>b.honroState?.gate??null;
const begun=(b,g)=>(b.honroState??={}).gate??={open:g.ajar,falls:0};
const broken=(b,id)=>{const u=b.units.find(v=>v.id===id);return !alive(u);};
const driven=(b,g)=>!broken(b,g.wheel)&&!broken(b,g.rope);
const crewOf=(b,g)=>g.crew.map(id=>b.units.find(u=>u.id===id)).filter(alive);
/** Nobody will raise it again: what moved it is broken, or too few are left to hold it. */
const spent=(b,g)=>!driven(b,g)||crewOf(b,g).length<g.least;

/** What the quest and the scene read. null where there is no such door. */
export function gateReading(b,map){
  const g=map?.gate;if(!g||!b?.honroState)return null;
  const s=begun(b,g),crew=crewOf(b,g).length,ends=spent(b,g);
  return {open:s.open,falling:!!s.falling,crew,least:g.least,driven:driven(b,g),wheel:!broken(b,g.wheel),rope:!broken(b,g.rope),spent:ends,
    done:ends&&!s.falling&&s.open<=.001,lost:s.open>=1};
}

/** Still at it: whoever has the lead takes its turn however far away the party is. */
export const hauls=(map,b,u)=>!!map?.gate&&map.gate.crew.includes(u.id)&&u.tvDuty?.mission==='hold'&&!spent(b,map.gate);
export const hauling=u=>!!u.tvHaul;

/** The file pulls as one, in the turn of its first able body. The rest take none. */
export function gateDuties(e,map){
  const g=map.gate;if(!g)return null;
  const b=e.b,s=begun(b,g),crew=crewOf(b,g),over=spent(b,g);
  const lead=over?null:crew.find(u=>!(u.stun>0)&&!u.enthrall)??crew[0];
  for(const u of crew){
    if(!u.tvDuty)continue;
    delete u.tvHaul;
    if(over){
      // Nothing holds them any more. They are foes like any other.
      if(['hold','wait'].includes(u.tvDuty.mission)){u.tvDuty.mission='hunt';u.awake=false;delete u.aggroUntil;}
    }else{u.tvDuty.mission=u===lead?'hold':'wait';u.awake=u===lead;}
  }
  if(s.open>=g.rushAt&&!over&&!s.rushed){
    s.rushed=true;flagsOf(b)['event:gate-rush']=true;
    const at=map.anchors[g.threshold],m=e.combat3d.scale;
    g.rush.forEach((id,i)=>{
      const u=e.unit(id);if(!alive(u)||!u.tvDuty||!u.tvBehavior)return;
      const spot={x:at.x*map.cell+((i%3)-1)*1.5*m,y:at.y*map.cell+(i<3?-.8:1.3)*m,surfaceId:at.surfaceId};
      const home=e.combat3d.toWorld(spot.x,spot.y,0,at.surfaceId,at.z+.6);
      Object.assign(u.tvBehavior,{mission:'defend',radius:9});
      Object.assign(u.tvDuty,{mission:'defend',home,center:home,returning:true});u.awake=true;
    });
  }
  return over?null:new Set(g.crew);
}

// Two files along the rope, head first; the rope's own run carries them back.
const plans=new WeakMap();
function plan(map){
  const g=map.gate;let p=plans.get(g);if(p)return p;
  const seat=id=>{const a=map.anchors[id];return {x:a.x*map.cell,y:a.y*map.cell};},m=map.campaignPlacement.unitsPerMeter;
  const a=seat(g.from),z=seat(g.to),d=Math.hypot(z.x-a.x,z.y-a.y),x=(z.x-a.x)/d,y=(z.y-a.y)/d,rows=Math.ceil(g.crew.length/2)-1;
  plans.set(g,p={a,x,y,m,run:d-rows*SPACING*m});return p;
}
function slot(map,i,open){
  const {a,x,y,m,run}=plan(map),d=Math.floor(i/2)*SPACING*m+run*open,side=(i%2?-1:1)*ABREAST*m;
  return {x:a.x+x*d-y*side,y:a.y+y*d+x*side};
}
const foot=(e,u)=>e.walkOrigin(u);
// Whoever is off the rope, off their feet or struck senseless pulls nothing.
function grips(e,map,u,i,open){
  if(!alive(u)||u.stun>0||u.enthrall||u.eaterCapturedBy||u.airborne||u.hpx&&!u.hpx.ground&&u.hpx.velocity&&Math.hypot(u.hpx.velocity.x,u.hpx.velocity.y,u.hpx.velocity.z)>1)return false;
  const at=foot(e,u),to=slot(map,i,open);
  return Math.hypot(at.x-to.x,at.y-to.y)<=GRIP*plan(map).m;
}

export function createGate(map,world){
  const g=map?.gate;if(!g)return null;
  const {origin:[ox,oy],unitsPerMeter:m}=map.campaignPlacement;
  const spot=id=>{const a=map.anchors[id];return {x:a.x*map.cell/m+ox,y:a.y*map.cell/m+oy,z:a.z};};
  const door=spot(g.door);door.y-=g.inset??0;
  const at=s=>({...door,z:door.z+g.lift*s.open+1.6});
  const hands=(e,s)=>g.crew.filter((id,i)=>grips(e,map,e.unit(id),i,s.open));
  function raise(e,s){
    const flags=flagsOf(e.b),up=s.open>=UP;
    if(!!flags['gate-up']!==up){flags['gate-up']=up;world.scenery?.stage(e);}
    if(s.open>=.5)flags['event:gate-half']=true;
  }
  const emit=(e,name,s,extra)=>e.emit('fx',{name:'gate',event:name,xyz:at(s),open:s.open,...extra});
  // Everything under five tons of stone, whichever side it was on.
  function crush(e,s){
    for(const u of [...e.b.units]){
      const p=u.hpx?.position;
      if(!p||u.dead||u.honroObjectiveTarget||u.eaterCapturedBy||Math.abs(p.x-door.x)>2.7||p.y>door.y+1.05||p.y<door.y-1.9||p.z>door.z+2.4||p.z<door.z-1.5)continue;
      const cause={owner:s.by??e.b.active,skill:'',shot:e.b.shot};
      e.applyAttackImpulse(u,{x:(p.x-door.x)*60,y:520,z:150},cause,{coupling:1});
      e.hurt(u,CRUSH,cause.owner,false,undefined,undefined,'environment',undefined,
        {...cause,hpxImpact:true,surfaceImpact:false,xyz:{x:p.x,y:p.y,z:p.z+1,vx:0,vy:2,vz:-8}});
    }
    world.scenery?.shock(e,{x:door.x,y:door.y+1,z:door.z+.4},4.5,120,{owner:s.by??e.b.active,skill:'',shot:e.b.shot});
  }
  function step(e,dt){
    const b=e.b;
    if(e.previewing||!b.honroState||b.phase==='won'||b.phase==='lost')return;
    const s=begun(b,g);
    if(s.linger>0){s.linger-=dt;if(s.linger<=0)delete s.linger;}
    if(s.open>0&&!s.falling){
      // While the file walks back to the rope, the door rests on those who hold it.
      const held=hands(e,s),able=held.length>=g.least||s.walking&&crewOf(b,g).length>=g.least&&held.length>0;
      const before=s.hands??g.crew;
      const gone=before.filter(id=>!held.includes(id)).length;
      if(!s.walking||held.length>before.length)s.hands=held;
      if(!driven(b,g)||!able){s.falling=true;s.v=0;s.by=b.side===0?b.active:undefined;delete s.walking;emit(e,driven(b,g)?'loose':'cut',s);}
      else if(gone&&!s.walking){s.open=Math.max(.001,s.open-SLIP*gone);s.hands=held;emit(e,'slip',s,{power:gone});}
    }
    if(s.falling){
      s.v+=7.5*dt;s.open=Math.max(0,s.open-s.v*dt/g.lift);
      if(!s.open){
        delete s.falling;delete s.v;delete s.hands;s.falls++;s.linger=LINGER;
        crush(e,s);emit(e,'fell',s,{power:1});
        if(!spent(b,g))flagsOf(b)['event:gate-fell']=true;
      }
    }
    raise(e,s);
    if(b.side===0&&busy(b)){const p=world.toLegacy(at(s));b.reviewFocus={x:p.x,y:p.y};}
  }
  const busy=b=>{const s=gateState(b);return !!s&&(!!s.falling||s.linger>0);};
  // While it is being hauled: whoever has hold of the rope, and the stone they are raising.
  const scene=e=>{
    const s=gateState(e.b),crew=s&&!s.falling&&crewOf(e.b,g);
    if(!crew?.some(hauling))return null;
    return {crew:crew.map(u=>({u,world:e.actorWorld(u)})),door:[{...door},{...door,z:door.z+g.lift*s.open+2.6}]};
  };
  return {step,busy,door,scene,front:b=>busy(b)?at(gateState(b)):null,at:b=>at(begun(b,g))};
}

/** One tick of the file's turn. False for anybody who is not leading it. */
export function keepGate(e,u,map){
  const b=e.b;if(!map?.gate||!hauls(map,b,u))return false;
  const g=map.gate,s=begun(b,g),product=globalThis.HonroTopview,dt=e.simulationStep,{m}=plan(map);
  let q=u.tvHaul;
  if(!q||q.round!==b.round)q=u.tvHaul={round:b.round,time:0,still:0};
  if(s.falling||s.linger>0)return true;
  q.time+=dt;
  // First everybody gets back to the rope: those knocked off it, or all of
  // them once the door has dropped.
  const crew=g.crew.map((id,i)=>[e.unit(id),i]).filter(([v])=>alive(v)&&!(v.stun>0)&&!v.enthrall);
  const walk=(v,i,pace)=>{
    const to=slot(map,i,s.open),at=foot(e,v),away=Math.hypot(to.x-at.x,to.y-at.y);
    if(away<.06*m){v.moving=0;return 0;}
    const moved=away>2*m?product.follow(e,v,to,pace*m*dt):product.stride(e,v,to,Math.min(away,pace*m*dt));
    const head=map.anchors[g.door];
    if(away<=2*m){const dx=head.x*map.cell-at.x,dy=head.y*map.cell-at.y,d=Math.hypot(dx,dy)||1;e.face(v,dx/d,dy/d);}
    return moved;
  };
  if(!q.pulling){
    let off=0,moved=0;
    for(const [v,i] of crew){const to=slot(map,i,s.open),at=foot(e,v);if(Math.hypot(to.x-at.x,to.y-at.y)>.35*m){off++;moved+=walk(v,i,PACE);}}
    s.walking=off>0;
    q.still=off&&moved<.01?q.still+dt:0;
    u.intent='줄로 돌아감';
    if(off&&q.still<.7&&q.time<4.6)return true;
    delete s.walking;
    q.hands=crew.filter(([v,i])=>grips(e,map,v,i,s.open)).length;
    if(q.hands<g.least){delete u.tvHaul;e.finishAction(false,u);return true;}
    q.pulling=q.time;q.from=s.open;q.gain=(1-g.ajar)/g.rounds*q.hands/g.crew.length;
    s.hands=crew.filter(([v,i])=>grips(e,map,v,i,s.open)).map(([v])=>v.id);
  }
  // Three heaves, all of them together, and a breath after each.
  const t=q.time-q.pulling,beat=Math.min(HEAVES,Math.floor(t/BEAT)),k=clamp((t-beat*BEAT)/(BEAT*.55),0,1);
  if(beat<HEAVES&&q.beat!==beat){q.beat=beat;e.emit('fx',{name:'gate',event:'heave',open:s.open,hands:q.hands,xyz:e.combat3d.gate?.at(b)});}
  s.open=clamp(q.from+q.gain*(beat+(beat<HEAVES?k*k*(3-2*k):0))/HEAVES,0,1);
  for(const [v,i] of crew)walk(v,i,PACE);
  u.intent='돌문을 끌어 올림';
  if(t<HEAVES*BEAT+SETTLE&&s.open<1)return true;
  for(const [v] of crew)v.moving=0;
  delete u.tvHaul;e.finishAction(false,u);
  return true;
}
