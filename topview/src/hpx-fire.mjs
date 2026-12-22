// Round-owned heat. No render clock, combat RNG consumption or extra bodies.
import {vegetationRandom} from './cte/vegetation.mjs';
const fuels=new Set(['tree','stockade','brush','house','logs','plank']);
const combustible=row=>Number.isFinite(row.limit)&&fuels.has(row.family);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const wet=(movement,p)=>movement.waterDepth(p)>.015;
const terrain=f=>f.kind==='ground'||f.kind==='terrainBody'||f.kind==='valley';
const maxBurning=12,maxEmbers=8;

export function sceneryFire(world,lookup,nearby,broken,deliver){
  const {movement,collision}=world;
  function surface(row,from){
    const {x,y,z,radius,height,id}=row;
    const aim={x,y,z:clamp(from.z,z+.16,z+height*.8)};
    const a=Math.atan2(from.y-y,from.x-x);
    const offset=radius+1.6;
    // Look up the actual outward face, even when the blast starts inside it.
    const edge={x:x+offset*Math.cos(a),y:y+offset*Math.sin(a),z:aim.z};
    const hit=collision.sweep(edge,aim,0,f=>f.kind==='prop'&&f.id===id);
    return hit?.point??{x:x+radius*Math.cos(a),y:y+radius*Math.sin(a),z:aim.z};
  }
  function nearest(b,from,radius,source){
    const candidates=[];
    for(const row of nearby({...from,radius:radius+2})){
      if(!combustible(row)||broken.has(row.id)||b.fires?.some(f=>f.id===row.id)||wet(movement,row))continue;
      const point=surface(row,from),d=gap(point,from);
      if(d>radius)continue;
      const start={...from,z:from.z+.055};
      const wall=collision.sweep(start,point,0,f=>f.id!==row.id&&(!source||f.id!==source));
      if(wall&&(wall.kind==='water'||wall.t>.01&&wall.t<.996))continue;
      if(source){
        let water=false;
        for(let i=1;i<5;i++){
          const t=i/5,x=from.x+(point.x-from.x)*t,y=from.y+(point.y-from.y)*t;
          const bed=collision.support(x,y,start.z+(point.z-start.z)*t+.25,terrain);
          if(!bed||wet(movement,bed)){water=true;break;}
        }
        if(water)continue;
      }
      candidates.push({row,point,d});
    }
    return candidates.sort((a,b)=>a.d-b.d||a.row.id.localeCompare(b.row.id));
  }
  function kindle(b,{row,point,d},radius,generation){
    const id=row.id,seed=vegetationRandom(b.seed??b.rng,id);
    const level=!generation&&d<radius*(.56+seed*.16)?2:1;
    (b.fires??=[]).push({id,...point,level,seed,generation,round:b.round});
  }
  function ignite(engine,xyz,radius,ground){
    const b=engine.b;
    if(engine.previewing||wet(movement,xyz))return;
    // Resolve after transfer. A shattered pole cannot hold a new flame.
    if((b.fires?.length??0)<maxBurning){
      const reach=radius+.42;
      for(const result of nearest(b,xyz,reach).slice(0,3)){
        kindle(b,result,reach,0);
        if(b.fires.length>=maxBurning)break;
      }
    }
    if(!ground)return;
    const floor=collision.support(xyz.x,xyz.y,xyz.z+.1);
    if(!floor||!floor.landable||!terrain(floor)||wet(movement,floor)||
      Math.abs(floor.z-xyz.z)>.34||/rock|stone|water|ice/.test(floor.material??''))return;
    const patches=b.embers??=[];
    if(patches.length>=maxEmbers||patches.some(p=>gap(p,floor)<.62))return;
    const {x,y,z}=floor;
    patches.push({x,y,z,surface:floor.surfaceId??floor.id,until:b.round+2});
  }
  function scorch(b,id){
    const ids=b.sceneryScorches??[];
    if(!ids.includes(id))b.sceneryScorches=[...ids,id];
  }
  function advance(engine){
    const b=engine.b;
    if(engine.previewing||!b.fires?.length&&!b.embers?.length)return;
    const weather=globalThis.HonroTimeOfDay?.weather(b);
    const rain=weather?.id==='rain'&&weather.strength>0;
    if(b.embers){
      b.embers=b.embers.filter(p=>!rain&&p.until>b.round);
      if(!b.embers.length)delete b.embers;
    }
    if(b.emberHits?.round!==b.round)delete b.emberHits;
    for(const fire of [...(b.fires??[])]){
      if(fire.round>=b.round)continue;
      fire.round=b.round;
      const row=lookup(fire.id);
      if(!row||!combustible(row)||broken.has(row.id)){fire.level=0;continue;}
      if(rain){
        // A turn saved before separate stains can still hold a scorched flame.
        if(fire.scorched)scorch(b,fire.id);
        // Only overhead solids such as eaves, decks and rock ceilings shelter a flame.
        const cover=collision.sweep({...fire,z:fire.z+.06},{...fire,z:fire.z+14},0,
          f=>f.id!==fire.id&&(f.kind!=='prop'||['house','outcrop','stone'].includes(lookup(f.id)?.family)));
        if(!cover)fire.level--;
        continue;
      }
      if(fire.level<3){fire.level++;continue;}
      if(!fire.scorched){
        fire.scorched=true;
        scorch(b,fire.id);
        if(fire.generation<2&&b.fires.length<maxBurning){
          const next=nearest(b,fire,1.72,fire.id)[0];
          if(next)kindle(b,next,1.72,fire.generation+1);
        }
      }else{
        const yaw=Math.atan2(row.y-fire.y,row.x-fire.x)+(fire.seed-.5)*.56;
        deliver(engine,[{row,j:row.limit,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),point:fire}]);
      }
    }
    if(b.fires)b.fires=b.fires.filter(f=>f.level>0);
    if(!b.fires?.length)delete b.fires;
  }
  function step(engine){
    const b=engine.b;
    if(engine.previewing||!b.embers?.length)return;
    for(const u of b.units){
      const body=u.hpx,floor=body?.ground;
      if(!floor||u.dead||u.airborne||u.eaterCapturedBy||body.removed||!terrain(floor))continue;
      if(b.emberHits?.round===b.round&&b.emberHits.ids.includes(u.id))continue;
      const at=body.position;
      if(!b.embers.some(p=>p.until>b.round&&p.surface===(floor.surfaceId??floor.id)&&
          Math.abs(p.z-at.z)<.28&&Math.hypot(p.x-at.x,p.y-at.y)<.58)||wet(movement,at))continue;
      if(b.emberHits?.round!==b.round)b.emberHits={round:b.round,ids:[]};
      b.emberHits.ids.push(u.id);
      engine.hurt(u,4,'environment',false,undefined,undefined,'environment');
    }
  }
  // Visual flecks follow the same ground after a reload. No per-frame rays.
  const slopes=new WeakMap();
  function slope(p){
    if(!slopes.has(p)){
      const n=collision.support(p.x,p.y,p.z+.08,terrain)?.normal;
      slopes.set(p,n?.z>.35?[-n.x/n.z,-n.y/n.z]:[0,0]);
    }
    return slopes.get(p);
  }
  function lantern(engine,from,at){
    const b=engine.b;
    if(engine.previewing||b.lanternEmber||(b.fires?.length??0)>=maxBurning||wet(movement,at))return false;
    const reach=1.45;
    for(const hit of nearest(b,at,reach)){
      if(hit.row.family!=='logs'&&hit.row.family!=='stockade')continue;
      if(collision.sweep(from,hit.point,0,f=>f.id!==hit.row.id))continue;
      kindle(b,hit,reach,0);b.lanternEmber=hit.row.id;
      return true;
    }
    return false;
  }
  return {ignite,lantern,advance,step,slope};
}
