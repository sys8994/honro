const angleRad=Math.PI/180;
const classNames={archer:'설오',mage:'담허',knight:'휘겸',occultist:'소단'};
const layouts={
  A02:{power:.36,targets:[[11.6,28.5],[12.3,28.92],[13,28.5],[13.7,28.92],[14.4,28.5]]},
  A03:{power:.60,targets:[[12,28.5],[12.8,28.92,'boar'],[13.6,28.5,'stag']]},
  A04:{power:.48,targets:[[14.9,28.5,'bat'],[14.9,28.92,'bat'],[14.9,28.10,'bat']],tilt:.52},
  A05:{power:.36,targets:[[12.3,28.5,'hound'],[13.15,28.92,'boar'],[14.5,28.5,'stag']]},
  A06:{power:.36,focus:120,targets:[[14.4,28.5,'hound']],sweep:10},
  A07:{power:.36,targets:[[14.4,28.5,'boar']],sweep:11},
  A08:{power:.36,targets:[[14.4,28.5,'hound'],[15.9,28.92,'boar'],[14.8,27.9,'bat',1.05]]},
  A11:{power:.36,targets:[[14.9,28.5,'boar']],tilt:.48},
  A12:{power:.36,targets:[[8.7,28.5,'hound']],sweep:12},
  A13:{angle:8,power:.36,targets:[[14.4,28.5,'hound']],sweep:10},
  A14:{power:.36,targets:[[19.4,28.5,'stag']],sweep:15},
  A15:{power:.36,targets:[[12.6,28.5,'hound'],[14.4,28.92,'boar'],[16.3,28.5,'stag']],tilt:.53},
  A99:{power:.36,targets:[[21.2,28.5,'stag']],sweep:17},
  M03:{power:.36,targets:[[14.4,28.5,'hound'],[15.9,28.92,'boar'],[12.9,32.7,'bat']],sweep:16},
  O02:{at:[8,17],angle:20,power:.55,targets:[[13.39,15.037,'hound'],[14.65,14.59,'boar']],cover:['산길 전석'],sweep:12},
  O04:{at:[8,17],angle:80,power:.55,targets:[[9.189,10.256,'hound'],[9.55,8.35,'boar']],cover:['wood-1-3'],sweep:11},
  O05:{power:.36,targets:[[12.8,28.5,'hound'],[14.1,28.92,'boar']],sweep:13},
  O06:{power:.36,targets:[[12.4,28.5,'hound'],[14.1,28.92,'boar']],sweep:9},
  O07:{power:.36,targets:[[12.4,28.5,'hound'],[14.15,28.92,'boar']],sweep:9.5},
  O09:{power:.36,targets:[[12.4,28.5,'hound'],[15,28.92,'boar']],sweep:11},
  O10:{power:.36,targets:[[12.8,28.5,'hound']],sweep:9},
  O11:{power:.36,targets:[[14.4,28.5,'hound']],sweep:11,tilt:.82},
  O13:{power:.36,targets:[[14.4,28.5,'hound'],[15.9,28.92,'boar']],sweep:11},
  S00:{power:.68,targets:[[9.235,28.5,'hound'],[9.95,28.92,'boar']],sweep:6},
  S01:{power:.85,targets:[[14.4,28.5,'hound'],[15.9,28.92,'boar']],sweep:11},
  S02:{power:.68,targets:[[9.235,28.5,'hound'],[9.95,28.92,'boar']],sweep:6},
  S06:{power:.36,targets:[[9.4,28.5,'hound'],[10,28.92,'boar'],[10.6,28.5,'stag']],sweep:8},
  S07:{power:.68,targets:[[9.235,28.5,'hound'],[10.08,28.92,'boar'],[10.925,28.5,'stag']],sweep:7},
  S09:{power:.36,targets:[[14.4,28.5,'hound']],sweep:10},
  S10:{power:.36,targets:[[12.7,28.5,'hound']],sweep:10},
  S11:{power:.36,targets:[[11.6,28.5],[12.3,28.92],[13,28.5],[13.7,28.92],[14.4,28.5]],sweep:11},
  S12:{power:.36,targets:[[14.4,28.5,'hound'],[15.9,28.92,'boar']],sweep:11},
  S13:{power:.85,targets:[[14.4,28.5,'hound'],[15.9,28.92,'boar']],sweep:11},
  S14:{power:.36,targets:[[12.8,28.5,'hound'],[13.05,28.92,'boar'],[13.3,28.5,'stag']],sweep:10},
  A01:{at:[8,28.5],power:.47,targets:[[14,28.5]],sweep:10},
  M01:{at:[5,28.5],power:.51,targets:[[10.7,28.5,'bat'],[12.6,29.2,'boar']]},
  M02:{at:[3.45,28.5],power:.53,targets:[[13.65,29.1]]},
  M04:{at:[5,28.5],power:.48,targets:[[13.8,29.5],[12.2,29.8],[14.8,28.9]]},
  M05:{at:[5,28.5],power:.48,targets:[[13.5,29.6,'boar'],[15,29.1,'crow',2.85],[14,28.1,'ghost']],sweep:16},
  M06:{at:[5,28.5],power:.48,targets:[[13.9,29.3]]},
  M11:{at:[8,17],angle:110,power:1,targets:[[7.483,15.58],[7.321,13.2],[8.761,17.25]],sweep:19},
  M07:{at:[8,28.5],power:.36,targets:[[14.2,28.5,'boar']]},
  M08:{at:[8,28.5],power:.36,targets:[[15.55,28.5,'hound'],[16.9,29.7,'boar']]},
  M09:{at:[8,28.5],power:.48,targets:[],sweep:11},
  M10:{at:[8,28.5],power:.36,targets:[]},
  M99:{at:[8,28.5],power:.38,targets:[[15.35,28.5,'hound'],[14.1,29.33,'boar'],[17.0,28.4,'bat',3.9]],sweep:13.4},
  M12:{at:[5,27.7],power:.66,targets:[[16.35,27.7,'bat',1.76],[15.6,28.2,'boar'],[15.2,27.7,'hound'],[18.6,28.0,'crow',1.6]],sweep:17},
  M13:{at:[5,28.5],power:.57,targets:[[14,29.8],[14.7,29.4]]},
  M14:{at:[8,23],power:.35,targets:[[11.84,23,'hound'],[8.5,23.9,'boar'],[13.7,23.75,'bat']]},
  M15:{at:[8,23],power:.30,targets:[[13.3,23,'bat'],[13.7,24,'boar'],[14.35,23.1,'crow',5.8]],sweep:13},
  A09:{at:[8,17],angle:110.56,power:.34,targets:[[5.6,10.6,'bat',3.575]],sweep:13,tilt:.55,cover:['wood-1-0']},
  A10:{at:[8,28.5],power:.36,targets:[[13.0,28.5,'bat']]},
  S08:{at:[8,28.5],power:.58,targets:[[10.5,28.5]],sweep:7},
  S03:{at:[8,28.5],power:.64,targets:[[9.6,28.5]],sweep:6},
  S04:{at:[3,9],angle:270,power:.44,targets:[[3,10.53,'hound']],sweep:6.8,tilt:.55,yaw:-.64},
  S05:{at:[10,28.5],power:.74,targets:[[8.85,28.5,'hound'],[11.3,28.8,'bat'],[10.3,27.1,'boar']],sweep:7},
  S15:{at:[8,28.5],power:.74,targets:[[11.8,28.5,'hound'],[13.2,28.6,'boar'],[13.4,30.2,'bat',3.2]],sweep:10},
  O01:{at:[7,28.5],power:.94,targets:[[15.67,28.5,'hound']],sweep:15},
  O08:{at:[8,28.5],power:.36,targets:[[12.7,28.5,'ghost'],[13.6,28.75,'shade'],[14.6,29.45,'boar']]},
  O03:{at:[8,28.5],power:.36,targets:[[14.86,28.5,'bat'],[12.83,28.5,'boar'],[15.69,29.97,'hound']],sweep:16},
  O12:{at:[8,28.5],power:.46,targets:[[13.7,26.8,'hound'],[13.1,30.2,'bat']],sweep:12},
  O14:{at:[8,28.5],power:.36,targets:[[15.82,28.9,'boar'],[14.63,28.95,'hound'],[18.1,28.7,'crow',4.1]],sweep:12},
  O15:{at:[8,28.5],power:.36,targets:[[13.10,28.5,'bat',.42],[15.9,28.9,'boar']],sweep:12},
  O16:{at:[8,23],power:.70,targets:[[13.13,23,'bat',.77],[13.6,23.53,'boar'],[12.96,22.7,'ghost']],sweep:15},
};
// These comparisons have authored sequences in the XYZ combat engine.
const spatialPassives=new Set(['AP01','AP02','AP03','AP04','AP05','MP01','MP02','MP03','MP04','MP05',
  'SP01','SP02','SP03','SP04','SP05','OP01','OP02','OP03','OP04','OP05']);
