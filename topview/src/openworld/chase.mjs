// How a pack runs somebody down. A turn's planner looks for the place an attack can be
// made from; against a hero who never stands still that place is always one step behind.
// So the way to the hero is kept as one shared field of steps, spread outward from under
// their feet over the same ground HPX walks on, and everyone still too far to strike
// follows it. Inside striking distance the engine's own judgement takes over again.
const G=globalThis;
const CELL=1.4,REACH=52,EVERY=.45,BUDGET=.9; // m, m, s of play, ms a tick
const CLIMB=.95,DROP=2.2;                     // m a step may rise or fall between cells
const RING=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

export class Chase {
  constructor(engine){
    this.engine=engine;this.world=engine.combat3d;this.floors=new Map();this.next=0;this.steps=null;this.map=null;this.state=new WeakMap();
  }
  key(i,j){return j*4096+i;}
  /** The floor of a cell that somebody at height z would step onto. */
  floor(i,j,z){
    const k=this.key(i,j);let rows=this.floors.get(k);if(!rows)this.floors.set(k,rows=[]);
    const level=Math.round(z);
    if(rows[level]!==undefined)return rows[level];
    const {world}=this,m=world.movement,s=world.support(i*CELL,j*CELL,z+CLIMB+.5,q=>q.landable);
    return rows[level]=s&&m.waterDepth(s)<.9&&!m.standIssue(s,.3)?s.z:null;
  }
  *spread(at){
    const map=new Map(),oi=Math.round(at.x/CELL),oj=Math.round(at.y/CELL);
    // Buckets by distance: a flood in even rings, without a heap.
    const buckets=[[this.key(oi,oj)]];map.set(this.key(oi,oj),{i:oi,j:oj,z:at.z,cost:0,to:null,done:false});
    let n=0;
    for(let b=0;b<buckets.length;b++)for(const k of buckets[b]??[]){
      const c=map.get(k);if(c.done)continue;c.done=true;
      if(Math.hypot(c.i-oi,c.j-oj)*CELL>REACH)continue;
      for(const [di,dj] of RING){
        const i=c.i+di,j=c.j+dj,kk=this.key(i,j),old=map.get(kk);if(old?.done)continue;
        const z=this.floor(i,j,c.z);if(z===null||c.z-z>CLIMB||z-c.z>DROP)continue;
        const cost=c.cost+(di&&dj?1.414:1)*(1+Math.max(0,c.z-z)*.5);
        if(old&&old.cost<=cost)continue;
        map.set(kk,{i,j,z,cost,to:k,done:false});
        const q=Math.floor(cost);(buckets[q]??=[]).push(kk);
      }
      if(!(++n%24))yield;
    }
    return map;
  }
  tick(time,at){
    if(!this.steps&&time>=this.next){this.next=time+EVERY;this.steps=this.spread(at);}
    if(!this.steps)return;
    const until=performance.now()+BUDGET;
    do{const r=this.steps.next();if(r.done){this.map=r.value;this.steps=null;return;}}while(performance.now()<until);
  }
  /** The point to run to next, or null where the field does not reach. */
  way(at,ahead=3){
    if(!this.map)return null;
    let c=null,near=Infinity;
    const oi=Math.round(at.x/CELL),oj=Math.round(at.y/CELL);
    for(let j=oj-1;j<=oj+1;j++)for(let i=oi-1;i<=oi+1;i++){
      const q=this.map.get(this.key(i,j));if(!q||Math.abs(q.z-at.z)>1.3)continue;
      const d=Math.hypot(i*CELL-at.x,j*CELL-at.y)+q.cost*.9;if(d<near){near=d;c=q;}
    }
    if(!c)return null;
    for(let n=0;n<ahead&&c.to!==null;n++){
      const to=this.map.get(c.to);
      // A corner is taken where it stands; only open ground is cut across.
      if(n&&Math.abs(to.z-at.z)>1)break;
      c=to;
    }
    return {x:c.i*CELL,y:c.j*CELL,z:c.z,last:c.to===null};
  }
  /** Runs this one a step nearer. False: leave it to the planner. */
  drive(u,time,hero,stop,dt){
    const e=this.engine;
    if(u.aiAim||u.beastAction||u.meleeAction||u.jumping||u.airborne||u.honroMonsterWindup||u.enemyEffectCast||u.fixed||u.tvDuty?.mission==='hold'||e.actorSettleBusy(u))return false;
    // The planner takes a path it finds here for one of its own.
    const was=this.state.get(u);if(was?.path){if(u.tvPath===was.path)delete u.tvPath;was.path=null;}
    const at=e.actorWorld(u),gap=Math.hypot(at.x-hero.x,at.y-hero.y,at.z-hero.z),s=was??{rest:0,x:at.x,y:at.y,since:time};
    this.state.set(u,s);
    if(gap<=stop||time<s.rest){s.since=time;s.x=at.x;s.y=at.y;return false;}
    if(Math.hypot(at.x-s.x,at.y-s.y)>.5){s.x=at.x;s.y=at.y;s.since=time;}
    else if(time-s.since>1){s.rest=time+2.5;s.since=time;delete u.tvPath;return false;}
    let to=this.way(at);
    if(!to)return false;
    if(to.last||gap<5)to=hero;
    const p=this.world.toLegacy({x:to.x,y:to.y,z:to.z});
    e.worldAttackPlans?.delete(u);
    u.moveLeft=u.maxMove;u.tvPath=[{x:p.x,y:p.y}];
    const moved=e.travelToward(u,u.tvPath[0],dt);
    if(moved){u.intent='뒤쫓기';s.path=u.tvPath;}else delete u.tvPath;
    return !!moved;
  }
}
