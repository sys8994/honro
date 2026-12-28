import test from 'node:test';
import assert from 'node:assert/strict';
import {Journey,SAVE,readSave} from '../src/roam/game.mjs';
import {column} from '../src/roam/contact.mjs';
import {C} from '../src/roam/field.mjs';
import {spells} from '../src/roam/combat.mjs';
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
function ticks(g,n,input){for(let i=0;i<n;i++)g.tick(input);}
function place(g,point){
  Object.assign(g.s.p,point);g.refresh();g.fight.reset(true);
}
function fire(g,slot=0,n=45){
  g.skill(slot);g.focus();assert.ok(g.s.aim,g.fight.skill.id);
  ticks(g,n);
  const prediction=g.fight.predict();
  g.release();
  return prediction;
}
test('a save restores HPX flight, pose, selection, quest clock and separate fallback',()=>{
  const {g,s,storage}=fixture(6);
  s.quest.started=true;s.quest.flags[1]=true;
  fire(g,1);g.tick();g.save();
  const record=readSave(storage);
  assert.equal(record.combat.projectiles.length,1);
  const restored=new Journey({storage,record});
  assert.equal(restored.fight.skill.id,'A02');
  assert.deepEqual(restored.fight.b.projectiles[0].xyz,g.fight.b.projectiles[0].xyz);
  assert.equal(restored.s.quest.flags[1],true);
  assert.equal(restored.s.quest.clock,s.quest.clock);
  assert.equal(restored.s.team[0].qi,s.team[0].qi);
  ticks(g,45);ticks(restored,45);
  assert.deepEqual(g.fight.b.projectiles.map(p=>p.xyz),restored.fight.b.projectiles.map(p=>p.xyz));
  g.save();storage.setItem(SAVE,'{"truncated":');
  assert.equal(readSave(storage).progress,6);
  assert.equal(storage.getItem('honro-genesis-g1-c:save'),'untouched');
});
test('a newly selected traveller inherits motion while a released volley keeps its author',()=>{
  const {g,s}=fixture(),f=g.fight;
  g.change(0,1,'A03');fire(g,1);
  const owner=f.u;
  assert.ok(f.b.projectiles.length||f.b.enemyTurn.actions[0].volley);
  const body=owner.hpx;
  g.cycle();assert.equal(s.active,1);
  assert.equal(f.u.hpx,body);
  for(let i=0;i<34;i++){
    g.tick({x:1});
    for(const p of f.b.projectiles)assert.equal(p.owner,owner.id);
  }
  assert.ok(s.p.speed>1);assert.equal(f.b.phase,'aim');
  g.swap(0);assert.equal(f.skill.id,'A03');
});
test('all four stance profiles, search, defence and cancellation use the engine',()=>{
  for(const [i,stance] of ['focus','weight','blood','sight'].entries()){
    const {g}=fixture(),f=g.fight;
    g.swap(i);f.command('stance');
    assert.equal(f.stance.id,stance);
    g.focus();ticks(g,12);assert.ok(g.s.charge>0);
    g.cancel();ticks(g,2);assert.equal(g.s.shots,0);
    f.command('search');assert.equal(f.u.search,true);
    g.focus();assert.equal(g.s.aim,false);
    f.command('guard');ticks(g,20);assert.ok(!f.u.search);
    f.command('guard');assert.ok(f.u.shield>0);
  }
});
test('all 64 active skills use native selection, forecast, cast and recovery',()=>{
  assert.deepEqual(spells.map(list=>list.length),[16,16,16,16]);
  for(const [i,list] of spells.entries())for(const skill of list){
    const {g,s}=fixture(),f=g.fight;
    s.xp=6000;s.grace=30;s.enemies=[];
    g.spawn('sentinel',spot(0,-3,i===2?2:-4),'warden',2);
    g.swap(i);g.change(i,1,skill.id);f.stats();g.heal();ticks(g,4);
    const slot=f.h.loadout.indexOf(skill.id);
    assert.ok(slot>=0,skill.id);const prediction=fire(g,slot,36);
    assert.ok(prediction,skill.id);
    assert.equal(f.skill.id,skill.id);assert.equal(s.shots,1,skill.id);
    ticks(g,180);
    assert.equal(f.b.phase,'aim',skill.id);assert.ok(f.e.canAct(),skill.id);
    assert.ok([s.p.x,s.p.y,s.p.z,f.u.hp,f.u.focus].every(Number.isFinite),skill.id);
  }
});
test('HPX predictions and actual direct hits agree in the southern azimuth',()=>{
  const {g,s,events}=fixture(),f=g.fight;
  s.enemies=[];s.grace=20;s.p.yaw=Math.PI;s.p.pitch=0;
  g.spawn('south',spot(0,-3,13),'stag',1);ticks(g,2);
  const h=fire(g,0,58);
  assert.equal(h.unit,'south');assert.ok(f.b.projectiles[0].xyz.vy>0);
  ticks(g,45);
  assert.ok(events.some(v=>v.event?.name==='hpxImpulse'));
  assert.ok(s.enemies[0].hp<s.enemies[0].max);
});
test('monsters cast their authored skills and can hurt a stationary player',()=>{
  for(const kind of ['hound','boar','stag','crow','shade','possessed','ghost','warden','drowned']){
    const {g,s}=fixture();s.enemies=[];g.spawn('foe',spot(0,-3,-4),kind,2);
    ticks(g,260);
    const u=g.fight.e.unit('foe');
    assert.ok(u.loadout.length&&u.loadout.every(id=>C.SKILLS[id]),kind);
    assert.ok(s.team[0].hp<s.team[0].max,kind);
  }
});
test('the split crossing supports the deck and the valley below it',()=>{
  const x=47,z=-132,top=support(x,z),bottom=height(x,z);
  assert.ok(top-bottom>1.7);assert.ok(column(x,top-.25,z));assert.equal(column(x,bottom+1,z),undefined);
  const {g}=fixture();place(g,{x,z:-124,y:support(x,-124)});
  for(let i=0;i<100&&g.s.p.z>-133.85;i++)g.tick({z:1,sprint:true});
  g.jump();ticks(g,35,{z:1,sprint:true});
  const p=g.s.p;assert.ok(p.grounded&&p.z<-139&&p.y>20);
});
function fall(g){
  const u=g.fight.u;
  u.hp=0;u.dead=true;g.tick();
}
test('the party relieves a fallen hero and a lost defence restarts cleanly',()=>{
  const {g,s,storage}=fixture(9);
  s.visited.push(8);s.quest.started=true;s.quest.flags=[true];
  place(g,spot(8));g.tick();
  assert.ok(s.enemies.some(e=>e.wave));
  for(let i=0;i<4;i++){fall(g);if(i<3)assert.equal(s.active,i+1);}
  assert.ok(g.loss);g.retry();
  assert.ok(s.team.every(h=>h.hp===h.max));
  assert.equal(s.quest.started,false);assert.ok(!s.enemies.some(e=>e.wave));
  assert.equal(readSave(storage).falls,1);
});
test('ten fire conversations, ten discoveries and their rewards survive revisits',()=>{
  const {g,s,storage}=fixture();
  for(let i=0;i<10;i++){
    place(g,fires[i]);g.use();assert.equal(g.line,camps[i][0]);
    g.next(true);assert.ok(s.heard.includes(i));
    place(g,finds[i]);g.use();assert.equal(g.line,secrets[i].scene[0]);g.next(true);
    assert.ok(!g.prompt()||g.prompt().key!=='find');
  }
  assert.equal(readSave(storage).found.length,10);
  assert.equal(s.items.length,4);
});
test('quest interactions, water ritual, wave loss and departure have distinct gates',()=>{
  const {g,s}=fixture(4);
  s.quest.started=true;place(g,spot(4));
  g.refresh();g.use();assert.equal(g.goal.key,'water');
  g.swap(1);g.use();assert.equal(g.goal.key,'shot');assert.equal(s.active,0);
  s.progress=9;s.quest=newQuest();s.quest.started=true;s.quest.ward=.05;
  place(g,spot(8));g.spawn('break',spot(8,1,1),'ghost',2,true);g.tick();assert.ok(g.loss);
  g.retry();s.quest.started=true;s.quest.route=30;place(g,spot(8));g.refresh();
  g.use();assert.equal(s.progress,9);g.swap(3,true);g.use();assert.equal(s.progress,10);
  assert.equal(g.line,chapters[9].finish[0]);g.next(true);assert.equal(g.goal.key,'ending');
});
test('loss of a ritual caster leaves a path through the falls and the final thread',()=>{
  const {g,s}=fixture(4);
  s.quest.started=true;place(g,spot(4));
  g.swap(1);g.use();
  assert.equal(s.active,0);
  s.visited.push(4);fall(g);
  assert.equal(s.active,1);assert.equal(g.goal.key,'water');
  assert.ok(!g.entities().some(u=>u.id==='localwater'));
  g.use();assert.equal(g.goal.key,'water');
  g.travel(0);g.rest(0);g.next(true);g.travel(4);
  place(g,spot(4));g.use();
  assert.equal(g.goal.key,'shot');assert.equal(s.active,0);

  s.progress=9;s.quest=newQuest();s.quest.started=true;s.quest.route=29.99;
  s.quest.waves=3;place(g,spot(8));g.fight.party[3].hp=0;g.fight.party[3].dead=true;
  g.tick();assert.equal(s.team[3].hp,s.team[3].max);
  g.swap(3,true);g.use();assert.equal(s.progress,10);
});