const rosterComparisons=new Set([...spatialPassives].filter(id=>!['AP05','MP03','MP04','MP05'].includes(id)));
const passiveLayouts={
  SP02:{targets:[[11,28.5,'hound']]},SP05:{targets:[[11,28.5,'hound']]},
  SP04:{targets:[[9.6,28.5,'hound'],[14.4,28.92,'boar'],[16,28.5,'stag']]},
  OP01:{angle:90,power:.05,targets:[[9,25,'hound']]},
  OP02:{targets:[[12.4,28.5,'hound'],[10.5,29.6,'boar']]},
  OP03:{angle:90,power:.05,targets:[[11,28.5,'hound']]},
  OP05:{targets:[[12.8,28.5,'hound'],[13.05,28.9,'boar'],[13.3,28.1,'stag'],[16,28.5,'hound']]},
};

function sampleComparison(p){
  const {b,hero,metrics:m}=p;
  if(!m)return;
  for(const q of b.projectiles){
    if(q.followup)m.followups.add(q.id);
    m.effectBoost=Math.max(m.effectBoost,q.effectBoost||0);
    m.soulBoost||=!!q.soulBoost;
  }
  m.shield=Math.max(m.shield,...b.units.filter(u=>u.side===0).map(u=>u.shield||0));
  m.jucheon=Math.max(m.jucheon,hero.jucheon||0);m.jucheonReady||=!!hero.jucheonReady;
  m.retreat=Math.max(m.retreat,Math.hypot(hero.x-p.initial.hero.x,hero.y-p.initial.hero.y));
  m.jump=Math.max(m.jump,p.e.actorWorld(hero).z-p.initial.hero.z);
  m.harmony||=!!hero.harmony;m.lastStand||=!!hero.lastStandUsed;
  m.remnants=Math.max(m.remnants,hero.soulRemnants||0);
  m.expiry=Math.max(m.expiry,hero.nextSummonDiscount||0);
  m.traps=Math.max(m.traps,b.occultTraps?.length||0);
  m.curse=Math.max(m.curse,...b.units.map(u=>u.curseTurns||0));
  m.summons=Math.max(m.summons,b.units.filter(u=>u.summoned).length);
}

