import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {modelFiles} from '../../shared/build.mjs';
import {act2Chapters,act2Plans,applyAct2Contracts,applyAct2Narrative} from '../../shared/act2-data.mjs';
import {registerCampaign,authored} from '../src/cte/campaign-pilot.mjs';
import {actOneResult} from './fixtures/act1-result.mjs';

const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const json=path=>read(path).then(JSON.parse);
const core=await buildCore({topview:true}),chapters=await act2Chapters();
const contracts=await json('shared/data/stage-contracts.json'),narrative=await json('shared/data/narrative-current.json');
const compat=await json('shared/data/narrative-compat-v1.json'),portraits=await json('game/config/portrait-variants.json');
const progression=await json('game/config/progression.json');
const files=[...modelFiles.slice(0,modelFiles.indexOf('journey-content')+1),'act-endings','title-markup','rest-journey'];
const sources=Object.fromEntries(await Promise.all(files.map(async name=>[name,await read('shared/runtime/'+name+'.js')])));
const key='honro-genesis-g2:honro-topview-1-profile-v6';
const plain=value=>JSON.parse(JSON.stringify(value));

// The shipped rules with a build that publishes chapters 1..last.
function build(last,data=new Map(),patch=x=>x){
  const revision=id=>({mapId:`act2-${id}`,elevationRevision:'ground-'+id,bindingRevision:'place-'+id});
  const stages=authored.stages.filter(id=>id<=last);
  const campaign=registerCampaign(stages.map(id=>authored.entry(id)));
  const g=vm.createContext({structuredClone,console,performance,
    localStorage:{get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,
      setItem:(k,v)=>{data.set(k,v);},removeItem:k=>{data.delete(k);}},
    document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},
    HONRO_NARRATIVE_COMPAT:compat,HONRO_PROGRESSION:progression,HONRO_PORTRAIT_VARIANTS:portraits,
    HONRO_STAGE_CONTRACTS:applyAct2Contracts(plain(contracts),chapters),
    HONRO_NARRATIVE_CATALOGUE:patch(applyAct2Narrative(plain(narrative),chapters)),
    HONRO_ACT2_JOURNEY:act2Plans(chapters),
    HonroTopview:{campaign,cteCampaign:true,ui3b:true,world3d:true,profileKey:key,
      storageKey:name=>'honro-genesis-g2:'+name,previousProfileKey:'honro-genesis-g2:honro-topview-1-profile-v1',
      campaignRevisions:Object.fromEntries(stages.map(id=>[id,revision(id)])),
      campaignRests:Object.fromEntries(stages.map(id=>[id,{type:'rest',departureMode:'direct'}]))}});
  vm.runInContext(core,g);
  for(const name of files)vm.runInContext(sources[name],g,{filename:name});
  const next=g.HonroJourneyContent.next;
  g.HonroJourneyContent.next=p=>{const place=next(p);return place&&campaign.has(place.stageId)?place:null;};
  const start=()=>{
    const names=['HONRO_CORE','HONRO_CONTENT','HonroProgression','HonroNarrativeCatalogue','HonroProfileStore','HonroEquipment','HonroStoryContent'];
    const before=names.map(name=>[name,globalThis[name]]);
    for(const name of names)globalThis[name]=g[name];
    try{return actOneResult();}finally{for(const [name,value] of before)globalThis[name]=value;}
  };
  return {g,data,start,R:g.HonroRestJourney,S:g.HonroProfileStore,T:g.HonroTitleMarkup};
}
const app=(profile,rest={})=>({profile,screen:'title',debugMode:false,training:false,stopBattle(){},close(){},
  updateAudio(){},cancelInput(){},notify(text){(this.notices??=[]).push(text);},persist(){this.saved=(this.saved||0)+1;},...rest});

test('the lawful end of act 1, before Sodan joins',()=>{
  const {start,S,R,T,g}=build(12),profile=start(),C=g.HONRO_CORE;
  assert.deepEqual([...profile.recruited],['archer','mage','knight']);
  for(const cls of ['archer','mage','knight']){
    const hero=profile.heroes[cls];
    assert.equal(C.levelOf(hero),10,cls);
    assert(C.pointsLeft(hero,cls)>=0);
    assert(profile.loadouts[cls].filter(Boolean).length>=3,cls);
    for(const id of profile.loadouts[cls])assert(!id||hero.ranks[id]>0||C.SKILLS[id].passive||id.endsWith('00')||id.endsWith('01'),id);
  }
  assert.deepEqual(Object.keys(profile.cleared).map(Number),[1,2,3,4,5,6,7,8,9,10]);
  assert.equal(profile.record.length,10);
  assert(profile.honroNarrative.some(row=>JSON.stringify(row.lines).includes('열셋')));
  assert(!profile.honroClearReports);
  const ledger=profile.equipment.rewardLedger;
  assert(Object.values(ledger).every(row=>row.state!=='committed'||row.notified));
  assert(!Object.entries(ledger).some(([id,row])=>/so_join/.test(id)&&row.state==='committed'));
  const restored=S.decode(S.encode(profile));
  assert.deepEqual(plain(restored),plain(profile));
  assert.equal(R.titleRestStage(app(restored)),11);
  const progress=T.progress(restored,null);
  assert.deepEqual([progress.recorded,progress.stage,progress.act,progress.resume],[true,11,2,'rest']);
  // She stands at the fire as company, not as one of the party.
  assert.deepEqual(plain(R.restPeople({profile:restored},11).map(row=>[row.cls,!!row.guest])),
    [['archer',false],['mage',false],['knight',false],['occultist',true]]);
  assert.deepEqual(plain(g.HonroJourneyContent.optional(restored,11,'occultist')),[]);
});

