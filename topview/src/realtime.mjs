// Realtime combat (experiment): the campaign's own battle with its turns taken out.
// Skills, HPX, enemy judgement, objectives and story stay with their owners. This file
// only decides when each of them may act. Nothing here needs a browser.
//
// The turn engine already resolves a whole band of enemies at once. That group record
// is kept open for the entire battle, with one entry for every actor on the field.
// All times are simulation seconds; the game plays them at 1.5x.
const BEAT=9;            // one round of effects, zones, wind and warnings
const RECOVERY=.4;       // after a release, before the next aim
const REST=3.6,REST_SPREAD=1.5; // an enemy that attacked
const PURSUE=.15;        // an enemy that only moved
const PRESSURE=1.05;     // between two enemy attacks anywhere
const WARNING=1.9;       // a shown danger area, before it falls
const HOLD=2.7;          // one count of 기절 or 속박
const EXCHANGE=1.2;      // between two exchanges of the hero
const GUARD=.9;          // 수비: rooted for a breath, then a shield; once a beat
const RESCUE=12;         // m: nobody hunts a bystander the hero is too far to help
const FOOTING=1.2;       // m/s at which a knocked body can walk again
const live=u=>u&&!u.dead&&u.hp>0;

export class Realtime {
  constructor(engine,{onExchange,onBoundary,onBeat}={}){
    Object.assign(this,{engine,onExchange,onBoundary,onBeat});
    const e=engine,b=e.b;
    this.time=0;this.beatAt=BEAT;this.pressure=1.5;this.exchangeAt=0;this.seed=1;
    this.clock=new Map();
    this.heroes=b.units.filter(u=>u.side===0&&!u.summoned);
    this.active=e.active&&this.heroes.includes(e.active)?e.active:this.heroes.find(live);
    this.turn={version:1,groups:[{members:[],solo:false}],cursor:0,actions:[],next:0,completed:[],review:0};
    b.side=0;b.phase='aim';b.active=this.active.id;b.enemyTurn=this.turn;
    for(const u of this.heroes)if(u!==this.active)u.eaterCapturedBy='bench';
    e.realtime=this;
    this.enlist();
    const base=e.tick.bind(e),castable=e.canFireSkill.bind(e),end=e.checkEnd.bind(e),act=e.enemyAction.bind(e),fire=e.fireFor.bind(e);
    e.tick=dt=>this.tick(base,dt??e.simulationStep);
    e.checkEnd=()=>end(true);
    e.enemyDeciding=u=>u.side===1&&!u.acted&&this.record(u)?.state==='ready';
    e.actorWaitingForPresentation=()=>false;
    // The hand keeps aiming through a release; only a new cast waits for the recovery.
    e.canAim=()=>this.steady();
    e.canFireSkill=(u,...args)=>(u!==this.active||this.record(u)?.state==='ready')&&castable(u,...args);
    e.canSelect=id=>this.canExchange(e.unit(id));
    e.select=id=>this.exchange(e.unit(id));
    e.endTeam=()=>{};
    e.enemyAction=u=>{
      // Aimed and ready: the next shot of the band waits its moment.
      if(u.aiAim&&this.pressure>0)return;
      return act(u);
    };
    e.fireFor=(u,...args)=>{
      // Others fired while this one was charging: the stance is still its own.
      const ok=fire(u,...args.map(a=>a?.actor===u.id&&a.shot?{...a,shot:b.shot+1}:a));
      if(ok){
        const c=this.of(u);
        c.firedAt=this.time;c.attacked=true;
        if(u.side===1)this.pressure=this.press?PRESSURE*this.press:PRESSURE;
      }
      return ok;
    };
  }
  of(u){
    let c=this.clock.get(u.id);
    if(!c)this.clock.set(u.id,c={rest:0,walk:u.walkSpeed});
    return c;
  }
  record(u){return this.turn.actions.find(a=>a.owner===u.id);}
  random(){this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647;}

  // The turn's rule stands here: walking gives up the aim and the stance.
  keepsAim(){return false;}
  keepsStance(){return false;}