function trackComparison(p){
  if(!p.passive)return;
  const {e}=p;
  p.metrics={followups:new Set(),effectBoost:0,shield:0,jucheon:0,jucheonReady:false,damage:0,retreat:0,casts:[],
    soulBoost:false,jump:0,harmony:false,lastStand:false,remnants:0,expiry:0,expiryRecovered:0,
    traps:0,curse:0,summons:0,hits:[],sharedDamage:0,refund:0};
  const hurt=e.hurt,fire=e.fire,expire=e.expireSummon;
  e.hurt=function(target,...args){
    const hp=target.hp,shield=target.shield||0,result=hurt.call(this,target,...args);
    if(this===e){
      const actual=Math.max(0,hp-target.hp);
      if(target.id.startsWith('preview-target'))p.metrics.damage+=actual;
      if(actual)p.metrics.hits.push({target:target.id,damage:actual,source:args[1]});
      if(target.summoned&&String(args[1]).startsWith('preview-target'))
        p.metrics.sharedDamage+=actual+Math.max(0,shield-(target.shield||0));
    }
    return result;
  };
  e.expireSummon=function(target){
    const owner=this.unit(target.summonOwner),focus=owner?.focus??0,result=expire.call(this,target);
    if(this===e&&result&&owner)p.metrics.expiryRecovered+=Math.max(0,owner.focus-focus);
    return result;
  };
  e.fire=function(...args){
    const owner=this.active,before=owner?.focus,side=this.b.side,result=fire.apply(this,args);
    if(this===e&&result)p.metrics.casts.push({id:args[0],side,cost:before-(owner?.focus??before),remaining:owner?.focus,time:p.age});
    return result;
  };
}

