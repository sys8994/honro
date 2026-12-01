const angleRad=Math.PI/180;
const classNames={archer:'설오',mage:'담허',knight:'휘겸',occultist:'소단'};
const layouts={
  A01:{at:[8,28.5],power:.47,targets:[[14,28.5]],sweep:10},
  M01:{at:[5,28.5],power:.51,targets:[[12,28.5]]},
  M02:{at:[3.45,28.5],power:.53,targets:[[13.65,29.1]]},
  M04:{at:[5,28.5],power:.48,targets:[[13.8,29.5],[12.2,29.8],[14.8,28.9]]},
  M05:{at:[5,28.5],power:.48,targets:[[13.5,29.6],[15,29.1],[14,28.1]],sweep:16},
  M06:{at:[5,28.5],power:.48,targets:[[13.9,29.3]]},
  M11:{at:[8,17],angle:110,power:1,targets:[[7.483,15.58],[7.321,13.2],[8.761,17.25]],sweep:19},
  M12:{at:[5,27.7],power:.66,targets:[],sweep:17},
  M13:{at:[5,28.5],power:.57,targets:[[14,29.8],[14.7,29.4]]},
  M14:{at:[11,28],power:.64,targets:[[8,28],[11,29]]},
  M15:{at:[5,27.2],power:.5,targets:[],sweep:15},
  A09:{at:[8,28.5],power:.38,targets:[[14,28.5]],sweep:13},
  A10:{at:[8,28.5],power:.56,targets:[[15.3,28.5]]},
  S08:{at:[8,28.5],power:.58,targets:[[10.5,28.5]],sweep:7},
  S03:{at:[8,28.5],power:.64,targets:[[9.6,28.5]],sweep:6},
  S04:{at:[8,28.5],power:.44,targets:[[10.8,28.7]],sweep:10},
  S05:{at:[10,28.5],power:.74,targets:[[8.85,28.5],[11.3,28.8],[10.3,27.1]],sweep:7},
  O01:{at:[7,28.5],power:.94,targets:[[17,28.5]],sweep:15},
  O16:{at:[8,23],power:.70,targets:[[13.5,23.5],[14,22.7]],sweep:15},
};
// These comparisons have authored sequences in the XYZ combat engine.
const spatialPassives=new Set(['AP05','MP03','MP04','MP05']);

function setAt(world,u,[x,y]){
  const floor=world.support(x,y,Infinity,q=>q.landable);
  const q=world.toLegacy({x,y,z:floor?.z??0},floor??false);
  Object.assign(u,{x:q.x,y:q.y+u.h*.5,spawnX:q.x,spawnY:q.y+u.h*.5});
  return u;
}

