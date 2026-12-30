import {test} from 'node:test';
import assert from 'node:assert/strict';
import {place,C} from './ground-walk.mjs';
import {Unsang} from '../src/genesis/unsang.mjs';

test('운상정 · 현행 지면을 왕복하고 멈춘 턴에 그대로 돌아온다',async()=>{
  const {world,at,stand}=await place('act2-05');
  const {e,hero,b}=stand(at([86,65.95,10]),at([80,98,4]));
  b.honroJourney={flags:{}};
  const camp=world.toLegacy(at([22,123,2]),true);
  for(const cls of ['occultist','mage','knight']){
    const u=C.makeUnit(cls,0,camp.x,camp.y,{id:'p-'+cls});
    u.y+=u.h/2;b.units.push(u);
  }
  for(const u of b.units){
    if(!u.side)u.name=({archer:'설오',occultist:'소단',mage:'담허',knight:'휘겸'})[u.cls];
    e.worldBodies.get(u);
  }
  const c=globalThis.HonroTopview.controls={source:'keyboard',x:0,y:0};
  const app={engine:e,scene:{},cancelInput(){c.x=c.y=0;}};
  const open=()=>{
    const f=e.flow=new Unsang(app,{open(){},close(){},caption(){}},()=>{});
    f.enter();return f;
  };
  const times=()=>[b.round,b.rng,b.shot,...b.units.map(u=>[u.id,u.hp,u.focus,u.moveLeft,u.acted])];
  const sites=()=>b.units.map(u=>({...u.hpx.position}));
  const turn=times(),home=sites(),tick=()=>e.tick(e.simulationStep);
  const f=open();
  assert.equal(b.phase,'flow');
  assert.equal(e.canAim(),false);
  assert.equal(e.canSelect('p-knight'),false);
  assert.deepEqual(f.wheelLines([['서술','a'],['휘겸','b'],['소단','c'],['설오','d']]).map(r=>r[0]),['서술','휘겸','소단','설오']);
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
  for(const p of road){
    walk(p);
    // Stop with the sole at the seam of the first slab, then start again.
    if(p[0]===65||p[0]===56.6)for(let n=0;n<160;n++)tick();
  }
  b.honroJourney.flags.drained=true;
  for(let n=0;n<190;n++)tick();
  assert.deepEqual(times(),turn);
  assert.equal(f.motion,false);
  const rest=sites(),clock=b.hpxClock.tick;
  for(const [u,v] of f.friends){
    assert.ok(v.stay&&v.settled&&u.hpx.ground,u.name);
    assert.ok(Math.abs(u.hpx.position.x-({knight:57.4,mage:27.2,occultist:23.8})[u.cls])<.5);
  }
  assert.equal(f.seated(hero),1);
  for(let n=0;n<900;n++)tick();
  assert.equal(b.hpxClock.tick,clock);
  assert.deepEqual(sites(),rest);
  for(const p of [...road].reverse())walk(p);
  walk([86,66]);
  assert.ok([...f.friends.values()].every(v=>v.home));
  assert.deepEqual(times(),turn);
  f.leave();
  assert.equal(e.flow,undefined);assert.equal(b.phase,'aim');
  assert.deepEqual(sites(),home);
  open().leave();
  assert.deepEqual(times(),turn);
  assert.deepEqual(sites(),home);
});
