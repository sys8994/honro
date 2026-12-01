// Simulation is expressed in horizontal XY and elevation Z, in meters.
// The atlas projection is used only for existing walking, effects and campaign data.
import {buildWorldCollision} from './world3d-collision.mjs';
import {worldCoordinates} from './world3d-coordinates.mjs';
import {previewFlight} from './flight.mjs';
import {actorKind} from './body.mjs';

const rad=Math.PI/180;
const flat=Math.hypot;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const air=u=>globalThis.HonroWorld.archetypes[u.honroVariant||u.honroType]?.flying||u.summonKind==='lantern';
const center=u=>({x:u.x,y:u.y-u.h*.5});
const dead=u=>u.dead||u.hp<=0||u.eaterCapturedBy||u.honroMonsterState?.mergedInto||u.honroMonsterState?.attachedTo;
const point=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const worldPoint=({x,y,z})=>({x,y,z});
const feetOffset=.034;
// Authored envelopes in meters, checked against idle bone-weighted torso samples.
const envelopes={
  seolo:[.02,1.76,.24],damheo:[.02,1.70,.24],hwigyeom:[.02,1.94,.27],sodan:[.02,1.62,.23],
  hound:[.36,1.04,.24,.17,[.44,.80,.19]],
  boar:[.16,1.04,.28,.19,[.43,.50,.23]],
  stag:[.63,1.15,.22,.20,[.41,1.27,.21]],
  crow:[.23,.81,.18,.095,[.21,.62,.14]],
  bat:[.14,.63,.115,.08,[.16,.44,.13]],
  ghost:[.53,1.64,.23],
};
// The extra contact volume is for projectiles. Walking, model picking,
// blast height and precision retain the body envelope above.
const projectileAllowance={
  hound:[.16,.55],boar:[.17,.52],stag:[.13,.34],
  crow:[.12,.24],bat:[.13,.23],ghost:[.12,.22],
};
const stationary=new Set(['waveRing','skyWait','microWait','ironEmitter','microEmitter']);
const returnModes=new Set(['return','wraithReturn']);
const guidanceModes=new Set(['homing','seekChild','summonBolt','hunterBolt','arcBolt','nightBolt']);
const dropHeightBand=.56;

export function createWorldCombat(map,packet){
  // Connector axes retain Tiled precision while baked triangle vertices are
  // rounded to 10 μm. Resolve contact at a shared edge within that precision.
  const collision=buildWorldCollision(packet,map.meta.map3 ? .00002 : 0);
  const xy=worldCoordinates(map,packet,collision);
  const result={...xy,collision,support:collision.support,waterfall:packet.falls?.[0]};
  result.wrapEngine=(Base,C,space)=>withWorldCombat(Base,C,space,result);
  return result;
}

function raySphere(a,d,x,y,z,r){
  const dx=a.x-x,dy=a.y-y,dz=a.z-z,dd=d.x*d.x+d.y*d.y+d.z*d.z;
  const c=dx*dx+dy*dy+dz*dz-r*r;
  if(c<=0)return 0;
  if(!dd)return Infinity;
  const b=dx*d.x+dy*d.y+dz*d.z,h=b*b-dd*c;
  return h<0?Infinity:(-b-Math.sqrt(h))/dd;
}

/** Earliest swept sphere vs vertical capsule. The torso uses animation-independent dimensions. */
export function sweepCapsule(a,b,body,radius=0){
  const {x,y,low,high}=body,r=body.radius+radius;
  if(Math.max(a.x,b.x)<x-r||Math.min(a.x,b.x)>x+r||Math.max(a.y,b.y)<y-r
     ||Math.min(a.y,b.y)>y+r||Math.max(a.z,b.z)<low-r||Math.min(a.z,b.z)>high+r)return null;
  const d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z};
  const dx=a.x-x,dy=a.y-y,dd=d.x*d.x+d.y*d.y,p=dx*d.x+dy*d.y,c=dx*dx+dy*dy-r*r;
  let t=Infinity;
  if(c<=0&&a.z>=low&&a.z<=high)t=0;
  else if(dd>0&&p*p-dd*c>=0){
    const k=(-p-Math.sqrt(p*p-dd*c))/dd,z=a.z+d.z*k;
    if(k>=0&&z>=low&&z<=high)t=k;
  }
  for(const z of [low,high]){
    const q=raySphere(a,d,x,y,z,r);
    if(q>=0)t=Math.min(t,q);
  }
  if(t>1)return null;
  const q=point(a,b,t),dz=q.z-clamp(q.z,low,high),len=flat(q.x-x,q.y-y,dz)||1;
  return {...q,t,normal:{x:(q.x-x)/len,y:(q.y-y)/len,z:dz/len}};
}

function sweepActor(a,b,body,radius){
  let contact=null;
  for(const part of body.parts??[body]){
    const hit=sweepCapsule(a,b,part,radius);
    if(hit&&(!contact||hit.t<contact.t))contact=hit;
  }
  return contact;
}

