// Bodies that close on the same person take their own footing round them.
// The way there is the engine's; only where it ends is looked at again.
const TURNS=[.5,-.5,1,-1,1.5,-1.5,2.1,-2.1];

export function *standClear(e,cell,u,target,path,{blocked}={}){
  const end=path?.at(-1),scale=e.combat3d?.scale;
  if(!end||!scale||!e.actorWorld)return path;
  const floor=p=>e.combat3d.toWorld(p.x,p.y,0,p.surfaceId,Number.isFinite(p.z)?p.z+.003:Infinity);
  const at=floor(end),to=e.actorWorld(target),around=e.b.units.filter(v=>v!==u&&v!==target&&!v.dead&&v.hp>0&&
    !v.eaterCapturedBy&&!e.worldBodies?.get(v)?.target).map(v=>({...e.actorWorld(v),need:Math.max(.8,1.6*(u.r+v.r)/scale)}));
  const free=(x,y,z)=>around.every(p=>Math.abs(p.z-z)>1.2||Math.hypot(p.x-x,p.y-y)>=p.need);
  if(!Number.isFinite(at?.x)||free(at.x,at.y,at.z))return path;
  const ring=Math.hypot(at.x-to.x,at.y-to.y),bearing=Math.atan2(at.y-to.y,at.x-to.x);
  if(ring>.2)for(const turn of TURNS){
    const x=to.x+Math.cos(bearing+turn)*ring,y=to.y+Math.sin(bearing+turn)*ring;
    if(!free(x,y,at.z))continue;
    const way=yield* e.walkRouteSteps(u,e.combat3d.toLegacy({x,y,z:at.z},true),u.moveLeft+2*cell,8,blocked);
    const last=way.at(-1),stop=last&&floor(last),receipt=e.walkRouteReceipts?.get(u);
    if(!stop||receipt?.partial||(receipt?.cost??0)>u.moveLeft||!free(stop.x,stop.y,stop.z))continue;
    return way;
  }
  // No room beside them: wait a step behind whoever came first.
  const from=e.actorWorld(u),points=[from,...path.map(floor)];
  for(let i=points.length-1;i>0;i--){
    const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y);
    for(let back=.3;back<length;back+=.3){
      const t=1-back/length,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
      if(!free(x,y,a.z+(b.z-a.z)*t))continue;
      const short=yield* e.walkRouteSteps(u,e.combat3d.toLegacy({x,y,z:a.z+(b.z-a.z)*t},true),u.moveLeft+2*cell,8,blocked);
      return short.length?short:path;
    }
  }
  return path;
}
