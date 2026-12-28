import {artilleryCameraPitch} from '../tactical-camera.mjs';
import {C,field,scenePoint,xyz} from './field.mjs';
import {signal} from './trails.mjs';
import {light} from './watch.mjs';
import {species,level,dist,bearing,clamp,sites} from './atlas.mjs';
import {clear,STEP,useCollision} from './contact.mjs';
import {strike} from './events.mjs';

const classes=['archer','mage','knight','occultist'];
export const initial=[['A01','A02','A05','A04'],['M01','M11','M02','M09'],['S00','S01','S05','S09'],['O01','O02','O04','O12']];
export const spells=classes.map(cls=>Object.values(C.SKILLS).filter(s=>s.cls===cls&&!s.enemyOnly&&!s.passive));
export const passives=classes.map(cls=>Object.values(C.SKILLS).filter(s=>s.cls===cls&&s.passive));
const BEAT=8,rad=Math.PI/180;
const profile=kind=>({stag_lord:'stag',possessed:'human'})[kind]??kind;
const ready=u=>({owner:u.id,state:'ready'});
const knotId=(s,t)=>'mark-'+(t.trail!=null?'t':t.watch!=null?'w':s.progress)+'-'+t.index;
const alive=u=>u&&!u.dead&&u.hp>0;
export function enemy(id,pos,kind,rank,wave){
  const type=species[kind],hp=type.hp;
  return {...pos,kind,rank,id,hp,max:hp,wave,home:pos,yaw:Math.sin(pos.z)*3,vy:0,grounded:true,
    wait:1,stun:0,hit:0,speed:0,h:type.h,r:.38+type.mass*.18,
    scale:type.h>=2.4?1.25:1,action:'idle',phase:0};
}
function at(world,u,pos){
  const l=world.toLegacy(xyz(pos));
  u.x=u.spawnX=l.x;u.y=u.spawnY=l.y+u.h/2;
  return u;
}
function beast(world,b,n){
  const key=profile(n.kind),elite=n.kind==='stag_lord';
  const u=globalThis.HonroWorld.createEnemy(b,{kind:key,level:n.rank+Number(elite),x:0,y:0,elite,absolute:true});
  u.id=n.id;u.awake=true;
  if(elite)u.folk=n.kind;
  u.hp=Math.max(1,Math.round(u.maxHp*n.hp/n.max));
  return at(world,u,n);
}
function roster(s,world){
  return classes.map((cls,i)=>{
    const h=s.team[i];
    h.loadout??=[...initial[i]];
    h.slot??=0;
    h.ranks??=Object.fromEntries(spells[i].map(k=>[k.id,1+h.training]));
    h.ranks[C.baseSkill(cls)]=1;
    for(const skill of passives[i])h.ranks[skill.id]??=0;
    const u=C.makeUnit(cls,0,0,0,{id:'p-'+cls,loadout:h.loadout});
    if(i!==s.active)u.eaterCapturedBy='bench';
    return at(world,u,s.p);
  });
}

