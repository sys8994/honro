import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {makeBody,stepBody,jumpBody,applyBodyImpulse,staticBodyContact} from '../src/hpx-body.mjs';
import {actorPhysicalProfile,frictionAt,HPX_GRAVITY} from '../src/hpx-parameters.mjs';
import {createWorldBodies} from '../src/hpx-world.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createWorldCombat,sweepCapsule} from '../src/world3d-combat.mjs';
import {cteRuntimeMap} from '../src/cte/map.mjs';
import {cteCampaignPacketPath} from '../src/cte/campaign-pilot.mjs';

const point=(x=0,y=0,z=0)=>({x,y,z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const near=(actual,expected,error=1e-5)=>assert.ok(Math.abs(actual-expected)<=error,`${actual} vs ${expected}`);
function terrain(seed=1234567){
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const heights=Array.from({length:100},(_,i)=>.22*Math.sin((i%10)*.9)+.18*Math.cos(Math.floor(i/10)*1.2)+.12*(rand()-.5));
  const points=[];
  for(let y=0;y<9;y++)for(let x=0;x<9;x++){
    const a=[.4*x,.4*y,heights[y*10+x]],b=[.4*(x+1),.4*y,heights[y*10+x+1]];
    const c=[.4*(x+1),.4*(y+1),heights[(y+1)*10+x+1]],d=[.4*x,.4*(y+1),heights[(y+1)*10+x]];
    points.push(...a,...b,...c,...a,...c,...d);
  }
  const x=.3+rand()*3,y=.3+rand()*3,angle=rand()*2*Math.PI;
  const collision=buildWorldCollision({bounds:[0,0,3.6,3.6],cte:{grid:{cellMeters:.4}},
    collision:{version:1,surfaces:[{kind:'ground',id:'ground',surfaceId:'ground',landable:true,material:'path',points}]}});
  const start=collision.support(x,y,Infinity);
  return {collision,start,angle};
}
function bodyWorld(collision){
  return {support:collision.support,sweep(from,to){
    const travel=point(to.x-from.x,to.y-from.y,to.z-from.z);
    let result=collision.sweep(from,to,0,face=>!(face.landable&&face.n.z>0&&
      travel.x*face.n.x+travel.y*face.n.y+travel.z*face.n.z>0));
    for(const z of [.22,.75,1.28]){
      const hit=collision.sweep({...from,z:from.z+z},{...to,z:to.z+z},.22,face=>
        !(face.landable&&face.n.z>0&&face.min.z<=from.z+z));
      if(hit&&(!result||hit.t<result.t))result={...hit,z:hit.z-z};
    }
    return result;
  }};
}
function flatWorld(material='path',slope=0){
  const normal=point(-slope,0,1),length=Math.hypot(slope,1);
  normal.x/=length;normal.z/=length;
  return {support(x,y,ceiling){const z=x*slope;return z<=ceiling?{x,y,z,normal,surfaceId:'ground',material}:null;},
    sweep(from,to){const first=from.z-from.x*slope,last=to.z-to.x*slope;
      return first>=-1e-6&&last< -1e-6?{t:first/(first-last),normal,surfaceId:'ground',material,supporting:true}:null;},
    bounds:[-20,-20,20,20],stats:{minZ:0}};
}
function runtime(collision,start,identity='p-archer',world={collision,scale:1,toLegacy:p=>p},height=1.28){
  const cls={'p-archer':'archer','p-mage':'mage','p-knight':'knight','p-occultist':'occultist'}[identity];
  const u={id:identity,cls,side:0,h:100,hp:100,maxHp:100,walkSpeed:2*world.scale,moveLeft:1000*world.scale};
  const engine={b:{honroStage:1,round:1,units:[u],projectiles:[]},combat3d:world,authoredActorWorld:()=>({...start}),
    actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.22,high:p.z+height,radius:.22}),
    sweepTerrain:(...args)=>collision.sweep(...args),face(){},emit(){},fx(){},hurt(unit,amount){unit.hp-=amount;},landUnit(unit){unit.jumping=false;}};
  const bodies=createWorldBodies(engine,{passiveRank:()=>0,gearWallContact(){},gearJumpCost:(_b,_u,c)=>c,equipmentActor:()=>false},world,()=>false,sweepCapsule);
  return {u,engine,bodies};
}

