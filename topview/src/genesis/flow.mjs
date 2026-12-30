// FLOW: a stretch of a chapter that is walked, not fought. The battle under it
// stands still and goes on from the same moment when the stretch is over: its
// round, who has acted, what is left of each stride. HPX moves every body and
// the journey keeps its steps. No browser is needed for anything in here.
import {flowSites} from './flow-places.mjs';

export const RUN=3.4;
const STROLL=1.5,CRUMB=.5,CRUMBS=480,PLAN_MS=1,PLAN_STEPS=1500,EAR=14;
const flat=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const alive=u=>!!u&&!u.dead&&u.hp>0;
const hero=u=>u.side===0&&alive(u)&&!u.summoned&&!u.enthrall&&!u.honroAlly&&!u.honroCivilian;
const names={archer:'설오',mage:'담허',knight:'휘겸',occultist:'소단'};

export const flowSite=b=>b?.honroJourney&&b.tvCteCampaign&&!b.honroCustom?flowSites[b.honroStage]??null:null;

/** Metres into the cave from its mouth. Negative in the open beyond it, null anywhere else. */
export function roadDepth(site,p){
  let best=null,walked=0;
  for(let i=1;i<site.road.length;i++){
    const [ax,ay,az]=site.road[i-1],[bx,by,bz]=site.road[i],dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);
    const t=clamp(((p.x-ax)*dx+(p.y-ay)*dy)/(len*len),0,1),off=Math.hypot(p.x-ax-dx*t,p.y-ay-dy*t);
    if((!best||off<best.off)&&Math.abs(p.z-az-(bz-az)*t)<3.4)best={off,s:walked+len*t};
    walked+=len;
  }
  const [mx,my]=site.road[0];
  if(p.z>site.floor&&(!best||best.s<.01))return -Math.max(.01,Math.hypot(p.x-mx,p.y-my));
  return best&&best.off<site.width?best.s:null;
}

