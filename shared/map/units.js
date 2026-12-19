(function(G){'use strict';
const C=G.HONRO_CORE,H=G.HONRO_CONTENT,clone=x=>JSON.parse(JSON.stringify(x));
const teams={player:0,enemy:1,ally:2,npc:2};
// MONSTER-CORE M3.1: everything kind + level decides. A fighter's stageOverrides may carry placement,
// encounter and AI metadata only; balance changes go to the kind's base, the growth curve or the level.
const MONSTER_STATS=new Set(['hp','maxHp','attack','armor','level','ranks','monsterKind','honroXpWeight','existenceDefense','existenceShift',
 'loadout','focus','maxFocus','regen','xpBudget','xpGranted','honroMonsterSpecies']);
const partyKinds={archer:'seolo',mage:'damheo',knight:'hwigyeom',occultist:'sodan'};
const partyClasses=Object.fromEntries(Object.entries(partyKinds).map(([cls,model])=>[model,cls]));
function catalog(){return[
 ...Object.keys(H.hero).map(kind=>({kind,name:H.hero[kind].name,team:'player'})),
 ...Object.entries(G.HonroWorld.archetypes).filter(([kind])=>C.MONSTER_KINDS[kind]).map(([kind,d])=>({kind,name:d.name,team:'enemy'})),
 ...['porter','guard','archer','healer','ritualist','daoist','medium','scout'].map(role=>({kind:'ally:'+role,name:'동맹 · '+role,team:'ally'})),
 ...['bier','civilian','gate'].map(kind=>({kind:'object:'+kind,name:kind,team:'npc'})),
 {kind:'boss:bier',name:'빈 상여',team:'enemy'},{kind:'boss:sodan',name:'소단',team:'enemy'}];}
function has(kind){return catalog().some(x=>x.kind===kind);}
function kindOf(u){
 const party=G.HonroTopview?.partyIdentity?.(u)??u.partyKind;
 if(party&&partyClasses[party])return partyClasses[party];
 if(u.id==='boss')return u.honroFinalBoss?'boss:sodan':'boss:bier';
 if(u.honroAlly||u.allyRole)return'ally:'+(u.allyRole||'guard');
 if(u.side===2)return'object:'+(u.honroType||'civilian');
 return G.HonroWorld.archetypes[u.honroVariant]?u.honroVariant:
  G.HonroWorld.archetypes[u.honroType]?u.honroType:'human';
}
function create(record,b,profile,st){
 if(!has(record.kind))throw Error('Unknown unit definition '+record.kind);
 const side=teams[record.team]??record.side??1;
 let u;
 if(record.runtimeTemplate){
  const {runtimeTemplate,kind,team,stageOverrides,...data}=record;u=clone(data);
 }else if(H.hero[record.kind]){
  u=C.makeUnit(record.kind,side,record.x,record.y,{id:record.id,name:H.hero[record.kind].name,h:92,r:22,loadout:[...profile.loadouts[record.kind]],tune:profile.tuning[record.kind]??.5});
 }else if(G.HonroWorld.archetypes[record.kind])u=G.HonroWorld.createEnemy(b,{kind:record.kind,level:record.level,x:record.x,y:record.y,index:record.spawnIndex??0,absolute:true,elite:!!(record.elite||record.stageOverrides?.elite)});
 else if(record.kind.startsWith('ally:'))u=G.HonroWorld.ally(b,record.id,record.kind.slice(5),record.monsterKind??'ally-'+record.kind.slice(5),record.level,record.x,record.y);
 else if(record.kind.startsWith('boss:')){
  const source=(G.HONRO_PROJECT?.unitTemplates||G.HONRO_PROJECT?.stages.flatMap(s=>s.units||[]))?.find(u=>u.kind===record.kind);if(!source)throw Error('Missing boss definition');u=clone(source);delete u.runtimeTemplate;
 }else u=C.makeUnit('knight',side,record.x,record.y,{id:record.id,name:record.kind.slice(7),honroType:record.kind.slice(7),fixed:true,loadout:[],hp:1450,maxHp:1450,r:50,h:110,honroCivilian:true});
 Object.assign(u,{id:record.id,x:record.x,y:record.y,side,spawnX:record.x,spawnY:record.y});
 if(!record.runtimeTemplate||side!==record.side){
  u.honroAlly=record.team==='ally';u.honroCivilian=record.team==='npc';
  if(u.honroAlly){u.allyRole??='guard';u.allyState??='follow';u.awake=true;}
 }
 if(H.hero[record.kind])u.partyKind??=partyKinds[record.kind];
 if(side===0&&u.partyKind&&H.hero[record.kind]){
  u.loadout=[...profile.loadouts[u.cls]];u.tune=profile.tuning[u.cls]??.5;C.applyHero(u,b.heroes[u.cls],true);u.h=92;u.acted=false;u.cooldowns={};
 }
 const initialFacing=u.facing;
 if(record.angle!==undefined)u.angle=record.angle;
 if(record.facing!==undefined)u.facing=record.facing;
 if(record.label)u.name=record.label;
 if(record.encounterGroup!==undefined)u.honroCluster=record.encounterGroup;
 if(record.behavior){u.honroBehavior=record.behavior;if(record.behavior==='aggressive'){u.awake=true;u.aggroUntil=999;}if(record.behavior==='stationary')u.fixed=true;}
 if(record.boss!==undefined)u.boss=record.boss;
 if(record.miniboss!==undefined)u.honroMidboss=record.miniboss;
 const fighter=side!==0&&(record.team==='enemy'||record.kind.startsWith('ally:'));
 // MONSTER-CORE: a fighter's level, stats and skill ranks come from kind + level only.
 if(fighter){
  const stat=['levelOverride','rank'].find(k=>record[k]!==undefined)||Object.keys(record.stageOverrides||{}).find(k=>MONSTER_STATS.has(k));
  if(stat)throw Error('MONSTER-CORE: '+record.id+' authors '+stat+'; edit its level or kind instead');
 }
 if(record.levelOverride!==undefined){u.level=record.levelOverride;const h=clone(b.heroes[u.cls]);h.xp=C.xpAtLevel(u.level);C.applyHero(u,h,true);}
 if(record.rank!==undefined)for(const id of u.loadout)u.ranks[id]=record.rank;
 Object.assign(u,clone(record.stageOverrides||{}));
 if(record.stageOverrides?.maxMove!==undefined)C.setMovementBudget(u,u.maxMove,u.moveLeft);
 else C.migrateMovementBudget(u);
 // Authored facing-only spawns inherit the same muzzle elevation on either
 // side. Explicit angles/templates stay authoritative; saved battles never
 // pass through this fresh-unit factory during Continue.
 const explicitAngle=record.angle!==undefined||record.stageOverrides?.angle!==undefined;
 if(!explicitAngle&&u.facing!==initialFacing&&Number.isFinite(u.angle))u.angle=180-u.angle;
 if(explicitAngle&&record.facing===undefined&&record.stageOverrides?.facing===undefined&&Number.isFinite(u.angle))u.facing=Math.cos(u.angle*Math.PI/180)>=0?1:-1;
 // Templates and bosses carry no stats of their own; createEnemy/ally already resolved the rest.
 if(record.runtimeTemplate||record.kind.startsWith('boss:')){
  if(!record.monsterKind){if(fighter)throw Error('MONSTER-CORE: '+record.id+' needs monsterKind and level');}
  else{const skills=C.monsterKind(record.monsterKind).skills;if(skills)u.loadout=[...skills];C.applyMonsterStats(u,record.monsterKind,record.level);u.xpGranted=0;}
 }
 return u;
}
// New editor monsters/allies are written with an explicit level that the author can change.
function record(kind,id,x,y,team){const d=catalog().find(d=>d.kind===kind);if(!d)throw Error('Unknown unit '+kind);const fighter=C.MONSTER_KINDS[kind]||kind.startsWith('ally:');return{id,kind,team:team||d.team,x,y,facing:1,...(fighter?{level:1}:null)};}
G.HonroUnits={catalog,has,kindOf,create,record,teams};
})(globalThis);
