import {restTypes} from '../../shared/build.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';

const read=(path)=>readFile(new URL(path,import.meta.url));
const json=async(path)=>JSON.parse(await read(path));
const narrative=await json('../../shared/data/narrative-current.json');
const types=await restTypes();
const manifest=JSON.parse(gunzipSync(await read('../data/cte-act1-01-world3d.json.gz')));
const map=cteCampaignMap(manifest,manifest.campaign.manifest);
const copy=value=>JSON.parse(JSON.stringify(value));
const heroes={archer:{name:'설오'},mage:{name:'담허'},knight:{name:'휘겸'},occultist:{name:'소단'}};
const stages=Array.from({length:30},(_,i)=>({
  id:i+1,act:Math.floor(i/10)+1,requires:i?[i]:[],objective:i?'overwatch':'arrival'
}));
const compiled=JSON.parse(await read('../generated/native.json')).campaignRests;

async function runtime(){
  const g=vm.createContext({
    structuredClone,performance,HONRO_NARRATIVE_CATALOGUE:narrative,HONRO_REST_TYPES:types,
    HONRO_NARRATIVE_COMPAT:{story:{}},HONRO_CONTENT:{stages,hero:heroes},HONRO_CORE:{},
    HonroActionPrompts:{finalConsonant:()=>false,towards:x=>x},
    HonroStoryContentV1:{},HonroAllies:{execute:()=>true},
    HonroQuestTargets:{records:()=>[]},
    HonroTopview:{ui3b:true,cteCampaign:true,campaignRests:compiled,
      atExit:(_b,u,p)=>Math.hypot(u.x-p.x,u.y-p.y)<1,
      atGroundSite:(_b,u,p,r)=>Math.hypot(u.x-p.x,u.y-p.y)<=r}
  });
  for(const file of ['narrative-catalogue','narrative-revision','story-content','encounters',
    'objectives','journey-content','split-campaign','rest-journey']){
    vm.runInContext((await read('../../shared/runtime/'+file+'.js')).toString(),g,{filename:file});
  }
  return g;
}
const clearedThrough=id=>Object.fromEntries(Array.from({length:id},(_,i)=>[i+1,{visits:1}]));

test('the woodcutter trigger queues testimony and only a completed reader unlocks the ridge',async()=>{
  const g=await runtime(),O=g.HonroObjectives,N=g.HonroNarrativeRevision,E=g.HonroEncounters;
  const {cell}=map,{witness,ridge}=map.anchors;
  const point=({x,y})=>({x:x*cell,y:y*cell});
  const hero={id:'p-archer',cls:'archer',side:0,hp:100,...point(ridge)};
  const b={honroStage:1,tvCteCampaign:'cte-act1',honroTopview:1,honroNarrativeRevision:1,
    honroNarrativeCatalogueRevision:1,honroState:{flags:{}},round:1,phase:'aim',side:0,
    units:[hero],teamEnds:[0,0],events:[],honroMarkers:[{id:'exit',type:'exit',...point(ridge)}],
    honroMapAnchors:{witness:point(witness)},honroEvents:[{id:'witness',when:{
      region:{...point(witness),radius:manifest.campaign.manifest.triggerRadii.witness*map.campaignPlacement.unitsPerMeter,tvCteSite:true}}}]};
  const app={actorBoundary:hero.id,engine:{b,unit:()=>hero,alive:()=>[],heroesAlive:()=>[hero]},
    sayLines:lines=>{app.dialogue={lines};}};
  assert.equal(O.state(b,stages[0]).complete,false);
  E.update(app,0,{});
  assert.equal(app.dialogue,undefined);
  Object.assign(hero,point(witness));E.update(app,0,{});
  assert.equal(b.honroState.flags['event:witness'],true);
  assert.match(app.dialogue.lines.at(-1)[1],/떼어 차고 갈 테니/);
  const saved=structuredClone(b);
  Object.assign(hero,point(ridge));
  assert.equal(O.state(b,stages[0]).complete,false);
  assert.equal(O.woodcutterHeard(saved),false);
  N.finishStory(app,app.dialogue);
  assert.equal(O.state(b,stages[0]).complete,true);
  Object.assign(hero,point(witness));
  assert.equal(O.state(b,stages[0]).complete,false);
  assert.doesNotMatch(JSON.stringify([narrative.stages[1].outro,narrative.scenes['1.events.ridge'],narrative.arrivals[2]]),/상여가 보인다|담허|엄호 요청/);
  assert.match(narrative.stages[2].story.find(row=>row[1])[1],/나무꾼이 말한 장례 행렬/);
  assert(narrative.stages[2].outro.some(row=>row[2]?.revealName?.name==='홍만' || row[1].startsWith('홍만이에요')));
});

