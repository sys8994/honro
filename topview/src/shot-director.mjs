// Where the gaze belongs while an art plays out. The story is read from what
// really happens in the battle: shots still going, a wave's present front, a
// path being walked back, spirits gathering, bodies that were met. It knows no
// art by name, moves nothing and decides no hit.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const finite=p=>!!p&&Number.isFinite(p.x+p.y+p.z);
const mean=points=>points.reduce((sum,p)=>({x:sum.x+p.x/points.length,y:sum.y+p.y/points.length,z:sum.z+p.z/points.length}),{x:0,y:0,z:0});

// How each kind of happening is watched. `lean` turns the lens off the line of
// fire so that depth becomes a way across; `pitch` looks down on it; `near` and
// `far` bound the arm; `rate` is how quickly the lens takes its place.
const deg=Math.PI/180;
export const STAND=Object.freeze({
  volley:{lean:.35,pitch:24*deg,near:5.4,far:15,rate:3.4},
  bent:{lean:.95,pitch:27*deg,near:5.6,far:21,rate:5},
  wave:{lean:.45,pitch:25*deg,near:6,far:22,rate:4.2},
  ring:{lean:0,pitch:38*deg,near:5.6,far:16,rate:8,wide:1},
  trace:{lean:.85,pitch:23*deg,near:5.2,far:20,rate:4},
  gather:{lean:.74,pitch:20*deg,near:7.4,far:25,rate:6.4},
  tether:{lean:.72,pitch:15*deg,near:4.6,far:17,rate:6},
  strike:{lean:.52,pitch:11*deg,near:3.3,far:6.4,rate:9},
  landing:{lean:.40,pitch:25*deg,near:5.6,far:12,rate:5},
  result:{lean:0,pitch:18*deg,near:4.9,far:13,rate:2.9},
});
// Seconds the outcome stays after the last thing that happened.
export const RESULT=Object.freeze({plain:.36,complex:.62});

// The extent of a wave that is running: what it reaches, whatever its form.
function waveReach(shape){
  const {at,radius,frame}=shape;
  // A round front is framed whole from its first instant: it does not wait.
  if(shape.kind==='ringShell')return [0,1,2,3,4,5,6,7].map(i=>({x:at.x+Math.cos(i*Math.PI/4)*radius,y:at.y+Math.sin(i*Math.PI/4)*radius,z:at.z-.4}));
  const points=[...(shape.vertices??[])];
  if(at)points.push(at);
  if(frame&&radius)for(const side of [-1,0,1]){
    const a=side*Math.min(Math.PI/2,(shape.yaw??Math.PI)/2);
    points.push({x:at.x+(frame.d.x*Math.cos(a)+frame.right.x*Math.sin(a))*radius,y:at.y+(frame.d.y*Math.cos(a)+frame.right.y*Math.sin(a))*radius,z:at.z+(frame.d.z*Math.cos(a)+frame.right.z*Math.sin(a))*radius});
  }
  if(shape.returnOrigin)points.push(shape.returnOrigin);
  return points.filter(finite);
}