test('the reported finite triangle seam retains support in standalone and real world integration',()=>{
  const {collision,start,angle}=terrain();
  near(start.x,1.1648627274669707);near(start.y,.6396408779080958);near(angle,.9225891930630772);
  const original={mass:72,invMass:1/72,grip:1,height:1.15,accel:7,damageScale:1};
  for(const dt of [1/30,1/60])for(const parameters of [original,actorPhysicalProfile({id:'p-archer',side:0})]){
    const body=makeBody(point(start.x,start.y,start.z));body.ground=start;
    for(let tick=0;tick<2/dt;tick++){
      stepBody(body,parameters,bodyWorld(collision),dt,{intent:tick*dt<16/30?point(2*Math.cos(angle),2*Math.sin(angle)):undefined});
      const floor=collision.support(body.position.x,body.position.y,Infinity);
      assert.ok(floor&&body.position.z-floor.z>=-.002,`standalone ${dt} tick ${tick}: ${JSON.stringify(body.position)}`);
    }
    assert.ok(body.ground&&Math.hypot(body.velocity.x,body.velocity.y,body.velocity.z)<.001);
  }
  const {u,bodies}=runtime(collision,start);
  for(let tick=0;tick<60;tick++){
    if(tick<16)bodies.orderMotion(u,Math.cos(angle),Math.sin(angle),1/30,undefined,1);
    bodies.advance(1/30);
    const floor=collision.support(u.hpx.position.x,u.hpx.position.y,Infinity);
    assert.ok(floor&&u.hpx.position.z-floor.z>=-.002,`world tick ${tick}: ${JSON.stringify(u.hpx.position)}`);
  }
  assert.equal(u.hp,100);
  assert.equal(bodies.busy(),false);
});

test('finite contact across rough adjacent triangles does not accumulate penetration',()=>{
  for(const seed of [1234567,917,31113])for(let direction=0;direction<12;direction++){
    const {collision}=terrain(seed),start=collision.support(1.8,1.8,Infinity),angle=direction*Math.PI/6;
    const body=makeBody(point(start.x,start.y,start.z));body.ground=start;
    const profile=actorPhysicalProfile({id:'p-archer',side:0});
    for(let tick=0;tick<90;tick++){
      const intent=tick<12?point(2*Math.cos(angle),2*Math.sin(angle)):undefined;
      stepBody(body,profile,bodyWorld(collision),1/30,{intent});
      const floor=collision.support(body.position.x,body.position.y,Infinity);
      assert.ok(floor&&body.position.z-floor.z>=-.002,`${seed} / ${direction} / ${tick}`);
    }
    assert.ok(body.ground);
  }
});

test('a 12 m fall onto finite rock reaches the lower floor and settles at both step rates',()=>{
  const grade=Math.sqrt(3);
  const patch=(id,left,right,z)=>({
    kind:'ground',id,surfaceId:id,landable:true,material:'rock',
    points:[left,-2,z(left),right,-2,z(right),right,2,z(right),
      left,-2,z(left),right,2,z(right),left,2,z(left)],
  });
  const collision=buildWorldCollision({bounds:[-4,-2,16,2],collision:{version:1,
    surfaces:[patch('slope',-4,0,x=>-grade*x),patch('bottom',0,16,()=>0)]}});
  const actor=actorPhysicalProfile({id:'p-archer',side:0});
  const runs=[];
  for(const dt of [1/30,1/60]){
    const body=makeBody(point(-2,0,12+2*grade)),world=bodyWorld(collision),impacts=[];
    let time=0;
    for(;time<6&&body.quiet<.25;time+=dt){
      stepBody(body,actor,world,dt,{onContact(energy,hit,_speed,response){
        impacts.push({energy,hit,response});
      }});
      const floor=collision.support(body.position.x,body.position.y);
      assert.ok(floor&&body.position.z>=floor.z-.002);
    }
    assert.deepEqual(impacts.map(({hit})=>hit.surfaceId),['slope','bottom']);
    near(impacts[0].energy,29.43,.02);
    assert.ok(impacts[1].response.tangentEnergyLoss>0&&impacts[1].response.a.x>=0);
    assert.equal(body.ground?.surfaceId,'bottom');
    assert.ok(body.quiet>=.25&&body.position.x<1);
    runs.push({x:body.position.x,time});
  }
  near(runs[0].x,runs[1].x,.02);
  near(runs[0].time,runs[1].time,1/30+1e-6);
});

