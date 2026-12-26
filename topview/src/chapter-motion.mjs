import {center} from './terrain.mjs';
import {standClear} from './cte/standing-room.mjs';
import {installRefuge} from './cte/refuge.mjs';

const alive=u=>u&&!u.dead&&u.hp>0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const CONVOY_TURN_BUDGET=1200,CONVOY_THREAT_PACE=.5,CONVOY_ROAD_RADIUS=2700;
// Stage 6 litter (2026-12-16): one bearer stands between the front shafts and
// hauls; the litter trails him like a trailer and never walks on its own.
// Metres, measured from the hauler's feet to the litter's centre.
export const LITTER_GAP=1.55,LITTER_SLACK=.4,LITTER_GRAB=1.3,LITTER_RELEASE=3.4;
// How far from the people in his care a guard goes to meet a foe, in metres.
const GUARD_REACH=16;
// So far ahead on the road, in metres, somebody may walk and still be the one he follows.
export const LITTER_BEARER='ally-ropeguard',LITTER_WARDEN_STOP=3.5,LITTER_LEAD=18;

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
    if(!e.placeWorldActor?.(u,{...dest,y:dest.y+u.h/2,afoot:true})){
      if(cte&&dest.surfaceId)u.tvCteSupport=dest;
      u.x=dest.x;u.y=dest.y+u.h/2;
    }
    u.tvStride=(u.tvStride||0)+moved;u.moving=.15;e.face(u,vx,vy);return moved;
  }
  // Keep pending escort searches out of the save. Resume at the real support.
  const escorts=new WeakMap(),convoyPace=new WeakMap();
  product.convoyPace=e=>convoyPace.get(e);
  function follow(e,u,goal,budget,withdrawal=false,radius=u.r){
    if(!alive(u)||!goal||distance(center(u),goal)<2)return 0;
    if(!u.tvEscortPath?.length||!u.tvEscortGoal||distance(u.tvEscortGoal,goal)>26){
      const from=e.b?.tvCteCampaign?e.walkOrigin(u):center(u);
      // Use the same slope rule as step(). HPX can otherwise request a
      // straight climb that the escorted actor cannot take, retrying forever.
      const clearance=e.walkClearance?.(u);
      const options=withdrawal?{...clearance,ignoreSlope:false,guide:true,smoothRoute:true}:
        clearance?{...clearance,ignoreSlope:false}:clearance;
      const args=[from,goal,radius,false,Infinity,undefined,options];
      if(e.b.tvCteCampaign&&(withdrawal||e.b.honroStage===6&&(u.id==='objective'||u.id===LITTER_BEARER))&&product.space.routeSteps){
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
  product.follow=follow;
  installRefuge(product);
  const origin=(e,u)=>e.b?.tvCteCampaign&&e.walkOrigin?e.walkOrigin(u):center(u);
  const metre=e=>e.combat3d?.scale??e.b?.tvCteScale??150;
  // Where the front handles are: ahead of the litter, toward whoever holds
  // (or last held, or is about to take) them.
  function litterFront(e,car,toward){
    const c=origin(e,car),m=metre(e);
    let h=car.tvLitterHeading;
    if(toward){const t=origin(e,toward),d=distance(t,c);if(d>1)h={x:(t.x-c.x)/d,y:(t.y-c.y)/d};}
    h??={x:1,y:0};
    return {x:c.x+h.x*LITTER_GAP*m,y:c.y+h.y*LITTER_GAP*m};
  }
  // The litter follows its hauler's hands along the ground he actually
  // walked (a trailer, not a straight pull through rocks) and points at him.
  function tow(e,car,hauler){
    const m=metre(e),h=origin(e,hauler),c=origin(e,car),gap=LITTER_GAP*m;
    let trail=car.tvLitterTrail;
    if(!trail||car.tvLitterTrailOwner!==hauler.id){trail=car.tvLitterTrail=[{...c}];car.tvLitterTrailOwner=hauler.id;}
    if(distance(trail.at(-1),h)>10){trail.push({...h});if(trail.length>64)trail.splice(0,trail.length-64);}
    // The point one shaft-length back along the trail.
    let left=gap,target=null;
    for(let i=trail.length-1,from=h;i>=-1;i--){
      const p=i>=0?trail[i]:c,d=distance(from,p);
      if(d>=left){const k=left/d;target={...p,x:from.x+(p.x-from.x)*k,y:from.y+(p.y-from.y)*k};break;}
      left-=d;from=p;
    }
    let moved=0;
    if(target&&distance(h,c)>gap+2){
      const want=distance(c,target);
      moved=step(e,car,target,want);
      // Held up off the ground, the litter clears what its feet would catch.
      if(moved<want-4&&distance(c,target)<gap){
        const at={...target,y:target.y+car.h/2};
        if(!e.placeWorldActor?.(car,at)){if(target.surfaceId)car.tvCteSupport=target;car.x=target.x;car.y=at.y;}
        moved=want;
      }
      // Forget the trail the litter has already passed.
      const now=origin(e,car);
      while(trail.length>2&&distance(trail[1],now)<distance(trail[1],trail[0]))trail.shift();
    }
    const now=origin(e,car),n=distance(h,now)||1;
    car.tvLitterHeading={x:(h.x-now.x)/n,y:(h.y-now.y)/n};
    e.face(car,car.tvLitterHeading.x,car.tvLitterHeading.y);
    return moved;
  }
  // The bearer holds the litter after the rescue. Once he falls, the nearest
  // companion who steps up to the front handles takes them over.
  product.currentLitterHauler=e=>{
    const b=e.b,hs=b.honroState,car=e.unit('objective');
    if(b.honroStage!==6||!b.honroTopview||!hs?.rescued||!alive(car))return null;
    const m=metre(e),near=(u,r)=>alive(u)&&distance(origin(e,u),origin(e,car))<=r*m;
    const bearer=e.unit(LITTER_BEARER),held=hs.litterHauler&&e.unit(hs.litterHauler);
    let next=null;
    if(alive(bearer))next=near(bearer,LITTER_RELEASE)?bearer:null;
    else if(near(held,LITTER_RELEASE)&&held.side===0)next=held;
    else{
      const front=litterFront(e,car);
      next=e.heroesAlive().filter(u=>distance(origin(e,u),front)<=LITTER_GRAB*m)
        .sort((u,v)=>distance(origin(e,u),front)-distance(origin(e,v),front))[0]??null;
    }
    return next;
  };
  product.litterHauler=e=>{
    const next=product.currentLitterHauler(e);
    if(e.b.honroState)e.b.honroState.litterHauler=next?.id??null;
    return next;
  };
  product.litterFront=(e,car,toward)=>litterFront(e,car,toward);
  product.towLitter=e=>{
    const car=e.unit('objective'),hauler=product.litterHauler(e);
    return hauler?tow(e,car,hauler):0;
  };
  // The bearer walks the convoy road in short strides; the litter is towed
  // after each, and he waits whenever it cannot follow.
  product.haulAdvance=(e,bearer,car,budget)=>{
    const route=product.space.map.convoy,m=metre(e);
    if(!alive(bearer)||!alive(car)||!route.length)return 0;
    // route[0] is where the litter lay; the bearer starts at its front.
    bearer.tvConvoyStep??=Math.min(1,route.length-1);
    while(bearer.tvConvoyStep<route.length-1&&distance(center(bearer),route[bearer.tvConvoyStep])<16)bearer.tvConvoyStep++;
    const goal=route[bearer.tvConvoyStep],radius=Math.max(bearer.r,car.r);
    // He halts short of a living pier warden instead of walking into its legs.
    const mid=e.unit('midboss-stage6'),blocked=()=>alive(mid)&&distance(origin(e,bearer),center(mid))<LITTER_WARDEN_STOP*m;
    let moved=0;
    while(budget-moved>.5){
      if(blocked()||distance(origin(e,bearer),origin(e,car))>(LITTER_GAP+LITTER_SLACK)*m){tow(e,car,bearer);break;}
      const n=follow(e,bearer,goal,Math.min(36,budget-moved),false,radius);
      tow(e,car,bearer);
      if(n<.01)break;
      moved+=n;
    }
    return moved;
  };
  // Where on the convoy's road one stands: how much of it is left, and the last
  // of its points gone by. The climb out of a ravine doubles back, so the straight
  // way to its end grows while the litter is getting nearer; height tells one bend
  // from the other above it.
  function onRoad(e,p){
    const road=product.space.map.convoy,m=metre(e),height=v=>Number.isFinite(v.z)?v.z:0,tell=Number.isFinite(p.z);
    let left=0,leg=0,near=Infinity,rest=0;
    for(let i=road.length-1;i>0;i--){
      const a=road[i-1],b=road[i],x=b.x-a.x,y=b.y-a.y,long=Math.hypot(x,y)||1,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/long**2));
      const off=Math.hypot(a.x+x*t-p.x,a.y+y*t-p.y)+(tell?Math.abs(height(a)+(height(b)-height(a))*t-p.z)*2*m:0);
      if(off<near){near=off;left=rest+long*(1-t);leg=t===1?i:i-1;}
      rest+=long;
    }
    return {left,leg};
  }
  product.convoyLeft=(e,p)=>onRoad(e,p).left;
  product.convoyLeg=(e,car)=>onRoad(e,origin(e,car)).leg;
  product.escortAdvance=(e,car,budget)=>{
    const route=product.space.map.convoy;
    if(!alive(car)||!route.length)return 0;
    car.tvConvoyStep??=0;
    while(car.tvConvoyStep<route.length-1&&distance(center(car),route[car.tvConvoyStep])<16)car.tvConvoyStep++;
    return follow(e,car,route[car.tvConvoyStep],budget);
  };
  // Only foes who have noticed the procession and are on their way hold it back.
  // Beasts left asleep or far behind may still come, but the road is clear.
  product.convoyRoadClear=(e,car,radius=CONVOY_ROAD_RADIUS)=>alive(car)&&
    !e.actors(1).some(v=>alive(v)&&v.awake&&!v.honroObjectiveTarget&&distance(center(v),center(car))<radius);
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
      if(b.honroStage===2)convoyPace.set(e,paused?'paused':threat?'threat':'moving');
      q.tvCarBudget=paused?0:b.honroStage===2?CONVOY_TURN_BUDGET*(threat?CONVOY_THREAT_PACE:1):threat?0:560;}
    if(b.honroStage===6&&b.honroTopview){
      // The bearer first returns to the front handles if he was pushed off.
      if(product.litterHauler(e)!==u){
        const grip=litterFront(e,car,u);
        const n=follow(e,u,grip,u.walkSpeed*dt);
        return n<.01||distance(origin(e,u),grip)<16;
      }
      const spent=product.haulAdvance(e,u,car,Math.min(q.tvCarBudget,dt*480));q.tvCarBudget-=spent;
      return q.tvCarBudget<2||product.litterArrived(e,car);
    }
    const spent=product.escortAdvance(e,car,Math.min(q.tvCarBudget,dt*(b.honroStage===2?800:480)));q.tvCarBudget-=spent;
    const at=center(car),target=product.space.free({x:at.x-78,y:at.y+40},u.r);
    if(target)follow(e,u,target,u.walkSpeed*dt);
    return q.tvCarBudget<2||distance(at,product.space.point('exit'))<24;
  };
  const allyRoutes=new WeakMap();
  // A companion's post is a `defend` duty of his in the chapter's behaviors.
  const postOf=u=>{const v=u.tvBehavior;return v?.mission==='defend'&&v.anchor&&product.space.point(v.anchor);};
  product.guardReach=(e,u,own)=>{
    const post=postOf(u),reach=GUARD_REACH*metre(e),car=e.unit('objective');
    if(post)return v=>distance(center(v),post)<=u.tvBehavior.radius*metre(e)||e.spatialDistance(u,v)<=reach/2;
    const ward=[u,...own,...(alive(car)?[car]:[])];
    return v=>ward.some(w=>e.spatialDistance(w,v)<=reach);
  };
  product.allyWalk=(e,u,q,dt)=>{
    const goal=e.unit(q.targetId),car=e.unit('objective'),friend=e.heroesAlive()[0];
    // In the CTE ravine the bereaved walk with the bier. The nearest foe can
    // be on the other bank even while the family is safe beside the convoy.
    const withBier=e.b.tvCteCampaign&&e.b.honroStage===2&&u.honroCivilian&&alive(car);
    // Stage 6: Nowi never leaves the wounded; he fights from the front handles.
    const atLitter=e.b.honroTopview&&e.b.honroStage===6&&u.id===LITTER_BEARER&&alive(car);
    const post=!alive(goal)&&postOf(u);
    const target=withBier||atLitter?car:alive(goal)?goal:post||(alive(car)?car:friend);
    if(!target)return true;
    const a=center(u),z=atLitter?litterFront(e,car,u):post||center(target),dist=distance(a,z),
      range=atLitter||post?0:['healer','ritualist'].includes(u.allyRole)?390:u.allyRole==='guard'?145:690;
    if(!atLitter&&!withBier&&!post&&e.worldBodies){
      const aid=['healer','ritualist'].includes(u.allyRole);
      const ready=aid?1350:['guard','scout'].includes(u.allyRole)?720:0;
      if(ready&&e.spatialDistance(u,target)<ready&&e.spatialLinkClear(u,target))return true;
    }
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
              if(path.length)return e.worldBodies&&!atLitter?yield* standClear(e,product.space.cell,u,target,path):path;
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
  product.litterArrived=(e,car,hauler=product.litterHauler(e))=>{
    const exit=product.space.point('exit'),b=e.b;
    if(product.atExit?.(b,car,exit)??distance(center(car),exit)<24)return true;
    return !!hauler&&(product.atExit?.(b,hauler,exit)??distance(center(hauler),exit)<24)&&
      distance(origin(e,car),exit)<=(LITTER_GAP+LITTER_SLACK)*metre(e)+120;
  };
  product.guideCarrier=(e,car,heroes,dt)=>{
    const exit=product.space.point('exit'),at=center(car);
    if((e.b.tvMap3||e.b.tvCteCampaign)&&e.b.honroStage===6){
      const hauler=product.litterHauler(e);
      if(!hauler)return;
      // A companion at the handles drags it with their own steps.
      if(hauler.side===0||hauler.honroAlly&&e.b.phase==='ally'){tow(e,car,hauler);return;}
      const from=origin(e,hauler),m=metre(e),here=product.convoyLeft(e,from);
      // He moves only behind someone opening the road toward the shelter.
      const escort=heroes.filter(u=>distance(center(u),from)<1450).map(u=>({u,left:product.convoyLeft(e,origin(e,u))}))
        .filter(({left})=>left<270||here-left>m&&here-left<LITTER_LEAD*m).sort((p,q)=>p.left-q.left)[0]?.u;
      if(!escort){tow(e,car,hauler);return;}
      const before={x:car.x,y:car.y};
      product.haulAdvance(e,hauler,car,dt*360);
      globalThis.HonroObjectiveContributions?.escort(e.b,'rescue-carrier',car,exit,[escort],before,0);
      return;
    }
    const escort=heroes.filter(u=>distance(center(u),at)<1450).sort((u,v)=>distance(center(u),exit)-distance(center(v),exit))[0];
    if(!escort)return;
    const h=center(escort),nearExit=distance(h,exit)<270;
    if(!nearExit&&distance(at,h)<110)return;
    const before={x:car.x,y:car.y};
    follow(e,car,nearExit?exit:h,dt*360);
    globalThis.HonroObjectiveContributions?.escort(e.b,'rescue-carrier',car,exit,[escort],before,0);
  };
  product.prepareWithdrawal=(e,u,goal)=>{
    if(u?.fixed&&product.space.routeSteps)follow(e,u,goal,0,true);
  };
  product.sodanWalk=(e,u,goal,dt)=>{follow(e,u,goal,310*dt,!!e.b.tvCteCampaign);};
  // Someone of the chapter goes their own way at their own pace.
  product.walkTo=(e,u,goal,budget)=>follow(e,u,goal,budget,!!e.b.tvCteCampaign);
  // PACE 2 (1-10): "우리 뒤에 붙으시오". Sodan walks behind the companion
  // closest to the rally, on her own body and route, and stops a few metres
  // short of them. She heads for the rally itself only once that companion
  // stands in it. The trail point moves in 4 m steps so routes are not
  // re-planned every frame.
  const trails=new WeakMap();
  product.sodanFollow=(e,u,goal,dt)=>{
    const m=metre(e),heroes=e.heroesAlive().filter(h=>!h.summoned&&!h.enthrall);
    if(!heroes.length)return;
    const lead=heroes.reduce((a,h)=>distance(center(h),goal)<distance(center(a),goal)?h:a);
    const here=center(u),ahead=center(lead);
    if(distance(ahead,goal)<=5*m){trails.delete(u);follow(e,u,goal,310*dt,true);return;}
    if(distance(here,ahead)<=3*m)return;
    let trail=trails.get(u);
    if(!trail||distance(trail,ahead)>4*m){
      const p=lead.tvCteSupport?{...lead.tvCteSupport,x:ahead.x,y:ahead.y}:{x:ahead.x,y:ahead.y};
      trail=p;trails.set(u,trail);
    }
    follow(e,u,trail,310*dt,true);
  };
  // The outro of the break-out: set the survivors on free ground just inside
  // the 동쪽 외문 (anchor 'exit'). The 10-3b card opens on a hard cut there.
  product.placeAtGate=(e,units,goal)=>{
    const point=product.space.point?.('exit')??goal,placed=[];
    units.forEach((u,i)=>{
      // North of the gate first (the side the party arrives from), then any
      // free ground around the exit marker.
      let p=null;
      for(let k=0;k<12&&!p;k++){
        const a=Math.PI*(1.1+.25*i+.5*k),r=(1.4+.6*(i%2)+.5*Math.floor(k/4))*metre(e);
        p=product.space.free({...point,x:point.x+Math.cos(a)*r,y:point.y+Math.sin(a)*r},u.r,false,placed);
      }
      if(!p)return;
      delete u.tvEscortPath;delete u.tvPath;trails.delete(u);escorts.delete(u);
      if(!e.placeWorldActor?.(u,{...p,y:p.y+u.h/2},true))Object.assign(u,{x:p.x,y:p.y+u.h/2});
      if(p.surfaceId)u.tvCteSupport={...p};
      Object.assign(u,{vx:0,vy:0});placed.push(u);
    });
  };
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
  // World metres of the map plan, as the story data writes them.
  product.storySite=([x,y])=>{
    const {map}=product.space,{unitsPerMeter,origin=[0,0]}=map.campaignPlacement;
    return {x:(x-origin[0])*unitsPerMeter,y:(y-origin[1])*unitsPerMeter};
  };
  // Between two pictures people change places without being seen to.
  // `top`: on whatever stands there (a deck), not beside it.
  product.storyPlace=(app,u,to,look,top=false)=>{
    const e=app.engine;
    if(top){
      if(!e.placeWorldActor?.(u,{xyz:e.combat3d.toWorld(to.x,to.y)},true))return false;
      if(look)e.face(u,look.x-to.x,look.y-to.y);
      return true;
    }
    const dest=product.space.free(to,u.r),ground=dest&&product.space.surface({x:dest.x,y:dest.y});
    if(!ground)return false;
    const at={x:dest.x,y:dest.y+u.h/2,z:ground.z,surfaceId:ground.surfaceId};
    Object.assign(u,{x:at.x,y:at.y,vx:0,vy:0,moving:0,tvCteSupport:{...dest,z:ground.z,surfaceId:ground.surfaceId}});
    e.placeWorldActor?.(u,at,true);
    if(look)e.face(u,look.x-dest.x,look.y-dest.y);
    return true;
  };
  product.storyWalk=(app,u,to,dt,skip,speed)=>{
    const dest=product.space.free(to,u.r);if(!dest)return 'path-blocked';
    const len=distance(center(u),dest);if(len<3)return 'arrived';
    const n=follow(app.engine,u,dest,skip?product.space.width+product.space.height:speed*dt);
    return distance(center(u),dest)<3?'arrived':n<.01&&dt>0?'path-blocked':null;
  };
}
