import {center} from '../terrain.mjs';

// What is tied to a line (`beats` in a chapter's campaign.json, by the foe that
// is tied). Held at its ends it goes to and fro, one stretch a turn, whoever may
// be watching; cut loose it goes home. Only somebody in its way makes it stop.
//   line     anchors it passes, in order
//   ties     {target id: 0|1}: what holds it at the beginning and at the end of the line
//   slack    metres it may go from the one tie that is left
//   stride, pace        metres in a turn, metres in a second
//   home, homeStride, homePace      the same for the way it takes once it is free
//   reach    so near, in metres and in plain sight, somebody has to be before it
//            stands and strikes
//   company  {id: [ahead, aside]}: who walks along, metres before it (−: behind)
//            and to the right of the line. Foes on {mission:'wait',trigger:'flag'}.
//            When it turns, whoever goes in front comes round to the front again.
//            On its way home all of them come after it.
//   call     the flag they wait for: one of them was approached, or it is home
//   after    its duty once it is home
const EDGE=3,WAY=1.5,STUCK=.8,SPARE=2.6,PASS=1.1;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),alive=u=>!!u&&!u.dead&&u.hp>0,apart=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function readBeats(manifest,{anchor,bad}){
  const beats=manifest.beats;if(beats===undefined)return undefined;
  for(const [id,v] of Object.entries(beats)){
    if(!manifest.actorSites[id]||!Array.isArray(v?.line)||v.line.length<2||!Array.isArray(v.home)||!v.home.length)bad(id,'매인 몬스터와 오갈 길, 풀린 뒤 돌아갈 길을 지정하세요.');
    for(const a of [...v.line,...v.home])anchor(a);
    const ties=Object.entries(v.ties??{});
    if(!ties.length||ties.some(([k,end])=>!manifest.actorSites[k]||end!==0&&end!==1))bad(id,'길 양 끝에서 붙잡는 대상을 지정하세요.');
    for(const [k,low,high] of [['slack',4,60],['stride',2,24],['homeStride',2,30],['pace',.5,4],['homePace',.5,4],['reach',2,16]])
      if(!(v[k]>=low&&v[k]<=high))bad(id,'오가는 거리와 걸음을 확인하세요 · '+k);
    for(const [k,at] of Object.entries(v.company??{}))
      if(manifest.behaviors?.[k]?.trigger!=='flag'||manifest.behaviors[k].flag!==v.call||!Array.isArray(at)||at.length!==2||!at.every(Number.isFinite))bad(k,'함께 걷는 몬스터의 자리와 풀려나는 신호를 확인하세요.');
  }
  return beats;
}

// The line in the engine's own units, measured from its first anchor.
const rulers=new WeakMap();
function measured(p){
  const at=[0];
  for(let i=1;i<p.length;i++)at.push(at[i-1]+apart(p[i],p[i-1]));
  return {p,at,length:at.at(-1)};
}
const seat=(map,id)=>{const a=map.anchors[id]??map.actorSites[id];return {x:a.x*map.cell,y:a.y*map.cell};};
function ruler(map,beat){
  let l=rulers.get(beat);
  if(!l)rulers.set(beat,l=measured(beat.line.map(id=>seat(map,id))));
  return l;
}
function along(l,s,aside=0){
  let i=1;while(i<l.p.length-1&&l.at[i]<s)i++;
  const a=l.p[i-1],b=l.p[i],d=l.at[i]-l.at[i-1],t=(s-l.at[i-1])/d,x=(b.x-a.x)/d,y=(b.y-a.y)/d;
  return {x:a.x+(b.x-a.x)*t-y*aside,y:a.y+(b.y-a.y)*t+x*aside};
}
function measure(l,q){
  let s=0,off=Infinity;
  for(let i=1;i<l.p.length;i++){
    const a=l.p[i-1],b=l.p[i],d=l.at[i]-l.at[i-1],t=clamp(((q.x-a.x)*(b.x-a.x)+(q.y-a.y)*(b.y-a.y))/(d*d),0,1),n=Math.hypot(a.x+(b.x-a.x)*t-q.x,a.y+(b.y-a.y)*t-q.y);
    if(n<off){off=n;s=l.at[i-1]+d*t;}
  }
  return {s,off};
}

/** Still on its errand: it takes its turn however far away the party is. */
export const onBeat=(map,u)=>!!map?.beats?.[u.id]&&u.tvBeat?.phase!=='done';
/** Under way this turn: every step it takes counts as progress of the turn. */
export const marching=u=>u.tvBeat?.time>0&&!u.tvBeat.stands&&u.tvBeat.phase!=='done';

function faces(e,v,points,reach){
  const p=e.awarenessPoint(v);
  return points.some(q=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<=reach&&!e.sweepTerrain(p,q,.035));
}
const heroes=e=>e.heroesAlive().map(h=>e.awarenessPoint(h));
// Somebody right before it: it does not walk over people.
function barred(e,u,points,m){
  const p=e.awarenessPoint(u),v=u.tvHeading??{x:0,y:0};
  return points.some(q=>{const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);return d<WAY+u.r/m&&Math.abs(q.z-p.z)<2&&dx*v.x+dy*v.y>-.2*d;});
}

/** Whoever walks with it lets go of it when somebody comes too near. */
export function rouseCompany(e,map,points){
  const flags=e.b.honroState&&(e.b.honroState.flags??={});
  for(const [id,beat] of Object.entries(map.beats??{})){
    if(!beat.call||!flags||flags[beat.call])continue;
    const lead=e.unit(id);
    if(!alive(lead)||[lead,...Object.keys(beat.company??{}).map(k=>e.unit(k))].some(v=>alive(v)&&faces(e,v,points,beat.reach)))flags[beat.call]=true;
  }
}

