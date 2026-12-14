import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {unsupportedWorldSkillSave} from '../src/world3d-skill-geometry.mjs';
import {matchesCteCampaignSave,matchesCteCampaignPacket} from '../src/cte/campaign-pilot.mjs';

const frozen=JSON.parse(await readFile(new URL('./fixtures/m11-v1-battle.json',import.meta.url),'utf8'));
const install=await readFile(new URL('../src/install.mjs',import.meta.url),'utf8');
const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-03-world3d.json.gz',import.meta.url))));
const stage7Packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-07-world3d.json.gz',import.meta.url))));
// Retained saved DATA, not a retired App/Canvas harness or playable map loader.
const legacyStage7Bytes=await readFile(new URL('../../tests/fixtures/act1-spatial-legacy-save-7.json',import.meta.url));
assert.equal(createHash('sha256').update(legacyStage7Bytes).digest('hex'),'1d473d90648e65132053eb70cc83693edca7c1fce05a35917232ba554d3e022c');
const legacyStage7=JSON.parse(legacyStage7Bytes);
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
const clone=value=>structuredClone(value);
const plain=value=>JSON.parse(JSON.stringify(value));

function fixture(battle=clone(frozen.battle),{currentPacket=packet,initialProfile}={}){
  const stage=battle.honroStage,packetRequests=[];
  const G={structuredClone,HONRO_CORE:C,HonroActEndings:{pending:()=>null},HonroCampaignStills:{},
    HonroRestJourney:{},HonroJourneyContent:{next:()=>({stageId:stage})}};
  vm.runInNewContext(awaitDiscard,G);
  const product={},P={},inAct=id=>Number.isInteger(id)&&id>=1&&id<=10;
  const loader={destination:()=>stage},campaignPacket=async id=>{
    packetRequests.push(id);
    assert.equal(id,stage,'The actual saved chapter must select its own packet');
    assert.equal(currentPacket.campaign.stage,id,'A different chapter packet cannot stand in for a mismatch');
    return currentPacket;
  };
  const start=install.indexOf('const restartSavedBattle=new WeakSet();');
  const end=install.indexOf('product.prefetchOpeningRest=',start);
  const wrappers=install.slice(install.indexOf('  P.continue=function(...args){'),install.indexOf('  P.renderBattleFrame=function(...args){'));
  let continued=0;
  const layer=new Function('G','product','P','inAct','loader','campaignPacket','loadField',
    'unsupportedWorldSkillSave','matchesCteCampaignSave','matchesCteCampaignPacket','continueCampaign',
    install.slice(start,end)+wrappers+'\nreturn {restartSavedBattle,compatibleSurface};')(
    G,product,P,inAct,loader,campaignPacket,()=>{throw Error('Restart confirmation must precede scene loading');},
    unsupportedWorldSkillSave,matchesCteCampaignSave,matchesCteCampaignPacket,function(){continued++;});
  const profile=initialProfile?clone(initialProfile):C.defaults();
  profile.honroBattle=battle;
  profile.lastStage=stage;
  if(!initialProfile){
  profile.cleared={1:{stars:3,rounds:2,shots:1,visits:1},2:{stars:2,rounds:4,shots:3,visits:1}};
  profile.loadouts.mage=['M01','M11'];
  profile.heroes.mage.equipmentIds=['itm_da_01'];
  }
  // Explicit current preparation fixture, also exercised with the retained old battle.
  profile.heroes.mage.equipmentIds??=['itm_da_01'];
  profile.equipment??={schema:1,definitionRevision:1,runId:'preserved-v1-fixture',ownedItemIds:['itm_da_01'],
    eligibleEventIds:[],equippedByClass:Object.fromEntries(C.CLASS_IDS.map(cls=>[cls,{personal:cls==='mage'?'itm_da_01':null,common:null}])),rewardLedger:{}};
  const app={profile,modalKind:'',open(html,kind){this.html=html;this.modalKind=kind;},
    close(){this.modalKind='';}};
  return {G,product,P,layer,profile,app,packetRequests,continued:()=>continued};
}
const awaitDiscard=await readFile(new URL('../../shared/runtime/campaign-map-revision.js',import.meta.url),'utf8');

