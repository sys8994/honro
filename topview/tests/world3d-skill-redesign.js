async () => {
  const C=HONRO_CORE,{engine:live}=HonroApp,{combat3d:world}=live;
  const dt=live.simulationStep??C.STEP;
  const ticksFor=legacyTicks=>Math.ceil(legacyTicks*C.STEP/dt-1e-8);
  const seedBattle=structuredClone(live.b);
  const assert=(value,message)=>{if(!value)throw Error(message);};
  const cases={};
  const test=(name,fn)=>{try{cases[name]={pass:true,...fn()};}catch(error){cases[name]={pass:false,error:String(error),stack:error.stack};}};
  const point=(x,y,z)=>({x,y,z});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const near=(a,b)=>distance(a,b)<1e-7;
  function place(u,at){
    const floor=world.support(at.x,at.y,at.z??Infinity);
    assert(floor?.landable,'Unavailable support '+JSON.stringify(at)+' '+floor?.kind);
    const {x,y}=world.toLegacy({...at,z:floor.z},true);
    Object.assign(u,{x,y:y+u.h*.5,fixed:true,awake:true,honroActive:true,vx:0,vy:0,airborne:false,
      acted:false,retreat:false,hp:5000,maxHp:5000,shield:0,armor:0,critChance:0});
    delete u.moveTarget;delete u.tvPath;delete u.enthrall;
    return u;
  }

  function fixture(id,from=point(8,23),targets=[],equipmentIds=[]){
    const b=structuredClone(seedBattle),source=b.units.find(u=>u.side===0);
    const skill=C.SKILLS[id],caster=place(source,from);
    Object.assign(caster,{cls:skill.cls,fixed:false,focus:9999,maxFocus:9999,ranks:{[id]:1},
      loadout:[id],cooldowns:{},equipmentIds,attack:1});
    const rows=targets.map(({at,side=1,flying=false,type,shapeAt,boss=false},index)=>{
      const target=C.makeUnit('knight',side,100,100,{id:'preview'+index,name:'표적',h:100,r:24,loadout:[]});
      if(type)target.honroType=type;
      if(boss)target.boss=5;
      if(flying){target.summonFloating=true;target.summonXYZ={x:at.x,y:at.y,z:shapeAt??at.z??3};}
      return place(target,at);
    });
    Object.assign(b,{mode:'practice',practiceCombat:true,active:caster.id,side:0,phase:'aim',
      units:[caster,...rows],projectiles:[],zones:[],stakes:[],volley:undefined,wind:0});
    const e=new live.constructor(b);
    // The layout is intentionally staged for one cast, with normal engine cost and damage.
    e.grounded=()=>true;
    return {e,b,caster,rows,id};
  }

  function cast(f,angle,power,{resume=false,fixedDamage,savedPlanSeconds}={}){
    let {e,b,caster,id}=f;
    const shapeBefore=JSON.stringify(b),pred=e.predict(caster,C.SKILLS[id],angle,power);
    assert(JSON.stringify(b)===shapeBefore,'Preview mutated the fixture');
    assert(e.fire(id,angle,power),'Cast rejected: '+id);
    const first=b.projectiles[0],origin=first?.xyz&&{...first.xyz};
    if(first&&fixedDamage!==undefined){first.damage=fixedDamage;first.damageRoll=1;}
    let shape,hits=[],contact,firstContact,restored=false,parts=0,steps=0,zError=0,damageBeforeExpiry=false,childContacts=[];
    const watch=()=>{
      e.onEvent=ev=>{if(ev.name==='worldSkillShape')shape=JSON.parse(ev.text);};
      e.onWorldContact=(p,h)=>{
        firstContact??=h;
        if(h.unit)contact=h;
        if(p.worldArrow==='seek')childContacts.push({id:p.id,target:h.unit?.id,terrain:h.terrain?.id});
      };
      const hurt=e.hurt.bind(e);
      e.hurt=(u,damage,...args)=>{hits.push({id:u.id,damage,age:b.projectiles[0]?.age});return hurt(u,damage,...args);};
    };
    watch();
    for(;steps<500&&(b.projectiles.length||e.active?.meleeAction);steps++){
      if(resume&&!restored&&b.projectiles[0]?.age>.43){
        const saved=JSON.parse(JSON.stringify(b));
        if(savedPlanSeconds!==undefined)saved.projectiles[0].planar.seconds=savedPlanSeconds;
        e=new live.constructor(saved);b=e.b;watch();restored=true;
      }
      for(const p of b.projectiles){
        parts=Math.max(parts,p.worldSkill?.children?.length??0);
        if(p.worldSkill?.kind==='ricochet')zError=Math.max(zError,Math.abs(p.xyz.z-origin.z),Math.abs(p.xyz.vz));
      }
      if(b.projectiles.some(p=>p.worldSkill?.kind==='ricochet')&&hits.length)damageBeforeExpiry=true;
      if(b.projectiles.length)for(const p of [...b.projectiles])e.stepProjectile(p,dt);
      else e.tick(dt);
    }
    assert(steps<500,'Unresolved '+id);
    return {pred,shape,hits,contact,firstContact,restored,parts,origin,steps,zError,damageBeforeExpiry,
      landed:e.actorWorld(e.unit(caster.id)),
      hp:Object.fromEntries(b.units.map(u=>[u.id,u.hp])),cast:b.cast,turned:first?.turned,end:first?.xyz,childContacts,
      orbitBlocked:first?.orbit?.blades.filter(blade=>blade.blocked).length};
  }

  test('M11 crosses enemy and ally, then applies two independent strikes',()=>{
    const from=point(8,23),angle=0,power=3/16;
    const empty=cast(fixture('M11',from),angle,power);
    assert(empty.shape?.kind==='ricochet'&&empty.shape.reflections===0,JSON.stringify(empty.shape));
    const shot=cast(fixture('M11',from,[
      {at:point(10,23)},{at:point(11,23),side:0},{at:point(11.5,23)},
      {at:point(12,23,3.5),flying:true}]),angle,power);
    assert(JSON.stringify(shot.shape)===JSON.stringify(empty.shape),'Characters changed flight geometry');
    assert(shot.hits.map(h=>h.id).join(',')==='preview0,preview0,preview2,preview2',JSON.stringify(shot.hits));
    assert(!shot.damageBeforeExpiry&&shot.zError<1e-9,'Premature damage or vertical drift');
    assert(Math.abs(distance(shot.origin,shot.shape.vertices.at(-1))-5)<1e-7,'Wrong exact distance');
    assert(JSON.stringify(shot.pred.spatialShape)===JSON.stringify(shot.shape),'Aim and fired path diverge');
    return {shape:shot.shape,hits:shot.hits,forecast:shot.pred.affected};
  });

  test('M11 real terrain, cumulative distance, restore and equipment damage',()=>{
    const from=point(8,23),power=.9,angles=[0,15,30,45,60,80,100,120,145,165,180,205,230,260,290,320,340];
    const f=fixture('M11',from);
    const preview=angles.map(angle=>({angle,shape:f.e.predict(f.caster,C.SKILLS.M11,angle,power).spatialShape}))
      .filter(row=>row.shape?.reflections>0).sort((a,b)=>b.shape.reflections-a.shape.reflections)[0];
    assert(preview,'No real reflection found');
    const {angle,shape}=preview, [a,b]=shape.outbound[0];
    const midpoint=point(a.x+(b.x-a.x)*.35,a.y+(b.y-a.y)*.35);
    const targets=[{at:midpoint}];
    const normal=cast(fixture('M11',from,targets),angle,power,{resume:true});
    const gear=cast(fixture('M11',from,targets,['itm_da_05']),angle,power,{resume:true});
    assert(normal.restored&&gear.restored,'No in-flight restore');
    assert(JSON.stringify(normal.shape)===JSON.stringify(shape)&&JSON.stringify(gear.shape)===JSON.stringify(shape),'Geometry or save diverged');
    const travelled=shape.outbound.reduce((s,[a,b])=>s+distance(a,b),0);
    assert(Math.abs(travelled-(2+16*power))<.001,'Wrong cumulative distance '+travelled);
    const factor=1+Math.min(.60,.15*shape.reflections);
    assert(normal.hits.length&&normal.hits.length===gear.hits.length&&normal.hits.every((h,i)=>Math.abs(gear.hits[i].damage/h.damage-factor)<1e-9),
      JSON.stringify({normal:normal.hits,gear:gear.hits,factor}));
    return {angle,shape,travelled,normal:normal.hits,gear:gear.hits,factor};
  });

  test('M12 splits after the real apex, lands three projectiles and restores',()=>{
    const from=point(8,23),power=.35,angle=0;
    const shot=cast(fixture('M12',from),angle,power,{resume:true});
    const vertices=shot.shape?.vertices;
    assert(shot.parts===3&&shot.restored&&vertices?.length===4,JSON.stringify({shape:shot.shape,parts:shot.parts}));
    assert(vertices[0].z>Math.max(...vertices.slice(1).map(v=>v.z)),JSON.stringify(vertices));
    assert(JSON.stringify(shot.pred.spatialShape)===JSON.stringify(shot.shape),'Aim and fired tetrahedron diverge');
    for(const at of vertices.slice(1)){
      const support=world.support(at.x,at.y,at.z+.01);
      assert(support&&Math.abs(support.z-at.z)<.02,'Missing real landing '+JSON.stringify(at));
    }
    return {shape:shot.shape,steps:shot.steps,parts:shot.parts};
  });

  test('S05 hits all bearings once and leaves a high airborne target untouched',()=>{
    const from=point(8,23),targets=[
      {at:point(9.2,23)},{at:point(7,23)},{at:point(8,24.2)},{at:point(8,21.9)},
      {at:point(8.9,22.6,3.5),flying:true}];
    const shot=cast(fixture('S05',from,targets),41,.30);
    assert(shot.shape?.kind==='slash'&&shot.shape.radius>1.54,JSON.stringify(shot.shape));
    assert(shot.hits.map(h=>h.id).join(',')==='preview0,preview1,preview2,preview3',JSON.stringify(shot.hits));
    assert(shot.pred.affected.join(',')===shot.hits.map(h=>h.id).join(','),'Preview and area disagree');
    return {shape:shot.shape,hits:shot.hits,forecast:shot.pred.affected};
  });

  test('A09 uses a 60-degree high arc and ignores queued steering',()=>{
    const f=fixture('A09'), {e,caster}=f, angle=0,power=.38;
    const q=e.predict(caster,C.SKILLS.A09,angle,power);
    assert(!q.turnSamples&&q.points.length>1,'Guidance still offers steering');
    assert(e.fire('A09',angle,power,false,{age:.2,delta:.4,heading:.4}),'Cast rejected');
    const p=e.b.projectiles[0],at={...p.xyz};
    assert(p.worldArc&&!p.turnOrder&&!e.turnArrow(),'New arc accepted a turn');
    assert(Math.abs(Math.atan2(at.vz,Math.hypot(at.vx,at.vy))*180/Math.PI-60)<1e-6,'Wrong pitch');
    for(let i=0;i<500&&e.b.projectiles.length;i++)e.stepProjectile(p,dt);
    assert(near(q.xyz,p.xyz)&&p.worldApex>at.z+2,'Actual arc did not match guide');
    return {origin:at,end:p.xyz,apex:p.worldApex,points:q.points.length};
  });
  if(window.worldSkillIncludeWaves){
    test('M14 uses a spherical band and leaves the center untouched',()=>{
      const from=point(8,23),power=.35,shape=fixture('M14',from).e.predict(
        fixture('M14',from).caster,C.SKILLS.M14,0,power).spatialShape;
      assert(shape?.kind==='ringShell','No band preview');
      const shot=cast(fixture('M14',from,[{at:point(8.1,23)},{at:point(11.84,23)},{at:point(13.6,23)}]),0,power);
      assert(shot.shape?.kind==='ringShell'&&shot.hits.map(v=>v.id).join(',')==='preview1',JSON.stringify(shot.hits));
      return {shape:shot.shape,hits:shot.hits};
    });

    test('M03 uses the trajectory tangent for its shell and keeps direct contact',()=>{
      const from=point(8,23),f=fixture('M03',from,[{at:point(10.5,23)}]),shot=cast(f,0,.55);
      assert(shot.shape?.kind==='arcShell'&&shot.hits.some(v=>v.id==='preview0'),JSON.stringify(shot.hits));
      assert(shot.contact?.unit.id==='preview0','Missing world contact');
      return {shape:shot.shape,hits:shot.hits};
    });

    test('M05 marks the real impact column and hits ground and high targets',()=>{
      const from=point(8,23),f=fixture('M05',from),power=.37;
      const pred=f.e.predict(f.caster,C.SKILLS.M05,0,power),at=pred.spatialShape?.at;
      assert(pred.spatialShape?.height===15,'No column preview');
      const shot=cast(fixture('M05',from,[{at:point(at.x+.25,at.y)},{at:point(at.x-.2,at.y,6),flying:true}]),0,power);
      assert(shot.hits.length===2&&shot.hits.every(h=>h.age>=.35),JSON.stringify(shot.hits));
      return {shape:shot.shape,hits:shot.hits};
    });

    test('M15 retains a five-meter vertical boundary and a center strike',()=>{
      const from=point(8,23),f=fixture('M15',from),power=.30;
      const preview=f.e.predict(f.caster,C.SKILLS.M15,0,power).spatialShape;
      assert(preview?.height===5,'No wall preview');
      const at=preview.at,target=point(at.x,at.y,at.z+1.2);
      const oldTrigger=.49+.67*power;
      const shot=cast(fixture('M15',from,[{at:target,flying:true},{at:point(at.x+.1,at.y,at.z+6),flying:true}]),
        0,power,{resume:true,savedPlanSeconds:oldTrigger});
      assert(shot.restored&&shot.firstContact?.worldSurface?.kind==='ground','Saved shot did not reach the ground');
      assert(shot.shape?.kind==='baguaWall'&&near(shot.shape.at,shot.firstContact.worldSurface.point),'Ground burst left the contact point');
      assert(near(shot.pred.spatialShape.at,shot.shape.at),'Forecast and restored impact diverged');
      assert(shot.hits.map(h=>h.id).join(',')==='preview0'&&shot.hits[0].age>oldTrigger,JSON.stringify(shot.hits));
      return {shape:shot.shape,hits:shot.hits,oldTrigger};
    });

    test('M15 bursts at the first wall or airborne target contact',()=>{
      const wall=cast(fixture('M15',point(12,26)),0,.50);
      const surface=wall.firstContact?.worldSurface;
      assert(surface?.kind==='wall'&&near(wall.shape.at,surface.point),'Burst missed the wall surface');
      assert(near(wall.pred.spatialShape.at,wall.shape.at),'Wall forecast diverged');
      const air=cast(fixture('M15',point(8,23),[{at:point(11,23,.6),flying:true}]),0,.30);
      assert(air.firstContact?.unit?.id==='preview0'&&air.pred.unit==='preview0','The airborne target did not stop the wave');
      assert(air.shape.at.z>0&&near(air.shape.at,air.firstContact.xyz),'Air burst left the contact point');
      assert(near(air.pred.spatialShape.at,air.shape.at)&&air.hits[0]?.id==='preview0','Air forecast or damage diverged');
      return {wall:wall.shape.at,air:air.shape.at,hits:air.hits};
    });

    test('M15 still flies after the former full-charge trigger and bursts on water contact',()=>{
      const shot=cast(fixture('M15',point(8,23)),0,1),surface=shot.firstContact?.worldSurface;
      assert(shot.end.life>1.16&&surface?.kind==='water','The wave must reach the water after the old trigger');
      assert(near(shot.shape.at,surface.point)&&near(shot.pred.spatialShape.at,shot.shape.at),'Water burst left the contact point');
      return {flightSeconds:shot.end.life,at:shot.shape.at};
    });

    test('M15 expires without a burst or damage when it leaves the field without contact',()=>{
      const shot=cast(fixture('M15',point(8,23)),180,1);
      assert(!shot.firstContact&&!shot.shape&&!shot.pred.spatialShape&&!shot.hits.length,'A missed wave must not burst');
      return {flightSeconds:shot.pred.time,end:shot.end};
    });
  }

  if(window.worldSkillIncludeWaves){
    const from=point(8,23),power=.74;
    const lane=[{at:point(10,23)},{at:point(11.35,23)}];
    const flyers=[{at:point(10.3,23,1.2),flying:true},{at:point(11.5,23,1.1),flying:true}];
    const victims=shot=>shot.hits.map(hit=>hit.id).join(',');
    test('S01 stops at the first body, hits once and settles under an aerial contact after save/resume',()=>{
      const empty=cast(fixture('S01',from),0,power);
      const ground=cast(fixture('S01',from,lane),0,power);
      const air=cast(fixture('S01',from,flyers),0,power,{resume:true});
      for(const shot of [ground,air]){
        assert(victims(shot)==='preview0'&&shot.firstContact?.unit?.id==='preview0','Leap passed through a body');
        assert(near(shot.pred.firstContact.xyz,shot.firstContact.xyz)&&shot.pred.affected.join()==='preview0','Leap forecast diverged');
        const floor=world.support(shot.landed.x,shot.landed.y,shot.landed.z+.08);
        assert(Math.abs(shot.landed.x-shot.firstContact.xyz.x)<.05&&shot.landed.x<empty.landed.x-1&&
          floor?.landable&&Math.abs(shot.landed.z-floor.z)<.08,'Leap missed the support beneath contact');
      }
      assert(air.restored&&air.firstContact.xyz.z>.5,'Missing suspended aerial landing replay');
      const wall=cast(fixture('S01',point(12,26)),0,1);
      assert(wall.firstContact?.worldSurface?.kind==='wall'&&!wall.hits.length,'Leap passed the shrine wall');
      return {ground:ground.firstContact.xyz,air:air.firstContact.xyz,resumedLanding:air.landed,wall:wall.firstContact.xyz};
    });

    test('S04 uses the landing hit, while S06 and S13 strike through the path and keep travelling',()=>{
      const empty=cast(fixture('S04',from),0,power);
      const dive=cast(fixture('S04',from,[...lane,{at:point(empty.landed.x+.15,23)}]),0,power);
      assert(near(dive.landed,empty.landed)&&victims(dive)==='preview2','Regular dive was intercepted mid-flight');

      const sweep=cast(fixture('S06',from,flyers),0,power),sweepEmpty=cast(fixture('S06',from),0,power);
      assert(near(sweep.landed,sweepEmpty.landed)&&victims(sweep)==='preview0,preview1','Wind slash failed to pass two flying targets');

      const followEmpty=cast(fixture('S13',from),0,power);
      const f=fixture('S13',from,[...lane,{at:point(followEmpty.landed.x+.90,23)}]);
      f.caster.loadout.push('S00');f.caster.ranks.S00=1;
      const follow=cast(f,0,power);
      assert(near(follow.landed,followEmpty.landed)&&victims(follow)==='preview0,preview1','Follow-through failed its path strikes');
      f.e.finishAction();
      assert(f.caster.meleeFollow==='ready'&&f.e.fire('S00',0,.55),'Landing did not grant the follow-up sword attack');
      for(let i=0;i<30&&f.caster.meleeAction;i++)f.e.tick(dt);
      assert(f.rows[2].hp<5000&&follow.hp.preview2===5000,'Landing or follow-up damaged the wrong targets');
      return {dive:dive.hits,sweep:sweep.hits,follow:follow.hits,followUpHp:f.rows[2].hp};
    });

    if(live.usesHybridAim)test('Production S01 settles at the walkable edge below an aerial hit',()=>{
      const shot=cast(fixture('S01',from,flyers),0,power,{resume:true});
      const contact=shot.firstContact?.xyz;
      assert(shot.restored&&victims(shot)==='preview0'&&shot.firstContact?.unit?.id==='preview0','Missing airborne hit or resume');
      assert(near(shot.pred.firstContact.xyz,contact)&&Math.hypot(shot.landed.x-contact.x,shot.landed.y-contact.y)<=.30&&
        shot.landed.x<=contact.x,'Unsafe ledge settlement returned the caster to the start');
      return {contact,landed:shot.landed};
    });

    test('S15 crosses grounded and low flying targets and pushes only the grounded one',()=>{
      const empty=cast(fixture('S15',from),0,power);
      const f=fixture('S15',from,[lane[0],{at:point(11.35,23,.50),type:'bat',flying:true},
        {at:point(12.5,23,2.6),type:'crow',flying:true}]);
      f.rows[0].fixed=f.rows[1].fixed=false;
      const pushes=[],impulse=f.e.impulse.bind(f.e);
      f.e.impulse=(unit,vx,vy,...args)=>{if(Math.abs(vx-300)<1&&Math.abs(vy)<1)pushes.push(unit.id);
        return impulse(unit,vx,vy,...args);};
      const drive=cast(f,0,power);
      assert(near(drive.landed,empty.landed)&&victims(drive)==='preview0,preview1','Drive missed its actual path or stopped on a target');
      assert(pushes.join()==='preview0','Drive pushed the wrong actors '+pushes);
      return {hits:drive.hits,pushes};
    });
  }

  if(window.worldSkillExpansion){
    test('A15 splits into seven divergent, independently persisted 3D arrows',()=>{
      const f=fixture('A15'),{e,b,caster}=f,power=.62;
      const preview=e.predict(caster,C.SKILLS.A15,0,power);
      assert(e.fire('A15',0,power),'Cast rejected');
      const parent=b.projectiles[0];
      for(let i=0;i<360&&b.projectiles.includes(parent);i++)e.stepProjectile(parent,dt);
      assert(b.projectiles.length===7&&b.projectiles.every(p=>p.worldArrow==='seek'),JSON.stringify(b.projectiles.map(p=>p.mode)));
      const vectors=b.projectiles.map(p=>[p.xyz.vx,p.xyz.vy,p.xyz.vz]);
      assert(Math.max(...vectors.map(p=>p[2]))-Math.min(...vectors.map(p=>p[2]))>6,'Vertical spread is missing');
      assert(preview.paths.length===0&&near(preview.xyz,parent.xyz),'Representative prediction diverged');
      return {vectors,split:parent.xyz};
    });

    test('S12 keeps a perpendicular orbit frame when restoring a cast',()=>{
      const {e,b}=fixture('S12');
      assert(e.fire('S12',0,.70),'Cast rejected');
      const p=b.projectiles[0];
      for(let i=0;i<ticksFor(18);i++)e.stepProjectile(p,dt);
      const frame=p.worldOrbit?.frame;
      assert(frame&&Math.abs(frame.d.x*frame.right.x+frame.d.y*frame.right.y+frame.d.z*frame.right.z)<1e-8,'Invalid flight frame');
      const clone=new live.constructor(JSON.parse(JSON.stringify(b))),restored=clone.b.projectiles[0];
      for(let i=0;i<ticksFor(30);i++){e.stepProjectile(p,dt);clone.stepProjectile(restored,dt);}
      assert(JSON.stringify(p.xyz)===JSON.stringify(restored.xyz)&&JSON.stringify(p.orbit)===JSON.stringify(restored.orbit),'Orbiter restore diverged');
      return {frame,current:p.xyz,blades:p.orbit.blades.length};
    });

    test('O16 stores distinct 3D control points and a shared terminal point',()=>{
      const {e,b}=fixture('O16');
      assert(e.fire('O16',0,.51),'Cast rejected');
      const root=b.projectiles[0];
      for(let i=0;i<350&&b.projectiles.includes(root);i++)e.stepProjectile(root,dt);
      const children=b.projectiles.filter(p=>p.mode==='convergeSpirit');
      assert(children.length===10,'Wrong spirit count '+children.length);
      const curves=children.map(p=>p.curve),goal=curves[0].goal.xyz;
      assert(curves.every(c=>near(c.goal.xyz,goal)&&c.spread.xyz.z>c.start.xyz.z&&c.control.xyz),'Bad path data');
      assert(new Set(curves.map(c=>c.spread.xyz.z)).size>7,'Elevation collapsed to a flat curve');
      for(let i=0;i<ticksFor(300);i++)for(const p of [...b.projectiles])e.stepProjectile(p,dt);
      assert(!b.projectiles.length,'Spirit failed to converge');
      return {goal,spread:curves.map(c=>c.spread.xyz)};
    });
  }

  if(window.worldSkillEquipment&&world.elevated){
    test('equipment uses the authored Major stair connection and actual movement cost',()=>{
      const {space,projection}=HonroTopview;
      const link=space.map.relief.connectors.find(row=>row.kind==='stairs');
      const [a,b]=link.axis;
      const at=t=>projection.inverse(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
      const target=(e,u,side)=>{
        for(const t of [0,.035,.08,.14,.22,.29]){
          const q=at(side<0?-t:1+t),avatar={...u,x:q.x,y:q.y+u.h*.5};
          const floor=e.supportUnder(avatar);
          if(floor?.level!==undefined&&space.legal(q,u.r))return {q,floor};
        }
      };
      function walk(gear,reverse){
        const id=reverse?'O16':'A09';
        const {e,b,caster}=fixture(id,point(8,23),[],gear);
        const from=target(e,caster,reverse?1:-1),to=target(e,caster,reverse?-1:1);
        assert(from&&to&&from.floor.level!==to.floor.level,'Missing real Major endpoints');
        Object.assign(caster,{x:from.q.x,y:from.q.y+caster.h*.5,moveLeft:1200,maxMove:1200});
        const path=space.route(from.q,to.q,caster.r);caster.tvPath=path;
        assert(path.length,'No walking path');
        const trace=[];
        for(let i=0;i<1000&&caster.tvPath?.length;i++){
          e.travelToward(caster,to.q,dt);
          const support=e.supportUnder(caster),route=caster.equipmentState?.majorRoute;
          const stamp=[support?.kind,support?.level,support?.id,route?.from,route?.id,caster.equipmentState?.majorTurn];
          if(JSON.stringify(trace.at(-1)?.stamp)!==JSON.stringify(stamp))trace.push({stamp,i,x:caster.x,y:caster.y});
        }
        assert(e.supportUnder(caster)?.level===to.floor.level,'Connector did not complete');
        const observed={used:1200-caster.moveLeft,shield:caster.shield,moved:e.spatialMajorMoved(caster),
          route:caster.equipmentState,from:from.floor.level,to:to.floor.level,trace};
        if(gear.includes('itm_co_17')){
          assert(e.fire(id,0,.35),'Movement was followed by a rejected cast');
          observed.converted=e.b.projectiles[0]?.equipment?.vector;
        }
        return observed;
      }
      const baseline=walk([],false),refunded=walk(['itm_co_11'],false),shielded=walk(['itm_so_04'],true),
        converted=walk(['itm_co_17'],false);
      assert(refunded.moved&&refunded.route?.majorRefund&&refunded.used<baseline.used,JSON.stringify({baseline,refunded}));
      assert(shielded.shield===200&&shielded.moved,JSON.stringify(shielded));
      assert(converted.moved&&converted.converted?.soul>0,JSON.stringify(converted));
      return {baseline,refunded,shielded,converted};
    });
  }


  const stageQ={};
  if(window.worldSkillQ){
    const modules=new URL('topview/src/',document.baseURI);
    const G=await import(new URL('world3d-skill-geometry.mjs',modules));
    const {buildWorldCollision}=await import(new URL('world3d-collision.mjs',modules));
    const mid=(a,b)=>G.add(a,G.sub(b,a),.5);
    const target=(at,type='hound')=>({at,type});
    const available=at=>world.support(at.x,at.y,at.z??Infinity)?.landable;
    const forecast=(id,from,angle,power)=>{
      const {e,caster}=fixture(id,from);
      return e.predict(caster,C.SKILLS[id],angle,power).spatialShape;
    };
    const finish=(e,steps=500)=>{
      for(let i=0;i<steps&&e.b.projectiles.length;i++)
        for(const p of [...e.b.projectiles])if(e.b.projectiles.includes(p))e.stepProjectile(p,dt);
      assert(!e.b.projectiles.length,'Unresolved flight');
    };
    test('SKILL-Q O16 all eight ranks, repeatable seed, resumed 14-spirit damage',()=>{
      function launch(rank,withTarget=false){
        const f=fixture('O16',point(8,23));
        const {e,b,caster}=f;
        caster.ranks.O16=rank;
        e.random=()=>.375;
        const pred=e.predict(caster,C.SKILLS.O16,0,.70);
        assert(e.fire('O16',0,.70),'O16 rejected');
        const root=b.projectiles[0],steps=300;
        root.damage=100;root.damageRoll=1;
        for(let i=0;i<steps&&b.projectiles.includes(root);i++)e.stepProjectile(root,dt);
        const children=b.projectiles.filter(p=>p.mode==='convergeSpirit');
        const curves=children.map(p=>p.curve);
        const expected=Math.round(10+4*(rank-1)/7);
        assert(children.length===expected,'Rank '+rank+' count '+children.length+'/'+expected);
        assert(curves.every(c=>c.control.xyz&&near(c.goal.xyz,curves[0].goal.xyz)),'Control or goal missing');
        const levels=curves.map(c=>{
          const v=G.sub(c.spread.xyz,c.start.xyz),si=v.z/Math.hypot(v.x,v.y,v.z),lower=Math.sin(Math.PI/9);
          return Math.floor((si-lower)/(1-lower)*expected);
        });
        assert(new Set(levels).size===expected&&levels.every(x=>x>=0&&x<expected),'Duplicate elevation strata '+levels);
        const bearings=curves.map(c=>{
          const d=G.sub(c.spread.xyz,c.start.xyz);
          return ((Math.atan2(d.y,d.x)+2*Math.PI)%(2*Math.PI));
        }).sort((a,b)=>a-b);
        const gaps=bearings.map((x,i)=>((bearings[(i+1)%expected]-x+2*Math.PI)%(2*Math.PI))*expected/(2*Math.PI));
        assert(Math.min(...gaps)>.55&&Math.max(...gaps)<1.45,'Uneven azimuth '+gaps);
        if(withTarget){
          const goal=curves[0].goal.xyz;
          const row=fixture('O16',point(8,23),[target(goal)]).rows[0];
          const c=curves.find(c=>c.spread.xyz.z>c.start.xyz.z+1.7);
          const p=mid(c.start.xyz,c.spread.xyz);
          const midRow=fixture('O16',point(8,23),[{at:point(p.x,p.y),type:'bat',flying:true,shapeAt:p.z-.28}]).rows[0];
          midRow.id='path-spirit';
          b.units.push(midRow,row);
          for(let i=0;i<ticksFor(38);i++)for(const p of [...b.projectiles])e.stepProjectile(p,dt);
        }
        return {f,curves,levels,bearings,pred};
      }
      const ranks=Array.from({length:8},(_,i)=>launch(i+1));
      const run=launch(8,true),{f,curves}=run,bySeed=launch(8);
      assert(JSON.stringify(curves)===JSON.stringify(bySeed.curves),'Same seed changed the curves');
      const restored=new live.constructor(JSON.parse(JSON.stringify(f.b)));
      finish(f.e);finish(restored);
      const hp=f.b.units.at(-1).hp,restoredHp=restored.b.units.at(-1).hp;
      const midHp=f.e.unit('path-spirit').hp;
      assert(hp<5000&&hp===restoredHp&&midHp<4000&&midHp===restored.unit('path-spirit').hp,
        'No path damage or resume divergence '+JSON.stringify({hp,restoredHp,midHp}));

      assert(ranks.at(-1).pred.points.length>1,'Representative trajectory missing');
      stageQ.O16=()=>{
        const f=fixture('O16',point(8,23),[target(curves[0].goal.xyz)]);
        f.caster.ranks.O16=8;
        return {f,angle:0,power:.70};
      };
      return {counts:ranks.map(r=>r.curves.length),strata:ranks.map(r=>r.levels),
        control:curves.map(c=>c.control.xyz),spread:curves.map(c=>c.spread.xyz),
        goal:curves[0].goal.xyz,hp,restoredHp,midHp,guidePoints:ranks.at(-1).pred.points.length};
    });
    test('SKILL-Q S04 actual drop, normal landing and in-flight resume',()=>{
      function dive(from,angle,power,diveAt=Infinity,{row,restore=false,gear=[]}={}){
        const f=fixture('S04',from,row?[target(row)]:[],gear);
        let {e,b}=f;
        assert(e.fire('S04',angle,power),'S04 rejected');
        let p=b.projectiles[0],launch={...p.xyz},hp=0,hits=[],savedApex,refunded=0;
        p.damage=100;p.damageRoll=1;
        const watch=()=>{
          const hurt=e.hurt.bind(e);
          e.hurt=(u,damage,...other)=>{hits.push({id:u.id,damage});return hurt(u,damage,...other);};
        };
        watch();
        for(let step=0;step<500&&b.projectiles.includes(p);step++){
          if(!p.dived&&p.age>=diveAt)assert(e.manualDive(),'Dive input rejected');
          if(restore&&p.dived&&savedApex===undefined){
            savedApex=p.worldApex;
            e=new live.constructor(JSON.parse(JSON.stringify(b)));b=e.b;p=b.projectiles[0];watch();
            assert(p.worldApex===savedApex,'Apex lost in flight');
          }
          e.stepProjectile(p,dt);
        }
        const landed=e.actorWorld(e.active),floor=e.supportUnder(e.active);
        const travel=Math.hypot(landed.x-launch.x,landed.y-launch.y);
        hp=row?5000-b.units.at(-1).hp:0;
        if(e.active.equipmentState?.rushRefundRound===b.round)refunded=b.cast.cost*.15;
        return {landed,launch,drop:p.worldApex-p.xyz.z,apex:p.worldApex,travel,hits,hp,dived:!!p.dived,
          safe:!e.active.airborne&&Math.abs((floor?.z??-100)-landed.z)<.08,
          level:floor?.level,startLevel:p.launchSupport?.level,savedApex,refunded,focus:e.active.focus,cost:b.cast.cost};
      }
      const highArgs=[point(3,9),270,.40,.32],lowArgs=[point(8,23),0,.42,.50];
      const high=dive(...highArgs),low=dive(...lowArgs);
      const normal=dive(point(8,23),0,.42);
      const highHit=dive(...highArgs,{row:{...high.landed,z:high.landed.z+.03},restore:true});
      const highBase=dive(...highArgs,{row:{...high.landed,z:high.landed.z+.03}});
      const lowHit=dive(...lowArgs,{row:{...low.landed,z:low.landed.z+.03}});
      assert(high.safe&&low.safe&&normal.safe&&!normal.dived&&highHit.safe,'Unsafe landing '+JSON.stringify({high,low,normal,highHit}));
      assert(highHit.hp>lowHit.hp&&lowHit.hp>0&&highHit.hp===highBase.hp&&highHit.savedApex>0,
        'Dive damage did not follow the drop '+JSON.stringify({highHit,lowHit,highBase}));
      const gear=dive(...highArgs,{gear:['itm_hw_04']});
      const same=dive(...lowArgs,{gear:['itm_hw_04']});
      assert(highHit.drop>lowHit.drop&&highHit.travel<lowHit.travel,'High dive did not travel less');
      assert(gear.startLevel!==gear.level&&gear.refunded===gear.cost*.15&&Math.abs(gear.focus-highBase.focus-gear.refunded)<1e-8&&same.refunded===0,
        'Different Major landing/refund failed '+JSON.stringify({gear,same,highBase}));
      stageQ['S04-high']=()=>({f:fixture('S04',highArgs[0],[target(high.landed)]),angle:highArgs[1],power:highArgs[2],diveAt:highArgs[3]});
      stageQ['S04-low']=()=>({f:fixture('S04',lowArgs[0],[target(low.landed)]),angle:lowArgs[1],power:lowArgs[2],diveAt:lowArgs[3]});
      return {high:highHit,low:lowHit,normal,gear,same};
    });
    test('SKILL-Q S10 flyer loses native lift until its next action',()=>{
      const from=point(8,23),angle=0,at=point(11.8,23);
      function pull(type,boss){
        const f=fixture('S10',from,[{at,type,boss}]),{e,b,rows}=f,u=rows[0];
        const before=e.actorWorld(u),aim=e.aimWorld(u);
        const shot=cast(f,angle,1,{fixedDamage:100});
        return {f,b,u,before,aim,shot,after:e.actorWorld(u),shape:e.attackShape(u)};
      }
      const livePull=pull('bat',false),{f,b,u,before,after,shot,shape}=livePull;
      assert(shot.hits.length>=1&&u.groundedByPull&&before.z-after.z>1&&shape.footZ===after.z,
        'No native flyer grounding '+JSON.stringify({before,after,hits:shot.hits,shape,state:u.groundedByPull}));
      assert(shot.hits.filter(h=>h.id===u.id).length===2,'Follow-up did not contact the pulled flyer '+JSON.stringify(shot.hits));
      const immune=pull('bat',true);
      assert(!immune.u.groundedByPull&&near(immune.before,immune.after),'Story boss was pulled');
      const resumed=new live.constructor(JSON.parse(JSON.stringify(b))),r=resumed.unit(u.id);
      assert(near(resumed.actorWorld(r),after),'Pull grounding lost on resume');
      Object.assign(resumed.b,{phase:'enemy',side:1,active:r.id,queue:[r.id]});
      resumed.enemyAction=()=>{};
      resumed.tick(dt);
      const next=resumed.actorWorld(r);
      assert(!r.groundedByPull&&next.z-after.z>1,'Native flight did not resume');
      stageQ.S10=()=>({f:fixture('S10',from,[target(at,'bat')]),angle,power:1});
      return {before,after,next,hits:shot.hits,immune:immune.after,modelFoot:shape.footZ,archetype:r.honroType,from,angle,at};
    });
    test('SKILL-Q M11 short double versus full charge through a real tree reflection',()=>{
      const from=point(8,17),angle=110;
      const short=forecast('M11',from,angle,0),long=forecast('M11',from,angle,1);
      const [a,b]=long.vertices;
      const tree=world.collision.sweep(a,G.add(a,G.sub(b,a),1.002),0);
      assert(tree?.kind==='trunk'&&short.reflections===0&&long.reflections===2,'Unexpected real tree approach');
      assert(Math.abs(distance(a,short.vertices.at(-1))-2)<1e-7&&distance(a,b)<5,'Charge distance/five-metre comparison');
      const close=G.add(a,G.unitVector(G.sub(b,a)),1.28);
      const classify=(shape,at,shapeAt)=>{
        const f=fixture('M11',from,[shapeAt===undefined?target(at):{at,type:'hound',flying:true,shapeAt}]);
        return [shape.outbound,shape.returning].map(lines=>+f.e.attackShape(f.rows[0]).parts.some(part=>
          G.bandContact(lines,part,shape.ground,shape.width,h=>f.e.worldShapeClear(h)))).join('');
      };
      const lanes={};
      let inside;
      const [x0,x1]=[a.x,long.vertices.at(-1).x].sort((a,b)=>a-b);
      for(let x=x0-.6;x<x1+.6;x+=.36)for(let y=13.2;y<17.4;y+=.27){
        const at=point(x,y,short.ground+.25);
        if(!available(at)||classify(short,at)!=='00')continue;
        const tag=classify(long,at),end=long.vertices.at(-1);
        const lower=b.y+(end.y-b.y)*(x-b.x)/(end.x-b.x),upper=a.y+(end.y-a.y)*(x-a.x)/(end.x-a.x);
        if(!inside&&tag==='00'&&x>a.x&&x<end.x&&y>lower&&y<upper&&
          !world.collision.solidAt({x,y,z:short.ground+.8}))inside=at;
        if((tag==='10'||tag==='01')&&!lanes[tag]&&Math.hypot(x-close.x,y-close.y)>2)lanes[tag]=at;
      }
      assert(lanes['10']&&lanes['01'],'Real long lanes not found '+JSON.stringify(lanes));
      assert(inside,'No free interior location outside the bands');
      const targets=[target({x:close.x,y:close.y}),target(lanes['10']),target(lanes['01']),target(inside),
        {at:{x:close.x,y:close.y},type:'hound',flying:true,shapeAt:short.ground+3.5}];
      const f=equipment=>fixture('M11',from,targets,equipment?['itm_da_05']:[]);
      const weak=cast(f(false),angle,0,{fixedDamage:100});
      const strong=cast(f(false),angle,1,{fixedDamage:100});
      const withGear=cast(f(true),angle,1,{fixedDamage:100});
      const count=s=>targets.map((_,i)=>s.hits.filter(h=>h.id==='preview'+i).length);
      assert(count(weak).join(',')==='2,0,0,0,0'&&count(strong)[1]===1&&count(strong)[2]===1&&
        count(strong).slice(3).every(n=>n===0),'Charge outcomes '+JSON.stringify({weak:count(weak),strong:count(strong)}));
      assert(!weak.damageBeforeExpiry&&!strong.damageBeforeExpiry,'Damage occurred before the distance was consumed');
      for(const [shot,shape] of [[weak,short],[strong,long],[withGear,long]]){
        assert(JSON.stringify(shot.pred.spatialShape)===JSON.stringify(shape)&&JSON.stringify(shot.shape)===JSON.stringify(shape),
          'Actors, equipment or live flight changed deterministic geometry');
      }
      assert(withGear.hits.every(h=>Math.abs(h.damage-130)<.001),'Two reflections did not add 30%');
      stageQ['M11-weak']=()=>({f:f(false),angle,power:0});
      stageQ['M11-strong']=()=>({f:f(false),angle,power:1});
      return {from,angle,tree:tree.id,firstReflection:distance(a,b),targets,weak:{shape:short,counts:count(weak),hp:weak.hp,hits:weak.hits},
        strong:{shape:long,counts:count(strong),hp:strong.hp,hits:strong.hits},gear:withGear.hits};
    });
    test('SKILL-Q M12 edge/face/interior/exterior, distinct surfaces and native profile save',()=>{
      const from=point(8,17),angle=324,power=.90;
      const shape=forecast('M12',from,angle,power);
      const [a,b,c,d]=shape.vertices;
      const heights=[b,c,d].map(p=>p.z),surfaces=[b,c,d].map(p=>world.support(p.x,p.y,p.z+.025));
      assert(Math.max(...heights)-Math.min(...heights)>2&&surfaces.every((s,i)=>s&&Math.abs(s.z-heights[i])<.02)&&
        new Set(surfaces.map(s=>s.kind)).size===3,'Wrong real supports '+JSON.stringify({heights,surfaces}));
      const average=ps=>ps.reduce((q,p)=>G.add(q,p,1/ps.length),point(0,0,0));
      const fly=q=>({at:point(q.x,q.y),type:'bat',flying:true,shapeAt:q.z-.42});
      const candidates={
        edge:G.tetraEdges.map(([i,j])=>mid(shape.vertices[i],shape.vertices[j])),
        face:G.tetraFaces.map(indices=>average(indices.map(i=>shape.vertices[i]))),
        inside:[average([a,b,c,d]),...G.tetraFaces.map(indices=>mid(a,average(indices.map(i=>shape.vertices[i]))))],
        outside:[G.add(average([a,b,c,d]),point(1.8,.7,0))]
      };
      const inspect=(q,allow=()=>true)=>{
        if(!available(q))return;
        const f=fixture('M12',from,[fly(q)]),{e,rows:[u]}=f;
        const parts=e.attackShape(u).parts;
        return Math.max(...parts.map(part=>G.tetraContact(shape,part,allow===true?h=>e.worldShapeClear(h):allow)));
      };
      const targets=[
        candidates.edge.find(q=>inspect(q,true)===1),
        candidates.face.find(q=>inspect(q,true)===.45),
        candidates.inside.find(q=>inspect(q)===0),
        candidates.outside.find(q=>inspect(q)===0)
      ];
      assert(targets.every(Boolean),'No real envelope for one of the four hit classes '+JSON.stringify({candidates,targets}));
      const rows=targets.map(fly);
      function play(nativeSave){
        let f=fixture('M12',from,rows),{e,b,caster}=f,actual,early=[],native,damage=[];
        const listen=()=>{
          e.onEvent=ev=>{if(ev.name==='worldSkillShape')actual=JSON.parse(ev.text);};
          const hurt=e.hurt.bind(e);
          e.hurt=(t,amount,...args)=>{damage.push({id:t.id,amount});return hurt(t,amount,...args);};
        };
        const pred=e.predict(caster,C.SKILLS.M12,angle,power);
        assert(e.fire('M12',angle,power),'M12 fire rejected');
        listen();
        let p=b.projectiles[0];
        p.damage=100;p.damageRoll=1;
        const paid=caster.focus,cost=b.cast.cost;
        for(let step=0;step<500&&b.projectiles.includes(p);step++){
          const children=p.worldSkill.children,landed=children?.filter(c=>c.landed).length??0;
          if(landed>0&&landed<3&&!native){
            early.push(...damage);
            if(nativeSave){
              const app=HonroApp;
              // Both the core validator and the active campaign profile reader consume this partial cast.
              const validated=C.validate({...C.defaults(),saved:b}).saved;
              assert(validated?.projectiles[0]?.worldSkill.children.filter(c=>c.landed).length===landed,
                'Core validator lost partial landings');
              const campaign={...b,mode:'campaign'};
              HonroCampaignMapRevision.stamp(campaign);
              const candidate={...app.profile,honroBattle:HonroProfileStore.lightBattle(campaign)??campaign};
              const original=localStorage.getItem(HonroTopview.profileKey);
              assert(app.profileStore.save(candidate),'Native profile writer failed');
              const saved=localStorage.getItem(HonroTopview.profileKey);
              const resumed=HonroProfileStore.create().initial.honroBattle;
              assert(resumed&&HonroProfileStore.restoreBattleArt(resumed),'Native profile did not restore battle art');
              if(original===null)localStorage.removeItem(HonroTopview.profileKey);
              else localStorage.setItem(HonroTopview.profileKey,original);
              native={landed,paid,parsed:resumed.units.find(u=>u.id===caster.id).focus,
                bytes:saved.length,shot:resumed.shot,partial:structuredClone(resumed.projectiles[0].worldSkill.children)};
              assert(native.paid===native.parsed&&JSON.stringify(native.partial)===JSON.stringify(children),'Native save changed the paid flight');
              e=new live.constructor(resumed);b=e.b;p=b.projectiles[0];listen();
            }
          }
          e.stepProjectile(p,dt);
        }
        assert(!b.projectiles.length,'Tetrahedron did not resolve');
        assert(JSON.stringify(pred.spatialShape)===JSON.stringify(actual)&&JSON.stringify(actual)===JSON.stringify(shape),'Aim/execution tetrahedron diverged');
        assert(damage.length===2&&damage[0].id==='preview0'&&damage[0].amount===100&&
          damage[1].id==='preview1'&&damage[1].amount===45,'Incorrect edge/face damage '+JSON.stringify(damage));
        assert((pred.affected??[]).join(',')==='preview0,preview1','Aim affected targets disagree '+JSON.stringify(pred.affected));
        assert(!early.length&&e.active.focus===paid,'Early damage or a second charge on resume');
        return {actual,damage,native,paid,cost,hp:b.units.slice(1).map(u=>u.hp),forecast:pred.affected};
      }
      const regular=play(false),resumed=play(true);
      window.stageTetraSave=()=>{
        const app=HonroApp,{e,b,caster}=fixture('M12',from,rows);
        b.mode='campaign';
        HonroCampaignMapRevision.stamp(b);
        e.fire('M12',angle,power);
        const p=b.projectiles[0];
        p.damage=100;p.damageRoll=1;
        for(let i=0;i<500&&p.worldSkill.children?.filter(c=>c.landed).length!==1;i++)e.stepProjectile(p,dt);
        const landed=p.worldSkill.children.filter(c=>c.landed).length;
        app.engine.b=b;
        app.profile.honroBattle=b;
        assert(landed===1&&app.profileStore.save(app.profile),'Could not write UI resume fixture');
        return {landed,shot:b.shot,cost:b.cast.cost,paid:caster.focus,id:p.id,active:caster.id,vertices:shape.vertices};
      };
      assert(resumed.native&&JSON.stringify(regular.hp)===JSON.stringify(resumed.hp),'Native resume duplicated damage');
      const blocked=cast(fixture('M12',point(8,23)),144,.55);
      assert(blocked.shape?.kind!=='tetra'&&!blocked.hits.length,'Early/invalid shot resolved a tetrahedron');
      stageQ.M12=()=>({f:fixture('M12',from,rows),angle,power});
      return {from,angle,power,targets,heights,surfaces:surfaces.map(s=>({id:s.id,kind:s.kind})),regular,resumed,
        failure:blocked.shape};
    });

    test('SKILL-Q O08/O10, earthbound aura and the knot respect height',()=>{
      const from=point(8,23),at=point(10.6,23);
      const high={at,type:'bat',flying:true,shapeAt:4.0};
      const charm=fixture('O08',from,[target(at),high]),seal=fixture('O10',from,[target(at),high],['itm_so_08']);
      const a=cast(charm,0,.82,{fixedDamage:100}),b=cast(seal,0,.82,{fixedDamage:100});
      const [low,air]=seal.rows,[marked,unmarked]=charm.rows;
      assert(marked.manifested&&!unmarked.manifested&&low.earthbind&&!air.earthbind,
        'Charm scope '+JSON.stringify({manifested:marked.manifested,unmarked:unmarked.manifested,low:low.earthbind,air:air.earthbind,hits:[a.hits,b.hits]}));
      const anchor=low.earthbind.equipmentPull;
      assert(anchor?.xyz&&near(anchor.xyz,seal.e.spatialEarthSupport(low)),'Missing attached support');
      const e=seal.e,uncovered=fixture('O10',from,[target(point(11,23))]).rows[0],before=uncovered.hp,airBefore=air.hp;
      uncovered.id='aura-near';
      seal.b.units.push(uncovered);
      assert(e.spatialEarthPullAllowed(uncovered,anchor)&&!e.spatialEarthPullAllowed(air,anchor)&&
        !e.spatialEarthPullAllowed(uncovered,{x:anchor.x,y:anchor.y}),'Unsafe knot pull');
      e.hurt(low,20000,seal.caster.id,false,undefined,undefined,'normal','O10');
      const ghost=seal.b.units.find(u=>u.summonKind==='earthbound');
      assert(ghost?.summonXYZ&&near(ghost.summonXYZ,anchor.xyz),'Earthbound spirit missed the actual death support');
      for(let i=0;i<ticksFor(8);i++)e.tick(dt);
      assert(uncovered.hp<before&&air.hp===airBefore&&!ghost.auraHits[air.id]&&ghost.auraHits[uncovered.id],
        'Earthbound aura crossed altitude '+JSON.stringify({before,near:uncovered.hp,air:air.hp,hits:ghost.auraHits}));
      return {manifested:marked.id,bound:low.id,highHp:air.hp,anchor:anchor.xyz,ghost:ghost.summonXYZ,nearDamage:before-uncovered.hp};
    });
    test('SKILL-Q OP02 combines actual distance and existing mark priority',()=>{
      function choose(mark){
        const {e,b,caster,rows}=fixture('O11',point(8,23),[
          {at:point(8.7,23),type:'bat',flying:true,shapeAt:3.8},target(point(10,23))]);
        const u=C.makeUnit('occultist',0,caster.x,caster.y,{id:'q-lantern',name:'등불귀',side:0,
          summonKind:'lantern',summoned:true,summonOwner:caster.id,summonFloating:true,summonXYZ:{x:8,y:23,z:1.2},summonExpires:b.round+4});
        b.units.push(u);
        if(mark){caster.ranks.OP02=8;rows[0].curseOwner=caster.id;}
        const distances=rows.map(t=>e.spatialDistance(u,t));
        e.endTeam(0);
        e.tick(dt);
        return {target:b.summonTurn?.targetId,distances};
      }
      const ordinary=choose(false),marked=choose(true);
      assert(ordinary.target==='preview1'&&marked.target==='preview0',JSON.stringify({ordinary,marked}));
      return {ordinary,marked};
    });
    test('SKILL-Q M03 and M14 shell expansion stops behind an authored obstacle',()=>{
      function run(id,layouts){
        for(const [from,angle,power] of layouts){
          if(!available(from))continue;
          const empty=cast(fixture(id,from),angle,power),shape=empty.shape;
          if(!shape||!['arcShell','ringShell'].includes(shape.kind))continue;
          const origin=id==='M14'?shape.at:empty.end;
          const selected={};
          for(let yaw=-shape.yaw+.06;yaw<=shape.yaw;yaw+=shape.yaw/12){
            for(const pitch of [-shape.pitch*.6,0,shape.pitch*.6]){
              const q=G.shellPoint(shape,yaw,pitch),at=point(q.x,q.y);
              if(!available(at)||world.collision.solidAt(q))continue;
              const f=fixture(id,from,[{at,type:'bat',flying:true,shapeAt:q.z-.42}]),t=f.rows[0];
              const parts=f.e.attackShape(t).parts,clear=h=>f.e.worldShapeClear(h);
              const local=parts.some(part=>G.shellContact(shape,part,clear));
              if(!local)continue;
              const line=parts.some(part=>G.shellContact(shape,part,h=>clear(h)&&!world.collision.sweep(origin,h.onShape,0)));
              const hit=world.collision.sweep(origin,q,0);
              if(line)selected.clear??={target:{at,type:'bat',flying:true,shapeAt:q.z-.42},q};
              else if(hit&&hit.kind!=='ground')selected.covered??={target:{at,type:'bat',flying:true,shapeAt:q.z-.42},q,cover:hit.id,kind:hit.kind};
            }
            if(selected.covered&&selected.clear)break;
          }
          if(!selected.covered||!selected.clear)continue;
          const blocked=cast(fixture(id,from,[selected.covered.target]),angle,power,{fixedDamage:100});
          if(blocked.hits.length||JSON.stringify(blocked.shape)!==JSON.stringify(shape))continue;
          const rows=[selected.clear.target,selected.covered.target],f=()=>fixture(id,from,rows);
          const shot=cast(f(),angle,power,{fixedDamage:100});
          if(shot.hits.map(h=>h.id).join(',')!=='preview0')continue;
          stageQ[id]=()=>({f:f(),angle,power});
          return {from,angle,power,origin,selected,shape:shot.shape,hits:shot.hits,coveredOnlyHits:blocked.hits};
        }
        throw Error('No fully occluded example with a damage control for '+id);
      }
      const positions=[point(8,17),point(8,23),point(12,23),point(10,16),point(12,16),point(15,23),point(15,26),point(22,23),point(6.8,14.5),point(4,9),point(16,23),point(15,20),point(18,25)];
      const ring=run('M14',positions.map(from=>[from,0,.35]));
      const arc=run('M03',positions.flatMap(from=>[0,40,80,110,145,200,250,310].map(angle=>[from,angle,.55])));
      return {arc,ring};
    });
    test('SKILL-Q A09 clears physical cover to hit a high flyer while A11 stays a ground strike',()=>{
      for(const from of [point(8,17),point(8,23),point(12,23),point(17,22),point(22,23),point(8,14)]){
        if(!available(from))continue;
        for(const angle of [0,35,60,90,110,150,190,220,270,310,340])for(const power of [.40,.67,.94]){
          const f=fixture('A09',from),pred=f.e.predict(f.caster,C.SKILLS.A09,angle,power);
          for(const p of pred.points.slice(6,-2).filter((_,i)=>i%4===0)){
            const q=p.xyz,at=q&&point(q.x,q.y);
            if(!q||q.z<2.25||!available(at))continue;
            const flyer={at,type:'bat',flying:true,shapeAt:q.z-.42};
            const f=fixture('A09',from,[flyer]),u=f.rows[0],origin=f.e.projectileOrigin(f.caster,C.SKILLS.A09,angle).xyz;
            const cover=world.collision.sweep(origin,f.e.aimWorld(u),0);
            if(!cover)continue;
            const shot=cast(f,angle,power,{fixedDamage:100});
            if(shot.contact?.unit?.id!==u.id||!shot.hits.length)continue;
            const low=cast(fixture('A11',from,[flyer]),angle,power,{fixedDamage:100});
            if(low.hits.some(h=>h.id===u.id))continue;
            assert(!shot.pred.turnSamples&&!shot.turned,'High arc allowed steering');
            stageQ.A09=()=>({f:fixture('A09',from,[flyer]),angle,power});
            return {from,angle,power,flyer,cover:{id:cover.id,kind:cover.kind},contact:shot.contact.xyz,
              a09:shot.hits,a11:low.hits,apex:Math.max(...shot.pred.points.map(p=>p.xyz?.z??-99))};
          }
        }
      }
      throw Error('No higher target behind real cover in the sampled launch poses');
    });


    test('SKILL-Q M11 equipment bonuses for 0/1/2 and narrowly spaced repeated reflections',()=>{
      const from=point(8,23),axis=point(8,23,1.05);
      const wall=(x,id)=>({id,kind:'wall',landable:false,points:[
        x,21,.2,x,25,.2,x,25,2.5,x,21,.2,x,25,2.5,x,21,2.5
      ]});
      return {cases:[0,1,2,7].map(n=>{
        const c=buildWorldCollision({bounds:[5,20,11,26],collision:{version:1,
          surfaces:[wall(7.55,'left'),wall(8.45,'right')]}});
        const budget=n===0?.25:.45+(n-1)*.9+.22;
        const state={distance:budget,travelled:0,vertices:[axis]};
        const step=G.advanceRicochet(state,{...axis,vx:15,vy:0,vz:0},1,c,()=>{});
        const end=G.xyz(step.at),vertices=[...state.vertices,end];
        assert(step.done&&state.vertices.length-1===n&&Math.abs(state.travelled-budget)<1e-6,
          'Narrow corridor reflected incorrectly');
        const shape={kind:'ricochet',ground:.15,width:.3,vertices,
          outbound:vertices.slice(1).map((q,i)=>[vertices[i],q]),
          returning:c.freeSegments(end,axis),reflections:n};
        const values=[false,true].map(gear=>{
          const {e,b}=fixture('M11',from,[target(point(8.08,23))],gear?['itm_da_05']:[]);
          assert(e.fire('M11',0,0),'M11 cap fixture rejected');
          const p=b.projectiles[0];p.damage=100;p.damageRoll=1;
          const hits=[],hurt=e.hurt.bind(e);
          e.hurt=(u,amount,...extra)=>{hits.push(amount);return hurt(u,amount,...extra);};
          e.resolveWorldSkill(p,shape);
          assert(hits.length===2,'Repeated contacts multiplied outbound hits '+hits);
          return hits;
        });
        const expected=100+Math.min(4,n)*15;
        assert(values[0].every(amount=>amount===100)&&values[1].every(amount=>Math.abs(amount-expected)<1e-8),
          'Wrong equipment multiplier '+JSON.stringify({n,values}));
        return {reflections:n,budget,normal:values[0],equipped:values[1]};
      })};
    });
    test('SKILL-Q S09 crescent makes contact at blade height and misses a high target',()=>{
      const from=point(8,23),at=point(10.8,23);
      const normal=cast(fixture('S09',from,[target(at),{at,type:'bat',flying:true,shapeAt:3.5}]),0,.50,{fixedDamage:100});
      assert(normal.hits.length===1&&normal.hits[0].id==='preview0'&&normal.contact?.xyz,
        'Crescent height/contact '+JSON.stringify(normal.hits));
      return {contact:normal.contact.xyz,hits:normal.hits,hp:normal.hp};
    });
    test('SKILL-Q da_cover selects the closest injured ally on connected real support',()=>{
      const from=point(8,23),{e,b,caster,rows}=fixture('M01',from,
        [{at:point(8.1,25.1),side:0},{at:point(9.1,23),side:0},{at:point(8.2,23),side:0,flying:true,shapeAt:1.6}],
        ['itm_da_04']);
      b.honroEquipmentRewardRevision=2;
      for(const u of rows)u.hp=2400;
      C.gearDefend(e,caster);
      const shields=rows.map(u=>u.shield);
      assert(shields.join(',')==='0,250,0','Protected wrong ally '+shields);
      return {distances:rows.map(u=>e.spatialDistance(caster,u)),shields,
        links:rows.map(u=>e.spatialDefendLink(caster,u))};
    });
    test('SKILL-Q O15 produces two different actual emission origins',()=>{
      const {e,b,caster}=fixture('O15',point(8,23),[target(point(19,23))]);
      caster.ranks.O15=8;
      const fire=(id,angle,power)=>{
        b.phase='aim';caster.acted=false;caster.ranks[id]??=1;caster.loadout=[id];caster.cooldowns={};
        assert(e.fire(id,angle,power),'Rejected '+id);
      };
      fire('O15',45,.2);finish(e);
      fire('O15',315,.2);finish(e);
      const echoes=b.units.filter(u=>u.summonKind==='echo'&&!u.dead);
      assert(echoes.length===2&&distance(echoes[0].summonXYZ,echoes[1].summonXYZ)>1,'Independent summons missing');
      fire('O01',0,.56);
      const shots=b.projectiles.filter(p=>p.echoSource);
      assert(shots.length===2&&distance(shots[0].xyz,shots[1].xyz)>1&&shots.every(p=>p.id===p.xyz.id),
        'Echoes reused an origin');
      assert(shots.every(p=>distance(p.xyz,e.actorWorld(e.unit(p.echoSource)))<1.45),'Echo did not depart from its actor');
      const origins=shots.map(p=>({id:p.id,echo:p.echoSource,at:G.xyz(p.xyz)}));
      finish(e);
      return {origins,echoes:echoes.map(u=>u.summonXYZ)};
    });

    test('SKILL-Q M02/M06/M13 spawn independent fragments in free XYZ',()=>{
      return {casts:['M02','M06','M13'].map(id=>{
        const {e,b}=fixture(id,point(8,23),[target(point(12,23))]);
        assert(e.fire(id,0,.48),'No gourd shot '+id);
        const root=b.projectiles[0],children=new Map();
        for(let i=0;i<500&&b.projectiles.length;i++){
          if(id==='M02'&&i===ticksFor(28))assert(e.detonateIceGourd(),'No ice gourd recast');
          for(const p of [...b.projectiles])if(b.projectiles.includes(p))e.stepProjectile(p,dt);
          for(const p of b.projectiles)if(p!==root&&p.xyz&&!children.has(p.id))children.set(p.id,{mode:p.mode,at:p.xyz});
        }
        const rows=[...children.values()];
        assert(!b.projectiles.length&&rows.length>=3&&new Set(rows.map(p=>p.at.z)).size>=3,
          'Missing independent fragment directions '+JSON.stringify({id,rows}));
        assert(rows.every(p=>!world.collision.solidAt(p.at)),'Fragment spawned in cover');
        return {id,children:rows.length,sample:rows.slice(0,3)};
      })};
    });
    test('TRAJ-1 M02 forecasts a midflight detonation without forecasting automatic damage',()=>{
      const from=point(8,23),at=point(11,23),power=.48;
      const {e,b,caster,rows}=fixture('M02',from,[target(at),{at,type:'bat',flying:true,shapeAt:9}]);
      const saved=JSON.stringify(b),prediction=e.predict(caster,C.SKILLS.M02,0,power);
      assert(JSON.stringify(b)===saved,'Candidate forecast changed the live battle');
      assert(!prediction.affected.includes(rows[0].id)&&prediction.highlighted?.includes(rows[0].id),
        'Missing midflight-only candidate');
      assert(!prediction.highlighted.includes(rows[1].id),'Candidate leaked into a distant altitude');
      assert(e.fire('M02',0,power),'No ice gourd shot');
      for(let i=0;i<ticksFor(28);i++)e.stepProjectile(b.projectiles[0],dt);
      assert(e.detonateIceGourd()&&rows[0].hp<rows[0].maxHp&&rows[1].hp===rows[1].maxHp,
        'Midflight detonation did not hit the near target alone');
      return {affected:prediction.affected,highlighted:prediction.highlighted,hp:rows.map(u=>u.hp)};
    });
    test('SKILL-Q M08 and M99 affect the native lower lane without catching an elevated target',()=>{
      return {stakes:['M08','M99'].map(id=>{
        const {e,b}=fixture(id,point(8,23));
        assert(e.fire(id,0,.46),'No stake cast');
        finish(e);
        const z=b.stakes.find(s=>s.skill===id);
        assert(z?.xyz&&world.support(z.xyz.x,z.xyz.y,z.xyz.z+.06)?.landable,'No native stake support');
        const at=point(z.xyz.x+.12,z.xyz.y,z.xyz.z+.07);
        const {rows}=fixture(id,point(8,23),[target(at),{at,type:'bat',flying:true,shapeAt:z.xyz.z+4.3}]);
        b.units.push(...rows);
        const hits=[],hurt=e.hurt.bind(e);
        e.hurt=(u,damage,...args)=>{hits.push(u.id);return hurt(u,damage,...args);};
        rows[0].moveLeft=rows[1].moveLeft=200;
        b.side=1;b.phase="enemy";
        for(let i=0;i<ticksFor(8);i++)C.tickRedesign(e,dt);
        assert(hits.join(',')==='preview0'&&rows[1].moveLeft===200,
          'Stake first damage or altitude contract '+JSON.stringify({id,hits}));
        assert(id==='M08'?rows[0].moveLeft===0:z.active&&rows[0].moveLeft<200,
          'Stake movement penalty not applied');
        return {id,at:z.xyz,hits,move:rows.map(u=>u.moveLeft)};
      })};
    });

    test('SKILL-Q S05 clearance, low and high targets around an actual wood trunk',()=>{
      const from=point(6.2,13.68,.35);
      const at=point(6.9,12.16,.35),clear=point(5.15,13.44,.35);
      const make=()=>fixture('S05',from,[target(clear,'bat'),target(at,'bat')]);
      const probe=make(),{e,caster,rows}=probe;
      // Use the rock/wood clearance against the same bat envelope at sword height.
      for(const u of rows){u.groundedByPull=true;}
      const center=e.spinSlashCenter(caster),q=e.attackShape(rows[1]);
      const shade=world.collision.sweep(center,{x:q.x,y:q.y,z:center.z},0);
      assert(shade?.kind==='trunk','The low sightline missed the actual trunk');
      const shot=cast(probe,37,.55);
      assert(shot.hits.map(h=>h.id).join(',')==='preview0','Spin cover '+JSON.stringify(shot.hits));
      return {center,cover:shade.id,shape:shot.shape,hits:shot.hits};
    });
    test('SKILL-Q S06 path sweep and S12 blade damage stay tied to their live flight',()=>{
      const from=point(8,23),targets=[target(point(9.9,23)),target(point(11,23.35))];
      const wind=cast(fixture('S06',from,targets),0,.80,{fixedDamage:100});
      const orbit=cast(fixture('S12',from,targets),0,.74,{fixedDamage:100});
      const impact=cast(fixture('S12',point(8,17)),110,.74);
      assert(impact.orbitBlocked>0,'Existing wood trunk did not stop any orbiting blade');
      assert(wind.hits.length>0&&orbit.hits.length>0,
        'Moving blade failed to produce damage '+JSON.stringify({wind:wind.hits,orbit:orbit.hits}));
      return {wind:wind.hits,orbit:orbit.hits,orbitBlocked:impact.orbitBlocked};
    });

    test('SKILL-Q A15 children hit independently while actual terrain intercepts other arrows',()=>{
      let strike,cover;
      for(const [from,angle,power,placements] of [
        [point(8,23),0,.62,[point(17,23),point(20,23),point(19,22),point(19,24.4)]],
        [point(8,17),110,.52,[point(5.6,11.3),point(6.6,10),point(6.9,12.0)]],
        [point(12,23),40,.54,[point(19,17),point(18,17),point(19,20)]]
      ]){
        const shot=cast(fixture('A15',from,placements.filter(available).map(at=>target(at))),angle,power,{fixedDamage:100});
        strike??=shot.childContacts.find(h=>h.target);
        cover??=shot.childContacts.find(h=>h.terrain);
        if(strike&&cover)break;
      }
      assert(strike&&cover,'Missing individual A15 damage or obstruction '+JSON.stringify({strike,cover}));
      return {strike,cover};
    });
    stageQ.S05=()=>({f:fixture('S05',point(8,23),[target(point(9.2,23)),target(point(7,23)),
      target(point(8,24.2)),target(point(8,21.9)),{at:point(8.9,22.6),type:'bat',flying:true,shapeAt:3.5}]),angle:41,power:.30});
    window.stageSkillQFrame=(id,phase,rotated=false)=>{
      const staged=stageQ[id]?.();
      if(!staged)return null;
      const app=HonroApp,{f,angle,power,diveAt}=staged,scene=app.scene,e=app.engine;
      const {b,caster}=f;
      Object.assign(caster,{angle,lastPower:power,tune:power,
        tvHeading:{x:Math.cos(angle*Math.PI/180),y:-Math.sin(angle*Math.PI/180)}});
      for(const [i,row] of f.rows.entries())row.name=['표적 가','표적 나','표적 다','표적 라','높은 표적'][i]??row.name;
      b.honroEvents=[];
      e.b=b;
      if(!window.skillQOriginalEvent)window.skillQOriginalEvent=e.onEvent;
      e.tick=()=>{};
      let shape,hit;
      e.onEvent=ev=>{
        if(ev.name==='worldSkillShape')shape=JSON.parse(ev.text);
        return window.skillQOriginalEvent(ev);
      };
      e.onWorldContact=(p,h)=>{if(h.unit)hit=h.xyz;};
      app.selected=f.id;app.power=power;app.charging=false;
      scene.xyzPreview=null;scene.pred=null;
      scene.arcFx.fxs=[];scene.projectiles3d.effects.length=0;
      scene.projectiles3d.battle=b;scene.damageNumbers?.clear();
      e.lastDropImpact=undefined;
      scene.resetCameraAngle();
      scene.storyFrame=null;scene.storyTween=null;scene.storyFrozen=false;
      const start=e.actorWorld(caster),pred=e.predict(caster,C.SKILLS[f.id],angle,power);
      const vertices=pred.spatialShape?.vertices??[];
      const points=id==='M12'&&rotated?vertices:[start,...f.rows.map(u=>e.actorWorld(u)),...vertices];
      const box=key=>[Math.min(...points.map(q=>q[key])),Math.max(...points.map(q=>q[key]))];
      const [left,right]=box('x'),[top,bottom]=box('y');
      const {x,y}=world.toLegacy(point((left+right)/2,(top+bottom)/2,start.z));
      const center=HonroTopview.projection.forward(x,y);
      scene.manual=true;
      scene.placeCamera(center.x,center.y,rotated?.68:Math.min(1.35,13/Math.max(9,right-left,bottom-top)));
      if(rotated)scene.orbitCamera(97,35);
      if(phase!=='aim'){
        assert(e.fire(f.id,angle,power),'Evidence shot rejected');
        if(id==='S05')for(let i=0;i<ticksFor(38);i++)C.Engine.prototype.tick.call(e,dt);
        else if(id==='O16'){
          const root=b.projectiles[0];
          for(let i=0;i<350&&b.projectiles.includes(root);i++)e.stepProjectile(root,dt);
          for(let i=0;i<ticksFor(102);i++)for(const p of [...b.projectiles])e.stepProjectile(p,dt);
        }else {
          const root=b.projectiles[0];
          for(let i=0;i<500&&b.projectiles.length;i++){
            if(diveAt!==undefined&&!root.dived&&root.age>=diveAt)e.manualDive();
            if(id==='A09'&&phase==='arc'&&root.age>.92)break;
            if(id==='M12'&&phase==='partial'&&root.worldSkill.children?.filter(c=>c.landed).length===1)break;
            for(const p of [...b.projectiles])if(b.projectiles.includes(p))e.stepProjectile(p,dt);
          }
        }
      }
      app.updateHUD(true);
      scene.render(e,0,app.selected,power,false,0);
      return {id,phase,rotated,shots:b.shot,rendered:scene.worldStats.actors,
        pose:scene.visibleActors?.map(u=>({id:u.id})),shape:shape?.kind??null,hit:hit??null,
        hp:f.rows.map(u=>u.hp),remaining:b.projectiles.length};
    };
  }

  if(window.worldSkillCapture){
    const poses={
      A09:[0,.38,[{at:point(17.5,23)}]],
      M11:[60,.90,[{at:point(9.3,21.2)},{at:point(11.4,22.2)}]],
      M12:[0,.35,[{at:point(14.3,24.4)},{at:point(15.6,23.0)}]],
      S05:[0,.30,[{at:point(9.2,23)},{at:point(7,23)},{at:point(8,24.2)}]]
    };
    window.stageSkillEvidence=(id)=>{
      const app=HonroApp,[angle,power,targets]=poses[id],from=point(8,23),f=fixture(id,from,targets);
      f.caster.name={archer:'설오',mage:'담허',knight:'휘겸'}[f.caster.cls];
      Object.assign(f.caster,{angle,lastPower:power,tvHeading:{x:Math.cos(angle*Math.PI/180),y:-Math.sin(angle*Math.PI/180)}});
      for(const row of f.rows){row.honroType='hound';row.honroVariant='hound';}
      f.b.honroEvents=[];
      app.engine.b=f.b;app.selected=id;app.scene.xyzPreview=null;app.scene.pred=null;
      app.scene.arcFx.fxs=[];app.scene.projectiles3d.effects.length=0;
      app.scene.resetCameraAngle();
      app.updateHUD(true);
      window.attackShapeReceipt=null;
      const old=app.engine.onEvent;
      if(!window.skillOriginalEvent)window.skillOriginalEvent=old;
      app.engine.onEvent=ev=>{
        if(ev.name==='worldSkillShape')window.attackShapeReceipt=JSON.parse(ev.text);
        return window.skillOriginalEvent(ev);
      };
      return {angle,power,at:f.e.actorWorld(f.caster),name:C.SKILLS[id].name};
    };
  }
  return {cases,surfaceCount:world.collision.stats.triangles};
}
