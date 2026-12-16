import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {campaignQuestConditions,compileQuestPlan} from '../src/cte/quest-progress.mjs';
import {bindQuestPlan,currentQuest,questArrival,selectQuest} from '../src/cte/quest-guidance.mjs';
import {buildQuestPlan,questSource} from '../tools/cte-quest-plan.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {activeTargets} from '../src/field-signals.mjs';
import {arrivalRadius} from '../src/arrival-radius.mjs';

const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
async function packet(stage){
  const name=String(stage).padStart(2,'0');
  return JSON.parse(gunzipSync(await readFile(new URL(`../data/cte-act1-${name}-world3d.json.gz`,import.meta.url))));
}
const living=(id,name,x=0,y=50)=>({id,name,x,y,h:30,side:0,hp:90,maxHp:100});
const fixture=()=>({phase:'aim',round:1,units:[],honroMarkers:[],honroEvents:[],honroState:{}});
const result={complete:false,objectiveReady:false,settlementProgress:0,settleRounds:2};

test('arrival conditions generate guidance with one shared socket and no chapter metadata',()=>{
  const site={x:17,y:40,z:4,surfaceId:'ground'},field={anchors:{ridge:site},labels:{ridge:'고개 끝 능선'},events:[]};
  const rules=campaignQuestConditions({objective:'arrival',destination:{id:'ridge'}},field,0);
  const plan=compileQuestPlan(rules,field);
  assert.deepEqual(compileQuestPlan(rules,field),plan);
  const b=fixture();b.honroMapAnchors=field.anchors;
  bindQuestPlan(b,plan);globalThis.HonroTopview={arrivalRadius};
  const view=()=>currentQuest(b,result);
  assert.equal(view().title,'고개 끝 능선 도착');
  assert.equal(view().targets[0].x,questArrival(b).x);
  site.x+=40;
  assert.equal(view().targets[0].x,57);
  delete field.anchors.ridge;
  assert.throws(()=>compileQuestPlan(rules,field),/지지면.*ridge/);
  field.anchors.ridge=site;
  assert.throws(()=>compileQuestPlan([[{...rules[0][0],type:'missing'}]],field),/미등록 유형/);
  assert.throws(()=>compileQuestPlan([[rules[0][0],rules[0][0]]],field),/중복/);
  assert.throws(()=>compileQuestPlan([[]],field),/하위 단계/);
  delete field.labels.ridge;
  assert.throws(()=>compileQuestPlan(rules,field),/공개 이름/);
});

test('all ten shipped packets match the active chapter and their authored bindings',async()=>{
  for(let stage=1;stage<=10;stage++){
    const p=await packet(stage),map=cteCampaignMap(p,p.campaign.manifest),source=await questSource(stage);
    const fresh=buildQuestPlan(stage,map,source);
    assert.deepEqual(p.campaign.questPlan,JSON.parse(JSON.stringify(fresh)),`chapter ${stage}`);
    if(stage===1){
      const mismatch=structuredClone(map);mismatch.anchors['marker-7']={...map.anchors['marker-7'],x:map.anchors['marker-7'].x+1};
      assert.throws(()=>buildQuestPlan(stage,mismatch,source),/마커와 출구 소켓/);
    }
    if(stage===5){
      source.chapter.markers.find(m=>m.action==='ritual').requiredClass='archer';
      assert.throws(()=>buildQuestPlan(stage,map,source),/의식 담당자/);
    }
    if(stage===7){
      source.chapter.markers=source.chapter.markers.filter(m=>m.id!=='resident-marker-2');
      assert.throws(()=>buildQuestPlan(stage,map,source),/주민은 3명/);
    }
    if(stage===9){
      source.chapter.markers.find(m=>m.id==='receiver-east').label='';
      assert.throws(()=>buildQuestPlan(stage,map,source),/공개 이름/);
    }
  }
});

test('witness reads the exact auto-event region and only releases on completed story',async()=>{
  const p=await packet(1),b=fixture(),region={x:53,y:31,z:8,radius:270,surfaceId:'ground'};
  globalThis.HonroTopview={arrivalRadius};
  b.honroMapAnchors={exit:{x:37,y:41,z:7,surfaceId:'ground'}};
  b.honroEvents=[{id:'witness',when:{region}}];
  bindQuestPlan(b,p.campaign.questPlan);
  const show=()=>currentQuest(b,result);
  assert.equal(show().targets[0].id,'witness');
  assert.equal(show().targets[0].radius,region.radius);
  assert.equal(show().targets[0].surfaceId,region.surfaceId);
  assert.equal(show().interaction,undefined);
  b.honroState.completedStory={[p.campaign.questPlan[0][0].eventCompletion]:true};
  assert.equal(show().id,'exit');
  assert.equal(show().targets[0].x,b.honroMapAnchors.exit.x);
  b.phase='won';
  assert.deepEqual(show().targets,[]);
});

