// The hero alone in an open world, in real time. It keeps every rule of the turn-free
// battle (../realtime.mjs) and adds what a long road needs: a draw that is held on the
// move, time that slackens while it is held, a sway that follows the steps, a run, and
// packs that press harder where the land is harsher.
import {Realtime} from '../realtime.mjs';
import {rests} from './lands.mjs';
import {Chase} from './chase.mjs';

const PLAY=1.5;              // simulation seconds per second, as the campaign's own realtime
const HELD=.86;              // while a shot is being drawn
const PATIENCE=[3.2,4.6];    // s: a draw held longer than this gives the time back
const SPEED={walk:4.7,draw:3.75,run:7.6,chase:5.9}; // metres per real second
const DEBT=3.2;              // s of heavier steps after a 집중 shot, for the turn it cost
// A hunt in the open: how much faster than on a turn's walk each kind comes on. Beasts
// and men with shields catch a hero who backs away drawing; a run just keeps ahead of them.
const HASTE={hound:1.55,boar:1.5,stag:1.55,crow:1.5,bat:1.6,human:1.65,ghost:1.6,shade:1.65,lantern:1.45,dokkaebibul:1.6,
  geuseundae:1.55,mourner:1.45,drowned:1.45,mudCrab:1.55,muyeo:1.4,sealGuard:1.7,sealArcher:1.45,minecart:1.6,waterwheel:1.3};
const STEPS=2.4;              // m a target may have moved since the shot was worked out
const GATHER=1.1;              // s an enemy stays put after a blow even when left behind
const GROUND=1.123;           // what the motor loses between the order and the ground
const WALK=330;               // the build walkSpeed the paces above are written for
const SWAY={yaw:.24,pitch:.15,step:1.6};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);

