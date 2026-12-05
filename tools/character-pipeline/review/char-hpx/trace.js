() => {
  const {engine,scene}=HonroApp, initial=engine.active;
  const trace=window.hpxEvidence={actorId:initial.id,frames:[],events:[],inputs:[],timeOrigin:performance.timeOrigin};
  const xyz=point=>point&&{x:point.x,y:point.y,z:point.z};
  const point=node=>node&&xyz(node.getWorldPosition(node.position.clone()));
  const axes=value=>value&&({x:value.x,y:value.z,z:value.y});
  const current=()=>engine.unit(trace.actorId);
  function scope(entry,camera){
    if(!entry?.root.visible||!camera)return null;
    const box=entry.pickBounds, p=box.min.clone(), ndc=[];
    for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) {
      p.set(x,y,z).project(camera);
      if(p.z>-1&&p.z<1)ndc.push([p.x,p.y]);
    }
    if(!ndc.length)return null;
    const rect=scene.canvas.getBoundingClientRect();
    const footer=HonroApp.ui1?.footer?.getBoundingClientRect().top??innerHeight;
    const xs=ndc.map(([x])=>rect.left+(x+1)*rect.width/2);
    const ys=ndc.map(([,y])=>rect.top+(1-y)*rect.height/2);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    return {l,r,t,b,full:l>=rect.left&&r<=rect.right&&t>=rect.top+55&&b<=footer};
  }
  const sample=()=> {
    const actor=current(), hp=actor?.hpx, motion=actor&&engine.worldBodies.motionState(actor);
    return {t:performance.now(), id:actor?.id, xyz:xyz(hp?.position), velocity:xyz(hp?.velocity),
      grounded:!!hp?.ground, ground:hp?.ground&&{surfaceId:hp.ground.surfaceId,material:hp.ground.material,
        normal:xyz(hp.ground.normal),z:hp.ground.z},time:motion?.time,jump:motion?.jump,land:motion?.land,
      recoil:hp?.recoil, passive:hp?.passive, locomoting:hp?.locomoting, forced:motion?.forced,
      air:motion?.airborne, flying:motion?.flying, cause:hp?.cause, jumping:actor?.jumping,
      legacyAir:actor?.airborne, hurt:actor?.hurt,dead:!!actor?.dead,hp:actor?.hp,moveLeft:actor?.moveLeft,
      turn:engine.b.turnAge, status:engine.b.phase, shot:engine.b.shot,speed:HonroApp.playbackSpeed()};
  };
  trace.sample=sample;
  const jump=engine.jump;
  engine.jump=function(...args){
    const before=sample();
    const accepted=jump.apply(this,args);
    trace.events.push({type:'jump', accepted,before,after:sample()});
    return accepted;
  };
  const tick=engine.tick;
  engine.tick=function(dt,...args){
    if(trace.order)engine.worldBodies.orderMotion(current(),trace.order.x,trace.order.y,dt,undefined,1.5);
    return tick.call(this,dt,...args);
  };
  const emit=engine.emit;
  engine.emit=function(type,event,...rest){
    if(type==='topviewActorLaunch')trace.events.push({type,event,at:sample(),
      lastRenderedArrow:trace.frames.findLast(frame=>frame.arrow),guide:scene.pred?.launchState});
    return emit.call(this,type,event,...rest);
  };
  for(const type of ['pointerdown','pointerup','keydown','keyup']){
    document.addEventListener(type,event=>{
      const target=event.target.closest?.('#jump,#fire')?.id;
      if(target||['ControlLeft','ControlRight','Space','KeyZ','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD'].includes(event.code)){
        trace.inputs.push({type,target,key:event.code,t:performance.now()});
      }
    },{capture:true});
  }
  const actors=scene.actors3d, update=actors.update;
  actors.update=function(e, dt, charging, time, renderer, camera, ...rest){
    const visible=update.call(this,e,dt,charging,time,renderer,camera,...rest);
    const entry=this.entries.get(trace.actorId);
    if(entry?.sample){
      const bones={};
      for(const name of ['head','pelvis','foot_l','foot_r','hand_l','hand_r','Bow','SeoloArrowTip','SeoloArrowNock']){
        const bone=entry.rig.getObjectByName(name);
        if(bone)bones[name]=axes(point(bone));
      }
      trace.frames.push({...sample(),clip:entry.sample.clip,phase:entry.sample.phase, sampledAt:entry.sample.sampledAt,
        bones,visible:entry.root.visible,camera:scene.fieldCameraOwner,bounds:scope(entry,camera),
        root:axes(entry.root.position), yaw:entry.root.rotation.y,
        feetLocked:!!entry.seoloFoot?.applied&&!entry.seoloFoot.soleFit,
        slidingFit:!!(entry.seoloFoot?.applied&&entry.seoloFoot.soleFit&&entry.sample?.clip==='Brace'),
        soleFit:!!(entry.seoloFoot?.applied&&entry.seoloFoot.soleFit), arrow:entry.heldArrowMesh?.visible,
        renderedLaunch:entry.seoloAnchor&&{xyz:axes(entry.seoloAnchor.tip),draw:entry.seoloAnchor.draw},
        guideLaunch:scene.pred?.launchState&&{xyz:scene.pred.launchState.xyz,draw:scene.pred.launchState.draw},
        elevation:scene.aim3dHud?.()?.elevation, angle:current()?.angle, power:HonroApp.spatialCharge?.power});
    }
    return visible;
  };
  return sample();
}