test('rescue uses real guards, one selection, free order and the settlement counter',async()=>{
  const p=await packet(7),b=fixture();
  const guards=[living('dog-1','들개',3),living('dog-2','들개',5)];
  for(const [i,name] of ['덕수','월이','칠복'].entries()){
    const resident=living('resident-'+(i+1),name,i*1000);
    b.units.push(resident);
    b.honroMarkers.push({id:'resident-marker-'+(i+1),action:'rescue',target:resident.id,rescueGuards:i===0?guards.map(g=>g.id):[]});
  }
  b.units.push(...guards);
  for(const u of guards)u.side=1;
  Object.assign(b,{tvCteCampaign:'cte-act1',honroAct1SiteRevision:1,honroStage:7});
  const G={HonroTopview:{rescueGuardOnShelf:()=>true,arrivalRadius},HonroQuestTargets:{records:()=>[]}};
  vm.runInNewContext(await read('shared/runtime/objectives.js'),{globalThis:G});
  Object.assign(globalThis,G);
  bindQuestPlan(b,p.campaign.questPlan);
  const show=(candidates=[])=>currentQuest(b,result,null,candidates);
  const first=show();
  assert.equal(first.primaryTarget,'resident-marker-1');
  assert.equal(first.detail,'들개 2마리가 구조를 막고 있습니다.');
  assert.deepEqual(first.targets.map(t=>t.unitId),['resident-1','dog-1','dog-2']);
  assert.deepEqual(activeTargets({missionTargets:first.targets}, {b,unit:id=>b.units.find(u=>u.id===id),playerSpiritVisible:()=>true}).map(t=>t.id),
    ['resident-marker-1','dog-1','dog-2']);
  guards.forEach(u=>u.stun=1);
  assert.equal(show([{marker:b.honroMarkers[0],ok:true,blockers:[]}]).interaction.key,'E');
  guards[0].stun=0;
  assert.deepEqual(show().interaction.blockers,['dog-1']);
  selectQuest(b,'resident-marker-3');
  assert.equal(show().primaryTarget,'resident-marker-3');
  const saved=structuredClone(b);
  bindQuestPlan(saved,p.campaign.questPlan);
  assert.equal(currentQuest(saved,result).primaryTarget,'resident-marker-3');
  b.honroMarkers[1].collected=true;
  assert.equal(show().id,'resident-marker-3');
  b.honroMarkers.forEach(m=>m.collected=true);
  assert.equal(show().id,'settle');
  assert.equal(show().progress.max,2);
  assert.ok(show().targets.every(t=>t.questRole==='protect'));
});

test('water ritual leaves and re-enters the same phase without retiring its target',async()=>{
  const p=await packet(5),b=fixture();
  b.honroMarkers=[{id:'receiver-5',x:40,y:50}];
  const wood={id:'cliff-cleat',hp:120,maxHp:320};
  b.honroQuestTargets=[wood];
  b.units=[living(wood.id,'주박목',80,80)];
  globalThis.HonroTopview={arrivalRadius};
  bindQuestPlan(b,p.campaign.questPlan);
  const show=()=>currentQuest(b,result);
  assert.equal(show().id,'receiver-5');
  b.honroState.ritual={active:true};
  assert.equal(show().id,'cliff-cleat');
  assert.deepEqual(show().progress,{value:120,max:320,unit:'내구도'});
  b.honroState.ritual.active=false;
  assert.equal(show().id,'receiver-5');
  b.honroState.ritual.active=true;
  assert.equal(show().id,'cliff-cleat');
  b.honroMarkers[0].collected=wood.broken=true;
  assert.equal(show().id,'settle');
  assert.deepEqual(show().targets,[]);
});

test('a public automatic dialogue starts on approach while other events wait for the ordinary boundary',async()=>{
  const b=fixture(),u=living('p-archer','설오');
  Object.assign(b,{tvCteCampaign:'cte-act1',side:0,active:u.id,units:[u],teamEnds:[0,0],projectiles:[],events:[]});
  b.honroState.flags={};
  const region={x:0,y:35,radius:100,tvCteSite:true};
  b.honroEvents=[{id:'witness',when:{region},action:null},{id:'unrelated',when:{region},action:null}];
  const engine={b,alive:()=>[],heroesAlive:()=>[u],unit:id=>id===u.id?u:null};
  const app={engine};
  const G={
    HonroTopview:{atGroundSite:()=>true,questStartsDialogue:(_b,id)=>!id||id==='witness'},
    HonroAllies:{execute:()=>true},HonroQuestTargets:{records:()=>[]},
    HonroStoryContent:{eventLines:(_app,ev)=>[['나무꾼',ev.id]]},
    HonroStory:{start:(app,lines)=>{app.dialogue=lines;}}
  };
  vm.runInNewContext(await read('shared/runtime/encounters.js'),{globalThis:G});
  G.HonroEncounters.update(app,0,{});
  assert.equal(app.dialogue[0][1],'witness');
  assert.equal(b.honroState.flags['event:witness'],true);
  assert.equal(b.honroState.flags['event:unrelated'],undefined);
});

test('a maintained ritual is removed from the contextual input choices',async()=>{
  const u=living('p-mage','담허'),b=fixture();
  b.honroState.ritual={active:true,holderId:u.id};
  b.honroMarkers=[{id:'receiver-5',action:'ritual',x:0,y:0}];
  const G={};
  const document={addEventListener(){}};
  vm.runInNewContext(await read('shared/runtime/interactions.js'),{globalThis:G,document});
  const app={engine:{b,active:u,gateCandidate:()=>null}};
  assert.equal(G.HonroInteractions.candidates(app).length,0);
});