test('current rest, saved turn and split guard select the legal chapter rest',async()=>{
  const {HonroRestJourney:R,HonroJourneyContent:J,HonroSplitCampaign:S}=await runtime();
  for(let id=1;id<=60;id++)assert(['rest','preparation'].includes(J.restPolicy(id)?.type),String(id));
  for(const id of [10,19,25,26,27,28])assert.equal(J.restPolicy(id).practice,false);
  const b={honroStage:2,phase:'aim',session:'original',units:[],projectiles:[]};
  const p={recruited:['archer'],cleared:clearedThrough(1),honroJourney:{version:1,restStageId:1}};
  const app={profile:p,screen:'title'};
  assert.equal(R.titleRestStage(app),1);
  p.honroBattle=b;
  assert.equal(R.titleRestStage(app),2);
  assert(R.canSuspend(p));
  const before=copy(b);
  app.screen='journey';app.journeySelection=1;app.close=()=>{};
  app.showRest=()=>{assert.equal(app.restDestination,1);};
  R.travel(app,1);
  assert.deepEqual(b,before);
  assert.equal(p.honroJourney.replayOriginStageId,1);
  b.phase='lost';
  assert(!R.canSuspend(p));
  delete p.honroBattle;
  p.cleared=clearedThrough(27);
  p.honroSplitCampaign={version:2,stage:27,nextStage:28,finished:false};
  app.screen='title';
  assert.equal(R.titleRestStage(app),28);
  assert.equal(R.resolveDestination(app,24).restStageId,null);
  assert.deepEqual(copy(S.restRoster(28)),copy(S.roster(27)));
  assert.deepEqual(copy(S.restRoster(28,2,{honroState:{act3:{done:{'party-reunion':true}}}})),copy(S.roster(28)));
  assert(!R.canPractice({...app,screen:'camp'}));
});

test('an approved replacement stays deferred and is invalidated if the saved session changes',async()=>{
  const g=await runtime(),R=g.HonroRestJourney;
  const old={honroStage:10,session:'original',phase:'aim',units:[{hp:13,focus:4}]};
  const app={profile:{cleared:clearedThrough(9),honroJourney:{version:1,restStageId:10},honroBattle:old},
    screen:'rest',open(_html,kind){this.modalKind=kind;},close(){this.modalKind='';this.pendingJourneyLaunch=null;},
    launch(){throw Error('Unready battle replaced the snapshot');}};
  let commit;
  g.HonroTopview.beginRestDeparture=()=>{throw Error('10 has no approved cinematic');};
  let loading=false;
  g.HonroCampaignEntry={isPending:()=>loading,defer:(_app,_id,done)=>{
    if(loading)return true;
    loading=true;commit=()=>{loading=false;done();};return true;
  }};
  R.requestLaunch(app,10);
  assert.equal(app.modalKind,'journey-confirm');
  app.close();R.confirmLaunch(app);
  assert.equal(commit,undefined);
  R.requestLaunch(app,10);R.confirmLaunch(app);
  R.openDeparture(app);
  R.requestLaunch(app,10);
  assert.equal(app.modalKind,'');
  assert.equal(app.profile.honroBattle,old);
  assert.deepEqual(old.units,[{hp:13,focus:4}]);
  app.profile.honroBattle={...old,session:'newer'};
  commit();
  assert.equal(app.profile.honroBattle.session,'newer');
});

