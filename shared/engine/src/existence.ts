import type {Battle,ExistenceVector,Projectile,Skill,Unit} from './types';

/** Attack values are proportions (normally sum to 1), not extra attack power. */
const mix=(form:number,qi:number,soul:number):ExistenceVector=>({form,qi,soul});
export const NEUTRAL_EXISTENCE=mix(1,1,1);

// Authored by branch and physical effect. These are shares, never extra damage.
const attackRows:[string,ExistenceVector][]=[
 // Seolo: material arrows; qi follows recovery, steering and tracking work.
 ['A01',mix(.96,.04,0)],
 ['A14 A04',mix(.98,.02,0)],['A02',mix(.94,.06,0)],['A06',mix(.70,.30,0)],['A99',mix(.90,.10,0)],
 ['A11',mix(1,0,0)],['A09',mix(.78,.22,0)],['A13',mix(.64,.36,0)],['A12',mix(.74,.26,0)],['A15',mix(.70,.30,0)],
 ['A05',mix(.90,.10,0)],['A07',mix(.88,.12,0)],['A03',mix(.72,.28,0)],['A08',mix(.92,.08,0)],
 // Damheo: qi throughout; ceramic/ice/stakes carry the material share.
 ['M01',mix(.08,.92,0)],
 ['M06',mix(.28,.72,0)],['M02',mix(.34,.66,0)],['M04',mix(.18,.82,0)],['M13',mix(.20,.80,0)],['M05',mix(.02,.98,0)],
 ['M03',mix(.14,.86,0)],['M11',mix(.06,.94,0)],['M12',mix(.10,.90,0)],['M14',mix(.04,.96,0)],['M15',mix(0,1,0)],
 ['M07',mix(.38,.62,0)],['M08',mix(.20,.80,0)],['M99',mix(.12,.88,0)],
 // Hwigyeom: steel and body first; projected blades genuinely carry more qi.
 ['S00',mix(.96,.04,0)],
 ['S03',mix(.94,.06,0)],['S05',mix(.90,.10,0)],['S07',mix(.98,.02,0)],['S08',mix(.82,.18,0)],['S02',mix(.76,.24,0)],
 ['S01',mix(.86,.14,0)],['S06',mix(.68,.32,0)],['S04',mix(.90,.10,0)],['S15',mix(.80,.20,0)],['S13',mix(.72,.28,0)],
 ['S09',mix(.40,.60,0)],['S10',mix(.58,.42,0)],['S11',mix(.32,.68,0)],['S12',mix(.24,.76,0)],
 // Sodan: soul remains largest; manifests and charms have tangible carriers.
 ['O01',mix(0,.16,.84)],['O02',mix(0,.04,.96)],['O03',mix(0,.30,.70)],['O04',mix(.24,.06,.70)],['O05',mix(0,.10,.90)],['O16',mix(0,.02,.98)],
 ['O06',mix(.04,.40,.56)],['O07',mix(.04,.22,.74)],['O08',mix(.12,.34,.54)],['O10',mix(.10,.28,.62)],
 // The summoning spell does no damage; these are the actual summoned attacks.
 ['O11',mix(.35,.10,.55)],['O12',mix(0,.14,.86)],['O14',mix(0,.12,.88)],
 ['HBR01 HBR02 HWD01 HMO02',mix(.82,.18,0)],
 ['HBM01 HBM02 HBM03',mix(.96,.04,0)],
 ['HWD02 HBT01 HBT02',mix(.25,.75,0)],
 ['HCW01 HCW02',mix(.85,.15,0)],
 ['HGS01 HGS02 HLN01 HLN02 HSH01 HSH02 HMO01',mix(.04,.20,.76)],
 ['H2CART H2HOIST',mix(.85,.15,0)],
 ['H2PICK',mix(.95,.05,0)],
 ['H2WATER',mix(.12,.88,0)],
 ['H2STONE H2RESONANCE H2ECHO H2KEEPER',mix(0,.20,.80)]
];
export const ATTACK_EXISTENCE:Record<string,ExistenceVector>={};
for(const [ids,value] of attackRows)for(const id of ids.split(' '))ATTACK_EXISTENCE[id]={...value};