test('Sodan joins once, as chapter 11 begins, with one reward',()=>{
  const {start,S,g}=build(12),A=g.HonroAct2,C=g.HONRO_CORE;
  const profile=start();
  const own=p=>Object.entries(p.equipment.rewardLedger).filter(([id,row])=>/so_join/.test(id)&&row.state==='committed').length;
  A.recruit(profile);g.HonroProgression.repairRecruits(profile);g.HonroEquipment.collect(profile);
  assert(profile.recruited.includes('occultist'));
  assert.equal(C.levelOf(profile.heroes.occultist),10);
  assert.equal(own(profile),1);
  const owned=plain(profile.equipment),hero=plain(profile.heroes.occultist);
  const again=S.decode(S.encode(profile));
  A.recruit(again);g.HonroProgression.repairRecruits(again);g.HonroEquipment.collect(again);
  assert.deepEqual(plain(again.equipment),owned);
  assert.deepEqual(plain(again.heroes.occultist),hero);
  assert.equal(again.recruited.filter(cls=>cls==='occultist').length,1);
});

test('the last published chapter keeps its result and the next build goes on from it',()=>{
  const first=build(12),profile=first.start();
  first.g.HonroAct2.recruit(profile);
  for(const id of [11,12])profile.cleared[id]={visits:1};
  profile.lastStage=12;
  const shell=app(profile,{engine:{b:{honroStage:12,phase:'won',units:[]}},done:true});
  first.R.recordOutcome(shell,true);
  assert.equal(profile.honroJourney.restStageId,null);
  assert.equal(first.R.resultLabel(shell),'여정첩으로');
  assert.equal(first.R.currentId(profile),12);
  assert.equal(first.R.titleRestStage(app(profile)),null);
  shell.engine=null;shell.journeyAct=2;shell.screen='journey';
  shell.root={querySelector:()=>null};
  const book=first.R.bookMarkup(shell);
  assert.match(book,/다음 여정 준비 중/);
  assert.match(book,/data-id="12"/);
  assert.doesNotMatch(book,/data-id="13"/);
  assert.equal(first.R.resolveDestination(app(profile),13).restStageId,null);
  const slot=first.S.create();
  assert(slot.save(profile));
  // The same slot in a build with two more chapters.
  const later=build(14,first.data),restored=later.S.create().initial;
  assert.deepEqual(plain(restored.cleared),plain(profile.cleared));
  assert.equal(later.R.titleRestStage(app(restored)),13);
  const list=later.R.bookMarkup({...app(restored),journeyAct:2,root:{querySelector:()=>null}});
  assert.match(list,/data-id="13"/);
  assert.doesNotMatch(list,/data-id="14"|다음 여정 준비 중/);
});

test('a rebuilt chapter loses only its running battle',()=>{
  const {start,S,g,R}=build(12),profile=start(),rev=g.HonroTopview.campaignRevisions[11];
  g.HonroAct2.recruit(profile);
  profile.lastStage=11;
  const b=profile.honroBattle={
    revision:g.HONRO_CORE.BATTLE_REVISION,spBalanceRevision:g.HONRO_CORE.SP_BALANCE_REVISION,skillRevision:1,martialRevision:1,
    queue:[],zones:[],terrain:[],mode:'campaign',stage:11,honroStage:11,honroMapRevision:20,honroMapOrigin:'campaign',
    turnSchema:1,version:2,honroTopview:1,honroRevision:20,tvCteCampaign:'cte-act2',tvCteMapId:rev.mapId,
    tvElevationRevision:rev.elevationRevision,tvCteBindingRevision:rev.bindingRevision,session:'eleven',side:0,phase:'aim',
    round:3,teamEnds:[2,2],projectiles:[],active:'p-archer',rng:7,honroState:{},honroGrowth:{ledger:{stages:{11:{}}}},
    honroJourney:{flags:{'west-loose':true}},heroes:plain(profile.heroes),
    units:[{id:'p-archer',side:0,x:120,y:40,hp:32,focus:19,loadout:['A01']}]};
  g.HonroCampaignMapRevision.stamp(b);
  const text=S.encode(profile);
  assert.equal(S.decode(text).honroBattle.honroJourney.flags['west-loose'],true);
  rev.bindingRevision='place-11-moved';
  const restored=S.decode(text);
  assert.equal(restored.honroBattle,null);
  assert.equal(R.titleRestStage(app(restored)),11);
  assert.deepEqual(plain(restored.heroes),plain(profile.heroes));
  assert.deepEqual(plain(restored.equipment),plain(profile.equipment));
  assert(restored.recruited.includes('occultist'));
});

