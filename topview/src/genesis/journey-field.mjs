// Where the act-2 journey meets the field: which floor someone stands on, who
// walks where, and which props of the map are there at the moment.
import {center} from '../terrain.mjs';
import {placeCue} from '../ui2-rest-audio.mjs';
import {levelOf} from '../cte/sea.mjs';

const M=112.5,G=globalThis;
let veiled=0;
// White closes over the picture and opens again somewhere else.
function veil(kind){
  const el=document.createElement('div');
  el.setAttribute('aria-hidden','true');
  el.style.cssText='position:fixed;inset:0;z-index:4;pointer-events:none;background:'+(kind==='dark'?'#0a0c0e':'radial-gradient(circle at 50% 46%,#f3f5f2 30%,#dfe5e3)');
  document.body.append(el);
  el.animate([{opacity:1},{opacity:.96,offset:.3},{opacity:0}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?500:1500,easing:'ease-in'}).finished.finally(()=>el.remove());
}
const alive=u=>u&&!u.dead&&u.hp>0;

export function installJourneyField(product){
  // Metres on the plan. A step up or down is still "beside"; another storey is not.
  product.journeyWithin=(b,u,at,r)=>{
    const p=center(u),q=Number.isFinite(at.h)&&at.side!==undefined?center(at):at;
    const d=Math.hypot(p.x-q.x,p.y-q.y)/M;
    if(d>r)return false;
    const engine=G.HonroApp?.engine,live=engine?.b===b&&engine.actorWorld;
    if(!live)return true;
    const z=q===at?at.z:engine.actorWorld(at).z;
    if(!Number.isFinite(z))return true;
    return Math.abs(engine.actorWorld(u).z-z)<=1.1+.45*d;
  };
  // Whoever has walked or been thrown down past a height, feet on the ground.
  product.journeyBelow=(e,level)=>e.b.units.filter(u=>alive(u)&&!u.flying&&!u.honroCivilian&&
    (e.b.phase!=='flight'||u.side!==0||u.id!==e.b.active)&&e.actorWorld(u).z<level);
  // Stand someone on an authored site, on its own floor, beside whoever is there.
  product.journeyPlace=(e,u,id,keep)=>{
    const {space}=product,site=space.point(id),others=e.b.units.filter(v=>v!==u&&alive(v));
    const from=keep?{x:center(u).x-keep.x,y:center(u).y-keep.y}:{x:0,y:0};
    const level=q=>{const f=space.surface({x:q.x,y:q.y,surfaceId:site.surfaceId});return f&&Math.abs(f.z-site.z)<=1.2;};
    let p=null;
    for(let ring=0;ring<4&&!p;ring++)for(let k=0;k<(ring?8:1)&&!p;k++){
      const a=k*Math.PI/4,r=ring*1.1*M;
      p=space.free({...site,x:site.x+from.x+Math.cos(a)*r,y:site.y+from.y+Math.sin(a)*r},u.r,false,others,site.surfaceId?level:null);
    }
    if(!p)return false;
    delete u.tvEscortPath;delete u.tvEscortGoal;delete u.tvPath;
    const floor=space.surface({x:p.x,y:p.y,surfaceId:site.surfaceId})??site;
    const dest={...p,z:floor.z,surfaceId:floor.surfaceId};
    if(!e.placeWorldActor?.(u,{...dest,y:dest.y+u.h/2},true))Object.assign(u,{x:dest.x,y:dest.y+u.h/2});
    if(dest.surfaceId)u.tvCteSupport=dest;
    Object.assign(u,{vx:0,vy:0});
    return true;
  };
  product.journeyCue=(app,name)=>placeCue(app,name);
  // A person's own spot round the place they walk to: six to a ring, and where
  // the ground does not allow that one, the nearest to it that it does.
  const slot=(space,u,{to,slot:k})=>{
    const site=space.point(to);
    if(!k)return {...site};
    const ring=Math.ceil(k/6),turn=(k-1)*Math.PI/3+ring*.4;
    const level=q=>{const f=space.surface({x:q.x,y:q.y,surfaceId:site.surfaceId});return f&&Math.abs(f.z-site.z)<=1.2;};
    for(const [dt,far] of [[0,1.25],[.35,1.25],[-.35,1.25],[0,.95],[0,1.7],[.5,1.7],[-.5,1.7],[0,2.3]]){
      const x=site.x+Math.cos(turn+dt)*ring*far*M,y=site.y+Math.sin(turn+dt)*ring*far*M;
      const p=space.free({...site,x,y},u.r,false,[],site.surfaceId?level:null);
      if(!p||Math.hypot(p.x-x,p.y-y)>.3*M)continue;
      const f=space.surface({x:p.x,y:p.y,surfaceId:site.surfaceId})??site;
      return {...site,x:p.x,y:p.y,z:f.z};
    }
    return {...site};
  };
  product.journeyGather=(e,ids,to)=>{
    for(const [k,id] of ids.entries()){
      const u=e.unit(id);if(!alive(u))continue;
      const {x,y,z,surfaceId}=slot(product.space,u,{to,slot:k}),at={x,y,z,surfaceId},here=center(u);
      delete e.b.honroJourney.walks[id];
      if(Math.hypot(here.x-at.x,here.y-at.y)<.5*M)continue;
      delete u.tvEscortPath;delete u.tvEscortGoal;delete u.tvPath;
      if(!e.placeWorldActor?.(u,{...at,y:at.y+u.h/2},true))Object.assign(u,{x:at.x,y:at.y+u.h/2});
      if(at.surfaceId)u.tvCteSupport=at;
      Object.assign(u,{vx:0,vy:0});
    }
  };
  const nearestHero=(e,u)=>{const c=center(u),far=h=>Math.hypot(center(h).x-c.x,center(h).y-c.y);return e.heroesAlive().reduce((best,h)=>!best||far(h)<far(best)?h:best,null);};
  // Where the sea stands follows the journey. Whoever is caught by it is thrown back to dry ground by the ordinary rule for deep water.
  const tide=e=>{
    const world=e.combat3d;if(!world?.sea)return;
    const level=levelOf(world.sea,e.b.honroJourney.flags);if(level===world.sea.level)return;
    world.sea.level=level;world.movement.setSea(level);e.worldBodies?.tide?.();
  };
  product.journeyStep=(app,dt)=>{
    const e=app.engine,b=e.b,s=b.honroJourney;
    tide(e);
    e.combat3d?.scenery?.stage?.(e);
    if(s.veil&&s.veil.n!==veiled){veiled=s.veil.n;if(dt>0)veil(s.veil.kind);}
    if(!(dt>0)||app.dialogue)return;
    for(const [id,walk] of Object.entries(s.walks)){
      const u=e.unit(id);
      if(!alive(u)){delete s.walks[id];continue;}
      if(walk.follow){
        // Behind a neighbour, or whichever hero is nearest: to where they last were, a few steps at a time.
        const led=walk.follow==='party'?nearestHero(e,u):e.unit(walk.follow);
        if(alive(led)){
          const ahead=center(led),here=center(u),gap=Math.hypot(ahead.x-here.x,ahead.y-here.y)/M;
          if(gap<1.7){delete walk.at;walk.still=0;continue;}
          if(!walk.at||Math.hypot(walk.at.x-ahead.x,walk.at.y-ahead.y)>2.4*M)
            walk.at={...(led.tvCteSupport??{}),x:ahead.x,y:ahead.y};
          if(product.walkTo(e,u,walk.at,(walk.speed??1.6)*M*dt)>.001){walk.still=0;continue;}
          walk.still=(walk.still??0)+dt;
          if(walk.still<4||s.walks[walk.follow])continue;
          const beside=product.space.free(walk.at,u.r,false,e.b.units.filter(v=>v!==u&&alive(v)));
          if(beside){
            const floor=product.space.surface({x:beside.x,y:beside.y,surfaceId:walk.at.surfaceId})??beside,dest={...beside,z:floor.z,surfaceId:floor.surfaceId};
            if(!e.placeWorldActor?.(u,{...dest,y:dest.y+u.h/2},true))Object.assign(u,{x:dest.x,y:dest.y+u.h/2});
            if(dest.surfaceId)u.tvCteSupport=dest;
          }
          delete walk.at;walk.still=0;continue;
        }
        const lead=walk.after&&(e.unit(walk.after)??e.heroesAlive().find(h=>h.cls===walk.after));
        if(lead&&Math.hypot(center(lead).x-center(u).x,center(lead).y-center(u).y)<2.2*M)continue;
        product.sodanFollow(e,u,product.space.point(walk.follow),dt*(walk.speed??1));
        continue;
      }
      const goal=walk.slot?walk.at??=slot(product.space,u,walk):product.space.point(walk.to),here=center(u);
      if(Math.hypot(here.x-goal.x,here.y-goal.y)>.45*M&&product.walkTo(e,u,goal,(walk.speed??1.7)*M*dt)>.001){walk.still=0;continue;}
      const close=Math.hypot(center(u).x-goal.x,center(u).y-goal.y)<1.6*M;
      walk.still=(walk.still??0)+dt;
      if(!close&&walk.still<4)continue;
      // Someone stands on the way for good: they step in when nobody looks.
      if(!close)product.journeyPlace(e,u,walk.to);
      delete s.walks[id];
      if(walk.then)G.HonroAct2Journey.flag(b,walk.then);
      app.dirty=true;
    }
  };
}

