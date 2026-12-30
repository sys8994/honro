import {test} from 'node:test';
import assert from 'node:assert/strict';
import {place,C} from './ground-walk.mjs';
import {Unsang} from '../src/genesis/unsang.mjs';

test('운상정 · 동료와 실제 지면을 왕복하며 정지·착지·합류를 확인한다',async()=>{
  const {packet,world,at,stand}=await place('act2-06');
  const {e,hero,b}=stand(at([86,65.95,10]),at([86,66,9]));
  b.honroJourney={flags:{}};
  const {anchors,placements}=packet.campaign.manifest;
  b.honroMapAnchors={};
  for(const [id,a] of Object.entries(anchors))if(a.xy&&["pine-rest","board-rest","wheel-rest","cloudsea","ungaek-seat","cave-mouth","passage","exit","summit","wheel",...Object.values(placements)].includes(id)){
    const site={x:a.xy[0],y:a.xy[1],z:(a.heightRange[1]+a.heightRange[0])*.5,surfaceId:a.surfaceId};
    b.honroMapAnchors[id]={...world.toLegacy(site,site),z:site.z};
  }
  b.units=[hero];
  for(const cls of ['occultist','mage','knight']){
    const site=at([...anchors[placements['p-'+cls]].xy,9]);const camp=world.toLegacy(site,site);
    const u=C.makeUnit(cls,0,camp.x,camp.y,{id:'p-'+cls});
    u.y+=u.h/2;u.tvCteSupport=camp;b.units.push(u);
  }
  for(const u of b.units){
    if(!u.side)u.name=({archer:'설오',occultist:'소단',mage:'담허',knight:'휘겸'})[u.cls];
    e.worldBodies.get(u);
  }
  const c=globalThis.HonroTopview.controls={source:'keyboard',x:0,y:0};
  const app={engine:e,scene:{},cancelInput(){c.x=c.y=0;}};
  const open=()=>{
    const f=e.flow=new Unsang(app,{open(){},close(){},caption(){},refresh(){}});
    f.enter();return f;
  };
  const times=()=>[b.round,b.rng,b.shot,...b.units.map(u=>[u.id,u.hp,u.focus,u.moveLeft,u.acted])];
  const sites=()=>b.units.map(u=>({...u.hpx.position}));
  const turn=times(),home=sites(),tick=()=>e.tick(e.simulationStep);
  const f=open();
  assert.ok(f.places.depth(hero.hpx.position)>0);
  for(const id of ['look-back','cloud-bank','spring-rim']){
    const [x,y]=anchors[id].xy;
    assert.ok(f.places.depth({x,y})<-4,id);
  }
  assert.equal(b.phase,'flow');
  assert.equal(e.canAim(),false);
  assert.equal(e.canSelect('p-knight'),false);
  assert.deepEqual(sites(),home);
  assert.ok(home[3].y>home[2].y&&home[2].y>home[1].y&&home[1].y>home[0].y);
  f.jump();tick();
  assert.ok(hero.jumping&&hero.hpx.position.z>home[0].z);
  for(let i=0;i<45;i++)tick();
  assert.ok(!hero.jumping&&hero.hpx.ground);
  const walk=([x,y])=>{
    for(let i=0;i<200;i++){
      const p=hero.hpx.position,dx=x-p.x,dy=y-p.y;
      if(Math.hypot(dx,dy)<.2){c.y=0;return;}
      f.yaw=Math.atan2(-dx,-dy);c.y=-1;tick();
    }
    assert.fail('걸어서 도달하지 못한 지점 '+[x,y]);
  };
  const road=[[85,56],[80,48.6],[72,42],[65,39.9],[60,38.2],[56.6,37.4],[51,36.1],[46.6,35.6],
    [43,36],[38,36.2],[29.6,38],[26,38],[24.6,36],[24,30],[23,26]];
  // Touch pad released just before the first slope. The shoulder
  // beside this line is too steep for Damheo.
  walk([86,64.16]);f.jump();
  for(let n=0;n<80;n++)tick();
  for(const p of road){
    walk(p);
    if(p[0]===60){
      for(let n=0;n<190;n++)tick();
      assert.ok(f.friends.get(b.units[3]).stay,'휘겸이 먼저 소나무로 간다 '+JSON.stringify([sites(),f.friends.get(b.units[3])]));
    }
    // Stop with the sole at the seam of the first slab, then start again.
    if(p[0]===65||p[0]===56.6)for(let n=0;n<160;n++)tick();
  }
  const marker={id:'wheel'};
  let turns=0,teeth=0;
  globalThis.HonroTopview.journeyCue=(a,id)=>{assert.equal(id,'ratchet');teeth++;};
  globalThis.HonroInteractions={use(a,m){
    assert.equal(a,app);assert.equal(m,marker);
    b.honroJourney.flags.drained=true;turns++;return true;
  }};
  f.grip={at:f.clock,marker};f.rest=0;f.motion=true;
  for(let n=0;n<62;n++)tick();
  assert.ok(f.turn>0&&f.turn<1,'걸어가서 돌리는 중 '+JSON.stringify([sites()[0],f.turn]));
  c.x=1;tick();c.x=0;
  assert.equal(f.turn,0);
  assert.equal(turns,0);
  f.grip={at:f.clock,marker};
  teeth=0;
  const held=[],release=[];
  for(let n=0;n<138;n++){
    tick();
    const pose=f.contact();
    if(pose?.weight===1)held.push(pose.at);
    if(pose&&f.turn>0&&f.turn<1)assert.equal(pose.weight,1);
    if(turns&&pose)release.push(pose.weight);
  }
  assert.equal(teeth,2);
  assert.equal(release[0],1);
  assert.ok(release.at(-1)<.1);
  assert.equal(f.contact(),undefined);
  assert.ok(held.length>=40);
  assert.ok(held[0].z-held.at(-1).z>.68);
  assert.ok(held.every(p=>Math.hypot(p.x-sites()[0].x,p.y-sites()[0].y)<.75));
  assert.equal(turns,1);
  assert.equal(f.turn,1);
  walk([23,26]);
  for(let n=0;n<190;n++)tick();
  assert.deepEqual(times(),turn);
  assert.equal(f.motion,false);
  const rest=sites(),clock=b.hpxClock.tick;
  for(const [u,v] of f.friends){
    assert.ok(v.stay&&v.settled&&u.hpx.ground,u.name);
    assert.ok(Math.abs(u.hpx.position.x-({knight:57.4,mage:27.2,occultist:23.45})[u.cls])<.5);
  }
  assert.equal(f.seated(hero),1);
  for(let n=0;n<30*600;n++)tick();
  assert.equal(b.hpxClock.tick,clock);
  assert.deepEqual(sites(),rest);
  for(const p of [...road].reverse())walk(p);
  walk([86,66]);
  assert.ok([...f.friends.values()].every(v=>v.home));
  assert.deepEqual(times(),turn);
  assert.equal(b.phase,'flow');
  for(let n=0;n<120;n++)tick();
  f.rememberGround();
  const safe=f.safe.get(hero);
  assert.ok(Math.hypot(safe.x-86,safe.y-66)<2);
  const hp=hero.hp;
  e.worldBodies.place(hero,{...safe,z:-100},true);
  f.motion=true;tick();
  assert.equal(hero.hp,hp-Math.ceil(hero.maxHp*.25));
  assert.ok(hero.hpx.ground&&!hero.jumping);
  assert.deepEqual(sites()[0],safe);
  assert.equal(f.fall(hero,5),5);
  assert.equal(f.fall(hero,hp),hero.hp-1);
  f.recover();
  assert.deepEqual(sites()[0],safe);
});

