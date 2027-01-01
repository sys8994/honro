import {center} from '../terrain.mjs';

// People who leave a place on their own feet and sit down where it is safe
// (`refuge` in a chapter's campaign.json). Nobody gives them orders: the party
// only decides how safe the road is.
//   gate    the anchor they have to get past; it matters while somebody is behind it
//   route   anchors of the road in order · fire: where they gather
//   people  {id:{body,leave,pace,delay,scale}}: model, the round they set out, metres a second
// Where each of them waits is an ordinary actorSites row {kind:'npc',role:'refugee'}.
const TURN=4.6;             // seconds on the road in one turn
const FEAR=6,RING=1.6;      // metres: how near a foe stops them, how far from the fire they sit
const HURT=.25,MENDED=.4;   // shares of their strength at which they sink down and get up again
const alive=u=>!!u&&!u.dead&&u.hp>0,distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const folkOf=b=>b.units.filter(u=>u.tvRefuge);

export function readRefuge(manifest,{anchor,bad}){
  const r=manifest.refuge;if(r===undefined)return undefined;
  const rows=Object.entries(r?.people??{});
  if(!rows.length||!Array.isArray(r.route)||r.route.length<2)bad('refuge','피란할 사람과 길을 지정하세요.');
  for(const id of [r.gate,r.fire,...r.route])anchor(id);
  const people=Object.fromEntries(rows.map(([id,{body,leave,pace,delay=0,scale}])=>{
    if(manifest.actorSites[id]?.role!=='refugee')bad(id,'피란민이 기다리는 자리를 actorSites에 지정하세요.');
    if(typeof body!=='string'||!body||!Number.isInteger(leave)||leave<1||!(pace>=1&&pace<=4)||!(delay>=0&&delay<=3)||
      scale!==undefined&&!(scale>=.5&&scale<=1.2))bad(id,'피란민의 모습, 나서는 턴과 걸음을 확인하세요.');
    return [id,{body,leave,pace,delay,...(scale?{scale}:null)}];
  }));
  return {gate:r.gate,route:[...r.route],fire:r.fire,people};
}

/** Puts them into a new battle; seats and headings come with the other actors. */
export function addRefugees(b,map,ally){
  const C=globalThis.HONRO_CORE,leader=b.units.find(v=>v.side===0)?.level??1;
  const escortLevel=Math.min(C.MONSTER_LEVEL_MAX,1+Math.floor(C.growthSteps(leader)));
  for(const [id,who] of Object.entries(map.refuge?.people??{})){
    const {name,level}=map.actorSites[id],u=ally(b,id,'refugee','ally-refugee',level??escortLevel,0,0);
    Object.assign(u,{folk:who.body,honroType:'refugee',honroCivilian:true,honroNonlethal:true,honroSheltered:true,tvRefuge:{at:'wait',step:0}},
      name&&{name},who.scale&&{tvCteActorScale:who.scale});
    b.units.push(u);
  }
}