// Every authored site by name, on its own floor, for conditions, story
// directions and marks.
export function projectJourney(b,space){
  const anchors=b.honroMapAnchors={};
  for(const id of Object.keys(space.map.anchors))anchors[id]={id,...space.point(id)};
  for(const m of b.honroMarkers){
    // A step may happen at a place that already has a name: `at`, or its first.
    const spec=G.HonroAct2Journey.spec(b),named=[...spec.steps??[],...spec.uses??[]].find(q=>q.id===m.id)?.at;
    const site=anchors[m.id]??anchors[[named].flat()[0]],person=m.target&&b.units.find(u=>u.id===m.target);
    if(site)Object.assign(m,{...site,id:m.id});
    else if(person)Object.assign(m,person.tvCteSupport??center(person));
    else throw Error(`${space.map.meta.title} · 배치 소켓 없음 ${m.id}`);
  }
  G.HonroAct2Journey.prepareFresh(b);
  // The way out of the last chapter is the way into this one.
  const taken=G.HonroApp?.profile?.honroAct2Ways?.[b.honroStage-1],way=G.HonroAct2Journey.spec(b).entry?.[taken];
  if(taken)G.HonroAct2Journey.flag(b,'way',taken);
  for(const id of Object.keys(G.HonroApp?.profile?.honroAct2Kept??{}))G.HonroAct2Journey.flag(b,id);
  if(way&&anchors[way]){
    const start=space.point('start');
    for(const u of b.units.filter(u=>u.side===0)){
      const p=center(u),q=space.free({...anchors[way],x:anchors[way].x+p.x-start.x,y:anchors[way].y+p.y-start.y},u.r,false,b.units.filter(v=>v!==u));
      if(!q)continue;
      const f=space.surface({x:q.x,y:q.y,surfaceId:anchors[way].surfaceId})??anchors[way];
      Object.assign(u,{x:q.x,y:q.y+u.h/2,tvCteSupport:{x:q.x,y:q.y,z:f.z,surfaceId:f.surfaceId}});
    }
  }
}