function historicalStage7Profile(){return {...clone(legacyStage7.profile),honroBattle:clone(legacyStage7.b)};}

function withCurrentStage3Map(battle=clone(frozen.battle)){
  return {...battle,tvCteMapId:packet.cte.mapId,tvElevationRevision:packet.elevationRevision,
    tvCteBindingRevision:packet.campaign.bindingRevision};
}

test('the frozen actual v1 M11 flight is unsupported while current and unrelated saves stay compatible',()=>{
  assert.equal(frozen.provenance.coreSha256,'c88adff0f9d344803067739e2c319b1c7738a5c37112daa4b175af28379e601e');
  const b=clone(frozen.battle),text=JSON.stringify(b);
  assert.equal(b.phase,'flight');
  assert.equal(b.projectiles[0].worldSkill.version,undefined);
  assert.equal(b.projectiles[0].worldSkill.travelled,2.5);
  assert.equal(unsupportedWorldSkillSave(b),true);
  assert.equal(JSON.stringify(b),text);
  for(const change of [
    saved=>{saved.projectiles=[];},
    saved=>{saved.projectiles[0].skill='M12';saved.projectiles[0].worldSkill.kind='tetra';},
    saved=>{saved.projectiles[0].worldSkill.version=2;},
    saved=>{saved.honroTopview=0;},
    saved=>{saved.mode='practice';},
    saved=>{saved.honroCustom=true;},
    saved=>{saved.honroMapOrigin='workshop';},
  ]){
    const saved=clone(b);change(saved);
    assert.equal(unsupportedWorldSkillSave(saved),false);
  }
});

test('the actual core save validator still accepts the frozen v1 flight for a reversible restart decision',()=>{
  const loaded=C.validate({...C.defaults(),saved:clone(frozen.battle)}).saved;
  assert.equal(unsupportedWorldSkillSave(loaded),true);
  assert.deepEqual(plain(loaded.projectiles[0].worldSkill),frozen.battle.projectiles[0].worldSkill);
});

test('the shipped Continue confirmation preserves the exact old battle on cancel',async()=>{
  const f=fixture(withCurrentStage3Map()),snapshot=JSON.stringify(f.profile),battle=f.profile.honroBattle;
  assert.equal(matchesCteCampaignPacket(battle,packet),true,'This case must isolate skill, not map incompatibility');
  assert.equal(f.G.HonroCampaignMapRevision.obsolete(battle),false);
  const route=await f.product.resolveTitleRoute(f.app,'continue');
  assert.equal(typeof route.confirm,'function');
  assert.equal(f.layer.compatibleSurface(battle,{map:{meta:{cteCampaign:true}},packet}),false);
  assert.equal(JSON.stringify(f.profile),snapshot);
  route.confirm();
  assert.match(f.app.html,/이전 규격의 반탄파가 비행 중/);
  f.app.close();
  assert.equal(f.profile.honroBattle,battle);
  assert.equal(JSON.stringify(f.profile),snapshot);
  f.P.confirmCteRestart.call(f.app);
  assert.equal(f.continued(),0);
  assert.equal(JSON.stringify(f.profile),snapshot);
});