// Historical NPC and in-flight save skills keep their old modes and use these explicit families.
const legacyRows:[string,ExistenceVector][]=[
 ['LA01 LA02 LA03 LA04 LA05 LA06 LA07 LA08 LA09 LA10 LA11 LA12 LA13 LA14 LA15 LA99',mix(.94,.06,0)],
 ['LM01 LM02 LM03 LM04 LM05 LM06 LM07 LM08 LM09 LM10 LM11 LM12 LM13 LM14 LM15 LM99',mix(.12,.88,0)],
 ['LS01 LS02 LS03 LS04 LS05 LS06 LS07 LS08 LS11 LS13 LS15 LS99 S99',mix(.84,.16,0)],
 ['LS09 LS10 LS12 LS14',mix(.58,.42,0)],
 ['LO08 LO09 LO10 LO13 LO14 LO15 LO99 O99',mix(0,.22,.78)]
];
for(const [ids,value] of legacyRows)for(const id of ids.split(' '))ATTACK_EXISTENCE[id]={...value};

export function attackForSkill(skill:Pick<Skill,'id'|'cls'>):ExistenceVector{
 return ATTACK_EXISTENCE[skill.id]||({archer:mix(.95,.05,0),mage:mix(.12,.88,0),knight:mix(.85,.15,0),occultist:mix(0,.2,.8)} as const)[skill.cls];
}

const playerSoulSkills=new Set(['O01','O02','O03','O04','O05','O16']);
const playerSoulAttack=Object.freeze(mix(.10,.15,.75));
export function playerAttackForSkill(skill:Pick<Skill,'id'|'cls'|'existenceAttack'>){
 return playerSoulSkills.has(skill.id)?playerSoulAttack:skill.existenceAttack??attackForSkill(skill);
}

/** Neutral 1 preserves old damage. Values below/above 1 reduce/amplify that part of a hit. */
export const MONSTER_EXISTENCE:Record<string,ExistenceVector>={
 human:mix(1,.72,.52),possessed:mix(1,.72,.52),bow:mix(1.02,.75,.55),possessedArcher:mix(1.02,.75,.55),
 crossbow:mix(1,.75,.54),slinger:mix(1,.75,.54),guard:mix(.92,.80,.50),possessedGuard:mix(.92,.80,.50),
 leaper:mix(1,.78,.52),hound:mix(1,.72,.48),boar:mix(.96,.72,.46),stag:mix(1,.78,.52),
 bat:mix(1.15,.76,.60),crow:mix(1.15,.78,.60),gateMaster:mix(.95,.92,.55),archerMaster:mix(1.02,.82,.55),
 fire:mix(.80,1,.60),frost:mix(.80,1,.60),ice:mix(.80,1,.60),storm:mix(.76,1.05,.62),bomber:mix(.76,1.05,.62),
 healer:mix(.83,1,.64),ward:mix(.83,1,.64),archiveFiend:mix(.78,1.02,.72),kilnFiend:mix(.86,1.08,.60),
 medium:mix(.72,1.02,.75),warden:mix(.88,.95,.55),mourner:mix(.78,.82,.90),golem:mix(.83,.94,.48),ballista:mix(.92,.80,.38),
 ghost:mix(.25,.40,1.30),shade:mix(.28,.48,1.20),lantern:mix(.22,.55,1.25),
 minecart:mix(.98,.72,.45),picks:mix(1,.78,.58),waterwheel:mix(.94,.83,.48),stoneLantern:mix(.65,.95,.82),
 hoist:mix(.98,.78,.44),keeper:mix(.77,1.04,.75),resonance:mix(.08,.40,1.20),echo:mix(.08,.36,1.20),
 bellCluster:mix(.14,.55,1.16),monkVessel:mix(.24,.58,1.10),'possessed-picks':mix(1,.80,.85),
 geuseundae:mix(.88,.75,.80),dokkaebibul:mix(.22,.86,1.14),eoduksini:mix(.24,.50,1.18),
 sonmalmyeong:mix(.30,.64,1.15),gaekgwi:mix(.25,.45,1.18),dueoksini:mix(.87,.91,.55),
 yagwanggwi:mix(.88,.78,.82),mulgwishin:mix(.70,1.02,.86),geuseunsae:mix(.86,.75,.80),muyeo:mix(.75,1.05,.75),
 vanguard:mix(.91,.78,.52),marksman:mix(1.02,.78,.55),device:mix(.92,.86,.46),pursuer:mix(.93,.90,.60),
 dummy:NEUTRAL_EXISTENCE,boss:mix(.94,.88,.65),
 'boss:1':mix(.80,.95,.90),'boss:2':mix(1,.82,.62),'boss:3':mix(.72,1.10,.75),
 'boss:4':mix(.80,1.05,.92),'boss:5':mix(1,.86,.65),'boss:6':mix(.92,1.02,.78),
 bier:mix(1,.80,.35),gate:mix(1,.82,.30),civilian:mix(1,1,.88),
 'summon-stalker':mix(.65,1.03,1.18),'summon-charger':mix(.75,1.02,1.14),'summon-host':mix(.70,1.04,1.17),
 'summon-lantern':mix(.25,1.07,1.27),'summon-warden':mix(.60,1.04,1.16),'summon-eater':mix(1,1,1),
 'summon-echo':mix(.22,1.08,1.26),'summon-earthbound':mix(.64,1.03,1.18)
};

