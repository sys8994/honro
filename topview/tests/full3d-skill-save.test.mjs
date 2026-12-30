import {campaign} from '../src/cte/campaign-pilot.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';

const read=file=>readFile(new URL(file,import.meta.url),'utf8');
const previousKey='honro-topview-1-profile-v1',key='honro-topview-1-profile-v6',debugKey=key+'-debug-v1';
const {campaignRevisions}=JSON.parse(await read('../generated/native.json'));
const core=await buildCore({topview:true});
const runtime=await Promise.all(['equipment-state','campaign-map-revision','profile-store']
  .map(name=>read('../../shared/runtime/'+name+'.js')));
const main=await read('../../shared/runtime/main.js');
const old=JSON.parse(await read('../../tests/fixtures/act1-spatial-legacy-save-7.json'));
const flight=JSON.parse(await read('./fixtures/m11-v1-battle.json'));
function fixture(prefix=''){
  const data=new Map(),writes=[];
  const localStorage={
    get length(){return data.size;},key:i=>[...data.keys()][i],
    getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k),
    setItem(k,text){data.set(k,text);writes.push(JSON.parse(text));}
  };
  const g=vm.createContext({structuredClone,console,performance,localStorage,
    HonroTopview:{campaign,campaignRevisions,profileKey:prefix+key,previousProfileKey:prefix+previousKey,storageKey:name=>prefix+name},document:{getElementById:()=>null}});
  vm.runInContext(core,g);
  for(const source of runtime)vm.runInContext(source,g);
  const store=g.HonroProfileStore;
  const profile=store.fresh(),rev=campaignRevisions[5];
  profile.lastStage=5;
  const b=profile.honroBattle={
    revision:g.HONRO_CORE.BATTLE_REVISION,spBalanceRevision:g.HONRO_CORE.SP_BALANCE_REVISION,skillRevision:1,martialRevision:1,queue:[],zones:[],terrain:[],
    mode:'campaign',stage:5,honroMapRevision:20,honroMapOrigin:'campaign',turnSchema:1,version:2,honroTopview:1,honroStage:5,honroRevision:20,
    tvCteCampaign:'cte-act1',tvCteMapId:rev.mapId,tvElevationRevision:rev.elevationRevision,tvCteBindingRevision:rev.bindingRevision,
    session:'five',side:0,phase:'aim',round:1,teamEnds:[0,0],projectiles:[],active:'p-archer',
    rng:991,honroState:{rescued:true},honroGrowth:{ledger:{stages:{5:{}}}},heroes:structuredClone(profile.heroes),
    units:[{id:'p-archer',side:0,x:120,y:40,hp:32,focus:19,loadout:['A01']}],
  };
  g.HonroCampaignMapRevision.stamp(b);
  return {data,writes,g,store,profile,b};
}

test('only an intact, current player turn is read or imported, in its own slot',()=>{
  const {g,data,store,profile}=fixture();
  const debug=g.HonroEquipment.debug(structuredClone(profile));
  assert(store.create({debug:true}).save(debug));
  const expected=data.get(debugKey);
  assert(store.create().save(profile));
  assert.equal(store.create().initial.honroBattle.rng,991);
  profile.honroBattle.sceneryDamage=[{id:'flank/span/0-2-1',yaw:-1.72}];
  assert(store.create().save(profile));
  assert.deepEqual(structuredClone(store.create().initial.honroBattle.sceneryDamage),profile.honroBattle.sceneryDamage);
  const invalid=['{','',JSON.stringify({...old.profile,honroBattle:old.b}),
    JSON.stringify({schema:5,honroMapRestart:5}),store.encode({...profile,schema:5}),
    store.encode({...profile,honroBattle:flight.battle}),data.get(key).replace('"hp":32','"hp":31')];
  for(const override of [{sceneryDamage:[{id:'x',yaw:null}]},{sceneryDamage:[{id:'x',yaw:1},{id:'x',yaw:2}]},
    {turnSchema:0},{honroStage:7},{revision:11},
    // MONSTER-CORE M2: an M1.1 (revision 12) turn, e.g. an old stage-10 Sodan (monsterKind sodan, armor .19, maxHp 800)
    // or a windup without its skill contract, is discarded with its slot (CAMPAIGN_CONTINUITY).
    {revision:12,units:[{id:'boss',side:1,monsterKind:'sodan',armor:.19,hp:800,maxHp:800,loadout:['O01']}]},
    // MONSTER-CORE M3: an M2 (revision 13) turn with the old daoist loadout swap or a hound-bodied 도깨비불 is discarded too.
    {revision:13,units:[{id:'npc-damheo',side:2,monsterKind:'npc-damheo',honroAlly:true,loadout:['M06'],ranks:{M06:1}}]},
    {revision:10},{skillRevision:0},{queue:null},{tvCteCampaign:'cte-act2'},
    {hpxClock:{version:1,time:0,tick:-1,sequence:0}},{phase:'enemy'},{phase:'flight'},{projectiles:[{}]},{honroStory:{index:2}},{units:[]},{rng:null}]){
    invalid.push(store.encode({...profile,honroBattle:{...profile.honroBattle,...override}}));
  }
  for(const raw of invalid){
    data.set(key,raw);
    const slot=store.create();
    assert.equal(slot.initial.lastStage,1);
    assert(!data.has(key));
    assert.equal(data.get(debugKey),expected);
    assert.equal(slot.importText(raw).ok,false);
    assert(!data.has(key));
  }
  data.set(key,store.encode(profile));data.set(debugKey,'{');
  store.create({debug:true,seed:()=>g.HonroEquipment.debug(store.fresh())});
  assert(!data.has(debugKey));assert.equal(data.get(key),store.encode(profile));
});

