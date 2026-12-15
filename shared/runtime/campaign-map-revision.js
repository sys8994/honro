(function(G){'use strict';
const REVISIONS=Object.freeze({1:7,2:8,3:5,4:4,5:6,6:4,7:4,8:2,9:2,10:3,11:1,12:1,14:1,...Object.fromEntries(Array.from({length:10},(_,i)=>[21+i,1])),29:2});
// Increment only the chapters whose authored geography/encounters are replaced.
// Workshop projects and their protected campaign owner are outside this contract.
// Map geometry/encounters evolve independently of the story/equipment proof revision.
const ACT4_MAP_REVISION=5;
const ACT4_ENCOUNTER_REVISIONS=Object.freeze({40:6});
const GEOMETRY_REWORK=Object.freeze({30:1000,46:1000});
const current=id=>(GEOMETRY_REWORK[id]||0)+baseRevision(id);
const baseRevision=id=>id>=41&&id<=50&&G.HONRO_ACT5_RELEASE===true?1:id>=31&&id<=40&&G.HonroAct4Content?.enabled?(ACT4_ENCOUNTER_REVISIONS[id]??ACT4_MAP_REVISION):G.HonroAct23V4?.mapRevision(id)??REVISIONS[id]??0;
const campaign=b=>!!b&&!b.honroCustom&&b.honroMapOrigin!=='workshop'&&b.mode==='campaign';
function stamp(b){if(campaign(b))b.honroCampaignMapRevision=current(b.honroStage);}
function currentBattle(b){
 return campaign(b)&&b.honroRevision===20&&b.honroCampaignMapRevision===current(b.honroStage);
}
G.HonroCampaignMapRevision={current,stamp,currentBattle};
})(globalThis);