export class ShotStory{
  struck=new Map();   // body id → the moment it was met
  contacts=[];        // where shots of this cast met anything
  clock=0;quiet=0;cuts=0;pull=null;many=false;
  constructor({actor,shot,representative}){Object.assign(this,{actor,shot,representative});}
  contact(point,unit){
    if(!finite(point))return;
    this.contacts.push({x:point.x,y:point.y,z:point.z,unit});
    if(this.contacts.length>24)this.contacts.splice(1,1);
    this.touched=true;
  }
  // Engine receipts that say a body was met, or is being reeled in.
  note(ev){
    const hit=ev.hit,blow=hit?.blow;
    if(blow&&blow.shot===this.shot&&blow.owner===this.actor){
      if(!this.struck.has(hit.targetId))this.struck.set(hit.targetId,this.clock);
      if(blow.stroke)this.cuts=Math.max(this.cuts,blow.stroke.index+1);
      this.touched=true;
    }else if(ev.name==='worldSkillShape'&&ev.text?.includes('"bladeHook"')){
      const shape=JSON.parse(ev.text);
      if(shape.owner===this.actor)this.pull=shape.target;
    }
  }
  // Everything of this cast still on its way, echoes included.
  live(b){
    return b.projectiles.filter(p=>p.shot===this.shot&&p.owner===this.actor&&p.xyz&&!p.body&&
      !(this.contacts.length&&!p.worldPulse&&!p.worldSkill&&!p.curve&&!p.ring&&!p.echoDelay&&p.mode!=='traceStep'&&p.age>.1&&Math.hypot(p.xyz.vx,p.xyz.vy,p.xyz.vz)<.5));
  }
  // {stage, centre, points, done}: what has to be seen now. `body(id)` gives
  // the displayed feet and height of a unit, or null; `reach(stake)` the radius
  // in metres of what a planted stake holds.
  read(b,body,dt=0,reach){
    this.clock+=dt;this.quiet=this.touched?0:this.quiet+dt;
    const fresh=this.touched;this.touched=false;
    const live=this.live(b),rest=b.volley?.template?.shot===this.shot?b.volley.remaining??0:0;
    if(live.length+rest>1)this.many=true;
    const of=id=>{const at=body(id);return at?[{...at,z:at.z+.1},{...at,z:at.z+at.height*.9}]:[];};
    const bodies=[...this.struck.keys()].slice(-6).flatMap(of);
    const scene=(stage,points,centre)=>({stage,fresh,live:live.length+rest,points:points.filter(finite),centre:centre??mean(points.filter(finite))});
    const spirits=live.filter(p=>p.curve?.goal?.xyz&&p.curve.start?.xyz);
    if(spirits.length){
      const {start,goal}=spirits[0].curve,waiting=spirits.filter(p=>p.age<(p.curve.delay??0)).length;
      const others=live.filter(p=>!spirits.includes(p)).map(p=>p.xyz),g=goal.xyz,s=start.xyz;
      if(waiting)return scene('gather',[g,s,...of(this.actor),...spirits.map(p=>p.curve.spread.xyz).filter(finite),...others]);
      // The last has left: the weight of the picture goes to where they meet.
      const still=mean([g,g,g,...spirits.map(p=>p.xyz)]);
      return {...scene('gather',[g,...spirits.map(p=>p.xyz),...bodies],still),closing:true};
    }
    const wave=live.find(p=>p.worldPulse);
    if(wave){
      const shape=wave.worldPulse.shape,points=waveReach(shape);
      if(shape.kind==='ringShell')return scene('ring',points,{...shape.at,z:shape.at.z-.3});
      return scene(shape.kind==='ricochet'?'bent':'wave',points);
    }
    // A wire lying open is looked down into until it has closed.
    const wire=live.find(p=>p.ring)?.ring;
    if(wire)return scene('ring',waveReach({kind:'ringShell',...wire}),{...wire.at,z:wire.at.z+.5});
    const walk=live.find(p=>p.trace&&p.mode==='traceStep');
    if(walk)return scene('trace',[...walk.trace.points,walk.xyz,...bodies]);
    const bent=live.find(p=>p.worldSkill?.reflections?.length);
    if(bent){
      const turns=(bent.worldSkill.vertices??[]).slice(-3);
      return scene('bent',[...turns,bent.xyz,ahead(bent.xyz,.12),...of(this.actor)]);
    }
    if(this.pull){
      const pair=[...of(this.actor),...of(this.pull)];
      if(pair.length>2)return scene('tether',pair);
    }
    const lead=live.find(p=>p.id===this.representative);
    // Once one of a volley has found someone, the one in front that flies past
    // no longer decides where to look.
    if(lead&&!(bodies.length&&live.length+rest>1))return {...scene('lone',[lead.xyz]),lead,spread:spread(lead,live),last:!rest&&live.length===1};
    if(live.length||rest){
      // Arrows still on the way belong to the picture once they are near.
      const marks=this.contacts.slice(-8),heart=bodies.length?mean(bodies):marks.length?mean(marks):live[0]?.xyz;
      if(heart)return scene('volley',[...bodies,...[...marks,...live.map(p=>p.xyz)].filter(p=>dist(p,heart)<(bodies.length?4.5:8))],heart);
    }
    return this.result(b,body,scene,bodies,reach);
  }
  result(b,body,scene,bodies,reach){
    const last=this.contacts.at(-1);
    // A stake was planted: the ground it holds is the outcome, and who stands in it.
    const held=reach&&b.stakes?.findLast(z=>z.shot===this.shot&&z.owner===this.actor&&z.xyz&&!z.authoredPassage);
    if(held){
      const at=held.xyz,radius=reach(held),near=b.units.filter(u=>!u.dead&&u.side!==0).map(u=>body(u.id)).filter(p=>p&&Math.hypot(p.x-at.x,p.y-at.y)<radius+1&&Math.abs(p.z-at.z)<2.5);
      return scene('result',[...waveReach({kind:'ringShell',at,radius}),...near.map(p=>({...p,z:p.z+p.height*.9}))],{...at,z:at.z+.4});
    }
    if(bodies.length)return scene('result',bodies);
    if(!last)return scene('result',[]);
    // Nobody was hit. Show where it came down, and the gap only to someone it
    // really passed close to; never go looking for another foe.
    let near=null,best=3.2;
    for(const u of b.units){
      if(u.dead||u.side===0)continue;
      const at=body(u.id),d=at?Math.hypot(at.x-last.x,at.y-last.y):Infinity;
      if(d<best&&Math.abs(at.z-last.z)<2.5){best=d;near=at;}
    }
    const ground={...last,z:last.z+.35};
    if(!near)return scene('result',[ground]);
    const foot={...near,z:near.z+.5};
    return scene('result',[ground,foot],{x:ground.x+(foot.x-ground.x)*.35,y:ground.y+(foot.y-ground.y)*.35,z:Math.max(ground.z,ground.z+(foot.z-ground.z)*.35)});
  }
  get complex(){return this.many||this.struck.size>1||this.contacts.length>1||!!this.pull;}
}
const ahead=(p,t)=>({x:p.x+p.vx*t,y:p.y+p.vy*t,z:p.z+p.vz*t});
// How far apart a volley flies, across the way the one being followed goes.
function spread(lead,live){
  const v=lead.xyz,n=Math.hypot(v.vx,v.vy)||1;let most=0;
  for(const p of live){const x=p.xyz.x-v.x,y=p.xyz.y-v.y;if(Math.hypot(x,y)<14)most=Math.max(most,Math.abs(x*v.vy-y*v.vx)/n,Math.abs(p.xyz.z-v.z));}
  return most;
}