test('a turn saved on a rebuilt map is dropped alone and its chapter resumes at the rest',()=>{
  const {g,data,store,profile}=fixture();
  profile.cleared={1:{visits:1},2:{visits:1},3:{visits:1},4:{visits:1}};
  profile.honroFlags={'cleared-4':true};
  const {honroBattle:_,...expected}=JSON.parse(JSON.stringify(profile));
  for(const override of [{honroCampaignMapRevision:-1},{tvCteMapId:'previous'},{tvCteBindingRevision:'previous'},{tvElevationRevision:'previous'},
    // A rebuilt chapter may also have changed what the old turn was made of.
    {tvElevationRevision:'previous',revision:12,units:[{id:'boss',side:1,loadout:['O01']}]}]){
    const raw=store.encode({...profile,honroBattle:{...profile.honroBattle,...override}});
    data.set(key,raw);
    const slot=store.create(),{honroBattle,honroJourney,...rest}=structuredClone(slot.initial);
    assert(data.has(key));
    assert.equal(honroBattle,null);
    assert.deepEqual([honroJourney.restStageId,honroJourney.stageId],[5,5]);
    assert.deepEqual(rest,expected);
    assert.equal(rest.lastStage,5);
    // Told once, then an ordinary save.
    assert.equal(store.takeDroppedBattle(slot.initial),5);
    assert.equal(store.takeDroppedBattle(slot.initial),null);
    assert(slot.save(slot.initial));
    assert.equal(store.takeDroppedBattle(store.create().initial),null);
    assert.equal(slot.importText(raw).ok,true);
    data.set(key,raw.replace('"rng":991','"rng":992'));
    assert.equal(store.create().initial.lastStage,1);
    assert(!data.has(key));
  }
  // The dropped turn never carries another inconsistency into the journey.
  const bad={...profile,honroBattle:{...profile.honroBattle,tvElevationRevision:'previous'}};
  for(const patch of [{lastStage:4},{schema:5},{honroActEnding:{stage:10,index:0},cleared:{10:{visits:1}}},{heroes:{}}])
    assert.throws(()=>store.decode(store.encode({...bad,...patch})));
});

test('storage exceptions never gate a session and only retired campaign keys are cleaned',()=>{
  const {data,g,store,profile}=fixture();
  data.set('honro-first-act-profile-1','old');
  data.set(key+'-act4-before-map-revision-3-a','archive');
  data.set('honro-topview-context-hints-v1','keep');
  data.set('other','keep');
  store.create();
  assert.deepEqual([...data.keys()],['honro-topview-context-hints-v1','other']);
  const fail=()=>{throw Error('storage unavailable');};
  g.localStorage.removeItem=fail;data.set(key,'{');
  assert.equal(store.create().initial.lastStage,1);
  g.localStorage.getItem=g.localStorage.setItem=fail;
  const slot=store.create();
  assert.equal(slot.initial.lastStage,1);
  assert.equal(slot.save(profile),false);
  assert(slot.newJourney().ok);
});