test('confirmed v1 restart uses the existing growth policy and preserves equipment and clears',async()=>{
  const f=fixture(withCurrentStage3Map()),b=f.profile.honroBattle;
  C.grantXP(b.heroes.mage,257);b.heroes.mage.kills=3;
  b.honroGrowth={ledger:{version:1,stages:{3:{combat:{mage:4},contribution:{sequence:2},cleared:false}}},limit:{mage:4}};
  const earned=b.heroes.mage.xp,equipment=plain(f.profile.equipment),cleared=plain(f.profile.cleared),
    loadouts=plain(f.profile.loadouts),settings=plain(f.profile.settings);
  const route=await f.product.resolveTitleRoute(f.app,'continue');route.confirm();
  f.P.confirmCteRestart.call(f.app);
  assert.equal(f.continued(),1);
  assert.equal(f.profile.honroBattle,null);
  assert.equal(f.profile.honroMapRestart,3);
  assert.equal(f.profile.heroes.mage.xp,earned);
  assert.equal(f.profile.heroes.mage.kills,3);
  assert.deepEqual(plain(f.profile.heroes.mage.equipmentIds),['itm_da_01']);
  for(const [key,value] of Object.entries({equipment,cleared,loadouts,settings}))
    assert.deepEqual(plain(f.profile[key]),value,key+' preserved');
  assert.equal(f.profile.honroGrowth.stages[3].combat.mage,4);
  f.P.confirmCteRestart.call(f.app);
  assert.equal(f.continued(),1);
  assert.equal(f.profile.heroes.mage.xp,earned,'Repeated confirmation cannot grant XP again');
});

test('same-map saves without old M11 do not acquire a restart confirmation',async()=>{
  for(const version of [null,2]){
    const b=withCurrentStage3Map();
    if(version===null)b.projectiles=[];else b.projectiles[0].worldSkill.version=version;
    const f=fixture(b),before=JSON.stringify(f.profile);
    const route=await f.product.resolveTitleRoute(f.app,'continue');
    assert.equal(route.confirm,undefined);
    assert.equal(typeof route.prepare,'function');
    assert.equal(f.layer.compatibleSurface(b,{map:{meta:{cteCampaign:true}},packet}),true);
    assert.equal(JSON.stringify(f.profile),before);
  }
});

test('an earlier CTE battle with the pre-ecology map requires the existing explicit restart',async()=>{
  const old=clone(frozen.battle);
  old.projectiles=[];
  const f=fixture(old),snapshot=JSON.stringify(f.profile);
  assert.equal(matchesCteCampaignPacket(old,packet),false);
  assert.equal(unsupportedWorldSkillSave(old),false);
  const route=await f.product.resolveTitleRoute(f.app,'continue');
  route.confirm();
  assert.match(f.app.html,/저장된 전투는 이전 지도에서 진행했습니다/);
  assert.equal(JSON.stringify(f.profile),snapshot);
  f.P.confirmCteRestart.call(f.app);
  assert.equal(f.profile.honroBattle,null);
  assert.equal(f.profile.honroMapRestart,3);
  assert.equal(f.continued(),1);
});

test('the current Stage7 CTE reader gate leaves the retained legacy battle untouched on cancel',async()=>{
  const original=historicalStage7Profile(),battle=original.honroBattle;
  const f=fixture(battle,{currentPacket:stage7Packet,initialProfile:original});
  const snapshot=JSON.stringify(f.profile);
  assert.deepEqual(battle,legacyStage7.b,'The retained battle is consumed without rebuilding historical geometry');
  assert.equal(Object.hasOwn(battle,'honroTopview'),false);
  assert.equal(unsupportedWorldSkillSave(battle),false,'This case isolates the retired map, not M11');
  assert.equal(stage7Packet.campaign.stage,7);
  assert.equal(matchesCteCampaignPacket(battle,stage7Packet),false);
  assert.equal(f.layer.compatibleSurface(battle,{map:{meta:{cteCampaign:true}},packet:stage7Packet}),false);
  const route=await f.product.resolveTitleRoute(f.app,'continue');
  assert.deepEqual(f.packetRequests,[7],'Reject against the actual saved chapter, never the Stage3 fixture');
  assert.equal(typeof route.confirm,'function');assert.equal(route.prepare,undefined);
  assert.equal(JSON.stringify(f.profile),snapshot);
  route.confirm();assert.match(f.app.html,/저장된 전투는 이전 지도에서 진행했습니다/);
  assert.equal(f.app.modalKind,'cte-restart');assert.equal(f.continued(),0);
  f.app.close();f.P.confirmCteRestart.call(f.app);
  assert.equal(f.continued(),0);assert.equal(f.profile.honroBattle,battle);
  assert.equal(JSON.stringify(f.profile),snapshot,'Cancel preserves every serialized profile and battle field');
});

