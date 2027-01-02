import test from 'node:test';import assert from 'node:assert/strict';
import {RESULT,STAND,ShotStory,chooseStand,fitArm,standEye} from '../src/shot-director.mjs';

const units=[{id:'me',side:0,at:{x:0,y:0,z:0}},{id:'foe',side:1,at:{x:9,y:0,z:0}},{id:'far',side:1,at:{x:14,y:0,z:0}}];
const body=id=>{const u=units.find(v=>v.id===id);return u?{...u.at,height:1.7}:null;};
const shot=(id,x,extra={})=>({id,shot:3,owner:'me',mode:'shot',age:.5,xyz:{x,y:0,z:1,vx:20,vy:0,vz:0},...extra});
const battle=(projectiles,extra={})=>({units,projectiles,...extra});
const story=()=>new ShotStory({actor:'me',shot:3,representative:1});
const hit=(targetId,extra={})=>({name:'worldDamage',hit:{targetId,blow:{owner:'me',shot:3,direct:true,...extra}}});

test('one shot is flown with alone; a volley keeps its room until the last one is down',()=>{
  const s=story();
  let v=s.read(battle([shot(1,4)]),body,.1);
  assert.equal(v.stage,'lone');assert.ok(v.last);
  const pack=[shot(1,4),{...shot(2,4),xyz:{...shot(2,4).xyz,y:2}}];
  v=s.read(battle(pack,{volley:{template:{shot:3},remaining:3}}),body,.1);
  assert.ok(v.spread>1.9&&!v.last&&v.live===5);
  // The first arrival does not end it, whoever is still on the way.
  s.contact({x:9,y:0,z:1},'foe');s.note(hit('foe'));
  v=s.read(battle([shot(2,8.5)]),body,.1);
  assert.equal(v.stage,'volley');assert.ok(v.fresh&&Math.hypot(v.centre.x-9,v.centre.y)<.5);
  assert.equal(s.read(battle([]),body,.1).stage,'result');assert.ok(s.complex);
});
test('an open wire is seen whole until it closes, though its arrow already lies still',()=>{
  const s=story(),at={x:9,y:0,z:.2},still={...shot(1,9).xyz,vx:0,vy:0,vz:0};
  s.contact(at);
  const v=s.read(battle([shot(1,9,{mode:'ringWait',age:.3,xyz:still,ring:{at,axis:{x:0,y:0,z:1},radius:2}})]),body,.1);
  assert.equal(v.stage,'ring');assert.ok(Math.hypot(v.centre.x-9,v.centre.y)<1e-6);
  assert.ok(Math.max(...v.points.map(p=>p.x))>10.9);
  s.note(hit('foe'));assert.equal(s.read(battle([]),body,.1).stage,'result');
});
test('the gaze follows what really happens: a bend, a wave, a walk back, a gathering, a pull',()=>{
  const at={x:0,y:0,z:1},ring={worldPulse:{elapsed:.1,shape:{kind:'ringShell',at,radius:4}}};
  assert.equal(story().read(battle([shot(1,6,{worldSkill:{reflections:[{}],vertices:[{x:6,y:0,z:1}]}})]),body).stage,'bent');
  const wave=story().read(battle([shot(1,0,ring)]),body);
  assert.equal(wave.stage,'ring');assert.ok(wave.points.every(p=>Math.abs(Math.hypot(p.x,p.y)-4)<1e-9));
  assert.equal(story().read(battle([shot(1,9,{mode:'traceStep',trace:{points:[{x:9,y:0,z:1},{x:9,y:5,z:1}],index:1}})]),body).stage,'trace');
  const curve=delay=>({start:{xyz:{x:0,y:0,z:1}},spread:{xyz:{x:0,y:2,z:3}},goal:{xyz:{x:9,y:0,z:1}},delay});
  const spirits=age=>[1,2].map(i=>shot(i+10,1,{age,curve:curve(i*.07)}));
  const rising=story().read(battle(spirits(.1)),body),gone=story().read(battle(spirits(.9)),body);
  assert.ok(rising.stage==='gather'&&!rising.closing&&gone.closing);
  assert.ok(gone.centre.x>rising.centre.x,'무게는 마지막 혼이 떠난 뒤 목적지로 옮겨 간다');
  const s=story();s.note({name:'worldSkillShape',text:JSON.stringify({kind:'bladeHook',owner:'me',target:'foe'})});
  assert.equal(s.read(battle([]),body).stage,'tether');
});
test('a miss shows where it fell, and a gap only to someone it really passed',()=>{
  const fell=x=>{const s=story();s.contact({x,y:0,z:0});return s.read(battle([]),body);};
  assert.equal(fell(20).points.length,1);assert.equal(fell(4).points.length,1);
  const near=fell(11);assert.equal(near.points.length,2);assert.ok(near.centre.x>10&&near.centre.x<11);
});
test('another cast, an enemy or an older shot never enters the story',()=>{
  const s=story();s.note(hit('foe',{shot:2}));s.note(hit('foe',{owner:'foe'}));
  assert.equal(s.struck.size,0);
  assert.equal(s.read(battle([{...shot(5,3),shot:2}]),body).stage,'result');
});
test('the arm fits every point in the clear part of a wide and of a tall picture',()=>{
  const centre={x:0,y:0,z:0},points=[{x:4,y:1,z:0},{x:-4,y:-1,z:0},{x:0,y:3,z:2}];
  for(const [fov,aspect] of [[44,16/9],[54,390/844]])for(const yaw of [0,.8,2.4]){
    const arm=fitArm(points,centre,yaw,.4,{fov,aspect}),eye=standEye(centre,yaw,.4,arm);
    const f={x:-Math.sin(yaw)*Math.cos(.4),y:-Math.cos(yaw)*Math.cos(.4),z:-Math.sin(.4)},r={x:Math.cos(yaw),y:-Math.sin(yaw)};
    for(const p of points){
      const d={x:p.x-eye.x,y:p.y-eye.y,z:p.z-eye.z},depth=d.x*f.x+d.y*f.y+d.z*f.z;
      assert.ok(depth>0&&Math.abs(d.x*r.x+d.y*r.y)<=depth*Math.tan(fov*Math.PI/360)*aspect*.81);
    }
  }
});
test('the lens keeps the side it took, corrects a little, and crosses only when it must',()=>{
  const rule={yaw:0,lean:.8,pitch:.4};
  const free=chooseStand(rule,()=>0);assert.equal(free.yaw,.8);assert.equal(free.hidden,0);
  assert.ok(chooseStand({...rule,portrait:true},()=>0).yaw<.5);
  const held=chooseStand({...rule,yaw:.8,held:1},()=>0);assert.equal(held.yaw,.8);
  const nudged=chooseStand({...rule,yaw:.8,held:1},yaw=>yaw<1?1:0);assert.ok(nudged.side===1&&nudged.yaw>=1);
  assert.equal(chooseStand({...rule,held:1,yaw:.8},yaw=>yaw>0?1:0).side,-1);
  // Under a low roof it goes down and sideways rather than up.
  assert.ok(chooseStand(rule,(yaw,pitch)=>pitch>.3?1:0).pitch<.3);
});
test('the outcome is short, and only a little longer when more happened',()=>{
  assert.ok(RESULT.plain<RESULT.complex&&RESULT.complex<=.9);
  for(const row of Object.values(STAND))assert.ok(row.near<row.far&&row.pitch<Math.PI/3);
});
test('a planted stake is judged by the ground it holds and who stands in it',()=>{
  const story=new ShotStory({actor:'p',shot:4}),feet={near:{x:12,y:1,z:0,height:1.7},far:{x:30,y:0,z:0,height:1.7}};
  const b={projectiles:[],units:[{id:'near',side:1},{id:'far',side:1}],stakes:[{shot:4,owner:'p',xyz:{x:10,y:0,z:0}}]};
  story.contact({x:10,y:0,z:0});
  const view=story.read(b,id=>feet[id],.1,()=>3);
  assert.equal(view.stage,'result');assert.equal(view.points.length,9);assert.equal(view.centre.x,10);
  assert.ok(view.points.some(p=>p.x===13)&&view.points.every(p=>p.x<14));
});
test('한 무리의 마지막 화살이 아무도 없는 곳으로 지나가도 다시 그 화살을 좇지 않는다',()=>{
  const s=story(),pack=[shot(1,4),shot(2,4)];
  s.read(battle(pack),body,.1);
  s.contact({x:6,y:0,z:0});
  assert.equal(s.read(battle([shot(1,5)]),body,.1).stage,'lone','아직 앞에 있는 대표는 그대로 본다');
  assert.equal(s.read(battle([shot(1,9)]),body,.1).stage,'volley','먼저 떨어진 곳을 지나쳤다');
});
test('지나가며 맞힌 적이 뒤로 멀어지면 눈은 맞은 적 곁에 남는다',()=>{
  const s=story();s.read(battle([shot(1,8)]),body,.1);s.note(hit('foe'));
  assert.equal(s.read(battle([shot(1,10)]),body,.3).stage,'lone');
  const v=s.read(battle([shot(1,16)]),body,.1);
  assert.equal(v.stage,'volley');assert.ok(Math.hypot(v.centre.x-9,v.centre.y)<.5);
  assert.ok(v.points.some(p=>p.x===16),'아직 가까운 탄은 함께 담는다');
});
test('끌려오는 동안만 줄을 보고, 멎으면 결과로 넘어간다',()=>{
  const s=story();let x=9;
  const moving=id=>id==='foe'?{x,y:0,z:0,height:1.7}:body(id);
  s.note({name:'worldSkillShape',text:JSON.stringify({kind:'bladeHook',owner:'me',target:'foe'})});s.note(hit('foe'));
  for(let i=0;i<8;i++){x-=.5;assert.equal(s.read(battle([]),moving,1/30).stage,'tether');}
  let v;for(let i=0;i<8;i++)v=s.read(battle([]),moving,1/30);
  assert.equal(v.stage,'result');assert.ok(s.complex);
});
test('혼을 부를 탄은 닿기 전에 시전자와 길이 함께 열리고, 메아리가 먼저 닿아도 그대로다',()=>{
  const caller=shot(1,7,{worldConverge:true}),s=story(),view=s.foresee(caller,body);
  assert.equal(view.stage,'gather');
  assert.ok(view.points.some(p=>p.x<0)&&view.points.some(p=>p.x>7)&&view.points.some(p=>p.z>2.5),'피어날 자리까지 담는다');
  s.read(battle([caller,shot(2,8)]),body,.1);s.contact({x:9,y:0,z:1},'foe');s.note(hit('foe'));
  assert.equal(s.read(battle([caller]),body,.1).stage,'gather');
});
test('긴 길을 되짚을 때는 지금 꺾인 곳과 곧 걸을 길만 본다',()=>{
  const points=Array.from({length:12},(_,i)=>({x:i*4,y:0,z:0}));
  const v=story().read(battle([shot(1,21,{mode:'traceStep',trace:{points,index:6}})]),body,.1);
  assert.equal(v.stage,'trace');
  const xs=v.points.map(p=>p.x);assert.ok(Math.min(...xs)>=17.9&&Math.max(...xs)<=26.6&&Math.max(...xs)>24);
});
test('whoever goes over the edge is watched from the edge, down to the ground or into the dark',()=>{
  const at={x:9,y:0,z:0},over=id=>id==='foe'?{...at,height:1.7}:body(id);
  const run=ground=>{
    const s=story(),floor=p=>p.x<10?{z:0,landable:true}:ground===undefined?undefined:{z:ground,landable:false};let v;
    s.note(hit('foe'));s.contact({x:9,y:0,z:1},'foe');Object.assign(at,{x:9,z:0});
    v=s.read(battle([]),over,.1,undefined,floor);assert.equal(v.stage,'result');
    for(const z of [-.5,-2,-5,-9,-30]){Object.assign(at,{x:10.5,z:Math.max(z,ground??-Infinity)});v=s.read(battle([]),over,.1,undefined,floor);}
    assert.equal(v.stage,'fall');assert.ok(s.complex);
    Object.assign(at,{x:2400,y:7000,z:0});const gone=s.read(battle([]),over,.1,undefined,floor);Object.assign(at,{y:0});
    assert.ok(gone.points.every(p=>p.x<11));
    return Math.min(...v.points.map(p=>p.z));
  };
  assert.equal(run(-6),-6);assert.ok(run(undefined)>-5);
  // A slope is walked down, not fallen off.
  const s=story();s.note(hit('foe'));let v;
  for(const z of [0,-.6,-1.2,-1.8,-2.4]){Object.assign(at,{x:9,z});v=s.read(battle([]),over,.1,undefined,()=>({z,landable:true}));}
  assert.equal(v.stage,'result');
});
test('a shot that comes apart in the air is already seen by all its landings when they close',()=>{
  const c=(x,y,extra)=>({x,y,z:2,vx:4,vy:0,vz:-8,...extra}),split={x:8,y:0,z:6};
  const v=story().read(battle([shot(1,8,{worldSkill:{kind:'tetra',split,children:[c(9,0),c(8,3),c(8,-3,{landed:true})]}})]),body,.1);
  assert.equal(v.stage,'wave');assert.ok(v.points.includes(split));
  assert.deepEqual([Math.min(...v.points.map(p=>p.y)),Math.max(...v.points.map(p=>p.y))],[-3,3]);
});