test('static projections and overlap corrections cannot spend a landing impulse twice',()=>{
  const actor=actorPhysicalProfile({id:'p-archer',side:0});
  const world=flatWorld('rock'),floor=world.support(0,0,0);
  const hit={...floor,supporting:true},velocity=point(7,1,-3),at=1.25,events=[];
  const body=makeBody(point(),velocity);
  const first=staticBodyContact(body,actor,world,hit,{events,at});
  assert.ok(first.tangentEnergyLoss>0);
  // A simultaneous constraint can introduce another inward component.
  // Neither a solver pass nor a zero-time seam retry is a new impact.
  for(const separate of [false,true]){
    Object.assign(body,{position:point(),velocity,ground:null});
    const repeat=staticBodyContact(body,actor,world,{...hit,triangleId:'adjacent'},
      {separate,events,at});
    assert.equal(repeat,null);
    near(body.velocity.x,velocity.x);near(body.velocity.y,velocity.y);near(body.velocity.z,0);
  }
  for(const surface of [
    {...hit,overlap:.01},
    {...hit,supporting:false},
    {...hit,faceNormal:point(1,0,0),feature:'edge'},
  ]){
    const next=makeBody(point(),velocity);
    const normalOnly=staticBodyContact(next,actor,world,surface);
    assert.equal(normalOnly.tangentImpulse,undefined);
    near(next.velocity.x,velocity.x);
  }
  Object.assign(body,{position:point(),velocity,ground:null});
  assert.ok(staticBodyContact(body,actor,world,hit,{events,at:at+.06}).tangentEnergyLoss>0);
});

test('cart bridge overhead edges cannot push a grounded sole into its actual terrain',()=>{
  const packet=JSON.parse(gunzipSync(readFileSync(new URL('../'+cteCampaignPacketPath(1),import.meta.url))));
  const world=createWorldCombat(cteRuntimeMap(packet),packet);
  const cases=[[33.67064766547155,32.55121770132514,3],[33.6,34.6,4],[33.6,34.6,5],
    [33.529352334528454,36.648782298674845,6],[33.529352334528454,36.648782298674845,7]];
  for(const [x,y,direction] of cases){
    const start=world.collision.support(x,y,Infinity,face=>face.landable&&face.surfaceId==='ground');
    assert.ok(start);
    const {u,bodies}=runtime(world.collision,start,'p-archer',world,1.52),angle=direction*Math.PI/4;
    for(let tick=0;tick<36;tick++){
      if(tick<18)bodies.orderMotion(u,Math.cos(angle),Math.sin(angle),1/30,undefined,1.5);
      bodies.advance(1/30);
      const p=u.hpx.position;
      assert.equal(world.collision.solidAt({...p,z:p.z+.004}),false,
        `cart bridge ${x},${y} direction ${direction} tick ${tick} ${JSON.stringify(p)}`);
    }
    assert.equal(u.hp,u.maxHp);
  }
});