function start(p){
  const {field,C,skill,scenario,passive}=p,layout=layouts[skill.id]??{};
  const world=field.spatial;
  const b=C.createBattle(1,structuredClone(p.app.profile),'practice',{party:[skill.cls],wind:0});
  for(const key of ['terrain','waters','drafts','fields','zones','stakes','honroEvents','projectiles','queue'])b[key]=[];
  Object.assign(b,{width:field.space.width,height:field.space.height,vertical:false,worldClockSeconds:0,
    honroTopview:1,tvMap3:1,honroStage:1,practiceCombat:true,active:'preview-caster',side:0,phase:'aim',wind:0,
    shot:0,round:1,rng:3171151,nextId:1001,physics:C.makePhysics({gravity:{x:0,y:0}})});
  const origin=layout.at??[8,28.5];
  const caster=setAt(world,C.makeUnit(skill.cls,0,0,0,{id:'preview-caster',name:classNames[skill.cls],
    loadout:[skill.id],ranks:{[skill.id]:p.rank,...(passive?{[p.id]:p.controlOff?0:p.rank}:null)},
    hp:580,maxHp:800,focus:600,maxFocus:1000,critChance:0}),origin);
  const near=skill.branch==='sword'||skill.id==='S08';
  const nominal=scenario.positions??(near?[455,510]:[1000,1150]);
  const positions=layout.targets??nominal.map((v,i)=>[origin[0]+(v-360)*(near?.013:.010),origin[1]+(i%2)*.42]);
  const targets=(passive?.miss?[]:positions).map((at,i)=>{
    const flying=scenario.flying?.includes(i),u=C.makeUnit('knight',1,0,0,{id:'preview-target-'+i,name:'표적',
      honroType:flying?'bat':'hound',honroVariant:flying?'bat':'hound',hp:scenario.hp??2400,maxHp:scenario.maxHp??scenario.hp??2400,
      loadout:['LA01'],focus:1000,maxFocus:1000,armor:0,fixed:!scenario.movable,awake:true,honroActive:true});
    return setAt(world,u,at);
  });
  b.units=[caster,...targets];
  if(passive?.ally||['M10','O08','O13'].includes(skill.id))
    b.units.push(setAt(world,C.makeUnit('knight',0,0,0,{id:'preview-ally',name:'동행',loadout:['S00'],
      hp:250,maxHp:800,focus:45,maxFocus:200,acted:true}),[origin[0]+5,origin[1]+1.4]));
  p.events=[];
  const e=new field.Engine(b,ev=>{
    if(ev.type==='fx'){
      if(p.events.length>=160)p.events.shift();
      p.events.push(ev);
    }
    p.view?.event(e,ev);
  },true);
  e.suppressWorldHitVfx=true;
  e.checkEnd=()=>false;
  e.enemyAction=()=>{
    const actor=e.active;
    if(scenario.enemy&&actor?.side===1&&!p.enemyFired){
      if(b.stakes.length&&['M07','M99'].includes(skill.id)){
        const stake=b.stakes[0];
        if(e.walkVector(actor,stake.x-actor.x,stake.y-actor.y+actor.h*.5,p.C.STEP)>0)return;
      }else if(e.fire('LA01',180,.42,true)){p.enemyFired=true;return;}
    }
    e.finishAction(true);
  };
  const angle=layout.angle??0;
  let power=layout.power??(near?.68:.54);
  if(targets.length&&!near&&!layout.power){
    const t=targets[0],dst=e.aimWorld(t);
    let best=Infinity;
    for(const charge of [.36,.48,.60,.72,.85]){
      const hit=e.predict(caster,skill,angle,charge,undefined,false);
      const d=hit.unit===t.id?0:hit.xyz?Math.hypot(hit.xyz.x-dst.x,hit.xyz.y-dst.y):Infinity;
      if(d<best){best=d;power=charge;}
    }
  }
  caster.angle=angle;caster.lastPower=power;caster.tvHeading={x:Math.cos(angle*angleRad),y:-Math.sin(angle*angleRad)};
  if(p.id==='MP04'){
    const ally=b.units.find(u=>u.id==='preview-ally');
    setAt(world,ally,[layout.targets[0][0]-.65,layout.targets[0][1]+.9]);
  }else if(skill.id==='M10'){
    const landing=e.predict(caster,skill,angle,power,undefined,true,true).xyz;
    const ally=b.units.find(u=>u.id==='preview-ally');
    if(landing&&ally)setAt(world,ally,[landing.x-.30,landing.y+.25]);
  }
  const pred=e.predict(caster,skill,angle,power);
  const visible=[...b.units.map(u=>e.actorWorld(u)),...pred.points.map(q=>q.xyz).filter(Boolean)];
  const x0=Math.min(...visible.map(q=>q.x)),x1=Math.max(...visible.map(q=>q.x));
  const y0=Math.min(...visible.map(q=>q.y)),y1=Math.max(...visible.map(q=>q.y));
  const z=Math.max(...visible.map(q=>q.z));
  const sweep=layout.sweep??Math.max(6,Math.hypot(x1-x0,y1-y0)+2.6,z*2.8);
  const focus={x:(x0+x1)/2,y:(y0+y1)/2,z:Math.min(4.2,Math.max(.65,z*.45,skill.id==='M05'?3.0:0))};
  Object.assign(p,{b,e,hero:caster,aim:{angle,power},pred,focus,sweep,age:0,acc:0,fired:false,
    events:[],follow:false,casts:0,finishedAt:null});
  p.enemyFired=false;
  p.view?.reset(e);
  if(passive&&!p.controlOff){
    p.control??={app:p.app,id:p.id,C,field,skill,scenario,passive,rank:p.rank,controlOff:true};
    start(p.control);
  }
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
  for(let i=0;i<12&&p.acc>=p.C.STEP;i++,p.acc-=p.C.STEP)p.e.tick(p.C.STEP);
  if(p.control)advance(p.control,dt);
}

