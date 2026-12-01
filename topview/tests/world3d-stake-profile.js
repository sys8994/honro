() => {
  const {engine:e,scene}=HonroApp,C=HONRO_CORE,world=e.combat3d;
  const nativeTick=Object.getPrototypeOf(e).tick.bind(e);
  const place=(u,x,y,height=null)=>{
    const floor=world.support(x,y,height??Infinity,s=>s.landable);
    if(!floor?.landable)throw Error('Missing fixture support '+x+','+y);
    const p=world.toLegacy({x,y,z:floor.z},floor);
    Object.assign(u,{x:p.x,y:p.y+u.h*.5,vx:0,vy:0,airborne:false,awake:true});
  };
  const hooks=(points)=>{
    const calls={}, undo=[];
    for(const [obj,id,label] of points){
      if(typeof obj[id]!=='function')continue;
      const original=obj[id];
      obj[id]=function(...args){calls[label]=(calls[label]??0)+1;return original.apply(this,args);};
      undo.push(()=>obj[id]=original);
    }
    return {calls,reset(){for(const k of Object.keys(calls))calls[k]=0;},undo(){undo.reverse().forEach(fn=>fn());}};
  };
  window.q2StakeBench=async (population,state)=>{
    vfxStage('M99',{cast:[8,28.5,0,.48,1],targets:[],rank:8,passives:{MP01:8},population,watch:true,zoom:1.38});
    for(let i=0;i<400&&!e.b.stakes.length;i++)vfxTrial.step(1);
    const b=e.b, stake=b.stakes[0], target=e.b.units[1], all=b.units.slice(1);
    if(!stake?.xyz)throw Error('Real M99 cast did not install');
    let stakeAt=stake.xyz;
    vfxTrial.aimAt(stakeAt,1.31);
    const clone=structuredClone(b);
    b.projectiles=[];b.phase='aim';b.resolveAge=0;
    e.checkEnd=()=>false;
    if(state==='none')b.stakes=[];
    if(state==='multi')for(const [i,dx] of [4.5,-4.5,6.9].entries()){
      const x=stakeAt.x+dx,y=stakeAt.y;
      const floor=world.support(x,y,Infinity,s=>s.landable);
      if(!floor?.landable)continue;
      const xyz={x,y,z:floor.z};
      const p=world.toLegacy(xyz,floor);
      b.stakes.push({...structuredClone(stake),id:stake.id+1+i,xyz,x:p.x,y:p.y,normal:floor.normal});
    }
    if(['active','edge','multi'].includes(state)){
      place(target,stakeAt.x+.18,stakeAt.y);
      nativeTick(C.STEP);
      if(!stake.active)throw Error('M99 did not activate at the near target');
      if(state==='multi'){
        for(let i=1;i<b.stakes.length;i++)place(all[i],b.stakes[i].xyz.x+.15,b.stakes[i].xyz.y);
        nativeTick(C.STEP);
      }
    }
    const counters=hooks([[e,'spatialStakeDistance','distance'],[e,'spatialStakeAbove','above'],[e,'spatialContainment','presence'],
         [world.collision,'sweep','sweep'],[world,'support','renderSupport'],[e,'aimWorld','aimWorld']]);
    let peak=0,stamp=null;
    const frames=[];
    for(let i=0;i<160;i++){
      if(state==='edge'&&i===47)place(target,stakeAt.x+2.16,stakeAt.y);
      if(state==='edge'&&i===100)b.round=stake.expires;
      const t=await new Promise(requestAnimationFrame);
      counters.reset();
      const before=performance.now();
      nativeTick(C.STEP);nativeTick(C.STEP);
      const physics=performance.now()-before,tickCalls={...counters.calls};
      counters.reset();
      const frame=vfxTrial.draw(1/60);
      if(stamp!==null)frames.push({interval:t-stamp,physics,render:frame.cpu,fx:frame.projectiles,draws:frame.calls,triangles:frame.tris,tickCalls,renderCalls:{...counters.calls},count:b.stakes.length,active:b.stakes.filter(z=>z.active).length});
      stamp=t;
      peak=Math.max(peak,target.maxHp-target.hp);
    }
    counters.undo();
    return {frames,placed:clone.stakes[0],stakes:b.stakes.length,active:stake.active,peak,hp:target.hp,targetAt:e.actorWorld(target),crossed:stake.crossed,initial:clone.units[1].hp,focus:e.active?.focus,
      device:scene.worldStats.device,viewport:[scene.worldStats.width,scene.worldStats.height],population:b.units.length};
  };
}