test('normal contact grip is applied once and four heroes reach walking speed near one tenth second',()=>{
  for(const id of ['p-archer','p-mage','p-knight','p-occultist']){
    const originalGrip={'p-archer':1,'p-mage':.95,'p-knight':1.3,'p-occultist':.9}[id];
    const parameters=actorPhysicalProfile({id,side:0});
    near(parameters.grip,originalGrip*1.3);
    near(actorPhysicalProfile({id,side:0,dead:true}).grip,parameters.grip);
    for(const material of ['grass','path']){
      const world=flatWorld(material),body=makeBody(point());body.ground=world.support(0,0,0);
      let at90,at95;
      for(let tick=1;tick<=9;tick++){
        stepBody(body,parameters,world,1/30,{intent:point(2)});
        if(body.velocity.x>=1.8-1e-8)at90??=tick/30;
        if(body.velocity.x>=1.9-1e-8)at95??=tick/30;
      }
      assert.ok(at90>=.08&&at90<=.15,`${id} ${material} 90% ${at90}`);
      assert.ok(at95>=.08&&at95<=.15,`${id} ${material} 95% ${at95}`);
      assert.ok(body.velocity.x<=2);
    }
  }
});

test('ordinary jump height keeps its existing 1.2 factor and passive friction keeps its SI law',()=>{
  for(const [id,height] of [['p-archer',1.38],['p-mage',1.2],['p-knight',1.56],['p-occultist',1.26]]){
    const {u,bodies}=runtime(flatWorld(),point(),id),parameters=bodies.profile(u),body=bodies.get(u);
    near(parameters.height,height);assert.equal(jumpBody(body,parameters),true);
    near(body.velocity.z,Math.sqrt(2*HPX_GRAVITY*height));
    let apex=0;
    for(let tick=0;tick<60;tick++){stepBody(body,parameters,flatWorld(),1/30);apex=Math.max(apex,body.position.z);}
    near(apex,height,.002);
  }
  for(const material of ['grass','path','rock','wetWood','ice']){
    const world=flatWorld(material),parameters=actorPhysicalProfile({id:'p-archer',side:0}),body=makeBody(point());
    body.ground=world.support(0,0,0);body.dead=true;
    applyBodyImpulse(body,parameters,point(72*3));
    for(let tick=0;tick<180;tick++)stepBody(body,parameters,world,1/30);
    const [,mu]=frictionAt({material},parameters.grip);
    near(body.position.x,9/(2*mu*HPX_GRAVITY),.01);near(body.velocity.x,0);
  }
});

test('rush-only grip survives the landing brake and restores after rest, abort and death',()=>{
  for(const skill of ['S01','S04','S06','S13','S15']){
    const {u,engine,bodies}=runtime(flatWorld(),point(),'p-knight');
    const ordinary=bodies.profile(u).grip;
    const projectile={owner:u.id,body:true,xyz:point(),skill,shot:7};engine.b.projectiles.push(projectile);
    bodies.rushPose(u,{x:0,y:0,z:1,vx:3,vy:0,vz:-2});
    near(bodies.profile(u).grip/ordinary,1.5);
    engine.b.projectiles.length=0;
    bodies.landRush(u,point(),point(3),undefined,{skill,shot:7});
    near(bodies.profile(u).grip/ordinary,1.5);
    for(let tick=0;tick<60;tick++)bodies.advance(1/30);
    near(bodies.profile(u).grip,ordinary);assert.equal(u.hpx.rushGrip,undefined);
    const [,mu]=frictionAt({material:'path'},ordinary*1.5);
    near(u.hpx.position.x,9/(2*mu*HPX_GRAVITY),.012);
    engine.b.projectiles.push(projectile);bodies.rushPose(u,{x:0,y:0,z:1,vx:3,vy:0,vz:0});
    bodies.landRush(u,point(),point(3));near(bodies.profile(u).grip,ordinary);
    bodies.rushPose(u,{x:0,y:0,z:1,vx:3,vy:0,vz:0});u.dead=true;
    near(bodies.profile(u).grip,ordinary);bodies.advance(1/30);assert.equal(u.hpx.rushGrip,undefined);
  }
});