// Pure geometry of the stand. An eye at `yaw`, `pitch`, `arm` off the centre.
export const standEye=(c,yaw,pitch,arm)=>({x:c.x+Math.sin(yaw)*Math.cos(pitch)*arm,y:c.y+Math.cos(yaw)*Math.cos(pitch)*arm,z:c.z+Math.sin(pitch)*arm});
// The shortest arm from which every point is inside the clear part of the
// picture. Worked out from the lens, so a tall phone steps back for a wide
// thing and not for a deep one.
export function fitArm(points,centre,yaw,pitch,{fov,aspect,wide=.80,tall=.70}){
  const ty=Math.tan(fov*deg/2),tx=ty*aspect,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  let arm=0;
  for(const p of points){
    const x=p.x-centre.x,y=p.y-centre.y,z=p.z-centre.z,toward=(x*sy+y*cy)*cp+z*sp;
    const across=Math.abs(x*cy-y*sy),up=Math.abs(z*cp-(x*sy+y*cy)*sp);
    arm=Math.max(arm,toward+Math.max((across+.35)/(tx*wide),(up+.25)/(ty*tall)));
  }
  return arm;
}
// Which side to stand on: the side already taken, then a small correction on
// it, a lower and shallower oblique, and only then the other side.
export function chooseStand({yaw,lean,pitch,portrait,held,prefer=1},blocked){
  const wide=portrait?lean*.55:lean,rows=[];
  const sides=held?[held]:[prefer,-prefer];
  const base=held?0:wide;
  for(const side of [...sides,...(held?[-held]:[])])for(const turn of [base,base+.4,Math.max(0,base-.35),base+.85])for(const low of [1,.5,1.5]){
    const at=yaw+side*turn;
    rows.push({yaw:at,pitch:Math.min(62*deg,pitch*low),side,cost:Math.abs(turn-base)*.55+(low===1?0:low<1?.22:.3)+(held&&side!==held?.5:0)});
  }
  let best=null;
  for(const row of rows){
    if(best&&row.cost>=best.cost)continue;
    const hidden=blocked(row.yaw,row.pitch);
    const cost=row.cost+hidden*1.6;
    if(!best||cost<best.cost-1e-9)best={...row,cost,hidden};
    if(!hidden&&row.cost<1e-9)break;
  }
  return best;
}
