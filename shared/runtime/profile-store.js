(function(G){'use strict';
const C=G.HONRO_CORE,ROSTER=['archer','mage','knight','occultist'],KEY=G.HonroTopview?.profileKey || 'honro-first-act-profile-6';
const PREVIOUS=G.HonroTopview?.previousProfileKey ?? (G.HonroTopview ? null : 'honro-first-act-profile-1');
const controlRanges={aimTurnScale:[.25,2.5],chargeRateScale:[.4,1.6],desktopHud:[.8,1.25],touchHud:[.8,1.25]};
const controlScale=(key,value)=>Number.isFinite(value)?Math.max(controlRanges[key][0],Math.min(controlRanges[key][1],value)):1;
    function fresh() { const p = C.defaults(); for (const c of ROSTER)
        C.sanitizeLoadout(p, c); p.honroPassageVersion=1; p.saved = null; p.cleared = {}; p.party = ['archer']; p.recruited = ['archer']; p.lastStage = 1; p.mapNode = 1; p.schema = 6; p.game = 'honro'; p.seen = {}; p.record = []; p.honroFlags = {}; p.settings = { ...p.settings, orientation: 'auto', music: true, musicVolume: .65, speed: 1.5, playerSpeed: 1.5, sound: true, volume: .55, minimapVisible: true, debugTerrainOutline: false, haptics: true, aimTurnScale:1, chargeRateScale:1, desktopHud:1, touchHud:1 }; return G.HonroEquipment.fresh(p); }
const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const vector=v=>v&&[v.x,v.y,v.z].every(Number.isFinite);
const counter=n=>Number.isSafeInteger(n)&&n>=0;
const stage=id=>G.HonroTopview?.campaign
 ?G.HonroTopview.campaign.has(id)&&Object.hasOwn(G.HonroTopview.campaignRevisions,id)
 :Number.isInteger(id)&&id>=1&&id<=10;
const roster=heroes=>object(heroes)&&ROSTER.every(cls=>{
 const h=heroes[cls];
 return object(h)&&Number.isFinite(h.xp)&&h.xp>=0&&object(h.ranks)&&
  Object.entries(h.ranks).every(([id,rank])=>C.SKILLS[id]&&Number.isInteger(rank)&&rank>=0);
});
// The CTE units are the only positions and stats. A saved walk adds camera,
// conversation and the remaining footprints of the companions.
function validWalk(b,f){
 if(!object(f)||f.version!==2||!b.tvCteCampaign||!object(b.honroJourney?.flags)||!object(b.honroJourney.fired)||
    ![f.yaw,f.pitch,f.zoom].every(Number.isFinite)||f.pitch<-.64||f.pitch>1.07||f.zoom<.65||f.zoom>1.66||
    !['closed','waiting','question','reply','done'].includes(f.request)||!Array.isArray(f.party)||!f.party.length||f.party.length>4)return false;
 const opened=!!b.honroState.act2?.done?.wheel;
 if(!!b.honroJourney.flags.drained!==opened||(f.request!=='closed')!==opened)return false;
 const inside=p=>vector(p)&&p.x>=0&&p.x<=112&&p.y>=0&&p.y<=96&&p.z>=-50&&p.z<=100;
 const seen=new Set();
 for(const v of f.party){
  const u=object(v)&&b.units.find(u=>u.id===v.id);
  if(!u||u.dead||!(u.hp>0)||u.side!==0||u.summoned||u.enthrall||u.carriedBy||u.eaterCapturedBy||!ROSTER.includes(u.cls)||seen.has(v.id)||
    !inside(u.hpx?.position)||!inside(v.safe)||typeof v.stay!=='boolean'||typeof v.home!=='boolean'||
    !Array.isArray(v.path)||v.path.length>160||!v.path.every(inside))return false;
  seen.add(v.id);
 }
 return seen.has(b.active)&&b.units.some(u=>u.id===b.active&&u.cls==='archer');
}
function validTurn(b){
 const rev=G.HonroTopview?.campaignRevisions?.[b?.honroStage];
 if(!rev||!stage(b.honroStage)||!G.HonroCampaignMapRevision.currentBattle(b)||
   b.honroTopview!==1||!G.HonroTopview.campaign.matchesRevision(b,b.honroStage,rev))return false;
 const ids=new Set();
 if(b.sceneryDamage!==undefined){
   if(!Array.isArray(b.sceneryDamage))return false;
   for(const row of b.sceneryDamage){
     if(!object(row)||typeof row.id!=='string'||!row.id||ids.has(row.id)||!Number.isFinite(row.yaw)||Math.abs(row.yaw)>Math.PI+.001)return false;
     if(row.charred!==undefined&&row.charred!==true)return false;
     const f=row.fall;
     if(f!==undefined&&(!object(f)||![f.yaw,f.rise,f.length].every(Number.isFinite)||Math.abs(f.yaw)>4||Math.abs(f.rise)>4||f.length<.1||f.length>40))return false;
     ids.add(row.id);
   }
 }
 // An intact stained member may ignite again, but cannot also be rubble.
 if(b.sceneryScorches!==undefined){
   const marks=b.sceneryScorches;
   if(!Array.isArray(marks)||new Set(marks).size!==marks.length||
     marks.some(id=>typeof id!=='string'||!id||ids.has(id)))return false;
 }
 if(b.fires!==undefined){
   if(!Array.isArray(b.fires)||b.fires.length>12)return false;
   for(const f of b.fires){
     if(!object(f)||!vector(f)||typeof f.id!=='string'||!f.id||ids.has(f.id)||f.round!==b.round||
       ![1,2,3].includes(f.level)||![0,1,2].includes(f.generation)||!Number.isFinite(f.seed)||f.seed<0||f.seed>1||
       f.scorched!==undefined&&f.scorched!==true)return false;
     ids.add(f.id);
   }
 }
 if(b.embers!==undefined&&(!Array.isArray(b.embers)||b.embers.length>8||
   b.embers.some(p=>!object(p)||!vector(p)||typeof p.surface!=='string'||!p.surface||![1,2].includes(p.until-b.round))))return false;
 if(b.emberHits!==undefined&&(!object(b.emberHits)||b.emberHits.round!==b.round||
   !Array.isArray(b.emberHits.ids)||!b.emberHits.ids.every(id=>typeof id==='string')))return false;
 const clock=b.hpxClock;
 if(clock&&(clock.version!==1||!Number.isFinite(clock.time)||clock.time<0||!counter(clock.tick)||!counter(clock.sequence)))return false;
 if(b.stage!==b.honroStage||b.honroMapRevision!==20||b.honroMapOrigin!=='campaign'||
   b.turnSchema!==1||b.version!==2||b.revision!==C.BATTLE_REVISION||b.spBalanceRevision!==C.SP_BALANCE_REVISION||
   b.skillRevision!==1||b.martialRevision!==1||typeof b.session!=='string'||!b.session||
   b.side!==0||b.phase!==(b.honroStage===16?'flow':'aim')||!Number.isInteger(b.round)||b.round<1||!Number.isFinite(b.rng)||
   b.honroStory||b.enemyTurn||b.allyTurn||b.summonTurn||b.volley||
   !Array.isArray(b.queue)||!Array.isArray(b.zones)||!Array.isArray(b.terrain)||
   !Array.isArray(b.projectiles)||b.projectiles.length||!Array.isArray(b.teamEnds)||b.teamEnds.length<2||
   !b.teamEnds.every(counter)||b.honroState?.allyQueue||
   !object(b.honroState)||!b.honroGrowth?.ledger?.stages?.[b.honroStage]||!roster(b.heroes)||
   !Array.isArray(b.units)||!b.units.some(u=>u?.id===b.active&&u.side===0&&!u.dead&&!u.acted))return false;
 const unitsSeen=new Set();
 for(const u of b.units){
  if(!u?.id||unitsSeen.has(u.id)||![u.x,u.y,u.hp,u.focus].every(Number.isFinite)||
    u.hpx&&(u.hpx.version!==1||!vector(u.hpx.position)||!vector(u.hpx.velocity))||!Array.isArray(u.loadout)||
    u.loadout.some(id=>id&&!C.SKILLS[id]))return false;
  unitsSeen.add(u.id);
 }
 return b.honroStage===16?validWalk(b,b.honroFlow):b.honroFlow===undefined;
}
// A chapter whose terrain, placement or encounters were rebuilt cannot hold the
// turn saved on its previous map, but the journey around that turn is intact.
function replacedMap(p){
 const b=p.honroBattle,id=b?.honroStage,rev=G.HonroTopview?.campaignRevisions?.[id];
 return object(b)&&b.mode==='campaign'&&!b.honroCustom&&b.honroTopview===1&&!!rev&&stage(id)&&id===p.lastStage&&
  b.tvCteCampaign===G.HonroTopview.campaign.entry(id).campaign&&!p.honroActEnding&&
  (!G.HonroTopview.campaign.matchesRevision(b,id,rev)||!G.HonroCampaignMapRevision.currentBattle(b));
}
// The chapter whose saved turn was dropped while reading this profile.
const dropped=new WeakMap();
function takeDroppedBattle(profile){const id=dropped.get(profile)??null;dropped.delete(profile);return id;}
// Detect partial or edited nested state (including HPX bodies and mission receipts).
// This is an integrity check, not an authentication mechanism.
function checksum(text){
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 return (h>>>0).toString(16);
}
function encode(p){
 const json=JSON.stringify(p);
 return json.slice(0,-1)+',"checksum":"'+checksum(json)+'"}';
}
function decode(text,{debug=false}={}){
 const p=JSON.parse(text),sum=p.checksum;
 delete p.checksum;
 const intact=sum===checksum(JSON.stringify(p));
 let replaced=object(p)&&replacedMap(p)?p.honroBattle.honroStage:null;
 if(replaced!==null)p.honroBattle=null;
 if(!object(p)||p.game!=='honro'||p.schema!==6||p.version!==2||p.revision!==13||
   !intact||p.saved!==null||!stage(p.lastStage)||
   !roster(p.heroes)||!object(p.settings)||!object(p.seen)||!object(p.cleared)||!object(p.honroFlags)||
   !Array.isArray(p.record)||!Array.isArray(p.recruited)||!p.recruited.includes('archer')||
   !p.recruited.every(cls=>ROSTER.includes(cls))||!ROSTER.every(cls=>Array.isArray(p.loadouts?.[cls])&&
     p.loadouts[cls].every(id=>!id||C.SKILLS[id]))||
   p.honroJourney&&(p.honroJourney.version!==1||!object(p.honroJourney.talked)||
     p.honroJourney.restStageId!=null&&!stage(p.honroJourney.restStageId)||
     p.honroJourney.story&&!stage(p.honroJourney.story.stageId))||
   p.honroActEnding&&(!stage(p.honroActEnding.stage)||p.honroActEnding.stage%10||
     !p.cleared[p.honroActEnding.stage]||!counter(p.honroActEnding.index))||
   p.honroBattle!=null&&(!validTurn(p.honroBattle)||p.honroActEnding||p.honroBattle.honroStage!==p.lastStage))
   throw Error('Invalid campaign profile');
 G.HonroEquipment.validateProfile(p,{debug});
 for(const key of ['desktopHud','touchHud'])p.settings[key]=controlScale(key,p.settings[key]);
 // Old 15 already included the pavilion. A player at the temple continues
 // at the temple. The retired workshop also restarts here with the axle.
 if(!p.honroPassageVersion){
  p.honroPassageVersion=1;
  if(!debug&&p.cleared[15]&&!p.cleared[16]){
   p.cleared[16]={visits:1,rounds:0};
   p.honroFlags['cleared-16']=true;
  }
  // Replays and debug slots may have already finished the workshop.
  const j=p.honroJourney;
  if(j&&[16,17].includes(j.restStageId??j.stageId)){
   j.stageId=j.restStageId=17;delete j.story;
  }
  if(p.lastStage===16&&!p.honroBattle)p.lastStage=17;
  if(replaced===16)replaced=17;
 }
 if(replaced!==null){
  const journey=p.honroJourney??={version:1,talked:{}};
  journey.restStageId=journey.stageId=replaced;
  dropped.set(p,replaced);
 }
 return p;
}
function remove(key){try{G.localStorage.removeItem(key);}catch{}}
function cleanRetiredKeys(){
 const legacy='honro-first-act-profile-1';
 const retired=[legacy,'honro-topview-xy-diagnostic-v1','honro-yeonmok-world3d-review-v1'];
 for(const root of retired)if(root!==KEY&&root!==PREVIOUS){remove(root);remove(root+'-debug-v1');}
 try{
  const storage=G.localStorage;
  for(let i=storage.length-1;i>=0;i--){
   const key=storage.key(i);
   if(key?.startsWith('honro-cte2-pilot:')||
      [...retired,PREVIOUS,KEY].filter(Boolean).some(root=>key?.startsWith(root+'-act4-before-map-revision-3-')))remove(key);
  }
 }catch{}
}
function create({debug=false,seed=debug?()=>G.HonroEquipment.debug(fresh()):fresh}={}){
 const suffix=debug?'-debug-v1':'',key=KEY+suffix;
 const previous=PREVIOUS&&PREVIOUS!==KEY?PREVIOUS+suffix:null;
 let initial,lastWriteError=null,copyPending=false;
 if(!G.HONRO_EMBEDDED&&!G.HonroTopview?.cteEditorTest){
  // Isolated previews share their origin with other builds.
  if(!G.HonroTopview?.storageKey?.(''))cleanRetiredKeys();
  // A write by an older tab is never newer than an existing versioned slot.
  // Only a confirmed miss permits the one-time copy. A failed read is not a miss.
  let text;
  try{text=G.localStorage.getItem(key);}catch{}
  if(text!=null){
   if(previous)remove(previous);
   try{initial=decode(text,{debug});}catch{remove(key);}
  }else if(text===null&&previous){
   try{text=G.localStorage.getItem(previous);}catch{}
   if(text!=null){
    try{initial=decode(text,{debug});}catch{remove(previous);}
    if(initial){copyPending=true;save(initial);}
   }
  }
 }
 initial??=seed();
 function save(profile){
  if(G.HONRO_EMBEDDED||G.HonroTopview?.cteEditorTest)return false;
  let step='serialize';
  try{
   if(!!profile.equipment?.debug!==debug||profile.honroBattle&&!validTurn(profile.honroBattle))
    throw Error('Invalid campaign write');
   const text=encode(profile);
   step='write';
   G.localStorage.setItem(key,text);
   if(copyPending){remove(previous);copyPending=false;}
   lastWriteError=null;
   return true;
  }catch(e){
   const code=step==='serialize'?'serialization':e.name==='QuotaExceededError'?'quota':e.name==='SecurityError'?'permission':'storage';
   lastWriteError={code,step};
   return false;
  }
 }
 function replace(profile){return {ok:true,profile,saved:save(profile)};}
 return {
  initial,save,
  discard(){remove(key);if(previous)remove(previous);copyPending=false;return seed();},
  get state(){return {lastWriteError};},
  importText(text){try{return replace(decode(text,{debug}));}catch{return {ok:false,reason:'format'};}},
  newJourney(){return replace(seed());},
  saveFailureMessage(){return (lastWriteError?.code==='quota'?'브라우저 저장 공간이 부족합니다. ':'')+'기록을 저장하지 못했습니다. 현재 여정은 이 화면에서 계속할 수 있습니다.';}
 };
}
G.HonroProfileStore={create,fresh,encode,decode,validTurn,takeDroppedBattle,controlRanges,controlScale};
})(globalThis);