function setAt(world,u,[x,y]){
  const floor=world.support(x,y,Infinity,q=>q.landable);
  const q=world.toLegacy({x,y,z:floor?.z??0},floor??false);
  Object.assign(u,{x:q.x,y:q.y+u.h*.5,spawnX:q.x,spawnY:q.y+u.h*.5});
  return u;
}

function start(p){
  const {field,C,skill,scenario,passive}=p,layout={...layouts[skill.id],...passiveLayouts[p.id]};
  if(!layout)throw Error('Missing XYZ preview layout: '+skill.id);
  const world=field.spatial;
  const profile=structuredClone(p.app.profile);
  if(rosterComparisons.has(p.id)){
    const h=structuredClone(p.heroProfile??profile.heroes[skill.cls]);
    h.ranks={[C.baseSkill(skill.cls)]:1,[skill.id]:Math.max(1,h.ranks[skill.id]||1),[p.id]:p.controlOff?0:p.rank};
    profile.heroes[skill.cls]=h;
  }
  const b=C.createBattle(1,profile,'practice',{party:[skill.cls],wind:0});
  for(const key of ['terrain','waters','drafts','fields','zones','stakes','honroEvents','projectiles','queue'])b[key]=[];
  Object.assign(b,{width:field.space.width,height:field.space.height,vertical:false,worldClockSeconds:0,
    honroTopview:1,tvMap3:1,honroStage:1,practiceCombat:true,active:'preview-caster',side:0,phase:'aim',wind:0,
    shot:0,round:1,rng:3171151,nextId:1001,physics:C.makePhysics({gravity:{x:0,y:0}})});
  if(rosterComparisons.has(p.id)&&(passive.turns||passive.lowHealth))b.mode='campaign';
  if(passive?.lowHealth)b.practiceCombat=false;
  const origin=layout.at??[8,28.5];
  const caster=setAt(world,C.makeUnit(skill.cls,0,0,0,{id:'preview-caster',name:classNames[skill.cls],
    loadout:[skill.id],ranks:{[skill.id]:p.rank,...(passive?{[p.id]:p.controlOff?0:p.rank}:null)},
    hp:580,maxHp:800,focus:layout.focus??600,maxFocus:1000,critChance:0}),origin);
  if(rosterComparisons.has(p.id)){
    C.applyHero(caster,profile.heroes[skill.cls],true);
    caster.hp=Math.round(caster.maxHp*.75);
    if(passive.lowHealth)caster.hp=15;
    if(['mana','expiry'].includes(passive.metric))caster.focus=Math.round(caster.maxFocus*.35);
    if(p.id==='AP02')b.rng=0;
  }
  const targets=(passive?.miss&&p.id!=='OP01'?[]:layout.targets).map((at,i)=>{
    const [x,y,model,altitude]=at;
    const kind=model??(scenario.flying?.includes(i)?'bat':['hound','boar','stag'][i%3]);
    const moving=!!scenario.movable||i===0&&['M07','M08','M99'].includes(skill.id);
    const u=setAt(world,C.makeUnit('knight',1,0,0,{id:'preview-target-'+i,name:globalThis.HonroWorld.archetypes[kind]?.name??'표적',
      honroType:kind,honroVariant:kind,hp:scenario.hp??2400,maxHp:scenario.maxHp??scenario.hp??2400,
      loadout:['LA01'],focus:1000,maxFocus:1000,armor:0,fixed:!moving,awake:true,honroActive:true}),[x,y]);
    if(altitude!==undefined){u.summonFloating=true;u.summonXYZ={x,y,z:world.support(x,y)?.z+altitude};}
    if(moving){u.walkSpeed=230;u.maxMove=400;u.moveLeft=400;}
    if(scenario.survivorHp&&i===layout.targets.length-1)u.hp=u.maxHp=scenario.survivorHp;
    if(passive?.incoming||passive?.incomingAfter)u.attack=passive.lowHealth?20:4;
    return u;
  });
  b.units=[caster,...targets];
  if(passive?.ally||['M10','O08','O13'].includes(skill.id))
    b.units.push(setAt(world,C.makeUnit('knight',0,0,0,{id:'preview-ally',name:'동행',loadout:['S00'],
      hp:250,maxHp:800,focus:45,maxFocus:200,acted:true}),[origin[0]+5,origin[1]+1.4]));
  p.events=[];
  const e=new field.Engine(b,ev=>{
    if(ev.type==='fx'){
      if(ev.actorVisual?.skill==='MP03'&&ev.actorVisual.kind==='restore'&&p.metrics){
        p.metrics.refundFocus=caster.focus;
        p.metrics.refund=Math.max(0,caster.focus-(p.metrics.casts[0]?.remaining??caster.focus));
      }
      if(p.events.length>=160)p.events.shift();
      p.events.push(ev);
    }
    p.view?.event(e,ev,p.age);
  },true);
  e.isolatedSkillPreview=true;
  e.checkEnd=()=>false;
  e.enemyAction=()=>{
    const actor=e.active;
    if(actor?.side===1){
      if(passive?.incoming&&!p.fired)return;
      if(p.id==='OP01'&&b.occultTraps?.length){
        const trap=b.occultTraps[0],at=e.actorWorld(actor),to=trap.worldAnchor;
        if(to&&e.walkVector(actor,to.x-at.x,to.y-at.y,e.simulationStep)>0)return;
      }
      if(actor===targets[0]&&b.stakes.length&&['M07','M08','M99'].includes(skill.id)){
        const stake=b.stakes[0],dx=stake.x-actor.x,dy=stake.y-actor.y+actor.h*.5;
        const arrived=stake.usedRounds?.[actor.id]===b.round||stake.crossed?.[actor.id];
        if(!arrived){
          const outward=skill.id==='M99'&&stake.active;
          const motion=outward?{x:1,y:0}:{x:dx,y:dy};
          if(Math.hypot(motion.x,motion.y)>.005&&e.walkVector(actor,motion.x,motion.y,e.simulationStep)>0)return;
        }
      }else if(scenario.enemy&&!p.enemyFired){
        const aim=aimAt(e,actor,C.SKILLS.LA01,caster);
        if(e.fire('LA01',aim.angle,aim.power,true)){p.enemyFired=true;return;}
      }
    }
    e.finishAction(true);
  };
  let angle=layout.angle??0;
  let power=layout.power;
  caster.angle=angle;caster.lastPower=power;caster.tvHeading={x:Math.cos(angle*angleRad),y:-Math.sin(angle*angleRad)};
  if(p.id==='MP04'){
    const ally=b.units.find(u=>u.id==='preview-ally');
    setAt(world,ally,[layout.targets[0][0]-.65,layout.targets[0][1]+.9]);
  }else if(skill.id==='M10'){
    const landing=e.predict(caster,skill,angle,power,undefined,true,true).xyz;
    const ally=b.units.find(u=>u.id==='preview-ally');
    if(landing&&ally)setAt(world,ally,[landing.x-.30,landing.y+.25]);
  }
  if(skill.id==='O11'&&!passive){
    const land=e.predict(caster,skill,angle,power,undefined,true,true).xyz;
    if(land){
      const unit=targets[0],q=setAt(world,unit,[land.x+.35,land.y-3.15]);
      e.placeWorldActor(unit,q,true);
    }
  }
  if(skill.id==='A99')power=[power,.43,.52,.64,.77].find(value=>e.predict(caster,skill,angle,value,targets[0]).unit===targets[0].id)??power;
  if(p.id==='OP04')caster.focus=Math.min(caster.maxFocus,e.manaCost(skill,caster,power)+10);
  if(passive?.incoming){
    b.active=targets[0].id;b.side=1;b.phase='enemy';
    ({angle,power}=aimAt(e,targets[0],C.SKILLS.LA01,caster));
  }
  const pred=e.predict(caster,skill,angle,power);
  const feet=b.units.map(u=>e.actorWorld(u));
  const visible=[...feet,...pred.points.map(q=>q.xyz).filter(Boolean)];
  const framing=[...visible,...feet.map(q=>({...q,z:q.z+1.6}))];
  const shape=pred.spatialShape;
  if(shape?.kind==='ringShell'){
    const {at,radius,width,pitch}=shape,r=radius+width*.5;
    for(let i=0;i<8;i++){
      const theta=i*Math.PI/4,x=at.x+r*Math.cos(theta),y=at.y+r*Math.sin(theta);
      for(const sign of [-1,1])framing.push({x,y,z:at.z+sign*r*Math.sin(pitch)});
    }
  }else if(shape?.kind==='baguaWall'){
    framing.push(...shape.vertices.map(q=>({...q,z:q.z+shape.height})));
  }
  const x0=Math.min(...visible.map(q=>q.x)),x1=Math.max(...visible.map(q=>q.x));
  const y0=Math.min(...visible.map(q=>q.y)),y1=Math.max(...visible.map(q=>q.y));
  const z=Math.max(...visible.map(q=>q.z));
  const sweep=layout.sweep??Math.max(6,Math.hypot(x1-x0,y1-y0)+2.6,z*2.8);
  const viewAngle=layout.yaw??(skill.branch==='sword'?-.49:skill.id==='M11'||skill.id==='M12'?.36:angle*angleRad*.25-.28);
  const tilt=layout.tilt??(skill.branch==='stake'?.84:skill.id==='M05'?.51:.64);
  const focus={x:(x0+x1)/2,y:(y0+y1)/2,z:Math.min(4.2,Math.max(.65,z*.45,skill.id==='M05'?3.0:0))};
  Object.assign(p,{b,e,hero:caster,aim:{angle,power},pred,focus,framing,sweep,viewAngle,tilt,age:0,acc:0,fired:false,
    events:[],follow:false,casts:0,finishedAt:null,jumped:false,jumpCost:0,nextAction:undefined});
  p.initial={hero:{x:caster.x,y:caster.y,z:e.actorWorld(caster).z,hp:caster.hp,focus:caster.focus,maxFocus:caster.maxFocus,move:caster.moveLeft}};
  p.enemyFired=false;
  trackComparison(p);
  p.view?.reset(e);
  if(passive&&!p.controlOff){
    p.control??={app:p.app,id:p.id,C,field,skill,scenario,passive,rank:p.rank,controlOff:true,heroProfile:p.heroProfile};
    p.control.rank=p.rank;
    p.control.heroProfile=p.heroProfile;
    start(p.control);
  }
}

