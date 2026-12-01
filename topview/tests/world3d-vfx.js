() => {
  const app=HonroApp,e=app.engine,scene=app.scene,C=HONRO_CORE,w=e.combat3d;
  const dt=e.simulationStep??C.STEP,stepUnits=dt/C.STEP;
  const stock=structuredClone(e.b),source=stock.units.find(u=>u.side===0);
  const render=scene.render.bind(scene);
  const sound=app.audio?.setEnabled;
  if(sound)sound.call(app.audio,false);
  e.tick=()=>{};
  scene.render=()=>{};
  scene.viewOptions={...scene.viewOptions,debugWorldImpact:false};
  const cases={
    A01:[8,23,0,.40,.31],A15:[8,23,0,.62,.98],
    M01:[8,23,0,.51,.40],M06:[8,23,0,.48,.40],M02:[8,17,110,.56,.29],
    M04:[8,23,0,.56,.52],M11:[8,17,110,1,.47],M07:[8,23,31,.39,1.28],M12:[8,17,324,.90,1.63],
    S04:[3,9,270,.40,.47],S09:[8,23,0,.64,.34],S12:[8,23,0,.74,.40],
    O01:[5,22,0,.94,.84],O16:[8,23,0,.70,2.10]
  };
  const names={archer:'설오',mage:'담허',knight:'휘겸',occultist:'소단'};
  const toLegacy=(x,y,z)=>w.toLegacy({x,y,z},true);
  window.vfxStage=(id,{population=7,rotate=0,zoom=1.32,watch=false,damage=false,cast,targets,rank,passives,manualIce=false}={})=>{
    const [x,y,angle,power,frame]=cast??cases[id],b=structuredClone(stock),u=structuredClone(source),s=C.SKILLS[id];
    const floor=w.support(x,y);
    if(!floor?.landable)throw Error('No caster support '+id);
    const at=toLegacy(x,y,floor.z);
    Object.assign(u,{cls:s.cls,name:names[s.cls],x:at.x,y:at.y+u.h*.5,loadout:[id],ranks:{...passives,[id]:rank??(id==='O16'?8:1)},
      angle,facing:Math.cos(angle*Math.PI/180)>=0?1:-1,tune:power,lastPower:power,acted:false,
      awake:true,airborne:false,retreat:false,fixed:false,hp:240,maxHp:240,focus:245,maxFocus:245,
      attack:1,critChance:0,cooldowns:{},equipmentIds:[],tvHeading:{x:Math.cos(angle*Math.PI/180),y:-Math.sin(angle*Math.PI/180)}});
    delete u.moveTarget;delete u.tvPath;delete u.equipmentState;delete u.meleeFollow;
    const hits={A01:[[14.25,23]],M11:[[7.483,15.58],[7.321,13.2],[8.761,17.25]],S04:[[3,10.469]]};
    const rows=(targets??(damage?hits[id]??[]:[])).map(([px,py,kind='hound',lift=0,shield=0],i)=>{
      const f=w.support(px,py,targets?Infinity:.48);
      if(!f?.landable)throw Error('Missing expected target support '+id);
      const p=toLegacy(px,py,f.z);
      return C.makeUnit('knight',1,p.x,p.y+100*.5,{id:'vfx-receipt-'+i,name:'검수 표적',h:100,r:24,
        honroType:kind,summonFloating:!!lift,summonXYZ:lift?{x:px,y:py,z:f.z+lift}:undefined,fixed:true,hp:500,maxHp:500,shield,armor:0,critChance:0,
        honroActive:true,awake:true,loadout:[]});
    });
    for(let i=1;rows.length<population-1&&i<150;i++){
      // Actors stand on the actual Yeonmok support. Keep the controlled cast lane open for A/B.
      const px=10+i%8*1.85,py=i%2===0?12+Math.floor(i/8)*1.7:30+Math.floor(i/8)*1.2;
      const f=w.support(px,py);
      if(!f?.landable||Math.hypot(x-px,y-py)<3)continue;
      const p=toLegacy(px,py,f.z),kind=['hound','boar','bat'][i%3];
      const t=C.makeUnit('knight',1,p.x,p.y+97*.5,{id:'vfx-target-'+i,name:'연목 표적',h:97,r:24,
        honroType:kind,fixed:true,attack:1,hp:540,maxHp:540,shield:0,armor:0,critChance:0,loadout:[],
        honroActive:true,awake:true});
      rows.push(t);
    }
    Object.assign(b,{mode:'practice',practiceCombat:true,active:u.id,round:1,side:0,phase:'aim',controlMode:'aim',
      units:[u,...rows],projectiles:[],zones:[],stakes:[],honroEvents:[],volley:undefined,wind:0,shot:0,rng:3171151,nextId:1001});
    e.b=b;
    if(document.querySelector('.training-tools')){
      app.trainingClass=s.cls;app.trainingSkill=id;app.trainingRanks={...u.ranks};
      document.querySelector('.training-tools').outerHTML=HonroTraining.toolbar(app);
    }
    app.pause=()=>{};app.dirty=false;app.selected=id;app.charging=false;app.power=power;
    e.grounded=()=>true;
    scene.resetCameraAngle();scene.storyFrame=null;scene.storyTween=null;scene.storyFrozen=false;
    scene.manual=true;
    scene.damageNumbers?.clear();scene.arcFx.fxs=[];scene.projectiles3d.clearEffects();scene.projectiles3d.battle=b;
    const focus=toLegacy(x+(id==='O16'?3.4:id==='O01'?5.3:2.5)*Math.cos(angle*Math.PI/180),
      y-(id==='O01'?5.3:2.5)*Math.sin(angle*Math.PI/180),floor.z);
    const c=HonroTopview.projection.forward(focus.x,focus.y);
    scene.placeCamera(c.x,c.y,zoom);
    if(rotate)scene.orbitCamera(rotate,20);
    scene.xyzPreview=null;scene.pred=null;
    let steps=0,remaining=0,detonated=false,dived=false;
    const contacts=[],shapeEvents=[],impactEvents=[],contactDetails=[];
    e.onWorldContact=(p,h)=>{
      if(!watch)return;
      const target=h.terrain?.id??h.unit?.id??null;
      contacts.push([p.id,h.xyz?.x,h.xyz?.y,h.xyz?.z,target]);
      contactDetails.push({step:steps,id:p.id,mode:p.mode,target,surface:h.worldSurface?.kind,
        normal:h.worldSurface?.normal,at:h.xyz,unit:h.unit?.id});
    };
    if(!window.vfxOriginalEvent)window.vfxOriginalEvent=e.onEvent;
    e.onEvent=ev=>{
      if(watch&&ev.name==='worldSkillShape')shapeEvents.push(JSON.parse(ev.text));
      if(watch&&ev.type==='fx'&&(ev.impact||ev.hit||ev.actorVisual||['lightningBolt','fireBloom','swordCut','worldSkillShape','arrowLodged'].includes(ev.name)))
        impactEvents.push({step:steps,name:ev.name,xyz:ev.xyz,xyz2:ev.xyz2,target:ev.targetId,impact:ev.impact,hit:ev.hit,visual:ev.visual??ev.actorVisual,arrow:ev.arrow,cut:ev.cut,shape:ev.name==='worldSkillShape'?JSON.parse(ev.text):undefined});
      return window.vfxOriginalEvent(ev);
    };
    render(e,0,id,power,false,0);
    const pred=e.predict(u,s,angle,power);
    if(!e.fire(id,angle,power))throw Error('Cast rejected '+id);
    const paid=b.cast?.cost??245-u.focus;
    app.updateHUD(true);
    const tick=()=>{
      if(u.meleeAction)C.tickWarrior(e,dt);
      if(id==='M07')e.updateStakes?.(dt);
      if(manualIce&&!detonated&&b.projectiles.some(p=>p.mode==='gourdIce'&&p.bounces>0)&&
          steps>=(contactDetails[0]?.step??0)+22)detonated=e.detonateIceGourd();
      if(id==='S04'&&!dived&&steps>=39){e.manualDive();dived=true;}
      for(const p of [...b.projectiles])if(b.projectiles.includes(p))e.stepProjectile(p,dt);
      steps+=stepUnits;
    };
    // Capture timings stay in their original 120-samples-per-second units.
    const step=n=>{
      remaining+=n;
      while(remaining+1e-9>=stepUnits){remaining-=stepUnits;tick();}
    };
    const draw=(dt,{paused=false,charging=false,effectDt=dt}={})=>{
      const before=performance.now();
      render(e,dt,id,power,charging,effectDt,paused);
      const stat=scene.worldStats;
      const impactDraws=scene.projectiles3d.effects.filter(f=>f.glow?.onset!==undefined);
      const lightning=impactDraws.filter(f=>f.glow.group.name==='Impact · thunder').map(f=>
        [f.glow.onset,f.age,f.glow.group.visible,...f.glow.group.position.toArray()]);
      return {cpu:performance.now()-before,lightning,projectiles:stat.projectileVisualMs,calls:stat.calls,tris:stat.triangles,
        width:stat.width,height:stat.height,actors:stat.actors,vfx:stat.flightVfx,cameraImpact:stat.cameraImpact};
    };
    const trace=()=>{
      const h=scene.projectiles3d.history;
      return [...h?.rows??[]].map(([key,r])=>({key,kind:r.profile.kind,duration:r.profile.tau,
        points:r.points.length,width:r.profile.width,alpha:r.profile.alpha,tint:r.profile.tint,rank:r.profile.rank??1,history:r.head.t-r.points[0].t,fade:r.fading,head:r.head,
        first:r.points[0],corners:r.points.filter(p=>p.corner),length:r.points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-r.points[i].x,p.y-r.points[i].y,p.z-r.points[i].z),0)}));
    };
    const receipt=()=>({shots:b.shot,phase:b.phase,focus:u.focus,paid,hp:rows.map(t=>t.hp),
      rng:b.rng,contacts,shapeEvents,stakes:b.stakes,units:b.units.length,active:b.projectiles.map(p=>[p.id,p.skill,p.mode,p.xyz]),
      pred:{xyz:pred.xyz,points:pred.points.length,shape:pred.spatialShape},trace:trace()});
    window.vfxTrial={step,draw,receipt,prediction:pred,frame,stat:()=>scene.worldStats,trace,impactEvents,contactDetails,
      aimAt(at,close=zoom){
        HonroAttackCamera.manual(scene);
        const focus=toLegacy(at.x,at.y,at.z), screen=HonroTopview.projection.forward(focus.x,focus.y);
        scene.placeCamera(screen.x,screen.y,close);
      }};
    return {frame,device:scene.worldStats.device,assets:!!scene.projectiles3d.history,arrow:C.SKILLS[id].branch};
  };
  window.vfxTemporal=()=>{
    const trial=every=>{
      vfxStage('O01');
      for(let i=0;i<84;i+=every){
        vfxTrial.step(Math.min(84-i,every));vfxTrial.draw(every/120);
      }
      return vfxTrial.trace();
    };
    const realtime=trial(2),fast=trial(8),sparse=trial(28);
    const stable=JSON.stringify(realtime);
    if(!realtime.length||stable!==JSON.stringify(fast)||stable!==JSON.stringify(sparse))
      throw Error('Frame pacing changed the true active trail');
    for(let i=0;i<4;i++)vfxTrial.draw(0);
    if(stable!==JSON.stringify(vfxTrial.trace()))throw Error('Paused flight aged a trail');
    const original=e.b,stored=JSON.parse(JSON.stringify(original)),id=stored.projectiles[0]?.id;
    e.b=stored;
    vfxTrial.draw(0);
    if(vfxTrial.trace().length||stored.projectiles[0]?.id!==id)throw Error('Resume inherited stale visual samples');
    for(let i=0;i<Math.round(.10/dt);i++)for(const p of [...stored.projectiles])if(stored.projectiles.includes(p))e.stepProjectile(p,dt);
    vfxTrial.draw(0);
    const resumed=vfxTrial.trace();
    for(let i=0;i<Math.round(.10/dt);i++){
      e.b=original;
      for(const p of [...original.projectiles])if(original.projectiles.includes(p))e.stepProjectile(p,dt);
    }
    if(!resumed.length||resumed[0].history>.12||JSON.stringify(original.projectiles)!==JSON.stringify(stored.projectiles))
      throw Error('Recreating the view changed a resumed shot');
    return {stable:true,paused:true,samples:realtime[0].points,history:realtime[0].history,resumed:resumed[0]};
  };
}