const act1SpiritDefense:Record<string,ExistenceVector>={ghost:mix(.60,.65,1.20),shade:mix(.68,.80,1.15),lantern:mix(.65,.68,1.22)};
const previousAct1Defense:Record<string,ExistenceVector>={ghost:mix(.65,1.05,1.32),shade:mix(.72,1.05,1.28),lantern:mix(.70,1.10,1.34)};
const sameDefense=(a:ExistenceVector,b?:ExistenceVector)=>!!b&&a.form===b.form&&a.qi===b.qi&&a.soul===b.soul;

export function configureExistenceDefense(b:Battle,u:Unit){
 const saved=u as Unit & {honroAct1DefenseRevision?:number;honroAct2?:boolean;honroAct3Fiend?:boolean;honroExistenceDefenseVersion?:number};
 const kind=u.honroVariant||u.honroType||'';
 const defense=u.existenceDefense;
 if((u.side===1||u.enthrall)&&!u.summoned&&!u.honroObjectiveTarget)u.existenceHostile=true;
 if(saved.honroExistenceDefenseVersion!==13&&(saved.honroAct1DefenseRevision===1||saved.honroAct2||saved.honroAct3Fiend)){
   if(defense&&(
     saved.honroAct1DefenseRevision===1&&Object.values(previousAct1Defense).some(old=>sameDefense(defense,old))||
     saved.honroAct2&&(sameDefense(defense,mix(.06,.40,1.32))||sameDefense(defense,mix(1,.95,.82))||
       u.honroPossessed&&sameDefense(defense,mix(1,1,1.1)))||
     saved.honroAct3Fiend&&sameDefense(defense,MONSTER_EXISTENCE.civilian)
   ))delete u.existenceDefense;
   delete saved.honroAct1DefenseRevision;
   saved.honroExistenceDefenseVersion=13;
 }
 const battle=b as Battle & {honroStage?:number;honroCustom?:boolean;honroMapOrigin?:string};
 const early=b.mode==='campaign'&&!battle.honroCustom&&battle.honroMapOrigin!=='workshop'&&
   battle.honroStage!==undefined&&battle.honroStage>=1&&battle.honroStage<=10;
 if(early&&u.existenceHostile&&!u.boss&&!u.honroMidboss&&!(u as any).honroFinalBoss&&act1SpiritDefense[kind])u.existenceCampaignSpirit=true;
 else delete u.existenceCampaignSpirit;
}

export function defenseForUnit(u:Unit):ExistenceVector{
 if(u.existenceDefense)return u.existenceDefense;
 if(u.honroPossessed&&u.honroVariant==='picks')return MONSTER_EXISTENCE['possessed-picks'];
 const bird=u.honroVariant||u.honroType;
 if((u.boss||u.honroMidboss)&&['bat','crow'].includes(bird||''))return bird==='bat'?mix(.90,.86,.72):mix(.92,.84,.72);
 if(u.summonKind)return MONSTER_EXISTENCE['summon-'+u.summonKind]||NEUTRAL_EXISTENCE;
 if(u.honroType==='dummy'||u.role==='dummy')return NEUTRAL_EXISTENCE;
 if(u.side===2&&(bird==='gate'||bird==='bier'))return MONSTER_EXISTENCE[bird];
 if(u.side!==1&&!u.enthrall&&!u.existenceHostile)return MONSTER_EXISTENCE.civilian;
 if(u.id==='midboss-stage3'||u.id==='midboss-stage6')return MONSTER_EXISTENCE.warden;
 if(u.existenceCampaignSpirit&&act1SpiritDefense[bird||''])return act1SpiritDefense[bird||''];
 const species=MONSTER_EXISTENCE[u.honroMonsterSpecies||''];
 if(species)return species;
 if(u.role==='boss'&&u.boss)return MONSTER_EXISTENCE['boss:'+u.boss]||MONSTER_EXISTENCE.boss;
 if(u.role==='medium'||u.role==='golem')return MONSTER_EXISTENCE[u.role];
 return MONSTER_EXISTENCE[u.honroVariant||'']||MONSTER_EXISTENCE[u.honroType||'']||MONSTER_EXISTENCE[u.role]||MONSTER_EXISTENCE[u.boss?'boss':'human'];
}