function aimAt(e,actor,skill,target){
  const from=e.projectileOrigin(actor,skill,0).xyz??e.aimWorld(actor),to=e.aimWorld(target);
  const angle=Math.atan2(from.y-to.y,to.x-from.x)/angleRad;
  let aim={angle,power:.36},best=Infinity;
  for(const power of [.05,.12,.2,.28,.36,.44,.55,.68,.8,.94]){
    const hit=e.predict(actor,skill,angle,power,target);
    if(hit.unit===target.id)return {angle,power};
    if(hit.xyz){const d=Math.hypot(hit.xyz.x-to.x,hit.xyz.y-to.y,hit.xyz.z-to.z);if(d<best){best=d;aim={angle,power};}}
  }
  return aim;
}

function fire(p,id=p.skill.id,angle=p.aim.angle,power=p.aim.power){
  const {e,b,hero}=p;
  b.active=hero.id;b.side=0;b.phase='aim';hero.acted=false;hero.loadout=[id];
  hero.ranks[id]??=1;hero.cooldowns={};
  if(id!==p.skill.id)hero.focus=Math.max(hero.focus,220);
  if(e.fire(id,angle,power)){
    p.casts++;p.lastCastRound=b.round;return true;
  }
  return false;
}

function advance(p,dt){
  p.age+=dt;
  action(p);
  p.acc+=dt;
  const step=p.e.simulationStep;
  for(let i=0;i<Math.round(.1/step)&&p.acc>=step;i++,p.acc-=step){p.e.tick(step);sampleComparison(p);}
  if(p.control)advance(p.control,dt);
}