test('direct signpost covers invalid, cross-chapter and terminal snapshots',async()=>{
  const g=await runtime(),R=g.HonroRestJourney;
  g.HonroTopview.beginRestDeparture=()=>{throw Error('A direct rest started the walker');};
  const launched=[],panels=[];
  const app={screen:'rest',debugMode:true,debugRestStage:2,profile:{cleared:clearedThrough(1)},
    launch:id=>launched.push(id),open:html=>panels.push(html),close(){}};
  R.openDeparture(app);
  app.profile.honroBattle={honroStage:2,phase:'aim'};
  R.openDeparture(app);
  assert.deepEqual(launched,[2,2]);
  assert.equal(panels.length,0);
  app.profile.honroBattle={honroStage:1,phase:'aim',session:'ongoing',units:[]};
  R.openDeparture(app);
  assert.deepEqual(launched,[2,2,2]);
  assert.equal(panels.length,0);
  app.debugRestStage=1;
  R.openDeparture(app);
  assert.match(panels.at(-1),/data-action="continue"/);
});

test('explicit debug departures keep the selected chapter even with stale in-memory data',async()=>{
  const g=await runtime(),R=g.HonroRestJourney;
  for(let id=1;id<=10;id++){
    for(const extra of [{},{honroStory:{index:2}},{tvElevationRevision:'old'}]){
      const b={honroStage:5,phase:'aim',session:'five',units:[],...extra};
      const app={screen:'rest',debugMode:true,debugRestStage:id,profile:{cleared:{},honroBattle:b},
        close(){},launch(n){this.launched=n;}};
      R.requestLaunch(app,id);
      assert.equal(app.launched,id);
    }
  }
});

test('direct departure uses the existing loader retry and commits exactly once',async()=>{
  const g=await runtime(),R=g.HonroRestJourney;
  let resolve,reject,loaded=false,loads=0,entered=0;
  const nodes=[],element=()=>({setAttribute(){},remove(){},replaceChildren(...children){this.children=children;}});
  g.document={body:{append:node=>nodes.push(node)},createElement:element,createTextNode:text=>text};
  g.clearTimeout=()=>{};g.setTimeout=()=>0;
  g.HonroCampaignLoader={has:()=>loaded,prewarmNext(){},
    ensureStage(){loads++;return new Promise((yes,no)=>{resolve=yes;reject=no;});}};
  vm.runInContext((await read('../../shared/runtime/campaign-entry.js')).toString(),g);
  const E=g.HonroCampaignEntry,b={honroStage:2,phase:'aim',session:'keep',units:[]};
  const app={screen:'rest',root:{firstElementChild:{}},profile:{cleared:clearedThrough(1),honroBattle:b},
    close(){this.pendingJourneyLaunch=null;E.cancel(this);},
    open(_html,kind){this.modalKind=kind;},launch(){entered++;this.screen='battle';}};
  R.openDeparture(app);R.requestLaunch(app,2);R.confirmLaunch(app);
  R.openDeparture(app);R.confirmLaunch(app);
  assert.equal(loads,1);
  reject(new Error('unavailable'));
  await new Promise(setImmediate);
  assert.equal(app.profile.honroBattle,b);assert.equal(entered,0);
  nodes.at(-1).children[1].onclick();
  assert.equal(loads,2);
  loaded=true;resolve();
  await new Promise(setImmediate);
  R.openDeparture(app);
  assert.equal(entered,1);assert.equal(E.isPending(app),false);
});

test('a cancelled or superseded departure cannot open its stage after loading',async()=>{
  const g=await runtime(),R=g.HonroRestJourney,loads=[],entered=[];
  g.document={createElement:()=>({setAttribute(){},remove(){}})};
  g.clearTimeout=()=>{};g.setTimeout=()=>0;
  const ready=new Set();
  g.HonroCampaignLoader={has:id=>ready.has(id),prewarmNext(){},
    ensureStage:id=>new Promise(resolve=>loads.push(()=>{ready.add(id);resolve();}))};
  vm.runInContext((await read('../../shared/runtime/campaign-entry.js')).toString(),g);
  const E=g.HonroCampaignEntry,app={screen:'rest',debugMode:true,debugRestStage:5,
    profile:{cleared:{}},root:{firstElementChild:{}},close(){E.cancel(this);},launch:id=>entered.push(id)};
  R.requestLaunch(app,5);
  E.cancel(app);loads.shift()();await new Promise(setImmediate);
  assert.deepEqual(entered,[]);
  ready.clear();
  R.requestLaunch(app,5);
  app.debugRestStage=10;
  app.close(); // Entering another rest closes the previous screen.
  R.requestLaunch(app,10);
  loads.shift()();await new Promise(setImmediate);
  assert.deepEqual(entered,[]);assert(E.isPending(app));
  loads.shift()();await new Promise(setImmediate);
  assert.deepEqual(entered,[10]);assert(!E.isPending(app));
});