function begin(e,u,map,beat,s,l,m){
  const held=Object.entries(beat.ties).filter(([id])=>alive(e.unit(id))).map(([,end])=>end);
  Object.assign(s,{round:e.b.round,time:0,still:0,stuck:s.stuck??0,stands:false,left:(s.phase==='home'?beat.homeStride:beat.stride)*m});
  if(s.phase==='tied'&&!held.length){
    // Nothing pulls any more. It sets out from wherever that found it.
    const at=e.walkOrigin(u),far=beat.home.map(id=>apart(at,seat(map,id))),leg=far.indexOf(Math.min(...far));
    const from=measure(l,at).s,back=Math.sign(from-measure(l,seat(map,beat.home[leg])).s)||1;
    Object.assign(s,{phase:'home',leg,left:beat.homeStride*m,
      trail:[8,4,0].map(d=>{const q=along(l,from+back*d*m);return [q.x,q.y];})});
    delete u.tvEscortPath;
  }
  if(s.phase!=='tied')return;
  s.stands=faces(e,u,heroes(e),beat.reach);
  const at=measure(l,e.walkOrigin(u)).s,edge=EDGE*m,slack=beat.slack*m;
  let low=edge,high=l.length-edge;
  if(held.length===1)held[0]?low=Math.max(low,l.length-slack):high=Math.min(high,slack);
  if(at>=high-m)s.way=-1;else if(at<=low+m)s.way=1;
  s.goal=s.way>0?Math.min(at+s.left,high):Math.max(at-s.left,low);
}

function finish(e,u,intent){u.moving=0;u.intent=intent;e.finishAction(false,u);return true;}
function home(e,u,s,beat){
  s.phase='done';delete s.trail;delete u.tvEscortPath;
  if(u.tvDuty)u.tvDuty.mission=beat.after??'hunt';
  if(beat.call)((e.b.honroState??={}).flags??={})[beat.call]=true;
  return finish(e,u,'제자리에 멎음');
}
// Those who walk with it keep their places on `l`, of which it has come to `own`.
function convoy(e,beat,l,own,place,budget,m){
  let busy=false;
  for(const [id,[ahead,aside]] of Object.entries(beat.company??{})){
    const v=e.unit(id);if(!alive(v)||v.tvDuty?.mission!=='wait')continue;
    const at=measure(l,e.walkOrigin(v)),gap=clamp(place(ahead*m),.4*m,l.length-.4*m)-at.s;
    if(Math.abs(gap)<.12*m){v.moving=0;continue;}
    busy=true;
    // Past it one walks beside it, and where there is no room on the line itself.
    const to=at.s+Math.sign(gap)*Math.min(.9*m,Math.abs(gap)),by=budget*Math.min(1.6,.8+Math.abs(gap)/m*.4);
    const side=Math.abs(at.s-own)<2*m?(aside<0?-1:1)*Math.max(PASS,Math.abs(aside)):aside;
    if(globalThis.HonroTopview.stride(e,v,along(l,to,side*m),by)<.01)globalThis.HonroTopview.stride(e,v,along(l,to),by);
  }
  return busy;
}

/** One tick of its turn. False when it has somebody to deal with, or is home. */
export function keepBeat(e,u,map){
  const beat=map?.beats?.[u.id];if(!beat)return false;
  const s=u.tvBeat??={phase:'tied',way:beat.way??1};
  if(s.phase==='done')return false;
  const product=globalThis.HonroTopview,m=e.combat3d.scale,l=ruler(map,beat),dt=e.simulationStep;
  if(s.round!==e.b.round)begin(e,u,map,beat,s,l,m);
  if(u.tvDuty)u.tvDuty.mission='hold';
  if(s.stands||(s.stands=barred(e,u,heroes(e),m)))return false;
  s.time+=dt;
  if(s.phase==='home'){
    const goal=seat(map,beat.home[s.leg]);
    if(apart(center(u),goal)<.4*m){
      delete u.tvEscortPath;
      return ++s.leg<beat.home.length||home(e,u,s,beat);
    }
    const budget=beat.homePace*m*dt,n=product.follow(e,u,goal,Math.min(s.left,budget)),at=e.walkOrigin(u),last=s.trail.at(-1);
    if(Math.hypot(at.x-last[0],at.y-last[1])>.5*m){s.trail.push([at.x,at.y]);if(s.trail.length>24)s.trail.shift();}
    const trail=measured(s.trail.map(([x,y])=>({x,y})));
    convoy(e,beat,trail,trail.length,d=>trail.length-Math.abs(d),budget,m);
    s.left-=n;if(n<.01)s.still+=dt;else s.still=s.stuck=0;
    if(s.still>STUCK&&++s.stuck>2)return home(e,u,s,beat);
    return s.left<=.5||s.still>STUCK?finish(e,u,'돌아가는 중'):true;
  }
  const own=measure(l,e.walkOrigin(u)),budget=beat.pace*m*dt,rest=(s.goal-own.s)*s.way;
  let busy=rest>.05*m;
  if(own.off>2*m){busy=true;if(product.follow(e,u,along(l,own.s),budget)<.01)s.still+=dt;}
  else if(busy)s.still=product.stride(e,u,along(l,own.s+s.way*Math.min(.9*m,rest)),budget)<.01?s.still+dt:0;
  if(convoy(e,beat,l,own.s,d=>own.s+s.way*d,budget,m))busy=true;
  return !busy||s.still>STUCK||s.time>beat.stride/beat.pace+SPARE?finish(e,u,'줄에 매여 오감'):true;
}
