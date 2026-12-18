(function(G){'use strict';
// Only the authored default project is revised. Never pass a live/saved battle.
// Locations, levels, wave counts and named bosses stay authored; stats follow the new kind's canon.
const replacements={
 3:{'foe-5':'human'},
 5:{'foe-3':'human','foe-7':'stag'},
 7:{'foe-7':'bat','foe-10':'human'},
 9:{'foe-0':'human','foe-8':'human'}
};
function author(project){
 for(const st of project.stages||[]){const changes=replacements[st.metadata?.stageId];if(!changes)continue;
  for(const u of st.units||[]){const kind=changes[u.id];if(!kind||u.kind===kind||u.side!==1||u.boss||u.honroMidboss||u.honroFinalBoss)continue;
   // Do not reinterpret user-authored replacement units in an imported project.
   if(!['ghost','shade','lantern'].includes(u.kind))continue;
   const def=G.HonroWorld.archetypes[kind];
   Object.assign(u,{kind,monsterKind:kind,name:def.name,role:def.role,cls:def.cls,honroType:def.look,honroVariant:def.variant||kind,h:def.h,r:def.r,fixed:!!def.flying,intent:def.intent,loadout:[...def.skills]});
   G.HONRO_CORE.migrateEnemySkills(u);
   // Removed templates must not carry a spirit-only override into a real body.
   delete u.existenceDefense;delete u.existenceShift;
  }
 }
 return project;
}
G.HonroAct1Roster={author,replacements};
})(globalThis);
