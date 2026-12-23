import {makeShore} from './shore.mjs';
import {sweepBox,sweepDisc,slide} from './space.mjs';

export const center = u => ({x:u.x,y:u.y-u.h*.5});
export function terrainSpace(map,world) {
  const cell=map.cell, width=cell*map.width, height=cell*map.height;
  const movement=world?.movement,layered=!!world?.cte?.terrainBodyIds?.length;
  const [ox,oy]=world?.cte?.grid.origin??[0,0],scale=world?.scale;
  const xyz=p=>({x:p.x/scale+ox,y:p.y/scale+oy});
  const surface=p=>{
    const {x,y}=xyz(p);
    const floor=movement.surfaceAt(x,y,Number.isFinite(p.z)?p.z+.003:Infinity,p.surfaceId);
    return layered&&Number.isFinite(p.z)&&floor&&Math.abs(floor.z-p.z)>.025?undefined:floor;
  };
  const legacy=p=>world.toLegacy(p,p);
  function walk(start,goal,r,budget=Infinity,occupied,ignoreSlope=false,clearance){
    const a=surface(start);
    if(!a)return {point:start,distance:0,cost:0,complete:false};
    const b={...xyz(goal),surfaceId:goal.surfaceId,...(layered&&Number.isFinite(goal.z)?{z:goal.z}:null)};
    const out=movement.walk(a,b,r/scale,{...clearance,budget:budget/scale,occupied,ignoreSlope});
    return {...out,point:legacy(out.point),distance:out.distance*scale,cost:out.cost*scale};
  }
  function* planSteps(start,goal,r,searchRadius=Infinity,occupied,clearance){
    const a=surface(start),b=surface(goal);
    if(!a||!b)return {points:[],cost:Infinity};
    const options={...clearance,searchRadius:searchRadius/scale,occupied};
    const route=movement.routeSteps?yield* movement.routeSteps(a,b,r/scale,options):movement.route(a,b,r/scale,options);
    if(clearance?.smoothRoute&&!options.edgeCost&&route.points.length>2){
      const points=[];let from=a,index=0,cost=0;
      while(index<route.points.length){
        let end=index,segment;
        // Bounded string pulling through the real footprint/headroom/slope
        // walk query. Never cut an obstacle corner or a support transition.
        for(let i=Math.min(route.points.length-1,index+12);i>index;i--){
          const test=yield* movement.walkSteps(from,route.points[i],r/scale,options);yield;
          if(test.complete){end=i;segment=test;break;}
        }
        cost+=(segment??(yield* movement.walkSteps(from,route.points[end],r/scale,options))).cost;
        from=route.points[end];points.push(from);index=end+1;
      }
      route.points=points;
      route.cost=cost;
    }
    return {points:route.points.map(legacy),cost:route.cost*scale,
      ...(route.limited&&{limited:true}),...(route.partial&&{partial:true}),...(route.unreachable&&{unreachable:true})};
  }
  function plan(...args){
    const steps=planSteps(...args);
    let next=steps.next();
    while(!next.done)next=steps.next();
    return next.value;
  }
  const records=new Map();
  function solid(id, mat='rock'){
    if (!records.has(id)) records.set(id,{id,mat,hp:99999,maxHp:99999,route:false,broken:false});
    return records.get(id);
  }
  const shore=makeShore(map.blockedWater,map);
  const shotMask=map.blockedShots?.length?makeShore(map.blockedShots,map):null;
  const foundations=map.objects.flatMap(obj=>(obj.foundations||(obj.foundation?[obj.foundation]:[])).map(ring=>({body:makeShore([[ring]],map),obj})));
  const props=map.objects.filter(o=>!o.foundations&&!o.foundation&&(o.blocksMovement||o.blocksProjectile)).map(o=>({
    ...o,x:o.x*cell,y:o.y*cell,r:o.radius*cell,terrain:solid(o.id)
  }));
  const [left,top,right,bottom]=movement
    ?world.cte.playBounds.map((n,i)=>(n-(i%2===0?ox:oy))*scale):[0,0,width,height];
  const bounds=[left,top,right,bottom],makeWalls=([l,t,r,b])=>[
    {x:l-cell,y:t-cell,w:cell,h:b-t+2*cell},{x:r,y:t-cell,w:cell,h:b-t+2*cell},
    {x:l,y:t-cell,w:r-l,h:cell},{x:l,y:b,w:r-l,h:cell}];
  const walls=makeWalls(bounds),terrainBounds=[0,0,width,height];
  const shotWalls=movement?.hasExterior?makeWalls(terrainBounds):walls;
  const mapEdge=solid('map-edge'),bank=solid('bank');
  function boundary(a,z,r,shot=false){
    const [l,t,right,b]=shot?terrainBounds:bounds;
    if(Math.min(a.x,z.x)>l+r&&Math.max(a.x,z.x)<right-r&&Math.min(a.y,z.y)>t+r&&Math.max(a.y,z.y)<b-r)return null;
    let best=null;
    for(const wall of shot?shotWalls:walls){const hit=sweepBox(a,z,wall,r);if(hit&&(!best||hit.t<best.t))best={...hit,terrain:mapEdge};}
    return best;
  }
  function nearest(a,z,r,flight=false,skip=[],shot=false,clearance){
    if(movement&&!flight&&!shot){
      const result=walk(a,z,r,Infinity,undefined,true,clearance);
      if(result.complete)return null;
      const len=Math.hypot(z.x-a.x,z.y-a.y)||1;
      return {...result.point,t:result.distance/len,n:{x:(a.x-z.x)/len,y:(a.y-z.y)/len},terrain:bank};
    }
    let hit=skip.includes(mapEdge.id)?null:boundary(a,z,r,shot);
    function add(h,t){if(h&&!skip.includes(t.id)&&(!hit||h.t<hit.t))hit={...h,terrain:t};}
    const left=Math.min(a.x,z.x)-r,right=Math.max(a.x,z.x)+r,top=Math.min(a.y,z.y)-r,bottom=Math.max(a.y,z.y)+r;

    if(!flight)add(shore.first(a,z,r),bank);
    if(shot&&shotMask)add(shotMask.first(a,z,r),solid('projectile-barrier'));
    for(const f of foundations)if(flight?f.obj.blocksProjectile:f.obj.blocksMovement)add(f.body.first(a,z,r),solid(f.obj.id));
    for(const o of props){
      if(o.x+o.r<left||o.x-o.r>right||o.y+o.r<top||o.y-o.r>bottom)continue;
      if(flight?o.blocksProjectile:o.blocksMovement)add(sweepDisc(a,z,o,o.r+r),o.terrain);
    }
    return hit;
  }
  function legal(p,r,flight=false,clearance){
    if(p.x<left+r||p.y<top+r||p.x>right-r||p.y>bottom-r)return false;
    if(movement&&!flight)return movement.canStand(surface(p),r/scale,undefined,clearance?.ignoreSlope,undefined,false,clearance);
    if(!flight&&shore.contains(p,r))return false;
    if(foundations.some(f=>(flight?f.obj.blocksProjectile:f.obj.blocksMovement)&&f.body.contains(p,r)))return false;
    return props.every(o=>!(flight?o.blocksProjectile:o.blocksMovement)||(p.x-o.x)**2+(p.y-o.y)**2>(r+o.r)**2);
  }
  // The legacy XY allocator is retained for ordinary maps. On a layered
  // map, exact requested support and the live vertical extent matter.
  function overlapsActor(q,u,r,pad){
    if(u.dead||Math.hypot(q.x-u.x,q.y-center(u).y)>r+u.r+pad)return false;
    if(!layered||!Number.isFinite(q.z))return true;
    const z=u.hpx?.position?.z??u.tvCteSupport?.z;
    if(!Number.isFinite(z))return true;
    const height=Math.max(1.2,u.h/scale);
    return q.z+1.75>z&&z+height>q.z;
  }
  function free(p,r,flight=false,units=[],accept,clearance=4){
    const base=layered&&!flight?surface(p):null;
    function candidate(q){
      if(!layered||flight)return q;
      if(q===p)return base&&legacy(base);
      const xy=xyz(q);
      const floor=base?movement.supportNear(base,xy.x,xy.y,r/scale):surface({...q,z:p.z,surfaceId:p.surfaceId});
      return floor&&legacy(floor);
    }
    function ok(q){return q&&legal(q,r,flight)&&(!accept||accept(q))&&units.every(u=>!overlapsActor(q,u,r,clearance));}
    const first=candidate(p);if(ok(first))return first;
    for(let ring=1;ring<=15;ring++)for(let n=0;n<16;n++){
      const a=n*Math.PI/8,q=candidate({x:p.x+Math.cos(a)*ring*cell/7,y:p.y+Math.sin(a)*ring*cell/7});
      if(ok(q))return q;
    }
    return null;
  }
  // Only the two endpoints vary between orders. Interior navigation edges
  // belong to immutable chapter geometry and to this exact collision radius.
  const nav=new Map(),step=cell/2,cols=map.width*2,rows=map.height*2;
  const adjacent=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
  const pos=i=>({x:(i%cols+.5)*step,y:(Math.floor(i/cols)+.5)*step});
  function* routeSteps(start,goal,r,flight=false,searchRadius=Infinity,occupied,clearance){
    if(movement&&!flight)return (yield* planSteps(start,goal,r,searchRadius,occupied,clearance)).points;
    if(!legal(goal,r,flight))return [];
    if(!nearest(start,goal,r,flight))return [goal];
    const cacheKey=r+'|'+flight;
    if(!nav.has(cacheKey)){
      if(nav.size>=12)nav.delete(nav.keys().next().value);
      nav.set(cacheKey,new Uint8Array(cols*rows*adjacent.length));
    }
    const edges=nav.get(cacheKey);
    const index=p=>Math.floor(p.y/step)*cols+Math.floor(p.x/step);
    const limited=Number.isFinite(searchRadius);
    const startIdx=index(start),end=index(goal),parent=new Map([[startIdx,-1]]),queue=[startIdx];
    for(let n=0;n<queue.length&&!parent.has(end);n++){
      if(n>=(clearance?.maxVisited??Infinity))break;
      const i=queue[n],from=i===startIdx?start:pos(i);
      for(let dir=0;dir<adjacent.length;dir++){
        const [x,y]=adjacent[dir];
        const col=i%cols+x,row=Math.floor(i/cols)+y;
        if(col<0||row<0||col>=cols||row>=rows)continue;
        const j=row*cols+col,to=j===end?goal:pos(j);
        if(parent.has(j)||limited&&Math.hypot(to.x-start.x,to.y-start.y)>searchRadius)continue;
        const key=i*adjacent.length+dir,interior=i!==startIdx&&j!==end;
        let pass=interior?edges[key]:0;
        if(!pass){
          pass=legal(to,r,flight)&&!nearest(from,to,r,flight)?1:2;
          if(interior)edges[key]=pass;
        }
        if(pass!==1)continue;
        parent.set(j,i);queue.push(j);
      }
      yield;
    }
    if(!parent.has(end))return [];
    const result=[goal];for(let i=parent.get(end);i!==startIdx&&i!==-1;i=parent.get(i))result.unshift(pos(i));
    const smooth=[];let at=start;
    for(let n=0;n<result.length;){let j=result.length-1;while(j>n&&nearest(at,result[j],r,flight))j--;smooth.push(result[j]);at=result[j];n=j+1;}
    return smooth;
  }
  function route(...args){
    const steps=routeSteps(...args);
    let next=steps.next();
    while(!next.done)next=steps.next();
    return next.value;
  }
  function landing(p,r,flight=false,units=[]){
    let best=null,distance=Infinity;
    for(let row=0;row<map.height;row++)for(let col=0;col<map.width;col++){
      let q={x:(col+.5)*cell,y:(row+.5)*cell};
      const d=Math.hypot(q.x-p.x,q.y-p.y);
      if(d>=distance)continue;
      if(layered&&!flight){const floor=surface({...q,z:p.z,surfaceId:p.surfaceId});if(!floor)continue;q=legacy(floor);}
      if(!legal(q,r,flight)||units.some(u=>overlapsActor(q,u,r,4)))continue;
      best=q;distance=d;
    }
    return best;
  }
  let terraces;
  function elevation(p){
    if(movement)return (surface(p)?.z??0)*scale;
    terraces??=Object.entries(map.relief?.levels||{}).map(([n,polys])=>[Number(n),makeShore(polys,map)]).sort((a,b)=>b[0]-a[0]);
    const level=terraces.find(([,area])=>area.contains(p,0));
    return (level?.[0]||0)*(map.relief?.rise||0)*cell/map.tileWidth;
  }
  function point(id){
    const {x,y,z,surfaceId}=map.anchors[id];
    return {x:x*cell,y:y*cell,...(surfaceId?{z,surfaceId}:null)};
  }
  return {map,cell,width,height,elevation,nearest,boundary,legal,free,landing,route,routeSteps,point,
    ...(movement?{walk,surface,plan,planSteps}:null),
    move:(p,dx,dy,r,flight=false,clearance)=>movement&&!flight
      ?walk(p,{x:p.x+dx,y:p.y+dy},r,Infinity,undefined,true,clearance).point
      :slide(p,dx,dy,(a,z)=>nearest(a,z,r,flight))};
}