  steady(){
    const u=this.active;
    return this.engine.b.phase==='aim'&&live(u)&&!u.enthrall&&!(u.stun>0)&&!u.airborne&&!this.engine.noncombatWalk();
  }
  stunned(){return this.active.stun>0;}
  ready(){return this.time>=(this.guardAt??0)&&this.engine.canAct();}
  guarded(){this.guardAt=this.time+BEAT;this.of(this.active).guard=this.time+GUARD;}

  tick(base,dt){
    const e=this.engine,b=e.b;
    if(b.phase!=='aim')return base(dt);
    this.time+=dt;this.pressure=Math.max(0,this.pressure-dt);
    this.enlist();
    this.refresh(dt);
    if(!live(this.active)&&!this.relieve())return void e.checkEnd();
    base(dt);
    if(b.phase!=='aim')return;
    for(const a of [...this.turn.actions])if(a.volley)e.stepVolley(dt,a);
    for(const p of [...b.projectiles])if(b.projectiles.includes(p))e.stepProjectile(p,dt);
    if(b.phase!=='aim')return;
    this.settleHeroes();
    this.driveEnemies(dt);
    if(b.phase!=='aim')return;
    this.follow();
    this.deliver();
    if(b.phase==='aim'&&this.time>=this.beatAt)this.beat();
  }

  // One entry per living actor. A shot that outlives its cast keeps an entry of its own
  // behind the owner's next one, so it still finds its damage ledger and its split arrows.
  enlist(){
    const {b}=this.engine,known=new Set(this.turn.actions.map(a=>a.owner));
    for(const u of b.units){
      if(known.has(u.id)||!live(u)||u.eaterCapturedBy||u.summoned)continue;
      if(u===this.active||u.side===1&&!u.honroObjectiveTarget)this.turn.actions.unshift({owner:u.id,state:'ready'});
    }
    b.enemyTurn=this.turn;b.side=0;
    if(this.active)b.active=this.active.id;
  }

  refresh(dt){
    const e=this.engine,{b}=e;
    for(const u of b.units){
      if(!live(u))continue;
      if(u.side===2){
        if(u.honroAlly&&(!u.honroSheltered||this.of(u).sheltered))
          this.of(u).sheltered=u.honroSheltered=this.gap(u)>RESCUE;
        continue;
      }
      const c=this.of(u),body=u.hpx;
      // A knocked body has its feet back once it slows on the ground. In turns it
      // came to a full rest first; waiting for that here would stop it at every step.
      if(body?.cause&&body.ground&&!body.recoil&&!body.pull&&!body.shift&&!body.step&&
        Math.hypot(body.velocity.x,body.velocity.y,body.velocity.z)<FOOTING)body.cause=null;
      if(u.side===0&&!u.summoned)u.focus=Math.min(u.maxFocus,u.focus+u.regen*dt/BEAT);
      // Turn-counted holds become time, whoever set them.
      for(const [key,hold] of [['stun',HOLD],['bound',HOLD]]){
        if(!(u[key]>0)){delete c[key];continue;}
        c[key]=Math.max(0,(c[key]??Math.min(2,u[key])*hold)-dt);
        if(!c[key]){u[key]=0;delete c[key];if(key==='stun')u.stunnedRound=b.round;}
      }
      const slow=u.bound>0?.45:u.enemySoftBind?u.enemySoftBind.factor??.55:1;
      u.walkSpeed=c.walk*slow;
      if(u===this.active){
        u.moveLeft=u.maxMove;
        const mine=this.record(u);
        if(mine?.state==='ready')u.acted=u.stun>0||c.guard>this.time;
      }
      if(u.side===1)this.warn(u,c);
    }
  }

  gap(u){
    const a=this.engine.actorWorld(u),z=this.engine.actorWorld(this.active);
    return Math.hypot(a.x-z.x,a.y-z.y,a.z-z.z);
  }

