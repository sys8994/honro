() => {
  const app=HonroApp,e=app.engine,C=HONRO_CORE,w=e.combat3d,step=e.simulationStep;
  const stock=structuredClone(e.b),rows={};
  const check=(ok,id,row)=>{if(!ok)throw new Error(id+' '+JSON.stringify(row));};
  const cast=(id,[x,y,angle,power],targets=[],samples=360)=>{
    vfxStage(id,{cast:[x,y,angle,power,1],targets,population:targets.length+1,watch:true});
    vfxTrial.step(samples);
    const draw=vfxTrial.draw(1/60);
    const receipt=vfxTrial.receipt();
    return {skill:id,step,paid:receipt.paid,contacts:vfxTrial.contactDetails,
      stakes:receipt.stakes,hp:receipt.hp,shapes:receipt.shapeEvents,affected:vfxTrial.prediction.affected,
      foot:e.actorWorld(e.active),units:e.b.units.filter(u=>u.summoned).map(u=>({id:u.id,kind:u.summonKind,xyz:e.actorWorld(u)})),
      active:receipt.active,draw:{calls:draw.calls,tris:draw.tris,actors:draw.actors}};
  };
  rows.reflection=cast('M11',[28.8,14,90,.92],[[28.8,16.8,'hound']]);
  check(rows.reflection.contacts.some(row=>row.surface==='cliff')&&rows.reflection.shapes.some(shape=>shape.reflections>0),'M11',rows.reflection);

  rows.stake=cast('M09',[17.6,28,180,.38],[[26,31,'hound']],440);
  check(rows.stake.stakes.some(stake=>stake.skill==='M09'&&stake.xyz),'M09',rows.stake);

  rows.sword=cast('S05',[7.5,26,0,.82],[[8.42,26,'hound']]);
  check(rows.sword.hp[0]<500&&rows.sword.affected.includes('vfx-receipt-0'),'S05',rows.sword);

  rows.rush=cast('S04',[9,27,0,.3],[[17,27,'hound']]);
  check(rows.rush.foot.x>9.2&&w.support(rows.rush.foot.x,rows.rush.foot.y,rows.rush.foot.z+.05)?.landable,'S04',rows.rush);

  rows.airRejected=cast('O12',[12,27,0,.6],[[24,26,'hound']],480);
  check(!rows.airRejected.units.length,'O12 inside solid',rows.airRejected);
  rows.air=cast('O12',[10,32,180,.6],[[24,26,'hound']],480);
  check(rows.air.units.some(u=>u.kind==='lantern'&&u.xyz.z>(w.support(u.xyz.x,u.xyz.y)?.z??0)+.8),'O12',rows.air);

  vfxStage('A11',{cast:[8,25.5,0,.43,1],targets:[[17,25.7,'hound']],population:2,watch:true});
  vfxTrial.step(20);
  const saved=JSON.parse(JSON.stringify(e.b)),live=e.b.projectiles.find(p=>p.xyz);
  check(live&&saved.tvElevationRevision.startsWith('cte1-'),'save live',saved.projectiles);
  const resumed=new e.constructor(saved);
  let next=resumed.b.projectiles.find(p=>p.id===live.id);
  check(JSON.stringify(live.xyz)===JSON.stringify(next.xyz),'save origin',{live:live.xyz,next:next.xyz});
  let first;
  resumed.onWorldContact=(p,h)=>{if(p.id===live.id&&!first)first=h.xyz;};
  for(let i=0;i<140&&next;i++){
    resumed.stepProjectile(next,step);
    next=resumed.b.projectiles.find(p=>p.id===live.id);
  }
  vfxTrial.step(560);
  const original=vfxTrial.contactDetails.find(c=>c.id===live.id)?.at;
  check(original&&first&&Math.hypot(first.x-original.x,first.y-original.y,first.z-original.z)<1e-8,'resume contact',{first,original});
  rows.resume={revision:saved.tvElevationRevision,inFlight:live.id,first,original,step};

  // Use the native enemy projectile implementation on an isolated CTE lane.
  const b=structuredClone(stock);
  const hero=b.units.find(u=>u.side===0),enemy=b.units.find(u=>u.honroTrainingStation==='precision');
  const seat=(u,x,y)=>{
    const p=w.movement.surfaceAt(x,y),at=w.toLegacy(p,p);
    Object.assign(u,{x:at.x,y:at.y+u.h*.5,tvCteSupport:at,cooldowns:{},acted:false,awake:true,focus:300,honroActive:true});
    delete u.tvPath;
  };
  seat(hero,9.1,25.5);
  seat(enemy,17.6,25.5);
  Object.assign(b,{units:[hero,enemy],active:enemy.id,phase:'aim',side:1,wind:0,projectiles:[],zones:[],stakes:[],volley:undefined});
  const ai=new e.constructor(b);
  let solves=0;ai.onWorldSolve=n=>solves+=n;
  const attempted=[];
  for(const skill of enemy.loadout.map(id=>C.SKILLS[id]).filter(Boolean)){
    const sequence=ai.worldShotSteps(enemy,skill,hero);
    let result=sequence.next();
    while(!result.done)result=sequence.next();
    const shot=result.value;
    attempted.push({skill:skill.id,shot,solves});
    if(!shot?.reachable||!ai.fire(skill.id,shot.angle,shot.power,true))continue;
    let hit;
    ai.onWorldContact=(p,h)=>{if(h.unit?.id===hero.id)hit=h.xyz;};
    const before=hero.hp;
    for(let i=0;i<120&&b.projectiles.length;i++)
      for(const p of [...b.projectiles])if(b.projectiles.includes(p))ai.stepProjectile(p,step);
    rows.ai={skill:skill.id,solves,predicted:shot.hit.xyz,hit,hp:[before,hero.hp]};
    break;
  }
  check(rows.ai?.solves>0&&rows.ai.hit&&rows.ai.hp[1]<rows.ai.hp[0],'AI',rows.ai??attempted);
  check(Math.hypot(...['x','y','z'].map(k=>rows.ai.hit[k]-rows.ai.predicted[k]))<1e-7,'AI first contact',rows.ai);
  return rows;
}
