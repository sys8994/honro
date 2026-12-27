import test from 'node:test';
import assert from 'node:assert/strict';
import {Journey,SAVE,readSave} from '../src/roam/game.mjs';
import {STEP,column,walk} from '../src/roam/contact.mjs';
import {previews,incoming} from '../src/roam/combat.mjs';
import {dist,sites} from '../src/roam/atlas.mjs';
import {height,support} from '../src/roam/land.mjs';
import {fires,finds,newQuest,spot} from '../src/roam/events.mjs';
import {chapters,camps,secrets} from '../src/roam/tale.mjs';

// Local fixtures for regression checks. The two on-foot tests use no fixtures.
function store(){
  const data=new Map([['honro-genesis-g1-c:save','untouched']]);
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
function fixture(i=10){
  const storage=store(),events=[];
  const g=new Journey({storage,emit:e=>events.push(e)});
  const s=g.s;
  s.progress=i;s.ended=i===10;
  s.p.yaw=0;s.p.pitch=.12;
  g.refresh();return {g,s,storage,events};
}
function charge(g,hero,alt=false){
  g.swap(hero);
  if(alt){g.s.points++;g.train(hero);g.change(hero);}
  g.focus();g.skill();
  for(let j=0;j<25;j++)g.tick();
  const paths=previews(g);
  g.release();
  return paths;
}
test('an encounter restores its clocks, airborne shots, party, flags and independent fallback',()=>{
  const {g,s,storage}=fixture(6);
  s.quest.started=true;s.quest.flags[1]=true;
  charge(g,0);
  g.tick();g.save();
  const record=readSave(storage);
  assert.equal(record.rounds.length,1);
  const restored=new Journey({storage,record});
  assert.deepEqual(restored.rounds,g.rounds);
  assert.equal(restored.s.quest.flags[1],true);
  assert.equal(restored.s.quest.clock,s.quest.clock);
  assert.equal(restored.s.team[0].qi,s.team[0].qi);
  for(let k=0;k<60;k++){g.tick();restored.tick();}
  assert.deepEqual(g.zones,restored.zones);
  g.save();
  storage.setItem(SAVE,'{"truncated":');
  assert.equal(readSave(storage).progress,6);
  assert.equal(storage.getItem('honro-genesis-g1-c:save'),'untouched');
});
test('guide and live rounds share first contacts, including bounce',()=>{
  for(const hero of [0,1,2,3]){
    const {g,events}=fixture();
    const [{at}]=charge(g,hero);
    if(hero===1)assert.equal(at.bounces,0);
    while(g.rounds.length)g.tick();
    const event=events.find(e=>e.kind==='burst'||e.kind==='splash');
    assert.ok(event);
    for(const k of ['x','y','z'])assert.equal(event.pos[k],at[k]);
  }
});
test('all four trained techniques change the world',()=>{
  for(const i of [0,1,2,3]){
    const {g,s}=fixture(),from={...s.p};
    const traces=charge(g,i,true);
    assert.equal(s.team[i].qi,65);
    assert.equal(g.rounds.length,[3,1,0,1][i]);
    for(let k=0;k<330&&(g.rounds.length||s.leap);k++)g.tick();
    assert.equal(g.loss,undefined);
    if(i===0)assert.ok(dist(traces[1].at,traces[2].at)>5);
    if(i===1){
      assert.equal(s.gates.length,2);
      g.use();assert.ok(dist(from,s.p)>5);
      for(let k=0;k<60;k++)g.tick();
      g.use();assert.ok(dist(from,s.p)<.1);
    }
    if(i===2){assert.ok(dist(from,s.p)>6);assert.ok(dist(traces[0].at,s.p)<.001);}
    if(i===3){assert.ok(g.entities().some(a=>a.kind==='summon_lantern'));
      for(let j=0;j<490;j++)g.tick();
      assert.ok(!g.entities().some(a=>a.kind==='summon_lantern'));}
  }
});
test('the split crossing supports the deck and the valley below it',()=>{
  const x=47,z=-132,top=support(x,z),bottom=height(x,z);
  assert.ok(top-bottom>1.7);
  assert.ok(column(x,top-.25,z));assert.equal(column(x,bottom+1,z),undefined);
  const p={x,z:-133.9,y:support(x,-133.9),grounded:false,vy:7.5};
  for(let j=0;j<46;j++)walk(p,0,-8*STEP,STEP);
  assert.ok(p.grounded&&p.z<-139&&p.y>20);
});
test('the party relieves a fallen hero and a lost defence restarts cleanly',()=>{
  const {g,s,storage}=fixture(9);
  s.visited.push(8);s.quest.started=true;s.quest.flags=[true];
  s.p={...s.p,...spot(8)};g.tick();
  assert.ok(s.enemies.some(e=>e.wave));
  for(let i=0;i<4;i++){
    s.grace=0;incoming(g,300);
    if(i<3)assert.equal(s.active,i+1);
  }
  assert.ok(g.loss);g.retry();
  assert.ok(s.team.every(h=>h.hp===h.max));
  assert.equal(s.quest.started,false);assert.ok(!s.enemies.some(e=>e.wave));
  assert.equal(readSave(storage).falls,1);
});
test('ten fire conversations, ten discoveries and their rewards survive revisits',()=>{
  const {g,s,storage}=fixture();
  for(let i=0;i<10;i++){
    Object.assign(s.p,fires[i]);g.refresh();g.use();assert.equal(g.line,camps[i][0]);
    g.next(true);assert.ok(s.heard.includes(i));
    Object.assign(s.p,finds[i]);g.refresh();g.use();assert.equal(g.line,secrets[i].scene[0]);g.next(true);
    assert.ok(!g.prompt()||g.prompt().key!=='find');
  }
  assert.equal(readSave(storage).found.length,10);
  assert.equal(s.items.length,4);
});
test('quest interactions, water ritual, wave loss and departure have distinct gates',()=>{
  const {g,s}=fixture(4);
  s.quest.started=true;Object.assign(s.p,sites[4]);s.p.y=height(s.p.x,s.p.z);
  g.refresh();g.use();assert.equal(g.goal.key,'water');
  g.swap(1);g.use();assert.equal(g.goal.key,'shot');assert.equal(s.active,0);
  s.progress=9;s.quest=newQuest();s.quest.started=true;s.quest.ward=.05;
  Object.assign(s.p,spot(8));g.spawn('break',spot(8,1,1),'ghost',2,true);g.tick();assert.ok(g.loss);
  g.retry();s.quest.started=true;s.quest.route=30;Object.assign(s.p,spot(8));g.refresh();
  g.use();assert.equal(s.progress,9);g.swap(3,true);g.use();assert.equal(s.progress,10);
  assert.equal(g.line,chapters[9].finish[0]);g.next(true);assert.equal(g.goal.key,'ending');
});
test('loss of a ritual caster leaves a path through the falls and the final thread',()=>{
  const {g,s}=fixture(4);
  s.quest.started=true;Object.assign(s.p,spot(4));g.refresh();
  g.swap(1);g.use();
  assert.equal(s.active,0);
  s.grace=0;incoming(g,500);
  assert.equal(s.active,1);assert.equal(g.goal.key,'water');
  assert.ok(!g.entities().some(u=>u.id==='localwater'));
  g.use();assert.equal(g.goal.key,'water');
  g.travel(0);g.rest(0);g.next(true);g.travel(4);
  Object.assign(s.p,spot(4));g.refresh();g.use();
  assert.equal(g.goal.key,'shot');assert.equal(s.active,0);

  s.progress=9;s.quest=newQuest();s.quest.started=true;s.quest.route=29.99;
  s.quest.waves=3;Object.assign(s.p,spot(8));s.team[3].hp=0;
  g.tick();assert.equal(s.team[3].hp,s.team[3].max);
  g.swap(3,true);g.use();assert.equal(s.progress,10);
});
test('a gate that would place the party past the cliff cannot be used',async()=>{
  const {openPair,cross}=await import('../src/roam/techniques.mjs');
  const {g,s}=fixture();
  const start=spot(0),outside={x:-103.405,z:-213.258};
  outside.y=height(outside.x,outside.z);
  openPair(g,{gate:start,...outside},{});
  assert.equal(s.gates,undefined);
  s.gates=[start,outside];s.time=2;
  const before={...s.p};cross(g,0);
  assert.deepEqual(s.p,before);assert.equal(s.gates,undefined);
});
test('warnings fix a point — sidestep a rush or bolt, jump a ground shock',()=>{
  for(const kind of ['boar','ghost','shade','warden','stag_lord']){
    const ranged=kind==='ghost'||kind==='shade';
    const slam=kind==='warden'||kind==='stag_lord';
    for(const dodge of [false,true]){
      const {g,s}=fixture();
      s.grace=0;s.enemies=[];
      const start=spot(0),origin=spot(0,0,ranged?-10:-2.5);
      Object.assign(s.p,start);
      g.spawn('probe',origin,kind,1,false);
      const e=s.enemies[0];e.wait=0;g.refresh();g.tick();
      assert.equal(e.intent.mode,ranged?'bolt':slam?'slam':'rush');
      let air=false;
      for(let k=0;k<90&&e.intent;k++){
        if(dodge&&slam&&e.intent.left<.28)g.jump();
        g.tick(dodge&&!slam?{x:1,z:0,sprint:true}:{});
        air||=!!e.intent?.bolt;
      }
      assert.ok(!e.intent);
      assert.equal(air,ranged);
      if(kind==='boar')assert.ok(dist(e,origin)>1.5);
      assert.equal(s.team[0].hp===s.team[0].max,dodge,kind);
    }
  }
});
