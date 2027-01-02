// The rules of the journey run against a small field: what may be done early,
// what is said when it may not, and what each step tells.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import vm from 'node:vm';
import {act2Chapters,act2Plans} from '../../shared/act2-data.mjs';
import {bindQuestPlan,currentQuest} from '../src/cte/quest-guidance.mjs';
import {journeyQuestPlan} from '../src/cte/quest-progress.mjs';

const plans=act2Plans(await act2Chapters());
const source=await readFile(new URL('../../shared/runtime/act2-journey.js',import.meta.url),'utf8');
const pick=(o,...keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));

function field(stage,places,at){
  const app={stage:{},notices:[],notify(text){this.notices.push(text);},event(){},dirty:false};
  const g=vm.createContext({console,HONRO_ACT2_JOURNEY:plans,HonroAct2:{memory:b=>b.honroState.act2},
    HonroTopview:{journeyWithin:(b,u,p,r)=>Math.hypot(u.x-p.x,u.y-p.y)<=r*112.5}});
  vm.runInContext(source,g);
  const hero={id:'p-archer',cls:'archer',side:0,hp:1,x:0,y:0};
  const b={honroStage:stage,round:1,active:hero.id,units:[hero],honroAct2Steps:plans[stage].steps,
    honroMarkers:Object.entries(places).map(([id,x])=>({id,action:'act2',x:x*112.5,y:0,z:0})),
    honroState:{act2:{done:{},checkpoints:[],holds:{},events:{}}},
    honroJourney:{flags:{},at:{},counts:{},fired:{},walks:{},hidden:{}}};
  app.engine={b,active:hero};
  return {g,b,app,hero,J:g.HonroAct2Journey,go:x=>{hero.x=x*112.5;}};
}
const places={sluice:0,narrow:20,'narrow-foot':20,wheel:100,exit:60,out:60,ungaek:90,summit:80,passage:40};
const near=(f,id)=>f.b.honroMarkers.find(m=>m.id===id);

test('15 · either route to the cleft keeps the living enemies and records only an actual inspection',()=>{
  for(const bypass of [false,true]){
    const f=field(15,places),{J,b,app}=f;
    app.profile={};
    b.units.push({side:1,id:'foe',hp:10});
    const [sluice,passage]=J.steps(b);
    assert.equal(J.satisfied(b,sluice),false);
    if(bypass){f.go(40);assert.ok(J.satisfied(b,sluice));}
    J.run(app,sluice.effects);
    f.go(40);assert.ok(J.satisfied(b,passage));
    J.run(app,passage.effects);
    assert.equal(app.profile.honroAct2Ways[15],bypass?'outside':'inside');
    assert.equal(b.units[1].hp,10);
  }
});

test('16 · wheel first without a visit to the board, then return on foot',()=>{
  const f=field(16,places),{J,b}=f;
  f.go(100);
  assert.equal(J.offered(b,near(f,'wheel')),true);
  b.honroState.act2.done.wheel=true;
  const left=J.steps(b).filter(s=>!J.satisfied(b,s)).map(s=>s.id);
  assert.deepEqual([...left],['out']);
});

test('16 · the talk is open from the start and never stands in the way',()=>{
  const f=field(16,places);
  assert.equal(f.J.offered(f.b,near(f,'ungaek')),true);
  assert(!f.J.steps(f.b).some(s=>s.id==='ungaek'));
});

test('a later work met too soon names what comes first; done or open work does not',()=>{
  const f=field(17,{jeja:0,testimony:10,record:20,out:30}),{J,b}=f;
  assert.match(J.ahead(b,'record'),/^먼저 할 일 · .+/);
  assert.equal(J.ahead(b,'jeja'),null);
  b.honroState.act2.done.record=true;
  assert.equal(J.ahead(b,'record'),null);
});

test('every act 2 step has something to say in the goal card, without entering the packet',()=>{
  for(const [stage,plan] of Object.entries(plans)){
    const quest=journeyQuestPlan(plan.steps,()=>true,'t');
    const f=field(+stage,Object.fromEntries(plan.steps.flatMap((s,i)=>[s.id,...[s.at||[]].flat()].map(id=>[id,i*50]))));
    const before=globalThis.HonroAct2Journey,topview=globalThis.HonroTopview;
    globalThis.HonroAct2Journey=f.J;globalThis.HonroTopview={arrivalRadius:x=>x};
    try{
      bindQuestPlan(f.b,quest);
      for(const row of quest.flat()){
        const s=plan.steps.find(q=>q.id===row.id);
        assert.equal(row.condition,s.hint??'',`${stage} ${s.id}`);
      }
      f.b.phase='aim';f.go(999);
      // 둘레를 보는 처치 단계는 그 자리에 적이 있어야 열려 있다.
      const first=plan.steps.find(s=>!s.optional),spot=f.J.point(f.b,first.at||first.id);
      if(first.kind==='clear'&&!first.group)f.b.units.push({id:'left',side:1,hp:1,maxHp:1,x:spot.x,y:spot.y,z:spot.z});
      const shown=currentQuest(f.b,{},null,[]);
      if(first.hint||first.kind!=='interact')assert(shown.detail,`${stage} ${first.id} ${JSON.stringify(pick(shown,'id','detail'))}`);
    }finally{globalThis.HonroAct2Journey=before;globalThis.HonroTopview=topview;}
  }
});

