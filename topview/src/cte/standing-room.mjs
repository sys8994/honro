// Bodies that close on the same person take their own footing round them.
// The way there is the engine's; only where it ends is looked at again.
const TURNS=[.5,-.5,1,-1,1.5,-1.5,2.1,-2.1],TRIES=7;
const span=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const between=(a,b,back)=>{
  const length=span(a,b),t=length?1-back/length:1;
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
};
// A long way ends where the breath of this turn does, not at its goal:
// the leg it ends on, and how much of that leg is left undone.
function halt(points,breath){
  for(let leg=1;leg<points.length;leg++){
    const length=span(points[leg-1],points[leg]);
    if(length>breath)return {leg,rest:length-breath};
    breath-=length;
  }
  return {leg:points.length-1,rest:0};
}

const floorOf=(e,p)=>e.combat3d.toWorld(p.x,p.y,0,p.surfaceId,Number.isFinite(p.z)?p.z+.003:Infinity);
// A pack moves as one: whoever is on their way already owns the place they go to.
function place(e,v){
  const at=e.actorWorld(v),way=v.tvPath?.length&&[at,...v.tvPath.map(p=>floorOf(e,p))];
  if(!way||!Number.isFinite(way.at(-1)?.x))return at;
  const {leg,rest}=halt(way,v.moveLeft/e.combat3d.scale);
  return between(way[leg-1],way[leg],rest);
}
const standing=(e,v)=>!v.dead&&v.hp>0&&!v.eaterCapturedBy&&!e.worldBodies?.get(v)?.target;
const apart=(e,u,v,p)=>{
  const q=place(e,v);
  return Math.abs(q.z-p.z)>1.2||span(p,q)>=Math.max(.8,1.6*(u.r+v.r)/e.combat3d.scale);
};
// The bite may reach before the chosen place does: not from on top of another.
export const crowded=(e,u,target)=>{
  const p=e.actorWorld(u);
  return e.b.units.some(v=>v!==u&&v!==target&&standing(e,v)&&!apart(e,u,v,p));
};

export function *standClear(e,cell,u,target,path,{blocked}={}){
  const scale=e.combat3d?.scale;
  if(!path?.length||!scale||!e.actorWorld)return path;
  const floor=p=>floorOf(e,p);
  // `target` is someone, or a post on the ground to be held.
  const from=e.actorWorld(u),points=[from,...path.map(floor)],at=points.at(-1),
    to=Number.isFinite(target.r)?e.actorWorld(target):floor(target),others=e.b.units.filter(v=>v!==u&&v!==target&&standing(e,v));
  // Asked anew each time: the search takes many frames, and the rest of the pack chooses meanwhile.
  const free=p=>others.every(v=>apart(e,u,v,p));
  if(!Number.isFinite(at?.x))return path;
  const {leg,rest}=halt(points,u.moveLeft/scale);
  if(free(between(points[leg-1],points[leg],rest)))return path;
  const ring=span(to,at),bearing=Math.atan2(at.y-to.y,at.x-to.x);
  if(!rest&&leg===points.length-1&&ring>.2){
    // Beside them first; then in a second and a third row behind those who bite.
    const places=[0,1.1,2.2].flatMap(row=>TURNS.concat(row?0:[]).map(turn=>
      ({x:to.x+Math.cos(bearing+turn)*(ring+row),y:to.y+Math.sin(bearing+turn)*(ring+row),z:at.z})))
      .filter(p=>free(p)&&span(p,from)*scale<=u.moveLeft);
    for(const spot of places.slice(0,TRIES)){
      const way=yield* e.walkRouteSteps(u,e.combat3d.toLegacy(spot,true),u.moveLeft+2*cell,8,blocked);
      const last=way.at(-1),stop=last&&floor(last),receipt=e.walkRouteReceipts?.get(u);
      if(!stop||receipt?.partial||(receipt?.cost??0)>u.moveLeft||!free(stop))continue;
      return way;
    }
  }
  // No room at all: wait a step behind whoever came first, or stay.
  for(let i=leg;i>0;i--){
    const length=span(points[i-1],points[i]);
    for(let back=(i===leg?rest:0)+.3;back<length;back+=.3){
      const p=between(points[i-1],points[i],back);
      if(!free(p))continue;
      const way=yield* e.walkRouteSteps(u,e.combat3d.toLegacy(p,true),u.moveLeft+2*cell,8,blocked);
      if(!way.length||free(p))return way;
    }
  }
  return free(from)?[]:path;
}
