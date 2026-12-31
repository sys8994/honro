import assert from 'node:assert/strict';
import test from 'node:test';
import {C,arena,encounter,groupTurn,answer} from './monster-ai-fixture.mjs';
const wall={id:'wall',kind:'rock',material:'rock',surfaceId:'wall',landable:false,
  points:[12,2,0,12,22,0,12,2,2,12,2,2,12,22,0,12,22,2]};
const ceiling={id:'roof',kind:'rock',material:'rock',surfaceId:'roof',landable:false,
  points:[5,5,2.3,5,20,2.3,12,5,2.3,12,5,2.3,5,20,2.3,12,20,2.3]};

test('air steps pay for achieved vertical distance and respect overhead clearance',()=>{
  for(const kind of ['crow','bat']){
    const {e,foe,hero,scale}=arena(kind,[wall]);
    const start={...e.actorWorld(foe)},left=foe.moveLeft;
    assert(!e.spatialLinkClear(foe,hero));
    assert(e.beginWorldEnemyMove(foe,hero,5,true));
    const goal=foe.tvPath.at(-1);
    for(let i=0;i<180&&foe.tvPath?.length;i++){
      e.travelToward(foe,goal,1/30);e.stepWorldBodies(1/30);
    }
    const rise=e.actorWorld(foe).z-start.z;
    assert(rise>.4);
    assert(left-foe.moveLeft>=rise*scale-1);
    assert(e.spatialLinkClear(foe,hero));
    const low=arena(kind,[wall,ceiling]);
    if(low.e.beginWorldEnemyMove(low.foe,low.hero,5,true))
      assert(low.foe.tvPath.every(p=>p.flightZ<2.3));
    low.foe.groundedByPull=true;
    assert.equal(low.e.beginWorldEnemyMove(low.foe,low.hero,5,true),false);
  }
});

test('summon queue keeps owner and duration, and echoes never take a turn',()=>{
  const {e,b,hero,foe,scale}=arena('shade');
  const spirits=[['lantern','O12'],['gleaner','O11'],['echo','O15'],['sew','O13']].map(([kind,skill],i)=>
    e.spawnSummon(hero,kind,(14+i)*scale,10*scale,1,skill));
  assert(spirits.every(Boolean));
  const before=spirits.map(u=>({at:{...e.actorWorld(u)},end:u.summonExpires}));
  const queued=e.runSummonTurn(hero.id);
  assert.ok(queued>=1&&!b.summonTurn.queue.some(id=>e.unit(id).summonKind==='echo'),'반향령은 따로 행동하지 않는다');
  for(let i=0;i<700&&b.summonTurn;i++){
    e.planningBudget(4);e.stepSummonTurn(1/30);e.stepWorldBodies(1/30);
    for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
  }
  assert(!b.summonTurn);
  assert(foe.hp<foe.maxHp);
  for(const [i,u] of spirits.entries()){
    assert.equal(u.summonOwner,hero.id);assert.equal(u.summonExpires,before[i].end);
  }
});

test('only a legal published warden pattern consumes a turn in the rotation',()=>{
  for(const kind of ['naruWarden','bridgeWarden']){
    for(const second of [false,true])for(const height of [0,1.9,5]){
      const {e,hero,foe}=encounter(kind,height,second),s=foe.honroMonsterState;
      s.cooldown=1;
      for(let i=0;i<2;i++)assert(!e.tryEnemySpecialAction(foe,hero));
      assert.equal(s.cooldown,1);
      s.cooldown=0;
      assert.equal(e.tryEnemySpecialAction(foe,hero),height<5);
      assert.equal(s.nextCast,Number(second)+Number(height<5));
      if(height<5)assert.equal(foe.honroMonsterWindup.shape,
        height===0&&second===(kind==='bridgeWarden')?'lane':'area');
    }
  }
});

