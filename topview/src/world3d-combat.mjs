import {levelOf,seaHit,seaOf} from './cte/sea.mjs';
import {blastVisual,soilSweep} from './world3d-vfx-profile.mjs';
import {casterMarker} from './caster-motion.mjs';
import {firstPersonHold} from './first-person-hold.mjs';
import {hwigyeomStroke,isHwigyeomWave} from './hwigyeom-motion.mjs';
// Simulation is expressed in horizontal XY and elevation Z, in meters.
// The atlas projection is used only for existing walking, effects and campaign data.
import {createSceneryField} from './hpx-scenery.mjs';
import {createPassRules} from './rebirth/m1/pass-rules.mjs';
import {createGimmicks} from './gimmicks/rules.mjs';
import {createGate} from './cte/gate.mjs';
import {buildWorldCollision} from './world3d-collision.mjs';
import {worldCoordinates} from './world3d-coordinates.mjs';
import {createCteMovement} from './cte/movement.mjs';
import {previewFlight,previewFlightSteps} from './flight.mjs';
import {flightTerms,inverseBallistics,integrateWorld,guidedFlight} from './inverse-ballistics.mjs';
export {integrateWorld} from './inverse-ballistics.mjs';
import {actorKind} from './body.mjs';
import {actorIdentity,actorGeometry,actorBaseScale,actorVisualScale,corpseHeading,downedActorShape,ordinaryAirborneActor,attackAllowance,swordCutPlane,launchBand,bindingsGeometry,downedGeometry,effectCenterHeight,refugeGateGeometry} from './actor-geometry.mjs';
import {createWorldBodies} from './hpx-world.mjs';
import {HPX_GRAVITY,HPX_STEP,frictionAt} from './hpx-parameters.mjs';
import {attackImpulse,attackProfile,corpseStopsProjectile,patternImpulses,piercePasses,rollSpeed,PICK_ROCK_IMPULSE} from './hpx-attacks.mjs';
import {seoloArrowForm,seoloLaunchPose} from './seolo-launch.mjs';
import {add,sub,legacyRicochet,tetra,validTetra,tetraContact,curveContact,advanceRicochet,directionFrame,shellContact,cylinderContact,wallContact,unitVector,transportedFrame,orbitWorldPoint,spreadDirection,panelContact,crescentEdge,isWaveShape,wavePlan,waveSlices,waveShellSlices,WAVE_FRONT_SPEED} from './world3d-skill-geometry.mjs';

const rad=Math.PI/180;
const flat=Math.hypot;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/** 몸이 없어 밀리지 않는 혼. 자리는 기예가 직접 정한다. */
const bodiless=new Set(['echo','gleaner','sew']);
const air=u=>globalThis.HonroWorld.archetypes[u.honroVariant||u.honroType]?.flying||u.summonKind==='lantern'||bodiless.has(u.summonKind);
/** 몸을 스쳐 지나가는 돌격. 닿은 몸과 부딪쳐 멈추지 않는다. */
/** 반향령의 자리: 옆, 위, 뒤 (m). 겨눌 때는 소단의 손끝을 축으로 바짝 모여 나란한 탄길을 만들고, 그 밖에는 몸 둘레를 떠돈다. */
const echoLanes=[[-.27,.08,.35],[.27,.08,.35],[-.72,-.06,.15],[.72,-.06,.15],[0,.62,.4]],echoLoose=[[1.15,.2,.15],[-1.15,.2,.15],[.62,.9,.35],[-.62,.9,.35],[0,1.4,.55]];
const echoHand={side:.29,up:.2};
const rushThrough=new Set(['warriorPart','warriorFlank','warriorBreach']);
// 땅을 딛고 달리는 몸과 땅을 가르는 검기, 짝을 이루는 두 날은 바람에 밀리지 않는다.
const windless=new Set(['warriorPart','warriorDrive','bladeGround','bladeScissor']);
const groundedBody=u=>!u.airborne&&(u.hpx?!!u.hpx.ground:!!u.groundedByPull||!air(u)&&!u.summonFloating);
const center=u=>({x:u.x,y:u.y-u.h*.5});
const dead=u=>u.dead||u.hp<=0||u.eaterCapturedBy||u.honroMonsterState?.mergedInto||u.honroMonsterState?.attachedTo;
const point=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const worldPoint=({x,y,z})=>({x,y,z});
// The sheet has round ends in plan and flat limits in height. Keep the same
// point test for the force sampler and the visual receipt.
function veilDistance(v,x,y){
  const [ax,ay]=v.a,dx=v.b[0]-ax,dy=v.b[1]-ay;
  const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
  return flat(x-ax-dx*t,y-ay-dy*t);
}
const inVeil=(v,p)=>p.z>=v.z[0]&&p.z<=v.z[1]&&veilDistance(v,p.x,p.y)<=v.half;

// Both samples may be outside. Clip to height first. In plan the minimum
// distance is at an endpoint of either segment, or where their axes cross.
function throughVeil(v,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  let lo=0,hi=1;
  if(dz){
    const t=(v.z[0]-a.z)/dz,u=(v.z[1]-a.z)/dz;
    lo=Math.max(0,Math.min(t,u));hi=Math.min(1,Math.max(t,u));
    if(lo>=hi)return false;
  }else if(a.z<=v.z[0]||a.z>=v.z[1])return false;
  const inside=t=>veilDistance(v,a.x+t*dx,a.y+t*dy)<v.half;
  if(inside(lo)||inside(hi))return true;
  const d=dx*dx+dy*dy;
  if(!d)return false;
  const x=v.b[0]-v.a[0],y=v.b[1]-v.a[1],det=dx*y-dy*x;
  const cross=((v.a[0]-a.x)*y-(v.a[1]-a.y)*x)/det;
  if(det&&cross>lo&&cross<hi&&inside(cross))return true;
  const near=end=>{
    const t=((end[0]-a.x)*dx+(end[1]-a.y)*dy)/d;
    return t>lo&&t<hi&&inside(t);
  };
  return near(v.a)||near(v.b);
}
const feetOffset=.034;
const untimedFlight=1e6;
const stationary=new Set(['waveRing','skyWait','ringWait','ironEmitter','microEmitter','summonEcho']);
const charmModes=new Set(['curseLight','curseBetray','curseBind','curseManifest','curseEnthrall','curseEarth','curseDot','curseChain']);
const spectralBursts=new Set(['O01','LO01','O02','O03','O04','O05','O16','O99','LO99',
  'HGS01','HGS02','HLN01','HLN02','HSH02','HMO01']);
const guidanceModes=new Set(['summonBolt','hunterBolt','arcBolt','nightBolt']);
const dropHeightBand=.56;
// Degrees. A flying enemy may dive steeply or lift a shot onto a ledge.
const enemyFlightPitch=[-68,32];
export const elevationBounds={
  A01:[-30,40],A02:[-30,40],A03:[-30,40],A04:[-30,40],A05:[-30,40],A06:[-30,40],
  A07:[-30,40],A08:[-30,40],A09:[-60,80],A11:[-45,50],A12:[-30,40],A13:[-30,40],
  A14:[-30,40],A15:[-60,80],A99:[-30,40],
  M01:[-30,45],M02:[-30,75],M03:[-30,45],M04:[-30,75],M05:[-30,75],M06:[-30,75],
  M07:[-30,75],M08:[-30,75],M09:[-30,75],M10:[-30,75],M11:[-30,40],M12:[-30,55],
  M13:[-30,75],M15:[-30,45],M99:[-30,75],
  // 2026-12-13: rushes aim at most 45° up; sword arts tilt their slash plane ±35°.
  S01:[-45,45],S04:[-45,45],S06:[-45,45],S09:[-45,45],S10:[-30,40],S11:[-30,40],
  S12:[-30,40],S13:[-45,45],S15:[-45,45],
  S00:[-35,35],S02:[-35,35],S03:[-35,35],S05:[-35,35],S07:[-35,35],
  O01:[-45,60],LO01:[-45,60],O02:[-45,70],O03:[-30,60],O04:[-45,70],O05:[-30,45],O06:[-30,45],
  O07:[-30,45],O08:[-30,45],O09:[-30,45],O10:[-30,45],O11:[-30,65],O12:[-30,60],
  O13:[-30,65],O14:[-30,65],O16:[-30,45],
};
// 땅을 달리는 돌진과 땅을 가르는 검기. 겨누는 각은 화면만 움직이고 길은 지면이 정한다.
const groundRun=new Set(['S01','S09','S15']);
const swordPitch=new Set(['S00','S02','S03','S05','S07']);
const playerCaster=u=>u?.side===0&&!u.summoned&&!u.enthrall&&!u.honroAlly&&!u.honroCivilian;

