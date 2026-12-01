() => {
  const {engine: live, scene, stage} = HonroApp, C = HONRO_CORE;
  const step=live.simulationStep??C.STEP;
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
          e.stepProjectile(active,step);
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
    const t0=performance.now(),actual=play(e,p),replayMs=performance.now()-t0;
    const firstError=near(predicted.firstContact?.xyz,actual.first?.xyz);
    const endError=near(predicted.xyz,actual.end);
    assert(firstError===null ? !predicted.firstContact&&!actual.first : firstError<1e-7,
      `${id}: first contact mismatch ${firstError}`);
    assert(!actual.remaining,`${id}: live projectile did not resolve`);
    return {e,user,target,policy:C.spatialPolicy(skill),power,origin,actual,previewMs,replayMs,firstError,endError,
      affected:predicted.affected,paths:predicted.paths?.length??0,guidePoints:predicted.points.length,maxZ:Math.max(...predicted.points.map(q=>q.xyz?.z??-Infinity)),damage:5000-target.hp};
  }
  const describe=({actual,policy,power,origin,previewMs,replayMs,firstError,endError,affected,paths,guidePoints,maxZ,damage})=>
    ({actual,policy,power,origin,previewMs,replayMs,firstError,endError,affected,paths,guidePoints,maxZ,damage});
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
    assert(!actual.first&&!actual.remaining&&actual.ticks*step<policy.trigger,'Distance did not win over time');
    assert(Math.abs(actual.end.travelled-policy.triggerDistance)<1e-7&&near(predicted.xyz,actual.end)<1e-7,
      JSON.stringify({actual,predicted}));
    return {distance:actual.end.travelled,time:actual.ticks*step,endpoint:actual.end,timeLimit:policy.trigger};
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
    assert(split.actual.children===7&&split.actual.modes.includes('seekChild')&&split.paths===0,JSON.stringify(describe(split)));
    const back=cast('A12',from,to,.56);
    assert(back.actual.returned&&back.paths===0&&back.guidePoints>20,JSON.stringify(describe(back)));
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
  run('ground feet and peripheral hits retain the torso and airborne distinction',()=>{
    const from=xy(6.5,20),power=.24;
    let footing;
    for(let distance=2;distance<=9;distance+=.22){
      const {e,user,target,skill,angle}=fixture('A01',from,xy(from.x+distance,from.y));
      Object.assign(target,{honroType:'ghost'});
      const support=e.actorWorld(target),torso=e.actorShape(target);
      const q=e.predict(user,skill,angle,power);
      if(q.unit!==target.id||q.firstContact.xyz.z>=torso.low-torso.radius-.04)continue;
      assert(e.fire(skill.id,angle,power),'Ground shot refused its cast');
      const actual=play(e,e.b.projectiles[0]);
      assert(actual.first?.unit===target.id&&near(q.firstContact.xyz,actual.first.xyz)<1e-7&&target.hp<5000,
        JSON.stringify({q,actual}));
      footing={support:support.z,oldBottom:torso.low-torso.radius,actual:actual.first.xyz,damage:5000-target.hp};
      break;
    }
    assert(footing,'Could not find an actual A01 ground-foot hit below the M3 body');
    const {e,user,target,skill}=fixture('A01',from,xy(9,20));
    Object.assign(target,{honroType:'ghost'});
    const foot=e.actorWorld(target),torso=e.actorShape(target),shot={skill:skill.id,owner:user.id};
    const scan=(z,side,span=.8)=>{
      const a={...foot,x:foot.x-span,y:foot.y+side,z},b={...a,x:foot.x+span};
      return e.collision({xyz:a},{xyz:b},4,user.id,[],true,[],true,true,shot);
    };
    const middle=scan(foot.z+1.08,0),edge=scan(foot.z+1.08,.41),outside=scan(foot.z+1.08,.50);
    assert(middle?.unit===target&&edge?.unit===target&&!outside?.unit&&torso.radius===.23,'Wrong body or allowed edge');
    target.honroType='crow';
    const low=scan(foot.z+.2,0),airborne=scan(e.aimWorld(target).z,0);
    assert(!low?.unit&&airborne?.unit===target,'The crow gained a grounded attack envelope');
    const flying=e.actorShape(target),wing=flying.parts?.[0]??flying;
    const sideHit=scan(e.aimWorld(target).z,.40);
    const overhead=scan(wing.high+wing.radius+.17,0);
    assert(sideHit?.unit===target&&overhead?.unit===target,'Airborne tolerance should cover a near miss on both axes');
    return {footing,oldHorizontalRadius:.23+.12,groundHit:{middle:middle.xyz,edge:edge.xyz},
      flyingHit:airborne.xyz,airSide:sideHit.xyz,airAbove:overhead.xyz};
  });
  run('XYZ enemy prepares and releases a real shot',()=>{
    const {e,user,target,skill}=fixture('A01',xy(6.5,20),xy(9,20));
    Object.assign(user,{side:1,awake:true,moveLeft:0});
    target.side=0;
    Object.assign(e.b,{side:1,phase:'enemy',turnAge:.5});
    e.enemyAction();
    const aim=user.aiAim;
    assert(aim?.skill===skill.id&&aim.targetId===target.id,'Enemy did not prepare a reachable skill');
    let fired;
    for(let i=0;i<240&&!fired;i++){
      e.tick(step);
      fired=e.b.projectiles.find(p=>p.owner===user.id&&p.xyz);
    }
    assert(fired,'Enemy did not release the planned XYZ shot');
    const actual=play(e,fired);
    assert(actual.first?.unit===target.id&&target.hp<5000,'Enemy shot did not reach the target');
    return {target:actual.first.unit,damage:5000-target.hp};
  });
  run('XYZ enemy compensates for uniform flow and drag using its live launch socket',()=>{
    const {e,user,target,skill}=fixture('HMO02',xy(6.5,20),xy(9,20));
    Object.assign(user,{side:1,awake:true,moveLeft:0});
    target.side=0;
    Object.assign(e.b,{side:1,phase:'enemy',turnAge:.5,wind:20});
    e.setEnvironment({dragScale:2,flow:{x:70,y:270}});
    if(e.worldShotCandidates){
      const uniform=e.worldShotCandidates(user,skill,target)[0];
      assert(uniform&&uniform.angle>.001&&uniform.power>.08&&uniform.power<.99,
        'No interior ballistics solution steering against the flow');
    }
    e.enemyAction();
    const aim=user.aiAim;
    assert(aim?.skill===skill.id,'No verified enemy shot in uniform wind');
    const origin=e.projectileOrigin(user,skill,aim.angle).xyz;
    assert(e.fire(aim.skill,aim.angle,aim.power,true),'Could not fire verified XYZ shot');
    const fired=e.b.projectiles[0],liveLaunch={...fired.xyz};
    assert(near(origin,liveLaunch)<1e-8,'Verified origin differs from launch socket');
    const outcome=play(e,fired);
    assert(outcome.first?.unit===target.id&&target.hp<5000,'Wind shot did not hit');
    const regional=fixture('A01',xy(6.5,20),xy(9,20));
    const r=regional.e,u=regional.user,t=regional.target;
    Object.assign(u,{side:1,awake:true,moveLeft:0});
    t.side=0;
    Object.assign(r.b,{side:1,phase:'enemy',turnAge:.5,wind:20});
    r.setEnvironment({regions:[{id:'test-crosswind',x:u.x+95,y:u.y-180,w:85,h:280,flow:{x:70,y:270},dragScale:2,projectileOnly:true}]});
    r.enemyAction();
    const share=r.worldAttackPlan?.probes??0;
    assert(!r.worldShotCandidates||share<=5,'Non-uniform field exhausted the action budget');
    if(u.aiAim){
      assert(r.fire(u.aiAim.skill,u.aiAim.angle,u.aiAim.power,true),'Could not fire in the shifted force region');
      play(r,r.b.projectiles[0]);
      assert(t.hp<5000,'The accepted regional candidate did not hit');
    }
    return {angle:aim.angle,power:aim.power,damage:5000-target.hp,launch:liveLaunch,contact:outcome.first.xyz,
      regional:{probes:share,damage:5000-t.hp}};
  });
  run('A11 shares its footprint and rejects other surfaces',()=>{
    const {e,user,target,skill,angle}=fixture('A11',low,high),power=.38875;
    const landing=e.predict(user,skill,angle,power);
    assert(landing.footprint?.radius>0,'Missing real A11 footprint');
    const {at,radius}=landing.footprint;
    // Put the model center outside the circle while allowing its flank to overlap.
    position(target,{x:at.x+radius+.30,y:at.y});
    target.honroType='ghost';
    const q=e.predict(user,skill,angle,power);
    assert(q.affected.includes(target.id)&&e.fire(skill.id,angle,power),JSON.stringify({q,at,radius}));
    const p=e.b.projectiles[0],actual=play(e,p),receipt=e.lastDropImpact;
    assert(receipt?.footprint.radius===radius&&near(receipt.footprint.at,at)<1e-7
      &&near(q.firstContact.xyz,actual.first.xyz)<1e-7&&target.hp<5000,'A11 preview and release disagree');
    const damageAtEdge=5000-target.hp,bridges=[];
    position(target,low);
    const wide={...p,xyz:landing.xyz,blast:10*world.scale};
    assert(!e.dropArrowTargets(wide,user).includes(target),'A11 hit across major elevation');
    for(let x=17;x<34;x+=.2)for(let y=7;y<40;y+=.32){
      if(bridges.length>=2)break;
      const deck=world.support(x,y),water=world.support(x,y,-.1);
      if(deck?.kind!=='deck'||water?.kind!=='water'||bridges.some(q=>q.id===deck.id))continue;
      position(target,{x,y});
      const underside={...wide,xyz:{x,y,z:water.z+.03}};
      const footprint=e.dropFootprint(underside);
      assert(footprint&&!e.dropSurfacePoint(footprint,x,y)&&!e.dropArrowTargets(underside,user).includes(target),
        'The deck did not stop the footprint below it');
      const root=e.actorWorld(target),a={x,y,z:water.z+.07},b={...a,z:root.z+.95};
      const cross=e.collision({xyz:a},{xyz:b},4,user.id,[],true,[],true,true,{skill:'A01',owner:user.id});
      assert(cross?.worldSurface?.kind==='deck'&&!cross.unit,'Ground hull intercepted shot through the deck');
      bridges.push({id:deck.id,deck:deck.z,water:water.z,first:cross.xyz});
    }
    assert(bridges.length===2,'Missing two bridge fixtures from the real terrain');
    return {landing:at,radius,edgeOffset:.30,damageAtEdge,bridges};
  });
  run('A04 and AP01 keep one representative guide and restore the next volley',()=>{
    const shot=(id,rank)=>{
      const {e,user,target,skill}=fixture(id,xy(6.5,20),xy(11.1,20));
      Object.assign(user.ranks,{[id]:rank,AP01:4});
      const angle=0,power=.52,before=stableState(e),preview=e.predict(user,skill,angle,power);
      assert(stableState(e)===before&&preview.paths.length===0,'Forecast leaked paths or consumed the live RNG');
      const expected=id==='A04'?C.multishotProfile(skill,rank).count:1;
      assert(e.fire(id,angle,power),'Archer refused cast');
      const roots=e.b.projectiles.slice(),center=roots[Math.floor(roots.length/2)],policy=C.spatialPolicy(skill);
      const heading=p=>({
        yaw:-Math.atan2(p.xyz.vy,p.xyz.vx)*180/Math.PI,
        pitch:Math.atan2(p.xyz.vz,Math.hypot(p.xyz.vx,p.xyz.vy))*180/Math.PI,
        speed:Math.hypot(p.xyz.vx,p.xyz.vy,p.xyz.vz),damage:p.damage,
      });
      const initial=roots.map(heading),focus=user.focus,velocity=heading(center);
      assert(roots.length===expected&&Math.abs(velocity.yaw-angle)<1e-8&&Math.abs(velocity.pitch-policy.altitude)<1e-8,
        JSON.stringify({id,rank,initial,expected}));
      assert(near(preview.points[0].xyz,center.xyz)<1e-7,'Center launch and preview have different XYZ origins');
      const step=e=>{
        const v=e.b.volley;
        e.stepVolley(v.interval-v.elapsed);
        return e.b.projectiles.filter(p=>p.followup).map(heading);
      };
      const restored=new live.constructor(JSON.parse(stableState(e)));
      const firstFollowup=step(e);
      assert(JSON.stringify(firstFollowup)===JSON.stringify(step(restored))&&e.b.rng===restored.b.rng,'Queued volley changed after reload');
      assert(firstFollowup.length===expected&&e.b.volley.interval===C.VOLLEY_INTERVAL&&user.focus===focus,'Volley changed cost, timing, or arrow count');
      const {scatter,followup}=C.SPATIAL_ARROW_SPREAD,mid=Math.floor(expected/2),repeat=firstFollowup[mid];
      assert(Math.abs(repeat.yaw)<=followup.yaw+1e-7&&Math.abs(repeat.pitch-policy.altitude)<=followup.pitch+1e-7
        &&Math.abs(repeat.yaw)>.001&&Math.abs(repeat.pitch-policy.altitude)>.001,'Missing independent followup spread');
      for(const group of [initial,firstFollowup]){
        const anchor=group[mid];
        for(const arrow of group){
          const y=(arrow.yaw-anchor.yaw)/scatter.yaw,z=(arrow.pitch-anchor.pitch)/scatter.pitch;
          assert(y*y+z*z<=1+1e-7&&Math.abs(arrow.speed-velocity.speed)<1e-7,'Arrow outside cone or inconsistent speed');
        }
        if(id==='A04')assert(group.some(r=>Math.abs(r.pitch-anchor.pitch)>.1)&&group.some(r=>Math.abs(r.yaw-anchor.yaw)>.1),
          'A04 was flattened in one axis');
      }
      // Center-only outcome. The real volley above independently verified the other launches.
      e.b.projectiles=[center];
      const outcome=play(e,center);
      assert(near(preview.firstContact?.xyz,outcome.first?.xyz)<1e-7,'Center stopped at a different XYZ contact');
      return {id,rank,initial,firstFollowup,interval:e.b.volley.interval,totalFollowups:e.b.volley.remaining+1,
        first:outcome.first,focus,forecast:preview.affected};
    };
    return {samples:[shot('A04',1),shot('A04',8),shot('A01',1)]};
  });
  run('S12 highlights a local orbit candidate without predicting blade damage',()=>{
    const {e,user,target,skill}=fixture('S12',xy(6.5,20),xy(9.0,20.45));
    const distant=structuredClone(target);
    distant.id='outside-orbit';
    position(distant,xy(6.5,27));
    e.b.units.push(distant);
    const rank=8,power=.62,angle=0;
    user.ranks.S12=rank;
    const before=stableState(e),prediction=e.predict(user,skill,angle,power);
    assert(stableState(e)===before,'Orbit guide changed live state');
    assert(!prediction.affected.length&&prediction.highlighted.includes(target.id)&&
      !prediction.highlighted.includes(distant.id),'Display candidates ignored the local XYZ envelope');
    assert(e.fire(skill.id,angle,power),'Orbit cast refused');
    const p=e.b.projectiles[0];
    e.stepProjectile(p,step);
    assert(near(p.xyz,prediction.points[1].xyz)<1e-7,'Guide did not follow the real orbit center');
    const actual=play(e,p);
    assert(!actual.remaining&&p.orbit.blades.every(b=>Object.values(b.hits).every(n=>n<=2)), 'Orbit hit limit or terminal changed');
    return {candidates:prediction.highlighted,affected:prediction.affected,blades:p.orbit.blades.length,
      targetDamage:5000-target.hp,actual};
  });
  run('area height and blocked AI use real layers',()=>{
    const {e,user,target,skill}=fixture('A01',low,high);
    const t0=performance.now(),prediction=e.bestShot(user,skill,target),planMs=performance.now()-t0;
    const cached=e.bestShot(user,skill,target);
    assert(prediction===cached,'Repeated blocked aim invalidated the current plan');
    assert(prediction.reachable===false,'AI found a fake straight shot through the ridge');
    const radius=.4*world.scale,lower={x:low.x,y:low.y,z:.20},upper={x:high.x,y:high.y,z:1.70};
    assert(!e.spatialEffectAllows(target,{xyz:lower},radius)&&e.spatialEffectAllows(target,{xyz:upper},radius),
      'A narrow area effect ignored its height or rejected the same level');
    const {angle,power}=prediction;
    return {cheapestBlockedShot:{angle,power,stop:prediction.hit.xyz},zoneHeights:[lower.z,upper.z],radius,planMs};
  });
  run('save and restore an in-flight projectile',()=>{
    const {e,user,skill,angle}=fixture('A01',low,high);
    const originalPreview=e.predict(user,skill,angle,.74,undefined,true);
    assert(e.fire(skill.id,angle,.74),'Restore fixture cast rejected');
    const projectile=e.b.projectiles[0];
    for(let age=0;age+step<=.084;age+=step)e.stepProjectile(projectile,step);
    assert(e.b.projectiles.includes(projectile),'Save fixture already resolved');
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
  const rangeSamples=[];
  for(const id of ['A01','A11','M02','O04']){
    const {e,user,target,skill}=fixture(id,xy(6.5,20),xy(11.1,20));
    e.b.units=e.b.units.filter(u=>u!==target);
    for(const power of [.25,.50,1]){
      const q=e.predict(user,skill,0,power,undefined,false),a=e.projectileOrigin(user,skill,0).xyz;
      rangeSamples.push({skill:id,charge:power,metres:Math.hypot(q.xyz.x-a.x,q.xyz.y-a.y),seconds:q.time,
        endpoint:q.xyz,stop:q.terrain??null});
    }
  }
  return {scope:'Actual Yeonmok review runtime; isolated controlled battles, not a campaign playthrough',
    stage:stage.id,stepSeconds:step,worldCollision:world.collision.stats,cases,rangeSamples};
}