function sweepGroundEnvelope(a,b,{x,y,low,high,radius},padding){
  const r=radius+padding,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const ax=a.x-x,ay=a.y-y,speed=dx*dx+dy*dy;
  const c=ax*ax+ay*ay-r*r;
  let enter=0,leave=1,zEnter=-Infinity;
  if(speed){
    const dot=ax*dx+ay*dy,disc=dot*dot-speed*c;
    if(disc<0)return null;
    const root=Math.sqrt(disc);
    enter=Math.max(enter,(-dot-root)/speed);
    leave=Math.min(leave,(-dot+root)/speed);
  }else if(c>0)return null;
  if(dz){
    const lo=(low-a.z)/dz,hi=(high+padding-a.z)/dz;
    zEnter=Math.min(lo,hi);
    enter=Math.max(enter,zEnter);
    leave=Math.min(leave,Math.max(lo,hi));
  }else if(a.z<low||a.z>high+padding)return null;
  if(enter>leave)return null;
  const q=point(a,b,enter),length=flat(q.x-x,q.y-y)||1;
  const normal=enter===zEnter?{x:0,y:0,z:-Math.sign(dz)}:{x:(q.x-x)/length,y:(q.y-y)/length,z:0};
  return {...q,t:enter,normal};
}

export function integrateWorld(a,v,acceleration,drag,dt){
  const dec=Math.exp(-drag*dt);
  const age=drag>1e-7?-Math.expm1(-drag*dt)/drag:dt;
  const gain=drag>1e-7?(dt-age)/drag:dt*dt*.5;
  const vGain=drag>1e-7?age:dt;
  return {x:a.x+v.x*age+acceleration.x*gain,y:a.y+v.y*age+acceleration.y*gain,
    z:a.z+v.z*age+acceleration.z*gain,vx:v.x*dec+acceleration.x*vGain,
    vy:v.y*dec+acceleration.y*vGain,vz:v.z*dec+acceleration.z*vGain};
}