function action(p){
  const {e,b,hero,skill,passive}=p;
  if(p.age>=.64&&!p.fired)p.fired=fire(p);
  if(!p.fired)return;
  if(skill.id==='M02'&&!p.follow&&b.projectiles.some(q=>q.mode==='gourdIce'&&q.bounces&&q.age>.18))
    p.follow=e.detonateIceGourd();
  if(skill.id==='S04'&&!p.follow&&b.projectiles.some(q=>q.body&&q.age>.32))p.follow=e.manualDive();
  if(b.projectiles.length||hero.meleeAction)return;
  if(!p.follow&&skill.id==='S13'&&hero.meleeFollow==='ready')p.follow=fire(p,'S00');
  if(!p.follow&&skill.id==='A10'&&p.age>=1.52)p.follow=fire(p,'A14');
  if(skill.id==='M09'&&b.phase==='aim'&&b.stakes.length===1&&p.casts===1)fire(p,'M09',315,.36);
  if(!p.follow&&skill.id==='M09'&&b.stakes.length===2)p.follow=e.useGate();
  if(!p.follow&&skill.id==='O10'&&b.units.some(u=>u.earthbind)&&p.age>=1.8)p.follow=fire(p,'O01');
  if(!p.follow&&skill.id==='O15'&&b.units.some(u=>u.summonKind==='echo')&&p.age>=2.3)p.follow=fire(p,'O01');
  if(passive?.sequence&&p.casts<passive.sequence.length&&p.age>1.7&&b.phase==='aim'){
    b.round=Math.max(b.round,p.lastCastRound+1);
    fire(p,passive.sequence[p.casts]);
  }
}

// Keep the comparison rules for the remaining passives and draw their live
// state with the same meshes, poses and effects as the XYZ previews.
function comparisonView(p,setup){
  const demo=setup(p.app,p.id,p.heroProfile,p.canvas,{headless:true});
  demo.hold=true;
  const scale=p.field.spatial.scale,width=demo.b.width/scale,floor=demo.b.terrain[0].y;
  const toWorld=(x,_y,z=0)=>({x:x/scale,y:0,z});
  const support=(x,y,ceiling=Infinity)=>ceiling>=0?{x,y,z:0}:null;
  const toPoint=(x,y)=>toWorld(x,y,Math.max(0,(floor-y)/scale));
  const space={scale,toWorld,support};
  p.view??=p.field.Scene.createSkillPreview(p.canvas,{width,space});
  const b={...demo.b};
  const render={b,combat3d:space,actorWorld:u=>toPoint(u.x,u.y),unit:id=>demo.e.unit(id),
    get active(){return demo.e.active;}};
  Object.assign(p,{demo,render,toPoint,focus:{x:(demo.bounds.left+demo.bounds.right)/2/scale,y:0,z:1},
    sweep:Math.max(6,(demo.bounds.right-demo.bounds.left)/scale+2),finishedAt:null});
  p.view.reset(render);
}

function drawComparison(p,dt,api,setup,tick){
  const {demo,render,toPoint}=p;
  tick(p.app,demo,dt);
  const projectiles=demo.b.projectiles.map(q=>{
    const xyz={...toPoint(q.x,q.y),vx:q.vx/render.combat3d.scale,vy:0,vz:-q.vy/render.combat3d.scale};
    return {...q,xyz};
  });
  Object.assign(render.b,demo.b,{projectiles});
  for(const q of projectiles)render.onWorldFlight?.(q,q.xyz,demo.age);
  for(const ev of demo.events.splice(0)){
    if(ev.type!=='fx')continue;
    p.view.event(render,{...ev,xyz:toPoint(ev.x,ev.y),
      xyz2:Number.isFinite(ev.x2)&&Number.isFinite(ev.y2)?toPoint(ev.x2,ev.y2):undefined});
  }
  p.age=demo.age;p.fired=demo.fired;
  p.stats=p.view.draw(render,dt,demo.age,null,p.focus,p.sweep,!demo.fired);
  const observation=p.canvas.closest('.skill-preview-shell')?.querySelector('.preview-observation');
  if(observation){
    const label=p.passive.label+' · '+api.describe(demo);
    if(observation.textContent!==label)observation.textContent=label;
  }
  if(demo.fired&&!projectiles.length&&!demo.hero.meleeAction&&api.passiveResolved(demo))p.finishedAt??=demo.age;
  if(!p.hold&&(demo.age>24||p.finishedAt!==null&&demo.age-p.finishedAt>2.2&&demo.age>4)){
    comparisonView(p,setup);p.cycle++;
  }
}