function action(p){
  const {e,b,hero,skill,passive}=p;
  if(p.id==='SP03'&&!p.jumped&&p.age>.2){
    p.jumped=e.jump(hero);p.jumpCost=p.initial.hero.move-hero.moveLeft;
    if(p.jumped)p.fired=true;
  }
  if(p.age>=.64&&!p.fired){
    if(passive?.incoming)p.fired=e.fire('LA01',p.aim.angle,p.aim.power,true);
    else p.fired=fire(p);
  }
  if(!p.fired)return;
  if(rosterComparisons.has(p.id)){
    if(p.id==='AP03'&&hero.retreat&&b.phase==='aim'&&b.side===0)e.moveVector(-1,0,e.simulationStep);
    if((p.id==='MP02'&&b.round<3||p.id==='OP04'&&b.round<9&&!p.metrics.expiry)&&b.phase==='aim'&&b.side===0&&!b.projectiles.length&&p.age>(p.nextAction??1.8)){
      e.wait();p.nextAction=p.age+.4;
    }
  }
  if(skill.id==='M02'&&!p.follow&&b.projectiles.some(q=>q.mode==='gourdIce'&&q.bounces&&q.age>.18))
    p.follow=e.detonateIceGourd();
  if(skill.id==='S04'&&!p.follow&&b.projectiles.some(q=>q.body&&q.age>.32))p.follow=e.manualDive();
  if(b.projectiles.length||hero.meleeAction)return;
  if(!p.follow&&skill.id==='S13'&&hero.meleeFollow==='ready')p.follow=fire(p,'S00');
  if(!p.follow&&skill.id==='A10'&&p.age>=1.52)p.follow=fire(p,'A14');
  if(skill.id==='O14'){
    const eater=b.units.find(u=>u.summonKind==='eater'&&!u.dead);
    if(!p.follow&&eater&&p.age>=2.28){
      const shot=p.C.SKILLS.O01,from=e.projectileOrigin(hero,shot,0).xyz,to=e.aimWorld(eater);
      const angle=Math.atan2(from.y-to.y,to.x-from.x)/angleRad;
      const power=[.48,.59,.72,.84,.94].find(value=>e.predict(hero,shot,angle,value,eater).unit===eater.id);
      p.follow=fire(p,'O01',angle,power??.94);
    }else if(p.follow&&eater&&p.age>=4.2){
      // Let the actual expiry path release survivors after the demonstrated attack.
      b.round=Math.max(b.round,eater.summonExpires+1);
      e.expireSummon(eater);
    }
  }
  if(skill.id==='M09'&&b.phase==='aim'&&b.stakes.length===1&&p.casts===1)fire(p,'M09',315,.36);
  if(!p.follow&&skill.id==='M09'&&b.stakes.length===2)p.follow=e.useGate();
  if(!p.follow&&skill.id==='O08'&&p.age>=2.05&&b.units.some(u=>u.manifested))p.follow=fire(p,'O01',0,.66);
  if(!p.follow&&skill.id==='O09'&&p.age>=2.3&&b.phase==='aim'&&b.active===hero.id){
    if(b.units.some(u=>u.enthrall?.owner===hero.id))e.wait();
    else p.follow=true;
  }
  if(!passive&&!p.follow&&skill.id==='O10'&&b.units.some(u=>u.earthbind)&&p.age>=1.8)p.follow=fire(p,'O01');
  if(!p.follow&&skill.id==='O15'&&b.units.some(u=>u.summonKind==='echo')&&p.age>=2.3)p.follow=fire(p,'O01',0,.59);
  if(passive?.sequence&&p.casts<passive.sequence.length&&p.age>1.7&&b.phase==='aim'&&b.side===0){
    if(!rosterComparisons.has(p.id))b.round=Math.max(b.round,p.lastCastRound+1);
    const id=passive.sequence[p.casts],target=b.units.find(u=>u.side===1&&!u.dead);
    const aim=target&&id!=='O11'?aimAt(e,hero,p.C.SKILLS[id],target):p.aim;
    fire(p,id,aim.angle,aim.power);
  }
}