test('input opens once per group after story and motion, independent of actor and save events',()=>{
  const {g,store,writes,profile,b}=fixture();
  g.HonroStory={drain:()=>false,turnPaused:()=>false};
  const App=vm.runInContext('(G=>{const clone=x=>JSON.parse(JSON.stringify(x));'+
    main.slice(main.indexOf('class App {'),main.indexOf('G.HonroTopview?.configure(App)'))+
    'return App;})(globalThis)',g);
  let busy=true;
  const app=Object.assign(Object.create(App.prototype),{profile,profileStore:store.create(),
    scene:{},modal:{classList:{contains:()=>false}},engine:{b,canAct:()=>b.side===0&&b.phase==='aim',actionMotionPending:()=>busy}});
  app.beginCampaign();app.openPlayerTurn();assert(!app.canInput());
  busy=false;app.dialogue={};app.openPlayerTurn();
  app.dialogue=null;b.enemyTurn={};app.openPlayerTurn();
  delete b.enemyTurn;b.allyTurn={};app.openPlayerTurn();
  delete b.allyTurn;b.honroState.deferredStory=[{round:1}];app.openPlayerTurn();
  assert.equal(writes.length,0);
  b.honroState.deferredStory=[];
  const hpx={version:1,position:{x:2,y:1,z:3},velocity:{x:0,y:0,z:0}};
  Object.assign(b.units[0],{hpx,moveLeft:66,stun:0,cooldowns:{A01:1}});
  b.units.push({...structuredClone(b.units[0]),id:'spirit',summoned:true,summonExpires:3});
  b.zones.push({id:'ward',owner:b.active,expires:3});
  b.honroState.objective={rescued:1};
  app.openPlayerTurn();assert(app.canInput());
  const turn=JSON.parse(JSON.stringify(b));
  b.units[0].hpx.position.x++;b.units[0].stun=1;
  b.honroState.objective.rescued++;b.zones.pop();b.units.pop();
  b.units[0].hp=11;b.units[0].focus=0;b.rng++;
  for(const phase of ['flight','review','aim','ally','enemy','transition']){
    b.phase=phase;app.openPlayerTurn();app.persist();
  }
  assert.equal(writes.length,1);
  assert.deepEqual(structuredClone(store.create().initial.honroBattle),turn);
  b.phase='aim';b.round++;busy=true;app.openPlayerTurn();assert(!app.canInput());
  busy=false;app.openPlayerTurn();app.openPlayerTurn();
  assert.equal(writes.length,2);
  assert.equal(store.create().initial.honroBattle.units[0].hp,11);
  assert.equal(store.create().initial.honroBattle.rng,992);
  app.beginCampaign(true);app.openPlayerTurn();assert.equal(writes.length,2);
});

test('result commits growth, rewards and clear flags together once and retires the turn',async()=>{
  for(const won of [true,false]){
    const {g,store,writes,profile,b}=fixture();
    const App=vm.runInContext('(G=>{const clone=structuredClone,esc=String,C=G.HONRO_CORE,H={hero:{archer:{name:"A"}}};'+
      main.slice(main.indexOf('class App {'),main.indexOf('G.HonroTopview?.configure(App)'))+
      'return App;})(globalThis)',g);
    g.HonroProgression={syncRoster(p){p.heroes.archer.xp+=25;},persist(a){a.persist();}};
    g.HonroSplitCampaign={outcome(){},active:()=>false,locked:()=>false,canVisit:()=>true};
    g.HONRO_CONTENT={stages:Array.from({length:10},(_,i)=>({id:i+1,act:1,requires:[]}))};
    g.HonroActionPrompts={};
    g.HonroJourneyContent={at:stageId=>stageId?{stageId}:null,next:p=>({stageId:p.cleared[5]?6:5})};
    vm.runInContext(await read('../../shared/runtime/rest-journey.js'),g);
    g.HonroClearReportUI={summary:()=>''};
    g.HonroEquipment.capture=()=>{};
    g.HonroEquipment.observe=a=>{if(won)a.profile.honroFlags.reward=true;a.persist();};
    const app=Object.assign(Object.create(App.prototype),{profile,profileStore:store.create(),
      stage:{id:5,name:'five',outro:[]},engine:{b},cancelInput(){},open(){},recruit(){}});
    app.beginCampaign(true);
    const xp=profile.heroes.archer.xp;
    b.phase=won?'won':'lost';b.honroReport={final:{rounds:1}};
    app.outcome(true);app.outcome(true);
    assert.equal(writes.length,1);
    const restored=store.create().initial;
    assert.equal(restored.honroBattle,null);
    assert.equal(restored.honroJourney.restStageId,won?6:5);
    assert.equal(g.HonroRestJourney.titleRestStage({screen:'title',profile:restored}),won?6:5);
    assert.equal(restored.heroes.archer.xp,xp+25);
    assert.equal(restored.cleared[5]?.visits,won?1:undefined);
    assert.equal(!!restored.honroFlags['cleared-5'],won);
    assert.equal(!!restored.honroFlags.reward,won);
  }
});

