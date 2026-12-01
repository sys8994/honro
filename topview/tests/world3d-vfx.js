() => {
  const app=HonroApp,e=app.engine,scene=app.scene,C=HONRO_CORE,w=e.combat3d;
  const stock=structuredClone(e.b),source=stock.units.find(u=>u.side===0);
  const render=scene.render.bind(scene);
  const sound=app.audio?.setEnabled;
  if(sound)sound.call(app.audio,false);
  e.tick=()=>{};
  scene.render=()=>{};
  scene.viewOptions={...scene.viewOptions,debugWorldImpact:false};
  const cases={
    A01:[8,23,0,.40,.31],A15:[8,23,0,.62,.98],
    M01:[8,23,0,.51,.40],M06:[8,23,0,.48,.40],M02:[8,17,110,.56,.48],
    M04:[8,23,0,.56,.52],M11:[8,17,110,1,.65],M07:[8,23,0,.46,1.28],
    S04:[3,9,270,.40,.47],S09:[8,23,0,.64,.34],S12:[8,23,0,.74,.40],
    O01:[5,22,0,.94,1.03],O16:[8,23,0,.70,1.48]
  };
  const names={archer:'설오',mage:'담허',knight:'휘겸',occultist:'소단'};
  const toLegacy=(x,y,z)=>w.toLegacy({x,y,z},true);
  window.vfxStage=(id,{population=7,rotate=0,zoom=1.32,watch=false}={})=>{
    const [x,y,angle,power,frame]=cases[id],b=structuredClone(stock),u=structuredClone(source),s=C.SKILLS[id];
    const floor=w.support(x,y);
    if(!floor?.landable)throw Error('No caster support '+id);
    const at=toLegacy(x,y,floor.z);
    Object.assign(u,{cls:s.cls,name:names[s.cls],x:at.x,y:at.y+u.h*.5,loadout:[id],ranks:{[id]:id==='O16'?8:1},
      angle,facing:Math.cos(angle*Math.PI/180)>=0?1:-1,tune:power,lastPower:power,acted:false,
      awake:true,airborne:false,retreat:false,fixed:false,hp:240,maxHp:240,focus:245,maxFocus:245,
      attack:1,critChance:0,cooldowns:{},equipmentIds:[],tvHeading:{x:Math.cos(angle*Math.PI/180),y:-Math.sin(angle*Math.PI/180)}});
    delete u.moveTarget;delete u.tvPath;delete u.equipmentState;delete u.meleeFollow;
    const rows=[];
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
    app.pause=()=>{};app.dirty=false;app.selected=id;app.charging=false;app.power=power;
    e.grounded=()=>true;
    scene.resetCameraAngle();scene.storyFrame=null;scene.storyTween=null;scene.storyFrozen=false;
    scene.manual=true;
    scene.damageNumbers?.clear();scene.arcFx.fxs=[];scene.projectiles3d.effects.length=0;scene.projectiles3d.battle=b;
    const focus=toLegacy(x+(id==='O16'?3.4:id==='O01'?5.3:2.5)*Math.cos(angle*Math.PI/180),
      y-(id==='O01'?5.3:2.5)*Math.sin(angle*Math.PI/180),floor.z);
    const c=HonroTopview.projection.forward(focus.x,focus.y);
    scene.placeCamera(c.x,c.y,zoom);
    if(rotate)scene.orbitCamera(rotate,20);
    scene.xyzPreview=null;scene.pred=null;
    let contacts=[],shapeEvents=[];
    e.onWorldContact=(p,h)=>{if(watch)contacts.push([p.id,h.xyz?.x,h.xyz?.y,h.xyz?.z,h.terrain?.id??h.unit?.id??null]);};
    if(!window.vfxOriginalEvent)window.vfxOriginalEvent=e.onEvent;
    e.onEvent=ev=>{
      if(watch&&ev.name==='worldSkillShape')shapeEvents.push(JSON.parse(ev.text));
      return window.vfxOriginalEvent(ev);
    };
    render(e,0,id,power,false,0);
    const pred=e.predict(u,s,angle,power);
    if(!e.fire(id,angle,power))throw Error('Cast rejected '+id);
    const paid=b.cast?.cost??245-u.focus;
    app.updateHUD(true);
    let steps=0;
    const tick=()=>{
      if(id==='S04'&&steps===39)e.manualDive();
      for(const p of [...b.projectiles])if(b.projectiles.includes(p))e.stepProjectile(p,C.STEP);
      steps++;
    };
    const step=(n)=>{for(let j=0;j<n;j++)tick();};
    const draw=(dt)=>{
      const before=performance.now();
      render(e,dt,id,power,false,dt);
      const stat=scene.worldStats;
      return {cpu:performance.now()-before,projectiles:stat.projectileVisualMs,calls:stat.calls,tris:stat.triangles,
        width:stat.width,height:stat.height,actors:stat.actors,vfx:stat.flightVfx};
    };
    const trace=()=>{
      const h=scene.projectiles3d.history;
      return [...h?.rows??[]].map(([key,r])=>({key,kind:r.profile.kind,duration:r.profile.tau,
        points:r.points.length,history:r.head.t-r.points[0].t,fade:r.fading,head:r.head,
        first:r.points[0],length:r.points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-r.points[i].x,p.y-r.points[i].y,p.z-r.points[i].z),0)}));
    };
    const receipt=()=>({shots:b.shot,phase:b.phase,focus:u.focus,paid,hp:rows.map(t=>t.hp),
      rng:b.rng,contacts,shapeEvents,units:b.units.length,active:b.projectiles.map(p=>[p.id,p.skill,p.mode,p.xyz]),
      pred:{xyz:pred.xyz,points:pred.points.length,shape:pred.spatialShape},trace:trace()});
    window.vfxTrial={step,draw,receipt,frame,stat:()=>scene.worldStats,trace};
    return {frame,device:scene.worldStats.device,assets:!!scene.projectiles3d.history,arrow:C.SKILLS[id].branch};
  };
}
