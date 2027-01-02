// What the end of a fight owes the scene that follows it: whether anybody in it
// is still being hunted, and how those who stood elsewhere come to it.
import {center} from './terrain.mjs';

const G=globalThis,alive=u=>!!u&&!u.dead&&u.hp>0;
// Those who cannot run stay where they are for the whole scene; a fighter only
// has to be clear of the next enemy turn.
const HELPLESS=2,FIGHTER=1;
// A bier or a litter still rolls this far past the mark that counts as arrival.
const ROLL=1.5;
// A companion from elsewhere is seen for the last few steps of the real way.
const LAST_STEPS=6.5,BESIDE=1.6;

export function installAftermath(product){
  const C=()=>G.HONRO_CORE,metre=e=>e.combat3d?.scale??112.5;
  const told=new WeakMap();
  // Somebody the enemy turn still has an errand for. Capture, and a sleeper
  // slipped past, settle it as surely as a kill does.
  const pressing=u=>alive(u)&&!u.honroObjectiveTarget&&!u.honroSubdued&&!u.summoned&&u.summonKind!=='eater'&&
    !u.eaterCapturedBy&&!!u.awake;
  // A stun or a charm is worth the turns it takes away, and not one more.
  const lost=u=>(u.stun||0)+(u.enthrall?.actions??(u.enthrall?HELPLESS:0));
  // Can this foe lay a blow or a shot on them within so many of its own turns?
  // Its real stride, way and line decide; a cliff or a wall is worth what it is.
  function measure(e,foe,who,turns,roll){
    const m=metre(e),air=C().flyingEnemy(foe),stride=foe.fixed&&!air?0:(foe.maxMove||0)/m;
    const near=(C().preferredRange(foe)[1]+90)/m,shoots=near>3.5,span=near+stride*turns+roll;
    const a=e.actorWorld(foe),b=e.actorWorld(who);
    if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>span)return false;
    if(shoots&&e.spatialLinkClear(foe,who))return true;
    if(air)return true;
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
    return e.combatEnemies().filter(foe=>pressing(foe)&&cast.some(([u,turns])=>hunts(e,foe,u,turns)));
  };
  /** Where somebody has to walk to be part of the scene at `to`; null when they
   * already are. Someone far off has come most of the way by the first picture. */
  product.sceneJoin=(app,u,to,{within=BESIDE,steps=LAST_STEPS}={})=>{
    const e=app.engine,{space}=product,m=metre(e),here=center(u);
    const dest=space.free(to,u.r,false,e.b.units.filter(v=>v!==u&&alive(v)));
    if(!dest)return null;
    const apart=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),d=apart(here,dest);
    if(Math.hypot(here.x-to.x,here.y-to.y)<within*m)return null;
    if(d<=(steps+2)*m)return dest;
    const route=space.plan?.(e.walkOrigin(u),dest,u.r,Infinity,undefined,{...e.walkClearance?.(u),maxVisited:12000,allowPartial:false});
    let start=null;
    if(route?.points.length&&!route.partial){
      let left=steps*m,p=route.points.at(-1);
      for(const q of [e.walkOrigin(u),...route.points].reverse().slice(1)){
        const leg=apart(p,q);
        if(leg>=left){const k=left/leg;start={x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k,surfaceId:p.surfaceId,z:p.z};break;}
        left-=leg;p=q;
      }
    }
    // No road on foot (thrown over, carried by a skill): from that side.
    for(let k=0;!start&&k<9;k++){
      const a=Math.atan2(here.y-dest.y,here.x-dest.x)+Math.ceil(k/2)*(k%2?1:-1)*Math.PI/8;
      const p=space.free({...to,x:dest.x+Math.cos(a)*steps*m,y:dest.y+Math.sin(a)*steps*m},u.r);
      const back=p&&space.plan?.(p,dest,u.r,steps*2*m,undefined,{...e.walkClearance?.(u),maxVisited:600});
      if(back?.points.length&&!back.partial)start=p;
    }
    product.storyPlace(app,u,start??dest,dest);
    return start?dest:null;
  };
}