test('only the way out speaks of work left behind, and once',()=>{
  const f=field(16,places),{J,b,app}=f;
  app.actorBoundary={id:'p-archer'};app.engine.unit=id=>b.units.find(u=>u.id===id);
  app.sayLines=()=>false;app.event=()=>{};
  for(const x of [20,60,60]){f.go(x);J.early(app);}
  assert.deepEqual(app.notices,['먼저 할 일 · 바깥 손잡이 돌리기']);
});

test('14 · each exit still chooses its own side of the sluice',()=>{
  for(const side of ['low','high']){
    const f=field(14,{'exit-low':0,'exit-high':30}),{app,J,b}=f;
    app.profile={};f.go(side==='high'?30:0);
    const exit=J.steps(b).find(s=>s.id==='out');
    assert.ok(J.satisfied(b,exit));
    J.run(app,exit.effects);
    assert.equal(app.profile.honroAct2Ways[14],side);
    assert.equal(plans[15].entry[side]??'start',side==='high'?'start-high':'start');
  }
});

test('17 → 18 · the repaired axle has no hold, the bell can still rise by waiting or cutting',()=>{
  const temple=field(17,{});
  assert.deepEqual([...temple.J.steps(temple.b)].map(s=>s.id),['jeja','testimony','record','axle','repair']);
  const {b,J}=field(18,{signal:0});
  const [signal,lift]=J.steps(b);
  assert.equal(signal.id,'signal');
  b.honroState.act2.done.signal=true;
  b.honroState.act2.holds.lift={progress:1};
  b.sceneryDamage=[{id:'cord-west'},{id:'cord-east'}];
  assert.equal(J.satisfied(b,lift),false);
  b.sceneryDamage.push({id:'cord-north'});
  assert.ok(J.satisfied(b,lift));
  b.sceneryDamage=[];
  b.honroState.act2.holds.lift.progress=2;
  assert.ok(J.satisfied(b,lift));
});

test('16 · a straggler, a second crossing and a restored turn cannot sound the stone twice',()=>{
  const f=field(16,{'cave-mouth':30,exit:60,summit:90}),{g,b,app}=f;
  const heard=[];
  g.HonroTopview.journeyCue=(_,id)=>heard.push(id);
  g.HonroNarrativeCatalogue={rows:id=>[['서술',id]]};
  app.engine.flow={listen:key=>{heard.push(key);return true;}};
  b.phase='flow';
  b.units.push({...f.hero,id:'p-mage',cls:'mage',x:30*112.5});
  b.honroState.act2.done.wheel=true;
  const step=x=>{f.go(x);g.HonroAct2.tick(app,1/30);};
  step(0);assert.deepEqual(heard,[]);
  step(30);step(30);step(10);
  b.honroJourney=structuredClone(b.honroJourney);
  step(30);
  assert.deepEqual(heard,['stone','events.stone']);
});

test('the way out is not taken while somebody is still hunted, and is taken the moment nobody is',()=>{
  const f=field(16,places),{b,g}=f,asked=[],view=g.HonroAct2.state;let hunted=[{id:'foe'}];
  g.HonroTopview.huntersOf=(_,care,fighters)=>{asked.push([care,fighters]);return hunted;};
  b.honroState.act2.done.wheel=true;
  f.go(0);assert.equal(view(b).complete,false);assert.equal(asked.length,0,'nobody is asked before the last step is reached');
  f.go(60);
  const held=view(b);
  assert.equal(held.complete,false);assert.equal(held.threats.length,1);assert.equal(held.summary.length>0,true);
  hunted=[];assert.equal(view(b).complete,true);assert.equal(view(b).threats.length,0);
});

test('a step reached in the middle of the road is never held, a long quiet talk is',()=>{
  const held={huntersOf:()=>[{id:'foe'}]};
  const a=field(15,places);Object.assign(a.g.HonroTopview,held);
  a.go(40);assert.ok(a.J.satisfied(a.b,a.J.steps(a.b)[0]));
  const quiet=plans[17].steps.find(s=>s.id==='testimony');
  assert.equal(quiet.quiet,true);
});
