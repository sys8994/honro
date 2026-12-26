// Realtime exploration: one person on foot, no turns, no budget.
// The rule owns movement, exchange and company. HPX still moves every body and
// the scene still draws it; nothing here needs a browser.
export const RUN=3.4,STROLL=1.5,EXPLORE_STEP=1/60;
const COMPANY_PACE=1.95;
// The solver pays for every step out of this and is refilled before the next.
const PURSE=1e6;
const CRUMB=.5,CRUMBS=120;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const flat=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

// `places`: where the others may join, {id,at:{x,y,z},radius,after:[s,…],spots:{cls:{x,y,z,look,sits}}}
// `seen(world)`: is a person standing there in the picture? Headless: never.
export class Exploration {
  constructor(engine,{heroes,places=[],seen=()=>false,onSwitch}){
    Object.assign(this,{engine,heroes,places,seen,onSwitch});
    this.scale=engine.combat3d.scale;
    this.input={x:0,y:0,stroll:false};
    this.jumpWanted=0;this.time=0;this.trail=[];
    this.dwell=new Map();this.company=new Map();this.sitting=new Map();
    for(const u of heroes)if(u!==engine.active)u.honroVisualOnly=true;
    // This walk has no fight in it: no skill, turn, harm or end.
    engine.noncombatWalk=()=>true;
    engine.hurt=()=>0;
    engine.checkEnd=()=>false;
    engine.tick=dt=>this.tick(dt);
  }
  get active(){return this.engine.active;}
  foot(u=this.active){return this.engine.worldBodies.get(u).position;}
  jump(){this.jumpWanted=this.time+.15;}

  tick(dt=EXPLORE_STEP){
    const e=this.engine,b=e.b,u=this.active,{x,y,stroll}=this.input,push=Math.min(1,Math.hypot(x,y));
    this.time+=dt;
    for(const hero of this.heroes){hero.moveLeft=PURSE;hero.hp=hero.maxHp;hero.walkSpeed=RUN*this.scale;}
    if(push>.01){
      u.walkSpeed=(stroll?Math.min(STROLL,RUN*push):RUN*push)*this.scale;
      e.walkVector(u,x,y,dt);
    }
    // A press just before the ground is a jump on landing.
    if(this.jumpWanted>this.time&&e.worldBodies.jump(u))this.jumpWanted=0;
    this.keepCompany(dt);
    this.rest(dt);
    e.counter++;b.turnAge+=dt;
    e.stepUnits(dt);
    this.leaveCrumb();
  }
  leaveCrumb(){
    const {ground,position:p}=this.active.hpx,last=this.trail.at(-1);
    if(!ground||last&&flat(last,p)<CRUMB)return;
    this.trail.push({...p,surfaceId:ground.surfaceId});
    if(this.trail.length>CRUMBS)this.trail.shift();
  }

  // --- Exchange ------------------------------------------------------------
  // Nobody is ever drawn twice and nobody in the picture vanishes from it:
  // someone standing in sight is taken where he stands, anyone else steps in
  // here. Input, gaze and motion belong to the player and are not touched.
  switchTo(cls){
    const from=this.active,to=this.heroes.find(u=>u.cls===cls);
    if(!to||to===from)return false;
    const guest=this.company.get(to);
    const step=!!guest&&(flat(this.foot(to),this.foot())<9||this.seen(this.foot(to)));
    if(guest)this.company.delete(to);
    if(step){
      this.engine.b.active=to.id;
      this.company.set(from,{state:'stay',place:guest.place,at:this.time,look:guest.look});
      this.trail.length=0;
    }else{
      delete to.hpx;
      this.sitting.delete(to);
      this.engine.worldBodies.handOver(from,to);
      delete to.honroVisualOnly;from.honroVisualOnly=true;
      this.engine.b.active=to.id;
    }
    this.onSwitch?.({from,to,step});
    return true;
  }

