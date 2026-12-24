import {center} from './terrain.mjs';
import {partyIdentity} from './actor-geometry.mjs';

// FACE-START (2026-12-17). A fresh deployment used to turn every body to a
// fixed map axis (heroes +x, foes -x) whatever the field looked like, so a
// companion could stand looking into a cliff or away from the road. The party
// now looks along the walkable road toward the current quest goal; without a
// goal, toward the nearest foe, and the first aim opens the same way. Saves
// keep their own heading, and the map and every rule stay as they were.
const LOOK_AHEAD_METERS=5,ROUTE_SEARCH=2600,SPREAD_LIMIT=.42;

const facingCrew=u=>!u.dead&&!u.summoned&&!u.enthrall&&!u.honroCivilian&&
  (u.honroAlly||u.side===0&&!!partyIdentity(u));

function goalPoint(e,quest){
  const marks=quest?.targets?.filter(t=>!t.done)??[];
  const mark=marks.find(t=>t.primary)??marks[0];
  if(!mark)return null;
  const unit=(mark.unitId||mark.target)&&e.unit(mark.unitId||mark.target);
  if(unit&&!unit.dead)return center(unit);
  return Number.isFinite(mark.x)&&Number.isFinite(mark.y)?{x:mark.x,y:mark.y}:null;
}

function nearestFoe(e,from){
  let best=null,distance=Infinity;
  for(const foe of e.b.units){
    if(foe.side!==1||foe.dead||foe.summoned||foe.honroObjectiveTarget)continue;
    const at=center(foe),d=Math.hypot(at.x-from.x,at.y-from.y);
    if(d<distance){distance=d;best=at;}
  }
  return best;
}

// The first few metres of the walkable route. A straight bearing looks
// through a ridge or a river bend; the road ahead is where a person looks.
function roadAhead(e,u,goal,scale){
  const from=e.walkOrigin?.(u)??center(u);
  let route=[];
  try{
    if(e.walkRouteSteps){
      const steps=e.walkRouteSteps(u,goal,Infinity,ROUTE_SEARCH);
      let next=steps.next();
      while(!next.done)next=steps.next();
      route=next.value??[];
    }
  }catch{route=[];}
  const reach=LOOK_AHEAD_METERS*scale;
  let last=from,walked=0,ahead=null;
  for(const p of route){
    if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))continue;
    walked+=Math.hypot(p.x-last.x,p.y-last.y);last=p;ahead=p;
    if(walked>=reach)break;
  }
  const target=ahead&&Math.hypot(ahead.x-from.x,ahead.y-from.y)>scale*.6?ahead:goal;
  const dx=target.x-from.x,dy=target.y-from.y,length=Math.hypot(dx,dy);
  return length>1e-6?{x:dx/length,y:dy/length}:null;
}

function setHeading(u,h){
  u.tvHeading={x:h.x,y:h.y};
  u.angle=Math.atan2(-h.y,h.x)*180/Math.PI;
  u.facing=h.x>=0?1:-1;
}

// A fresh mount can be followed immediately by the same facing request
// when an intro closes. Reuse only the presentation direction, never a
// movement route. New goals, changed positions and broken scenery miss.
export function faceDeployment(app,quest,opening){
  const e=app?.engine,b=e?.b;
  if(!b||b.mode!=='campaign')return 0;
  const scale=e.combat3d?.scale??112.5;
  const hidden=Object.values(b.honroStaging?.hidden??{});
  const crew=[...b.units,...hidden].filter(facingCrew);
  if(!crew.length)return 0;
  const goal=goalPoint(e,quest);
  const headings=new Map();
  for(const u of crew){
    const at=center(u),to=goal??nearestFoe(e,at);
    if(!to||Math.hypot(to.x-at.x,to.y-at.y)<scale*.8)continue;
    const offstage=hidden.includes(u);
    const previous=opening?.get(u),breaks=b.sceneryDamage?.length??0;
    const same=previous&&previous.x===at.x&&previous.y===at.y&&previous.gx===to.x&&previous.gy===to.y&&
      previous.z===u.hpx?.position?.z&&previous.offstage===offstage&&previous.breaks===breaks;
    const h=same?previous.heading:offstage?roadAheadStraight(at,to):roadAhead(e,u,to,scale);
    if(!same&&h)opening?.set(u,{x:at.x,y:at.y,z:u.hpx?.position?.z,gx:to.x,gy:to.y,offstage,breaks,heading:h});
    if(h)headings.set(u,h);
  }
  if(!headings.size)return 0;
  // Companions on one road look one way. A lone route that bends far from
  // the shared bearing (around a boulder at the feet) is pulled toward it.
  let sx=0,sy=0;
  for(const h of headings.values()){sx+=h.x;sy+=h.y;}
  const shared=Math.hypot(sx,sy)>1e-6?{x:sx/Math.hypot(sx,sy),y:sy/Math.hypot(sx,sy)}:null;
  for(const [u,h] of headings){
    let out=h;
    if(shared&&h.x*shared.x+h.y*shared.y<Math.cos(SPREAD_LIMIT*2)){
      const x=h.x+shared.x*2,y=h.y+shared.y*2,l=Math.hypot(x,y);
      if(l>1e-6)out={x:x/l,y:y/l};
    }
    setHeading(u,out);
  }
  return headings.size;
}

function roadAheadStraight(at,to){
  const dx=to.x-at.x,dy=to.y-at.y,l=Math.hypot(dx,dy);
  return l>1e-6?{x:dx/l,y:dy/l}:null;
}

// A summoned spirit lands where Sodan threw it and keeps that line, turned a
// little by its own name so a pack of eaters never stands in one rank.
export function summonHeading(owner,summon){
  const id=String(summon.id??'');
  let hash=2166136261;
  for(let i=0;i<id.length;i++)hash=Math.imul(hash^id.charCodeAt(i),16777619);
  const jitter=(((hash>>>0)%1000)/999-.5)*1.25;
  const a=center(owner),z=center(summon);
  let dx=z.x-a.x,dy=z.y-a.y;
  if(Math.hypot(dx,dy)<12){
    const h=owner.tvHeading??{x:owner.facing===-1?-1:1,y:0};
    dx=h.x;dy=h.y;
  }
  const base=Math.atan2(dy,dx)+jitter;
  return {x:Math.cos(base),y:Math.sin(base)};
}
