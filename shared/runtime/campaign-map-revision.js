(function(G){'use strict';
const clone=x=>structuredClone(x),REVISIONS=Object.freeze({1:7,2:8,3:5,4:4,5:6,6:4,7:4,8:2,9:2,10:3,11:1,12:1,14:1,...Object.fromEntries(Array.from({length:10},(_,i)=>[21+i,1])),29:2});
// Increment only the chapters whose authored geography/encounters are replaced.
// Workshop projects and their protected campaign owner are outside this contract.
// Map geometry/encounters evolve independently of the story/equipment proof revision.
const ACT4_MAP_REVISION=5;
const ACT4_ENCOUNTER_REVISIONS=Object.freeze({40:6});
// Stage30 geometry rework (2026-11-23): natural rock faces replace the rectangular masses,
// so in-progress Stage30 battles restart on the new terrain (growth/clears are kept).
const GEOMETRY_REWORK=Object.freeze({30:1000,46:1000});
const current=id=>(GEOMETRY_REWORK[id]||0)+baseRevision(id);
const baseRevision=id=>id>=41&&id<=50&&G.HONRO_ACT5_RELEASE===true?1:id>=31&&id<=40&&G.HonroAct4Content?.enabled?(ACT4_ENCOUNTER_REVISIONS[id]??ACT4_MAP_REVISION):G.HonroAct23V4?.mapRevision(id)??REVISIONS[id]??0;
const campaign=b=>!!b&&!b.honroCustom&&b.honroMapOrigin!=='workshop'&&b.mode==='campaign';
function stamp(b){if(campaign(b))b.honroCampaignMapRevision=current(b.honroStage);}
function preserveAct1SiteBattle(b){
 const before={3:4,7:3}[b.honroStage];
 return b.honroCanonical&&b.honroRevision===20&&b.honroCampaignMapRevision===before&&[3,7].includes(b.honroStage)&&!b.honroAct1SiteRevision;
}
function obsolete(b){return campaign(b)&&!preserveAct1SiteBattle(b)&&!G.HonroStage11Compact?.preserveBattle(b)&&!G.HonroAct2Compact?.preserveBattle(b)&&(b.honroRevision!==20||(current(b.honroStage)>0&&b.honroCampaignMapRevision!==current(b.honroStage)));}
function preserveGrowth(p,b){
 for(const cls of G.HONRO_CORE.CLASS_IDS){const h=p.heroes?.[cls],saved=b.heroes?.[cls];if(!h||!saved)continue;
  G.HONRO_CORE.grantXP(h,Math.max(0,(saved.xp||0)-(h.xp||0)));
  for(const key of ['kills'])if(Number.isFinite(saved[key]))h[key]=Math.max(h[key]||0,saved[key]);
 }
 const stored=b.honroGrowth?.ledger;if(!stored)return;
 p.honroGrowth??={version:stored.version,stages:{}};p.honroGrowth.stages??={};
 p.honroGrowth.version=Math.max(p.honroGrowth.version||0,stored.version||0);
 for(const[id,row]of Object.entries(stored.stages||{})){
  const old=p.honroGrowth.stages[id],newer=!old||(row.contribution?.sequence||0)>=(old.contribution?.sequence||0);
  const merged={...clone(row),...clone(old||{}),combat:{}};
  for(const cls of new Set([...Object.keys(row.combat||{}),...Object.keys(old?.combat||{})]))merged.combat[cls]=Math.max(row.combat?.[cls]||0,old?.combat?.[cls]||0);
  if(newer&&row.contribution)merged.contribution=clone(row.contribution);
  merged.cleared=!!(row.cleared||old?.cleared||p.cleared?.[id]);
  if(+id===b.honroStage&&b.honroGrowth.limit)merged.limit=clone(b.honroGrowth.limit);
  p.honroGrowth.stages[id]=merged;
 }
}
function discard(p,{incompatibleSurface=false}={}){
 const b=p.honroBattle;if(!obsolete(b)&&!(incompatibleSurface&&campaign(b)))return false;
 const id=b.honroStage||p.lastStage||1;
 preserveGrowth(p,b);
 G.HonroSplitCampaign?.restartForMap(p,id,b.honroSplit);
 p.honroBattle=null;p.honroMapRestart=id;p.lastStage=id;p.upgradeNotice=true;
 return true;
}
G.HonroCampaignMapRevision={current,stamp,obsolete,discard};
})(globalThis);