test('canceling a movement order retains physical momentum and the actual command reports achieved travel',()=>{
  const {u,bodies}=runtime(flatWorld(),point());
  bodies.orderMotion(u,1,0,1/30,undefined,1);bodies.advance(1/30);
  const state=bodies.motionState(u),before={...u.hpx.velocity},position={...u.hpx.position};
  assert.ok(state.command.requested>0&&state.command.achieved>0);
  near(state.command.achieved,distance(position,point()));
  bodies.orderMotion(u,1,0,1/30,undefined,1);bodies.cancelMotion(u);
  assert.deepEqual(u.hpx.velocity,before);assert.deepEqual(u.hpx.position,position);
  bodies.advance(1/30);assert.ok(u.hpx.velocity.x>0&&u.hpx.position.x>position.x);
  assert.equal(bodies.motionState(u).command.reason,'braking');
  for(let tick=0;tick<30;tick++)bodies.advance(1/30);
  assert.equal(bodies.motionState(u).command,undefined);
});

test('a short waypoint brakes before arrival and pays for its complete voluntary stopping distance',()=>{
  const {u,bodies}=runtime(flatWorld(),point()),goal={x:.304,y:0},factor=1.5;
  bodies.place(u,point(),true);u.walkSpeed=290/112.5;
  const initial=u.moveLeft;
  let arrived=false;
  for(let tick=0;tick<40;tick++){
    const remaining=goal.x-u.x;
    if(Math.abs(remaining)<=3/112.5)arrived=true;
    else if(!arrived)bodies.orderMotion(u,remaining,0,1/30,goal,factor);
    bodies.advance(1/30);
  }
  assert.equal(arrived,true);
  assert.ok(Math.abs(u.x-goal.x)<3/112.5,`The stop overshot the waypoint: ${u.x}`);
  near((initial-u.moveLeft)*factor,u.x,1e-8);
  near(u.hpx.velocity.x,0);
  assert.equal(u.hpx.driveFactor,undefined);
});

test('walking brakes within its remaining budget while an external impulse spends no movement',()=>{
  const {u,bodies}=runtime(flatWorld(),point());
  bodies.place(u,point(),true);u.moveLeft=.1;
  for(let tick=0;tick<100;tick++){
    bodies.orderMotion(u,1,0,1/30,undefined,1);bodies.advance(1/30);
  }
  for(let tick=0;tick<12;tick++)bodies.advance(1/30);
  assert.ok(u.x<=.1005&&u.x>=.098,`Remaining-budget stop: ${u.x}`);
  near(.1-u.moveLeft,u.x,1e-6);
  const left=u.moveLeft;
  bodies.impulse(u,point(72),{owner:'rival',skill:'A05'});
  assert.equal(u.hpx.driveFactor,undefined);
  for(let tick=0;tick<40;tick++)bodies.advance(1/30);
  near(u.moveLeft,left);
  assert.ok(u.x>.12);
});

test('voluntary braking holds an admissible rock slope without a persistent motor drift or movement charge',()=>{
  for(const slope of [.8,1.05])for(const heading of [-1,1]){
    const {u,bodies}=runtime(flatWorld('rock',slope),point());
    bodies.place(u,point(),true);
    for(let tick=0;tick<10;tick++){
      bodies.orderMotion(u,heading,0,1/30,undefined,1);
      bodies.advance(1/30);
    }
    for(let tick=0;tick<90;tick++)bodies.advance(1/30);
    const at={...u.hpx.position},left=u.moveLeft;
    assert.ok(u.hpx.ground,`${slope}/${heading} lost support`);
    assert.ok(Math.hypot(...Object.values(u.hpx.velocity))<1e-6,
      `${slope}/${heading} retained a commanded downhill velocity: ${JSON.stringify(u.hpx.velocity)}`);
    assert.equal(bodies.busy(),false);
    assert.equal(u.hpx.driveFactor,undefined);
    for(let tick=0;tick<30;tick++)bodies.advance(1/30);
    near(distance(u.hpx.position,at),0);
    near(u.moveLeft,left);
  }
});

