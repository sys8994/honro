import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {campaignQuestConditions,compileQuestPlan,koreanParticle,questGlyphs} from '../src/cte/quest-progress.mjs';
import {bindQuestPlan,currentQuest,questArrival,selectQuest} from '../src/cte/quest-guidance.mjs';
import {buildQuestPlan,questSource} from '../tools/cte-quest-plan.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {activeTargets,prepareQuestTargets,questEdge,questRim} from '../src/field-signals.mjs';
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
  assert.equal(view().feedbackSymbol,'◇');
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

test('typical Korean endings and the camera-plane edge do not flip behind the eye',()=>{
  assert.equal(koreanParticle('길','으로','로'),'길로');
  assert.equal(koreanParticle('고개','으로','로'),'고개로');
  assert.equal(koreanParticle('외문','으로','로'),'외문으로');
  assert.equal(koreanParticle('노위','이','가'),'노위가');
  for(const depth of [-2,-.001,0,.001,2]){
    const at={x:Infinity,y:Infinity,depth,bearingX:2,bearingY:0};
    assert.deepEqual(questEdge(at,960,640,110,490),{x:938,y:320,angle:0});
  }
  for(const at of [{depth:-3,bearingX:0,bearingY:0},{depth:3,bearingX:0,bearingY:0}]){
    const point=questEdge(at,390,640,120,520);
    assert.equal(point.x,195);
    assert.equal(point.y,at.depth>0?120:520);
  }
});

test('the words to a goal out of sight stay at the rim, clear of every panel and of whoever is to walk',()=>{
  // As measured in the running game. panels: title, goal, party, turn and its cord, map, pad, deck, buttons, key caps, wind, hint.
  // walker: the one who acts, from the top of the health bar to the feet. bark: what somebody is saying.
  const views=[
    {w:960,h:540,top:82,walker:[455,154,505,289],bark:[12,132,456,218],panels:[[12,10,48,46],[56,18,173,38],[12,54,50,95],[350,12,610,43],[12,112,111,162],[820,12,948,156],[12,422,76,448],[225,480,735,540],
      [873,163,948,183],[16,398,35,417],[425,424,535,451],[757,416,948,448],[751,393,794,411],[801,393,820,411],[839,393,858,411],[779,12,813,46],[468,12,492,72]]},
    {w:390,h:844,top:112,walker:[161,372,197,466],bark:[20,182,371,262],panels:[[6,2,50,46],[58,2,155,46],[163,2,207,46],[223,4,286,44],[6,47,284,99],[291,6,384,111],[6,691,141,834],[200,664,384,844],
      [325,115,384,130],[132,569,258,592],[6,102,50,146],[340,132,384,176]]},
    {w:667,h:375,top:375*.17,walker:[308,64,360,206],bark:[12,132,310,214],panels:[[6,2,50,46],[58,16,157,32],[165,2,209,46],[257,10,411,32],[6,47,183,99],[579,6,661,85],[6,223,139,365],[471,191,661,375],
      [602,89,661,104],[271,277,396,300],[187,47,231,91],[528,6,572,50]]}];
  const box=([left,top,right,bottom])=>({left,top,right,bottom});
  const apart=(a,b)=>a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom;
  const turned=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*180/Math.PI;
  for(const {w,h,top,walker,panels,bark} of views)for(const speaking of [false,true])for(const width of [90,120,150]){
    const cover=[...panels,...(speaking?[bark]:[])].map(box),man=box(walker),middle=Math.max(top,Math.min(h-24,h/2));
    let silent=0;
    for(let turn=0;turn<=360;turn+=.5){
      const way=turn*Math.PI/180,rim=questRim({depth:9,bearingX:Math.cos(way)*50,bearingY:Math.sin(way)*50},{w,h},top,cover,width,man);
      const where=`${w}x${h}${speaking?' bark':''} ${turn}° ${width}`;
      if(!rim){silent++;continue;}
      const {p,x,y}=rim,words=box([x,y,x+width,y+34]),arrow=box([p.x-5,p.y-5,p.x+5,p.y+5]);
      assert(words.left>=5&&words.right<=w-5&&words.top>=4&&words.bottom<=h,where);
      assert(apart(words,arrow),where);
      for(const r of [...cover,man])assert(apart(words,r)&&apart(arrow,r),where+' '+JSON.stringify(r));
      assert(turned(p.angle,way)<1e-6,where+' the arrow points the true way');
      assert(turned(Math.atan2(p.y-middle,p.x-w/2),way)<=76,where+' and stands on that side');
    }
    assert(silent<=(speaking?.34:.06)*721,`${w}x${h} ${speaking} ${width}: silent for ${silent/2}°`);
  }
  // The map in the corner lowers only what would stand under it.
  const [{w,h,top,panels}]=views,cover=panels.map(box);
  assert.equal(questRim({depth:9,bearingX:8,bearingY:-40},{w,h},top,cover,120).p.y,82);
  const under=questRim({depth:9,bearingX:40,bearingY:-6},{w,h},top,cover,120).p;
  assert(under.x>820&&under.y>=183+16,JSON.stringify(under));
});