/** Which way is inward, for the first look along the road. */
function inward(site,at){
  const s=roadDepth(site,at);
  if(!(s>0))return null;
  let walked=0;
  for(let i=1;i<site.road.length;i++){
    const a=site.road[i-1],b=site.road[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(s<=walked+len)return {x:(a[0]-b[0])/len,y:(a[1]-b[1])/len};
    walked+=len;
  }
  return null;
}

export class Flow{
  constructor(engine,site,space){
    Object.assign(this,{engine,site,space,scale:engine.combat3d.scale,time:0,trail:[],company:new Map(),legs:new Map(),talk:[],dwell:{},yaw:0,pitch:7,work:null});
  }
  get record(){return this.engine.b.honroJourney?.flow??null;}
  get on(){return !!this.record;}
  get walker(){return this.engine.active;}
  foot(u){return this.engine.worldBodies.get(u).position;}
  depth(u=this.walker){return roadDepth(this.site,this.foot(u));}
  get drained(){return !!this.engine.b.honroJourney.flags.drained;}

  // --- From turns to walking and back ---------------------------------------
  calm(){
    const e=this.engine,b=e.b;
    return b.phase==='aim'&&b.side===0&&!b.projectiles.length&&!b.volley&&!e.combatEnemies().length;
  }
  mayEnter(app){
    const e=this.engine,b=e.b,u=e.active,hs=b.honroState;
    if(b.phase!=='aim'||b.side!==0||!e.canAct()||!hero(u)||u.jumping||u.bound>0||!this.foot(u))return false;
    const depth=this.depth(u);
    // Standing in there is not enough: whoever has the turn has to go inward himself.
    const from=this.stood?.id===u.id&&this.stood.round===b.round?Math.max(this.stood.from,depth??Infinity):depth??Infinity;
    this.stood={id:u.id,round:b.round,from};
    if(depth===null||depth>this.site.enter||from-depth<1.2)return false;
    if(app&&(app.dialogue||app.charging||!app.canInput()||app.scene?.priorityCamera))return false;
    return !hs?.storyQueue?.length&&!hs?.pendingFlow&&this.calm();
  }
  enter(){
    const e=this.engine,b=e.b,by=e.active,at=this.foot(by),{reach,danger,walker:lead}=this.site;
    const foes=b.units.filter(u=>u.side===1&&alive(u)&&!u.honroCivilian).map(u=>this.foot(u));
    const party=b.units.filter(u=>hero(u)&&!(u.bound>0)&&(u===by||flat(this.foot(u),at)<=reach&&!foes.some(f=>flat(f,this.foot(u))<danger)));
    // Nobody takes over from the far end of the field.
    const walker=party.find(u=>u.cls===lead&&(flat(this.foot(u),at)<=this.site.near||(this.depth(u)??Infinity)<=this.site.enter))??by,units={};
    for(const u of party){
      units[u.id]={left:u.moveLeft,acted:!!u.acted,...(u.equipmentState?.jumpCycle!==undefined?{jumped:u.equipmentState.jumpCycle}:{})};
      u.acted=false;delete u.tvPath;
    }
    e.stance?.leaveAim?.(by);
    b.tvMoveLocked=false;
    b.honroJourney.flow={v:1,round:b.round,active:by.id,walker:walker.id,units};
    b.active=walker.id;
    this.begin();
    return {by,walker,party};
  }
  /** Also after a save has been read: only what is on the field is needed. */
  begin(){
    const {walker}=this;
    this.time=0;this.trail=[];this.company.clear();this.talk=[];this.dwell={};this.work=null;this.speaking=null;this.out=null;
    this.nearest=this.near=this.away=undefined;this.homing=this.idle=0;
    if(this.record.kept)this.talk.push({...this.record.kept,rows:this.record.kept.rows.slice(),lines:null,since:null});
    const h={x:Math.cos(walker.angle*Math.PI/180),y:-Math.sin(walker.angle*Math.PI/180)},road=inward(this.site,this.foot(walker));
    // Behind his back; whoever was looking elsewhere looks up the road first.
    const v=road&&h.x*road.x+h.y*road.y<.3?road:h;
    this.yaw=Math.atan2(-v.x,-v.y);this.pitch=7;this.begun=this.record;
    for(const id of Object.keys(this.record.units)){
      const u=this.engine.unit(id);
      if(u&&u!==walker&&alive(u))this.company.set(u,{u,manner:this.site.company[u.cls]??this.site.company.mage,state:'trail',at:0,seat:0,leisure:-1});
    }
  }
  leave(){
    const e=this.engine,b=e.b,f=this.record;
    if(!f)return;
    for(const [id,row] of Object.entries(f.units)){
      const u=e.unit(id);if(!u)continue;
      u.moveLeft=row.left;u.acted=row.acted;delete u.tvPath;
      if(u.equipmentState){if(row.jumped===undefined)delete u.equipmentState.jumpCycle;else u.equipmentState.jumpCycle=row.jumped;}
    }
    // Coming to a stand still belongs to the walk.
    this.coast={left:.8,rows:Object.entries(f.units).filter(([id])=>id!==f.walker).map(([id,row])=>[e.unit(id),row.left]).filter(([u])=>u)};
    delete b.honroJourney.flow;
    // Whoever was at it when the walk began goes on; fallen meanwhile, the next who can.
    const next=[e.unit(f.active),...b.units].find(u=>u&&hero(u)&&!u.acted);
    if(next)b.active=next.id;
    this.stood=null;this.begun=null;this.work=null;this.speaking=null;this.talk=[];this.company.clear();
  }
  /** Before the bodies move. Returns 'enter' or 'leave' on the tick it changes. */
  step(dt,app){
    if(this.coast){
      for(const [u,left] of this.coast.rows)if(!u.jumping&&(u!==this.engine.active||!this.moving))u.moveLeft=Math.max(u.moveLeft,left);
      if((this.coast.left-=dt)<=0||this.on)this.coast=null;
    }
    const e=this.engine;
    if(!this.on){
      if(e.counter%4||!this.mayEnter(app))return null;
      this.entered=this.enter();
      return 'enter';
    }
    if(this.begun!==this.record)this.begin();
    if(app?.dialogue)return null;
    this.time+=dt;
    const u=this.walker,here=this.foot(u),depth=this.depth(u),f=this.record,{enter,leave,last,road}=this.site;
    for(const id of Object.keys(f.units)){const v=e.unit(id);if(v)v.moveLeft=e.movementCapacity(v);}
    if(!alive(u)||e.counter%15===0&&!this.calm()){this.leave();return 'leave';}
    const foot=road.at(-1),away=Math.hypot(here.x-foot[0],here.y-foot[1]);
    if(!f.inside){
      this.nearest=Math.min(this.nearest??Infinity,away);
      if(depth!==null&&depth<=enter)f.inside=true;
      else if(depth===null&&away>this.nearest+4){this.leave();return 'leave';}
    }else if(depth===null&&u.hpx?.ground||depth>=leave&&!u.jumping&&(depth>=last||this.together())){this.leave();return 'leave';}
    this.crumb(here);
    this.keepCompany(dt,here,depth);
    this.turnHand(dt,here);
    return null;
  }
  together(){
    const at=this.foot(this.walker);
    return [...this.company.values()].every(g=>!alive(g.u)||flat(this.foot(g.u),at)<g.manner.lag*.5+2.5&&flat(this.foot(g.u),at)>.7);
  }

  look(yaw,pitch){
    this.yaw-=yaw*Math.PI/180;this.pitch=clamp(this.pitch-pitch*.7,-50,58);
  }

  // --- Feet -----------------------------------------------------------------
  /** Pixels a second for whoever walks here, or null for the ordinary pace. */
  pace(u){return this.on?(u===this.walker?RUN:this.company.get(u)?.pace??STROLL)*this.scale:null;}
  drive(g,to,pace,dt,last){
    const p=this.engine.combat3d.toLegacy(this.foot(g.u)),q=this.engine.combat3d.toLegacy(to);
    g.pace=pace;
    return this.engine.walkVector(g.u,q.x-p.x,q.y-p.y,dt,q,!!last);
  }
  crumb(p){
    const last=this.trail.at(-1),ground=this.walker.hpx?.ground;
    if(!ground||last&&flat(last,p)<CRUMB)return;
    // Never at rest for minutes on end: a slip is taken back to the last firm
    // steps of the walk, not to where he last stood still.
    const back=this.trail.at(-2);
    if(ground.normal.z>=.8&&back?.firm)this.walker.hpx.safe={x:back.x,y:back.y,z:back.z};
    this.trail.push({x:p.x,y:p.y,z:p.z,firm:ground.normal.z>=.8});
    if(this.trail.length>CRUMBS){this.trail.shift();for(const g of this.company.values())if(g.crumb>0)g.crumb--;}
  }

  // --- Company --------------------------------------------------------------
  keepCompany(dt,here,depth){
    const outside=depth!==null&&depth<0&&!this.turnsBack(dt,depth);
    if(outside){this.out??=this.time;this.away=null;}
    else{if(this.out!==null)this.away??=this.time;if(depth>3)this.out=null;}
    const near=outside?this.placeNear(here):null;
    for(const id of Object.keys(this.dwell))if(id!==near)delete this.dwell[id];
    if(near)this.dwell[near]=(this.dwell[near]??0)+dt;
    if(this.drained&&!this.talk.length&&!this.speaking)this.idle=(this.idle??0)+dt;else this.idle=0;
    this.planned=false;
    if(!outside)this.closeUp(here,depth);
    for(const g of this.company.values()){
      if(!alive(g.u)){this.company.delete(g.u);continue;}
      const at=this.foot(g.u),mine=this.depth(g.u),mineOut=mine!==null&&mine<0;
      if(outside)this.abroad(g,at,mine,mineOut,near,here);
      else this.onRoad(g,at,mineOut);
      this.walkGuest(g,at,here,dt,outside,mine);
      this.sit(g,dt);
    }
    if(!this.planned)this.prepare();
  }
  // Done up here and on the way to the cave: nobody has to be called twice.
  turnsBack(dt,depth){
    const d=-depth,to=this.near===undefined?0:this.near-d;this.near=d;
    if(!this.drained||d>15){this.homing=0;return false;}
    if(d<11&&to>.02)this.homing=(this.homing??0)+dt;
    return this.homing>.7;
  }
  // Who is far behind in the dark, where no eye reaches, has walked faster than
  // anyone saw: he is let in again on the walker's own steps, still out of sight.
  closeUp(here,depth){
    const e=this.engine,{trail}=this;
    if(!(depth>12)||e.counter%10||trail.length<50)return;
    const eye={...here,z:here.z+1.5},lens={x:here.x+Math.sin(this.yaw)*4,y:here.y+Math.cos(this.yaw)*4,z:here.z+2.2};
    const hidden=p=>[eye,lens].every(from=>!!e.sweepTerrain(from,{x:p.x,y:p.y,z:p.z+1.2},0));
    for(const g of this.company.values()){
      const at=this.foot(g.u),mine=this.depth(g.u),behind=mine===null?0:depth-mine;
      if(behind<24||g.u.jumping||!hidden(at))continue;
      for(let i=trail.length-30;i>0&&i>trail.length-90;i-=3){
        const p=trail[i];
        if(!hidden(p)||flat(p,here)<9||[...this.company.values()].some(o=>o!==g&&flat(this.foot(o.u),p)<1))continue;
        if(!e.placeWorldActor(g.u,{xyz:{x:p.x,y:p.y,z:p.z}},true))continue;
        this.join(g);g.crumb=i;
        break;
      }
      return;
    }
  }
  placeNear(p){
    let best=null,far=Infinity;
    for(const [id,q] of Object.entries(this.site.places)){
      if(!q.at)continue;
      const d=Math.hypot(p.x-q.at[0],p.y-q.at[1]);
      if(d<q.radius&&d<far){best=id;far=d;}
    }
    return best;
  }
  // The walker is out in the open.
  abroad(g,at,mine,mineOut,near,here){
    const {manner}=g;
    if(g.state==='trail'){
      // The first look at the place belongs to whoever came out first.
      if(!mineOut&&(mine===null||mine>manner.hold)&&this.time-this.out<manner.emerge+6)return;
      if(!mineOut&&this.time-this.out<manner.emerge)return;
      this.send(g,near&&manner.join[near]!==undefined&&near!=='wheel'?near:'rock');
      return;
    }
    if(g.homeward){g.homeward=false;this.send(g,'rock');return;}
    if(this.free()){
      // Time of one's own: nobody walks after anybody.
      if(g.leisure<0||g.state==='stay'&&this.time-g.at>g.stay){
        g.leisure=(g.leisure+1)%manner.leisure.length;
        const [place,seconds]=manner.leisure[g.leisure];
        g.stay=seconds;
        if(place!==g.place||g.state!=='stay')this.send(g,place);else g.at=this.time;
      }
      return;
    }
    if(near&&near!==g.place&&(this.dwell[near]??0)>=(manner.join[near]??Infinity)){this.send(g,near);return;}
    const asks=this.talk.some(t=>t.open&&t.rows.some(([who])=>who===names[g.u.cls]));
    if(asks&&g.state==='stay'&&flat(at,here)>9)g.alone=6;
    else g.alone=flat(at,here)>17?(g.alone??0)+1/30:0;
    if(!near&&g.alone>5&&g.state==='stay'){
      g.alone=0;
      const next=Object.entries(this.site.places).filter(([id,q])=>q.at&&manner.join[id]!==undefined)
        .sort(([,a],[,b])=>Math.hypot(here.x-a.at[0],here.y-a.at[1])-Math.hypot(here.x-b.at[0],here.y-b.at[1]))[0]?.[0];
      if(next&&next!==g.place)this.send(g,next);
    }
  }
  free(){return this.drained&&this.idle>4;}
  // The walker is in the rock: everybody comes along, each from where they are.
  onRoad(g,at,mineOut){
    g.leisure=-1;
    if(g.state==='trail'||g.homeward)return;
    if(mineOut&&this.time-(this.away??this.time)<g.manner.back)return;
    if(!mineOut){this.join(g);return;}
    g.homeward=true;
    const last=g.manner.last;
    if(last&&flat(at,{x:this.site.road[0][0],y:this.site.road[0][1]})>9){this.send(g,last[0]);g.linger=last[1];}
    else this.send(g,null);
  }
  join(g){Object.assign(g,{state:'trail',homeward:false,place:null,crumb:-1,path:null,steps:null,linger:0});}
  send(g,place){
    const spot=place?this.site.places[place].spots[g.u.cls]:null;
    if(place&&!spot)return false;
    Object.assign(g,{state:'walk',place,spot,path:null,steps:null,tries:0,linger:0,from:null,at:this.time});
    return true;
  }
  walkGuest(g,at,here,dt,outside,mine){
    if(g.state==='trail'){this.follow(g,at,here,dt,outside,mine);return;}
    if(g.state==='walk'){
      if(!g.path){
        if(!this.planned){this.planned=true;this.plan(g,at);}
        return;
      }
      while(g.path.length>1&&flat(g.path[0],at)<.38)g.path.shift();
      const [to]=g.path,left=to?flat(to,at):0,last=g.path.length<2;
      if(!to||last&&left<(g.homeward?.6:.14)){this.arrive(g);return;}
      if(g.goal!==to||left<g.best-.02){g.goal=to;g.best=left;g.moved=this.time;}
      else if(this.time-g.moved>1.3){
        // Held up: look again from here, and after that be content with the spot.
        g.path=null;g.steps=null;
        if(++g.tries>2)this.arrive(g);
        return;
      }
      const far=flat(at,here),behind=g.homeward?far>9?RUN*1.25:RUN*1.04:g.leisure>=0?STROLL*1.2:far>12?RUN:g.manner.pace;
      this.drive(g,to,last&&left<1.2?Math.max(1,behind*left/1.2):behind,dt,last);
      return;
    }
    if(this.yieldTo(g,at,here,dt))return;
    if(g.homeward&&this.time-g.at>(g.linger||0)){this.send(g,null);g.homeward=true;return;}
    const look=this.speaking&&this.speaking.who!==names[g.u.cls]&&flat(at,here)<8&&!g.seat?here:g.spot?.look;
    if(look&&this.time-g.at>.3)this.gaze(g.u,at,look,dt);
  }
  arrive(g){
    if(g.homeward&&!g.place){this.join(g);return;}
    Object.assign(g,{state:'stay',at:this.time,path:null,steps:null,stirred:false});
  }
  follow(g,at,here,dt,outside,mine){
    const {trail}=this;
    if(!trail.length)return;
    // The latest of the walker's own steps that is beside him: loops are cut short.
    let i=g.crumb??-1;
    for(let k=trail.length-1;k>i;k--)if(flat(trail[k],at)<.75&&Math.abs(trail[k].z-at.z)<1){i=k;break;}
    g.crumb=i;
    if(i<0){
      // Not on that road yet: the way to where it begins.
      if(!g.path){if(!this.planned){this.planned=true;this.plan(g,at,trail[0]);}return;}
      while(g.path.length&&flat(g.path[0],at)<.38)g.path.shift();
      if(!g.path.length){g.path=null;return;}
      this.drive(g,g.path[0],RUN*1.06,dt,false);
      return;
    }
    g.path=g.steps=null;
    const ahead=(trail.length-1-i)*CRUMB+flat(trail.at(-1),here),home=!outside&&this.drained,lag=g.manner.lag*(home?.5:1)+.35*Math.sin(this.time*.23+g.manner.lag);
    // While the walker takes in what is outside, they stay in the dark.
    const waits=outside&&mine!==null&&mine<=g.manner.hold;
    const want=waits?0:ahead-lag;
    if(want<(g.afoot?.15:1)){g.afoot=false;this.yieldTo(g,at,here,dt);return;}
    g.afoot=true;
    const next=trail[Math.min(trail.length-1,i+2)];
    this.drive(g,next,want>8||home&&want>3?RUN*1.45:want>5||home&&want>1?RUN*1.2:clamp(RUN*want/1.6,1.2,RUN*1.04),dt,false);
  }
  // Someone standing gives way to whoever walks into him, to the side he is on.
  yieldTo(g,at,here,dt){
    const d=flat(at,here),coming=this.moving&&d<1.5&&(d-(g.away??d))<-.004;
    g.away=d;
    if(d>.7&&!coming||!g.u.hpx?.ground)return false;
    const e=this.engine,n=d>.02?{x:(at.x-here.x)/d,y:(at.y-here.y)/d}:{x:1,y:0};
    const h=this.walker.tvHeading,side=h&&h.x*n.y-h.y*n.x<0?-1:1;
    for(const a of coming?[1.1*side,1.5*side,-1.3*side,.5*side,0]:[0,.8,-.8,1.5,-1.5]){
      const c=Math.cos(a),s=Math.sin(a),x=n.x*c-n.y*s,y=n.x*s+n.y*c,to={x:at.x+x*.75,y:at.y+y*.75,z:at.z};
      const floor=e.combat3d.support(to.x,to.y,at.z+.4);
      if(!floor||Math.abs(floor.z-at.z)>.35)continue;
      this.drive(g,to,RUN*.75,dt,false);
      g.at=this.time;g.stirred=true;
      return true;
    }
    return false;
  }
  gaze(u,at,look,dt){
    const h=u.tvHeading??{x:1,y:0},from=Math.atan2(h.y,h.x),turn=arc(from,Math.atan2(look.y-at.y,look.x-at.x));
    if(Math.abs(turn)<.02)return;
    const to=from+Math.sign(turn)*Math.min(Math.abs(turn),2.6*dt);
    this.engine.face(u,Math.cos(to),Math.sin(to));
  }
  sit(g,dt){
    const down=g.state==='stay'&&g.spot?.sits&&!g.stirred&&this.time-g.at>1.1;
    g.seat=clamp(g.seat+(down?dt/.9:-dt/.35),0,1);
  }
  resting(u){
    const t=this.company.get(u)?.seat;
    return t?{rest:.82*t*t*(3-2*t),seated:true}:null;
  }

  // --- Ways -----------------------------------------------------------------
  plan(g,at,to){
    const {chain}=this.site;
    if(!g.steps){
      g.sought=0;
      const goal=to??(g.spot?{x:g.spot.at[0],y:g.spot.at[1]}:{x:chain[0][1]+1.4,y:chain[0][2]+1.2});
      g.steps=to?this.way(g.u,at,goal):this.journey(g.u,{...at},goal,g.spot?this.site.places[g.place].node:'mouth');
    }
    const until=performance.now()+PLAN_MS;
    let next;
    do next=g.steps.next();while(!next.done&&++g.sought<PLAN_STEPS&&performance.now()<until);
    if(!next.done&&g.sought<PLAN_STEPS)return;
    g.steps=null;g.path=next.done?next.value:[];g.best=Infinity;g.goal=null;g.moved=this.time;
    if(!g.path.length&&!to)this.arrive(g);
  }
  floor(p){
    const e=this.engine,f=e.combat3d.support(p.x,p.y,Number.isFinite(p.z)?p.z+.6:Infinity);
    return {x:p.x,y:p.y,z:f?.z??p.z,surfaceId:f?.surfaceId};
  }
  straight(a,b){return !!this.engine.combat3d.movement?.walk(a,{x:b.x,y:b.y},.24,{bodyHeight:1.76,bodyRadius:.24}).complete;}
  *way(u,from,to){
    const w=this.engine.combat3d,a=this.floor(from),b=this.floor(to);
    if(this.straight(a,b))return [b];
    const legacy=p=>({...w.toLegacy(p),z:p.z,surfaceId:p.surfaceId});
    const plan=yield* this.space.planSteps(legacy(a),legacy(b),u.r,Infinity,null,{...this.engine.walkClearance?.(u),ignoreSlope:false});
    return plan.points.map(p=>({...w.toWorld(p.x,p.y,0,p.surfaceId,Number.isFinite(p.z)?p.z+.01:Infinity)}));
  }
  // Neighbouring places are a way worked out once, in whatever time is left over.
  *leg(u,i,j){
    const [a,b]=i<j?[i,j]:[j,i],key=a+'>'+b;
    if(!this.legs.has(key)){
      const at=k=>({x:this.site.chain[k][1],y:this.site.chain[k][2]});
      this.legs.set(key,yield* this.way(u,at(a),at(b)));
    }
    const row=this.legs.get(key),start=this.floor({x:this.site.chain[a][1],y:this.site.chain[a][2]});
    return i<j?row:[...row.slice(0,-1).reverse(),start];
  }
  *journey(u,from,to,node){
    const {chain}=this.site,goal=chain.findIndex(c=>c[0]===node);
    if(flat(from,to)<8){const near=yield* this.way(u,from,to);if(near.length)return near;}
    let i=0,far=Infinity;
    for(const [k,[,x,y]] of chain.entries()){const d=Math.hypot(from.x-x,from.y-y);if(d<far){far=d;i=k;}}
    // Whoever sees the next place goes there; nobody turns back for the nearest one.
    const step=Math.sign(goal-i),next=step&&this.floor({x:chain[i+step][1],y:chain[i+step][2]});
    let path=[];
    if(next&&this.straight(this.floor(from),next)){path=[next];i+=step;}
    else path=yield* this.way(u,from,{x:chain[i][1],y:chain[i][2]});
    while(i!==goal){path=[...path,...yield* this.leg(u,i,i+Math.sign(goal-i))];i+=Math.sign(goal-i);}
    return [...path,...yield* this.way(u,{x:chain[goal][1],y:chain[goal][2]},to)];
  }
  /** Ways between the places, worked out while everybody is still in the cave. */
  prepare(){
    if(this.ready)return;
    this.preparing??=(function*(flow){for(let i=1;i<flow.site.chain.length;i++)yield* flow.leg(flow.walker,i-1,i);})(this);
    const until=performance.now()+PLAN_MS;
    let next;
    do next=this.preparing.next();while(!next.done&&performance.now()<until);
    if(next.done)this.ready=true;
  }

  // --- Hands ----------------------------------------------------------------
  /** A thing that is turned by hand takes as long as it takes. True while it has the hand. */
  begins(marker,done){
    const hand=this.on&&this.site.hands?.[marker.id];
    if(!hand)return false;
    if(!this.work)this.work={id:marker.id,at:hand.at,stand:hand.stand,steps:2.5,left:hand.seconds,seconds:hand.seconds,done};
    return true;
  }
  turned(id){return this.work?.id===id?1-this.work.left/this.work.seconds:0;}
  turnHand(dt,here){
    const {work,walker:u}=this;
    if(!work)return;
    // Whoever walks off has let go.
    if(this.moving||u.jumping){this.work=null;return;}
    // The last steps to it, as far as the ground lets him.
    const to=work.stand,far=to?flat(here,to):0;
    if(far>.3&&(work.steps-=dt)>0){
      this.engine.moveVector((to.x-here.x)*this.scale,(to.y-here.y)*this.scale,dt);
      return;
    }
    this.gaze(u,here,work.at,dt*1.6);
    work.left-=dt;
    if(work.left>0)return;
    this.work=null;work.done();
  }

  /** Work is done where the walk leads, not on the way there: a finished turn gets no second pair of hands. */
  reaches(){return !this.on||this.depth()<0;}

  // --- Words ----------------------------------------------------------------
  /** Rules of the journey that have to wait for the right step of the walker. */
  holds(rule){
    const deep=this.on&&this.site.inward?.[rule];
    if(!deep)return false;
    const d=this.depth();
    return !(d!==null&&d>=deep);
  }
  say(lines){
    if(!this.on||!lines?.length)return false;
    const key=/act2-\d+-(?:events\.)?([^:]+)/.exec(lines[0][2]?.storyId??'')?.[1],how=this.site.words[key]??{patience:10};
    const rows=lines.filter(([who])=>!how.unsaid?.includes(who));
    if(how.heard){this.talk.push({rows:[],heard:how.heard,lines,since:this.time,patience:2});return true;}
    // Something has happened since: what was still to be said belongs to before it.
    if(how.overtakes)this.talk=this.talk.filter(t=>t.heard||t.started!==undefined);
    let from=0;
    for(const to of [...how.split??[],rows.length]){
      if(to>from){
        const t={key,rows:rows.slice(from,to),lines,since:null,patience:how.patience??10};
        // A question waits for whoever asks it, also over a reload, as long as one is still out there.
        if(how.asks===from){t.patience=Infinity;t.open=true;this.record.kept={key,rows:t.rows.slice(),open:true,patience:9e9};}
        this.talk.push(t);
      }
      from=to;
    }
    return true;
  }
  /** Is this voice near enough to be part of a conversation right now? */
  within(who){
    const cls=Object.keys(names).find(k=>names[k]===who),u=this.engine.b.units.find(v=>v.cls===cls&&hero(v));
    if(!cls)return true;
    if(!u)return null;
    if(u===this.walker)return true;
    const a=this.foot(u),b=this.foot(this.walker),depth=this.depth(),own=this.depth(u);
    // Through a wall of rock, or from the other end of the place, nobody is heard.
    return flat(a,b)<EAR&&(depth<0)===(own<0)&&(!this.company.has(u)||this.company.get(u).state!=='trail'||depth>=0);
  }
  /** Seconds to read a row; the page decides. Returns the row that is being said. */
  voice(reading){
    const now=this.time;
    if(this.speaking){
      if(now<this.speaking.until)return this.speaking;
      this.speaking=null;this.pause=now+.45;
    }
    while(this.talk.length){
      const t=this.talk[0];
      t.since??=now;
      if(t.heard){this.talk.shift();return this.speaking={heard:t.heard,spoken:t.lines[0],lines:t.lines,until:now+3};}
      // Nobody answers what was not asked.
      if(t.open&&t.started===undefined&&(!(this.depth()<0)||this.within(t.rows[0]?.[0])===null)){this.talk.shift();delete this.record.kept;continue;}
      if(!t.rows.length||t.rows.some(([who])=>this.within(who)===null)&&t.started===undefined&&!(t.rows=t.rows.filter(([who])=>this.within(who)!==null)).length){this.talk.shift();continue;}
      if(now<(this.pause??0))return null;
      const row=t.rows[0],near=t.started===undefined?t.rows.every(([who])=>this.within(who)):this.within(row[0]);
      if(!near){
        // Said late it would be about something else.
        if(now-t.since>t.patience||t.started!==undefined&&now-t.started>8){this.talk.shift();continue;}
        return null;
      }
      if(t.open)delete this.record.kept;
      t.rows.shift();t.started=now;
      const first=!t.told;t.told=true;
      return this.speaking={who:row[0],row,id:`${t.key}:${row[1]}`,until:now+reading(row),lines:first?t.lines:null};
    }
    return null;
  }
}
