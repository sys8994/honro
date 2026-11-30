() => {
  const C=HONRO_CORE,{engine:live}=HonroApp,{combat3d:world}=live;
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
    const b=structuredClone(live.b),source=b.units.find(u=>u.side===0);
    const skill=C.SKILLS[id],caster=place(source,from);
    Object.assign(caster,{cls:skill.cls,fixed:false,focus:9999,maxFocus:9999,ranks:{[id]:1},
      loadout:[id],cooldowns:{},equipmentIds,attack:1});
    const rows=targets.map(({at,side=1,flying=false},index)=>{
      const target=C.makeUnit('knight',side,100,100,{id:'preview'+index,name:'표적',h:100,r:24,loadout:[]});
      if(flying){target.summonFloating=true;target.summonXYZ={z:at.z??3};}
      return place(target,at);
    });
    Object.assign(b,{mode:'practice',practiceCombat:true,active:caster.id,side:0,phase:'aim',
      units:[caster,...rows],projectiles:[],zones:[],stakes:[],volley:undefined,wind:0});
    const e=new live.constructor(b);
    // The layout is intentionally staged for one cast, with normal engine cost and damage.
    e.grounded=()=>true;
    return {e,b,caster,rows,id};
  }

  function cast(f,angle,power,{resume=false}={}){
    let {e,b,caster,id}=f;
    const shapeBefore=JSON.stringify(b),pred=e.predict(caster,C.SKILLS[id],angle,power);
    assert(JSON.stringify(b)===shapeBefore,'Preview mutated the fixture');
    assert(e.fire(id,angle,power),'Cast rejected: '+id);
    const first=b.projectiles[0],origin=first?.xyz&&{...first.xyz};
    let shape,hits=[],contact,restored=false,parts=0,steps=0,zError=0,damageBeforeExpiry=false;
    const watch=()=>{
      e.onEvent=ev=>{if(ev.name==='worldSkillShape')shape=JSON.parse(ev.text);};
      e.onWorldContact=(p,h)=>{if(h.unit)contact=h;};
      const hurt=e.hurt.bind(e);
      e.hurt=(u,damage,...args)=>{hits.push({id:u.id,damage,age:b.projectiles[0]?.age});return hurt(u,damage,...args);};
    };
    watch();
    for(;steps<500&&(b.projectiles.length||e.active?.meleeAction);steps++){
      if(resume&&!restored&&b.projectiles[0]?.age>.43){
        const saved=JSON.parse(JSON.stringify(b));
        e=new live.constructor(saved);b=e.b;watch();restored=true;
      }
      for(const p of b.projectiles){
        parts=Math.max(parts,p.worldSkill?.children?.length??0);
        if(p.worldSkill?.kind==='ricochet')zError=Math.max(zError,Math.abs(p.xyz.z-origin.z),Math.abs(p.xyz.vz));
      }
      if(b.projectiles.some(p=>p.worldSkill?.kind==='ricochet')&&hits.length)damageBeforeExpiry=true;
      if(b.projectiles.length)for(const p of [...b.projectiles])e.stepProjectile(p,C.STEP);
      else e.tick(C.STEP);
    }
    assert(steps<500,'Unresolved '+id);
    return {pred,shape,hits,contact,restored,parts,origin,steps,zError,damageBeforeExpiry,
      hp:Object.fromEntries(b.units.map(u=>[u.id,u.hp])),cast:b.cast,turned:first?.turned};
  }

  test('M11 crosses enemy and ally, then applies two independent strikes',()=>{
    const from=point(8,23),angle=0,power=.0;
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
    assert(Math.abs(travelled-(5+13*power))<.001,'Wrong cumulative distance '+travelled);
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
    for(let i=0;i<500&&e.b.projectiles.length;i++)e.stepProjectile(p,C.STEP);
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
      const shot=cast(fixture('M15',from,[{at:target,flying:true},{at:point(at.x+.1,at.y,at.z+6),flying:true}]),0,power);
      assert(shot.shape?.kind==='baguaWall'&&shot.hits.map(h=>h.id).join(',')==='preview0',JSON.stringify(shot.hits));
      return {shape:shot.shape,hits:shot.hits};
    });
  }

  if(window.worldSkillExpansion){
    test('A15 splits into seven divergent, independently persisted 3D arrows',()=>{
      const f=fixture('A15'),{e,b,caster}=f,power=.62;
      const preview=e.predict(caster,C.SKILLS.A15,0,power);
      assert(e.fire('A15',0,power),'Cast rejected');
      const parent=b.projectiles[0];
      for(let i=0;i<360&&b.projectiles.includes(parent);i++)e.stepProjectile(parent,C.STEP);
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
      for(let i=0;i<18;i++)e.stepProjectile(p,C.STEP);
      const frame=p.worldOrbit?.frame;
      assert(frame&&Math.abs(frame.d.x*frame.right.x+frame.d.y*frame.right.y+frame.d.z*frame.right.z)<1e-8,'Invalid flight frame');
      const clone=new live.constructor(JSON.parse(JSON.stringify(b))),restored=clone.b.projectiles[0];
      for(let i=0;i<30;i++){e.stepProjectile(p,C.STEP);clone.stepProjectile(restored,C.STEP);}
      assert(JSON.stringify(p.xyz)===JSON.stringify(restored.xyz)&&JSON.stringify(p.orbit)===JSON.stringify(restored.orbit),'Orbiter restore diverged');
      return {frame,current:p.xyz,blades:p.orbit.blades.length};
    });

    test('O16 stores distinct 3D control points and a shared terminal point',()=>{
      const {e,b}=fixture('O16');
      assert(e.fire('O16',0,.51),'Cast rejected');
      const root=b.projectiles[0];
      for(let i=0;i<350&&b.projectiles.includes(root);i++)e.stepProjectile(root,C.STEP);
      const children=b.projectiles.filter(p=>p.mode==='convergeSpirit');
      assert(children.length===10,'Wrong spirit count '+children.length);
      const curves=children.map(p=>p.curve),goal=curves[0].goal.xyz;
      assert(curves.every(c=>near(c.goal.xyz,goal)&&c.spread.xyz.z>c.start.xyz.z&&c.control.xyz),'Bad path data');
      assert(new Set(curves.map(c=>c.spread.xyz.z)).size>7,'Elevation collapsed to a flat curve');
      for(let i=0;i<300;i++)for(const p of [...b.projectiles])e.stepProjectile(p,C.STEP);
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
          e.travelToward(caster,to.q,C.STEP);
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