// HPX owns every body and every shot. Only the scheduling of actions and
// team boundaries changes. A released volley keeps its original shot ledger.
export class FieldBattle {
  constructor(g,record){
    this.g=g;
    const s=g.s,{world,Engine}=field();
    this.world=world;useCollision(world.collision);
    const basis=roster(s,world);
    const b=this.b=record??Object.assign(C.createBattle(1,C.defaults(),'practice'),{
      honroTopview:true,active:basis[s.active].id,side:0,phase:'aim',units:basis,
      projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics({gravity:{x:0,y:0}}),
      enemyTurn:{version:1,groups:[{members:[],solo:false}],cursor:0,actions:[ready(basis[s.active])],next:0,completed:[],review:0},
      nextBeat:s.time+BEAT
    });
    // The field supplies terrain and opponents. Skirmish rules preserve costs,
    // conditions and post-cast movement without a campaign turn queue.
    b.mode='skirmish';
    this.party=basis.map(h=>b.units.find(u=>u.id===h.id));
    this.stats(!record);
    for(const u of this.party)if(u.eaterCapturedBy==='bench')delete u.eaterCapturedBy;
    const e=this.e=new Engine(b,v=>this.onEvent(v));
    for(const u of this.party)if(u!==this.u)u.eaterCapturedBy='bench';
    e.realtime=true;
    e.checkEnd=()=>false;
    e.refreshActivation=()=>{};
    e.combatEnemies=()=>b.units.filter(u=>u.side===1&&!u.honroObjectiveTarget&&alive(u));
    this.hits=[];
    this.targets=new Map();
    const shape=e.actorShape.bind(e),contact=e.resolveContact.bind(e);
    e.actorShape=(u,q,...rest)=>{
      if(!u?.fieldTarget)return shape(u,q,...rest);
      q??=e.actorWorld(u);
      const {r,h}=u.fieldTarget;
      return {x:q.x,y:q.y,low:q.z+r,high:q.z+h-r,footZ:q.z,radius:r};
    };
    e.resolveContact=(p,h)=>{
      if(!e.previewing&&p.side===0&&this.targets.has(h.unit?.id))this.hits.push([p.owner,h.unit.id]);
      return contact(p,h);
    };
    this.syncRegion();
    this.mirror();
  }
  get u(){return this.party[this.g.s.active];}
  get h(){return this.g.s.team[this.g.s.active];}
  get skill(){return C.SKILLS[this.h.loadout[this.h.slot]];}
  get stance(){return this.e.stance.current(this.u);}
  get elevation(){return this.e.aimElevation(this.u,this.skill);}
  get power(){return this.g.s.aim?this.g.s.charge:this.u.lastPower||1;}
  stats(first=false){
    const s=this.g.s;
    this.party.forEach((u,i)=>{
      const h=s.team[i],progress=this.b.heroes[u.cls]={...C.freshHero(u.cls),xp:C.xpAtLevel(h.levelOverride||level(s.xp)),ranks:h.ranks};
      u.loadout=h.loadout;
      C.applyHero(u,progress,first);
      if(first){
        u.hp=Math.round(u.maxHp*h.hp/h.max);u.dead=!u.hp;
        u.focus=Math.round(u.maxFocus*h.qi/(h.capacity||100));
      }
      if(s.gear===0)u.attack*=1.15;
      if(s.gear===1)u.armor+=.32;
      if(s.gear===2)u.regen*=2;
      u.fieldSpeed=u.walkSpeed*(s.gear===3?1.18:1);
    });
  }
  mirror(){
    for(const [i,u] of this.party.entries())Object.assign(this.g.s.team[i],{hp:u.hp,max:u.maxHp,qi:u.focus,capacity:u.maxFocus});
  }
  onEvent(event){
    if(event.type==='fx'&&event.name==='text'&&event.damage>0){
      const n=this.g.near.find(t=>t.id===event.targetId);
      if(n){
        this.g.s.hits++;n.hit=1;n.alarm=9;
        if(this.g.s.gear===4&&alive(this.u))this.u.hp=Math.min(this.u.maxHp,this.u.hp+9);
      }
      if(n||event.targetId===this.u.id)this.g.fx('hit',n??this.g.s.p,event.damage);
    }
    if(event.type==='fx'||event.type==='sound')this.g.emit({kind:'engine',event,engine:this.e});
  }
  syncRegion(){
    const {g,b,e}=this,{s}=g;
    const wanted=new Map(g.near.filter(n=>!n.dead).map(n=>[n.id,n]));
    this.targets.clear();
    for(const t of g.targets)if(t.key==='shot'&&dist(s.p,t)<135)this.targets.set(knotId(s,t),t);
    const active=new Set(b.projectiles.map(p=>p.owner));
    b.units=b.units.filter(u=>this.party.includes(u)||u.summoned&&!u.dead||wanted.has(u.id)||this.targets.has(u.id)||active.has(u.id));
    for(const [id,n] of wanted){
      if(e.unit(id))continue;
      const u=beast(this.world,b,n);
      b.units.push(u);
      e.worldBodies.get(u);
    }
    for(const [id,t] of this.targets){
      let u=e.unit(id);
      if(!u){
        u=at(this.world,C.makeUnit('knight',1,0,0,{id,fixed:true,honroObjectiveTarget:true,awake:true}),t);
        u.fieldTarget={r:Math.min(t.r,t.h/2),h:t.h};u.hp=u.maxHp=1000000;
        b.units.push(u);
      }
      e.worldBodies.place(u,xyz(t),true,true);
    }
    const turn=b.enemyTurn;
    turn.actions=turn.actions.filter(a=>e.unit(a.owner)&&(!a.trail||active.has(a.owner)||a.volley));
    for(const u of [this.u,...e.combatEnemies()])if(!turn.actions.some(a=>a.owner===u.id&&!a.trail))turn.actions.unshift(ready(u));
  }
  exchange(i,force){
    const {b,e,u}=this,to=this.party[i];
    if(!force&&(u.meleeAction||u.airborne||u.enthrall||u.carriedBy))return false;
    if(u.search)delete u.search;
    delete u.retreat;delete u.meleeFollow;delete u.meleeFollowOrigin;
    if(u===to)return true;
    const turn=b.enemyTurn;
    const a=turn.actions.find(a=>a.owner===u.id&&!a.trail);
    if(a?.state==='flight')a.trail=true;
    else turn.actions=turn.actions.filter(v=>v!==a);
    delete to.eaterCapturedBy;
    e.worldBodies.handOver(u,to);
    delete to.airborne;u.eaterCapturedBy='bench';e.stance.clear(u);
    turn.actions.unshift(ready(to));to.acted=false;to.moveLeft=to.maxMove;
    b.active=to.id;return true;
  }
  angle(){
    const {g,e,u,skill}=this,p=g.s.p;
    // Use the HPX stride for both the lower-body animation and the sights.
    // Keep the resting aim separate, so sway never integrates into the mouse.
    const sway=this.sway(),yaw=p.yaw+sway.yaw;
    e.face(u,Math.sin(yaw),-Math.cos(yaw));
    e.setAimElevation(u,skill,(p.pitch+sway.pitch)/rad);
    return this.elevation?.angle;
  }
  sway(){
    const {s}=this.g;
    const stride=this.aimStride||1.6;
    const phase=(this.e.worldBodies.motionState(this.u)?.gait||0)*2*Math.PI/stride;
    const gain=s.aim&&s.p.grounded?clamp(s.p.speed/3.4)*(this.stance?.sensitivity??1)*rad:0;
    return {yaw:.27*Math.sin(phase)*gain,pitch:.16*Math.sin(phase*2+.35)*gain};
  }
  select(i){
    if(!this.e.canAct()||!this.e.selectableSkill(this.u,C.SKILLS[this.h.loadout[i]]))return;
    const p=this.g.s.p;
    this.g.cancel();this.angle();
    const before=this.elevation?.angle;
    this.h.slot=i;
    if(Number.isFinite(before))p.pitch=before*rad;
    const after=this.angle();
    if(Number.isFinite(after))p.pitch=after*rad;
    const difference=artilleryCameraPitch(before??0)-artilleryCameraPitch(after??0);
    p.viewPitch=clamp((p.viewPitch??0)+difference/(rad*.22),-55,65);
    this.g.fx('swap',this.g.s.p,this.g.s.active);
  }
  predict(){
    const {u,e,skill}=this;
    if(!e.canAct()||u.search||u.retreat||!e.grounded(u))return;
    const elevation=this.angle();
    return e.predict(u,skill,u.angle,this.power,undefined,true,false,elevation);
  }
  command(name){
    const {e,b,g,u}=this,s=g.s;
    if(!e.canAct()||s.aim||s.cool>0)return;
    if(u.retreat&&name==='guard'){delete u.retreat;return;}
    if(name==='stance'){
      if(!e.canAim()||!e.stance.toggle(u))return;
      if(this.stance)g.emit({kind:'engine',event:{type:'sound',name:this.stance.sound},engine:e});
      s.idle=.6;this.angle();
    }
    if(name==='jump'&&e.jump()){e.stance.leaveAim(u);s.idle=0;g.fx('jump',s.p);}
    if((name==='guard'||name==='search')&&u.search){
      e.finishAction(true,u);delete u.search;g.note('수색 종료');return;
    }
    if(name==='guard'){
      if((u.guardUntil??0)>s.time)return g.note('방어를 가다듬는 중');
      e.wait();u.guardUntil=s.time+BEAT;
      s.cool=.35;g.note('방어 · 대기');
    }
    if(name==='search'){
      const msg=e.beginSearch();
      if(msg)g.note(msg);else {u.searchUntil=s.time+BEAT;g.note('수색 · 이동과 도약, 상호작용 가능');}
    }
    if(name==='gate'){
      const plan=e.gateResolution();
      if(!plan.ok)return g.note(plan.reason);
      if(e.useGate()){
        Object.assign(s.p,scenePoint(e.actorWorld(u)));
        g.refresh();g.save();
      }
    }
    b.active=u.id;
  }
  flightAction(perform=false){
    const {b,e,u}=this;
    const p=b.projectiles.find(p=>p.owner===u.id&&
      (p.mode==='gourdIce'&&!p.secondary||p.mode==='warriorDive'&&!p.dived||p.skill==='A09'&&!p.worldArc));
    if(!p)return false;
    const {phase,shot,volley}=b;b.phase='flight';b.shot=p.shot;
    b.volley=b.enemyTurn.actions.find(a=>a.shot===p.shot)?.volley;
    try{
      if(perform)return e.detonateIceGourd()||e.manualDive()||e.turnArrow();
      if(e.iceGourdReady())return '폭발';
      if(e.canDive())return '급강하';
      if(e.canTurnArrow())return '선회';
      return false;
    }
    finally{Object.assign(b,{phase,shot,volley});}
  }
  followup(){return this.flightAction(true);}
  clockCharge(seconds){
    const {s}=this.g;
    if(!s.aim)return;
    s.chargeTime=Math.max(0,seconds);
    s.charge=this.e.chargePower(this.u,this.skill,s.chargeTime*.78*(s.controls?.chargeRateScale??1));
  }
  focus(now){
    const {g,u,e,skill}=this,s=g.s;
    if(s.aim||this.followup())return;
    if(u.retreat)return g.note('이탈보 · F로 종료');
    if(u.search)return g.note('R · 수색을 마친 뒤 발사');
    if(s.cool>0||!e.canAct()||!e.grounded(u))return;
    if(!e.canFireSkill(u,skill,0))return g.note(e.cooldownLeft(u,skill.id)>0?'기술 회복 중':'기력이 모자란다');
    this.angle();s.aim=true;this.chargeAt=now;this.presented=null;this.clockCharge(0);
    this.cast=e.stance.snapshot(this.b,u,skill);
    g.fx('charge',s.p,s.active);
  }
  release(){
    const {g,u,e,skill}=this,s=g.s;
    if(!s.aim)return;
    const frame=this.presented;
    const elevation=frame?frame.elevation:this.angle();
    if(e.fire(skill.id,frame?.angle??u.angle,frame?.power??s.charge,false,undefined,elevation,this.cast,frame?.origin??this.presentedLaunch)){
      s.p.face=s.p.yaw;g.fx('release',s.p,s.active);s.shots++;s.cool=.4;
      u.recover=s.time+.4;
    }else g.note('발사 조건과 기력을 확인하세요');
    g.cancel();
  }
  reset(relocate=false){
    const {g,b,u,e}=this;
    for(const key of ['projectiles','zones','stakes','fields','drafts'])b[key]=[];
    b.units=b.units.filter(v=>!v.summoned&&(!relocate||this.party.includes(v)));
    delete b.summonTurn;delete b.volley;
    b.enemyTurn.actions=[];b.phase='aim';b.active=u.id;
    for(const v of b.units){
      delete v.meleeAction;delete v.meleeFollow;delete v.meleeFollowOrigin;delete v.beastAction;delete v.search;delete v.retreat;v.acted=false;
      e.worldBodies.cancelMotion(v);e.stance.clear(v);
    }
    if(relocate){
      e.worldBodies.place(u,xyz(g.s.p),true,true);
      delete u.airborne;delete u.jumping;
      Object.assign(u.hpx.velocity,{x:0,y:0,z:0});
    }
    this.syncRegion();
  }
  heal(){
    for(const u of this.party){
      u.dead=false;u.hp=u.maxHp;u.focus=u.maxFocus;u.stun=u.bound=0;
    }
    this.mirror();
  }
  settle(){
    const {b,e,g}=this,t=b.enemyTurn;
    for(const a of [...t.actions]){
      const u=e.unit(a.owner),flying=b.projectiles.some(p=>p.shot===a.shot);
      if(a.trail){
        if(!flying&&!a.volley)t.actions.splice(t.actions.indexOf(a),1);
        continue;
      }
      if(!u||a.state==='ready'||a.volley||u.meleeAction||u.beastAction||u.airborne||u.recover>g.s.time)continue;
      if(a.state==='flight'&&alive(u))e.completeActor(u);
      if(u.retreat)u.retreatUntil=g.s.time+1.2;
      if(u.meleeFollow==='landing'&&alive(u)&&u===this.u){
        u.meleeFollow='ready';u.followUntil=g.s.time+2.5;
        this.h.slot=0;g.note('파진연격 · 근접 검술로 이어 베기');
        e.skillSound('follow',u.id,'S13',a.shot);
      }else if(u.meleeFollow){
        delete u.meleeFollow;delete u.meleeFollowOrigin;
      }
      if(flying)t.actions.push({...a,trail:true});
      t.actions.splice(t.actions.indexOf(a),1);
      t.actions.unshift(ready(u));
      u.acted=false;if(!u.retreat)u.moveLeft=u.maxMove;
    }
    t.completed.length=0;
  }
  beat(){
    const {b,e,g}=this,{enemyTurn,active,turnAge}=b;
    b.nextBeat=g.s.time+BEAT;
    const kept=b.units.map(u=>[u,{acted:u.acted,moveLeft:u.moveLeft,focus:u.focus}]);
    for(const side of [0,1]){b.side=side;e.completeTeamTransition();}
    b.side=0;b.phase='aim';e.newRound();
    for(const [u,state] of kept)Object.assign(u,state);
    Object.assign(b,{turnAge,active,side:0,phase:'aim',enemyTurn});
  }
  summons(dt){
    const {b,e}=this;
    if(!b.summonTurn&&!b.units.some(u=>(u.summoned||u.enthrall)&&alive(u)&&u.summonActionRound!==b.round))return;
    const {phase,turnAge,active,reviewDamage}=b;
    if(!b.summonTurn)e.runSummonTurn();
    const t=b.summonTurn;
    if(t){
      if(t.index>=t.queue.length)delete b.summonTurn;
      else{b.phase='summon';e.stepSummonTurn(dt);}
    }
    Object.assign(b,{phase,turnAge,active,reviewDamage});
  }
  pursue(n,dt){
    const {g,e}=this,s=g.s,p=s.p,v=e.unit(n.id);
    if(!alive(v)||v.beastAction||v.meleeAction||v.airborne||v.stun>0||v.enthrall)return;
    const type=species[n.kind],d=dist(n,p);
    n.wait-=dt;n.stun-=dt;n.alarm=(n.alarm??0)-dt;
    const lost=n.pack!=null&&dist(n,n.home)>25;
    if(lost||d>30){
      n.intent=null;n.alarm=0;
      if(n.pack!=null&&dist(n,n.home)>1.5){
        n.yaw=bearing(n,n.home);v.walkSpeed=type.speed*this.world.scale;v.moveLeft=v.maxMove;
        e.walkVector(v,Math.sin(n.yaw),-Math.cos(n.yaw),dt,undefined,true,true);
      }
      return;
    }
    if(n.stun>0||s.grace>0)return;
    if(d<(n.pack==null?16:13)&&clear(n,p)){
      if(n.pack!=null&&n.alarm<=0)for(const mate of g.near){
        if(mate.pack===n.pack&&dist(n,mate)<11)mate.alarm=5;
      }
      n.alarm=7;
    }
    if(!n.wave&&n.alarm<=0)return;
    const close=['hound','boar','stag','stag_lord','drowned'].includes(n.kind);
    const canReach=close?e.spatialBeastGap(v,this.u)<(n.kind==='boar'?67:32):d<type.reach+.7;
    const to=n.wave&&!canReach?sites[8]:p;
    const yaw=n.yaw=bearing(n,to),dx=Math.sin(yaw),dy=-Math.cos(yaw);
    e.face(v,dx,dy);
    if(n.intent){
      n.intent.left-=dt;
      n.phase=clamp(1-n.intent.left/n.intent.time);n.action='attack';
      if(n.intent.left<=0){
        const {skill,angle,power,elevation}=n.intent;
        v.acted=false;
        const prior=e.castElevation;
        if(Number.isFinite(elevation))e.castElevation={actor:v,skillId:skill,angle:elevation};
        try{e.fireFor(v,skill,angle,power,true,undefined,this.u);}
        finally{e.castElevation=prior;}
        n.turn=(n.turn??0)+1;n.intent=null;n.wait=2.5+Math.abs(Math.sin(n.home.x))*1.6;
      }
    }else if(canReach&&clear(n,p)&&n.wait<=0){
      const time=type.mass>=2?1.2:.85;
      const skill=v.loadout[(n.turn??0)%v.loadout.length];
      const aim=close?null:e.worldShotCandidates(v,C.SKILLS[skill],this.u,1,true)[0];
      n.intent={skill,mode:close?(type.mass>=2?'slam':'rush'):'bolt',angle:aim?.angle??v.angle,power:aim?.power??1,elevation:aim?.elevation,
        r:type.mass>=2?2.2:1.12,time,left:time,x:p.x,y:p.y,z:p.z};n.action='attack';
      g.fx('warn',n);
    }else if(!canReach&&dist(n,to)>.25){
      v.walkSpeed=type.speed*this.world.scale;v.moveLeft=v.maxMove;
      e.walkVector(v,dx,dy,dt,undefined,true,true);
    }
  }
  step({x=0,z=0,sprint=false}){
    const {g,b,u,e,skill}=this,s=g.s,p=s.p,dt=STEP;
    this.syncRegion();
    // HPX uses vertical Z gravity. Only authored crosswind acts in the XY plane.
    b.practiceWind=b.wind=s.progress>=8?0:[3,-4,6,4,-3,9,-6,5][g.site.id]??0;
    s.wind.x=b.wind;s.wind.z=0;
    if(s.aim&&this.chargeAt===undefined)this.clockCharge(s.chargeTime+dt);
    if(u.search&&s.time>=u.searchUntil){e.finishAction(true,u);delete u.search;}
    if(u.retreat&&(s.time>u.retreatUntil||u.moveLeft<=0))delete u.retreat;
    if(u.meleeFollow==='ready'&&!s.aim&&(s.time>u.followUntil||x||z)){
      delete u.meleeFollow;delete u.meleeFollowOrigin;
    }
    const moving=(x||z)&&!u.airborne&&!u.meleeAction&&!(u.stun>0);
    s.idle=moving||!p.grounded?0:(s.idle||0)+dt;
    if(moving){
      if(!s.aim&&!g.firstPerson)e.stance.leaveAim(u);
      p.face=p.yaw+Math.atan2(x,z);
      const search=u.search?e.movementCapacity(u)/u.maxMove:1;
      u.walkSpeed=u.fieldSpeed*(s.aim?(sprint?1.65:1.20):(sprint?2.45:1.52))*search;
      if(!u.retreat)u.moveLeft=e.movementCapacity(u);
      e.walkVector(u,Math.sin(p.face),-Math.cos(p.face),dt,undefined,true,true);
    }
    this.angle();
    for(const v of this.party)if(alive(v))v.focus=Math.min(v.maxFocus,v.focus+dt*v.regen/BEAT);
    for(const n of g.near)if(!n.dead)this.pursue(n,dt);
    e.tick(dt);
    for(const a of [...b.enemyTurn.actions])if(a.volley)e.stepVolley(dt,a);
    for(const shot of [...b.projectiles])if(b.projectiles.includes(shot))e.stepProjectile(shot,dt);
    this.settle();
    this.summons(dt);
    if(s.time>=b.nextBeat)this.beat();
    const pos=scenePoint(e.actorWorld(u));
    Object.assign(p,{speed:dist(pos,p)/dt,grounded:!!u.hpx.ground,vy:u.hpx.velocity?.z??0},pos);
    if(s.aim)this.angle();
    for(const n of g.near){
      if(n.dead){n.age+=dt;continue;}
      const v=e.unit(n.id);
      if(!v)continue;
      const at=scenePoint(e.actorWorld(v));n.speed=dist(n,at)/dt;
      Object.assign(n,at,{hp:v.hp,max:v.maxHp,hit:Math.max(0,n.hit-dt*4)});
      n.action=v.beastAction||v.meleeAction||n.intent?'attack':n.speed>.2?'run':'idle';
      if(!alive(v)){
        Object.assign(n,{dead:true,age:0,intent:null,action:'dead'});
        s.kills++;g.gain(7+n.rank*2);g.fx('depart',n);
      }
    }
    this.mirror();
    if(!alive(u)){
      if(s.progress===4&&s.quest.flags[0]){
        s.quest.flags[0]=false;
        g.note('물길진이 풀렸다. 불가에서 일행을 회복하자');
      }
      const next=this.party.findIndex((v,i)=>alive(v)&&i<g.count&&!(i===1&&s.progress===4&&s.quest.flags[0]));
      if(next<0)return g.defeat('일행이 모두 쓰러졌다');
      g.swap(next,true);s.grace=2;
    }
    const chapter=s.progress;
    for(const [owner,id] of this.hits.splice(0)){
      const t=this.targets.get(id);
      if(!t||s.progress!==chapter)continue;
      this.targets.delete(id);
      if(t.trail!=null)signal(g,t);
      else if(t.watch!=null)light(g,t);
      else strike(g,{hero:this.party.findIndex(v=>v.id===owner)},t);
    }
  }
  summonsOnScreen(){
    return this.b.units.filter(u=>u.summoned&&alive(u)).map(u=>({...scenePoint(this.e.actorWorld(u)),
      id:u.id,kind:'summon_'+u.summonKind,yaw:Math.PI/2-u.angle*rad,action:'idle',speed:0}));
  }
}