export class Field extends Realtime {
  constructor(engine,host,hooks){
    super(engine,hooks);
    this.host=host;this.aimWalk=true;this.pace=PLAY;this.held=0;this.sway={yaw:0,pitch:0,gain:0};
    this.quietAt=0;this.press=1;
    this.unit=engine.combat3d?.scale??112.5;
    // Out of a hole that leads to no hearth on foot, the hero is helped back up.
    Object.assign(engine.combat3d,{homes:rests.map(({x,y})=>({x,y})),reachable:undefined});
    // The hero falls and gets up again: the road is never lost, only the way back to it.
    const rules=globalThis.HonroAct5??=new Proxy({},{get:(own,key)=>own[key]??(()=>undefined)}),floor=rules.damageFloor,{hurt}=engine;
    rules.damageFloor=(b,u)=>b===engine.b&&u===this.active&&(u.lastStandUsed||!(u.ranks?.SP05>0))?1:floor?.(b,u)||0;
    engine.hurt=(u,amount,...args)=>{
      if(u===this.active&&(this.down||this.cheat?.immortal))return;
      const out=hurt.call(engine,u,amount,...args);
      if(u.wild&&amount>0)this.rouse(u);
      if(u===this.active&&u.hp<=1&&!this.down&&amount>0)this.fall();
      return out;
    };
    this.pursuit=new Chase(engine);
    const {enemyAction}=engine;
    engine.enemyAction=u=>{
      if(u.awake&&u.side===1&&!u.honroPost&&!u.summoned&&!globalThis.HONRO_CORE.flyingEnemy(u)&&!(u.stun>0)&&
        this.pursuit.drive(u,this.time,this.at,this.strikes(u)*(1-(this.of(u).nearer??0)),engine.simulationStep??1/60))return;
      const out=enemyAction.call(engine,u),c=this.of(u);
      // Looking for a better place is worth a second, not a whole fight.
      if(u.side!==1||engine.worldAttackPlans.get(u)?.phase!=='move')c.seeking=0;
      else if((c.seeking=(c.seeking??0)+(engine.simulationStep??1/60))>1.2){
        c.seeking=0;c.nearer=Math.min(.75,(c.nearer??0)+.2);engine.worldAttackPlans.delete(u);delete u.tvPath;engine.worldBodies.cancelMotion(u);
      }
      return out;
    };
    const {fireFor}=engine;
    engine.fireFor=(u,skill,angle,power,ai,order,target,...rest)=>{
      if(ai&&u.side===1&&target===this.active&&!globalThis.HONRO_CORE.beastKind(u))angle=this.lead(u)??angle;
      if(u.side===1)this.of(u).nearer=0;
      return fireFor.call(engine,u,skill,angle,power,ai,order,target,...rest);
    };
    // No clear shot from here: come closer before looking again.
    const {onEnemyDecision}=engine;
    engine.onEnemyDecision=(u,...args)=>{const c=this.of(u);c.nearer=Math.min(.75,(c.nearer??0)+.2);return onEnemyDecision?.call(engine,u,...args);};
    // A plan made for a hero who has since taken two steps is still a plan.
    const {worldAttackStale}=engine;
    engine.worldAttackStale=(u,target,saved)=>{
      if(target!==this.active)return worldAttackStale.call(engine,u,target,saved);
      const now=engine.worldAttackInputs(u,target),off=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
      return target.dead||now.environment!==saved.environment||off(now.origin,saved.origin)>.4||off(now.aim,saved.aim)>STEPS;
    };
    // People of the valley stand about everywhere; nothing hunts them in place of the hero.
    const {guidanceTarget}=engine;
    engine.guidanceTarget=(owner,u,...args)=>!(owner?.side===1&&u?.side===2&&!u.honroAlly)&&guidanceTarget.call(engine,owner,u,...args);
    // A stride that leaves the ground over a stone is still a stride.
    const {canFireSkill,grounded}=engine;
    engine.grounded=u=>{
      const on=grounded.call(engine,u);
      if(u!==this.active)return on;
      if(on){this.footAt=this.time;return true;}
      return !u.jumping&&!u.airborne&&!u.dead&&this.time-(this.footAt??-9)<.4;
    };
    engine.canFireSkill=(u,...args)=>!(u===this.active&&this.running)&&canFireSkill(u,...args);
  }
  get at(){return this.engine.actorWorld(this.active);}
  measure(){const c=this.of(this.active);c.walk=this.active.walkSpeed;}
  /** Put the hero down here, on whatever ground is under the point. */
  putDown({x,y,z}){
    const e=this.engine,u=this.active,f=e.combat3d.support(x,y,z===undefined?Infinity:z+.8,q=>q.landable)??{x,y,z:z??0};
    e.placeWorldActor(u,{xyz:{x,y,z:f.z}},true);
    e.worldBodies.cancelMotion?.(u);Object.assign(u,{vx:0,vy:0});
    e.b.sceneVersion=(e.b.sceneVersion||0)+1;
  }
  forget(u){
    this.clock.delete(u.id);
    for(const a of [...this.turn.actions])if(a.owner===u.id)this.drop(a);
  }
  fall(){this.down=true;const u=this.active;u.hp=1;u.tvStance='Kneel';u.moving=0;this.onFall?.();}
  rise(){this.down=false;const u=this.active;delete u.tvStance;u.dead=false;u.acted=false;}
  steady(){return !this.down&&super.steady();}
  relieve(){if(!this.down)this.fall();return true;}
  keepsAim(){const {host}=this;return !this.running&&(host.charging||!!host.tvFirstPerson||!!this.engine.stance.current(this.active));}
  keepsStance(){return !this.running;}
  /** Someone awake is after the hero: running away is slower than running about. */
  get hunted(){return this.time<this.quietAt;}
  get running(){return this.sprint&&!this.host.charging&&!this.host.scene?.firing?.()&&!(this.active.bound>0);}
  playback(){return this.pace;}

