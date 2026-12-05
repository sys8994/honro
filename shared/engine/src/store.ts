import {validateEnemyEffects} from './enemyEffects';
import {validateEquipmentIds,equipmentActor,EQUIPMENT_MAP} from './equipment';
import {validateKeeperRitual} from './keeperRitual';
import {normalizePlayerTurnOrder} from './turnOrder';
import {poly} from './math';
import {SP_BALANCE_REVISION} from './passiveBalance';
import {migrateSkills,SKILL_REVISION} from './skillMechanics';
import {validPhysics} from './physics';
import type { Profile, Battle, ClassId, HeroProgress, Roster } from './types';
import { SKILLS } from './data';
import { upgradeBattle } from './world';
import { CLASS_IDS, freshRoster, baseSkill, XP_CAP, OLD_XP_CAP_12, LEGACY_XP_CAP_9, migrateLegacyXp9, migrateXp12, STAT_KEYS, TALENT_MAP, levelOf, xpAtLevel, autoTrain, sanitizeLoadout, pointsSpent, pointsEarned, isOpen, requiredRankLevel } from './progression';
const KEY = 'falling-star-company.rpg.v2', BACK = KEY + '.backup', OLD = 'falling-star-company.v1';
const copy = <T>(o: T): T => JSON.parse(JSON.stringify(o));
export function defaults(): Profile { return { version: 2, revision: 13, cleared: {}, party: ['mage', 'archer', 'knight', 'occultist'], loadouts: { mage: ['M01'], archer: ['A01'], knight: ['S00'], occultist: ['O01','O06','O11'] }, tuning: { mage: .5, archer: .5, knight: .5, occultist: .5 }, settings: { sound: true, music: false, volume: .35, assist: false, shake: true, quality: 'high', difficulty: 'normal', speed: 2, playerSpeed: 1, orientation: 'landscape' }, saved: null, lastStage: 1, mapNode: 1, tutorial: false, heroes: freshRoster() }; }
function playback(n: number) { return [1, 1.5, 2, 3, 4].reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a, 1); }
function finite(n: unknown) { return typeof n === 'number' && Number.isFinite(n); }
function object(v: unknown): v is Record<string, any> { return !!v && typeof v === 'object' && !Array.isArray(v); }
function fail(): never { throw new Error('세이브 형식이 올바르지 않습니다. 기존 기록은 유지됩니다.'); }
function validHero(raw: unknown, cls: ClassId, legacyXp=false, oldXp=false): HeroProgress {
    const maxXp=legacyXp?LEGACY_XP_CAP_9:oldXp?OLD_XP_CAP_12:XP_CAP;
    if (!object(raw) || !finite(raw.xp) || raw.xp < 0 || raw.xp > maxXp || !object(raw.ranks)) return fail();
    const converted=legacyXp?migrateLegacyXp9(raw.xp):oldXp?migrateXp12(raw.xp):Math.floor(raw.xp);
    const h: HeroProgress = { xp: converted, ranks: {}, statTraining:0, kills: 0, damage: 0, skillRevision:raw.skillRevision,martialRevision:raw.martialRevision,occultRevision:raw.occultRevision };
    if(raw.equipmentIds!==undefined)h.equipmentIds=validateEquipmentIds(raw.equipmentIds,cls);
    let formerRanks=0;
    if(raw.statRanks!==undefined){if(!object(raw.statRanks))return fail();for(const [key,rank] of Object.entries(raw.statRanks)){if(!STAT_KEYS.includes(key as typeof STAT_KEYS[number])||!finite(rank)||!Number.isInteger(rank)||rank<0||rank>30)return fail();formerRanks+=rank;}}
    if(raw.statTraining!==undefined&&(!finite(raw.statTraining)||!Number.isInteger(raw.statTraining)||raw.statTraining<0||raw.statTraining>60))return fail();
    h.statTraining=raw.statTraining??formerRanks;
    if(raw.skillRevision!==undefined&&raw.skillRevision!==SKILL_REVISION)return fail();
    if(raw.martialRevision!==undefined&&raw.martialRevision!==1)return fail();
    if(raw.occultRevision!==undefined&&raw.occultRevision!==1)return fail();
    for (const [id, rank] of Object.entries(raw.ranks)) {
        if(id===baseSkill(cls)&&SKILLS[id].basic){if(rank!==1)return fail();h.ranks[id]=1;continue;}
        const n = TALENT_MAP[id];
        if (!n || n.cls !== cls || !finite(rank) || !Number.isInteger(rank) || rank < 0 || rank > n.maxRank)
            return fail();
        if (rank > 0)
            h.ranks[id] = rank;
    }
    if (!h.ranks[baseSkill(cls)])
        h.ranks[baseSkill(cls)] = 1;
    for (const [id, rank] of Object.entries(h.ranks)) {
        const n = TALENT_MAP[id];if(SKILLS[id]?.basic)continue;
        if (levelOf(h) < requiredRankLevel(n,rank) || n.prereq && !(h.ranks[n.prereq] > 0))
            return fail();
    }
    if (pointsSpent(h, cls) > pointsEarned(h))
        return fail();
    for (const k of ['kills', 'damage'] as const) {
        if (raw[k] !== undefined && (!finite(raw[k]) || raw[k] < 0 || raw[k] > 1e12))
            return fail();
        h[k] = Math.floor(raw[k] || 0);
    }
    return h;
}
function validRoster(v: unknown,legacyXp=false,oldXp=false): Roster { if (!object(v)) return fail(); return { mage: validHero(v.mage, 'mage',legacyXp,oldXp), archer: validHero(v.archer, 'archer',legacyXp,oldXp), knight: validHero(v.knight, 'knight',legacyXp,oldXp), occultist: v.occultist === undefined ? freshRoster().occultist : validHero(v.occultist, 'occultist',legacyXp,oldXp) }; }
function validBattle(raw: unknown,legacyXp=false,oldXp=false): Battle {
    if (!object(raw) || raw.version !== 2)
        return fail();
    const b = copy(raw) as Battle;
    const clock=b.hpxClock;
    if(clock!==undefined&&(!object(clock)||clock.version!==1||!finite(clock.time)||clock.time<0||
        !Number.isSafeInteger(clock.tick)||clock.tick<0||!Number.isSafeInteger(clock.sequence)||clock.sequence<0))return fail();
    if(b.playerTurnOrder!==undefined)b.playerTurnOrder=normalizePlayerTurnOrder(b.playerTurnOrder);
    b.fields ??= [];
    b.controlMode ??= 'move';
    if (b.revision !== undefined && ![4,5,6,7,8,9,10,11].includes(b.revision))
        return fail();
    if (!['move', 'aim'].includes(b.controlMode))
        return fail();
    if (!Number.isInteger(b.stageId) || b.stageId < 1 || b.stageId > 40 || !finite(b.width) || b.width < 1400 || b.width > 12000 || !finite(b.height) || b.height < 680 || b.height > 6500)
        return fail();
    for (const [key, limit] of [['units', 80], ['terrain', 512], ['waters', 80], ['drafts', 60], ['decor', 250], ['projectiles', 512], ['zones', 160], ['events', 60], ['queue', 80], ['awardIds', 600], ['fields', 30]] as const)
        if (!Array.isArray(b[key]) || b[key].length > limit)
            return fail();
    if (!['aim', 'flight', 'enemy', 'review', 'transition', 'summon', 'won', 'lost'].includes(b.phase) || !['campaign', 'practice', 'skirmish'].includes(b.mode) || ![0, 1].includes(b.side) || !['explorer','story','normal','veteran','nightmare'].includes(b.difficulty))
        return fail();
    const nums = (v: unknown, keys: string[], max = 1e14) => object(v) && keys.every(k => finite(v[k]) && Math.abs(v[k]) <= max), ids = new Set<string>(), safe = (s: unknown, max = 100) => typeof s === 'string' && s.length <= max && !['__proto__', 'prototype', 'constructor'].includes(s);
    const existenceVector=(v:unknown,partial=false)=>object(v)&&['form','qi','soul'].every(k=>partial&&v[k]===undefined||finite(v[k])&&v[k]>= (partial?-2:0)&&v[k]<=2);
    const xyz=(v:unknown)=>nums(v,['x','y','z'],1e4);
    const charm=(r:unknown,target?:string)=>{
        if(!object(r)||!object(r.attachment)||!xyz(r.xyz))return false;
        const a=r.attachment;
        return a.kind==='charm'&&a.model==='charm'&&nums(a,['id','round','shot'])&&xyz(a.normal)&&safe(a.owner)&&
            safe(a.skill)&&!!SKILLS[a.skill]&&a.target===target&&
            (target?xyz(a.anchorPoint)&&xyz(a.localNormal):safe(a.surface,256))&&
            (a.terrain===undefined||safe(a.terrain,256))&&(a.trapId===undefined||Number.isInteger(a.trapId));
    };
    if (!nums(b, ['round', 'wind', 'turnAge', 'resolveAge', 'nextId', 'shot', 'shots', 'hits', 'kills', 'seed', 'rng', 'reinforced', 'sceneVersion', 'enemyLimit', 'encounter']) || b.round < 1 || b.enemyLimit < 1 || b.enemyLimit > 12)
        return fail();
    for (const u of b.units) {
        if (!safe(u.id) || ids.has(u.id) || !safe(u.name) || !safe(u.role) || !CLASS_IDS.includes(u.cls) || ![0, 1, 2].includes(u.side) || !nums(u, ['x', 'y', 'vx', 'vy', 'hp', 'maxHp', 'r', 'h', 'focus', 'maxFocus', 'regen', 'level', 'attack', 'armor', 'shield', 'bound', 'mark', 'breaks', 'moveLeft', 'maxMove', 'walkSpeed', 'angle', 'lastPower', 'tune', 'facing', 'hurt', 'anim', 'spawnX', 'spawnY', 'group', 'lastAct', 'aggroUntil', 'xpBudget', 'xpGranted']) || u.hp < 0 || u.hp > u.maxHp || u.maxHp <= 0 || u.maxHp > 100000 || u.focus < 0 || u.focus > u.maxFocus || u.maxFocus > 10000 || u.r <= 0 || u.r > 160 || u.h <= 0 || u.h > 300 || !Array.isArray(u.loadout) || u.loadout.some(id => !Object.prototype.hasOwnProperty.call(SKILLS, id)) || !object(u.damageBy) || !object(u.ranks))
            return fail();
        if(u.equipmentIds!==undefined){validateEquipmentIds(u.equipmentIds,u.cls);if(u.equipmentIds.length&&!equipmentActor(u))return fail();}
        if(u.movementBudgetRevision!==undefined&&u.movementBudgetRevision!==1)return fail();
        if(u.partyKind!==undefined&&!['seolo','damheo','hwigyeom','sodan'].includes(u.partyKind))return fail();
        for (const f of ['dead', 'airborne', 'acted', 'fixed', 'awake', 'killRewarded'] as const)
            if (typeof u[f] !== 'boolean')
                return fail();
        if(u.aiMove){const a=u.aiMove;
            if(!nums(a,['round','index','elapsed','stalled','lastX','lastY'])||a.round!==b.round||a.elapsed<0||a.elapsed>8||a.stalled<0||a.stalled>1||!Number.isInteger(a.index)||a.index<0||!safe(a.targetId)||!safe(a.intent)||typeof a.jumping!=='boolean'||!Array.isArray(a.path)||a.path.length<1||a.path.length>4||a.index>=a.path.length||a.path.some(v=>!nums(v,['x','y'])||typeof v.jump!=='boolean'||v.jumpX!==undefined&&(!finite(v.jumpX)||v.jumpX<0||v.jumpX>b.width)||v.x<0||v.x>b.width||v.y< -1000||v.y>b.height+100))return fail();
        }
        if (u.moveTarget !== undefined && !finite(u.moveTarget))
            return fail();
        if(u.existenceDefense!==undefined&&!existenceVector(u.existenceDefense)||u.existenceShift!==undefined&&!existenceVector(u.existenceShift,true))return fail();
        const lodged=(u as any).hpx?.lodged;
        if(lodged!==undefined&&(!Array.isArray(lodged)||lodged.some(r=>r?.attachment?.kind==='charm'&&!charm(r,u.id))))return fail();
        for (const [id, r] of Object.entries(u.ranks)) {
            const n=TALENT_MAP[id],sk=SKILLS[id];
            if(sk?.basic||sk?.enemyOnly){if(!finite(r)||!Number.isInteger(r)||r<0||r>8)return fail();continue;}
            if(sk?.ultimate&&sk.cls===u.cls){if(!finite(r)||!Number.isInteger(r)||r<0||r>1)return fail();continue;}
            if (!n || n.cls !== u.cls || !finite(r) || !Number.isInteger(r) || r < 0 || r > n.maxRank) return fail();
        }
        if (u.armor < 0 || u.armor > 1 || u.level < 1 || u.level > 30 || u.attack < 0 || u.attack > 100 || u.maxMove < 0 || u.maxMove > 100000 || u.walkSpeed < 0 || u.walkSpeed > 3000 || u.fallApexY!==undefined&&(!finite(u.fallApexY)||Math.abs(u.fallApexY)>20000))
            return fail();
        if(u.elite!==undefined&&typeof u.elite!=='boolean')return fail();
        if(u.cooldowns!==undefined&&(!object(u.cooldowns)||Object.entries(u.cooldowns).some(([id,v])=>!SKILLS[id]||!finite(v)||v<0||v>100000)))return fail();
        if(u.combatBaseHp!==undefined&&(!finite(u.combatBaseHp)||u.combatBaseHp<=0||u.combatBaseHp>100000))return fail();
        if(u.combatBaseAttack!==undefined&&(!finite(u.combatBaseAttack)||u.combatBaseAttack<=0||u.combatBaseAttack>100))return fail();
        if((u.combatBaseHp===undefined)!==(u.combatBaseAttack===undefined))return fail();
        ids.add(u.id);
    }
    if (!ids.has(b.active) || b.phase === 'aim' && b.side !== 0 || b.phase === 'enemy' && b.side !== 1 || b.phase==='review' && (![0,1].includes(b.side) || !finite(b.reviewLeft)))
        return fail();
    for (const u of b.units)
        for (const [id, d] of Object.entries(u.damageBy))
            if (!ids.has(id) || !finite(d) || d < 0)
                return fail();
    if(b.physics!==undefined&&!validPhysics(b.physics))return fail();
    if((b.phase==='summon')!==!!b.summonTurn)return fail();
    if(b.visualReview!==undefined&&(b.visualReview!==true||b.phase!=='review'))return fail();
    if(b.summonTurn){const t=b.summonTurn;
        if(t.visualReview!==undefined&&(t.visualReview!==true||t.stage!=='wait'))return fail();
        if(b.side!==0||!Array.isArray(t.queue)||t.queue.length>64||new Set(t.queue).size!==t.queue.length||t.queue.some(id=>!ids.has(id)||!b.units.find(u=>u.id===id&&(u.summoned||u.enthrall)))||!Number.isInteger(t.index)||t.index<0||t.index>t.queue.length||!['approach','attack','wait'].includes(t.stage)||!nums(t,['elapsed','hold'])||t.elapsed<0||t.elapsed>30||Math.abs(t.hold)>2||!ids.has(t.returnActive)||typeof t.practice!=='boolean'||t.afterActor!==undefined&&typeof t.afterActor!=='boolean')return fail();
        if(t.start&&!nums(t.start,['x','y'])||t.destination&&!nums(t.destination,['x','y'])||t.targetId!==undefined&&!ids.has(t.targetId))return fail();
    }
    for(const u of b.units){
        if(u.groundedByPull!==undefined&&u.groundedByPull!==true)return fail();
        if(u.summonFloating!==undefined&&typeof u.summonFloating!=='boolean'||u.summoned!==undefined&&typeof u.summoned!=='boolean')return fail();
        if(u.summoned&&(!['stalker','lantern','charger','warden','host','eater','echo','earthbound'].includes(u.summonKind||'')||!ids.has(u.summonOwner||'')||!finite(u.summonExpires)||(u.side!==0&&!(u.summonKind==='eater'&&u.side===1))))return fail();
        if(u.eaterRevision!==undefined&&(u.eaterRevision!==1||u.summonKind!=='eater'))return fail();
        if(u.eaterCapturedBy!==undefined&&(!safe(u.eaterCapturedBy)||u.side!==1||u.summoned||!b.units.some(v=>v.id===u.eaterCapturedBy&&v.summonKind==='eater'&&!v.dead)||!u.eaterOrigin||(!nums(u.eaterOrigin,['x','y'])||u.eaterOrigin.xyz!==undefined&&!nums(u.eaterOrigin.xyz,['x','y','z'])||u.eaterOrigin.support!==undefined&&!safe(u.eaterOrigin.support))))return fail();
        for(const key of ['eaterTransferred','eaterCaptureCount','eaterCaptureRadius','eaterSwallow','eaterReleasedShot','eaterReleasedProjectile'] as const)if(u[key]!==undefined&&(!finite(u[key])||u[key]!<0))return fail();
        if(u.enthrall&&(!ids.has(u.enthrall.owner)||u.side!==0||!nums(u.enthrall,['actions','captureRatio','originalMaxHp','originalAttack','originalArmor','power'])||u.enthrall.actions<0||u.enthrall.actions>7||u.enthrall.captureRatio<0||u.enthrall.captureRatio>1))return fail();
        if(u.spiritSight!==undefined&&typeof u.spiritSight!=='boolean'||u.spiritHidden!==undefined&&typeof u.spiritHidden!=='boolean'||u.manifested!==undefined&&typeof u.manifested!=='boolean'||u.revealSpiritToParty!==undefined&&typeof u.revealSpiritToParty!=='boolean')return fail();
        for(const key of ['summonRank','summonActionRound','summonAbsorbed','summonGrowthHits','manifestedUntil','formDamageTakenBonus','soulAffinityBonus','soulDefenseBonus','soulBonusUntil','nextSummonDiscount','soulRemnants'] as const)if(u[key]!==undefined&&!finite(u[key]))return fail();
        if(u.summonGrowthHits!==undefined&&(!Number.isInteger(u.summonGrowthHits)||u.summonGrowthHits<0||u.summonGrowthHits>5||u.summonKind!=='eater'))return fail();
        if(u.earthbind&&(!ids.has(u.earthbind.owner)||!nums(u.earthbind,['until','damage'])))return fail();
        if(u.impactCooldown!==undefined&&(!finite(u.impactCooldown)||u.impactCooldown<0||u.impactCooldown>1))return fail();
    }
    validateEnemyEffects(b);
    if(!validateKeeperRitual(b))return fail();
    if((globalThis as any).HonroAct23V4?.validateBattle(b)===false)return fail();
    const tids = new Set<string>();
    for (const t of b.terrain) {
        if (!safe(t.id) || tids.has(t.id) || !nums(t, ['x', 'y', 'w', 'h', 'hp', 'maxHp']) || t.w <= 0 || t.h <= 0 || t.w > 15000 || t.h > 6000 || !['rock', 'stone', 'wood', 'metal', 'ice', 'barrel', 'device', 'support', 'crystal'].includes(t.mat) || t.slope !== undefined && !finite(t.slope))
            return fail();
        tids.add(t.id);
        if (t.moving && !nums(t.moving, ['x', 'y', 'dx', 'dy']))
            return fail();
    }
    for (const u of b.units)
        if (u.x < -500 || u.x > b.width + 500 || u.y < -2400 || u.y > b.height + 600)
            return fail();
    for (const w of b.waters)
        if (!nums(w, ['x', 'y', 'w', 'depth', 'frozen']) || w.w < 0 || w.w > 15000 || w.kind && !['water', 'lava'].includes(w.kind))
            return fail();
    for (const d of b.drafts)
        if (!nums(d, ['x', 'y', 'w', 'h', 'force']))
            return fail();
    for (const d of b.decor)
        if (!nums(d, ['x', 'y', 'size', 'variant']) || !['tree', 'pine', 'ruin', 'waterfall', 'house', 'spire', 'banner', 'crystal', 'torch', 'arch'].includes(d.kind))
            return fail();
    for (const f of b.fields)
        if (!safe(f.id) || !['gravity', 'storm', 'repulsor'].includes(f.kind) || !nums(f, ['x', 'y', 'radius', 'strength']) || f.radius < 10 || f.radius > 3000 || f.strength < 0 || f.strength > 5000)
            return fail();
    for (const u of b.units) {
        for (const k of ['moving', 'walkPhase', 'landing', 'stun', 'stunUntil'] as const)
            if (u[k] !== undefined && (!finite(u[k]) || u[k]! < 0 || u[k]! > 1e12))
                return fail();
        if(u.platformDrop){
            const d=u.platformDrop;
            if(!object(d)||!['prepare','fall','land'].includes(d.phase)||!nums(d,['elapsed','originY'])||d.elapsed<0||d.elapsed>120||Math.abs(d.originY)>20000||!Array.isArray(d.contacts)||d.contacts.length>64)return fail();
            for(const c of d.contacts){const t=b.terrain.find(t=>t.id===c.id);if(!t||!t.oneWay||!Number.isInteger(c.edge)||c.edge<0||c.edge>=poly(t).length)return fail();const v=poly(t);if(v[(c.edge+1)%v.length].x<=v[c.edge].x)return fail();}
        }
        if (u.jumping !== undefined && typeof u.jumping !== 'boolean')
            return fail();
    }
    if(b.damageSequence){const d=b.damageSequence;if(d.version!==1||!Number.isInteger(d.seed)||d.seed<0||d.seed>0xffffffff||!Number.isSafeInteger(d.index)||d.index<0)return fail();}
    const validGear=(a:any)=>{
        if(a===undefined)return true;
        if(!object(a)||a.version!==1||!Array.isArray(a.items)||a.items.length>2||a.items.some((id:any)=>!EQUIPMENT_MAP[id])||new Set(a.items.map((id:string)=>EQUIPMENT_MAP[id].slot)).size!==a.items.length||typeof a.airborne!=='boolean'||typeof a.lowFocus!=='boolean'||!finite(a.rootDamage)||a.rootDamage<0||a.rootDamage>1e8||!finite(a.skillDamage)||a.skillDamage<1||a.skillDamage>2)return false;
        if(a.finishCount!==undefined&&(!Number.isInteger(a.finishCount)||a.finishCount<0||a.finishCount>80||!a.finishUsed))return false;
        if(a.vector!==undefined&&!existenceVector(a.vector))return false;
        for(const k of ['jumped','bounced','finishUsed','pushMarked','returning'])if(a[k]!==undefined&&typeof a[k]!=='boolean')return false;
        for(const k of ['passedAlly','focusTarget'])if(a[k]!==undefined&&(!safe(a[k])||!ids.has(a[k])))return false;
        for(const k of ['dropBonus','travelX','travelY','travelMax','travelled','groundLeft'])if(a[k]!==undefined&&(!finite(a[k])||Math.abs(a[k])>20000))return false;
        if(a.travelled!==undefined&&(a.travelled<0||a.travelled>610))return false;
        if(a.travelMax!==undefined&&(!nums(a,['travelX','travelY'])||a.travelMax<0||a.travelMax>600)||a.groundLeft!==undefined&&(a.groundLeft<0||a.groundLeft>400))return false;
        return true;
    };
    const validOrigin=(o:any)=>!o||validGear(o.equipment)&&(o.damageRoll===undefined||finite(o.damageRoll)&&o.damageRoll>=.78&&o.damageRoll<=1.35)&&(o.attackSide===undefined||[0,1,2].includes(o.attackSide))&&(o.friendlyFireApplied===undefined||typeof o.friendlyFireApplied==='boolean');
    const origins=[...b.projectiles,...b.zones,...(b.stakes||[]),...(b.occultTraps||[]),...(b.volley?[b.volley.template]:[]),...b.units.flatMap(u=>[u.meleeFollowOrigin,u.meleeAction,u.beastAction,u.martialGuard,u.shove,u.enthrall,u.earthbind,u.curseDamageOrigin,u.summonDamageOrigin])];
    if(!origins.every(validOrigin))return fail();
    if(b.skillRevision!==undefined&&b.skillRevision!==SKILL_REVISION)return fail();
    if(b.martialRevision!==undefined&&b.martialRevision!==1)return fail();
    if(b.occultRevision!==undefined&&b.occultRevision!==1)return fail();
    if(b.spBalanceRevision!==undefined&&(!Number.isInteger(b.spBalanceRevision)||b.spBalanceRevision<1||b.spBalanceRevision>SP_BALANCE_REVISION))return fail();
    const optionalNumber=(v:unknown,min=0,max=1e12)=>v===undefined||finite(v)&&(v as number)>=min&&(v as number)<=max;
    for(const u of b.units){
        if(!optionalNumber(u.arrowTurn)||u.arrowTurnToken!==undefined&&!safe(u.arrowTurnToken)||!optionalNumber(u.salheunFlash,0,1)||!optionalNumber(u.jucheon,0,108)||!optionalNumber(u.bladeStored,0,.450001))return fail();
        for(const key of ['jucheonReady','harmony'] as const)if(u[key]!==undefined&&typeof u[key]!=='boolean')return fail();
        if(u.swordChain&&(!Array.isArray(u.swordChain)||u.swordChain.length>2||new Set(u.swordChain).size!==u.swordChain.length||u.swordChain.some(v=>!['sword','rush','blade'].includes(v))))return fail();
        if(u.meleeFollow!==undefined&&!['landing','ready','spent'].includes(u.meleeFollow))return fail();
        if(u.wardenRecoveryRound!==undefined&&(!Number.isInteger(u.wardenRecoveryRound)||u.wardenRecoveryRound<0))return fail();
        if(u.martialGuard&&(!nums(u.martialGuard,['round','reduction'])||u.martialGuard.reduction<0||u.martialGuard.reduction>.425001||u.martialGuard.counter!==undefined&&typeof u.martialGuard.counter!=='boolean'||!optionalNumber(u.martialGuard.rank,1,8)))return fail();
        if(u.bladeScreen&&(!nums(u.bladeScreen,['round','rank','hits','facing'])||u.bladeScreen.rank<1||u.bladeScreen.rank>8||u.bladeScreen.hits<0||u.bladeScreen.hits>7||![-1,1].includes(u.bladeScreen.facing)))return fail();
        if(u.beastAction){const a=u.beastAction;if(!['HBM01','HBM02','HBM03'].includes(a.skill)||!ids.has(a.target)||!nums(a,['elapsed','damage','shot','facing','travel'])||a.elapsed<0||a.elapsed>2||a.damage<0||a.travel<0||a.travel>72||![-1,1].includes(a.facing)||typeof a.struck!=='boolean')return fail();}
        if(u.meleeAction){const a=u.meleeAction;if(a.worldSpin!==undefined&&(a.worldSpin!==true||a.skill!=='S05'))return fail();if(!SKILLS[a.skill]?.martial||!nums(a,['elapsed','index','damage','range','power','shot'])||a.elapsed<0||a.elapsed>5||a.index<0||a.index>8||a.damage<0||a.range<0||a.power<0||a.power>1||a.target!==undefined&&!ids.has(a.target)||!optionalNumber(a.lifeCost,0,50000))return fail();}
        if(u.mageWardShot!==undefined&&(!Number.isInteger(u.mageWardShot)||u.mageWardShot<0))return fail();
        if(u.salheun){if(!object(u.salheun))return fail();for(const [owner,h] of Object.entries(u.salheun)){if(!ids.has(owner)||!nums(h,['action','recorded','cap'])||h.recorded<0||h.cap<0||h.recorded>h.cap+.01||!Array.isArray(h.entries)||h.entries.length>5||h.entries.some(v=>!nums(v,['turn','damage'])||v.turn<0||v.damage<0)||!Array.isArray(h.projectiles)||h.projectiles.length>64||h.projectiles.some(v=>!finite(v)))return fail();}}
    }
    if(b.cast&&(!ids.has(b.cast.owner)||!SKILLS[b.cast.skill]||!nums(b.cast,['shot','cost','enemyDamage'])||b.cast.cost<0||b.cast.enemyDamage<0||b.cast.refunded!==undefined&&typeof b.cast.refunded!=='boolean'))return fail();
    for(const u of b.units){
        if(u.retreat!==undefined&&typeof u.retreat!=='boolean'||u.gateTurn!==undefined&&!safe(u.gateTurn))return fail();
        if(u.prepared&&(!nums(u.prepared,['rank','expires'])||!Number.isInteger(u.prepared.rank)||u.prepared.rank<1||u.prepared.rank>8))return fail();
        if(u.equipmentState!==undefined){
            const st=u.equipmentState;if(!object(st)||st.version!==1)return fail();
            for(const k of ['jumpCycle','healCycle','guardCycle','anchorCycle','counterCycle','braceCycle','braceSpent','landingShieldCycle','highGroundCycle','rushRefundRound'] as const)if(st[k]!==undefined&&(!Number.isSafeInteger(st[k])||st[k]!<0))return fail();
            for(const k of ['loanUsed','regenHalf','movePenalty','echoUsed','reserveReady'] as const)if(st[k]!==undefined&&typeof st[k]!=='boolean')return fail();
            if(st.majorTurn!==undefined&&!safe(st.majorTurn,180)||st.majorRefund!==undefined&&!safe(st.majorRefund,180))return fail();
            if(st.majorRoute&&(!safe(st.majorRoute.id,160)||!nums(st.majorRoute,['from','cost','x','y'])||!safe(st.majorRoute.turn,180)||
                !Number.isInteger(st.majorRoute.from)||st.majorRoute.cost<0||st.majorRoute.cost>20000))return fail();
            if(st.landingRetreat!==undefined&&(!finite(st.landingRetreat)||Math.abs(st.landingRetreat)>180))return fail();
            if(st.guardImpact&&(!ids.has(st.guardImpact.owner)||!Number.isSafeInteger(st.guardImpact.shot)||st.guardImpact.shot<0||![0,.25].includes(st.guardImpact.scale)))return fail();
            if(st.wallSlow&&(!ids.has(st.wallSlow.owner)||!finite(st.wallSlow.until)))return fail();
            if(st.weak&&(!ids.has(st.weak.owner)||!finite(st.weak.expires)||typeof st.weak.spread!=='boolean'||typeof st.weak.used!=='boolean'))return fail();
            if(st.motion){const m=st.motion;if(!Array.isArray(m.points)||m.points.length<2||m.points.length>40||m.points.some(p=>!nums(p,['x','y'])||Math.abs(p.x)>20000||Math.abs(p.y)>20000)||!finite(m.cursor)||m.cursor<0||m.cursor>m.points.length-1)return fail();}
        }
        if(u.earthbind?.equipmentPull){const a=u.earthbind.equipmentPull;if(!nums(a,['x','y'])||typeof a.used!=='boolean'||a.xyz!==undefined&&!nums(a.xyz,['x','y','z'],1e4))return fail();}
        if(u.slowed&&(!nums(u.slowed,['factor','expires'])||u.slowed.factor<0||u.slowed.factor>1))return fail();
        if(u.arrivalGuard!==undefined&&!finite(u.arrivalGuard))return fail();
        if(u.shove&&(!ids.has(u.shove.owner)||!nums(u.shove,['damage','remaining','life'])||!Array.isArray(u.shove.hit)||u.shove.hit.some(id=>!ids.has(id))))return fail();
    }
    if(b.stakes){
        if(!Array.isArray(b.stakes)||b.stakes.length>512)return fail();
        const seen=new Set<number>();for(const z of b.stakes){
            if(z.equipmentHealScale!==undefined&&(z.skill!=='M10'||![1,1.2].includes(z.equipmentHealScale)))return fail();
            if(!nums(z,['id','x','y','rank','damage','shot'])||!ids.has(z.owner)||SKILLS[z.skill]?.branch!=='stake'||![0,1,2].includes(z.side)||seen.has(z.id)||!Number.isInteger(z.rank)||z.rank<1||z.rank>8)return fail();seen.add(z.id);
            if(z.active!==undefined&&typeof z.active!=='boolean'||z.expires!==undefined&&!finite(z.expires)||z.inside&&(!Array.isArray(z.inside)||z.inside.some(id=>!ids.has(id))))return fail();
            if(!optionalNumber(z.effectBoost,0,.15))return fail();
            if(z.rangeRevision!==undefined&&z.rangeRevision!==2)return fail();
            for(const m of [z.crossed,z.budgetTurns])if(m&&(!object(m)||Object.entries(m).some(([id,turn])=>!ids.has(id)||!safe(turn))))return fail();
        }
    }
    for(const u of b.units)if((u as any).keeperBinding!==undefined&&(u as any).keeperBinding!=='act2-keeper')return fail();
    const modes = new Set([...Object.values(SKILLS).map(s => s.mode), 'meteor', 'grappletravel', 'iceShard', 'stormBolt', 'seekChild', 'arcBolt', 'hunterBolt', 'nightBolt', 'spiritRain','summonBolt','convergeSpirit','ironChip','fireChip','frostChip','ironEmitter','microEmitter','microWait','skyWait']);
    for (const q of [...b.projectiles, ...(b.volley ? [b.volley.template] : [])]) {
        if(q.hpxChildCount!==undefined&&(!Number.isInteger(q.hpxChildCount)||q.hpxChildCount<1||q.hpxChildCount>64))return fail();
        if(q.turnOrder!==undefined&&(!nums(q.turnOrder,['age','delta'])||q.skill!=='A09'||q.turnOrder.age<0||q.turnOrder.age>120||Math.abs(q.turnOrder.delta)>Math.PI/2||!optionalNumber(q.turnOrder.heading,-Math.PI,Math.PI)))return fail();
        if(!optionalNumber(q.turnStraight,0,500)||q.terrainReturn!==undefined&&(q.terrainReturn!==true||q.skill!=='A12'))return fail();
        if(q.worldArc!==undefined&&(q.worldArc!==true||q.skill!=='A09'||!q.xyz)||!optionalNumber(q.worldApex,-18,75))return fail();
        if(q.launchObstruction!==undefined){
            const h=q.launchObstruction;
            if(!q.xyz||!q.launchXYZ||SKILLS[q.skill]?.cls!=='archer'||!nums(h,['x','y','z'],1e4)||
                !safe(h.id,160)||!safe(h.kind,80)||!nums(h.normal,['x','y','z'],1.001)||!nums(h.point,['x','y','z'],1e4)||
                !finite(h.t)||h.t<0||h.t>1||typeof h.landable!=='boolean'||
                h.level!==undefined&&!Number.isInteger(h.level)||h.surfaceId!==undefined&&!safe(h.surfaceId,160)||
                h.triangleId!==undefined&&!Number.isSafeInteger(h.triangleId)&&!safe(h.triangleId,160))return fail();
        }
        if(q.worldWave!==undefined&&(!q.xyz||!nums(q.worldWave,['heading'])||!['M03','M05','M14','M15'].includes(q.skill)))return fail();
        if(q.launchSupport&&(!finite(q.launchSupport.z)||
            q.launchSupport.level!==undefined&&!Number.isInteger(q.launchSupport.level)))return fail();
        if(q.worldRain!==undefined&&(q.worldRain!==true||q.skill!=='O03'||!q.xyz))return fail();
        if(q.worldSword!==undefined&&(q.worldSword!==true||!['S06','S14'].includes(q.skill)||!q.xyz))return fail();
        if(q.worldConverge!==undefined&&(q.worldConverge!==true||q.skill!=='O16'||!q.xyz))return fail();
        if(q.worldArrow!==undefined&&(!q.xyz||(q.worldArrow==='chain'?q.skill!=='A03':
            !['split','seek'].includes(q.worldArrow)||q.skill!=='A15')))return fail();
        if(q.worldOrbit!==undefined&&(!q.xyz||q.skill!=='S12'||!object(q.worldOrbit)||
            q.worldOrbit.frame&&['d','up','right'].some(key=>!nums(q.worldOrbit!.frame![key as 'd'|'up'|'right'],['x','y','z']))))return fail();
        if(q.worldFragment!==undefined&&(!q.xyz||!object(q.worldFragment)||
            !['A08','M02','M04','M06','M13'].includes(q.skill)||q.worldFragment.normal!==undefined&&!nums(q.worldFragment.normal,['x','y','z'])))return fail();
        const worldSkill=q.worldSkill;
        if(worldSkill){
            if(!q.xyz||!nums(q.xyz,['x','y','z','vx','vy','vz','life']))return fail();
            if(worldSkill.kind==='ricochet'){
                const r=worldSkill;
                if(q.skill!=='M11'||!nums(r,['distance','travelled'])||r.distance<0||r.distance>18||r.travelled<0||r.travelled>r.distance+1e-5||
                    !Array.isArray(r.vertices)||r.vertices.length<1||r.vertices.length>4096||r.vertices.some(p=>!nums(p,['x','y','z'])))return fail();
                if(r.version===2){
                    if(r.distance<2||!Number.isInteger(r.reflectionCount)||r.reflectionCount<1||r.reflectionCount>32||!finite(r.elapsed)||!optionalNumber(r.elapsed,0,6)||
                        !Array.isArray(r.samples)||r.samples.length<1||r.samples.length>4096||r.samples.some(p=>!nums(p,['x','y','z'],1e4))||
                        !Array.isArray(r.reflections)||r.reflections.length>r.reflectionCount||r.reflections.some(hit=>
                            !object(hit)||!nums(hit.point,['x','y','z'],1e4)||!nums(hit.normal,['x','y','z'],2)||
                            !nums(hit.incoming,['x','y','z'],1e4)||!nums(hit.outgoing,['x','y','z'],1e4)||
                            !optionalNumber(hit.time,0,r.elapsed)||hit.time===undefined||hit.surface!==undefined&&
                                !(safe(hit.surface,256)||typeof hit.surface==='number'&&Number.isInteger(hit.surface)&&hit.surface>=0&&hit.surface<=1e8)))return fail();
                }else if(r.version!==undefined&&r.version!==1||!nums(r,['ground']))return fail();
            }else if(worldSkill.kind==='tetra'){
                const a=worldSkill;
                if(q.skill!=='M12'||!nums(a,['heading','splitAt'])||a.splitAt<=0||a.splitAt>2||
                    (a.split!==undefined)!==(a.children!==undefined)||a.split&&(!nums(a.split,['x','y','z'])||
                        !Array.isArray(a.children)||a.children.length!==3||a.children.some(p=>!nums(p,['x','y','z','vx','vy','vz'])||
                            p.landed!==undefined&&p.landed!==true)))return fail();
            }else return fail();
        }
        if(q.rangeRevision!==undefined&&q.rangeRevision!==1)return fail();
        if(q.stakeRangeRevision!==undefined&&(q.stakeRangeRevision!==2||SKILLS[q.skill]?.branch!=='stake'))return fail();
        if(!optionalNumber(q.flightAge,0,120)||!optionalNumber(q.trajectorySpeedScale,.01,100)||!optionalNumber(q.trajectoryDropScale,.0001,10000)||q.wraithAirBurst!==undefined&&typeof q.wraithAirBurst!=='boolean')return fail();
        if(q.flightRange){const r=q.flightRange;if(q.rangeRevision!==1||!nums(r,['x','y'])||!optionalNumber(r.distance,1,20000)||!optionalNumber(r.seconds,.01,120)||!optionalNumber(r.rush,1,1500))return fail();}

        if((q as any).keeperReturned!==undefined&&typeof (q as any).keeperReturned!=='boolean')return fail();
        const echo=(q as any).keeperEchoOrigin;if(echo&&(!ids.has(echo.owner)||![0,1,2].includes(echo.side)||!Number.isSafeInteger(echo.shot)))return fail();
        if (!nums(q, ['id', 'x', 'y', 'vx', 'vy', 'prevVy', 'age', 'radius', 'damage', 'blast', 'wind', 'bounces', 'pierces', 'phase', 'returnX', 'returnY', 'rolled', 'shot']) || !ids.has(q.owner) || !SKILLS[q.skill] || !modes.has(q.mode) || !Array.isArray(q.hit) || q.hit.length > 100 || !Array.isArray(q.trail) || q.trail.length > 400 || q.trail.some(v => !nums(v, ['x', 'y'])) || typeof q.body !== 'boolean' || typeof q.child !== 'boolean')
            return fail();
        if (q.fieldHits !== undefined && (!Array.isArray(q.fieldHits) || q.fieldHits.length > 30 || q.fieldHits.some(id => !safe(id))))
            return fail();
        if (q.amplification !== undefined && (!finite(q.amplification) || q.amplification < 1 || q.amplification > 2))
            return fail();
        if (q.emissions !== undefined && (!finite(q.emissions) || q.emissions < 0 || q.emissions > 100))
            return fail();
        if(q.wraithVersion!==undefined){if(q.wraithVersion!==1||q.skill!=='O05'||!['outbound','manifest','return'].includes(q.wraithState||'')||!Array.isArray(q.wraithPath)||q.wraithPath.length<1||q.wraithPath.length>256||q.wraithPath.some(v=>!nums(v,['x','y']))||!Array.isArray(q.wraithMarked)||q.wraithMarked.length>100||q.wraithMarked.some(id=>!ids.has(id))||!Number.isInteger(q.wraithCursor)||(q.wraithCursor??-2)< -1||(q.wraithCursor??-2)>=q.wraithPath.length||!finite(q.wraithPause)||(q.wraithPause??-1)<0||(q.wraithPause??-1)>1||q.wraithBurst!==undefined&&typeof q.wraithBurst!=='boolean')return fail();}
        if(q.reflectionVersion!==undefined&&(q.reflectionVersion!==1||q.mode!=='waveBounce'||!Number.isInteger(q.bounces)||q.bounces<0||q.bounces>(q.equipment?.items.includes('itm_da_05')?5:3)))return fail();
        if(q.targetId!==undefined&&(!safe(q.targetId)||!ids.has(q.targetId)))return fail();
        if(q.drag!==undefined&&(!finite(q.drag)||q.drag<0||q.drag>5)||q.gravityScale!==undefined&&(!finite(q.gravityScale)||Math.abs(q.gravityScale)>10)||q.skillRank!==undefined&&(!Number.isInteger(q.skillRank)||q.skillRank<1||q.skillRank>8))return fail();
        if(q.echoDelay!==undefined&&(!finite(q.echoDelay)||q.echoDelay<0||q.echoDelay>.3)||q.echoSource!==undefined&&!ids.has(q.echoSource)||q.soulBoost!==undefined&&typeof q.soulBoost!=='boolean')return fail();
        if(q.curve&&(!nums(q.curve.start,['x','y'])||!nums(q.curve.spread,['x','y'])||!nums(q.curve.control,['x','y'])||!nums(q.curve.goal,['x','y'])||!finite(q.curve.duration)||q.curve.duration<=0||q.curve.duration>3||!optionalNumber(q.curve.delay,0,1.2)||!optionalNumber(q.curve.outwardRatio,0,1)))return fail();

        if(q.ultimateBurst!==undefined&&typeof q.ultimateBurst!=='boolean')return fail();
        if(!optionalNumber(q.effectBoost,0,.15)||!optionalNumber(q.sizeBoost,0,2)||q.dived!==undefined&&typeof q.dived!=='boolean')return fail();
        if(q.orbit){const o=q.orbit;if(!finite(o.seed)||!Array.isArray(o.blades)||o.blades.length<5||o.blades.length>9)return fail();for(const blade of o.blades){if(blade.blocked!==undefined&&blade.blocked!==true||!nums(blade,['radius','omega','phase','mod'])||blade.radius<1||blade.radius>150||Math.abs(blade.omega)>5||!object(blade.hits)||!object(blade.lastHits)||Object.entries(blade.hits).some(([id,n])=>!ids.has(id)||!Number.isInteger(n)||n<0||n>2)||Object.entries(blade.lastHits).some(([id,n])=>!ids.has(id)||!finite(n)||n<0))return fail();}}
        for(const key of ['apexY','launchX','launchY','rootDamage','plannedTime','maxAge','returnAge','preparedRank'] as const)if(q[key]!==undefined&&!finite(q[key]))return fail();
        for(const key of ['turned','returning','secondary'] as const)if(q[key]!==undefined&&typeof q[key]!=='boolean')return fail();
        if(q.targetPoint&&!nums(q.targetPoint,['x','y'])||q.contacts&&(!Array.isArray(q.contacts)||q.contacts.length>100||q.contacts.some(v=>!nums(v,['x','y'])))||q.outboundHits&&(!Array.isArray(q.outboundHits)||q.outboundHits.some(id=>!ids.has(id))))return fail();
    }
    if(b.vertical!==undefined&&typeof b.vertical!=='boolean')return fail();
    if(b.routePoints!==undefined&&(!Array.isArray(b.routePoints)||b.routePoints.length>80||b.routePoints.some(v=>!nums(v,['x','y']))))return fail();
    if(b.reviewLeft!==undefined&&(!finite(b.reviewLeft)||b.reviewLeft<0||b.reviewLeft>2))return fail();
    if(b.reviewFocus!==undefined&&!nums(b.reviewFocus,['x','y']))return fail();
    if(b.reviewDamage!==undefined&&(!object(b.reviewDamage)||Object.entries(b.reviewDamage).some(([id,d])=>!ids.has(id)||!finite(d)||d<0||d>1e8)))return fail();
    if(b.volley){const v=b.volley,p=v.template;if(!nums(v,['remaining','elapsed','interval','index','angle','power'])||v.remaining<0||v.remaining>5||!Number.isInteger(v.remaining)||![.5,1].includes(v.interval)||v.index<0||v.index>6||v.elapsed<0||v.elapsed>2||v.power<0||v.power>1||!object(p)||!nums(p,['x','y','vx','vy','damage','blast','radius','shot'])||!ids.has(p.owner)||!SKILLS[p.skill]||SKILLS[p.skill].cls!=='archer'||SKILLS[p.skill].passive||!modes.has(p.mode))return fail();}
    for(const u of b.units){if(u.carriedBy!==undefined&&(!finite(u.carriedBy)||!b.projectiles.some(p=>p.id===u.carriedBy&&(p.mode==='charge'||p.mode==='cataclysmCharge'))))return fail();if(u.lastStandUsed!==undefined&&typeof u.lastStandUsed!=='boolean')return fail();}
    for(const p of b.projectiles){if(p.carry!==undefined&&(!Array.isArray(p.carry)||p.carry.length>60||p.carry.some(id=>!ids.has(id))))return fail();if(p.repeatIndex!==undefined&&(!finite(p.repeatIndex)||p.repeatIndex<0||p.repeatIndex>5))return fail();if(p.existenceAttack!==undefined&&!existenceVector(p.existenceAttack))return fail();}
    for (const z of b.zones)
        if (z.equipmentFrost!==undefined&&(z.equipmentFrost!==true||z.kind!=='frost'||z.damage!==0||z.radius!==160)||!nums(z, ['id', 'x', 'y', 'radius', 'damage', 'expires']) || !['fire', 'frost', 'delay', 'bomb'].includes(z.kind) || !ids.has(z.owner))
            return fail();
    if(b.occultTraps&&(!Array.isArray(b.occultTraps)||b.occultTraps.length>64||b.occultTraps.some(t=>!nums(t,['id','x','y','rank','damage','expires'])||!ids.has(t.owner)||!['O06','O07','O08'].includes(t.skill)||t.worldAnchor!==undefined&&!xyz(t.worldAnchor)||t.worldNormal!==undefined&&!xyz(t.worldNormal))))return fail();
    if(b.lodgedTerrain!==undefined&&(!Array.isArray(b.lodgedTerrain)||b.lodgedTerrain.some(record=>!charm(record))))return fail();
    if (!nums(b.items, ['heal', 'focus', 'cleanse', 'ward']) || b.events.some(t => !safe(t, 600)) || !object(b.lastShots) || !object(b.shotDamage) || !Array.isArray(b.teamEnds) || b.teamEnds.length !== 3 || b.teamEnds.some(n => !finite(n) || n < 0) || typeof b.rewardGranted !== 'boolean' || !safe(b.session, 120))
        return fail();
    for (const s of Object.values(b.lastShots))
        if (!nums(s, ['angle', 'power', 'wind']) || !SKILLS[s.skill] || !Array.isArray(s.path) || s.path.length > 400 || s.path.some(v => !nums(v, ['x', 'y'])))
            return fail();
    b.heroes = validRoster(b.heroes,legacyXp,oldXp);
    if(object(b.startXP)&&(legacyXp||oldXp))for(const cls of CLASS_IDS)if(finite(b.startXP[cls]))b.startXP[cls]=legacyXp?migrateLegacyXp9(b.startXP[cls]):migrateXp12(b.startXP[cls]);
    if(object(b.startXP)&&b.startXP.occultist===undefined)b.startXP.occultist=b.heroes.occultist.xp;
    if (!nums(b.startXP, CLASS_IDS))
        return fail();
    return b;
}
export function validate(input: unknown): Profile {
    const raw=copy(input);
    if (!object(raw) || ![1, 2].includes(raw.version))
        throw new Error('지원하지 않는 세이브 버전입니다.');
    if(raw.revision !== undefined && (!finite(raw.revision)||raw.revision>13))throw new Error('더 새로운 게임에서 저장한 기록입니다. 해당 버전으로 열어주세요.');
    if(object(raw.heroes)&&object(raw.loadouts)&&['archer','mage'].every(c=>object(raw.heroes[c])&&Array.isArray(raw.loadouts[c])))migrateSkills(raw as Profile);
    const p = defaults(), legacy = raw.version === 1;
    if(raw.playerTurnOrder!==undefined)p.playerTurnOrder=normalizePlayerTurnOrder(raw.playerTurnOrder);
    if (raw.cleared !== undefined) {
        if (!object(raw.cleared))
            return fail();
        for (const [id, v] of Object.entries(raw.cleared)) {
            if (!/^([1-9]|[12][0-9]|3[0-6])$/.test(id) || !object(v) || !finite(v.stars) || !finite(v.rounds) || !finite(v.shots))
                return fail();
            p.cleared[id] = { stars: clampInt(v.stars, 1, 3), rounds: clampInt(v.rounds, 1, 99999), shots: clampInt(v.shots, 0, 999999), visits: finite(v.visits) ? clampInt(v.visits, 1, 999999) : 1 };
        }
    }
    p.party = [...CLASS_IDS];
    if (legacy) {
        const level = Math.min(25, 1 + Math.floor(Object.keys(p.cleared).length / 1.45));
        for (const cls of CLASS_IDS) {
            p.heroes[cls].xp = xpAtLevel(level);
            autoTrain(p.heroes[cls], cls);
        }
        p.migrated = true;
        p.tutorial = false;
    }
    else {
        if([4,5,6,7,8,9,10,11,12,13].includes(raw.revision)){const legacyXp=raw.revision<=10,oldXp=raw.revision<=12;p.heroes=validRoster(raw.heroes,legacyXp,oldXp&&!legacyXp);p.migrated=!!raw.migrated;}
        else {
            // Tree topology changed: retain earned progression and refund ALL old allocations.
            // Also retain XP already committed inside an unfinished legacy campaign battle.
            const old=raw.saved?.mode==='campaign'&&object(raw.saved?.heroes)?raw.saved.heroes:raw.heroes;
            if(!object(old))return fail();
            for(const cls of CLASS_IDS){const h=old[cls];
                if(cls==='occultist'&&!object(h)){p.heroes[cls]=freshRoster().occultist;continue;}
                if(!object(h)||!finite(h.xp)||h.xp<0||h.xp>LEGACY_XP_CAP_9)return fail();
                for(const k of ['kills','damage'])if(h[k]!==undefined&&(!finite(h[k])||h[k]<0||h[k]>1e12))return fail();
                p.heroes[cls]={xp:migrateLegacyXp9(h.xp),ranks:{[baseSkill(cls)]:1},kills:Math.floor(h.kills||0),damage:Math.floor(h.damage||0)};
            }
            p.migrated=true;
        }
        p.tutorial = [4,5,6,7,8,9,10,11,12,13].includes(raw.revision) && !!raw.tutorial;
    }
    for (const cls of CLASS_IDS) {
        if (Array.isArray(raw.loadouts?.[cls]))
            p.loadouts[cls] = raw.loadouts[cls].filter((id: unknown) => typeof id === 'string' && (id === '' || Object.prototype.hasOwnProperty.call(SKILLS, id) && SKILLS[id].cls === cls)).slice(0, 4);
        if (finite(raw.tuning?.[cls]))
            p.tuning[cls] = Math.max(0, Math.min(1, raw.tuning[cls]));
        sanitizeLoadout(p, cls);
    }
    if (object(raw.settings)) {
        const s = raw.settings;
        for (const k of ['sound', 'assist', 'shake'] as const)
            if (typeof s[k] === 'boolean')
                p.settings[k] = s[k];
        if (finite(s.volume))
            p.settings.volume = Math.max(0, Math.min(1, s.volume));
        if (['high', 'low'].includes(s.quality))
            p.settings.quality = s.quality;
        if (['explorer','story','normal','veteran','nightmare'].includes(s.difficulty))
            p.settings.difficulty = s.difficulty;
        if (['auto','landscape','portrait'].includes(s.orientation))
            p.settings.orientation = s.orientation;
        if (finite(s.speed))
            p.settings.speed = playback(s.speed);
        if (finite(s.playerSpeed))
            p.settings.playerSpeed = playback(s.playerSpeed);
    }
    p.settings.music = false;
    if (finite(raw.lastStage))
        p.lastStage = clampInt(raw.lastStage, 1, 40);
    p.mapNode = legacy ? p.lastStage : finite(raw.mapNode) ? clampInt(raw.mapNode, 1, 40) : 1;
    if (!isOpen(p, p.mapNode))
        p.mapNode = 1;
    if (!legacy && [4,5,6,7,8,9,10,11,12,13].includes(raw.revision) && raw.saved) {
        p.saved = validBattle(raw.saved,raw.revision<=10,raw.revision>10&&raw.revision<=12);
        if (p.saved.mode === 'campaign')
            p.heroes = copy(p.saved.heroes);
        for (const cls of CLASS_IDS)
            sanitizeLoadout(p, cls);
        p.saved = upgradeBattle(p.saved, p);
    }
    return p;
}
function clampInt(n: number, a: number, b: number) { return Math.max(a, Math.min(b, Math.floor(n))); }
export class Storage {
    private db: IDBDatabase | null = null;
    warning = '';
    private chain = Promise.resolve();
    private revision = Date.now();
    async open() { try {
        this.db = await new Promise<IDBDatabase>((resolve, reject) => { const req = indexedDB.open('falling-star-company', 1); const timer = setTimeout(() => reject(new Error('timeout')), 1800); req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('saves'))
            req.result.createObjectStore('saves'); }; req.onsuccess = () => { clearTimeout(timer); resolve(req.result); }; req.onerror = () => { clearTimeout(timer); reject(req.error); }; req.onblocked = () => { clearTimeout(timer); reject(new Error('blocked')); }; });
    }
    catch {
        this.db = null;
    } }
    async load(): Promise<Profile> {
        await this.open();
        const candidates: {
            stamp: number;
            profile: unknown;
            legacy?: boolean;
        }[] = [];
        for (const key of [KEY, BACK, OLD, OLD + '.backup'])
            try {
                const str = localStorage.getItem(key);
                if (str) {
                    const v = JSON.parse(str);
                    candidates.push({ ...v, legacy: key.startsWith(OLD) });
                }
            }
            catch { }
        if (this.db)
            for (const key of ['current-rpg', 'current'])
                try {
                    const obj = await new Promise<any>((resolve, reject) => { const r = this.db!.transaction('saves').objectStore('saves').get(key); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
                    if (obj)
                        candidates.push({ ...obj, legacy: key === 'current' });
                }
                catch { }
        candidates.sort((a, b) => Number(a.legacy) - Number(b.legacy) || (b.stamp || 0) - (a.stamp || 0));
        for (const c of candidates)
            try {
                const p = validate(c.profile);
                this.revision = Math.max(Date.now(), c.stamp || 0);
                return p;
            }
            catch {
                this.warning = '저장 기록의 정상 백업을 확인했습니다.';
            }
        if (candidates.length)
            this.warning = '저장 기록을 읽지 못했습니다. 백업 파일을 가져와 주세요.';
        return defaults();
    }
    save(profile: Profile) {
        const envelope = { stamp: Math.max(Date.now(), ++this.revision), profile: copy(profile) };
        this.revision = envelope.stamp;
        let localOK = false;
        try {
            const old = localStorage.getItem(KEY);
            if (old) {
                try {
                    validate(JSON.parse(old).profile);
                    localStorage.setItem(BACK, old);
                }
                catch { }
            }
            localStorage.setItem(KEY, JSON.stringify(envelope));
            localOK = true;
        }
        catch { }
        const db = this.db;
        this.chain = this.chain.catch(() => { }).then(async () => { if (db)
            try {
                await new Promise<void>((resolve, reject) => { const tx = db.transaction('saves', 'readwrite'); tx.objectStore('saves').put(envelope, 'current-rpg'); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); });
                return;
            }
            catch { } if (!localOK)
            this.warning = '자동 저장을 사용할 수 없습니다. 설정에서 세이브를 내보내세요.'; });
        return this.chain;
    }
    export(profile: Profile) { const blob = new Blob([JSON.stringify({ format: 'falling-star-company', edition: 'arcfall-9.2', exportedAt: new Date().toISOString(), profile }, null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'ARCFALL_save_' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
    async import(file: File) { if (file.size > 8000000)
        throw new Error('세이브 파일이 너무 큽니다.'); let raw; try {
        raw = JSON.parse(await file.text());
    }
    catch {
        throw new Error('JSON 세이브 파일을 선택해 주세요.');
    } return validate(raw.profile || raw); }
}