export function installSpatialPreviews(G,product,loadField){
  const api=G.HonroSkillPreview;
  if(!api)return;
  const {setup:legacySetup,tick:legacyTick}=api;
  let current;
  const release=()=>{
    current?.observer?.disconnect();
    current?.view?.dispose();
    current=null;
  };
  api.setup=(app,id,hero,canvas,options)=>{
    const C=G.HONRO_CORE,passive=api.passiveScenarios[id],skill=C.SKILLS[id==='MP04'?'M06':passive?.cast??id];
    release();
    if(!product.world3d)return legacySetup(app,id,hero,canvas,options);
    const p={app,id,canvas,C,skill,passive,rank:Math.max(1,hero.ranks[id]||0),
      scenario:api.scenarios[skill?.id],spatial:true,cycle:0,heroProfile:hero,
      comparison:!!passive&&!spatialPassives.has(id)};
    current=p;
    const status=document.createElement('p');
    status.setAttribute('role','status');status.dataset.previewLoad='';
    status.textContent='3D 미리보기 준비 중…';canvas.after(status);
    p.observer=new MutationObserver(()=>{if(current===p&&!canvas.isConnected)release();});
    p.observer.observe(app.modal,{childList:true,subtree:true});
    loadField(1).then(field=>{
      if(current!==p||!canvas.isConnected)return;
      p.field=field;
      if(p.comparison)comparisonView(p,legacySetup);
      else{
        if(!skill||!p.scenario)throw Error('Missing 3D skill scenario: '+id);
        p.view=field.Scene.createSkillPreview(canvas);
        start(p);
      }
      status.remove();
    }).catch(error=>{
      if(current!==p||!canvas.isConnected)return;
      console.warn('Full 3D skill presentation unavailable',error);
      release();
      p.view=null;p.e=null;p.demo=null;
      status.textContent='3D 미리보기를 불러오지 못했습니다.';
    });
    return p;
  };
  api.tick=(app,p,dt)=>{
    if(!p.spatial)return legacyTick(app,p,dt);
    if(!p.canvas.isConnected){if(current===p)release();return;}
    if(p.demo){drawComparison(p,dt,api,legacySetup,legacyTick);return;}
    if(!p.e)return;
    advance(p,dt);
    p.stats=p.view.draw(p.e,dt,p.age,p.fired?null:p.pred,p.focus,p.sweep,!p.fired);
    const observation=p.canvas.closest('.skill-preview-shell')?.querySelector('.preview-observation');
    if(observation){
      const measure=demo=>p.id==='MP04'?Math.max(...demo.b.units.map(u=>u.shield)):
        p.id==='AP05'?demo.events.filter(ev=>ev.damage>0).reduce((sum,ev)=>sum+ev.damage,0):
        p.id==='MP05'?(demo.hero.jucheonReady?'주천 완성':Math.round(demo.hero.jucheon??0)):Math.round(demo.hero.focus);
      const text=p.control?p.passive.label+' · '+measure(p.control)+' → '+measure(p):
        p.skill.name+(p.fired?' · 실행':' · 조준');
      if(observation.textContent!==text)observation.textContent=text;
    }
    const idle=p.fired&&!p.b.projectiles.length&&!p.hero.meleeAction;
    if(idle)p.finishedAt??=p.age;
    else p.finishedAt=null;
    if(!p.hold&&(p.age>12||(p.finishedAt!==null&&p.age-p.finishedAt>2.4&&p.age>3.4))){
      start(p);p.cycle++;
    }
  };
}
