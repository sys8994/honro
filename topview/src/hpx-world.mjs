import {actorPhysicalProfile,frictionAt,HPX_REVISION} from './hpx-parameters.mjs';
import {applyBodyImpulse,contactImpulse,impactDamage,jumpBody,makeBody,stepBody} from './hpx-body.mjs';
import {playBoundaryExit} from './cte/movement.mjs';

const point=(x,y,z=0)=>({x,y,z});
const speed=({x,y,z})=>Math.hypot(x,y,z);
const shift=(a,b,t=1)=>point(a.x+t*b.x,a.y+t*b.y,a.z+t*b.z);
const delta=(a,b)=>shift(a,b,-1);
const absent=u=>u.eaterCapturedBy||u.carriedBy!==undefined||u.honroVisualOnly||
  u.honroMonsterState?.mergedInto||u.honroMonsterState?.attachedTo;
const sameSlot=(u,body)=>body.legacy?.x===u.x&&body.legacy?.y===u.y;

export function createWorldBodies(engine,C,world,flightActive,sweepCapsule) {
  const {collision,scale,toLegacy}=world;
  const intent=new Map();
  const solid=face=>face.kind!=='water'&&face.id!=='waterfall-window';
  const wetContact=floor=>{
    if(!floor||!world.movement?.waterDepth(floor))return floor;
    const material=floor.material==='rock'?'wetRock':floor.kind==='deck'||floor.material==='wood'?'wetWood':'mud';
    return {...floor,material};
  };
  const support=(x,y,z)=>wetContact(collision.support(x,y,z,face=>solid(face)&&(face.landable||face.kind==='cliff')));
  const bounds=world.movement?.playBounds??collision.bounds;
  // The border is a virtual contact. The lower threshold only handles voids
  // without a floor and has no effect on ordinary fall damage.
  const lowest=Math.min(-24,collision.stats.minZ-24);
  const jumpHeightScale=u=>C.equipmentParam?.(u,'co_jump','jumpHeight',1)??1;
  const jumpTravelScale=u=>C.equipmentParam?.(u,'co_jump','jumpHorizontal',1)??1;
  const profile=u=>{
    const base=actorPhysicalProfile(u,{stage:engine.b.honroStage,flying:flightActive(u)||u.summonFloating,
      grip:1+.025*Math.max(0,(C.passiveRank(u,'SP02')||1)-1),
      jump:jumpHeightScale(u)*(1+.025*Math.max(0,(C.passiveRank(u,'SP03')||1)-1))});
    const merged=u.hpx?.mergedMass;
    return merged?{...base,mass:merged,invMass:1/merged,accel:base.accel*base.mass/merged}:base;
  };
  function routeHazard(u,at) {
    const {grip}=profile(u);
    const excess=floor=>{
      const n=floor.normal,[friction]=frictionAt(wetContact(floor),grip);
      return Math.hypot(n.x,n.y)-friction*n.z;
    };
    const start=support(at.x,at.y,at.z+.005);
    const maximum=Math.max(0,start?excess(start):0)+.001;
    return floor=>excess(floor)>maximum;
  }
  const write=(u,body)=>{
    const loc=toLegacy(body.position,body.ground??true);
    if(loc.surfaceId)u.tvCteSupport=loc;
    else delete u.tvCteSupport;
    u.x=loc.x;
    u.y=loc.y+u.h*.5;
    body.legacy=point(u.x,u.y);
  };
  function get(u) {
    if(u.hpx?.version===HPX_REVISION&&sameSlot(u,u.hpx)&&(!u.hpx.dead||u.dead)){
      u.hpx.dead=!!u.dead;
      return u.hpx;
    }
    const position=engine.authoredActorWorld(u);
    const velocity=!u.hpx?point((u.vx||0)/scale,(u.vy||0)/scale):point(0,0);
    const body=u.hpx=makeBody(position,velocity);
    body.dead=!!u.dead;
    const floor=support(position.x,position.y,position.z+.005);
    if(floor&&Math.abs(floor.z-position.z)<=.005){body.ground=floor;body.safe={...position};}
    if(!u.dead&&(flightActive(u)||u.summonFloating))body.target={...position};
    body.legacy=point(u.x,u.y);
    u.vx=u.vy=0;
    return body;
  }

  function sweepActor(shape,from,to) {
    const origin=shape.origin;
    const a=shift(from,{x:0,y:0,z:.001}),b=shift(to,{x:0,y:0,z:.001});
    let result=engine.sweepTerrain(a,b,0,solid);
    if(bounds){
      const border=playBoundaryExit(bounds,from,to,shape.radius);
      if(border&&(!result||border.t<result.t))result={...border,kind:'boundary',surfaceId:'boundary'};
    }
    for(const capsule of shape.parts??[shape]){
      const radius=capsule.radius;
      const low=Math.max(radius,capsule.low-origin.z);
      const high=Math.max(low,capsule.high-origin.z);
      for(const offset of new Set([low,(low+high)/2,high])){
        const shiftBy=point(capsule.x-origin.x,capsule.y-origin.y,offset);
        // The sole ray handles walking slopes. Rounded probes still test
        // side, overhead and deck underside contacts with the full body.
        const contact=engine.sweepTerrain(shift(from,shiftBy),shift(to,shiftBy),radius,face=>
          solid(face)&&!(face.landable&&face.n.z>0&&face.min.z<=from.z+offset));
        if(contact&&(!result||contact.t<result.t))result=contact;
      }
    }
    return result;
  }

  function damage(u,body,prop,energy,hit) {
    if(u.dead||hit.kind==='boundary')return;
    const amount=impactDamage(u.maxHp,energy,prop.damageScale);
    if(!amount)return;
    const cause=body.cause;
    engine.hurt(u,amount,cause?.owner??'',false,undefined,undefined,'environment',cause?.skill,{...cause,hpxImpact:true});
    engine.fx('text',u.x,u.y-u.h-25,'#edb699',13,hit.normal.z>.1?'낙하 충격':'충돌 충격');
  }

  function orderMotion(u,dx,dy,dt,waypoint,factor,free=false) {
    if(absent(u)||u.dead||!free&&(u.meleeFollow==='ready'||u.moveLeft<=0)||dt<=0||!profile(u).invMass)return 0;
    const span=Math.hypot(dx,dy);
    if(span<1e-6)return 0;
    const stride=u.jumping?jumpTravelScale(u)/Math.sqrt(jumpHeightScale(u)):1;
    const payment=Math.min(u.walkSpeed*stride*dt,free?Infinity:u.moveLeft*factor,waypoint?span:Infinity);
    const rate=payment/(scale*dt*span);
    intent.set(u.id,{velocity:point(dx*rate,dy*rate),payment,factor,waypoint,free});
    engine.face(u,dx,dy);
    return u.hpx?.blocked>12?0:payment;
  }

  function advance(dt) {
    const rows=[],rushes=new Map(engine.b.projectiles.filter(p=>p.body&&p.xyz).map(p=>[p.owner,p.xyz]));
    for(const u of engine.b.units){
      if(absent(u))continue;
      const prop=profile(u);
      const body=get(u),rush=rushes.get(u.id);
      if(body.removed)continue;
      if(rush){
        body.position=point(rush.x,rush.y,rush.z);
        body.velocity=point(rush.vx,rush.vy,rush.vz);
        body.ground=null;
        body.rush=true;
        body.quiet=0;
        continue;
      }
      if(body.rush)delete body.rush;
      const start=body.position,input=intent.get(u.id);
      const pull=u.dead?null:body.pull;
      if(input&&u.jumping&&!body.ground)prop.accel*=jumpTravelScale(u)/jumpHeightScale(u);
      if(input&&u.aiMove?.lureStakeId!==undefined)prop.accel=Math.min(prop.accel,3);
      if(pull)prop.accel=5;
      const target=!u.dead&&!u.groundedByPull&&prop.flight?body.target??={...start}:null;
      if(input&&target){
        target.x+=input.velocity.x*dt;
        target.y+=input.velocity.y*dt;
        if(input.waypoint){
          const goal=engine.combat3d.toWorld(input.waypoint.x,input.waypoint.y);
          if((target.x-goal.x)*input.velocity.x+(target.y-goal.y)*input.velocity.y>0){target.x=goal.x;target.y=goal.y;}
        }
        if(bounds){
          target.x=Math.min(bounds[2],Math.max(bounds[0],target.x));
          target.y=Math.min(bounds[3],Math.max(bounds[1],target.y));
        }
        const block=engine.sweepTerrain(start,target,.22,solid);
        if(block)Object.assign(target,shift(start,delta(target,start),Math.max(0,block.t-.01)));
      }
      const moving=prop.invMass&&(input||pull||body.recoil>0||body.quiet<.25||speed(body.velocity)>.001||!body.ground&&(!target||speed(delta(start,target))>.04));
      const shape=engine.actorShape(u,start);
      shape.origin=start;
      const geometry={support,sweep:(from,to)=>sweepActor(shape,from,to)};
      const row={u,body,prop,shape,geometry,start,moving,previous:{x:u.x,y:u.y}};
      if(moving){
        const wasGrounded=body.ground;
        const climbed=input&&body.recoil===0&&!target&&stepEntrance(body,shape,prop,input.velocity,dt);
        const wish=pull?delta(pull.at,start):input?.velocity;
        if(pull){
          const distance=speed(wish);
          const rate=distance?Math.min(2.5,distance*4)/distance:0;
          wish.x*=rate;wish.y*=rate;wish.z*=rate;
          pull.left-=dt;
        }
        if(!climbed)stepBody(body,prop,geometry,dt,{intent:wish,target:pull?null:target,forced:!!pull,onContact(energy,hit,normalSpeed){
          if(hit.normal.z<.25)C.gearWallContact(engine,u,hit.normal);
          if(hit.supporting&&hit.normal.z>.1&&(!wasGrounded||normalSpeed>1)){
            body.landing=true;
          }
          damage(u,body,prop,energy,hit);
        }});
        body.passive=false;
        if(body.drift>=.25&&body.ground){
          const v=body.velocity,n=body.ground.normal,p=body.position;
          const margin=.5+shape.radius+speed(v)+.075;
          const lateral=Math.hypot(v.x,v.y);
          if(lateral>1e-6){
            const x=p.x+v.x*margin/lateral,y=p.y+v.y*margin/lateral;
            const z=p.z-(n.x*(x-p.x)+n.y*(y-p.y))/n.z;
            const next=support(x,y,z+.10);
            body.passive=!!next&&next.surfaceId===body.ground.surfaceId&&Math.abs(next.z-z)<.08&&
              !(world.movement?.waterDepthLimit!==undefined&&world.movement.waterDepth(next)>world.movement.waterDepthLimit)&&
              !engine.sweepTerrain(shift(p,point(0,0,.15)),point(x,y,next.z+.15),shape.radius*.5,solid);
          }
        }
      }
      if(!u.dead||body.quiet<.25)rows.push(row);
      const deep=body.ground&&world.movement?.waterDepthLimit!==undefined&&
        world.movement.waterDepth(body.ground)>world.movement.waterDepthLimit+.002;
      if(prop.invMass&&(body.position.z<lowest||deep)){
        damage(u,body,prop,Infinity,{normal:point(0,0,1),kind:deep?'water':'void'});
        if(u.dead){body.quiet=.25;body.velocity=point(0,0);body.removed=true;}
        else {
          body.position={...body.safe??engine.authoredActorWorld(u)};
          body.velocity=point(0,0);
        }
      }
      if(body.ground&&!deep&&body.quiet>=.25)body.safe={...body.position};
      body.locomoting=!!input&&body.recoil===0&&!!(body.ground||target);
      if(input&&body.recoil===0){
        const travel=Math.min(input.payment,Math.max(0,(body.position.x-start.x)*input.velocity.x+(body.position.y-start.y)*input.velocity.y)*scale/
          (Math.hypot(input.velocity.x,input.velocity.y)||1));
        if(!input.free)u.moveLeft=Math.max(0,u.moveLeft-travel/input.factor);
        body.blocked=travel<.001?(body.blocked??0)+1:0;
        if(travel>.001){u.moving=.14;u.tvStride=(u.tvStride||0)+travel;}
      }else if(!input)body.blocked=0;
    }
    intent.clear();

    for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
      const a=rows[i],b=rows[j];
      if((!a.moving&&!b.moving)||!a.prop.invMass&&!b.prop.invMass||a.body.removed||b.body.removed)continue;
      const from=delta(a.start,b.start),to=delta(a.body.position,b.body.position);
      const as=a.shape,bs=b.shape;
      const hit=sweepCapsule(from,to,{x:0,y:0,low:(bs.low-b.start.z)-(as.high-a.start.z),
        high:(bs.high-b.start.z)-(as.low-a.start.z),radius:bs.radius},as.radius);
      if(!hit)continue;
      const response=contactImpulse(a.body.velocity,b.body.velocity,hit.normal,a.prop.invMass,b.prop.invMass);
      if(!response)continue;
      const cause=a.body.cause??b.body.cause;
      for(const [row,v,energy] of [[a,response.a,response.energyA],[b,response.b,response.energyB]]){
        if(!row.prop.invMass)continue;
        const {u,body,prop}=row;
        body.position=shift(row.start,delta(body.position,row.start),hit.t);
        body.velocity=v;
        body.quiet=0;
        if(cause)body.cause=cause;
        const retry=dt*(1-hit.t);
        if(retry>1e-6)stepBody(body,prop,row.geometry,retry,{target:u.dead?null:body.target,onContact:(e,h)=>damage(u,body,prop,e,h)});
        damage(u,body,prop,energy,{kind:'actor',normal:hit.normal});
      }
    }
    for(const {u,body,previous} of rows){
      write(u,body);
      if(!u.dead)C.gearEarthMove?.(engine,u,previous);
      if(body.pull&&(!u.dead&&speed(delta(body.position,body.pull.at))<.08||body.pull.left<=0||u.dead)){
        const pull=body.pull;
        delete body.pull;
        if(!u.dead&&pull.attack){const owner=engine.unit(pull.owner);if(owner&&!owner.dead)C.finishBladePull(engine,owner,u,pull.attack);}
      }
      if(body.landing){
        delete body.landing;
        const jumping=u.jumping;
        engine.landUnit(u);
        if(jumping)engine.emit('save');
      }
    }
    if(engine.b.phase==='flight'||engine.b.phase==='review'){
      const diagnostics=engine.hpxDiagnostics??={unsettledSeconds:0};
      diagnostics.unsettledSeconds=busy()?diagnostics.unsettledSeconds+dt:0;
      if(diagnostics.unsettledSeconds>=6&&!diagnostics.longest){
        diagnostics.longest=rows.filter(({body})=>!body.passive&&body.quiet<.25)
          .map(({u,body})=>({id:u.id,ground:body.ground?.surfaceId,speed:speed(body.velocity)}));
      }
    }
  }

  function stepEntrance(body,shape,prop,wish,dt){
    if(!world.movement?.bridgeEntrance)return false;
    const from=body.position;
    const base=body.ground??support(from.x,from.y,from.z+.01);
    if(!base||Math.abs(from.z-base.z)>.012)return false;
    const change=delta(wish,body.velocity),magnitude=Math.hypot(change.x,change.y);
    const force=Math.min(prop.accel*dt/magnitude,1);
    const v=point(body.velocity.x+(change.x*force||0),body.velocity.y+(change.y*force||0));
    const to=shift(from,v,dt),deck=world.movement.bridgeEntrance(base,to,shape.radius);
    if(!deck)return false;
    // A deliberate step crosses the board lip in two short sweeps. The
    // raised torso still has to clear the underside of overhead geometry.
    const raised={...from,z:deck.z+.002},at={x:to.x,y:to.y,z:raised.z};
    if(sweepActor(shape,from,raised)?.normal.z<-.05||sweepActor(shape,raised,at))return false;
    body.position=at;
    body.velocity={...v,z:-(v.x*deck.normal.x+v.y*deck.normal.y)/deck.normal.z};
    body.ground=deck;
    body.quiet=0;
    return true;
  }

  const jumpCost=u=>{
    const canonical=.35*scale/(u.side===0&&!u.summoned?1.5:1);
    return C.gearJumpCost(engine.b,u,canonical);
  };
  function jump(u) {
    if(absent(u)||u.dead||u.airborne||u.meleeFollow==='ready'||u.equipmentState?.motion)return false;
    const body=get(u),prop=profile(u);
    const cost=jumpCost(u);
    if(u.moveLeft<cost||!jumpBody(body,prop))return false;
    u.moveLeft-=cost;
    u.jumping=true;
    u.landing=0;
    if(C.equipmentActor(u))C.gearState(u).jumpCycle=C.gearCycle(engine.b);
    delete u.platformDrop;
    delete u.moveTarget;
    delete u.tvPath;
    engine.emit('sound',{name:'jump'});
    engine.emit('save');
    return true;
  }

  function busy() {
    return engine.b.units.some(u=>{
      if(absent(u))return false;
      if(u.equipmentState?.motion||u.airborne)return true;
      const b=u.hpx;
      if(!b||b.removed||!profile(u).invMass)return false;
      if(b.pull)return true;
      if(engine.b.phase==='enemy'&&u.id===engine.b.active&&b.locomoting&&b.recoil===0&&
        (b.ground||b.target&&!u.dead)&&(u.aiMove||u.tvPath?.length))return false;
      if(b.quiet>=.25||b.passive)return false;
      return !b.ground&&(u.dead||!b.target||speed(delta(b.position,b.target))>.04)||speed(b.velocity)>.001;
    });
  }

  function pull(u,at,attack,owner){
    if(absent(u)||!profile(u).invMass)return false;
    const body=get(u);
    body.pull={at,attack,owner,left:.65};
    body.quiet=0;
    return true;
  }

  function rushContact(owner,target,velocity,normal,cause){
    if(absent(target)||owner===target)return null;
    const a=get(owner),b=get(target),pa=profile(owner),pb=profile(target);
    const response=contactImpulse(velocity,b.velocity,normal,pa.invMass,pb.invMass);
    if(!response)return null;
    a.velocity=response.a;
    a.quiet=0;
    if(pb.invMass){
      b.velocity=response.b;
      b.quiet=0;
      b.recoil=.16;
      b.cause=cause;
      damage(target,b,pb,response.energyB,{kind:'actor',normal});
    }
    damage(owner,a,pa,response.energyA,{kind:'actor',normal});
    return response.a;
  }

  function landRush(u,position,velocity){
    const body=get(u),floor=support(position.x,position.y,position.z+.006);
    const prop=profile(u);
    body.position={...position};
    body.ground=floor&&Math.abs(floor.z-position.z)<.007?floor:null;
    const impulse=body.ground&&contactImpulse(velocity,point(0,0),floor.normal,prop.invMass);
    body.velocity=impulse?.a??velocity;
    body.quiet=0;
    delete body.rush;
    write(u,body);
    if(impulse)damage(u,body,prop,impulse.energyA,floor);
  }

  function merge(u,parts){
    const state=get(u);
    let mass=0,momentum=point(0,0);
    for(const part of parts){
      const prop=profile(part);
      if(!prop.invMass)continue;
      mass+=prop.mass;
      momentum=shift(momentum,get(part).velocity,prop.mass);
    }
    if(!mass)return;
    state.mergedMass=mass;
    state.velocity=shift(point(0,0),momentum,1/mass);
    state.quiet=0;
  }

  function split(u,parts){
    const primary=get(u),velocity=primary.velocity;
    delete primary.mergedMass;
    for(const part of parts){
      const state=get(part);
      state.velocity={...velocity};
      state.quiet=0;
    }
  }

  return {get,advance,jump,jumpCost,orderMotion,busy,profile,routeHazard,pull,rushContact,landRush,merge,split,
    impulse(u,j,cause){
      if(absent(u)||speed(j)===0)return;
      if(u.equipmentState){delete u.equipmentState.motion;delete u.equipmentState.landingRetreat;}
      applyBodyImpulse(get(u),profile(u),j,cause);
    }};
}
