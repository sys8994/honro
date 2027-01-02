// What the end of a fight owes the scene that follows it: whether anybody in it
// is still being hunted, and how those who stood elsewhere come to it.
import {center} from './terrain.mjs';

const G=globalThis,alive=u=>!!u&&!u.dead&&u.hp>0;
// Those who cannot run stay where they are for the whole scene; a fighter only
// has to be clear of the next enemy turn.
const HELPLESS=2,FIGHTER=1;
// A bier or a litter still rolls this far past the mark that counts as arrival.
const ROLL=1.5;
// A companion within a run's distance comes from where the fight left them. One
// from further off is seen from the last bend of the real way that hides them, or
// from LAST_STEPS out in the open, and is never longer about it than COMING.
const WHOLE_WAY=14,LAST_STEPS=6.5,OPEN_STEPS=9,BESIDE=1.6,COMING=3.2;

export function installAftermath(product){
  const C=()=>G.HONRO_CORE,metre=e=>e.combat3d?.scale??112.5;
  const told=new WeakMap();
  // Somebody the enemy turn still has an errand for. Capture, and a sleeper
  // slipped past, settle it as surely as a kill does.
  const pressing=u=>alive(u)&&!u.honroObjectiveTarget&&!u.honroSubdued&&!u.summoned&&u.summonKind!=='eater'&&
    !u.eaterCapturedBy&&!!u.awake;
  // A stun or a charm is worth the turns it takes away, and not one more.
  const lost=u=>(u.stun||0)+(u.enthrall?.actions??(u.enthrall?HELPLESS:0));
  // Awake is not the same as coming. Who keeps a place turns on whoever steps into
  // it and then goes home; who besieges something walks past the rest; who stands
  // on a post shoots from it. A blow already announced falls whatever its owner wants.
  function wants(e,foe,who){
    if(!e.guidanceTarget(foe,who))return false;
    if(foe.honroMonsterWindup||foe.enemyEffectCast||foe.honroTargetId===who.id&&foe.honroTargetUntil>=e.b.round)return true;
    const s=foe.tvDuty,v=foe.tvBehavior;if(!s||!v)return true;
    if(s.mission==='defend'){
      if(who.honroCivilian)return false;
      const p=e.actorWorld(who);return Math.hypot(p.x-s.center.x,p.y-s.center.y)<=(v.radius??8)+4&&Math.abs(p.z-s.center.z)<6;
    }
    if(s.mission==='objective'){
      const goal=v.target&&e.unit(v.target);
      if(alive(goal)&&goal!==who&&e.guidanceTarget(foe,goal)){const a=e.actorWorld(foe),b=e.actorWorld(who);return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<4;}
    }
    return true;
  }
  // Can this foe lay a blow or a shot on them within so many of its own turns?
  // Its real stride, way and line decide; a cliff or a wall is worth what it is.
  function measure(e,foe,who,turns,roll){
    const m=metre(e),air=C().flyingEnemy(foe),stride=foe.fixed&&!air||foe.tvDuty?.mission==='hold'?0:(foe.maxMove||0)/m;
    const near=(C().preferredRange(foe)[1]+90)/m,shoots=near>3.5,span=near+stride*turns+roll;
    const a=e.actorWorld(foe),b=e.actorWorld(who);
    if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>span)return false;
    if(shoots&&e.spatialLinkClear(foe,who))return true;
    if(air&&stride)return true;
    if(!stride)return !shoots&&e.spatialLinkClear(foe,who);
    const from=e.walkOrigin(foe),to=e.walkOrigin(who);
    const plan=product.space.plan?.(from,to,foe.r,span*m,undefined,{...e.walkClearance?.(foe),ignoreSlope:false,maxVisited:700,maxCost:span});
    if(!plan)return !product.space.nearest(from,to,foe.r);
    if(plan.points.length&&!plan.partial)return plan.cost<=span*m;
    // Off a ledge or up one in a single leap, as its own turn would take it.
    return !!(e.worldBodies?.safeDrop?.(foe,to)??e.worldBodies?.safeHop?.(foe,to));
  }
  function hunts(e,foe,who,horizon){
    const turns=horizon-lost(foe),roll=horizon===HELPLESS?ROLL:0;if(turns<=0)return false;
    const q=v=>{const p=e.actorWorld(v);return [p.x,p.y,p.z].map(n=>Math.round(n*2)).join()};
    const stamp=[e.b.sceneVersion,turns,roll,q(foe),q(who)].join('|');
    let row=told.get(foe);if(!row)told.set(foe,row=new Map());
    const old=row.get(who.id);if(old?.stamp===stamp)return old.is;
    const is=measure(e,foe,who,turns,roll);row.set(who.id,{stamp,is});return is;
  }
  /** Foes that will reach these people: `helpless` cannot get away, `fighters` can. */
  product.huntersOf=(b,helpless,fighters=[])=>{
    const e=G.HonroApp?.engine;if(e?.b!==b||!e.combat3d||!e.b.tvCteCampaign)return null;
    const cast=[...helpless.filter(alive).map(u=>[u,HELPLESS]),...fighters.filter(alive).map(u=>[u,FIGHTER])];
    return e.combatEnemies().filter(foe=>pressing(foe)&&cast.some(([u,turns])=>wants(e,foe,u)&&hunts(e,foe,u,turns)));
  };
  /** Where somebody has to walk to be part of the scene at `to`, and how fast;
   * null when they already are. */
  product.sceneJoin=(app,u,to,{within=BESIDE,steps=LAST_STEPS,speed=440}={})=>{
    const e=app.engine,{space}=product,m=metre(e),here=center(u);
    const dest=space.free(to,u.r,false,e.b.units.filter(v=>v!==u&&alive(v)));
    if(!dest)return null;
    const apart=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),d=apart(here,dest);
    if(Math.hypot(here.x-to.x,here.y-to.y)<within*m)return null;
    const at=long=>({...dest,pace:Math.max(speed,long/COMING)});
    const route=space.plan?.(e.walkOrigin(u),dest,u.r,Infinity,undefined,{...e.walkClearance?.(u),maxVisited:12000,allowPartial:false});
    const legs=route?.points.length&&!route.partial?[e.walkOrigin(u),...route.points]:null;
    const length=legs?legs.slice(1).reduce((n,p,i)=>n+apart(p,legs[i]),0):d;
    if(length<=WHOLE_WAY*m)return at(length);
    let start=null,walked=0;
    if(legs){
      const eye=e.combat3d.toWorld(dest.x,dest.y,0,dest.surfaceId,(dest.z??0)+.01);
      const hidden=p=>{const q=e.combat3d.toWorld(p.x,p.y,0,p.surfaceId,(p.z??0)+.01);return !!e.sweepTerrain({...eye,z:eye.z+1.5},{...q,z:q.z+1.2},.035);};
      const reach=[];for(let k=steps;k<=WHOLE_WAY;k+=1.5)reach.push(k*m);
      const wayBack=long=>{let left=long;for(let i=legs.length-1;i>0;i--){const p=legs[i],q=legs[i-1],leg=apart(p,q);
        if(leg>=left){const k=left/leg;return {x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k,surfaceId:p.surfaceId,z:p.z};}left-=leg;}return null;};
      walked=reach.find(long=>{const p=wayBack(long);return p&&hidden(p);})??OPEN_STEPS*m;start=wayBack(walked);
    }
    // No road on foot (thrown over, carried by a skill): from that side.
    for(let k=0;!start&&k<9;k++){
      const a=Math.atan2(here.y-dest.y,here.x-dest.x)+Math.ceil(k/2)*(k%2?1:-1)*Math.PI/8;
      const p=space.free({...to,x:dest.x+Math.cos(a)*steps*m,y:dest.y+Math.sin(a)*steps*m},u.r);
      const back=p&&space.plan?.(p,dest,u.r,steps*2*m,undefined,{...e.walkClearance?.(u),maxVisited:600});
      if(back?.points.length&&!back.partial){start=p;walked=steps*m;}
    }
    product.storyPlace(app,u,start??dest,dest);
    return start?at(walked):null;
  };
}
