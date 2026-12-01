allSkills => {
  const live=HonroApp.engine,C=HONRO_CORE,world=live.combat3d;
  const step=live.simulationStep??C.STEP;
  const base=structuredClone(live.b);
  const source=live.actorWorld(live.unit('s8-4')),x=source.x,y=source.y+2.5;
  const floor=world.support(x,y,Infinity,s=>s.landable);
  if(!floor)throw Error('Missing the Chapter 8 combat fixture support');
  const position=world.toLegacy({x,y,z:floor.z},true),angle=90;
  const skills=allSkills?Object.values(C.SKILLS).filter(s=>/^[AMSO]\d\d$/.test(s.id)&&!s.enemyOnly&&!s.passive):[C.SKILLS.S15];
  const results=[];
  for(const skill of skills.sort((a,b)=>a.id.localeCompare(b.id))){
    const b=structuredClone(base),actor=b.units.find(u=>u.id==='p-archer');
    Object.assign(actor,{x:position.x,y:position.y+actor.h*.5,cls:skill.cls,
      focus:90000,maxFocus:90000,acted:false,loadout:[skill.id],ranks:{[skill.id]:4},cooldowns:{}});
    Object.assign(b,{active:actor.id,side:0,phase:'aim',turnAge:0,volley:undefined,projectiles:[]});
    const sim=new live.constructor(b),forecasts=[],ticks=[];
    if(allSkills)for(const power of [.34,.62,.86]){
      const start=performance.now();
      sim.predict(actor,skill,angle,power);
      forecasts.push(performance.now()-start);
    }
    const start=performance.now(),accepted=sim.fire(skill.id,angle,.62,true),castMs=performance.now()-start;
    let peakProjectiles=0;
    while(b.phase==='flight'&&ticks.length<1650){
      sim.planningBudget(4);
      peakProjectiles=Math.max(peakProjectiles,b.projectiles.length);
      const begin=performance.now();
      sim.tick(step);
      ticks.push(performance.now()-begin);
    }
    ticks.sort((a,b)=>a-b);
    results.push({id:skill.id,cls:skill.cls,accepted,forecast:forecasts,castMs,ticks:ticks.length,
      peakProjectiles,phase:b.phase,airborne:actor.airborne,flightTickMaxMs:ticks.at(-1)??0,
      flightTickP95Ms:ticks[Math.floor(ticks.length*.95)]??0});
  }
  return {results};
}
