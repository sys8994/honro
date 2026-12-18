// Exercise the real stage-one registry in isolated combat copies. The loaded
// campaign engine supplies the world, data, cast dispatch and fixed substep.
() => {
  const {engine:live, scene, stage}=HonroApp, C=HONRO_CORE;
  if(stage.id!==1 || !scene.world3d || !live.usesWorldCombat)throw Error('The Yeonmok M2 view is required');
  const {combat3d:world,b:base}=live;
  const source=JSON.stringify(base);
  const start=performance.now(), casts=[];
  const expectedImmediate=new Set(['A10','M14','S00','S02','S03','S05','S07','S08','HBM01','HBM02','HBM03']);
  const delayed=new Set(['waveRing','skyWait','microWait','ironEmitter','microEmitter']);
  const finite=q=>!!q&&['x','y','z'].every(key=>Number.isFinite(q[key]));
  const delta=(a,b)=>finite(a)&&finite(b)?Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z):null;
  const position=(unit,at)=>{
    const support=world.support(at.x,at.y);
    if(!support?.landable)throw Error(`Unusable test support at ${at.x}, ${at.y}`);
    const p=world.toLegacy({...at,z:support.z},true);
    Object.assign(unit,{x:p.x,y:p.y+unit.h*.5,vx:0,vy:0,dead:false,retreat:false,acted:false,stun:0,
      fixed:unit.side===1&&!!HonroWorld.archetypes[unit.honroVariant||unit.honroType]?.flying,
      hp:5000,maxHp:5000,focus:1000000,maxFocus:1000000,cooldowns:{},awake:true,airborne:false,
      moving:0,jumping:false,honroActive:true,moveLeft:unit.maxMove,shield:0,equipmentIds:[]});
    delete unit.moveTarget;delete unit.tvPath;delete unit.meleeFollow;delete unit.beastAction;
    delete unit.meleeAction;delete unit.honroMonsterWindup;
  };

  const playerSkills=Object.values(C.SKILLS).filter(s=>/^[AMSO]\d\d$/.test(s.id)&&!s.enemyOnly&&!s.passive)
    .sort((a,b)=>a.id.localeCompare(b.id));
  const enemyRoles=new Map();
  for(const u of base.units){
    if(u.side!==1||u.honroObjectiveTarget||!u.loadout.length)continue;
    const key=u.honroVariant||u.honroType||u.role;
    if(!enemyRoles.has(key))enemyRoles.set(key,{key,unit:u,source:'active roster'});
  }
  const authorStage=HONRO_PROJECT.stages.find(s=>s.metadata?.stageId===stage.id);
  for(const kind of [
    ...(authorStage?.units.filter(u=>u.side===1).map(u=>u.kind)??[]),
    ...base.honroEvents.filter(e=>e.action?.type==='spawn').map(e=>e.action.kind),
    ...(globalThis.HONRO_MONSTER_DIVERSITY?.[stage.id]?.slots??[]).flatMap(slot=>slot.slice(1,3))
  ])if(HonroWorld.archetypes[kind]&&!enemyRoles.has(kind))enemyRoles.set(kind,{key:kind,source:'authored roster or wave'});
  const enemySkills=[];
  for(const role of enemyRoles.values()){
    const loadout=role.unit?.loadout??HonroWorld.archetypes[role.key].skills;
    for(const id of loadout)enemySkills.push({skill:C.SKILLS[id],role});
  }
  const near={x:6.5,y:17.4};
  function fixture(skill, role, variant) {
    const b=structuredClone(base);
    const hero=b.units.find(u=>u.side===0&&!u.summoned), nativeEnemy=b.units.find(u=>u.side===1&&!u.honroObjectiveTarget);
    const cast=role?role.unit?b.units.find(u=>u.id===role.unit.id):HonroWorld.createEnemy(b,{kind:role.key,level:stage.id,x:0,y:0,index:700,absolute:true}):hero;
    const target=role?hero:nativeEnemy;
    if(!cast||!target||cast===target)throw Error('Detached caster or target is missing');
    Object.assign(cast,{cls:skill.cls,loadout:[skill.id],ranks:{[skill.id]:4,...(variant==='volley'?{AP01:2}:{})}});
    const close=expectedImmediate.has(skill.id),reverse=variant==='reverse';
    const step=close?.62:4.5;
    const far={x:near.x+step,y:near.y},from=reverse?far:near,to=reverse?near:far;
    position(cast,from);
    position(target,to);
    if(!role){
      Object.assign(target,{honroType:undefined,honroVariant:undefined,honroMonsterState:undefined,fixed:false});
    }
    Object.assign(b,{mode:'practice',practiceCombat:true,active:cast.id,side:cast.side,phase:role?'enemy':'aim',units:[cast,target],
      projectiles:[],zones:[],stakes:[],volley:undefined,wind:reverse?23:0});
    return {e:new live.constructor(b),cast,target,b,angle:reverse?180:0,power:reverse?.36:.62};
  }

  function audit(skill, role=null, variant='standard') {
    const result={skill:skill?.id??'unregistered',actor:role?.key??skill?.cls,source:role?.source??'player registry',variant};
    try {
      const {e,cast,target,b,angle,power}=fixture(skill,role,variant);
      const policy=C.spatialPolicy(skill),immediate=expectedImmediate.has(skill.id);
      if(!!policy===immediate)throw Error('Unexpected immediate/flight policy');
      const previous=JSON.stringify(b), targetHP=target.hp, modes=new Set(), born=new Set(), visited=new Set(), events={};
      const p0=performance.now();
      const order=variant==='queued-turn'?{age:.11,delta:Math.PI/6,heading:Math.PI/6}:undefined;
      const ai=variant==='ai-pick'?e.bestShot(cast,skill,target):null;
      if(variant==='ai-pick'&&!ai?.reachable)throw Error('AI did not find its reachable shot');
      const shotAngle=ai?.angle??angle, shotPower=ai?.power??power;
      // The full live checkpoint is rechecked outside the cast loop. Here a
      // private forecast must also preserve the native fixture and its RNG.
      const preview=order?e.predictTurn(cast,shotAngle,shotPower,order):policy?e.predict(cast,skill,shotAngle,shotPower,target,true):null;
      const previewMs=performance.now()-p0;
      if(JSON.stringify(b)!==previous)throw Error('Preview modified the replay fixture');
      if(preview&&(!finite(preview.xyz)||preview.points.length<2||preview.points.some(q=>!finite(q.xyz))
        ||(preview.paths??[]).some(path=>path.some(q=>!finite(q.xyz)))))throw Error('Invalid XYZ preview path');
      e.onEvent=ev=>{if(ev.type==='fx')events[ev.name]=(events[ev.name]||0)+1;};
      if(!e.fire(skill.id,shotAngle,shotPower,!!role,order))throw Error('Native fire rejected the cast');
      const roots=b.projectiles.filter(p=>!p.echoSource),root=roots[Math.floor(roots.length/2)];
      if(policy&&(!root||root.xyz?.version!==1||!finite(root.xyz)))throw Error('Root lacks versioned XYZ state');
      if(immediate&&roots.some(p=>p.xyz&&Math.hypot(p.xyz.vx,p.xyz.vy,p.xyz.vz)>1e-8))
        throw Error('A direct action launched a ballistic projectile');
      let first=null, end=null, ticks=0;
      e.onWorldContact=(p,h)=>{if(p===root&&!first&&(h.unit||h.terrain))first={xyz:h.xyz,id:h.unit?.id??h.terrain?.id};};
      const watch=p=>{
        modes.add(p.mode); born.add(p.id);
        if(p.xyz){
          if(p.xyz.version!==1||!finite(p.xyz)||!['vx','vy','vz'].every(key=>Number.isFinite(p.xyz[key])))
            throw Error(`Malformed ${p.mode} spatial state`);
          visited.add(p.id);
        } else if(!delayed.has(p.mode)&&policy&&(!p.child||p.age>0))throw Error(`${p.mode} bypassed XYZ`);
      };
      const rootMode=root?.mode;
      const engineTick=immediate||variant==='volley';
      const busy=()=>engineTick?b.phase==='flight':b.projectiles.length>0;
      for(;ticks<1550&&busy();ticks++){
        const pending=[...b.projectiles];
        for(const p of pending)watch(p);
        if(engineTick)e.tick(e.simulationStep);
        else for(const p of pending)if(b.projectiles.includes(p)){
          e.stepProjectile(p,e.simulationStep);
          watch(p);
        }
        if(root&&!end&&(!b.projectiles.includes(root)||root.mode!==rootMode||root.returning||root.wraithState==='manifest'))
          end=root.xyz?{...root.xyz}:null;
      }
      if(busy())throw Error('Action exceeded the fixed-step bound');
      if(variant==='volley'&&born.size<3)throw Error(`Expected autonomous arrows, saw ${born.size}`);
      if(order){
        if(root?.worldArc?(root.turned||root.turnOrder||preview.turnIndex!==undefined):(!root?.turned||preview.turnIndex===undefined))
          throw Error('The active A09 cast did not follow its versioned steering policy');
      }
      let summonBolt=false;
      if(variant==='lantern'){
        if(!b.units.some(u=>u.summonKind==='lantern')||!e.runSummonTurn(cast.id))throw Error('Native lantern turn did not begin');
        for(let i=0;i<900&&b.phase==='summon';i++){
          const shots=[...b.projectiles];
          e.tick(e.simulationStep);
          for(const shot of shots){watch(shot);summonBolt ||= shot.mode==='summonBolt'&&shot.xyz?.version===1;}
        }
        if(!summonBolt)throw Error('Native lantern turn emitted no XYZ homing bolt');
      }
      const firstExpected=preview?.firstContact?.xyz;
      const firstError=delta(firstExpected,first?.xyz),endError=delta(preview?.xyz,end);
      // S12 predicts the centre only. Its last surviving blade may resolve
      // after that centre reaches a surface.
      const comparable=!!preview&&variant!=='volley'&&!root?.worldOrbit;
      const parityProblem=comparable&&(!!firstExpected!==!!first||firstError!==null&&firstError>1e-6
        ||endError===null||endError>1e-6);
      Object.assign(result,{policy:policy&&`${policy.type}/${policy.stopper}`,power:shotPower,ticks,modes:[...modes],born:born.size,
        xyzShots:visited.size,previewMs,firstError,endError,comparable,summonBolt,
        first: first&&{...first},previewFirst: firstExpected??null,previewEnd:preview?.xyz??null,actualEnd:end,
        damage:targetHP-target.hp,stakes:b.stakes.length,summons:b.units.filter(u=>u.summoned).map(u=>u.summonKind),events});
      if(parityProblem)throw Error('Predicted and replay contact or primary endpoint diverged');
      if((ai||variant==='lantern'||role&&immediate)&&result.damage<=0)throw Error('Native action resolved without damage');
      result.pass=true;
    } catch(error) {
      Object.assign(result,{pass:false,error:String(error)});
    }
    casts.push(result);
  }
  for(const skill of playerSkills)audit(skill);
  for(const {skill,role} of enemySkills)audit(skill,role);
  for(const id of ['A01','A02','A09','A11','A12','A13','A15','M02','M03','M05','M07','M09','M11','M12','M15',
    'S01','S04','S06','S11','S12','S13','S15','O02','O03','O04','O05','O12','O15','O16'])audit(C.SKILLS[id],null,'reverse');
  audit(C.SKILLS.A01,null,'volley');
  audit(C.SKILLS.A09,null,'queued-turn');
  audit(C.SKILLS.O12,null,'lantern');
  const ranged=enemySkills.find(({skill})=>skill?.id==='HCW01');
  if(ranged)audit(ranged.skill,ranged.role,'ai-pick');
  const liveUnchanged=JSON.stringify(live.b)===source;
  return {chapter:stage.id,scope:'Actual Yeonmok M2; detached registry casts and fixed substeps',liveUnchanged,casts,
    summary:{playerSkills:playerSkills.length,enemySkills:enemySkills.length,enemyRoles:[...enemyRoles.keys()],
      cases:casts.length,passed:casts.filter(r=>r.pass).length,previewComparisons:casts.filter(r=>r.comparable).length,
      fixtureTimeMs:performance.now()-start}};
}
