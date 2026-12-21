import assert from 'node:assert/strict';
import test from 'node:test';
import {QuestFeedback,questFeedbackKinds} from '../src/cte/quest-feedback.mjs';
import {validatedQuestCore,validateQuestFeedbackCues} from '../tools/check-quest-feedback.mjs';

const goal=(id='cross',target=id,past=[],interaction)=>({id,primaryTarget:target,past,interaction});
function presentation(fresh=false){
  const model=new QuestFeedback(fresh),played=[],stops=[];
  const frame=(t,options)=>model.frame(t,{
    level:'full',publicTarget:true,play:(...cue)=>{played.push(cue);return true;},
    stop:()=>stops.push(t),...options
  });
  return {model,frame,played,stops};
}

test('entry and real completion produce one cue; resumed and restored facts remain silent',()=>{
  const {model,frame,played}=presentation(true);
  model.observe(goal());
  assert.equal(frame(0).kind,'enter');
  model.observe(goal());
  assert.equal(frame(2300),null);
  const past=[{id:'cross'}];
  const next=goal('wait',undefined,past);
  Object.freeze(next);
  model.observe(next);
  assert.equal(frame(2400).kind,'complete');
  model.observe(goal());
  model.observe(next);
  assert.equal(frame(4600).kind,'update');
  assert.deepEqual(played.map(([kind])=>kind),['enter','complete','update']);
  const resumed=presentation();
  resumed.model.observe(next);
  assert.equal(resumed.frame(0),null);
  resumed.model.observe(next);
  assert.equal(resumed.frame(3000),null);
});

test('polling, key repeat, mute and low motion cannot queue sounds or keep an effect alive',()=>{
  const {model,frame,played}=presentation();
  model.observe(goal('hold',null));
  assert(model.recall(0)&&!model.recall(5)&&!model.recall(719));
  assert.deepEqual(frame(12,{reduced:true}),{id:'hold',kind:'recall',start:12,flash:false});
  assert.equal(frame(2112),null);
  assert(model.recall(2200));
  assert.equal(frame(2210,{level:'subtle'}).flash,false);
  assert.equal(played[1][1],.56);
  assert(model.recall(4500));
  assert.equal(frame(4510,{level:'off'}),null);
  assert.equal(frame(4520),null);
  assert(model.recall(6000));
  assert.equal(frame(6010,{play:()=>false}).kind,'recall');
  assert.equal(played.length,2);
});

test('cutscenes coalesce facts, hidden targets make no cue, and aim and opponent turns take priority',()=>{
  const {model,frame,played,stops}=presentation(true);
  model.observe(goal());
  assert.equal(frame(0,{blocked:true}),null);
  model.observe(goal('wait',null,[{id:'cross'}]));
  assert.equal(frame(500,{blocked:true}),null);
  model.observe(goal('escape','hidden'));
  assert.equal(frame(1000,{publicTarget:false}),null);
  assert.equal(frame(1100,{busy:true}),null);
  assert.equal(frame(1200,{quiet:true}).kind,'update');
  assert.deepEqual(played,[]);
  assert(model.recall(1800));
  assert.equal(frame(1810).kind,'recall');
  assert.equal(frame(1820,{quiet:true}).kind,'recall');
  assert.deepEqual(stops,[1820]);
  model.observe({past:[]});
  assert.equal(frame(1840),null);
});

test('guards clearing is authoritative; leaving an unknown installation range or renewed blockage makes no cue',()=>{
  const {model,frame}=presentation();
  const guards=(blockers,blockingKnown=true)=>goal('rescue','resident',[],{blockers,blockingKnown});
  model.observe(guards(['a','b']));
  model.observe(guards(['b']));
  assert.equal(frame(0),null);
  model.observe(guards([],false));
  assert.equal(frame(600),null);
  model.observe(guards(['b']));
  model.observe(guards([]));
  model.observe(guards(['b']));
  assert.equal(frame(1200),null);
  model.observe(guards([]));
  assert.equal(frame(1800).kind,'unblocked');
  model.observe(guards(['b']));
  assert.equal(frame(1820),null);
  model.observe(guards(['b']));
  assert.equal(frame(3900),null);
});

test('campaign CLI and release use the compiled shared bank and reject missing feedback recipes',async()=>{
  assert(await validatedQuestCore());
  const cue={asset:'approved',gain:.2,tail:.5};
  const recipes=Object.fromEntries(questFeedbackKinds.map(kind=>[kind,cue]));
  assert.doesNotThrow(()=>validateQuestFeedbackCues(recipes,{approved:{}}));
  assert.throws(()=>validateQuestFeedbackCues({...recipes,unblocked:null},{approved:{}}),/unblocked/);
  assert.throws(()=>validateQuestFeedbackCues(recipes,{}),/recall/);
});

test('a concealed objective never advertises or spends G, including a change before presentation',async()=>{
  const {canRecallQuest,recallQuest}=await import('../src/cte/quest-guidance.mjs');
  const {model,frame,played}=presentation();
  const unit={id:'spirit'},mark={id:unit.id,unit};
  const scene={questFeedback:model};
  const app={scene,screen:'battle',engine:{active:{},b:{side:0,phase:'aim'},playerSpiritVisible:u=>!!u.manifested},
    modal:{classList:{contains:()=>false}},profile:{settings:{}}};
  const prior=globalThis.document;
  globalThis.document={hidden:false};
  try{
    model.observe(goal('hunt',unit.id));
    const check=expected=>{
      assert.equal(canRecallQuest(app),expected);
      assert.equal(recallQuest(app),expected);
    };
    check(false);
    scene.questPrimary={mark,inside:false,visible:false};
    check(false);
    unit.manifested=true;
    check(true);
    check(false);
    assert.equal(frame(performance.now(),{publicTarget:false}),null);
    assert.equal(model.lastRecall,-Infinity);
    check(true);
    assert.equal(frame(performance.now()).kind,'recall');
    check(false);
    assert.equal(played.length,1);
  }finally{
    if(prior===undefined)delete globalThis.document;
    else globalThis.document=prior;
  }
});