export function createWorldCombat(map,packet,index){
  // Connector axes retain Tiled precision while baked triangle vertices are
  // rounded to 10 μm. Resolve contact at a shared edge within that precision.
  const collision=index??buildWorldCollision(packet,map.meta.map3 ? .00002 : 0);
  const xy=worldCoordinates(map,packet,collision);
  const result={...xy,anchors:map.anchors,cell:map.cell,collision,veils:packet.campaign?.manifest?.veils??[],bends:packet.campaign?.manifest?.bends??[],support:collision.support,waterfall:packet.falls?.find(fall=>fall.target),step:HPX_STEP,
    ...(packet.cte?{cte:packet.cte,movement:createCteMovement(packet,collision),placements:packet.placements}:null)};
  const sea=seaOf(packet);if(sea)result.sea={...sea,level:levelOf(sea)};
  if(packet.cte?.solidSceneryVersion)result.scenery=createSceneryField(packet,result);
  // Path lamps of the first pass, and whatever rolls when it is let go.
  result.pass=createPassRules(packet,result);
  // Loads, pillars, jars and bells that one shot lets go.
  result.gimmicks=createGimmicks(packet,result);
  result.gate=createGate(map,result);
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

function sweptBounds(a,b,r){
  return {minX:Math.min(a.x,b.x)-r,maxX:Math.max(a.x,b.x)+r,
    minY:Math.min(a.y,b.y)-r,maxY:Math.max(a.y,b.y)+r,
    minZ:Math.min(a.z,b.z)-r,maxZ:Math.max(a.z,b.z)+r};
}

function extendBounds(a,b){
  a.minX=Math.min(a.minX,b.minX);a.maxX=Math.max(a.maxX,b.maxX);
  a.minY=Math.min(a.minY,b.minY);a.maxY=Math.max(a.maxY,b.maxY);
  a.minZ=Math.min(a.minZ,b.minZ);a.maxZ=Math.max(a.maxZ,b.maxZ);
  return a;
}

function intersects(a,b){
  return a.minX<=b.maxX&&a.maxX>=b.minX&&a.minY<=b.maxY&&a.maxY>=b.minY&&a.minZ<=b.maxZ&&a.maxZ>=b.minZ;
}

function capsuleBounds(body){
  let bounds;
  for(const part of body.parts??[body]){
    const {x,y,low,high,radius}=part;
    const box=sweptBounds({x,y,z:low},{x,y,z:high},radius);
    bounds=bounds?extendBounds(bounds,box):box;
  }
  return bounds;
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


export function withWorldCombat(Base,C,space,world){
  const {scale,toWorld,toLegacy,collision,support,veils=[],bends=[]}=world;
  const walls=new Map(),policies=new WeakMap(),descendants=new WeakMap();
  const primary=s=>{
    if(!s)return null;
    if(!policies.has(s))policies.set(s,C.spatialPolicy(s));
    return policies.get(s);
  };
  function wall(hit){
    const mat=hit.kind==='water'?'water':hit.material==='wetWood'?'wood':hit.material==='wetRock'?'rock':hit.material??'rock';
    const key=`${hit.id}/${mat}`;
    if(!walls.has(key))walls.set(key,{id:hit.id,mat,hp:9999,x:0,y:0,w:0,h:0});
    return walls.get(key);
  }
  const tetraArc=primary(C.SKILLS?.M12),ricochetFlight=primary(C.SKILLS?.M11);
  const legacy=(q,surface)=>({...toLegacy(q,world.elevated&&surface||false),xyz:worldPoint(q)});
  const synthetic=(q)=>q.xyz??toWorld(q.x,q.y,1.02);
  const visualOrigin=p=>({skill:p.skill,rank:p.visualRank??p.skillRank,id:p.id,mode:p.mode,environment:p.visualEnvironment,
    ...(p.skill.startsWith('M')&&p.visualPassiveRank>0?{passive:{id:'MP03',rank:p.visualPassiveRank}}:null)});

  return class WorldCombatEngine extends Base {
    constructor(b,onEvent,fresh,previewSource){
      super(b,onEvent,fresh);
      this.combat3d=world;
      if(world.sea)world.movement.setSea(world.sea.level=levelOf(world.sea,this.b.honroJourney?.flags));
      // Only a live trajectory replay shares the already restored scenery.
      // Its cloned damage records must never replace the live identities.
      if(previewSource?.combat3d!==world)world.scenery?.restore(this.b);
      // A M1 save keeps its cast, paid resources and projectile identities.
      for(const p of this.b.projectiles)this.ensureWorldFlight(p);
      this.worldBodies=createWorldBodies(this,C,world,u=>air(u)||!!u.hoist,sweepCapsule);
      for(const u of this.b.units){
        delete u.shove;delete u.enemyPush;
        if(u.hpx){delete u.hpx.legacy;delete u.hpx.drift;}
      }
    }
    get usesWorldCombat(){return true;}
    get usesWorldPhysics(){return !!this.worldBodies;}
    get simulationStep(){return world.step;}
    sceneryRound(){world.scenery?.fire.advance(this);}
    *previewBodySteps(dt){
      yield* this.worldBodies.advanceSteps(dt);
      if(this.b.whirls)this.stepWhirls(dt);
      if(this.b.embers?.length)world.scenery?.fire.step(this);
    }
    stepWorldBodies(dt){
      this.worldBodies.advance(dt);
      this.stepSpirits(dt);
      if(this.b.whirls)this.stepWhirls(dt);
      if(this.b.embers?.length)world.scenery?.fire.step(this);
      world.pass?.step(this,dt);
      world.gimmicks?.step(this,dt);
      world.gate?.step(this,dt);
    }
    soundTarget(u){return actorIdentity(u,this.b.honroStage).model;}
    worldPairImpact(u,other,impact,energy){
      if(this.previewing||energy<2)return;
      this.rollingHit(u,other,impact);this.rollingHit(other,u,impact);
      if(u.dead||other.dead)return;
      const a=C.surfaceOf(this.soundTarget(u)),b=C.surfaceOf(this.soundTarget(other));
      this.emit('sound',{name:'bodyContact',contactAudio:{
        kind:'pair',actor:[u.id,other.id].sort().join('/'),key:[this.b.session,u.id,impact.sequence].join(':'),
        point:impact.point,energy,speed:impact.speed,material:[a,b].includes('wood')?'wood':[a,b].includes('steel')?'steel':'body'
      }});
    }
    /** What a rolling mass runs into takes its blow once, its own side as well. The push itself is the contact's. */
    rollingHit(u,other,impact){
      const roll=u.honroMonsterState?.charge;
      if(!roll||u.dead||other.dead||roll.hit.includes(other.id)||!(impact.speed>1.4))return;
      roll.hit.push(other.id);
      this.hurt(other,roll.damage*clamp(impact.speed/rollSpeed[roll.kind],.35,1),u.id,true,undefined,
        {...legacy(impact.point),hpxContact:worldPoint(impact.point)},'normal',roll.skill,
        {attackSide:this.allegiance(u),skill:roll.skill,shot:roll.shot,monsterPattern:roll.kind});
    }
    worldBodyImpact(u,contact,energy,impact){
      if(energy<2||contact.kind==='boundary'||!contact.point)return;
      const size=Math.min(85,14+Math.sqrt(energy)*4);
      const color=contact.material?.toLowerCase().includes('wood')?'#b7a281':'#c8b99c';
      const cause=u.hpx?.cause;
      if(cause&&cause.skill!=='jump'&&impact?.speed>=2.6&&contact.kind==='prop'){
        const {normal:n,impulse:j}=impact;
        world.scenery?.contact(this,contact,{x:-n.x*j,y:-n.y*j,z:-n.z*j},cause);
      }
      const encounterBodyContact=(this.automatedGroup??this.enemyGroup)?.solo===false&&
        (cause?.shot!==undefined&&this.actionForShot?.(cause.shot)||u.side!==1)
        ? {targetId:u.id,owner:cause?.owner,shot:cause?.shot,kind:contact.normal.z>.35?'landing':'terrain'}:undefined;
      this.emit('fx',{name:'spark',...legacy(contact.point),color,size,encounterBodyContact});
      if(!this.previewing&&impact)this.emit('sound',{name:'bodyContact',contactAudio:{
        actor:u.id,key:[this.b.session,u.id,impact.sequence].join(':'),
        kind:contact.normal.z>.35?'landing':'wall',point:impact.point,material:impact.material,
        speed:impact.speed,energy:impact.energy
      }});
      if(!u.dead&&contact.normal.z>.35)u.landing=.26;
    }
    placeWorldActor(u,at,teleport=false){
      if(!this.worldBodies)return false;
      let position=at.xyz??toWorld(at.x,at.y-u.h*.5,0,at.surfaceId,Number.isFinite(at.z)?at.z+.005:Infinity);
      if(world.cte?.terrainBodyIds?.length&&!at.xyz&&Number.isFinite(at.z)){
        const floor=world.movement.surfaceAt(position.x,position.y,at.z+.005,at.surfaceId);
        if(!floor||Math.abs(floor.z-at.z)>.025)return false;
        position=worldPoint(floor);
      }
      this.worldBodies.place(u,position,teleport,at.afoot);
      return true;
    }
    mergeWorldBodies(u,parts){this.worldBodies?.merge(u,parts);}
    splitWorldBodies(u,parts){this.worldBodies?.split(u,parts);}
    actorSettleBusy(u){return this.worldBodies?.bodyBusy(u)??super.actorSettleBusy(u);}
    settleBusy(){
      if(!this.previewing&&(this.b.whirls||world.pass?.busy(this.b)||world.gimmicks?.busy(this.b)||world.gate?.busy(this.b)))return true;
      return this.worldBodies?this.worldBodies.busy():super.settleBusy();
    }
    actionReviewSeconds(){return this.worldBodies?this.b.side===0&&this.cinemaReview||1:super.actionReviewSeconds();}
    outcomeMotionPending(){
      const {phase,reviewLeft,summonTurn}=this.b;
      return this.actionMotionPending()||phase==='review'&&reviewLeft>1e-8||phase==='summon'&&summonTurn?.stage==='wait'&&summonTurn.hold>1e-8;
    }
    checkEnd(settleExpired=false){
      if(!settleExpired&&this.worldBodies&&this.outcomeMotionPending())return false;
      return super.checkEnd();
    }
    actionMarker(u,action){
      this.worldBodies?.action(u,action);
      const swing=u.meleeAction;
      if(world.scenery&&action.phase==='contact'&&action.stroke!==undefined&&swing?.skill===action.skill){
        const s=C.SKILLS[action.skill],plane=C.swordCuts(s)[action.stroke]??{roll:0};
        const lean=Math.abs(Math.sin(plane.roll*rad)),reach=swing.range/scale;
        const band={heading:swing.angle??-u.angle*rad,
          span:s.mode==='meleeCombo'?Math.abs(plane.to-plane.from)*rad*Math.max(.35,1-lean):swing.span??C.meleeSpan(u,s,swing.power),
          pitch:(swing.elevation??0)*rad,half:swordCutPlane.half+reach*.45*lean};
        world.scenery.burst(this,{skill:action.skill,owner:u.id,skillRank:swing.visualRank},
          this.spinSlashCenter(u),swing.range/scale,false,band);
      }
      if(!this.previewing)this.emit('actorAction',{id:u.id,action});
    }
    attackExistence(u,owner,skill,p){
      const src=this.unit(owner);
      const attack=C.attackForHit(p??(skill&&!src?.summonKind?{skill}:undefined),src,this.creditUnit(src),C.SKILLS);
      if(!attack)return;
      const vector=C.equipmentActor(src)&&!p?.echoSource&&!p?.keeperReturned?p?.equipment?.vector:undefined;
      return C.existenceContact(vector??attack,u);
    }
    applyAttackImpulse(u,impulse,origin,existence,material){
      const c=existence?.coupling;
      const final=c>0?{x:impulse.x*c,y:impulse.y*c,z:impulse.z*c}:{x:0,y:0,z:0};
      this.onAttackImpulse?.({target:u.id,origin:{...origin},base:{...impulse},material,
        attack:existence&&{...existence.attack},defense:existence&&{...existence.defense},coupling:c,final});
      // Presentation receipt only (camera kick ∝ √J). The attack's impulse is
      // reported even where existence coupling keeps a heavy body in place.
      if(!this.previewing){
        const j=flat(impulse.x,impulse.y,impulse.z);
        if(j>0)this.emit('fx',{name:'hpxImpulse',xyz:this.aimWorld(u),impulse:j,shot:origin?.shot,skill:origin?.skill});
      }
      if(!(c>0))return false;
      return this.worldBodies.impulse(u,final,origin);
    }
    /** MONSTER-CORE A/B/C: the base engine decides delivery from the skill's semantics; this adds the
     * real 3D contact height on the body and the incident direction against the actor's facing.
     * Callers that know the exact contact pass hpxContact (point) and hpxDirection (incident travel). */
    hitGeometry(u,p,source,direct,damageSource,attacker,skill){
      const base=super.hitGeometry(u,p,source,direct,damageSource,attacker,skill);
      if(base.delivery==='none'||base.delivery==='area'||!this.worldBodies)return base;
      const body=this.actorShape(u),top=body.high+body.radius,contact=source?.hpxContact??source?.xyz;
      const height=contact?clamp((contact.z-body.footZ)/Math.max(.01,top-body.footZ),0,1):undefined;
      const heading=u.tvHeading??{x:u.facing===1?1:-1,y:0};
      const travel=source?.hpxDirection??(p?.xyz&&!p.body?{x:p.xyz.vx,y:p.xyz.vy}:null);
      const from=attacker?this.actorWorld(attacker):null;
      const toward=travel&&Math.hypot(travel.x,travel.y)>1e-6?{x:-travel.x,y:-travel.y}:from?{x:from.x-body.x,y:from.y-body.y}:null;
      const length=toward&&Math.hypot(toward.x,toward.y),hl=Math.hypot(heading.x,heading.y)||1;
      const front=length>1e-6?(toward.x*heading.x+toward.y*heading.y)/(length*hl):undefined;
      return {...base,height,front};
    }
    resolvedHit(u,owner,skill,direct,p,source,existence){
      if(!u.dead&&!this.attackAllows(u,owner,p))return;
      // A monster pattern blow applies its own pattern impulse (monsterPatterns).
      if(p?.monsterPattern)return;
      const attacker=this.unit(owner);
      if(!this.worldBodies||!skill||!C.SKILLS[skill])return;
      const profile=attackProfile(skill);
      const legacyMeteor=skill==='LM05'&&p?.mode==='meteor';
      if((!profile.amount&&!legacyMeteor)||skill==='M99')return;
      if(skill==='HWD02'&&p?.enemyEffectAttack&&(!p.enemyEffectAttack.target||p.enemyEffectAttack.target!==u.id||u.honroMonsterCondition||u.honroMonsterPushAt===this.b.teamEnds[1]))return;
      let blast=source?.hpxBlast??this.worldBlastFx;
      if(!blast&&skill==='O16'&&p?.mode==='convergeSpirit'&&!direct&&source?.xyz)
        blast={xyz:source.xyz,radius:p.blast/scale};
      if(!blast&&skill==='HSH02'&&p?.enemyEffectAttack&&source?.xyz&&source.effectRadius>0)
        blast={xyz:source.xyz,radius:source.effectRadius/scale};
      // Body strikes resolve before commitFlight moves the HPX body. Use the
      // actual strike pose so attenuation does not lag one integration step.
      const strikeBody=attacker&&direct&&p?.body&&source?.xyz
        ?this.actorShape(attacker,source.xyz):undefined;
      const unitAt=this.aimWorld(u),ownerAt=attacker?this.aimWorld(attacker,strikeBody):blast?.xyz??p?.xyz;
      if(!ownerAt||!unitAt)return;
      if(blast&&(!spectralBursts.has(skill)||source?.hpxCorpse)&&
        this.sweepTerrain({...blast.xyz,z:blast.xyz.z+.035},unitAt,0,face=>face.kind!=='water'))return;
      if(blast&&spectralBursts.has(skill)){
        const shape=this.attackShape(u);
        const distance=Math.min(...(shape.parts??[shape]).map(part=>Math.max(0,
          flat(part.x-blast.xyz.x,part.y-blast.xyz.y,clamp(blast.xyz.z,part.low,part.high)-blast.xyz.z)-part.radius)));
        blast={...blast,distance:p?.directId===u.id?0:distance};
      }
      const rank=p?.skillRank??attacker?.summonRank??attacker?.ranks?.[skill]??1;
      const reach=(attacker?.meleeAction?.range??(p?.blast||C.SKILLS[skill]?.radius||0))/scale;
      const attack=p?{...p,hpxTarget:u.id,hpxCasterMass:attacker?this.worldBodies.profile(attacker).mass:0,hpxCharge:attacker?.lastPower,
        hpxEquipmentImpulse:typeof C.gearAttackImpulse==='function'?C.gearAttackImpulse(p):undefined}:undefined;
      // These physical projectiles transport their one real contact through
      // blast(). Keep the burst context/ledger, but its directId receives the
      // existing momentum profile; surrounding splash receives no new J.
      const directContact=direct&&p?.directId===u.id&&profile.type==='momentum'&&profile.directBlastContact===true;
      const physical=profile.type==='momentum'&&(!blast||directContact);
      const receiver=physical?{invMass:this.worldBodies.profile(u).invMass,velocity:this.worldBodies.get(u).velocity}:null;
      const normal=physical?(source?.worldNormal??this.impactContact?.worldNormal):undefined;
      const material=physical?{normal,receiver}:undefined;
      const impulse=attackImpulse({skill,attack,source,unitAt,ownerAt,receiver,normal,
        outgoing:source?.hpxOutgoing,receipt:material,
        blast:directContact?undefined:blast,rank,reach,distance:source?.hpxDistance/scale});
      if(physical&&attack?.hpxEquipmentImpulse?.kind==='pierce'&&(p.pierces??0)>=piercePasses(rank))p.hpxFinishBudget=material.budget??0;
      if(!impulse)return;
      const magnitude=flat(impulse.x,impulse.y,impulse.z);
      if(!(magnitude>0))return;
      // Profile budgets apply once to each collision/strike event. Preserve the
      // existing combat origin for subsequent physical impacts and attribution.
      const event=p?.id===undefined?null:`${owner}/${p.id}/${p.returning?1:0}/${p.mode??skill}/${blast?'burst':'hit'}/${source?.hpxSlot??''}/${u.id}`;
      if(event){
        const action=this.actionForShot?.(p?.shot);
        let events;
        if(action)events=action.impulseHits??={};
        else{
          const ledger=this.b.hpxAttackHits??={};
          const shot=p?.shot??this.b.shot;
          if(ledger.shot!==shot){ledger.shot=shot;ledger.events={};}
          events=ledger.events;
        }
        if(events[event])return;
        events[event]=true;
      }
      let modifier=source?.hpxCorpse?1:C.gearImpulse(this,u,magnitude,0,p).vx/magnitude;
      const contact=existence??this.attackExistence(u,owner,skill,p);
      if(skill==='S10'&&attacker)modifier*=this.bladePullArrival(u,attacker,magnitude*modifier*(contact?.coupling??1));
      const moved=this.applyAttackImpulse(u,{x:impulse.x*modifier,y:impulse.y*modifier,z:impulse.z*modifier},
        {owner,skill,shot:p?.shot??this.b.shot,attackSide:p?.attackSide,honroReportSource:p?.honroReportSource},
        contact,material);
      if(moved&&skill==='HWD02'&&p?.enemyEffectAttack)u.honroMonsterPushAt=this.b.teamEnds[1];
    }
    grounded(u){
      if(!this.worldBodies)return super.grounded(u);
      if(!u||u.dead||u.airborne||u.jumping)return false;
      const body=this.worldBodies.get(u);
      return !!body.ground||!!body.target;
    }
    driveWorldFlight(u,goal,dt){
      if(!this.worldBodies)return false;
      const distance=flat(goal.x-u.x,goal.y-u.y),time=Math.min(dt,distance/180);
      const old=u.walkSpeed;
      u.walkSpeed=180;
      try{return this.worldBodies.orderMotion(u,goal.x-u.x,goal.y-u.y,time,{x:goal.x,y:goal.y-u.h*.5},1)>0;}
      finally{u.walkSpeed=old;}
    }
    driveWorldGear(u,goal,dt){
      if(!this.worldBodies||!this.grounded(u)||flat(goal.x-u.x,goal.y-u.y)<4)return false;
      return this.worldBodies.orderMotion(u,goal.x-u.x,goal.y-u.y,dt,{x:goal.x,y:goal.y-u.h*.5},1,true)>0;
    }
    driveWorldBeast(u,t,dt){
      const from=center(u),to=center(t);
      return this.worldBodies.orderMotion(u,to.x-from.x,to.y-from.y,dt,to,1)>0;
    }
    spatialBeastGap(u,t){
      if(!this.worldBodies)return;
      const a=this.actorShape(u),b=this.actorShape(t);
      let gap=Infinity;
      for(const p of a.parts??[a])for(const q of b.parts??[b]){
        const z=Math.max(0,p.low-q.high,q.low-p.high);
        gap=Math.min(gap,flat(p.x-q.x,p.y-q.y,z)-p.radius-q.radius);
      }
      return Math.max(0,gap)*scale;
    }
    worldMotionPull(u,t,p){
      if(!this.worldBodies||t.dead||t.eaterCapturedBy)return false;
      const q=this.pullGround(u,t);
      if(!q||!this.worldBodies.pull(t,toWorld(q.x,q.y,0,q.surfaceId,Number.isFinite(q.z)?q.z+.005:Infinity),p,u.id))return false;
      return true;
    }
    // 견인참 reels a body in, never flings it past the caster: a light body
    // receives at most the impulse that slides it to 휘겸's feet on its own
    // ground. Heavy bodies stay below the cap, so mass and grip still decide;
    // a drop between the two (cliff, chasm) remains on the way.
    bladePullArrival(u,owner,applied){
      const prop=this.worldBodies.profile(u);
      if(!(applied>0)||!Number.isFinite(prop.mass)||!prop.invMass)return 1;
      const a=this.actorWorld(owner),b=this.actorWorld(u);
      const gap=Math.max(0,flat(a.x-b.x,a.y-b.y)-(owner.r+u.r)/scale-.12);
      const ground=u.hpx?.ground;
      const kinetic=ground?frictionAt(ground,prop.grip)[1]:.5;
      const arrive=Math.sqrt(2*kinetic*HPX_GRAVITY*gap)*prop.mass;
      return Math.min(1,arrive/applied);
    }
    // 견인참 hit: a sword-qi hook bites the target and ink cords reel back
    // along the blade's own path (opposite its contact velocity, the HPX pull).
    spatialBladePullFx(u,t,p){
      if(this.previewing||!u||!t||!p?.xyz)return;
      const v={x:-p.xyz.vx,y:-p.xyz.vy,z:-p.xyz.vz};
      if(!(flat(v.x,v.y,v.z)>1e-6))return;
      const axis=unitVector(v),at=this.aimWorld(t),owner=this.aimWorld(u);
      const rank=Math.max(1,Math.min(8,p.skillRank??1));
      const shape=this.attackShape(t),radius=clamp(Math.max(...(shape.parts??[shape]).map(q=>q.radius))*1.15,.42,.95);
      const length=clamp(flat(owner.x-at.x,owner.y-at.y,owner.z-at.z)*.8,.8,1.5+.12*(rank-1));
      this.worldShapeEvent({...p,xyz:at},{kind:'bladeHook',at,axis,length,radius,rank,target:t.id,owner:u.id,
        blood:p.stanceCast?.id==='blood'});
    }
    worldPatternImpulse(u,source,kind,inward,existence,axis){
      if(!this.attackAllows(u,source.id))return false;
      const amount=patternImpulses[kind];
      if(!(amount>0))throw Error(`Missing HPX pattern impulse: ${kind}`);
      if(!this.worldBodies||!this.worldBodies.profile(u).invMass)return false;
      const a=this.aimWorld(source),b=this.aimWorld(u);
      // Keep the published push / lane axis. Radial shocks still fan out.
      const d=unitVector(axis??(inward?sub(a,b):sub(b,a)));
      if(this.sweepTerrain(a,b,0,face=>face.kind!=='water'))return false;
      return this.applyAttackImpulse(u,{x:d.x*amount,y:d.y*amount,z:d.z*amount},
        {owner:source.id,skill:source.honroLastCombatSkill,shot:this.b.shot,attackSide:this.allegiance(source)},
        existence??this.attackExistence(u,source.id,source.honroLastCombatSkill));
    }
    worldChargeEnd(u,from,to){
      if(!this.worldBodies||!from.xyz||!to.xyz||from.footZ===undefined)return;
      const kind=u.honroMonsterPattern,prop=this.worldBodies.profile(u),shape=this.actorShape(u);
      const dir=unitVector({x:to.xyz.x-from.xyz.x,y:to.xyz.y-from.xyz.y,z:0});
      const goal=flat(to.xyz.x-from.xyz.x,to.xyz.y-from.xyz.y),step=.4,knee=Math.min(.9,shape.radius+.25);
      let energy=rollSpeed[kind]**2,at={x:from.xyz.x,y:from.xyz.y,z:from.footZ},run=0;
      for(let i=0;i<60&&energy>0;i++){
        const q={x:at.x+dir.x*step,y:at.y+dir.y*step};
        const floor=world.movement?world.movement.surfaceAt(q.x,q.y,at.z+.5):collision.support(q.x,q.y,at.z+.5);
        // Past an edge the lane is over; short of its mark, it never starts.
        if(!floor||at.z-floor.z>.9)break;
        const next={...q,z:floor.z};
        if(this.sweepTerrain({...at,z:at.z+knee},{...next,z:next.z+knee},Math.min(.3,shape.radius*.7),face=>face.kind!=='water'))break;
        energy-=2*HPX_GRAVITY*(frictionAt(floor,prop.grip)[1]*step+Math.max(0,next.z-at.z));
        at=next;run+=step;
      }
      if(run<goal-shape.radius-.5)return;
      const mark={...at,z:at.z+(from.xyz.z-from.footZ)};
      return {...legacy(mark),footZ:at.z};
    }
    worldCharge(u,from,to){
      if(!this.worldBodies||!from.xyz||!to.xyz)return false;
      const kind=u.honroMonsterPattern,{mass}=this.worldBodies.profile(u);
      const dir=unitVector({x:to.xyz.x-from.xyz.x,y:to.xyz.y-from.xyz.y,z:0}),j=mass*rollSpeed[kind];
      u.tvHeading={x:dir.x,y:dir.y};
      return !!this.worldBodies.impulse(u,{x:dir.x*j,y:dir.y*j,z:0},
        {owner:u.id,skill:u.honroMonsterState?.charge?.skill,shot:this.b.shot,attackSide:this.allegiance(u)});
    }
    worldPatternSweep(u,w){
      const from=w.origin.xyz,to=w.impact.xyz;
      if(!this.worldBodies||!from||!to)return;
      const reach=w.radius/scale,inward=w.kind==='keeper',along=sub(to,from),length=flat(along.x,along.y,along.z)||1;
      for(const v of this.b.units){
        if(v===u||v.honroObjectiveTarget||v.eaterCapturedBy||v.honroMonsterState?.mergedInto||v.honroMonsterState?.attachedTo||
          !this.worldBodies.profile(v).invMass)continue;
        const at=this.aimWorld(v),d=sub(at,from);
        const t=inward?clamp((d.x*along.x+d.y*along.y+d.z*along.z)/(length*length),0,1+1/length):0;
        const off=flat(d.x-along.x*t,d.y-along.y*t,d.z-along.z*t);
        if(off>reach+v.r/scale||this.sweepTerrain(from,at,0,face=>face.kind!=='water'))continue;
        const existence=this.attackExistence(v,u.id,w.attack,{skill:w.attack}),c=existence?.coupling??1;
        const heading=unitVector(inward?{x:-d.x,y:-d.y,z:0}:{x:d.x||1e-3,y:d.y,z:0});
        let j=patternImpulses[w.kind]*(inward?1:1-.4*Math.min(1,off/reach));
        // Hands are full once a body reaches him: the pull never carries it past.
        if(inward)j*=this.bladePullArrival(v,u,j*c);
        this.applyAttackImpulse(v,{x:heading.x*j,y:heading.y*j,z:j*(inward?.05:.12)},
          {owner:u.id,skill:w.attack,shot:this.b.shot,attackSide:this.allegiance(u)},existence);
        if(inward)this.cordPullFx(u,v,w);
      }
      if(!inward)world.scenery?.burst(this,{skill:w.attack,owner:u.id,skillRank:1},{...from,z:w.origin.footZ+.5},reach);
    }
    /** The same ink cords as the drawing blade, run from the keeper's hands to what he has hold of. */
    cordPullFx(u,v,w){
      if(this.previewing)return;
      const at=this.aimWorld(v),owner=this.aimWorld(u),shape=this.attackShape(v);
      const gap=flat(owner.x-at.x,owner.y-at.y,owner.z-at.z);
      if(gap<.2)return;
      this.worldShapeEvent({skill:w.attack,owner:u.id,shot:this.b.shot,mode:'honroBlackCord',xyz:at},{kind:'bladeHook',at,
        axis:unitVector(sub(owner,at)),length:gap,radius:clamp(shape.radius*1.15,.36,.8),rank:1,target:v.id,owner:u.id,cord:true});
    }
    contactStroke(u,skill,shot){
      if(skill!=='H2PICK'||this.previewing||!world.scenery)return;
      const at=this.aimWorld(u),h=u.tvHeading??{x:u.facing===-1?-1:1,y:0},l=flat(h.x,h.y)||1,d={x:h.x/l,y:h.y/l};
      const reach=u.r/scale+.85,foot=this.actorWorld(u).z;
      const hit=this.sweepTerrain({...at,z:foot+.75},{x:at.x+d.x*reach,y:at.y+d.y*reach,z:foot+.35},.10,face=>face.kind!=='water');
      if(hit)world.scenery.contact(this,hit,{x:d.x*PICK_ROCK_IMPULSE,y:d.y*PICK_ROCK_IMPULSE,z:-PICK_ROCK_IMPULSE*.35},{skill,owner:u.id,shot});
    }
    /** First hanging cord screen a thrown thing meets on this step (metres). The one who hung it reaches through. */
    screenContact(from,to,radius,owner){
      let best=null;
      for(const u of this.b.units){
        const s=u.honroMonsterWindup?.screen;
        if(!s||u.id===owner||u.dead)continue;
        const a=(from.x-s.x)*s.nx+(from.y-s.y)*s.ny,b=(to.x-s.x)*s.nx+(to.y-s.y)*s.ny;
        const side=a>0?1:-1,near=Math.abs(a)-radius,far=b*side-radius;
        if(Math.abs(a)<=radius||far>0)continue;
        const t=near/(near-far),q=point(from,to,t);
        const across=-(q.x-s.x)*s.ny+(q.y-s.y)*s.nx;
        if(Math.abs(across)>s.half||q.z<s.z-.2||q.z>s.z+s.height||best&&t>=best.t)continue;
        const normal={x:s.nx*side,y:s.ny*side,z:0};
        best={t,...q,point:{x:q.x-normal.x*radius,y:q.y-normal.y*radius,z:q.z},normal,kind:'cord',id:'cord:'+u.id,
          surfaceId:'cord:'+u.id,material:'wood',landable:false,feature:'face',faceNormal:normal};
      }
      return best;
    }
    worldPatternStride(u,dir,distance){
      const from=this.walkOrigin(u),heading=typeof dir==='number'?{x:dir,y:0}:unitVector({...dir,z:0});
      const to={x:from.x+heading.x*distance,y:from.y+heading.y*distance};
      const path=space.walk(from,to,u.r,Infinity,this.walkOccupancy(u),true,this.walkClearance(u));
      const p=path.point,goal=toWorld(p.x,p.y,0,p.surfaceId,Number.isFinite(p.z)?p.z+.005:Infinity);
      return this.worldBodies.shiftTo(u,goal)?path.distance:0;
    }
    effectScale(){return scale;}
    canExpandMonster(u){
      if(!this.b.tvCteCampaign||u.honroMonsterScale?.base)return false;
      const pos=this.actorWorld(u);
      const shape=this.actorShape({...u,honroMonsterWindup:{expanded:true}},pos);
      if(this.worldBodies.sweepActor(shape,pos,{...pos,z:pos.z+.01}))return false;
      for(const v of this.b.units){
        if(v===u||v.dead||v.eaterCapturedBy)continue;
        const other=this.actorShape(v);
        if(Math.hypot(other.x-pos.x,other.y-pos.y)<shape.radius+other.radius&&
          other.high+other.radius>pos.z&&other.low-other.radius<shape.high+shape.radius)return false;
      }
      return true;
    }
    kindleMonsterFire(u,at){
      return !!at.xyz&&!!world.scenery?.fire.lantern(this,this.aimWorld(u),at.xyz);
    }
    effectFoot(u){return this.actorWorld(u).z;}
    worldEffectPoint(u){return this.aimWorld(u);}
    effectHeight(from,to){return from.xyz&&to.xyz?Math.abs(from.xyz.z-to.xyz.z)*scale:super.effectHeight(from,to);}
    worldEffectLine(a,b,lob=false){
      const blocked=(a,b)=>this.sweepTerrain(a,b,0,face=>face.kind!=='water');
      if(!blocked(a,b))return true;
      if(!lob)return false;
      const crest={...point(a,b,.5),z:Math.max(a.z,b.z)+Math.min(170/scale,flat(b.x-a.x,b.y-a.y)*.22)};
      return !blocked(a,crest)&&!blocked(crest,b);
    }
    worldStakeImpact(u,p,z,radius,damage,force=1){
      if(!this.worldBodies||!z.xyz)return false;
      const source={x:z.x,y:z.y,xyz:z.xyz,hpxBlast:{xyz:z.xyz,radius:radius/scale,force},hpxCorpse:u.dead};
      if(u.dead)this.resolvedHit(u,p.owner,p.skill,false,p,source);
      else this.hurt(u,damage,p.owner,false,p,source);
      return true;
    }
    get usesHybridAim(){
      const topview=globalThis.HonroTopview;
      return !!(topview?.world3d&&!topview.review);
    }
    aimElevation(u,s,cast){
      if(!this.usesHybridAim||!playerCaster(u)||!s)return null;
      const policy=primary(s),slash=!policy&&swordPitch.has(s.id);
      if(!policy&&!slash)return null;
      const bounds=elevationBounds[s.id]??[-30,Math.max(40,policy.altitude)];
      const [min,usualMax]=bounds;
      const weight=(cast===undefined?this.stance?.current(u):cast)?.id==='weight';
      const max=weight&&usualMax>0&&usualMax!==min?Math.max(min,usualMax*.9):usualMax;
      const defaultAngle=clamp(policy?.altitude??0,min,max);
      const saved=u.tvAimElevation;
      const angle=saved?.skill===s.id&&Number.isFinite(saved.angle)?clamp(saved.angle,min,max):defaultAngle;
      return {min,max,default:defaultAngle,angle};
    }
    /** 겨눈 각에서 실제로 떠나는 각. 달리는 기예는 지면을 따르고, 뛰는 돌진은 수평을 겨눠도 몸을 띄운다. */
    departurePitch(u,s,aim,angle){
      if(!playerCaster(u))return aim;
      if(groundRun.has(s.id))return 0;
      if(s.branch!=='rush')return aim;
      const {rise,gain,top}=C.leapRule,foot=this.actorWorld(u),ahead=1.8;
      // 오르막에서는 비탈만큼 더 높이 뛴다.
      const floor=support(foot.x+Math.cos(angle*rad)*ahead,foot.y-Math.sin(angle*rad)*ahead,foot.z+1.5,face=>face.landable);
      const slope=floor?Math.max(0,Math.atan2(floor.z-foot.z,ahead)/rad):0;
      return Math.min(top,rise+gain*aim+slope);
    }
    // A hovering creature looks at its victim: its launch pitch is solved per
    // shot inside these bounds. Ground enemies keep their authored altitude.
    enemyAimElevation(u,s,angle){
      if(!u||!s||!Number.isFinite(angle)||!C.flyingEnemy?.(u)||!primary(s))return undefined;
      return clamp(angle,enemyFlightPitch[0],enemyFlightPitch[1]);
    }
    setAimElevation(u,s,angle){
      const limits=this.aimElevation(u,s);
      const next=limits&&Number.isFinite(angle)?clamp(angle,limits.min,limits.max):limits?.default;
      if(!limits||next===limits.default){
        if(u)delete u.tvAimElevation;
        return;
      }
      u.tvAimElevation={skill:s.id,angle:next};
    }
    fire(skillId,angle,power,ai,elevation,stanceCast,presentedLaunch){
      const actor=this.active,limits=Number.isFinite(elevation)&&!ai?this.aimElevation(actor,C.SKILLS[skillId],ai?null:stanceCast):null;
      const prior=this.castElevation;
      const solved=ai&&Number.isFinite(elevation)?this.enemyAimElevation(actor,C.SKILLS[skillId],elevation):undefined;
      this.castElevation=limits?{actor,skillId,presentedLaunch,angle:clamp(elevation,limits.min,limits.max)}:
        solved!==undefined?{actor,skillId,angle:solved}:null;
      try{
        const fired=super.fire(skillId,angle,power,ai,stanceCast);
        if(fired&&!this.previewing&&C.PLAYER_SKILL_AUDIO?.[skillId]?.events.flight){
          const p=this.b.projectiles.find(p=>p.skill===skillId&&p.owner===actor.id&&p.shot===this.b.shot&&!p.child&&!p.autonomous&&!p.launchObstruction&&p.xyz);
          // Only this live release can start a loop. Nothing on the projectile
          // or in a saved battle can re-arm it after a pause, skip or reload.
          if(p&&this.flightSignal(p,'start'))this.soundingArrow=p;
        }
        // The sword cast resolves later from its melee action; carry the slash pitch there.
        if(fired&&limits&&swordPitch.has(skillId)){
          if(actor.meleeAction?.skill===skillId)actor.meleeAction.elevation=this.castElevation.angle;
        }
        return fired;
      }
      finally{this.castElevation=prior;}
    }
    sweepTerrain(a,b,radius=0,accept){
      const hit=this.sweepLand(a,b,radius,accept),wave=world.sea&&seaHit(world.sea,world.sea.level,a,b,radius);
      return wave&&wave.t<(hit?.t??Infinity)&&(!accept||accept(wave))?{...wave,point:{x:wave.x,y:wave.y,z:world.sea.level}}:hit;
    }
    sweepLand(a,b,radius,accept){
      if(!world.waterfall||!this.b.honroState.waterfallSight)return collision.sweep(a,b,radius,accept);
      return collision.sweep(a,b,radius,t=>t.id!=='waterfall-window'&&(!accept||accept(t)));
    }
    bodyPosition(u){
      if(this.worldBodies&&!u.eaterCapturedBy&&!u.honroMonsterState?.attachedTo&&!u.honroMonsterState?.mergedInto)
        return this.worldBodies.get(u).position;
    }
    actorWorld(u){
      const at=this.bodyPosition(u);
      if(at)return worldPoint(at);
      const mover=u.airborne&&this.b.projectiles.find(p=>p.owner===u.id&&p.body&&p.xyz);
      if(mover)return worldPoint(mover.xyz);
      return this.authoredActorWorld(u);
    }
    authoredActorWorld(u){
      if(u.id==='cliff-cleat'&&world.waterfall)return {...world.waterfall.target};
      const at=center(u),q=world.cte?this.cteActorPosition(u):toWorld(at.x,at.y);
      if(!u.groundedByPull){
        if(air(u))q.z=world.cte&&Number.isFinite(u.tvCteAirZ)?u.tvCteAirZ:q.z+(u.summonKind==='lantern'?1.32:1.15);
        if((u.summonFloating||bodiless.has(u.summonKind))&&u.summonXYZ)q.z=u.summonXYZ.z;
      }
      if(this.b.tvCteEditorTest)q.z+=u.tvCteZOffset??0;
      return q;
    }
    walkClearance(u){
      if(!world.cte)return;
      // Clearance is a rotation-invariant envelope. Compute it in the
      // model frame, avoiding different guide keys from sin/cos roundoff.
      const shape=this.actorShape(u,{x:0,y:0,z:0},false,true);
      return {
        ignoreSlope:!!this.worldBodies,
        bodyHeight:Math.max(shape.high+shape.radius,...(shape.parts??[]).map(part=>part.high+part.radius)),
        bodyRadius:Math.max(shape.radius,...(shape.parts??[]).map(part=>flat(part.x,part.y)+part.radius)),
      };
    }
    actorShape(u,q=this.actorWorld(u),attackBaseline=false,modelFrame=false,identity=actorIdentity(u,this.b.honroStage)){
      const authoredGate=this.b.tvCteEditorTest&&u.tvCteActorModel==='refuge_gate';
      if(authoredGate||(this.b.tvMap3||this.b.tvCteCampaign)&&this.b.honroStage===4&&u.id==='objective'){
        const scale=authoredGate?u.tvCteActorScale:1,heading=authoredGate?u.tvCteActorRotation:0;
        const g=refugeGateGeometry;
        const pier={x:q.x,y:q.y,low:q.z+g.pierBottom*scale,high:q.z+g.pierTop*scale,radius:g.pierRadius*scale,footZ:q.z};
        const along=offset=>({x:q.x+offset*scale*Math.cos(heading),y:q.y-offset*scale*Math.sin(heading)});
        const parts=g.pierOffsets.map(offset=>({...pier,...along(offset)}));
        for(const offset of g.beamOffsets){
          parts.push({...pier,...along(offset),low:q.z+g.beamHeight*scale,high:q.z+g.beamHeight*scale,radius:g.beamRadius*scale});
        }
        return {...pier,parts};
      }
      if(u.id==='cliff-cleat'&&world.waterfall){
        const g=bindingsGeometry;
        return {x:q.x,y:q.y,footZ:q.z,low:q.z+g.bottom,high:q.z+g.top,radius:g.radius};
      }
      const modelFactor=attackBaseline?actorBaseScale(u):actorVisualScale(u,this.b.honroStage,identity);
      const [base,top,width,half,head]=identity.geometry.envelope;
      const radius=width*modelFactor;
      const low=q.z+Math.min((base+width)*modelFactor,(base+top)*modelFactor*.5);
      const high=q.z+Math.max((top-width)*modelFactor,(base+top)*modelFactor*.5);
      const body={x:q.x,y:q.y,low,high,radius,footZ:q.z};
      if(u.dead&&this.worldBodies){
        const time=this.b.hpxClock?.time;
        const sampled=downedActorShape(u,q,this.b.honroStage,modelFactor,time);
        if(sampled)return sampled;
        const yaw=corpseHeading(u,time),length=flat(yaw.x,yaw.y)||1;
        const g=downedGeometry;
        const size=clamp(width*g.radiusFactor,g.minRadius,g.maxRadius)*modelFactor;
        const span=Math.max((base+top)*g.lengthFactor,half??0)*modelFactor;
        const downed={...body,low:q.z+size,high:q.z+size,radius:size};
        const parts=g.offsets.map(offset=>({...downed,x:q.x-yaw.x/length*offset*span,y:q.y-yaw.y/length*offset*span}));
        return {...downed,parts};
      }
      if(!half)return body;
      const heading=modelFrame?{x:1,y:0}:u.tvHeading??{x:u.facing===1?1:-1,y:0};
      const length=flat(heading.x,heading.y)||1,dx=heading.x/length*modelFactor,dy=heading.y/length*modelFactor;
      const parts=[-half,half].map(n=>({...body,x:q.x+dx*n,y:q.y+dy*n}));
      if(head){
        const [shift,height,r]=head,z=q.z+height*modelFactor;
        parts.push({x:q.x+dx*shift,y:q.y+dy*shift,low:z,high:z,radius:r*modelFactor});
      }
      return {...body,parts};
    }
    cachedActorShape(u){
      const cache=this.actorShapes??=new WeakMap();
      const mover=u.airborne&&this.b.projectiles.find(p=>p.owner===u.id&&p.body&&p.xyz)?.xyz;
      // Reuse a shape only while its actual inputs match. HPX may move
      // between two contacts without changing the projected screen point.
      const {honroStage:stage,sceneVersion}=this.b;
      const identity=actorIdentity(u,stage),size=actorVisualScale(u,stage,identity);
      const at=mover||this.bodyPosition(u)||this.authoredActorWorld(u);
      const heading=u.dead?corpseHeading(u,this.b.hpxClock?.time):u.tvHeading;
      const dx=heading?.x??(u.facing===1?1:-1),dy=heading?.y??0;
      // An impulse can clear hpx.ground part way through a volley. As in
      // the shared hit contract, the contact envelope lasts until the body
      // moves or its authored flight state changes.
      const {airborne,groundedByPull,summonFloating}=u;
      const saved=cache.get(u);
      const original=!saved&&this.previewShapeActors?.get(u.id);
      const prev=saved||original&&this.previewShapeSource.actorShapes?.get(original);
      if(prev&&prev.x===at.x&&prev.y===at.y&&prev.z===at.z&&prev.identity===identity&&
        prev.size===size&&prev.dx===dx&&prev.dy===dy&&prev.airborne===airborne&&
        prev.groundedByPull===groundedByPull&&prev.summonFloating===summonFloating&&
        prev.dead===u.dead&&prev.h===u.h&&prev.r===u.r&&prev.side===u.side&&prev.summoned===u.summoned&&
        prev.objective===u.honroObjectiveTarget&&prev.rotation===u.tvCteActorRotation&&
        prev.scale===u.tvCteActorScale&&prev.sceneVersion===sceneVersion&&prev.stage===stage){
        if(!saved)cache.set(u,{...prev});
        return prev.shape;
      }
      const shape=this.actorShape(u,at,false,false,identity);
      cache.set(u,{shape,x:at.x,y:at.y,z:at.z,identity,size,dx,dy,airborne,groundedByPull,summonFloating,
        dead:u.dead,h:u.h,r:u.r,side:u.side,summoned:u.summoned,objective:u.honroObjectiveTarget,
        rotation:u.tvCteActorRotation,scale:u.tvCteActorScale,sceneVersion,stage});
      return shape;
    }
    sharePreviewShapes(source){
      this.previewShapeSource=source;
      this.previewShapeActors=new Map(source.b.units.map(u=>[u.id,u]));
    }
    actorCollisionGeometry(u,policy,body=this.cachedActorShape(u)){
      const source=this.actorShapes?.get(u);
      const saved=source?.shape===body?source:null;
      const bounds=saved?(saved.bounds??=capsuleBounds(body)):capsuleBounds(body);
      if(!policy||u.summoned||u.honroObjectiveTarget||u.side!==1&&(saved?.identity??actorIdentity(u,this.b.honroStage)).hero)
        return saved?(saved.basic??={bounds,body}):{bounds,body};
      if(saved?.projectile)return saved.projectile;
      const extended=this.attackShape(u,body,true);
      const geometry={body,extended,bounds:extendBounds(capsuleBounds(extended),bounds)};
      if(saved)saved.projectile=geometry;
      return geometry;
    }
    aimWorld(u,q=this.cachedActorShape(u)){
      if((this.b.tvMap3||this.b.tvCteCampaign)&&this.b.honroStage===4&&u.id==='objective'){
        // The refuge gate is an open passage between two piers. An attacker
        // (gateAimFrom, set while it plans) aims at the pier nearest to it.
        const from=this.gateAimFrom,piers=q.parts.filter(p=>p.radius>=.35);
        const pier=from&&piers.length?piers.reduce((a,c)=>Math.hypot(c.x-from.x,c.y-from.y)<Math.hypot(a.x-from.x,a.y-from.y)?c:a):q.parts[0];
        return {x:pier.x,y:pier.y,z:q.low+(q.high-q.low)*effectCenterHeight};
      }
      return {x:q.x,y:q.y,z:q.low+(q.high-q.low)*effectCenterHeight};
    }
    damageAim(u){
      return legacy(this.aimWorld(u));
    }
    // The guide and the shot sit the shaft at the full-draw nock whatever
    // the power, so the predicted path does not creep up the bow while
    // charging (2026-12-19). Only the displayed arrow passes nockDraw to
    // follow the real draw.
    seoloLaunchState(u,s,angle,power,altitudeOffset=0,{elevation,policy,sweep=true,nockDraw=1}={}){
      if(!u||s?.cls!=='archer'||s.passive||u.summoned||actorKind(u)!=='seolo')return null;
      policy??=this.worldLaunchModel(u,s).policy;
      if(!policy)return null;
      const limits=this.aimElevation(u,s);
      const aim=limits&&Number.isFinite(elevation)?clamp(elevation,limits.min,limits.max):limits?.angle??policy.altitude;
      const pitch=aim+altitudeOffset,draw=clamp(power??u.lastPower??0,0,1);
      const {side,up,forward,length}=seoloLaunchPose({pitch,draw:nockDraw,form:seoloArrowForm(s)});
      const heading=-angle*rad,x=Math.cos(heading),y=Math.sin(heading),r=pitch*rad;
      const axis={x:x*Math.cos(r),y:y*Math.cos(r),z:Math.sin(r)};
      const foot=this.actorWorld(u),size=this.b.tvCteEditorTest?(u.tvCteActorScale??1):1;
      const nock={x:foot.x+size*(forward*x+side*y),y:foot.y+size*(forward*y-side*x),z:foot.z+size*up};
      const xyz=add(nock,axis,length),radius=policy.radius??.038;
      // First clear the arm/weapon line from the actor, then sweep the shaft itself.
      // Keep the authored tip as the launch coordinate even when cover catches it.
      const obstruction=sweep&&(policy.stopper===1||policy.stopper===2)
        ?this.sweepTerrain({...foot,z:nock.z},nock,radius)??this.sweepTerrain(nock,xyz,radius):null;
      return {xyz,axis,nock,length,radius,draw,pitch,angle,obstruction:obstruction?{...obstruction,landable:!!obstruction.landable}:null};
    }
    hwigyeomWaveRelease(u,shot){
      if(!isHwigyeomWave(shot.skill)||actorKind(u)!=='hwigyeom'||!shot.xyz)return null;
      const marker=actorGeometry(u,this.b.honroStage).sockets?.markers?.Wave;
      const {vx,vy,vz}=shot.xyz,speed=Math.hypot(vx,vy,vz),flatSpeed=Math.hypot(vx,vy);
      if(!speed||!flatSpeed)return null;
      const axis={x:vx/speed,y:vy/speed,z:vz/speed};
      const origin=worldPoint(shot.launchXYZ??shot.xyz);
      if(!marker?.heel)return {origin,axis};
      const foot=this.actorWorld(u),size=actorVisualScale(u,this.b.honroStage),x=vx/flatSpeed,y=vy/flatSpeed;
      const at=([side,up,forward])=>({x:foot.x+size*(forward*x+side*y),
        y:foot.y+size*(forward*y-side*x),z:foot.z+size*up});
      const heel=at(marker.heel),edge=at(marker.edge),tip=at(marker.tip);
      // The short release glint joins the authored blade to the actual
      // projectile origin. It is clipped by cover and never enters hit tests.
      if(!this.previewing&&[heel,edge,tip].every(point=>!this.sweepTerrain(origin,point,.012))){
        this.emit('fx',{name:'worldSkillShape',...legacy(origin),
          text:JSON.stringify({kind:'bladeRelease',at:origin,heel,edge,tip,axis}),
          visual:{skill:shot.skill,rank:shot.skillRank}});
      }
      return {origin,axis};
    }
    projectileLaunchState(p){return this.projectileLaunchStates?.get(p);}
    // Where the first-person lens sights from: the hand or tool the selected
    // art leaves, and the aimed axis. Presentation only; no sweep, no cost.
    firstPersonSight(u,s){
      if(!u||!s)return null;
      const actor=actorIdentity(u,this.b.honroStage);
      const hold=firstPersonHold(actorKind(u),actor.geometry,s.id);
      if(!hold)return null;
      const a=this.actorWorld(u),size=actorVisualScale(u,this.b.honroStage);
      const dir={x:Math.cos(u.angle*rad),y:-Math.sin(u.angle*rad)};
      const [side,up,forward]=hold.origin??[0,1.2,.4];
      const origin={x:a.x+size*(dir.x*forward+dir.y*side),y:a.y+size*(dir.y*forward-dir.x*side),z:a.z+size*up};
      const limits=this.aimElevation(u,s),r=(limits?.angle??0)*rad;
      return {origin,size,family:hold.family,fixed:!hold.hand,
        axis:{x:dir.x*Math.cos(r),y:dir.y*Math.cos(r),z:Math.sin(r)}};
    }
    projectileOrigin(u,s,angle,power,elevation,shown=this.castElevation?.presentedLaunch){
      if(!primary(s))return super.projectileOrigin(u,s,angle);
      const cast=this.castElevation;
      const launch=this.seoloLaunchState(u,s,angle,power,0,{elevation:elevation??(cast?.actor===u&&cast.skillId===s.id?cast.angle:undefined)});
      if(launch)return {...legacy(launch.xyz),launchState:launch};
      const policy=u.side===0&&s.id==='M11'?ricochetFlight:primary(s),body=s.branch==='rush',a=this.actorWorld(u);
      if(body)return legacy({...a,z:a.z+feetOffset});
      const footZ=a.z;
      // 지주참의 칼날은 손이 아니라 딛은 땅을 타고 나간다. 예고도 같은 높이에서 시작한다.
      if(s.mode==='bladeGround'){const length=Math.min(.32,(u.r+4)/scale);
        return legacy({x:a.x+Math.cos(angle*rad)*length,y:a.y-Math.sin(angle*rad)*length,z:(this.supportUnder(u)?.z??footZ)+C.groundBladeRule.height*.5});}
      a.z=this.aimWorld(u).z;
      // Only the current preview or submitted cast owns a displayed origin.
      // Rush and melee contacts retain their body and action markers.
      if(shown&&shown.unit===u.id&&shown.skill===s.id&&u.side===0&&!u.summoned&&!u.enthrall&&
        Math.hypot(shown.foot.x-a.x,shown.foot.y-a.y,shown.foot.z-footZ)<.02){
        const b=shown.xyz,h=policy.stopper===1||policy.stopper===2?this.sweepTerrain(a,b,policy.radius??.038):null;
        return legacy(h?point(a,b,Math.max(0,h.t-.004)):{...b});
      }
      const length=Math.min(.32,(u.r+4)/scale),dir={x:Math.cos(angle*rad),y:-Math.sin(angle*rad)};
      const actor=actorIdentity(u,this.b.honroStage);
      const origin=casterMarker(actor.model,actor.geometry,s.id)?.origin;
      const size=origin?actorVisualScale(u,this.b.honroStage):1;
      const [side,up,forward]=origin??[0,0,length];
      const hero=u.side===0&&!u.summoned&&!u.enthrall;
      const raw=origin?footZ+size*up:a.z,band=actorVisualScale(u,this.b.honroStage);
      const b={x:a.x+size*(dir.x*forward+dir.y*side),y:a.y+size*(dir.y*forward-dir.x*side),
        z:hero?clamp(raw,footZ+band*launchBand.min,footZ+band*launchBand.max):raw};
      const h=policy.stopper===1||policy.stopper===2?this.sweepTerrain(a,b,policy.radius??.038):null;
      return legacy(h?point(a,b,Math.max(0,h.t-.004)):b);
    }
    arrowLaunches(s,rank,angle,followup=false){
      const {scatter,followup:repeat}=C.SPATIAL_ARROW_SPREAD;
      const signed=()=>2*this.random()-1;
      const yaw=followup?angle+signed()*repeat.yaw:angle;
      const altitudeOffset=followup?signed()*repeat.pitch:0;
      const center={angle:yaw,altitudeOffset};
      // A player guide replays only the representative center arrow
      // (2026-12-17): simulating every scattered arrow stalled the aim.
      if(s.id!=='A04'||this.previewing&&(!this.verifyingEnemyShot||this.representativeVolley))return [center];
      const {count}=C.multishotProfile(s,rank);
      return Array.from({length:count},(_,index)=>{
        if(index===Math.floor(count/2))return center;
        const range=Math.sqrt(this.random()),direction=2*Math.PI*this.random();
        // Draw also varies a little (triangular, at most ±8%).
        const powerScale=1+.08*(this.random()+this.random()-1);
        return {angle:yaw+scatter.yaw*range*Math.cos(direction),
          altitudeOffset:altitudeOffset+scatter.pitch*range*Math.sin(direction),powerScale};
      });
    }
    worldLaunchModel(u,s,cast){
      const player=u.side===0&&!u.summoned&&!u.enthrall;
      const policy=primary(s);
      const mobility=player&&s.branch==='rush'?C.passiveRank(u,'SP03'):0;
      const range=cast?.range??1;
      const timed=policy?.trigger!==undefined;
      const blade=player&&s.branch==='blade'?(1+C.passiveTuning(C.passiveRank(u,'SP01')).bladeGeometry):1;
      // 던진 진목은 v²에 비례해 멀리 간다. 경지는 거리를 늘리므로 속력에는 제곱근만 싣는다.
      const stake=player&&s.branch==='stake'?Math.sqrt(C.stakeRangeGrowth(s.id,u.ranks[s.id])):1;
      const factor=(1+.015*mobility)*blade*stake*(timed?range:Math.sqrt(range));
      // 파진연격은 가득 모아 기본 각도로 뛰면 경지가 정한 거리에 내린다.
      const top=player&&s.id==='S13'?Math.sqrt(C.crossfallRule(u.ranks.S13).distance*policy.gravity/Math.sin(2*(C.leapRule.rise+C.leapRule.gain*policy.altitude)*rad)):policy?.speedMax??0;
      return {policy,mobility,speedMin:(policy?.speedMin??0)*factor,speedMax:top*factor};
    }
    worldForces(p,policy,reduced=1){
      const env=C.environmentAt(this.b.physics??C.makePhysics(),p.x,p.y);
      const forces=this.forceSample(p,env,0);
      const drag=(policy?.drag??p.drag??.04)*env.dragScale;
      const stillStraight=p.turnStraight>0||windless.has(p.mode);
      const acceleration={x:stillStraight?0:(forces.x+drag*env.flow.x)/scale,
        y:stillStraight?0:(forces.y+drag*env.flow.y)/scale,z:-(policy?.gravity??9.81)*reduced};
      // 협참의 두 날은 벌어진 만큼 되돌아와 정한 거리에서 만난다.
      if(p.scissor){acceleration.x+=p.scissor.x;acceleration.y+=p.scissor.y;}
      // Falling water takes down what is shot through it, water that runs level
      // carries it along. People wade through.
      if(veils.length&&p.xyz&&!p.body)for(const veil of veils){
        if(this.b.honroJourney?.flags?.[veil.until])continue;
        if(inVeil(veil,p.xyz)){acceleration.z-=veil.pull;if(veil.drift){acceleration.x+=veil.drift[0];acceleration.y+=veil.drift[1];}}
      }
      // An empty bell draws in what flies past it.
      if(bends.length&&p.xyz&&!p.body)for(const bend of bends){
        const at=p.xyz,dx=bend.at[0]-at.x,dy=bend.at[1]-at.y,far=flat(dx,dy);
        if(far>=bend.r||far<.01||at.z<bend.z[0]||at.z>bend.z[1])continue;
        const pull=bend.pull*(1-far/bend.r)/far;acceleration.x+=dx*pull;acceleration.y+=dy*pull;
      }
      // Match the historic constant wind acceleration to an air velocity
      // once. Only *additional* relative drag uses this reference wind.
      const wind=p.air&&!stillStraight?{x:(env.flow.x+(drag?this.b.wind*p.wind*5.2/drag:0))/scale,y:env.flow.y/scale,z:0}:undefined;
      return {acceleration,drag,wind};
    }
    initializeFlight(p,u,s,angle,power,altitudeOffset=0){
      delete p.launchObstruction;
      if(s.air)p.air={...s.air,...(s.air.spin?{spin:s.air.spin*(u.airSpin??1)}:null)};
      const player=u.side===0&&!u.summoned&&!u.enthrall;
      if(s.id==='A04')p.hpxVolleyCount=C.multishotProfile(s,p.skillRank??1).count;
      if(player&&['M03','M05','M14','M15'].includes(s.id))p.worldWave={heading:-angle*rad};
      if(player&&s.id==='O16')p.worldConverge=true;
      if(s.cls==='occultist'&&this.b.honroVfxProfile&&!p.visualEnvironment)p.visualEnvironment=this.b.honroVfxProfile;
      if(player&&s.id==='S06')p.worldSword=true;
      if(player&&s.id==='S12')p.worldOrbit={};
      if(player&&s.id==='A15')p.worldArrow='split';
      if(player&&s.id==='A03')p.worldArrow='chain';
      if(player&&['A08','M02','M04','M06'].includes(s.id))p.worldFragment={};
      if(player&&s.branch==='wave'&&p.visualPassiveRank===undefined)p.visualPassiveRank=C.passiveRank(u,'MP03');
      const {policy,speedMin,speedMax,mobility}=this.worldLaunchModel(u,s,p.castSpec);
      if(!policy){
        if(s.mode==='waveRing'){
          const at=this.actorWorld(u);
          p.xyz={...at,version:1,id:p.id,mode:p.mode,life:0,vx:0,vy:0,vz:0};
          p.planar={mode:p.mode,seconds:1e6,goal:toLegacy(at),lob:false,stop:4,hit:'none'};
        }
        return;
      }
      if(mobility>0)p.visualPassiveRank=mobility;
      const speed=speedMin+(speedMax-speedMin)*clamp(power,0,1);
      const cast=this.castElevation;
      const elevation=p.followup?p.launchElevation:cast?.actor===u&&cast.skillId===s.id?cast.angle:undefined;
      const limits=this.aimElevation(u,s,p.stanceCast??null);
      const bounds=limits?[limits.min,limits.max]:null;
      const solvedPitch=bounds?undefined:this.enemyAimElevation(u,s,elevation);
      const launchAngle=this.departurePitch(u,s,bounds?clamp(Number.isFinite(elevation)?elevation:policy.altitude,...bounds):solvedPitch??policy.altitude,angle);
      const launch=this.seoloLaunchState(u,s,angle,power,altitudeOffset,{elevation:launchAngle,policy});
      const origin=launch?.xyz??this.projectileOrigin(u,s,angle,power,launchAngle).xyz;
      if(launch){
        (this.projectileLaunchStates??=new WeakMap()).set(p,launch);
        if(launch.obstruction)p.launchObstruction=launch.obstruction;
      }
      // The scheduled volley clones its template after this cast returns.
      // Preserve the center separately from that release's random deviation.
      if(bounds||solvedPitch!==undefined)p.launchElevation=launchAngle;
      const heading=-angle*rad,pitch=(launchAngle+altitudeOffset)*rad;
      if(s.cls==='archer'||s.id==='S04')p.worldApex=origin.z;
      if(s.cls==='archer'||s.branch==='rush'){
        const floor=this.supportUnder(u);
        if(floor)p.launchSupport={z:floor.z,level:floor.level};
      }
      if(policy===ricochetFlight){
        p.worldSkill={kind:'ricochet',version:3,reflectionCount:policy.reflections??legacyRicochet.reflectionCount,
          travelled:0,elapsed:0,reflections:[],vertices:[worldPoint(origin)],samples:[worldPoint(origin)]};
      }
      if(policy===tetraArc)p.worldSkill={kind:'tetra',heading,splitAt:Math.max(0,speed*Math.sin(pitch)/policy.gravity)+policy.splitDelay};
      const velocity=launch?{vx:speed*launch.axis.x,vy:speed*launch.axis.y,vz:speed*launch.axis.z}:
        {vx:speed*Math.cos(pitch)*Math.cos(heading),vy:speed*Math.cos(pitch)*Math.sin(heading),
          vz:speed*Math.sin(pitch)*(1+.02*mobility)};
      this.setWorldFlight(p,policy,origin,velocity,0,power);
      p.launchX=p.x;p.launchY=p.y;p.launchXYZ=worldPoint(origin);p.trail=[this.flightPoint(p)];
    }
    policyFor(p){
      if(p.skill==='O01'&&p.equipment?.returning)return {...primary(C.SKILLS.O01),stopper:1,gravity:0,drag:0,hit:'contact',
        trigger:undefined,triggerMin:undefined};
      if(p.worldSkill?.kind==='ricochet')return ricochetFlight;
      if(p.worldSkill?.kind==='tetra')return tetraArc;
      const skill=C.SKILLS[p.skill],root=primary(skill);
      if(!root)return null;
      if(!descendants.has(skill))descendants.set(skill,new Map());
      const modes=descendants.get(skill);
      if(!modes.has(p.mode))modes.set(p.mode,C.spatialChildPolicy(root,p.mode));
      const policy=modes.get(p.mode);
      return p.skill==='M01'&&p.castSpec?.area>1?{...policy,radius:policy.radius*p.castSpec.area}:policy;
    }
    setWorldFlight(p,policy,q,v,life,power){
      const distance=policy.triggerDistance;
      const distanceLimit=distance===undefined?undefined:(policy.triggerDistanceMin??distance)+
        (distance-(policy.triggerDistanceMin??distance))*clamp(power,0,1);
      p.xyz={...worldPoint(q),...v,id:p.id,mode:p.mode,version:1,life,
        ...(distanceLimit===undefined?null:{travelled:0,distanceLimit:distanceLimit*(p.castSpec?.range??1)})};
      Object.assign(p,toLegacy(q));p.vx=v.vx*scale;p.vy=v.vy*scale;p.prevVy=p.vy;
      // Existing effects use these metadata flags to select their topview reaction.
      // Only an explicit Type B trigger supplies a timed arrival.
      const seconds=policy.trigger!==undefined?(policy.triggerMin??policy.trigger)+(policy.trigger-(policy.triggerMin??policy.trigger))*clamp(power,0,1):untimedFlight;
      const endpoint={x:q.x+v.vx*Math.min(seconds,1.4),y:q.y+v.vy*Math.min(seconds,1.4),z:q.z};
      p.planar={mode:p.mode,seconds,goal:toLegacy(endpoint),lob:policy.altitude>=20,
        stop:policy.stopper,hit:policy.hit,response:policy.reaction,terminal:policy.terminal};
      p.flightAge=0;
      delete p.flightRange;
      delete p.fuseAt;
    }
    ensureWorldFlight(p){
      const prev=p.xyz;
      if(prev?.version===1&&prev.id===p.id&&prev.mode===p.mode){
        if(p.planar&&p.planar.mode===p.mode&&p.mode.startsWith('gourd')&&C.SKILLS[p.skill]?.branch==='gourd'){
          const policy=this.policyFor(p);
          p.planar.stop=policy.stopper;p.planar.hit=policy.hit;
        }
        // Resume older 팔괘파 shots without their former time trigger.
        if(p.mode==='waveBagua'&&p.planar?.seconds<untimedFlight)p.planar.seconds=untimedFlight;
        return;
      }
      const policy=this.policyFor(p);
      if(p.skill==='O01'&&p.equipment?.returning&&p.launchXYZ&&prev){
        const d=unitVector(sub(p.launchXYZ,prev)),at=add(prev,d,.075),speed=850/scale;
        this.setWorldFlight(p,policy,at,{vx:d.x*speed,vy:d.y*speed,vz:d.z*speed},p.age,0);
        p.trail=[this.flightPoint(p)];
        return;
      }
      if(p.mode==='summonBolt'&&this.unit(p.owner)?.summonXYZ&&this.unit(p.targetId)){
        const owner=this.unit(p.owner),q=this.aimWorld(owner),dir=unitVector(sub(this.aimWorld(this.unit(p.targetId)),q));
        this.setWorldFlight(p,policy,q,{vx:dir.x*11.1,vy:dir.y*11.1,vz:dir.z*11.1},p.age,0);
        p.trail=[this.flightPoint(p)];
        return;
      }
      if(p.worldConverge&&p.mode==='convergeSpirit'&&p.curve?.start.xyz){
        this.setWorldFlight(p,policy,p.curve.start.xyz,{vx:0,vy:0,vz:0},p.age,0);
        return;
      }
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
      const vz=p.mode==='skyWait'?0:
        !same&&prev?prev.vz:Math.sin(pitch)*nominal-(policy.gravity??9.81)*Math.min(p.age,2);
      this.setWorldFlight(p,policy,q,{vx:Math.cos(heading)*speed,vy:Math.sin(heading)*speed,vz},prev?.life??p.age,power);
      if(!prev&&p.age>0){
        if(policy.type==='B')p.flightAge=Math.min(p.age,p.planar.seconds);
      }
    }
    flightSignal(p,state){
      const {x,y,z,vx,vy,vz}=p.xyz;
      this.nextAirUpdate=p.xyz.life+.1;
      return this.skillSound('flight',p.owner,p.skill,p.shot,String(p.id),false,undefined,
        {state,speed:Math.hypot(vx,vy,vz),point:{x,y,z}});
    }
    stepProjectile(p,dt,paced=false,depth=0){
      if(this.holdEcho(p,dt))return;
      if(p===this.soundingArrow&&!this.previewing){
        if(['skyWait','ringWait','ironEmitter','microEmitter'].includes(p.mode)||p.worldSkill?.children){
          this.flightSignal(p,'stop');this.soundingArrow=null;
        }else if(p.xyz.life>=this.nextAirUpdate)this.flightSignal(p,'update');
      }
      if(p.worldPulse)return this.audioScope(p.owner,p.skill,p.shot,()=>this.stepWorldPulse(p,dt));
      this.ensureWorldFlight(p);
      const observer=this.onWorldFlight;
      if(!observer||this.previewing)return this.stepWorldProjectile(p,dt,paced,depth);
      const at=p.xyz,t=at?.life??p.age;
      const nested=this.visualStep;
      this.visualStep={p,t,dt};
      const root=()=>!p.worldOrbit&&!p.worldSkill?.children;
      if(root()&&!p.launchObstruction)observer(p,at,t);
      try{return this.stepWorldProjectile(p,dt,paced,depth);}
      finally{
        if(root())observer(p,p.xyz,p.xyz?.life??p.age);
        this.visualStep=nested;
      }
    }
    stepWorldProjectile(p,dt,paced,depth){
      if(p.mode==='summonEcho')return this.occultImpact(p);
      if(p.mode==='traceStep')return this.audioScope(p.owner,p.skill,p.shot,()=>this.stepTrace(p,dt));
      if(this.worldBodies&&p.mode==='grappletravel'&&p.xyz)return this.stepWorldGrapple(p,dt);
      if(p.worldSkill)return this.audioScope(p.owner,p.skill,p.shot,()=>this.stepWorldSkill(p,dt));
      if(p.worldOrbit&&p.orbit)return this.audioScope(p.owner,p.skill,p.shot,()=>this.stepWorldOrbit(p,dt));
      if(p.worldWave&&p.mode==='waveRing')return this.resolveWorldSkill(p,this.worldWaveShape(p));
      if(p.worldWave&&p.mode==='skyWait'){
        p.age+=dt;
        if(p.age>=.35)return this.resolveSkyColumn(p,this.worldWaveShape(p));
        return;
      }
      if(p.mode==='ringWait'){
        p.age+=dt;
        if(p.age>=C.ringRule().seconds)this.audioScope(p.owner,p.skill,p.shot,()=>this.closeRing(p));
        return;
      }
      // Preserve the enemy cast’s 2× flight speed at the selected world step.
      if(!paced&&p.mode.startsWith('honro')){
        for(let i=0;i<2&&this.b.projectiles.includes(p);i++)this.stepProjectile(p,dt,true);
        return;
      }
      // A covered draw takes its first collision at release. Begin the step on
      // the accessible face so fields, traces and child effects see no segment
      // behind the obstacle. The locked launchXYZ still denotes the held tip.
      if(p.launchObstruction){
        this.commitFlight(p,legacy(p.launchObstruction));
        p.trail=[this.flightPoint(p)];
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
      const old=this.flightActor,oldStart=this.flightStart,oldReceipt=this.stepContact,oldPeak=this.nextWorldApex;
      this.flightActor=p;this.flightStart=p.xyz;this.stepContact=null;this.nextWorldApex=undefined;
      const age=p.age,flightAge=p.flightAge;
      let result,receipt;
      try{result=super.stepProjectile(p,dt,paced);receipt=this.stepContact;}
      finally{this.flightActor=old;this.flightStart=oldStart;this.stepContact=oldReceipt;this.nextWorldApex=oldPeak;}
      if(p.mode==='gourdThunder'&&state&&this.b.projectiles.includes(p)){
        p.dischargeTravel=(p.dischargeTravel??0)+flat(p.xyz.x-state.x,p.xyz.y-state.y,p.xyz.z-state.z);
        this.dischargeGourd(p);
      }
      if(p.mode==='galeArrow'&&state&&p.xyz)this.audioScope(p.owner,p.skill,p.shot,()=>this.sweepGale(p,state,p.xyz));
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
    /** HPX가 실제로 전달한 충격량. 경신부는 이 기록만 읽는다. */
    onTransferredImpulse(u,row,j){C.lightnessImpulse(this,u,row,j);}
    actorPoint(u){return worldPoint(this.aimWorld(u));}
    actorGap(a,b){
      const p=this.actorShape(a),q=this.actorShape(b);let gap=Infinity;
      for(const m of p.parts??[p])for(const n of q.parts??[q])
        gap=Math.min(gap,flat(m.x-n.x,m.y-n.y,Math.max(0,m.low-n.high,n.low-m.high))-m.radius-n.radius);
      return Math.max(0,gap);
    }
    standing(u){return !u.airborne&&!!this.worldBodies?.get(u).ground;}
    /** 역천령 · 몸 전체가 천장에 닿기 전까지 끌어올린다. 무게와 지지력은 HPX의 비행 구동기가 진다. */
    raiseActor(u,height){
      const bodies=this.worldBodies;
      if(!bodies?.profile(u).invMass)return false;
      const body=bodies.get(u),from=body.position,home=air(u)&&!u.groundedByPull?{...(body.target??from)}:undefined;
      bodies.flyTo(u,{...from,z:from.z+height});
      if(!(body.target?.z-from.z>.12)){if(home)body.target=home;else delete body.target;return false;}
      body.hoistHome=home;body.ground=null;delete u.groundedByPull;
      return true;
    }
    lowerActor(u,cause){
      const body=this.worldBodies?.get(u);if(!body)return;
      const home=body.hoistHome;delete body.hoistHome;delete body.requestedTarget;
      body.quiet=0;body.passive=false;
      if(home){body.target=home;return;}
      delete body.target;body.cause=cause;
    }
    /** 추혼 · 시야가 열린 적 하나를 고른 뒤 바꾸지 않는다. 놓치면 마지막 속도로 날아간다. */
    seekLock(p,at,v){
      if(p.seekLost)return;
      const u=this.unit(p.owner),child=p.mode==='seekChild';
      let target=this.unit(p.targetId);
      if(p.targetId===undefined&&!child){
        let best=Infinity;
        const range=9+.25*Math.max(0,(p.skillRank??1)-1),speed=flat(v.x,v.y,v.z)||1;
        for(const t of this.b.units){
          if(p.hit.includes(t.id)||!this.guidanceTarget(u,t,false,p))continue;
          const q=this.aimWorld(t),d=sub(q,at),distance=flat(d.x,d.y,d.z);
          if(distance>range)continue;
          const ahead=(d.x*v.x+d.y*v.y+d.z*v.z)/(speed*(distance||1));
          const score=distance*(2-ahead);
          if(ahead<.2||score>=best||collision.occluded(at,q,.02))continue;
          best=score;target=t;
        }
        if(!target)return;
        p.targetId=target.id;
      }
      const aim=target&&!p.hit.includes(target.id)&&this.guidanceTarget(u,target,false,p)?this.aimWorld(target):null;
      if(!aim||collision.occluded(at,aim,.02)){p.seekLost=true;return;}
      return aim;
    }
    /** 반향령 · 대열이 정한 자리에서 원탄과 같은 속도로 떠난다. */
    echoLaunch(copy,root,echo){
      if(!root.xyz)return false;
      const at=this.aimWorld(echo);
      if(collision.solidAt(at))return false;
      copy.xyz={...root.xyz,...worldPoint(at),id:copy.id};
      copy.launchXYZ=worldPoint(at);
      const q=toLegacy(at);
      Object.assign(copy,q,{launchX:q.x,launchY:q.y});
      if(copy.planar)copy.planar.goal={x:copy.planar.goal.x+q.x-root.x,y:copy.planar.goal.y+q.y-root.y};
      copy.trail=[this.flightPoint(copy)];
      return true;
    }
    /** 겨누는 쪽을 축으로 좌우와 위에 벌려 선다. 벽 너머로는 나가지 않는다. */
    echoSeat(owner,echo,time){
      const at=this.aimWorld(owner),h=-owner.angle*rad;
      let [side,up,back]=(time===undefined?echoLanes:echoLoose)[(echo.echoSlot??0)%echoLanes.length];
      if(time===undefined){side+=echoHand.side;up+=echoHand.up;}
      else{
        // 겨누지 않을 때는 제 자리 둘레를 천천히 떠돈다.
        const phase=time*(.55+.09*(echo.echoSlot??0))+(echo.echoSlot??0)*2.4;
        side+=.28*Math.sin(phase);back+=.34*Math.cos(phase*.8);up+=.16*Math.sin(phase*1.7);
      }
      const goal={x:at.x+Math.sin(h)*side-Math.cos(h)*back,y:at.y-Math.cos(h)*side-Math.sin(h)*back,z:at.z+up};
      const wall=this.sweepTerrain(at,goal,.1,face=>face.kind!=='water');
      return wall?point(at,goal,Math.max(0,wall.t-.05)):goal;
    }
    alignEchoes(owner){
      for(const u of this.b.units)if(u.summonKind==='echo'&&!u.dead&&u.summonOwner===owner.id)this.seatSpirit(u,this.echoSeat(owner,u));
    }
    seatSpirit(u,at){
      u.summonXYZ=worldPoint(at);
      const body=this.worldBodies.get(u);
      body.position=worldPoint(at);if(body.target)body.target=worldPoint(at);body.ground=null;
      const q=toLegacy(at);u.x=q.x;u.y=q.y+u.h*.5;
    }
    /** 몸이 없는 혼의 자리와, 적이 걸어온 길의 꺾인 지점. */
    stepSpirits(dt){
      const time=this.spiritTime=(this.spiritTime??0)+dt,b=this.b;
      for(const u of b.units){
        if(u.dead)continue;
        if(u.summonKind==='echo'){
          const owner=this.unit(u.summonOwner);
          if(!owner||owner.dead||owner.eaterCapturedBy)continue;
          // 아직 쏘지 않은 반향은 겨눈 자리를 지킨다.
          const aiming=b.phase==='aim'&&b.active===owner.id||b.projectiles.some(p=>p.echoDelay&&p.owner===owner.id),goal=this.echoSeat(owner,u,aiming?undefined:time);
          this.seatSpirit(u,point(this.actorWorld(u),goal,1-Math.exp(-dt*(aiming?14:5))));
        }else if(u.threadAnchor){
          const {scenery,terrain}=u.threadAnchor;
          if(scenery&&collision.removed?.(scenery)||terrain&&b.terrain.some(t=>t.id===terrain&&t.broken))this.dismissSummon(u);
        }else if(u.side===1&&u.hpx?.locomoting&&!this.previewing)this.markFootpath(u);
      }
    }
    markFootpath(u){
      const at=worldPoint(this.actorWorld(u));
      if(u.footpath?.round!==this.b.round){u.footpath={round:this.b.round,points:[at,at]};return;}
      const points=u.footpath.points,last=points.at(-1),step=flat(at.x-last.x,at.y-last.y,at.z-last.z);
      if(step<.02)return;
      // 순간이동과 재배치는 이어 걷지 않은 길이다.
      if(step>1.5){u.footpath.points=[at,at];return;}
      const turn=points.at(-2),a={x:last.x-turn.x,y:last.y-turn.y},c={x:at.x-last.x,y:at.y-last.y};
      const la=flat(a.x,a.y),lc=flat(c.x,c.y);
      if(la>.35&&lc>.01&&(a.x*c.x+a.y*c.y)/(la*lc)<.985&&points.length<24)points.push(at);
      else points[points.length-1]=at;
    }
    anchorThread(p,h){
      const u=this.b.units.findLast(v=>v.summonKind==='sew'&&!v.dead&&v.summonOwner===p.owner);
      if(!u||flat(u.summonXYZ?.x-p.xyz.x,u.summonXYZ?.y-p.xyz.y)>.05)return;
      const s=h.worldSurface;
      u.threadAnchor={scenery:s.kind==='prop'?s.id:undefined,terrain:this.b.terrain.find(t=>t.id===h.terrain?.id)?.id};
    }
    /** 갈무리령은 벽에 막히지 않는다. 남은 이동력만큼만 난다. */
    spiritFly(u,target,dt,speed){
      const at=this.actorWorld(u),d=sub(target,at),distance=flat(d.x,d.y,d.z),step=Math.min(distance,speed*dt,u.moveLeft);
      if(step>0){
        this.seatSpirit(u,add(at,d,step/distance));u.moveLeft-=step;u.moving=.1;
        const l=flat(d.x,d.y);if(l>.01)u.tvHeading={x:d.x/l,y:d.y/l};
      }
      return distance-step<.05;
    }
    /** 회귀망령 · 맞은 적이 마지막으로 걸어온 길을 거꾸로 훑는다. */
    retraceWraith(p,target){
      const walked=target.footpath;
      if(!walked||walked.round<this.b.round-1)return false;
      const rise=clamp(this.aimWorld(target).z-this.actorWorld(target).z,.5,1.2);
      const points=[...walked.points].reverse().map(q=>({...q,z:q.z+rise}));
      const from=worldPoint(p.xyz);
      if(points.reduce((sum,q,i)=>i?sum+flat(q.x-points[i-1].x,q.y-points[i-1].y):0,0)<.6)return false;
      p.trace={points:[from,...points],index:1};
      p.mode='traceStep';p.hit=[...new Set([...p.hit,target.id])];p.child=p.autonomous=true;delete p.directId;
      p.xyz={...p.xyz,mode:p.mode};p.age=0;
      this.skillSound('return',p.owner,p.skill,p.shot);
      this.emit('fx',{name:'wraithTrace',...legacy(from),color:p.color,size:24,visual:visualOrigin(p),text:JSON.stringify(p.trace.points)});
      return true;
    }
    stepTrace(p,dt){
      const {points}=p.trace,speed=12;let left=speed*dt;p.age+=dt;
      while(left>1e-6&&p.trace.index<points.length){
        const from=worldPoint(p.xyz),goal=points[p.trace.index],d=sub(goal,from),length=flat(d.x,d.y,d.z);
        if(length<1e-4){p.trace.index++;continue;}
        const step=Math.min(left,length),to=add(from,d,step/length);left-=step;
        const v={vx:d.x/length*speed,vy:d.y/length*speed,vz:d.z/length*speed};
        for(const u of this.b.units){
          if(dead(u)||u.id===p.owner||p.hit.includes(u.id)||!this.attackAllows(u,p.owner,p)||p.echoSource&&this.allegiance(u)===0)continue;
          const hit=sweepActor(from,to,this.attackShape(u),.42);
          if(!hit)continue;
          p.hit.push(u.id);p.directId=u.id;p.xyz={...p.xyz,...v};
          this.hurt(u,p.damage,p.owner,true,p,{...legacy(hit),velocity:{x:v.vx,y:v.vy,z:v.vz}});
        }
        p.xyz={...p.xyz,...to,...v,life:p.xyz.life+dt};
        Object.assign(p,toLegacy(to));p.vx=v.vx*scale;p.vy=v.vy*scale;
      }
      this.onWorldFlight?.(p,p.xyz,p.xyz.life);
      p.trail.push(this.flightPoint(p));if(p.trail.length>24)p.trail.shift();
      if(p.trace.index>=points.length||p.age>8){this.fx('spark',p.x,p.y,p.color,24);this.remove(p);}
    }
    /** 뇌호 · 병 가까이 지나는 적에게 번개가 옮겨붙는다. 벽 너머로는 치지 않는다. */
    dischargeGourd(p,final=false){
      const owner=this.unit(p.owner);if(!owner||!p.xyz)return;
      const rule=C.dischargeRule(p.skillRank),reach=rule.reach*(1+(p.effectBoost??0))*(p.castSpec?.area??1);
      const damage={...p,autonomous:true},travel=p.dischargeTravel??0,at=worldPoint(p.xyz);let struck=0;
      if(final&&this.inspectWorldImpact){
        this.lastWorldImpact??={xyz:at,at:performance.now()};
        this.lastWorldImpact.secondary={at,radius:reach,kind:'sphere'};
      }
      if(this.ignoreWorldSkillUnits)return;
      for(const target of this.b.units){
        if(!this.guidanceTarget(owner,target)||!this.attackAllows(target,p.owner,damage)||!this.worldSphereTarget(target,at,reach)||
          !C.dischargeReady(p,target,travel,p.age))continue;
        const head=this.aimWorld(target);
        if(this.sweepTerrain(at,head,0,face=>face.kind!=='water'))continue;
        C.recordDischarge(p,target,travel,p.age);struck++;
        this.emit('fx',{name:'lightningBolt',...legacy(at),xyz2:head,color:'#b3c4d4',size:2.7,targetId:target.id,
          lightningSeed:C.cheonroeVisualSeed(p.id+(p.discharged[target.id].count-1)*97,target.id),impact:visualOrigin(p)});
        this.hurt(target,p.damage*rule.damage,p.owner,false,damage,{...legacy(head),hpxDirection:unitVector(sub(head,at))});
      }
      if(struck)this.skillSound('chain',p.owner,p.skill,p.shot,undefined,true);
    }
    /** 고리시 · 닿은 자리에서 쇠줄이 풀린다. 땅에서는 경사를 따라, 몸에서는 닿은 높이에 펼쳐진다. */
    unspoolRing(p,h){
      const rule=C.ringRule(p.skillRank),n=h.worldSurface?.normal,floor=n?.z>.5;
      const radius=rule.radius*(p.castSpec?.area??1)*(C.gearHas(p,'se_drop')&&C.gearBody(p)?1.15:1);
      const at=worldPoint(h.worldSurface?.point??h.xyz??p.xyz),axis=floor?worldPoint(n):{x:0,y:0,z:1};
      const ring={at:n?add(at,n,floor?rule.lift:.12):at,axis,radius,lift:floor?rule.lift:0,power:C.trajectoryMultiplier(p,this.unit(p.owner),h),...(h.unit?{direct:h.unit.id}:null)};
      this.flightContact(p,h);
      if(h.unit){p.hit.push(h.unit.id);p.directId=h.unit.id;this.resolvedHit(h.unit,p.owner,p.skill,true,p,h);}
      if(h.terrain)this.damageTerrain(h.terrain,p.damage*C.SKILLS[p.skill].terrain,0,p.owner,p);
      p.ring=ring;p.mode='ringWait';p.xyz={...p.xyz,mode:p.mode,vx:0,vy:0,vz:0};p.vx=p.vy=p.age=0;
      this.skillSound('split',p.owner,p.skill,p.shot);
      if(this.inspectWorldImpact)this.lastWorldImpact={xyz:at,blast:{at:ring.at,radius}};
      if(this.previewing)this.emit('fx',{name:'worldSkillShape',...legacy(at),text:JSON.stringify({kind:'ring',at:ring.at,axis,radius,lift:ring.lift})});
    }
    /** 조이는 순간 고리 안에 든 몸을 한 번씩 벤다. 가장자리와 한가운데의 위력은 같다. */
    ringTouch(ring,u,rule){
      const {at,axis,radius}=ring,body=this.attackShape(u);
      for(const part of body.parts??[body]){
        const dx=part.x-at.x,dy=part.y-at.y,gap=flat(dx,dy);
        if(gap>radius+part.radius)continue;
        const plane=at.z-(axis.x*dx+axis.y*dy)/axis.z,low=part.low-(part.grounded?0:part.radius),high=part.high+part.radius;
        if(high<plane-rule.below||low>plane+rule.above)continue;
        const k=Math.max(0,1-part.radius/(gap||1)),q={x:at.x+dx*k,y:at.y+dy*k,z:clamp(plane,low+.06,Math.max(low+.06,high-.04))};
        for(const lift of [0,.55]){
          const from={...at,z:at.z+lift},to={...q,z:Math.min(Math.max(q.z,high-.04),q.z+lift)};
          if(!this.sweepTerrain(from,to,0,face=>face.kind!=='water'))return q;
        }
      }
    }
    closeRing(p){
      const rule=C.ringRule(p.skillRank),ring=p.ring,attack={...p,mode:'ringArrow'};
      if(!this.ignoreWorldSkillUnits)for(const u of [...this.b.units]){
        if(dead(u)||u.id===p.owner||!this.attackAllows(u,p.owner,p)||p.echoSource&&this.allegiance(u)===0)continue;
        const q=ring.direct===u.id?ring.at:this.ringTouch(ring,u,rule);
        if(q)this.hurt(u,p.damage*ring.power,p.owner,ring.direct===u.id,attack,legacy(q));
      }
      this.skillSound('burst',p.owner,p.skill,p.shot);
      if(!this.previewing)this.emit('fx',{name:'ringCut',...legacy(ring.at),visual:visualOrigin(p),text:JSON.stringify({at:ring.at,axis:ring.axis,radius:ring.radius,lift:ring.lift,seed:p.id})});
      this.remove(p);
    }
    /** 풍절시 · 이번 걸음에 날개가 지난 폭. 대상마다 한 번만 베고, 직격한 적에게는 절반만 더한다. */
    sweepGale(p,a,b){
      const d=sub(b,a),length=flat(d.x,d.y,d.z),swept=p.galeHit??=[],ended=!this.b.projectiles.includes(p);
      const level=flat(d.x,d.y);
      if(length>1e-5&&level>1e-5&&!this.ignoreWorldSkillUnits){
        const rule=C.galeRule(p.skillRank,p.xyz.windDose),half=rule.half*(p.castSpec?.width??1),f={x:d.x/level,y:d.y/level},rows=[];
        for(const u of this.b.units){
          if(dead(u)||u.id===p.owner||p.hit.includes(u.id)||swept.includes(u.id)||!this.attackAllows(u,p.owner,p)||p.echoSource&&this.allegiance(u)===0)continue;
          const body=this.attackShape(u);
          for(const part of body.parts??[body]){
            const along=((part.x-a.x)*f.x+(part.y-a.y)*f.y)/level;
            if(along<0||along>1)continue;
            const q=point(a,b,along),side=(part.x-q.x)*-f.y+(part.y-q.y)*f.x;
            if(Math.abs(side)>half+part.radius||q.z<part.low-rule.height||q.z>part.high+rule.height)continue;
            const to={x:part.x+f.y*Math.sign(side)*Math.min(part.radius,Math.abs(side)),y:part.y-f.x*Math.sign(side)*Math.min(part.radius,Math.abs(side)),z:clamp(q.z,part.low+.05,Math.max(part.low+.05,part.high))};
            if(this.sweepTerrain(q,to,0,face=>face.kind!=='water'))continue;
            rows.push({u,along,to,side:Math.sign(side)||1});break;
          }
        }
        rows.sort((m,n)=>m.along-n.along);
        for(const {u,to,side} of rows){swept.push(u.id);this.galeCut(p,u,to,rule.share,{x:-f.y*side*.9+f.x*.44,y:f.x*side*.9+f.y*.44,z:.12});}
      }
      if(!ended)return;
      const target=this.unit(p.directId);
      if(target&&!dead(target)&&p.hit.includes(target.id)&&!swept.includes(target.id)){
        const rule=C.galeRule(p.skillRank,p.xyz.windDose),v=unitVector({x:b.vx,y:b.vy,z:b.vz});
        swept.push(target.id);this.galeCut(p,target,worldPoint(b),rule.share*rule.direct,v);
      }
    }
    galeCut(p,u,at,share,dir){
      const speed=flat(p.xyz.vx,p.xyz.vy,p.xyz.vz),owner=this.unit(p.owner),q=legacy(at);
      this.hurt(u,p.damage*share*C.trajectoryMultiplier(p,owner,q),p.owner,false,p,{...q,hpxSlot:'gale',velocity:{x:dir.x*speed,y:dir.y*speed,z:dir.z*speed}});
      this.skillSound('pierce',p.owner,p.skill,p.shot);
      this.emit('fx',{name:'galeCut',...q,visual:visualOrigin(p),text:JSON.stringify(dir)});
    }
    /** 선풍호 · 힘은 HPX의 바람이, 피해는 같은 기둥의 체류 시간이 정한다. */
    releaseWhirl(p){
      const rule=C.whirlRule(p.skillRank),area=p.castSpec?.area??1,at=p.xyz??toWorld(p.x,p.y);
      const floor=support(at.x,at.y,at.z+.3),center={x:at.x,y:at.y,z:floor&&at.z-floor.z<2.5?floor.z:at.z};
      const cause={owner:p.owner,skill:p.skill,shot:p.shot,attackSide:p.attackSide,honroReportSource:p.honroReportSource};
      const size={radius:rule.radius*area,height:rule.height*area};
      this.worldBodies?.addWind(center,cause,{...size,speed:rule.speed,seconds:rule.seconds,drag:rule.drag*(p.impulseBoost??1)});
      const {trail,xyz,planar,worldFragment,hit,...attack}=p;
      (this.b.whirls??=[]).push({id:p.id,center,...size,age:0,ticks:0,
        damage:p.damage*rule.damage*(1+(p.effectBoost??0)),attack:{...attack,hit:[],autonomous:true}});
      this.emit('fx',{name:'whirlwind',...legacy(center),color:'#d6ded8',size:size.radius*scale,visual:visualOrigin(p),
        text:JSON.stringify({id:p.id,...size,seconds:rule.seconds,speed:rule.speed})});
      this.skillSound('field',p.owner,p.skill,p.shot);
      if(this.inspectWorldImpact)this.lastWorldImpact={xyz:center,blast:{at:center,radius:size.radius}};
    }
    stepWhirls(dt){
      for(const w of this.b.whirls){
        const rule=C.whirlRule(w.attack.skillRank);w.age+=dt;
        while(w.ticks<rule.ticks&&w.age>=(w.ticks+1)*rule.interval-1e-6){
          w.ticks++;
          for(const u of [...this.b.units]){
            if(dead(u)||!this.attackAllows(u,w.attack.owner,w.attack))continue;
            const at=this.actorWorld(u),body=this.actorShape(u);
            if(at.z<w.center.z-.3||at.z>w.center.z+w.height||flat(at.x-w.center.x,at.y-w.center.y)>w.radius+body.radius*.5)continue;
            const head=this.aimWorld(u,body);
            if(this.sweepTerrain({...w.center,z:Math.min(head.z,w.center.z+w.height)},head,0,face=>face.kind!=='water'))continue;
            this.hurt(u,w.damage,w.attack.owner,false,w.attack,legacy(head));
          }
        }
      }
      this.b.whirls=this.b.whirls.filter(w=>w.age<C.whirlRule(w.attack.skillRank).seconds-1e-6);
      if(!this.b.whirls.length)delete this.b.whirls;
    }
    /** 동심파가 이 몸에 닿는 시각과 몫. 껍질에 걸친 몸은 안쪽 몫을 받지 않는다. */
    resonanceContact(shape,parts,clear){
      const {at,radius,width}=shape,plan=wavePlan(shape);let best=null;
      for(const part of parts){
        const flatGap=flat(part.x-at.x,part.y-at.y),low=part.low-at.z,high=part.high-at.z;
        const near=flat(flatGap,clamp(0,low,high)),far=flat(flatGap,Math.max(Math.abs(low),Math.abs(high)));
        const inner=near-part.radius,outer=far+part.radius;
        if(inner>radius+width/2)continue;
        const kind=outer>=radius-width/2?'shell':'inside';
        // 껍질과 만나는 높이에서 실제로 막히지 않은 접점을 찾는다.
        const reach=kind==='shell'?clamp(radius,near,far):near,rise=Math.sqrt(Math.max(0,reach*reach-flatGap*flatGap));
        for(const dz of [clamp(rise,low,high),clamp(-rise,low,high),clamp(0,low,high),(low+high)/2]){
          const onActor={x:part.x,y:part.y,z:at.z+dz},d=unitVector(sub(onActor,at));
          const distance=flat(flatGap,dz),onShape=add(onActor,d,-Math.min(part.radius*.9,distance));
          if(collision.solidAt(at)||collision.sweep(at,onShape,0)||!clear({onShape,onActor}))continue;
          const time=plan.duration*clamp(Math.max(0,inner)/Math.max(.01,radius),0,1);
          if(!best||kind==='shell'&&best.kind!=='shell'||kind===best.kind&&time<best.time)best={kind,time,point:onShape,dir:d};
          break;
        }
      }
      return best;
    }
    /** 칼날을 6°씩 돌린 실제 칼면. 지형에 막힌 날은 거기까지만 벤다. */
    bladeFan(owner,range,angle,cut){
      const elevation=this.previewPitch??owner.meleeAction?.elevation??0,at=this.spinSlashCenter(owner);
      const key=[owner.id,at.x,at.y,at.z,range,angle,elevation,cut?.roll,cut?.from,cut?.to,this.b.sceneVersion].join('/');
      if(this.bladeFanCache?.key===key)return this.bladeFanCache;
      const pitch=clamp(elevation,-80,80)*rad,reach=range/scale;
      const f={x:Math.cos(angle)*Math.cos(pitch),y:Math.sin(angle)*Math.cos(pitch),z:Math.sin(pitch)};
      const right={x:Math.sin(angle),y:-Math.cos(angle),z:0};
      const up={x:right.y*f.z-right.z*f.y,y:right.z*f.x-right.x*f.z,z:right.x*f.y-right.y*f.x};
      const roll=(cut?.roll??0)*rad,s=add(add({x:0,y:0,z:0},right,Math.cos(roll)),up,Math.sin(roll));
      const from=(cut?.from??0)*rad,to=(cut?.to??0)*rad,steps=cut?Math.max(1,Math.ceil(Math.abs(to-from)/(6*rad))):0;
      const rays=[];
      for(let i=0;i<=steps;i++){
        const t=steps?from+(to-from)*i/steps:0,d=add(add({x:0,y:0,z:0},f,Math.cos(t)),s,Math.sin(t)),turn=Math.sign(to-from)||1;
        const tip=add(at,d,reach),wall=this.sweepTerrain(at,tip,0,face=>face.kind!=='water');
        // 칼날이 지나가는 방향에 앞으로 미는 몸의 무게를 조금 싣는다.
        const motion=cut?unitVector(add(add(add({x:0,y:0,z:0},f,-Math.sin(t)*turn),s,Math.cos(t)*turn),f,.55)):f;
        rays.push({a:at,b:wall?point(at,tip,wall.t):tip,motion,span:reach});
      }
      return this.bladeFanCache={key,rays};
    }
    swordTouch(owner,target,range,angle,cut){
      const body=this.attackShape(target),width=cut?.24:C.THRUST.width;let best=null;
      for(const {a,b,motion,span} of this.bladeFan(owner,range,angle,cut).rays)for(const part of body.parts??[body])
        curveContact([[a,b]],part,width,contact=>{
          const depth=contact.distance-part.radius;
          if(!best||depth<best.depth-1e-6)best={depth,xyz:worldPoint(contact.onShape),direction:motion,
            reach:Math.max(0,flat(contact.onShape.x-a.x,contact.onShape.y-a.y,contact.onShape.z-a.z)-Math.max(0,-depth)*.5)/span};
          return false;
        });
      return best&&{reach:best.reach,xyz:best.xyz,direction:best.direction};
    }
    spatialBladeSweep(p,u,a,b){
      if(!a.xyz||!b.xyz)return;
      const ground=p.mode==='bladeGround',size=p.sizeBoost??1;
      const half=ground?C.groundBladeRule.height*.5-.35:.42*size,radius=ground?C.groundBladeRule.width*.5*size:.13*size;
      const body=this.attackShape(u);let first=null;
      for(const part of body.parts??[body]){
        const hit=sweepCapsule(a.xyz,b.xyz,{...part,low:part.low-half,high:part.high+half},radius);
        if(hit&&(!first||hit.t<first.t))first=hit;
      }
      return first?this.worldHit(first,u):null;
    }
    openScissor(p,side){
      if(!p.xyz)return;
      const {open,speed}=C.scissorRule,distance=p.xyz.distanceLimit??C.scissorRule.near,seconds=distance/speed;
      const v={x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz},d=unitVector(v),lateral=unitVector({x:d.y,y:-d.x,z:0}),out=speed*Math.tan(open*rad)*side;
      const pace=add({x:d.x*speed,y:d.y*speed,z:d.z*speed},lateral,out);
      const {distanceLimit,travelled,...xyz}=p.xyz;
      p.xyz={...xyz,vx:pace.x,vy:pace.y,vz:pace.z};p.vx=pace.x*scale;p.vy=pace.y*scale;p.planar.seconds=untimedFlight;
      // 떠나는 순간 중력이 되돌릴 만큼 들어 올려, 수평으로 겨누면 떠난 높이에서 다시 만난다.
      p.xyz.vz-=this.worldForces(p,this.policyFor(p)).acceleration.z*seconds*.5;
      p.scissor={side,x:-2*out*lateral.x/seconds,y:-2*out*lateral.y/seconds,z:0,seconds};
    }
    placeScreen(u,rule){
      const foot=this.actorWorld(u),h=-u.angle*rad,normal={x:Math.cos(h),y:Math.sin(h),z:0};
      const eye={...foot,z:foot.z+1.1},wall=this.sweepTerrain(eye,add(eye,normal,rule.distance),.15,face=>face.kind!=='water');
      let distance=Math.max(.8,wall?rule.distance*wall.t-.4:rule.distance),floor;
      for(;distance>.8;distance-=.5){
        floor=support(foot.x+normal.x*distance,foot.y+normal.y*distance,foot.z+1.4);
        if(floor&&foot.z-floor.z<6)break;
      }
      return {origin:{x:foot.x+normal.x*distance,y:foot.y+normal.y*distance,z:floor?.z??foot.z},normal};
    }
    /** 검막과 만나는 첫 점. 막은 휘겸 쪽으로 조금 휘어 있다. */
    bladeScreenContact(from,to,radius,p){
      const side=p.attackSide??this.attackSide(p.owner,p);let best=null;
      for(const s of this.b.screens){
        if(s.side===side||s.left<=0||s.until<this.b.round)continue;
        const half=s.width/2,n=s.normal;
        const across=q=>-(q.x-s.origin.x)*n.y+(q.y-s.origin.y)*n.x;
        const depth=q=>(q.x-s.origin.x)*n.x+(q.y-s.origin.y)*n.y+.12*s.width*(across(q)/half)**2;
        const a=depth(from),b=depth(to);
        if(a*b>0&&Math.abs(b)>radius||Math.abs(a)<=1e-9)continue;
        const t=a*b<=0?a/(a-b):1,q=point(from,to,t);
        if(Math.abs(across(q))>half+radius||q.z<s.origin.z-.6||q.z>s.origin.z+s.height+radius||best&&t>=best.t)continue;
        const k=Math.sign(a)||1,normal={x:n.x*k,y:n.y*k,z:0};
        best={t,...q,point:q,normal,kind:'bladeScreen',id:'bladeScreen:'+s.id,surfaceId:'bladeScreen:'+s.id,material:'steel',screen:s,landable:false,feature:'face',faceNormal:normal};
      }
      return best;
    }
    /** 비연참 · 뛰기 전에 정점의 양쪽을 재어 더 많이 베는 쪽을 고른다. */
    flankSide(p,u){
      const q={...p,xyz:{...p.xyz},hit:[]};
      for(let i=0;i<75&&q.xyz.vz>0;i++){const next=this.advanceProjectile(q,HPX_STEP);q.xyz=next.xyz;q.vx=next.vx;q.vy=next.vy;q.age+=HPX_STEP;}
      const count=side=>this.flankTargets(q,u,side).filter(({t})=>this.allegiance(t)!==this.allegiance(u)&&t.side!==2).length;
      return count(-1)>count(1)?-1:1;
    }
    flankTargets(p,u,side){
      const rule=C.flankRule(p.skillRank),at={...worldPoint(p.xyz),z:p.xyz.z+1},h=Math.atan2(p.xyz.vy,p.xyz.vx);
      const forward={x:Math.cos(h),y:Math.sin(h)},out={x:Math.sin(h)*side,y:-Math.cos(h)*side},rows=[];
      for(const t of this.b.units){
        if(dead(t)||t.id===u.id)continue;
        const body=this.attackShape(t);let first=null;
        for(const part of body.parts??[body]){
          const dx=part.x-at.x,dy=part.y-at.y,gap=flat(dx,dy);
          if(gap>rule.reach+part.radius||part.low-part.radius>at.z+rule.height||part.high+part.radius<at.z-rule.height)continue;
          const angle=Math.acos(clamp((dx*out.x+dy*out.y)/(gap||1),-1,1));
          if(gap>part.radius&&angle>75*rad+Math.asin(Math.min(1,part.radius/gap)))continue;
          const contact={x:part.x-dx/(gap||1)*Math.min(part.radius,gap),y:part.y-dy/(gap||1)*Math.min(part.radius,gap),z:clamp(at.z,part.low,part.high)};
          if(this.sweepTerrain(at,contact,0,face=>face.kind!=='water')||first&&gap>=first.gap)continue;
          first={gap,contact};
        }
        if(first)rows.push({t,contact:{...legacy(first.contact),hpxDirection:unitVector({x:out.x*.8+forward.x*.55,y:out.y*.8+forward.y*.55,z:.08})}});
      }
      return rows;
    }
    /** 칼끝이 몸의 가까운 옆으로 지나가며 그쪽으로 가른다. */
    partDirection(p,t){
      const v=p.xyz?{x:p.xyz.vx,y:p.xyz.vy}:{x:p.vx,y:p.vy},l=flat(v.x,v.y)||1,f={x:v.x/l,y:v.y/l};
      const at=this.actorWorld(t),from=p.xyz??toWorld(p.x,p.y),cross=f.x*(at.y-from.y)-f.y*(at.x-from.x);
      const side=Math.abs(cross)>.02?Math.sign(cross):p.hit.length%2?-1:1;
      return unitVector({x:-f.y*side*.9+f.x*.36,y:f.x*side*.9+f.y*.36,z:.12});
    }
    spatialFrostAnchor(p){
      const at=p.xyz,floor=support(at.x,at.y,at.z+.10,face=>face.landable);
      const movement=world.movement;
      return floor&&(!movement?.hasExterior||movement.withinPlay(floor))&&Math.abs(at.z-floor.z)<=.42
        ?legacy(floor,floor):undefined;
    }
    createZone(p,kind,attached){
      const movement=world.movement;
      if(movement?.hasExterior){
        const location=attached?this.actorWorld(attached):p.xyz??toWorld(p.x,p.y);
        if(!movement.withinPlay(location))return;
      }
      return super.createZone(p,kind,attached);
    }
    spatialFrostDistance(u,zone){
      if(!zone.worldAnchor)return;
      return this.spatialStakeDistance(u,{xyz:zone.worldAnchor,skill:'M10'});
    }
    spatialPierceFinish(p,radius,exclude){
      const owner=this.unit(p.owner),at=p.xyz,attack={...p,secondary:true,child:true,autonomous:true,directId:undefined};
      const targets=[];
      for(const unit of this.b.units){
        if(unit.id===exclude||!this.guidanceTarget(owner,unit,true)||!this.attackAllows(unit,p.owner,attack)||
          !this.worldSphereTarget(unit,at,radius/scale))continue;
        const head=this.aimWorld(unit),d=sub(head,at);
        if(!collision.sweep(at,head,0))targets.push({unit,distance:flat(d.x,d.y,d.z)*scale,head:legacy(head)});
      }
      attack.equipment={...p.equipment,finishCount:targets.length};
      this.blast(p.x,p.y,radius,p.equipment.rootDamage*.45,p.owner,false,attack,0,undefined,targets);
      return true;
    }
    supportUnder(u){
      const foot=this.actorWorld(u);
      return support(foot.x,foot.y,foot.z+.06,face=>face.landable);
    }
    unitTurn(u){return u.id+':'+this.b.round+':'+this.b.teamEnds[0];}
    spatialMajorMoved(u){return world.elevated&&u.equipmentState?.majorTurn===this.unitTurn(u);}
    spatialHighGroundGap(p,target){
      if(!p.xyz||!p.launchSupport)return;
      const current=this.supportUnder(target);
      return current?p.launchSupport.z-current.z:-Infinity;
    }
    slides=new WeakMap();
    walkVector(u,dx,dy,dt,waypoint,arrive=true,preserveAim=false){
      if(u)dt*=1-Math.max(u.slowed?.factor??0,C.gearFrostSlow(this,u));
      if(u&&!waypoint&&!u.jumping&&world.movement?.steer){
        const [x,y,side]=world.movement.steer(this.actorWorld(u),dx,dy,.3,this.slides.get(u));
        this.slides.set(u,side);
        if(!x&&!y)return 0;
        dx=x;dy=y;
      }
      if(!world.elevated||world.cte||u!==this.active||this.b.side!==0||this.b.phase!=='aim'||
        !C.equipmentActor(u)||!['co_jump','co_soul','so_land'].some(id=>C.equipmentEffect(u,id)))
        return super.walkVector(u,dx,dy,dt,waypoint,arrive,preserveAim);
      const before=this.supportUnder(u),budget=u.moveLeft,phase=this.unitTurn(u),x=u.x,y=u.y;
      const travel=super.walkVector(u,dx,dy,dt,undefined,true,preserveAim),after=travel>0?this.supportUnder(u):null;
      if(!after||!before||travel<=0)return travel;
      const state=C.gearState(u),stored=state.majorRoute;
      const route=stored&&flat(stored.x-x,stored.y-y)<.1?stored:undefined;
      const connector=face=>face.kind==='ramp'||face.kind==='stairs';
      if(connector(after)){
        if(before.level!==undefined&&!connector(before)){
          state.majorRoute={id:after.id,from:before.level,cost:Math.max(0,budget-u.moveLeft),turn:phase,x:u.x,y:u.y};
        }else if(route?.id===after.id){
          if(route.turn!==phase){route.turn=phase;route.cost=0;}
          route.cost+=Math.max(0,budget-u.moveLeft);route.x=u.x;route.y=u.y;
        }else delete state.majorRoute;
      }else{
        delete state.majorRoute;
        if(route?.id!==before.id||!connector(before)||after.level===undefined||after.level===route.from)return travel;
        state.majorTurn=phase;
        if(route.turn===phase&&route.cost>0&&state.majorRefund!==phase&&C.equipmentEffect(u,'co_jump')){
          state.majorRefund=phase;
          const used=route.cost+Math.max(0,budget-u.moveLeft);
          u.moveLeft=Math.min(this.movementCapacity(u),u.moveLeft+used*.15);
        }
        if(after.level<route.from&&state.landingShieldCycle!==this.b.round&&C.equipmentEffect(u,'so_land')){
          state.landingShieldCycle=this.b.round;
          C.gearShield(this,u,.04);
        }
      }
      return travel;
    }
    rushCanPush(u){return groundedBody(u)&&super.rushCanPush(u);}
    spatialRushLanded(u,p,contact){
      const drop=Math.max(0,(p.worldApex??p.xyz.z)-p.xyz.z);
      // 달리는 두 돌진은 막힌 곳, 절벽과 물 앞에서 스스로 선다. 부딪힌 몸만 받은 반동을 남긴다.
      const v=p.mode==='warriorPart'||p.mode==='warriorDrive'&&!p.hpxBodyHits?.length?{x:0,y:0,z:0}:{x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz};
      if(this.worldBodies)this.worldBodies.landRush(u,worldPoint(p.xyz),
        v,p.hpxLanding??contact?.worldSurface,{owner:u.id,skill:p.skill,shot:p.shot});
      if(!this.previewing&&['S01','S04','S06','S13','S15'].includes(p.skill)&&
        (p.skill!=='S15'||p.hit.length>0)){
        this.emit('fx',{name:'worldLanding',...legacy(p.xyz),impact:{...visualOrigin(p),drop}});
      }
      if(p.skill==='S04'){
        this.impactFx('dust',p.xyz,p,Math.min(1.1,.72+drop*.12),'#d6c7a5');
      }
      if(!world.elevated||!C.gearHas(p,'hw_takeoff')||!C.gearBody(p)||
        !['S01','S04','S06','S13'].includes(p.skill)||p.launchSupport?.level===undefined)return;
      const at=p.xyz,floor=support(at.x,at.y,at.z+.06,face=>face.landable),paid=this.b.cast;
      if(!floor||Math.abs(floor.z-at.z)>.08||floor.level===undefined||floor.level===p.launchSupport.level||
        paid?.shot!==p.shot||paid.cost<=0)return;
      const state=C.gearState(u);
      if(state.rushRefundRound===this.b.round)return;
      state.rushRefundRound=this.b.round;
      u.focus=Math.min(u.maxFocus,u.focus+paid.cost*.15);
    }
    pullGround(u,t){
      const owner=this.actorWorld(u),from=this.actorWorld(t);
      const offset=(u.r+t.r+12)/scale,angle=-u.angle*rad;
      const x=owner.x+Math.cos(angle)*offset,y=owner.y+Math.sin(angle)*offset;
      const floor=support(x,y,owner.z+.20);
      if(!floor?.landable||Math.abs(floor.z-owner.z)>.40)return null;
      const to={x,y,z:floor.z},height=Math.max(.35,this.aimWorld(t).z-from.z);
      if(collision.sweep({...from,z:from.z+height},{...to,z:to.z+height},t.r/scale*.65))return null;
      const q=toLegacy(to,floor);
      const clearance=this.walkClearance(t);
      if(!space.legal(q,t.r,false,clearance)||world.cte&&groundedBody(t)&&space.nearest(this.walkOrigin(t),q,t.r,false,[],false,clearance))return null;
      return q;
    }
    spatialRushSweep(p,u,a,b){
      if(!a.xyz||!b.xyz)return;
      let sweep=this.rushSweep;
      if(sweep?.a!==a||sweep.b!==b){
        const from={...a.xyz,z:a.xyz.z+.76},to={...b.xyz,z:b.xyz.z+.76};
        sweep=this.rushSweep={a,b,from,to:collision.sweep(from,to,.09)??to};
      }
      const hit=this.projectileContact(sweep.from,sweep.to,u,
        p.mode==='warriorBreach'?C.crossfallRule(p.skillRank).width/2:p.mode==='warriorPart'?.80:.45,this.cachedActorShape(u),this.policyFor(p));
      return hit?this.worldHit(hit,u):null;
    }
    spatialSummonWalk(u,target,stop,dt,reach=stop){
      if(world.cte&&this.worldBodies){
        const turn=this.b.summonTurn;
        const states=this.summonRoutes??=new WeakMap();
        let plan=states.get(u);
        const air=!!u.hpx?.target;
        const done=()=>{
          states.delete(u);
          this.worldBodies.cancelMotion(u);
          return false;
        };
        if(target.dead||target.eaterCapturedBy||u.dead||u.groundedByPull||u.fixed&&!air)return done();
        if(u.jumping)return true;
        if(u.moveLeft<=3||this.spatialDistance(u,target)<=reach+target.r&&
          this.spatialLinkClear(u,target))return done();
        if(!plan||plan.turn!==turn||plan.target!==target||plan.scene!==this.b.sceneVersion){
          const range=stop/scale;
          const steps=air?this.flightApproach(u,target,range):this.beginWorldEnemyMoveSteps(u,target,range,false);
          plan={turn,target,steps,scene:this.b.sceneVersion};
          states.set(u,plan);
        }
        if(plan.steps){
          const result=this.continuePlanning(plan.steps);
          if(!result)return true;
          if(!result.value)return done();
          plan.steps=null;
        }
        return u.tvPath?.length&&this.travelToward(u,u.tvPath.at(-1),dt)||done();
      }
      const from=this.actorWorld(u),to=this.actorWorld(target);
      const dx=to.x-from.x,dy=to.y-from.y,remain=flat(dx,dy)*scale-stop;
      return remain>3&&u.moveLeft>0&&this.walkVector(u,dx,dy,Math.min(dt,remain/u.walkSpeed))>.001;
    }
    spatialSummonDrift(u,x,y){
      const from=this.actorWorld(u),footY=y-u.h*.5,mapped=toWorld(x,footY),at={...mapped,z:from.z};
      if(this.worldBodies)return this.worldBodies.flyTo(u,at);
      const radius=u.r/scale,lift=radius+.035;
      if(this.sweepTerrain({...from,z:from.z+lift},{...at,z:at.z+lift},radius))return false;
      if(!space.legal({x,y:footY},u.r,true))return false;
      u.x=x;u.y=y;
      if(u.summonXYZ)u.summonXYZ=worldPoint(at);
      return true;
    }
    spatialDistance(a,b){
      const d=sub(this.aimWorld(a),this.aimWorld(b));
      return flat(d.x,d.y,d.z)*scale;
    }
    spatialLinkClear(a,b){
      return !collision.sweep(this.aimWorld(a),this.aimWorld(b),0);
    }
    connectedSupport(from,to){
      if(world.cte){
        const a=world.movement.surfaceAt(from.x,from.y,from.z+.06);
        const b=world.movement.surfaceAt(to.x,to.y,to.z+.06);
        return !!a&&!!b&&Math.abs(a.z-from.z)<.08&&Math.abs(b.z-to.z)<.08&&world.movement.walk(a,b).complete;
      }
      const start=support(from.x,from.y,from.z+.06,face=>face.landable);
      if(!start||Math.abs(start.z-from.z)>.08)return false;
      const distance=flat(to.x-from.x,to.y-from.y);
      const steps=Math.max(1,Math.ceil(distance/.24));
      let previous=from;
      for(let i=1;i<=steps;i++){
        const q=point(from,to,i/steps);
        const floor=support(q.x,q.y,previous.z+.32,face=>face.landable);
        if(!floor||Math.abs(floor.z-previous.z)>.32||i===steps&&Math.abs(floor.z-to.z)>.06)return false;
        const next={...q,z:floor.z};
        const raise=p=>({...p,z:p.z+.12});
        if(collision.sweep(raise(previous),raise(next),0))return false;
        previous=next;
      }
      return true;
    }
    spatialDefendLink(a,b){
      const from=this.actorWorld(a),to=this.actorWorld(b);
      return this.connectedSupport(from,to)&&this.spatialLinkClear(a,b);
    }
    eaterFoot(u){
      const xyz=this.actorWorld(u);
      return {xyz,support:support(xyz.x,xyz.y,xyz.z+.08,s=>s.landable)?.id};
    }
    spatialEaterAllows(eater,u,reach){
      const at=eater.summonXYZ??this.actorWorld(eater),foot=this.actorWorld(u);
      if(flat(at.x-foot.x,at.y-foot.y)*scale>reach||foot.z<at.z-.48)return false;
      const body=this.attackShape(u),origin={...at,z:at.z+.13};
      return (body.parts??[body]).some(part=>{
        if(part.low-(part.grounded?0:part.radius)>at.z+2)return false;
        const target={x:part.x,y:part.y,z:clamp((part.low+part.high)*.5,at.z+.10,at.z+2)};
        return !this.sweepTerrain(origin,target,0);
      });
    }
    spatialEaterRelease(u,eater,angle){
      const at=eater?this.actorWorld(eater):u.eaterOrigin?.xyz??this.actorWorld(u);
      const origin=support(at.x,at.y,at.z+.09,s=>s.landable);
      const base={...at,z:origin?.z??at.z},distance=eater?(eater.r+u.r+12)/scale:0,radius=u.r/scale;
      const clear=q=>!this.b.units.some(v=>{
        if(v===u||v===eater||dead(v)||v.eaterCapturedBy)return false;
        const foot=this.actorWorld(v);
        return Math.abs(foot.z-q.z)<.68&&flat(foot.x-q.x,foot.y-q.y)<(v.r+u.r)/scale*.86;
      });
      let release;
      if(origin){
        for(const [turn,reach] of [[0,1],[.52,1],[-.52,1],[1.05,1],[-1.05,1],[0,.62],[Math.PI,.78],[1.57,.48],[-1.57,.48],[0,0]]){
          const x=base.x+distance*reach*Math.cos(angle+turn),y=base.y+distance*reach*Math.sin(angle+turn);
          const floor=support(x,y,base.z+.48,s=>s.landable);
          if(!floor||Math.abs(floor.z-base.z)>.48||floor.level!==undefined&&origin.level!==undefined&&floor.level!==origin.level)continue;
          const q={x,y,z:floor.z},loc=toLegacy(q,floor);
          if(!space.legal(loc,u.r,false,this.walkClearance(u))||!clear(q)||
            this.sweepTerrain({...base,z:base.z+radius+.07},{...q,z:q.z+radius+.07},radius))continue;
          release=loc;break;
        }
      }
      // A crowded narrow ledge can exhaust the local destinations. Prefer the
      // captured actor's own nearby unobstructed support over an occupied center.
      const saved=u.eaterOrigin?.xyz;
      if(!release&&saved&&flat(saved.x-base.x,saved.y-base.y)<=3.4){
        const floor=support(saved.x,saved.y,saved.z+.08,s=>s.landable);
        const point=floor&&{...saved,z:floor.z};
        if(point&&Math.abs(point.z-base.z)<.48&&floor.level===origin?.level&&clear(point)&&
          (!world.cte||space.legal(toLegacy(point,floor),u.r,false,this.walkClearance(u)))&&
          this.connectedSupport(base,point))release=toLegacy(point,floor);
      }
      const loc=release??toLegacy(base,origin??false);
      if(!this.placeWorldActor(u,{...loc,y:loc.y+u.h*.5},true))Object.assign(u,{x:loc.x,y:loc.y+u.h*.5,vx:0,vy:0});
      u.airborne=false;u.jumping=false;
      if(this.worldBodies)this.worldBodies.impulse(u,{x:35*Math.cos(angle),y:35*Math.sin(angle),z:10},
        {owner:eater?.summonOwner??eater?.id,skill:'O14',shot:this.b.shot});
      return true;
    }
    spatialEarthSupport(u){
      const foot=this.actorWorld(u),floor=this.supportUnder(u);
      if(floor?.landable)return {...foot,z:floor.z};
    }
    spatialEarthPullAllowed(u,anchor){
      return !!anchor.xyz&&this.connectedSupport(this.actorWorld(u),anchor.xyz);
    }
    spatialCurseContains(t,at,r,direct){
      if(!at.xyz)return super.spatialCurseContains(t,at,r,direct);
      if(t===direct)return true;
      const source=at.xyz;
      if(!this.worldSphereTarget(t,source,r/scale))return false;
      const body=this.attackShape(t);
      return (body.parts??[body]).some(part=>{
        const q={x:part.x,y:part.y,z:clamp(source.z,part.low+.045,Math.max(part.low+.045,part.high))};
        return flat(q.x-source.x,q.y-source.y,q.z-source.z)<=r/scale+part.radius&&
          !collision.sweep(source,q,0);
      });
    }
    stakeActorFoot(u){
      if(this.usesWorldPhysics)return this.actorWorld(u);
      const battle=this.b;
      if(this.stakeFootRevision?.battle!==battle||this.stakeFootRevision.scene!==battle.sceneVersion||
        this.stakeFootRevision.physics!==battle.physics?.revision){
        this.stakeFeet=new WeakMap();
        this.stakeClearance=new WeakMap();
        this.stakeFootRevision={battle,scene:battle.sceneVersion,physics:battle.physics?.revision};
      }
      // Body projectiles can move in XYZ without updating the legacy coordinates.
      if(u.airborne)return this.actorWorld(u);
      const saved=this.stakeFeet.get(u),state=u.honroVariant??u.honroType;
      if(saved&&saved.x===u.x&&saved.y===u.y&&saved.h===u.h&&saved.state===state&&
        saved.ground===u.groundedByPull&&saved.floating===u.summonFloating&&saved.z===u.summonXYZ?.z)return saved.xyz;
      const xyz=this.actorWorld(u);
      this.stakeFeet.set(u,{x:u.x,y:u.y,h:u.h,state,ground:u.groundedByPull,floating:u.summonFloating,z:u.summonXYZ?.z,xyz});
      return xyz;
    }
    spatialContainment(u,stake,reach,wasInside){
      if(!wasInside&&!u.airborne&&u.id!=='cliff-cleat'&&Math.abs(u.x-stake.x)>reach)return null;
      const at=stake.xyz??toWorld(stake.x,stake.y);
      const foot=this.stakeActorFoot(u),distance=flat(foot.x-at.x,foot.y-at.y)*scale;
      if(!wasInside&&distance>reach)return null;
      this.stakeClearance??=new WeakMap();
      let targets=this.stakeClearance.get(stake);
      if(!targets){targets=new WeakMap();this.stakeClearance.set(stake,targets);}
      const saved=targets.get(u);
      if(saved?.foot===foot&&saved.at.x===at.x&&saved.at.y===at.y&&saved.at.z===at.z)return {distance,eligible:saved.eligible};
      const body=this.actorShape(u,foot);
      const eligible=!(body.low-body.radius>at.z+3.5||foot.z<at.z-.55||
        this.sweepTerrain({...at,z:at.z+.10},this.aimWorld(u,body),0));
      targets.set(u,{foot,at,eligible});
      return {distance,eligible};
    }
    spatialContainmentImpulse(u,stake,existence){
      if(!this.attackAllows(u,stake.owner,stake))return false;
      const at=stake.xyz??toWorld(stake.x,stake.y),foot=this.stakeActorFoot(u);
      if(this.worldBodies){
        const inward=unitVector(sub(at,foot)),force=attackProfile('M99').amount*(1+.025*Math.max(0,(stake.rank??1)-1))*(stake.castSpec?.effect??1);
        this.applyAttackImpulse(u,{x:inward.x*force,y:inward.y*force,z:inward.z*force},
          {owner:stake.owner,skill:'M99',shot:stake.shot,attackSide:stake.side},
          existence);
      }else this.impulse(u,(at.x-foot.x)*scale*2,(at.y-foot.y)*scale*2);
      return true;
    }
    spatialStakeAbove(u,stake){
      return !!stake.xyz&&this.actorShape(u).low-this.actorShape(u).radius>stake.xyz.z+3.5;
    }
    spatialRests(u){const q=this.actorWorld(u),floor=support(q.x,q.y,q.z+1.2);return !!floor&&floor.z>q.z-1.6;}
    spatialStakeDistance(u,stake,reach=Infinity){
      if(!stake.xyz)return;
      if(stake.skill==='M99'){
        const row=this.spatialContainment(u,stake,reach,false);
        return row?.eligible?row.distance:Infinity;
      }
      if(!u.airborne&&u.id!=='cliff-cleat'&&Math.abs(u.x-stake.x)>reach)return Infinity;
      const at=stake.xyz,foot=this.stakeActorFoot(u),d=sub(foot,at);
      if(flat(d.x,d.y,d.z)*scale>reach)return Infinity;
      if(!groundedBody(u))return Infinity;
      const from=support(at.x,at.y,at.z+.08),to=support(foot.x,foot.y,foot.z+.08);
      if(!from?.landable||!to?.landable||from.level!==undefined&&to.level!==undefined&&from.level!==to.level||
        Math.abs(d.z)>.60||collision.sweep({...at,z:at.z+.13},{...foot,z:foot.z+.13},0))return Infinity;
      return flat(d.x,d.y,d.z)*scale;
    }
    spatialFragment(p,child){
      const at=p.xyz,n=p.worldFragment.normal,s=C.SKILLS[p.skill];
      const axis=n??(p.skill==='A08'?unitVector({x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz}):{x:0,y:0,z:1});
      const frame=directionFrame(axis);
      const seed=(Math.imul(child.id,2654435761)>>>0)/4294967296;
      const azimuth=Math.atan2(child.vy,child.vx);
      const cos=n?seed*.92+.08:p.skill==='A08'?seed*.72+.20:seed*2-1;
      const d=spreadDirection(frame,azimuth,Math.acos(cos));
      const origin=add(at,d,.085);
      if(collision.solidAt(origin)||collision.sweep(at,origin,0)){this.remove(child);return;}
      const speed=flat(child.vx,child.vy)/scale,policy=C.spatialChildPolicy(primary(s),child.mode);
      this.setWorldFlight(child,policy,origin,{vx:d.x*speed,vy:d.y*speed,vz:d.z*speed},0,0);
      child.trail=[this.flightPoint(child)];
      child.fuseAt=undefined;
    }
    impactFx(kind,at,p,radius,color,normal){
      if(this.previewing)return;
      this.emit('fx',{name:'worldImpact',...legacy(at),impact:{...visualOrigin(p),kind,radius,color,normal}});
    }
    presentHpHit(target,actual,direct,p,source){
      if(this.previewing||this.suppressWorldHitVfx||target.eaterCapturedBy)return;
      const body=this.attackShape(target),center=this.aimWorld(target);
      const tag=this.stepContact?.unit?.id===target.id?this.stepContact.xyz:null;
      const contact=direct&&(Number.isFinite(p?.id)||p?.stroke)?tag??source?.xyz:source?.hpxContact??null;
      const at=contact&&flat(contact.x-center.x,contact.y-center.y)<body.radius+.65&&
        contact.z>=body.low-.32&&contact.z<=body.high+.32?contact:center;
      const hit={id:this.hitFxSerial=(this.hitFxSerial??0)+1,actual,targetId:target.id,
        extent:Math.max(body.high-body.low,body.radius*2),radius:body.radius,surface:at===contact,
        ...(p?.mode==='stake'&&source?.xyz?{stake:worldPoint(source.xyz)}:null),...this.blowReceipt(direct,p,source,target)};
      if(this.enemyGroup?.solo===false&&p){
        const flight=this.visualStep?.p;
        if(flight&&flight.id===p.id)this.encounterContacts.add(flight);
        else if(typeof p==='object')this.encounterContacts.add(p);
        hit.owner=p.owner;hit.shot=p.shot;
      }
      this.emit('fx',{name:'worldDamage',...legacy(at),hit});
    }
    // How the blow went in, for the picture only: its way, whose it was and
    // which cut of several. A wave has a way too, but it does not pierce.
    blowReceipt(direct,p,source,target){
      let way=source?.hpxDirection??(direct&&p?.xyz?{x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz}:null);
      const swung=!way&&direct&&(p?.stroke||p?.mode==='warriorRing')&&this.unit(p.owner);
      if(swung)way=sub(this.aimWorld(target),this.aimWorld(swung));
      // Of many spirits closing on one place, the last one carries the weight.
      const closing=!way&&p?.mode==='convergeSpirit'&&p.xyz&&!this.b.projectiles.some(q=>q.id!==p.id&&q.shot===p.shot&&q.mode===p.mode);
      if(closing)way=sub(this.aimWorld(target),p.xyz);
      // Threads are drawn back to the one who holds them, all in one pull.
      if(!way&&source?.drawn)return {direction:source.drawn,blow:{shot:this.b.shot,direct:true,closing:true}};
      if(!way)return null;
      // Two blades that meet in one body close on it.
      const shut=p?.scissor?.mark?.id===target.id;
      const reel=p?.mode==='bladePull'?-1:1,ring=p?.mode==='warriorRing';
      return {direction:{x:way.x*reel,y:way.y*reel,z:way.z*reel},blow:{skill:p?.skill,owner:p?.owner,shot:p?.shot,
        direct:!!direct,...(p?.stroke?{stroke:p.stroke}:null),...(ring?{ring:true}:null),...(closing||shut?{closing:true}:null),
        // One dash or one ground blade through several: each body it goes through is its own blow.
        ...((p?.body||p?.mode==='bladeGround')&&p.hit?.length?{pass:p.hit.length}:shut?{pass:2}:null)}};
    }
    hurt(target,amount,owner,direct,source,...rest){
      const sword=source?.skill==='S00'&&!this.previewing;
      const hp=sword?target.hp+target.shield:0,life=target.hp,ward=target.shield;
      const result=super.hurt(target,amount,owner,direct,source,...rest);
      // Held by a ward: no wound, but the blade or the shot did meet something.
      if(!this.previewing&&direct&&target.hp===life&&target.shield<ward){
        const blow=this.blowReceipt(direct,source,rest[0],target),at=rest[0]?.xyz;
        if(blow)this.emit('fx',{name:'worldGuard',...legacy(at?worldPoint(at):this.aimWorld(target)),hit:{targetId:target.id,...blow}});
      }
      if(sword&&target.hp+target.shield<hp)this.impactFx('chip',this.aimWorld(target),source,.40,'#e5d9bb');
      return result;
    }
    worldSphereTarget(u,at,radius){
      const body=this.attackShape(u);
      return (body.parts??[body]).some(part=>{
        const dz=at.z-clamp(at.z,part.low,part.high);
        return flat(at.x-part.x,at.y-part.y,dz)<=radius+part.radius;
      });
    }
    spatialConvergenceCurve(p,curve,index,count){
      const a=curve.start.xyz,b=curve.goal.xyz;
      if(!a||!b)return curve;
      const angle=(index+.21*Math.sin(p.id*17+index))*Math.PI*2/count;
      // Interleave the two halves of the elevation strata without repeating any.
      const stratum=(index%2)*Math.ceil(count/2)+Math.floor(index/2);
      const minSin=Math.sin(20*rad);
      const lift=Math.asin(minSin+(1-minSin)*(stratum+.5)/count);
      const radius=2+(index%4)*.24;
      const spread={x:a.x+radius*Math.cos(angle)*Math.cos(lift),
        y:a.y+radius*Math.sin(angle)*Math.cos(lift),z:a.z+radius*Math.sin(lift)};
      const bend=(index%2?1:-1)*(.83+(index%3)*.21);
      return {...curve,spread:legacy(spread),control:legacy({x:(spread.x+b.x)*.5-Math.sin(angle)*bend,
        y:(spread.y+b.y)*.5+Math.cos(angle)*bend,z:(spread.z+b.z)*.5+.24+(index%3)*.21})};
    }
    spatialConvergencePoint(curve,age){
      const {start,spread,control,goal,duration,delay,outwardRatio}=curve;
      if(!start.xyz||!spread.xyz||!control.xyz||!goal.xyz)return;
      const t=clamp((age-(delay??0))/duration,0,1),out=outwardRatio??.4;
      const phase=t<out?t/out:(t-out)/(1-out),ease=phase*phase*(3-2*phase);
      if(t<out)return legacy(point(start.xyz,spread.xyz,ease));
      const a=point(spread.xyz,control.xyz,ease),b=point(control.xyz,goal.xyz,ease);
      return legacy(point(a,b,ease));
    }
    chainExit(p,exclude){
      if((p.chain??0)>=Math.round(1+4*((p.skillRank??1)-1)/7))return false;
      const owner=this.unit(p.owner),at=p.xyz,candidates=[];
      for(const target of this.b.units){
        if(target===exclude||!this.guidanceTarget(owner,target,false,p)||p.hit.includes(target.id))continue;
        const aim=this.aimWorld(target),d=sub(aim,at),distance=flat(d.x,d.y,d.z);
        if(distance<.02||distance>C.CHAIN_ARROW_REACH/scale)continue;
        if(!collision.sweep(at,aim,0))candidates.push({d,distance,id:target.id});
      }
      candidates.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
      if(!candidates.length)return false;
      const dir=unitVector(candidates[0].d),v=Math.min(900/scale,flat(at.vx,at.vy,at.vz));
      return {x:dir.x*v,y:dir.y*v,z:dir.z*v};
    }
    spatialChainArrow(p){
      const next=this.impactContact?.hpxOutgoing;
      if(!next)return false;
      Object.assign(p.xyz,{vx:next.x,vy:next.y,vz:next.z});
      p.vx=p.xyz.vx*scale;p.vy=p.xyz.vy*scale;p.damage*=.72;p.chain=(p.chain??0)+1;p.autonomous=true;
      this.skillSound('chain',p.owner,p.skill,p.shot,String(p.chain),false,undefined,{ordinal:p.chain});
      return true;
    }
    splitRain(p,contact){
      if(p.worldArrow!=='split')return super.splitRain(p,contact);
      const at=p.xyz,owner=this.unit(p.owner);
      const velocity={x:at.vx,y:at.vy,z:at.vz},normal=contact?.worldSurface?.normal;
      const outward=d=>{const inward=normal?d.x*normal.x+d.y*normal.y+d.z*normal.z:0;return inward<0?add(d,normal,-2*inward):d;};
      const release=normal?add(at,normal,.045):at,frame=directionFrame(outward(velocity));
      const skill=C.SKILLS[p.skill],policy=C.spatialChildPolicy(primary(skill),'seekChild');
      const targets=this.previewing&&!this.verifyingEnemyShot?[]:this.b.units.filter(t=>this.guidanceTarget(owner,t)).map(t=>{
        const aim=this.aimWorld(t),d=sub(aim,at);return {t,aim,distance:flat(d.x,d.y,d.z)};
      }).filter(q=>q.distance<=8&&!collision.sweep(release,q.aim,0)).sort((a,b)=>a.distance-b.distance||a.t.id.localeCompare(b.t.id));
      const beforeSplit=this.b.projectiles.length;
      if(!this.previewing||this.verifyingEnemyShot)for(let i=0;i<7;i++){
        const d=outward(i===0?frame.d:spreadDirection(frame,(i-1)*Math.PI/3,45*rad));
        const origin=add(release,d,.065);
        if(collision.solidAt(origin)||collision.sweep(release,origin,0))continue;
        const speed=Math.max(7.5,flat(velocity.x,velocity.y,velocity.z));
        const child={...p,id:this.b.nextId++,mode:'seekChild',worldArrow:'seek',age:0,child:true,
          autonomous:true,secondary:false,maxAge:4,hit:[],targetId:targets[i%targets.length]?.t.id};
        this.setWorldFlight(child,policy,origin,{vx:d.x*speed,vy:d.y*speed,vz:d.z*speed},0,0);
        child.trail=[this.flightPoint(child)];this.b.projectiles.push(child);
      }
      if(!this.previewing&&this.b.projectiles.length>beforeSplit&&
        !this.skillSound('split',p.owner,p.skill,p.shot))this.emit('sound',{name:'split'});
      this.remove(p);
    }
    stepWorldOrbit(p,dt){
      const at=p.xyz,owner=this.unit(p.owner);
      if(!owner||owner.dead||p.age>4)return this.remove(p);
      const velocity=q=>({x:q.vx,y:q.vy,z:q.vz}),a=p.worldOrbit.frame??directionFrame(velocity(at));
      const next=this.advanceProjectile(p,dt),b=transportedFrame(velocity(next.xyz),a);
      const limit=collision.bounds;
      if(next.xyz.x<limit[0]||next.xyz.y<limit[1]||next.xyz.x>limit[2]||next.xyz.y>limit[3]||next.xyz.z< -2)
        return this.remove(p);
      if(!p.worldOrbit.frame)this.skillSound('revolve',p.owner,p.skill,p.shot);
      p.worldOrbit.frame=b;
      const age=p.age;
      this.recordWorldSkillFlight(p,next.xyz,dt);
      // The carrier defines the orbit center and does not collide. Each blade
      // still stops independently at its first terrain contact.
      if(this.previewing&&!this.verifyingEnemyShot)return;
      const damage={...p,autonomous:true,hpxVolleyCount:p.orbit.blades.length},policy=this.policyFor(p),radius=.071;
      const segments=[];
      let cluster;
      for(const [index,blade] of p.orbit.blades.entries()){
        if(blade.blocked)continue;
        const tail=orbitWorldPoint(at,a,blade,age,scale),head=orbitWorldPoint(next.xyz,b,blade,p.age,scale);
        const bounds=sweptBounds(tail,head,radius);
        cluster=cluster?extendBounds(cluster,bounds):{...bounds};
        segments.push({blade,index,tail,head,bounds});
      }
      const gather=()=>this.b.units.filter(target=>!dead(target)&&target.id!==p.owner&&
        this.attackAllows(target,p.owner,damage)&&intersects(cluster,this.actorCollisionGeometry(target,policy).bounds));
      let candidates=cluster?gather():[];
      for(const {blade,index,tail,head,bounds} of segments){
        const contact=collision.sweep(tail,head,.044),end=contact??head;
        if(this.onWorldFlight){
          this.onWorldFlight(p,tail,at.life,'orbit'+index);
          this.onWorldFlight(p,end,at.life+dt*(contact?.t??1),'orbit'+index,!!contact);
        }
        let changed=false;
        for(const target of candidates){
          if(dead(target)||!this.attackAllows(target,p.owner,damage)||
             (blade.hits[target.id]??0)>=2||p.age-(blade.lastHits[target.id]??-10)<.28)continue;
          const geometry=this.actorCollisionGeometry(target,policy);
          if(!intersects(bounds,geometry.bounds))continue;
          const hit=this.projectileContact(tail,end,target,radius,geometry.body,policy,geometry);
          if(!hit)continue;
          blade.hits[target.id]=(blade.hits[target.id]??0)+1;blade.lastHits[target.id]=p.age;
          this.hurt(target,p.damage,p.owner,true,damage,{...legacy(hit),hpxSlot:index,hpxDirection:sub(head,tail)});
          changed=true;
        }
        if(changed)candidates=gather();
        if(contact){
          blade.blocked=true;this.emit('fx',{name:'spark',...legacy(contact),color:'#d9dfd8',size:11});
        }
      }
      if(p.orbit.blades.every(blade=>blade.blocked))this.remove(p);
    }
    worldShapeEvent(p,shape,pulseComplete=false){
      if(this.inspectWorldImpact)this.lastWorldImpact={xyz:worldPoint(p.xyz),shape,at:performance.now()};
      const visual=visualOrigin(p);
      // The visual uses the casting snapshot, never a later actor rank.
      this.emit('fx',{name:'worldSkillShape',...legacy(p.xyz),color:p.color,text:JSON.stringify(shape),visual,...(pulseComplete?{pulseComplete:true}:null)});
    }
    cancelWorldSkill(p){
      this.worldShapeEvent(p,{kind:'invalid',at:worldPoint(p.xyz)});
      this.remove(p);
    }
    recordWorldSkillFlight(p,at,dt){
      p.age+=dt;p.flightAge+=dt;
      p.xyz={...p.xyz,...at,life:p.xyz.life+dt};
      Object.assign(p,toLegacy(at));p.vx=at.vx*scale;p.vy=at.vy*scale;
      p.trail.push(this.flightPoint(p));
      if(p.trail.length>24)p.trail.shift();
    }
    worldShapeClear({onShape,onActor}){
      const d=sub(onActor,onShape),length=flat(d.x,d.y,d.z);
      if(length<.0003)return !collision.solidAt(onShape);
      const a=add(onShape,d,Math.min(.15,.0003/length));
      return !collision.solidAt(a)&&!collision.sweep(a,onActor,0);
    }
    worldWaveShape(p,hit){
      const owner=this.unit(p.owner),s=C.SKILLS[p.skill],rank=p.skillRank??1;
      const at=worldPoint(hit?.worldSurface?.point??p.xyz),angle=p.worldWave.heading;
      const boost=C.waveWidth(this,owner,s,p),area=p.castSpec?.area??1,widthScale=p.castSpec?.width??1;
      if(p.skill==='M05')return {kind:'skyColumn',at,radius:p.blast/scale,height:15};
      if(p.skill==='M14'){
        const radius=p.blast/scale,width=C.ringThickness(rank)*boost*widthScale/scale;
        at.z+=.86;
        return {kind:'ringShell',at,radius,width,yaw:Math.PI,pitch:80*rad,startAngle:angle,
          frame:directionFrame({x:1,y:0,z:0})};
      }
      const guide=C.skillGeometry(s,rank,0,0,angle,.5,undefined,undefined,boost);
      if(p.skill==='M03'){
        let velocity=hit?.velocity??{x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz},spread=1;
        if(hit?.worldSurface&&C.gearHas(p,'da_arc')&&C.gearBody(p)){
          const n=hit.worldSurface.normal,dot=velocity.x*n.x+velocity.y*n.y+velocity.z*n.z;
          velocity=add(velocity,n,-2*dot);spread=1.2;
        }
        const frame=directionFrame(velocity),radius=guide.radius/scale;
        return {kind:'arcShell',at:add(at,frame.d,-radius),radius,width:guide.thickness/scale,
          yaw:guide.span*spread*area/2,pitch:(35+20*(rank-1)/7)*rad*area/2,frame};
      }
      const vertices=C.baguaVertices(guide).map(q=>({x:at.x+q.x*area/scale,y:at.y+q.y*area/scale,z:at.z}));
      return {kind:'baguaWall',at,vertices,radius:C.BAGUA_CENTER_RADIUS*area/scale,width:guide.thickness/scale,height:5};
    }
    resolveSkyColumn(p,shape){
      this.worldShapeEvent(p,shape);
      const owner=this.unit(p.owner),{at,radius,height}=shape;
      world.scenery?.burst(this,p,at,radius);
      const candidates=[];
      if(!this.ignoreWorldSkillUnits)for(const target of this.b.units){
        if(!this.guidanceTarget(owner,target,true)||!this.attackAllows(target,p.owner,p))continue;
        const body=this.attackShape(target),parts=body.parts??[body];
        if(parts.some(part=>cylinderContact(at,radius,height,part))){
          candidates.push({target,distance:flat(body.x-at.x,body.y-at.y),z:Math.abs(body.footZ-at.z),body});
        }
      }
      candidates.sort((a,b)=>a.distance-b.distance||a.z-b.z||a.target.id.localeCompare(b.target.id));
      const gear=C.gearHas(p,'da_sky')&&C.gearBody(p);
      for(const [i,{target,distance,body}] of candidates.entries()){
        const head={x:body.x,y:body.y,z:Math.min(at.z+height,body.high+(body.grounded?0:body.radius))};
        this.emit('fx',{name:'lightningBolt',...legacy({...head,z:at.z+height}),xyz2:head,color:'#bccfdf',size:3.4,targetId:target.id,lightningSeed:C.cheonroeVisualSeed(p.id,target.id),impact:{...visualOrigin(p),ordinal:i,...(gear&&i===0?{gear:{fired:true,accent:0xc4e7ff}}:null)}});
        const falloff=1-.58*clamp(distance/radius,0,1);
        this.hurt(target,p.damage*falloff*(gear?(i===0?1.8:.60):1),p.owner,false,p,{...p,xyz:{...head,z:head.z+height},hpxStrike:true});
      }
      this.skillSound('burst',p.owner,p.skill,p.shot);
      this.remove(p);
    }
    resolveWorldSkill(p,shape,hit){
      if(!isWaveShape(shape)){this.remove(p);return;}
      shape={...shape,propagate:true};
      p.worldPulse={version:1,shape,elapsed:0,hits:{},...(hit?.unit&&shape.kind==='arcShell'?{directTarget:hit.unit.id}:null)};
      this.worldShapeEvent(p,shape);
      // The initial formation sound and later hit sounds are independent.
      this.skillSound('burst',p.owner,p.skill,p.shot);
    }
    stepWorldPulse(p,dt){
      const pulse=p.worldPulse,shape=pulse.shape,owner=this.unit(p.owner);
      if(!owner){this.remove(p);return;}
      const plan=wavePlan(shape),from=pulse.elapsed,to=Math.min(plan.duration,from+dt);
      pulse.elapsed=to;
      if(shape.kind==='baguaWall'){
        const beat=t=>Math.floor(4*t/plan.duration);
        if(from===0||beat(from)<beat(to)&&beat(to)<4)this.skillSound('chain',p.owner,p.skill,p.shot,undefined,false,undefined,{ordinal:from===0?0:beat(to)});
      }
      const lines=waveSlices(shape,from,to),shells=shape.kind==='arcShell'?waveShellSlices(shape,from,to):[];
      const clear=contact=>this.worldShapeClear(contact);
      const waveOrigin=shape.kind==='ringShell'?shape.at:shape.kind==='arcShell'?p.xyz:undefined;
      const damage={...p,autonomous:true};
      for(const target of this.ignoreWorldSkillUnits?[]:this.b.units){
        const direct=from===0&&pulse.directTarget===target.id&&shape.kind==='arcShell';
        if(dead(target)||(!direct&&!this.guidanceTarget(owner,target,true))||!this.attackAllows(target,p.owner,damage))continue;
        const body=this.attackShape(target),parts=body.parts??[body];
        // `at` is the accepted contact: its point and the wave's own travel there (segment or radial front).
        const hit=(group,factor,origin=damage,at)=>{
          if(!(factor>0))return;
          const seen=pulse.hits[group]??=[];
          if(seen.includes(target.id))return;
          seen.push(target.id);
          const before=target.hp+(target.shield??0);
          this.hurt(target,p.damage*factor,p.owner,false,origin,at?{...p,hpxContact:at.point,hpxDirection:at.dir}:p);
          const loss=before-target.hp-(target.shield??0);
          if(loss>0&&this.previewing){
            this.worldSkillHits??={};
            this.worldSkillHits[target.id]=(this.worldSkillHits[target.id]??0)+1;
          }
          if(direct&&group==='shell')this.spatialArcInterrupt(target,p,Math.max(0,loss));
        };
        if(shape.kind==='ricochet'){
          const factor=C.gearHas(p,'da_stake')?1+Math.min(.60,shape.reflections*.15):1;
          for(const group of ['outbound','returning']){
            const segments=lines.filter(row=>row.group===group).map(row=>[row.a,row.b]);let at;
            if(segments.length&&parts.some(part=>curveContact(segments,part,shape.width,(c,a,b)=>clear(c)&&(at={point:c.onShape,dir:sub(b,a)}))))hit(group,factor,damage,at);
          }
        }else if(shape.kind==='tetra'){
          const segments=lines.map(row=>[row.a,row.b]);let at;
          if(segments.length&&parts.some(part=>curveContact(segments,part,shape.edgeWidth,(c,a,b)=>(!part.grounded||c.onShape.z>=part.low-shape.edgeWidth*.5)&&clear(c)&&(at={point:c.onShape,dir:sub(b,a)}))))hit('tetra',1,damage,at);
          // Fill faces after their boundary has formed. A full-edge candidate
          // cannot receive the weaker face hit as an extra or replacement.
          if(to>=plan.faceAt&&from<plan.faceAt&&Math.max(0,...parts.map(part=>tetraContact(shape,part,clear)))===.45)hit('tetra',.45);
        }else if(shape.kind==='ringShell'){
          // 파면은 중심에서 구면 껍질까지 번진다. 한 몸은 닿은 쪽 가운데 강한 몫만 받는다.
          const wave=this.resonanceContact(shape,parts,clear);
          if(wave&&wave.time<=to+1e-9)hit('shell',C.resonanceRule[wave.kind],damage,wave);
        }else if(shape.kind==='arcShell'){
          let at;
          if(direct||parts.some(part=>shells.some(slice=>shellContact(slice,part,contact=>clear(contact)&&
             !collision.solidAt(waveOrigin)&&!collision.sweep(waveOrigin,contact.onShape,0)&&(at={point:contact.onShape,dir:sub(contact.onShape,waveOrigin)}))))){
            hit('shell',1,direct?p:damage,at);
          }
        }else if(shape.kind==='baguaWall'){
          const {at,radius,width,height}=shape;
          // A rim is one group; spokes are separate, capped at three nominal
          // line hits across the cast. The center column has its own coefficient.
          for(const row of lines){
            const count=Object.entries(pulse.hits).filter(([g,ids])=>(g==='rim'||g.startsWith('ray'))&&ids.includes(target.id)).length;
            if(count>=3)break;
            let wall;
            if(parts.some(part=>wallContact(row.a,row.b,width,height,part,c=>clear(c)&&(wall={point:c.onShape,dir:sub(c.onShape,at)}))))hit(row.group,1,damage,wall);
          }
          const low=Math.min(height,from*plan.rise),high=Math.min(height,to*plan.rise);
          if(high>low&&parts.some(part=>{
            const base={...at,z:at.z+low},contact=cylinderContact(base,radius,high-low,part);
            return contact&&clear({...contact,onShape:{...at,z:contact.onShape.z}});
          }))hit('center',62/34);
        }
      }
      if(to>=plan.duration-1e-8){
        this.worldShapeEvent(p,shape,true);
        this.remove(p);
      }
    }
    stepWorldSkill(p,dt){
      const state=p.worldSkill,at=p.xyz,owner=this.unit(p.owner);
      if(!owner||p.age>(state.kind==='ricochet'&&state.version===3?12:6)||!Number.isFinite(at.z))return this.cancelWorldSkill(p);
      if(state.kind==='ricochet'){
        if((state.version!==3&&!state.distance)||collision.solidAt(at))return this.cancelWorldSkill(p);
        const forces=this.worldForces(p,ricochetFlight);
        const motion=advanceRicochet(state,at,dt,collision,hit=>{
          this.onWorldFlight?.(p,hit,state.elapsed,undefined,true);
          this.reportWorldContact(p,this.worldHit(hit));
          if(!hit.terminal){
            this.emit('fx',{name:'inkImpact',...legacy(hit),color:'#cbd1cc',size:13,visual:visualOrigin(p)});
            this.skillSound('reflect',p.owner,p.skill,p.shot,`reflection:${state.reflections.length}`);
          }
        },forces);
        this.recordWorldSkillFlight(p,motion.at,motion.elapsed);
        if(motion.invalid||motion.expired)return this.cancelWorldSkill(p);
        if(!motion.done)return;
        const end=worldPoint(p.xyz),vertices=state.vertices,rank=(p.skillRank??1)-1;
        const width=(.30+.20*rank/7)*C.waveWidth(this,owner,C.SKILLS[p.skill],p)*(p.castSpec?.width??1);
        const outbound=state.samples.slice(1).map((point,index)=>[state.samples[index],point]);
        const returnOrigin=this.projectileOrigin(owner,C.SKILLS[p.skill],owner.angle??0,owner.lastPower??.6).xyz;
        this.resolveWorldSkill(p,{kind:'ricochet',width,vertices,outbound,
          returning:collision.freeSegments(end,returnOrigin),returnOrigin,
          reflectionCount:state.reflectionCount,reflections:state.reflections.length,contacts:state.reflections,...(state.terminalContact?{terminalContact:state.terminalContact}:null)});
        return;
      }
      const gravity={x:0,y:0,z:-9.81};
      const move=(q,step)=>integrateWorld(q,{x:q.vx,y:q.vy,z:q.vz},gravity,0,step);
      const outside=q=>q.x<collision.bounds[0]||q.y<collision.bounds[1]||
        q.x>collision.bounds[2]||q.y>collision.bounds[3]||q.z< -18;
      if(!state.split){
        const step=Math.min(dt,state.splitAt-p.age),q=move(at,step),surface=collision.sweep(at,q,0);
        if(surface||outside(q)){
          if(surface)this.recordWorldSkillFlight(p,{...q,...worldPoint(surface)},step*surface.t);
          return this.cancelWorldSkill(p);
        }
        this.recordWorldSkillFlight(p,q,step);
        if(p.age<state.splitAt-1e-8)return;
        state.split=worldPoint(q);
        // 진행 방향을 축으로 한 갈래는 위, 두 갈래는 좌우 아래로 앞을 향해 벌어진다.
        const frame=directionFrame({x:q.vx,y:q.vy,z:q.vz}),pace=flat(q.vx,q.vy,q.vz)*tetra.keep;
        state.children=[90,210,330].map(angle=>{
          const v=add(add(add({x:0,y:0,z:0},frame.d,pace),frame.right,Math.cos(angle*rad)*tetra.spread),frame.up,Math.sin(angle*rad)*tetra.spread);
          return {...state.split,vx:v.x,vy:v.y,vz:v.z};
        });
        this.emit('fx',{name:'inkImpact',...legacy(state.split),color:'#e4e7dd',size:23});
        dt-=step;
        if(dt<=1e-8)return;
      }
      for(const [i,child] of state.children.entries()){
        if(child.landed)continue;
        const next=move(child,dt),hit=collision.sweep(child,next,0);
        if(this.onWorldFlight){
          this.onWorldFlight(p,child,p.xyz.life,'tetra'+i);
          this.onWorldFlight(p,hit??next,p.xyz.life+dt*(hit?.t??1),'tetra'+i,!!hit);
        }
        if(hit){
          state.children[i]={...worldPoint(hit),vx:0,vy:0,vz:0,landed:true};
          this.emit('fx',{name:'inkImpact',...legacy(hit),color:'#e4e7dd',size:15});
        }else if(outside(next))return this.cancelWorldSkill(p);
        else state.children[i]=next;
      }
      this.recordWorldSkillFlight(p,state.children[0],dt);
      if(!state.children.every(child=>child.landed))return;
      const vertices=[state.split,...state.children.map(worldPoint)];
      if(!validTetra(vertices))return this.cancelWorldSkill(p);
      const rank=((p.skillRank??1)-1)/7,boost=C.waveWidth(this,owner,C.SKILLS[p.skill],p);
      this.resolveWorldSkill(p,{kind:'tetra',vertices,edgeWidth:(.35+.20*rank)*C.FULL3D_AREA_SCALE*boost*(p.castSpec?.width??1),faceWidth:(.20+.15*rank)*C.FULL3D_AREA_SCALE*boost*(p.castSpec?.width??1)});
    }
    advanceProjectile(p,dt){
      if(!p.xyz)return super.advanceProjectile(p,dt);
      const at=p.xyz,policy=this.policyFor(p);
      const v={x:p.vx/scale,y:p.vy/scale,z:at.vz};
      const u=this.unit(p.owner);
      let aim,agility;
      const child=p.mode==='seekChild',guided=child||p.mode==='homing';
      if(guided&&p.age>(child?.17:.12)&&!this.inWaterfall(p)){
        const lock=this.seekLock(p,at,v);
        if(lock){
          aim=unitVector(sub(lock,at));
          agility=child?4.8:5.4+.05*(u?.side===0?Math.max(0,(p.skillRank??1)-1):0);
        }
      }else if(!guided&&(guidanceModes.has(p.mode)||p.mode==='return'&&p.returning)){
        const target=p.returning?u:this.unit(p.targetId);
        if(target&&!dead(target)){
          const h=this.aimWorld(target),horizontal=flat(h.x-at.x,h.y-at.y),speed=flat(v.x,v.y);
          if(p.mode==='summonBolt'&&horizontal>.02){
            v.x=(h.x-at.x)/horizontal*speed;v.y=(h.y-at.y)/horizontal*speed;
          }
          const wish=clamp((h.z-at.z)*speed/Math.max(.28,horizontal),-speed,speed);
          const agility=p.mode==='summonBolt'?9:4.2;
          v.z+=(wish-v.z)*Math.min(1,agility*dt);
        }
      }
      const reduced=p.returning||child&&!p.seekLost?.38:1;
      const {acceleration,drag,wind}=this.worldForces(p,policy,reduced);
      const next=aim||p.air?guidedFlight(at,v,acceleration,drag,dt,wind,p.air,aim,agility)
        :integrateWorld(at,v,acceleration,drag,dt);
      let xyz={...at,...next};
      let groundFollowFailed=false;
      // A timed rush whose landing was rejected is now falling. Snapping it
      // back to the same floor each step would keep its vertical speed at zero.
      const driving=p.mode==='warriorDrive'&&p.planar?.seconds<1e6;
      if(p.mode==='bladeGround'||p.mode==='warriorPart'||driving){
        // 지주참의 칼기둥과 달리는 돌진의 발은 지면을 놓치는 순간 끝난다.
        const blade=p.mode==='bladeGround',base=blade?C.groundBladeRule.height*.5:feetOffset,foot=at.z-base;
        const run=flat(xyz.x-at.x,xyz.y-at.y),up=blade?C.groundBladeRule.stepUp:.22+run*.85,down=blade?C.groundBladeRule.stepDown:.30+run*.85;
        const floor=support(xyz.x,xyz.y,foot+up);
        if(floor?.landable&&foot-floor.z<=down&&!world.movement?.waterDepth?.(floor)){xyz.z=floor.z+base;xyz.vz=0;}
        else groundFollowFailed=true;
      }else if(p.equipment?.groundLeft!==undefined){
        const step=.27;
        const floor=support(xyz.x,xyz.y,at.z+step,face=>face.landable);
        if(floor?.landable&&at.z-floor.z<step){xyz.z=floor.z+(p.body?feetOffset:.12);xyz.vz=0;}
        else groundFollowFailed=true;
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
      let apexFraction;
      if(p.worldApex!==undefined&&v.z>0&&xyz.vz<=0){
        const peakTime=aim||p.air?dt*v.z/(v.z-xyz.vz):drag>1e-7?Math.log1p(v.z*drag/-acceleration.z)/drag:v.z/-acceleration.z;
        const elapsed=clamp(peakTime,0,dt);
        apexFraction=elapsed/dt;
        xyz.peak=this.nextWorldApex=(aim||p.air?guidedFlight(at,v,acceleration,drag,elapsed,wind,p.air,aim,agility)
          :integrateWorld(at,v,acceleration,drag,elapsed)).z;
      }
      return {...toLegacy(xyz),vx:xyz.vx*scale,vy:xyz.vy*scale,waterEntered:false,xyz,groundFollowFailed,apexFraction};
    }
    damageSweep(u,a,b,r){
      const shot=this.flightActor;
      const hit=shot?.worldConverge&&shot.mode==='convergeSpirit'
        ?this.projectileContact(synthetic(a),synthetic(b),u,r/scale,this.cachedActorShape(u),this.policyFor(shot))
        :sweepActor(synthetic(a),synthetic(b),this.cachedActorShape(u),r/scale);
      return hit?this.worldHit(hit,u):null;
    }
    damageDistance(u,p){
      if(!p.xyz)return super.damageDistance(u,p);
      const q=this.aimWorld(u);
      return flat(p.xyz.x-q.x,p.xyz.y-q.y,p.xyz.z-q.z)*scale;
    }
    // Key by the live shaft. A split child gets neither its parent's water
    // nor a new field in the battle/save. A piercing arrow keeps its own.
    carryWater(p,a,b){
      const flags=this.b.honroJourney?.flags,prior=this.waterPass?.get(p);
      if(prior===true)return;
      if(prior){
        if(!flags?.[prior.until]){
          if(!inVeil(prior,b))this.waterPass.set(p,true);
          return;
        }
        this.waterPass.delete(p);
      }
      for(const v of veils){
        const r=v.half;
        if(flags?.[v.until]||Math.max(a.z,b.z)<=v.z[0]||Math.min(a.z,b.z)>=v.z[1]||
          Math.max(a.x,b.x)<=Math.min(v.a[0],v.b[0])-r||Math.min(a.x,b.x)>=Math.max(v.a[0],v.b[0])+r||
          Math.max(a.y,b.y)<=Math.min(v.a[1],v.b[1])-r||Math.min(a.y,b.y)>=Math.max(v.a[1],v.b[1])+r)continue;
        if(a.z>v.z[0]&&a.z<v.z[1]&&veilDistance(v,a.x,a.y)<r)continue;
        if(!throughVeil(v,a,b))continue;
        (this.waterPass??=new WeakMap()).set(p,inVeil(v,b)?v:true);
        return;
      }
    }
    commitFlight(p,q){
      const a=p.xyz,b=q.xyz;
      if(p.worldApex!==undefined&&b)p.worldApex=Math.max(p.worldApex,b.z,b.peak??-Infinity);
      if(a?.distanceLimit!==undefined&&b&&b.travelled===undefined){
        q={...q,xyz:{...b,travelled:Math.min(a.distanceLimit,a.travelled+flat(a.x-b.x,a.y-b.y,a.z-b.z))}};
      }
      const contact=p.body&&p.hpxRushVelocity;
      if(contact&&q.xyz)q={...q,xyz:{...q.xyz,vx:contact.x,vy:contact.y,vz:contact.z}};
      delete p.hpxRushVelocity;
      const result=super.commitFlight(p,q);
      if(veils.length&&a&&b&&this.flightActor===p&&!this.previewing&&!p.body&&p.skill.startsWith('A')&&!p.mode.endsWith('Chip'))
        this.carryWater(p,a,p.xyz);
      const owner=p.body&&this.worldBodies&&this.unit(p.owner);
      if(owner&&p.xyz)this.worldBodies.rushPose(owner,p.xyz);
      return result;
    }
    encounterContacts=new WeakSet();
    reportWorldContact(p,h){
      this.onWorldContact?.(p,h);
      if(this.previewing||(this.automatedGroup??this.enemyGroup)?.solo!==false||!this.actionForShot?.(p.shot)||!h.xyz)return;
      this.encounterContacts.add(p);
      this.emit('encounterContact',{kind:h.unit?'contact':'terrain',xyz:h.worldSurface?.point??h.xyz,
        targetId:h.unit?.id,owner:p.owner,shot:p.shot});
    }
    expireAutomatedProjectile(p){
      if(p.body&&p.xyz&&this.worldBodies){
        this.abortRush(p);
        this.remove(p);
      }else super.expireAutomatedProjectile(p);
    }
    remove(p){
      if(p===this.soundingArrow&&!this.previewing){
        this.flightSignal(p,'stop');
        this.soundingArrow=null;
      }
      if(!this.previewing&&(this.automatedGroup??this.enemyGroup)?.solo===false&&this.actionForShot?.(p.shot)&&p.xyz&&
        !p.body&&!p.child&&!p.followup&&!this.encounterContacts.has(p)&&this.b.projectiles.includes(p)){
        this.emit('encounterContact',{kind:'end',xyz:p.xyz,owner:p.owner,shot:p.shot});
      }
      return super.remove(p);
    }
    flightContact(p,h){
      if(h.xyz){
        if(this.worldBodies&&p.body&&h.unit&&!rushThrough.has(p.mode)){
          const owner=this.unit(p.owner),ids=p.hpxBodyHits??=[];
          if(owner&&!ids.includes(h.unit.id)){
            ids.push(h.unit.id);
            const velocity=h.velocity??{x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz};
            const caster=this.actorShape(owner,h.xyz),target=this.actorShape(h.unit);
            const normal=h.worldNormal??unitVector({x:caster.x-target.x,y:caster.y-target.y,z:
              caster.low>target.high?caster.low-target.high:caster.high<target.low?caster.high-target.low:0});
            const response=this.worldBodies.rushContact(owner,h.unit,velocity,normal,{owner:p.owner,skill:p.skill,shot:p.shot},h.xyz);
            if(response)p.hpxRushVelocity=response;
          }
        }
        const visual=this.visualStep;
        if(visual?.p===p)this.onWorldFlight?.(p,h.xyz,visual.t+visual.dt*clamp(h.t??1,0,1),undefined,true);
        if(this.inspectWorldImpact)this.lastWorldImpact={xyz:h.xyz,at:performance.now()};
        this.reportWorldContact(p,h);
        if(C.SKILLS[p.skill]?.cls==='archer'&&(h.unit||h.terrain)){
          const surface=h.worldSurface;
          const tint=h.unit?'#e1cbb5':/wood|bridge|roof|deck/i.test(surface?.kind+' '+surface?.id)?'#d4b28a':'#e1dfd5';
          this.impactFx('chip',surface?.point??h.xyz,p,p.mode==='ironChip'?.23:.34,tint,surface?.normal);
        }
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
      if(zone.kind==='fire'&&this.unit(zone.owner)?.honroMonsterVariant==='burning'&&
          !this.connectedSupport(zone.worldAnchor,this.actorWorld(u)))return false;
      const q=this.actorShape(u);
      return zone.worldAnchor.z>=q.low-q.radius-.5&&zone.worldAnchor.z<=q.high+q.radius+.5;
    }
    spatialMeleeAllows(owner,target){
      const a=this.actorShape(owner),b=this.actorShape(target);
      return a.high+a.radius+.18>=b.low-b.radius&&b.high+b.radius+.18>=a.low-a.radius;
    }
    // The sword band is the cut plane at blade height (swordCutPlane), `half`
    // thick above and below. A pitched slash (elevation, degrees) tilts the
    // plane about its origin: it rises or sinks with reach.
    spatialMeleeContact(owner,target,range,angle,span,elevation=this.previewPitch??owner.meleeAction?.elevation??0){
      const foot=this.actorWorld(owner),body=this.attackShape(target);
      const pitch=clamp(elevation||0,-80,80)*rad,lean=Math.tan(pitch);
      const r=range/scale*Math.cos(pitch);
      const origin=this.spinSlashCenter(owner,foot);
      return (body.parts??[body]).some(part=>{
        const dx=part.x-foot.x,dy=part.y-foot.y,d=flat(dx,dy);
        if(d>r+part.radius)return false;
        const heading=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle));
        const ray=span>=2*Math.PI?heading:angle+clamp(delta,-span*.5,span*.5);
        const ux=Math.cos(ray),uy=Math.sin(ray),reach=clamp(dx*ux+dy*uy,0,r);
        const x=foot.x+ux*reach,y=foot.y+uy*reach;
        const plane=origin.z+reach*lean,bottom=plane-swordCutPlane.half,top=plane+swordCutPlane.half;
        const radius=part.grounded?0:part.radius;
        const low=Math.max(bottom+.001,part.low-radius),high=Math.min(top,part.high+radius);
        if(low>high)return false;
        const offset=flat(x-part.x,y-part.y);
        const clear=z=>{
          const rise=Math.max(part.low-z,z-part.high,0);
          return offset<=Math.sqrt(Math.max(0,part.radius**2-rise**2))+1e-6&&
            !this.sweepTerrain(origin,{x,y,z},0);
        };
        const center=clamp(clamp(plane,part.low,part.high),low,high);
        return clear(center)||clear(Math.min(high,low+.05))||clear(Math.max(low,high-.05));
      });
    }
    spinSlashCenter(owner,a=this.actorWorld(owner)){
      return {...a,z:a.z+swordCutPlane.height};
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
      const speed2=a.vx*a.vx+a.vy*a.vy+a.vz*a.vz;
      if(!speed2||p.directId!==target.id)return false;
      const t=Math.max(0,(dx*a.vx+dy*a.vy+dz*a.vz)/speed2);
      return flat(dx-a.vx*t,dy-a.vy*t,dz-a.vz*t)<=this.actorShape(target).radius*.52;
    }
    attackShape(u,body=this.actorShape(u),projectile=false){
      const identity=actorIdentity(u,this.b.honroStage);
      if(u.dead||identity.hero&&u.side!==1||u.summoned||u.honroObjectiveTarget)return body;
      if(ordinaryAirborneActor(u,this.b.honroStage))body=this.actorShape(u,{x:body.x,y:body.y,z:body.footZ},true);
      if(identity.geometry.legacyAttackProxy){
        const factor=actorBaseScale(u),base=.04,top=clamp(u.h/52,.55,1.92),radius=clamp(u.r/scale*.85,.14,.46);
        const legacy={x:body.x,y:body.y,footZ:body.footZ,radius:radius*factor,
          low:body.footZ+Math.min(base+radius,(base+top)*.5)*factor,
          high:body.footZ+Math.max(top-radius,(base+top)*.5)*factor};
        body={...body,parts:[...(body.parts??[body]),legacy]};
      }
      if(projectile&&air(u)&&!u.groundedByPull){
        const [radius,low,high]=attackAllowance.flying;
        return {...body,parts:(body.parts??[body]).map(part=>({...part,
          radius:part.radius+radius,low:part.low-low,high:part.high+high}))};
      }
      const [width,height]=attackAllowance[actorKind(u)]??attackAllowance.default;
      const grounded=groundedBody(u);
      const floor=grounded&&support(body.x,body.y,body.footZ+.06);
      const plane=floor?.landable?floor.z:body.footZ;
      const parts=(body.parts??[body]).map(part=>{
        const low=part.low+width,high=Math.max(low,part.high+height-width),radius=part.radius+width;
        if(grounded){
          const local=world.elevated&&floor?.kind==='ground'
            ?world.groundSurface(part.x,part.y,floor.level):null;
          return {...part,low:local?.z??plane,high:high+radius,radius:radius*attackAllowance.groundScale,grounded:true};
        }
        return {...part,low,high,radius};
      });
      return {...body,parts};
    }
    projectileContact(from,to,u,radius,body,policy,geometry=this.actorCollisionGeometry(u,policy,body)){
      const normalHit=sweepActor(from,to,geometry.body,radius);
      if(!geometry.extended)return normalHit;
      let extended;
      for(const part of geometry.extended.parts){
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
      return {...at,t:h.t,n:{x:h.normal.x,y:h.normal.y},worldNormal:h.normal,unit:u,
        ...(u?{}:{terrain:wall(h),worldSurface:h})};
    }
    collision(a,b,r,owner,hit=[],units=true,skip=[],terrain=true,projectile=false,attack){
      const p=attack??this.flightActor,policy=projectile&&p?this.policyFor(p):null;
      if(terrain&&p?.launchObstruction&&p===a&&p===this.flightActor){
        const obstruction={...p.launchObstruction,t:0};
        delete p.launchObstruction;
        const {vx:x,vy:y,vz:z}=p.xyz;
        return {...this.worldHit(obstruction),velocity:{x,y,z}};
      }
      const from=a.xyz??(p?.xyz&&flat(a.x-p.x,a.y-p.y)<.001?p.xyz:synthetic(a)),to=synthetic(b);
      const radius=(policy?.radius??r/scale);
      const passed=p?.hpxPassedSolids;
      const filter=skip.length||passed?.length?(face=>!skip.includes(face.id)&&!passed?.includes(face.surfaceId)):undefined;
      let contact=terrain&&(!policy||policy.stopper===1||policy.stopper===2)?this.sweepTerrain(from,to,radius,filter):null;
      if(projectile&&p&&!p.body&&(!policy||policy.stopper===1||policy.stopper===2)){
        for(const screen of [this.screenContact(from,to,radius,owner),this.b.screens?.length&&this.bladeScreenContact(from,to,radius,p)])
          if(screen&&(!contact||screen.t<contact.t))contact=screen;
      }
      let target,corpse;
      if(units&&(!policy||policy.stopper===1||policy.stopper===3)){
        const bounds=sweptBounds(from,to,radius);
        const physical=this.worldBodies&&projectile&&p&&corpseStopsProjectile(p);
        for(const u of this.b.units){
          if(u.id===owner||hit.includes(u.id))continue;
          const downed=u.dead&&physical&&!u.summonDismissed&&!u.hpx?.removed&&!u.eaterCapturedBy&&!u.honroMonsterState?.mergedInto&&!u.honroMonsterState?.attachedTo;
          if(!downed&&(dead(u)||!this.attackAllows(u,owner,attack))||p?.echoSource&&this.allegiance(u)===0)continue;
          const geometry=this.actorCollisionGeometry(u,policy);
          if(!intersects(bounds,geometry.bounds))continue;
          const q=this.projectileContact(from,to,u,radius,geometry.body,policy,geometry);
          if(q&&(!contact||q.t<contact.t-1e-8)){contact=q;target=downed?undefined:u;corpse=downed?u:undefined;}
        }
      }
      if(!contact)return null;
      const result=this.worldHit(contact,target??corpse);
      if(contact.screen){result.screen=contact.screen;delete result.terrain;delete result.worldSurface;}
      if(corpse){result.corpse=corpse;delete result.unit;}
      if(a.xyz&&b.xyz&&Number.isFinite(a.xyz.vz)&&Number.isFinite(b.xyz.vz)){
        const t=contact.t;
        if(b.xyz.windDose!==undefined){
          const initial=a.xyz.windDose??0;
          result.xyz.windDose=initial+(b.xyz.windDose-initial)*t;
        }
        result.velocity={x:a.xyz.vx+(b.xyz.vx-a.xyz.vx)*t,y:a.xyz.vy+(b.xyz.vy-a.xyz.vy)*t,z:a.xyz.vz+(b.xyz.vz-a.xyz.vz)*t};
      }
      return result;
    }
    spatialRushContact(u,target,a,b){
      const from=synthetic(a),to=synthetic(b),body=this.cachedActorShape(target);
      if(this.worldBodies){
        const moving=this.actorShape(u,from),d=sub(to,from);
        let first;
        for(const p of moving.parts??[moving])for(const q of body.parts??[body]){
          const hit=sweepCapsule(from,to,{x:q.x-(p.x-from.x),y:q.y-(p.y-from.y),
            low:q.low-(p.high-from.z),high:q.high-(p.low-from.z),radius:q.radius},p.radius);
          if(hit&&(!first||hit.t<first.t)&&d.x*hit.normal.x+d.y*hit.normal.y+d.z*hit.normal.z< -1e-8)first=hit;
        }
        return first?{...this.worldHit(first,target),worldNormal:first.normal}:null;
      }
      const radius=clamp(u.r/scale*.8,.18,.43),upper=Math.max(radius,.86);
      const hitAt=height=>sweepActor({...from,z:from.z+height},{...to,z:to.z+height},body,radius);
      const lowerHit=hitAt(radius),upperHit=hitAt(upper);
      const lower=lowerHit&&(!upperHit||lowerHit.t<=upperHit.t),hit=lower?lowerHit:upperHit;
      return hit?this.worldHit({...hit,z:hit.z-(lower?radius:upper)},target):null;
    }
    carrySweep(p,a,end){
      if(!this.worldBodies||!p.xyz)return super.carrySweep(p,a,end);
      const owner=this.unit(p.owner);
      if(!owner)return;
      const contacts=[];
      for(const u of this.b.units){
        if(dead(u)||u.id===owner.id||p.hit.includes(u.id)||!this.attackAllows(u,p.owner,p))continue;
        const hit=this.spatialRushContact(owner,u,{xyz:p.xyz},end);
        if(hit)contacts.push({u,hit});
      }
      contacts.sort((a,b)=>a.hit.t-b.hit.t||a.u.id.localeCompare(b.u.id));
      for(const {u,hit} of contacts){
        p.hit.push(u.id);
        this.hurt(u,p.damage,p.owner,true,p,hit);
        this.fx('slash',u.x,u.y-u.h*.5,p.color,70);
        if(u.dead||u.side===owner.side||u.side===2||u.fixed||u.carriedBy!==undefined)continue;
        u.carriedBy=p.id;u.jumping=false;delete u.moveTarget;
        (p.carry??=[]).push(u.id);
      }
    }
    moveCarried(p){
      if(!this.worldBodies||!p.xyz)return super.moveCarried(p);
      const v={x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz},direction=unitVector({x:v.x,y:v.y,z:0});
      p.carry=(p.carry??[]).filter(id=>{
        const u=this.unit(id);
        if(!u)return false;
        const body=this.worldBodies.get(u),at=body.position,to=add(p.xyz,direction,(u.r+24)/scale);
        if(u.dead||this.worldBodies.sweepActor(this.actorShape(u,at),at,to)){
          delete u.carriedBy;
          return false;
        }
        this.worldBodies.place(u,to);
        body.velocity={x:v.x*.28,y:v.y*.28,z:v.z*.28};
        u.hurt=Math.max(u.hurt,.12);
        return true;
      });
    }
    releaseCarried(p){
      if(!this.worldBodies||!p.xyz)return super.releaseCarried(p);
      for(const id of p.carry??[]){
        const u=this.unit(id);
        if(!u)continue;
        delete u.carriedBy;
        u.jumping=false;
      }
      p.carry=[];
    }
    bodyFlightCollision(u,a,b,attack){
      const from=a.xyz??toWorld(a.x,a.y,feetOffset);
      const to=b.xyz??{x:from.x+(b.x-a.x)/scale,y:from.y+(b.y-a.y)/scale,z:from.z};
      const hit=this.worldBodies.sweepActor(this.actorShape(u,from),from,to);
      let first=hit?{...this.worldHit(hit),worldSurface:hit}:null;
      if(attack&&!rushThrough.has(attack.mode)&&!this.ignoreWorldSkillUnits){
        for(const target of this.b.units){
          if(target===u||dead(target)||attack.hit.includes(target.id)||!this.attackAllows(target,u.id,attack))continue;
          const contact=this.spatialRushContact(u,target,{xyz:from},{xyz:to});
          if(contact&&(!first||contact.t<first.t-1e-8))first=contact;
        }
      }
      if(first&&Number.isFinite(from.vz)&&Number.isFinite(to.vz))first.velocity={
        x:from.vx+(to.vx-from.vx)*first.t,y:from.vy+(to.vy-from.vy)*first.t,z:from.vz+(to.vz-from.vz)*first.t};
      return first;
    }
    abortRush(p){
      const u=this.unit(p.owner);
      if(!u)return;
      if(this.worldBodies&&p.xyz){
        u.airborne=false;
        this.worldBodies.landRush(u,worldPoint(p.xyz),{x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz});
        return;
      }
      const at=p.xyz,foot=support(at.x,at.y,at.z+.1);
      const settled=foot?.landable?toLegacy({...at,z:foot.z},world.elevated&&foot):null;
      const valid=settled&&space.legal(settled,u.r,false,this.walkClearance(u))?settled:{x:p.returnX,y:p.returnY-u.h*.5};
      u.x=valid.x;u.y=valid.y+u.h*.5;u.airborne=false;u.jumping=false;u.landing=.24;
      if(world.cte&&valid.surfaceId)u.tvCteSupport=valid;
    }
    landRush(p,h){
      const q=h?.xyz??p.xyz;
      if(h)this.commitFlight(p,{...h,xyz:{...p.xyz,...q,...(h.velocity?{vx:h.velocity.x,vy:h.velocity.y,vz:h.velocity.z}:null)}});
      p.hpxLanding=h?.worldSurface;
      return true;
    }
    settleRush(p,h){
      const n=h.worldSurface?.normal;
      if(n?.z>.4){this.abortRush(p);this.remove(p);return;}
      const q=n?{x:h.xyz.x+n.x*.018,y:h.xyz.y+n.y*.018,z:h.xyz.z+.018}:h.xyz;
      const at=legacy(q);
      at.xyz.peak=h.xyz.peak;
      this.commitFlight(p,at);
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
    summonGround(p,r,airborne,kind){
      if(!p.xyz)return super.summonGround(p,r,airborne);
      const q=p.xyz;
      if(bodiless.has(kind))return {...toLegacy(q),xyz:worldPoint(q)};
      if(airborne){
        const at=toLegacy(q);
        if(world.cte&&(!space.legal(at,r,true)||collision.solidAt(q)||
          collision.sweep(q,{...q,z:q.z+.55},r/scale)))return null;
        return {...at,xyz:worldPoint(q)};
      }
      const s=support(q.x,q.y,q.z+.12);
      if(!s?.landable||q.z-s.z>.5)return null;
      const at=legacy({...q,z:s.z},s);
      return space.legal(at,r)?at:null;
    }
    *blastUnitTargets(x,y,r,owner,body=false,p,provenance){
      if(p?.xyz&&['gourdFire','gourdIce','gourdThunder','spiritBolt','summonBolt','convergeSpirit'].includes(p.mode)){
        const at=this.flightOffset(p,{x,y}).xyz,source={...at,z:at.z+.04},reach=r/scale;
        for(const unit of this.b.units){
          if(dead(unit)||!this.attackAllows(unit,owner,p))continue;
          if(p.directId===unit.id){yield {unit,distance:0,head:legacy(at),equipmentScale:1};continue;}
          const shape=this.attackShape(unit);
          let distance=Infinity,nearest;
          for(const part of shape.parts??[shape]){
            const head={x:part.x,y:part.y,z:clamp(at.z,part.low+.025,Math.max(part.high,part.low+.025))};
            const d=flat(head.x-at.x,head.y-at.y,head.z-at.z);
            if(d>=distance||d>reach+part.radius||this.sweepTerrain(source,head,0))continue;
            distance=d;nearest=head;
          }
          if(nearest)yield {unit,distance:distance*scale,head:legacy(nearest),equipmentScale:1};
        }
        return;
      }
      for(const row of super.blastUnitTargets(x,y,r,owner,body,p,provenance)){
        if((!p||this.spatialEffectAllows(row.unit,p,r))&&(!provenance?.worldAnchor||this.worldZoneAllows(row.unit,provenance)))yield row;
      }
    }
    fx(name,x,y,color,size,text,actorVisual){
      const blast=this.worldBlastFx;
      if(blast?.impact&&x===blast.x&&y===blast.y&&(name==='fireBloom'||name==='frostBloom'||name==='qiBurst'||name==='burst'||name==='ring')){
        const fx=name==='burst'&&blast.frost?'frostBloom':name;
        this.emit('fx',{name:fx,x,y,color,size,text,xyz:blast.xyz,impact:blast.impact});
        return;
      }
      return super.fx(name,x,y,color,size,text,actorVisual);
    }
    blast(x,y,r,damage,owner,body,p,...rest){
      const provenance=rest[1],attachment=provenance?.attached&&this.unit(provenance.attached);
      const anchor=provenance?.worldAnchor&&(attachment?this.aimWorld(attachment):provenance.worldAnchor);
      if((!p?.xyz&&!anchor)||r<=0)return super.blast(x,y,r,damage,owner,body,p,...rest);
      const xyz=p?.xyz?this.flightOffset(p,{x,y}).xyz:worldPoint(anchor),attack=p??provenance;
      if(this.inspectWorldImpact)this.lastWorldImpact={xyz,blast:{at:xyz,radius:r/scale}};
      const prior=this.worldBlastFx;
      const kind=blastVisual(attack.skill,attack.mode),frost=kind==='frost';
      this.worldBlastFx={x,y,xyz,radius:r/scale,frost,impact:kind?{...visualOrigin(attack),kind,radius:r/scale}:null};
      if(kind==='dust'&&p?.xyz&&p.xyz===this.impactWorld&&!this.previewing){
        const sweep=soilSweep(this.impactContact);
        if(sweep)this.worldBlastFx.impact.sweep=sweep;
      }
      try{
        if(this.worldBodies&&(attackProfile(attack.skill).type==='radial'||attack.mode==='meteor')){
          for(const u of this.b.units)if(u.dead&&!u.hpx?.removed&&this.worldSphereTarget(u,xyz,r/scale))
            this.resolvedHit(u,owner,attack.skill,false,attack,{xyz,hpxCorpse:true});
        }
        const result=super.blast(x,y,r,damage,owner,body,p,...rest);
        if(this.sceneryHit?.projectile===attack&&attackProfile(attack.skill).type!=='momentum')this.sceneryHit.burst=true;
        world.scenery?.burst(this,attack,xyz,r/scale);
        return result;
      }
      finally{this.worldBlastFx=prior;}
    }
    finishPlanarFlight(p){
      if(p.xyz&&p.mode==='waveBagua')return this.remove(p);
      return super.finishPlanarFlight(p);
    }
    startWorldGrapple(p,contact){
      const u=this.unit(p.owner),from=this.actorWorld(u),shape=this.actorShape(u,from);
      const n=contact.normal,at=add(contact.point,n,shape.radius+.028);
      if(n.z<.35)at.z-=Math.max(shape.radius,shape.low-from.z);
      const d=sub(at,from),dir=unitVector(d),speed=610/scale,loc=legacy(at);
      p.mode='grappletravel';p.body=true;p.age=0;p.worldGrapple=at;p.returnX=loc.x;p.returnY=loc.y;
      p.vx=dir.x*speed*scale;p.vy=dir.y*speed*scale;
      u.airborne=true;
      this.commitFlight(p,{...legacy(from),xyz:{...p.xyz,...from,mode:p.mode,life:0,vx:dir.x*speed,vy:dir.y*speed,vz:dir.z*speed}});
      this.emit('fx',{name:'line',...legacy(from),xyz2:at,color:p.color,size:20});
    }
    stepWorldGrapple(p,dt){
      const u=this.unit(p.owner);
      if(!u||u.dead){if(u)u.airborne=false;this.remove(p);return;}
      const from=p.xyz,goal=p.worldGrapple??toWorld(p.returnX,p.returnY),v={x:from.vx,y:from.vy,z:from.vz};
      const distance=flat(goal.x-from.x,goal.y-from.y,goal.z-from.z),span=flat(v.x,v.y,v.z)*dt;
      const fraction=span>0?Math.min(1,span/Math.max(.001,distance)):1;
      const next={...from,...point(from,goal,fraction),life:from.life+dt};
      const hit=this.bodyFlightCollision(u,{xyz:from},{xyz:next},p);
      this.commitFlight(p,hit?{...hit,xyz:{...next,...hit.xyz}}:{...legacy(next),xyz:next});
      if(hit||fraction===1||next.life>=2.6){
        if(hit)this.flightContact(p,hit);
        this.bodyFinish(p,hit);
      }
    }
    lodgeCharm(p,h){
      const target=h.unit,surface=h.worldSurface;
      if(surface?.kind==='prop'&&world.collision.removed(surface.id))return;
      const normal=surface?.normal??h.worldNormal;
      if(!normal||flat(normal.x,normal.y,normal.z)<.5)return;
      const xyz=worldPoint(surface?.point??h.xyz);
      const attachment={kind:'charm',model:'charm',id:p.id,owner:p.owner,skill:p.skill,shot:p.shot,
        round:this.b.round,normal:worldPoint(normal),target:target?.id,scenery:surface?.kind==='prop'?surface.id:undefined,surface:surface?.surfaceId??surface?.id,
        terrain:this.b.terrain.find(t=>t.id===h.terrain?.id)?.id};
      if(target&&this.worldBodies){
        const at=this.actorWorld(target),heading=corpseHeading(target,this.b.hpxClock?.time);
        const length=flat(heading.x,heading.y)||1;
        const dx=heading.x/length,dy=heading.y/length;
        const local=v=>({x:v.x*dy-v.y*dx,y:v.x*dx+v.y*dy,z:v.z});
        attachment.anchorPoint=local(sub(xyz,at));
        attachment.localNormal=local(normal);
        const lodged=this.worldBodies.get(target).lodged??=[];
        if(!lodged.some(r=>(r.attachment??r.arrow).id===p.id))lodged.push({attachment,xyz});
      }else if(surface){
        const lodged=this.b.lodgedTerrain??=[];
        if(!lodged.some(r=>r.attachment.id===p.id))lodged.push({attachment,xyz});
      }
    }
    impact(p,h){
      if(h.screen){this.commitFlight(p,h);return super.impact(p,h);}
      if(h.worldSurface?.kind==='cord'){
        const holder=this.unit(h.worldSurface.id.slice(5)),w=holder?.honroMonsterWindup;
        if(!this.previewing&&w?.screen&&++w.screen.cut>=C.CORD_SCREEN_CUTS){
          delete w.screen;this.message(`${holder.name} · 늘어뜨린 줄이 끊어졌다`);
        }
        // Loose cords stop a throw where it meets them. Only what bursts still bursts.
        if(this.policyFor(p)?.terminal==='burst')return this.resolveContact(p,h);
        this.commitFlight(p,h);this.flightContact(p,h);
        this.fx('spark',p.x,p.y,'#5b5462',18);this.skillSound('block',p.owner,p.skill,p.shot);
        this.remove(p);return;
      }
      if(!world.scenery||this.previewing||!p.xyz||!h.worldSurface)return this.resolveContact(p,h);
      // A terminal direct hit can synchronously call blast(). Resolve that receipt once.
      const previous=this.sceneryHit,contact=this.sceneryHit={projectile:p,burst:false};
      const incoming=p.skill&&attackProfile(p.skill).type==='momentum'?{...p,xyz:{...p.xyz}}:p;
      if(p.mode==='pierce'&&p.pierces>=piercePasses(p.skillRank))incoming.hpxEquipmentImpulse=C.gearAttackImpulse?.(p);
      try{
        const result=this.resolveContact(p,h);
        if(!contact.burst){
          if(incoming.mode==='pierce')h.hpxStopped=p.pierces===incoming.pierces;
          world.scenery.strike(this,incoming,h);
        }
        return result;
      }finally{this.sceneryHit=previous;}
    }
    resolveContact(p,h){
      if(!p.xyz)return super.impact(p,h);
      const before=p.xyz,oldBounce=p.bounces;
      if(p.worldApex!==undefined&&this.nextWorldApex!==undefined&&h.velocity?.z<0)
        p.worldApex=Math.max(p.worldApex,this.nextWorldApex);
      this.commitFlight(p,h);
      if(h.velocity)p.xyz={...p.xyz,vx:h.velocity.x,vy:h.velocity.y,vz:h.velocity.z};
      if(this.worldBodies&&p.mode==='grapple'&&h.worldSurface)return this.startWorldGrapple(p,h.worldSurface);
      const canPierce=p.mode==='pierce'&&p.pierces<piercePasses(p.skillRank),solid=h.worldSurface;
      if(canPierce&&solid?.kind==='prop'&&['wood','wetWood'].includes(solid.material)){
        const direction=unitVector({x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz});
        const from=add(solid.point,direction,.003),to=add(from,direction,90/scale);
        const accepts=face=>face.surfaceId===solid.surfaceId;
        const exit=collision.sweep(from,to,0,accepts);
        if(exit&&!collision.solidAt(add(exit.point,direction,.003),accepts)){
          this.flightContact(p,h);
          (p.hpxPassedSolids??=[]).push(solid.surfaceId);
          p.pierces++;p.damage*=.88;
          this.stepContact=h;
          return;
        }
      }
      if(h.corpse){
        const target=h.corpse;
        if(attackProfile(p.skill).type!=='radial')this.resolvedHit(target,p.owner,p.skill,true,p,{...h,hpxCorpse:true});
        if(C.SKILLS[p.skill]?.cls==='archer'){
          p.hit.push(target.id);
          if(canPierce){this.flightContact(p,h);p.pierces++;p.damage*=.88;this.stepContact=h;return;}
          if(p.mode==='return'&&p.hit.length===1){this.flightContact(p,h);this.stepContact=h;return;}
        }
      }
      if(p.mode==='ringArrow')return this.unspoolRing(p,h);
      if(p.worldWave&&['waveArc','waveBagua','gourdSky'].includes(p.mode)){
        this.flightContact(p,h);
        if(p.mode==='gourdSky'){
          if(h.worldSurface?.point)this.commitFlight(p,legacy(h.worldSurface.point));
          p.mode='skyWait';p.xyz={...p.xyz,mode:p.mode,vx:0,vy:0,vz:0};p.vx=p.vy=p.age=0;
          if(!this.skillSound('fracture',p.owner,p.skill,p.shot))this.emit('sound',{name:'ceramic'});
          this.impactFx('sky',p.xyz,p,.62,'#aebecf');
          return;
        }
        return this.resolveWorldSkill(p,this.worldWaveShape(p,h),h);
      }
      if(p.worldFragment&&h.worldSurface)p.worldFragment={normal:worldPoint(h.worldSurface.normal)};
      const receipt=this.impactWorld,contact=this.impactContact;
      if(p.worldArrow==='chain'&&(h.unit||!p.chain))h.hpxOutgoing=this.chainExit(p,h.unit);
      this.impactWorld=p.xyz;this.impactContact=h;
      const charm=charmModes.has(p.mode)&&(!h.unit||this.attackAllows(h.unit,p.owner,p));
      const startCount=this.b.projectiles.length;
      const previousStake=this.b.stakes?.at(-1);
      try{super.impact(p,h);}
      finally{this.impactWorld=receipt;this.impactContact=contact;}
      if(p.mode==='summonSew'&&h.worldSurface)this.anchorThread(p,h);
      const placed=this.b.stakes?.at(-1);
      if(placed?.xyz&&placed!==previousStake)this.impactFx('stake',placed.xyz,p,.68,'#d0bc91',placed.normal);
      if(!this.b.projectiles.includes(p)){
        if(charm&&!this.previewing&&h.xyz&&(h.unit||h.worldSurface))this.lodgeCharm(p,h);
        if(!this.previewing&&p.skill.startsWith('A')&&!p.body&&!p.mode.endsWith('Chip')&&h.xyz&&(h.unit||h.corpse||h.worldSurface)){
          const surface=h.worldSurface, target=h.unit??h.corpse;
          const velocity=h.velocity??{x:before.vx,y:before.vy,z:before.vz};
          // Rock already receives a sharp chip effect. Wooden and earthen
          // surfaces, and actual terminal body contacts, can carry the arrow.
          if(!(surface?.kind==='prop'&&world.collision.removed(surface.id))&&flat(velocity.x,velocity.y,velocity.z)>.05&&
            (target||!['rock','cliff','water','riverbed'].includes(surface?.kind))){
            const at=surface?.point??h.xyz;
            const model=seoloArrowForm(C.SKILLS[p.skill]);
            const terrain=this.b.terrain.find(t=>t.id===h.terrain?.id);
            const attachment={kind:'arrow',id:p.id,owner:p.owner,round:this.b.round,
              model,velocity,scenery:surface?.kind==='prop'?surface.id:undefined,target:target?.id,actorAt:target?this.actorWorld(target):null,
              terrain:terrain?.id};
            const event={name:'arrowLodged',...legacy(at),arrow:attachment};
            if(!target&&this.waterPass?.get(p)===true&&surface.normal&&['dirt','path','wood'].includes(surface.material)&&
              !veils.some(v=>!this.b.honroJourney?.flags?.[v.until]&&inVeil(v,at)))event.wetNormal=surface.normal;
            if(target&&this.worldBodies){
              const lodged=this.worldBodies.get(target).lodged??=[];
              const arrows=lodged.filter(row=>row.attachment?.kind!=='charm');
              if(!target.dead&&arrows.length>=4)lodged.splice(lodged.indexOf(arrows[0]),1);
              lodged.push({attachment,xyz:event.xyz});
            }
            this.emit('fx',event);
          }
        }
        return;
      }
      if(this.flightActor===p&&h.xyz&&h.t>=0&&h.t<1)this.stepContact=h;
      const surface=h.worldSurface;
      const bounceNormal=surface?.normal??(p.skill==='M02'&&h.unit?h.worldNormal:null);
      if(bounceNormal&&p.bounces>oldBounce){
        if(p.skill==='M02')this.impactFx('chip',surface?.point??p.xyz,p,.43,'#b7e4ef',bounceNormal);
        const legacyHeading=Math.atan2(p.vy,p.vx);
        const v=h.velocity??{x:before.vx,y:before.vy,z:before.vz},n=bounceNormal;
        const approach=v.x*n.x+v.y*n.y+v.z*n.z;
        const retention=p.skill==='M02'?(h.unit?.72:.64):p.skill==='M11'?.89:.84;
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
        h.hpxOutgoing={x:velocity.vx,y:velocity.vy,z:velocity.vz};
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
      if(this.previewing&&type!=='fx')return;
      if(this.previewing&&extra.name!=='worldSkillShape'&&extra.name!=='skillGeometry')return;
      if(type==='fx'&&extra.name==='swordCut'&&!this.previewing){
        const flight=this.flightActor,cast=extra.cutOrigin;
        const owner=cast?this.unit(cast.owner):this.b.units.find(u=>Math.abs(u.x-extra.x)<.01&&Math.abs(u.y-u.h*.5-extra.y)<.01)
          ??(flight?.body?this.unit(flight.owner):undefined);
        if(owner&&Number.isFinite(extra.size)&&extra.size>0){
          const landing=flight?.body&&flight.owner===owner.id&&extra.y2!==3;
          const foot=landing?(this.stepContact?.xyz??flight.xyz):this.actorWorld(owner);
          const v=landing?flight.xyz:null;
          const angle=v&&flat(v.vx,v.vy)>.1?Math.atan2(v.vy,v.vx):-owner.angle*rad;
          const arc=extra.text?JSON.parse(extra.text):{angle,span:extra.y2===3?Math.PI*1.40:Math.PI*.81};
          const skill=cast?.skill??(landing?flight.skill:owner.meleeAction?.skill??this.b.cast?.skill);
          const sword=actorGeometry(owner,this.b.honroStage).sockets?.markers;
          const marker=sword?.[hwigyeomStroke(skill,owner.meleeAction?.index)];
          const trace=marker?.trace?.map(([x,y,z])=>({
            x:foot.x+Math.sin(arc.angle)*x+Math.cos(arc.angle)*z,
            y:foot.y-Math.cos(arc.angle)*x+Math.sin(arc.angle)*z,
            z:foot.z+y,
          }));
          if(landing&&skill===flight.skill){
            this.actionMarker(owner,{phase:'contact',skill,shot:flight.shot,elapsed:flight.age});
          }
          extra={...extra,xyz:{...foot,z:foot.z+swordCutPlane.height},
            cut:{...arc,radius:extra.size/scale,variant:extra.y2??0,skill,trace,
              pitch:landing?0:(owner.meleeAction?.skill===skill?owner.meleeAction.elevation:0)??0,
              rank:cast?.rank??(landing?flight.skillRank:owner.meleeAction?.visualRank),edgeRank:cast?.edgeRank}};
        }
      }
      if(type==='fx'&&!extra.xyz){
        const visual=extra.actorVisual,target=visual&&this.unit(visual.targetId);
        if(target)extra={...extra,xyz:worldPoint(this.actorWorld(target))};
      }
      if(type==='fx'&&!extra.xyz){
        const q=this.impactWorld??this.flightActor?.xyz;
        if(q&&Number.isFinite(extra.x)&&Number.isFinite(extra.y)
          &&flat(extra.x-toLegacy(q).x,extra.y-toLegacy(q).y)<45){
          const xyz2=Number.isFinite(extra.x2)&&Number.isFinite(extra.y2)?
            {x:q.x+(extra.x2-extra.x)/scale,y:q.y+(extra.y2-extra.y)/scale,z:q.z}:undefined;
          const p=this.flightActor;
          extra={...extra,xyz:worldPoint(q),...(xyz2?{xyz2}:null),
            ...(p&&!extra.visual?{visual:visualOrigin(p)}:null)};
        }
      }
      return super.emit(type,extra);
    }
    conditionalHighlights(owner,p,points,affected){
      const path=points.map(q=>q.xyz).filter(Boolean),at=path.at(-1);
      if(!at)return affected;
      const segments=[];
      let area;
      const segment=(a,b,r)=>{
        const bounds=sweptBounds(a,b,r);
        segments.push({a,b,r,bounds});
        area=area?extendBounds(area,bounds):{...bounds};
      };
      const blast=Math.max(.20,p.blast/scale||0);
      if(p.skill==='S12'||p.skill==='O16'){
        const launch=path[0],spread=C.SPATIAL_ARROW_SPREAD.scatter;
        const orbit=p.skill==='S12'?Math.max(0,...(p.orbit?.blades??[]).map(b=>b.radius*(1+b.mod)/scale))+.071:0;
        for(let i=1;i<path.length;i++){
          const q=path[i];
          const distance=flat(q.x-launch.x,q.y-launch.y,q.z-launch.z);
          const radius=p.skill==='S12'?orbit:.4+Math.min(1.3,distance*.24);
          segment(path[i-1],q,radius);
        }
      }
      if(p.skill==='M13'){
        const rule=C.whirlRule(p.skillRank),area=p.castSpec?.area??1;
        segment({...at,z:at.z+.6},{...at,z:at.z+rule.height*area*.8},rule.radius*area);
      }
      if(p.skill==='O16')segment(at,at,blast);
      if(p.skill==='A15')segment(at,at,8);
      if(!area)return affected;
      const known=new Set(affected),policy=this.policyFor(p);
      for(const target of this.b.units){
        if(known.has(target.id)||target.id===owner.id||target.dead||target.hp<=0||!this.attackAllows(target,p.owner,p))continue;
        const {body,extended,bounds}=this.actorCollisionGeometry(target,policy);
        if(!intersects(area,bounds))continue;
        for(const {a,b,r,bounds:box} of segments){
          if(!intersects(box,bounds))continue;
          const hit=sweepActor(a,b,extended??body,r);
          if(hit&&!this.sweepTerrain(hit,this.aimWorld(target,body),0)){known.add(target.id);break;}
        }
      }
      return [...known];
    }
    predict(u,s,angle,power,target,collect=true,ignoreUnits=false,elevation,spec,presentedLaunch){
      const meleeGuide=this.usesHybridAim&&playerCaster(u);
      if(s.mode==='bladeScreen'){
        const rule=C.bladeScreenRule(u.ranks[s.id],power),facing={...u,angle},place=this.placeScreen(facing,rule);
        return {...legacy(place.origin),points:[],affected:[],spatialShape:{kind:'bladeScreen',...place,width:rule.width,height:rule.height,blocks:rule.blocks,from:this.actorWorld(u)}};
      }
      const counter=s.mode==='counterStance';
      if(C.meleeSkill(s)&&(!counter||meleeGuide)){
        const range=counter?C.guardRule(u.ranks[s.id]).radius*scale:C.meleeRange(u,s,power),span=counter?2*Math.PI:C.meleeSpan(u,s,power);
        const at=this.spinSlashCenter(u),heading=-angle*rad;
        const pitch=swordPitch.has(s.id)?(Number.isFinite(elevation)?elevation:this.aimElevation(u,s)?.angle??0):0;
        const cuts=C.swordCuts(s),hits=new Set(),prior=this.previewPitch;
        this.previewPitch=pitch;
        try{
          if(!ignoreUnits&&!counter)for(const cut of cuts)for(const {t} of C.swordTargets(this,u,s,cut,range,heading,span,power,
            t=>this.guidanceTarget(u,t,true)&&this.attackAllows(t,u.id)))hits.add(t.id);
        }finally{this.previewPitch=prior;}
        const affected=[...hits],k=C.swordSpanShape(power);
        const planes=s.mode==='meleeCombo'?cuts.map(c=>({roll:c.roll,from:c.from*k,to:c.to*k})):s.mode==='meleeDown'?[{roll:cuts[0].roll,from:cuts[0].from,to:cuts[0].to}]:undefined;
        const spatialShape=meleeGuide?{kind:'meleeSector',at,radius:range/scale,angle:heading,span,conditional:counter,elevation:pitch,
          ...(planes?{planes}:null),...(s.mode==='lifeThrust'?{thrust:C.THRUST.width}:null)}:undefined;
        return {...legacy(at),points:[],affected,unit:affected.includes(target?.id)?target.id:undefined,
          ...(spatialShape?{spatialShape}:null)};
      }
      if(!primary(s)&&s.id!=='M14')return super.predict(u,s,angle,power,target,collect,ignoreUnits);
      return previewFlight(C,this,u,s,angle,power,target,collect,ignoreUnits,elevation,spec,presentedLaunch);
    }
    *aiPredictSteps(u,s,angle,power,target,coarse=true,elevation){
      if(!primary(s)&&s.id!=='M14')return yield* super.aiPredictSteps(u,s,angle,power,target,coarse);
      return yield* previewFlightSteps(C,this,u,s,angle,power,target,false,undefined,true,
        this.enemyAimElevation(u,s,elevation));
    }
    worldShotCandidates(u,s,target,maxPower=1,quick=false){
      const {policy,mobility,speedMin,speedMax}=this.worldLaunchModel(u,s);
      const a=this.aimWorld(u),body=this.cachedActorShape(target),b=this.aimWorld(target,body);
      const bearing=Math.atan2(a.y-b.y,b.x-a.x)/rad;
      if(!policy)return [{angle:bearing,power:Math.min(.58,maxPower)}];
      const minimum=u.side===0&&!u.summoned?0:.08;
      if(maxPower<minimum)return [];
      const stride=speedMax-speedMin;
      const cap=clamp(maxPower,minimum,1),pitch=policy.altitude*rad;
      const minSpeed=speedMin+stride*minimum,maxSpeedAllowed=speedMin+stride*cap;
      const direct=!mobility&&policy.type==='A'&&['impact','pierce'].includes(policy.reaction)
        &&['resolve','burst'].includes(policy.terminal);
      const sample=(angle,power)=> {
        const origin=this.projectileOrigin(u,s,angle,power,policy.altitude);
        return {origin,...this.worldForces({...origin,wind:s.wind,gravityScale:s.gravity,skill:s.id,mode:s.mode},policy)};
      };
      const defaultPower=clamp(.58,minimum,cap),initial=sample(bearing,defaultPower);
      const posed=!!initial.origin.launchState;
      if(direct&&!this.b.fields.length&&!this.b.drafts.length&&!this.b.physics?.regions?.length){
        const {f,g}=flightTerms(12,initial.drag);
        const range=maxSpeedAllowed*Math.cos(pitch)*f+Math.hypot(initial.acceleration.x,initial.acceleration.y)*g;
        const splash=policy.terminal==='burst'?this.effective(s,u).radius/scale:0;
        const reach=(body.parts??[body]).reduce((max,q)=>Math.max(max,flat(b.x-q.x,b.y-q.y)+q.radius),0);
        if(flat(b.x-initial.origin.xyz.x,b.y-initial.origin.xyz.y)>range+splash+reach+policy.radius+.7)return [];
      }
      const points=policy.stopper===2&&policy.terminal==='burst'
        ?[{...b,z:body.footZ+.04},b]:[b,{...b,z:body.low},{...b,z:body.high}];
      const solve=(goal,launch,altitude=pitch)=>{
        const answer=inverseBallistics(sub(goal,launch.origin.xyz),launch.acceleration,launch.drag,altitude,minSpeed,maxSpeedAllowed,12);
        this.onWorldSolve?.(answer.evaluations);
        return answer.solutions[0];
      };
      const candidates=[];
      const solutionPower=speed=>stride>1e-8?clamp((speed-speedMin)/stride,minimum,cap):minimum;
      if(direct){
        // The authored altitude comes first. A flyer whose victim is above or
        // below that fixed line then tries pitches lifted off the sight line.
        const pitches=[undefined];
        if(this.enemyAimElevation(u,s,0)!==undefined){
          const sight=sub(points[0],initial.origin.xyz),line=Math.atan2(sight.z,flat(sight.x,sight.y))/rad;
          for(const lift of [3,9,17,27]){
            const altitude=clamp(line+lift,enemyFlightPitch[0],enemyFlightPitch[1]);
            if(Math.abs(altitude-policy.altitude)>1.5&&pitches.every(q=>q===undefined||Math.abs(q-altitude)>1.5))pitches.push(altitude);
          }
        }
        search:for(const elevation of pitches){
          const altitude=elevation===undefined?pitch:elevation*rad;
          for(const goal of quick?points.slice(0,1):points){
            let solution=solve(goal,initial,altitude);
            if(!solution)continue;
            const angle=-solution.heading/rad;
            // The earlier solve estimated the posed tip for the original yaw and
            // charge. The native replay below verifies the final pair as usual.
            if(posed){
              for(let i=0;i<2&&solution;i++)solution=solve(goal,sample(-solution.heading/rad,solutionPower(solution.speed)),altitude);
            }else if(Math.abs(Math.sin((angle-bearing)*rad))>.001)solution=solve(goal,sample(angle,defaultPower),altitude);
            if(!solution)continue;
            const power=solutionPower(solution.speed);
            const heading=-solution.heading/rad;
            if(this.canAfford(s,u,power)&&!candidates.some(q=>Math.abs(q.power-power)<.025&&Math.abs(q.angle-heading)<.8&&
                Math.abs((q.elevation??policy.altitude)-(elevation??policy.altitude))<1.5))
              candidates.push({angle:heading,power,time:solution.time,...(elevation===undefined?null:{elevation})});
            if(candidates.length>=(quick?1:2))break search;
          }
        }
      }
      if(candidates.length||quick&&direct)return candidates;

      // One representative for an effect with a deadline, or a shot at the
      // edge of a hit volume when none of the sampled points has a free-flight root.
      const d=sub(points[0],initial.origin.xyz),distance=flat(d.x,d.y),horizontal=Math.abs(Math.cos(pitch));
      const duration=power=>{
        const trigger=policy.trigger===undefined?12:(policy.triggerMin??policy.trigger)+
          (policy.trigger-(policy.triggerMin??policy.trigger))*power;
        const speed=speedMin+stride*power,reach=policy.triggerDistance;
        const distanceLimit=reach===undefined?Infinity:(policy.triggerDistanceMin??reach)+
          (reach-(policy.triggerDistanceMin??reach))*power;
        return Math.min(trigger,distanceLimit/Math.max(speed,1e-6));
      };
      let power=defaultPower;
      if(policy.type==='B'){
        let lo=minimum,hi=cap;
        for(let i=0;i<6;i++){
          power=(lo+hi)*.5;
          const {f,g}=flightTerms(duration(power),initial.drag);
          const v=speedMin+stride*power;
          if(v*horizontal*f<flat(d.x-initial.acceleration.x*g,d.y-initial.acceleration.y*g))lo=power;
          else hi=power;
        }
        power=(lo+hi)*.5;
      }else if(direct&&d.z<distance*Math.tan(pitch)){
        power=cap;
      }
      const speed=speedMin+stride*power;
      const representative=launch=>{
        const delta=sub(points[0],launch.origin.xyz);
        const time=Math.min(duration(power),flat(delta.x,delta.y)/Math.max(.01,speed*horizontal));
        const {g}=flightTerms(time,launch.drag);
        const x=delta.x-launch.acceleration.x*g,y=delta.y-launch.acceleration.y*g;
        return {angle:-Math.atan2(y,x)/rad,power,time};
      };
      const candidate=representative(initial);
      return this.canAfford(s,u,power)?[posed?representative(sample(candidate.angle,power)):candidate]:[];
    }
    aiShotOpportunity(u,s,target){
      if(!primary(s)&&s.id!=='M14')return this.worldMeleeAim(u,s,target)?100:-90;
      const first=this.worldShotCandidates(u,s,target,1,true)[0];
      if(!first)return -90;
      if(!primary(s))return 15;
      const origin=this.projectileOrigin(u,s,first.angle,first.power,this.worldLaunchModel(u,s).policy.altitude);
      const b=this.aimWorld(target),a=origin.xyz,q=point(a,b,Math.min(.35,1/Math.max(1,flat(b.x-a.x,b.y-a.y))));
      return origin.launchState?.obstruction||this.sweepTerrain(a,q,0)?-30:45;
    }
    *worldShotSteps(u,s,target,takeProbe=()=>true,maxPower=1,startAt=0){
      if(!primary(s)&&s.id!=='M14'){
        const melee=this.worldMeleeAim(u,s,target);
        return melee&&{...melee,score:1000,reachable:true};
      }
      const b=this.aimWorld(target);
      let best=null;
      const candidates=this.worldShotCandidates(u,s,target,maxPower);
      for(let index=startAt;index<candidates.length;index++){
        const {angle,power,elevation}=candidates[index];
        if(!takeProbe(index))break;
        const h=yield* this.aiPredictSteps(u,s,angle,power,target,true,elevation);
        const hit=h.losses?h.losses.targetDamage>0&&!h.losses.friendlyKill&&
          (!C.smartAim(this)||h.losses.enemyDamage>h.losses.friendlyDamage*1.15):
          h.unit===target.id||h.damage>0;
        const loc=h.xyz,error=hit?0:loc?flat(loc.x-b.x,loc.y-b.y,loc.z-b.z)*scale:Infinity;
        if(hit||!best||error<best.error)best={angle,power,error,hit:h,score:1000-error,reachable:hit,
          ...(elevation===undefined?null:{elevation})};
        if(hit)return best;
        yield;
      }
      return best;
    }
    *searchShot(u,s,target,allowAllyTarget=false,maxPower=1){
      const shot=yield* this.worldShotSteps(u,s,target,()=>true,maxPower);
      if(shot)return shot;
      const a=this.aimWorld(u),b=this.aimWorld(target);
      return {angle:Math.atan2(a.y-b.y,b.x-a.x)/rad,power:maxPower,score:-1e9,reachable:false};
    }
    bestShot(u,s,target){
      if(!primary(s))return super.bestShot(u,s,target);
      // Direct callers can still ask for the same settled answer twice. Combat
      // turns and ally planning use the resumable generator above.
      const a=this.aimWorld(u),b=this.aimWorld(target);
      const stamp=[u.id,target.id,s.id].join('|'),saved=this.aiWorldShot;
      if(saved?.stamp===stamp&&Math.abs(this.b.turnAge-saved.when)<.22&&
          !this.worldAttackStale(u,target,saved.key))return saved.answer;
      const steps=this.worldShotSteps(u,s,target);
      let result=steps.next();
      while(!result.done)result=steps.next();
      this.aiWorldShot={stamp,key:this.worldAttackKey(u,target),when:this.b.turnAge,answer:result.value??{angle:Math.atan2(a.y-b.y,b.x-a.x)/rad,power:0,score:-1e9,reachable:false,hit:{xyz:b}}};
      return this.aiWorldShot.answer;
    }
  };
}