test('ordinary downhill gait brakes on dry grass while a sustained ice slide shows Brace',()=>{
  for(const id of ['p-archer','p-mage','p-knight','p-occultist']){
    for(const degrees of [30,40]){
      const {u,bodies}=runtime(flatWorld('grass',Math.tan(degrees*Math.PI/180)),point(),id);
      for(let i=0;i<18;i++){
        bodies.orderMotion(u,-1,0,1/30,undefined,1);
        bodies.advance(1/30);
      }
      assert.ok(u.hpx.velocity.x< -1);
      const start=u.hpx.position.x,left=u.moveLeft;
      for(let i=0;i<15;i++){
        bodies.advance(1/30);
        assert.equal(bodies.motionState(u).slip,false);
      }
      assert.ok(Math.abs(u.hpx.velocity.x)<.08);
      assert.ok(start-u.hpx.position.x<.22);
      near(start-u.hpx.position.x,left-u.moveLeft);
    }
  }
  const {u,bodies}=runtime(flatWorld('ice',-.70),point());
  const left=u.moveLeft;
  for(let i=0;i<6;i++){
    bodies.advance(1/30);
    assert.equal(bodies.motionState(u).slip,false);
  }
  for(let i=0;i<24;i++)bodies.advance(1/30);
  assert.ok(u.hpx.position.x>1);
  assert.equal(bodies.motionState(u).slip,true);
  assert.equal(u.moveLeft,left);
});

test('releasing on the authored 01 grass seam resumes braking at actual recontact',()=>{
  const packet=JSON.parse(gunzipSync(readFileSync(new URL('../'+cteCampaignPacketPath(1),import.meta.url))));
  const world=createWorldCombat(cteRuntimeMap(packet),packet);
  // Walk down the fall line of the grass banks until a sole leaves the face it stood on.
  let u,bodies,ground;
  const [x0,y0,x1,y1]=packet.cte.playBounds;
  seek:for(let y=y0+3;y<y1-3;y+=1.7)for(let x=x0+3;x<x1-3;x+=1.7){
    ground=world.collision.support(x,y,Infinity,f=>f.landable&&f.kind==='ground');
    if(ground?.material!=='grass'||ground.normal.z>.96||ground.normal.z<.86)continue;
    ({u,bodies}=runtime(world.collision,point(ground.x,ground.y,ground.z),'p-archer',world));
    for(let i=0;i<24;i++){
      bodies.orderMotion(u,ground.normal.x,ground.normal.y,1/30,undefined,1);
      bodies.advance(1/30);
      if(u.hpx.ground)continue;
      // A seam, not a ledge or a steeper face: the same bank goes on under the sole and just ahead of it.
      const p=u.hpx.position,below=d=>world.collision.support(p.x+ground.normal.x*d,p.y+ground.normal.y*d,Infinity,f=>f.landable);
      if([0,.1,.3].every(d=>below(d)?.material==='grass'&&below(d).normal.z>.86&&p.z-below(d).z<.3))break seek;
      break;
    }
  }
  assert.equal(u.hpx.ground,null,'release as the sole leaves the first face');
  assert.ok(u.hpx.driveFactor,'the original gait still owns its braking');
  const start=u.hpx.position;
  let paidBrake=false;
  for(let i=0;i<15;i++){
    bodies.advance(1/30);
    const motion=bodies.motionState(u);
    assert.equal(motion.slip,false);
    if(motion.command?.reason==='braking'){
      assert.ok(motion.ground);
      paidBrake||=motion.command.paid>0;
    }
  }
  assert.ok(paidBrake);
  assert.ok(u.hpx.ground);
  assert.ok(distance(start,u.hpx.position)<.4);
  assert.ok(Math.hypot(...Object.values(u.hpx.velocity))<.08);
});

test('regaining voluntary control releases stale impact attribution and the active enemy can continue acting',()=>{
  const {u,engine,bodies}=runtime(flatWorld(),point());
  engine.b.phase='enemy';engine.b.active=u.id;
  bodies.impulse(u,point(72),{owner:'rival',skill:'A05',shot:1});
  for(let tick=0;tick<12;tick++){
    bodies.orderMotion(u,1,0,1/30,undefined,1);
    bodies.advance(1/30);
  }
  assert.equal(u.hpx.cause,undefined);
  assert.equal(bodies.motionState(u).command.controlled,true);
  assert.equal(bodies.motionState(u).impulse.owner,'rival');
  assert.equal(bodies.busy(),false);
});

