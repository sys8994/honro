import {center} from './terrain.mjs';

const alive=u=>u&&!u.dead&&u.hp>0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const CONVOY_TURN_BUDGET=1200,CONVOY_THREAT_PACE=.5,CONVOY_ROAD_RADIUS=1600;

// Story motion and escorted bodies use the same swept planar disk as player walking.
// Cinematics spend a distance budget, never a player's turn allowance.
export function installChapterMotion(product){
  function step(e,u,point,budget){
    if(budget<=0)return 0;
    const cte=e.b?.tvCteCampaign&&product.space.walk;
    const a=cte?e.walkOrigin(u):center(u),len=distance(a,point);if(len<.01)return 0;
    const travel=Math.min(len,budget),vx=(point.x-a.x)/len,vy=(point.y-a.y)/len;
    const dest=cte?product.space.walk(a,travel===len?point:{x:a.x+vx*travel,y:a.y+vy*travel},u.r,Infinity,undefined,false,e.walkClearance?.(u)).point:
      product.space.move(a,vx*travel,vy*travel,u.r,false);
    const moved=distance(a,dest);
    if(moved<.001)return 0;
    if(!e.placeWorldActor?.(u,{...dest,y:dest.y+u.h/2})){
      if(cte&&dest.surfaceId)u.tvCteSupport=dest;
      u.x=dest.x;u.y=dest.y+u.h/2;
    }
    u.tvStride=(u.tvStride||0)+moved;u.moving=.15;e.face(u,vx,vy);return moved;
  }
  // Keep pending escort searches out of the save. Resume at the real support.
  const escorts=new WeakMap();
  function follow(e,u,goal,budget,withdrawal=false){
    if(!alive(u)||!goal||distance(center(u),goal)<2)return 0;
    if(!u.tvEscortPath?.length||!u.tvEscortGoal||distance(u.tvEscortGoal,goal)>26){
      const from=e.b?.tvCteCampaign?e.walkOrigin(u):center(u);
      // Use the same slope rule as step(). HPX can otherwise request a
      // straight climb that the escorted actor cannot take, retrying forever.
      const clearance=e.walkClearance?.(u);
      const options=withdrawal?{...clearance,ignoreSlope:false,guide:true,smoothRoute:true}:
        clearance?{...clearance,ignoreSlope:false}:clearance;
      const args=[from,goal,u.r,false,Infinity,undefined,options];
      if(e.b.tvCteCampaign&&(withdrawal||e.b.honroStage===6&&u.id==='objective')&&product.space.routeSteps){
        let work=escorts.get(u);
        // The mission reads a new gate object each tick. Compare positions
        // so partial searches can finish.
        const sameGoal=work&&(withdrawal?distance(work.goal,goal)<.01&&work.goal.surfaceId===goal.surfaceId&&work.goal.z===goal.z:
          work.goal===goal);
        if(!sameGoal||work.from.surfaceId!==from.surfaceId||distance(from,work.from)>.01){
          work={goal,from:{...from},steps:product.space.routeSteps(...args)};
          escorts.set(u,work);
        }
        const result=work.ready??e.continuePlanning(work.steps);
        if(!result)return 0;
        if(withdrawal&&budget===0){work.ready=result;return 0;}
        escorts.delete(u);
        u.tvEscortPath=result.value;
      }else u.tvEscortPath=product.space.route(...args);
      u.tvEscortGoal={...goal};
    }
    let traveled=0;
    while(budget>.01&&u.tvEscortPath.length){
      const p=u.tvEscortPath[0],n=step(e,u,p,budget);budget-=n;traveled+=n;
      if(distance(center(u),p)<2){u.tvEscortPath.shift();continue;}
      if(n<.01)delete u.tvEscortPath;
      break;
    }return traveled;
  }
  product.escortAdvance=(e,car,budget)=>{
    const route=product.space.map.convoy;
    if(!alive(car)||!route.length)return 0;
    car.tvConvoyStep??=0;
    while(car.tvConvoyStep<route.length-1&&distance(center(car),route[car.tvConvoyStep])<16)car.tvConvoyStep++;
    return follow(e,car,route[car.tvConvoyStep],budget);
  };
  // Only foes on the procession road hold the bier back. Beasts left on the
  // far ridges may still come down, but they no longer stall a cleared road.
  product.convoyRoadClear=(e,car,radius=CONVOY_ROAD_RADIUS)=>alive(car)&&
    !e.actors(1).some(v=>alive(v)&&!v.honroObjectiveTarget&&distance(center(v),center(car))<radius);
  product.carriageTurn=(e,u,q,dt)=>{
    const car=e.unit('objective'),b=e.b;if(!alive(car))return true;
    if(q.tvCarBudget==null){
      const threatened=v=>{
        if(v.honroObjectiveTarget||distance(center(v),center(car))>=690)return false;
        if(!b.tvMap3&&!b.tvCteCampaign)return true;
        const from=e.aimWorld(v),to=e.aimWorld(car);
        if(Math.abs(from.z-to.z)>=2.2||e.combat3d.collision.sweep(from,to,.06))return false;
        const melee=v.loadout.every(skill=>skill.startsWith('HBM'));
        return !melee||!product.space.nearest(b.tvCteCampaign?e.walkOrigin(v):center(v),
          b.tvCteCampaign?e.walkOrigin(car):center(car),v.r);
      };
      const threat=e.actors(1).some(threatened);
      // Stage 2 tempo (2026-12-13): the bier covers its 86 m road in about
      // eight unthreatened ally turns instead of seventeen.
      const paused=(b.honroState.carriagePauseUntilRound??-1)>=b.round;
      // On stage 2 the bearers edge forward under threat instead of halting
      // for whole rounds; an explicit carriage pause still stops them.
      q.tvCarBudget=paused?0:b.honroStage===2?CONVOY_TURN_BUDGET*(threat?CONVOY_THREAT_PACE:1):threat?0:560;}
    const spent=product.escortAdvance(e,car,Math.min(q.tvCarBudget,dt*(b.honroStage===2?800:480)));q.tvCarBudget-=spent;
    const at=center(car),target=product.space.free({x:at.x-78,y:at.y+40},u.r);
    if(target)follow(e,u,target,u.walkSpeed*dt);
    return q.tvCarBudget<2||distance(at,product.space.point('exit'))<24;
  };
  const allyRoutes=new WeakMap();
  product.allyWalk=(e,u,q,dt)=>{
    const goal=e.unit(q.targetId),car=e.unit('objective'),friend=e.heroesAlive()[0];
    // In the CTE ravine the bereaved walk with the bier. The nearest foe can
    // be on the other bank even while the family is safe beside the convoy.
    const withBier=e.b.tvCteCampaign&&e.b.honroStage===2&&u.honroCivilian&&alive(car);
    const target=withBier?car:alive(goal)?goal:alive(car)?car:friend;
    if(!target)return true;
    const a=center(u),z=center(target),dist=distance(a,z),range=['healer','ritualist'].includes(u.allyRole)?390:u.allyRole==='guard'?145:690;
    if(dist<range+20||u.moveLeft<4)return true;
    if(e.worldBodies){
      if(u.jumping||e.actorSettleBusy(u))return false;
      if(!u.tvPath?.length){
        if(q.routeStarted)return true;
        let work=allyRoutes.get(u);
        if(!work||work.state!==q){
          const take=Math.min(dist-range,u.moveLeft);
          const dx=(z.x-a.x)/dist,dy=(z.y-a.y)/dist;
          const stride=Math.min(u.moveLeft*.55,product.space.cell);
          function* routes(){
            for(const side of [0,stride,-stride]){
              const goal={x:a.x+dx*take-dy*side,y:a.y+dy*take+dx*side};
              const path=yield* e.walkRouteSteps(u,goal,u.moveLeft+product.space.cell,28);
              if(path.length)return path;
            }
            return [];
          }
          work={state:q,steps:routes()};
          allyRoutes.set(u,work);
        }
        const result=e.continuePlanning(work.steps);
        if(!result)return false;
        q.routeStarted=true;allyRoutes.delete(u);
        u.tvPath=result.value;
      }
      return !u.tvPath.length||!e.travelToward(u,u.tvPath.at(-1),dt);
    }
    const want={x:z.x+(a.x-z.x)*range/dist,y:z.y+(a.y-z.y)*range/dist};
    const p=product.space.free(want,u.r);if(!p)return true;
    const m=follow(e,u,p,Math.min(u.moveLeft,u.walkSpeed*dt));u.moveLeft-=m;return m<.01;
  };
  product.guideCarrier=(e,car,heroes,dt)=>{
    const exit=product.space.point('exit'),at=center(car);
    const escort=heroes.filter(u=>distance(center(u),at)<1450).sort((u,v)=>distance(center(u),exit)-distance(center(v),exit))[0];
    if(!escort)return;
    const h=center(escort),nearExit=distance(h,exit)<270;
    if(!nearExit&&distance(at,h)<110)return;
    const before={x:car.x,y:car.y};
    if((e.b.tvMap3||e.b.tvCteCampaign)&&e.b.honroStage===6){
      const mid=e.unit('midboss-stage6'),atBoss=mid&&center(mid);
      if(alive(mid)&&distance(at,atBoss)<125)return;
      product.escortAdvance(e,car,dt*360);
    }else follow(e,car,nearExit?exit:h,dt*360);
    globalThis.HonroObjectiveContributions?.escort(e.b,'rescue-carrier',car,exit,[escort],before,0);
  };
  product.prepareWithdrawal=(e,u,goal)=>{
    if(u?.fixed&&product.space.routeSteps)follow(e,u,goal,0,true);
  };
  product.sodanWalk=(e,u,goal,dt)=>{follow(e,u,goal,310*dt,!!e.b.tvCteCampaign);};
  product.bierRoute=app=>{
    const e=app.engine,u=e.unit('boss'),path=[],sites=product.space.map.convoy.slice(1);let a=center(u),len=0;
    for(const goal of sites){
      const route=product.space.route(a,goal,u.r);
      if(!route.length)return {blocked:[{kind:'route',id:'approach',label:'아래뜰로 꺾이는 통로'}]};
      for(const p of route){
        // Test narrow swept samples against actual occupants and lingering combat effects.
        const d=distance(a,p),n=Math.ceil(d/24);
        for(let i=1;i<=n;i++){
          const x=a.x+(p.x-a.x)*i/n,y=a.y+(p.y-a.y)*i/n;
          const blockers=globalThis.HonroStage8Bier.hazards(e.b,u,{x:x-u.r,y:y-u.h/2,w:u.r*2,h:u.h});
          if(blockers.length)return {blocked:blockers};
        }
        path.push({x:p.x,y:p.y+u.h/2});len+=d;a=p;
      }
    }
    return {points:path,distance:len,end:path.at(-1),targetVariant:'central-court',routeVersion:1};
  };
  product.bierStep=(e,u,target,budget)=>{
    const pose={...u,hpx:u.hpx?structuredClone(u.hpx):undefined},p={x:target.x,y:target.y-u.h/2};
    const moved=step(e,pose,p,budget);
    if(moved<.001&&distance(center(pose),p)>.15)return {blocked:[{kind:'terrain',id:'road',label:'아래뜰 통로'}]};
    const blockers=globalThis.HonroStage8Bier.hazards(e.b,u,{x:pose.x-u.r,y:pose.y-pose.h,w:u.r*2,h:pose.h});
    return blockers.length?{blocked:blockers}:{pose,distance:moved};
  };
  product.storyWalk=(app,u,to,dt,skip,speed)=>{
    const dest=product.space.free(to,u.r);if(!dest)return 'path-blocked';
    const len=distance(center(u),dest);if(len<3)return 'arrived';
    const n=follow(app.engine,u,dest,skip?product.space.width+product.space.height:speed*dt);
    return distance(center(u),dest)<3?'arrived':n<.01&&dt>0?'path-blocked':null;
  };
}
