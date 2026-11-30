() => {
  const {engine: live, scene, stage} = HonroApp, C = HONRO_CORE;
  const assert = (value,message) => {if (!value) throw Error(message);};
  assert(stage.id===1 && live.usesWorldCombat && !!live.combat3d && scene.world3d, 'Missing real Yeonmok M2 runtime');
  const world=live.combat3d;
  const cases={};
  const near=(a,b)=>a&&b ? Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z) : null;
  const xy=(x,y)=>({x,y});
  const bearing=(a,b)=>Math.atan2(a.y-b.y,b.x-a.x)*180/Math.PI;
  const stableState=e=>JSON.stringify(e.b);
  const position=(unit, at)=>{
    const support=world.support(at.x,at.y);
    assert(support?.landable,`Fixture ${at.x},${at.y} is unsupported (${support?.kind})`);
    const {x,y}=world.toLegacy({...at,z:support.z},true);
    Object.assign(unit,{x,y:y+unit.h*.5,hp:5000,maxHp:5000,dead:false,stun:0,retreat:false,airborne:false,honroActive:true});
  };
  const fixture=(id,from,to,flying=false)=>{
    const b=structuredClone(live.b), skill=C.SKILLS[id];
    const user=b.units.find(unit=>unit.side===0), target=b.units.find(unit=>unit.side!==0);
    Object.assign(user,{cls:skill.cls,loadout:[id],focus:10000,maxFocus:10000,ranks:{[id]:1},acted:false,cooldowns:{},equipmentIds:[]});
    Object.assign(target,{h:100,r:24,loadout:[],acted:false,honroType:flying?'crow':undefined,
      honroVariant:undefined,honroMonsterState:undefined,enemyOnly:false});
    position(user,from);
    position(target,to);
    Object.assign(b,{mode:'practice',active:user.id,side:user.side,phase:'aim',units:[user,target],projectiles:[],
      zones:[],stakes:[],volley:undefined,wind:0,physics:C.makePhysics({gravity:{x:0,y:0},flow:{x:0,y:0}})});
    return {e:new live.constructor(b),user,target,skill,angle:bearing(from,to)};
  };

  const contact=(p,h)=>({xyz:h.xyz,unit:h.unit?.id,kind:h.worldSurface?.kind,id:h.worldSurface?.id,
    normal:h.worldSurface?.normal,flightAge:p.flightAge,mode:p.mode});
  function play(e,p,limit=1560) {
    const impacts=[], contacts=[], bounces=[], modes=new Set();
    const original=e.impact.bind(e);
    const originalContact=e.onWorldContact;
    e.onWorldContact=(q,h)=>{if(q===p)contacts.push(contact(q,h));originalContact?.(q,h);};
    e.impact=(q,h)=>{
      const previous=q.bounces, speed=q.xyz;
      if(q===p) impacts.push(contact(q,h));
      const applied=original(q,h);
      if(q===p&&q.bounces>previous)bounces.push({before:speed,after:q.xyz,normal:h.worldSurface?.normal});
      return applied;
    };
    let ticks=0,children=0,returned=false;
    try {
      for(;ticks<limit&&e.b.projectiles.length;ticks++) {
        for(const active of [...e.b.projectiles])if(e.b.projectiles.includes(active)){
          modes.add(active.mode);
          e.stepProjectile(active,C.STEP);
        }
        returned ||= !!p.returning;
        children=Math.max(children,e.b.projectiles.filter(unit=>unit!==p).length);
      }
    } finally {e.impact=original;e.onWorldContact=originalContact;}
    return {ticks,remaining:e.b.projectiles.length,children,returned,modes:[...modes],impacts,bounces,
      first:(contacts.length?contacts:impacts).find(h=>h.unit||h.kind),end:p.xyz};
  }
  function cast(id,from,to,power) {
    const {e,user,target,skill,angle}=fixture(id,from,to);
    const before=stableState(e), since=performance.now();
    const predicted=e.predict(user,skill,angle,power,target,true), previewMs=performance.now()-since;
    assert(before===stableState(e),`${id}: preview mutated battle state`);
    const fired=e.fire(id,angle,power);
    const p=e.b.projectiles[Math.floor(e.b.projectiles.length/2)];
    assert(fired&&p?.xyz&&predicted.xyz,`${id}: no XYZ projectile or preview`);
    const origin={...p.xyz};
    const actual=play(e,p);
    const firstError=near(predicted.firstContact?.xyz,actual.first?.xyz);
    const endError=near(predicted.xyz,actual.end);
    assert(firstError===null ? !predicted.firstContact&&!actual.first : firstError<1e-7,
      `${id}: first contact mismatch ${firstError}`);
    assert(!actual.remaining,`${id}: live projectile did not resolve`);
    return {e,user,target,policy:C.spatialPolicy(skill),power,origin,actual,previewMs,firstError,endError,
      affected:predicted.affected,paths:predicted.paths?.length??0,maxZ:Math.max(...predicted.points.map(q=>q.xyz?.z??-Infinity)),damage:5000-target.hp};
  }
  const describe=({actual,policy,power,origin,previewMs,firstError,endError,affected,paths,maxZ,damage})=>
    ({actual,policy,power,origin,previewMs,firstError,endError,affected,paths,maxZ,damage});
  const run=(name,fn)=>{
    try {cases[name]={pass:true,...fn()};}
    catch(error) {cases[name]={pass:false,error:String(error)};}
  };

  const low=xy(4.6,13), high=xy(4.6,6.5);
  run('low-angle cliff stop',()=>{
    const shot=cast('A01',low,high,.52);
    assert(shot.policy.type==='A'&&shot.policy.stopper===1&&!shot.policy.trigger,'Wrong A01 policy');
    assert(shot.actual.first?.kind==='cliff'&&shot.damage===0&&shot.affected.length===0,JSON.stringify(describe(shot)));
    return describe(shot);
  });
  run('lofted shot clears the same cliff',()=>{
    // Vary the same charge input available to the player. The heading and the
    // skill's elevation stay fixed. The hit window is the target's own width.
    let minimum=.1, maximum=.76, shot;
    for(let sample=0;sample<14;sample++){
      const power=(minimum+maximum)/2;
      shot=cast('A11',low,high,power);
      if(shot.actual.first?.kind==='ground'&&shot.actual.first.xyz.z>1.5&&shot.damage>0)break;
      if((shot.actual.first?.xyz.y??Infinity)>high.y)minimum=power;
      else maximum=power;
    }
    assert(shot.policy.type==='A'&&shot.policy.stopper===2&&shot.maxZ>2,JSON.stringify(describe(shot)));
    assert(shot.actual.first?.kind==='ground'&&shot.actual.first.xyz.z>1.5&&shot.damage>0&&shot.affected.includes(shot.target.id),
      `${low.y-high.y}m high target did not take landing damage: ${JSON.stringify(describe(shot))}`);
    return describe(shot);
  });
  run('higher launch changes lower-ground distance',()=>{
    const p=xy(4.6,32);
    const upper=cast('A01',xy(4.6,7.5),p,.58);
    const lower=cast('A01',xy(4.6,13),p,.58);
    const upperDistance=near({...upper.origin,z:0},{...upper.actual.end,z:0});
    const lowerDistance=near({...lower.origin,z:0},{...lower.actual.end,z:0});
    assert(upper.actual.first?.kind==='ground'&&lower.actual.first?.kind==='ground'&&
      upper.origin.z-lower.origin.z>1.45&&upperDistance>lowerDistance,JSON.stringify({upperDistance,lowerDistance,
        upperHit:upper.actual.first,lowerHit:lower.actual.first}));
    return {upperDistance,lowerDistance,upper:describe(upper),lower:describe(lower)};
  });
  run('terrain-pass lance and no-stopper wraith',()=>{
    const from=xy(10.05,15.2),to=xy(14.75,15.2);
    const ordinary=cast('A01',from,to,.20),clearance=cast('A01',from,to,.64);
    const lance=cast('O04',from,to,.6), spirit=cast('O02',from,to,.62);
    assert(ordinary.actual.first?.kind==='rock',JSON.stringify(describe(ordinary)));
    assert(clearance.actual.first?.kind!=='rock'&&clearance.actual.end.x>ordinary.actual.end.x+1,
      JSON.stringify(describe(clearance)));
    assert(lance.policy.stopper===3&&lance.actual.first?.unit===lance.target.id&&lance.damage>0,JSON.stringify(describe(lance)));
    assert(spirit.policy.stopper===4&&spirit.policy.type==='B'&&!spirit.actual.first&&spirit.damage>0,JSON.stringify(describe(spirit)));
    return {ordinary:describe(ordinary),clearance:describe(clearance),lance:describe(lance),spirit:describe(spirit)};
  });
  run('physical distance triggers a missed lance before its time fuse',()=>{
    const {e,user,target,skill}=fixture('O04',xy(6.5,20),xy(11.1,20));
    e.b.units=e.b.units.filter(q=>q!==target);
    const before=stableState(e), predicted=e.predict(user,skill,0,1,undefined,true);
    assert(stableState(e)===before,'Lance forecast mutated battle');
    assert(e.fire(skill.id,0,1),'Lance refused its cast');
    const p=e.b.projectiles[0],actual=play(e,p),policy=C.spatialPolicy(skill);
    assert(!actual.first&&!actual.remaining&&actual.ticks*C.STEP<policy.trigger,'Distance did not win over time');
    assert(Math.abs(actual.end.travelled-policy.triggerDistance)<1e-7&&near(predicted.xyz,actual.end)<1e-7,
      JSON.stringify({actual,predicted}));
    return {distance:actual.end.travelled,time:actual.ticks*C.STEP,endpoint:actual.end,timeLimit:policy.trigger};
  });
  run('real normal reflection',()=>{
    const shot=cast('M02',xy(4.6,10.95),high,.43);
    const bounce=shot.actual.bounces.find(h=>h.normal);
    assert(bounce,JSON.stringify(describe(shot)));
    const dot=(v,n)=>v.vx*n.x+v.vy*n.y+v.vz*n.z;
    assert(dot(bounce.before,bounce.normal)<0&&dot(bounce.after,bounce.normal)>0,JSON.stringify(bounce));
    assert(shot.policy.type==='B'&&shot.policy.stopper===2,'Wrong M02 policy');
    return describe(shot);
  });
  run('stake and leap require a real landable surface',()=>{
    const stake=cast('M07',xy(6.5,20),xy(11.1,20),.27);
    const placed=stake.e.b.stakes.find(s=>s.skill==='M07');
    const support=placed?.xyz&&world.support(placed.xyz.x,placed.xyz.y,placed.xyz.z+.05);
    assert(support?.landable&&Math.abs(support.z-placed.xyz.z)<.05,JSON.stringify({placed,shot:describe(stake)}));
    const leap=cast('S01',xy(6.5,17.4),xy(12.5,17.4),.66);
    const foot=leap.e.actorWorld(leap.user), floor=world.support(foot.x,foot.y,foot.z+.05);
    assert(floor?.landable&&near(foot,floor)<.05&&foot.x>leap.origin.x+2&&!leap.user.airborne,
      JSON.stringify({foot,floor,shot:describe(leap)}));
    return {stake:describe(stake),placed:placed.xyz,leap:describe(leap),foot,floor};
  });
  run('split and return retain independent path phases',()=>{
    const from=xy(8,23),to=xy(15,23);
    const split=cast('A15',from,to,.62);
    assert(split.actual.children===7&&split.actual.modes.includes('seekChild')&&split.paths===7,JSON.stringify(describe(split)));
    const back=cast('A12',from,to,.56);
    assert(back.actual.returned&&back.paths>=1,JSON.stringify(describe(back)));
    return {split:describe(split),back:describe(back)};
  });
  run('lantern spawns in air at its Type B endpoint',()=>{
    const shot=cast('O12',xy(10.05,15.2),xy(14.75,15.2),.55);
    const lantern=shot.e.b.units.find(unit=>unit.summonKind==='lantern'),at=lantern&&shot.e.actorWorld(lantern);
    assert(shot.policy.type==='B'&&shot.policy.stopper===4&&!shot.actual.first&&near(at,shot.actual.end)<.10,
      JSON.stringify({at,shot:describe(shot)}));
    const floor=world.support(at.x,at.y,at.z);
    assert(floor&&at.z-floor.z>.20,'Lantern did not remain airborne');
    return {shot:describe(shot),lantern:at,floor};
  });
  run('small monsters immediately in front of the bow are hittable',()=>{
    const samples=[];
    for(const kind of ['hound','boar']){
      for(const distance of [.45,.80,1.40]){
        const {e,user,target,skill,angle}=fixture('A01',xy(6.5,20),xy(6.5+distance,20));
        Object.assign(target,{honroType:kind,tvHeading:{x:-1,y:0}});
        const body=e.actorShape(target),before=stableState(e),power=.35;
        const q=e.predict(user,skill,angle,power);
        assert(before===stableState(e),'Forecast changed live state');
        assert(q.affected.includes(target.id),JSON.stringify({q,kind,distance,body}));
        assert(e.fire(skill.id,angle,power),'Close shot failed to start');
        const actual=play(e,e.b.projectiles[0]);
        assert(actual.first?.unit===target.id&&near(q.firstContact.xyz,actual.first.xyz)<1e-7,
          JSON.stringify({kind,distance,actual,forecast:q.firstContact}));
        assert(target.hp<5000,'Close contact dealt no damage');
        samples.push({kind,distance,physicalTop:body.high+body.radius,contact:actual.first.xyz,damage:5000-target.hp});
      }
    }
    return {samples};
  });
  run('save and restore an in-flight projectile',()=>{
    const {e,user,skill,angle}=fixture('A01',low,high);
    const originalPreview=e.predict(user,skill,angle,.74,undefined,true);
    assert(e.fire(skill.id,angle,.74),'Restore fixture cast rejected');
    const projectile=e.b.projectiles[0];
    for(let tick=0;tick<10;tick++)e.stepProjectile(projectile,C.STEP);
    const at=structuredClone(projectile.xyz), save=JSON.parse(stableState(e)), oldProjectile=structuredClone(save.projectiles[0]);
    const restored=new live.constructor(save), p=restored.b.projectiles.find(q=>q.id===projectile.id);
    assert(JSON.stringify(at)===JSON.stringify(p?.xyz),'XYZ flight state changed on restore');
    const a=play(e,projectile),b=play(restored,p);
    assert(a.ticks===b.ticks&&near(a.end,b.end)<1e-7&&near(a.first?.xyz,b.first?.xyz)<1e-7,'Restored flight diverged');
    const m1=JSON.parse(stableState(live));
    m1.projectiles=[{...oldProjectile,xyz:undefined,planar:{...oldProjectile.planar,seconds:.28}}];
    const converted=new live.constructor(m1).b.projectiles[0];
    assert(converted.xyz?.version===1&&converted.id===p.id,'M1 flight dropped or remained planar');
    return {saveAt:at,resumed:b,previewFirst:originalPreview.firstContact,m1Migration:converted.xyz};
  });
  return {scope:'Actual Yeonmok review runtime; isolated controlled battles, not a campaign playthrough',
    stage:stage.id,stepSeconds:C.STEP,worldCollision:world.collision.stats,cases};
}