test('a damaged normal slot and any stage 5 debug record leave explicit stage 10 in control',async()=>{
  const {g,data,store,profile}=fixture();
  g.HONRO_CONTENT={stages:Array.from({length:10},(_,i)=>({id:i+1,act:1,requires:[]}))};
  g.HonroActionPrompts={};
  g.HonroJourneyContent={at:stageId=>stageId?{stageId}:null};
  g.HonroSplitCampaign={allowLaunch:()=>true,canVisit:()=>true};
  g.HonroTopview.ui3b=true;
  vm.runInContext(await read('../../shared/runtime/rest-journey.js'),g);
  const R=g.HonroRestJourney,debug=g.HonroEquipment.debug(profile);
  const current=store.encode(debug);
  const rebuilt=store.encode({...debug,honroBattle:{...debug.honroBattle,tvElevationRevision:'old'}});
  for(const text of [current,rebuilt,store.encode({...debug,schema:5}),
    store.encode({...debug,honroBattle:{...debug.honroBattle,honroStory:{after:'entry'}}}),
    JSON.stringify({schema:5,honroMapRestart:5}),'bad debug']){
    data.set(key,'bad normal');data.set(debugKey,text);
    store.create();assert(!data.has(key));
    const app={screen:'journey',debugMode:true,profile:store.create({debug:true}).initial,
      close(){},prepareDebugCamp(){},showRest(){this.screen='rest';},
      launch(id){this.launched=id;}};
    assert.equal(data.has(debugKey),text===current||text===rebuilt);
    R.enterRest(app,10);
    assert.equal(app.restDestination,10);assert.equal(R.restNext(app).stageId,10);
    R.openDeparture(app);assert.equal(app.launched,10);
  }
});

test('all ten stages keep their authored reward budgets independently of profile revisions',async()=>{
  const {g}=fixture();
  g.HONRO_PROGRESSION=JSON.parse(await read('../../game/config/progression.json'));
  vm.runInContext(await read('../../shared/runtime/progression.js'),g);
  const xp=[0,180,450,912,1643,2709,4170,7287,11455,15014,19214];
  for(let i=1;i<=10;i++){
    const {start,end}=g.HonroProgression.budget(i);
    assert.deepEqual([start,end],[xp[i-1],xp[i]]);
  }
});

test('active heat, settled falls and per-round ember receipts share the turn checksum',()=>{
  const {store,profile,b}=fixture();
  b.sceneryScorches=['tree','quenched'];
  b.fires=[{id:'tree',x:3,y:5,z:.4,level:3,seed:.24,generation:1,round:b.round,scorched:true}];
  b.sceneryDamage=[{id:'fallen',yaw:2.09,charred:true,fall:{yaw:2.85,length:2.3,rise:-.41}}];
  b.embers=[{x:1,y:1.2,z:2,surface:'ground',until:b.round+1}];
  b.emberHits={round:b.round,ids:[b.active]};
  assert.ok(store.create().save(profile));
  const turn=structuredClone(store.create().initial.honroBattle);
  for(const k of ['fires','sceneryScorches','sceneryDamage','embers','emberHits'])assert.deepEqual(turn[k],b[k]);
  for(const patch of [{sceneryScorches:['fallen']},{sceneryScorches:['x','x']},{sceneryScorches:[false]},
    {fires:[...b.fires,...b.fires]},{fires:[{...b.fires[0],level:4}]},
    {fires:[{...b.fires[0],id:'fallen'}]},{embers:[{...b.embers[0],until:b.round}]},
    {sceneryDamage:[{...b.sceneryDamage[0],fall:{length:0}}]},{emberHits:{round:b.round-1,ids:[]}}])
    assert.ok(!store.validTurn({...b,...patch}));
});