  // An announced attack falls after the ground has shown it, not after a reply turn.
  warn(u,c){
    const {b}=this.engine,cast=u.enemyEffectCast,w=u.honroMonsterWindup,serial=cast?.serial??w?.serial;
    if(serial===undefined){delete c.warned;delete c.fallAt;return;}
    if(c.warned!==serial){c.warned=serial;c.fallAt=this.time+WARNING;}
    if(this.time<c.fallAt)return;
    const heroes=this.heroes.filter(live).map(v=>v.id);
    if(cast){
      cast.seen=cast.offered=cast.responded=true;cast.respondedIds=heroes;
      cast.createdTeamEnd=Math.min(cast.createdTeamEnd,b.teamEnds[0]-1);
    }
    if(w){
      w.seen=true;w.offered=heroes;w.answered=heroes;
      w.teamEnd=Math.min(w.teamEnd,b.teamEnds[0]-1);
    }
    c.rest=0;
  }

  settleHeroes(){
    const e=this.engine,{b}=e,flying=a=>a.volley||b.projectiles.some(p=>p.shot===a.shot);
    for(const a of [...this.turn.actions]){
      const u=e.unit(a.owner);
      if(u?.side!==0)continue;
      if(a.trail){
        if(!flying(a)){this.drop(a);this.boundary(u);}
        continue;
      }
      if(a.state==='ready'||!live(u))continue;
      if(a.state==='flight'){
        const c=this.of(u);
        if(this.time<c.firedAt+RECOVERY||u.meleeAction||u.airborne||a.volley||e.actorSettleBusy(u)&&this.time<c.firedAt+3)continue;
        const shot=flying(a);
        if(shot)this.turn.actions.push({...a,trail:true});
        this.drop(a);this.turn.actions.unshift({owner:u.id,state:'ready'});
        e.completeActor(u);delete u.retreat;u.acted=false;
        if(!shot)this.boundary(u);
      }else{
        // A story action (rope, lift, …) closes itself as one action.
        this.drop(a);this.turn.actions.unshift({owner:u.id,state:'ready'});
        delete u.retreat;u.acted=false;
      }
    }
  }
  drop(a){const i=this.turn.actions.indexOf(a);if(i>=0)this.turn.actions.splice(i,1);}

  driveEnemies(dt){
    const e=this.engine,{b,}=e,t=this.turn,foes=t.actions.filter(a=>e.unit(a.owner)?.side!==0);
    if((this.wakeAt??0)<=this.time){this.wakeAt=this.time+.5;e.refreshActivation();}
    const engaged=new Set(e.combatEnemies().map(u=>u.id));
    let waiting;
    for(let i=0;i<foes.length;i++){
      const index=(t.next+i)%foes.length,a=foes[index],u=e.unit(a.owner);
      if(!live(u)){if(!a.volley&&!b.projectiles.some(p=>p.shot===a.shot))this.drop(a);continue;}
      const c=this.of(u);
      if(a.state==='done'){
        c.rest-=dt;
        if(c.rest>0||!engaged.has(u.id)||u.stun>0)continue;
        this.rearm(u,a,c);
      }
      if(a.state==='flight'){
        if(b.projectiles.some(p=>p.shot===a.shot)||a.volley||u.meleeAction||u.beastAction)continue;
        e.finishAction(true,u);
      }else if(!engaged.has(u.id))this.stand(u,a,c);
      else if(!e.eligibleEnemy(u)||u.stun>0)e.finishAction(true,u);
      else if(!e.actorSettleBusy(u)){
        e.groupPlanning.delete(u);e.planningYielded.delete(u);
        delete u.groundedByPull;
        if(u.aiAim)u.aiAim.age+=dt;
        e.planForActor(u,()=>e.enemyAction(u));
        if(e.groupPlanning.get(u)==='waiting')waiting??=index;
      }
      if(b.phase!=='aim')return;
      if(a.state==='done')this.breathe(u,c);
    }
    if(foes.length)t.next=waiting??(t.next+1)%foes.length;
  }
  stand(u,a,c){a.state='done';u.acted=true;c.rest=.3;c.attacked=false;this.engine.cancelAutomatedMotion(u);}
  breathe(u,c){
    const told=u.honroMonsterWindup||u.enemyEffectCast;
    c.rest=told?WARNING:c.attacked?REST+this.random()*REST_SPREAD:PURSUE;
    c.attacked=false;
  }
  rearm(u,a,c){
    Object.keys(a).forEach(key=>{if(key!=='owner')delete a[key];});
    a.state='ready';
    u.acted=false;u.moveLeft=u.maxMove*(u.bound>0?.45:1);
    delete u.honroRepositionRound;
    // A plan spends its probes once per round; every new action thinks afresh.
    this.engine.worldAttackPlans?.delete(u);
    c.rest=0;
  }