test('nobody is shown the way while an arrow flies, its result is watched or the others move',()=>{
  const mark={id:'witness',questRole:'witness',primary:true,label:'나무꾼',x:900,y:0,z:18};
  const scene={missionGuide:{},activeTargets:[mark],questProjection:()=>({x:700,y:-300,depth:30}),
    questSiteVisible:()=>false,screenXYZ:()=>({x:480,y:270,depth:12})};
  const e={active:{id:'p-archer'},actorWorld:()=>({x:0,y:0,z:0}),combat3d:{toWorldXY:(x,y)=>({x:x/20,y:y/20})}};
  const shown=(side,phase)=>{
    prepareQuestTargets(scene,{...e,b:{side,phase}},new Map(),{w:960,h:540},true,false);
    assert.equal(scene.questPrimary.mark,mark);
    return [scene.questPrimary.measure,!!scene.questDirection,!!scene.questBearing,!!scene.questWalker];
  };
  assert.deepEqual(shown(0,'aim'),['48 m · ↑18 m',true,true,true]);
  for(const [side,phase] of [[0,'flight'],[0,'review'],[0,'transition'],[1,'enemy'],[1,'flight'],[0,'ally'],[0,'summon']])
    assert.deepEqual(shown(side,phase),[undefined,false,false,false],phase);
});