test('each slot moves a verified current record once and ignores later writes from an old tab',async()=>{
  const boot=await read('../src/boot.mjs');
  assert(boot.includes(key));
  for(const debug of [false,true]){
    const {data,store,g,profile,writes}=fixture();
    const legacy=previousKey+(debug?'-debug-v1':''),current=debug?debugKey:key;
    const raw=store.encode(debug?g.HonroEquipment.debug(profile):profile);
    data.set(legacy,raw);
    const slot=store.create({debug});
    assert.equal(slot.initial.honroBattle.session,'five');
    assert.equal(data.get(current),raw);
    assert(!data.has(legacy));assert.equal(writes.length,1);
    slot.initial.honroBattle.rng++;
    assert(slot.save(slot.initial));
    for(const other of [raw,'broken',store.encode({...slot.initial,schema:5})]){
      data.set(legacy,other);
      assert.equal(store.create({debug}).initial.honroBattle.rng,992);
      assert(!data.has(legacy));assert.equal(writes.length,2);
    }
    data.delete(current);
    for(const other of ['broken',store.encode({...slot.initial,schema:5}),raw.replace('"rng":991','"rng":5')]){
      data.set(legacy,other);
      assert.equal(store.create({debug}).initial.lastStage,1);
      assert(!data.has(legacy));assert(!data.has(current));
    }
  }
});

test('a failed copy keeps the only intact record readable until storage recovers',()=>{
  const {g,data,store,profile}=fixture(),raw=store.encode(profile);
  data.set(previousKey,raw);
  const write=g.localStorage.setItem;
  g.localStorage.setItem=()=>{throw Error('denied');};
  const slot=store.create();
  assert.equal(slot.initial.lastStage,5);assert.equal(data.get(previousKey),raw);
  assert(!data.has(key));
  g.localStorage.setItem=write;
  assert(slot.save(slot.initial));
  assert.equal(data.get(key),raw);assert(!data.has(previousKey));
});

test('failed browser writes still equip valid gear for departure and leave invalid transfers untouched',()=>{
  for(const debug of [false,true]){
    const {g,store,profile}=fixture(),E=g.HonroEquipment;
    profile.honroBattle=null;
    if(debug)E.debug(profile);else E.grant(profile,'eq_se_start');
    const item=g.HONRO_CORE.EQUIPMENT_EVENTS.find(e=>e.eventId==='eq_se_start').itemIds[0];
    const slot=store.create({debug}),messages=[];
    const app={screen:'camp',profile,debugMode:debug,profileStore:slot,maintenance:{},notify:m=>messages.push(m)};
    const write=g.localStorage.setItem;
    g.localStorage.setItem=()=>{throw Object.assign(Error('full'),{name:'QuotaExceededError'});};
    assert(E.equip(app,'archer',item));
    assert(app.equipmentSaveFailed&&app.maintenance.saveFailed);
    assert(messages.some(t=>t.includes('저장하지 못')));
    assert.deepEqual([...app.profile.heroes.archer.equipmentIds],[item]);
    if(!debug)assert.equal(app.normalProfile,app.profile);
    assert.equal(E.equip(app,'mage',item,true),false);
    assert.equal(E.wearer(app.profile,item),'archer');
    assert(E.equip(app,'archer',null,false,'personal'));
    assert.equal(E.wearer(app.profile,item),undefined);
    g.localStorage.setItem=write;
    assert(E.equip(app,'archer',item));
    assert(!app.equipmentSaveFailed&&!app.maintenance.saveFailed);
    assert.equal(E.wearer(store.create({debug}).initial,item),'archer');
  }
});

test('a map template cannot downgrade a new turn or upgrade an incompatible save',async()=>{
  const {g,store,profile,b}=fixture();
  Object.assign(g,{
    HonroMaps:{clone:structuredClone},HonroLayouts:{revision:1},HONRO_CONTENT:{stages:[{}]},
    HonroProgression:{initialize(){}},HonroEncounters:{balance(){}}
  });
  vm.runInContext(await read('../../shared/map/compiler.js'),g);
  const stage={id:'map',metadata:{campaign:true,stageId:1},initialState:{revision:11,sceneVersion:77},
    width:800,height:600,environment:{placements:[]},elements:[],terrains:[],materials:[],events:[],units:[],encounters:[]};
  const fresh=g.HonroMaps.createBattle(stage,{},profile,{origin:'campaign'});
  assert.equal(fresh.revision,g.HONRO_CORE.BATTLE_REVISION);
  assert.equal(fresh.sceneVersion,77);
  assert.equal(stage.initialState.revision,11);
  assert.equal(store.validTurn({...b,revision:11}),false);
});