  tick(base,dt){
    super.tick(base,dt);
    if(this.engine.b.phase==='aim'){if(this.hunted)this.pursuit.tick(this.time,this.at);this.road?.tick(dt);}
  }
  /** After a blow it stands and gathers itself, but not while its prey walks off. */
  breathe(u,c){
    const struck=c.attacked&&!u.honroMonsterWindup&&!u.enemyEffectCast;
    super.breathe(u,c);
    c.held=struck&&u.side===1?{at:this.time,gap:this.gap(u)}:null;
  }
  /** Whoever strikes one from afar has struck them all. */
  rouse(u){
    const {b}=this.engine;
    for(const v of b.units)if(v.wild===u.wild&&!v.dead&&!v.honroPost){v.awake=true;v.aggroUntil=Math.max(v.aggroUntil??-1,b.round+3);}
  }
  /** From how near this one begins to think of striking, in metres. */
  strikes(u){const C=globalThis.HONRO_CORE;return C.beastKind(u)?2.4:Math.min(24,C.preferredRange(u)[1]*(u.cls==='knight'?1.4:3)/this.unit);}
  /** Where a hero on the move will be: archers and spirits shoot there, some better than others. */
  lead(u){
    const at=this.engine.actorWorld(u),to=this.at,v=this.engine.worldBodies.motionState(this.active)?.velocity;
    if(!v)return null;
    const flight=clamp(Math.hypot(to.x-at.x,to.y-at.y)/20,.15,1.3)*(.45+this.random()*.7);
    return -Math.atan2(to.y+v.y*flight-at.y,to.x+v.x*flight-at.x)*180/Math.PI;
  }
  haste(u){return HASTE[u.monsterKind]??1.35;}
  rearm(u,a,c){super.rearm(u,a,c);u.moveLeft*=this.haste(u);}
  chase(u,c){
    if(!(c.rest>0)){c.held=null;return;}
    const gap=this.gap(u);
    if(this.time-c.held.at>GATHER&&gap>4&&gap>c.held.gap+2.5){c.rest=0;c.held=null;}
  }
  /** A rope post is something to be broken, not somebody who takes a turn. */
  enlist(){
    super.enlist();
    for(const u of this.engine.b.units)if(u.honroPost){u.awake=false;this.turn.actions=this.turn.actions.filter(a=>a.owner!==u.id);}
  }
  refresh(dt){
    super.refresh(dt);
    const u=this.active,c=this.of(u);
    for(const v of this.engine.b.units)if(v.side===1&&!v.dead){
      const d=this.of(v);if(d.held)this.chase(v,d);
      if(v.awake)v.walkSpeed*=this.haste(v);
    }
    this.engine.grounded(u);
    if(u.stanceMoveDebt){delete u.stanceMoveDebt;c.heavy=this.time+DEBT*PLAY;}
    const pace=this.host.charging?SPEED.draw:this.running?(this.hunted?SPEED.chase:SPEED.run):SPEED.walk;
    // `walk` is what this hero's build and gear give; the pace keeps their differences.
    const own=c.walk/WALK;
    const held=u.bound>0?.45:u.enemySoftBind?u.enemySoftBind.factor??.55:1;
    u.walkSpeed=pace*own*held*(c.heavy>this.time?.75:1)*this.unit/this.pace*GROUND;
    if(this.cheat?.focus)u.focus=u.maxFocus;
    if(!(this.lookAt>this.time)){this.lookAt=this.time+.25;if(!this.cheat?.peace&&this.engine.combatEnemies().some(v=>v.awake&&this.gap(v)<42))this.quietAt=this.time+4;}
  }

  /** Once per displayed frame, on the player's own clock. */
  frame(dt,controls){
    this.road?.frame();
    const {host}=this,{scene}=host,charging=!!host.charging;
    this.held=charging?this.held+dt:0;
    const fighting=charging&&this.hunted;
    const slack=fighting?1-ease(clamp((this.held-PATIENCE[0])/(PATIENCE[1]-PATIENCE[0]),0,1)):0;
    const want=PLAY+(HELD-PLAY)*slack;
    this.pace+=(want-this.pace)*Math.min(1,dt*(want<this.pace?11:7));
    const state=this.engine.worldBodies.motionState(this.active),v=state?.velocity,speed=v?Math.hypot(v.x,v.y):0;
    const walking=this.engine.b.phase==='aim'&&scene.aimMode?.()&&(controls.x||controls.y)&&speed>.35;
    // The legs walk under a steady draw.
    this.step=clamp((this.step??0)+(walking?dt*7:-dt*6),0,1);
    scene.aimWalk=this.step>.02?{reverse:controls.y>.3,weight:ease(this.step)}:null;
    const shake=walking&&charging?clamp(speed*this.pace/3.6,.4,1.25):walking?.55:0;
    const {sway}=this;sway.gain+=(shake-sway.gain)*Math.min(1,dt*7);
    const phase=(state?.gait??0)*Math.PI*2/SWAY.step;
    const yaw=Math.sin(phase)*SWAY.yaw*sway.gain,pitch=Math.sin(2*phase+.35)*SWAY.pitch*sway.gain;
    if(sway.gain>.01&&scene.nudgeAim)scene.nudgeAim(yaw-sway.yaw,pitch-sway.pitch);
    sway.yaw=yaw;sway.pitch=pitch;
  }
}
