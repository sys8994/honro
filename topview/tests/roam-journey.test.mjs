import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Journey,readSave} from '../src/roam/game.mjs';
import {bearing,clamp,dist,sites} from '../src/roam/atlas.mjs';
import {STEP} from '../src/roam/contact.mjs';

// Replay through the simulation input boundary. No travel, quest setters,
// damage calls, fixture saves, RNG overrides or disabled enemies. The only
// writes to a player are the two axes controlled by looking around.
const roads=[
  [],[[-128,109],[-115,78]],[[-59,63],[-43,72],[-17,90]],[[56,86],[90,65]],
  [[133,19],[129,-24]],[[110,-78],[83,-98]],[[10,-109],[-18,-103]],
  [[-91,-68]],[[-136,-81],[-124,-118]],[]
];
const forward={x:0,z:1,sprint:true};
function play(t,resume){
  const slots=new Map(),storage={
    getItem:key=>slots.get(key)??null,
    setItem:(key,value)=>slots.set(key,value),
    removeItem:key=>slots.delete(key)
  };
  let ticks=0,lines=0,endings=0;
  const emit=e=>{if(e.kind==='ending')endings++;};
  let g=new Journey({storage,emit});
  const fired=new Set();

  function tick(input){
    assert(!g.paused);
    g.tick(input);
    assert(!g.loss,g.loss);
    assert(++ticks<600/STEP,'quest stalled at '+g.s.progress);
  }
  function read(){
    while(g.s.dialogue){
      assert(g.line?.[1]?.length,'empty line');
      lines++;
      g.next();
    }
  }
  function stride(to){
    g.s.p.yaw=bearing(g.s.p,to);
    tick(forward);
  }
  function walk(to,r=.5){
    const {p}=g.s,limit=ticks+dist(p,to)*12+90;
    while(dist(p,to)>r){
      if(ticks>limit)assert.fail('blocked at '+[p.x,p.z]+' approaching '+[to.x,to.z]);
      stride(to);
    }
  }
  function use(key){
    assert.equal(g.goal.key,key);
    walk(g.goal,2);
    assert.equal(g.prompt()?.key,key);
    g.use();
    read();
  }
  function swap(i){
    while(g.s.switchTime>0)tick();
    g.swap(i);
    assert.equal(g.s.active,i);
  }
  function nearest(){
    const {p}=g.s;
    return g.near.filter(e=>!e.dead).sort((a,b)=>
      (g.s.progress===9?Number(b.wave)-Number(a.wave):0)||dist(p,a)-dist(p,b))[0];
  }

  // Aim a charged shot where the moving enemy or knot is at release.
  // Check the visible arc, allowing a foreground enemy to intercept.
  function shoot(objective=false){
    const s=g.s,{p}=s;
    while(s.cool>0&&!g.paused)tick();
    if(g.paused)return;
    for(let i=0;i<8&&!g.paused;i++)tick();
    if(g.paused)return;
    g.skill(0);g.focus();
    while(s.aim&&s.charge<(s.progress===9?.42:.8)&&!g.paused)tick();
    if(!s.aim)return;
    const target=objective?g.goal:nearest();
    if(!target)return g.cancel();
    if(objective)assert.equal(target.key,'shot');
    const d=dist(p,target);
    p.yaw=bearing(p,target);
    const angle=Math.atan2(target.y+target.h*.5-p.y-1.5+.006*d*d,d);
    assert(Number.isFinite(angle));
    for(const delta of [0,-.04,.04,-.09,.09,-.18,.18]){
      p.pitch=clamp(angle+delta,-.52,.69);
      if(g.fight.predict()?.unit)break;
    }
    fired.add(s.active);
    g.release();
    while(g.fight.b.projectiles.some(v=>v.side===0)&&!g.paused)tick();
    // Contact may change the task after the current tick's marker update.
    if(objective&&!g.paused)tick();
  }
  function knots(n=1){
    const before=g.s.shots;
    for(let i=0;i<10&&g.goal?.key==='shot';i++)shoot(true);
    assert.notEqual(g.goal?.key,'shot');
    assert(g.s.shots>=before+n);
    read();
  }
  function guard(){
    const {p,progress,quest}=g.s;
    while(g.s.progress===progress&&quest.route<30){
      const enemy=nearest();
      if(enemy&&(quest.blocked||dist(p,enemy)<7||progress===9&&dist(p,enemy)<14))shoot();
      else if(dist(p,g.goal)>3)stride(g.goal);
      else tick();
    }
    read();
  }
  function arrive(i){
    if(i>0)walk(sites[i-1]);
    for(const [x,z] of roads[i])walk({x,z});
    walk(sites[i]);
    use(i===9?'ending':'start');
  }

  for(let i=0;i<10;i++){
    assert.equal(g.s.progress,i);
    if(i===9)use('start');
    else arrive(i);
    switch(i){
      case 0:use('light');use('wood');knots();break;
      case 1:use('lift');guard();break;
      case 2:knots();use('ledger');break;
      case 3:swap(1);use('bell');guard();break;
      case 4:swap(1);use('water');knots();break;
      case 5:use('lift');guard();break;
      case 6:swap(2);shoot();use('free');use('free');use('free');break;
      case 7:swap(0);knots(2);break;
      case 8:use('altar');use('altar');break;
      case 9:swap(3);guard();swap(3);use('thread');break;
    }
    assert.equal(g.s.progress,i+1);
    const record=readSave(storage);
    assert.equal(record.progress,i+1);
    assert.equal(record.dialogue,null);
    if(resume)g=new Journey({storage,record,emit});
    g.train(0);
  }
  arrive(9);
  assert.equal(endings,1);
  assert(g.s.ended&&readSave(storage).ended);
  assert.deepEqual(g.s.visited,sites.map(site=>site.id));
  assert.deepEqual(fired,new Set([0,1,2,3]));
  const {shots,hits,kills,falls,xp,time}=g.s;
  assert.equal(falls,0);
  assert(Math.abs(time-ticks*STEP)<1e-6);
  const result={ticks,lines,shots,hits,kills,falls,xp};
  t.diagnostic((resume?'resumed ':'continuous ')+JSON.stringify(result));
  return result;
}

test('reach dawn on foot and repeat through chapter saves',t=>{
  const first=play(t,false);
  assert.deepEqual(play(t,true),first);
});