test('confirmed retained Stage7 restart discards only its battle and preserves earned ledgers exactly once',async()=>{
  const original=historicalStage7Profile(),battle=original.honroBattle;
  const f=fixture(battle,{currentPacket:stage7Packet,initialProfile:original}),p=f.profile;
  p.record=[{place:'stored-stage7',text:'preserved-record'}];p.seen={retainedEntry:true};p.honroFlags={retainedFlag:true};
  C.grantXP(battle.heroes.mage,257);battle.heroes.mage.kills=3;
  const oldRow={combat:{mage:2},contribution:{sequence:1},cleared:true};
  p.honroGrowth={version:2,stages:{3:clone(oldRow),7:{combat:{mage:1},contribution:{sequence:1},cleared:false}}};
  battle.honroGrowth={ledger:{version:2,stages:{7:{combat:{mage:4},contribution:{sequence:2},cleared:false}}},limit:{mage:4}};
  const permanent=plain(Object.fromEntries(['equipment','cleared','loadouts','settings','record','recruited','party','seen','honroFlags'].map(key=>[key,p[key]])));
  const expectedHeroes=plain(p.heroes);
  for(const cls of C.CLASS_IDS){
    expectedHeroes[cls].xp=Math.max(expectedHeroes[cls].xp,battle.heroes[cls].xp);
    if(Number.isFinite(battle.heroes[cls].kills))expectedHeroes[cls].kills=Math.max(expectedHeroes[cls].kills||0,battle.heroes[cls].kills);
  }
  const before=JSON.stringify(p),route=await f.product.resolveTitleRoute(f.app,'continue');
  assert.deepEqual(f.packetRequests,[7]);assert.equal(JSON.stringify(p),before);
  route.confirm();f.P.confirmCteRestart.call(f.app);
  assert.equal(f.continued(),1,'The existing base Continue handoff runs once');
  assert.equal(p.honroBattle,null,'The retired battle is replaced by an explicit current-map restart request');
  assert.equal(p.honroMapRestart,7);assert.equal(p.lastStage,7);
  assert.deepEqual(plain(p.heroes),expectedHeroes,'Growth and all hero preparation fields preserved');
  assert.deepEqual(plain(Object.fromEntries(Object.keys(permanent).map(key=>[key,p[key]]))),permanent);
  assert.deepEqual(plain(p.honroGrowth),{version:2,stages:{3:oldRow,7:{combat:{mage:4},contribution:{sequence:2},cleared:false,limit:{mage:4}}}});
  const committed=JSON.stringify(p);f.P.confirmCteRestart.call(f.app);
  assert.equal(f.continued(),1);assert.equal(JSON.stringify(p),committed,'Repeated confirmation cannot duplicate XP, rewards or ledgers');
  // This source-slice fixture proves the restart handoff, not a rendered CTE load.
});

test('pre-CTE-A geometry needs consent and preserves hero preparation and SP',async()=>{
  // The shipping stage 03 pair at 755cee1, before the Act 1 remesh.
  const old={...withCurrentStage3Map(),projectiles:[],tvElevationRevision:'cte1-06b94ffd78a056d9',
    tvCteBindingRevision:'cte-act1-a9fabe2a29bd3f77'};
  const f=fixture(old),p=f.profile;
  C.grantXP(p.heroes.mage,257);
  old.heroes=clone(p.heroes);
  const prior=plain(p),balance=C.pointsLeft(p.heroes.mage,'mage');
  const route=await f.product.resolveTitleRoute(f.app,'continue');
  route.confirm();
  assert.match(f.app.html,/저장된 전투는 이전 지도에서 진행했습니다/);
  assert.deepEqual(plain(p),prior);
  f.P.confirmCteRestart.call(f.app);
  assert.equal(p.honroMapRestart,3);
  assert.equal(C.pointsLeft(p.heroes.mage,'mage'),balance);
  for(const k of ['equipment','cleared','heroes','loadouts'])assert.deepEqual(plain(p[k]),prior[k]);
});