test('all ten shipped packets match the active chapter and their authored bindings',async()=>{
  for(let stage=1;stage<=10;stage++){
    const p=await packet(stage),map=cteCampaignMap(p,p.campaign.manifest),source=await questSource(stage);
    const fresh=buildQuestPlan(stage,map,source);
    assert.deepEqual(p.campaign.questPlan,JSON.parse(JSON.stringify(fresh)),`chapter ${stage}`);
    for(const step of fresh.flat())assert(questGlyphs[step.feedbackRole]?.length,step.id);
    if(stage===1){
      const mismatch=structuredClone(map);mismatch.anchors['marker-7']={...map.anchors['marker-7'],x:map.anchors['marker-7'].x+1};
      assert.throws(()=>buildQuestPlan(stage,mismatch,source),/마커와 출구 소켓/);
    }
    if(stage===5){
      source.chapter.markers.find(m=>m.action==='ritual').requiredClass='archer';
      assert.throws(()=>buildQuestPlan(stage,map,source),/의식 담당자/);
    }
    if(stage===7){
      const second=source.chapter.markers.find(m=>m.id==='resident-marker-2');
      second.target='resident-1';
      assert.throws(()=>buildQuestPlan(stage,map,source),/서로 다른 세 주민/);
      second.target='resident-missing';
      assert.throws(()=>buildQuestPlan(stage,map,source),/배우 목록과 목표 대상/);
      second.target='resident-2';
      second.label='덕수';
      assert.throws(()=>buildQuestPlan(stage,map,source),/표기와 실제 주민/);
      source.chapter.markers=source.chapter.markers.filter(m=>m.id!=='resident-marker-2');
      assert.throws(()=>buildQuestPlan(stage,map,source),/주민은 3명/);
    }
    if(stage===9){
      const mismatch=structuredClone(map);
      const ids=source.chapter.markers.filter(m=>m.action==='receiver').map(m=>m.id);
      mismatch.anchors[ids[1]]=mismatch.anchors[ids[0]];
      assert.throws(()=>buildQuestPlan(stage,mismatch,source),/두 설치 판정의 지지 위치/);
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
  // Nobody can know of the seal before the fall has come into sight.
  b.honroState.flags={};
  assert.equal(show().id,'approach');
  assert.equal(show().title,'붉은 실을 따라가기');
  b.honroState.flags={'event:fall-seen':true};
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

test('the rite is begun and kept by one rule for standing on its seal',async()=>{
  const u=living('p-mage','담허'),m={id:'receiver-5',action:'ritual',x:0,y:0},asked=[];
  const G={HonroTopview:{atGroundSite:(b,who,at,r)=>{asked.push([who.id,at.id,r]);return who.near;}}};
  vm.runInNewContext(await read('shared/runtime/interactions.js'),{globalThis:G,document:{addEventListener(){}}});
  const field={honroTopview:true,tvCteCampaign:'cte-act1'};
  u.near=true;assert.equal(G.HonroInteractions.onSeal(field,u,m),true);
  u.near=false;assert.equal(G.HonroInteractions.onSeal(field,u,m),false);
  assert.ok(asked.every(([who,at,r])=>who==='p-mage'&&at==='receiver-5'&&r===140));
  for(const file of ['shared/runtime/mission.js','shared/runtime/objective-contributions.js'])
    assert.match(await read(file),/HonroInteractions\??\.onSeal\(/,file);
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


test('the installation gate and guide consume all qualifying blockers',async()=>{
  const subject=living('p-knight','휘겸'),b=fixture(),m={id:'receiver-east',action:'receiver',x:0,y:50};
  const foes=[living('a','위협',12),living('b','위협',60),living('c','위협',20),living('d','위협',900)];
  foes.forEach(u=>u.side=1);foes[2].stun=1;
  Object.assign(b,{honroStage:9,honroStage9InstallationRevision:1,units:[subject,...foes],honroMarkers:[m]});
  const G={HonroTopview:{arrivalRadius}};
  vm.runInNewContext(await read('shared/runtime/act1-review-repairs.js'),{globalThis:G});
  Object.assign(globalThis,G);
  const app={engine:{b,active:subject,alive:()=>foes,grounded:()=>true,allegiance:u=>u.side}};
  const eligibility=()=>G.HonroAct1ReviewRepairs.installation(app,m);
  assert.deepEqual(Array.from(eligibility().blockers,u=>u.id),['a','b']);
  const p=await packet(9);
  bindQuestPlan(b,p.campaign.questPlan);selectQuest(b,m.id);
  assert.deepEqual(currentQuest(b,result,app,[{marker:m,...eligibility()}]).interaction.blockers,['a','b']);
  foes[0].stun=1;
  assert.deepEqual(Array.from(eligibility().blockers,u=>u.id),['b']);
  foes[1].stun=1;
  assert.equal(eligibility(),null);
});

test('stage 6 protects the litter regardless of the tracked free-order step',async()=>{
  const p=await packet(6),b=fixture();
  const car=living('objective','부상자 들것'),warden=living('midboss-stage6','부러진 교각귀');
  b.units=[car,warden];b.honroStage=6;
  const G={HonroTopview:{arrivalRadius}};
  vm.runInNewContext(await read('shared/runtime/objectives.js'),{globalThis:G});
  Object.assign(globalThis,G);bindQuestPlan(b,p.campaign.questPlan);
  const lead=id=>{
    selectQuest(b,id);
    const guide=currentQuest(b,result,{stage:{id:6}});
    assert.ok(guide.failure.includes('부상자 들것 상실'));
    assert.deepEqual(guide.stepFailure,[]);
    return guide;
  };
  // Nobody can be told to break a post that has not moved yet: first the litter,
  // then its road, and the post only once it has been recognised.
  assert.equal(lead('warden').id,'litter-contact');
  b.honroState.rescued=true;
  assert.equal(lead('warden').id,'litter-escort');
  b.honroState.flags={'event:midboss-stage6-seen':true};
  for(const id of ['warden','litter-escort'])assert.equal(lead(id).id,id);
  car.dead=true;
  assert.equal(G.HonroObjectives.protectedActors(b,{id:6})[0].lost,true);
});