  deliver(){
    const ids=this.turn.completed.splice(0);
    for(const id of ids)if(this.onBoundary?.(id))break;
  }
  boundary(u){this.turn.completed.push(u.id);}

  // Round-counted rules keep counting, on a steady beat. Nobody's action is cut by it.
  beat(){
    const e=this.engine,{b}=e;
    this.beatAt=this.time+BEAT;
    const kept=b.units.map(u=>[u,{acted:u.acted,moveLeft:u.moveLeft,focus:u.focus,stun:u.stun,bound:u.bound}]);
    const {turnAge,active}=b;
    for(const u of b.units)u.stun=0;
    for(const side of [0,1]){b.side=side;e.completeTeamTransition();if(['won','lost'].includes(b.phase))return;}
    b.side=0;b.phase='aim';
    e.newRound();
    for(const [u,state] of kept)Object.assign(u,state);
    if(b.phase!=='aim')return;
    Object.assign(b,{turnAge,active,side:0,enemyTurn:this.turn});
    this.onBeat?.();
  }

  // --- Party: one on the field, the others a moment away ------------------------
  canExchange(u){
    const from=this.active,e=this.engine;
    return e.b.phase==='aim'&&live(u)&&u!==from&&this.heroes.includes(u)&&this.time>=this.exchangeAt&&
      !from.meleeAction&&!from.airborne&&!from.enthrall&&from.carriedBy===undefined&&from.honroMonsterCondition?.kind!=='carry';
  }
  exchange(to){return this.canExchange(to)&&this.stepIn(to);}
  relieve(){const next=this.heroes.find(live);return !!next&&this.stepIn(next,true);}
  stepIn(to,fallen=false){
    const e=this.engine,{b}=e,from=this.active;
    delete to.eaterCapturedBy;
    if(fallen){
      // The fallen body stays where it lies; the next one arrives beside it.
      const at=e.worldBodies.get(from).position,spot=this.beside(at);
      e.placeWorldActor(to,{xyz:spot},true);to.angle=from.angle;to.facing=from.facing;
      if(from.tvHeading)to.tvHeading={...from.tvHeading};
    }else{
      const mine=this.record(from);
      if(mine?.state==='flight')mine.trail=true;else if(mine)this.drop(mine);
      e.worldBodies.handOver(from,to);
      delete to.airborne;from.eaterCapturedBy='bench';
    }
    e.stance.clear(from);
    this.turn.actions.unshift({owner:to.id,state:'ready'});
    to.acted=false;to.moveLeft=to.maxMove;
    this.active=to;b.active=to.id;this.exchangeAt=this.time+EXCHANGE;
    this.onExchange?.({from,to,fallen});
    e.emit('change');
    return true;
  }
  beside(at){
    const world=this.engine.combat3d;
    for(const r of [1.1,1.8,2.6])for(let i=0;i<8;i++){
      const s=world.support(at.x+Math.cos(i*Math.PI/4)*r,at.y+Math.sin(i*Math.PI/4)*r,at.z+.6);
      if(s&&Math.abs(s.z-at.z)<.6)return {x:s.x,y:s.y,z:s.z};
    }
    return {x:at.x,y:at.y,z:at.z};
  }
  follow(){
    const {x,y}=this.active;
    for(const u of this.heroes)if(u!==this.active&&live(u)){u.x=x;u.y=y;}
  }
}
