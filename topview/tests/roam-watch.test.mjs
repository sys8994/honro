import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Journey,readSave} from '../src/roam/game.mjs';
import {bearing,clamp,dist,sites} from '../src/roam/atlas.mjs';
import {STEP} from '../src/roam/contact.mjs';
import {altars,reply} from '../src/roam/watch.mjs';

// Leave the inn on foot before joining the funeral procession. Follow the
// logging road, then the river trail. Only the two view axes are written.
test('three wayside rites, six lanterns and a return to the inn',t=>{
  const slots=new Map(),storage={
    getItem:key=>slots.get(key)??null,
    setItem:(key,value)=>slots.set(key,value)
  };
  const lit=[];
  function emit(event){
    if(event.kind==='torch'&&event.pos.watch!=null)lit.push(event.pos.index);
  }
  let g=new Journey({storage,emit}),ticks=0;
  function tick(input){
    assert.ok(!g.paused);
    g.tick(input);
    assert.ok(!g.loss,g.loss);
    assert.ok(++ticks<300/STEP,'night watch stalled');
  }
  function walk(to,r=.26){
    const p=g.s.p,limit=ticks+dist(p,to)*12+72;
    while(dist(p,to)>r){
      assert.ok(ticks<=limit,'blocked at '+[p.x,p.z]+' toward '+[to.x,to.z]);
      p.yaw=bearing(p,to);
      tick({z:1,sprint:true});
    }
  }
  function road(...points){
    for(const [x,z] of points)walk({x,z});
  }
  function read(){
    while(g.s.dialogue){
      assert.ok(g.line?.[1],'empty line');
      g.next();
    }
  }
  function use(key,to=g.goal,r=2){
    walk(to,r);
    assert.equal(g.prompt()?.key,key);
    g.use();
    read();
  }

  // Aim by the visible trajectory. An enemy can enter the arc after release.
  // Resume aiming at the same lamp in that case.
  function shoot(target){
    const s=g.s,p=s.p;
    while(s.cool>0)tick();
    for(let i=0;i<8&&!g.paused;i++)tick();
    if(g.paused)return;
    g.skill(0);g.focus();
    while(s.aim&&s.charge<.8)tick();
    const d=dist(p,target),pitch=Math.atan2(target.y+target.h*.52-p.y-1.5+.005*d*d,d);
    p.yaw=bearing(p,target);
    for(const delta of [0,-.04,.04,-.08,.08,-.14,.14]){
      p.pitch=clamp(pitch+delta,-.7,1.2);
      if(g.fight.predict()?.unit)break;
    }
    g.release();
    while(g.fight.b.projectiles.some(v=>v.side===0)&&!g.paused)tick();
    read();
  }

  function watch(i,x,z){
    const count=g.s.enemies.length;
    use('rite',altars[i],.27);
    assert.equal(g.s.enemies.length-count,3);
    assert.equal(g.targets.filter(t=>t.watch===i).length,2);
    assert.ok(g.s.watch.seen.includes(i));
    walk({x,z},.11);
    for(let tries=0;tries<10;tries++){
      const target=g.targets.find(t=>t.watch===i);
      if(!target)break;
      shoot(target);
    }
    assert.ok(g.s.watch.lit.includes(2*i)&&g.s.watch.lit.includes(2*i+1),'missed lamps at '+altars[i].name);
    assert.deepEqual(g.s.watch.lit,lit);
    assert.deepEqual(readSave(storage).watch,g.s.watch);
    assert.ok(!g.targets.some(t=>t.watch===i));
  }

  walk(sites[0]);
  use('start');use('light');use('wood');
  for(let n=0;n<8&&!g.s.progress;n++)shoot(g.goal);
  assert.equal(g.s.progress,1);
  g.train(0);
  walk(sites[0]);
  const mountain=[[-161,100],[-156,51],[-145,22]];
  road(...mountain);
  watch(0,-151.5,22);
  road(...mountain.reverse());
  walk(sites[0]);
  const river=[[-128,109],[-115,78],[-86,55],[-61,27],[-29,8]];
  road(...river);
  watch(1,-23,9);
  g=new Journey({storage,record:readSave(storage),emit});
  assert.equal(g.s.watch.lit.length,4);
  road([-29,8],[15,-3],[61,-12]);
  watch(2,59.5,-14.7);
  assert.equal(new Set(g.s.watch.lit).size,6);
  road([61,-12],[15,-3],...river.reverse());
  walk(sites[0]);
  use('homecoming',reply);
  const saved=readSave(storage);
  assert.equal(saved.progress,1);
  assert.equal(saved.watch.home,true);
  assert.equal(saved.falls,0);
  assert.equal(saved.items.filter(i=>i===4).length,1);
  assert.equal(g.local,undefined);
  g.equip(4);
  assert.equal(readSave(storage).gear,4);
  t.diagnostic(JSON.stringify({ticks,shots:saved.shots,hits:saved.hits,kills:saved.kills}));
});