test('result and title use the same saved rest after defeat, victory and replay',async()=>{
  const g=await runtime(),R=g.HonroRestJourney;
  for(const [id,won,debug,replayHub,expected] of [
    [10,false,true,null,10],[10,false,true,1,10],[5,false,false,null,5],
    [5,true,false,null,6],[2,true,false,4,4],[2,false,false,4,4]
  ]){
    const b={phase:won?'won':'lost',honroStage:id,honroJourneyReplay:!!replayHub,honroJourneyReplayHub:replayHub};
    const app={engine:{b},done:true,stage:{id},screen:'battle',debugMode:debug,
      profile:{cleared:clearedThrough(debug?0:replayHub?4:won?id:id-1),recruited:[],honroJourney:{version:1,talked:{},stageId:id}},
      close(){},showRest(){this.arrived=this.restDestination;},prepareDebugCamp(){}};
    R.recordOutcome(app,won);
    const restored=copy(app.profile);
    assert.equal(restored.honroJourney.restStageId,expected);
    assert.equal(R.titleRestStage({screen:'title',profile:restored,debugMode:debug}),expected);
    b.honroJourneyReplayHub=1;
    R.resultContinue(app);
    assert.equal(app.arrived,expected);
  }
});

test('the journal discloses campaign chapters only, with independent hub, progress, save and report actions',async()=>{
  const g=await runtime(),R=g.HonroRestJourney;
  const profile={cleared:clearedThrough(2),honroJourney:{version:1,restStageId:1,talked:{}},
    honroBattle:{honroStage:3,phase:'aim',session:'saved',units:[]},honroClearReports:{1:{version:1}}};
  const app={profile,screen:'journey',journeyAct:1,journeySelection:1,root:{querySelector:()=>({})}};
  g.HonroMaintenance={};
  for(const name of ['clear-report','clear-report-ui'])
    vm.runInContext((await read('../../shared/runtime/'+name+'.js')).toString(),g);
  const snapshot=copy(profile);
  let html=R.bookMarkup(app);
  assert.equal(html.match(/data-action="journey-select"/g).length,3);
  assert.match(html,/완료 · 현재 휴식터/);
  assert.match(html,/다음 여정 · 저장 전투/);
  assert.match(html,/data-action="clear-report" data-id="1">보고서/);
  assert(!html.includes(narrative.places[3].place));
  assert.doesNotMatch(html,/journey-(map|image|pin)|<svg|<img|방금 걸은/);
  R.selectBook(app,4);assert.equal(app.journeySelection,1);
  app.journeySelection=2;html=R.bookMarkup(app);
  assert.doesNotMatch(html,/보고서/);
  assert.match(html,/data-action="journey-travel" data-id="2"/);
  app.journeySelection=3;assert.match(R.bookMarkup(app),/data-action="continue"/);
  app.debugMode=true;
  assert.equal(R.bookMarkup(app).match(/data-action="journey-select"/g).length,10);
  assert.deepEqual(copy(profile),snapshot);
});

test('act six entries only disclose reached notes and the current resume location',async()=>{
  const g=await runtime(),R=g.HonroRestJourney;
  const app=g.HonroApp={profile:{cleared:clearedThrough(30)},journeyAct:6,journeySelection:59};
  const view={through:59,current:59,readable:true};
  g.HonroAct6Journey={map:await json('../../shared/act6-journey/map.json'),view:()=>view};
  let html=R.bookMarkup(app);
  assert.equal(html.match(/data-action="journey-select"/g).length,9);
  assert.doesNotMatch(html,/같은 교각|data-id="60"/);
  assert.match(html,/쉼터에서 이어가기/);
  Object.assign(view,{through:60,current:null,finished:true});
  html=R.bookMarkup(app);
  assert.match(html,/같은 교각/);
  assert.doesNotMatch(html,/쉼터에서 이어가기/);
  Object.assign(view,{debug:true});
  assert.match(R.bookMarkup(app),/data-action="journey-travel" data-id="59"/);
});