test('an active enemy remains busy after grazing the lip of a real drop',()=>{
  const patch=(id,left,right,z)=>({kind:'ground',id,surfaceId:id,material:'rock',landable:true,
    points:[left,-2,z(left),right,-2,z(right),right,2,z(right),
      left,-2,z(left),right,2,z(right),left,2,z(left)]});
  const collision=buildWorldCollision({bounds:[-10,-10,10,10],collision:{version:1,surfaces:[
    patch('ledge',-4,0,x=>3-Math.sqrt(3)*x),patch('bottom',-4,8,()=>0),
  ]}});
  const {u,engine,bodies}=runtime(collision,point(0,0,4));
  u.side=1;engine.b.phase='enemy';engine.b.active=u.id;
  let grazed=false;
  for(let i=0;i<120;i++){
    bodies.advance(1/30);
    const body=u.hpx;
    if(!body.ground&&body.velocity.z<-.45&&bodies.motionState(u).impact?.surfaceId==='ledge'){
      grazed=true;
      assert.equal(bodies.bodyBusy(u),true);
    }
  }
  assert.equal(grazed,true);
  assert.equal(u.hpx.ground?.surfaceId,'bottom');
  assert.equal(bodies.bodyBusy(u),false);
});

test('actor contact receipts use the common world contact point rather than the relative sweep frame',()=>{
  const start=point(8,6),{u,engine,bodies}=runtime(flatWorld(),start);
  const other={...u,id:'p-mage',cls:'mage'};
  engine.b.units.push(other);
  bodies.place(u,start,true);bodies.place(other,point(8.46,6),true);
  bodies.impulse(u,point(72*2),{owner:'rival',skill:'A05',shot:1});
  bodies.advance(1/30);
  const first=bodies.motionState(u).impact,second=bodies.motionState(other).impact;
  assert.equal(first.other,other.id);assert.equal(second.other,u.id);
  near(first.point.x,8.24,.01);near(first.point.y,6);
  assert.ok(first.point.z>=.22&&first.point.z<=1.28);
  assert.deepEqual(first.point,second.point);
  near(first.normal.x,-second.normal.x);near(first.normal.y,-second.normal.y);near(first.normal.z,-second.normal.z);
});

test('voluntary HPX movement crosses units of every side without moving or hurting the other unit',()=>{
  for(const [side,otherSide,crossing] of [[0,1,false],[1,2,false],[2,2,true],[1,0,true]]){
    const {u,engine,bodies}=runtime(flatWorld(),point());
    const other={...u,id:'p-mage',cls:'mage',side:otherSide};
    u.side=side;
    engine.b.units.push(other);bodies.place(u,point(),true);bodies.place(other,point(.9,0),true);
    const initial=u.moveLeft;
    for(let tick=0;tick<27;tick++){
      bodies.orderMotion(u,1,0,1/30,undefined,1);
      if(crossing)bodies.orderMotion(other,-1,0,1/30,undefined,1);
      bodies.advance(1/30);
    }
    assert.ok(u.x>1.5);
    if(crossing)assert.ok(other.x<-.6);else near(other.x,.9);
    near(initial-u.moveLeft,u.x,1e-8);
    assert.equal(u.hp,100);assert.equal(other.hp,100);
    assert.equal(bodies.motionState(u).impact?.other,undefined);
    assert.equal(bodies.motionState(other).impact?.other,undefined);
  }
});

