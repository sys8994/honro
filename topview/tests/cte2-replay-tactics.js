// Accelerated, native 30 Hz battle replay. Only the driver state lives outside the game.
async () => {
  const app=HonroApp,engine=app.engine,battle=engine.b,world=engine.combat3d;
  const {space}=HonroTopview,stage=battle.honroStage,step=engine.simulationStep;
  const core=HONRO_CORE,story=HonroStory,state=battle.honroState;
  const {inverseBallistics}=await import('/topview/src/inverse-ballistics.mjs');
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const alive=u=>u&&!u.dead&&u.hp>0;
  const xy=u=>engine.walkOrigin(u);
  const compact=u=>u&&({id:u.id,hp:u.hp,move:u.moveLeft,foot:engine.actorWorld(u),
    convoy:u.tvConvoyStep,stride:u.tvStride??0});
  const trace=window.cte2Replay??={serial:0,chapters:{},actions:[],visits:[],contacts:[]};
  const chapter=trace.chapters[stage]??={ticks:0,lastConvoy:0,convoySince:1,waypoint:0,skillTurns:0};
  let input=chapter.input;
  const actor=()=>engine.active;
  const flags=()=>Object.keys(state.flags).filter(id=>id.startsWith('event:')&&state.flags[id]===true);
  const event=id=>state.flags['event:'+id]===true;
  const local=key=>space.point(key);
  const scale=world.scale;
  const log=(action,data={})=>trace.actions.push({serial:++trace.serial,stage,round:battle.round,action,
    actor:compact(actor()),...data});
  const progress=(...items)=>console.debug('cte2 replay:',stage,battle.round,...items);

  if(trace.engine!==engine){
    trace.engine=engine;
    const normalContact=engine.onWorldContact;
    engine.onWorldContact=(projectile,hit)=>{
      normalContact?.(projectile,hit);
      if(projectile.owner==='p-archer'&&hit?.xyz)
        trace.contacts.push({stage,round:battle.round,shot:projectile.shot,skill:projectile.skill,
          id:hit.unit?.id??hit.worldSurface?.id??hit.terrain?.id,xyz:hit.xyz});
    };
  }

  function closeTo(u,goal,r=1.25){
    if(!goal)return false;
    const foot=engine.actorWorld(u),p=world.toWorld(goal.x,goal.y,0,goal.surfaceId);
    return dist(foot,p)<=r&&Math.abs(foot.z-p.z)<1.35;
  }
  function pathFor(u,goal){
    const offsets=[[0,0],[-.58,0],[.58,0],[0,-.58],[0,.58],[-1.15,0],[0,-1.15],[0,1.15],[1.15,0]];
    for(const [dx,dy] of offsets){
      const p=dx||dy?{x:goal.x+dx*scale,y:goal.y+dy*scale}:goal;
      if(!space.legal(p,u.r))continue;
      const route=engine.planWalk(u,p);
      if(route.points?.length)return route.points;
    }
    return [];
  }
  function move(goal,key){
    const u=actor();
    if(!goal||u.moveLeft<.2)return false;
    if(input.key!==key){
      input.key=key;
      input.path=pathFor(u,goal);
      input.pathFetched=true;
    }
    const points=input.path;
    if(!points?.length)return false;
    let from=xy(u),target=points[0];
    while(points.length&&dist(from,target)<.17*scale){
      points.shift();target=points[0];
    }
    if(!target)return false;
    const dx=target.x-from.x,dy=target.y-from.y;
    const travel=engine.walkVector(u,dx,dy,Math.min(step,Math.hypot(dx,dy)/u.walkSpeed));
    if(travel<=.001){
      input.path=[];
      return false;
    }
    input.walk=(input.walk??0)+travel/scale;
    engine.refreshActivation();
    app.dirty=true;
    return true;
  }

  function shotAt(u,targets,{deep=false}={}){
    const skill=core.SKILLS.A01,from=engine.aimWorld(u),limits=engine.aimElevation(u,skill);
    if(!limits||!u.loadout.includes(skill.id)||!engine.skillAllowed(skill,u))return false;
    const {policy,speedMin,speedMax}=engine.worldLaunchModel(u,skill),speedSpan=speedMax-speedMin;
    let probes=0;
    for(const target of targets){
      const to=engine.aimWorld(target),range=dist(from,to);
      if(range>42)continue;
      const angle=Math.atan2(from.y-to.y,to.x-from.x)*180/Math.PI;
      const tangent=Math.atan2(to.z-from.z,range)*180/Math.PI;
      const pitch=stage===1
        ? [Math.round(tangent+7),Math.round(tangent+13),limits.angle,limits.min,
          limits.min+4,-12,-8,-2,4,10,16,22,limits.max,Math.round(tangent+18)]
        : [Math.round(tangent+7),Math.round(tangent+13),limits.angle,-12,-8,-2,4,10,16,22,
          limits.min,limits.max,Math.round(tangent+18)];
      const elevations=[...new Set(pitch.map(v=>Math.max(limits.min,Math.min(limits.max,v))))];
      const origin=engine.projectileOrigin(u,skill,angle);
      const {acceleration,drag}=engine.worldForces({...origin,wind:skill.wind,gravityScale:skill.gravity,
        skill:skill.id,mode:skill.mode},policy);
      const hit=(heading,power,elev)=>{
        if(!engine.canAfford(skill,u,power)||probes>=120)return false;
        probes++;
        const prediction=engine.predict(u,skill,heading,power,target,false,false,elev);
        if(prediction.unit!==target.id)return false;
        const details={target:compact(target),predicted:prediction.firstContact?.xyz??prediction.xyz,
          angle:heading,power,elevation:elev,initialHeight:from.z,targetHeight:to.z};
        engine.face(u,Math.cos(heading*Math.PI/180),-Math.sin(heading*Math.PI/180));
        engine.setAimElevation(u,skill,elev);
        if(!engine.fire(skill.id,heading,power,false,undefined,elev))return false;
        chapter.skillTurns++;
        log('fire A01',{...details,shot:battle.shot});
        return true;
      };
      if(stage===1){
        // Preserve the verified tutorial shot order and ordinary power choices.
        for(const elev of elevations){
          if([1,.83,.66,.48,.3,.15].some(power=>hit(angle,power,elev)))return true;
        }
        continue;
      }
      for(const elev of elevations){
        for(const height of deep?[to.z,to.z+.3,to.z-.28]:[to.z]){
          const delta={x:to.x-origin.xyz.x,y:to.y-origin.xyz.y,z:height-origin.xyz.z};
          const solved=inverseBallistics(delta,acceleration,drag,elev*Math.PI/180,speedMin,speedMax,12);
          for(const candidate of solved.solutions){
            const power=Math.max(0,Math.min(1,(candidate.speed-speedMin)/speedSpan));
            if(hit(-candidate.heading*180/Math.PI,power,elev))return true;
          }
        }
      }
      if(range<12)for(const elev of elevations.slice(0,5)){
        if([1,.75,.45,.2].some(power=>hit(angle,power,elev)))return true;
      }
    }
    return false;
  }

  function defend(reason){
    log('defend',{reason,moved:input.walk??0,goal:input.key});
    app.defend();
  }

  function stageOne(u){
    const goals=['first','cart','more','witness','ridge'];
    while(chapter.waypoint<goals.length-1){
      const name=goals[chapter.waypoint],goal=local(name);
      if(!closeTo(u,goal,name==='first'?1.15:1.45)&&!event(name))break;
      if(!trace.visits.some(row=>row.stage===stage&&row.id===name))
        trace.visits.push({stage,id:name,round:battle.round,at:compact(u).foot,triggered:event(name)});
      if(name!=='first'&&!event(name)&&battle.honroEvents.some(row=>row.id===name)){
        defend('finish the actor turn within the native '+name+' region');
        return;
      }
      chapter.waypoint++;
    }
    const name=goals[chapter.waypoint],goal=local(name);
    if(battle.round===1&&!input.firstShot){
      input.firstShot=true;
      const target=engine.unit('foe-0');
      if(alive(target)&&shotAt(u,[target]))return;
    }
    if(move(goal,name))return;
    if(closeTo(u,goal,1.6)&&!trace.visits.some(row=>row.stage===stage&&row.id===name))
      trace.visits.push({stage,id:name,round:battle.round,at:compact(u).foot,triggered:event(name)});
    const nearby=engine.actors(1).filter(t=>alive(t)&&!t.honroObjectiveTarget&&dist(engine.actorWorld(t),engine.actorWorld(u))<6.5);
    if(u.hp>u.maxHp*.52&&nearby.length&&shotAt(u,nearby.slice(0,2)))return;
    defend('continue to '+name);
  }

  function stageTwo(u){
    const car=engine.unit('objective'),leg=car.tvConvoyStep??0,carFoot=engine.actorWorld(car);
    if(chapter.lastConvoy!==leg){
      chapter.lastConvoy=leg;
      chapter.convoySince=battle.round;
      log('convoy waypoint',{car:compact(car)});
    }
    const stalled=battle.round-chapter.convoySince;
    const foot=engine.actorWorld(u);
    const foes=engine.actors(1).filter(t=>alive(t)&&!t.honroObjectiveTarget)
      .map(t=>({t,at:engine.actorWorld(t)}));
    const targets=foes.filter(q=>dist(foot,q.at)<=39)
      .sort((x,y)=>(dist(carFoot,x.at)*.55+dist(foot,x.at)*.23+(x.t.hp/x.t.maxHp)*2)-
        (dist(carFoot,y.at)*.55+dist(foot,y.at)*.23+(y.t.hp/y.t.maxHp)*2));
    if(!input.triedShot&&event('procession-seen')){
      input.triedShot=true;
      if(shotAt(u,targets.slice(0,stalled>=3?6:4).map(q=>q.t),{deep:false}))return;
    }
    let name='archerPerch';
    if(event('procession-seen')){
      if(leg>=8)name='overwatchFerry';
      else if(leg>=4||stalled>=3)name='overwatchMiddle';
      if(stalled>=7&&leg<8)name='overwatchFerry';
      if(stalled>=10||chapter.descending){
        chapter.descending=true;
        const low=local('safeDescentLower');
        if(foot.z>5.5&&foot.y>10.5)name='safeDescentLower';
        else if(!closeTo(u,low,2.25)&&foot.x<25&&foot.z>3.5)name='safeDescentLower';
        else name='exit';
      }
    }
    let goal=local(name);
    if(!closeTo(u,goal,1.2)&&move(goal,name))return;
    if(!trace.visits.some(row=>row.stage===stage&&row.id===name)&&closeTo(u,goal,1.6))
      trace.visits.push({stage,id:name,round:battle.round,at:foot,triggered:event('procession-seen')});
    if(event('procession-seen')&&chapter.descending&&foot.z<6&&stalled>=10&&u.moveLeft>1){
      const threat=foes.sort((a,b)=>dist(carFoot,a.at)-dist(carFoot,b.at))[0];
      if(threat&&dist(foot,threat.at)>8){
        const at=xy(threat.t),uAt=xy(u),gap=dist(at,uAt),d=Math.min(gap,6*scale);
        goal={x:at.x+(uAt.x-at.x)*d/gap,y:at.y+(uAt.y-at.y)*d/gap};
        if(move(goal,'bank-'+threat.t.id))return;
      }
    }
    if(u.hp>u.maxHp*.24&&shotAt(u,targets.slice(0,stalled>=3?8:5).map(q=>q.t),{deep:stalled>=2}))return;
    defend('escort '+leg+' · '+name);
  }

  function report(){
    const obj=engine.unit('objective');
    return {stage,phase:battle.phase,side:battle.side,round:battle.round,ticks:chapter.ticks,
      shot:battle.shot,battleRng:battle.rng,battleSeed:battle.seed,mode:battle.mode,step,
      revision:battle.tvElevationRevision,binding:battle.tvCteBindingRevision,
      cte:!!world?.cte,map3:!!battle.tvMap3,custom:!!battle.honroCustom,done:app.done,
      actor:compact(actor()),heroes:engine.heroesAlive().map(u=>compact(u)),car:compact(obj),
      enemy:engine.actors(1).filter(u=>alive(u)&&!u.honroObjectiveTarget).map(compact),
      events:state.eventLog??[],flags:flags(),pending:state.pendingEvents,waypoint:chapter.waypoint,
      dialogue:app.dialogue&&{title:app.dialogue.title,after:app.dialogue.after,index:app.dialogue.index,
        card:app.scene?.cutscene?.card.id},
      paused:story.turnPaused(app),outcome:battle.winnerReason,cleared:Object.keys(app.profile.cleared),
      actions:trace.actions.length,skillTurns:chapter.skillTurns};
  }
  if(step!==1/30||!world.cte||battle.tvMap3||battle.honroCustom||battle.mode!=='campaign')
    throw Error('This replay requires the 30 Hz CTE2 campaign');
  const until=performance.now()+650;
  // The browser frame's budget is 4 ms. Each replay batch replaces many frames.
  engine.planningBudget(stage===1?4:60);
  if(stage===2&&!chapter.started&&!app.dialogue){
    chapter.started=true;
    progress('first battle update');
  }
  try{
    for(let i=0;i<340&&performance.now()<until;i++){
      if(app.done||app.screen!=='battle'||app.modal.classList.contains('open')||app.dialogue||story.turnPaused(app))break;
      if(['won','lost'].includes(battle.phase)){app.outcome();break;}
      if(engine.canAct()&&app.canInput()){
        const key=battle.round+'/'+actor().id;
        if(input?.turn!==key)input=chapter.input={turn:key};
        if(stage===1)stageOne(actor());
        else if(stage===2)stageTwo(actor());
      }
      if(app.dialogue||story.turnPaused(app))break;
      engine.tick(step);
      chapter.ticks++;
      if(!app.dialogue)app.missionTick(step);
      if(!app.dialogue&&['aim','enemy','ally','summon'].includes(battle.phase))story.turn(app);
    }
  }finally{engine.planningBudget();}
  return report();
}
