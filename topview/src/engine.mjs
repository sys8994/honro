import {previewFlight} from './flight.mjs';
import {center} from './terrain.mjs';
import {direction,steerHeading,preciseTurnRate} from './space.mjs';
import {bowPlane} from './body.mjs';
import {partyIdentity} from './actor-geometry.mjs';
import {migrateMovementBudget} from './movement-budget.mjs';
const flying=u=>!!globalThis.HonroWorld.archetypes[u.honroVariant||u.honroType]?.flying;
// A playable hero walks 1.5 ground units per native movement unit (15 per HUD point).
// Keep existing budgets, refunds, reductions and saved fractions in canonical units.
const strideFactor=u=>u.side===0&&!u.summoned&&!u.enthrall&&!u.honroAlly&&!u.honroCivilian&&partyIdentity(u)?1.5:1;
const angleTo=(a,z)=>Math.atan2(a.y-z.y,z.x-a.x)*180/Math.PI;
const padAimRate=105*Math.PI/180;
const keyboardWalkTurnRate=18;
const yeonmokSightMeters=41,yeonmokPursuitMeters=46;
export function spatialEngine(C,space,projection,world) {
  const legacyMovement=typeof C.migrateMovementBudget!=='function';
  const GroundEngine=class GroundEngine extends C.Engine {
    constructor(...args){
      super(...args);
      for(const unit of this.b.units)migrateMovementBudget(unit);
    }
    walkOrigin(u){
      const at=center(u),held=u.tvCteSupport;
      return world?.cte&&held&&Math.hypot(held.x-at.x,held.y-at.y)<.001?held:at;
    }
    cteActorPosition(u){
      const at=this.walkOrigin(u);
      return world.toWorld(at.x,at.y,0,at.surfaceId,Number.isFinite(at.z)?at.z+.003:Infinity);
    }
    walkOccupancy(u){
      if(!world?.cte||flying(u))return;
      const origin=this.cteActorPosition(u);
      const hazard=u.side===1||u.honroAlly||u.summoned?this.worldBodies?.routeHazard(u,origin):null;
      const actors=this.b.units.filter(t=>t!==u&&!t.dead&&!t.airborne&&!flying(t)&&!t.eaterCapturedBy&&
        !t.summonFloating&&t.summonKind!=='lantern'&&!t.honroMonsterState?.mergedInto&&!t.honroVisualOnly)
        .map(t=>({...this.cteActorPosition(t),radius:t.r/world.scale}));
      return (p,r)=>hazard?.(p)||actors.some(t=>Math.abs(p.z-t.z)<1.2&&Math.hypot(p.x-t.x,p.y-t.y)<
        Math.min(t.radius+r,Math.hypot(origin.x-t.x,origin.y-t.y))-.00001);
    }
    walkRoute(u,to,searchRadius=Infinity){
      const steps=this.walkRouteSteps(u,to,searchRadius);
      let next=steps.next();
      while(!next.done)next=steps.next();
      return next.value;
    }
    *walkRouteSteps(u,to,searchRadius=Infinity,maxVisited=Infinity){
      const clearance={...this.walkClearance?.(u),maxVisited,allowPartial:Number.isFinite(maxVisited),smoothRoute:Number.isFinite(maxVisited)};
      const from=this.walkOrigin(u),occupied=this.walkOccupancy(u);
      this.walkRouteReceipts??=new WeakMap();this.walkRouteReceipts.delete(u);
      let route;
      if(world?.cte&&!flying(u)&&space.planSteps){
        const plan=yield* space.planSteps(from,to,u.r,searchRadius,occupied,clearance);
        route=plan.points;
        this.walkRouteReceipts.set(u,{partial:!!plan.partial});
        if(Number.isFinite(maxVisited))this.emit('enemyRoute',{actor:u.id,from:{...from},to:{...to},maxVisited,
          reason:plan.limited?'search-limited':route.length?'ready':'unreachable',partial:!!plan.partial,
          points:route.length,end:route.length?{...route.at(-1)}:null});
      }else{
        const args=[from,to,u.r,flying(u),searchRadius,occupied,clearance];
        route=space.routeSteps?yield* space.routeSteps(...args):space.route(...args);
      }
      if(route.length||!(u.side===1||u.honroAlly||u.summoned)||!this.worldBodies)return route;
      const landing=this.worldBodies.safeDrop(u,to)??this.worldBodies.safeHop(u,to);
      return landing?[landing]:route;
    }
    planWalk(u,to){
      const plan=space.plan(this.walkOrigin(u),to,u.r,Infinity,this.walkOccupancy(u),this.walkClearance?.(u));
      return {...plan,cost:plan.cost/strideFactor(u)};
    }
    velocity(u,s,angle,power){
      if(!C.planarCaster(this,u,s))return super.velocity(u,s,angle,power);
      const full=super.velocity(u,s,angle,1),base=Math.hypot(full.vx,full.vy);
      const speed=(s.branch==='rush'?750+base*.95:530+base*.73)*(.5+.5*Math.min(1,Math.max(0,power)));
      return {vx:Math.cos(angle*Math.PI/180)*speed,vy:-Math.sin(angle*Math.PI/180)*speed};
    }
    predictTurn(u,angle,power,order){return previewFlight(C,this,u,C.SKILLS.A09,angle,power,undefined,true,false,order);}
    supportedShot(p){return space.legal(p,3);}
    elevation(p){return space.elevation(p);}
    gearPath(u,dx,dy){
      const a=center(u),z={x:a.x+dx,y:a.y+dy},dist=Math.hypot(dx,dy);
      if(dist<2||!space.legal(a,u.r)||space.nearest(a,z,u.r)||!space.legal(z,u.r))return [];
      const steps=Math.ceil(dist/6),points=[];
      for(let i=0;i<=steps;i++){
        const x=a.x+dx*i/steps,y=a.y+dy*i/steps;
        if(this.b.units.some(t=>t!==u&&!t.dead&&!t.eaterCapturedBy&&Math.hypot(x-t.x,y-center(t).y)<t.r+u.r))return [];
        points.push({x,y:y+u.h*.5});
      }
      return points;
    }
    summonGround(p,r,air){
      if(air){
        if(world?.movement?.hasExterior)return space.legal(p,r,true)?{x:p.x,y:p.y}:null;
        return {x:Math.max(r,Math.min(space.width-r,p.x)),y:Math.max(r,Math.min(space.height-r,p.y))};
      }
      return space.free(p,r,false,[],q=>Math.hypot(q.x-p.x,q.y-p.y)<150);
    }
    useGate(){const ok=super.useGate();if(ok)delete this.active.tvPath;return ok;}
    stakeGround(p,h){
      const owner=this.unit(p.owner),r=p.skill==='M09'?owner.r:5;
      const start=h.terrain?{x:h.x+h.n.x*(r+1),y:h.y+h.n.y*(r+1)}:p;
      return space.legal(start,r)?start:null;
    }
    gateCandidate(){
      const u=this.active;if(!u||u.dead||u.retreat||u.side!==0)return;
      const gates=(this.b.stakes||[]).filter(g=>g.skill==='M09'&&g.side===u.side&&(g.expires??Infinity)>this.b.round);
      if(gates.length!==2)return;
      const d=g=>Math.hypot(u.x-g.x,center(u).y-g.y);
      return gates.filter(g=>d(g)<=(C.gateActivationRadius?.(g)??C.GATE_ACTIVATION_RADIUS)).sort((a,b)=>d(a)-d(b))[0];
    }
    gateResolution(u=this.active){
      const from=this.gateCandidate();
      if(!from||!u||u!==this.active)return {ok:false,reason:'서로 연결된 축지진목에 다가가세요.'};
      const to=this.b.stakes.find(g=>g.skill==='M09'&&g.side===u.side&&g.id!==from.id&&(g.expires??Infinity)>this.b.round);
      if(!this.canAct()||!this.grounded(u))return {ok:false,reason:'땅에 서서 사용하세요.'};
      if(u.gateTurn===this.b.round+':'+this.b.teamEnds[0])return {ok:false,reason:'이번 턴에는 이미 축지진목을 사용했습니다.'};
      const q=space.free(to,u.r,false,[],p=>Math.hypot(p.x-to.x,p.y-to.y)<=C.GATE_SEARCH_RADIUS&&!space.nearest(to,p,1));
      if(!q)return {ok:false,reason:'건너갈 수 있는 발디딤이 없습니다.'};
      const spot={x:q.x,y:q.y+u.h*.5},reason=this.gateDestinationReason?.(spot,from,to);
      return reason?{ok:false,reason}:{ok:true,reason:'축지진목 사용',from,to,spot};
    }
    activationAllies(){
      const b=this.b;
      if(!(b.honroStage>1))return this.heroesAlive();
      // The three households are separate encounters. A captive can take damage,
      // but cannot activate the encounter before the party comes to rescue them.
      const separateHouseholds=(b.tvCteCampaign||b.tvMap3)&&b.honroStage===7;
      return b.units.filter(v=>!v.dead&&v.hp>0&&(v.side===0||v.honroAlly||v.id==='objective')&&
        (!separateHouseholds||!v.honroCivilian));
    }
    refreshActivation(){
      if(!this.b.honroTopview)return super.refreshActivation();
      const allies=this.activationAllies();
      if(this.b.tvCteCampaign&&this.b.honroStage===1){
        const watchers=allies.map(hero=>this.awarenessPoint(hero));
        for(const foe of this.actors(1)){
          if(foe.awake||foe.honroObjectiveTarget)continue;
          const eye=this.awarenessPoint(foe);
          foe.awake=foe.aggroUntil>=this.b.round||watchers.some(point=>
            Math.hypot(eye.x-point.x,eye.y-point.y,eye.z-point.z)<yeonmokSightMeters&&
            !this.sweepTerrain(eye,point,.035,face=>face.kind!=='water'));
        }
        return;
      }
      const sight=1150;
      for(const foe of this.actors(1)){
        if(foe.awake)continue;
        const a=center(foe);
        if(foe.honroObjectiveTarget)continue;
        foe.awake=foe.aggroUntil>=this.b.round||allies.some(hero=>{
          const z=center(hero),d=Math.hypot(a.x-z.x,a.y-z.y);
          return d<180||d<sight&&!space.nearest(a,z,2,true,[],true);
        });
      }
    }
    awarenessPoint(unit){
      const foot=this.actorWorld(unit);
      return {...foot,z:foot.z+Math.min(1.55,Math.max(.42,unit.h/this.combat3d.scale*1.34))};
    }
    combatEnemies(){
      if(this.b.tvCteCampaign&&this.b.honroStage===1){
        const allies=this.activationAllies().map(unit=>this.actorWorld(unit));
        return this.actors(1).filter(foe=>{
          if(!foe.awake||foe.summoned||foe.honroObjectiveTarget||foe.honroMonsterState?.mergedInto||
            foe.honroMonsterState?.attachedTo||this.smallRoostHolding(foe))return false;
          const at=this.actorWorld(foe);
          return foe.aggroUntil>=this.b.round||allies.some(point=>Math.hypot(at.x-point.x,at.y-point.y,at.z-point.z)<yeonmokPursuitMeters);
        });
      }
      const foes=super.combatEnemies();
      if(!this.b.honroTopview)return foes;
      const allies=this.activationAllies();
      const pursuit=1550;
      return foes.filter(foe=>foe.aggroUntil>=this.b.round||allies.some(hero=>Math.hypot(hero.x-foe.x,center(hero).y-center(foe).y)<pursuit));
    }
    damageDistance(u,p){const c=this.damageAim(u);return Math.hypot(c.x-p.x,c.y-p.y);}
    origin(u,angle,body=false){const c=body?center(u):this.damageAim(u),a=angle*Math.PI/180,reach=body?4:Math.min(u.r+4,32);return {x:c.x+Math.cos(a)*reach,y:c.y-Math.sin(a)*reach};}
    projectileOrigin(u,s,angle){
      if(s.branch==='rush')return center(u);
      const a=this.damageAim(u),z=this.origin(u,angle),h=s.phase==='terrain'||s.phase==='all'?null:space.nearest(a,z,3,true,[],true);
      return h?{x:h.x+h.n.x*.05,y:h.y+h.n.y*.05}:z;
    }
    face(u,dx,dy){
      if(Math.hypot(dx,dy)<1e-6)return;
      u.tvHeading=direction(dx,dy);u.angle=Math.atan2(-dy,dx)*180/Math.PI;u.facing=dx>=0?1:-1;
    }
    walkVector(u,dx,dy,dt,waypoint,arrive=true){
      return u?this.worldBodies.orderMotion(u,dx,dy,dt,waypoint,strideFactor(u),false,arrive):0;
    }
    moveVector(dx,dy,dt){if(!this.canAct())return;const u=this.active;delete u.tvPath;
      const moved=this.walkVector(u,dx,dy,dt);
      const app=globalThis.HonroApp;if(moved>0&&app?.engine===this)globalThis.HonroAttackCamera?.resume(app.scene);
      this.refreshActivation();}
    worldAttackPlans=new WeakMap();
    get worldAttackPlan(){return this.worldAttackPlans.get(this.active);}
    set worldAttackPlan(plan){
      if(!this.active)return;
      if(plan)this.worldAttackPlans.set(this.active,plan);
      else this.worldAttackPlans.delete(this.active);
    }
    enemyPosition(u){return this.actorWorld(u);}
    enemyGroupSupport(u){return this.worldBodies?.get(u).ground?.id;}
    finishAction(reviewed=false,u=this.active){
      if(u){
        this.worldAttackPlans.delete(u);
        delete u.tvPath;
        if(this.groupAction(u))this.worldBodies?.cancelMotion?.(u);
      }
      return super.finishAction(reviewed,u);
    }
    fireFor(owner,...args){
      const priorShot=this.b.shot;
      const ok=super.fireFor(owner,...args);
      if(ok){
        delete owner.tvPath;
        this.worldAttackPlans.delete(owner);
        if(owner.side===0&&globalThis.HonroApp?.engine===this)globalThis.HonroTopview.cancelFieldMove?.();
      }
      if(ok&&owner&&this.b.shot!==priorShot){
        const shots=this.b.projectiles.filter(p=>p.owner===owner.id&&p.shot===this.b.shot);
        if(shots.length){
          // The center projectile is also the exact bearing of an aimed spread.
          const shot=shots[Math.floor(shots.length/2)],at=shot.xyz;
          const launchState=this.projectileLaunchState?.(shot);
          const projectile=at&&{id:shot.id,shot:shot.shot,x:at.x,y:at.y,z:at.z,vx:at.vx,vy:at.vy,vz:at.vz,
            ...(launchState?{launchState}:null)};
          const swordRelease=this.hwigyeomWaveRelease?.(owner,shot);
          this.actionMarker(owner,{phase:'release',skill:shot.skill,shot:shot.shot,elapsed:0,
            ...(swordRelease?{swordRelease}:null)});
          this.emit('topviewActorLaunch',{id:owner.id,skill:shot.skill,projectile,
            encounterTarget:this.groupAction(owner)&&args[5]?.id});
        }else if(/^(?:M|L?O)(?:0[1-9]|1[0-6]|99)$/.test(args[0])){
          this.emit('topviewActorLaunch',{id:owner.id,skill:args[0],angle:owner.angle});
        }
      }
      return ok;
    }
    walk(u,d,dt){const v=u.tvEnemyBearing||{x:d,y:0};return this.walkVector(u,v.x,v.y,dt)>0;}
    jump(u=this.active){return !!u&&this.canAct()&&!this.noncombatWalk()&&this.worldBodies?.jump(u)===true;}
    canAim(){return this.canAct()&&!this.active?.retreat;}
    jumpCost(u){return this.worldBodies?.jumpCost(u)??super.jumpCost(u);}
    travelToward(u,to,dt){
      const a=this.walkOrigin(u);let path=u.tvPath;
      const autonomous=u.side!==0||u.honroAlly||u.summoned||u.enthrall;
      if(!path?.length){path=this.walkRoute(u,to);u.tvPath=path;}
      const g=path[0];if(!g)return false;
      const d=Math.hypot(g.x-a.x,g.y-a.y);
      const motion=this.worldBodies?.motionState?.(u);
      const support=motion?.ground?.surfaceId??a.surfaceId;
      const onGoalSupport=!g.surfaceId||g.surfaceId===a.surfaceId&&(!motion||motion.ground?.surfaceId===g.surfaceId);
      const prior=this.walkProgress?.get(u),previous=prior?.goal===g&&prior.position;
      const dx=previous?a.x-previous.x:0,dy=previous?a.y-previous.y:0;
      const fraction=previous?Math.max(0,Math.min(1,((g.x-previous.x)*dx+(g.y-previous.y)*dy)/(dx*dx+dy*dy||1))):0;
      const crossed=previous&&(!motion||motion.tick===prior.tick+1)&&prior.support===support&&
        Math.hypot(g.x-previous.x-dx*fraction,g.y-previous.y-dy*fraction)<=3;
      if((d<=3||crossed)&&onGoalSupport){
        path.shift();
        this.walkProgress?.delete(u);
        // A passed route point is not a stop. Queue the next leg in this same
        // physics tick instead of sending HPX an empty, braking frame.
        return path.length&&autonomous?this.travelToward(u,to,dt):true;
      }
      if(g.hpxJump&&!u.jumping){
        const launched=this.worldBodies.jump(u,g.hpxJump);
        if(launched)delete g.hpxJump;
        return launched;
      }
      if(this.worldBodies){
        this.walkProgress??=new WeakMap();
        const scale=this.combat3d?.scale??1;
        let progress=this.walkProgress.get(u);
        if(progress?.goal!==g){progress={goal:g,best:d,idle:0};this.walkProgress.set(u,progress);}
        progress.position={x:a.x,y:a.y};progress.support=support;progress.tick=motion?.tick;
        const command=motion?.command;
        const commanded=command&&command.tick===motion.tick;
        if(d<progress.best-.015*scale){progress.best=d;progress.idle=0;}
        else if(commanded)progress.idle+=dt;
        const blocked=commanded&&command.blocked>=.45;
        if(!u.jumping&&(progress.idle>.5||blocked)){
          delete u.tvPath;
          this.walkProgress.delete(u);
          this.worldBodies.cancelMotion?.(u);
          this.emit('enemyMove',{actor:u.id,reason:'blocked',remaining:d/scale,command});
          return false;
        }
        // HPX returns a queued distance. Only its next committed foot/support can finish this waypoint.
        const queued=this.walkVector(u,g.x-a.x,g.y-a.y,dt,g,!autonomous||path.length===1||!!path[1]?.hpxJump);
        if(queued>.01)return true;
        delete u.tvPath;
        this.worldBodies.cancelMotion?.(u);
        return false;
      }
      const moved=this.walkVector(u,g.x-a.x,g.y-a.y,Math.min(dt,d/u.walkSpeed),g);
      const at=this.walkOrigin(u);
      if(Math.hypot(g.x-at.x,g.y-at.y)<=3&&(!g.surfaceId||g.surfaceId===at.surfaceId))path.shift();
      else if(moved<.01)delete u.tvPath;
      return moved>.01;
    }
    enemyDecisions=new WeakMap();
    decisionActors(){
      return this.enemyGroup?.solo===false
        ? this.b.enemyTurn.actions.map(a=>this.unit(a.owner)).filter(Boolean)
        : this.active?[this.active]:[];
    }
    observeEnemyDecisionWall(now,running){
      const previous=this.enemyDecisionWall;
      if(!Number.isFinite(now)||now<0){this.enemyDecisionWall=null;return;}
      const observed=new Map();
      if(running)for(const u of this.decisionActors()){
        const progress=this.observeEnemyDecision(0,u);
        if(!progress)continue;
        const old=previous?.observed.get(u);
        if(old?.progress===progress&&now>=previous.at){
          const elapsed=(now-previous.at)/1000;
          progress.wallElapsed=(progress.wallElapsed??0)+elapsed;
          // A physics step may already have reset the idle clock.
          if(!progress.planning&&old.advances===progress.advances)progress.wallIdle=(progress.wallIdle??0)+elapsed;
          if(!this.observeEnemyDecision(0,u))continue;
        }
        observed.set(u,{progress,advances:progress.advances});
      }
      this.enemyDecisionWall={at:now,observed};
    }
    observeEnemyDecision(dt,u=this.active){
      const b=this.b;
      if(!this.worldBodies||b.side!==1||!u||u.dead||!this.enemyDeciding(u)){
        if(u)this.enemyDecisions.delete(u);
        return;
      }
      const motion=this.worldBodies.motionState(u),at=motion?.position??this.actorWorld(u);
      let progress=this.enemyDecisions.get(u);
      if(progress?.round!==b.round){
        progress={round:b.round,position:{...at},idle:0,elapsed:0,advances:0};
        this.enemyDecisions.set(u,progress);
      }
      progress.elapsed+=dt;
      progress.planning=this.groupPlanningState?.(u);
      const waypoint=u.tvPath?.[0]??u.aiMove?.path[u.aiMove.index];
      const scale=this.combat3d.scale;
      const foot=u.tvPath?.length?this.walkOrigin(u):u;
      const distance=waypoint?Math.hypot(waypoint.x-foot.x,waypoint.y-foot.y):0;
      const routeAdvanced=waypoint&&progress.goal===waypoint&&progress.distance-distance>=.08*scale;
      const rate=motion?.velocity?Math.hypot(motion.velocity.x,motion.velocity.y,motion.velocity.z):0;
      const physicalTravel=(motion?.airborne||motion?.forced&&rate>=.35)&&
        Math.hypot(at.x-progress.position.x,at.y-progress.position.y,at.z-progress.position.z)>=.08;
      const advanced=routeAdvanced||physicalTravel;
      if(progress.goal!==waypoint){progress.goal=waypoint;progress.distance=distance;}
      if(advanced){
        progress.position={...at};progress.distance=distance;progress.idle=0;progress.wallIdle=0;
        progress.advances++;
      }else if(progress.planning==='working'){
        progress.idle=0;progress.wallIdle=0;progress.advances++;
      }else if(!progress.planning)progress.idle+=dt;
      if(progress.planning)return progress;
      // Committed attacks use flight/summon/review and leave this decision guard.
      // A leftover projectile or warning from another action cannot keep this actor planning forever.
      const wallIdle=progress.wallIdle??0;
      if(progress.idle+1e-9<5&&wallIdle+1e-9<5)return progress;
      const receipt={actor:u.id,round:b.round,elapsed:progress.elapsed,idle:progress.idle,
        wallElapsed:progress.wallElapsed??0,wallIdle,clock:wallIdle+1e-9>=5?'wall':'simulation',
        position:{...at},moveLeft:u.moveLeft,command:motion?.command,reason:'no-progress'};
      delete u.aiAim;delete u.aiMove;delete u.moveTarget;delete u.tvPath;
      this.worldAttackPlans.delete(u);
      this.worldBodies.cancelMotion?.(u);
      this.walkProgress?.delete(u);
      u.intent='진행 불가 · 경계';
      this.emit('enemyStall',receipt);
      this.enemyDecisions.delete(u);
      this.finishAction(false,u);
    }
    integrateBody(u,dt){
      if(Math.hypot(u.vx||0,u.vy||0)<2){u.vx=u.vy=0;u.jumping=false;return false;}
      const a=this.walkOrigin(u),intended={x:a.x+u.vx*dt,y:a.y+u.vy*dt};
      const clearance=this.walkClearance?.(u);
      if(u.equipmentState?.wallSlow){const h=space.nearest(a,intended,u.r,flying(u),[],false,clearance);if(h)C.gearWallContact(this,u,h.n);}
      const z=space.move(a,u.vx*dt,u.vy*dt,u.r,flying(u),clearance),damp=Math.exp(-9*dt);
      if(world?.cte&&z.surfaceId)u.tvCteSupport=z;
      u.vx=Math.abs(z.x-a.x)<.001?0:u.vx*damp;u.vy=Math.abs(z.y-a.y)<.001?0:u.vy*damp;
      u.x=z.x;u.y=z.y+u.h*.5;u.jumping=false;return true;
    }
    tick(dt=this.simulationStep??C.STEP){
      if(legacyMovement)for(const unit of this.b.units)migrateMovementBudget(unit);
      this.aiClock=(this.aiClock??0)+dt;
      const product=globalThis.HonroTopview,app=globalThis.HonroApp;
      if(app?.engine===this){const turn=this.b.round+'|'+this.b.active;
        if(this.controlTurn!==undefined&&this.controlTurn!==turn)app.cancelInput({keepPan:this.b.side===0&&this.b.phase==='aim'});this.controlTurn=turn;
        if(this.usesHybridAim)app.scene?.syncAim3dTurn?.();
      }
      if(this.canAct()&&app?.engine===this&&app.canInput()){
        const u=this.active,keys=product.controls,dx=keys.x,dy=keys.y;
        const aiming=this.b.tvMoveLocked||keys.shift||app.charging||this.usesHybridAim&&app.scene?.aimMode();
        const keyboard=keys.source==='keyboard';
        const walking=!aiming&&keyboard&&(dx||dy);
        if(!aiming&&!dx&&!dy)product.updateFieldMove?.();
        if(aiming&&this.usesHybridAim){
          if(dx||dy)product.updateAim3d?.(this,u,dt/app.playbackSpeed(),dx,dy,keys.source);
        }else if(dx||dy){
          const view=app.scene?.directionProjection?.(u,aiming?bowPlane:0)||projection;
          const raw=view.inverse(dx,dy),want=direction(raw.x,raw.y);
          const prev=u.tvHeading??{x:Math.cos(u.angle*Math.PI/180),y:-Math.sin(u.angle*Math.PI/180)};
          let v=want;
          if(aiming){
            const rate=(keyboard?preciseTurnRate:padAimRate)*(app.profile.settings.aimTurnScale??1);
            v=steerHeading(prev,want,view,rate*dt/app.playbackSpeed());
          }else if(walking&&this.keyboardWalker===u&&prev.x*want.x+prev.y*want.y>-.97){
            v=steerHeading(prev,want,view,keyboardWalkTurnRate*dt/app.playbackSpeed());
          }
          delete u.tvPath;this.face(u,v.x,v.y);
          if(!aiming)this.moveVector(v.x,v.y,dt*Math.min(1,Math.hypot(dx,dy)));
        }else if(!aiming&&u.tvPath?.length&&u.moveLeft>0)this.travelToward(u,u.tvPath.at(-1),dt);
        this.keyboardWalker=walking?u:null;
      }else this.keyboardWalker=null;
      super.tick(dt);
      for(const u of this.decisionActors())this.observeEnemyDecision(dt,u);
    }
    bestShot(u,s,target){
      const a=this.damageAim(u),t=this.damageAim(target),base=angleTo(a,t);let best=null;
      for(const delta of [0,-3,3,-8,8]){const angle=base+delta,power=.78;
        const hit=this.predict(u,s,angle,power,target,false);
        const error=Math.hypot(hit.x-t.x,hit.y-t.y);
        if(!best||error<best.error)best={angle,power,error,hit,score:1000-error};
        if(error<=target.r+8)break;
      }
      return best;
    }
    worldMeleeAim(u,skill,target){
      const a=this.aimWorld(u),b=this.aimWorld(target),angle=angleTo(a,b);
      const beast=skill.mode.startsWith('beast');
      const range=beast?u.r+target.r+C.beastReach(u)+Math.min(u.moveLeft,C.beastTravelCap(u)):C.meleeRange(u,skill,.7);
      const gap=beast?this.spatialBeastGap?.(u,target):undefined;
      const contact=beast?this.grounded(u)&&(gap===undefined?
        Math.hypot(u.x-target.x,center(u).y-center(target).y)<=range:
        gap<=C.beastReach(u)+Math.min(u.moveLeft,C.beastTravelCap(u)))&&
        C.beastLaneClear(this,u,target):Number.isFinite(range)&&range>0&&
        this.spatialMeleeContact(u,target,range,-angle*Math.PI/180,C.meleeSpan(u,skill,.7));
      return contact&&this.spatialMeleeAllows(u,target)?{angle,power:.7}:null;
    }
    *worldAttackSteps(u,targets,skills,takeProbe,replay){
      let resume=replay&&targets.some(t=>t.id===replay.target)&&skills.some(s=>s.id===replay.skill)?replay:null;
      for(const target of targets)for(const skill of skills){
        if(resume&&(target.id!==resume.target||skill.id!==resume.skill))continue;
        const key=this.worldAttackKey(u,target),charged=resume?.index;
        resume=null;
        const shot=yield* this.worldShotSteps(u,skill,target,
          index=>takeProbe({target:target.id,skill:skill.id,index:index??0},Number.isInteger(charged)&&index===charged),1,charged);
        if(shot?.reachable&&!this.worldAttackStale(u,target,key))return {skill,shot,target,key};
        yield;
      }
      return null;
    }
    worldAttackInputs(u,target){
      const origin=this.aimWorld(u),aim=this.aimWorld(target);
      return {origin,aim,environment:JSON.stringify([this.b.fields,this.b.drafts,this.b.honroState?.waterfallSight])};
    }
    worldAttackKey(u,target){
      const key=this.groupAction(u)&&this.planningHead?{head:this.planningHead(u)}:this.planningKey(u);
      return {key,...this.worldAttackInputs(u,target)};
    }
    worldAttackStale(u,target,saved){
      const now=this.worldAttackInputs(u,target),moved=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.08;
      const stale=this.groupAction(u)
        ? (this.planningHead?.(u)??this.planningKey(u).head)!==saved.key?.head
        : this.planningStale(saved.key,u);
      return stale||saved.environment!==now.environment||target.dead||target.eaterCapturedBy
        ||moved(saved.origin,now.origin)||moved(saved.aim,now.aim);
    }
    worldAimStale(u,target,saved){
      const now=this.worldAttackInputs(u,target),key=this.planningKey(u);
      const moved=(a,b,tolerance)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>tolerance;
      // An unrelated actor settling on a slope must not cancel a telegraphed
      // shot. Its actual flight still collides with the live world and bodies.
      return key?.head!==saved.key?.head||saved.environment!==now.environment||
        moved(saved.origin,now.origin,.15)||moved(saved.aim,now.aim,.25);
    }
    beginWorldEnemyMove(u,target,range,reposition){
      const steps=this.beginWorldEnemyMoveSteps(u,target,range,reposition);
      let next=steps.next();
      while(!next.done)next=steps.next();
      return next.value;
    }
    *beginWorldEnemyMoveSteps(u,target,range,reposition){
      if(u.moveLeft<=3||u.fixed&&!C.flyingEnemy(u))return false;
      const a=this.actorWorld(u),b=this.actorWorld(target),dx=b.x-a.x,dy=b.y-a.y;
      const distance=Math.hypot(dx,dy),scale=this.combat3d.scale;
      if(distance<.01)return false;
      if(C.beastKind(u)&&this.spatialBeastGap){
        this.face(u,dx,dy);
        // A quadruped's front capsule can reach its target before its legacy root radius.
        range=Math.max(range,distance-this.spatialBeastGap(u,target)/scale+.015);
      }
      const budget=u.moveLeft/scale;
      const travel=Math.min(budget,Math.max(0,distance-range));
      const offset=reposition&&travel<.24?Math.min(budget*.75,.7)*(u.id.length%2?1:-1):0;
      const step=travel/distance;
      const goal=this.combat3d.toLegacy({x:a.x+dx*step-dy/distance*offset,y:a.y+dy*step+dx/distance*offset,z:a.z},true);
      if(!C.routeGuardAllows(this,u,{x:goal.x,y:goal.y+u.h*.5}))return false;
      // Return a usable route prefix before a long hillside search consumes
      // the whole decision window. Continue that same intent after walking it.
      u.tvPath=yield* this.walkRouteSteps(u,goal,u.moveLeft+2*space.cell,32);
      if(!u.tvPath?.length&&this.b.tvCteCampaign&&!flying(u)&&travel>.5){
        const reach=Math.min(travel,1.7)/distance;
        for(const side of [0,.45,-.45]){
          const local=this.combat3d.toLegacy({x:a.x+dx*reach-dy/distance*side,
            y:a.y+dy*reach+dx/distance*side,z:a.z},true);
          if(C.routeGuardAllows(this,u,{x:local.x,y:local.y+u.h*.5}))
            u.tvPath=yield* this.walkRouteSteps(u,local,u.moveLeft+2*space.cell,16);
          if(u.tvPath?.length)break;
        }
      }
      return !!u.tvPath?.length;
    }
    worldEnemyAction(u,t,available){
      const b=this.b,previous=this.worldAttackPlans.get(u),action=this.groupAction(u);
      const saved=action?.navigation;
      const plan=previous?.round===b.round?previous:{
        actor:u,round:b.round,probes:saved?.probes??0,repositions:saved?.repositions??0,restarts:saved?.restarts??0,
        phase:u.tvPath?.length?'move':u.aiAim?'resume':saved?.phase??'approach',
        moveRange:saved?.range,moveReposition:saved?.reposition,partial:saved?.partial,
        routeSegments:saved?.segments??0,checkedSpecial:saved?.checkedSpecial,replay:saved?.probe,
      };
      this.worldAttackPlans.set(u,plan);
      const end=()=>{
        delete u.aiAim;
        u.intent='길목 경계';
        this.finishAction(false,u);
      };
      const move=(range,reposition,continuing=false)=>{
        plan.phase='route';plan.moveTarget=t;plan.moveRange=range;plan.moveReposition=reposition;
        if(!continuing)plan.routeSegments=0;
        plan.moveSteps=this.beginWorldEnemyMoveSteps(u,t,range,reposition);
      };
      // Persist bounded navigation progress. The partial iterator itself is
      // recalculated from the actor's real foot and remaining movement budget.
      try{
        const first=available.length?(b.round+u.id.length)%available.length:0;
        const skills=available.slice(first).concat(available.slice(0,first)).slice(0,2);
        const meleeOnly=skills.length>0&&skills.every(s=>s.mode.startsWith('beast'));
        if(meleeOnly&&!u.aiAim){
          const scripted=u.honroTargetId&&(u.honroTargetUntil||0)>=b.round;
          const alternatives=scripted||t.side===u.side?[]:b.units.filter(target=>
            target!==t&&this.guidanceTarget(u,target)).sort((a,c)=>
            this.spatialBeastGap(u,a)-this.spatialBeastGap(u,c));
          const immediate=[t,...alternatives].find(target=>
            skills.some(skill=>this.worldMeleeAim(u,skill,target)));
          if(immediate)t=immediate;
        }
        const range=(C.preferredRange(u)[1]+(meleeOnly?0:90))/this.combat3d.scale;
        if(plan.phase==='approach'){
          const a=this.actorWorld(u),z=this.actorWorld(t);
          plan.phase='aim';
          if(Math.hypot(a.x-z.x,a.y-z.y)>range)move(range,false);
        }
        if(plan.phase==='route'){
          if(!plan.moveSteps)move(plan.moveRange,plan.moveReposition,true);
          else if(plan.moveTarget!==t){
            if(++plan.restarts>2)return end();
            move(plan.moveRange,plan.moveReposition);
          }
          const result=this.continuePlanning(plan.moveSteps);
          if(!result)return;
          plan.moveSteps=null;
          plan.partial=!!this.walkRouteReceipts?.get(u)?.partial;
          plan.phase=result.value?'move':'aim';
        }
        if(plan.phase==='move'){
          if(u.jumping){u.intent='턱 넘기';return;}
          if(meleeOnly&&skills.some(skill=>this.worldMeleeAim(u,skill,t))){
            delete u.tvPath;this.worldBodies.cancelMotion(u);plan.partial=false;
          }else if(u.moveLeft>3&&u.tvPath?.length){
            if(this.travelToward(u,u.tvPath.at(-1),this.simulationStep)){u.intent='사선 찾기';return;}
            plan.partial=false;
          }
          delete u.tvPath;
          if(plan.partial&&plan.routeSegments<6&&u.moveLeft>3){
            const here=this.actorWorld(u),target=this.actorWorld(t);
            if(Math.hypot(here.x-target.x,here.y-target.y)>plan.moveRange+.12){
              // A bounded path search ending is not an attack destination.
              // Continue the existing move intent before paying for ballistics.
              plan.routeSegments++;move(plan.moveRange,plan.moveReposition,true);return;
            }
          }
          plan.phase='aim';
        }
        if(!plan.checkedSpecial){
          plan.checkedSpecial=true;
          if(!u.aiAim&&this.tryEnemySpecialAction(u,t))return;
        }
        if(!available.length){u.intent='기력 회복';this.finishAction(false,u);return;}
        if(u.aiAim){
          const selected=this.unit(u.aiAim.targetId??u.aiAim.target);
          if(selected&&!selected.dead&&!selected.eaterCapturedBy&&available.some(s=>s.id===u.aiAim.skill)&&
              (action||plan.phase==='resume'||!this.worldAimStale(u,selected,plan.key)))return super.enemyAction(u);
          // An unavailable target gives this actor a bounded pre-release replan.
          if(action||plan.phase!=='resume'){
            this.planRestarts++;
            if(++plan.restarts>2)return end();
          }
          delete u.aiAim;
          plan.steps=null;
          plan.phase='aim';
        }
        if(plan.target!==t||!plan.steps||this.worldAttackStale(u,t,plan.key)){
          if(plan.steps){
            this.planRestarts++;
            if(++plan.restarts>2)return end();
          }
          plan.target=t;
          plan.key=this.worldAttackKey(u,t);
          const limit=plan.repositions||u.moveLeft<=3?5:4;
          plan.probe=plan.replay;
          plan.steps=this.worldAttackSteps(u,C.targetOptions(this,u,t,2),skills,(probe,replay)=>{
            if(!replay){
              if(plan.probes>=limit)return false;
              plan.probes++;
            }
            plan.probe=probe;
            return true;
          },plan.replay);
          plan.replay=undefined;
        }
        const result=this.continuePlanning(plan.steps);
        if(!result)return;
        plan.steps=null;plan.probe=undefined;
        if(result.value){
          const {skill,shot,target,key}=result.value;
          delete u.tvPath;
          const heading=direction(Math.cos(shot.angle*Math.PI/180),-Math.sin(shot.angle*Math.PI/180));
          u.tvEnemyBearing=heading;u.tvHeading=heading;u.facing=heading.x>=0?1:-1;
          u.aiAim={skill:skill.id,angle:shot.angle,power:shot.power,age:0,target:target.id};
          u.intent=skill.name+' · 준비';
          plan.key=key;
          this.emit('change');
          if(action)this.emit('save');
          return;
        }
        if(plan.partial&&plan.routeSegments<3&&u.moveLeft>3&&plan.probes<5){
          plan.routeSegments++;move(plan.moveRange,plan.moveReposition,true);return;
        }
        if(!plan.repositions&&plan.probes<5){
          plan.repositions++;
          const retryRange=meleeOnly?(u.r+t.r)/this.combat3d.scale:range;
          move(retryRange,true);return;
        }
        end();
      }finally{
        if(action?.state==='ready')action.navigation={
          phase:plan.phase==='resume'?'aim':plan.phase,probes:plan.probes,repositions:plan.repositions,
          restarts:plan.restarts,range:plan.moveRange,reposition:plan.moveReposition,
          partial:plan.partial,segments:plan.routeSegments??0,checkedSpecial:!!plan.checkedSpecial,probe:plan.probe,
        };
      }
    }
    enemyAction(u=this.active){
      const b=this.b;
      if(!u||u.dead||u.enemyEffectCast||u.enemyEffectRecovery||
          (u.hp<=0||u.eaterCapturedBy||u.aiMove))return super.enemyAction(u);
      if(b.turnAge<.22)return;
      if(!u.aiAim&&u.moveLeft>3){
        const lure=C.lureStakeFor(this,u);
        if(lure&&this.travelToward(u,{x:lure.x,y:lure.y},this.simulationStep)){u.intent='유인진목에 이끌림';return;}
      }
      if(C.monsterTurn(this,u))return;
      if(u.aiAim&&u.aiAim.age<C.ENEMY_AIM_TELEGRAPH)return;
      const t=(b.honroStage>1&&(C.monsterPriorityTarget(this,u)||C.targetFor(this,u)))||this.heroesAlive().sort((a,c)=>this.damageDistance(a,this.damageAim(u))-this.damageDistance(c,this.damageAim(u)))[0];
      if(!t){
        const ended=this.checkEnd();
        if(!ended)this.finishAction(false,u);
        return ended;
      }
      const available=(u.loadout||[]).map(id=>C.SKILLS[id]).filter(s=>s&&!s.passive&&
        !this.enemyEffectSkill(u,s.id)&&this.canAfford(s,u,.08)&&this.skillAllowed(s,u)&&!this.cooldownLeft(u,s.id));
      return this.worldEnemyAction(u,t,available);
    }
  };
  return world.wrapEngine(GroundEngine,C,space);
}