function finiteNonnegative(value:number,defaultValue=0){return Number.isFinite(value)?Math.max(0,value):defaultValue;}
export function normalizedAttack(attack:ExistenceVector):ExistenceVector{
 const form=finiteNonnegative(attack.form),qi=finiteNonnegative(attack.qi),soul=finiteNonnegative(attack.soul),sum=form+qi+soul;
 return sum>0?mix(form/sum,qi/sum,soul/sum):mix(1,0,0);
}
/** Current response to each damage type; 1 means ordinary damage. */
export function effectiveDefenseForUnit(target:Unit):ExistenceVector{
 const base=defenseForUnit(target),delta=target.existenceShift;
 return mix(
  finiteNonnegative(base.form+(delta?.form||0)+(target.manifested?target.formDamageTakenBonus||0:0),1),
  finiteNonnegative(base.qi+(delta?.qi||0),1),
  finiteNonnegative(base.soul+(delta?.soul||0)-(target.soulDefenseBonus||0),1)
 );
}
export function existenceMultiplier(attack:ExistenceVector,target:Unit,attacker?:Unit):number{
 return existenceDamageMultiplier(existenceContact(attack,target),attacker);
}
export function existenceContact(attack:ExistenceVector,target:Unit){
 const a=normalizedAttack(attack),d=effectiveDefenseForUnit(target);
 return {attack:a,defense:d,coupling:a.form*d.form+a.qi*d.qi+a.soul*d.soul};
}
export type ExistenceContact=ReturnType<typeof existenceContact>;
export function existenceDamageMultiplier(hit:ExistenceContact,attacker?:Unit){
 return Math.max(.1,Math.min(1.5,hit.coupling*(1+hit.attack.soul*(attacker?.soulAffinityBonus||0))));
}
export function attackForHit(p:Projectile|undefined,rawSource:Unit|undefined,source:Unit|undefined,skills:Record<string,Skill>):ExistenceVector|undefined{
 if(p)return p.existenceAttack||skills[p.skill]?.existenceAttack||attackForSkill(skills[p.skill]||{id:p.skill,cls:source?.cls||'knight'});
 if(rawSource?.summonKind)return ({stalker:ATTACK_EXISTENCE.O11,charger:mix(.48,.10,.42),host:mix(.35,.15,.50),lantern:ATTACK_EXISTENCE.O12,warden:mix(.25,.25,.50),eater:ATTACK_EXISTENCE.O14,echo:mix(0,.14,.86),earthbound:mix(.32,.18,.50)} as const)[rawSource.summonKind];
 if(!source)return undefined; // Falls, terrain and scripted environmental damage remain unchanged.
 return attackForSkill({id:'',cls:source.cls});
}

export interface DamageLayers{skillDamage:number;conditionBonuses:readonly number[];criticalMultiplier:number;existenceMultiplier:number;defenseMultiplier:number;}
export function calculateDamage(layers:DamageLayers){
 const skillDamage=finiteNonnegative(layers.skillDamage),conditionMultiplier=Math.max(0,1+layers.conditionBonuses.reduce((sum,b)=>sum+(Number.isFinite(b)?b:0),0));
 const criticalMultiplier=finiteNonnegative(layers.criticalMultiplier,1),existenceMultiplier=finiteNonnegative(layers.existenceMultiplier,1),defenseMultiplier=finiteNonnegative(layers.defenseMultiplier,1);
 return {skillDamage,conditionMultiplier,criticalMultiplier,existenceMultiplier,defenseMultiplier,finalDamage:skillDamage*conditionMultiplier*criticalMultiplier*existenceMultiplier*defenseMultiplier};
}

/** Per-unit marker survives templates, clones, reinforcements and repeated Continue.
 * Scale the stored difficulty-independent base too; never retune XP or progression. */
export function migrateAirborneBalance(u:Unit){
 const kind=u.honroVariant||u.honroType;
 if(u.side!==1||u.summoned||u.boss||u.honroMidboss||(u as any).honroFinalBoss||!['bat','crow'].includes(kind||'')||(u as any).honroAirborneBalanceRevision===1)return;
 const factor=kind==='bat'?56/70:70/88,oldMax=u.maxHp;
 u.maxHp=Math.max(1,Math.round(oldMax*factor));
 u.hp=u.dead||u.hp<=0?0:u.hp/oldMax*u.maxHp;
 if(Number.isFinite(u.combatBaseHp))u.combatBaseHp!*=factor;
 (u as any).honroAirborneBalanceRevision=1;
}