test('소단의 부탁 · 떨어져 있거나 가려지면 기다리고 다시 함께일 때만 답한다',()=>{
  const person=x=>({hp:40,hpx:{ground:{},position:{x,y:0,z:0}}});
  const active=person(0),sodan=person(12),lines=[];
  let wall=true,checks=0;
  const clock={tick:1},engine={active,b:{hpxClock:clock},awarenessPoint:foot=>foot.hpx.position,sweepTerrain:()=>{checks++;return wall;}};
  globalThis.HonroNarrativeCatalogue={rows:()=>[['소단','부탁'],['설오','대답']]};
  const f=new Unsang({engine},{caption:line=>lines.push(line)});
  f.sodan=sodan;f.request='waiting';f.after=0;
  const step=t=>{f.clock+=t;f.noticeUntil=0;clock.tick++;f.conversation();};
  step(20);
  sodan.hpx.position.x=2;sodan.hpx.position.z=6;step(20);
  assert.equal(checks,0);
  sodan.hpx.position.z=0;step(20);
  for(let i=0;i<300;i++)f.conversation();
  assert.equal(checks,1);
  assert.equal(f.request,'waiting');
  wall=false;step(1);assert.equal(f.request,'question');
  sodan.hpx.position.x=10;step(5);assert.equal(f.request,'question');
  sodan.hpx.position.x=1;step(10);assert.equal(f.request,'reply');
  step(4);step(4);
  assert.deepEqual(lines,['소단　부탁','설오　대답']);
  assert.equal(f.request,'done');
});

test('운상정 · 굴 안에서는 보류하고 바둑돌 뒤에는 역주행하거나 재개해도 묻지 않는다',()=>{
  const person=x=>({hp:40,hpx:{ground:{},position:{x,y:0,z:0}}});
  const active=person(0),sodan=person(1),lines=[];
  const place=()=>({depth:p=>p.x});
  const b={hpxClock:{tick:0},honroJourney:{fired:{}}};
  const engine={active,b,awarenessPoint:u=>u.hpx.position,sweepTerrain:()=>false};
  globalThis.HonroNarrativeCatalogue={rows:()=>[['소단','부탁'],['설오','대답']]};
  const resume=request=>Object.assign(new Unsang({engine},{caption:line=>lines.push(line)}),
    {sodan,request,places:place(),after:0,saveNeeded:false});
  const f=resume('waiting');
  f.conversation();assert.equal(f.request,'waiting');
  active.hpx.position.x=-12;sodan.hpx.position.x=-11;b.hpxClock.tick++;
  f.conversation();assert.equal(f.request,'question');
  assert.deepEqual(lines,['소단　부탁']);
  b.honroJourney.fired.behind=1;
  for(const phase of ['waiting','question','reply']){
    const restored=resume(phase);
    restored.conversation();
    assert.equal(restored.request,'done');
    assert.ok(restored.saveNeeded);
    b.hpxClock.tick++;restored.clock=60;restored.conversation();
  }
  assert.equal(lines.length,1);
});