test('the act 2 ending is a valid record once chapter 20 is published',()=>{
  const {start,S}=build(20),profile=start();
  for(let id=11;id<=20;id++)profile.cleared[id]={visits:1};
  profile.lastStage=20;profile.honroJourney.restStageId=profile.honroJourney.stageId=null;
  profile.honroActEnding={stage:20,index:0};
  assert.equal(S.decode(S.encode(profile)).honroActEnding.stage,20);
  for(const patch of [{stage:15,index:0},{stage:30,index:0},{stage:20,index:-1}])
    assert.throws(()=>S.decode(S.encode({...profile,honroActEnding:patch})));
  delete profile.cleared[20];
  assert.throws(()=>S.decode(S.encode(profile)));
});

test('a chapter file brings the words of its own rest',()=>{
  const rest={place:{restName:'외문 아래'},arrival:[['서술','물소리가 가까웠다.']],camp:[['소단','저 먼저 볼게요.'],['설오','같이 가시죠.']],
    talk:{knight:[['휘겸','길이 젖었소.']]}};
  const {start,g}=build(11,undefined,catalogue=>{catalogue.stages[11].rest=rest;return catalogue;});
  const J=g.HonroJourneyContent,profile=start();
  assert.equal(J.at(11).restName,'외문 아래');
  assert.deepEqual(plain(J.required(profile,11)).map(row=>row.slice(0,2)),rest.arrival);
  assert.equal(J.required(profile,11)[0][2].kind,'narration');
  assert.deepEqual(plain(J.optional(profile,11,'knight')).map(row=>row[1]),['길이 젖었소.']);
  assert.deepEqual(plain(J.optional(profile,11,'mage')),[]);
  assert.deepEqual(plain(J.camp(11)).map(row=>row[0]),['소단','설오']);
  assert.equal(J.camp(10),null);
});

test('FLOW · 구 수문, 사찰, 작업장 저장은 이전 좌표를 버리고 알맞은 장만 다시 연다',()=>{
  const {start,S,g,R}=build(20);
  for(const [id,next] of [[15,15],[16,17],[17,17]]){
    const p=start(),rev=g.HonroTopview.campaignRevisions[id];
    delete p.honroPassageVersion;
    g.HonroAct2.recruit(p);
    for(let i=11;i<id;i++)p.cleared[i]={visits:1,rounds:4};
    p.honroJourney={version:1,stageId:id,restStageId:id,talked:{}};
    p.lastStage=id;
    p.honroBattle={mode:'campaign',honroStage:id,honroTopview:1,tvCteCampaign:'cte-act2',tvCteMapId:rev.mapId,
      tvElevationRevision:'old',tvCteBindingRevision:'old',phase:id===15?'flow':'aim'};
    const q=S.decode(S.encode(p));
    assert.equal(q.honroBattle,null);
    assert.equal(S.takeDroppedBattle(q),next);
    assert.equal(R.titleRestStage(app(q)),next);
    assert.equal(q.lastStage,next);
    assert.deepEqual(plain(q.heroes),plain(p.heroes));
    assert.deepEqual(plain(q.equipment),plain(p.equipment));
    assert.equal(!!q.cleared[16],id>15);
    if(id===16){
      p.cleared[16]=p.cleared[17]={visits:1,rounds:4};
      const replay=S.decode(S.encode(p));
      assert.equal(S.takeDroppedBattle(replay),17);
      assert.equal(replay.lastStage,17);
      assert.deepEqual(plain(replay.cleared),plain(p.cleared));
    }
    assert.deepEqual(plain(S.decode(S.encode(q))),plain(q));
  }
  const p=start();
  delete p.honroPassageVersion;
  for(let i=11;i<=17;i++)p.cleared[i]={visits:1,rounds:4};
  p.honroJourney={version:1,stageId:18,restStageId:18,talked:{}};
  const q=S.decode(S.encode(p));
  assert.deepEqual(plain(q.cleared),plain(p.cleared));
  assert.equal(R.titleRestStage(app(q)),18);
});
