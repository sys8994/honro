async ({pixels,companions})=>{
  const {motionField}=await import('/tools/motion-audit/field.mjs');
  const {THREE:T}=await import('/topview/characters/world-api.mjs');
  // Actor-entry pans use the browser clock. Keep that clock on the same
  // display cadence even when reading back a WebGL frame takes seconds.
  let displayMs=performance.now();
  performance.now=()=>displayMs;
  const app=HonroApp,scene=app.scene,C=HONRO_CORE;
  const roof={id:'overhead-beam',kind:'roof',level:0,landable:false,points:[
    -2,-2,1.89,2,-2,1.89,-2,2,1.89,-2,2,1.89,2,-2,1.89,2,2,1.89]};
  scene.canvas.style.cssText="width:1920px!important;height:1080px!important;max-width:none!important;max-height:none!important";
  const {w,h,d}=scene.size();
  if(w!==1920||h!==1080||d!==1)throw Error('expected 1080p');
  let camera,screen,paint,frames=[],images=[],focus=true,direct=false,field,clock,moving=false;
  window.r5Probe=(lens,canvas)=>{camera=lens;screen=canvas;return paint;};
  Object.assign(scene,{directView:()=>direct,directPhase:()=>'aim',directYaw:()=>field.owner.angle*Math.PI/180-Math.PI/2,
    directPitch:()=>0,aimMode:()=>!moving&&app.engine.canAct(),firstPersonView:()=>focus&&scene.aimMode(),inputMode:()=>'aim',
    playerCanInput:()=>app.engine.canAct(),syncAim3dTurn:()=>{},artilleryAiming:true,artilleryView:true});
  function reset(id='A01',away=false,cover=null,kind='seolo'){
    app.cancelInput();
    field=motionField(C,kind,id,{x:away?30:0,y:away?20:0,cover});
    scene.actors3d.motions.delete(scene);
    scene.motionTime=0;
    app.engine=scene.lastEngine=field.e;app.selected=id;app.power=field.owner.lastPower=.55;
    field.e.worldBodies.get(field.owner);
    clock=0;
    scene.artilleryView=scene.artilleryAiming=focus=true;
    scene.xyzPreview=null;
    const p=field.e.actorWorld(field.owner);
    if(p.x!==(away?30:0)||p.y!==(away?20:0)||p.z!==0||field.e.simulationStep!==1/30)throw Error('field');
  }
  function frame(name,i,yaw=0,pitch=0,power=.5,dt=1/60,save=false){
    const {owner:u,e,skill}=field;
    const r=yaw*Math.PI/180;
    if(!moving)e.face(u,Math.cos(r),-Math.sin(r));
    e.setAimElevation(u,skill,pitch);
    scene.artilleryElevation=e.aimElevation(u,skill)?.angle??0;
    if(power!==null){
      if(!app.charging&&!app.beginCharge())throw Error('charge refused');
      app.power=power;
    }
    displayMs+=dt*1000;
    clock+=dt;
    while(clock>=e.simulationStep-1e-9){
      if(moving&&i>=20&&i<93)e.walkVector(u,1,0,e.simulationStep);
      e.tick(e.simulationStep);clock-=e.simulationStep;
    }
    for(const event of field.events.splice(0))if(event.type==='topviewActorLaunch'){
      scene.actors3d.recordMotion(scene,event,scene.motionTime);
    }
    scene.motionAlpha=Math.max(0,clock/e.simulationStep);
    paint=pixels&&save;camera=null;
    app.renderBattleFrame(e,dt,dt,false);
    if(!camera)throw Error('no render');
    if(name==='setup')return;
    const entry=scene.actors3d.entries.get(u.id),root=entry.root,rig=entry.rig;
    const point=n=>rig.getObjectByName(n).getWorldPosition(new T.Vector3());
    const project=p=>{
      const q=p.clone().project(camera);
      const depth=-p.clone().applyMatrix4(camera.matrixWorldInverse).z;
      return {x:(1+q.x)*960,y:(1-q.y)*540,world:p.toArray(),depth,visible:root.visible&&Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<=1};
    };
    const at=n=>{
      const p=point(n);
      const rot=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(rig.getObjectByName(n).getWorldQuaternion(new T.Quaternion())).normalize();
      return {...project(p),pos:root.worldToLocal(p).toArray(),rot:rot.toArray()};
    };
    const row={name,i,yaw,pitch,power,phase:entry.sample?.phase,clip:entry.sample?.clip,view:scene.artilleryPose?.view,
      head:project(point('head')),eye:camera.position.toArray(),hand:at('hand_l'),right:at('hand_r')};
    frames.push(row);
    if(paint){
      if(screen.width!==1920||screen.height!==1080)throw Error('buffer');
      // Projection alone cannot reveal a previous pose reused by WebGL.
      const skins=new Set(),bone=new T.Matrix4();
      rig.traverseVisible(part=>{if(part.skeleton?.boneTexture)skins.add(part.skeleton);});
      for(const skin of skins){
        const texels=skin.boneTexture.image.data;
        skin.bones.forEach((joint,index)=>{
          bone.multiplyMatrices(joint.matrixWorld,skin.boneInverses[index]);
          if(bone.elements.some((v,k)=>Math.fround(v)!==texels[16*index+k]))
            throw Error('stale skin '+[name,i,joint.name]);
        });
      }
      if(!skins.size)throw Error('no submitted skin '+[name,i]);
      row.uploadedSkins=skins.size;
      images.push(r5image(name+'-'+i,screen.toDataURL()));
    }
    if(companions){
      const xyz=p=>p&&[p.x,p.z,p.y],socket=entry.firstPersonLayer?.socket;
      const soles=entry.seoloFoot?.legs?.flatMap(leg=>[leg.heel,leg.toe].map(offset=>
        offset.clone().applyMatrix4(leg.ankle.matrixWorld).y));
      return Object.assign(row,{soles,owner:entry.sample?.weaponOwner,lens:entry.firstPersonLens,
        socket,tool:socket&&project(point(socket)),guide:xyz(scene.pred?.points?.[0]?.xyz),
        submitted:xyz(app.spatialCharge?.presentedLaunch?.xyz),root:root.position.toArray(),hpx:xyz(e.actorWorld(u)),
        leftFoot:project(point('foot_l')),rightFoot:project(point('foot_r')),time:entry.sample?.presentationTime});
    }
    const launch=scene.pred?.launchState,tip=point('SeoloArrowTip');
    const shown=entry.drawFrame?.launchState;
    const p=point('SeoloArrowNock'),shelf=point('SeoloBowShelf');
    const support=new T.Line3(p,tip).closestPointToPoint(shelf,true,new T.Vector3()).distanceTo(shelf);
    return Object.assign(row,{support,contactDraw:shown?.draw,end:project(tip),mid:project(p.clone().lerp(tip,.5)),rear:project(p),
      poseDraw:entry.drawFrame?.draw,draw:launch?.draw,
      side:scene.artilleryPose?.focusSide,blocked:!!launch?.obstruction,fold:entry.drawFrame?.fold,axis:launch?.axis,
      lens:camera.getWorldDirection(new T.Vector3()).toArray(),fist:project(point('middle_01_l')),grip:at('SeoloBowGrip'),
      gap:point('SeoloGripContact').distanceTo(point('SeoloBowGrip')),arrow:rig.getObjectByName('SeoloArrow').visible,
      submission:app.spatialCharge?.rendered?app.spatialCharge.power:null,
      contact:shown&&tip.distanceTo(new T.Vector3(shown.xyz.x,shown.xyz.z,shown.xyz.y)),
      tail:shown&&p.distanceTo(new T.Vector3(shown.nock.x,shown.nock.z,shown.nock.y)),
      nock:point('SeoloDrawContact').distanceTo(point('SeoloStringNock')),
      tip:launch&&tip.distanceTo(new T.Vector3(launch.xyz.x,launch.xyz.z,launch.xyz.y))});
  }
  // The only skipped frames are 65 stationary setup samples before each input sequence.
  function settle(...args){for(let i=0;i<65;i++)frame('setup',i,...args);}

  if(companions){
    // Distinct prop families, including a planted staff, a body rush and a melee art.
    const arts={sodan:['O06','O01','O11','O13'],damheo:['M04','M01','M07'],hwigyeom:['S09','S05','S01']};
    for(const [kind,ids] of Object.entries(arts)){
      await scene.actors3d.load(kind);
      for(const id of ids){
        reset(id,false,null,kind);
        settle(0,0,null);
        for(let i=0;i<=80;i++){
          const turn=Math.max(0,i-10);
          frame(id,i,turn*2,Math.min(40,turn),Math.min(1,i/52),1/60,
            ['O06','O01','M04','S09'].includes(id)&&i>=30&&i<=32);
        }
        app.releaseCharge();
        const shot=field.b.projectiles[0]?.xyz;
        if(shot)frames.at(-1).fire=[shot.x,shot.z,shot.y];
        for(let i=81;i<102;i++)frame(id,i,140,40,null);
      }
    }
    for(const [kind,id] of Object.entries({sodan:'O01',damheo:'M04',hwigyeom:'S09',seolo:'A01'})){
      reset(id,false,null,kind);
      for(let i=0;i<370;i++){
        focus=scene.artilleryAiming=i>=100&&i<170;
        moving=!focus;
        if(i===255&&!field.e.worldBodies.jump(field.owner))throw Error('jump refused');
        if(i===160)app.cancelInput();
        frame('walk'+id,i,0,0,i>=121&&i<160?(i-121)/40:null,1/60,
          ['M04','A01'].includes(id)&&i>=169&&i<=171||id==='S09'&&(i>=120&&i<=122||i>=321&&i<=323));
      }
    }
    await Promise.all(images);
    return frames;
  }
  reset();
  for(direct of [false,true]){
    settle();
    const name=direct?'direct':'ordinary';
    [0,15,15,15,15,15].forEach((a,i)=>frame(name,i,a,0,.5,1/60,!direct&&i<3));
  }
  for(direct of [true,false]){
    reset();
    const turn=direct?"turnDirect":"turn";
    settle(0,0,.55);
    let yaw=0;
    frame(turn,0,0,0,.55);
    for(let i=1;i<=75;i++){
      const dt=i%2?1/120:1/40;
      frame(turn,i,yaw+=dt*220,0,.55,dt);
    }
  }
  direct=false;
  for(const away of [false,true]){
    reset('A01',away);
    settle(135.75,-30,.975);
    [135.75,136,135.75].forEach((a,i)=>frame(away?'away':'origin',i,a,-30,.975,1/60,away));
  }
  for(const [p,a] of [[.55,-24],[.975,-11],[1,-15.5]]){
    settle(180,a,p);
    const name='pitch'+p;
    const rows=[a,a+.27,a].map((v,i)=>frame(name,i,180,v,p,1/60,p===.975));
    const distance=(l,r)=>Math.hypot(l.hand.x-r.hand.x,l.hand.y-r.hand.y);
    let [l,r]=rows;
    for(let i=0;i<10;i++){
      const m=frame('bisect'+p,i,180,(l.pitch+r.pitch)/2,p);
      if(distance(l,m)>distance(m,r))r=m;else l=m;
      m.span=r.pitch-l.pitch;m.jump=distance(l,r);
    }
  }
  reset('A09',false,roof);
  settle(0,38.7,.5);
  [38.7,38.8,38.7,...Array(15).fill(38.8),...Array(18).fill(38.7)].forEach((a,i)=>frame('roof',i,0,a,.5,1/60,i<3||i===15||i===30));
  reset();
  settle(0,0,null);
  frame('charge',0,0,0,null,1/60,true);
  app.beginCharge();
  for(let i=0;i<170;i++)frame('charge',i+1,0,0,app.chargePower(app.chargeAt+i*1000/60),1/60,i<2);
  app.cancelInput();
  for(let i=0;i<10;i++)frame('cancel',i,0,0,null);
  app.beginCharge();
  for(let i=0;i<24;i++)frame('again',i,0,0,app.chargePower(app.chargeAt+i*1000/60));
  app.cancelInput();
  for(let i=0;i<25;i++)frame('return',i,0,0,null);
  for(focus of [false,true])for(let i=0;i<24;i++)frame(focus?'focus':'shoulder',i,0,0,null);
  if(!app.beginCharge())throw Error('tap refused');
  frame('tap',0,0,0,0,0);
  const preview=scene.pred.launchState;
  app.releaseCharge();
  function checkRelease(projectile,prediction){
    const event=field.events.find(e=>e.type==='topviewActorLaunch');
    const actual=event.projectile.launchState;
    const {x,y,z}=projectile.launchXYZ;
    if(JSON.stringify(actual)!==JSON.stringify(prediction)||Math.hypot(x-prediction.xyz.x,y-prediction.xyz.y,z-prediction.xyz.z)>1e-7)
      throw Error('release differs from preview');
    frames.at(-1).release=actual;
  }
  checkRelease(field.b.projectiles[0],preview);
  app.profile.settings.aim3dShoulder='left';
  if(companions){
    // Distinct prop families, including a planted staff, a body rush and a melee art.
    const arts={sodan:['O06','O01','O11','O13'],damheo:['M04','M01','M07'],hwigyeom:['S09','S05','S01']};
    for(const [kind,ids] of Object.entries(arts)){
      await scene.actors3d.load(kind);
      for(const id of ids){
        reset(id,false,null,kind);
        settle(0,0,null);
        for(let i=0;i<=80;i++){
          const turn=Math.max(0,i-10);
          frame(id,i,turn*2,Math.min(40,turn),Math.min(1,i/52),1/60,
            ['O06','O01','M04','S09'].includes(id)&&i>=30&&i<=32);
        }
        app.releaseCharge();
        const shot=field.b.projectiles[0]?.xyz;
        if(shot)frames.at(-1).fire=[shot.x,shot.z,shot.y];
        for(let i=81;i<102;i++)frame(id,i,140,40,null);
      }
    }
    for(const [kind,id] of Object.entries({sodan:'O01',damheo:'M04',hwigyeom:'S09',seolo:'A01'})){
      reset(id,false,null,kind);
      for(let i=0;i<370;i++){
        focus=scene.artilleryAiming=i>=100&&i<170;
        moving=!focus;
        if(i===255&&!field.e.worldBodies.jump(field.owner))throw Error('jump refused');
        if(i===160)app.cancelInput();
        frame('walk'+id,i,0,0,i>=121&&i<160?(i-121)/40:null,1/60,
          ['M04','A01'].includes(id)&&i>=169&&i<=171||id==='S09'&&(i>=120&&i<=122||i>=321&&i<=323));
      }
    }
    await Promise.all(images);
    return frames;
  }
  reset();
  for(direct of [false,true]){
    settle();
    [0,15,15].forEach((a,i)=>frame(direct?'leftDirect':'left',i,a,0,.5));
  }
  function fire(){
    const guide=scene.pred.launchState;
    app.releaseCharge();
    checkRelease(field.b.projectiles[0],guide);
  }
  for(const [skill,pitch] of [['A01',0],['A01',40],['A09',80]])for(const side of ['right','left']){
    app.profile.settings.aim3dShoulder=side;
    reset(skill);
    settle(0,pitch,null);
    const key=skill+'-'+pitch+'-'+side,hold=key+'-hold';
    const take=(name,i,power,save=false)=>frame(name,i,0,pitch,power,1/60,save);
    take(hold,-1,null);
    app.beginCharge();
    let full;
    for(let i=0;full===undefined||i<=full+17;i++){
      const power=app.chargePower(app.chargeAt+i*1000/60);
      if(power===1)full??=i;
      if(i>300)throw Error('charge cap');
      take(hold,i,power,side==='right'&&pitch===0&&[0,1,2,7,8].includes(i-full));
    }
    for(let wait=1;wait<=5;wait++){
      if(wait!==1)settle(0,pitch,1);
      const name=key+'-retry'+wait;
      take(name,0,1);
      app.cancelInput();
      for(let i=1;i<=wait;i++)take(name,i,null,wait===1&&pitch===80&&side==='left');
      app.beginCharge();
      for(let i=0;i<19;i++)take(name,i+wait+1,app.chargePower(app.chargeAt+i*1000/60),i<7&&wait===1&&pitch===80&&side==='left');
    }
    fire();
  }
  for(const [skill,pitch,side] of [['A01',0,'right'],['A09',80,'left']])for(const retry of [true,false]){
    app.profile.settings.aim3dShoulder=side;
    reset(skill);
    settle(0,pitch,1);
    const name=skill+'-fire'+(retry?'Retry':'Full');
    const take=(i,power)=>frame(name,i,0,pitch,power,1/60,retry&&pitch===0&&i>=2&&i<=4);
    take(0,1);
    if(retry)app.cancelInput();
    take(1,retry?null:1);
    take(2,retry?0:1);
    fire();
    for(let i=3;i<32;i++)take(i,null);
  }
  app.profile.settings.aim3dShoulder='right';
  await Promise.all(images);
  return frames;
}