test('real grouped warnings survive save, respond once, honor evasion and caster displacement',()=>{
  for(const id of ['naruWarden','bridgeWarden','HSH02','HWD02']){
    const q=encounter(id);
    groupTurn(q,15);
    const {foe,hero,b,Engine}=q;
    const cast=u=>u.enemyEffectCast??u.honroMonsterWindup;
    assert.equal(cast(foe)?.seen,true,id);
    const saved=JSON.stringify(b);
    for(const variant of ['hit','dodge','shift','no-response','interrupt']){
      const e=new Engine(JSON.parse(saved)),f=e.unit(foe.id),h=e.unit(hero.id);
      const turn={e,b:e.b,hero:h,foe:f};
      assert.equal(cast(f)?.serial,cast(foe).serial);
      if(variant==='interrupt'&&!id.startsWith('H'))continue;
      if(variant==='interrupt'){
        e.hurt(f,32,h.id,true);
        assert(!cast(f)&&f.enemyEffectRecovery);
      }
      if(variant!=='no-response')answer(turn);
      if(variant==='dodge')e.worldBodies.place(h,{x:13,y:16,z:0},true);
      if(variant==='shift')e.worldBodies.place(f,{x:9,y:12,z:0},true);
      e.b.round++;
      groupTurn(turn);
      assert(!cast(f));
      assert.equal(h.hp<h.maxHp,variant==='hit',id+' '+variant);
      if(variant!=='hit')continue;
      if(id==='HSH02')assert.equal(h.enemySoftBind?.factor,.55);
      if(id==='HWD02')assert(h.hpx.velocity.x>0);
      if(!id.startsWith('H'))assert.equal(f.honroMonsterState.cooldown,1);
      assert.equal(e.b.teamEnds[0],1);
      assert.equal(e.b.enemyTurn.completed.filter(v=>v===f.id).length,1);
    }
  }
});

test('converted flyer keeps HPX flight and spends one owner action',()=>{
  const {e,b,hero,foe,scale}=arena('crow');
  const victim=C.makeUnit('knight',1,14*scale,12*scale,{id:'victim',honroType:'shade',
    hp:2000,maxHp:2000,awake:true,loadout:['HSH01']});
  b.units.push(victim);
  e.worldBodies.place(victim,{x:14,y:12,z:0},true);
  assert(e.captureEnemy(foe,hero,8));
  const actions=foe.enthrall.actions,from={...e.actorWorld(foe)};
  assert.equal(e.runSummonTurn(hero.id),1);
  for(let i=0;i<450&&b.summonTurn;i++){
    e.planningBudget(4);e.stepSummonTurn(1/30);e.stepWorldBodies(1/30);
  }
  assert(!b.summonTurn);
  assert.equal(foe.enthrall.owner,hero.id);
  assert.equal(foe.enthrall.actions,actions-1);
  assert(foe.hpx.target&&e.actorWorld(foe).x>from.x+.2);
  assert(victim.hp<victim.maxHp);
});

test('a covered flyer can exit sideways, but a sealed lane offers no flight',()=>{
  const short={...wall,points:[12,11.6,0,12,12.4,0,12,11.6,5,12,11.6,5,12,12.4,0,12,12.4,5]};
  const q=arena('bat',[short,ceiling]);
  assert(!q.e.spatialLinkClear(q.foe,q.hero));
  assert(q.e.beginWorldEnemyMove(q.foe,q.hero,6,true));
  assert(Math.abs(q.foe.tvPath.at(-1).y/q.scale-12)>1);
  const sealed=arena('bat',[wall,ceiling]);
  assert(!sealed.e.beginWorldEnemyMove(sealed.foe,sealed.hero,6,true));
});

test('a failed special checks the new position, a dead target cannot consume a warning',()=>{
  const q=encounter('naruWarden'),{b,e,hero,foe}=q;
  e.worldBodies.place(hero,{x:15,y:12,z:0},true);
  assert(!e.tryEnemySpecialAction(foe,hero));
  const skill=C.SKILLS.HBM01;
  const place={...e.actorWorld(foe)};
  Object.assign(b,{active:foe.id,side:1,phase:'enemy',turnAge:.5,queue:[foe.id]});
  e.worldAttackPlans.set(foe,{actor:foe,round:b.round,phase:'move',probes:0,repositions:0,
    checkedSpecial:true,specialTarget:hero,specialFrom:place,specialTo:{...e.actorWorld(hero)},specialScene:b.sceneVersion});
  e.worldBodies.place(foe,{x:12.5,y:12,z:0},true);
  e.worldEnemyAction(foe,hero,[skill]);
  assert.equal(foe.honroMonsterWindup?.target,hero.id);
  const other=encounter('HWD02');
  groupTurn(other);
  answer(other);
  other.hero.dead=true;other.hero.hp=0;
  other.e.enemyAction(other.foe);
  assert(!other.foe.enemyEffectCast);
  assert.equal(other.b.shot,0);
});