export function installRefuge(product){
  const metre=e=>e.combat3d?.scale??e.b?.tvCteScale??150;
  const plan=()=>product.space.map.refuge;
  /** null where nobody is led out. */
  product.refuge=b=>{
    if(!b?.tvCteCampaign)return null;
    const folk=folkOf(b);if(!folk.length)return null;
    const at=(...states)=>folk.filter(u=>states.includes(u.tvRefuge.at));
    return {total:folk.length,safe:at('safe').length,inside:folk.filter(u=>!u.tvRefuge.out).length,held:at('halt','down'),road:at('road','halt','down')};
  };
  // Those who still wait for their turn, and those who have sat down, take none.
  product.refugeResting=(b,u)=>u.tvRefuge?.at==='safe'||u.tvRefuge?.at==='wait'&&b.round<(plan()?.people[u.id]?.leave??1);

  const frightened=(e,u)=>{
    const here=e.actorWorld(u);
    return e.actors(1).some(v=>{
      if(!alive(v)||!v.awake||v.honroObjectiveTarget||v.honroMonsterState?.mergedInto)return false;
      const at=e.actorWorld(v);
      return Math.hypot(at.x-here.x,at.y-here.y,at.z-here.z)<FEAR&&e.spatialLinkClear(v,u);
    });
  };
  function goal(e,u){
    const {route,fire,people}=plan(),own=u.tvRefuge,m=metre(e),ids=Object.keys(people),n=ids.indexOf(u.id);
    const hearth=product.space.point(fire);
    if(own.step>=route.length){
      // Everybody has a place of their own round the fire, the way in left free.
      const from=product.space.point(route.at(-1)),open=Math.atan2(from.y-hearth.y,from.x-hearth.x);
      const a=open+(n+1)/(ids.length+1)*Math.PI*2,spot={x:hearth.x+Math.cos(a)*RING*m,y:hearth.y+Math.sin(a)*RING*m,surfaceId:hearth.surfaceId};
      return {point:product.space.free(spot,u.r)??hearth,seat:hearth};
    }
    // Two walk abreast.
    const p=product.space.point(route[own.step]),a=own.step?product.space.point(route[own.step-1]):center(u),b=own.step+1<route.length?product.space.point(route[own.step+1]):hearth;
    const d=distance(a,b)||1,lane=(own.lane??=(n%2?1:-1)*(.42+.13*(n%3)))*m;
    return {point:product.space.free({x:p.x-(b.y-a.y)/d*lane,y:p.y+(b.x-a.x)/d*lane,surfaceId:p.surfaceId},u.r)??p};
  }
  /** One turn on the road; true when it is over. */
  product.refugeTurn=(e,u,q,dt)=>{
    const {gate,route,people}=plan(),who=people[u.id],own=u.tvRefuge,m=metre(e),hs=e.b.honroState;
    if(own.at==='down'&&u.hp>u.maxHp*MENDED)own.at='road';
    else if(u.hp<=u.maxHp*HURT)own.at='down';
    else if(own.at==='wait'){own.at='road';u.honroSheltered=false;}
    if(own.at==='down')return q.elapsed>.7;
    const walk=q.walk??={left:who.pace*TURN*m,look:0,still:0,tries:0};
    if(walk.held!==undefined)return q.elapsed-walk.held>.7;
    if(q.elapsed<who.delay)return false;
    if((walk.look-=dt)<=0){
      walk.look=.3;own.at=frightened(e,u)?'halt':'road';
      if(own.at==='halt'){walk.held=q.elapsed;delete u.tvEscortPath;(hs.flags??={})['event:refuge-halt']=true;return false;}
    }
    walk.aim??=goal(e,u);
    const {point,seat}=walk.aim,moved=product.follow(e,u,point,Math.min(walk.left,who.pace*m*dt)),at=center(u);
    walk.left-=moved;
    if(!own.out){
      // Past the gate, measured along their own way through it.
      const g=product.space.point(gate),next=product.space.point(route[1]),d=distance(g,next)||1;
      if(((at.x-g.x)*(next.x-g.x)+(at.y-g.y)*(next.y-g.y))/d>.9*m){
        own.out=true;
        if(folkOf(e.b).every(v=>v.tvRefuge.out))(hs.flags??={})['event:refuge-out']=true;
      }
    }
    if(distance(at,point)<(seat?.12:.55)*m){
      delete u.tvEscortPath;walk.aim=null;walk.still=0;
      if(!seat){own.step++;return false;}
      const d=distance(at,seat)||1;
      own.at='safe';u.honroSheltered=true;u.tvHeading={x:(seat.x-at.x)/d,y:(seat.y-at.y)/d};e.face(u,u.tvHeading.x,u.tvHeading.y);
      (hs.flags??={})['event:refuge-safe']=true;
      return true;
    }
    walk.still=moved<.01?walk.still+dt:0;
    if(walk.still>.6){
      // Somebody stands in the way: round the other side.
      own.lane=-(own.lane??0);walk.aim=null;walk.still=0;delete u.tvEscortPath;
      if(++walk.tries>2)return true;
    }
    return walk.left<2;
  };
}
