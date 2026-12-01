withQueue => {
  const live=HonroApp.engine,C=HONRO_CORE;
  const step=live.simulationStep??C.STEP;
  const battle=structuredClone(live.b),world=live.combat3d;
  const hero=live.active,foe=live.unit('s8-4');
  if(battle.honroStage!==8||!foe||foe.honroType!=='mourner')throw Error('Open the production Chapter 8 arena first');
  const origin=live.actorWorld(foe);
  function observe(data,actorId){
    const sim=new live.constructor(data),casts=[],contacts=[],predictions=[];
    const solver={calls:0,evaluations:0};
    const routing=[];
    sim.onWorldSolve=evaluations=>{solver.calls++;solver.evaluations+=evaluations;};
    let predictionStarts=0,queueProbes=0;
    const predict=sim.predict;
    sim.predict=function(u,s,...args){
      predictionStarts++;
      if(sim.b.phase==='transition')queueProbes++;
      const begin=performance.now();
      try{return predict.call(this,u,s,...args);}
      finally{predictions.push({id:s.id,ms:performance.now()-begin});}
    };
    const predictSteps=sim.aiPredictSteps;
    if(predictSteps)sim.aiPredictSteps=function*(u,s,...args){
      predictionStarts++;
      if(sim.b.phase==='transition')queueProbes++;
      const work=predictSteps.call(this,u,s,...args);
      let cost=0,count=0;
      for(;;){
        const begin=performance.now(),slice=work.next();
        cost+=performance.now()-begin;
        if(slice.done){predictions.push({id:s.id,ms:cost,slices:count,angle:args[0],power:args[1],target:args[2]?.id,losses:slice.value?.losses,contact:slice.value?.unit,first:slice.value?.firstContact});return slice.value;}
        count++;yield;
      }
    };
    if(sim.beginWorldEnemyMove){
      const planMove=sim.beginWorldEnemyMove;
      sim.beginWorldEnemyMove=function(...args){
        const start=performance.now(),accepted=planMove.apply(this,args);
        routing.push({ms:performance.now()-start,reposition:args[3],accepted});
        return accepted;
      };
    }
    const fire=sim.fire;
    sim.fire=function(id,...args){
      const actor=sim.active?.id,ok=fire.call(this,id,...args);
      if(ok&&(!actorId||actor===actorId))casts.push({id,actor,projectiles:sim.b.projectiles.filter(q=>q.owner===actor).map(q=>q.xyz)});
      return ok;
    };
    sim.onWorldContact=(q,h)=>{
      if(!actorId||q.owner===actorId)contacts.push({owner:q.owner,mode:q.mode,at:h.xyz,kind:h.worldSurface?.kind,unit:h.unit?.id});
    };
    return {sim,casts,contacts,predictions,solver,routing,probeCount:()=>predictionStarts,queueProbeCount:()=>queueProbes};
  }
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
    const {sim,casts,contacts,predictions,solver,routing,probeCount}=observe(data,foe.id);
    const samples=[];
    let movementProbes=0;
    const begin=performance.now();
    while(samples.length<1660&&sim.b.active===enemy.id&&performance.now()-begin<16500){
      sim.planningBudget(4);
      const tick=performance.now(),before=probeCount(),x0=enemy.x,y0=enemy.y;
      sim.tick(step);
      if(sim.worldAttackPlan?.phase==='move'&&(enemy.x!==x0||enemy.y!==y0))movementProbes+=probeCount()-before;
      samples.push({ms:performance.now()-tick,phase:sim.b.phase,count:predictions.length});
    }
    const elapsed=performance.now()-begin,sorted=samples.map(s=>s.ms).sort((a,b)=>a-b);
    traces.push({scenario,casts,contacts,predictions,routing,samples,elapsed,targetHP:target.hp,
      summary:{ticks:samples.length,maxMs:sorted.at(-1),p95Ms:sorted[Math.floor(sorted.length*.95)],
        cpuMs:sorted.reduce((sum,ms)=>sum+ms,0),predictionMs:predictions.reduce((sum,p)=>sum+p.ms,0),
        probes:probeCount(),movementProbes,completedProbes:predictions.length,solver,planRestarts:sim.planRestarts,finished:sim.b.active!==enemy.id}});
  }
  let queue;
  if(withQueue){
    const data=structuredClone(battle),target=data.units.find(u=>u.id===hero.id);
    const point={x:origin.x,y:origin.y+2.5},floor=world.support(point.x,point.y,Infinity,s=>s.landable);
    const pos=world.toLegacy({...point,z:floor.z},true);
    Object.assign(target,{x:pos.x,y:pos.y+target.h*.5});
    Object.assign(data,{active:hero.id,side:0,phase:'transition',turnAge:.18,queue:[]});
    const {sim,casts,contacts,predictions,solver,probeCount,queueProbeCount}=observe(data);
    const ranking=[],actions=[];
    let worst,selected;
    const completed=[];
    const state=id=>{const u=sim.unit(id);return u&&{id,side:u.side,hp:u.hp,dead:u.dead,acted:u.acted,retreat:u.retreat,awake:u.awake,intent:u.intent};};
    const started=performance.now();
    for(let i=0;i<3200&&sim.b.round===battle.round&&performance.now()-started<35000;i++){
      const phase=sim.b.phase;
      if(i>0&&phase==='aim')break;
      sim.planningBudget(4);
      const actor=sim.b.active,probes=probeCount(),begin=performance.now();
      sim.tick(step);
      const ms=performance.now()-begin;
      if(phase==='transition'&&!selected&&sim.b.side===1)selected=[...sim.b.queue];
      if(phase!=='transition'&&actor!==sim.b.active&&sim.unit(actor))
        completed.push({actor,units:selected?.map(state)});
      if(!worst||ms>worst.ms)worst={ms,phase,actor,probeStarts:probeCount()-probes};
      (phase==='transition'&&!actions.length?ranking:actions).push(ms);
    }
    const summarize=times=>{
      times.sort((a,b)=>a-b);
      return {ticks:times.length,cpuMs:times.reduce((sum,time)=>sum+time,0),maxMs:times.at(-1),
        p95Ms:times[Math.floor(times.length*.95)]};
    };
    queue={ranking:summarize(ranking),actions:summarize(actions),worst,selected,completed,targetHP:target.hp,queueProbes:queueProbeCount(),
      probes:probeCount(),solver,planRestarts:sim.planRestarts,finished:sim.b.side===0&&sim.b.phase==='aim',
      casts:casts.map(x=>({actor:x.actor,id:x.id})),contacts,
      predictionMs:predictions.reduce((sum,p)=>sum+p.ms,0)};
  }
  return {step,enemy:foe.id,origin,actors:battle.units.length,triangles:world.collision.stats.triangles,traces,queue};
}
