import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {unsupportedWorldSkillSave} from '../src/world3d-skill-geometry.mjs';
import {matchesCteCampaignSave,matchesCteCampaignPacket} from '../src/cte/campaign-pilot.mjs';

const frozen=JSON.parse(await readFile(new URL('./fixtures/m11-v1-battle.json',import.meta.url),'utf8'));
const install=await readFile(new URL('../src/install.mjs',import.meta.url),'utf8');
const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-03-world3d.json.gz',import.meta.url))));
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
const clone=value=>structuredClone(value);
const plain=value=>JSON.parse(JSON.stringify(value));

function fixture(battle=clone(frozen.battle)){
  const G={structuredClone,HONRO_CORE:C,HonroActEndings:{pending:()=>null},HonroCampaignStills:{},
    HonroRestJourney:{},HonroJourneyContent:{next:()=>({stageId:3})}};
  vm.runInNewContext(awaitDiscard,G);
  const product={},P={},inAct=id=>Number.isInteger(id)&&id>=1&&id<=10;
  const loader={destination:()=>3},campaignPacket=async()=>packet;
  const start=install.indexOf('const restartSavedBattle=new WeakSet();');
  const end=install.indexOf('product.prefetchOpeningRest=',start);
  const wrappers=install.slice(install.indexOf('  P.continue=function(...args){'),install.indexOf('  P.renderBattleFrame=function(...args){'));
  let continued=0;
  const layer=new Function('G','product','P','inAct','loader','campaignPacket','loadField',
    'unsupportedWorldSkillSave','matchesCteCampaignSave','matchesCteCampaignPacket','continueCampaign',
    install.slice(start,end)+wrappers+'\nreturn {restartSavedBattle,compatibleSurface};')(
    G,product,P,inAct,loader,campaignPacket,()=>{throw Error('Restart confirmation must precede scene loading');},
    unsupportedWorldSkillSave,matchesCteCampaignSave,matchesCteCampaignPacket,function(){continued++;});
  const profile=C.defaults();
  profile.honroBattle=battle;
  profile.lastStage=3;
  profile.cleared={1:{stars:3,rounds:2,shots:1,visits:1},2:{stars:2,rounds:4,shots:3,visits:1}};
  profile.loadouts.mage=['M01','M11'];
  profile.heroes.mage.equipmentIds=['itm_da_01'];
  profile.equipment={schema:1,definitionRevision:1,runId:'preserved-v1-fixture',ownedItemIds:['itm_da_01'],
    eligibleEventIds:[],equippedByClass:Object.fromEntries(C.CLASS_IDS.map(cls=>[cls,{personal:cls==='mage'?'itm_da_01':null,common:null}])),rewardLedger:{}};
  const app={profile,modalKind:'',open(html,kind){this.html=html;this.modalKind=kind;},
    close(){this.modalKind='';}};
  return {G,product,P,layer,profile,app,continued:()=>continued};
}
const awaitDiscard=await readFile(new URL('../../shared/runtime/campaign-map-revision.js',import.meta.url),'utf8');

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
  const f=fixture(),snapshot=JSON.stringify(f.profile),battle=f.profile.honroBattle;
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
  const f=fixture(),b=f.profile.honroBattle;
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
    const b=clone(frozen.battle);
    if(version===null)b.projectiles=[];else b.projectiles[0].worldSkill.version=version;
    const f=fixture(b),before=JSON.stringify(f.profile);
    const route=await f.product.resolveTitleRoute(f.app,'continue');
    assert.equal(route.confirm,undefined);
    assert.equal(typeof route.prepare,'function');
    assert.equal(f.layer.compatibleSurface(b,{map:{meta:{cteCampaign:true}},packet}),true);
    assert.equal(JSON.stringify(f.profile),before);
  }
});