  // --- Company -------------------------------------------------------------
  keepCompany(dt){
    const here=this.foot();
    for(const place of this.places){
      const near=flat(here,place.at)<place.radius&&Math.abs(here.z-place.at.z)<3;
      const stayed=near?(this.dwell.get(place)??0)+dt:0;
      this.dwell.set(place,stayed);
      if(!near||!this.trail.length)continue;
      const present=[...this.company.values()].filter(g=>g.place===place).length;
      const wait=place.after[present];
      if(wait===undefined||stayed<wait||this.time<(this.nextGuest??0))continue;
      const cls=place.order.find(cls=>cls!==this.active.cls&&!this.company.has(this.heroes.find(u=>u.cls===cls)));
      const u=this.heroes.find(u=>u.cls===cls);
      if(u&&this.invite(u,place))this.nextGuest=this.time+4;
      else this.nextGuest=this.time+1;
    }
    for(const [u,guest] of this.company)this.accompany(u,guest,dt,here);
  }
  // From the road the player came by, out of the picture and within earshot.
  invite(u,place){
    const e=this.engine,here=this.foot(),spot=place.spots[u.cls];
    let start=-1;
    for(let i=this.trail.length-1;spot&&i>=0;i--){
      const p=this.trail[i],d=flat(p,here);
      if(d<7)continue;
      if(d>24)break;
      if(!this.seen(p)){start=i;break;}
    }
    if(start<0)return false;
    // The player's own steps are a road that holds. Leave it where it comes
    // nearest to the place; only those last metres are looked for.
    const from=this.trail[start];
    let leave=start;
    for(let i=start+1;i<this.trail.length;i++)if(flat(this.trail[i],spot)<flat(this.trail[leave],spot))leave=i;
    const legacy=p=>({...e.combat3d.toLegacy(p),z:p.z});
    delete u.honroVisualOnly;delete u.hpx;
    e.placeWorldActor(u,{xyz:{x:from.x,y:from.y,z:from.z}},true);
    e.face(u,here.x-from.x,here.y-from.y);
    this.company.set(u,{state:'walk',place,spot,look:spot.look,at:this.time,best:Infinity,
      path:this.trail.slice(start+1,leave+1).filter((_,i,all)=>i%2||i===all.length-1).map(legacy)});
    return true;
  }
  // Straight there when nothing is in the way, else a road looked for over
  // several steps, never in one frame.
  plan(u,to,guest){
    const world=this.engine.combat3d,floor=world.support(to.x,to.y,to.z);
    const goal={...world.toLegacy(to),z:floor.z,surfaceId:floor.surfaceId};
    if(!guest.steps){
      if(world.movement?.walk(this.foot(u),{x:to.x,y:to.y},.24,{bodyHeight:1.76,bodyRadius:.24}).complete)return [goal];
      guest.steps=this.engine.walkRouteSteps(u,goal,Infinity,Infinity);
    }
    const until=performance.now()+1;
    let next;
    do next=guest.steps.next();while(!next.done&&performance.now()<until);
    if(!next.done)return null;
    delete guest.steps;
    return next.value;
  }
  accompany(u,guest,dt,here){
    const e=this.engine,at=this.foot(u),away=flat(at,here);
    // Out of the picture and left behind, he goes his own way.
    guest.gone=away>12&&!this.seen(at)?(guest.gone??0)+dt:0;
    if(guest.gone>1.5||at.z<guest.place.at.z-6&&!this.seen(at)){this.dismiss(u);return;}
    if(guest.state==='plan'){
      const path=this.plan(u,guest.spot,guest);
      if(!path)return;
      guest.last=true;guest.path=path;guest.best=Infinity;guest.at=this.time;
      if(path.length)guest.state='walk';else this.settle(guest);
      return;
    }
    if(guest.state==='walk'){
      const p=e.combat3d.toLegacy(at);
      while(guest.path.length>1&&Math.hypot(guest.path[0].x-p.x,guest.path[0].y-p.y)<.3*this.scale)guest.path.shift();
      if(!guest.path.length){guest.state='plan';return;}
      const [to]=guest.path,left=Math.hypot(to.x-p.x,to.y-p.y);
      const final=guest.last&&guest.path.length===1,occupied=final&&flat(here,guest.spot)<.8;
      if(!guest.last&&guest.path.length===1&&left<.3*this.scale){guest.state='plan';return;}
      if(left<.12*this.scale&&final||occupied&&left<1.1*this.scale){this.settle(guest);return;}
      if(left<guest.best-2||guest.goal!==to){guest.best=left;guest.goal=to;guest.at=this.time;}
      else if(this.time-guest.at>1.2){this.settle(guest);return;}
      u.walkSpeed=COMPANY_PACE*this.scale;
      e.walkVector(u,to.x-p.x,to.y-p.y,dt,to,final);
      return;
    }
    // He gives way to whoever walks into him and never stands in the road.
    if(away<.52&&u.hpx.ground){
      const n=away>.02?{x:(at.x-here.x)/away,y:(at.y-here.y)/away}:{x:1,y:0};
      for(const a of [0,.8,-.8,1.5,-1.5]){
        const c=Math.cos(a),s=Math.sin(a),x=n.x*c-n.y*s,y=n.x*s+n.y*c;
        const floor=e.combat3d.support(at.x+x*.7,at.y+y*.7,at.z+.4);
        if(!floor||Math.abs(floor.z-at.z)>.3)continue;
        u.walkSpeed=STROLL*this.scale;
        e.walkVector(u,x,y,dt);
        guest.at=this.time;guest.moved=true;
        break;
      }
      return;
    }
    if(guest.look&&this.time-guest.at>.35&&!u.jumping)this.gaze(u,at,guest.look,dt);
  }
  settle(guest){guest.state='stay';guest.at=this.time;delete guest.path;guest.arrived=true;}
  gaze(u,at,look,dt){
    const heading=u.tvHeading??{x:1,y:0},from=Math.atan2(heading.y,heading.x);
    const arc=turn(from,Math.atan2(look.y-at.y,look.x-at.x));
    if(Math.abs(arc)<.01)return;
    const to=from+Math.sign(arc)*Math.min(Math.abs(arc),2.6*dt);
    this.engine.face(u,Math.cos(to),Math.sin(to));
  }
  dismiss(u){
    this.company.delete(u);this.sitting.delete(u);
    u.honroVisualOnly=true;delete u.hpx;
  }
  // How far down someone sits who has come to rest here: down slowly, up at
  // once when he is taken or pushed, wherever he goes next.
  rest(dt){
    for(const u of this.heroes){
      const guest=this.company.get(u),was=this.sitting.get(u)??0;
      const down=guest?.state==='stay'&&guest.arrived&&!guest.moved&&guest.spot.sits&&this.time-guest.at>1.1;
      const now=clamp(was+(down?dt/.9:-dt/.35),0,1);
      if(now)this.sitting.set(u,now);else this.sitting.delete(u);
    }
  }
  resting(u){
    const t=this.sitting.get(u);
    return t?{rest:.82*t*t*(3-2*t),seated:true}:null;
  }
}
