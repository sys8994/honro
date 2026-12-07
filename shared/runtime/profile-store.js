(function(G){'use strict';
// Campaign storage has one writer and one failure owner. Failed bytes stay private
// until explicitly downloaded or replaced; temporary title defaults are never saved.
const C=G.HONRO_CORE,ROSTER=['archer','mage','knight','occultist'],KEY=G.HonroTopview?.profileKey || 'honro-first-act-profile-1';
const controlRanges={aimTurnScale:[.25,2.5],chargeRateScale:[.4,1.6]};
const controlScale=(key,value)=>Number.isFinite(value)?Math.max(controlRanges[key][0],Math.min(controlRanges[key][1],value)):1;
    function fresh() { const p = C.defaults(); for (const c of ROSTER)
        C.sanitizeLoadout(p, c); p.saved = null; p.cleared = {}; p.party = ['archer']; p.recruited = ['archer']; p.lastStage = 1; p.mapNode = 1; p.schema = 5; p.game = 'honro'; p.seen = {}; p.record = []; p.honroFlags = {}; p.settings = { ...p.settings, orientation: 'auto', music: true, musicVolume: .65, speed: 1.5, playerSpeed: 1.5, sound: true, volume: .55, minimapVisible: true, debugTerrainOutline: false, haptics: true, aimTurnScale:1, chargeRateScale:1 }; return G.HonroEquipment.fresh(p); }
    function migrateGrowth(p,revision){
        for(const roster of [p.heroes,p.saved?.heroes,p.honroBattle?.heroes])if(roster)for(const cls of ROSTER){const hero=roster[cls];if(!hero)continue;if(!Number.isInteger(hero.statTraining))hero.statTraining=Object.values(hero.statRanks||{}).reduce((sum,n)=>sum+(Number.isInteger(n)&&n>0?n:0),0);delete hero.statRanks;}
        if(revision>=13)return;
        const convert=revision<=10?C.migrateLegacyXp9:C.migrateXp12;
        const oldBattleXp=new Map([p.saved,p.honroBattle].filter(Boolean).map(b=>[b,Math.max(...ROSTER.map(cls=>Number.isFinite(b.heroes?.[cls]?.xp)?b.heroes[cls].xp:0))]));
        for(const roster of [p.heroes,p.saved?.heroes,p.honroBattle?.heroes])if(roster)for(const cls of ROSTER){const hero=roster[cls];if(hero&&Number.isFinite(hero.xp))hero.xp=convert(hero.xp);}
        for(const battle of [p.saved,p.honroBattle])if(battle){
            if(battle.startXP)for(const cls of ROSTER)if(Number.isFinite(battle.startXP[cls]))battle.startXP[cls]=convert(battle.startXP[cls]);
            if(battle.honroGrowth?.limit){
                const newHero=Math.max(...ROSTER.map(cls=>Number.isFinite(battle.heroes?.[cls]?.xp)?battle.heroes[cls].xp:0));
                const shift=Math.max(0,newHero-(oldBattleXp.get(battle)||0));battle.honroGrowth.limit.start+=shift;battle.honroGrowth.limit.end+=shift;
            }
        }
        p.revision=13;
    }

// Official late-act snapshots reference immutable, shipped artwork.
// Physics, mutable actor/event state and modified/custom assets remain inline.
function assetSignature(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return text.length+':'+(h>>>0).toString(16);}
// Cache only the deterministic hash, never asset validation: every save still
// serializes the current provider and battle art and compares their full serialized text.
// A provider mutation therefore invalidates this entry before it can be reused.
// Keep at most 9 million UTF-16 code units and prefer the largest source texts.
const PROVIDER_HASH_CACHE_LIMIT=9000000,providerHashCache=new Map();let providerHashChars=0;
function providerSignature(key,text){
 const previous=typeof key==='string'?providerHashCache.get(key):null;
 if(previous&&previous.text===text)return previous.signature;
 if(previous){providerHashCache.delete(key);providerHashChars-=previous.size;}
 return assetSignature(text);
}
// Only publish after a live placement has matched this provider exactly.
function rememberProviderSignature(key,text,signature){
 if(typeof key!=='string'||providerHashCache.has(key)||typeof text!=='string')return;
 const size=key.length+text.length;if(size>PROVIDER_HASH_CACHE_LIMIT)return;
 while(providerHashChars+size>PROVIDER_HASH_CACHE_LIMIT){
  let smallest=null;for(const entry of providerHashCache)if(!smallest||entry[1].size<smallest[1].size)smallest=entry;
  if(!smallest||smallest[1].size>=size)return;
  providerHashCache.delete(smallest[0]);providerHashChars-=smallest[1].size;
 }
 providerHashCache.set(key,{text,signature,size});providerHashChars+=size;
}
// Stage 32 only. Neither unidentified old art nor workshop art can use this archive route.
const ACT4_32_LEGACY=Object.freeze({"approved32:body":"1952606:e60eb3e5","approved32:wood-door-extract":"423282:b2c53b27","act4-handoff:32:body":"843583:aede1464"});
const legacy32Scope=b=>!!b&&b.mode==='campaign'&&b.honroStage===32&&b.honroAct4Official===1&&b.honroMapOrigin==='campaign'&&!b.honroCustom;
function legacy32Art(b,id,signature,library){
 if(!legacy32Scope(b)||!Object.hasOwn(ACT4_32_LEGACY,id)||signature!==ACT4_32_LEGACY[id])return null;
 const archived=library.get('act4compat32:v1:'+id);if(!archived?.vector||archived.collision?.length||archived.interactionType)return null;
 const asset={...archived,id},text=JSON.stringify(asset);if(assetSignature(text)!==signature)return null;return{asset,text,signature};
}
function needsLegacy32Art(b){
 if(!legacy32Scope(b))return false;
 for(const items of [b.honroLandmarks,b.honroElements,b.honroEnvironment?.placements])if(Array.isArray(items))for(const item of items){
  const a=item?.asset;if(a?.honroStaticAssetRef===1&&Object.hasOwn(ACT4_32_LEGACY,a.id)&&a.signature===ACT4_32_LEGACY[a.id])return true;
 }
 return false;
}
function verifyLegacy32Assets(items){
 if(!Array.isArray(items)||items.length!==3)return false;
 const library=new Map(items.map(a=>[a?.id,a]));
 return library.size===3&&Object.entries(ACT4_32_LEGACY).every(([id,signature])=>{
  const a=library.get(id);return !!a?.vector&&!a.collision?.length&&!a.interactionType&&assetSignature(JSON.stringify(a))===signature;
 });
}
// Exact archived 33 QA art; never apply to custom or arbitrary signatures.
const ACT4_33_LEGACY=Object.freeze({'approved33:near-west':'446435:980e0bba','approved33:body':'2183752:7b7b6e'});
function legacy33Art(b,id,signature,library){
 if(!b||b.honroCustom||b.mode!=='campaign'||b.honroAct4Official!==1||b.honroStage!==33||typeof signature!=='string'||ACT4_33_LEGACY[id]!==signature)return null;
 const archived=library.get('act4compat33:v1:'+id);if(!archived?.vector||archived.collision?.length||archived.interactionType)return null;
 const asset={...archived,id},text=JSON.stringify(asset);if(assetSignature(text)!==signature)return null;return{asset,text,signature};
}
function needsLegacy33Art(b){
 if(!b||b.honroCustom||b.mode!=='campaign'||b.honroAct4Official!==1||b.honroStage!==33)return false;
 for(const items of [b.honroLandmarks,b.honroElements,b.honroEnvironment?.placements])for(const item of items||[]){
  const a=item?.asset,sig=ACT4_33_LEGACY[a?.id];if(!sig)continue;
  if(a.honroStaticAssetRef===1&&a.signature===sig)return true;
  if(a.vector&&assetSignature(JSON.stringify(a))===sig)return true;
 }
 return false;
}
function verifyLegacy33Assets(items){
 if(!Array.isArray(items)||items.length!==2)return false;const library=new Map(items.map(a=>[a?.id,a]));
 if(library.size!==2)return false;const b={mode:'campaign',honroAct4Official:1,honroStage:33};
 return Object.entries(ACT4_33_LEGACY).every(([id,sig])=>!!legacy33Art(b,id,sig,library));
}
// Only the exact previous official stage-34 BODY can use this lazy archive.
const ACT4_34_LEGACY=Object.freeze({'approved34:body':'3417265:bff32c0d'});
function legacy34Art(b,id,signature,library){
 if(!b||b.honroCustom||b.mode!=='campaign'||b.honroAct4Official!==1||b.honroStage!==34||typeof signature!=='string'||ACT4_34_LEGACY[id]!==signature)return null;
 const archived=library.get('act4compat34:v1:'+id);if(!archived?.vector||archived.collision?.length||archived.interactionType)return null;
 const asset={...archived,id},text=JSON.stringify(asset);if(assetSignature(text)!==signature)return null;return{asset,text,signature};
}
function needsLegacy34Art(b){
 if(!b||b.honroCustom||b.mode!=='campaign'||b.honroAct4Official!==1||b.honroStage!==34)return false;
 for(const items of [b.honroLandmarks,b.honroElements,b.honroEnvironment?.placements])for(const item of items||[]){
  const a=item?.asset,sig=ACT4_34_LEGACY[a?.id];if(!sig)continue;
  if(a.honroStaticAssetRef===1&&a.signature===sig)return true;
  if(a.vector&&assetSignature(JSON.stringify(a))===sig)return true;
 }
 return false;
}
function verifyLegacy34Assets(items){
 if(!Array.isArray(items)||items.length!==1)return false;const library=new Map(items.map(a=>[a?.id,a]));
 if(library.size!==1)return false;const b={mode:'campaign',honroAct4Official:1,honroStage:34};
 return Object.entries(ACT4_34_LEGACY).every(([id,sig])=>!!legacy34Art(b,id,sig,library));
}
// Acts 1–2 use a self-contained table inside each snapshot. It never looks up
// current provider artwork: old saves and portable exports retain exact art.
const localCampaignArt=b=>!!b&&!b.honroCustom&&b.honroMapOrigin!=='workshop'&&b.mode==='campaign'&&Number.isInteger(b.honroStage)&&b.honroStage>=1&&b.honroStage<=20;
// Only the four reviewed Stage6 visual assets use its self-contained local table.
const STAGE6_LOCAL_ART_IDS=new Set(['stage06-prototype:continuous-body-v1','stage06-prototype:pier-west','stage06-prototype:pier-mid','stage06-prototype:pier-east']);
const localArtAsset=(a,b)=>!!a&&typeof a.id==='string'&&(a.id.startsWith('act1-traced:')||a.id.startsWith('act2-traced:')||a.id.startsWith('act2-compact:')||(b?.honroStage===11&&(a.id.startsWith('compact11:')||a.id.startsWith('act2-ch1:')))||(b?.honroStage===6&&STAGE6_LOCAL_ART_IDS.has(a.id)&&a.vector?.version===1))&&a.vector&&Array.isArray(a.collision)&&a.collision.length===0&&!a.interactionType&&a.honroStaticAssetRef===undefined&&a.honroLocalArtRef===undefined;
const localArtPlacement=item=>!STAGE6_LOCAL_ART_IDS.has(item?.asset?.id)||item.kind==='canonical-element';
const LOCAL_ART_HASH_CACHE_LIMIT=3000000,localArtHashCache=new Map();let localArtHashChars=0;
function localArtSignature(text){
 if(localArtHashCache.has(text))return localArtHashCache.get(text);
 const signature=assetSignature(text);if(text.length>LOCAL_ART_HASH_CACHE_LIMIT)return signature;
 while(localArtHashChars+text.length>LOCAL_ART_HASH_CACHE_LIMIT){const oldest=localArtHashCache.keys().next().value;localArtHashChars-=oldest.length;localArtHashCache.delete(oldest);}
 localArtHashCache.set(text,signature);localArtHashChars+=text.length;return signature;
}
function localArtItems(b){return[b?.honroLandmarks,b?.honroElements,b?.honroEnvironment?.placements].filter(Array.isArray).flat();}
function resolveLocalArt(b){
 const items=localArtItems(b),table=b?.honroLocalArtTable,hasTable=!!b&&Object.prototype.hasOwnProperty.call(b,'honroLocalArtTable');
 const refs=items.filter(item=>item?.asset?.honroLocalArtRef!==undefined);
 if(!hasTable&&!refs.length)return{table:false,replacements:[]};
 if(!localCampaignArt(b)||!hasTable||!table||table.version!==1||!Array.isArray(table.assets)||!table.assets.length||table.assets.length>32||Object.keys(table).some(k=>!['version','assets'].includes(k)))return null;
 if(!table.assets.every(a=>localArtAsset(a,b)))return null;
 // Provider references never belong in this self-contained local-table format.
 if(items.some(item=>item?.asset?.honroStaticAssetRef!==undefined))return null;
 const signatures=new Map(),used=new Set(),replacements=[];
 for(const item of refs){
  const ref=item.asset,index=ref.index;if(!localArtPlacement(item))return null;
  if(ref.honroLocalArtRef!==1||!Number.isInteger(index)||index<0||index>=table.assets.length||typeof ref.id!=='string'||typeof ref.signature!=='string'||Object.keys(ref).some(k=>!['honroLocalArtRef','index','id','signature'].includes(k)))return null;
  const source=table.assets[index];if(source.id!==ref.id)return null;
  if(!signatures.has(index))signatures.set(index,assetSignature(JSON.stringify(source)));
  if(signatures.get(index)!==ref.signature)return null;
  used.add(index);replacements.push([item,source]);
 }
 if(used.size!==table.assets.length)return null;
 return{table:true,replacements};
}
function restoreLocalArt(b){
 const local=resolveLocalArt(b);if(!local)return false;
 for(const[item,source]of local.replacements)item.asset=structuredClone(source);
 if(local.table)delete b.honroLocalArtTable;
 return true;
}
function compactLocalArt(b){
 const existing=resolveLocalArt(b);if(!existing)throw Error('Invalid local art table');if(existing.table)return b;
 const rows=new Map(),placements=new Map();
 for(const item of localArtItems(b))if(localArtAsset(item?.asset,b)&&localArtPlacement(item)){
  const text=JSON.stringify(item.asset);if(text.length<128)continue;
  let row=rows.get(text);if(row)row.count++;else{row={text,count:1};rows.set(text,row);}placements.set(item,row);
 }
 const shared=[...rows.values()].filter(row=>row.count>1);if(!shared.length||shared.length>32)return b;
 const table={version:1,assets:shared.map(row=>JSON.parse(row.text))};
 shared.forEach((row,index)=>{row.ref={honroLocalArtRef:1,index,id:table.assets[index].id,signature:localArtSignature(row.text)};});
 const compactItems=items=>items.map(item=>{const row=placements.get(item);return row?.ref?{...item,asset:{...row.ref}}:item;});
 const out={...b,honroLocalArtTable:table};
 for(const key of ['honroLandmarks','honroElements'])if(Array.isArray(b[key]))out[key]=compactItems(b[key]);
 if(Array.isArray(b.honroEnvironment?.placements))out.honroEnvironment={...b.honroEnvironment,placements:compactItems(b.honroEnvironment.placements)};
 return out;
}
function compactBattleArt(b){
 if(localCampaignArt(b))return compactLocalArt(b);
 if(!b||b.honroCustom||b.mode!=='campaign')return b;
 const act4=b.honroAct4Official===1&&b.honroStage>=31&&b.honroStage<=40;
 const act5=b.honroAct5===1&&b.honroMapOrigin==='campaign'&&b.honroStage>=41&&b.honroStage<=50;
 if(!act4&&!act5)return b;
 const library=new Map((G.HONRO_PROJECT?.library||[]).map(a=>[a.id,a])),texts=new Map();let changed=false;const out={...b};
 const compactItems=items=>items.map(item=>{
  const asset=item.asset,source=asset?.vector&&library.get(asset.id);
   if(!source){const old=asset?.vector&&legacy32Art(b,asset.id,ACT4_32_LEGACY[asset.id],library);if(!old||JSON.stringify(asset)!==old.text)return item;
    changed=true;return{...item,asset:{honroStaticAssetRef:1,id:asset.id,signature:old.signature}};}
  const key=asset.id;let row=texts.get(key);if(!row){const text=JSON.stringify(source);row={text,signature:providerSignature(key,text)};texts.set(asset.id,row);}
  const assetText=JSON.stringify(asset);if(assetText!==row.text){const legacy=legacy33Art(b,asset.id,ACT4_33_LEGACY[asset.id],library)||legacy34Art(b,asset.id,ACT4_34_LEGACY[asset.id],library);if(!legacy||assetText!==legacy.text)return item;row=legacy;}else rememberProviderSignature(key,row.text,row.signature);
  changed=true;return{...item,asset:{honroStaticAssetRef:1,id:asset.id,signature:row.signature}};
 });
 for(const key of ['honroLandmarks','honroElements'])if(Array.isArray(b[key]))out[key]=compactItems(b[key]);
 if(Array.isArray(b.honroEnvironment?.placements))out.honroEnvironment={...b.honroEnvironment,placements:compactItems(b.honroEnvironment.placements)};
 return changed?out:b;
}
// Autosave fast path. compactBattleArt verifies each embedded art asset by full JSON text every save,
// and the caller first deep-clones the whole battle including that art (Act 5: 3-9M chars). Here each
// live asset object is verified once (same rule, via compactBattleArt on a one-item battle) and its
// provider reference is reused while the object and the battle's sceneVersion are unchanged. The
// result is a shallow battle whose matching art is already a reference: exactly what persist would
// write. Anything unverifiable keeps its inline asset and takes the ordinary path.
const lightRefs=new WeakMap();
function lightRef(b,item){
 const asset=item?.asset;if(!asset||typeof asset!=='object'||!asset.vector)return null;
 const key=b.honroStage+':'+(b.sceneVersion||0)+':'+b.honroMapOrigin,hit=lightRefs.get(asset);if(hit&&hit.key===key)return hit.ref;
 const probe=compactBattleArt({...b,honroLandmarks:[{asset}],honroElements:undefined,honroEnvironment:undefined,honroLocalArtTable:undefined});
 const ref=probe!==undefined&&probe.honroLandmarks?.[0]?.asset?.honroStaticAssetRef===1?probe.honroLandmarks[0].asset:null;
 lightRefs.set(asset,{key,ref});return ref;
}
function lightBattle(b){
 if(!b||b.honroCustom||b.mode!=='campaign'||!(b.honroAct5===1&&b.honroMapOrigin==='campaign'&&b.honroStage>=41&&b.honroStage<=50))return null;
 let changed=false;const out={...b};
 const map=items=>items.map(item=>{const ref=lightRef(b,item);if(!ref)return item;changed=true;return{...item,asset:{...ref}};});
 for(const key of ['honroLandmarks','honroElements'])if(Array.isArray(b[key]))out[key]=map(b[key]);
 if(Array.isArray(b.honroEnvironment?.placements))out.honroEnvironment={...b.honroEnvironment,placements:map(b.honroEnvironment.placements)};
 return changed?out:null;
}
 // Stage46 token-only lexical re-encoding, same compiled Path2D geometry.
 // Only the last released official visual provider may migrate to this exact
 // candidate. Inlined art, invalid providers and placement/flag changes fail closed.
 // 2026-11-23: region re-trace of the six exterior BODY parts to Act 5 node density
 // (tools/act5/retrace-vector.py); silhouette clips, placement and collision unchanged.
 // Both earlier released providers resolve to this current provider.
 // 2026-11-24: the near source itself simplified (stage46-near-simplified.json); the 11-23 provider joins the list.
 const STAGE46_LOSSLESS_REF=Object.freeze({id:'act5:near:46',stage:46,previous:Object.freeze(['17756761:bc1a6549','16328502:43d17801','4204233:7f4d5ae9']),current:'4378197:67a29ab2'});
// 2026-11-23 Act 5 node-density pass: earlier released near-art providers of
 // these chapters resolve to the current provider of the same placement.
 const ACT5_DENSITY_REFS=Object.freeze({
  43:Object.freeze({id:'act5:near:43',stage:43,previous:Object.freeze(['2588136:21983dfc']),current:'2302716:85bc9092'}),
  44:Object.freeze({id:'act5:near:44',stage:44,previous:Object.freeze(['3323278:8ab035ae']),current:'1395161:280b8c2e'}),
  50:Object.freeze({id:'act5:near:50',stage:50,previous:Object.freeze(['1704267:dfc88629']),current:'1421755:db246daa'}),
 });
 function stage46LosslessRef(b,item,ref,source,current){
  const rule=b?.honroStage===46?STAGE46_LOSSLESS_REF:ACT5_DENSITY_REFS[b?.honroStage];if(!rule)return false;
  return b?.mode==='campaign'&&b.honroCustom===false&&b.honroCanonical===true&&
   b.honroAct5===1&&b.honroMapOrigin==='campaign'&&b.honroStage===rule.stage&&
   ref.id===rule.id&&rule.previous.includes(ref.signature)&&current===rule.current&&
   item?.id==='a5-near'&&item.assetId===rule.id&&item.kind==='canonical-element'&&
   item.x===0&&item.y===0&&(rule.stage===46?item.scale===4:Number.isFinite(item.scale)&&item.scale>0)&&item.rotation===0&&
   Array.isArray(item.collisionIds)&&item.collisionIds.length===0&&
   source.id===rule.id&&!!source.vector&&Array.isArray(source.collision)&&source.collision.length===0;
 }
// Exactly one byte-attested visual-only Act 5 Stage 2 provider transition.
// Do not reuse the Act 4 registry for Act 5 or accept other placements/signatures.
function mayRestoreStage42CompactedArt(b,item,ref,current){
 return b?.mode==='campaign'&&b.honroMapOrigin==='campaign'&&b.honroAct5===1&&
  b.honroCanonical===true&&b.honroCustom===false&&b.stage===42&&b.honroStage===42&&
  b.honroAuthoredId==='stage-42'&&b.honroRevision===20&&b.honroMapRevision===20&&b.honroCampaignMapRevision===1&&b.width===6500&&b.height===2861&&b.honroTerrainDomainVersion===1&&
  item.kind==='canonical-element'&&item.id==='a5-near'&&item.assetId==='act5:near:42'&&
  item.layer==='structural-back'&&item.depthLayer==='L1'&&item.visualRole==='scenery'&&
  item.x===0&&item.y===0&&item.scale===6500/2022&&item.rotation===0&&
  Array.isArray(item.collisionIds)&&item.collisionIds.length===0&&
  Object.keys(ref).length===3&&ref.id==='act5:near:42'&&['1864834:f80cec75','1858841:5ce4a412','1382117:dec691ec'].includes(ref.signature)&&
  // 2026-11-23 node simplification (tools/act5/simplify-vector.py) is the current provider.
  current==='1583179:6d65aa38';
}
 function restoreBattleArt(b){
 const local=resolveLocalArt(b);if(!local)return false;
 const library=new Map((G.HONRO_PROJECT?.library||[]).map(a=>[a.id,a])),signatures=new Map(),replacements=[...local.replacements];
 const s33=G.HonroStage33Restore?.(b,library);if(s33===false)return false;
 for(const items of [b?.honroLandmarks,b?.honroElements,b?.honroEnvironment?.placements])for(const item of items||[]){
  const ref=item.asset;if(!ref||ref.honroStaticAssetRef===undefined)continue;
  if(ref.honroStaticAssetRef!==1||typeof ref.id!=='string'||typeof ref.signature!=='string')return false;
  let source=library.get(ref.id);
  if(!source){const old=legacy32Art(b,ref.id,ref.signature,library);if(!old)return false;source=old.asset;}
  if(!signatures.has(ref.id))signatures.set(ref.id,assetSignature(JSON.stringify(source)));
  if(signatures.get(ref.id)!==ref.signature){
   const legacy=legacy33Art(b,ref.id,ref.signature,library)||legacy34Art(b,ref.id,ref.signature,library);
   const optimized=G.HONRO_PREVIOUS_TERRAIN_ART?.[ref.id];
   // Exact signatures for the original art and its prior optimized release
   // can resolve to the verified current provider for that same chapter.
   const knownSignature=optimized?.previous===ref.signature||[].concat(optimized?.previousOptimized??[]).includes(ref.signature);
   const sameTerrain=b?.mode==='campaign'&&!b.honroCustom&&b.honroMapOrigin!=='workshop'&&b.honroAct4Official===1&&
    optimized?.stage===b.honroStage&&knownSignature&&optimized.current===signatures.get(ref.id);
   if(legacy)source=legacy.asset;
    else if(!sameTerrain&&!s33?.refs.has(item)&&!stage46LosslessRef(b,item,ref,source,signatures.get(ref.id))&&!mayRestoreStage42CompactedArt(b,item,ref,signatures.get(ref.id)))return false;
  }
  replacements.push([item,source]);
 }
 // Resolve only after campaign lazy loading and revision checks, atomically.
 for(const[item,source]of replacements)item.asset=structuredClone(source);
 s33?.apply();
 if(local.table)delete b.honroLocalArtTable;
 return true;
}
function failure(reason){return Object.assign(new Error('Profile '+reason),{profileReason:reason});}
function migrate(text,{debug=false}={}){
 let x;try{x=JSON.parse(text);}catch{throw failure('parse');}
 if(!x||typeof x!=='object'||Array.isArray(x)||x.game!=='honro'||!x.heroes||typeof x.heroes!=='object'||Array.isArray(x.heroes)||!Array.isArray(x.recruited)||!x.recruited.includes('archer'))throw failure('format');
 if(x.schema===5&&!x.equipment)throw failure('format');
 if(![1,2,3,4,5].includes(x.schema))throw failure('version');
 try{
  // Expand before returning memory state. Exports stay in the original inline
  // format and require no lazy/current art provider for local snapshots.
  if(x.honroBattle?.enemyTurn!==undefined&&!C.validEnemyTurn(x.honroBattle))throw Error('Invalid enemy turn');
  if(x.honroBattle?.allyTurn!==undefined&&!C.validAllyTurn(x.honroBattle))throw Error('Invalid allied turn');
  if(!restoreLocalArt(x.honroBattle))throw Error('Invalid local art table');
  const p=fresh();Object.assign(p,x);p.schema=5;p.settings={...fresh().settings,...x.settings};
  for(const key of Object.keys(controlRanges))p.settings[key]=controlScale(key,p.settings[key]);
  C.migrateSkills(p);migrateGrowth(p,x.revision||12);G.HonroAct23V4?.migratePresentation(p);
  const stage=p.honroBattle?.honroStage;
  if(!G.HonroTopview?.cteCampaign||!Number.isInteger(stage)||stage<1||stage>10)G.HonroCampaignMapRevision.discard(p);
  G.HonroProgression.repairRecruits(p);G.HonroProgression.reconcileCampAllocations(p);if(x.equipment===undefined)delete p.equipment;G.HonroEquipment.migrate(p,{debug});return p;
 }catch{throw failure('migration');}
}
// Immutable local raw archives for Act4 map revision transitions. No index,
// deletion or overwrite. Exact bytes, not a hash alone, determine deduplication.
const ARCHIVE_PREFIX=KEY+'-act4-before-map-revision-3-';
function archiveMetadata(text){
 try{const p=JSON.parse(text),b=p?.honroBattle;
  if(!b||b.honroCustom||b.honroMapOrigin==='workshop'||b.mode!=='campaign'||b.honroStage<31||b.honroStage>40)return null;
  return {stage:b.honroStage,fromRevision:b.honroCampaignMapRevision??null,toRevision:G.HonroCampaignMapRevision.current(b.honroStage)};
 }catch{return null;}
}
function archiveRows(){
 const storage=G.localStorage;if(!Number.isInteger(storage.length)||typeof storage.key!=='function')throw failure('archive-storage');
 const rows=[];for(let i=0;i<storage.length;i++){const key=storage.key(i);if(typeof key!=='string'||!key.startsWith(ARCHIVE_PREFIX))continue;const text=storage.getItem(key);if(typeof text!=='string')throw failure('archive-storage');rows.push({key,text,metadata:archiveMetadata(text)});}
 return rows.sort((a,b)=>a.key.localeCompare(b.key));
}
function needsArchive(text){const m=archiveMetadata(text);if(!m)return false;try{return G.HonroCampaignMapRevision.current(m.stage)>=3&&G.HonroCampaignMapRevision.obsolete(JSON.parse(text).honroBattle);}catch{return false;}}
function preserveOriginal(text){
 if(typeof text!=='string'||!needsArchive(text))return;
 try{const duplicate=archiveRows().find(row=>row.text===text);if(duplicate){if(G.localStorage.getItem(duplicate.key)!==text)throw failure('archive-verify');return;}
  const stem=ARCHIVE_PREFIX+assetSignature(text).replace(':','-');let key=stem,suffix=0;
  while(G.localStorage.getItem(key)!==null)key=stem+'-'+(++suffix);
  G.localStorage.setItem(key,text);
  if(G.localStorage.getItem(key)!==text)throw failure('archive-verify');
 }catch(e){throw failure(e.profileReason||'archive-storage');}
}
function create({debug=false,seed=fresh}={}){
 const key=debug?KEY+'-debug-v1':KEY;
 let raw=null,locked=false,reason=null,kind=G.HONRO_EMBEDDED?'embedded':'absent',retryCandidate=null,lastWriteError=null;
 const fail=code=>{locked=true;reason=code;kind='failed';};
 function read(){
  let text;try{text=G.localStorage.getItem(key);}catch{throw failure('read');}
  // Capture the first readable bytes before parsing, including an invalid empty string.
  if(raw===null&&text!==null)raw=text;
  if(text===null)return null;const profile=migrate(text,{debug});if(!debug)preserveOriginal(text);return profile;
 }
 let initial;
 if(!G.HONRO_EMBEDDED){try{initial=read();if(initial)kind='ready';}catch(e){fail(e.profileReason);}}
 initial??=seed();
 function write(profile){
  let text,step='read';try{const previous=G.localStorage.getItem(key);step='archive';if(!debug)preserveOriginal(previous);if(!!profile.equipment?.debug!==debug)throw failure('format');step='serialize';text=JSON.stringify({...profile,honroBattle:compactBattleArt(profile.honroBattle)});step='write';G.localStorage.setItem(key,text);}catch(e){
   const code=e.profileReason?.startsWith('archive-')?e.profileReason:step==='serialize'?'serialization':e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'?'quota':e.name==='SecurityError'||e.name==='NotAllowedError'?'permission':'storage';
   lastWriteError={code,step,name:typeof e.name==='string'?e.name:'Error',chars:typeof text==='string'?text.length:null};
   if(e.profileReason?.startsWith('archive-')){fail(e.profileReason);throw e;}throw failure('write');
  }
  raw=text;locked=false;reason=null;kind='ready';retryCandidate=null;lastWriteError=null;return profile;
 }
 function replace(make){
  if(G.HONRO_EMBEDDED)return{ok:false,reason:'embedded'};
  try{const candidate=make();candidate.party=[...candidate.recruited];const profile=write(candidate);return{ok:true,profile};}catch(e){return{ok:false,reason:e.profileReason||'migration'};}
 }
 return{
  initial,
  get locked(){return locked;},
  get state(){return{kind,reason,hasOriginal:typeof raw==='string',lastWriteError:lastWriteError?{...lastWriteError}:null};},
  saveFailureMessage(){const code=lastWriteError?.code;return code==='quota'?'브라우저의 혼로 저장 공간이 부족해 기록하지 못했습니다. 디스크 여유 공간과는 별개입니다. 설정에서 현재 기록을 내보낸 뒤 다시 저장해 주세요.':code==='permission'?'브라우저가 기록 저장을 허용하지 않았습니다. 사이트 저장 권한을 확인하고 설정에서 현재 기록을 내보내 주세요.':code==='serialization'?'현재 기록을 저장 형식으로 변환하지 못했습니다. 기존 저장은 보존되어 있습니다.': '기록을 저장하지 못했습니다. 기존 저장은 보존되어 있습니다. 설정에서 현재 기록을 내보낸 뒤 다시 시도해 주세요.';},
  save(profile){if(G.HONRO_EMBEDDED||locked)return false;try{write(profile);return true;}catch{return false;}},
  importText(text){return replace(()=>{const p=migrate(text,{debug});if(!debug)preserveOriginal(text);return p;});},
  newJourney(){return replace(seed);},
  archives(){try{return{ok:true,items:archiveRows().map(({key,metadata})=>({key,metadata}))};}catch{return{ok:false,reason:'archive-storage'};}},
  archive(key){try{if(typeof key!=='string'||!key.startsWith(ARCHIVE_PREFIX))return{ok:false};const text=G.localStorage.getItem(key);return typeof text==='string'?{ok:true,text,metadata:archiveMetadata(text)}:{ok:false};}catch{return{ok:false,reason:'archive-storage'};}},
  original(){return typeof raw==='string'?{ok:true,text:raw}:{ok:false};},
  retry(){
   retryCandidate=null;
   try{const profile=read();if(!profile)return{ok:false,reason:'absent'};retryCandidate=profile;return{ok:true};}
   catch(e){reason=e.profileReason;return{ok:false,reason};}
  },
  confirmRetry(){return retryCandidate?replace(()=>retryCandidate):{ok:false,reason:'read'};},
  cancelRetry(){retryCandidate=null;}
 };
}
G.HonroProfileStore={create,fresh,migrate,controlRanges,controlScale,compactBattleArt,lightBattle,restoreBattleArt,needsLegacy32Art,verifyLegacy32Assets,needsLegacy33Art,verifyLegacy33Assets,needsLegacy34Art,verifyLegacy34Assets};
})(globalThis);