test('periodic equipment observation skips unchanged battle copies and commits a new reward once',()=>{
  const {profile,g,b}=fixture(),eq=g.HonroEquipment;
  let writes=0;
  const app={profile,engine:{b},profileStore:{save(){writes++;return false;}}};
  eq.observe(app);
  const initial=writes,original=app.profile;
  // A no-op observation must not even traverse the saved battle.
  Object.defineProperty(b,'notForEquipment',{enumerable:true,configurable:true,get(){throw Error('battle cloned');}});
  assert.equal(eq.observe(app),false);
  assert.equal(app.profile,original);
  delete b.notForEquipment;
  original.cleared[1]={visits:1};
  assert.equal(eq.observe(app),true);
  assert.equal(app.profile.equipment.rewardLedger.eq_co_01.state,'committed');
  assert.equal(original.equipment.rewardLedger.eq_co_01,undefined);
  assert.equal(app.equipmentSaveFailed,true);
  assert.equal(eq.observe(app),false);
  assert.equal(writes,initial+1);
  assert.deepEqual(app.profile.honroBattle,b);
});

test('G1 title and debug turns never read, replace or clean another build’s slots',()=>{
  const prefix='honro-genesis-g1-core:',{data,store,profile,g}=fixture(prefix);
  const foreign=[key,debugKey,previousKey,'honro-first-act-profile-1','honro-cte2-pilot:copy',
    'honro-genesis-g0-20261223:'+key,'honro-genesis-g1-journey:'+key,'honro-genesis-g1:'+key];
  for(const id of foreign)data.set(id,'unrelated');
  assert.equal(store.create().initial.lastStage,1);
  assert(store.create().save(profile));
  assert.equal(store.create().initial.honroBattle.rng,991);
  assert(store.create({debug:true}).save(g.HonroEquipment.debug(structuredClone(profile))));
  assert(data.has(prefix+debugKey));
  assert(data.has(prefix+key));
  for(const id of foreign)assert.equal(data.get(id),'unrelated');
});

test('운상정은 독립 16장의 HPX와 대화 단계만 이어받는다',()=>{
  const {b,profile,store,g}=fixture(),rev=campaignRevisions[16];
  profile.lastStage=16;
  Object.assign(b,{phase:'flow',stage:16,honroStage:16,tvCteCampaign:campaign.entry(16).campaign,tvCteMapId:rev.mapId,
    tvElevationRevision:rev.elevationRevision,tvCteBindingRevision:rev.bindingRevision,honroJourney:{flags:{},fired:{}}});
  b.honroGrowth.ledger.stages[16]={};
  g.HonroCampaignMapRevision.stamp(b);
  const p={x:86,y:65.94,z:8.5};
  Object.assign(b.units[0],{cls:'archer',hpx:{version:1,position:p,velocity:{x:0,y:0,z:0}}});
  assert.ok(!store.validTurn(b));
  const member={id:b.active,safe:{x:24,y:26,z:16.8},stay:false,home:false,path:[]};
  const f=b.honroFlow={version:2,yaw:0,pitch:.2,zoom:1,request:'closed',party:[member]};
  assert.ok(store.validTurn(b));
  assert.ok(store.create().save(profile));
  const resumed=store.create().initial.honroBattle;
  assert.deepEqual(structuredClone(resumed.honroFlow),f);
  assert.deepEqual(structuredClone(resumed.units[0].hpx.position),p);
  for(const patch of [{version:3},{pitch:NaN},{party:[]},{party:[member,member]},
    {party:[{...member,safe:{...member.safe,x:999}}]},{party:[{...member,path:Array(161).fill(p)}]}])
    assert.ok(!store.validTurn({...b,honroFlow:{...f,...patch}}));
  assert.ok(!store.validTurn({...b,phase:'aim'}));
  b.honroJourney.flags.drained=true;
  assert.ok(!store.validTurn(b));
  b.honroState.act2={done:{wheel:true}};
  assert.ok(!store.validTurn(b));
  for(const request of ['waiting','question','reply','done']){
    f.request=request;
    assert.ok(store.validTurn(b));
    assert.ok(store.create().save(profile));
    assert.equal(store.create().initial.honroBattle.honroFlow.request,request);
  }
});
