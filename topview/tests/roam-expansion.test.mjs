import test from 'node:test';
import assert from 'node:assert/strict';
import {Journey,readSave,SAVE} from '../src/roam/game.mjs';
import {roadsides} from '../src/roam/trails.mjs';
import {height,inside,radius,obstacles,decks} from '../src/roam/land.mjs';
import {wildlife} from '../src/roam/packs.mjs';
import {column,clear} from '../src/roam/contact.mjs';
import {dist,bearing} from '../src/roam/atlas.mjs';
import {spells,passives} from '../src/roam/combat.mjs';

const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const ticks=(g,n,input)=>{while(n-->0)g.tick(input);};
function range(){
  const g=new Journey({storage:store()});
  g.waypoint(roadsides.find(t=>t.job==='range').index,true);
  g.s.progress=10;g.s.ended=true;g.refresh();g.tick();return g;
}
test('all four travellers are ready on arrival, F2 is transactional and keeps independent builds',()=>{
  const storage=store(),g=new Journey({storage}),d=g.draft();
  assert.equal(g.count,4);
  for(let i=0;i<4;i++){
    const h=d.team[i];
    h.levelOverride=[12,27,3,30][i];
    h.ranks[passives[i][1].id]=8;
    h.loadout[2]=spells[i].find(k=>!k.basic&&!k.ultimate&&!h.loadout.includes(k.id)).id;
    h.ranks[h.loadout[2]]=7;h.slot=2;
  }
  assert.equal(g.fight.u.level,1);
  d.active=3;assert.equal(g.configure(d),'');
  const a=new Journey({record:readSave(storage)});
  assert.deepEqual(a.draft(),d);
  for(let i=0;i<4;i++){
    a.swap(i,true);const k=d.team[i];
    assert.equal(a.fight.u.level,k.levelOverride);
    assert.equal(a.fight.u.ranks[passives[i][1].id],8);
    assert.equal(a.fight.skill.id,k.loadout[2]);
    assert.equal(a.fight.u.ranks[a.fight.skill.id],7);
  }
  const bad=a.draft();bad.team[0].loadout[2]=bad.team[0].loadout[0];
  assert.ok(a.configure(bad));assert.deepEqual(a.draft(),d);
  assert.equal(a.s.progress,0);
});
test('the previous field revision migrates in metres without refilling focus or duplicating packs',()=>{
  const g=range(),{storage}=g;
  g.fight.u.focus=41;g.fight.mirror();g.save();
  const old=readSave(storage);
  const total=old.enemies.length;
  old.enemies=old.enemies.filter(u=>u.pack==null);
  delete old.trails;delete old.fieldVersion;
  const a=new Journey({storage,record:old});
  assert.equal(a.fight.u.focus,41);assert.equal(a.s.p.x,-46);assert.equal(a.s.p.z,260);
  assert.equal(a.s.enemies.length,total);
  a.save();assert.equal(new Journey({record:JSON.parse(storage.getItem(SAVE))}).s.enemies.length,total);
});
test('moving aim uses actual stride with bounded deviations, no mouse drift and named charge clock',()=>{
  const g=range(),{s,fight:f}=g;
  const {x,yaw,pitch}=s.p;
  g.focus(100);const swing=[];
  for(let i=0;i<42;i++){
    g.tick({z:1});f.clockCharge(i/16);swing.push(f.sway());
    assert.equal(s.aim,true);assert.equal(s.p.yaw,yaw);assert.equal(s.p.pitch,pitch);
  }
  assert.ok(s.p.x-x>4&&s.p.speed>3);
  for(const [key,max] of [['yaw',.27],['pitch',.16]]){
    const values=swing.map(t=>t[key]*180/Math.PI);
    assert.ok(Math.max(...values)>.1&&Math.min(...values)<-.1&&Math.max(...values.map(Math.abs))<=max+.00001);
  }
  assert.equal(s.charge,1);
  const elevation=f.angle(),angle=f.u.angle;
  f.presented={power:s.charge,angle,elevation};s.p.yaw+=1;
  g.release();assert.equal(s.shots,1);
  const v=f.b.projectiles[0].xyz;
  assert.ok(Math.abs(v.vy)<.2&&v.vx>25);
  assert.deepEqual(f.sway().yaw+0,0);
});
test('A01 is a native 26 m/s launch, travelling 65 m over level ground at 40 degrees',t=>{
  const g=range(),{s,fight:f}=g,p=s.p;
  p.pitch=40*Math.PI/180;
  g.focus(0);f.clockCharge(2.5);assert.equal(s.charge,1);g.release();
  let v=f.b.projectiles[0].xyz;
  const speed=Math.hypot(v.vx,v.vy,v.vz);
  assert.ok(Math.abs(speed-26)<.001);
  for(let i=0;i<180&&f.b.projectiles.length;i++){v={...f.b.projectiles[0].xyz};g.tick();}
  assert.ok(!f.b.projectiles.length&&v.x-p.x>64&&v.x-p.x<66);
  t.diagnostic(JSON.stringify({speed,distance:v.x-p.x}));
});
test('shooting from a single mark rings all three bells at 20, 40 and 60 metres, including a resume',()=>{
  let g=range();g.use();g.next(true);
  for(const [i,pitch] of [6.4,16.9,31.6].entries()){
    g.tick();const {s,fight:f}=g;
    assert.equal(s.p.x,-46);assert.ok(g.goal.label.startsWith(String(20*(i+1))));
    s.p.pitch=pitch*Math.PI/180;
    g.focus();ticks(g,75);assert.equal(s.charge,1);
    const pred=f.predict();
    assert.equal(pred.unit,'mark-t-'+g.goal.index);g.release();ticks(g,130);
    assert.equal(s.trails.lit.length,i+1);
    if(i===1){g.save();g=new Journey({record:readSave(g.storage),storage:g.storage});}
  }
  assert.ok(g.s.trails.done.includes(8));assert.equal(g.s.points,1+Math.floor((Math.sqrt(1+g.s.xp/14)-1)*1.5));
  assert.equal(g.s.shots,3);g.next(true);g.tick();
  const xp=g.s.xp;
  assert.equal(g.s.trails.best,3);assert.equal(g.prompt().key,'practice');
  g.use();
  for(const pitch of [6.4,16.9,31.6]){
    g.s.p.pitch=pitch*Math.PI/180;g.focus();ticks(g,75);g.release();ticks(g,130);
  }
  assert.equal(g.s.trails.replay,false);assert.equal(g.s.xp,xp);assert.equal(g.s.shots,6);
});
test('a living target at 60 m participates in prediction, flight and HPX damage',()=>{
  const g=range(),f=g.fight,s=g.s;
  g.spawn('far',{x:14,z:260,y:2.5},'stag',4);g.tick();
  s.p.pitch=31.4*Math.PI/180;g.focus();ticks(g,75);
  assert.equal(f.predict().unit,'far');g.release();ticks(g,120);
  const n=s.enemies.at(-1);assert.ok(n.hp<n.max);
});
test('32 trailheads, each signal, delivery end and every wild pack have physical footing',()=>{
  assert.equal(radius*2,784);assert.equal(roadsides.length,32);
  assert.equal(wildlife.length,204);
  for(const {p} of wildlife){
    assert.ok(inside(p.x,p.z)&&p.y>.06&&!column(p.x,p.y+.45,p.z,.7));
  }
  for(const t of roadsides){
    for(const p of [t,...t.lamps,t.drop].filter(Boolean)){
      assert.ok(inside(p.x,p.z)&&height(p.x,p.z)>.04&&!column(p.x,p.y+.8,p.z,.45),t.name);
    }
    for(const l of t.lamps)assert.ok(clear(t,l,1.5,1.6),t.name);
    if(t.job==='guard')assert.ok(wildlife.filter(u=>u.guard===t.index).length>=3);
  }
  assert.ok(Math.max(...wildlife.map(u=>u.rank))>=12);
});
test('delivery expires on the simulation clock, can be retried and pays only once on return',()=>{
  const g=range(),t=roadsides.find(r=>r.job==='run'),s=g.s;
  const place=p=>{Object.assign(s.p,{x:p.x,y:p.y,z:p.z});g.refresh();g.fight.reset(true);};
  place(t);g.use();g.next(true);g.use();
  assert.equal(s.trails.delivery.index,t.index);s.trails.delivery.until=s.time;g.tick();
  assert.equal(s.trails.delivery,null);g.use();place(t.drop);g.use();
  assert.equal(s.trails.delivery,null);assert.ok(s.trails.done.includes(t.index));
  g.next(true);const xp=s.xp;g.waypoint(t.index);g.use();
  assert.equal(s.xp,xp);assert.ok(dist(t,s.p)<1);
});
test('a native impulse opens the trunk in HPX, visibility and a restored save',()=>{
  const storage=store(),events=[];
  const g=new Journey({storage,emit:v=>events.push(v)});
  const {world,e}=g.fight,c=world.collision;
  const {x,z,id}=obstacles.find(o=>o.asset==='pine_a'&&Math.hypot(o.x+151,o.z-130)<30);
  const y=height(x,z);
  const ray=()=>c.sweep({x:x-1.2,y:z,z:y+1},{x:x+1.2,y:z,z:y+1},0);
  assert.equal(ray().id,id);
  assert.equal(column(x,y+.4,z).id,id);
  world.scenery.contact(e,ray(),{x:650,y:0,z:0},{skill:'M13',shot:1,owner:e.active.id});
  assert.ok(c.removed(id));assert.ok(!column(x,y+.4,z));assert.ok(!ray());
  assert.ok(events.some(t=>t.event?.name==='sceneryImpact'&&t.event.hits.some(hit=>hit.id===id&&hit.destroy)));
  g.save();
  new Journey();
  assert.equal(ray().id,id);
  const restored=new Journey({record:readSave(storage)});
  assert.ok(restored.fight.world.scenery.broken.get(id).fall);
  assert.ok(!column(x,y+.4,z));assert.ok(!ray());
  new Journey();
});
test('each trail interaction can be entered from its anchored approach, including every guard contract',()=>{
  const g=range(),s=g.s;
  const ids=new Set();
  for(const t of roadsides){
    Object.assign(s.p,{x:t.x,y:t.y,z:t.z});g.refresh();g.fight.reset(true);
    assert.equal(g.prompt()?.trail,t.index,t.name);g.use();
    assert.equal(g.s.dialogue?.part,'trail',t.name);
    g.next(true);g.refresh();
    assert.equal(g.goal.trail,t.index,t.name);ids.add(t.index);
    if(t.job==='guard')assert.equal(g.goal.key,'hunt');
    if(t.job==='lamp'||t.job==='range')assert.equal(g.goal.key,'shot');
    if(t.job==='take'){
      g.use();assert.ok(s.trails.done.includes(t.index));g.next(true);
    }
  }
  assert.equal(ids.size,32);
});
test('the two new tidal piers support walking from the bank to deep water',()=>{
  const g=range(),s=g.s;
  for(const deck of decks.slice(3)){
    const {x,z,y,l}=deck;
    const start=z-l/2-1;
    Object.assign(s.p,{x,z:start,y:height(x,start),yaw:Math.PI});
    g.refresh();g.fight.reset(true);s.grace=100;
    for(let i=0;i<120&&s.p.z<z+l/2-1;i++)g.tick({z:1,sprint:true});
    assert.ok(s.p.z>=z+l/2-1,JSON.stringify(s.p));
    assert.ok(height(x,s.p.z)<-.85);assert.ok(Math.abs(s.p.y-y)<.05);
  }
});
test('leave the inn and take the southern road to the archery lane without unlocking a chapter',()=>{
  const g=new Journey(),s=g.s;
  for(const [x,z] of [[-158,142],[-184,144],[-217,187],[-202,228],[-180,263],[-131,232],[-89,238],[-46,260]]){
    const to={x,z};
    for(let i=0;i<360&&dist(s.p,to)>1.8;i++){
      s.p.yaw=bearing(s.p,to);g.tick({z:1,sprint:true});
    }
    assert.ok(dist(s.p,to)<1.8,JSON.stringify({x,z,stopped:s.p}));
  }
  assert.equal(g.prompt()?.label,'버들 활터 살피기');
  assert.deepEqual(s.trails.seen,[6,7,8]);
  assert.equal(s.falls,0);assert.equal(s.progress,0);
});
