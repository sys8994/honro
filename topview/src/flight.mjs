import {bowPlane} from "./body.mjs";

// Flight and preview share the native cast and collision handlers. The replay owns a
// private battle, including its RNG, targets, stakes, and destructible terrain.
export function previewFlight(C,e,u,s,angle,power,target,collect,ignoreUnits,turnOrder,elevation,spec,presentedLaunch){
  const steps=previewFlightSteps(C,e,u,s,angle,power,target,collect,ignoreUnits,turnOrder,false,elevation,spec,presentedLaunch);
  let result=steps.next();
  while(!result.done)result=steps.next();
  return result.value;
}

export function* previewFlightSteps(C,e,u,s,angle,power,target,collect,ignoreUnits,turnOrder,verify=false,elevation,spec,presentedLaunch){
  const spatial=!!e.usesWorldCombat;
  const defaultPitch=spatial&&elevation===undefined?e.worldLaunchModel(u,s).policy?.altitude:undefined;
  let origin;
  const fallback=()=>{
    const start=origin??{x:u.x,y:u.y,...(spatial?{xyz:e.authoredActorWorld(u)}:null)};
    if(spatial)return {...start,points:[],closest:Infinity};
    const basic=C.unobstructed(e,u,s,angle,power,start);
    return {...basic,points:[start,basic],closest:Infinity};
  };
  if(e.previewing){origin=e.projectileOrigin(u,s,angle,power,elevation??defaultPitch);return fallback();}
  const dt=e.simulationStep??C.STEP;
  const horizon=Math.round(12.5/dt),sampleEvery=Math.max(1,Math.round((1/30)/dt));
  let geometry,spatialShape;
  // Campaign map metadata is read-only. Do not duplicate the authored
  // layout for every player guide or AI probe. Terrain, bodies and RNG stay private.
  const snapshot={...e.b,projectiles:[],volley:undefined};
  const shareMap=spatial&&snapshot.tvCteCampaign&&snapshot.honroMap;
  if(shareMap){
    // Dialogue, event scripts and sockets are never executed by the
    // engine-only trajectory replay. All mutable combat inputs stay private.
    delete snapshot.honroMap;
    delete snapshot.honroStory;
    delete snapshot.honroNarrativeContent;
    delete snapshot.honroEvents;
    delete snapshot.honroStage8BierSpec;
    delete snapshot.honroMapAnchors;
  }
  const b=structuredClone(snapshot);
  if(shareMap)b.honroMap=shareMap;
  if(verify)yield;
  const sim=new e.constructor(b,undefined,false,e),actor=sim.unit(u.id),previewTarget=target&&sim.unit(target.id);
  if(!actor)return fallback();
  sim.previewing=true;
  if(spec)sim.previewCastSpec=spec;
  origin=sim.projectileOrigin(actor,s,angle,power,elevation??defaultPitch,presentedLaunch);
  if(spatial)sim.sharePreviewShapes(e);
  sim.verifyingEnemyShot=verify||collect||!!target;
  // A player's guide shows the representative arrow only; AI verification keeps the volley.
  sim.representativeVolley=!verify&&s.id==='A04';
  sim.inspectWorldImpact=spatial||e.inspectWorldImpact;
  Object.assign(b,{active:actor.id,side:actor.side,phase:'aim',mode:verify?e.b.mode:'practice'});
  // Constructor migration is for loaded saves. This copy verifies the live kit.
  if(verify)Object.assign(actor,{loadout:[...u.loadout],ranks:{...u.ranks}});
  else{
    Object.assign(actor,{loadout:[s.id],cooldowns:{},acted:false,airborne:false,meleeFollow:undefined});
    sim.grounded=sim.canAct=()=>true;
    // A resource warning can keep its guide without changing the low-focus gear state.
    if(spec)sim.canAfford=()=>true;
    else actor.focus=actor.maxFocus=1e6;
  }
  if(spec?.stance)sim.stance.toggle(actor);
  sim.ignoreWorldSkillUnits=ignoreUnits;
  sim.onEvent=ev=>{
    if(ev.type!=='fx'||!ev.text)return;
    if(ev.name==='skillGeometry')geometry=JSON.parse(ev.text);
    if(ev.name==='worldSkillShape')spatialShape=JSON.parse(ev.text);
  };
  if(ignoreUnits){const sweep=sim.collision.bind(sim);sim.collision=(a,z,r,o,h,_units,skip,terrain,proj,p)=>sweep(a,z,r,o,h,false,skip,terrain,proj,p);}
  // Loading a private battle can normalize old creature records. Compare the
  // resolved cast to that normalized starting state, never to pre-load HP.
  const before=spatial&&(collect||target||verify)?new Map(b.units.map(t=>[t.id,{hp:t.hp,shield:t.shield??0}])):null;
  if(verify)yield;
  const losses=()=>{
    if(!verify)return;
    const hit={enemyDamage:0,friendlyDamage:0,targetDamage:0,friendlyKill:false};
    for(const unit of b.units){
      if(unit.id===actor.id)continue;
      const start=before?.get(unit.id);
      if(!start)continue;
      const loss=Math.max(0,start.hp-unit.hp+start.shield-(unit.shield??0));
      if(unit.id===target?.id)hit.targetDamage=loss;
      if(unit.id===target?.id||(actor.side===1?(unit.side===0||unit.side===2&&(unit.honroAlly||unit.id==='objective')):unit.side===1))
        hit.enemyDamage+=loss;
      else if(actor.side===1?unit.side===1:unit.side!==1){
        hit.friendlyDamage+=loss*(unit.dead?1.8:1);
        if(loss>0&&unit.dead)hit.friendlyKill=true;
      }
    }
    return hit;
  };
  const stanceCast=spec?.stance?sim.stance.snapshot(b,actor,s):undefined;
  if(!sim.fire(s.id,angle,power,actor.side!==0||!!s.enemyOnly,turnOrder,elevation,stanceCast,presentedLaunch))return fallback();
  yield;
  const forecast=()=>spatial&&collect?e.b.units.filter(t=>{
    if(t.dead||t.hp<=0)return false;
    const start=before.get(t.id),after=sim.unit(t.id);
    return start&&after&&(after.hp<start.hp||(after.shield??0)<start.shield);
  }).map(t=>t.id):undefined;
  const roots=b.projectiles.filter(p=>!p.echoSource),p=roots[Math.floor(roots.length/2)];
  if(!p)return {...origin,points:[],closest:Infinity,affected:forecast(),losses:losses()};
  const launchState=sim.projectileLaunchState?.(p);
  const at=(q,age=0,end=false)=>q.xyz ? {...sim.flightPoint(q),age}:
    {x:q.x,y:q.y,age,height:end&&q.planar?.lob?0:C.arcSample(q,bowPlane).height};
  const plan=p.planar,points=[at(p)],paths=[];
  let contact,firstContact,turnIndex,closest=Infinity,elapsed=0;
  const traced=(q,h)=>{
    if(q!==p)return;
    contact=h;
    if(h.unit||h.corpse||h.terrain)firstContact??=h;
    if(spatial&&collect&&h.xyz)points.push({x:h.x,y:h.y,xyz:h.xyz,age:elapsed+dt});
  };
  if(spatial)sim.onWorldContact=traced;
  const impact=sim.impact.bind(sim);
  sim.impact=(q,h)=>{if(!spatial)traced(q,h);return impact(q,h);};
  let steps=0;
  const tickBodies=function*(){
    if(!spatial||!sim.usesWorldPhysics||ignoreUnits||!b.hpxWinds&&!sim.settleBusy())return;
    if(verify&&sim.previewBodySteps){
      yield* sim.previewBodySteps(dt);
      yield;
    }else sim.stepWorldBodies(dt);
  };
  for(;steps<horizon&&b.projectiles.includes(p);steps++){
    const i=steps;
    yield* tickBodies();
    sim.stepProjectile(p,dt);
    elapsed+=dt;
    if(p.turned&&turnIndex===undefined)turnIndex=points.length-1;
    if(target)closest=Math.min(closest,sim.damageDistance(previewTarget??target,p));
    const finished=!b.projectiles.includes(p)||!!p.worldPulse||plan&&p.mode!==plan.mode||p.wraithState==='manifest'||p.returning;
    if(collect&&(i%sampleEvery===0||finished))points.push(at(p,elapsed,finished));
    if(finished){steps++;break;}
    if(verify||i%4===3)yield;
  }
  const actual=spatial?sim.flightPoint(p):{x:p.x,y:p.y},radius=markerRadius(C,sim,actor,s,p);
  if(collect&&(p.returning||p.wraithState==='manifest')){
    const path=[actual];
    for(let i=0;i<horizon&&b.projectiles.includes(p);i++){
      yield* tickBodies();
      sim.stepProjectile(p,dt);
      if(i%sampleEvery===0||!b.projectiles.includes(p)){
        if(spatial)points.push(sim.flightPoint(p));
        else path.push({x:p.x,y:p.y});
      }
      if(verify||i%4===3)yield;
    }
    if(!spatial)paths.push(path);
  }
  if(spatial&&(target||collect)&&p.mode==='skyWait'){
    for(let i=0;i<Math.round(.5/dt)&&b.projectiles.includes(p);i++){
      yield* tickBodies();
      sim.stepProjectile(p,dt);
      if(verify||i%4===3)yield;
    }
  }
  if(verify||collect||target){
    // Special casts and returned fragments are verified with the real effects.
    // Their work shares the original step horizon rather than starting it again.
    let count=0;
    for(;steps<horizon&&b.projectiles.length||steps<horizon+Math.round(12/dt)&&b.projectiles.some(q=>q.worldPulse);steps++){
      yield* tickBodies();
      for(const child of [...b.projectiles]){
        if(b.projectiles.includes(child))sim.stepProjectile(child,dt);
        if(verify||++count%4===0)yield;
      }
    }
  }
  const affected=forecast();
  const conditional=spatial&&collect&&['A15','M02','M13','S12','O03','O16'].includes(s.id);
  const highlighted=conditional&&!ignoreUnits?sim.conditionalHighlights(actor,p,points,affected):affected;
  if(!spatial&&collect&&['A04','A15','M11'].includes(s.id)){
    const traces=new Map(),track=q=>q!==p&&!q.echoSource&&(q.mode===s.mode||q.mode==='seekChild');
    for(let i=0;i<900;i++){
      const active=b.projectiles.filter(track);if(!active.length)break;
      for(const q of active){
        let path=traces.get(q.id);if(!path){path=[{x:q.x,y:q.y}];traces.set(q.id,path);}
        sim.stepProjectile(q,C.STEP);
        if(i%5===0||!b.projectiles.includes(q))path.push({x:q.x,y:q.y});
      }
      if(verify||i%4===3)yield;
    }
    paths.push(...traces.values());
  }
  const combatTarget=spatial&&target?sim.unit(target.id):null;
  const damage=combatTarget?Math.max(0,(before.get(target.id)?.hp??combatTarget.hp)-combatTarget.hp):undefined;
  return {...actual,points,paths,geometry,spatialShape,spatialHits:sim.worldSkillHits,damage,affected,highlighted,losses:losses(),...(launchState?{launchState}:null),...(spatial&&s.id==='A11'?{footprint:sim.lastDropImpact?.footprint??null}:null),
    ...(sim.lastWorldImpact?{spatialImpact:sim.lastWorldImpact}:null),
    turnIndex,turnSamples:s.id==='A09'&&!p.worldArc?points.filter(p=>p.age>0):undefined,closest,unit:contact?.unit?.id,terrain:contact?.terrain?.id,firstContact:firstContact&&{x:firstContact.x,y:firstContact.y,...(firstContact.xyz?{xyz:firstContact.xyz}:null)},time:elapsed,goal:spatial?actual:plan?.goal||actual,radius,lob:plan?.lob,seconds:plan?.arcSeconds||plan?.seconds||elapsed};
}
function markerRadius(C,e,u,s,p){
  if(s.id==='O14'){
    if(typeof C.eaterCaptureRadius==='function')return C.eaterCaptureRadius(u.ranks.O14||1);
    // Protected, already-open clients have the older core. Its actual summon
    // owns the capture radius, even though that core exports no tuning helper.
    return e.b.units.find(actor=>actor.summonKind==='eater'&&actor.summonOwner===u.id)?.eaterCaptureRadius??0;
  }
  if(s.id==='M04'){
    if(typeof C.thunderGourdRadius==='function')return C.thunderGourdRadius(u.ranks.M04||1)*(p.castSpec?.area??1);
    return (e.lastWorldImpact?.secondary?.radius??0)*e.combat3d.scale;
  }
  if(p.worldArc||p.worldSkill||p.worldWave)return 0;
  if(s.cls==='archer')return C.PRECISION_RADIUS;
  if(s.id==='S04')return p.dived?p.blast:80;
  if(s.branch==='stake')return C.stakeRanges(e,{stanceCast:p.stanceCast,castSpec:p.castSpec,skill:s.id,rank:u.ranks[s.id]||1,owner:u.id,x:p.x,y:p.y,rangeRevision:2}).effect;
  return e.lastWorldImpact?.blast?.radius!==undefined?e.lastWorldImpact.blast.radius*e.combat3d.scale:
    Math.max(18,e.effective(s,u).radius||0);
}
export function drawFlightGuide(c,C,e,u,s,pr,zoom,airPoint){
  const color=C.CLASSES[u.cls].color,points=pr.points;
  if(pr.lob)C.guideStroke(c,points,zoom,color,.24,.85);
  const lift=points.map(p=>airPoint(p,p.height??bowPlane));
  C.guideStroke(c,lift,zoom,color);
  for(const path of pr.paths||[])C.guideStroke(c,path.map(p=>airPoint(p,bowPlane)),zoom,color,.36);
  const circle=(at,r,alpha)=>{c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.setLineDash([4/zoom,7/zoom]);c.lineWidth=1.35/zoom;c.beginPath();c.arc(at.x,at.y,r,0,2*Math.PI);c.stroke();c.restore();};
  if(pr.goal&&Math.hypot(pr.goal.x-pr.x,pr.goal.y-pr.y)>8){
    circle(pr.lob?pr.goal:airPoint(pr.goal,bowPlane),s.cls==='archer'?C.PRECISION_RADIUS:14,.50);
  }
  for(const path of pr.paths||[]){const end=path.at(-1);if(end)circle(airPoint(end,bowPlane),12,.42);}
  if(pr.geometry){c.save();c.globalAlpha=.44;c.setLineDash([4/zoom,8/zoom]);C.drawSkillGeometry(c,pr.geometry,false,zoom);c.restore();}
  C.drawImpactGuide(c,{...pr,...(pr.lob?{}:airPoint(pr,bowPlane))},pr.radius,color,zoom,s.mode.startsWith('summon')||s.mode==='spiritConverge');
  if(pr.firstContact&&Math.hypot(pr.x-pr.firstContact.x,pr.y-pr.firstContact.y)>12)circle(pr.lob?pr.firstContact:airPoint(pr.firstContact,bowPlane),12,.58);
}