export function installSpatialPreviews(G,loadField){
  const api=G.HonroSkillPreview;
  if(!api)return;
  let current;
  const release=()=>{
    current?.observer?.disconnect();
    current?.view?.dispose();
    current?.status?.remove();
    current=null;
  };
  api.release=p=>{if(p&&current===p)release();};
  api.replay=p=>{
    if(!p||current!==p||!p.view)return false;
    start(p);
    p.cycle++;
    return true;
  };
  api.updateRank=(p,hero)=>{
    if(!p?.spatial)return;
    const rank=Math.max(1,hero.ranks[p.id]||0);
    p.heroProfile=hero;
    if(p.rank===rank)return;
    p.rank=rank;
    api.replay(p);
  };
  api.setup=(app,id,hero,canvas,options)=>{
    const C=G.HONRO_CORE,passive=api.passiveScenarios[id],skill=C.SKILLS[id==='MP04'?'M06':passive?.cast??id];
    release();
    const p={app,id,canvas,C,skill,passive,rank:Math.max(1,hero.ranks[id]||0),
      scenario:{...api.scenarios[skill?.id],...passive},spatial:true,cycle:0,heroProfile:hero};
    current=p;
    const status=document.createElement('p');
    status.setAttribute('role','status');status.dataset.previewLoad='';
    status.textContent='3D 미리보기 준비 중…';canvas.after(status);p.status=status;
    p.observer=new MutationObserver(()=>{if(current===p&&!canvas.isConnected)release();});
    p.observer.observe(app.root.contains(canvas)?app.root:app.modal,{childList:true,subtree:true});
    // The authored positions use the existing Yeonmok training ground, even
    // when the campaign loads a different map revision through the title.
    loadField().then(field=>{
      if(current!==p||!canvas.isConnected)return;
      p.field=field;
      {
        if(!skill||!p.scenario)throw Error('Missing 3D skill scenario: '+id);
        p.view=field.Scene.createSkillPreview(canvas,undefined,layouts[skill.id]?.cover);
        start(p);
      }
      status.remove();
    }).catch(error=>{
      if(current!==p||!canvas.isConnected)return;
      console.warn('Full 3D skill presentation unavailable',error);
      p.observer.disconnect();
      p.view?.dispose();
      p.view=null;p.e=null;
      status.dataset.previewFailed='';
      status.textContent='3D 미리보기를 불러오지 못했습니다.';
      if(options?.retry){
        const retry=document.createElement('button');
        retry.type='button';retry.textContent='다시 시도';retry.onclick=options.retry;
        status.append(' ',retry);
      }
    });
    return p;
  };
  api.tick=(app,p,dt)=>{
    if(!p.canvas.isConnected){if(current===p)release();return;}
    if(!p.e)return;
    advance(p,dt);
    p.view.motionAlpha=Math.min(1,p.acc/p.e.simulationStep);
    p.stats=p.view.draw(p.e,dt,p.age,p.fired?null:p.pred,p.focus,p.sweep,!p.fired,p.viewAngle,p.tilt,p.aim.power*Math.max(0,Math.min(1,(p.age-.40)/.24)),p.framing);
    const observation=p.canvas.closest('.skill-preview-shell,[data-skill-preview]')?.querySelector('.preview-observation');
    if(observation){
      const measure=demo=>p.id==='MP04'?Math.max(...demo.b.units.map(u=>u.shield)):
        p.id==='AP05'?demo.events.filter(ev=>ev.damage>0).reduce((sum,ev)=>sum+ev.damage,0):
        p.id==='MP05'?(demo.hero.jucheonReady?'주천 완성':Math.round(demo.hero.jucheon??0)):
        Math.round(demo.metrics.refundFocus??demo.metrics.casts[0]?.remaining??demo.hero.focus);
      const text=p.control?p.passive.label+' · '+(rosterComparisons.has(p.id)?api.describe(p):measure(p.control)+' → '+measure(p)):
        p.skill.name+(p.fired?' · 실행':' · 조준');
      if(observation.textContent!==text)observation.textContent=text;
    }
    const waitingForFollow=['A10','O08','O09','O14','O15','S13'].includes(p.skill.id)&&!p.follow;
    const eaterActive=p.skill.id==='O14'&&p.b.units.some(u=>u.summonKind==='eater'&&!u.dead);
    const resolved=!p.passive||api.passiveResolved(p)&&(!p.passive.sequence||p.casts>=p.passive.sequence.length);
    const idle=resolved&&p.age>2.4&&p.fired&&!p.b.projectiles.length&&!p.hero.meleeAction&&p.b.phase!=='summon'&&
      !eaterActive&&!p.view.effectsPlaying()&&(!waitingForFollow||p.age>=(p.skill.id==='O09'?11:6));
    if(idle)p.finishedAt??=p.age;
    else p.finishedAt=null;
    if(!p.hold&&(p.age>(p.passive?24:14)||(p.finishedAt!==null&&p.age-p.finishedAt>=1.05))){
      start(p);p.cycle++;
    }
  };
}
