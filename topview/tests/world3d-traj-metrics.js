() => {
  const {engine:live,scene}=HonroApp,C=HONRO_CORE,world=live.combat3d;
  const step=live.simulationStep??C.STEP;
  const base=structuredClone(live.b);
  const from=live.actorWorld(live.unit('s8-4'));
  const x=from.x,y=from.y+2.5,floor=world.support(x,y,Infinity,q=>q.landable);
  const position=world.toLegacy({x,y,z:floor.z},true);
  const angle=90,power=.62;
  function fixture(id,rank){
    const b=structuredClone(base),actor=b.units.find(u=>u.id==='p-archer');
    const skill=C.SKILLS[id];
    Object.assign(actor,{x:position.x,y:position.y+actor.h*.5,cls:skill.cls,angle,lastPower:power,
      focus:90000,maxFocus:90000,acted:false,loadout:[id],ranks:{[id]:rank},cooldowns:{}});
    Object.assign(b,{active:actor.id,side:0,phase:'aim',turnAge:0,volley:undefined,projectiles:[],rng:91337});
    return {e:new live.constructor(b),actor,skill};
  }
  function stats(samples){
    const sorted=[...samples].sort((a,b)=>a-b);
    const percentile=f=>sorted[Math.ceil(sorted.length*f)-1]??0;
    return {count:sorted.length,sum:sorted.reduce((a,b)=>a+b,0),median:percentile(.5),p95:percentile(.95),max:sorted.at(-1)??0};
  }
  const cases=[];
  for(const [id,rank] of [['A01',1],['A09',4],['A11',4],['M02',4],['M05',4],['M15',4],['O02',4],['S09',4],['S12',1],['S12',8]]){
    const {e,actor,skill}=fixture(id,rank);
    const previewTimes=[],tickTimes=[];
    const count={shapes:0,narrow:0,terrain:0};
    for(const [key,name] of [['actorShape','shapes'],['projectileContact','narrow'],['sweepTerrain','terrain']]){
      const original=e[key];
      e[key]=function(...args){count[name]++;return original.apply(this,args);};
    }
    e.predict(actor,skill,angle,power);
    let preview;
    for(let n=0;n<5;n++){
      const begin=performance.now();
      preview=e.predict(actor,skill,angle,power);
      previewTimes.push(performance.now()-begin);
    }
    for(const key of Object.keys(count))count[key]=0;
    const castStart=performance.now(),fired=e.fire(id,angle,power),castMs=performance.now()-castStart;
    const p=e.b.projectiles.find(q=>q.owner===actor.id);
    const contacts=[];
    e.onWorldContact=(q,h)=>{if(q.owner===actor.id)contacts.push({target:h.unit?.id,surface:h.worldSurface?.kind,xyz:h.xyz});};
    const hp=new Map(e.b.units.map(u=>[u.id,u.hp]));
    while(e.b.phase==='flight'&&tickTimes.length<Math.round(12/step)){
      const begin=performance.now();e.tick(step);tickTimes.push(performance.now()-begin);
    }
    const tick=stats(tickTimes);
    cases.push({id,rank,castMs,fired,ended:e.b.phase!=='flight',step,simSeconds:step*tick.count,
      tick,tickCpuPerSecond:tick.count?tick.sum/(step*tick.count):0,count,preview:stats(previewTimes),
      first:contacts[0],previewFirst:preview.firstContact,guidePoints:preview.points?.length,
      affected:preview.affected,highlighted:preview.highlighted,
      damage:e.b.units.filter(u=>u.hp<hp.get(u.id)).map(u=>[u.id,hp.get(u.id)-u.hp]),
      blades:p?.orbit?.blades.map(b=>({blocked:!!b.blocked,hits:b.hits}))});
  }
  const guides=[];
  const painter=scene.projectiles3d;
  try{
    for(const id of ['M15','M05']){
      const {e,actor,skill}=fixture(id,4);
      const prediction=e.predict(actor,skill,angle,power),rows=[];
      for(const baseOnly of [false,true]){
        painter.guideBaseOnly=baseOnly;
        for(const redraw of [true,false]){
          const guide=[],visual=[];
          for(let i=0;i<15;i++){
            if(redraw)painter.guidePrediction=null;
            const begin=performance.now();
            painter.update(e,prediction,'#e5cd9f',0);
            if(i>1){guide.push(painter.stats.guideBuildMs??0);visual.push(performance.now()-begin);}
          }
          rows.push({baseOnly,redraw,segments:painter.guideLines?.geometry.drawRange.count/2 || 0,guide:stats(guide),visual:stats(visual)});
        }
      }
      const submissions=[];
      for(const baseOnly of [false,true]){
        painter.guideBaseOnly=baseOnly;
        const captures=[];
        for(let i=0;i<5;i++){
          scene.render(e,0,id,power,true,0,false);
          const {frameWorkMs,guideMs,projectileVisualMs,calls,triangles}=scene.worldStats;
          if(i>0)captures.push({frameWorkMs,guideMs,projectileVisualMs,calls,triangles});
        }
        submissions.push({baseOnly,captures});
      }
      guides.push({id,kind:prediction.spatialShape?.kind,rows,submissions});
    }
  }finally{painter.guideBaseOnly=false;painter.guidePrediction=null;}
  return {step,cases,guides};
}
