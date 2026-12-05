import {previewFlight} from './flight.mjs';
import {center} from './terrain.mjs';
import {direction,steerHeading,preciseTurnRate} from './space.mjs';
import {strikeVolume,sweptTorso,bowPlane} from './body.mjs';
const flying=u=>!!globalThis.HonroWorld.archetypes[u.honroVariant||u.honroType]?.flying;
// A playable hero walks 1.5 ground units per native movement unit (15 per HUD point).
// Keep existing budgets, refunds, reductions and saved fractions in canonical units.
const strideFactor=u=>u.side===0&&!u.summoned?1.5:1;
const angleTo=(a,z)=>Math.atan2(a.y-z.y,z.x-a.x)*180/Math.PI;
const padAimRate=105*Math.PI/180;
const keyboardWalkTurnRate=18;
const yeonmokSightMeters=41,yeonmokPursuitMeters=46;
export function spatialEngine(C,space,projection,world) {
  const GroundEngine=class GroundEngine extends C.Engine {
    constructor(...args){
      super(...args);
      // A pre-fix mid-rush save has no endpoint. Recover its paid launch and
      // elapsed travel, without recasting, charging resources or applying damage.
      for(const p of this.b.projectiles){
        const s=C.SKILLS[p.skill],u=this.unit(p.owner);
        if(world||!this.b.honroTopview||p.planar||!p.body||s?.branch!=='rush'||!u||u.dead)continue;
        const start=space.free({x:p.returnX,y:p.returnY-u.h*.5},u.r);
        if(!start)continue;
        const saved={x:p.x,y:p.y},angle=u.angle,power=u.lastPower??.5;
        Object.assign(p,start,this.velocity(u,s,angle,power));
        C.setPlanarFlight(this,p,u,s,angle,power);
        const goal=p.planar.goal,dx=saved.x-start.x,dy=saved.y-start.y;
        const fraction=Math.min(1,Math.hypot(goal.x-start.x,goal.y-start.y)/(Math.hypot(dx,dy)||1));
        const legal=space.move(start,dx*fraction,dy*fraction,u.r);
        Object.assign(p,legal);p.flightAge=Math.min(p.age,p.planar.seconds);
        u.x=p.x;u.y=p.y+u.h*.5;
      }
    }
    grounded(u){return !u.dead&&!u.airborne&&Math.hypot(u.vx||0,u.vy||0)<3&&space.legal(this.walkOrigin(u),u.r,flying(u),this.walkClearance?.(u));}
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
      const route=space.route(this.walkOrigin(u),to,u.r,flying(u),searchRadius,this.walkOccupancy(u),this.walkClearance?.(u));
      if(route.length||!(u.side===1||u.honroAlly||u.summoned)||!this.worldBodies)return route;
      const landing=this.worldBodies.safeDrop(u,to)??this.worldBodies.safeHop(u,to);
      return landing?[landing]:route;
    }
    planWalk(u,to){
      const plan=space.plan(this.walkOrigin(u),to,u.r,Infinity,this.walkOccupancy(u),this.walkClearance?.(u));
      return {...plan,cost:plan.cost/strideFactor(u)};
    }
    stepProjectile(p,dt,paced=false){
      const previous=p.trail?.at(-1),result=super.stepProjectile(p,dt,paced);
      const point=p.trail?.at(-1);
      if(!p.xyz&&point&&point!==previous&&p.planar?.lob)point.visualAltitude=C.arcSample(p,bowPlane).height;
      return result;
    }
    damageAim(u){return strikeVolume(u,projection);}
    velocity(u,s,angle,power){
      if(!C.planarCaster(this,u,s))return super.velocity(u,s,angle,power);
      const full=super.velocity(u,s,angle,1),base=Math.hypot(full.vx,full.vy);
      const speed=(s.branch==='rush'?750+base*.95:530+base*.73)*(.5+.5*Math.min(1,Math.max(0,power)));
      return {vx:Math.cos(angle*Math.PI/180)*speed,vy:-Math.sin(angle*Math.PI/180)*speed};
    }
    predict(u,s,angle,power,target,collect=true,ignoreUnits=false){
      if(!C.planarCaster(this,u,s))return super.predict(u,s,angle,power,target,collect,ignoreUnits);
      return previewFlight(C,this,u,s,angle,power,target,collect,ignoreUnits);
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
    pullGround(u,t){
      const a=center(u),v=direction(Math.cos(u.angle*Math.PI/180),-Math.sin(u.angle*Math.PI/180)),d=u.r+t.r+12;
      return space.move(this.walkOrigin(t),a.x+v.x*d-t.x,a.y+v.y*d-center(t).y,t.r,flying(t),this.walkClearance?.(t));
    }
    gateCandidate(){
      const u=this.active;if(!u||u.dead||u.retreat||u.side!==0)return;
      const gates=(this.b.stakes||[]).filter(g=>g.skill==='M09'&&g.side===u.side&&(g.expires??Infinity)>this.b.round);
      if(gates.length!==2)return;
      const d=g=>Math.hypot(u.x-g.x,center(u).y-g.y);
      return gates.filter(g=>d(g)<=C.GATE_ACTIVATION_RADIUS).sort((a,b)=>d(a)-d(b))[0];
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
      const separateHouseholds=b.tvMap3&&b.honroStage===7;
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
      const sight=this.usesWorldCombat?1150:900;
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
      const pursuit=this.usesWorldCombat?1550:1320;
      return foes.filter(foe=>foe.aggroUntil>=this.b.round||allies.some(hero=>Math.hypot(hero.x-foe.x,center(hero).y-center(foe).y)<pursuit));
    }
    damageDistance(u,p){const c=this.damageAim(u);return Math.hypot(c.x-p.x,c.y-p.y);}
    damageSweep(u,a,z,r){return sweptTorso(a,z,this.damageAim(u),r);}
    origin(u,angle,body=false){const c=body?center(u):this.damageAim(u),a=angle*Math.PI/180,reach=body?4:Math.min(u.r+4,32);return {x:c.x+Math.cos(a)*reach,y:c.y-Math.sin(a)*reach};}
    projectileOrigin(u,s,angle){
      if(s.branch==='rush')return center(u);
      const a=this.damageAim(u),z=this.origin(u,angle),h=s.phase==='terrain'||s.phase==='all'?null:space.nearest(a,z,3,true,[],true);
      return h?{x:h.x+h.n.x*.05,y:h.y+h.n.y*.05}:z;
    }
    collision(a,z,r,owner,hit=[],units=true,skip=[],terrain=true,projectile=false,attack){
      let h=terrain?space.nearest(a,z,r,projectile,skip,projectile):projectile&&attack?.planar?space.boundary(a,z,r,true):null;
      if(units) for(const u of this.b.units){
        if(u.dead||u.id===owner||hit.includes(u.id)||!this.attackAllows(u,owner,attack))continue;
        const q=this.damageSweep(u,a,z,r);
        if(q&&(!h||q.t<h.t))h={...q,unit:u};
      }
      return h;
    }
    bodyFlightCollision(u,a,z){const h=space.nearest(a,z,u.r);return h?{...h,x:h.x+h.n.x*.05,y:h.y+h.n.y*.05}:null;}
    face(u,dx,dy){
      if(Math.hypot(dx,dy)<1e-6)return;
      u.tvHeading=direction(dx,dy);u.angle=Math.atan2(-dy,dx)*180/Math.PI;u.facing=dx>=0?1:-1;
    }
    walkVector(u,dx,dy,dt,waypoint){
      if(this.worldBodies)return u?this.worldBodies.orderMotion(u,dx,dy,dt,waypoint,strideFactor(u)):0;
      const winged=(this.b.honroStage>1||this.b.tvCteCampaign)&&u&&C.flyingEnemy(u);
      if(!u||u.fixed&&!winged||u.dead||u.bound>0&&u.moveLeft<=0||u.meleeFollow==='ready')return 0;
      const d=direction(dx,dy),a=this.walkOrigin(u),factor=strideFactor(u),budget=Math.min(u.moveLeft*factor,u.walkSpeed*dt);
      if(budget<=0)return 0;
      const goal=waypoint&&Math.hypot(dx,dy)<=budget?waypoint:{x:a.x+d.x*budget,y:a.y+d.y*budget};
      const cte=space.walk&&!flying(u)?space.walk(a,goal,u.r,budget,this.walkOccupancy(u),false,this.walkClearance?.(u)):null;
      const z=cte?.point??space.move(a,d.x*budget,d.y*budget,u.r,flying(u)),travel=cte?.distance??Math.hypot(z.x-a.x,z.y-a.y);
      if(travel<.001)return 0;
      if(winged&&!C.flightClear(this,u,{x:z.x,y:z.y+u.h*.5})&&C.flightClear(this,u,u))return 0;
      if(winged&&world?.cte){
        const from=this.actorWorld(u),to={...world.toWorld(z.x,z.y),z:from.z};
        if(this.sweepTerrain(from,to,.22,face=>face.kind!=='water'))return 0;
      }
      if(cte)u.tvCteSupport=z;
      u.x=z.x;u.y=z.y+u.h*.5;u.moveLeft=Math.max(0,u.moveLeft-(cte?.cost??travel)/factor);u.moving=.14;
      u.tvStride=(u.tvStride||0)+travel;this.face(u,d.x,d.y);
      return travel;
    }
    moveVector(dx,dy,dt){if(!this.canAct())return;const u=this.active;delete u.tvPath;
      const moved=this.walkVector(u,dx,dy,dt);
      const app=globalThis.HonroApp;if(moved>0&&app?.engine===this)globalThis.HonroAttackCamera?.resume(app.scene);
      this.refreshActivation();}
    finishAction(...args){this.worldAttackPlan=null;if(this.active)delete this.active.tvPath;return super.finishAction(...args);}
    fire(...args){
      const owner=this.active,priorShot=this.b.shot;
      const ok=super.fire(...args);
      if(ok&&this.active){
        delete this.active.tvPath;
        if(globalThis.HonroApp?.engine===this)globalThis.HonroTopview.cancelFieldMove?.();
      }
      if(ok&&owner&&this.b.shot!==priorShot){
        const shots=this.b.projectiles.filter(p=>p.owner===owner.id&&p.shot===this.b.shot);
        if(shots.length){
          // The center projectile is also the exact bearing of an aimed spread.
          const shot=shots[Math.floor(shots.length/2)],at=shot.xyz;
          const launchState=this.projectileLaunchState?.(shot);
          const projectile=at&&{id:shot.id,shot:shot.shot,x:at.x,y:at.y,z:at.z,vx:at.vx,vy:at.vy,vz:at.vz,
            ...(launchState?{launchState}:null)};
          this.actionMarker(owner,{phase:'release',skill:shot.skill,shot:shot.shot,elapsed:0});
          this.emit('topviewActorLaunch',{id:owner.id,projectile});
        }
      }
      return ok;
    }
    move(){} // The app's native side-view key path is replaced by one planar input below.
    walk(u,d,dt){const v=u.tvEnemyBearing||{x:d,y:0};return this.walkVector(u,v.x,v.y,dt)>0;}
    jump(u=this.active){return !!u&&this.canAct()&&!this.noncombatWalk()&&this.worldBodies?.jump(u)===true;}
    jumpCost(u){return this.worldBodies?.jumpCost(u)??super.jumpCost(u);}
    canDrop(){return false;}
    travelToward(u,to,dt){
      const a=this.walkOrigin(u);let path=u.tvPath;
      if(!path?.length){path=this.walkRoute(u,to);u.tvPath=path;}
      const g=path[0];if(!g)return false;
      if(g.hpxJump)return this.worldBodies.jump(u,g.hpxJump);
      const d=Math.hypot(g.x-a.x,g.y-a.y);
      if(!g.surfaceId){
        if(d<=3){path.shift();return true;}
        const moved=this.walkVector(u,g.x-a.x,g.y-a.y,Math.min(dt,d/u.walkSpeed));
        if(moved<.01||d-moved<3)path.shift();
        return moved>.01;
      }
      const onGoalSupport=()=>g.surfaceId===this.walkOrigin(u).surfaceId;
      if(d<=3&&onGoalSupport()){path.shift();return true;}
      const moved=this.walkVector(u,g.x-a.x,g.y-a.y,Math.min(dt,d/u.walkSpeed),g);
      if(d-moved<3&&onGoalSupport())path.shift();
      else if(moved<.01)delete u.tvPath;
      return moved>.01;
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
      const contact=beast?this.grounded(u)&&Math.hypot(u.x-target.x,center(u).y-center(target).y)<=range&&
        C.beastLaneClear(this,u,target):Number.isFinite(range)&&range>0&&
        this.spatialMeleeContact(u,target,range,-angle*Math.PI/180,C.meleeSpan(u,skill,.7));
      return contact&&this.spatialMeleeAllows(u,target)?{angle,power:.7}:null;
    }
    *worldAttackSteps(u,targets,skills,takeProbe){
      for(const target of targets)for(const skill of skills){
        const key=this.worldAttackKey(u,target);
        const shot=yield* this.worldShotSteps(u,skill,target,takeProbe);
        if(shot?.reachable&&!this.worldAttackStale(u,target,key))return {skill,shot,target,key};
        yield;
      }
      return null;
    }
    worldAttackInputs(u,target){
      const origin=this.aimWorld(u),aim=this.aimWorld(target);
      return {origin,aim,environment:JSON.stringify([this.b.fields,this.b.drafts,this.b.honroState?.waterfallSight])};
    }
    worldAttackKey(u,target){return {key:this.planningKey(),...this.worldAttackInputs(u,target)};}
    worldAttackStale(u,target,saved){
      const now=this.worldAttackInputs(u,target),moved=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.08;
      return this.planningStale(saved.key)||saved.environment!==now.environment
        ||moved(saved.origin,now.origin)||moved(saved.aim,now.aim);
    }
    beginWorldEnemyMove(u,target,range,reposition){
      if(u.moveLeft<=3||u.fixed&&!C.flyingEnemy(u))return false;
      const a=this.actorWorld(u),b=this.actorWorld(target),dx=b.x-a.x,dy=b.y-a.y;
      const distance=Math.hypot(dx,dy),scale=this.combat3d.scale;
      if(distance<.01)return false;
      const budget=u.moveLeft/scale;
      const travel=Math.min(budget,Math.max(0,distance-range));
      const offset=reposition&&travel<.24?Math.min(budget*.75,.7)*(u.id.length%2?1:-1):0;
      const step=travel/distance;
      const goal=this.combat3d.toLegacy({x:a.x+dx*step-dy/distance*offset,y:a.y+dy*step+dx/distance*offset,z:a.z},true);
      if(!C.routeGuardAllows(this,u,{x:goal.x,y:goal.y+u.h*.5}))return false;
      u.tvPath=this.walkRoute(u,goal,u.moveLeft+2*space.cell);
      if(!u.tvPath?.length&&this.b.tvCteCampaign&&this.b.honroStage===1&&!flying(u)&&travel>.5){
        const reach=Math.min(travel,1.7)/distance;
        const local=this.combat3d.toLegacy({x:a.x+dx*reach,y:a.y+dy*reach,z:a.z},true);
        if(C.routeGuardAllows(this,u,{x:local.x,y:local.y+u.h*.5}))
          u.tvPath=this.walkRoute(u,local,u.moveLeft+2*space.cell);
      }
      return !!u.tvPath?.length;
    }
    worldEnemyAction(u,t,available){
      const b=this.b,previous=this.worldAttackPlan;
      const plan=previous?.actor===u&&previous.round===b.round?previous:
        (this.worldAttackPlan={actor:u,round:b.round,probes:0,repositions:0,restarts:0,phase:u.aiAim?'resume':'approach'});
      const end=()=>{
        delete u.aiAim;
        this.worldAttackPlan=null;
        u.intent='길목 경계';
        this.finishAction();
      };
      const first=available.length?(b.round+u.id.length)%available.length:0;
      const skills=available.slice(first).concat(available.slice(0,first)).slice(0,2);
      const meleeOnly=skills.length>0&&skills.every(s=>s.mode.startsWith('beast'));
      const range=(C.preferredRange(u)[1]+(meleeOnly?0:90))/this.combat3d.scale;
      if(plan.phase==='approach'){
        const a=this.actorWorld(u),z=this.actorWorld(t);
        plan.phase='aim';
        if(Math.hypot(a.x-z.x,a.y-z.y)>range&&this.beginWorldEnemyMove(u,t,range,false))plan.phase='move';
      }
      if(plan.phase==='move'){
        if(u.jumping){u.intent='턱 넘기';return;}
        if(u.moveLeft>3&&u.tvPath?.length&&this.travelToward(u,u.tvPath.at(-1),this.simulationStep)){u.intent='사선 찾기';return;}
        delete u.tvPath;
        plan.phase='aim';
      }
      if(!plan.checkedSpecial){
        plan.checkedSpecial=true;
        if(!u.aiAim&&this.tryEnemySpecialAction(u,t))return;
      }
      if(!available.length){u.intent='기력 회복';this.finishAction();return;}
      if(u.aiAim){
        const selected=this.unit(u.aiAim.targetId??u.aiAim.target);
        if(plan.phase!=='resume'&&selected&&!selected.dead&&available.some(s=>s.id===u.aiAim.skill)
            &&!this.worldAttackStale(u,selected,plan.key))return super.enemyAction();
        // A load or a changed lane invalidates the receipt, without refreshing the turn budget.
        if(plan.phase!=='resume'){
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
        plan.steps=this.worldAttackSteps(u,C.targetOptions(this,u,t,2),skills,()=>plan.probes<limit&&++plan.probes>0);
      }
      const result=this.continuePlanning(plan.steps);
      if(!result)return;
      plan.steps=null;
      if(result.value){
        const {skill,shot,target,key}=result.value;
        delete u.tvPath;
        const heading=direction(Math.cos(shot.angle*Math.PI/180),-Math.sin(shot.angle*Math.PI/180));
        u.tvEnemyBearing=heading;u.tvHeading=heading;u.facing=heading.x>=0?1:-1;
        u.aiAim={skill:skill.id,angle:shot.angle,power:shot.power,age:0,targetId:target.id};
        u.intent=skill.name+' · 준비';
        plan.key=key;
        this.emit('change');
        return;
      }
      if(!plan.repositions&&plan.probes<5){
        plan.repositions++;
        const retryRange=meleeOnly?(u.r+t.r)/this.combat3d.scale:range;
        if(this.beginWorldEnemyMove(u,t,retryRange,true)){plan.phase='move';return;}
      }
      end();
    }
    enemyAction(){
      const b=this.b,u=this.active;
      if(!u||u.dead||u.enemyEffectCast||u.enemyEffectRecovery||
          (this.usesWorldCombat?(u.hp<=0||u.eaterCapturedBy||u.aiMove):u.aiAim))return super.enemyAction();
      if(b.turnAge<.22)return;
      const app=globalThis.HonroApp;
      if(this.usesWorldCombat&&app?.engine===this&&!u.aiAim&&!u.tvPath?.length&&
        this.worldAttackPlan?.actor!==u&&app.scene?.waitForEnemyEntrance?.(this,u))return;
      if(this.usesWorldCombat&&!u.aiAim&&u.moveLeft>3){
        const lure=C.lureStakeFor(this,u);
        if(lure&&this.travelToward(u,{x:lure.x,y:lure.y},this.simulationStep)){u.intent='유인진목에 이끌림';return;}
      }
      if(C.monsterTurn(this,u))return;
      if(this.usesWorldCombat&&u.aiAim&&u.aiAim.age<C.ENEMY_AIM_TELEGRAPH)return;
      const t=(b.honroStage>1&&(C.monsterPriorityTarget(this,u)||C.targetFor(this,u)))||this.heroesAlive().sort((a,c)=>this.damageDistance(a,this.damageAim(u))-this.damageDistance(c,this.damageAim(u)))[0];
      if(!t){
        const ended=this.checkEnd();
        if(!ended&&this.usesWorldCombat)this.finishAction();
        return ended;
      }
      const a=center(u),z=center(t),d=Math.hypot(z.x-a.x,z.y-a.y),v=direction(z.x-a.x,z.y-a.y);
      const available=(u.loadout||[]).map(id=>C.SKILLS[id]).filter(s=>s&&!s.passive&&(this.usesWorldCombat?
        !this.enemyEffectSkill(u,s.id)&&this.canAfford(s,u,.08)&&this.skillAllowed(s,u)&&!this.cooldownLeft(u,s.id):this.manaCost(s,u)<=u.focus));
      if(this.usesWorldCombat)return this.worldEnemyAction(u,t,available);
      if(!available.length){u.intent='기력 회복';this.finishAction();return;}
      const skill=available[(b.round+u.id.length)%available.length],melee=skill.mode.startsWith('beast');
      const blocked=this.usesWorldCombat?null:space.nearest(a,z,3,true,[],true);
      if((d>(melee?u.r+t.r+20:820)||blocked)&&u.moveLeft>3){
        if(!this.travelToward(u,z,C.STEP)){u.intent='사선 찾기';this.finishAction();}
        return;
      }
      delete u.tvPath;u.tvEnemyBearing=v;u.tvHeading=v;u.facing=v.x>=0?1:-1;
      if(blocked||(melee?d>u.r+t.r+34:d>900)){u.intent='길목 경계';this.finishAction();return;}
      const shot=melee?{angle:angleTo(a,z),power:.7}:this.bestShot(u,skill,t);
      if(!melee&&shot?.reachable===false){
        if(u.moveLeft>3&&this.travelToward(u,z,C.STEP))return;
        u.intent='사선 찾기';this.finishAction();return;
      }
      u.aiAim={skill:skill.id,angle:shot.angle,power:shot.power,age:0,targetId:t.id};
      u.intent=skill.name+' · 준비';this.emit('change');
    }
  };
  return world?world.wrapEngine(GroundEngine,C,space):GroundEngine;
}
