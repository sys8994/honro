import {temperament,assignDuty,activateDuties,dutyTarget,rankedSkills} from './monster-behavior.mjs';
import {previewFlight} from './flight.mjs';
import {center} from './terrain.mjs';
import {direction,steerHeading,preciseTurnRate} from './space.mjs';
import {bowPlane} from './body.mjs';
import {partyIdentity} from './actor-geometry.mjs';
import {crowded,standClear} from './cte/standing-room.mjs';
import {hauls,hauling,keepGate} from './cte/gate.mjs';
import {fixedMovementObstacle} from './hpx-parameters.mjs';
import {migrateMovementBudget} from './movement-budget.mjs';
import {summonHeading} from './deploy-facing.mjs';
const flying=u=>!!globalThis.HonroWorld.archetypes[u.honroVariant||u.honroType]?.flying;
// A playable hero walks 1.5 ground units per native movement unit (15 per HUD point).
// Keep existing budgets, refunds, reductions and saved fractions in canonical units.
const strideFactor=u=>u.side===0&&!u.summoned&&!u.enthrall&&!u.honroAlly&&!u.honroCivilian&&partyIdentity(u)?1.5:1;
const angleTo=(a,z)=>Math.atan2(a.y-z.y,z.x-a.x)*180/Math.PI;
const padAimRate=105*Math.PI/180;
// With the string drawn, the feet go slower.
const drawnWalk=.6;
const keyboardWalkTurnRate=18;
const yeonmokSightMeters=41,yeonmokPursuitMeters=46;
// Stage 2 onward (2026-12-13). The old 1150/1550 px figures came from the 2D
// maps and were about 10 m and 14 m on the Full 3D fields: an alerted pack a
// bowshot away simply stood still. A foe now notices the party at bow range
// with a clear line, its nearby pack wakes with it, and an awake foe keeps
// coming from farther out. Distant untouched encounters remain asleep.
const engagedSightMeters=22,engagedPursuitMeters=30,packAlertMeters=9;
// The practice field holds nine separate encounters on one ridge. They see and
// follow a shorter way, so one fight does not rouse the next.
const practiceSightMeters=13,practicePursuitMeters=19,practicePackMeters=16;
export function spatialEngine(C,space,projection,world) {
  const legacyMovement=typeof C.migrateMovementBudget!=='function';
  const layered=!!world?.cte?.terrainBodyIds?.length;
  const pursuitDistance=(a,b)=>layered?Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z):Math.hypot(a.x-b.x,a.y-b.y);
  const GroundEngine=class GroundEngine extends C.Engine {
    constructor(...args){
      super(...args);
      for(const unit of this.b.units)migrateMovementBudget(unit);
      // The summon turn also sets anim on pursuit-only turns. This callback
      // occurs only when the engine has resolved a real attack target.
      this.onAttackStart=id=>{
        if(this.unit(id)?.summoned&&!this.previewing)this.emit('topviewActorLaunch',{id});
      };
    }
    spawnSummon(owner,...args){
      const summon=super.spawnSummon(owner,...args);
      if(summon&&owner&&!summon.tvHeading)summon.tvHeading=summonHeading(owner,summon);
      if(summon?.tvHeading)summon.facing=summon.tvHeading.x>=0?1:-1;
      return summon;
    }
    walkOrigin(u){
      const at=center(u),held=u.tvCteSupport;
      return world?.cte&&held&&Math.hypot(held.x-at.x,held.y-at.y)<.001?held:at;
    }
    cteActorPosition(u){
      const at=this.walkOrigin(u);
      return world.toWorld(at.x,at.y,0,at.surfaceId,Number.isFinite(at.z)?at.z+.003:Infinity);
    }
    walkOccupancy(u,blocked){
      if(!world?.cte||flying(u))return;
      const origin=this.cteActorPosition(u);
      const hazard=u.side===1||u.honroAlly||u.summoned?this.worldBodies?.routeHazard(u,origin):null;
      const rejects=(p,r)=>blocked?.some(q=>Math.abs(p.z-q.z)<.70&&
        Math.hypot(p.x-q.x,p.y-q.y)<Math.min(r+.18,Math.hypot(origin.x-q.x,origin.y-q.y))-.001);
      const structures=this.b.units.filter(t=>t!==u&&fixedMovementObstacle(t,this.b.honroStage)).flatMap(t=>{
        const at=this.cteActorPosition(t),shape=this.actorShape?.(t,at);
        return shape?.parts??[shape??{x:at.x,y:at.y,low:at.z,high:at.z+1.2,radius:t.r/world.scale}];
      });
      const height=this.walkClearance?.(u)?.bodyHeight??1.2;
      return (p,r)=>hazard?.(p)||rejects(p,r)||structures.some(t=>
        p.z+height>t.low-t.radius&&p.z<t.high+t.radius&&Math.hypot(p.x-t.x,p.y-t.y)<
        Math.min(t.radius+r,Math.hypot(origin.x-t.x,origin.y-t.y))-.00001);
    }
    walkRoute(u,to,searchRadius=Infinity){
      const steps=this.walkRouteSteps(u,to,searchRadius);
      let next=steps.next();
      while(!next.done)next=steps.next();
      return next.value;
    }
    *walkRouteSteps(u,to,searchRadius=Infinity,maxVisited=Infinity,blocked,guide=false,query){
      const mind=guide&&temperament(u);
      const distant=guide&&mind!=='instinct'&&Math.hypot(to.x-u.x,to.y-u.y)>Math.max(world.scale*24,u.maxMove*3);
      const clearance={...(query?.body??this.walkClearance?.(u)),...(layered?{ignoreSlope:false}:null),maxVisited,allowPartial:Number.isFinite(maxVisited),smoothRoute:Number.isFinite(maxVisited),
        ...(guide&&layered?{guide:true,guideLimit:mind==='instinct'&&
          Math.abs(this.actorWorld(u).z-to.z)>3?768:distant?(mind==='command'?2048:1024):undefined,turnDistance:u.moveLeft/world.scale}:null)};
      const from=this.walkOrigin(u),occupied=query?.occupied??this.walkOccupancy(u,blocked);
      this.walkRouteReceipts??=new WeakMap();this.walkRouteReceipts.delete(u);
      let route;
      if(world?.cte&&!flying(u)&&space.planSteps){
        const plan=yield* space.planSteps(from,to,u.r,searchRadius,occupied,clearance);
        route=plan.points;
        this.walkRouteReceipts.set(u,{partial:!!plan.partial,cost:plan.cost,unreachable:!!plan.unreachable});
        if(Number.isFinite(maxVisited))this.emit('enemyRoute',{actor:u.id,from:{...from},to:{...to},maxVisited,
          reason:plan.limited?'search-limited':route.length?'ready':plan.unreachable?'unreachable':'blocked',partial:!!plan.partial,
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
      const plan=space.plan(this.walkOrigin(u),to,u.r,Infinity,this.walkOccupancy(u),{...this.walkClearance?.(u),...(layered?{ignoreSlope:false}:null)});
      return {...plan,cost:plan.cost/strideFactor(u)};
    }
    velocity(u,s,angle,power){
      if(!C.planarCaster(this,u,s))return super.velocity(u,s,angle,power);
      const full=super.velocity(u,s,angle,1),base=Math.hypot(full.vx,full.vy);
      const speed=(s.branch==='rush'?750+base*.95:530+base*.73)*(.5+.5*Math.min(1,Math.max(0,power)));
      return {vx:Math.cos(angle*Math.PI/180)*speed,vy:-Math.sin(angle*Math.PI/180)*speed};
    }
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
      const u=this.active;if(!u||u.dead||u.retreat||u.search||u.side!==0)return;
      const gates=(this.b.stakes||[]).filter(g=>g.skill==='M09'&&g.side===u.side&&(g.expires??Infinity)>this.b.round);
      if(gates.length!==2)return;
      const d=g=>Math.hypot(u.x-g.x,center(u).y-g.y);
      return gates.filter(g=>d(g)<=(C.gateActivationRadius(g,C.linkedBoost(this,g)))).sort((a,b)=>d(a)-d(b))[0];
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
      return b.units.filter(v=>!v.dead&&v.hp>0&&(v.side===0||v.honroAlly||v.id==='objective')&&!v.honroSheltered&&
        (!separateHouseholds||!v.honroCivilian));
    }
    refreshActivation(){
      if(!this.b.honroTopview)return super.refreshActivation();
      const allies=this.activationAllies();
      if(this.b.tvCteCampaign&&this.worldBodies&&space.map?.actorSites)return activateDuties(this,space.map,allies);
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
      const practice=this.b.mode==='practice';
      const sight=(practice?practiceSightMeters:engagedSightMeters)*(this.combat3d?.scale??112.5);
      const woken=[];
      for(const foe of this.actors(1)){
        if(foe.awake)continue;
        const a=center(foe);
        if(foe.honroObjectiveTarget)continue;
        foe.awake=foe.aggroUntil>=this.b.round||allies.some(hero=>{
          const z=center(hero),d=Math.hypot(a.x-z.x,a.y-z.y);
          return d<180||d<sight&&!space.nearest(a,z,2,true,[],true);
        });
        if(foe.awake)woken.push(foe);
      }
      // One alerted member rouses the rest of its own nearby pack. Separate
      // packs and held roosts still need their own sighting or a real hit.
      const reach=(practice?practicePackMeters:packAlertMeters)*(this.combat3d?.scale??112.5);
      for(const first of woken){
        const a=center(first);
        for(const mate of this.actors(1)){
          if(mate.awake||mate.honroObjectiveTarget||!first.group||mate.group!==first.group||this.smallRoostHolding(mate))continue;
          const z=center(mate);
          if(Math.hypot(a.x-z.x,a.y-z.y)<=reach)mate.awake=true;
        }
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
          if(foe.tvDuty?.mission==='wait')return false;
          if(foe.honroMonsterWindup||foe.enemyEffectCast||foe.tvDuty?.returning)return true;
          if(!foe.awake||foe.summoned||foe.honroObjectiveTarget||foe.honroMonsterState?.mergedInto||
            foe.honroMonsterState?.attachedTo||this.smallRoostHolding(foe))return false;
          const at=this.actorWorld(foe);
          return foe.aggroUntil>=this.b.round||allies.some(point=>Math.hypot(at.x-point.x,at.y-point.y,at.z-point.z)<yeonmokPursuitMeters);
        });
      }
      if(!this.b.honroTopview)return super.combatEnemies();
      const allies=this.activationAllies();
      const pursuit=(this.b.mode==='practice'?practicePursuitMeters:engagedPursuitMeters)*(this.combat3d?.scale??112.5);
      // The same eligibility as the base engine, with the Full 3D pursuit radius.
      return this.actors(1).filter(foe=>!foe.summoned&&!foe.honroObjectiveTarget&&!foe.honroMonsterState?.mergedInto&&
        !foe.honroMonsterState?.attachedTo&&foe.tvDuty?.mission!=='wait'&&
        (foe.honroMonsterWindup||foe.enemyEffectCast||foe.tvDuty?.returning||foe.awake&&!this.smallRoostHolding(foe)&&
        (foe.tvDuty?.alert||foe.aggroUntil>=this.b.round||this.missionDriven(foe)||allies.some(hero=>Math.hypot(hero.x-foe.x,center(hero).y-center(foe).y)<pursuit))));
    }
    /** PACE 1: a live quest assignment (scripted target or objective duty)
     * keeps an awake monster in the turn however far the party is. */
    missionDriven(foe){
      const round=this.b.round;
      if(hauls(space.map,this.b,foe))return true;
      if(foe.honroTargetId&&foe.honroTargetUntil>=round){const t=this.unit(foe.honroTargetId);if(t&&!t.dead&&t.hp>0)return true;}
      if(foe.tvDuty?.mission!=='objective')return false;
      const t=foe.tvBehavior?.target&&this.unit(foe.tvBehavior.target);
      return !!t&&!t.dead&&t.hp>0;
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
    walkVector(u,dx,dy,dt,waypoint,arrive=true,preserveAim=false){
      return u?this.worldBodies.orderMotion(u,dx,dy,dt,waypoint,strideFactor(u),false,arrive,preserveAim):0;
    }
    moveVector(dx,dy,dt,preserveAim=false){if(!this.canAct())return;const u=this.active;delete u.tvPath;
      const moved=this.walkVector(u,dx,dy,dt,undefined,true,preserveAim);
      const app=globalThis.HonroApp;if(moved>0&&app?.engine===this)globalThis.HonroAttackCamera?.resume(app.scene);
      this.refreshActivation();}
    worldAttackPlans=new WeakMap();
    get worldAttackPlan(){return this.worldAttackPlans.get(this.active);}
    set worldAttackPlan(plan){
      if(!this.active)return;
      if(plan)this.worldAttackPlans.set(this.active,plan);
      else this.worldAttackPlans.delete(this.active);
    }
    // This boundary runs after review/follow-ups, before active changes.
    completeActor(u){
      const app=globalThis.HonroApp;
      const watch=app?.engine===this&&u?.side===0&&!u.acted&&u===this.active;
      super.completeActor(u);
      this.facePrey(u);
      if(watch&&u.acted)globalThis.HonroObservation?.resolve?.(app,u);
    }
    // Whom a foe is after: the target of its latest decision, companion, escort
    // or guarded thing alike; before it has decided, whoever stands nearest.
    preyOf(u){
      const held=u.tvPrey&&this.unit(u.tvPrey);
      if(held&&!held.dead&&held.hp>0&&this.guidanceTarget(u,held))return held;
      const at=this.actorWorld(u);
      let near=null,best=Infinity;
      for(const v of this.b.units){
        if(v===u||v.dead||v.hp<=0||this.allegiance(v)===this.allegiance(u))continue;
        const q=this.actorWorld(v),d=Math.hypot(q.x-at.x,q.y-at.y,q.z-at.z);
        if(d<best&&this.guidanceTarget(u,v)){best=d;near=v;}
      }
      return near;
    }
    // A walk or a rush leaves the body turned the way it went. It ends the turn
    // on guard toward its prey; an announced blow keeps the way it was aimed.
    facePrey(u){
      if(u?.side!==1||u.dead||u.hp<=0||u.enthrall||u.fixed||!u.tvPrey||u.honroMonsterWindup||u.enemyEffectCast||u.aiAim||u.beastAction)return;
      const prey=this.preyOf(u);
      if(!prey)return;
      const a=this.actorWorld(u),z=this.actorWorld(prey);
      this.face(u,z.x-a.x,z.y-a.y);
    }
    enemyPosition(u){return this.actorWorld(u);}
    enemyGroupSupport(u){return this.worldBodies?.get(u).ground?.id;}
    finishAction(reviewed=false,u=this.active){
      if(u){
        this.worldAttackPlans.delete(u);
        this.returnSteps.delete(u);
        this.walkProgress?.delete(u);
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
        if(owner.side===0)this.keyboardWalker=null;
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
            encounterTarget:this.groupAction(owner)&&args[4]?.id});
        }else if(/^(?:M|L?O)(?:0[1-9]|1[0-6]|99)$/.test(args[0])){
          this.emit('topviewActorLaunch',{id:owner.id,skill:args[0],angle:owner.angle});
        }
      }
      return ok;
    }
    // Chapter 1: while nothing on the mountain is roused, walking costs no
    // turns. Reaching a waiting event closes the turn, so its answer (an
    // ambush, a line) arrives at the same boundary as in a fight.
    noncombatWalk(){return !!this.flow||super.noncombatWalk();}
    canAct(){return this.flow?this.b.phase==='flow'&&!this.active?.dead:super.canAct();}
    canSelect(id){return !this.flow&&super.canSelect(id);}
    exploring(){
      const b=this.b,u=this.active;
      return b.honroStage===1&&!!b.tvCteCampaign&&b.side===0&&b.phase==='aim'&&!!u&&!u.dead&&!u.retreat&&!u.search&&!(u.bound>0)&&
        !b.projectiles.length&&!this.combatEnemies().length;
    }
    freeWalk(app){
      if(!this.exploring())return;
      const u=this.active,b=this.b;
      u.moveLeft=this.movementCapacity(u);
      if(!app||app.dialogue||app.charging||!this.canAct())return;
      const told=globalThis.HonroTopview?.questStartsDialogue;
      if((b.honroState?.pendingEvents??[]).some(id=>!b.honroState.flags['event:'+id]&&!told?.(b,id)))this.finishAction(true);
    }
    walk(u,d,dt){const v=u.tvEnemyBearing||{x:d,y:0};return this.walkVector(u,v.x,v.y,dt)>0;}
    jump(u=this.active){return !!u&&this.canAct()&&!this.noncombatWalk()&&this.worldBodies?.jump(u)===true;}
    canAim(){return !this.flow&&this.canAct()&&!this.active?.retreat&&!this.active?.search;}
    jumpCost(u){return this.worldBodies?.jumpCost(u)??super.jumpCost(u);}
    travelToward(u,to,dt){
      const a=this.walkOrigin(u);let path=u.tvPath;
      const autonomous=u.side!==0||u.honroAlly||u.summoned||u.enthrall;
      if(!path?.length){path=this.walkRoute(u,to);u.tvPath=path;}
      const g=path[0];if(!g)return false;
      const air=Number.isFinite(g.flightZ);
      const d=Math.hypot(g.x-a.x,g.y-a.y,air?(this.actorWorld(u).z-g.flightZ)*world.scale:0);
      const motion=this.worldBodies?.motionState?.(u);
      const support=motion?.ground?.surfaceId??a.surfaceId;
      const goalHeight=!layered||!Number.isFinite(g.z)||Number.isFinite(motion?.ground?.z??a.z)&&Math.abs((motion?.ground?.z??a.z)-g.z)<=.06;
      const onGoalSupport=goalHeight&&(!g.surfaceId||g.surfaceId===a.surfaceId&&(!motion||motion.ground?.surfaceId===g.surfaceId));
      const prior=this.walkProgress?.get(u),previous=prior?.goal===g&&prior.position;
      const dx=previous?a.x-previous.x:0,dy=previous?a.y-previous.y:0;
      const fraction=previous?Math.max(0,Math.min(1,((g.x-previous.x)*dx+(g.y-previous.y)*dy)/(dx*dx+dy*dy||1))):0;
      const crossed=!air&&previous&&(!motion||motion.tick===prior.tick+1)&&prior.support===support&&
        Math.hypot(g.x-previous.x-dx*fraction,g.y-previous.y-dy*fraction)<=3;
      if((d<=(air ? .04*world.scale : 3)||crossed)&&onGoalSupport){
        path.shift();
        this.walkProgress?.delete(u);
        // A passed route point is not a stop. Queue the next leg in this same
        // physics tick instead of sending HPX an empty, braking frame.
        return path.length&&autonomous?this.travelToward(u,to,dt):true;
      }
      // While the preflighted HPX hop is airborne, do not steer the motor
      // again or consume a waypoint on a different layer.
      if(layered&&u.jumping)return true;
      if(g.hpxJump&&!u.jumping){
        const edge=g.hpxJump;
        delete g.hpxJump;
        if(this.worldBodies.jump(u,edge))return true;
        this.failWalk(u,g,'jump-rejected',motion?.command);
        return false;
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
          this.failWalk(u,g,'blocked',command,d/scale);
          return false;
        }
        // HPX returns a queued distance. Only its next committed foot/support can finish this waypoint.
        const queued=this.walkVector(u,g.x-a.x,g.y-a.y,dt,g,!autonomous||path.length===1||!!path[1]?.hpxJump);
        if(queued>.01)return true;
        this.failWalk(u,g,'motion-rejected',command);
        return false;
      }
      const moved=this.walkVector(u,g.x-a.x,g.y-a.y,Math.min(dt,d/u.walkSpeed),g);
      const at=this.walkOrigin(u);
      if(Math.hypot(g.x-at.x,g.y-at.y)<=3&&(!g.surfaceId||g.surfaceId===at.surfaceId))path.shift();
      else if(moved<.01)delete u.tvPath;
      return moved>.01;
    }
    failWalk(u,goal,reason,command,remaining){
      const plan=this.worldAttackPlans.get(u);
      if(plan){
        const from=this.actorWorld(u);
        const to=this.combat3d.toWorld(goal.x,goal.y,0,goal.surfaceId);
        const distance=Math.hypot(to.x-from.x,to.y-from.y)||1;
        const step=Math.min(1,.55/distance);
        plan.blocked=[...(plan.blocked??[]),{x:from.x+(to.x-from.x)*step,
          y:from.y+(to.y-from.y)*step,z:from.z}].slice(-3);
        plan.walkFailed=true;
      }
      delete u.tvPath;
      this.walkProgress?.delete(u);
      this.worldBodies.cancelMotion?.(u);
      this.emit('enemyMove',{actor:u.id,reason,remaining,command});
    }
    automatedMotion(u){
      const motion=this.worldBodies?.motionState(u);
      const waypoint=u.tvPath?.[0]??u.aiMove?.path[u.aiMove.index]??u.tvEscortPath?.[0];
      const foot=u.tvPath?.length?this.walkOrigin(u):u;
      return motion&&{
        position:motion.position, command:motion.command, forced:motion.airborne||hauling(u)||
          motion.forced&&Math.hypot(motion.velocity.x,motion.velocity.y,motion.velocity.z)>=.35,
        waypoint, distance:waypoint?Math.hypot(waypoint.x-foot.x,waypoint.y-foot.y)/this.combat3d.scale:undefined,
      };
    }
    // The file counts its own heaves. A slow screen must not cut them short,
    // or the door would rise less on a slow machine than on a fast one.
    advanceAutomatedClock(dt,source){
      if(source==='wall'&&this.active&&hauling(this.active))return;
      super.advanceAutomatedClock(dt,source);
    }
    cancelAutomatedMotion(u){
      delete u.tvPath;
      this.worldAttackPlans.delete(u);
      this.returnSteps.delete(u);
      this.summonRoutes?.delete(u);
      this.walkProgress?.delete(u);
      this.worldBodies?.cancelMotion(u);
    }
    recoverAutomatedMotion(u){
      super.recoverAutomatedMotion(u);
      const motion=this.worldBodies?.motionState(u);
      if(motion?.ground&&!motion.airborne&&!motion.jump)u.jumping=false;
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
    syncControlTurn(app){
      const turn=this.b.round+'|'+this.b.active;
      if(this.controlTurn!==undefined&&this.controlTurn!==turn)
        app.cancelInput({keepPan:this.b.side===0&&this.b.phase==='aim',keepFpsLock:true,keepCamera:true});
      this.controlTurn=turn;
      if(this.usesHybridAim)app.scene?.syncAim3dTurn?.();
    }
    tick(dt=this.simulationStep??C.STEP){
      if(this.flow)return this.b.phase==='flow'&&this.flow.step(dt);
      if(legacyMovement)for(const unit of this.b.units)migrateMovementBudget(unit);
      this.aiClock=(this.aiClock??0)+dt;
      const product=globalThis.HonroTopview,app=globalThis.HonroApp;
      if(app?.engine===this)this.syncControlTurn(app);
      const scene=app?.engine===this?app.scene:null,u=this.active;
      let issuedMove=false;
      const stride=u?.tvStride??0;
      if(scene&&this.canAct()&&app.canInput()){
        const keys=product.controls,direct=!!scene.directView?.();
        // Raising the bow does not root the feet: WASD and the pad walk in every
        // mode, and only the arrow keys turn a bow that no mouse is holding.
        const raised=!direct&&!!scene.aimMode?.(),turning=raised&&!scene.mouseAiming?.();
        const aiming=raised&&!this.usesHybridAim;
        const dx=keys.x-(turning&&!aiming?keys.turnX||0:0),dy=keys.y-(turning&&!aiming?keys.turnY||0:0);
        // 2026-12-16: only the direct view keeps the aim bearing while walking.
        // The tactical overview (V) runs facing the run like 전술형; leaving it
        // re-seats the direct lens behind that new heading (install.mjs).
        const preserveAim=direct||raised&&!aiming;
        const keyboard=keys.source==='keyboard',walking=!aiming&&keyboard&&(dx||dy);
        if(turning&&this.usesHybridAim&&(keys.turnX||keys.turnY)&&product.frameAim3d?.engine!==this)
          product.updateAim3d?.(this,u,dt/app.playbackSpeed(),keys.turnX,keys.turnY,keys.source);
        if(aiming&&(dx||dy)){
          const view=scene.directionProjection?.(u,bowPlane)||projection,raw=view.inverse(dx,dy);
          const want=direction(raw.x,raw.y),prev=u.tvHeading??{x:Math.cos(u.angle*Math.PI/180),y:-Math.sin(u.angle*Math.PI/180)};
          const rate=(keyboard?preciseTurnRate:padAimRate)*(app.profile.settings.aimTurnScale??1);
          const v=steerHeading(prev,want,view,rate*dt/app.playbackSpeed());
          this.face(u,v.x,v.y);
        }else if(!aiming&&(dx||dy)&&(preserveAim||!app.charging)){
          const view=scene.directionProjection?.(u)||projection;
          const raw=direct?scene.directMovement(dx,dy,u):view.inverse(dx,dy);
          const want=direction(raw.x,raw.y),prev=u.tvHeading??{x:Math.cos(u.angle*Math.PI/180),y:-Math.sin(u.angle*Math.PI/180)};
          const v=!preserveAim&&walking&&this.keyboardWalker===u&&prev.x*want.x+prev.y*want.y>-.97?
            steerHeading(prev,want,view,keyboardWalkTurnRate*dt/app.playbackSpeed()):want;
          this.moveVector(v.x,v.y,dt*Math.min(1,Math.hypot(dx,dy))*(app.charging?drawnWalk:1),preserveAim);
          issuedMove=true;
        }
        this.keyboardWalker=walking?u:null;
      }else this.keyboardWalker=null;
      super.tick(dt);
      this.freeWalk(app?.engine===this?app:null);
      if(scene&&u===this.active){
        // Free walking has no action boundary. Wait for a short stop.
        if(this.noncombatWalk()||this.exploring?.()){
          if(issuedMove||app.charging||u?.tvPath?.length||!app.canInput())this.observeIdle=0;
          else if((this.observeIdle=(this.observeIdle??0)+dt)>=.3){
            this.observeIdle=0;
            globalThis.HonroObservation?.resolve?.(app,u);
          }
        }
        const moved=issuedMove&&(u.tvStride??0)>stride+.001;
        if(moved){
          this.stance.leaveAim(u);
          // A stance let go on the move is not in the shot either.
          const shot=app.charging&&app.spatialCharge;
          if(shot?.stanceCast)shot.stanceCast=this.stance.snapshot(this.b,u,C.SKILLS[shot.skill]);
        }
        const driving=issuedMove&&u.moveLeft>0&&(u.hpx?.blocked??0)<=1;
        scene.advanceDirectPhase?.(dt/app.playbackSpeed(),moved,driving);
      }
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
    attackTargets(u,primary,meleeOnly){
      const targets=C.targetOptions(this,u,primary,2);
      // A single alternate after a failed shot is possible even without
      // veteran target scoring. Do not redirect orders, betrayal or objectives.
      if(!this.b.tvCteCampaign||meleeOnly||targets.length>1||primary.side===u.side||
        primary.id==='objective'||u.honroTargetId&&u.honroTargetUntil>=this.b.round)return targets;
      const here=this.actorWorld(u);
      // An unrelated party member outside the encounter is not a
      // fallback. Preserve the primary, script and veteran choices above.
      let nearest=this.b.honroStage===1?yeonmokPursuitMeters:engagedPursuitMeters,other;
      for(const v of this.b.units){
        if(v===primary||v.id==='objective'||v.side!==0&&!v.honroAlly||!this.guidanceTarget(u,v))continue;
        const d=pursuitDistance(here,this.actorWorld(v));
        if(d<nearest){nearest=d;other=v;}
      }
      if(other)targets.push(other);
      return targets;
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
      return {origin,aim,environment:!this.b.fields?.length&&!this.b.drafts?.length&&!this.b.honroState?.waterfallSight?null:JSON.stringify([this.b.fields,this.b.drafts,this.b.honroState?.waterfallSight])};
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
    *flightApproach(u,target,range){
      const body=this.worldBodies.get(u);
      if(u.dead||u.groundedByPull||u.eaterCapturedBy||body.pull||body.recoil||body.shift||!body.target)return false;
      const from={...body.position},aim=this.aimWorld(target),eye=this.aimWorld(u);
      const dx=aim.x-eye.x,dy=aim.y-eye.y,d=Math.hypot(dx,dy);
      const f=d>.01?{x:dx/d,y:dy/d}:u.tvHeading??{x:1,y:0};
      const shape=this.actorShape(u,from),budget=u.moveLeft/world.scale;
      const stride=Math.min(budget,Math.max(0,d-Math.max(1.2,Math.min(range*.62,d-.8))));
      const lift=Math.min(budget,Math.max(1.2,aim.z-eye.z+1));
      const high=Math.min(budget,lift+1.5);
      const side=Math.min(2,budget),drop=Math.min(budget,Math.max(0,eye.z-aim.z-.8));
      const offset=(q,x,y,z)=>({x:q.x+f.x*x-f.y*y,y:q.y+f.y*x+f.x*y,z:q.z+z});
      const point=q=>({...world.toLegacy(q),flightZ:q.z});
      // Only a handful of body sweeps. Sight and pitch rank endpoints,
      // the live ballistic replay still decides whether a shot is legal.
      let best;
      const atStart=this.spatialLinkClear(u,target);
      for(const [forward,lateral,dz,upFirst] of [
        [stride,0,0],[stride,0,lift],[0,side,0],[0,-side,0],
        [stride,0,lift,true],[0,0,lift],
        ...(high>lift+.1?[[stride,0,high]]:[]),
        ...(drop>.1?[[stride,0,-drop],[0,0,-drop]]:[]),
      ]){
        const length=upFirst?lift+forward:Math.hypot(forward,lateral,dz);
        if(length<.1||upFirst&&(!forward||budget<=lift+.1))continue;
        const k=Math.min(1,budget/length);
        const via=upFirst?offset(from,0,0,lift):from;
        const to=upFirst?offset(via,Math.min(forward,budget-lift),0,0):offset(from,forward*k,lateral*k,dz*k);
        const end=point(to);
        if(!C.routeGuardAllows(this,u,{x:end.x,y:end.y+u.h*.5}))continue;
        yield;
        if(upFirst&&this.worldBodies.sweepActor(shape,from,via)||
           this.worldBodies.sweepActor(upFirst?this.actorShape(u,via):shape,via,to))continue;
        const origin={x:eye.x+to.x-from.x,y:eye.y+to.y-from.y,z:eye.z+to.z-from.z};
        const horizontal=Math.hypot(aim.x-origin.x,aim.y-origin.y);
        const pitch=Math.atan2(aim.z-origin.z,horizontal)*180/Math.PI;
        const clear=!this.sweepTerrain(origin,aim,.025);
        const gain=d-horizontal;
        // No blind climbing into a sealed roof. A rising step must open a
        // ray or leave actual forward clearance towards the high target.
        if(!clear&&gain<.1&&(dz<=0||aim.z<=eye.z||
          this.worldBodies.sweepActor(this.actorShape(u,to),to,offset(to,.65,0,0))))continue;
        if(!clear&&d<=range&&(atStart||dz<=0||aim.z<=eye.z))continue;
        const score=(clear?12:0)+gain-Math.max(0,pitch-32,-68-pitch)*.12-
          Math.abs(pitch+12)*.025-(upFirst ? .1 : 0);
        if(!best||score>best.score)best={score,path:upFirst?[point(via),end]:[end]};
      }
      if(!best)return false;
      u.tvPath=best.path;return true;
    }
    *approachSteps(u,target,range,reposition,blocked){
      const found=yield* this.beginWorldEnemyMoveSteps(u,target,range,reposition,blocked);
      if(!found||!world.cte||C.flyingEnemy(u))return found;
      u.tvPath=yield* standClear(this,space.cell,u,target,u.tvPath,{blocked});
      return !!u.tvPath?.length;
    }
    *beginWorldEnemyMoveSteps(u,target,range,reposition,blocked){
      if(u.moveLeft<=3||u.fixed&&!C.flyingEnemy(u)||u.tvDuty?.mission==='hold')return false;
      if(world.cte&&C.flyingEnemy(u))return yield* this.flightApproach(u,target,range);
      const a=this.actorWorld(u),b={...this.actorWorld(target)};
      // 1-4 gate: walk toward the pier the attacker aims at (stopping inside the
      // walkable passage beside it), not to the middle of the open passage.
      // Far attackers keep the ordinary route to the gate itself.
      if(this.gateAimFrom&&target.id==='objective'&&Math.hypot(a.x-b.x,a.y-b.y)<5){
        const p=this.aimWorld(target),d=Math.hypot(p.x-b.x,p.y-b.y),k=d>1.2?(d-1.1)/d:0;
        b.x+=(p.x-b.x)*k;b.y+=(p.y-b.y)*k;
      }
      const dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy);
      const scale=this.combat3d.scale,budget=u.moveLeft/scale;
      const forward=distance>.01?{x:dx/distance,y:dy/distance}:u.tvHeading??{x:1,y:0};
      if(C.beastKind(u)&&this.spatialBeastGap){
        this.face(u,dx,dy);
        range=Math.max(range,distance-this.spatialBeastGap(u,target)/scale+.015);
      }
      // A ravine between two equal-height banks also defeats the short
      // planar probes. Look for a missing bed along the chord. This is only
      // a choice of search strategy: every move still needs an exact walk.
      const separated=Math.abs(a.z-b.z)>.75;
      let gap=false;
      // A long gentle hillside is not necessarily a layer transition.
      // Probe both sides of the chord before committing to a local stride.
      const gentle=Math.abs(a.z-b.z)<=distance*.30;
      if(layered&&gentle&&!C.flyingEnemy(u)&&distance>2&&distance>range){
        const count=Math.ceil(distance);let missed=false;
        for(let i=1;i<count;i++){
          const t=i/count,z=a.z+(b.z-a.z)*t;
          const q=world.movement.surfaceAt(a.x+dx*t,a.y+dy*t,z+1.5);
          if(q&&q.z<z-1.5||!q&&missed){gap=true;break;}
          missed=!q;
          if(!(i%8))yield;
        }
      }
      const travel=Math.min(budget,Math.max(0,distance-range));
      const goal=(advance,side)=>this.combat3d.toLegacy({
        x:a.x+forward.x*advance-forward.y*side,
        y:a.y+forward.y*advance+forward.x*side,z:a.z},true);
      const instinct=temperament(u)==='instinct';
      const shortSearch=instinct&&Math.abs(a.z-b.z)>4&&distance>Math.max(7,2*budget);
      // At a distant cliff the pack follows sight and scent as far as a
      // safe foothold. This is NOT evidence of disconnected terrain.
      if(shortSearch&&layered&&(gap||separated&&!gentle)){
        const from=this.walkOrigin(u);
        for(const d of [travel,travel*.45]){
          if(d*scale<=3)break;
          const to=goal(d,0);
          if(!C.routeGuardAllows(this,u,{x:to.x,y:to.y+u.h*.5}))continue;
          const path=yield* this.walkRouteSteps(u,to,u.moveLeft,0,blocked);
          const end=path.at(-1);
          if(end&&Math.hypot(end.x-from.x,end.y-from.y)>3&&
            Math.abs(end.z-a.z)<=d*.4+.2){u.tvPath=path;return true;}
        }
        this.walkRouteReceipts??=new WeakMap();
        this.walkRouteReceipts.set(u,{horizon:true});
        return false;
      }
      // A distant gap on the sight line need not obstruct this turn's
      // entire stride. Try verified local legs before extending a shared
      // reverse guide across several turns of walking.
      const distant=!instinct&&distance>Math.max(24,3*u.maxMove/scale);
      if(!distant&&layered&&!C.flyingEnemy(u)&&(separated&&!gentle||gap)){
        const floor=world.movement.surfaceAt(b.x,b.y,b.z+.025);
        if(floor&&Math.abs(floor.z-b.z)<=.06){
          const to=world.toLegacy(floor,floor);
          // A floor already proven out of walking reach this round is not
          // searched again (a reposition or reroute asks for the same goal).
          const from=this.walkOrigin(u),known=this.unreachableFloors??=new Map();
          if(known.round!==this.b.round){known.clear();known.round=this.b.round;}
          const memo=[this.b.sceneVersion,u.id,from.surfaceId,from.x,from.y,from.z,
            floor.surfaceId,to.x,to.y,floor.z].join('|');
          if(known.has(memo))return false;
          if(C.routeGuardAllows(this,u,{x:to.x,y:to.y+u.h*.5})){
            // On a large composite map the way to another floor is rarely the
            // straight line: order the bounded search by real walking distance.
            const path=yield* this.walkRouteSteps(u,to,Infinity,instinct?480:1200,blocked,true);
            if(!path.length&&this.walkRouteReceipts?.get(u)?.unreachable)known.set(memo,true);
            // A bounded search can return only its own half-cell centre
            // at an unreachable lip. The motor would immediately consume
            // that point (3 legacy px), then plan the same move again.
            const end=path.at(-1);
            if(end&&this.walkRouteReceipts?.get(u)?.partial&&Math.hypot(end.x-from.x,end.y-from.y)<=3&&
              end.surfaceId===from.surfaceId&&Math.abs(end.z-from.z)<=.06)return false;
            if(path.length){u.tvPath=path;return true;}
          }
        }
        if(separated)return false;
      }
      // Below the flank probe's 8 cm threshold there can still be a
      // usable straight stride. Validate the remaining budget against the
      // motor's actual arrival radius. Never retry a blocked micro-step.
      if(layered&&budget<.08&&!blocked?.length&&!reposition&&travel*scale>3){
        const to=goal(travel,0);
        if(!C.routeGuardAllows(this,u,{x:to.x,y:to.y+u.h*.5}))return false;
        const path=yield* this.walkRouteSteps(u,to,u.moveLeft,0,blocked);
        if(!path.length||this.walkRouteReceipts?.get(u)?.partial)return false;
        u.tvPath=path;
        return true;
      }
      const lateral=Math.min(Math.max(range*.48,.85),2.4,budget*.70);
      const approach=Math.min(travel,budget*.75);
      const sides=u.id.length%2?[1,-1]:[-1,1];
      const candidates=[];
      if(travel>.24&&!blocked?.length)candidates.push([travel,0,32]);
      for(const sign of sides)candidates.push([approach,sign*lateral,4]);
      if(travel>.03&&(blocked?.length||travel<=.24))candidates.push([travel,0,20]);
      // Near an impassable flank, probe around the actor too. In particular a
      // bridge entrance or a tree can require an initial step away from the target.
      if(reposition||blocked?.length||travel>.5){
        if(approach>.6)for(const sign of sides)candidates.push([.6,sign*lateral,4]);
        for(const sign of sides)candidates.push([-Math.min(budget*.30,.7),sign*lateral,4]);
      }
      let best;
      // Probe direct legs first. A failed straight line used to start a
      // separate fine search for each shoulder before looking at the next.
      const directFirst=layered&&!C.flyingEnemy(u);
      // These probes share a departure and scenery revision. Physical
      // movement still checks the current occupants at every step.
      const query=directFirst?{body:this.walkClearance(u),occupied:this.walkOccupancy(u,blocked)}:null;
      for(const [advance,side,visited] of candidates){
        if(Math.hypot(advance,side)<.04)continue;
        const to=goal(advance,side);
        if(!C.routeGuardAllows(this,u,{x:to.x,y:to.y+u.h*.5}))continue;
        const path=yield* this.walkRouteSteps(u,to,u.moveLeft+2*space.cell,directFirst?0:visited,blocked,false,query);
        if(!path.length)continue;
        const receipt=this.walkRouteReceipts?.get(u);
        const end=path.at(-1),at=this.combat3d.toWorld(end.x,end.y,0,end.surfaceId,Number.isFinite(end.z)?end.z+.003:Infinity);
        const gain=distance-Math.hypot(b.x-at.x,b.y-at.y);
        const step=Math.hypot(a.x-at.x,a.y-at.y);
        if(step<.08||receipt?.partial&&gain<.10)continue;
        const score=gain+Math.min(.9,step*.45)-(receipt?.partial ? .25 : 0)-
          Math.max(0,(receipt?.cost??0)/scale-budget)*.20;
        if(directFirst&&gain<.08&&!reposition)continue;
        if(!best||score>best.score)best={path,receipt,score};
        // Keep the common straight route cheap. After a real block, give
        // both flanks a chance and compare actual reachable endpoints.
        if(!side&&!blocked?.length)break;
        if(best&&!best.receipt?.partial&&best.score>.25)break;
      }
      if(!best&&directFirst&&(!gap||distant)&&travel>.24){
        // Spend one local search on the reachable horizon, not a flood
        // from a distant target for every obstruction in an otherwise open lane.
        const to=goal(travel,0);
        if(C.routeGuardAllows(this,u,{x:to.x,y:to.y+u.h*.5})){
          const path=yield* this.walkRouteSteps(u,to,u.moveLeft+2*space.cell,32,blocked,false,query);
          const end=path.at(-1),from=this.walkOrigin(u);
          if(end&&Math.hypot(end.x-from.x,end.y-from.y)>3&&
              Math.hypot(end.x-target.x,end.y-center(target).y)<distance*scale-3){
            u.tvPath=path;return true;
          }
        }
      }
      if(!best&&!shortSearch&&layered&&(!gap||distant)&&distance>range&&distance>1&&!C.flyingEnemy(u)){
        // A dead end can require walking away from the target (e.g. a U).
        const floor=world.movement.surfaceAt(b.x,b.y,b.z+.025);
        if(floor&&Math.abs(floor.z-b.z)<=.06&&C.routeGuardAllows(this,u,target)){
          const path=yield* this.walkRouteSteps(u,world.toLegacy(floor,floor),Infinity,instinct?480:1200,blocked,true);
          if(path.length){u.tvPath=path;return true;}
        }
      }
      if(!best)return false;
      u.tvPath=best.path;
      if(best.receipt)this.walkRouteReceipts.set(u,best.receipt);
      return true;
    }
    worldEnemyAction(u,t,available){
      const b=this.b,previous=this.worldAttackPlans.get(u),grouped=this.groupAction(u);
      const action=this.enemyActionRecord?.(u)??grouped;
      const saved=action?.navigation;
      const plan=previous?.round===b.round?previous:{
        actor:u,round:b.round,probes:saved?.probes??0,repositions:saved?.repositions??0,restarts:saved?.restarts??0,
        phase:u.tvPath?.length?'move':u.aiAim?'resume':saved?.phase??'approach',
        moveRange:saved?.range,moveReposition:saved?.reposition,partial:saved?.partial,
        routeSegments:saved?.segments??0,checkedSpecial:saved?.checkedSpecial,replay:saved?.probe,
        blocked:saved?.blocked,reroutes:saved?.reroutes??0,alternate:saved?.alternate,
      };
      plan.chosen=t;plan.order=u.honroTargetId;this.worldAttackPlans.set(u,plan);
      const alternate=plan.alternate&&this.unit(plan.alternate);
      if(alternate&&this.guidanceTarget(u,alternate))t=alternate;
      u.tvPrey=t.id;
      const end=(reason='stale-target')=>{
        this.onEnemyDecision?.(u,reason,plan.probes);
        delete u.aiAim;
        u.intent='길목 경계';
        this.finishAction(false,u);
      };
      const move=(range,reposition,continuing=false)=>{
        plan.phase='route';plan.moveTarget=t;plan.moveRange=range;plan.moveReposition=reposition;
        if(!continuing)plan.routeSegments=0;
        plan.moveSteps=this.approachSteps(u,t,range,reposition,plan.blocked);
        plan.scene=b.sceneVersion;
        plan.destination={...this.actorWorld(t)};
        plan.departure={...this.actorWorld(u)};
      };
      // Persist bounded navigation progress. The partial iterator itself is
      // recalculated from the actor's real foot and remaining movement budget.
      try{
        const ranked=plan.ranked;
        if(!ranked||ranked.target!==t||ranked.skills.some(s=>!available.includes(s)))
          plan.ranked={target:t,skills:rankedSkills(this,u,t,available)};
        const skills=plan.ranked.skills;
        const meleeOnly=skills.length>0&&skills.every(s=>s.mode.startsWith('beast'));
        let ready=false;
        if(meleeOnly&&!u.aiAim){
          const reaches=target=>skills.some(skill=>this.worldMeleeAim(u,skill,target));
          ready=reaches(t);
          const scripted=u.honroTargetId&&(u.honroTargetUntil||0)>=b.round;
          if(!ready&&!scripted&&t.side!==u.side){
            let nearest=Infinity;
            for(const other of b.units){
              if(other===t||!this.guidanceTarget(u,other))continue;
              const gap=this.spatialBeastGap(u,other);
              if(gap<nearest&&reaches(other)){nearest=gap;t=other;ready=true;}
            }
            u.tvPrey=t.id;
          }
        }
        const special=()=>{
          if(!u.honroMonsterEffectSkill&&!u.honroMonsterPattern&&!u.honroMonsterVariant&&b.honroStage!==18)return false;
          if(u.aiAim||plan.checkedSpecial&&plan.specialTarget===t&&plan.specialScene===b.sceneVersion&&
            pursuitDistance(plan.specialFrom,this.actorWorld(u))<.08&&
            pursuitDistance(plan.specialTo,this.actorWorld(t))<.08)return false;
          plan.checkedSpecial=true;plan.specialTarget=t;plan.specialScene=b.sceneVersion;
          plan.specialFrom={...this.actorWorld(u)};plan.specialTo={...this.actorWorld(t)};
          return this.tryEnemySpecialAction(u,t);
        };
        const tryAlternate=range=>{
          if(plan.alternate||t.side===u.side||u.honroTargetId&&(u.honroTargetUntil||0)>=b.round)return false;
          // No way to the one on the roof: whoever else it has to do with comes next,
          // the same one a marksman turns to when his line is shut.
          const next=[...C.targetOptions(this,u,t,3),...this.attackTargets(u,t,false)].find(target=>target!==t&&this.guidanceTarget(u,target));
          if(!next)return false;
          plan.alternate=next.id;t=next;u.tvPrey=t.id;
          move(range,false);
          return true;
        };
        const range=(C.preferredRange(u)[1]+(meleeOnly?0:90))/this.combat3d.scale;
        if(plan.phase==='approach'){
          // A leading beast closes in first. It announces a blow only at whoever
          // it could not reach.
          if(!(meleeOnly&&u.elite)&&special())return;
          plan.phase='aim';
          // The preferred distance is a movement goal, not a hard range
          // limit. Verify a shot here before committing to a reposition.
          if(meleeOnly&&!ready&&u.tvDuty?.mission!=='hold'){
            const a=this.actorWorld(u),z=this.actorWorld(t);
            if(pursuitDistance(a,z)>range||layered&&Math.abs(a.z-z.z)>.75)move(range,false);
          }
        }
        if(plan.phase==='route'){
          if(!plan.moveSteps)move(plan.moveRange,plan.moveReposition,true);
          else if(plan.moveTarget!==t||plan.scene!==b.sceneVersion||
            !C.flyingEnemy(u)&&pursuitDistance(plan.destination,this.actorWorld(t))>.25||
            pursuitDistance(plan.departure,this.actorWorld(u))>.08){
            if(++plan.restarts>2)return end();
            move(plan.moveRange,plan.moveReposition);
          }
          const result=this.continuePlanning(plan.moveSteps);
          if(!result)return;
          plan.moveSteps=null;
          plan.partial=!!this.walkRouteReceipts?.get(u)?.partial;
          if(plan.partial&&result.value){
            const from=this.walkOrigin(u);
            const stamp=[from.surfaceId,from.x,from.y,from.z,t.id,u.moveLeft,b.sceneVersion,plan.reroutes].join('/');
            if(stamp===plan.lastPartial){delete u.tvPath;result.value=false;plan.partial=false;}
            plan.lastPartial=stamp;
          }
          plan.phase=result.value?'move':'aim';
          if(!result.value&&plan.repositions&&!meleeOnly&&plan.failedKey&&plan.target===t&&
              !this.worldAttackStale(u,t,plan.failedKey)){
            if(!plan.deferred)return end('no-clear-shot');
            plan.replay=plan.deferred;plan.deferred=undefined;plan.probes++;
          }
          if(!result.value&&meleeOnly){
            if(tryAlternate(plan.moveRange))return;
            const receipt=this.walkRouteReceipts?.get(u);
            if(receipt?.horizon){
              const pack=u.tvBehavior?.alarm??u.honroCluster??u.group??u.id;
              if(this.packWatchRound!==b.round){this.packWatchRound=b.round;this.packWatch=new Set();}
              if(!this.packWatch.has(pack)){
                this.packWatch.add(pack);u.anim=.55;this.actorSound(u,'prepare','hound');
              }
              return end('horizon');
            }
            if(receipt?.unreachable)plan.repositions=1;
          }
        }
        if(plan.phase==='move'){
          if(u.jumping){u.intent='턱 넘기';return;}
          if(ready&&!(world.cte&&u.moveLeft>3&&u.tvPath?.length&&crowded(this,u,t))){
            delete u.tvPath;this.worldBodies.cancelMotion(u);plan.partial=false;
          }else if(u.moveLeft>3&&u.tvPath?.length){
            if(this.travelToward(u,u.tvPath.at(-1),this.simulationStep)){u.intent='사선 찾기';return;}
            plan.partial=false;
          }
          delete u.tvPath;
          if(plan.walkFailed){
            plan.walkFailed=false;
            if(plan.reroutes<2&&u.moveLeft>3){
              plan.reroutes++;move(plan.moveRange??range,true,true);return;
            }
            if(meleeOnly&&tryAlternate(range))return;
          }
          if(plan.partial&&plan.routeSegments<6&&u.moveLeft>3){
            const here=this.actorWorld(u),target=this.actorWorld(t);
            if(C.flyingEnemy(u)?Math.hypot(here.x-target.x,here.y-target.y)>plan.moveRange+.12:
                pursuitDistance(here,target)>plan.moveRange+.12||layered&&Math.abs(here.z-target.z)>.75){
              // A bounded path search ending is not an attack destination.
              // Continue the existing move intent before paying for ballistics.
              plan.routeSegments++;move(plan.moveRange,plan.moveReposition,true);return;
            }
          }
          plan.phase='aim';
        }
        if(special())return;
        if(!available.length){this.onEnemyDecision?.(u,'resources');u.intent='기력 회복';this.finishAction(false,u);return;}
        if(u.aiAim){
          const selected=this.unit(u.aiAim.targetId??u.aiAim.target);
          if(selected&&!selected.dead&&!selected.eaterCapturedBy&&available.some(s=>s.id===u.aiAim.skill)&&
              (grouped||plan.phase==='resume'||!this.worldAimStale(u,selected,plan.key))){
            // The release uses the pitch that the verified telegraph solved.
            const solved=this.enemyAimElevation?.(u,C.SKILLS[u.aiAim.skill],u.aiAim.elevation);
            const prior=this.castElevation;
            if(solved!==undefined)this.castElevation={actor:u,skillId:u.aiAim.skill,angle:solved};
            try{u.tvLastAttack={skill:u.aiAim.skill,round:b.round};return super.enemyAction(u);}
            finally{if(solved!==undefined)this.castElevation=prior;}
          }
          // An unavailable target gives this actor a bounded pre-release replan.
          if(grouped||plan.phase!=='resume'){
            this.planRestarts++;
            if(++plan.restarts>2)return end();
          }
          delete u.aiAim;
          plan.steps=null;
          plan.phase='aim';
        }
        if(plan.target!==t||!plan.steps||this.worldAttackStale(u,t,plan.key)){
          if(plan.steps){
            // A target sliding off its ledge can invalidate several expensive
            // solutions in succession. Recover line of sight while it falls,
            // keeping the remaining probes for the new firing position.
            if(plan.target===t&&pursuitDistance(plan.key.aim,this.aimWorld(t))>.08){
              // A sentry cannot reposition. Spend the next attempt on the
              // alternate instead of invalidating it with the first victim.
              const fixed=u.tvDuty?.mission==='hold'||u.fixed&&!C.flyingEnemy(u);
              if(fixed&&!plan.alternate&&!meleeOnly){
                const other=this.attackTargets(u,t,false)[1];
                if(other){plan.alternate=other.id;t=other;u.tvPrey=t.id;}
              }else if(!fixed&&C.flyingEnemy(u)&&!plan.repositions&&u.moveLeft>3){
                plan.steps=null;plan.repositions++;move(range,true);return;
              }
            }
            this.planRestarts++;
            if(++plan.restarts>2)return end();
          }
          plan.target=t;
          plan.key=this.worldAttackKey(u,t);
          const limit=plan.repositions||u.tvDuty?.mission==='hold'||u.moveLeft<=3||u.fixed&&!C.flyingEnemy(u)?5:4;
          plan.probe=plan.replay;plan.deferred=undefined;
          plan.steps=this.worldAttackSteps(u,plan.alternate===t.id?[t]:this.attackTargets(u,t,meleeOnly),skills,(probe,replay)=>{
            if(!replay){
              if(plan.probes>=limit){plan.deferred??=probe;return false;}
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
          u.aiAim={skill:skill.id,angle:shot.angle,power:shot.power,age:0,target:target.id,
            ...(Number.isFinite(shot.elevation)?{elevation:shot.elevation}:null)};
          u.intent=skill.name+' · 준비';
          plan.key=key;
          this.emit('change');
          if(action)this.emit('save');
          return;
        }
        if(plan.partial&&plan.routeSegments<3&&u.moveLeft>3&&plan.probes<5){
          plan.routeSegments++;move(plan.moveRange,plan.moveReposition,true);return;
        }
        if(u.tvDuty?.mission!=='hold'&&!plan.repositions&&plan.probes<5&&u.moveLeft>3&&(!u.fixed||C.flyingEnemy(u))){
          plan.failedKey=plan.key;
          plan.repositions++;
          const retryRange=meleeOnly?(u.r+t.r)/this.combat3d.scale:range;
          move(retryRange,true);return;
        }
        end(plan.reroutes?'motor-blocked':this.walkRouteReceipts?.get(u)?.unreachable?'disconnected':
          plan.probes>=5?'probe-limit':u.moveLeft<=3?'movement-spent':u.fixed?'guard':meleeOnly?'no-contact':'no-clear-shot');
      }finally{
        if(action?.state==='ready')action.navigation={
          phase:plan.phase==='resume'?'aim':plan.phase,probes:plan.probes,repositions:plan.repositions,
          restarts:plan.restarts,range:plan.moveRange,reposition:plan.moveReposition,
          partial:plan.partial,segments:plan.routeSegments??0,checkedSpecial:!!plan.checkedSpecial,probe:plan.probe,
          blocked:plan.blocked,reroutes:plan.reroutes,alternate:plan.alternate,
        };
      }
    }
    *flightHome(u,home){
      const from={...this.actorWorld(u)};
      const waypoint=p=>({...world.toLegacy(p),flightZ:p.z});
      // Check the whole route before committing to a climb. HPX still
      // sweeps each step and charges the achieved 3D displacement.
      const clear=(a,b)=>{
        const p=world.toLegacy(b);
        return C.routeGuardAllows(this,u,{x:p.x,y:p.y+u.h*.5})&&
          !this.worldBodies.sweepActor(this.actorShape(u,a),a,b);
      };
      if(clear(from,home))return [waypoint(home)];
      if(Math.abs(from.z-home.z)>.04&&Math.hypot(from.x-home.x,from.y-home.y)>.04){
        for(const via of [{...from,z:home.z},{...home,z:from.z}]){
          yield;
          if(clear(from,via)&&clear(via,home))return [waypoint(via),waypoint(home)];
        }
      }
      // Equal-height endpoints may straddle a low ridge. Use the same
      // local lift choices as pursuit, relative to home so that resuming
      // after a short turn cannot ratchet the ceiling upwards.
      if(Math.hypot(from.x-home.x,from.y-home.y)>.04){
        for(const lift of [1.2,2.7]){
          const z=home.z+lift;
          if(z<=from.z+.04)continue;
          yield;
          const up={...from,z},across={...home,z};
          if(clear(from,up)&&clear(up,across)&&clear(across,home))
            return [waypoint(up),waypoint(across),waypoint(home)];
        }
      }
      return [];
    }
    returnSteps=new WeakMap();
    returnHome(u){
      const s=u.tvDuty;
      const stop=blocked=>{
        if(blocked){
          s.blocked=this.b.sceneVersion??0;
          s.blockedAt={...this.actorWorld(u)};
        }
        s.returning=false;u.awake=false;delete u.tvPath;
        this.returnSteps.delete(u);
        u.intent='영역 경계';this.finishAction(false,u);
      };
      const at=this.actorWorld(u),air=C.flyingEnemy(u);
      if(Math.hypot(at.x-s.home.x,at.y-s.home.y,at.z-s.home.z)<=(air&&u.tvPath?.length ? .04 : 1)||u.moveLeft<=3)return stop(false);
      if(air){
        const body=this.worldBodies.get(u);
        if(u.groundedByPull||body.pull||body.recoil||body.shift||!body.target)return stop(false);
        if(!Number.isFinite(u.tvPath?.[0]?.flightZ))delete u.tvPath;
      }
      if(!u.tvPath?.length){
        const dest=world.toLegacy(s.home,s.home);
        dest.z=s.home.z;
        // A far home (a duty that moved the post, or a long chase) uses the
        // same guided, bounded search as a pursuit instead of a local probe.
        const far=Math.hypot(at.x-s.home.x,at.y-s.home.y)>8;
        const steps=this.returnSteps.get(u)??(air?this.flightHome(u,s.home):this.walkRouteSteps(u,dest,Infinity,far?1200:384,undefined,far));
        this.returnSteps.set(u,steps);
        const result=this.continuePlanning(steps);
        if(!result)return;
        this.returnSteps.delete(u);
        if(!result.value.length)return stop(true);
        // A bounded detour may return only the cell under the actor.
        // That leg is already consumed and cannot change the next query.
        if(!air&&this.walkRouteReceipts?.get(u)?.partial){
          const from=this.walkOrigin(u),end=result.value.at(-1);
          if(end.surfaceId===from.surfaceId&&Math.abs(end.z-from.z)<=.06&&
            Math.hypot(end.x-from.x,end.y-from.y)<=3)return stop(true);
        }
        u.tvPath=result.value;
      }
      u.intent='영역 복귀';
      if(!this.travelToward(u,u.tvPath.at(-1),this.simulationStep))stop(true);
    }
    enemyAction(u=this.active){
      const b=this.b;
      if(!u||u.dead||u.enemyEffectCast||u.enemyEffectRecovery||
          (u.hp<=0||u.eaterCapturedBy||u.aiMove))return super.enemyAction(u);
      if(b.turnAge<.22)return;
      if(C.monsterTurn(this,u))return;
      if(!u.aiAim&&u.moveLeft>3&&u.tvLured!==b.round){
        const lure=C.lureStakeFor(this,u);
        if(lure&&!C.stakeContact(lure,u,true)&&this.travelToward(u,{x:lure.x,y:lure.y},this.simulationStep)){u.intent='유인진목에 이끌림';return;}
        // 닿았거나 길이 막혔으면 이끌림은 이번 라운드에 끝난다. 남은 이동력은 제 뜻대로 쓴다.
        if(lure){u.tvLured=b.round;delete u.tvPath;}
      }
      if(u.aiAim&&u.aiAim.age<C.ENEMY_AIM_TELEGRAPH)return;
      if(b.tvCteCampaign&&space.map?.actorSites&&!u.tvDuty)assignDuty(this,u,space.map);
      if(u.tvDuty?.returning&&!u.aiAim)return this.returnHome(u);
      if(!u.aiAim&&keepGate(this,u,space.map))return;
      const prior=this.worldAttackPlans.get(u);
      let t=prior?.round===b.round?prior.chosen:null;
      if(!t||t.dead||t.hp<=0||t.eaterCapturedBy||prior.order!==u.honroTargetId){
        const marked=b.honroStage>1&&C.monsterPriorityTarget(this,u);
        const primary=b.honroStage>1&&C.targetFor(this,u)||this.heroesAlive().sort((a,c)=>this.damageDistance(a,this.damageAim(u))-this.damageDistance(c,this.damageAim(u)))[0];
        t=marked||dutyTarget(this,u,primary);
      }
      if(!t){
        const ended=this.checkEnd();
        if(!ended)this.finishAction(false,u);
        return ended;
      }
      const available=(u.loadout||[]).map(id=>C.SKILLS[id]).filter(s=>s&&!s.passive&&
        C.strikesWith(u,s)&&!this.enemyEffectSkill(u,s.id)&&this.canAfford(s,u,.08)&&this.skillAllowed(s,u)&&!this.cooldownLeft(u,s.id));
      // PACE 2 (1-4): gate attackers aim at the pier nearest to them (aimWorld).
      const gate=t.id==='objective'&&b.honroStage===4;
      if(gate)this.gateAimFrom=this.actorWorld(u);
      try{return this.worldEnemyAction(u,t,available);}finally{if(gate)this.gateAimFrom=undefined;}
    }
  };
  return world.wrapEngine(GroundEngine,C,space);
}