test('a saved overlap can idle and restart without depenetration and release a real external impulse safely',()=>{
  const {u,engine,bodies}=runtime(flatWorld(),point());
  const other={...u,id:'p-mage',cls:'mage',side:1};
  engine.b.units.push(other);bodies.place(u,point(),true);bodies.place(other,point(.1,0),true);
  for(let tick=0;tick<15;tick++)bodies.advance(1/30);
  near(u.x,0);near(other.x,.1);
  // The applied impulse moves only its recipient until a new contact exists.
  bodies.impulse(u,point(90),{owner:'p-knight',skill:'A05',shot:1});
  for(let tick=0;tick<12;tick++)bodies.advance(1/30);
  assert.ok(u.x>.06);near(other.x,.1);
  assert.equal(bodies.motionState(other).impact?.other,undefined);
  for(let tick=0;tick<24;tick++){
    bodies.orderMotion(u,-1,0,1/30,undefined,1);
    bodies.advance(1/30);
  }
  assert.ok(u.x<-.4);near(other.x,.1);
  assert.equal(other.hp,100);
});

test('a voluntary jump passes a nearby unit before its foot rises above the actor hull',()=>{
  const {u,engine,bodies}=runtime(flatWorld(),point());
  const other={...u,id:'p-mage',cls:'mage',side:2};
  engine.b.units.push(other);bodies.place(u,point(),true);bodies.place(other,point(.51,0),true);
  assert.ok(bodies.jump(u,{x:2,y:0,stride:0}));
  for(let tick=0;tick<28;tick++){
    bodies.orderMotion(u,1,0,1/30,undefined,1);
    bodies.advance(1/30);
  }
  assert.ok(u.x>1);
  near(other.x,.51);assert.equal(other.hp,100);
  assert.equal(bodies.motionState(other).impact?.other,undefined);
});

test('a flying locomotion target passes a stationary body at the same height',()=>{
  const {u,engine}=runtime(flatWorld(),point());
  const other={...u,id:'p-mage',cls:'mage',side:2},world=engine.combat3d;
  engine.b.units.push(other);
  const bodies=createWorldBodies(engine,{passiveRank:()=>0,gearWallContact(){},gearJumpCost:(_b,_u,c)=>c,
    equipmentActor:()=>false},world,actor=>actor===u,sweepCapsule);
  bodies.place(u,point(0,0,.1),true);bodies.place(other,point(1,0),true);
  for(let tick=0;tick<45;tick++){
    bodies.orderMotion(u,1,0,1/30,undefined,1);
    bodies.advance(1/30);
  }
  assert.ok(u.x>1.8);
  near(other.x,1);assert.equal(other.hp,100);
  assert.equal(bodies.motionState(other).impact?.other,undefined);
});

test('real secondary forced contacts propagate while a driven target contributes no impact energy',()=>{
  const run=drive=>{
    const {u,engine,bodies}=runtime(flatWorld(),point());
    const struck={...u,id:'p-mage',cls:'mage',side:1},third={...u,id:'p-knight',cls:'knight',side:2};
    engine.b.units.push(struck,third);
    bodies.place(u,point(),true);bodies.place(struck,point(.52,0),true);bodies.place(third,point(1.04,0),true);
    bodies.impulse(u,point(72*8),{owner:'p-occultist',skill:'A05',shot:1});
    for(let tick=0;tick<8;tick++){
      if(drive)bodies.orderMotion(struck,-1,0,1/30,undefined,1);
      bodies.advance(1/30);
    }
    const impact=bodies.motionState(third).impact;
    assert.equal(impact?.other,struck.id);
    assert.equal(impact.cause.owner,'p-occultist');
    return impact.energy;
  };
  near(run(false),run(true),.08);
});

test('a fixed objective still physically blocks an ordinary HPX motor',()=>{
  const {u,engine,bodies}=runtime(flatWorld(),point());
  const gate={...u,id:'objective',honroObjectiveTarget:true,side:2};
  engine.b.units.push(gate);bodies.place(u,point(),true);bodies.place(gate,point(1,0),true);
  for(let tick=0;tick<35;tick++){
    bodies.orderMotion(u,1,0,1/30,undefined,1);
    bodies.advance(1/30);
  }
  near(gate.x,1);
  assert.ok(u.x<.6,JSON.stringify(u.hpx));
});
