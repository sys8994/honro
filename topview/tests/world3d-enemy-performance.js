() => {
  const live=HonroApp.engine,C=HONRO_CORE;
  const battle=structuredClone(live.b),world=live.combat3d;
  const hero=live.active,foe=live.unit('s8-4');
  if(battle.honroStage!==8||!foe||foe.honroType!=='mourner')throw Error('Open the production Chapter 8 arena first');
  const origin=live.actorWorld(foe);
  const traces=[];
  for(const [scenario,dx,dy] of [
    ['ridge approach',7,0],['distant ledge',0,-14],['blocked ground',-12,2],
    ['near east',2.5,0],['near south',0,2.5],['near west',-3,0],
  ]){
    const data=structuredClone(battle),enemy=data.units.find(u=>u.id===foe.id),target=data.units.find(u=>u.id===hero.id);
    const x=origin.x+dx,y=origin.y+dy,support=world.support(x,y,Infinity,s=>s.landable);
    if(!support)throw Error('Missing test support '+scenario);
    const pos=world.toLegacy({x,y,z:support.z},true);
    Object.assign(target,{x:pos.x,y:pos.y+target.h*.5});
    Object.assign(enemy,{moveLeft:160,acted:false,awake:true});
    Object.assign(data,{active:enemy.id,side:1,phase:'enemy',turnAge:.22,queue:[enemy.id]});
    const sim=new live.constructor(data),samples=[],casts=[],contacts=[],predictions=[];
    const predict=sim.predict;
    sim.predict=function(u,s,...args){
      const begin=performance.now();
      try{return predict.call(this,u,s,...args);}
      finally{predictions.push({id:s.id,ms:performance.now()-begin});}
    };
    const predictSteps=sim.aiPredictSteps;
    if(predictSteps)sim.aiPredictSteps=function*(u,s,...args){
      const work=predictSteps.call(this,u,s,...args);
      let cost=0,count=0;
      for(;;){
        const begin=performance.now(),slice=work.next();
        cost+=performance.now()-begin;
        if(slice.done){predictions.push({id:s.id,ms:cost,slices:count});return slice.value;}
        count++;yield;
      }
    };
    const fire=sim.fire;
    sim.fire=function(id,...args){
      const actor=sim.active?.id,ok=fire.call(this,id,...args);
      if(ok&&actor===enemy.id)casts.push({id,projectiles:sim.b.projectiles.filter(q=>q.owner===actor).map(q=>q.xyz)});
      return ok;
    };
    sim.onWorldContact=(q,h)=>{
      if(q.owner===foe.id)contacts.push({mode:q.mode,at:h.xyz,kind:h.worldSurface?.kind,unit:h.unit?.id});
    };
    const begin=performance.now();
    while(samples.length<1660&&sim.b.active===enemy.id&&performance.now()-begin<16500){
      sim.planningBudget(4);
      const tick=performance.now();
      sim.tick(C.STEP);
      samples.push({ms:performance.now()-tick,phase:sim.b.phase,count:predictions.length});
    }
    const elapsed=performance.now()-begin,sorted=samples.map(s=>s.ms).sort((a,b)=>a-b);
    traces.push({scenario,casts,contacts,predictions,samples,elapsed,targetHP:target.hp,
      summary:{ticks:samples.length,maxMs:sorted.at(-1),p95Ms:sorted[Math.floor(sorted.length*.95)],
        probes:predictions.length,finished:sim.b.active!==enemy.id}});
  }
  return {enemy:foe.id,origin,actors:battle.units.length,triangles:world.collision.stats.triangles,traces};
}