export function withWorldCombat(Base,C,space,world){
  const {scale,toWorld,toLegacy,collision,support}=world;
  const walls=new Map(),policies=new WeakMap(),descendants=new WeakMap();
  const primary=s=>{
    if(!s)return null;
    if(!policies.has(s))policies.set(s,C.spatialPolicy(s));
    return policies.get(s);
  };
  function wall(hit){
    if(!walls.has(hit.id))walls.set(hit.id,{id:hit.id,mat:hit.kind==='water'?'water':'rock',hp:9999,x:0,y:0,w:0,h:0});
    return walls.get(hit.id);
  }
  const legacy=(q,surface)=>({...toLegacy(q,world.elevated&&surface||false),xyz:worldPoint(q)});
  const synthetic=(q)=>q.xyz??toWorld(q.x,q.y,1.02);

  return class WorldCombatEngine extends Base {
    constructor(...args){
      super(...args);
      this.combat3d=world;
      // A M1 save keeps its cast, paid resources and projectile identities.
      for(const p of this.b.projectiles)this.ensureWorldFlight(p);
    }
    get usesWorldCombat(){return true;}
    sweepTerrain(a,b,radius=0,accept){
      if(!world.waterfall||!this.b.honroState.waterfallSight)return collision.sweep(a,b,radius,accept);
      return collision.sweep(a,b,radius,t=>t.id!=='waterfall-window'&&(!accept||accept(t)));
    }
    actorWorld(u){
      if(u.id==='cliff-cleat'&&world.waterfall)return {...world.waterfall.target};
      const mover=u.airborne&&this.b.projectiles.find(p=>p.owner===u.id&&p.body&&p.xyz);
      if(mover)return worldPoint(mover.xyz);
      const at=center(u),q=toWorld(at.x,at.y);
      if(air(u))q.z+=u.summonKind==='lantern'?1.32:1.15;
      if(u.summonFloating&&u.summonXYZ)q.z=u.summonXYZ.z;
      return q;
    }
    actorShape(u){
      const q=this.actorWorld(u),kind=u.summonKind?'summon':actorKind(u);
      if(this.b.tvMap3&&this.b.honroStage===4&&u.id==='objective'){
        const pier={y:q.y,low:q.z+.40,high:q.z+2.78,radius:.40,footZ:q.z};
        const parts=[-2.37,2.37].map(offset=>({...pier,x:q.x+offset}));
        for(const offset of [-1.80,-1.20,-.60,0,.60,1.20,1.80]){
          parts.push({...pier,x:q.x+offset,low:q.z+2.96,high:q.z+2.96,radius:.30});
        }
        return {...pier,x:q.x,parts};
      }
      if(u.id==='cliff-cleat'&&world.waterfall){
        return {x:q.x,y:q.y,footZ:q.z,low:q.z+.27,high:q.z+1.77,radius:.29};
      }
      const modelFactor=u.honroMonsterState?.merge?.length>1?1.4:1;
      const [base,top,width,half,head]=envelopes[kind]??[.04,clamp(u.h/52,.55,1.92),clamp(u.r/scale*.85,.14,.46)];
      const radius=width*modelFactor;
      const low=q.z+Math.min((base+width)*modelFactor,(base+top)*modelFactor*.5);
      const high=q.z+Math.max((top-width)*modelFactor,(base+top)*modelFactor*.5);
      const body={x:q.x,y:q.y,low,high,radius,footZ:q.z};
      if(!half)return body;
      const heading=u.tvHeading??{x:u.facing===1?1:-1,y:0};
      const length=flat(heading.x,heading.y)||1,dx=heading.x/length*modelFactor,dy=heading.y/length*modelFactor;
      const parts=[-half,half].map(n=>({...body,x:q.x+dx*n,y:q.y+dy*n}));
      if(head){
        const [shift,height,r]=head,z=q.z+height*modelFactor;
        parts.push({x:q.x+dx*shift,y:q.y+dy*shift,low:z,high:z,radius:r*modelFactor});
      }
      return {...body,parts};
    }
    aimWorld(u){
      const q=this.actorShape(u);
      if(this.b.tvMap3&&this.b.honroStage===4&&u.id==='objective'){
        return {x:q.parts[0].x,y:q.y,z:q.low+(q.high-q.low)*.53};
      }
      return {x:q.x,y:q.y,z:q.low+(q.high-q.low)*.53};
    }
    damageAim(u){
      if(!this.usesWorldCombat)return super.damageAim(u);
      return legacy(this.aimWorld(u));
    }
    projectileOrigin(u,s,angle){
      if(!this.usesWorldCombat||!primary(s))return super.projectileOrigin(u,s,angle);
      const policy=primary(s),body=s.branch==='rush',a=this.actorWorld(u);
      if(body)return legacy({...a,z:a.z+feetOffset});
      const archer=s.cls==='archer'&&actorKind(u)==='seolo'&&!u.summoned;
      a.z=archer?a.z+1.26:this.aimWorld(u).z;
      const length=archer?.55:Math.min(.32,(u.r+4)/scale),dir={x:Math.cos(angle*rad),y:-Math.sin(angle*rad)};
      const b={x:a.x+dir.x*length,y:a.y+dir.y*length,z:a.z};
      const h=policy.stopper===1||policy.stopper===2?this.sweepTerrain(a,b,policy.radius??.038):null;
      return legacy(h?point(a,b,Math.max(0,h.t-.004)):b);
    }
    arrowLaunches(s,rank,angle,followup=false){
      if(!this.usesWorldCombat)return super.arrowLaunches(s,rank,angle,followup);
      const {scatter,followup:repeat}=C.SPATIAL_ARROW_SPREAD;
      const signed=()=>2*this.random()-1;
      const yaw=followup?angle+signed()*repeat.yaw:angle;
      const altitudeOffset=followup?signed()*repeat.pitch:0;
      const center={angle:yaw,altitudeOffset};
      if(s.id!=='A04'||this.previewing)return [center];
      const {count}=C.multishotProfile(s,rank);
      return Array.from({length:count},(_,index)=>{
        if(index===Math.floor(count/2))return center;
        const range=Math.sqrt(this.random()),direction=2*Math.PI*this.random();
        return {angle:yaw+scatter.yaw*range*Math.cos(direction),
          altitudeOffset:altitudeOffset+scatter.pitch*range*Math.sin(direction)};
      });
    }
    initializeFlight(p,u,s,angle,power,altitudeOffset=0){
      if(!this.usesWorldCombat)return super.initializeFlight(p,u,s,angle,power);
      const policy=primary(s);
      if(!policy){
        if(s.mode==='waveRing'){
          const at=this.actorWorld(u);
          p.xyz={...at,version:1,id:p.id,mode:p.mode,life:0,vx:0,vy:0,vz:0};
          p.planar={mode:p.mode,seconds:1e6,goal:toLegacy(at),lob:false,stop:4,hit:'none'};
        }
        return;
      }
      const origin=this.projectileOrigin(u,s,angle).xyz;
      const speed=policy.speedMin+(policy.speedMax-policy.speedMin)*clamp(power,0,1);
      const heading=-angle*rad,pitch=(policy.altitude+altitudeOffset)*rad;
      this.setWorldFlight(p,policy,origin,{vx:speed*Math.cos(pitch)*Math.cos(heading),
        vy:speed*Math.cos(pitch)*Math.sin(heading),vz:speed*Math.sin(pitch)},0,power);
      p.launchX=p.x;p.launchY=p.y;p.launchXYZ=worldPoint(origin);p.trail=[this.flightPoint(p)];
    }
    policyFor(p){
      const skill=C.SKILLS[p.skill],root=primary(skill);
      if(!root)return null;
      if(!descendants.has(skill))descendants.set(skill,new Map());
      const modes=descendants.get(skill);
      if(!modes.has(p.mode))modes.set(p.mode,C.spatialChildPolicy(root,p.mode));
      return modes.get(p.mode);
    }
    setWorldFlight(p,policy,q,v,life,power){
      const distance=policy.triggerDistance;
      const distanceLimit=distance===undefined?undefined:(policy.triggerDistanceMin??distance)+
        (distance-(policy.triggerDistanceMin??distance))*clamp(power,0,1);
      p.xyz={...worldPoint(q),...v,id:p.id,mode:p.mode,version:1,life,
        ...(distanceLimit===undefined?null:{travelled:0,distanceLimit})};
      Object.assign(p,toLegacy(q));p.vx=v.vx*scale;p.vy=v.vy*scale;p.prevVy=p.vy;
      // Existing effects use these metadata flags to select their topview reaction.
      // Only an explicit Type B trigger supplies a timed arrival.
      const seconds=policy.trigger!==undefined?(policy.triggerMin??policy.trigger)+(policy.trigger-(policy.triggerMin??policy.trigger))*clamp(power,0,1):1e6;
      const endpoint={x:q.x+v.vx*Math.min(seconds,1.4),y:q.y+v.vy*Math.min(seconds,1.4),z:q.z};
      p.planar={mode:p.mode,seconds,goal:toLegacy(endpoint),lob:policy.altitude>=20,
        stop:policy.stopper,hit:policy.hit,response:policy.reaction,terminal:policy.terminal};
      p.flightAge=0;
      delete p.flightRange;
      delete p.fuseAt;
    }
    ensureWorldFlight(p){
      const prev=p.xyz;
      if(prev?.version===1&&prev.id===p.id&&prev.mode===p.mode)return;
      const policy=this.policyFor(p);
      if(!policy){
        if(stationary.has(p.mode))return;
        throw new Error('3D 비행 정책 누락: '+p.skill+' / '+p.mode);
      }
      const u=this.unit(p.owner);
      const at=p.mode==='summonBolt'&&u?this.aimWorld(u):toWorld(p.x,p.y,p.body?feetOffset:1.0),same=p.mode===C.SKILLS[p.skill]?.mode;
      let q=prev??at;
      // Echoes and emitted explosions have genuine independent spawn offsets.
      if(prev){
        const reading=toLegacy(prev);
        if(flat(p.x-reading.x,p.y-reading.y)>48){
          q=stationary.has(p.mode)?toWorld(p.x,p.y,.04):at;
        }
      }
      const power=u?.lastPower??.6,heading=Math.atan2(p.vy,p.vx),pitch=policy.altitude*rad;
      const nominal=policy.speedMin+(policy.speedMax-policy.speedMin)*power;
      const speed=prev?Math.max(.3,flat(p.vx,p.vy)/scale):Math.max(.3,nominal*Math.cos(pitch));
      const vz=p.mode==='skyWait'||p.mode==='microWait'?0:p.mode==='spiritRain'?-1.4:
        !same&&prev?prev.vz:Math.sin(pitch)*nominal-(policy.gravity??9.81)*Math.min(p.age,2);
      this.setWorldFlight(p,policy,q,{vx:Math.cos(heading)*speed,vy:Math.sin(heading)*speed,vz},prev?.life??p.age,power);
      if(!prev&&p.age>0){
        if(policy.type==='B')p.flightAge=Math.min(p.age,p.planar.seconds);
        for(const q of p.wraithPath??[])if(!q.xyz)q.xyz=toWorld(q.x,q.y,1);
      }
    }
    stepProjectile(p,dt,paced=false,depth=0){
      if(!this.usesWorldCombat)return super.stepProjectile(p,dt,paced);
      this.ensureWorldFlight(p);
      // The original enemy visual acceleration uses two fixed substeps.
      if(!paced&&p.mode.startsWith('honro')){
        for(let i=0;i<2&&this.b.projectiles.includes(p);i++)this.stepProjectile(p,dt,true);
        return;
      }
      const state=p.xyz;
      if(state){
        const [minX,minY,maxX,maxY]=collision.bounds;
        if(![state.x,state.y,state.z,state.vz].every(Number.isFinite)||state.life>=12||state.x<minX-2
          ||state.y<minY-2||state.x>maxX+2||state.y>maxY+2||state.z< -18||state.z>75){
          if(p.body)this.abortRush(p);
          this.remove(p);
          return;
        }
        p.xyz={...state,life:state.life+dt};
        if(state.distanceLimit!==undefined&&state.travelled>=state.distanceLimit-1e-7&&p.planar){
          p.planar.seconds=Math.min(p.planar.seconds,p.flightAge);
        }
      }
      const old=this.flightActor,oldStart=this.flightStart,oldReceipt=this.stepContact;
      this.flightActor=p;this.flightStart=p.xyz;this.stepContact=null;
      const age=p.age,flightAge=p.flightAge;
      let result,receipt;
      try{result=super.stepProjectile(p,dt,paced);receipt=this.stepContact;}
      finally{this.flightActor=old;this.flightStart=oldStart;this.stepContact=oldReceipt;}
      if(receipt&&state?.mode===p.mode&&p.age>age&&depth<3&&this.b.projectiles.includes(p)){
        const rest=(p.age-age)*(1-receipt.t);
        if(rest>1e-6){
          p.age-=rest;
          if(flightAge!==undefined&&p.flightAge>=flightAge)p.flightAge-=rest;
          p.xyz={...p.xyz,life:Math.max(0,p.xyz.life-rest)};
          return this.stepProjectile(p,rest,true,depth+1);
        }
      }
      return result;
    }
    advanceProjectile(p,dt){
      if(!this.usesWorldCombat||!p.xyz)return super.advanceProjectile(p,dt);
      const at=p.xyz,policy=this.policyFor(p);
      const v={x:p.vx/scale,y:p.vy/scale,z:at.vz};
      const u=this.unit(p.owner);
      if(guidanceModes.has(p.mode)||returnModes.has(p.mode)&&p.returning){
        const target=p.returning?u:this.unit(p.targetId)??(p.mode==='homing'?
          this.b.units.filter(t=>!p.hit.includes(t.id)&&this.guidanceTarget(u,t))
            .find(t=>flat(t.x-p.x,t.y-p.y)<630&&!this.sweepTerrain(at,this.aimWorld(t),.025)):null);
        if(target&&!dead(target)){
          const h=this.aimWorld(target),horizontal=flat(h.x-at.x,h.y-at.y),speed=flat(v.x,v.y);
          const wish=clamp((h.z-at.z)*speed/Math.max(.28,horizontal),-speed,speed);
          const agility=p.mode==='summonBolt'?9:4.2;
          v.z+=(wish-v.z)*Math.min(1,agility*dt);
        }
      }
      const forces=this.acceleration({...p,drag:0}),gravity=policy?.gravity??9.81;
      const reduced=p.skill==='A11'&&p.apex?p.gravityScale??1:(p.returning||p.mode==='seekChild')?.38:1;
      const stillStraight=p.turnStraight>0;
      const env=C.environmentAt(this.b.physics??C.makePhysics(),p.x,p.y);
      const drag=(policy?.drag??p.drag??.04)*env.dragScale;
      const acceleration={x:stillStraight?0:(forces.x+drag*env.flow.x)/scale,
        y:stillStraight?0:(forces.y+drag*env.flow.y)/scale,z:-gravity*reduced};
      let xyz={...at,...integrateWorld(at,v,acceleration,drag,dt)};
      if(p.body&&p.skill==='S15'||p.equipment?.groundLeft!==undefined){
        const floor=support(xyz.x,xyz.y,at.z+.27);
        if(floor?.landable&&at.z-floor.z<.25){xyz.z=floor.z+feetOffset;xyz.vz=0;}
      }
      if(p.equipment?.travelMax!==undefined){
        const remaining=Math.max(0,p.equipment.travelMax-(p.equipment.travelled||0))/scale;
        const travel=flat(xyz.x-at.x,xyz.y-at.y);
        if(travel>remaining)xyz={...xyz,...point(at,xyz,remaining/travel)};
      }
      if(at.distanceLimit!==undefined){
        const length=flat(xyz.x-at.x,xyz.y-at.y,xyz.z-at.z),left=at.distanceLimit-at.travelled;
        if(length>left)xyz={...xyz,...point(at,xyz,Math.max(0,left/length)),travelled:at.distanceLimit};
        else xyz.travelled=at.travelled+length;
      }
      return {...toLegacy(xyz),vx:xyz.vx*scale,vy:xyz.vy*scale,waterEntered:false,xyz};
    }
    damageSweep(u,a,b,r){
      if(!this.usesWorldCombat)return super.damageSweep(u,a,b,r);
      const hit=sweepActor(synthetic(a),synthetic(b),this.actorShape(u),r/scale);
      return hit?this.worldHit(hit,u):null;
    }
    damageDistance(u,p){
      if(!p.xyz)return super.damageDistance(u,p);
      const q=this.aimWorld(u);
      return flat(p.xyz.x-q.x,p.xyz.y-q.y,p.xyz.z-q.z)*scale;
    }
    commitFlight(p,q){
      const a=p.xyz,b=q.xyz;
      if(a?.distanceLimit!==undefined&&b&&b.travelled===undefined){
        q={...q,xyz:{...b,travelled:Math.min(a.distanceLimit,a.travelled+flat(a.x-b.x,a.y-b.y,a.z-b.z))}};
      }
      return super.commitFlight(p,q);
    }
    flightContact(p,h){
      if(h.xyz){
        if(this.inspectWorldImpact)this.lastWorldImpact={xyz:h.xyz,at:performance.now()};
        this.onWorldContact?.(p,h);
      }
      return super.flightContact(p,h);
    }
    flightDistance(a,b){return a.xyz&&b.xyz?flat(a.xyz.x-b.xyz.x,a.xyz.y-b.xyz.y,a.xyz.z-b.xyz.z)*scale:super.flightDistance(a,b);}
    flightOffset(p,q){
      if(!p.xyz)return q;
      return {...q,xyz:{x:p.xyz.x+(q.x-p.x)/scale,y:p.xyz.y+(q.y-p.y)/scale,z:p.xyz.z}};
    }
    worldZoneAllows(u,zone){
      if(!zone.worldAnchor)return true;
      const q=this.actorShape(u);
      return zone.worldAnchor.z>=q.low-q.radius-.5&&zone.worldAnchor.z<=q.high+q.radius+.5;
    }
    spatialMeleeAllows(owner,target){
      if(!this.usesWorldCombat)return true;
      const a=this.actorShape(owner),b=this.actorShape(target);
      return a.high+a.radius+.18>=b.low-b.radius&&b.high+b.radius+.18>=a.low-a.radius;
    }
    spatialEffectAllows(u,p,r){
      if(!p.xyz)return true;
      const q=this.actorShape(u),gap=Math.max(q.low-q.radius-p.xyz.z,p.xyz.z-q.high-q.radius,0);
      const tolerance=p.mode==='skyWait'?4.5:p.body?1.1:clamp((r||0)/scale*.66,.55,2.6);
      return gap<=tolerance;
    }
    preciseWorld(p,target){
      if(!p.xyz||p.bounces||p.returning)return false;
      const a=p.xyz,b=this.aimWorld(target),dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
      if(p.skill==='A11')return flat(dx,dy)<=C.PRECISION_RADIUS/scale;
      const speed2=a.vx*a.vx+a.vy*a.vy+a.vz*a.vz;
      if(!speed2||p.directId!==target.id)return false;
      const t=Math.max(0,(dx*a.vx+dy*a.vy+dz*a.vz)/speed2);
      return flat(dx-a.vx*t,dy-a.vy*t,dz-a.vz*t)<=this.actorShape(target).radius*.52;
    }
    attackShape(u,body=this.actorShape(u)){
      if(u.side!==1||u.summoned||u.honroObjectiveTarget)return body;
      const [width,height]=projectileAllowance[actorKind(u)]??[.12,.22];
      const grounded=!air(u)&&!u.airborne&&!u.summonFloating;
      const floor=grounded&&support(body.x,body.y,body.footZ+.06);
      const plane=floor?.landable?floor.z:body.footZ;
      const parts=(body.parts??[body]).map(part=>{
        const low=part.low+width,high=Math.max(low,part.high+height-width),radius=part.radius+width;
        if(grounded){
          const local=world.elevated&&floor?.kind==='ground'
            ?world.groundSurface(part.x,part.y,floor.level):null;
          return {...part,low:local?.z??plane,high:high+radius,radius:radius*1.20,grounded:true};
        }
        return {...part,low,high,radius};
      });
      return {...body,parts};
    }
    projectileContact(from,to,u,radius,body,policy){
      if(!policy||u.side!==1||u.summoned||u.honroObjectiveTarget)return sweepActor(from,to,body,radius);
      const [width]=projectileAllowance[actorKind(u)]??[.12,.22];
      const parts=body.parts??[body];
      if(!parts.some(part=>{
        const r=(part.radius+width)*1.20+radius;
        return part.x>=Math.min(from.x,to.x)-r&&part.x<=Math.max(from.x,to.x)+r
          &&part.y>=Math.min(from.y,to.y)-r&&part.y<=Math.max(from.y,to.y)+r;
      }))return null;
      const normalHit=sweepActor(from,to,body,radius);
      let extended;
      for(const part of this.attackShape(u,body).parts){
        const candidate=part.grounded?sweepGroundEnvelope(from,to,part,radius):sweepCapsule(from,to,part,radius);
        if(!candidate||candidate.t>=(extended?.t??normalHit?.t??Infinity))continue;
        // A generous silhouette may not protrude through bridge decks or cliffs.
        const inside={x:part.x,y:part.y,z:clamp(candidate.z,part.low+(part.grounded?.025:0),part.high)};
        if(!this.sweepTerrain(candidate,inside,0))extended=candidate;
      }
      return extended??normalHit;
    }
    worldHit(h,u){
      const at=legacy(h);
      return {...at,t:h.t,n:{x:h.normal.x,y:h.normal.y},unit:u,
        ...(u?{}:{terrain:wall(h),worldSurface:h})};
    }
    collision(a,b,r,owner,hit=[],units=true,skip=[],terrain=true,projectile=false,attack){
      if(!this.usesWorldCombat)return super.collision(a,b,r,owner,hit,units,skip,terrain,projectile,attack);
      const p=attack??this.flightActor,policy=projectile&&p?this.policyFor(p):null;
      const from=a.xyz??(p?.xyz&&flat(a.x-p.x,a.y-p.y)<.001?p.xyz:synthetic(a)),to=synthetic(b);
      const radius=(policy?.radius??r/scale);
      let contact=terrain&&(!policy||policy.stopper===1||policy.stopper===2)?this.sweepTerrain(from,to,radius,skip.length?(face=>!skip.includes(face.id)):undefined):null;
      let target;
      if(units&&(!policy||policy.stopper===1||policy.stopper===3)){
        for(const u of this.b.units){
          if(dead(u)||u.id===owner||hit.includes(u.id)||!this.attackAllows(u,owner,attack))continue;
          const q=this.projectileContact(from,to,u,radius,this.actorShape(u),policy);
          if(q&&(!contact||q.t<contact.t-1e-8)){contact=q;target=u;}
        }
      }
      if(!contact)return null;
      const result=this.worldHit(contact,target);
      if(a.xyz&&b.xyz&&Number.isFinite(a.xyz.vz)&&Number.isFinite(b.xyz.vz)){
        const t=contact.t;
        result.velocity={x:a.xyz.vx+(b.xyz.vx-a.xyz.vx)*t,y:a.xyz.vy+(b.xyz.vy-a.xyz.vy)*t,z:a.xyz.vz+(b.xyz.vz-a.xyz.vz)*t};
      }
      return result;
    }
    bodyFlightCollision(u,a,b){
      if(!this.usesWorldCombat)return super.bodyFlightCollision(u,a,b);
      const from=a.xyz??toWorld(a.x,a.y,feetOffset);
      const to=b.xyz??{x:from.x+(b.x-a.x)/scale,y:from.y+(b.y-a.y)/scale,z:from.z};
      const radius=clamp(u.r/scale*.8,.18,.43);
      const lift=q=>({...q,z:q.z+radius});
      const make=(hit,offset)=>{
        if(!hit)return null;
        const feet={...hit,z:hit.z-offset};
        return {...this.worldHit(feet),worldSurface:hit};
      };
      // Feet can contact a deck with the upper body still inside its open span.
      const floor=make(this.sweepTerrain(lift(from),lift(to),radius),radius);
      const upper=Math.max(radius,.86);
      const upperAt=q=>({...q,z:q.z+upper});
      const wall=make(this.sweepTerrain(upperAt(from),upperAt(to),radius),upper);
      return floor&&(!wall||floor.t<=wall.t)?floor:wall;
    }
    abortRush(p){
      const u=this.unit(p.owner);
      if(!u)return;
      const at=p.xyz,foot=support(at.x,at.y,at.z+.1);
      const valid=foot?.landable?toLegacy({...at,z:foot.z},world.elevated&&foot):{x:p.returnX,y:p.returnY-u.h*.5};
      u.x=valid.x;u.y=valid.y+u.h*.5;u.airborne=false;u.jumping=false;u.landing=.24;
    }
    landRush(p,h){
      const q=h?.xyz??p.xyz,from=this.flightStart??q;
      const step=point(from,q,Math.max(0,1-.04/Math.max(.04,flat(q.x-from.x,q.y-from.y))));
      const landed=h?.worldSurface?.landable&&h.worldSurface.normal.z>.4?q:step;
      const s=support(landed.x,landed.y,landed.z+.08);
      const u=this.unit(p.owner);
      if(!s?.landable||landed.z-s.z>.58||!u)return false;
      const at={...landed,z:s.z};
      const lp=toLegacy(at,world.elevated&&s);
      if(!space.legal(lp,u.r))return false;
      this.commitFlight(p,{...lp,xyz:at});
      return true;
    }
    settleRush(p,h){
      const n=h.worldSurface.normal;
      if(n.z>.4){this.abortRush(p);this.remove(p);return;}
      const q={x:h.xyz.x+n.x*.018,y:h.xyz.y+n.y*.018,z:h.xyz.z+.018};
      this.commitFlight(p,legacy(q));
      p.vx=p.vy=0;p.xyz={...p.xyz,vx:0,vy:0,vz:Math.min(-.25,p.xyz.vz)};
      const u=this.unit(p.owner);u.x=p.x;u.y=p.y+u.h*.5;
    }
    stakeGround(p,h){
      if(!p.xyz)return super.stakeGround(p,h);
      const q=h.xyz??p.xyz,face=h.worldSurface,n=face?.normal;
      const radius=p.skill==='M09'?this.unit(p.owner).r:5;
      const back=n&&Math.abs(n.z)<.55?(radius+2)/scale:0;
      const x=q.x+(n?.x??0)*back,y=q.y+(n?.y??0)*back;
      const s=support(x,y,q.z+.08);
      if(!s?.landable||Math.abs(q.z-s.z)>.32)return null;
      const at=legacy({x,y,z:s.z},s);
      return space.legal(at,radius)?{...at,normal:s.normal}:null;
    }
    summonGround(p,r,airborne){
      if(!p.xyz)return super.summonGround(p,r,airborne);
      const q=p.xyz;
      if(airborne)return {...toLegacy(q),xyz:worldPoint(q)};
      const s=support(q.x,q.y,q.z+.12);
      if(!s?.landable||q.z-s.z>.5)return null;
      const at=legacy({...q,z:s.z},s);
      return space.legal(at,r)?at:null;
    }
    dropFootprint(p){
      const at=p.xyz;
      if(!at)return null;
      const floor=support(at.x,at.y,at.z+.06);
      if(!floor||Math.abs(floor.z-at.z)>.18)return null;
      // A11 is a single-target ground strike. Its skill data may leave blast at
      // zero, so use the existing guide's radius as the minimum target area.
      return {at:{x:at.x,y:at.y,z:floor.z},radius:Math.max(p.blast,C.PRECISION_RADIUS)/scale,
        ground:floor.kind==='ground'?floor.id:null};
    }
    dropSurfacePoint(footprint,x,y){
      const {at}=footprint, floor=support(x,y,at.z+dropHeightBand);
      if(!floor||Math.abs(floor.z-at.z)>dropHeightBand)return null;
      const q={x,y,z:floor.z+.045};
      let sameGround=world.elevated&&footprint.ground&&floor.id===footprint.ground;
      if(sameGround){
        const steps=Math.ceil(flat(x-at.x,y-at.y)/.32);
        for(let i=1;i<steps&&sameGround;i++){
          const p=point(at,q,i/steps);
          sameGround=support(p.x,p.y,at.z+dropHeightBand)?.id===floor.id;
        }
      }
      // A continuous walkable fold does not occlude an A11 landing on that
      // surface. Bridge decks, cliff faces, rock and water gaps still can.
      return this.sweepTerrain({...at,z:at.z+.045},q,0,t=>!sameGround||t.id!==floor.id)?null:q;
    }
    dropArrowTargets(p,owner){
      const mark=this.dropFootprint(p);
      if(!mark)return [];
      this.lastDropImpact={footprint:mark,at:performance.now()};
      if(this.inspectWorldImpact&&this.lastWorldImpact)this.lastWorldImpact.footprint=mark;
      return this.b.units.filter(u=>{
        if(dead(u)||!this.guidanceTarget(owner,u)||!this.attackAllows(u,p.owner,p))return false;
        const body=this.attackShape(u),parts=body.parts??[body];
        if(!air(u)&&!u.airborne&&!u.summonFloating){
          const foot=this.actorWorld(u);
          if(Math.abs(foot.z-mark.at.z)>dropHeightBand||!this.dropSurfacePoint(mark,foot.x,foot.y))return false;
        }else{
          if(!this.spatialEffectAllows(u,p,p.blast))return false;
          if(this.sweepTerrain({...mark.at,z:mark.at.z+.045},this.aimWorld(u),0))return false;
        }
        return parts.some(part=>flat(part.x-mark.at.x,part.y-mark.at.y)<=mark.radius+part.radius);
      });
    }
    *blastUnitTargets(x,y,r,owner,body=false,p,provenance){
      for(const row of super.blastUnitTargets(x,y,r,owner,body,p,provenance)){
        if((!p||this.spatialEffectAllows(row.unit,p,r))&&(!provenance?.worldAnchor||this.worldZoneAllows(row.unit,provenance)))yield row;
      }
    }
    blast(x,y,r,damage,owner,body,p,...rest){
      if(this.inspectWorldImpact&&p?.xyz&&r>0){
        const xyz=this.flightOffset(p,{x,y}).xyz;
        this.lastWorldImpact={xyz,blast:{at:xyz,radius:r/scale}};
      }
      return super.blast(x,y,r,damage,owner,body,p,...rest);
    }
    impact(p,h){
      if(!p.xyz)return super.impact(p,h);
      const before=p.xyz,oldBounce=p.bounces;
      this.commitFlight(p,h);
      if(h.velocity)p.xyz={...p.xyz,vx:h.velocity.x,vy:h.velocity.y,vz:h.velocity.z};
      const receipt=this.impactWorld;
      this.impactWorld=p.xyz;
      const startCount=this.b.projectiles.length;
      try{super.impact(p,h);}
      finally{this.impactWorld=receipt;}
      if(!this.b.projectiles.includes(p))return;
      if(this.flightActor===p&&h.xyz&&h.t>=0&&h.t<1)this.stepContact=h;
      const surface=h.worldSurface;
      if(surface&&p.bounces>oldBounce){
        const legacyHeading=Math.atan2(p.vy,p.vx);
        const v=h.velocity??{x:before.vx,y:before.vy,z:before.vz},n=surface.normal;
        const approach=v.x*n.x+v.y*n.y+v.z*n.z;
        const retention=p.skill==='M02'?.64:p.skill==='M11'?.89:.84;
        const dot=Math.min(0,approach);
        const rebound={vx:(v.x-2*dot*n.x)*retention,vy:(v.y-2*dot*n.y)*retention,vz:(v.z-2*dot*n.z)*retention};
        const owner=p.terrainReturn&&p.returning?this.unit(p.owner):null;
        let velocity=rebound;
        if(owner){
          const aim=this.aimWorld(owner),dx=aim.x-p.xyz.x,dy=aim.y-p.xyz.y,dz=aim.z-p.xyz.z;
          const factor=Math.max(4,flat(v.x,v.y,v.z))/Math.max(.01,flat(dx,dy,dz));
          velocity={vx:dx*factor,vy:dy*factor,vz:dz*factor};
        }
        const at={x:p.xyz.x+n.x*.004,y:p.xyz.y+n.y*.004,z:p.xyz.z+n.z*.004};
        p.xyz={...p.xyz,...at,...velocity};
        Object.assign(p,toLegacy(at));p.vx=velocity.vx*scale;p.vy=velocity.vy*scale;
        for(const child of this.b.projectiles.slice(startCount))if(child.xyz?.id===p.id){
          const heading=Math.atan2(velocity.vy,velocity.vx)+Math.atan2(child.vy,child.vx)-legacyHeading;
          const speed=flat(velocity.vx,velocity.vy);
          child.vx=Math.cos(heading)*speed*scale;child.vy=Math.sin(heading)*speed*scale;
          child.xyz={...p.xyz,vx:child.vx/scale,vy:child.vy/scale};
          Object.assign(child,toLegacy(at));
        }
      }
    }
    emit(type,extra={}){
      if(this.usesWorldCombat&&type==='fx'&&!extra.xyz){
        const q=this.impactWorld??this.flightActor?.xyz;
        if(q&&Number.isFinite(extra.x)&&Number.isFinite(extra.y)
          &&flat(extra.x-toLegacy(q).x,extra.y-toLegacy(q).y)<45){
          const xyz2=Number.isFinite(extra.x2)&&Number.isFinite(extra.y2)?
            {x:q.x+(extra.x2-extra.x)/scale,y:q.y+(extra.y2-extra.y)/scale,z:q.z}:undefined;
          extra={...extra,xyz:worldPoint(q),...(xyz2?{xyz2}:null)};
        }
      }
      return super.emit(type,extra);
    }
    predict(u,s,angle,power,target,collect=true,ignoreUnits=false){
      if(!this.usesWorldCombat||!primary(s))return super.predict(u,s,angle,power,target,collect,ignoreUnits);
      return previewFlight(C,this,u,s,angle,power,target,collect,ignoreUnits);
    }
    bestShot(u,s,target){
      if(!this.usesWorldCombat||!primary(s))return super.bestShot(u,s,target);
      const a=this.aimWorld(u),b=this.aimWorld(target),angle=Math.atan2(a.y-b.y,b.x-a.x)/rad;
      const stamp=[this.b.round,u.id,target.id,s.id,this.b.physics?.revision,
        ...[a.x,a.y,a.z,b.x,b.y,b.z].map(n=>Math.round(n*8))].join('|');
      const saved=this.aiWorldShot;
      if(saved?.stamp===stamp&&Math.abs(this.b.turnAge-saved.when)<.22)return saved.answer;
      const remember=answer=>{
        this.aiWorldShot={stamp,when:this.b.turnAge,answer};return answer;
      };
      let best=null;
      for(const d of [0,-2.5,2.5])for(const power of [.58,.31,.83,.12,1]){
        const h=this.predict(u,s,angle+d,power,target,false);
        const hit=h.unit===target.id||h.damage>0;
        const loc=h.xyz,error=hit?0:loc?flat(loc.x-b.x,loc.y-b.y,loc.z-b.z)*scale:Infinity;
        if(hit||!best||error<best.error)best={angle:angle+d,power,error,hit:h,score:1000-error,reachable:hit};
        if(hit)return remember(best);
      }
      return remember(best);
    }
  };
}
