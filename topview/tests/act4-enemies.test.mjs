import assert from 'node:assert/strict';
import test from 'node:test';
import {C} from './monster-ai-fixture.mjs';
import {actorIdentity} from '../src/actor-geometry.mjs';
import {CTE_ACTORS} from '../src/cte/editor-actors.mjs';
import {at,enemyTurn,field,flatGap,manifest} from './enemy-field-fixture.mjs';

const kinds=['mudCrab','seaLamp','lampKeeper','netGhost'];

test('the shore: canon rows, own bodies, own clips',()=>{
  for(const kind of kinds){
    const row=C.MONSTER_KINDS[kind],stats=C.monsterStats(kind,20),u=HonroWorld.createEnemy({units:[]},{kind,level:20,x:0,y:0});
    assert.deepEqual([u.name,u.maxHp,u.attack,[...u.loadout]],[row.name,stats.hp,stats.attack,[...row.skills]],kind);
    for(const id of row.skills)assert.ok(C.SKILLS[id],kind+' '+id);
    const {model,physicalProfile}=actorIdentity(u,33);
    assert.deepEqual([model,physicalProfile],[kind,kind]);
    for(const clip of ['Idle','Walk','Prepare','Attack','Recover','Hurt','Death'])assert.ok(manifest[model].clips[clip]>0,model+' '+clip);
    assert.equal(CTE_ACTORS[kind].name,row.name);
  }
});

test('the crab shoves outward and loses its footing afterwards',()=>{
  const q=field([['mudCrab',12,12,20]],{heroes:[['archer',14.8,12]],stage:33}),{foe,hero}=q,from=at(q,hero).x;
  let open=false;for(let round=1;round<7&&!open;round++){enemyTurn(q,round);open=(foe.honroMonsterState?.exposedUntil??0)>q.b.teamEnds[0]-1;}
  assert.ok(open,'the shove ends off balance');
  assert.ok(at(q,hero).x>from+.3,'moved '+(at(q,hero).x-from));
});

test('the lamp and the net draw their catch in; the hull strikes what it has hauled close',()=>{
  const lamp=field([['seaLamp',12,12,20]],{heroes:[['archer',16.4,12]],stage:33});
  for(let round=1;round<5&&!lamp.foe.honroMonsterWindup;round++)enemyTurn(lamp,round);
  assert.equal(lamp.foe.honroMonsterWindup?.kind,'seaLamp');
  const q=field([['netGhost',8,12,23]],{heroes:[['archer',14.6,12]],stage:39}),seen=new Set();
  let gap=flatGap(at(q,q.foe),at(q,q.hero)),drawn=0;
  for(let round=1;round<16&&seen.size<2;round++){enemyTurn(q,round);const w=q.foe.honroMonsterWindup;if(w)seen.add(w.shape);const now=flatGap(at(q,q.foe),at(q,q.hero));drawn=Math.max(drawn,gap-now);gap=now;q.hero.hp=q.hero.maxHp;}
  assert.ok(seen.has('lane')&&seen.has('area'),[...seen].join());
  assert.ok(drawn>.8,'drawn '+drawn);
});

test('the lamp keeper winds a far hero in and sweeps a near one away, then stands open',()=>{
  const q=field([['lampKeeper',8,12,24]],{heroes:[['archer',15.2,12]],stage:37}),seen=new Set();let gap=flatGap(at(q,q.foe),at(q,q.hero)),drawn=0,thrown=0,open=false;
  for(let round=1;round<18&&!(seen.size===2&&open&&thrown>.3);round++){enemyTurn(q,round);const w=q.foe.honroMonsterWindup;if(w)seen.add(w.shape);const now=flatGap(at(q,q.foe),at(q,q.hero));drawn=Math.max(drawn,gap-now);thrown=Math.max(thrown,now-gap);gap=now;
    open||=(q.foe.honroMonsterState?.exposedUntil??0)>q.b.teamEnds[0]-1;q.hero.hp=q.hero.maxHp;}
  assert.ok(seen.has('lane')&&seen.has('area'),[...seen].join());assert.ok(drawn>.5,'drawn '+drawn);assert.ok(thrown>.3,'thrown '+thrown);assert.ok(open);
});
