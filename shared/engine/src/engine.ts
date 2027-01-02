import {searchBlock, beginSearch} from './searchMove';
import {CombatStance, grantStanceMovement, completeStanceMovement, movementCapacity, resolveCastSpec, shiftToSoul, usesSightVector, type CastSpec, type StanceCast} from './combatStance';
import {livePlan, arrival, PRECISION_RADIUS, precise, precisionFactor} from './planarFlight';
import {finishMonsterPatterns,validateMonsterPatterns,observeMonsterPattern,monsterPatternResponse,monsterTurn,prepareMonsterPattern,monsterActionCompleted,monsterMovementBudget,monsterSkillBlocked,recordMonsterSkill,clearMonsterCondition,monsterRedirect,monsterExposed,monsterHit,monsterPriorityTarget,monsterRound,tickMonsterPatterns,readyMonsterWarning,type MonsterWindup} from './monsterPatterns';
import {enemyEffectEligible,interruptEnemyEffect,validateEnemyEffects,observeEnemyEffectWarning,offerEnemyEffectResponses,enemyEffectActionCompleted,prepareEnemyEffect,resolveEnemyEffect,enemyEffectDamage,enemyEffectMovementBudget,tickEnemyEffects,clearEnemyEffects,releaseEnemySoftBind} from './enemyEffects';
import {wreckDamage, damageNearest} from './wreckDamage';
import {gearCapture, gearHas, gearBody, gearCanPay, gearPay, gearTurn, gearRegen, gearGuard, gearImpulse, gearAlly, gearState, gearCycle, gearStepMove, gearPreservesWood, gearSpreadLightness, gearTravelSpent, gearReturn, gearLandingRetreat, gearPass, gearTactical, gearDefend, gearJumpCost, gearJumpLanding, gearHighGround, gearReserveDiscount} from './equipmentCombat';
import {equipmentActor, equipmentParam, equipmentCast, equipmentManaCost, equipmentPrimary} from './equipment';
import {playerRangeSpeed,initializePlayerRange,flightRangeSpent,boundRushMotion,playerRangeApplies,PLAYER_LANTERN_RANGE} from './playerRange';
import {endPlayerFlight} from './playerRangeMechanics';
import {PASSIVE_SOUNDS,PLAYER_SKILL_AUDIO,type SkillAudioPhase,type SkillAudioSignal} from './skillAudioMap';
import {initializeKeeperRitual, keeperImpact, keeperEchoVelocity, beginKeeperRitual, tickKeeperRitual, keeperCastBusy, keeperActionCompleted, keeperBindingReplaced, keeperPressure, clearKeeperRitual} from './keeperRitual';
import {initializeDamageSequence,rollDamage} from './damageVariance';
import type {DamageOrigin} from './damageVariance';
import {enemyGroups, AUTOMATED_ACTOR, AUTOMATED_FLIGHT, AUTOMATED_GROUP, AUTOMATED_IDLE,
    AUTOMATED_PLANNING, AUTOMATED_SETTLE, AUTOMATED_THINKING, type EnemyAction, type AutomatedGroupEntry, type GroupEntryClock} from './groupTurn';
import {prioritizePlayerActors} from './turnOrder';
export {normalizePlayerTurnOrder,initializePlayerTurnOrder,DEFAULT_PLAYER_TURN_ORDER} from './turnOrder';
import {beastKind,beastLaneClear,beastReach,startBeastCast,tickBeasts} from './beastMelee';
import {captureEater,releaseEater,migrateEaters,eaterTuning} from './eaterMechanics';
import {waterfallSheet,insideWater,advanceWaterfall,ensureWaterfallBody} from './waterfallPhysics';
import {HERO_ARMOR_CAP,passiveTuning} from './passiveBalance';
import {environmentalLoss, ownerRegistered, healed, shielded, settled, controlled, projectileCredit, beginHit, endHit} from './contribution';
import {passiveCost,passivePower,waveCharge,freeSpirit,beginPlayerCast,recordWound,cleanupPassiveHistory} from './combatPassives';
import {armorLoss,attackLoss,weakOwner,applyLightness,applyPallor,addWeakness,bossLike,charms,clearEffects,dropHoist,extendCharms,finishActorEffects,hoist,plantGrave,renewCharm,rooted,roundEffects,stepEffects} from './skillEffects';
import {charmAffinity,GLEAN_LIGHTS,earthbindRule,enthrallRule,echoRule,gleanRule,gleanTime,sewWidth,soulShareOf,type SwordCut} from './skillRules';
import {finishPlanarWarrior,meleeSkill,guardPush,retireSkillState,cutByScreen,startWarriorCast,tickWarrior,stepWarrior,warriorPrediction,landBreach} from './warriorMechanics';
import {finishPlanarSkill, newSkill, redesignImpact, redesignStep, redesignPrediction, splitSeven, initRedesignCast, redrawDamage, redesignConditionBonuses, recordRedesignDamage, finishRedesign, tickRedesign, migrateEnemySkills, useGate, critProfile} from './skillMechanics';
import {terrainSurface, exposedSurface, SEAM_GAP} from './locomotion';
import {SUMMON_TUNING} from './summons';
import {launchEchoes, convergeAt, SOUL_SKILLS, stepConvergingSpirit} from './occultMechanics';
import {preparedShot} from './skillRedesignData';
import {SPIRIT_HP,SPIRIT_TURNS,SEW_TURNS,SEW_DRAW,MANIFEST_FORM_BONUS,MANIFEST_TURNS,BETRAY_TURNS} from './occultData';
import {makePhysics,environmentAt,changePhysics,duePhysics,advanceLinear,dragFor,validPhysicsPatch} from './physics';
import type {PhysicsPatch} from './physics';
import {multishotProfile, waveCount} from './projectileGrowth';
import {MAGE_AREA_SCALE,full3dAreaScale,fireGourdRadius} from './mageGeometry';
import {resolveGate} from './gateTravel';
import {migrateMovementBudget, movementBudget, ACTION_REVIEW_SECONDS, WORLD_ACTION_REVIEW_SECONDS, CHARGE_ACCELERATION, MAX_CHARGE_SECONDS, VOLLEY_INTERVAL, DIFFICULTIES, MANA_COST_MULTIPLIER, PLAYER_MAGE_DAMAGE_MULTIPLIER, PLAYER_MAGE_OFFENSE_BOOST, PLAYER_ARCHER_DAMAGE_MULTIPLIER} from './balance';
import { evaluateStageEnd } from './stageRules';
import type {Battle, Unit, Projectile, Skill, Side, Terrain, Vec, WorldPoint, Zone, Event} from './types';
import {SKILLS, STAGES, ENEMIES} from './data';
import {MONSTER_KINDS,hitZoneFor,livingKind,skillDelivery,type HitGeometry,type HitZoneResult} from './monsterKinds';
import {defenseForUnit,attackForHit,attackForSkill,calculateDamage,configureExistenceDefense,existenceContact,existenceDamageMultiplier,type ExistenceContact} from './existence';
import {lureStakeFor,lureStakeNear} from './totemBehavior';
import {targetOptions, tacticsLevel, smartAim, shotWorth, quickShotSteps, planEnemyLuresSteps, planEnemyMoveSteps, advanceEnemyMove, targetFor, chooseEnemyShotSteps, shotViable, flyingEnemy, knockbackFlyingEnemy, planWaitingFlights, FLY_MOVE_BUDGET} from './enemyAI';
import {STEP, clamp, rad, segRect, segmentProjectileTerrain, topAt, terrainSurfaces, terrainRectIntersects, dist, AIM_MIN, AIM_MAX} from './math';
import {groundY, makeUnit} from './world';
import {growthSteps, grantXP, applyLevelUp, recommendedLevel, equippedRank, passiveRank, skillDamageFactor, skillRankDamage, skillRadiusFactor, skillManaFactor, volleyCount, volleyDamage, knockbackResistance, ultimateUnlocked} from './progression';
const CURSES = new Set(['curseLight','curseBetray','curseDot','curseBind','curseChain','curseManifest','curseEnthrall','curseEarth']);
/** 줄지어 선 적을 훑는 혼령의 몸집 (약 0.3m). */
const WRAITH_RADIUS=34;
const SUMMONS = new Set(['summonLantern','summonGleaner','summonEcho','summonSew','summonEater']);
const BODY = new Set(['leap', 'slam', 'spin', 'dash', 'quake', 'guard', 'lift', 'recall', 'charge', 'vault', 'cataclysmCharge']);
const ARROWS = new Set(['recoveryArrow','executeArrow','poisonArrow','ringArrow','spinArrow','galeArrow','chainArrow','ironFlower','arrow', 'pierce', 'ricochet', 'triple', 'push', 'bind', 'break', 'sticky', 'pull', 'mark', 'rain', 'return', 'homing', 'windArrow', 'seekRain', 'seekChild', 'hunterBolt']);
const EATER_SIZE={h:96,r:36.8,growthPerHit:.14,maxGrowthHits:5};
// Authored pools follow their actual basin floor, so an elevated pool cannot shock actors below the cliff.
function waterFloor(w:Battle['waters'][number],x:number){
    if(!w.bottom?.length)return Infinity;
    const ps=w.bottom,nx=clamp(x,w.x,w.x+w.w);
    for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i];if(nx>=a.x&&nx<=b.x)return a.y+(b.y-a.y)*(nx-a.x)/(b.x-a.x||1);}
    return w.y+w.depth;
}
export interface Collision {
    /** 검막에 끊긴 자리. */
    screen?: NonNullable<import('./types').Battle['screens']>[number];
    keeperRitual?: 'seal'|'echo'|'connection';
    xyz?: import('./types').WorldPoint;
    worldSurface?: {kind:string;landable:boolean;normal:import('./types').WorldPoint;point:import('./types').WorldPoint};
    x: number;
    y: number;
    t: number;
    n: Vec;
    terrain?: Terrain;
    unit?: Unit;
    corpse?: Unit;
}
// The policy and ray receipt stay local to the enemy's new campaign battle.
type SmallRoost={v:1;kind:'east-rock-watch';revealed:boolean};
type ScaleTrialObservationEntry={kind:'resisted'|'weak';shot:number;owner:string;skill:string;round:number};
type ScaleTrialObservation={v:1;bodyShots:number[];weakShot?:number;queue:ScaleTrialObservationEntry[];presented?:string[]};
export interface Prediction {
    xyz?: Vec['xyz'];
    points: Vec[];
    x: number;
    y: number;
    unit?: string;
    terrain?: string;
    /** False when terrain identifies an earlier bounce rather than the endpoint. */
    terrainAtEnd?: boolean;
    closest: number;
    apex?: Vec;
}
/** Seconds an enemy shows its decided shot before releasing it. */
export const ENEMY_AIM_TELEGRAPH=.45;
export abstract class Engine {
    readonly stance = new CombatStance();
    previewCastSpec?: CastSpec;
    castSpecification(u:Unit,s:Skill,power=u.lastPower){
        return this.resolveSpecification(u,s,power,this.stance.snapshot(this.b,u,s)??undefined);
    }
    private resolveSpecification(u:Unit,s:Skill,power:number,stance?:StanceCast,player=equipmentActor(u)){
        const spec=resolveCastSpec(u,s,this.manaCost(s,u,power),stance,player);
        if(!spec.existence)return spec;
        const gear=gearCapture(u,s,0,this.grounded(u),gearCycle(this.b),gearTactical(this.b),this.spatialMajorMoved(u));
        if(!gear?.vector)return spec;
        const vector=stance?.id==='sight'&&usesSightVector(s)?shiftToSoul(gear.vector):gear.vector;
        return Object.freeze({...spec,existence:Object.freeze(vector)});
    }
    movementCapacity(u:Unit){return movementCapacity(u);}
    b: Battle;
    onEvent: (e: Event) => void;
    private counter = 0;
    private terrainBins = new Map<number, Terrain[]>();
    private terrainOrder = new Map<Terrain, number>();
    private indexedVersion = -1;
    private indexedCount = -1;
    private planningRemaining=Infinity;
    /** MONSTER-CORE A/B/C: the delivery and geometry of one damage event.
     * Delivery comes from the skill's semantics; the Full 3D engine adds the real contact point and incident direction. */
    hitGeometry(u:Unit,p:Projectile|undefined,source:Vec|undefined,direct:boolean,damageSource:string,attacker?:Unit,skill?:string):HitGeometry{
        const delivery=damageSource==='normal'?skillDelivery(SKILLS[skill||'']?.mode,direct):'none';
        if(delivery==='none')return {delivery};
        const from=attacker?{x:attacker.x,y:attacker.y-attacker.h*.5}:source;
        return {delivery,front:from?Math.sign(from.x-u.x||1)*u.facing:undefined,
            height:source?clamp((u.y-source.y)/Math.max(1,u.h),0,1):undefined,exposed:monsterExposed(this,u)};
    }
    hitZone(u:Unit,p:Projectile|undefined,source:Vec|undefined,direct:boolean,damageSource:string,attacker?:Unit,skill?:string):HitZoneResult{
        if(!u.monsterKind||!MONSTER_KINDS[u.monsterKind]?.zones)return {zone:'A',scale:1};
        return hitZoneFor(u,this.hitGeometry(u,p,source,direct,damageSource,attacker,skill));
    }
    /** Stage 3 ferry warden: the story notices two body shots, then a face (B) hit. */
    private observeScaleTrial(u:Unit,owner:Unit|undefined,p:Projectile|undefined,zone:HitZoneResult,actual:number){
        const b=this.b as Battle & {honroState?:{scaleTrialObservation?:ScaleTrialObservation}};
        const cast=b.cast, memory=b.honroState;
        if(u.monsterKind!=='naruWarden'||!p||!memory||actual<=0||!owner||owner.side!==0||owner.summoned||owner.enthrall||p.owner!==owner.id||p.child||p.secondary||p.autonomous||p.returning||p.body||p.followup||p.bounces||!cast||cast.owner!==p.owner||cast.skill!==p.skill||cast.shot!==p.shot||!Number.isSafeInteger(p.shot)||p.shot<=0)return;
        const s=memory.scaleTrialObservation??={v:1,bodyShots:[],queue:[]};
        if(s.v!==1||s.weakShot!==undefined)return;
        const receipt={shot:p.shot,owner:p.owner,skill:p.skill,round:b.round};
        if(zone.zone==='B'){
            s.weakShot=p.shot;
            if(!s.presented?.includes('resisted'))s.queue=s.queue.filter(entry=>entry.kind!=='resisted');
            s.queue.push({kind:'weak',...receipt});
            return;
        }
        if(zone.zone!=='C'||s.bodyShots.length>=2||s.bodyShots.includes(p.shot))return;
        s.bodyShots.push(p.shot);
        if(s.bodyShots.length===2)s.queue.push({kind:'resisted',...receipt});
    }
    /** Diagnostics: partial enemy plans discarded because the battle changed mid-search. */
    planRestarts=0;
    /** >0 while the enemy AI screens many candidate shots. Uniform-force HONRO projectiles
     * are integrated exactly by advanceLinear for any step, so screening uses 1/24 s swept
     * segments instead of 1/80 s; every shot is confirmed at full precision before firing. */
    aiCoarse=0;
    aiPredict(u:Unit,s:Skill,angle:number,power:number,target?:Unit){this.aiCoarse++;try{return this.predict(u,s,angle,power,target,false);}finally{this.aiCoarse--;}}
    *aiPredictSteps(u:Unit,s:Skill,angle:number,power:number,target?:Unit,coarse=true){
        return coarse?this.aiPredict(u,s,angle,power,target):this.predict(u,s,angle,power,target,false);
    }
    aiShotOpportunity?(u:Unit,s:Skill,target:Unit):number;
    private enemyPlanning=new Map<string,{key:ReturnType<Engine['planningKey']>;steps:Generator<void,void,unknown>}>();
    private lurePlanning?:Generator<void,boolean,unknown>;
    /** Runtime-only work budget; saves resume an unfinished decision from its input state. */
    planningBudget(ms?:number){this.planningRemaining=ms??Infinity;}
    /** Snapshot for AI planning. A partial plan is restarted only when the battle changes in
     * a way that can alter the decision (a unit moved > 24 px, hp/shield/focus/death changed,
     * wind, terrain broken). Exact coordinates and the RNG drift every frame (bodies settling on
     * slopes, effects) and used to throw the partial search away dozens of times per turn. */
    planningHead(actor=this.active){const b=this.b;return [actor?.id,b.round,b.sceneVersion,b.physics?.revision,b.wind,b.terrain.filter(t=>t.broken).length,b.units.length].join('|');}
    planningKey(actor=this.active){const b=this.b;return {head:this.planningHead(actor),
        units:b.units.map(u=>[u.x,u.y,`${Math.round(u.hp)}:${Math.round(u.shield)}:${Math.round(u.focus)}:${u.dead}`] as [number,number,string])};}
    planningStale(k:ReturnType<Engine['planningKey']>,actor=this.active){const n=this.planningKey(actor);if(n.head!==k.head)return true;
        return n.units.some((u,i)=>{const o=k.units[i];return !o||u[2]!==o[2]||Math.abs(u[0]-o[0])>24||Math.abs(u[1]-o[1])>24;});}
    private planningActor?:Unit;
    private groupPlanning=new WeakMap<Unit,'waiting'|'working'>();
    private planningYielded=new WeakSet<Unit>();
    planForActor<T>(u:Unit,run:()=>T):T {
        this.groupPlanning.delete(u);
        this.planningYielded.delete(u);
        const prior=this.planningActor;
        this.planningActor=u;
        try{return run();}finally{this.planningActor=prior;}
    }
    groupPlanningState(u:Unit){return this.groupPlanning.get(u);}
    private planningAvailable(){
        if(this.planningActor)this.groupPlanning.set(this.planningActor,this.planningRemaining>0?'working':'waiting');
        return this.planningRemaining>0;
    }
    continuePlanning<T>(steps:Generator<void,T,unknown>):IteratorResult<void,T>|undefined{
        if(!this.planningAvailable())return;
        const timed=Number.isFinite(this.planningRemaining);
        const limit=timed?256:4096;
        for(let count=0;count<limit&&this.planningRemaining>0;count++){
            const start=timed?performance.now():0,next=steps.next();
            if(this.planningActor)this.planningYielded.add(this.planningActor);
            if(timed)this.planningRemaining-=Math.max(0,performance.now()-start);
            if(next.done)return next;
        }
    }
    constructor(b: Battle, onEvent: (e: Event) => void = () => { }, fresh = false) { b.fields ??= []; b.physics ??= makePhysics(STAGES[b.stageId-1]?.physics); b.reviewDamage ??= {}; b.reviewLeft ??= 0; b.occultRevision ??= 1; this.b = b; validateEnemyEffects(b); validateMonsterPatterns(b); initializeKeeperRitual(b); if(b.phase!=='won'&&b.phase!=='lost')initializeDamageSequence(b); (globalThis as any).HonroQuestTargets?.migrate(b); ensureWaterfallBody(b); for(const u of b.units){migrateMovementBudget(u);migrateEnemySkills(u);configureExistenceDefense(b,u);retireSkillState(u);} this.onEvent = onEvent; migrateEaters(this); this.applyPhysicsCues(); if (fresh) {
        this.refreshActivation();
        this.refreshIntents();
    } for(const u of b.units)this.clearDisabledActor(u); }
    observeEnemyEffectWarning(ownerId:string,serial:number){return observeEnemyEffectWarning(this,ownerId,serial);}
    get active() { return this.b.units.find(u => u.id === this.b.active); }
    private unavailableActor(u?:Unit){return !u||u.dead||u.hp<=0||!!u.eaterCapturedBy;}
    /** Death/capture can interrupt locomotion between AI planning and its next step.
     * Also repair old snapshots without replaying damage, rewards or an action. */
    private clearDisabledActor(u:Unit){
        if(!this.unavailableActor(u))return false;
        delete u.aiMove;delete u.aiAim;delete u.moveTarget;delete u.platformDrop;delete u.meleeAction;delete u.beastAction;delete u.retreat;
        u.moving=0;u.jumping=false;u.airborne=false;u.vx=u.vy=0;
        if(u.equipmentState){delete u.equipmentState.motion;delete u.equipmentState.landingRetreat;}
        return true;
    }
    private waitingEnemyMoves(){return this.b.units.some(u=>!this.unavailableActor(u)&&(u.aiMove?.waitingFlight||u.aiMove?.lureStakeId!==undefined));}
    get stage() { return STAGES[this.b.stageId - 1]; }
    onAttackStart?: (actorId: string) => void;
    private audioContext:SkillAudioSignal|null=null;
    private audioOrigin(owner:string,skill:string,shot=this.b.shot,autonomous=false){const u=this.unit(owner),hero=u?.summoned?this.unit(u.summonOwner||''):u;if(!u||!hero||hero.side!==0||hero.enthrall||!PLAYER_SKILL_AUDIO[skill])return null;return{phase:'launch' as const,actor:owner,skill,rank:SKILLS[skill]?.basic?1:(hero.ranks?.[skill]??1),cast:`${this.b.session}:${owner}:${skill}:${shot}`,sourceKind:u.summonKind,autonomous:autonomous||!!u.summoned};}
    audioScope<T>(owner:string,skill:string,shot:number,fn:()=>T,autonomous=false):T{const prior=this.audioContext;this.audioContext=this.audioOrigin(owner,skill,shot,autonomous);try{return fn();}finally{this.audioContext=prior;}}
    skillSound(phase:SkillAudioPhase,owner?:string,skill?:string,shot?:number,target?:string,autonomous=false,material?:SkillAudioSignal['material'],detail?:Pick<SkillAudioSignal,'rank'|'strength'|'speed'|'point'|'targetKind'|'ordinal'|'state'>){const o=owner&&skill?this.audioOrigin(owner,skill,shot,autonomous):this.audioContext;if(o&&!(this as any).previewing)this.emit('sound',{name:'playerSkill',skillAudio:{...o,phase,target,material,...detail}});return !!o;}
    emit(type: Event['type'], e: Partial<Event> = {}) { if(type==='sound'&&this.audioContext&&!e.skillAudio&&!e.contactAudio&&!e.fieldAudio&&!['down','jump','turn','win','lose','dialogue','mukjongKeeper'].includes(e.name||''))return;this.onEvent({ type, ...e }); }
    abstract actionMarker(u: Unit, action: NonNullable<Event['action']>): void;
    fx(name: string, x: number, y: number, color: string, size = 50, text?: string, actorVisual?: import('./types').ActorVisualReceipt) {
        if(name==='text'&&text&&/^\+\d+(?:\.\d+)?$/.test(text))text='+'+Math.round(Number(text.slice(1)));
        if(actorVisual&&PASSIVE_SOUNDS[actorVisual.skill])this.fieldSound({
            phase:PASSIVE_SOUNDS[actorVisual.skill],actor:actorVisual.targetId,model:'',skill:actorVisual.skill
        });
        this.emit('fx', { name, x, y, color, size, text, ...(actorVisual?{actorVisual}:null) });
    }
    abstract presentHpHit(_target: Unit, _actual: number, _direct: boolean, _p?: Projectile, _source?: Vec): void;
    abstract eaterFoot(_u: Unit): {
    xyz: WorldPoint;
    support?: string;
} | undefined;
    abstract spatialEaterAllows(_eater: Unit, _u: Unit, _reach: number): boolean | undefined;
    abstract spatialEaterRelease(_u: Unit, _eater: Unit | undefined, _angle: number): boolean;
    message(text: string) { this.b.events.push(text); this.b.events = this.b.events.slice(-30); this.emit('message', { text }); }
    random() { let a = this.b.rng += 0x6D2B79F5; a = Math.imul(a ^ a >>> 15, 1 | a); a ^= a + Math.imul(a ^ a >>> 7, 61 | a); return ((a ^ a >>> 14) >>> 0) / 4294967296; }
    alive(side: Side) { return this.b.units.filter(u => u.side === side && !u.dead && u.hp > 0 && u.summonKind!=='eater' && !u.honroObjectiveTarget); }
    actors(side: Side) { return this.b.units.filter(u => u.side === side && !u.dead && u.hp > 0 && !u.eaterCapturedBy); }
    heroesAlive() { return this.actors(0).filter(u => !u.summoned&&!u.enthrall); }
    creditUnit(u?:Unit){ if(u)ownerRegistered(this.b,u);const owner=u?.summonOwner||u?.enthrall?.owner;return owner?(this.unit(owner)||u):u; }
    unit(id: string) { return this.b.units.find(u => u.id === id); }
    canAct() { return this.b.phase === 'aim' && this.b.side === 0 && !!this.active && !this.active.dead && !this.active.summoned && !this.active.enthrall && !this.active.acted && !this.active.equipmentState?.motion && !this.active.airborne && (!this.active.platformDrop||this.active.platformDrop.phase==='land'); }
    canSelect(id: string) { const u = this.unit(id); return !(this.b.phase !== 'aim' || (this.active?.retreat || this.active?.platformDrop && this.active.platformDrop.phase!=='land') || !u || u.side !== 0 || u.summoned || u.enthrall || u.dead || u.acted); }
    select(id: string) { if(!this.canSelect(id))return false; if(this.b.active!==id)this.stance.clear(); this.b.active = id; this.emit('change'); return true; }
    canAfford(s:Skill,u:Unit,power=u.lastPower){return gearCanPay(u,this.manaCost(s,u,power));}
    /** 장비와 경지까지 셈한 원래 비용. 만파의 웃돈과 잔혼의 무료는 뒤에 붙는다. */
    castCost(s: Skill, u: Unit, power=u.lastPower) { const rank=s.ultimate||s.basic?1:(u.ranks[s.id] || 1),scale=u.side===0?MANA_COST_MULTIPLIER:1,charge=meleeSkill(s)&&!['counterStance','lifeThrust'].includes(s.mode)?.75+.25*clamp(power,0,1):1; return equipmentManaCost(u,s,s.cost*skillManaFactor(rank)*scale*charge,gearReserveDiscount(this.b,u)); }
    manaCost(s: Skill, u: Unit, power=u.lastPower) { return passiveCost(u,s,this.castCost(s,u,power)); }
    noncombatWalk(){const b=this.b as Battle&{honroStage?:number;honroCustom?:boolean};return b.honroStage===19&&!b.honroCustom&&b.mode==='campaign';}
    searchReason(u=this.active){return searchBlock(this,u);}
    beginSearch(){const u=this.active;const reason=u?beginSearch(this,u):searchBlock(this,u);if(!reason){this.stance.clear(u);this.emit('change');this.emit('save');}return reason;}
    skillAllowed(s:Skill,u=this.active){return !this.noncombatWalk()&&!!u&&!monsterSkillBlocked(this.b,u,s);}
    monsterSkillReason(s:Skill,u=this.active){return u&&monsterSkillBlocked(this.b,u,s)?'그슨새의 봉인 · 이번 행동이 끝나면 해제':'';}
    observeMonsterPattern(id:string,serial:number){return observeMonsterPattern(this,id,serial);}
    finishMonsterPatterns(){finishMonsterPatterns(this);}
    cooldownLeft(u:Unit,skillId:string){const cap=SKILLS[skillId]?.cooldown;if(!cap)return 0;const raw=Math.max(0,(u.cooldowns?.[skillId]||0)-this.b.round);return Math.min(cap,raw);}
    effective(s: Skill, u: Unit) {
        // One skill-rank damage rule for every actor (MONSTER-CORE M2): a basic skill stays rank 1.
        const rank = s.basic?1:u.ranks[s.id] || 1;
        let speed = s.speed, damage = s.damage * u.attack * (1-attackLoss(this,u)) * skillRankDamage(s.id,rank), radius = s.radius;
        if (u.side === 0) {
            if(this.b.honroMonsterReworkRevision===1&&u.honroMonsterCondition?.kind==='weak')damage*=.88;
            radius *= skillRadiusFactor(rank)*full3dAreaScale(s.id);
            if (u.cls === 'mage' && !s.redesigned) {
                // Mage owns reach and area rather than precision: ~15% more ballistic range, wider AoE and +10% damage.
                speed *= 1.073;
                damage *= 1.10 * (.96 + u.tune * .20);
                radius *= 1.15 * (1.40 - u.tune * .25);
            }
            if (u.cls === 'archer') {
                speed *= 1.26 - u.tune * .14;
                if(!s.redesigned)damage *= 1.12 + u.tune * .12;
            }
            if (u.cls === 'knight' && BODY.has(s.mode))
                damage *= .9 + u.tune * .2;
        }
        // Scale newly cast player spells only. Existing projectiles/stakes retain their saved damage;
        // impact, reflections, secondary bursts and stake triggers must never apply this again.
        if(u.side===0&&u.cls==='mage'&&!u.summoned&&s.cls==='mage'&&s.redesigned&&!s.enemyOnly){
            damage*=PLAYER_MAGE_DAMAGE_MULTIPLIER;
            if(!(u as any).honroAlly&&!(u as any).honroCivilian&&!u.enthrall){damage*=PLAYER_MAGE_OFFENSE_BOOST;if(s.branch==='gourd')radius*=MAGE_AREA_SCALE;}
        }
        if(u.side===0&&u.cls==='archer'&&!u.summoned&&!u.enthrall&&s.cls==='archer'&&s.redesigned&&!s.enemyOnly&&!(u as any).honroAlly&&!(u as any).honroCivilian)
            damage*=PLAYER_ARCHER_DAMAGE_MULTIPLIER;
        damage*=passivePower(this,u,s,this.castCost(s,u));
        if(s.id==='M06')radius=fireGourdRadius(rank);
        if(s.martial&&u.side===0){if(s.branch==='rush'){damage*=1+passiveTuning(passiveRank(u,'SP01')).rushDamage;speed*=1+.015*passiveRank(u,'SP03');}if(s.branch==='blade')speed*=1+passiveTuning(passiveRank(u,'SP01')).bladeGeometry;}
        speed=playerRangeSpeed(u,s,speed);
        // Control effects apply after launch calibration, including tuned BODY casts.
        if (u.bound > 0 && BODY.has(s.mode))
            speed *= .72;
        const gear=equipmentCast(u,s.id);damage*=gear.damage;radius*=gear.radius;
        return { speed, damage, radius };
    }
    award(u: Unit, amount: number) {
        if((this.b as any).honroGrowth){(globalThis as any).HonroProgression.awardCombat(this,u,amount);return;}
        if (this.b.mode !== 'campaign' || u.side !== 0 || amount <= 0)
            return;
        const h = this.b.heroes[u.cls], xpBefore=h.xp, result = grantXP(h, amount);
        (globalThis as any).HonroClearReport?.grant(this.b,u.cls,xpBefore,h.xp,'combat');
        if (!result.actual)
            return;
        this.emit('xp', { cls: u.cls, value: result.actual });
        const growth=applyLevelUp(u,h,result.before);
        if(growth?.alive){
            this.emit('level',{cls:u.cls,targetId:u.id,previousLevel:result.before,value:result.after});
            this.emit('sound',{name:'heal'});
        }
    }
    /** A living person at the last hit point leaves the fight alive: reward once, no turn, no side. */
    subdue(u?:Unit,source?:Unit):boolean{
        const v=u as (Unit&{honroNonlethal?:boolean;honroSubdued?:boolean})|undefined;
        if(!v?.honroNonlethal||v.hp>1||v.dead||v.honroSubdued)return false;
        this.rewardKill(v,source);
        this.clearDisabledActor(v);delete v.honroMonsterWindup;delete v.enemyEffectCast;
        Object.assign(v,{honroSubdued:true,side:2,fixed:true,acted:true,tvStance:'Kneel'});
        this.b.queue=this.b.queue.filter(id=>id!==v.id);
        this.message(`${v.name} 제압`);this.emit('change');return true;
    }
    rewardKill(u: Unit, killer?: Unit) {
        if((this.b as any).honroGrowth){(globalThis as any).HonroProgression.defeat(this,u,killer);return;}
        if (u.killRewarded || u.side !== 1 || this.b.mode !== 'campaign')
            return;
        u.killRewarded = true;
        const entries = Object.entries(u.damageBy).filter(([id, d]) => d > 0 && this.unit(id)?.side === 0);
        if (!entries.length && killer?.side === 0)
            entries.push([killer.id, 1]);
        const bonus = 60 + u.level * 14 + (u.boss ? 260 + u.level * 25 : 0), total = entries.reduce((sum, [, d]) => sum + d, 0);
        for (const [id, d] of entries) {
            const p = this.unit(id)!;
            const share = killer?.side === 0 ? (p.id === killer.id ? .70 : 0) + .30 * d / total : d / total;
            this.award(p, bonus * share);
        }
        if (killer?.side === 0)
            this.b.heroes[killer.cls].kills++;
    }
    private smallRoost(u:Unit):SmallRoost|undefined{
        const b=this.b as Battle & {honroStage?:number;honroCanonical?:boolean;honroCustom?:boolean;honroMapOrigin?:string};
        if(b.honroStage!==6||!b.honroCanonical||b.honroCustom||b.honroMapOrigin!=='campaign'||b.mode!=='campaign'||u.id!=='foe-7'||u.side!==1||u.dead||u.hp<=0||!u.fixed||u.summoned||u.enthrall)return;
        const actor=u as Unit & {honroType?:string;honroSmallRoost?:SmallRoost};
        const watch=actor.honroSmallRoost;
        if(actor.honroType==='bat'&&watch?.v===1&&watch.kind==='east-rock-watch'&&typeof watch.revealed==='boolean')return watch;
    }
    smallRoostHolding(u:Unit){return this.smallRoost(u)?.revealed===false;}
    private revealSmallRoost(u:Unit){
        const watch=this.smallRoost(u);
        if(watch&&!watch.revealed){watch.revealed=true;u.awake=true;}
    }
    refreshActivation() {
        const allies = (this.b as any).honroStage?this.b.units.filter(v=>!v.dead&&(v.side===0||(v as any).honroAlly)):this.actors(0);
        const act5=(globalThis as any).HonroAct5;
        const wake = new Set<number>();
        for (const e of this.actors(1))
            if ((act5?.wakeEligible(this.b,e,allies,1600)??allies.some(p => Math.hypot(p.x - e.x, (p.y - e.y) * .72) < 1600)) || e.aggroUntil >= this.b.round)
                wake.add(e.group);
        for (const e of this.actors(1))
            if (wake.has(e.group)) {
                e.awake = true;
            }
        // The far bat can be group-awake while actually still in its roost.
        // A controllable ally on an exposed lane or a damaging hit reveals it.
        const bat=(this.b as Battle & {honroStage?:number}).honroStage===6?this.b.units.find(u=>u.id==='foe-7'):undefined;
        if(bat&&this.smallRoostHolding(bat)){
            const from={x:bat.x,y:bat.y-bat.h*.5};
            const exposed=this.heroesAlive().some(u=>{
                const to={x:u.x,y:u.y-u.h*.5};
                return Math.abs(from.y-to.y)<=360&&Math.hypot(from.x-to.x,from.y-to.y)<=720&&this.grounded(u)&&this.contactSurface(u.x,u.y-4,u.y+5)?.t.id==='bridge-east'&&!this.projectileCollision(from,to,2,bat.id,[],false);
            });
            if(exposed)this.revealSmallRoost(bat);
        }
    }
    combatEnemies() {
        const allies = (this.b as any).honroStage?this.b.units.filter(v=>!v.dead&&(v.side===0||(v as any).honroAlly)):this.actors(0);
        const act5=(globalThis as any).HonroAct5;
        return this.actors(1).filter(e => !e.summoned && !e.honroObjectiveTarget && !e.honroMonsterState?.mergedInto &&
            !e.honroMonsterState?.attachedTo && !this.smallRoostHolding(e) && e.awake && ((act5?.wakeEligible(this.b,e,allies,2300)??
                allies.some(p => Math.hypot(p.x - e.x, (p.y - e.y) * .7) < 2300)) || e.aggroUntil >= this.b.round));
    }
    cancelMovement() { for (const u of this.b.units)
        delete u.moveTarget; }
    campCheck() {
        if (this.b.mode !== 'campaign')
            return;
        for (const d of this.b.decor) {
            if (d.kind !== 'torch' || d.variant < 100)
                continue;
            const g = d.variant - 100, id = `camp:${g}`;
            if (this.b.awardIds.includes(id) || this.alive(1).some(u => u.group === g) || !this.actors(0).some(u => Math.hypot(u.x-d.x,u.y-d.y) < 230))
                continue;
            this.b.awardIds.push(id);
            for (const u of this.heroesAlive()) {
                const hpBefore=u.hp;u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * .30));healed(this.b,u,'',hpBefore);
                u.focus = Math.min(u.maxFocus, u.focus + Math.round(u.maxFocus * .45));
                this.fx('ring', u.x, u.y - u.h * .5, '#a9d9ae', 70);
                this.award(u, 24 + recommendedLevel(this.b.stageId) * 3);
            }
            this.message('야영지 확보');
            this.emit('sound', { name: 'heal' });
            this.emit('save');
        }
    }
    /** Player hold time is wall time: 480 world units/s of launch speed per second.
     * Preserve authored full-power reach, with a 5-second ceiling for future skills.
     * NPC/AI powers retain their established ballistic calibration. */
    chargeDuration(u: Unit, s: Skill) { return Math.min(MAX_CHARGE_SECONDS, 805 * this.effective(s, u).speed / CHARGE_ACCELERATION); }
    chargePower(u: Unit, s: Skill, seconds: number) { return clamp(seconds / Math.max(.001, this.chargeDuration(u, s)), 0, 1); }
    velocity(u: Unit, s: Skill, angle: number, power: number) { const charge=clamp(power,0,1),v = u.side===0&&!u.summoned ? CHARGE_ACCELERATION * this.chargeDuration(u,s) * charge : (270 + 535 * clamp(power,.08,1)) * this.effective(s,u).speed; return { vx: Math.cos(rad(angle)) * v, vy: -Math.sin(rad(angle)) * v }; }
    abstract origin(u: Unit, angle: number, body?:boolean): { x: number; y: number; };
    abstract projectileOrigin(u: Unit, skill: Skill, angle: number): {x:number;y:number};
    abstract arrowLaunches(s: Skill, rank: number, angle: number, followup?: boolean): {
    angle: number;
    altitudeOffset?: number;
    powerScale?: number;
}[];
    abstract initializeFlight(p: Projectile, u: Unit, s: Skill, angle: number, power: number, _altitudeOffset?: number): void;
    commitFlight(p:Projectile,q:Vec){
        p.x=q.x;p.y=q.y;
        if(p.xyz&&q.xyz)p.xyz={...p.xyz,...q.xyz};
    }
    flightContact(p:Projectile,h:Collision){}
    flightDistance(a:Vec,b:Vec){return Math.hypot(a.x-b.x,a.y-b.y);}
    abstract worldZoneAllows(u: Unit, z: Zone): boolean;
    abstract flightOffset(p: Projectile, q: Vec): Vec;
    flightLerp(a:Vec,b:Vec,t:number):Vec{
        return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,...(a.xyz&&b.xyz?
            {xyz:{x:a.xyz.x+(b.xyz.x-a.xyz.x)*t,y:a.xyz.y+(b.xyz.y-a.xyz.y)*t,z:a.xyz.z+(b.xyz.z-a.xyz.z)*t}}:{})};
    }
    abstract spatialEffectAllows(u: Unit, p: Projectile, r: number): boolean;
    abstract spatialMeleeAllows(owner: Unit, target: Unit): boolean;
    abstract spatialMeleeContact(_owner: Unit, _target: Unit, _range: number, _angle: number, _span: number): boolean | undefined;
    abstract spatialEchoLaunch(p: Projectile, goal: Vec): void;
    abstract spatialFrostAnchor(p: Projectile): Vec | undefined;
    abstract spatialFrostDistance(u: Unit, zone: Zone): number | undefined;
    abstract spatialPierceFinish(p: Projectile, radius: number, exclude?: string): boolean;
    abstract spatialMajorMoved(u: Unit): boolean;
    abstract spatialRushLanded(u: Unit, p: Projectile, _contact?: Collision): void;
    rushCanPush(u:Unit){return this.grounded(u);}
    abstract spatialHighGroundGap(p: Projectile, target: Unit): number | undefined;
    abstract spatialDistance(a: Unit, b: Unit): number | undefined;
    abstract spatialLinkClear(a: Unit, b: Unit): boolean;
    abstract spatialSummonWalk(u: Unit, target: Unit, stop: number, dt: number, reach?: number): boolean | undefined;
    abstract spatialSummonDrift(u: Unit, x: number, y: number): boolean | undefined;
    abstract placeWorldActor(_u: Unit, _at: Vec, _teleport?: boolean): boolean;
    abstract spatialDefendLink(a: Unit, b: Unit): boolean;
    abstract spatialEarthSupport(u: Unit): Vec['xyz'];
    abstract spatialEarthPullAllowed(u: Unit, anchor: Vec): boolean;
    spatialCurseContains(t:Unit,at:Vec,r:number,direct?:Unit){return Math.hypot(t.x-at.x,t.y-t.h*.5-at.y)<r+t.r;}
    /** 벼랑 아래로 떨어지는 몸은 거둘 수 없다. */
    spatialRests(_u: Unit){return true;}
    abstract spatialStakeDistance(u: Unit, stake: NonNullable<Battle['stakes']>[number], _reach?: number): number | undefined;
    abstract spatialContainment(u: Unit, stake: NonNullable<Battle['stakes']>[number], reach: number, wasInside: boolean): {
    distance: number;
    eligible: boolean;
} | null;
    abstract spatialContainmentImpulse(_u: Unit, _stake: NonNullable<Battle['stakes']>[number], _existence?: ExistenceContact): boolean;
    abstract spatialStakeAbove(u: Unit, stake: NonNullable<Battle['stakes']>[number]): boolean;
    abstract spatialCrescentSweep(p: Projectile, target: Unit, a: Vec, b: Vec): Collision | null | undefined;
    abstract spatialRushSweep(p: Projectile, target: Unit, a: Vec, b: Vec): Collision | null | undefined;
    abstract spatialRushContact(u: Unit, target: Unit, a: Vec, b: Vec): Collision | null;
    abstract spatialBladePanel(p: Projectile, at: Vec, velocity?: {
    x: number;
    y: number;
    z: number;
}): boolean;
    abstract spatialArrowShock(p: Projectile, hit: Collision): boolean;
    abstract spatialChainArrow(p: Projectile): boolean;
    abstract spatialFragment(p: Projectile, child: Projectile): void;
    abstract spatialThunder(p: Projectile, reach: number, factor: number): boolean;
    abstract spatialConvergenceCurve(p: Projectile, curve: NonNullable<Projectile['curve']>, index: number, count: number): { start: Vec; spread: Vec; control: Vec; goal: Vec; duration: number; delay?: number; outwardRatio?: number; };
    abstract spatialConvergencePoint(curve: NonNullable<Projectile['curve']>, age: number): Vec | undefined;
    spatialArcInterrupt(target:Unit,p:Projectile,amount:number){
        if(!p.secondary&&!p.autonomous)interruptEnemyEffect(this,target,p.owner,true,p,amount);
    }
    abstract preciseWorld(p: Projectile, target: Unit): boolean;
    flightPoint(p:Projectile):Vec{
        return p.xyz?{x:p.x,y:p.y,xyz:{x:p.xyz.x,y:p.xyz.y,z:p.xyz.z}}:{x:p.x,y:p.y};
    }
    /** Data-only environmental patch; renderer cache and all future substeps see it immediately. */
    setEnvironment(patch:PhysicsPatch){if(!validPhysicsPatch(patch))throw new Error('Invalid physics patch');this.b.physics??=makePhysics();changePhysics(this.b.physics,patch);this.emit('change');}
    private applyPhysicsCues(){const env=this.b.physics??(this.b.physics=makePhysics());for(const c of duePhysics(env,this.b.round)){this.setEnvironment(c.patch);env.applied.push(c.id);this.message(`환경 변화 · ${c.id}`);}}
    forceSample(p:{x:number;y:number;wind:number;gravityScale?:number;drag?:number;skill?:string;mode?:string},env=environmentAt(this.b.physics??(this.b.physics=makePhysics()),p.x,p.y),drag=p.drag){
        const q=p.gravityScale??1;
        let gx=env.gravity.x*q+this.b.wind*p.wind*5.2,gy=env.gravity.y*q;
        for(const d of this.b.drafts)if(p.x>d.x&&p.x<d.x+d.w&&p.y>d.y&&p.y<d.y+d.h&&(!d.device||((globalThis as any).HonroQuestTargets?.records(this.b)||this.b.terrain).some((t:Terrain)=>t.id===d.device&&!t.broken)))gy-=d.force;
        for(const f of this.b.fields){if(f.kind==='storm')continue;const dx=f.x-p.x,dy=f.y-p.y,d=Math.hypot(dx,dy);if(d>=f.radius||d<1)continue;const a=(f.kind==='repulsor'?-1:1)*f.strength*Math.sin(Math.PI*d/f.radius);gx+=dx/d*a;gy+=dy/d*a;}
        const skill=p.skill?SKILLS[p.skill]:undefined,k=(drag??(skill?dragFor(skill,p.mode):0))*env.dragScale;
        // Linear drag acts relative to local air flow; wind acceleration keeps the established aiming convention.
        return {x:gx+k*env.flow.x,y:gy+k*env.flow.y,k};
    }
    acceleration(p:{x:number;y:number;wind:number;gravityScale?:number;vx?:number;vy?:number;drag?:number;skill?:string;mode?:string}){const a=this.forceSample(p);return{x:a.x-a.k*(p.vx||0),y:a.y-a.k*(p.vy||0)};}
    inWaterfall(p:{x:number;y:number}){return insideWater(waterfallSheet(this.b),p);}
    advanceProjectile(p:{x:number;y:number;wind:number;vx:number;vy:number;gravityScale?:number;drag?:number;skill?:string;mode?:string;body?:boolean;flightRange?:Projectile['flightRange'];equipment?:Projectile['equipment'];xyz?:Projectile['xyz']},dt:number):{x:number;y:number;vx:number;vy:number;waterEntered:boolean;xyz?:Projectile['xyz']}{
        // Story-local projectile forces share this path with every prediction.
        // They never enter body/environment physics or alter collision geometry.
        const a=this.forceSample(p),story=(globalThis as any).HonroBellAnomaly?.force(this.b,p);
        if(story){a.x+=story.x;a.y+=story.y;}
        const revisionForce=!p.body&&!BODY.has(p.mode||'')?(globalThis as any).HonroAct23V4?.projectileForce(this.b,p):null;
        if(revisionForce){a.x+=revisionForce.x;a.y+=revisionForce.y;}
        const air=(q:{x:number;y:number;vx:number;vy:number},step:number)=>advanceLinear(q.x,q.y,q.vx,q.vy,a.x,a.y,a.k,step);
        const water=!p.body&&!BODY.has(p.mode||'')?waterfallSheet(this.b):undefined;
        const motion=water?advanceWaterfall(p,dt,water,air):{...air(p,dt),waterEntered:false,waterEntryPoint:undefined};const result={...motion,...boundRushMotion(p,motion)},gear=p.equipment;
        if(gear?.travelMax!==undefined){const remaining=Math.max(0,gear.travelMax-(gear.travelled||0)),step=Math.hypot(result.x-p.x,result.y-p.y);if(step>remaining){result.x=p.x+(result.x-p.x)*remaining/step;result.y=p.y+(result.y-p.y)*remaining/step;}}
        return result;
    }
    private waterEntry(p:Projectile,m:{waterEntered:boolean;waterEntryPoint?:Vec}){
        if(m.waterEntered&&!p.waterfallTouched){p.waterfallTouched=true;const at=m.waterEntryPoint||p;this.fx('ring',at.x,at.y,'#c8e1d9',22);this.fx('spark',at.x,at.y,'#9fcbd0',16);}
    }
    /** Invalidate the live collision broad phase after moving a separately rendered
     * terrain object. Static visible edits must still advance sceneVersion;
     * callers must update the full shape. The cache is transient. */
    invalidateTerrainCollisionIndex(){this.indexedVersion=-1;this.indexedCount=-1;}
    // Uniform broad phase: a large field need not scan every distant ground piece for each flight substep.
    collisionTerrain(a: Vec, c: Vec, r: number) {
        if (this.indexedVersion !== this.b.sceneVersion || this.indexedCount !== this.b.terrain.length) {
            this.terrainBins.clear();
            this.terrainOrder.clear();
            this.b.terrain.forEach((t, i) => { this.terrainOrder.set(t, i); if (t.broken)
                return; for (let k = Math.floor(t.x / 320); k <= Math.floor((t.x + t.w) / 320); k++) {
                const bin = this.terrainBins.get(k);
                if (bin)
                    bin.push(t);
                else
                    this.terrainBins.set(k, [t]);
            } });
            this.indexedVersion = this.b.sceneVersion;
            this.indexedCount = this.b.terrain.length;
        }
        const lo = Math.floor((Math.min(a.x, c.x) - r) / 320), hi = Math.floor((Math.max(a.x, c.x) + r) / 320);
        if (lo === hi)
            return this.terrainBins.get(lo) || [];
        const found = new Set<Terrain>();
        for (let k = lo; k <= hi; k++)
            for (const t of this.terrainBins.get(k) || [])
                found.add(t);
        return [...found].sort((a, b) => this.terrainOrder.get(a)! - this.terrainOrder.get(b)!);
    }
    abstract damageAim(u: Unit, fraction?: number): Vec;
    damageGeometry(u:Unit){return wreckDamage(this.b,u);}
    abstract damageSweep(u: Unit, a: Vec, z: Vec, r: number): {
    t: number;
    n: Vec;
    xyz?: import('./types').WorldPoint;
} | null;
    abstract damageDistance(u: Unit, p: Vec): number;
    abstract collision(a: Vec, c: Vec, r: number, owner: string, hit?: string[], units?: boolean, skip?: string[], terrain?: boolean, projectile?: boolean, attack?: Projectile): Collision | null;
    abstract bodyFlightCollision(u: Unit, a: Vec, b: Vec, _attack?: Projectile): Collision | null;
    /** All flying weapons, their children and previews share this policy. No saved state. */
    projectileCollision(a: Vec, c: Vec, r: number, owner: string, hit: string[] = [], units = true, skip: string[] = [], terrain = true, attack?:Projectile): Collision | null {
        return this.collision(a,c,r,owner,hit,units,skip,terrain,true,attack || ('owner' in a ? a as Projectile : undefined));
    }
    predict(u: Unit, skill: Skill, angle: number, power: number, target?: Unit, collect = true, ignoreUnits = false, _elevation?:number, _spec?:CastSpec): Prediction {
        if(this.noncombatWalk())return {points:[],x:u.x,y:u.y,closest:99999};
        const martial=warriorPrediction(this,u,skill,angle,power);if(martial)return martial;
        // Screening plain/piercing arrows uses the shared force integrator below; the replay on a
        // cloned battle (exact chains/splits) is kept for the guide and the final confirmation.
        const screenArrow=this.aiCoarse>0&&(skill.mode==='arrow'||skill.mode==='pierce');
        const custom=screenArrow?null:redesignPrediction(this,u,skill,angle,power,false,ignoreUnits);if(custom)return custom;
        const body = BODY.has(skill.mode), origin = this.projectileOrigin(u, skill, angle), v = this.velocity(u, skill, angle, power);
        let x = origin.x, y = origin.y, vx = v.vx, vy = v.vy, apex = false, bounce = 0, pierce = 0, meteor = false, closest = 99999;
        // Physical aim previews obey the same coalition and attack-origin policy as live shots.
        const points: Vec[] = [], ignored: string[] = [], skips: string[] = [];
        let ap: Vec | undefined;
        // The ordinary force/collision predictor shares the immutable launch budget.
        // No battle clone, simulated fire, summon creation or damage during aiming.
        const rangeProbe={x,y,flightAge:0} as Projectile;
        if(skill.cls==='occultist')initializePlayerRange(rangeProbe,u,skill);
        const bounded=!!rangeProbe.flightRange;
        const dt = collect||bounded ? STEP : this.aiCoarse>0&&(skill.mode.startsWith('honro')||screenArrow)&&!this.b.fields.length&&!this.b.drafts.length&&!this.b.physics?.regions?.length ? 1 / 24 : 1 / 80, r = body ? u.r : ARROWS.has(skill.mode) ? 3 : 6;
        let age=0,keeperEchoUsed=false,predictionOwner=u.id;
        for (let i = 0; i < Math.ceil((skill.mode.startsWith('honro')?6:12.2) / dt); i++) {
            age+=dt;Object.assign(rangeProbe,{x,y,flightAge:age});
            if(flightRangeSpent(rangeProbe)){if(collect)points.push({x,y});return{points,x,y,closest,apex:ap};}
            const fuse=(skill.fuse??0)*(skill.mode==='phaseWraith'?(.55+power*1.05):1);
            if(fuse>0&&age>=fuse){if(collect)points.push({x,y});return {points,x,y,closest,apex:ap};}
            if(skill.mode==='homing'&&i*dt>.12&&!this.inWaterfall({x,y})){const v=this.steer(x,y,vx,vy,this.unit(predictionOwner)||u,dt,ignored);vx=v.vx;vy=v.vy;}
            const gravity=skill.gravity??1;
            const motion = this.advanceProjectile({ x, y, vx,vy,wind: meteor ? 0 : skill.wind, gravityScale:gravity,drag:dragFor(skill,meteor?'meteor':skill.mode),skill:skill.id,mode:skill.mode },dt);
            const prev=vy;vx=motion.vx;vy=motion.vy;
            if (!apex && prev < 0 && vy >= 0) {
                apex = true;
                ap = { x, y };
                if (skill.mode === 'slam') {
                    vx = 0;
                    vy = 600;
                }
                if (skill.mode === 'return') {
                    vx = -vx * .32;
                    vy = 80;
                }
                if (skill.mode === 'cluster' || skill.mode === 'rain' || skill.mode==='seekRain') {
                    vx *= .22;
                    vy = 100;
                }
            }
            const nx = motion.x, ny = motion.y;
            if (target)
                closest = Math.min(closest, Math.hypot(nx - this.damageAim(target).x, ny - (this.damageAim(target,.5).y)));
            const phase=skill.phase;
            let h = phase==='all' ? null : this.collision({ x, y }, { x: nx, y: ny }, meteor ? 22 : r, predictionOwner, ignored, !ignoreUnits&&!SUMMONS.has(skill.mode)&&skill.mode!=='charge'&&skill.mode!=='spin', skips, !body&&phase!=='terrain', !body,keeperEchoUsed?({body:false,mode:skill.mode,skill:skill.id,keeperReturned:true} as unknown as Projectile):undefined);
            if(body&&phase!=='all'&&phase!=='terrain'){const bodyHit=this.bodyFlightCollision(u,{x,y},{x:nx,y:ny});if(bodyHit&&(!h||bodyHit.t<h.t))h=bodyHit;}
            if (h) {
                if(h.keeperRitual==='echo'&&!keeperEchoUsed){const direction=(this.b as any).keeperRitual.zone.direction,v=keeperEchoVelocity({x:vx,y:vy},direction);vx=v.x;vy=v.y;x=h.x+direction*(r+12);y=h.y;predictionOwner=(this.b as any).keeperRitual.owner;ignored.length=0;keeperEchoUsed=true;if(collect)points.push({x,y});continue;}
                if ((skill.mode === 'bounce' || skill.mode === 'ricochet' || skill.mode === 'shieldthrow') && h.terrain && bounce === 0) {
                    const dot = vx * h.n.x + vy * h.n.y;
                    vx = (vx - 2 * dot * h.n.x) * .84;
                    vy = (vy - 2 * dot * h.n.y) * .84;
                    x = h.x + h.n.x * 3;
                    y = h.y + h.n.y * 3;
                    bounce++;
                    if (collect)
                        points.push({ x, y });
                    continue;
                }
                if (skill.mode === 'pierce' && pierce === 0 && (h.unit || h.terrain?.mat === 'wood')) {
                    pierce++;
                    if (h.unit)
                        ignored.push(h.unit.id);
                    if (h.terrain)
                        skips.push(h.terrain.id);
                    x = nx;
                    y = ny;
                    continue;
                }
                if (skill.mode === 'marker' && !meteor) {
                    meteor = true;
                    x = h.x;
                    y = Math.min(-170, h.y - 600);
                    vx = 0;
                    vy = 620;
                    if (collect)
                        points.push({ x: h.x, y: h.y });
                    continue;
                }
                if (collect)
                    points.push({x:h.x,y:h.y});
                return { points, x:h.x,y:h.y, unit:h.unit?.id,terrain:h.terrain?.id,closest,apex:ap };
            }
            x = nx;
            y = ny;
            if (collect && i % 3 === 0)
                points.push({ x, y });
            // Use the live projectile's removal bounds, including phase-through shots
            // which can leave the map without ever finding a terrain contact.
            if (y > this.b.height + 110 || x < -170 || x > this.b.width + 170 || y < -1700 || age > (skill.mode.startsWith('honro')?6:12)) {
                if(collect&&i%3!==0)points.push({x,y});
                break;
            }
        }
        return { points, x, y, closest, apex: ap };
    }
    /** Invert constant-force flight to seed aiming, then validate against the real trajectory.
     * Spatial fields, obstacles and special skills still use prediction and the bounded fallback. */
    shotSeeds(u:Unit,s:Skill,target:Unit,maxPower=1,dense=false){
        const speed=this.effective(s,u).speed,baseTime=Math.max(.12,Math.hypot(this.damageAim(target).x-u.x,this.damageAim(target,0).y-u.y)/((270+535*maxPower)*speed*.86));
        const gravity=s.gravity??1,seeds:{angle:number;power:number}[]=[];
        // Each factor is an exact ballistic solution with a different flight time (flat → lobbed).
        // The denser fan finds the gap between an ally in front and a low ceiling; each costs
        // one coarse screening prediction.
        for(const factor of dense?[1,1.2,.85,1.5,1.9,2.4,.7,1.1,1.35,1.7,2.15,2.7,3.1]:[1,1.2,.85,1.5,1.9,2.4]){
            const t=baseTime*factor;let angle=this.damageAim(target).x>=u.x?20:160,power=0;
            for(let i=0;i<3;i++){
                const o=this.origin(u,angle,BODY.has(s.mode)),a=this.forceSample({...o,wind:s.wind,gravityScale:gravity,drag:dragFor(s),skill:s.id});
                const k=a.k,F=k<1e-7?t:-Math.expm1(-k*t)/k,Q=k<1e-7?t*t*.5:(t-F)/k;
                const vx=(this.damageAim(target).x-o.x-a.x*Q)/F,vy=(this.damageAim(target,.52).y-o.y-a.y*Q)/F;
                angle=Math.atan2(-vy,vx)*180/Math.PI;if(angle< -90)angle+=360;
                power=(Math.hypot(vx,vy)/speed-270)/535;
            }
            if(angle>=AIM_MIN&&angle<=AIM_MAX&&power>=.08&&power<=maxPower)seeds.push({angle,power});
        }
        return seeds;
    }
    abstract bestShot(u: Unit, s: Skill, target: Unit, allowAllyTarget?:boolean, maxPower?:number): {angle:number;power:number;score:number};
    /** Conservative free-flight envelope for the ordinary HONRO enemy projectiles.
     * Reject only when no opposing body/blast can be reached at ANY launch angle.
     * Non-uniform forces and special player skills retain full prediction. */
    npcShotInReach(u:Unit,s:Skill,allowedTarget?:Unit,maxPower=1){
        if(!s.mode.startsWith('honro')||this.b.fields.length||this.b.drafts.length||this.b.physics?.regions?.length)return true;
        const eff=this.effective(s,u),o=this.origin(u,0),a=this.forceSample({...o,wind:s.wind,gravityScale:s.gravity??1,drag:dragFor(s),skill:s.id});
        if(a.k<0)return true;
        const speed=(270+535*maxPower)*eff.speed,reach=Math.abs(o.x-u.x),duration=6,step=.25;
        // Every continuous point lies within this distance of a sampled time.
        const margin=(speed+Math.hypot(a.x,a.y)*duration)*step*.5+7;
        const opponents=this.b.units.filter(v=>!v.dead&&!v.eaterCapturedBy&&(v.side!==u.side||v.id===allowedTarget?.id));
        for(let t=0;t<=duration;t+=step){
            const F=a.k<1e-7?t:-Math.expm1(-a.k*t)/a.k,Q=a.k<1e-7?t*t*.5:(t-F)/a.k;
            const x=u.x+a.x*Q,y=o.y+a.y*Q,r=reach+speed*F+eff.radius+margin;
            if(opponents.some(v=>Math.hypot(x-v.x,y-(v.y-v.h*.5))<=r+Math.hypot(v.r,v.h*.5)))return true;
        }
        return false;
    }
    abstract searchShot(u: Unit, s: Skill, target: Unit, allowAllyTarget?:boolean, maxPower?:number): Generator<void, {
    angle: number;
    power: number;
    score: number;
}, unknown>;
    fire(skillId:string,angle:number,power:number,ai=false,stanceCast?:StanceCast|null):boolean {
        const u=this.active;
        return !!u&&this.fireFor(u,skillId,angle,power,ai,undefined,stanceCast);
    }
    fireFor(u:Unit,skillId:string,angle:number,power:number,ai=false,target?:Unit,stanceCast?:StanceCast|null):boolean {
        if(this.noncombatWalk())return false;
        const shot=this.b.shot+1;
        return this.audioScope(u.id,skillId,shot,()=>{
            const ok=this.fireAction(u,skillId,angle,power,ai,target,stanceCast);
            if(ok&&!this.skillSound(skillId==='A10'?'status':'launch',u.id,skillId,shot,undefined,false,undefined,{strength:clamp(power,0,1)})&&!u.beastAction)
                this.actorSound(u,'attack',skillId);
            return ok;
        });
    }
    // Selection and release share the loadout and unlock checks. An equipped
    // skill may be selected for aiming before the actor can pay for a shot.
    selectableSkill(u:Unit,s:Skill,ai=false){
        return !!u&&!u.dead&&!u.retreat&&!u.search&&!!s&&!s.passive&&this.skillAllowed(s,u)&&
            !(s.enemyOnly&&u.side===0&&!ai)&&u.loadout.includes(s.id)&&
            (!s.ultimate||u.side!==0||this.b.mode==='practice'||ultimateUnlocked(this.b.heroes[u.cls],u.cls));
    }
    canFireSkill(u:Unit,s:Skill,power:number,ai=false){
        return this.selectableSkill(u,s,ai)&&(ai||this.canAct()&&this.grounded(u))&&
            !(this.cooldownLeft(u,s.id)>0)&&this.canAfford(s,u,power);
    }
    private fireAction(u: Unit, skillId: string, angle: number, power: number, ai: boolean,target?:Unit,stanceCast?:StanceCast|null): boolean {
        const b = this.b, s = SKILLS[skillId], action=this.groupAction(u);
        if (action && action.state!=='ready') return false;
        if (beastKind(u)) {
            target??=targetFor(this,u);
            if(!target||this.unavailableActor(target))return false;
        }
        if (!this.canFireSkill(u,s,power,ai)) return false;
        const intent=ai?null:this.stance.snapshot(b,u,s);
        if(!ai&&!this.stance.matches(intent,stanceCast)){
            this.message('태세가 바뀌었습니다. 다시 조준하세요.');
            return false;
        }
        const spec=this.previewCastSpec??this.resolveSpecification(u,s,power,intent??undefined,!ai&&equipmentActor(u));
        const modifiers=spec.stance;
        const storedSpec=modifiers||spec.life||spec.existence?spec:undefined;
        offerEnemyEffectResponses(this);monsterPatternResponse(this);
        delete u.platformDrop;delete u.moveTarget;
        u.moving = 0;
        const effective=this.effective(s,u);
        const e={...effective,damage:effective.damage*spec.effect,radius:effective.radius*spec.area};
        const gear=gearCapture(u,s,e.damage,this.grounded(u),gearCycle(b),gearTactical(b),this.spatialMajorMoved(u));
        const existenceAttack=spec.existence;
        const actualKiSpent=spec.ki;
        const before={width:waveCharge(u,s,this.castCost(s,u))?.width??1,free:freeSpirit(u,s)};
        const borrowed=u.equipmentState?.loanUsed;
        gearPay(u,actualKiSpent,gearTactical(b));
        if(!borrowed&&u.equipmentState?.loanUsed)this.actorSound(u,'ready','co_costly');
        if(spec.life){u.hp-=spec.life.hp;u.focus-=spec.life.substituteKi;}
        if(!ai)this.stance.accept(u,modifiers);
        u.cooldowns ??= {}; if(s.cooldown)u.cooldowns[skillId]=b.round+s.cooldown+1;
        u.angle = clamp(angle, AIM_MIN, AIM_MAX);
        u.lastPower = clamp(power, u.side===0&&!u.summoned?0:.08, 1);
        u.facing = Math.cos(rad(angle)) >= 0 ? 1 : -1;
        u.anim = 1;
        const shot=++b.shot;
        if(action){
            action.state='flight';
            action.shot=shot;
            action.shotDamage={};
        }else{
            b.phase='flight';
            b.turnAge=b.resolveAge=0;
            b.shotDamage={};
            b.reviewDamage={};
            b.reviewFocus=undefined;
        }
        recordMonsterSkill(this,u,skillId);
        (globalThis as any).HonroClearReport?.cast(b,u,skillId);
        b.shots += u.side === 0 ? 1 : 0;
        const damageRoll=rollDamage(b,s,u);
        if(beastKind(u))return startBeastCast(this,u,s,e.damage,target,damageRoll);
        const origin = this.projectileOrigin(u, s, u.angle);
        const attackSide=this.allegiance(u);
        const make = (a: number, damage = e.damage, child = false, altitudeOffset=0, powerScale=1) => { const origin=this.projectileOrigin(u,s,a),v = this.velocity(u, s, a, u.lastPower); const p: Projectile = { stanceCast:modifiers, castSpec:storedSpec, existenceAttack, equipment:gear?structuredClone(gear):undefined, damageRoll, attackSide, id: b.nextId++, skill: skillId, owner: u.id, side: u.side, x: origin.x, y: origin.y, vx: v.vx, vy: v.vy, prevVy: v.vy, age: 0, radius: BODY.has(s.mode) ? u.r : ARROWS.has(s.mode) ? 3 : s.mode === 'shieldthrow' ? 9 : 6, damage, blast: e.radius, wind: s.wind, mode: s.mode, color: s.color, bounces: 0, pierces: 0, apex: false, hit: [], phase: 0, body: BODY.has(s.mode), returnX: u.x, returnY: u.y, trail: [origin], child, rolled: 0, shot, emissions: 0, fieldHits: [], amplification: 1, launchX:origin.x,launchY:origin.y, repeatIndex:0,carry:[], skillRank:s.ultimate?1:(u.ranks[s.id]||1),drag:dragFor(s), gravityScale:s.gravity??1, phaseMode:s.phase, fuseAt:s.fuse? s.fuse*(s.mode==='phaseWraith'?(.55+u.lastPower*1.05):1):undefined }; initializePlayerRange(p,u,s);this.initializeFlight(p,u,s,a,powerScale===1?u.lastPower:clamp(u.lastPower*powerScale,0,1),altitudeOffset);projectileCredit(b,p,u);b.projectiles.push(p); return p; };
        if (s.mode === 'triple') {
            const plan=multishotProfile(s,u.ranks[s.id]||1)!;
            for(const {angle,altitudeOffset,powerScale} of this.arrowLaunches(s,plan.rank,u.angle))make(angle,e.damage*plan.damageScale,false,altitudeOffset,powerScale);
        }
        else if(s.mode==='twinCrescent'){const a=make(u.angle-4,e.damage,true),c=make(u.angle+4,e.damage,true);a.mode=c.mode='crescent';a.autonomous=c.autonomous=false;}
        else
            make(u.angle);
        const roots=b.projectiles.filter(p=>p.owner===u.id&&p.shot===shot);
        beginPlayerCast(this,u,s,roots,actualKiSpent,before);
        if(s.martial&&s.branch==='blade')for(const p of roots)p.sizeBoost=1+passiveTuning(passiveRank(u,'SP01')).bladeGeometry;
        if(SOUL_SKILLS.has(s.id)&&equipmentActor(u))launchEchoes(this,u,roots,actualKiSpent);
        initRedesignCast(this,s,u,actualKiSpent,storedSpec);startWarriorCast(this,s,u);
        const rank=passiveRank(u,'AP01');
        if(rank>0 && ARROWS.has(s.mode)){this.actionState(u).volley={template:JSON.parse(JSON.stringify(roots[s.mode==='triple'?Math.floor(roots.length/2):0])),remaining:volleyCount(rank)-1,elapsed:0,interval:VOLLEY_INTERVAL,index:0,angle:u.angle,power:u.lastPower};}
        if (BODY.has(s.mode)) {
            u.airborne = true;
            u.vx = u.vy = 0;
        }
        b.lastShots[u.id] = { angle: u.angle, power: u.lastPower, wind: b.wind, skill: skillId, path: [] };
        const bowShots=s.cls==='archer'?b.projectiles.filter(p=>p.owner===u.id&&p.shot===shot):[];
        if(!bowShots[Math.floor(bowShots.length/2)]?.launchObstruction)
            this.fx(s.redesigned?'spark':'rune', origin.x, origin.y, s.color, s.redesigned?10:30);
        this.message(`${u.name} · ${s.name}`);
        this.emit('change');
        this.emit('save');
        return true;
    }
    /** Movement is a locomotion state; jumping is not a weapon flight. */
    grounded(u: Unit) { return (!u.platformDrop||u.platformDrop.phase==='land') && !u.jumping && !u.airborne && Math.abs(u.vx) < 3 && Math.abs(u.vy) < 2 && !!this.contactSurface(u.x, u.y - 4, u.y + 5); }
    /** Exact exposed contact faces, including both sides of a synthetic seam.
     * A shared solid contact always wins over a coincident one-way platform. */
    private dropContacts(u:Unit){
        const support=this.contactSurface(u.x,u.y-4,u.y+5);
        if(!support)return [];
        const seam=!this.b.terrain.includes(support.t),contacts:{id:string;edge:number}[]=[];
        for(const t of this.collisionTerrain({x:u.x,y:u.y},{x:u.x,y:u.y},SEAM_GAP+1)){
            if(t.broken)continue;
            const x=clamp(u.x,t.x,t.x+t.w);
            if(Math.abs(x-u.x)>(seam?SEAM_GAP:1e-7))continue;
            for(const f of terrainSurfaces(t,x)){
                if(Math.abs(f.y-support.y)>(seam?3:.15)||!exposedSurface(this.b.terrain,t,x,f.y))continue;
                if(!t.oneWay)return [];
                contacts.push({id:t.id,edge:f.edge});
            }
        }
        return contacts;
    }
    /** The four Stage 40 rescued civilians can descend during their authored escort.
     * This does not change identity, AP or the active hero. True starts anticipation. */
    dropAct4Resident(u:Unit){
        const b=this.b as Battle&{honroAct4Preview?:number;honroCustom?:boolean;honroAct4Official?:number};
        const actor=u as Unit&{honroAct4Resident?:boolean;honroCivilian?:boolean};
        if(!actor||b.honroAct4Preview!==40||!(b.honroCustom||b.honroAct4Official===1)||b.phase==='won'||b.phase==='lost'
            ||!b.units.includes(actor)||actor.side!==2||!/^a4-rescue-[0-3]$/.test(actor.id)||actor.honroAct4Resident!==true||actor.honroCivilian!==true
            ||actor.dead||!(actor.hp>0)||actor.fixed||actor.summoned||actor.enthrall||actor.eaterCapturedBy||actor.carriedBy!==undefined||actor.summonFloating
            ||actor.equipmentState?.motion||actor.platformDrop||!this.grounded(actor)||!this.dropContacts(actor).length)return false;
        return this.beginPlatformDrop(actor);
    }
    private beginPlatformDrop(actor:Unit){
        delete actor.moveTarget;actor.moving=0;actor.landing=0;
        actor.platformDrop={phase:'prepare',elapsed:0,originY:actor.y,contacts:this.dropContacts(actor)};
        this.emit('change');this.emit('save');return true;
    }
    jumpCost(u:Unit){return gearJumpCost(this.b,u,Math.max(25,75-passiveRank(u,'SP03')*5));}
    abstract jump(u?:Unit): boolean;
    abstract walk(u: Unit, direction: number, dt: number, requireSupport?:boolean): boolean | undefined;
    useGate(){return useGate(this);}
    abstract gateCandidate(): (DamageOrigin & { xyz?: WorldPoint; normal?: WorldPoint; equipmentHealScale?: number; effectBoost?: number; id: number; skill: string; owner: string; side: Side; x: number; y: number; rank: number; damage: number; shot: number; active?: boolean; expires?: number; authoredPassage?: true; lastTriggerRound?: number; usedRounds?: Record<string, number>; inside?: string[]; crossed?: Record<string, string>; budgetTurns?: Record<string, string>; }) | undefined;
    /** Turn without spending movement or changing velocity; mirror elevation just
     * like walking, so the facing-relative aim controls keep the same muzzle pitch. */
    abstract face(direction: number): void;
    abstract gateResolution(u?:Unit): ReturnType<typeof resolveGate>;
    kineticMultiplier(p: Pick<Projectile, 'vx' | 'vy' | 'body'>, u: Unit) { const speed = Math.hypot(p.vx, p.vy); if (u.cls === 'archer')
        return clamp(.70+.60*Math.pow(speed/780,1.35),.70,1.90); if (u.cls === 'knight' && p.body)
        return clamp(.76 + .62 * Math.pow(speed / 720, 1.25), .80, 1.95); return 1; }
    stun(u: Unit,owner=this.b.active) { if (u.dead || u.eaterCapturedBy || u.side === 2)
        return; if (u.boss) {
        u.breaks = Math.max(u.breaks, 1);
        this.fx('text', u.x, u.y - u.h - 10, '#eedcba', 14, '강인함 · 방호 약화');
        return;
    } if ((u.stunUntil || 0) > this.b.round)
        return; (u as any).honroStunOwner=owner;u.stun = 1; u.stunUntil = this.b.round + 3; this.fx('rune', u.x, u.y - u.h - 6, '#f1d394', 25); }
    passFields(p: Projectile, a: Vec, b: Vec) { p.fieldHits ??= []; for (const f of this.b.fields) {
        if (f.kind !== 'storm' || p.fieldHits.includes(f.id))
            continue;
        const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((f.x - a.x) * dx + (f.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        if (Math.hypot(a.x + dx * t - f.x, a.y + dy * t - f.y) > f.radius)
            continue;
        p.fieldHits.push(f.id);
        const old = p.amplification || 1, next = Math.min(1.9, old * 1.30);
        p.damage *= next / old;
        p.amplification = next;
        this.fx('rune', p.x, p.y, '#e2d1ff', 32);
        this.fx('text', p.x, p.y - 24, '#dacbff', 13, '증폭');
    } }
    emitSubProjectiles(p: Projectile) {
        if(p.child||!['emberOrb','frostOrb','stormOrb'].includes(p.mode))return;
        const skill=SKILLS[p.skill],rank=p.skillRank||this.unit(p.owner)?.ranks[p.skill]||1,profile=multishotProfile(skill,rank)!;
        const interval=p.mode==='frostOrb'?.34:.40,desired=Math.min(8,Math.floor((p.age-.18)/interval)+1);
        if(desired<1||(p.emissions||0)>=desired||this.b.projectiles.length>=220)return;
        const wave=p.emissions||0;p.emissions=wave+1;const count=waveCount(skill,rank,wave);
        const spawn=(vx:number,vy:number,mode:string,factor:number,blast:number)=>{
            const child:Projectile={...p,id:this.b.nextId++,mode,vx,vy,prevVy:vy,damage:p.damage*factor*profile.damageScale,blast,radius:mode==='stormBolt'?5:4,age:0,child:true,autonomous:true,body:false,apex:true,emissions:99,fieldHits:[...(p.fieldHits||[])],hit:[],trail:[{x:p.x,y:p.y}],bounces:0,pierces:0,drag:dragFor(skill,mode),gravityScale:mode==='stormBolt'?0:1};this.b.projectiles.push(child);
        };
        if(p.mode==='emberOrb')for(let i=0;i<count;i++){const f=count<=1?0:(i/(count-1)-.5)*2;spawn(p.vx*.27+f*150*Math.sqrt(count/2),100+(i%2)*25,'blast',.36,45);}
        if(p.mode==='frostOrb')for(let i=0;i<count;i++){const a=wave*.64+i*2*Math.PI/count;spawn(Math.cos(a)*305+p.vx*.16,Math.sin(a)*305,'iceShard',.28,13);}
        if(p.mode==='stormOrb'){for(let i=0;i<count;i++){const x=(i-(count-1)/2)*150;spawn(x,1470,'stormBolt',.42,24);}this.fx('ring',p.x,p.y,'#d2c4ff',25);}
    }
    private splitRain(p:Projectile,_contact?:Collision){
        if(newSkill(p)&&p.skill==='A15'){splitSeven(this,p);return;}
        const s=SKILLS[p.skill],plan=multishotProfile(s,p.skillRank||this.unit(p.owner)?.ranks[p.skill]||1);if(!plan)return;
        this.fx('burst',p.x,p.y,p.color,70);this.fx('ring',p.x,p.y,p.color,65);this.emit('sound',{name:'split'});
        for(let i=0;i<plan.count;i++){
            const f=plan.count<=1?0:2*i/(plan.count-1)-1,scale=Math.sqrt(plan.count/plan.base),seeking=p.mode==='seekRain',rain=p.mode==='rain',vx=(rain?69:seeking?155:195)*f*scale+p.vx*(rain?.18:.2),vy=seeking?250:rain?175:60+Math.abs(f)*60,mode=seeking?'seekChild':rain?'arrow':'blast';
            const c:Projectile={...p,id:this.b.nextId++,mode,vx,vy,prevVy:vy,damage:p.damage*plan.damageScale,radius:rain||seeking?3:5,blast:rain||seeking?0:p.blast,age:0,apex:true,body:false,child:true,autonomous:true,hit:[],trail:[],phase:0,fieldHits:[...(p.fieldHits||[])],drag:dragFor(s,mode),gravityScale:1,hpxChildCount:plan.count};this.b.projectiles.push(c);
        }
        this.remove(p);
    }
    /** One cast, several scheduled releases. No recursive passive triggering or extra MP cost. */
    stepVolley(dt:number,state:Pick<Battle,'volley'>=this.b){
      const b=this.b,v=state.volley;if(!v)return;
      const u=this.unit(v.template.owner);
      if(!u||this.unavailableActor(u)||u.enthrall){delete state.volley;return;}
      v.elapsed+=dt;
      while(v.remaining>0&&v.elapsed+1e-8>=v.interval){v.elapsed-=v.interval;v.remaining--;v.index++;
        const sk=SKILLS[v.template.skill],launches=this.arrowLaunches(sk,v.template.skillRank||u.ranks[sk.id]||1,v.angle,true);
        for(const {angle,altitudeOffset,powerScale=1} of launches){const o=this.projectileOrigin(u,sk,angle),vel=this.velocity(u,sk,angle,v.power);const p:Projectile={...JSON.parse(JSON.stringify(v.template)),id:b.nextId++,x:o.x,y:o.y,...vel,prevVy:vel.vy,age:0,apex:false,hit:[],trail:[o],phase:0,bounces:0,pierces:0,emissions:0,rolled:0,fieldHits:[],amplification:1,damage:v.template.damage*volleyDamage(passiveRank(u,'AP01'),v.index),followup:true,autonomous:true,repeatIndex:v.index,launchX:o.x,launchY:o.y,carry:[]};p.visualPassiveRank = passiveRank(u, 'AP01');this.initializeFlight(p,u,sk,angle,powerScale===1?v.power:clamp(v.power*powerScale,0,1),altitudeOffset);b.projectiles.push(p);}
        u.anim=.6;this.fx('ring',u.x,u.y-u.h*.6,sk.color,20);if(!this.skillSound('launch',u.id,sk.id,v.template.shot,`volley:${v.index}`,true))this.emit('sound',{name:'arrow'});
      }
      if(v.remaining<=0)delete state.volley;
    }
    /** Current allegiance, including authored allies and controlled/summoned actors. Never rewrites saved sides. */
    allegiance(u:Unit,seen=new Set<string>()):Side {
      if(u.summonKind==='eater')return 1;
      if(seen.has(u.id))return u.side;seen.add(u.id);
      const id=u.enthrall?.owner||u.summonOwner,owner=id?this.unit(id):undefined;
      if(owner)return this.allegiance(owner,seen);
      return (u as any).honroAlly||(u as any).honroCivilian||u.id==='objective'?0:u.side;
    }
    /** Freeze the firing coalition: capture/release/death/removal must not rewrite a delayed attack. */
    attackSide(owner:string,p?:Partial<Projectile>):Side|undefined {
      if(p?.attackSide!==undefined)return p.attackSide;
      const actor=this.unit(owner);
      // Explicit compatibility for saved attacks predating attackSide. Their
      // actor/owner coalition remains authoritative, then the saved projectile side.
      return actor?this.allegiance(actor):p?.side??p?.honroReportSource?.side;
    }
    friendlyFireMultiplier(target:Unit,owner:string,p?:Partial<Projectile>){
      const side=this.attackSide(owner,p);
      return side!==undefined&&side!==2&&side===this.allegiance(target) ? .5 : 1;
    }
    /** Provenance is independent of damage ownership. Legacy continuations are recognized
     * from their structural flags, never a character or skill display name. */
    autonomousAttack(owner:string,p?:Partial<Projectile>){
      const actor=this.unit(owner);
      if(actor?.summoned||actor?.enthrall)return true;
      if(p?.autonomous!==undefined)return p.autonomous;
      // Old twin-crescent roots used child solely for their shared damage cap.
      // Their fixed, aimed crescent paths are not emitted automatic fragments.
      return !!(p?.secondary||p?.followup||p?.echoSource||(p?.mode==='chainArrow'&&(p.chain||0)>0)||(p?.child&&p.mode!=='crescent'));
    }
    /** This safety rule belongs to the player coalition, not hostile AI attacks.
     * A removed legacy owner uses the saved projectile side; unknown origins retain
     * their previous damage rules instead of silently dropping enemy damage. */
    protectedAutomaticAttack(owner:string,p?:Partial<Projectile>){
      const side=this.attackSide(owner,p);
      return side===0&&this.autonomousAttack(owner,p);
    }
    attackAllows(target:Unit,owner:string,p?:Partial<Projectile>){
      // 반향령은 소단 둘레의 혼불이라 조준·폭발에 맞지 않고 분혼의 몫만 진다.
      if(target.summonKind==='echo')return false;
      if(target.eaterCapturedBy||target.honroMonsterState?.mergedInto||p?.id!==undefined&&target.eaterReleasedProjectile===p.id)return false;
      if(this.unit(owner)?.summonKind==='eater')return false;
      // 2026-12-08: friendly damage is a player decision, not an allied AI accident.
      // Hero-owned fragments/volleys keep their hero source. An echo has a real
      // summon source even though the parent hero owns contribution and resources.
      if(this.attackSide(owner,p)===0&&equipmentActor(target)){
        const source=this.unit(owner);
        if(!equipmentActor(source)||p?.echoSource)return false;
      }
      return true;
    }
    spiritVisible(target:Unit,viewer:Unit|null|undefined=this.active,origin?:DamageOrigin){
        if(!target.spiritHidden||target.manifested||target.revealSpiritToParty)return true;
        if(equipmentActor(viewer)&&viewer?.cls==='occultist'){
            return origin?origin.stanceCast?.id==='sight':this.stance.current(viewer)?.id==='sight';
        }
        return !!viewer?.spiritSight||!!(viewer&&this.creditUnit(viewer)?.spiritSight);
    }
    playerSpiritVisible(target:Unit){
        const viewer=this.active;
        return this.spiritVisible(target,equipmentActor(viewer)?viewer:null);
    }
    /** Guidance remains enemy-only; directly aimed root shots retain friendly collision. */
    guidanceTarget(owner:Unit|undefined,target:Unit|undefined,includeAllies=false,origin?:DamageOrigin):boolean {
      if(!owner||!target||owner.id===target.id||target.dead||target.hp<=0||!!target.eaterCapturedBy||target.honroMonsterState?.mergedInto||owner.summonKind==='eater'||target.summonKind==='echo')return false;
      if(!includeAllies&&!this.spiritVisible(target,owner,origin))return false;
      const side=this.allegiance(owner),other=this.allegiance(target);
      return includeAllies||side!==2&&other!==2&&side!==other;
    }
    /** Bounded angular steering, with the same directional terrain check as the shot and no target teleportation. */
    steer(x:number,y:number,vx:number,vy:number,owner:Unit,dt:number,hit:string[]=[],child=false){
      const planar=!!(this.b as any).honroTopview;const range=(planar?(child?850:670):(child?360:300))+(owner.side===0?Math.max(0,(owner.ranks[child?'A15':'A13']||1)-1)*20:0);let target:Unit|undefined,best=range;
      for(const u of this.b.units){if(!this.guidanceTarget(owner,u)||hit.includes(u.id))continue;
        const d=Math.hypot(this.damageAim(u).x-x,this.damageAim(u).y-y);if(d>=best)continue;
        const blocked=this.projectileCollision({x,y},this.damageAim(u),1,owner.id,[],!!wreckDamage(this.b,u));if(blocked&&(!wreckDamage(this.b,u)||blocked.unit?.id!==u.id))continue;best=d;target=u;
      }
      if(!target)return {vx,vy};const turn=(planar?(child?7.2:5.4):1.75)+(owner.side===0?Math.max(0,(owner.ranks[child?'A15':'A13']||1)-1)*.05:0),a=Math.atan2(vy,vx),desired=Math.atan2(this.damageAim(target).y-y,this.damageAim(target).x-x),delta=Math.atan2(Math.sin(desired-a),Math.cos(desired-a)),angle=a+clamp(delta,-turn*dt,turn*dt),speed=Math.hypot(vx,vy);return {vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed};
    }
    carrySweep(p:Projectile,a:Vec,end:Vec){const owner=this.unit(p.owner);if(!owner)return; p.carry??=[];
      for(const u of this.b.units){if(u.dead||u.id===owner.id||!this.attackAllows(u,p.owner,p)||p.hit.includes(u.id))continue;
        const carryAllowed=u.side!==owner.side&&u.side!==2&&!u.fixed&&u.carriedBy===undefined;
        const contact=segRect(a,end,u.x-u.r,u.y-u.h,u.r*2,u.h,p.radius+5);if(!contact)continue;
        p.hit.push(u.id);this.hurt(u,p.damage,p.owner,true,p,{x:u.x,y:u.y-u.h*.5});this.fx('slash',u.x,u.y-u.h*.5,p.color,70);
        if(!u.dead&&carryAllowed){u.carriedBy=p.id;u.vx=u.vy=0;u.jumping=false;delete u.moveTarget;p.carry.push(u.id);}
      }
    }
    moveCarried(p:Projectile){const speed=Math.max(1,Math.hypot(p.vx,p.vy)),dx=p.vx/speed,dy=p.vy/speed;
      for(const id of [...(p.carry||[])]){const u=this.unit(id);if(!u||u.dead){if(u)delete u.carriedBy;p.carry=p.carry!.filter(x=>x!==id);continue;}
        const ahead=24+u.r,tx=p.x+dx*ahead,ty=p.y+u.h*.5+dy*ahead;
        const h=this.collision({x:u.x,y:u.y-u.h*.5},{x:tx,y:ty-u.h*.5},Math.min(u.r,14),u.id,[],false);
        if(h){delete u.carriedBy;p.carry=p.carry!.filter(x=>x!==id);this.impulse(u,dx*120,-65);continue;}
        u.x=tx;u.y=ty;u.vx=u.vy=0;u.hurt=Math.max(u.hurt,.12);
      }
    }
    releaseCarried(p:Projectile){for(const id of p.carry||[]){const u=this.unit(id);if(!u)continue;delete u.carriedBy;if(!u.dead){u.jumping=false;this.impulse(u,clamp(p.vx*.28,-240,240),-90);}}p.carry=[];}
    // Include seam neighbours and buried-surface occluders, preserving terrain order.
    surface(x:number,min=-1500,max=this.b.height+200){return terrainSurface(this.collisionTerrain({x,y:0},{x,y:0},3),x,min,max);}
    /** A landed body may stand/jump/fire on a steep top without making that
     * face a walkable route. Vertical walls and ceilings never supply support. */
    contactSurface(x:number,min:number,max:number){return terrainSurface(this.collisionTerrain({x,y:0},{x,y:0},3),x,min,max,Infinity);}
    item(kind: string) {
        if(this.active?.retreat||this.active?.search)return false;
        if (!this.canAct() || !this.b.items[kind])
            return false;
        const u = this.active!;
        if (kind === 'heal' && u.hp === u.maxHp) {
            this.message('이미 체력이 가득하다.');
            return false;
        }
        if (kind === 'focus' && u.focus >= u.maxFocus) {
            this.message('이미 집중력이 가득하다.');
            return false;
        }
        this.b.items[kind]--;
        const healBefore=u.hp,shieldBefore=u.shield;
        if (kind === 'heal')
            u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * .45));
        if (kind === 'focus')
            u.focus = Math.min(u.maxFocus, u.focus + Math.round(u.maxFocus * .60));
        if (kind === 'cleanse') {
            u.bound = u.breaks = u.mark = 0;releaseEnemySoftBind(u,2);clearMonsterCondition(this,u);
            u.hp = Math.min(u.maxHp, u.hp + 22);
        }
        if (kind === 'ward') {
            u.shield += Math.round(u.maxHp * .2);
            u.shieldUntil = this.b.teamEnds[1 - u.side] + 1;
        }
        this.fx('ring', u.x, u.y - u.h * .5, '#a9e3c2', 65);
        this.emit('sound', { name: 'heal' });
        healed(this.b,u,u.id,healBefore,'action:item');shielded(this.b,u,u.id,shieldBefore);
        this.message(`${u.name} · ${kind === 'heal' ? '회복약' : kind === 'focus' ? '마나 물약' : kind === 'ward' ? '방호 부적' : '정화약'} 사용`);
        this.finishAction();
        return true;
    }
    defendEquipment(u:Unit){gearDefend(this,u);}
    wait() { if (this.noncombatWalk() || !this.canAct() || this.active?.platformDrop && this.active.platformDrop.phase!=='land')
        return; const u = this.active!; if(u.retreat||u.search){this.finishAction(true);return;}const healBefore=u.hp,shieldBefore=u.shield; u.shield = Math.max(u.shield, Math.round(u.maxHp * .12)); u.shieldUntil = this.b.teamEnds[1] + 1; this.defendEquipment(u);this.actorSound(u,'defend'); u.focus = Math.min(u.maxFocus, u.focus + u.regen); if (!this.combatEnemies().length)
        u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * .12)); healed(this.b,u,u.id,healBefore,'action:defend');shielded(this.b,u,u.id,shieldBefore);this.message(`${u.name} · 방어하며 대기`); this.finishAction(); }
    projectileDamage(p?:Projectile){return !!p&&Number.isFinite(p.id)&&!p.body&&p.mode!=='stake';}
    abstract resolvedHit(_u: Unit, _owner: string, _skill: string, _direct: boolean, _attack?: Partial<Projectile>, _source?: Vec, _existence?: ExistenceContact): void;
    actorSound(u:Unit,phase:import('./fieldAudio').FieldSignal['phase'],skill?:string){
        this.fieldSound({actor:u.id,model:this.soundTarget(u),phase,skill,branch:u.cls});
    }
    fieldSound(event:import('./fieldAudio').FieldSignal){
        if(!(this as any).previewing)this.emit('sound',{name:'field',fieldAudio:event});
    }
    soundTarget(u:Unit){return u.summonKind??u.cls;}
    hurt(u:Unit,amount:number,owner:string,direct=false,p?:Projectile,source?:Vec,damageSource:'normal'|'effect'|'share'|'environment'|'eaterTransfer'='normal',damageSkill?:string,provenance?:Partial<Projectile>){
        u=monsterRedirect(this,u,owner);
        const origin=p||provenance;
        const skill=origin?.skill||damageSkill||this.audioContext?.skill||(this.unit(owner)?.summoned?(this.unit(owner) as any).honroReportSkill:'')||'';
        return this.audioScope(owner,skill,origin?.shot??this.b.shot,()=>{
            const before=u.hp+u.shield,hp=u.hp;
            let existence:ExistenceContact|undefined;
            this.applyHit(u,amount,owner,direct,p,source,damageSource,damageSkill,provenance,hit=>{existence=hit;});
            if(damageSource==='normal'&&u.hp+u.shield<before){
                if(!origin?.enemyEffectAttack||u.hp<hp)this.resolvedHit(u,owner,skill,direct,origin,source,existence);
                const model=this.soundTarget(u),guard=u.hp===hp;
                if(!this.audioContext||!PLAYER_SKILL_AUDIO[skill]?.events.hit||PLAYER_SKILL_AUDIO[skill].events.hit?.policy==='single')
                    this.fieldSound({phase:'receive',actor:u.id,model,guard,branch:SKILLS[skill]?.branch});
                if(this.audioContext){
                    const at=origin?.xyz;
                    // 2·3타는 피해 규칙에서만 이어진 공격이다. 소리로는 손에 쥔 칼이다.
                    this.skillSound('hit',owner,skill,origin?.shot,u.id,!!origin?.autonomous&&!origin.stroke,guard?'guard':undefined,{
                        targetKind:model,rank:origin?.skillRank??this.audioContext.rank,
                        ...(origin?.stroke&&origin.stroke.count>1?{ordinal:origin.stroke.index,strength:origin.stroke.force}:null),
                        ...(at&&{point:{x:at.x,y:at.y,z:at.z},speed:Math.hypot(at.vx,at.vy,at.vz)})
                    });
                }
            }
            if(!u.dead&&hp-u.hp>=u.maxHp*.085&&!u.summoned&&!u.honroObjectiveTarget&&damageSource!=='effect')
                this.actorSound(u,'react');
            if(before>0&&u.dead&&u.summoned)this.skillSound('depart',u.summonOwner,(u as any).honroReportSkill,undefined,u.id);
            return u.hp+u.shield<before?existence:undefined;
        },!!origin?.autonomous);
    }
    private applyHit(u: Unit, amount: number, owner: string, direct = false, p?: Projectile, source?: Vec,damageSource:'normal'|'effect'|'share'|'environment'|'eaterTransfer'='normal',damageSkill?:string, provenance?:Partial<Projectile>,receiveExistence?:(hit:ExistenceContact)=>void) {
        if (u.dead || amount <= 0 || (damageSource!=='eaterTransfer'&&damageSource!=='share'&&!this.attackAllows(u,owner,p||provenance)))
            return;
        const physicalDamage=damageSource==='environment'&&provenance?.hpxImpact===true;
        const rawSrc = this.unit(owner), src = this.creditUnit(rawSrc);
        if(damageSource==='normal'&&direct&&rawSrc&&gearAlly(this,u,rawSrc,p||provenance||{}))return;
        // One A/B/C zone and one multiplier per damage event. Persistent ticks and environment are A.
        const zone=this.hitZone(u,p,source,direct,damageSource,rawSrc,(p||provenance)?.skill||damageSkill);
        const damageRoll=damageSource==='normal'?((p||provenance)?.damageRoll??1):1;
        let dmg = amount*damageRoll;
        if(p?.planar&&direct&&!p.secondary&&!p.autonomous&&precise(this,p,u))dmg*=precisionFactor(SKILLS[p.skill]);
        const canCritical=damageSource==='normal'&&!!src&&src.side!==1&&!rawSrc?.summoned&&(!!p||direct);
        const crit=canCritical?critProfile(p||{skill:'',skillRank:1} as Projectile,src!,rawSrc):undefined;
        const critical=canCritical&&this.random()<crit!.chance;
        const criticalMultiplier=critical?crit!.multiplier:1;
        const primary=equipmentPrimary(rawSrc,p,damageSource),conditionBonuses:number[]=[];
        if (p && !newSkill(p) && src && src.side === 0 && direct && (src.cls === 'archer' || p.body && src.cls === 'knight'))
            conditionBonuses.push(this.kineticMultiplier(p, src)-1);
        if(src?.side===0 && src.cls==='knight' && direct&&!SKILLS[p?.skill||'']?.martial){
            const originX=p?.launchX??src.x, originY=p?.launchY??src.y, travel=source?Math.hypot(source.x-originX,source.y-originY):9999;
            // Melee identity: close engagements reward the knight without turning long-range crescents into nukes.
            if(travel<280)conditionBonuses.push(.42); else if(travel<560)conditionBonuses.push(.18);
        }
        const trajectory=p&&src?redesignConditionBonuses(p,src,source||p,direct):[];
        conditionBonuses.push(...trajectory);
        const preCondition=1+conditionBonuses.reduce((sum,bonus)=>sum+bonus,0);
        dmg*=preCondition*criticalMultiplier;
        if(p&&src&&newSkill(p)){
            const before=dmg;
            dmg=redrawDamage(this,p,src,u,dmg,source||p,direct,!!critical);
            if(p.skill==='A99'&&dmg>before)this.skillSound('execute',p.owner,p.skill,p.shot);
        }
        // Signed defense: explicit armor (gear, buffs, devices) minus curse armor. Monsters and NPCs
        // have no base armor, so a curse beyond the remaining armor becomes visible vulnerability.
        let armorWithoutSupport=Math.max(0,u.armor),armor = u.armor-armorLoss(this,u);
        if(primary&&u.side===1&&!u.boss&&!(u as any).honroMidboss&&!(u as any).honroAct2Boss&&!(u as any).honroFinalBoss&&!u.honroObjectiveTarget){const keep=1-(gearHas(p||provenance,'co_armor')?.30:0);if(armor>0)armor*=keep;armorWithoutSupport*=keep;}
        if (u.side === 1 && !u.honroObjectiveTarget && u.summonKind!=='eater' && ((globalThis as any).HonroQuestTargets?.records(this.b)||this.b.terrain).some((t:Terrain) => !t.broken && t.device === 'ward'))
            {armor = Math.max(armor, .32);armorWithoutSupport=Math.max(armorWithoutSupport,.32);}
        if (u.breaks > 0 && damageSource!=='eaterTransfer' && damageSource!=='effect' && damageSource!=='share') {
            if(armor>0)armor *= .15;armorWithoutSupport*=.15;
            u.breaks--;
        }
        if (direct && u.mark > 0 && src && u.markSide === src.side) {
            conditionBonuses.push(.5);
            u.mark = 0;
            this.fx('rune', u.x, u.y - u.h * .5, '#fff0b5', 55);
        }
        if(damageSource==='normal'&&src&&passiveRank(src,'OP02')&&(rawSrc?.summoned||SOUL_SKILLS.has((p||provenance)?.skill||''))&&charms(this,u).length)
            conditionBonuses.push(charmAffinity(passiveRank(src,'OP02')));
        const pierce=direct&&p?.preparedRank?preparedShot(p.preparedRank).pierce:0;
        const defenseMultiplier=zone.scale*(damageSource==='normal'?1-Math.max(0,clamp(armor*(1-((p||provenance)?.armorPierce??0)),0,HERO_ARMOR_CAP)-pierce)-Math.min(0,armor):1)
            *(u.arrivalGuard!==undefined?.90:1)
            *(damageSource!=='share'&&u.martialGuard&&u.martialGuard.round>=this.b.round?1-u.martialGuard.reduction:1);
        let attack=damageSource==='normal'?(damageSkill&&SKILLS[damageSkill]?attackForSkill(SKILLS[damageSkill]):attackForHit(p,rawSrc,src,SKILLS)):undefined;
        // The captured vector is assigned once to the cast's damage, including its physical fragments. Never convert an echo, summon or persistent receipt.
        const capturedExistence=p?.existenceAttack??(p||provenance)?.castSpec?.existence;
        if(damageSource==='normal'&&capturedExistence)attack=capturedExistence;
        if(attack&&!capturedExistence&&equipmentActor(rawSrc)&&(p||provenance)?.equipment?.vector&&!((p||provenance) as any).echoSource&&!((p||provenance) as any).keeperReturned)attack=(p||provenance)!.equipment!.vector!;
        const contact=attack?existenceContact(attack,u):undefined;
        if(contact)receiveExistence?.(contact);
        const existence=contact?existenceDamageMultiplier(contact,rawSrc||src):1;
        const layers=calculateDamage({skillDamage:dmg/(preCondition*criticalMultiplier),conditionBonuses,criticalMultiplier,existenceMultiplier:existence,defenseMultiplier});
        dmg=damageSource==='eaterTransfer'||damageSource==='share'||physicalDamage?amount:layers.finalDamage;let contributionDamageLimit=Infinity;
        if (p?.child && !newSkill(p) && p.mode!=='convergeSpirit') {
            const key = p.shot + ':' + (p.repeatIndex||0) + ':' + u.id;
            const legacyId=SKILLS[p.skill]?.legacyId||p.skill;
            const ledger=this.shotDamage(p.shot);
            const used = ledger[key] || 0, cap = (['M13', 'M14', 'M15'].includes(legacyId) ? 160 : legacyId === 'M06' ? 78 : legacyId === 'A11' ? 90 : 75) * (p.amplification || 1) * damageRoll * (src?.attack || 1) * (1 + Math.max(0, ((src?.ranks[p.skill] || 1) - 1)) * .16);
            contributionDamageLimit=Math.max(0,cap-used);dmg = Math.min(dmg, cap - used);
            ledger[key] = used + Math.max(0, dmg);
        }
        if (dmg <= 0)
            return;
        const friendlyFire=damageSource==='normal'?this.friendlyFireMultiplier(u,owner,p||provenance):1;
        // Reduce the existing rounded result. Fractional tenths preserve 1 -> 0.5
        // and prevent the old minimum-one rule from undoing the reduction.
        const alreadyReduced=damageSource==='normal'&&(p||provenance)?.friendlyFireApplied;
        // Legacy shove receipts marked friendlyFireApplied carried the old .3.
        dmg = Math.round(Math.max(1,Math.round(alreadyReduced?dmg/.3:dmg))*(friendlyFire<1?5:10))/10;
        const debug=globalThis as any;
        if(debug.HONRO_DEBUG_DAMAGE){const traces=debug.HONRO_DAMAGE_TRACE??=[];traces.push({skill:p?.skill||damageSkill||'(direct)',source:owner,target:u.id,...layers,damageRoll,friendlyFire,finalDamage:dmg});if(traces.length>100)traces.shift();debug.HONRO_DAMAGE_TRACE=traces;}
        const contribution=beginHit(this.b,u,rawSrc,src,p,attack,owner,layers.finalDamage*friendlyFire,dmg,defenseMultiplier,armor,armorWithoutSupport,contributionDamageLimit*friendlyFire,damageSource==='normal',rawSrc?.side===1?{factor:attackLoss(this,rawSrc),owner:weakOwner(this,rawSrc)}:undefined);
        Object.assign(contribution,{reportOrigin:p?.honroReportSource||provenance?.honroReportSource,reportOwner:owner,reportSkill:provenance?.skill||damageSkill||p?.skill,reportSource:damageSource});
        if(u.summonKind==='eater'){dmg=Math.min(dmg,u.hp);u.shield=0;}
        // 응수세 · 경감하기 전의 유효 피해를 읽어 둔다. 되돌린 피해는 'effect'라 다시 반사되지 않는다.
        const guard=u.martialGuard,returned=damageSource==='normal'&&guard?.counter&&guard.round>=this.b.round&&rawSrc&&this.guidanceTarget(u,rawSrc)?dmg/Math.max(.05,1-guard.reduction)*(guard.reflect??0):0;
        const enemyEffectHpBefore=u.hp;
        const absorbed = damageSource==='eaterTransfer'||physicalDamage?0:Math.min(u.shield, dmg);
        u.shield -= absorbed;
        dmg -= absorbed;
        if(primary&&u.side===0&&friendlyFire<1&&gearHas(p||provenance,'co_friendly'))dmg*=.5;
        if(damageSource==='normal')dmg=gearGuard(this,u,owner,p||provenance,dmg);
        const soulRate=u.side===0&&u.cls==='occultist'&&!physicalDamage&&damageSource!=='share'&&equipmentActor(u)?soulShareOf(passiveRank(u,'OP03')):0;
        if(soulRate&&dmg>0){
            // 분혼 · 총량을 먼저 반올림하고 남는 정수는 소환 순으로 준다. 넘친 몫은 소단에게 남는다.
            const souls=this.b.units.filter(v=>v.summoned&&!v.dead&&v.hp>0&&v.summonOwner===u.id),total=Math.min(Math.floor(dmg),Math.round(dmg*soulRate));
            for(const [i,soul] of souls.entries()){
                const part=Math.min(Math.floor(total/souls.length)+(i<total%souls.length?1:0),Math.floor(soul.hp));if(part<=0)continue;
                dmg-=part;this.hurt(soul,part,owner,false,undefined,source,'share',damageSkill||p?.skill,{shot:(p||provenance)?.shot});
                this.fx('rune',soul.x,soul.y-soul.h*.5,'#bbb5c6',26,undefined,{targetId:soul.id,kind:'ward',skill:'OP03',rank:passiveRank(u,'OP03')});
            }
        }
        if (absorbed)
            this.fx('ring', u.x, u.y - u.h * .5, '#b1daf4', 32);
        if(p&&SKILLS[p.skill]&&(dmg>0||absorbed>0)){
            const skill=SKILLS[p.skill],wave=skill.branch==='wave'||skill.id==='M01';
            if(newSkill(p)&&wave&&skill.id!=='M01')this.emit('fx',{name:'inkImpact',x:u.x,y:u.y-u.h*.5,x2:p.vx,y2:p.vy,color:'#dde0d3',size:Math.min(52,24+Math.sqrt(dmg))});
        }
        if (dmg) {
            const hpBefore=u.hp;
            if(!p&&damageSource==='environment'&&!physicalDamage)this.emit('sound',{name:'hit'});
            if(u.honroObjectiveTarget){
                dmg=(globalThis as any).HonroQuestTargets.damage(this,u,dmg,owner,p||provenance);
                if(!dmg){endHit(this.b,u,contribution);return;}
            }else u.hp = Math.max((this.b.mode==='practice'&&this.b.practiceCombat&&u.side!==1&&!u.enthrall)||(u as any).honroNonlethal?1:((globalThis as any).HonroAct5?.damageFloor(this.b,u)||0), u.hp - dmg);
            if(u.hp===0&&!u.lastStandUsed&&equippedRank(u,'SP05')){u.lastStandUsed=true;u.hp=Math.max(1,Math.round(u.maxHp*passiveTuning(passiveRank(u,'SP05')).lastStandHp));u.martialGuard={round:this.b.round,reduction:passiveTuning(passiveRank(u,'SP05')).lastStandGuard};this.fx('spark',u.x,u.y-u.h*.5,'#ccd3c4',24);this.fx('text',u.x,u.y-u.h-25,'#f4d6a3',18,'불굴',{targetId:u.id,kind:'ward',skill:'SP05',rank:passiveRank(u,'SP05')});}
            const actual=Math.max(0,hpBefore-u.hp);keeperPressure(this,u,owner,actual);
            // Commit this HP interval before on-hit effects can recursively hurt again.
            endHit(this.b,u,contribution);
            if(zone.zone!=='A')this.observeScaleTrial(u,rawSrc,p,zone,actual);
            if(src && (src.side!==2||(src as any).honroAlly)){
                if(this.b.enemyTurn&&rawSrc?.side===1)this.b.enemyTurn.lastActor=rawSrc.id;
                this.b.reviewDamage??={};this.b.reviewDamage[u.id]=(this.b.reviewDamage[u.id]||0)+actual;this.b.reviewFocus={x:u.x,y:u.y-u.h*.7};}
            u.hurt = .7;
            if(damageSource!=='eaterTransfer')this.emit('fx',{name:'text',x:u.x,y:u.y-u.h-7,color:critical?'#ffd45c':u.side===0?'#ffaaa3':'#fff0d2',size:critical?26:19,text:(critical?'치명! −':'−')+dmg,critical:!!critical,damage:dmg,...(zone.zone!=='A'?{zone:zone.zone}:null),targetId:u.id,attackId:`${owner||'environment'}:${this.b.round}:${p?.shot??this.b.shot}`});
            if(actual>0){
                this.presentHpHit(u,actual,direct,p,source);
                if(src){
                    const passive=critical&&passiveRank(src,'AP02')>0?'AP02':
                        trajectory[0]>0&&passiveRank(src,'AP04')>0?'AP04':'';
                    if(passive)this.fx('spark',u.x,u.y-u.h*.52,'#ded5b4',18,undefined,
                        {targetId:u.id,kind:'curse',skill:passive,rank:passiveRank(src,passive)});
                }
            }
            if (src?.side === 0 && u.side === 1 && !u.summoned) {
                this.b.hits++;
                u.damageBy[src.id] = (u.damageBy[src.id] || 0) + actual;
                if(damageSource==='normal'){recordRedesignDamage(this,p,src,u,actual);recordWound(this,p,src,u,actual,direct);}
                u.aggroUntil = this.b.round + 3;
                u.awake = true;
                // A player can flush the roost with a deliberate damaging cast
                // (including primary splash) or a direct melee hit. An ally,
                // lingering zone or autonomous continuation cannot reveal it.
                if(actual>0&&this.smallRoostHolding(u)&&rawSrc===src&&!src.summoned&&!src.enthrall&&damageSource==='normal'&&
                    (p? p.owner===src.id&&p.shot===this.b.shot&&!p.autonomous&&!p.child&&!p.secondary&&!p.followup&&!p.returning&&p.mode!=='stake'
                      : direct&&!!source&&!provenance))this.revealSmallRoost(u);
                this.b.heroes[src.cls].damage += actual;
                const sum = Object.values(u.damageBy).reduce((a, b) => a + b, 0), budget = Math.floor(Math.min(1, sum / u.maxHp) * u.xpBudget), granted = Math.max(u.xpGranted, budget), xp = granted - u.xpGranted;
                // Checkpoint retry restores damage/HP but retains earned XP. Never
                // lower that high-water mark when the same damage is replayed.
                u.xpGranted = granted;
                this.award(src, xp);
                this.refreshActivation();
            }
        }
        if(!dmg)endHit(this.b,u,contribution);
        if (u.hp <= 0&&!u.dead) {
            // 섭혼된 채 쓰러지면 원래 진영의 적으로 끝난다.
            if(u.enthrall){u.side=u.enthrall.originalSide;delete u.enthrall;}
            u.dead = true;gearSpreadLightness(this,u);plantGrave(this,u);clearEffects(this,u);delete u.earthbind;
            (globalThis as any).HonroClearReport?.death(this.b,u,owner,provenance?.skill||damageSkill||p?.skill,damageSource,p?.honroReportSource||provenance?.honroReportSource);
            this.clearDisabledActor(u);
            if(damageSource!=='eaterTransfer'){this.fx('burst', u.x, u.y - u.h * .4, u.side === 1 ? '#aaa8b9' : '#a8c5cc', 60);if(!u.summoned)this.actorSound(u,'death');}
            if (u.side === 1 && !u.summoned && !u.honroObjectiveTarget) {
                this.b.kills++;
                this.rewardKill(u, src);
                this.message(`${u.name} 제압`);
            }
        }
        if(damageSource==='normal'){
            const origin=p||provenance,skill=origin?.skill||damageSkill;
            // 들린 몸은 다른 공격에 닿는 순간 떨어진다. 이어질 충격이 그 수평 속도를 정한다.
            if(u.hoist&&skill!=='O10'&&origin?.shot!==u.hoist.shot)dropHoist(this,u);
            if(!u.dead&&rawSrc&&this.allegiance(rawSrc)===0){
                if(rawSrc.summoned)extendCharms(this,u,rawSrc.summonOwner,`${rawSrc.id}:${this.b.round}`);
                else if(origin&&SOUL_SKILLS.has(origin.skill||''))extendCharms(this,u,this.creditUnit(rawSrc)?.id,`${origin.skill}:${origin.shot}`);
            }
        }
        if(damageSource==='normal')interruptEnemyEffect(this,u,owner,direct,p,Math.max(0,enemyEffectHpBefore-u.hp)+absorbed);
        if(damageSource==='normal'||u.dead)monsterHit(this,u,owner,direct,p,Math.max(0,enemyEffectHpBefore-u.hp),zone);
        if(livingKind(u))this.subdue(u,src);
        enemyEffectDamage(this,u,p,Math.max(0,enemyEffectHpBefore-u.hp));
        if(damageSource==='normal'&&direct&&enemyEffectHpBefore>u.hp)gearHighGround(this,u,owner,p);
        tickEnemyEffects(this);
        if(u.summonKind==='eater'){
            const effective=Math.max(0, enemyEffectHpBefore - u.hp);
            if(damageSource!=='share'&&rawSrc&&this.allegiance(rawSrc)===0&&effective>0){const shared=Math.min(effective,Math.max(0,u.maxHp-(u.eaterTransferred||0)));u.eaterTransferred=(u.eaterTransferred||0)+shared;for(const target of this.b.units.filter(v=>v.eaterCapturedBy===u.id&&!v.dead))this.hurt(target,shared,owner,false,undefined,source,'eaterTransfer',damageSkill||p?.skill);}
            this.b.reviewFocus={x:u.x,y:u.y-u.h*.5};
            if(u.dead||u.hp<=0)releaseEater(this,u,p||provenance,true);
        }
        if(returned>0&&rawSrc&&!rawSrc.dead){
            guard!.returned=(guard!.returned??0)+1;
            this.skillSound('block',u.id,'S08',guard!.shot,rawSrc.id);
            this.actionMarker(u,{phase:'contact',skill:'S08',shot:guard!.shot??this.b.shot,elapsed:0});
            const from=this.damageAim(u),to=this.damageAim(rawSrc);
            this.emit('fx',{name:'guardReturn',x:u.x,y:u.y-u.h*.5,x2:rawSrc.x,y2:rawSrc.y-rawSrc.h*.5,color:'#dbe2dd',size:30,xyz:from.xyz,xyz2:to.xyz,targetId:rawSrc.id,visual:{skill:'S08',rank:guard!.rank}});
            this.hurt(rawSrc,returned,u.id,false,undefined,undefined,'effect','S08',{skill:'S08',shot:guard!.shot,equipment:guard!.equipment} as Partial<Projectile>);
            guardPush(this,u,rawSrc);
        }
    }
    impulse(u: Unit, vx: number, vy: number,attack?:Partial<Projectile>) { if (u.dead || u.eaterCapturedBy || u.summonFloating) return;
        ({vx,vy}=gearImpulse(this,u,vx,vy,attack));if(u.equipmentState&&(Math.abs(vx)+Math.abs(vy)>0)){delete u.equipmentState.motion;delete u.equipmentState.landingRetreat;}
        if(flyingEnemy(u)){knockbackFlyingEnemy(this,u,vx,vy);return;}
        if(u.fixed)return; delete u.platformDrop; delete u.moveTarget; const resist=1-knockbackResistance(passiveRank(u,'SP02'));  u.vx = clamp(u.vx + vx*resist, -480, 480); u.vy = (this.b as any).honroTopview?clamp(u.vy+vy*resist,-480,480):Math.min(u.vy, vy*resist); if (vy < 0)
        u.jumping = false; }
    damageTerrain(t: Terrain, amount: number, depth = 0, owner = this.b.active, attack?:Partial<Projectile>) {
        if(gearPreservesWood(this,t,owner,attack))return;
        // Automatic attacks cannot remove support, trigger barrels or alter water under allies.
        if(!(t as any).honroQuestTarget&&this.protectedAutomaticAttack(owner,attack))return;
        if (t.broken || t.indestructible || (!(t as any).honroQuestTarget && t.hp >= 9999) || depth > 8)
            return;
        if((this.b as any).honroStage===5&&(this.b as any).honroStage5WaterfallRevision!==1&&t.id==='cliff-cleat'&&!(this.b as any).honroState?.ritual?.active){
            this.fx('text',t.x+t.w/2,t.y-28,'#c8d6d8',15,'물틈 닫힘 · 받이진 필요');return;
        }
        const before=t.hp;
        t.hp = (t as any).honroQuestTarget ? Math.max(0,t.hp-amount) : t.hp-amount;
        if((t as any).honroQuestTarget)(globalThis as any).HonroQuestTargets.sync(this.b,t);
        (globalThis as any).HonroObjectiveContributions?.terrain(this,t,before,owner);
        if(!(t as any).honroQuestTarget&&amount>0&&((t as any).honroSeal||(t as any).honroAct2Target||t.device)){
            this.fx('text',t.x+t.w/2,t.y-28,'#fff0d2',19,'−'+Math.ceil(Math.min(before,amount)));
            this.b.reviewFocus={x:t.x+t.w/2,y:t.y+t.h*.5};
        }
        if (t.hp > 0) {
            this.fx('spark', t.x + t.w / 2, t.y + t.h / 2, t.mat === 'wood' ? '#a88159' : '#aab7ba', 18);
            return;
        }
        t.broken = true;
        if((t as any).honroQuestTarget)(globalThis as any).HonroQuestTargets.sync(this.b,t);
        this.b.sceneVersion++;
        this.fx('burst', t.x + t.w / 2, t.y + Math.min(t.h / 2, 35), t.mat === 'wood' || t.mat === 'support' ? '#b78e61' : t.mat === 'ice' ? '#a3dbe6' : '#acb6bd', Math.min(100, t.w));
        if(!this.skillSound('terrain-break',owner,attack?.skill||this.audioContext?.skill,attack?.shot))this.emit('sound', { name: 'break' });
        if (t.mat === 'barrel') {
            const src = this.unit(owner);
            this.blast(t.x + t.w / 2, t.y + t.h * .5, 118, 48, src?.id || '', false, undefined, depth + 1,{attackSide:this.attackSide(owner,attack)});
        }
        if (t.device === 'sluice') {
            for (const w of this.b.waters) {
                w.y += 55;
                w.frozen = 0;
            }
            for (const q of this.b.terrain)
                if (q.id.startsWith('frozen'))
                    q.broken = true;
            this.message('수문 개방 · 물길의 수위가 내려갔다.');
        }
        if (t.device && this.b.mode === 'campaign' && !this.b.awardIds.includes(t.id)) {
            this.b.awardIds.push(t.id);
            const u = this.unit(owner);
            if (u?.side === 0)
                this.award(u, 35 + recommendedLevel(this.b.stageId) * 5);
        }
        if (t.device === 'ward')
            this.message('결계 장치 파괴 · 적의 방호가 약해졌다.');
        for (const id of t.link || []) {
            const linked = ((globalThis as any).HonroQuestTargets?.records(this.b)||this.b.terrain).find((p:Terrain) => p.id === id);
            if (!linked || linked.broken)
                continue;
            this.damageTerrain(linked, Math.max(1, linked.hp) + 1, depth + 1, owner,{attackSide:this.attackSide(owner,attack)});
            if (id.startsWith('falling'))
                for (const u of this.b.units)
                    if (!u.dead && u.x > linked.x - 15 && u.x < linked.x + linked.w + 15 && u.y > linked.y)
                        this.hurt(u, 70, this.b.active,false,undefined,undefined,'environment');
        }
    }
    /** 몸 중심의 월드 좌표(m)와 두 몸 표면 사이의 거리(m). */
    abstract actorPoint(u:Unit):WorldPoint;
    abstract actorGap(a:Unit,b:Unit):number;
    /** 공중의 목표 높이로 올려 붙든다. 천장과 도달 높이는 HPX가 정한다. */
    abstract raiseActor(u:Unit,height:number):boolean;
    abstract lowerActor(u:Unit,cause:{owner:string;skill:string;shot:number;attackSide?:Side}):void;
    /** 깨진 선풍호가 세우는 HPX 바람과 비행 중 뇌호의 근접 방전. */
    abstract releaseWhirl(p:Projectile):void;
    abstract dischargeGourd(p:Projectile,final?:boolean):void;
    /** 원 투사체의 자유 비행을 반향령의 대열만큼 평행 이동한다. */
    abstract echoLaunch(copy:Projectile,root:Projectile,echo:Unit):boolean;
    abstract alignEchoes(owner:Unit):void;
    /** 기울어진 칼면(또는 cut 없는 찌르기)이 몸에 닿은 자리. reach는 칼 길이에 대한 비율이다. */
    abstract swordTouch(owner:Unit,target:Unit,range:number,angle:number,cut?:Pick<SwordCut,'roll'|'from'|'to'>):{reach:number;xyz?:WorldPoint;direction?:WorldPoint}|null;
    /** 발이 실제 지지면에 닿아 있는가. */
    abstract standing(u:Unit):boolean;
    abstract placeScreen(u:Unit,rule:{distance:number;width:number;height:number}):{origin:WorldPoint;normal:WorldPoint};
    abstract flankSide(p:Projectile,u:Unit):1|-1;
    abstract flankTargets(p:Projectile,u:Unit,side:1|-1):{t:Unit;contact:Vec}[];
    abstract openScissor(p:Projectile,side:1|-1):void;
    abstract spatialBladeSweep(p:Projectile,u:Unit,a:Vec,b:Vec):Collision|null|undefined;
    /** 돌진이 몸을 가르는 쪽(수평 단위 벡터). */
    abstract partDirection(p:Projectile,t:Unit):WorldPoint;
    abstract spiritFly(u:Unit,target:WorldPoint,dt:number,speed:number):boolean;
    abstract retraceWraith(p:Projectile,target:Unit):boolean;
    /** Lazy for ordinary blasts; materialized once for target-bound lightning. */
    *blastUnitTargets(x:number,y:number,r:number,owner:string,body=false,p?:Projectile,provenance?:Partial<Projectile>){
        const radius=Math.max(r,1);
        for (const u of this.b.units.filter(v=>!v.eaterCapturedBy)) {
            if (u.dead || !this.attackAllows(u,owner,p||provenance) || (body && u.id === owner) || ((p?.mode === 'spin'||p?.mode==='charge'||p?.mode==='cataclysmCharge') && p.hit.includes(u.id)))
                continue;
            if(u.honroObjectiveTarget&&(this.b as any).honroStage5WaterfallRevision===1&&u.id==='cliff-cleat'){
                const to={x:clamp(x,u.x-u.r,u.x+u.r),y:clamp(y,u.y-u.h,u.y)},sheet=waterfallSheet(this.b);
                if(this.b.terrain.some(t=>!t.broken&&(segmentProjectileTerrain({x,y},to,t.id===sheet?.id?sheet:t,0)||terrainRectIntersects(t.id===sheet?.id?sheet:t,x-.1,y-.1,.2,.2,0))))continue;
            }
            const shape=wreckDamage(this.b,u);
            if(shape){const near=damageNearest(shape.polygons,{x,y});if(near.distance<radius)yield{unit:u,distance:near.distance,head:near.point,equipmentScale:1};continue;}
            const d = Math.hypot(u.x - x, (u.y - u.h * .45) - y);
            if (d < radius + u.r) yield {unit:u,distance:d,head:{x:u.x,y:u.y-u.h},equipmentScale:1};
        }
    }

    blast(x: number, y: number, r: number, damage: number, owner: string, body = false, p?: Projectile, depth = 0, provenance?:Partial<Projectile>, unitTargets?:Iterable<{unit:Unit;distance:number;head:Vec;equipmentScale?:number}>) {
        if (depth > 8)
            return;
        const radius = Math.max(r, 1), s = p ? SKILLS[p.skill] : undefined;
        if(s?.redesigned&&s.id==='M01')this.fx('qiBurst',x,y,'#e5ebdf',radius);
        else if(s?.redesigned&&s.id==='M06')this.fx('fireBloom',x,y,'#eaaa65',radius);
        else {this.fx('burst', x, y, p?.color || '#edb16e', radius);this.fx('ring', x, y, p?.color || '#efc99b', radius);}
        if(!this.skillSound('burst',owner,p?.skill||provenance?.skill||this.audioContext?.skill,p?.shot??provenance?.shot))this.emit('sound', { name: radius > 105 ? 'boom' : 'hit', value: radius });
        for (const {unit:u,distance:d,equipmentScale=1} of unitTargets??this.blastUnitTargets(x,y,r,owner,body,p,provenance)) {
            const factor = .42 + .58 * (1 - clamp(d / radius, 0, 1));
            this.hurt(u, damage * factor * equipmentScale, owner, p?.directId === u.id, p, { x, y },'normal',undefined,provenance);
            ;
        }
        for (const t of [...this.b.terrain]) {
            if (t.broken || t.hp >= 9999)
                continue;
            const cx = clamp(x, t.x, t.x + t.w), cy = clamp(y, Math.min(t.y, t.y + (t.slope || 0)), t.y + t.h);
            const d = Math.hypot(x - cx, y - cy);
            // New waterfall cave: blast pressure obeys its actual water/rock
            // occlusion. A burst already inside the cave is allowed; no ritual
            // flag grants arbitrary immunity to an exposed wooden target.
            if ((this.b as any).honroStage5WaterfallRevision===1 && t.id==='cliff-cleat') {
                const to={x:cx,y:cy};
                const sheet=waterfallSheet(this.b);if(this.b.terrain.some(w=>{if(w===t||w.broken)return false;const barrier=w.id===sheet?.id?sheet:w;return segmentProjectileTerrain({x,y},to,barrier,0)||terrainRectIntersects(barrier,x-.1,y-.1,.2,.2,0);}))continue;
            }
            if (d < radius)
                this.damageTerrain(t, damage * (s?.terrain || 1) * (.5 + .5 * (1 - d / radius)), depth, owner,p||provenance);
        }
    }
    createZone(p: Projectile, kind: Zone['kind'], attached?: Unit) { const z: Zone = { attackSide:p.attackSide,damageRoll:p.damageRoll,honroReportSource:p.honroReportSource,skill:p.skill, autonomous:this.autonomousAttack(p.owner,p), id: this.b.nextId++, kind, x: p.x, y: p.y, worldAnchor:p.xyz?{x:p.xyz.x,y:p.xyz.y,z:p.xyz.z}:undefined, radius: p.blast || 80, owner: p.owner, side: p.side, damage: kind === 'fire' ? p.damage * .36 : kind === 'frost' ? p.damage * .20 : p.mode === 'sticky' ? 58 * (this.unit(p.owner)?.attack || 1) : p.damage, expires: this.b.round + 2 }; if (kind === 'delay' || kind === 'bomb') {
        z.triggerSide = (1 - p.side) as Side;
        z.triggerCount = this.b.teamEnds[1 - p.side] + 1;
        z.expires = 999;
        if (attached)
            z.attached = attached.id;
    } this.b.zones.push(z); this.fx('rune', z.x, z.y, p.color, z.radius); }
    remove(p: Projectile) { const i = this.b.projectiles.indexOf(p); if (i >= 0)
        this.b.projectiles.splice(i, 1); if(p.carry?.length)this.releaseCarried(p); }
    bodyFinish(p: Projectile, hit?: Collision) {
        const u = this.unit(p.owner);
        if (!u)
            return;
        // The swept body endpoint is already reachable. Nearby floor searches
        // could cross a wall or leave an unchecked fallback inside a slope.
        u.airborne = false;u.jumping=false;
        if(p.xyz)this.spatialRushLanded(u,p,hit);
        else {u.x=p.x;u.y=p.y+u.h*.5;u.vx=u.vy=0;}
        const impactY = hit ? hit.y : p.y;
        ;
        this.blast(p.x, impactY, p.blast, p.damage, p.owner, true, p);
        this.fx('slash', p.x, impactY, p.color, p.blast);
        if(p.mode==='cataclysmCharge'){
            this.fx('ring',p.x,impactY,'#e7c5ff',p.blast*1.65);this.fx('rune',p.x,impactY,'#f1ddff',p.blast*1.3);
            this.blast(p.x,impactY,p.blast*1.38,p.damage*.52,p.owner,true,{...p,child:true,autonomous:true,echoUsed:true},1);
            for(const e of this.actors(1))if(Math.hypot(e.x-p.x,e.y-e.h*.5-impactY)<p.blast*1.45)this.stun(e,p.owner);
            this.emit('sound',{name:'boom'});
        }
        u.landing = .32;
        if (u.side === 0 && u.cls === 'knight') {
            for (const e of this.b.units)
                if (e.side === 1 && !e.dead && Math.hypot(e.x - p.x, e.y - e.h * .5 - impactY) < p.blast + e.r) {
                    if (['slam', 'quake', 'lift', 'vault'].includes(p.mode) || e.id === p.directId && Math.hypot(p.vx, p.vy) > 680)
                        this.stun(e,p.owner);
                    ;
                }
        }
        ;
        ;
        ;
        if (p.mode === 'guard') {
            const shieldBefore=u.shield;u.shield += Math.round(44 * u.attack);shielded(this.b,u,u.id,shieldBefore);
            u.shieldUntil = this.b.teamEnds[1 - u.side] + 1;
            this.fx('ring', u.x, u.y - u.h * .5, '#accded', 70);
        }
        if (u.side === 0 && u.cls === 'knight' && u.tune < .5) {
            const shieldBefore=u.shield;u.shield += Math.round((.5 - u.tune) * 32);shielded(this.b,u,u.id,shieldBefore);
            u.shieldUntil = this.b.teamEnds[1] + 1;
        }
        if (p.mode === 'recall') {
            this.fx('line', u.x, u.y - u.h / 2, '#dacafa', 40);
            if(!this.placeWorldActor(u,{x:p.returnX,y:p.returnY,xyz:p.launchXYZ},true)){
                u.x = p.returnX;
                const sf = this.surface(u.x, p.returnY - 20, this.b.height + 100);
                u.y = sf ? sf.y : p.returnY;
            }
            this.fx('rune', u.x, u.y, '#dacafa', 60);
        }
        if (u.y > this.b.height + 30)
            this.recover(u);
        this.remove(p);
    }
    private applyCurse(target:Unit,owner:Unit,kind:'betray'|'dot'|'bind'|'chain',damage=0,rank=1,attack?:Partial<Projectile>){
        if(target.dead||!this.attackAllows(target,owner.id,attack)||target.side===owner.side||target.side===2)return;
        target.curseOwner=owner.id;
        if(kind==='betray'){renewCharm(target,'betray');target.betrayalUntil=this.b.round+BETRAY_TURNS[clamp(rank,1,8)-1]-1;}
        else{
            const duration=kind==='dot'?5:kind==='chain'?3:2,provenance=target as any;
            target.curseTurns=Math.max(target.curseTurns||0,duration);
            if(kind==='bind'){
                if(!(target.curseAttack||0))provenance.honroWeakOwner=owner.id;
                keeperBindingReplaced(target);target.bound=Math.max(target.bound,2);target.curseAttack=Math.max(target.curseAttack||0,.18);
            }else{
                if(damage>=(target.curseDamage||0)){
                    target.curseDamageOrigin={attackSide:this.attackSide(owner.id,attack),damageRoll:attack?.damageRoll};target.curseAutonomous=this.autonomousAttack(owner.id,attack);
                    provenance.honroDotOwner=owner.id;provenance.honroDotSkill=attack?.skill;provenance.honroDotReport=attack?.honroReportSource||(globalThis as any).HonroClearReport?.origin(this.b,owner.id,attack?.skill);
                }
                target.curseDamage=Math.max(target.curseDamage||0,Math.round(damage));
            }
        }
        this.curseMark(target,owner,attack,rank,kind==='betray'?'#bd9c8f':'#c1b399');
    }
    private curseMark(target:Unit,owner:Unit,attack:Partial<Projectile>|undefined,rank:number,color:string){
        this.skillSound('status',owner.id,attack?.skill||this.audioContext?.skill,attack?.shot,target.id);
        this.fx('spark',target.x,target.y-target.h*.55,color,30,undefined,attack?.skill?{targetId:target.id,kind:'curse',skill:attack.skill,rank}:undefined);
    }
    private manifest(target:Unit,owner:Unit,rank:number){
        if(target.dead||target.eaterCapturedBy||target.side!==1)return;
        renewCharm(target,'manifest');
        target.manifestedUntil=Math.max(target.manifestedUntil||0,this.b.round+MANIFEST_TURNS[clamp(rank,1,8)-1]-1);
        (target as any).honroManifestOwner=owner.id;target.manifested=true;target.revealSpiritToParty=true;target.formDamageTakenBonus=MANIFEST_FORM_BONUS[clamp(rank,1,8)-1];target.curseOwner=owner.id;
        this.curseMark(target,owner,{skill:'O08'},rank,'#d9d0b1');
    }
    /** 섭혼 · 원 개체의 HP·페이즈·처치 상태를 그대로 둔 채 편만 옮긴다. */
    private captureEnemy(target:Unit,owner:Unit,rank:number,origin?:DamageOrigin&{shot?:number}){
        if(target.honroObjectiveTarget||target.dead||target.eaterCapturedBy||target.summoned||target.side!==1||target.enthrall||target.honroMonsterState?.mergedInto)return false;
        const rule=enthrallRule(rank);
        dropHoist(this,target);
        target.enthrall={attackSide:this.allegiance(owner),damageRoll:origin?.damageRoll,owner:owner.id,actions:bossLike(target)?rule.bossActions:rule.actions,rank,originalSide:target.side};
        delete target.betrayalUntil;delete target.earthbind;delete target.lightness;delete target.aiMove;delete target.aiAim;
        target.side=0;(target as any).honroReportSkill='O09';ownerRegistered(this.b,target);target.acted=true;
        this.b.queue=this.b.queue.filter(id=>id!==target.id);
        this.curseMark(target,owner,{skill:'O09',shot:origin?.shot},rank,'#beb89a');this.emit('change');return true;
    }
    private releaseEnemy(target:Unit){
        const state=target.enthrall;if(!state)return;
        const rule=enthrallRule(state.rank);
        target.side=state.originalSide;target.acted=true;delete target.enthrall;
        if(bossLike(target))addWeakness(this,target,{kind:'thrall',owner:state.owner,until:this.b.round+rule.bossRounds-1,attack:rule.bossAttack,armor:0});
        else{
            target.maxHp=Math.max(1,Math.round(target.maxHp*rule.weakened));target.hp=Math.min(target.hp,target.maxHp);target.attack*=rule.weakened;
            if(livingKind(target)||defenseForUnit(target).soul<1)target.honroSpiritForm=true;
        }
        this.actorSound(target,'unseal','O09');
        this.fx('ring',target.x,target.y-target.h*.5,'#9b9c8b',42,undefined,{targetId:target.id,kind:'curse',skill:'O09',rank:state.rank});this.emit('change');
    }
    private expireSummon(u:Unit){
        if(!u.summoned||u.dead||u.summonExpires===undefined||this.b.round<=u.summonExpires)return false;
        this.dismissSummon(u);return true;
    }
    dismissSummon(u:Unit){
        u.summonDismissed=true;
        this.skillSound('depart',u.summonOwner,(u as any).honroReportSkill,undefined,u.id);if(u.summonKind==='eater')releaseEater(this,u);else {u.dead=true;u.hp=0;}
    }
    private spawnSummon(owner:Unit,kind:NonNullable<Unit['summonKind']>,x:number,y:number,rank=1,reportSkill?:string,origin?:DamageOrigin & Pick<Vec,'xyz'>&{skillRank?:number}){
        rank=clamp(rank,1,8);
        const floating=kind!=='eater';
        const base={lantern:{atk:.78,h:54,r:16},gleaner:{atk:0,h:46,r:14},echo:{atk:0,h:26,r:9},sew:{atk:0,h:34,r:10},eater:{atk:0,h:EATER_SIZE.h,r:EATER_SIZE.r}}[kind];
        const planar=(this as any).summonGround?.({x,y,xyz:origin?.xyz},base.r,floating,kind);
        if((this.b as any).honroTopview&&!planar){this.message('이곳에는 소환령이 설 수 없습니다.');return;}
        const hp=Math.round(SPIRIT_HP[kind]*(1+.07*(rank-1))*(.78+(1+growthSteps(owner.level))*.027));
        const dur=kind==='eater'?eaterTuning(rank).turns:kind==='sew'?SEW_TURNS[rank-1]:SPIRIT_TURNS[rank-1];
        const summon=makeUnit('occultist',kind==='eater'?1:0,planar?.x??clamp(x,30,this.b.width-30),planar?planar.y+base.h*.5:y,{id:`summon-${this.b.nextId++}`,name:{lantern:'등불귀',gleaner:'갈무리령',echo:'반향령',sew:'매혼령',eater:'먹귀'}[kind],role:`summon-${kind}`,summoned:true,summonOwner:owner.id,summonKind:kind,summonRank:rank,summonExpires:this.b.round+dur-1,hp,maxHp:hp,r:base.r,h:base.h,attack:owner.attack*base.atk*(1+.055*(rank-1)),armor:kind==='eater'?0:.07,focus:0,maxFocus:0,regen:0,loadout:[],fixed:floating,summonFloating:floating,acted:true,moveLeft:0,maxMove:0,walkSpeed:0,ranks:{...owner.ranks},awake:true,xpBudget:0});
        if(planar?.xyz)summon.summonXYZ=planar.xyz;
        summon.summonDamageOrigin={attackSide:origin?.attackSide??this.allegiance(owner),damageRoll:origin?.damageRoll};(summon as any).honroReportSkill=reportSkill;summon.spawnX=summon.x;summon.spawnY=summon.y;this.b.units.push(summon);ownerRegistered(this.b,summon);if(kind==='eater')captureEater(this,summon);
        if(kind==='gleaner'){
            const pool=GLEAN_LIGHTS.filter(v=>v!==owner.gleanLast);
            summon.gleanLight=owner.gleanLast=pool[Math.min(pool.length-1,Math.floor(this.random()*pool.length))];
        }
        this.fx('ring',summon.x,summon.y-summon.h*.45,'#aeb9aa',48,undefined,
        reportSkill?{targetId:summon.id,kind:'summon',skill:reportSkill,rank:origin?.skillRank??rank}:undefined);this.skillSound('summon',owner.id,reportSkill,undefined,summon.id);return summon;
    }
    /** 반향령 · 다시 부르면 대열 전체를 새로 채운다. */
    private summonEchoes(p:Projectile,owner:Unit){
        for(const v of this.b.units)if(v.summonKind==='echo'&&v.summonOwner===owner.id&&!v.dead)v.summonDismissed=v.dead=true;
        for(let i=0;i<echoRule(p.skillRank).count;i++){
            const echo=this.spawnSummon(owner,'echo',owner.x,owner.y-owner.h*.6,p.skillRank||1,p.skill,{attackSide:p.attackSide,damageRoll:p.damageRoll,xyz:this.actorPoint(owner)});
            if(echo)echo.echoSlot=i;
        }
        this.alignEchoes(owner);
    }
    /**
     * Summons act once after the four player heroes finish and before the enemy team.
     * Offensive ghosts may move and attack in the same summon turn; the old small
     * movement step often produced a visually silent "move only" turn.
     */
    /** A persisted phase, not an invisible loop or part of the enemy turn. */
    private runSummonTurn(ownerId?:string){
        const b=this.b;
        for(const u of this.b.units.filter(v=>v.summoned&&!v.dead))this.expireSummon(u);
        const sewn=new Set<string>();
        const queue=this.actors(0).filter(u=>(u.summoned&&u.summonKind!=='eater'&&u.summonKind!=='echo'||!!u.enthrall)&&u.summonActionRound!==b.round&&!(u.stun||0)&&(!ownerId||u.summonOwner===ownerId||u.enthrall?.owner===ownerId)&&(u.summonKind==='gleaner'?!!u.glean||this.b.units.some(v=>this.gleanable(v)):
            // 한 소환자의 실은 같은 순간 한꺼번에 당겨진다. 걸린 적이 없으면 쉰다.
            u.summonKind==='sew'?!sewn.has(u.summonOwner||'')&&!!sewn.add(u.summonOwner||'')&&this.threads(this.unit(u.summonOwner||'')!).some(v=>v.caught.length>0):!!u.enthrall||this.actors(1).length>0)).map(u=>u.id);
        if(!queue.length)return 0;
        b.summonTurn={queue,index:0,stage:'approach',elapsed:0,hold:0,returnActive:b.active,practice:b.mode==='practice'&&!b.practiceCombat,afterActor:!!ownerId};
        b.phase='summon';b.side=0;b.turnAge=0;b.reviewDamage={};b.volley=undefined;
        this.message(`소환귀 차례 · ${queue.length}`);this.emit('change');this.emit('save');return queue.length;
    }
    private launchSummonBolt(s:Unit,target:Unit){
        const x=s.x,y=s.y-s.h*.52,dx=this.damageAim(target).x-x,dy=this.damageAim(target).y-y,n=Math.max(1,Math.hypot(dx,dy));
        const owner=s.summonOwner?this.unit(s.summonOwner):undefined,bounded=!!owner&&playerRangeApplies(owner,SKILLS.O12);
        if(bounded&&(this.spatialDistance(s,target)??n)>PLAYER_LANTERN_RANGE.reach+target.r)return;
        const p:Projectile={attackSide:s.summonDamageOrigin?.attackSide,damageRoll:s.summonDamageOrigin?.damageRoll,id:this.b.nextId++,skill:'O12',owner:s.id,side:0,x,y,vx:dx/n*1250,vy:dy/n*1250,prevVy:dy/n*1250,age:0,radius:6,damage:s.attack*SUMMON_TUNING.lantern.damage,blast:0,wind:0,mode:'summonBolt',color:'#acdded',bounces:0,pierces:0,apex:true,hit:[],phase:0,body:false,returnX:s.x,returnY:s.y,trail:[{x,y}],child:true,autonomous:true,rolled:0,shot:this.b.shot,emissions:99,fieldHits:[],amplification:1,launchX:x,launchY:y,gravityScale:0,drag:.006,phaseMode:'all',targetId:target.id,skillRank:1,...(bounded?{rangeRevision:1 as const,flightRange:{x,y,distance:PLAYER_LANTERN_RANGE.distance,seconds:PLAYER_LANTERN_RANGE.seconds},flightAge:0}:{})};
        p.visualRank = s.summonRank;
        this.b.projectiles.push(p);
        this.actionMarker(s, { phase: 'release', skill: p.skill, shot: p.shot });
    }
    private stepSummonBolt(p:Projectile,dt:number){
        const t=p.targetId?this.unit(p.targetId):undefined;
        if(!t||!this.guidanceTarget(this.unit(p.owner),t,false,p)){this.remove(p);return;}
        const tx=this.damageAim(t).x,ty=this.damageAim(t).y,dx=tx-p.x,dy=ty-p.y,n=Math.max(1,Math.hypot(dx,dy));
        if(!this.inWaterfall(p)){p.vx=dx/n*1250;p.vy=dy/n*1250;}
        const m=this.advanceProjectile(p,dt);this.waterEntry(p,m);const h=this.projectileCollision(p,m,p.radius,p.owner,p.hit,true,[],false);
        // Autonomous rays pass through coalition bodies without consuming the shot.
        if(h?.unit){this.flightContact(p,h);this.commitFlight(p,h);this.hurt(h.unit,p.damage,p.owner,true,p,p);this.fx('burst',p.x,p.y,p.color,35);this.remove(p);return;}
        this.commitFlight(p,m);p.vx=m.vx;p.vy=m.vy;
        if(this.counter%2===0){p.trail.push(this.flightPoint(p));if(p.trail.length>28)p.trail.shift();}
        if(p.age>(p.rangeRevision===1?PLAYER_LANTERN_RANGE.seconds:4.5))this.remove(p);
    }
    /** 아직 거두지도 맡지도 않은 적의 사체. 불러낸 몸에는 거둘 정기가 없다. */
    private gleanable(v:Unit){
        return v.dead&&v.side===1&&!v.summoned&&this.spatialRests(v)&&!v.honroObjectiveTarget&&!v.gleaned&&!v.honroMonsterState?.mergedInto&&!this.b.units.some(u=>u.glean?.corpse===v.id&&!u.dead);
    }
    /** 갈무리령 · 여러 기가 한꺼번에 떠나 거두고, 돌아와 나눈다. 모두 끝나면 거짓. */
    private stepGleaners(team:Unit[],begin:boolean,dt:number){
        if(begin){
            const pairs=team.filter(u=>!u.glean).flatMap(u=>{const at=this.actorPoint(u);return this.b.units.filter(v=>this.gleanable(v)).map(v=>{const q=this.actorPoint(v);return {u,v,d:Math.hypot(q.x-at.x,q.y-at.y,q.z-at.z)};}).filter(row=>row.d<=gleanRule(u.summonRank).move);}).sort((a,b)=>a.d-b.d||a.u.id.localeCompare(b.u.id));
            for(const {u,v} of pairs)if(!u.glean&&this.gleanable(v)){u.glean={stage:'out',corpse:v.id,age:0};u.moveLeft=gleanRule(u.summonRank).move;}
        }
        let busy=false;
        for(const [slot,u] of team.entries())if(this.stepGleaner(u,slot,dt))busy=true;
        return busy;
    }
    private gleanColor(u:Unit){return {red:'#d9675a',blue:'#7fb2cf',gold:'#e2bd68'}[u.gleanLight??'red'];}
    private stepGleaner(u:Unit,slot:number,dt:number){
        const g=u.glean,owner=u.summonOwner?this.unit(u.summonOwner):undefined;
        const stop=()=>{delete u.glean;u.moveLeft=0;return false;},turn=(stage:NonNullable<Unit['glean']>['stage'])=>{g!.stage=stage;g!.age=0;return true;};
        if(!g)return false;if(!owner||owner.dead)return stop();
        g.age+=dt;const visual={skill:'O11',rank:u.summonRank};
        if(g.stage==='out'){
            const corpse=this.unit(g.corpse);if(!corpse||corpse.gleaned)return stop();
            const at=this.actorPoint(corpse),q=this.actorPoint(owner),n=Math.hypot(q.x-at.x,q.y-at.y)||1,goal={x:at.x+(q.x-at.x)/n*.95,y:at.y+(q.y-at.y)/n*.95,z:at.z+.75};
            if(!this.spiritFly(u,goal,dt,gleanTime.out))return u.moveLeft>0||stop();
            // 거두기 시작한 순간 그 몸은 비워진다. 나르는 이가 사라져도 되돌아오지 않는다.
            corpse.gleaned=true;this.skillSound('gather',u.id,'O11',this.b.shot,corpse.id,true);
            this.emit('fx',{name:'soulDraw',x:corpse.x,y:corpse.y,x2:u.x,y2:u.y,color:this.gleanColor(u),size:corpse.h,targetId:corpse.id,xyz:at,xyz2:this.actorPoint(u),visual});
            return turn('draw');
        }
        if(g.stage==='draw')return g.age<gleanTime.draw||turn('back');
        if(g.stage==='back'){
            const at=this.actorPoint(owner),a=(owner.angle+55+slot*72)*Math.PI/180;u.moveLeft=1e3;
            if(!this.spiritFly(u,{x:at.x+Math.cos(a)*.85,y:at.y-Math.sin(a)*.85,z:at.z+.30},dt,gleanTime.back)&&g.age<4)return true;
            for(const ally of this.gleanAllies(u,owner))this.emit('fx',{name:'gleanLight',x:u.x,y:u.y-u.h*.5,x2:ally.x,y2:ally.y-ally.h*.6,color:this.gleanColor(u),size:20,targetId:ally.id,xyz:this.actorPoint(u),xyz2:this.actorPoint(ally),visual});
            return turn('give');
        }
        if(g.age<gleanTime.give)return true;
        // 숨결이 가슴에 닿는 이 순간에 한 번 나눈다.
        const rule=gleanRule(u.summonRank),light=u.gleanLight??'red';
        for(const ally of this.gleanAllies(u,owner)){
            const hp=ally.hp;
            ally.hp=Math.min(ally.maxHp,hp+Math.round(ally.maxHp*(rule.hp+(light==='red'?rule.red:0))));
            ally.focus=Math.min(ally.maxFocus,ally.focus+Math.round(ally.maxFocus*(rule.mp+(light==='blue'?rule.blue:0))));
            if(light==='gold')ally.goldEdge=Math.max(ally.goldEdge||0,rule.gold);
            healed(this.b,ally,owner.id,hp,'O11');
        }
        this.skillSound('recover',owner.id,'O11',this.b.shot,u.id,true);
        return stop();
    }
    private gleanAllies(u:Unit,owner:Unit){
        return this.b.units.filter(v=>equipmentActor(v)&&!v.dead&&v.hp>0&&(v===owner||this.actorGap(owner,v)<=gleanRule(u.summonRank).reach));
    }
    /** 소환자에게 이어진 살아 있는 실과, 그 선분에 걸린 적. */
    threads(owner:Unit){
        const to=this.damageAim(owner);
        return this.b.units.filter(u=>u.summonKind==='sew'&&!u.dead&&u.summonOwner===owner.id).map(u=>{
            const from=this.damageAim(u);
            return {u,from,to,caught:this.actors(1).flatMap(t=>{const h=this.attackAllows(t,u.id)&&this.damageSweep(t,from,to,sewWidth*112.5);return h?[{t,h}]:[];})};
        });
    }
    /** 매혼령 · 각 고정점에서 소단까지의 선분이 벽을 지나 적만 벤다. 걸린 적마다 잘린 자리가 남는다. */
    private pullThreads(owner:Unit){
        const threads=this.threads(owner),run=(a:number,b:number,t:number)=>a+(b-a)*t;let pulled:Unit|undefined,cut=0;
        for(const {u,from,to,caught} of threads){
            pulled=u;u.summonActionRound=this.b.round;const effect=this.effective(SKILLS.O13,owner),visual={skill:'O13',rank:u.summonRank};
            this.emit('fx',{name:'soulThread',x:from.x,y:from.y,x2:to.x,y2:to.y,color:'#c75c54',size:4,xyz:from.xyz,xyz2:to.xyz,visual});
            for(const {t,h} of caught){
                if(t.dead)continue;
                const x=run(from.x,to.x,h.t),y=run(from.y,to.y,h.t);
                this.emit('fx',{name:'threadCut',x,y,x2:to.x,y2:to.y,color:'#c75c54',size:t.h*.5,targetId:t.id,xyz:h.xyz,xyz2:to.xyz,visual});
                this.skillSound('pierce',u.id,'O13',this.b.shot,t.id,true,undefined,{ordinal:cut++});
                this.hurt(t,effect.damage/skillDamageFactor(owner.ranks.O13||1)*skillDamageFactor(u.summonRank||1),u.id,false,undefined,{x,y,xyz:h.xyz,drawn:to.xyz&&from.xyz&&{x:to.xyz.x-from.xyz.x,y:to.xyz.y-from.xyz.y,z:to.xyz.z-from.xyz.z}} as Vec,'normal','O13',{...u.summonDamageOrigin,skill:'O13',shot:this.b.shot,skillRank:u.summonRank,autonomous:true});
            }
        }
        if(pulled)this.skillSound('launch',pulled.id,'O13',this.b.shot,undefined,true);
    }
    /** 섭혼된 몸은 싸울 상대가 없어도 한 번의 행동을 쓴다. */
    private spendThrall(u:Unit){u.summonActionRound=this.b.round;if(u.enthrall&&--u.enthrall.actions<=0)this.releaseEnemy(u);}
    visualReviewManaged=false;
    private visualReviewSilence=0;
    private waitForVisualReview(dt:number){
        if(!this.visualReviewManaged)return false;
        this.visualReviewSilence+=dt;
        return this.visualReviewSilence<2;
    }
    private consumeActionReview(dt:number){
        this.b.reviewLeft=Math.max(0,(this.b.reviewLeft||0)-dt);
        if(this.b.reviewLeft<=1e-8)this.finishAction(true);
    }
    advanceVisualReview(dt:number,effectsPlaying:boolean){
        this.visualReviewSilence=0;
        if(effectsPlaying||dt<=0)return;
        const {phase,summonTurn:t,visualReview,projectiles}=this.b;
        if(phase==='review'&&visualReview&&!true)this.consumeActionReview(dt);
        if(phase==='summon'&&t?.stage==='wait'&&t.visualReview&&!projectiles.length){
            t.hold=Math.max(0,t.hold-dt);
            if(t.hold<=1e-8){t.hold=0;delete t.visualReview;this.stepSummonTurn(0);}
        }
    }
    private stepSummonTurn(dt:number){
        const b=this.b,t=b.summonTurn;if(!t){this.completeTeamTransition();return;}
        if(t.stage==='wait'&&t.visualReview&&this.waitForVisualReview(dt))return;
        if(this.checkEnd())return;
        if(t.index>=t.queue.length){b.active=t.returnActive;delete b.summonTurn;b.reviewFocus=undefined;
            if(t.practice){this.resetPractice();}else if(t.afterActor)this.advanceAfterAction();else this.completeTeamTransition();return;}
        const u=this.unit(t.queue[t.index]);if(!u||u.dead||u.summonKind==='gleaner'&&u.summonActionRound===b.round){t.index++;delete t.entry;t.stage='approach';t.elapsed=0;t.start=undefined;t.destination=undefined;return;}
        b.active=u.id;
        if(t.stage==='approach'&&!t.start){
            t.entry??={elapsed:0,passed:false};
            if(!this.automatedEntryReady(dt,t.entry))return;
        }
        if((u.summonKind==='gleaner'||u.summonKind==='sew')&&t.stage==='approach'){
            const owner=this.unit(u.summonOwner||''),next=()=>{t.stage='wait';t.elapsed=0;t.hold=this.actionReviewSeconds();this.emit('change');this.emit('save');};
            if(!owner){t.index++;delete t.entry;return;}
            const begin=!t.start;if(begin){t.start={x:u.x,y:u.y};this.emit('change');}
            t.elapsed+=dt;b.reviewFocus={x:u.x,y:u.y-u.h*.5};
            if(u.summonKind==='sew'){
                // 팽팽해지는 동안 실이 아니라 걸린 적을 본다.
                const mark=this.threads(owner).find(v=>v.caught.length)?.caught[0].t;if(mark)b.reviewFocus={x:mark.x,y:mark.y-mark.h*.5};
                if(t.elapsed>SEW_DRAW){this.pullThreads(owner);next();}
                return;
            }
            const team=t.queue.slice(t.index).map(id=>this.unit(id)).filter((v):v is Unit=>!!v&&!v.dead&&v.summonKind==='gleaner');
            if(this.stepGleaners(team,begin,dt))return;
            for(const v of team)if(v!==u)v.summonActionRound=b.round;
            next();return;
        }
        const kind=u.enthrall?'thrall':u.summonKind||'lantern',owner=u.summonOwner?this.unit(u.summonOwner):undefined,baseConfig=kind==='lantern'&&owner&&playerRangeApplies(owner,SKILLS.O12)?{...SUMMON_TUNING[kind],reach:PLAYER_LANTERN_RANGE.reach}:SUMMON_TUNING[kind],groundBound=!!u.enthrall&&!flyingEnemy(u);
        const nativeFlight=!!(b as any).honroTopview&&(u.enthrall?!!(u as any).hpx?.target:!groundBound&&!(kind==='lantern'&&u.summonXYZ));
        const cfg=groundBound?{...baseConfig,move:u.maxMove}:baseConfig;
        if(!u.enthrall)u.summonFloating=!groundBound;
        const distanceTo=(target:Unit)=>this.spatialDistance(u,target)??Math.hypot(target.x-u.x,target.y-target.h*.5-u.y+u.h*.5);
        if(t.stage==='approach'){
            if(!t.start){
                if(!(b as any).honroTopview)delete u.groundedByPull;
                const owner=u.summonOwner?this.unit(u.summonOwner):u.enthrall?.owner?this.unit(u.enthrall.owner):undefined,mark=owner?passiveRank(owner,'OP02'):0;
                // Score each approach once. A usable ward or bite on this
                // floor takes precedence over a nearer body through a wall.
                let target:Unit|undefined,best=Infinity;
                for(const v of this.actors(1)){
                    if(!this.attackAllows(v,u.id))continue;
                    const d=distanceTo(v);
                    const marked=owner&&charms(this,v).length>0;
                    const value=d-(marked?170+mark*35:0);
                    if(value-1000>=best)continue;
                    const immediate=d<=cfg.reach+v.r&&this.spatialLinkClear(u,v);
                    const score=value-(immediate?1000:0);
                    if(score<best){best=score;target=v;}
                }
                if(!target){this.spendThrall(u);t.index++;delete t.entry;return;}
                t.targetId=target.id;t.start={x:u.x,y:u.y};const dx=target.x-u.x,dy=target.y-target.h*.5-(u.y-u.h*.5),distance=groundBound?Math.abs(dx):Math.hypot(dx,dy),stop=kind==='lantern'?cfg.reach*.58:cfg.reach*.62,travel=Math.min(cfg.move,Math.max(0,distance-stop));
                t.destination=kind==='lantern'&&u.summonXYZ?{x:u.x,y:u.y}:
                    {x:clamp(u.x+dx/(distance||1)*travel,30,b.width-30),y:groundBound?u.y:clamp(u.y+dy/(distance||1)*travel,60,b.height-30)};
                if(groundBound||nativeFlight){u.moveLeft=cfg.move;if(!u.enthrall)u.walkSpeed=cfg.speed;}
                u.intent='영체 추적';u.anim=.4;this.emit('change');
            }
            t.elapsed+=dt;const a=t.start!,d=t.destination!,distance=Math.hypot(d.x-a.x,d.y-a.y);let progress=distance>1?Math.min(1,t.elapsed*cfg.speed/distance):1;
            const target=t.targetId?this.unit(t.targetId):undefined;
            const worldWalking=(groundBound||nativeFlight)&&target?
                this.spatialSummonWalk(u,target,cfg.reach*.62,dt,cfg.reach):undefined;
            if(worldWalking!==undefined)progress=worldWalking?0:1;
            else if(groundBound){
                const before=u.x,remaining=Math.abs(d.x-u.x);
                if(remaining>3&&u.moveLeft>0)this.walk(u,Math.sign(d.x-u.x),Math.min(dt,remaining/cfg.speed),true);
                progress=remaining>3&&Math.abs(u.x-before)>0.1&&u.moveLeft>0?0:1;
            }else{
                const x=a.x+(d.x-a.x)*progress,y=a.y+(d.y-a.y)*progress;
                const drift=this.spatialSummonDrift(u, d.x, d.y);
                if(drift===undefined){u.x=x;u.y=y;}
                else progress = drift ? 0 : 1;
            }
            u.vx=u.vy=0;
            if(worldWalking===undefined)u.facing=d.x>=a.x?1:-1;
            b.reviewFocus={x:u.x,y:u.y-u.h*.5};
            if(progress<1){u.moving=.1;if(this.counter%12===0)this.fx('spark',u.x,u.y-u.h*.5,'#a995d6',16);return;}
            t.stage='attack';t.elapsed=0;
        }
        if(t.stage==='attack'){
            const center={x:u.x,y:u.y-u.h*.5};
            if(kind==='lantern'){
                const targets=this.actors(1).filter(e=>this.attackAllows(e,u.id)&&distanceTo(e)<=cfg.reach+e.r&&this.spatialLinkClear(u,e)).sort((a,c)=>(charms(this,c).length?1:0)-(charms(this,a).length?1:0)).slice(0,(u.summonRank||1)<4?1:2);
                if(targets.length)this.onAttackStart?.(u.id);
                for(const target of targets)this.launchSummonBolt(u,target);
                this.fx('rune',center.x,center.y,'#c4e6ef',90);this.message(`${u.name} · ${targets.length}명 동시 추적탄`);if(targets.length&&!this.skillSound('launch',u.id,(u as any).honroReportSkill||'O01',b.round,undefined,true))this.emit('sound',{name:'spiritCast'});
            }else{
                const target=this.actors(1).filter(v=>this.attackAllows(v,u.id)&&distanceTo(v)<=cfg.reach+v.r&&this.spatialLinkClear(u,v))
                    .sort((a,c)=>Number(c.id===t.targetId)-Number(a.id===t.targetId)||distanceTo(a)-distanceTo(c))[0];
                if(target&&distanceTo(target)<=cfg.reach+target.r){
                    this.onAttackStart?.(u.id);
                    this.hurt(target,u.attack*cfg.damage,u.id,true,undefined,center,'normal',undefined,u.enthrall||u.summonDamageOrigin);
                    const from=this.damageAim(u),to=this.damageAim(target);
                    this.emit('fx',{name:'line',x:center.x,y:center.y,x2:target.x,y2:target.y-target.h*.5,color:'#caa8e6',size:8,
                        ...(from.xyz&&to.xyz?{xyz:from.xyz,xyz2:to.xyz,visual:{skill:(u as any).honroReportSkill,rank:u.summonRank}}:null)});this.fx('slash',target.x,target.y-target.h*.5,'#caa8e6',82);if(!this.skillSound('launch',u.id,(u as any).honroReportSkill||'O01',b.round,undefined,true))this.emit('sound',{name:'sword'});this.message(`${u.name} · ${target.name} 공격`);
                }else this.message(`${u.name} · 추적 계속`);
            }
            u.anim=.75;t.stage='wait';t.elapsed=0;t.hold=this.actionReviewSeconds();
            this.emit('change');this.emit('save');
        }
        if(t.stage==='wait'){
            if(this.actionMotionPending()){t.hold=this.actionReviewSeconds();return;}
            if(b.projectiles.length||t.visualReview&&this.visualReviewManaged&&this.visualReviewSilence<2)return;
            t.hold-=dt;if(t.hold>0)return;
            delete t.visualReview;
            this.spendThrall(u);
            t.index++;delete t.entry;t.stage='approach';t.elapsed=0;t.start=undefined;t.destination=undefined;t.targetId=undefined;b.reviewDamage={};b.reviewFocus=undefined;
        }
    }
    private completeTeamTransition(){const b=this.b;this.transitionRecovery=false;delete b.automatedTransitionAge;b.teamEnds[b.side]++;monsterRound(this);this.triggerDelays(b.side);b.phase='transition';b.turnAge=0;this.emit('save');}
    private tickCurses(){
        for(const u of this.b.units){
            if(u.manifestedUntil!==undefined&&u.manifestedUntil<this.b.round){if(!u.dead)this.actorSound(u,'unseal','O08');u.manifested=false;u.revealSpiritToParty=false;u.formDamageTakenBonus=0;delete u.manifestedUntil;}
            if(u.betrayalUntil!==undefined&&u.betrayalUntil<this.b.round){if(!u.dead)this.actorSound(u,'unseal','O07');delete u.betrayalUntil;}
            if(u.soulBonusUntil!==undefined&&u.soulBonusUntil<this.b.round){u.soulAffinityBonus=0;u.soulDefenseBonus=0;delete u.soulBonusUntil;}
            if(u.earthbind&&u.earthbind.until<this.b.round){if(!u.dead)this.actorSound(u,'unseal','O10');delete u.earthbind;}
            if(u.dead||u.eaterCapturedBy)continue;
            if(u.earthbind){const v=u.earthbind,caster=this.unit(v.owner);if(caster&&this.attackAllows(u,caster.id,v))this.hurt(u,v.damage,caster.id,false,undefined,undefined,'normal','O10',{attackSide:v.attackSide,damageRoll:v.damageRoll,skill:'O10',shot:v.shot,autonomous:true,honroReportSource:(u as any).honroEarthReport});}
            if(!(u.curseTurns||0))continue;const owner=u.curseOwner?this.unit(u.curseOwner):undefined;if((u.curseDamage||0)>0&&owner&&this.attackAllows(u,(u as any).honroDotOwner||owner.id,{autonomous:u.curseAutonomous})){this.hurt(u,u.curseDamage!,(u as any).honroDotOwner||owner.id,false,undefined,undefined,'normal',undefined,{...u.curseDamageOrigin,skill:(u as any).honroDotSkill,honroReportSource:(u as any).honroDotReport});this.fx('text',u.x,u.y-u.h-24,'#c388d2',13,'저주');}
            u.curseTurns!--;if((u.curseTurns||0)<=0){if(!u.dead)this.actorSound(u,'unseal');u.curseTurns=0;u.curseDamage=0;u.curseAttack=0;u.curseArmor=0;u.curseOwner=undefined;}
        }
    }
    private occultImpact(p:Projectile,h?:Collision){
        const owner=this.creditUnit(this.unit(p.owner));if(!owner)return false;
        const target=h?.unit,rank=p.skillRank||1;
        if(SUMMONS.has(p.mode))this.emit('sound',{name:'spiritSummon'});
        else if(!['curseDot','curseChain'].includes(p.mode)&&(h?.terrain||!p.damage||p.mode==='curseManifest'))this.emit('sound',{name:'spiritImpact'});
        if(['curseLight','curseBetray','curseBind','curseEarth'].includes(p.mode)){
            if(target){
                if(p.mode==='curseLight'&&target.side===1&&!target.dead){applyLightness(this,target,p);this.curseMark(target,owner,p,rank,'#d8c39a');}
                this.hurt(target,p.damage,p.owner,true,p,h);
                if(p.mode==='curseEarth'&&target.side===1&&!target.dead){
                    renewCharm(target,'earth');(target as any).honroEarthReport=p.honroReportSource;
                    target.earthbind={equipmentPull:gearHas(p,'so_converge')&&gearBody(p)?{x:target.x,y:target.y,xyz:this.spatialEarthSupport(target),used:false}:undefined,attackSide:p.attackSide,damageRoll:p.damageRoll,owner:owner.id,rank,shot:p.shot,until:this.b.round+earthbindRule(rank).rounds-1,damage:p.damage,autonomous:true};
                    target.moveLeft=0;delete target.aiMove;delete target.moveTarget;
                    this.curseMark(target,owner,p,rank,'#b6a788');
                }else if(p.mode==='curseBetray'||p.mode==='curseBind')this.applyCurse(target,owner,p.mode==='curseBetray'?'betray':'bind',0,rank,p);
            }
            this.remove(p);return true;
        }
        if(p.mode==='curseManifest'){
            for(const t of this.b.units)if(!t.dead&&this.attackAllows(t,p.owner,p)&&this.spatialCurseContains(t,p,p.blast,target)){
                this.hurt(t,p.damage,p.owner,false,p,p);
                if(!t.dead&&t.side===1)this.manifest(t,owner,rank);
            }
            this.remove(p);return true;
        }
        if(p.mode==='curseEnthrall'){if(target)this.captureEnemy(target,owner,rank,p);this.remove(p);return true;}
        if(p.mode==='curseDot'||p.mode==='curseChain'){
            this.blast(p.x,p.y,p.blast,p.damage,p.owner,false,p);for(const t of this.b.units)if(!t.dead&&this.attackAllows(t,p.owner,p)&&t.side!==owner.side&&t.side!==2&&Math.hypot(t.x-p.x,t.y-t.h*.5-p.y)<p.blast+t.r)this.applyCurse(t,owner,p.mode==='curseDot'?'dot':'chain',p.damage*(p.mode==='curseDot'?.40:.30),1,p);this.remove(p);return true;
        }
        if(p.mode==='summonEcho'){this.summonEchoes(p,owner);this.remove(p);return true;}
        const kind=({summonLantern:'lantern',summonGleaner:'gleaner',summonSew:'sew',summonEater:'eater'} as const)[p.mode as 'summonLantern'];
        if(!kind)return false;
        if(p.mode==='summonSew'&&!h?.terrain){this.remove(p);return true;}
        this.spawnSummon(owner,kind,p.x,p.y,rank,p.skill,p);this.remove(p);return true;
    }
    impact(p:Projectile,h:Collision){this.flightContact(p,h);return this.audioScope(p.owner,p.skill,p.shot,()=>{const bounced=p.bounces,vx=p.vx,vy=p.vy;
        this.resolveImpact(p,h);
        if(h.terrain){const reflected=p.bounces!==bounced||p.vx*vx+p.vy*vy<0;this.skillSound(reflected?'reflect':'block',p.owner,p.skill,p.shot, h.terrain.id,!!p.autonomous,h.terrain.mat);}},!!p.autonomous);}
    private resolveImpact(p: Projectile, h: Collision) {
        if(h.screen){cutByScreen(this,p,h.screen,h);return;}
        if(keeperImpact(this,p,h))return;
        if(h.unit&&!this.attackAllows(h.unit,p.owner,p))return;
        p.x = h.x;
        p.y = h.y;
        p.directId = h.unit?.id;
        const u = this.unit(p.owner), s = SKILLS[p.skill];
        if (!u) {
            this.remove(p);
            return;
        }
        if(h.unit&&gearBody(p)&&equipmentActor(u)&&equipmentActor(h.unit)&&h.unit.id!==u.id&&this.allegiance(h.unit)===this.allegiance(u)){
            if(gearPass(this,h.unit,p)){return;}
            if(gearAlly(this,h.unit,u,p)){this.remove(p);return;}
        }
        if(gearReturn(this,p,h))return;
        if(redesignImpact(this,p,h))return;
        if((CURSES.has(p.mode)||SUMMONS.has(p.mode))&&this.occultImpact(p,h))return;
        if(p.mode==='spiritConverge'){convergeAt(this,p);return;}
        if(p.mode==='liftGhost'||p.mode==='traceWraith'){
            const target=h.unit;
            if(target){
                this.hurt(target,p.damage,p.owner,true,p,h);
                if(!target.dead&&target.side===1&&p.mode==='liftGhost'&&!p.echoSource&&hoist(this,target,p))this.curseMark(target,this.creditUnit(u)!,p,p.skillRank||1,'#b9a3dc');
                if(p.mode==='traceWraith'&&!p.echoSource&&this.retraceWraith(p,target))return;
            }else this.emit('sound',{name:'spiritImpact'});
            this.fx('burst',p.x,p.y,p.color,36);this.remove(p);return;
        }
        if(p.mode==='spiritLance'){
            if(h.unit)this.hurt(h.unit,p.damage,p.owner,true,p,h);else this.emit('sound',{name:'spiritImpact'});this.fx('burst',p.x,p.y,p.color,36);this.remove(p);return;
        }
        if ((p.mode === 'bounce' || p.mode === 'ricochet' || p.mode === 'shieldthrow') && h.terrain && p.bounces === 0) {
            const dot = p.vx * h.n.x + p.vy * h.n.y;
            p.vx = (p.vx - 2 * dot * h.n.x) * .84;
            p.vy = (p.vy - 2 * dot * h.n.y) * .84;
            p.x += h.n.x * 3;
            p.y += h.n.y * 3;
            p.bounces++;
            this.fx('spark', p.x, p.y, p.color, 25);
            this.emit('sound', { name: 'ricochet' });
            return;
        }
        if (p.body) {
            if (p.mode === 'dash' && h.terrain && h.terrain.hp < 9999 && p.pierces === 0) {
                this.damageTerrain(h.terrain, 200 * u.attack, 0, p.owner,p);
                if (h.terrain.broken) {
                    p.pierces++;
                    // Resume from this contact; the next sweep sees any solid behind it.
                    return;
                }
            }
            this.bodyFinish(p, h);
            return;
        }
        if (p.mode === 'stormBolt') {
            const start = p.trail[0] || { x: p.x, y: p.y - 80 };
            this.emit('fx', { name: 'line', x: start.x, y: start.y, x2: h.x, y2: h.y, color: p.color, size: 3 });
        }
        if (p.mode === 'iceShard' && h.unit){
            keeperBindingReplaced(h.unit);h.unit.bound = Math.max(h.unit.bound, 1);}
        if (p.mode === 'grapple') {
            if (h.terrain) {
                const targetX = clamp(h.x + h.n.x * (u.r + 5), 25, this.b.width - 25), targetY = h.n.y < -.3 ? topAt(h.terrain, h.x) - u.h * .5 : h.y;
                p.returnX = targetX;
                p.returnY = targetY;
                p.mode = 'grappletravel';
                p.x = u.x;
                p.y = u.y - u.h * .5;
                const d = Math.max(1, Math.hypot(targetX - p.x, targetY - p.y));
                p.vx = (targetX - p.x) / d * 610;
                p.vy = (targetY - p.y) / d * 610;
                p.body = true;
                p.radius = u.r;
                p.age = 0;
                u.airborne = true;
                this.fx('line', p.x, p.y, p.color, 20);
                return;
            }
            if (h.unit)
                this.hurt(h.unit, p.damage, p.owner, true, p, h);
            this.remove(p);
            return;
        }
        if (p.mode === 'marker') {
            this.fx('rune', p.x, p.y, '#ffd6a0', 90);
            this.fx('meteor', p.x, p.y, '#fbd2a3', 95);
            p.mode = 'meteor';p.drag=.025;p.gravityScale=1;
            p.y = Math.min(-170, h.y - 600);
            p.vx = 0;
            p.vy = 620;
            p.wind = 0;
            p.radius = 22;
            p.age = 0;
            p.trail = [];
            this.emit('sound', { name: 'meteor' });
            return;
        }
        if(p.mode==='seekRain'){this.splitRain(p);return;}
            if (p.mode === 'cluster' || p.mode === 'rain') {
            this.blast(p.x, p.y, 32, 12, p.owner, false, p);
            this.remove(p);
            return;
        }
        if (p.mode === 'delay' || p.mode === 'sticky') {
            if (p.mode === 'sticky' && h.unit)
                this.hurt(h.unit, p.damage, p.owner, true, p, h);
            this.createZone(p, p.mode === 'sticky' ? 'bomb' : 'delay', h.unit);
            this.emit('sound',{name:'qiWave'});
            this.remove(p);
            return;
        }
        if (p.mode === 'wall') {
            if (h.unit)
                this.hurt(h.unit, p.damage, p.owner, true, p, h);
            const x = clamp(p.x - 20, 15, this.b.width - 55), sf = this.surface(x + 20, p.y - 8, this.b.height + 100);
            const base = sf ? sf.y : clamp(p.y, 80, this.b.height - 80);
            const own = this.b.terrain.filter(t => !t.broken && t.owner === p.owner && t.mat === 'ice');
            if (own.length >= 2) {
                own[0].broken = true;
                this.b.sceneVersion++;
            }
            // Never entomb a unit inside a newly created wall.
            const crowded = this.b.units.some(a => !a.dead && !a.eaterCapturedBy && Math.abs(a.x - (x + 20)) < a.r + 25 && a.y > base - 100 && a.y - a.h < base);
            const wx = crowded ? clamp(x + u.facing * 58, 15, this.b.width - 55) : x;
            this.b.terrain.push({ id: 'ice' + this.b.nextId++, x: wx, y: base - 105, w: 40, h: 105, mat: 'ice', hp: Math.round(65 * u.attack), maxHp: Math.round(65 * u.attack), expires: this.b.round + 3, owner: p.owner });
            this.b.sceneVersion++;
            this.fx('burst', wx + 20, base - 45, '#b1ecf3', 70);
            this.remove(p);
            return;
        }
        if (p.mode === 'frost') {
            this.blast(p.x, p.y, p.blast, p.damage, p.owner, false, p);
            this.createZone(p, 'frost');
            for (const w of this.b.waters)
                if (w.kind !== 'lava' && p.x > w.x - p.blast && p.x < w.x + w.w + p.blast && Math.abs(p.y - w.y) < p.blast) {
                    w.frozen = this.b.round + 2;
                    const ix = Math.max(w.x, p.x - p.blast), iw = Math.min(w.x + w.w, p.x + p.blast) - ix;
                    if (iw > 12) {
                        const iy = w.y - 3;
                        this.b.terrain.push({ id: 'frozen' + this.b.nextId++, x: ix, y: iy, w: iw, h: 7, mat: 'ice', hp: 42, maxHp: 42, expires: this.b.round + 3 });
                        for (const v of this.b.units)
                            if (!v.dead && !v.eaterCapturedBy && !v.fixed && v.x > ix && v.x < ix + iw && v.y > iy && v.y - v.h < iy) {
                                v.y = iy;
                                v.vy = 0;
                            }
                        this.b.sceneVersion++;
                    }
                }
            for (const t of this.b.units)
                if (!t.dead && this.attackAllows(t,p.owner,p) && dist({ x: t.x, y: t.y - t.h * .5 }, p) < p.blast)
                    {keeperBindingReplaced(t);t.bound = Math.max(t.bound, 1);}
            this.remove(p);
            return;
        }
        if (p.mode === 'lightning') {
            this.blast(p.x, p.y, p.blast, p.damage, p.owner, false, p);
            for (const w of this.b.waters)
                if (w.kind !== 'lava' && p.x > w.x - 45 && p.x < w.x + w.w + 45 && p.y > w.y - 55 && p.y <= waterFloor(w,p.x)+55) {
                    for (const t of this.b.units)
                        if (!t.dead && t.x > w.x && t.x < w.x + w.w && t.y >= w.y - 8 && t.y <= waterFloor(w,t.x)+8) {
                            this.hurt(t, 27 * u.attack, p.owner, false, p);
                            this.fx('line', t.x, t.y - t.h * .5, p.color, 40);
                        }
                }
            this.remove(p);
            return;
        }
        if (p.mode === 'gravity') {
            for (const t of this.b.units) {
                if (t.dead || !this.attackAllows(t,p.owner,p) || t.id === u.id)
                    continue;
                const d = dist({ x: t.x, y: t.y - t.h * .5 }, p);
                if (d < p.blast) {
                    this.hurt(t, p.damage, p.owner, false, p);
                    this.worldMotionPull(u, t, p);
                }
            }
            this.fx('ring', p.x, p.y, p.color, p.blast);
            this.fx('rune', p.x, p.y, p.color, 85);
            this.emit('sound',{name:'qiWave'});
            this.remove(p);
            return;
        }
        if (p.mode === 'resonate') {
            const zone = this.b.zones.find(z => dist(z, p) < z.radius + 50);
            if (zone) {
                this.b.zones = this.b.zones.filter(z => z.id !== zone.id);
                this.blast(zone.x, zone.y, 155, 88 * u.attack, p.owner, false, p);
                this.message('공명 · 기존 마법 영역을 증폭했다.');
            }
            else
                this.blast(p.x, p.y, p.blast, p.damage, p.owner, false, p);
            this.remove(p);
            return;
        }
        if ((p.mode === 'firetrail' || p.mode === 'groundwave') && h.terrain && h.n.y < -.3) {
            p.phase = 2;
            p.y = h.y - 6;
            p.vx = Math.sign(p.vx || u.facing) * 300;
            p.vy = 0;
            p.rolled = 0;
            if (p.mode === 'firetrail')
                this.createZone(p, 'fire');
            return;
        }
        if (ARROWS.has(p.mode) || p.mode === 'shieldthrow') {
            if (h.unit) {
                const target = h.unit;
                if (p.mode === 'shieldthrow')
                    target.shield = Math.max(0, target.shield - 30);
                this.hurt(target, p.damage, p.owner, true, p, h);
                p.hit.push(target.id);
                ;
                ;
                if (p.mode === 'bind')
                    {keeperBindingReplaced(target);target.bound = Math.max(target.bound, 1);}
                if (p.mode === 'break') {
                    target.breaks = 2;
                    target.shield = 0;
                }
                if (p.mode === 'mark') {
                    target.mark = 1;
                    target.markSide = u.side;
                }
                if (p.mode === 'pierce' && p.pierces === 0) {
                    p.pierces++;
                    p.damage *= .72;
                    p.x += Math.sign(p.vx) * 5;
                    return;
                }
            }
            if (h.terrain) {
                this.damageTerrain(h.terrain, p.damage * s.terrain, 0, p.owner,p);
                if (p.mode === 'pierce' && p.pierces === 0 && h.terrain.mat === 'wood') {
                    p.pierces++;
                    p.damage *= .72;
                    p.x += Math.sign(p.vx) * (h.terrain.w + 8);
                    return;
                }
            }
            this.fx('spark', p.x, p.y, p.color, 28);
            if(!h.unit)this.emit('sound', { name: 'arrowhit' });
            this.remove(p);
            return;
        }
        this.blast(p.x, p.y, p.blast, p.damage, p.owner, false, p);
        this.remove(p);
    }

    private launchUltimateChildren(p:Projectile){
        const owner=this.unit(p.owner);if(!owner)return false;
        const enemies=this.b.units.filter(v=>this.guidanceTarget(owner,v));
        if(p.mode==='arcaneJudgment'){
            const targets=enemies.map(v=>({v,d:Math.hypot(this.damageAim(v).x-p.x,this.damageAim(v).y-p.y)})).filter(x=>x.d<1250).sort((a,b)=>a.d-b.d).slice(0,9);
            this.fx('burst',p.x,p.y,'#d89cff',150);this.fx('ring',p.x,p.y,'#b76cff',210);this.fx('rune',p.x,p.y,'#efe0ff',170);this.emit('sound',{name:'boom'});
            if(!targets.length){this.blast(p.x,p.y,p.blast*1.3,p.damage*.7,p.owner,false,p);this.remove(p);return true;}
            for(const {v} of targets){const dx=this.damageAim(v).x-p.x,dy=this.damageAim(v).y-p.y,len=Math.max(1,Math.hypot(dx,dy)),speed=920;
                const c:Projectile={...p,id:this.b.nextId++,mode:'arcBolt',targetId:v.id,vx:dx/len*speed,vy:dy/len*speed,prevVy:dy/len*speed,wind:0,damage:p.damage*.72,blast:34,radius:5,age:0,apex:true,body:false,child:true,autonomous:true,hit:[],trail:[{x:p.x,y:p.y}],fieldHits:[...(p.fieldHits||[])],emissions:99,hpxChildCount:targets.length};this.b.projectiles.push(c);
                this.fx('line',p.x,p.y,'#d8a6ff',42,undefined);
            }
            this.remove(p);return true;
        }
        if(p.mode==='starHunt'){
            const targets=enemies.map(v=>({v,d:Math.hypot(this.damageAim(v).x-p.x,this.damageAim(v).y-p.y)})).filter(x=>x.d<1550).sort((a,b)=>a.d-b.d).slice(0,7);
            this.fx('burst',p.x,p.y,'#f7df8c',115);this.fx('ring',p.x,p.y,'#fff2b2',170);this.emit('sound',{name:'split'});
            if(!targets.length){this.remove(p);return true;}
            for(const [i,{v}] of targets.entries()){const dx=this.damageAim(v).x-p.x,dy=this.damageAim(v).y-p.y,len=Math.max(1,Math.hypot(dx,dy)),speed=1220;
                const c:Projectile={...p,id:this.b.nextId++,mode:'hunterBolt',targetId:v.id,vx:dx/len*speed+(i-(targets.length-1)/2)*18,vy:dy/len*speed-35,prevVy:dy/len*speed-35,wind:0,damage:p.damage*.70,blast:0,radius:3,age:0,apex:true,body:false,child:true,autonomous:true,hit:[],trail:[{x:p.x,y:p.y}],fieldHits:[...(p.fieldHits||[])],emissions:99,hpxChildCount:targets.length};this.b.projectiles.push(c);
            }
            this.remove(p);return true;
        }
        if(p.mode==='nightParade'){
            const caster=this.creditUnit(owner)!;const targets=enemies.map(v=>({v,d:Math.hypot(this.damageAim(v).x-p.x,this.damageAim(v).y-p.y)})).filter(x=>x.d<1450).sort((a,b)=>a.d-b.d).slice(0,10);
            this.fx('burst',p.x,p.y,'#a264dd',180);this.fx('ring',p.x,p.y,'#d39aff',240);this.fx('rune',p.x,p.y,'#ead8ff',210);this.emit('sound',{name:'boom'});
            for(const {v} of targets){this.applyCurse(v,caster,'dot',p.damage*.22,1,{...p,autonomous:true});const dx=this.damageAim(v).x-p.x,dy=this.damageAim(v).y-p.y,len=Math.max(1,Math.hypot(dx,dy)),speed=940;const c:Projectile={...p,id:this.b.nextId++,mode:'nightBolt',targetId:v.id,vx:dx/len*speed,vy:dy/len*speed,prevVy:dy/len*speed,wind:0,gravityScale:0,phaseMode:'terrain',damage:p.damage*.62,blast:38,radius:6,age:0,apex:true,body:false,child:true,autonomous:true,hit:[],trail:[{x:p.x,y:p.y}],fieldHits:[...(p.fieldHits||[])],emissions:99,hpxChildCount:targets.length};this.b.projectiles.push(c);}
            this.remove(p);return true;
        }
        return false;
    }
    private stepUltimateBolt(p:Projectile,dt:number){
        const target=p.targetId?this.unit(p.targetId):undefined;
        if(target&&!this.inWaterfall(p)&&this.guidanceTarget(this.unit(p.owner),target,false,p)){const tx=this.damageAim(target,.52).x,ty=this.damageAim(target,.52).y,desired=Math.atan2(ty-p.y,tx-p.x),cur=Math.atan2(p.vy,p.vx),delta=Math.atan2(Math.sin(desired-cur),Math.cos(desired-cur)),turn=p.mode==='arcBolt'?4.5:p.mode==='nightBolt'?4.0:3.1,ang=cur+clamp(delta,-turn*dt,turn*dt),speed=Math.max(220,Math.hypot(p.vx,p.vy));p.vx=Math.cos(ang)*speed;p.vy=Math.sin(ang)*speed;}
        const m=this.advanceProjectile({...p,gravityScale:0,drag:dragFor(SKILLS[p.skill],p.mode)},dt);this.waterEntry(p,m);const nx=m.x,ny=m.y;p.vx=m.vx;p.vy=m.vy;this.passFields(p,p,{x:nx,y:ny});
        const h=p.phaseMode==='all'?null:this.projectileCollision(p,m,p.radius,p.owner,p.hit,true,[],p.phaseMode!=='terrain');if(h){p.x=h.x;p.y=h.y;p.directId=h.unit?.id;this.impact(p,h);return;}
        this.commitFlight(p,m);if(this.counter%2===0){p.trail.push(this.flightPoint(p));if(p.trail.length>24)p.trail.shift();}
        if(p.age>2.6||p.x<-100||p.x>this.b.width+100||p.y<-900||p.y>this.b.height+100)this.remove(p);
    }

    /** 투과령 · 대열을 지나며 적마다 한 번 베고 기운을 빼앗는다. */
    private phaseSweepDamage(p:Projectile,a:Vec,c:Vec){
        if(p.phaseMode!=='all'||p.mode!=='phaseWraith')return;
        for(const u of this.b.units){
            if(u.dead||!this.attackAllows(u,p.owner,p)||u.id===p.owner||p.hit.includes(u.id))continue;
            const h=this.damageSweep(u,a,c,WRAITH_RADIUS);if(!h)continue;
            const at={x:a.x+(c.x-a.x)*h.t,y:a.y+(c.y-a.y)*h.t,xyz:h.xyz};
            this.skillSound('pierce',p.owner,p.skill,p.shot);
            p.hit.push(u.id);this.hurt(u,p.damage,p.owner,true,p,at);
            if(!u.dead&&u.side===1&&!p.echoSource)applyPallor(this,u,p);
            this.fx('burst',at.x,at.y,p.color,28);
        }
    }
    private planArrowReturn(p:Projectile){
        const owner=this.unit(p.owner);if(!owner||!p.planar)return;
        const goal=this.damageAim(owner),length=Math.hypot(goal.x-p.x,goal.y-p.y);
        const seconds=Math.max(STEP,(length+p.radius*2)/Math.max(1,Math.hypot(p.vx,p.vy)));
        p.planar={...p.planar,seconds,lob:false};p.flightAge=0;
    }
    private finishPlanarFlight(p:Projectile){
        const owner=this.unit(p.owner),s=SKILLS[p.skill];
        if(!owner||owner.dead&&p.body){this.remove(p);return;}
        if(p.xyz&&p.planar?.terminal==='cancel'){this.remove(p);return;}
        if((this as any).supportedShot?.(p)&&p.equipment&&gearBody(p)){
            const blade=p.skill==='S09'&&gearHas(p,'hw_blade')&&p.equipment.groundLeft===undefined;
            if(blade&&p.planar){
                const length=400,speed=Math.hypot(p.vx,p.vy)||1;
                p.equipment.groundLeft=length;
                p.flightAge=0;p.planar={...p.planar,mode:p.mode,lob:false,arcStart:0,seconds:length/speed,stop:1,hit:'contact'};
                this.fx('spark',p.x,p.y,p.color,18);return;
            }
        }
        if(finishPlanarWarrior(this,p)||finishPlanarSkill(this,p))return;
        if(['starHunt','arcaneJudgment','nightParade'].includes(p.mode)&&this.launchUltimateChildren(p))return;
        if(['cluster','rain','seekRain'].includes(p.mode)){this.splitRain(p);return;}
        if(p.mode==='spiritConverge'){convergeAt(this,p);return;}
        if(p.mode==='phaseWraith'||p.mode==='traceWraith'||p.mode==='liftGhost'||p.mode==='spiritLance'){this.fx('spark',p.x,p.y,p.color,24);this.remove(p);return;}
        if(p.mode==='return'&&p.returning){this.remove(p);return;}
        if(p.mode==='return'&&!p.returning){
            const at=this.damageAim(owner),dx=at.x-p.x,dy=at.y-p.y,d=Math.hypot(dx,dy);
            if(d>20){const speed=Math.max(600,Math.hypot(p.vx,p.vy));p.outboundHits=[...p.hit];p.hit=[];p.returning=true;this.skillSound('return',p.owner,p.skill,p.shot);p.vx=dx/d*speed;p.vy=dy/d*speed;this.planArrowReturn(p);return;}
        }
        if(!p.xyz&&s.id.startsWith('A')&&s.cls==='archer'){
            const target=this.b.units.filter(t=>!p.hit.includes(t.id)&&t.id!==p.owner&&this.guidanceTarget(owner,t)&&this.attackAllows(t,p.owner,p)&&this.damageDistance(t,p)<=PRECISION_RADIUS&&!this.projectileCollision(p,this.damageAim(t),1,p.owner,[],false)).sort((a,b)=>this.damageDistance(a,p)-this.damageDistance(b,p))[0];
            this.impact(p,{...arrival(p),unit:target});
            if(this.b.projectiles.includes(p)&&livePlan(p))this.remove(p);
        }else this.impact(p,arrival(p));
    }
    stepProjectile(p:Projectile,dt:number,paced=false){
        const track=p.equipment?.travelMax!==undefined&&(paced||!p.mode.startsWith('honro')),start={x:p.x,y:p.y};
        const result=this.audioScope(p.owner,p.skill,p.shot,()=>this.stepSkillProjectile(p,dt,paced),!!p.autonomous);
        if(track&&p.equipment)p.equipment.travelled=(p.equipment.travelled||0)+Math.hypot(p.x-start.x,p.y-start.y);
        return result;
    }
    /** 제 차례를 기다리는 반향. 풀리는 순간 혼의 손끝에서 한 번만 소리와 기척을 낸다. */
    holdEcho(p:Projectile,dt:number){
        if(!p.echoDelay)return false;
        // 보이는 시간으로 센다. 비행 카메라의 빠른 흐름과 명중 순간의 느린 흐름이 시차를 바꾸지 않는다.
        p.echoDelay=Math.max(0,p.echoDelay-dt/Math.max(.1,this.presentationRate?.()??1));if(p.echoDelay>1e-6)return true;
        delete p.echoDelay;
        const echo=this.unit(p.echoSource||'');
        if(!(this as any).previewing&&echo)this.emit('fx',{name:'echoRelease',x:p.x,y:p.y,color:'#c5c9b8',size:20,targetId:echo.id,xyz:p.xyz&&{x:p.xyz.x,y:p.xyz.y,z:p.xyz.z},
            text:JSON.stringify({x:p.xyz?.vx??p.vx,y:p.xyz?.vy??-p.vy,z:p.xyz?.vz??0}),visual:{skill:'O15',rank:echo.summonRank}});
        if(!this.skillSound('launch',p.owner,p.skill,p.shot,undefined,true,undefined,{ordinal:p.id}))this.emit('sound',{name:'spiritCast'});
        return true;
    }
    private stepSkillProjectile(p: Projectile, dt: number, paced=false) {
        // Enemy-exclusive attacks play two unchanged physics substeps per world step.
        // Preserve trajectories/swept collision precision while shortening empty flight time.
        if(!paced&&p.mode.startsWith('honro')){
            for(let i=0;i<2&&this.b.projectiles.includes(p);i++)this.stepProjectile(p,dt,true);
            return;
        }
        if(this.holdEcho(p,dt))return;
        if(gearTravelSpent(p)){this.remove(p);return;}
        const plan=livePlan(p);
        if(plan&&p.flightAge!==undefined){
            const left=plan.seconds-p.flightAge;
            if(left<=1e-7){this.finishPlanarFlight(p);return;}
            dt=Math.min(dt,left);
        }
        p.age += dt;if(p.flightAge!==undefined)p.flightAge+=dt;
        if(flightRangeSpent(p)&&endPlayerFlight(this,p))return;
        if(p.mode==='convergeSpirit'){stepConvergingSpirit(this,p,dt);return;}
        
        // Never teleport the visible representative to a predicted point. The
        // ordinary swept collision below must choose the same point the player sees.
        if(!plan&&p.mode==='spiritConverge'&&p.age>=(p.fuseAt??2.25)){convergeAt(this,p);return;}
        if(stepWarrior(this,p,dt))return;
        if(newSkill(p)&&redesignStep(this,p,dt))return;
        if(p.mode==='summonBolt'){this.stepSummonBolt(p,dt);return;}
        if(p.mode==='arcBolt'||p.mode==='hunterBolt'||p.mode==='nightBolt'){this.stepUltimateBolt(p,dt);return;}
        const u = this.unit(p.owner);
        if (!u || (p.body&&u.dead)) {
            if(u)u.airborne=false;this.remove(p);
            return;
        }
        if(p.fuseAt!==undefined&&p.age>=p.fuseAt){
            if(p.mode==='phaseWraith'){this.fx('spark',p.x,p.y,p.color,24);this.remove(p);return;}
            if(SUMMONS.has(p.mode)){this.occultImpact(p);return;}
        }
        // Low-gravity ultimate must open its gate inside the playable sky even when its ballistic apex would be far above the camera.
        if(p.mode==='nightParade'&&!p.ultimateBurst&&(p.age>1.35||p.y<-620)){p.ultimateBurst=true;if(this.launchUltimateChildren(p))return;}
        if (p.phase === 2) {
            const nx = p.x + p.vx * dt, sf = this.surface(nx, p.y - 22, p.y + 42);
            if (!sf || sf.y > p.y + 32 || p.rolled > 255) {
                this.remove(p);
                return;
            }
            const wall = this.projectileCollision({ x: p.x, y: p.y - 6 }, { x: nx, y: sf.y - 8 }, 3, p.owner, p.hit, true,[],true,p);
            if (wall?.terrain && wall.n.x) {
                this.remove(p);
                return;
            }
            p.x = nx;
            p.y = sf.y - 6;
            p.rolled += Math.abs(p.vx * dt);
            for (const t of this.b.units)
                if (!t.dead && this.attackAllows(t,p.owner,p) && !p.hit.includes(t.id) && t.id !== p.owner && Math.abs(t.x - p.x) < t.r + 24 && Math.abs(t.y - p.y) < 65) {
                    this.hurt(t, p.damage, p.owner, true, p, p);
                    p.hit.push(t.id);
                    this.fx('slash', t.x, t.y - 25, p.color, 40);
                }
            if (p.mode === 'firetrail' && Math.floor(p.rolled / 70) > p.pierces) {
                p.pierces = Math.floor(p.rolled / 70);
                this.createZone(p, 'fire');
            }
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 20)
                p.trail.shift();
            return;
        }
        if (p.mode === 'grappletravel') {
            const before = { x: p.x, y: p.y };
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            const h = this.bodyFlightCollision(u,before,p);
            u.x = p.x;
            u.y = p.y + u.h * .5;
            if (h || Math.hypot(p.x - p.returnX, p.y - p.returnY) < 14 || p.age > 2.6) {
                if (h) {
                    p.x = h.x;
                    p.y = h.y;
                }
                this.bodyFinish(p, h || undefined);
            }
            return;
        }
        if(!p.xyz&&(p.mode==='homing'||p.mode==='seekChild')&&p.age>.12&&!this.inWaterfall(p)){const v=this.steer(p.x,p.y,p.vx,p.vy,u,dt,p.targetId?this.b.units.filter(t=>t.id!==p.targetId).map(t=>t.id):p.hit,p.mode==='seekChild');p.vx=v.vx;p.vy=v.vy;}
        const motion = this.advanceProjectile(p,dt);
        this.waterEntry(p,motion);
        const priorUp=p.xyz?.vz;
        p.prevVy = p.vy;
        p.vx=motion.vx;p.vy=motion.vy;
        if (!p.apex && (p.xyz&&'xyz' in motion&&motion.xyz ? (priorUp??0)>0&&motion.xyz.vz<=0 : plan?p.mode==='seekRain'&&(p.flightAge||0)>=plan.seconds*.48:p.prevVy < 0 && p.vy >= 0)) {
            p.apex = true;
            if(newSkill(p))p.apexY=Math.min(p.apexY??p.y,p.y);
            if((p.mode==='arcaneJudgment'||p.mode==='starHunt'||p.mode==='nightParade')&&this.launchUltimateChildren(p))return;
            if(!p.xyz&&['cluster','rain','seekRain'].includes(p.mode)){this.splitRain(p);return;}
            if (p.mode === 'return' && !newSkill(p)) {
                p.vx = -p.vx * .32;
                p.vy = 80;
                this.fx('ring', p.x, p.y, p.color, 25);
            }
            if (p.mode === 'slam') {
                p.vx = 0;
                p.vy = 650;
                this.fx('rune', p.x, p.y, p.color, 48);
                this.emit('sound', { name: 'sword' });
            }
        }
        const nx = motion.x, ny = motion.y;
        const next=motion;
        if(!p.xyz){
            this.passFields(p,p,next);if(!this.b.projectiles.includes(p))return;
            this.phaseSweepDamage(p,p,next);
        }
        this.emitSubProjectiles(p);
        if (p.mode === 'spin')
            for (const e of this.b.units)
                if (!e.dead && this.attackAllows(e,p.owner,p) && e.id !== p.owner && !p.hit.includes(e.id) && dist({ x: e.x, y: e.y - e.h * .5 }, { x: nx, y: ny }) < 64) {
                    p.hit.push(e.id);
                    this.hurt(e, p.damage, p.owner, true, p, p);
                    this.fx('slash', e.x, e.y - e.h * .5, p.color, 55);
                }
        let hit = plan ? this.collision(p,next,p.radius,p.owner,p.hit,plan.hit ? plan.hit==='contact' : plan.stop===1||plan.stop===3,[],plan.stop===1||plan.stop===2,true,p) : p.phaseMode==='all' ? null : this.collision({x:p.x,y:p.y},{x:nx,y:ny},p.radius,p.owner,p.hit,!SUMMONS.has(p.mode)&&p.mode!=='spin'&&p.mode!=='charge'&&p.mode!=='cataclysmCharge'&&p.mode!=='waveTriangle'&&!p.mode.startsWith('stake'),[],!p.body&&p.phaseMode!=='terrain',!p.body,p);
        if(p.body&&p.phaseMode!=='all'&&p.phaseMode!=='terrain'){
            const carrying=p.mode==='charge'||p.mode==='cataclysmCharge';
            const bodyHit=this.bodyFlightCollision(u,p,next,!carrying?p:undefined);
            if(bodyHit&&(!hit||bodyHit.t<hit.t))hit=bodyHit;
        }
        if(p.mode==='charge'||p.mode==='cataclysmCharge'){
          for(const f of this.b.units.filter(v=>v.side!==p.side&&v.side!==2&&v.fixed&&!v.dead&&!v.eaterCapturedBy)){
              {
    const h = this.spatialRushContact(u, f, p, next);
    if (h && (!hit || h.t < hit.t))
        hit = h;
}
          }
          this.carrySweep(p,{x:p.x,y:p.y},hit||next);
        }
        if(p.xyz){
            this.passFields(p,p,hit||next);if(!this.b.projectiles.includes(p))return;
            this.phaseSweepDamage(p,p,hit||next);
        }
        if(newSkill(p))p.apexY=Math.min(p.apexY??p.y,hit?hit.y:ny);
        if(p.xyz&&p.apex&&!hit&&p.mode==='seekRain'&&p.worldArrow!=='split'){
            this.commitFlight(p,next);this.splitRain(p);return;
        }
        if (hit&&plan&&p.mode==='seekRain'){this.flightContact(p,hit);this.commitFlight(p,hit);this.splitRain(p,hit);return;}
        if (hit)
            this.impact(p, hit);
        else this.commitFlight(p,next);
        if (p.body && this.b.projectiles.includes(p)) {
            ;
            u.facing = p.vx >= 0 ? 1 : -1; if(p.mode==='charge'||p.mode==='cataclysmCharge')this.moveCarried(p);
        }
        if (this.b.projectiles.includes(p)) {
            if (this.counter % 3 === 0) {
                p.trail.push(this.flightPoint(p));
                if (p.trail.length > 32)
                    p.trail.shift();
            }
            if (!p.xyz&&(p.y > this.b.height + 110 || p.x < -170 || p.x > this.b.width + 170 || p.y < -1700 || p.age > (p.mode.startsWith('honro')?6:12))) {
                if (p.body) {
                    u.airborne = false;
                    this.recover(u);
                    if (p.mode === 'recall') {
                        u.x = p.returnX;
                        u.y = p.returnY;
                    }
                }
                else
                    this.message('탄이 전장 밖으로 벗어났다.');
                this.remove(p);
            }
        }
    }
    recover(u: Unit) {
        delete u.platformDrop;
        if (u.dead || u.eaterCapturedBy||u.honroMonsterState?.mergedInto||u.honroMonsterState?.attachedTo)
            return;
        if(u.summonKind==='eater'){releaseEater(this,u);return;}
        const fall = Math.ceil(u.maxHp * .2),hpBefore=u.hp;
        u.hp = Math.max((this.b.mode==='practice'&&this.b.practiceCombat&&u.side!==1)||(u as any).honroNonlethal?1:0, u.hp - fall);
        environmentalLoss(this.b,u,hpBefore);
        if(hpBefore>u.hp)this.presentHpHit(u,hpBefore-u.hp,false);
        u.hurt = .7;
        this.fx('text', u.x, Math.min(this.b.height, u.y - u.h), '#efa797', 18, '−' + fall);
        if(livingKind(u))this.subdue(u,this.unit(Object.entries(u.damageBy).sort((a,b)=>b[1]-a[1])[0]?.[0]||''));
        if (u.hp === 0) {
            u.dead = true;
            this.clearDisabledActor(u);
            if (u.side === 1 && !u.summoned && !u.honroObjectiveTarget) {
                this.b.kills++;
                const contributor = Object.entries(u.damageBy).sort((a, b) => b[1] - a[1])[0];
                this.rewardKill(u, contributor ? this.unit(contributor[0]) : undefined);
            }
            return;
        }
        const act5Landing:Vec|null|undefined=(globalThis as any).HonroAct5?.fallReturn(this,u);
        if(act5Landing!==undefined){
            if(!act5Landing){
                const hpBefore=u.hp;
                u.hp=0;u.dead=true;
                environmentalLoss(this.b,u,hpBefore);
                this.clearDisabledActor(u);
                this.message(`${u.name} · 안전하게 돌아올 발판을 찾지 못했다.`);
                return;
            }
            Object.assign(u,act5Landing,{vx:0,vy:0,airborne:false,jumping:false,moving:0});
            delete u.moveTarget;delete u.fallApexY;
            this.fx('rune',u.x,u.y,'#c8bfac',65);
            this.message(`${u.name} · 추락 피해 후 마지막 발판으로 복귀`);
            return;
        }
        let best: {
            x: number;
            y: number;
            d: number;
        } | null = null;
        for (const t of this.b.terrain) {
            if (t.broken || t.w < u.r * 2 + 4 || ['barrel', 'device', 'support'].includes(t.mat) || t.id.startsWith('roof'))
                continue;
            const x = clamp(u.x, t.x + u.r + 5, t.x + t.w - u.r - 5);
            for(const face of terrainSurfaces(t,x)){if(Math.abs(face.slope)>1.35)continue;const y=face.y;if(this.b.terrain.some(o=>o!==t&&!o.broken&&!o.oneWay&&terrainRectIntersects(o,x-u.r*.6,y-u.h+5,u.r*1.2,Math.max(4,u.h-10),.15)))continue;const d=Math.abs(x-u.x)+Math.abs(y-u.y)*.18;if(!best||d<best.d)best={x,y,d};}
        }
        u.x = best?.x ?? u.spawnX;
        u.y = best?.y ?? u.spawnY;
        u.vx = u.vy = 0;
        u.airborne = false;
        u.jumping = false;
        u.moving = 0;
        this.fx('rune', u.x, u.y, '#c8bfac', 65);
        this.message(`${u.name} · 추락 피해 후 발판으로 복귀`);
    }
    landUnit(u: Unit,silent=false) { if(u.breach)landBreach(this,u);const voluntary=u.jumping;if (u.jumping || u.vy > 95) {
        u.landing = .26;
        if(!silent)this.fx('spark', u.x, u.y, '#c9c3b1', 18);
    } if(u.platformDrop?.phase==='fall'){u.platformDrop.phase='land';u.platformDrop.elapsed=0;u.platformDrop.contacts=[];} u.jumping = false; u.vy = 0;if(voluntary&&!silent)gearJumpLanding(this,u); }
    abstract readonly usesWorldPhysics: boolean;
    abstract readonly usesWorldCombat: boolean;
    sceneryRound?():void;
    abstract stepWorldBodies(_dt: number): void;
    abstract worldMotionPull(_u: Unit, _target: Unit, _attack: Projectile): boolean;
    abstract driveWorldFlight(_u: Unit, _target: Vec, _dt: number): boolean;
    abstract driveWorldGear(_u: Unit, _target: Vec, _dt: number): boolean;
    abstract driveWorldBeast(_u: Unit, _target: Unit, _dt: number): boolean;
    abstract spatialBeastGap(_u: Unit, _target: Unit): number | undefined;
    abstract worldPatternImpulse(_u: Unit, _source: Unit, _kind: string, _inward: boolean, _existence?: ExistenceContact, _axis?: Vec['xyz']): boolean;
    abstract worldPatternStride(_u: Unit, _dir: number | Vec, _distance: number): number;
    /** Where a rolling mass let go along this lane comes to rest, or nothing when it cannot reach its mark. */
    worldChargeEnd?(_u:Unit,_from:Vec,_to:Vec):Vec|undefined;
    /** Let the body go: from here on it is only mass, speed and friction (monsterCharge pays its hits). */
    worldCharge?(_u:Unit,_from:Vec,_to:Vec):boolean;
    /** Push (or pull) every body in a pattern's footprint, whoever it belongs to. */
    worldPatternSweep?(_u:Unit,_w:MonsterWindup):void;
    /** A contact fighter's swing reaches its lowest point. */
    contactStroke(_u:Unit,_skill:string,_shot:number):void{}
    abstract worldEffectPoint(_u: Unit): Vec['xyz'];
    abstract worldEffectLine(_from: NonNullable<Vec['xyz']>, _to: NonNullable<Vec['xyz']>, _lob?: boolean): boolean;
    canExpandMonster?(_u:Unit):boolean;
    kindleMonsterFire?(_u:Unit,_at:Vec):boolean;
    effectScale(){return 0;}
    effectFoot(_u:Unit):number|undefined{return undefined;}
    effectDistance(a:Vec,b:Vec){
        if(a.xyz&&b.xyz&&this.effectScale())return Math.hypot(a.xyz.x-b.xyz.x,a.xyz.y-b.xyz.y,a.xyz.z-b.xyz.z)*this.effectScale();
        return Math.hypot(a.x-b.x,a.y-b.y);
    }
    effectHeight(from:Vec,to:Vec){return Math.abs(to.y-from.y);}
    abstract worldStakeImpact(_u: Unit, _p: Projectile, _z: NonNullable<Battle['stakes']>[number], _radius: number, _damage: number, _force?: number): boolean;
    abstract mergeWorldBodies(_u: Unit, _parts: Unit[]): void;
    abstract splitWorldBodies(_u: Unit, _parts: Unit[]): void;
    stepUnits(dt: number) {
        for (const u of this.b.units) {
            if(this.clearDisabledActor(u))continue;
            // Body projectiles own airborne motion. An interrupted/old snapshot
            // can retain the flag after its last body projectile disappeared;
            // resume ordinary integration rather than waiting forever to land.
            // Do not touch a live body attack, carried actor or equipment move.
            if(u.airborne&&u.carriedBy===undefined&&!u.equipmentState?.motion&&!this.b.projectiles.some(p=>p.body&&p.owner===u.id))u.airborne=false;
            if(gearStepMove(this,u,dt))continue;
            // A lost lure or carried actor cannot retain its old pull plan.
            if(u.aiMove?.lureStakeId!==undefined&&(u.carriedBy!==undefined||!lureStakeFor(this,u))){delete u.aiMove;delete u.moveTarget;u.moving=0;}
            u.eaterSwallow=Math.max(0,(u.eaterSwallow||0)-dt);
            u.hurt = Math.max(0, u.hurt - dt);
            u.anim = Math.max(0, u.anim - dt);
            u.moving = Math.max(0, (u.moving || 0) - dt);
            u.landing = Math.max(0, (u.landing || 0) - dt);
            if(u.summonFloating){u.vx=u.vy=0;}
            if(flyingEnemy(u)&&!u.dead&&u.aiMove&&this.b.phase==='enemy'&&!this.actorWaitingForPresentation(u)&&(u.aiMove.waitingFlight||u.aiMove.lureStakeId!==undefined||this.enemyDeciding(u))){advanceEnemyMove(this,u,dt);continue;}
            if (u.dead || u.airborne || u.fixed || u.summonFloating || u.carriedBy!==undefined){
                delete u.platformDrop;continue;
            }
            if(u.aiMove && this.b.phase==='enemy' && !this.actorWaitingForPresentation(u) && (u.aiMove.lureStakeId!==undefined||this.enemyDeciding(u))){advanceEnemyMove(this,u,dt);}
            else if (u.moveTarget !== undefined && (this.b.phase === 'aim' || this.b.phase === 'enemy') && (this.b.phase==='enemy'?this.enemyDeciding(u):u.id===this.b.active&&!u.acted)) {
                const target = u.moveTarget;
                if (Math.abs(target - u.x) < 9 || u.moveLeft <= 0) {
                    delete u.moveTarget;
                    if (this.b.side === 1 && this.enemyGroup?.solo!==false)
                        this.b.turnAge = 0;
                }
                else if (!this.walk(u, Math.sign(target - u.x), dt)) {
                    if (this.jump(u))
                        u.moveTarget = target;
                    else if (!u.jumping) {
                        delete u.moveTarget;
                        if (this.b.side === 1 && this.enemyGroup?.solo!==false)
                            this.b.turnAge = 0;
                    }
                }
                this.refreshActivation();
                if (this.counter % 12 === 0)
                    this.campCheck();
            }
            ;
            gearLandingRetreat(this,u);

        }
        this.stepWorldBodies(dt);
    }
    /** Shared contact integration for live units and read-only AI traversal probes. */
    abstract gearPath(u: Unit, dx: number, dy: number): Vec[];
    abstract integrateBody(u: Unit, dt: number, silent?:boolean): boolean;
    settleBusy() { return this.b.units.some(u => !u.dead && !u.eaterCapturedBy && !u.honroMonsterState?.mergedInto && !u.honroMonsterState?.attachedTo && !u.fixed && (u.enemyPush || u.equipmentState?.motion || u.airborne || u.jumping || u.platformDrop?.phase==='prepare' || Math.abs(u.vx) > 3 || Math.abs(u.vy) > 3)); }
    actionMotionPending(){const b=this.b;return !!(b.projectiles.length||b.volley||b.enemyTurn?.actions.some(a=>a.volley)||b.units.some(u=>!u.dead&&(u.meleeAction||u.beastAction))||keeperCastBusy(b)||this.settleBusy());}
    applyZones(u: Unit) { for (const w of this.b.waters)
        if (w.kind === 'lava' && u.x > w.x && u.x < w.x + w.w && u.y >= w.y - 9 && u.y < w.y + w.depth + 20)
            this.hurt(u, Math.round(u.maxHp * .10), ''); for (const z of this.b.zones) {
        if (z.equipmentFrost || !this.worldZoneAllows(u,z) || !this.attackAllows(u,z.owner,z) || z.kind !== 'fire' && z.kind !== 'frost')
            continue;
        if (Math.hypot(u.x - z.x, u.y - z.y) < z.radius + 15) {
            this.hurt(u,z.damage,z.owner,false,undefined,undefined,'normal',undefined,z);
            if (z.kind === 'frost')
                {keeperBindingReplaced(u);u.bound = Math.max(u.bound, 1);}
        }
    } }
    private pruneExpiredSummons(){
        const b=this.b;if(b.summonTurn)return;
        const removed=b.units.filter(u=>u.summoned&&u.dead&&(u.summonDismissed||u.summonKind==='eater'&&u.eaterReleased)&&
            u.id!==b.active&&!b.projectiles.some(p=>p.owner===u.id||p.targetId===u.id)&&!b.units.some(v=>v.aiMove?.targetId===u.id));
        if(!removed.length)return;
        for(const s of removed){for(const u of b.units){if(u.damageBy[s.id]!==undefined){const owner=s.summonOwner;if(owner&&this.unit(owner))u.damageBy[owner]=(u.damageBy[owner]||0)+u.damageBy[s.id];delete u.damageBy[s.id];}}if(b.reviewDamage)delete b.reviewDamage[s.id];delete b.lastShots[s.id];}
        for(const u of removed)ownerRegistered(b,u);const ids=new Set(removed.map(u=>u.id));b.units=b.units.filter(u=>!ids.has(u.id));
    }
    private resetPractice(){const b=this.b;
            for (const p of b.units) {
                if (p.side === 0 && !p.summoned) {
                    p.hp = p.maxHp;
                    p.dead = false;
                    p.focus = p.maxFocus;
                    p.acted = false;
                    p.moveLeft = grantStanceMovement(p,true);
                    p.cooldowns = {};
                    delete p.retreat;
                }
                else if (p.role === 'dummy') {
                    p.hp = p.maxHp;
                    p.dead = false;
                    p.x = p.spawnX;
                    p.y = p.spawnY;
                    p.shield = p.bound = p.mark = p.breaks = 0;
                }
            }
            // Practice still advances opponent-end clocks so delayed skills visibly resolve.
            b.teamEnds[1]++;
            this.triggerDelays(1);
            for (const p of b.units.filter(v=>!v.summoned)) {
                p.dead = false;
                if (p.hp <= 0)
                    p.hp = p.maxHp;
            }
            b.cast=undefined;
            b.round++;this.applyPhysicsCues();this.sceneryRound?.();
            for(const u of b.units)this.expireSummon(u);
            this.pruneExpiredSummons();
            b.zones = b.zones.filter(z => z.expires >= b.round);
            b.terrain.forEach(t => { if (t.expires && t.expires < b.round)
                t.broken = true; });
            b.side = 0;
            b.phase = 'aim';
            b.turnAge = 0;
            this.emit('change');
            return;
    }
    worldAttackReview(){return !(this as any).previewing&&
        this.b.phase==='flight'&&(this.active?.side===0||Object.values(this.b.reviewDamage||{}).some(d=>d>0));}
    actionReviewSeconds(){
        if(this.worldAttackReview())return WORLD_ACTION_REVIEW_SECONDS-Math.min(.25,this.b.resolveAge||0);
        return this.active?.side!==0&&!Object.keys(this.b.reviewDamage||{}).length?.18:ACTION_REVIEW_SECONDS;
    }
    finishAction(reviewed=false,u=this.active) {
        const action=u&&this.groupAction(u);
        if(action){
            if(action.state==='done'||this.checkEnd())return;
            if(this.b.phase==='ally'){this.onAllyActionFinished?.(u,action);return;}
            this.completeActor(u);
            action.state='done';
            delete action.cast;
            delete action.volley;
            if(!this.b.enemyTurn)return;
            this.b.enemyTurn.completed.push(u.id);
            this.emit('change');
            this.emit('save');
            return;
        }
        offerEnemyEffectResponses(this);monsterPatternResponse(this);
        if(this.noncombatWalk())return;
        const b = this.b;
        if(['won','lost','transition'].includes(b.phase))return;
        if(reviewed)delete b.visualReview;
        const live=!this.unavailableActor(u);if(u)this.clearDisabledActor(u);
        if(live){
            if(u?.platformDrop&&u.platformDrop.phase!=='land')return;
            if(finishRedesign(this,reviewed))return;
        }
        if(!reviewed&&(true)){
            ;
            const clock=u&&this.enemyActionRecord(u)?.clock;
            if(clock)clock.committed=0;
            b.reviewLeft=b.visualReview?1:this.actionReviewSeconds();
            b.phase='review';
            b.reviewFocus??=u?{x:u.x,y:u.y-u.h}:undefined;
            this.emit('change');this.emit('save');return;
        }
        this.completeActor(u);
        if(!b.enemyTurn){b.projectiles=[];b.volley=undefined;}
        b.resolveAge = 0;
        if (b.mode === 'practice'&&!b.practiceCombat) {if(live&&u?.cls==='occultist'&&this.runSummonTurn(u.id)>0)return;this.resetPractice();return;}
        if (this.checkEnd())return;
        if(live&&b.side===0&&u?.cls==='occultist'&&this.runSummonTurn(u.id)>0)return;
        this.advanceAfterAction();
    }
    private completeActor(u?:Unit){
        // Completion records belong to the actor even when the public event
        // boundary must wait for the rest of the encounter.
        if(u&&this.groupAction(u)&&!this.unavailableActor(u))finishRedesign(this,true,u);
        enemyEffectActionCompleted(this,u);monsterActionCompleted(this,u);
        keeperActionCompleted(this,u);
        if (u) {
            delete u.moveTarget;
            delete u.aiMove;
            u.acted = true;
            this.stance.clear(u);
            completeStanceMovement(u);
            if (u.bound > 0)
                u.bound--;
            delete u.aiAim;
            this.enemyPlanning.delete(u.id);
            if(u.side===1)u.lastAct=this.b.round;
            if(!this.unavailableActor(u)){this.applyZones(u);finishActorEffects(this,u);}
        }
    }
    private advanceAfterAction(){
        const b=this.b;
        if(!b.enemyTurn)settled(this);
        if(this.checkEnd())return;
        if(b.side===1 && b.enemyTurn){
            const t=b.enemyTurn,a=t.actions[0];
            if(a?.state!=='done'){
                if(a){a.state='done';t.completed.push(a.owner);}
                b.phase='enemy';
                b.turnAge=0;
            }
        }else if(b.side===0){
            const pending=prioritizePlayerActors(b,this.actors(0).filter(a=>!a.summoned&&!a.acted));
            if(pending.length){
                b.active=pending[0].id;b.reviewDamage={};b.reviewFocus=undefined;
                b.phase='aim';b.turnAge=0;
            }else this.endTeam();
        }else this.endTeam();
        this.emit('change');
        this.emit('save');
    }

    get enemyEventActor(){return this.b.enemyTurn?.lastActor??this.b.active;}
    get enemyGroup(){return this.b.enemyTurn?.groups[this.b.enemyTurn.cursor];}
    get automatedTurn(){return this.b.phase==='ally'?this.b.allyTurn:this.b.enemyTurn;}
    get automatedGroup(){const t=this.automatedTurn;return t?.groups[t.cursor];}
    enemyActionRecord(u:Unit){return this.b.enemyTurn?.actions.find(a=>a.owner===u.id);}
    groupAction(u:Unit){
        return this.b.phase==='ally'||this.enemyGroup?.solo===false?
            this.automatedTurn?.actions.find(a=>a.owner===u.id):undefined;
    }
    actionForShot(shot:number){return this.automatedTurn?.actions.find(a=>a.shot===shot);}
    actionState(u:Unit):Pick<Battle,'cast'|'volley'>{return this.groupAction(u)??this.b;}
    shotDamage(shot:number){const a=this.actionForShot(shot);return a?(a.shotDamage??={}):this.b.shotDamage;}
    actorShot(u:Unit){return this.groupAction(u)?.shot??this.b.shot;}
    actorAttacking(u:Unit){return this.groupAction(u)?.state==='flight'||this.b.phase==='flight'&&this.b.active===u.id;}
    enemyDeciding(u:Unit){
        const a=this.groupAction(u);
        return this.b.phase==='enemy'&&this.b.enemyTurn?.entry?.passed!==false&&!u.acted&&(a?a.state==='ready':this.b.active===u.id);
    }
    onEnemyActorBoundary?: (id:string)=>boolean;
    enemyPosition(u:Unit):WorldPoint{return {x:u.x/40,y:u.y/40,z:0};}
    enemyGroupTarget(u:Unit){return this.unit(u.aiAim?.target??'')??monsterPriorityTarget(this,u)??targetFor(this,u);}
    enemyGroupSupport(_u:Unit):string|undefined{return undefined;}
    private eligibleEnemy(u?:Unit):u is Unit {
        return !!u&&!this.unavailableActor(u)&&u.side===1&&!u.acted&&!u.enthrall&&!u.honroObjectiveTarget&&
            u.summonKind!=='eater'&&!u.honroMonsterState?.attachedTo&&!u.honroMonsterState?.mergedInto;
    }
    private initializeEnemyTurn(legacy:boolean){
        const b=this.b, active=legacy&&this.unit(b.active);
        const pending=b.queue.map(id=>this.unit(id)).filter((u):u is Unit=>this.eligibleEnemy(u)&&u.id!==(active||undefined)?.id);
        const groups=enemyGroups(pending.map(unit=>({unit,position:this.enemyPosition(unit),
            target:this.enemyGroupTarget(unit)?.id,support:this.enemyGroupSupport(unit)})));
        const actions:EnemyAction[]=[];
        if(active&&!active.acted){
            groups.unshift({members:[active.id],solo:true});
            actions.push({owner:active.id,state:'ready'});
        }
        b.enemyTurn={version:1,groups,cursor:0,actions,next:0,completed:[],review:0};
    }
    onAutomatedGroupEntry?: (entry:AutomatedGroupEntry)=>boolean;
    presentationRate?: ()=>number;
    get automatedEntry():AutomatedGroupEntry|undefined{
        const b=this.b,t=this.automatedTurn,g=this.automatedGroup;
        if(b.phase==='summon'&&b.summonTurn?.entry?.passed===false){
            const summon=b.summonTurn,owner=summon.queue[summon.index];
            return {key:`${b.session}:${b.round}:summon:${summon.index}:${owner}`,phase:'summon',members:[owner],solo:true};
        }
        if(!t||!g||t.entry?.passed!==false||!(b.phase==='ally'||b.phase==='enemy'))return;
        return {key:`${b.session}:${b.round}:${b.side}:${b.phase}:${t.cursor}`,phase:b.phase,
            members:t.actions.map(a=>a.owner),solo:g.solo};
    }
    automatedEntryReady(dt:number,clock=this.automatedTurn?.entry):boolean{
        const request=this.automatedEntry;
        if(!clock||!request)return true;
        clock.elapsed=Math.min(.9,clock.elapsed+dt/Math.max(1,this.presentationRate?.()??1));
        let ready=true;
        if(clock.elapsed<.9&&this.onAutomatedGroupEntry){
            try{ready=this.onAutomatedGroupEntry(request);}
            catch{ready=true;}
        }
        if(ready)clock.passed=true;
        return ready;
    }
    actorWaitingForPresentation(u:Unit){
        const t=this.b.enemyTurn;
        return !!t&&(!t.actions.length&&this.enemyGroup?.members.includes(u.id)||
            t.entry?.passed===false&&!!this.enemyActionRecord(u));
    }
    automatedGroups(units:Unit[],allied=false){
        return enemyGroups(units.map(unit=>({unit,position:this.enemyPosition(unit),
            target:allied?undefined:this.enemyGroupTarget(unit)?.id,support:this.enemyGroupSupport(unit)})),
            allied?unit=>unit.actionPolicy==='solo':undefined);
    }
    automatedMotion(_u:Unit):{position:WorldPoint;command?:unknown;forced?:boolean;waypoint?:Vec;distance?:number}|undefined{
        return undefined;
    }
    cancelAutomatedMotion(_u:Unit){}
    recoverAutomatedMotion(u:Unit){
        const ownsBody=this.b.projectiles.some(p=>p.body&&p.owner===u.id);
        if(!ownsBody&&u.carriedBy===undefined&&!u.equipmentState?.motion){
            u.airborne=false;
            delete u.meleeAction;delete u.beastAction;
        }
    }
    private automationProgress=new WeakMap<EnemyAction,{position:WorldPoint;waypoint?:Vec;distance?:number}>();
    private automationWall?:{at:number;running:boolean;round:number;turn?:Battle['enemyTurn'];transition:boolean};
    private automationSimulated=0;
    private transitionRecovery=false;
    observeEnemyDecisionWall(now:number,running:boolean){
        const prior=this.automationWall,b=this.b;
        if(running&&b.side===1&&['enemy','flight','review'].includes(b.phase)&&!b.enemyTurn){
            this.initializeEnemyTurn(!this.newEnemyQueue);
            this.newEnemyQueue=false;
        }
        const turn=this.automatedTurn,transition=b.phase==='transition';
        if(running&&prior?.running&&prior.round===b.round&&prior.turn===turn&&prior.transition===transition&&now>=prior.at&&
            (turn||transition)){
            this.advanceAutomatedClock(Math.max(0,(now-prior.at)/1000-this.automationSimulated),'wall');
        }
        if(running&&turn!==prior?.turn)this.advanceAutomatedClock(0,'wall');
        this.automationSimulated=0;
        this.automationWall=Number.isFinite(now)?{at:now,running,round:b.round,turn,transition}:undefined;
    }
    observeEnemyDecision(dt:number,u=this.active){
        if(!u||this.b.side!==1||!this.enemyDeciding(u))return;
        if(!this.b.enemyTurn)this.initializeEnemyTurn(true);
        this.advanceAutomatedClock(dt,'simulation');
    }
    automationReceipt(reason:string,u?:Unit,a?:EnemyAction,clock:'wall'|'simulation'='simulation'){
        const motion=u&&this.automatedMotion(u);
        this.emit('enemyStall',{actor:u?.id,group:this.automatedTurn?.cursor,round:this.b.round,
            automationPhase:this.b.phase,reason,elapsed:a?.clock?.age??this.automatedTurn?.clock?.group,
            clock,idle:a?.clock?.idle,wallIdle:clock==='wall'?a?.clock?.idle:undefined,
            position:motion?.position,command:motion?.command,moveLeft:u?.moveLeft,
            remaining:a?.clock?Math.max(0,AUTOMATED_ACTOR-a.clock.execution):undefined});
    }
    clearAutomatedIntent(u:Unit){
        this.cancelAutomatedMotion(u);
        delete u.aiAim;delete u.aiMove;delete u.moveTarget;
        if(u.platformDrop?.phase==='prepare')delete u.platformDrop;
        this.enemyPlanning.delete(u.id);
        this.groupPlanning.delete(u);
        this.planningYielded.delete(u);
    }
    expireAutomatedShot(u:Unit,a:EnemyAction,solo=false){
        const b=this.b;
        const shot=solo?b.cast?.owner===u.id?b.cast.shot:b.shot:a.shot;
        for(const p of [...b.projectiles]){
            if(p.shot===shot&&(p.owner===u.id||(p as Projectile&{keeperEchoOrigin?:{owner:string}}).keeperEchoOrigin?.owner===u.id))this.expireAutomatedProjectile(p);
        }
        if(solo){
            if(b.volley?.template.owner===u.id)delete b.volley;
            if(b.cast?.owner===u.id)delete b.cast;
        }else{delete a.volley;delete a.cast;}
        delete u.meleeAction;delete u.beastAction;
    }
    expireAutomatedProjectile(p:Projectile){
        if(p.body)this.bodyFinish(p);
        this.remove(p);
    }
    private expireEnemyAction(u:Unit,a:EnemyAction,reason:string,clock:'wall'|'simulation'){
        const b=this.b,solo=this.enemyGroup?.solo===true;
        this.automationReceipt(reason,u,a,clock);
        if(a.state==='flight'||solo&&b.phase==='flight')this.expireAutomatedShot(u,a,solo);
        this.clearAutomatedIntent(u);
        this.recoverAutomatedMotion(u);
        u.intent='진행 불가 · 경계';
        if(!solo){this.finishAction(true,u);return;}
        if(b.phase==='enemy'){
            this.finishAction(false,u);
            if(b.phase==='enemy'&&b.enemyTurn&&a.state==='ready'){
                if(a.clock)a.clock.committed=0;
                b.reviewLeft=this.actionReviewSeconds();
                b.phase='review';
                this.emit('change');this.emit('save');
            }
            return;
        }
        delete b.visualReview;b.reviewLeft=0;
        this.completeActor(u);
        this.advanceAfterAction();
    }
    onAllyActorExpire?: (u:Unit,a:EnemyAction)=>void;
    onAllyActionFinished?: (u:Unit,a:EnemyAction)=>void;
    onAllyActorBoundary?: (id:string)=>boolean;
    advanceAllyAutomationClock(dt:number){
        this.automationSimulated+=dt;
        this.advanceAutomatedClock(dt,'simulation');
    }
    private advanceAutomatedClock(dt:number,source:'wall'|'simulation'){
        if(dt<0)return;
        const b=this.b,t=this.automatedTurn;
        if(b.phase==='transition'){b.automatedTransitionAge=(b.automatedTransitionAge??0)+dt;return;}
        if(!t||!['enemy','ally','flight','review'].includes(b.phase))return;
        const turn=t.clock??={age:0,group:0,execution:0,tail:0};
        turn.age+=dt;
        turn.group+=dt;
        if(!t.actions.length||t.actions.every(a=>a.state==='done'))turn.tail+=dt;
        const group=this.automatedGroup,allied=b.phase==='ally';
        const teamLimit=AUTOMATED_FLIGHT+6+t.groups.reduce((total,g)=>total+AUTOMATED_PLANNING*Math.max(1,g.members.length/8)+AUTOMATED_GROUP+
            AUTOMATED_FLIGHT+AUTOMATED_SETTLE*2+(g.solo?14:0),0);
        const teamExpired=turn.age>=teamLimit;
        const expire=(u:Unit,a:EnemyAction,reason:string)=>{
            if(allied){this.automationReceipt(reason,u,a,source);this.onAllyActorExpire?.(u,a);}
            else this.expireEnemyAction(u,a,reason,source);
        };
        const anyPlanning=t.actions.some(a=>{
            const u=this.unit(a.owner);
            return a.state==='ready'&&u&&(this.planningYielded.has(u)||this.groupPlanning.get(u)==='waiting');
        });
        if(!anyPlanning)turn.execution+=dt;
        // Another actor is actually computing with the shared budget.
        const budgetHeld=t.actions.some(a=>{const u=this.unit(a.owner);return a.state==='ready'&&!!u&&this.planningYielded.has(u);});
        for(const a of t.actions){
            const u=this.unit(a.owner);
            if(!u||a.state==='done')continue;
            const clock=a.clock??={age:0,execution:0,idle:0,committed:0};
            // PACE 2: waiting in line while another actor computes with the
            // shared planning budget is not this actor's time. Dense groups on
            // slow frames must not expire unplanned actors (the deadlines are
            // watchdogs, not action caps). With no budget at all, it ages.
            if(!(this.groupPlanning.get(u)==='waiting'&&budgetHeld))clock.age+=dt;
            if(a.state==='flight'||group?.solo&&(b.phase==='flight'||b.phase==='review')){
                clock.committed+=dt;
                const limit=b.phase==='review'?AUTOMATED_SETTLE:AUTOMATED_FLIGHT+(group?.solo?6:0);
                if(clock.committed+1e-8>=limit)expire(u,a,b.phase==='review'?'review-deadline':'flight-deadline');
                continue;
            }
            const motion=this.automatedMotion(u),last=this.automationProgress.get(a);
            const planning=this.planningYielded.has(u)||this.groupPlanning.get(u)==='waiting';
            const advanced=motion&&last&&(
                motion.waypoint&&motion.waypoint===last.waypoint&&(last.distance??0)-(motion.distance??0)>=.08||
                motion.forced&&Math.hypot(motion.position.x-last.position.x,motion.position.y-last.position.y,
                    motion.position.z-last.position.z)>=.08);
            if(motion&&(!last||advanced||last.waypoint!==motion.waypoint))
                this.automationProgress.set(a,{position:{...motion.position},waypoint:motion.waypoint,distance:motion.distance});
            // Planning keeps the idle watchdog quiet but is itself bounded:
            // an actor that only computes stands still on screen.
            if(advanced){clock.idle=0;clock.thinking=0;}
            else if(this.planningYielded.has(u)){clock.idle=0;clock.thinking=(clock.thinking??0)+dt;}
            else if(!planning)clock.idle+=dt;
            if(!planning)clock.execution+=dt;
            const limit=AUTOMATED_ACTOR+(group?.solo?6:0);
            const absolute=AUTOMATED_PLANNING+limit;
            const groupLimit=AUTOMATED_GROUP+(group?.solo?8:0);
            // The group planning allowance grows with the group: every member
            // gets its planning turn before the group watchdog can fire.
            const groupPlanning=AUTOMATED_PLANNING*Math.max(1,(group?.members.length??1)/8);
            const reason=teamExpired?'team-deadline':
                clock.age>=absolute||turn.group>=groupPlanning+groupLimit?'planning-deadline':
                clock.execution>=limit||turn.execution>=groupLimit?'execution-deadline':
                clock.idle+1e-8>=AUTOMATED_IDLE?'no-progress':
                (clock.thinking??0)+1e-8>=AUTOMATED_THINKING+(group?.solo?6:0)?'planning-stall':undefined;
            if(reason)expire(u,a,reason);
            if(this.automatedTurn!==t)return;
        }
    }
    // Production projectile lifecycles get the full flight envelope. A
    // broken tail releases carry/body state and leaves actual HPX impulses
    // running while the scheduler continues.
    // Player flight and review wait for bodies to settle. A body that never
    // sleeps (e.g. a corpse wedged on a rock face) must not hold the turn
    // forever: after AUTOMATED_SETTLE of settle-only waiting, continue and
    // leave the HPX body running, as the automated tails do.
    private settleWait=0;
    private settleReported=false;
    settlePending(dt:number){
        const b=this.b;
        if(!this.actionMotionPending()){this.settleWait=0;this.settleReported=false;return false;}
        if(b.projectiles.length||b.volley||b.enemyTurn?.actions.some(a=>a.volley)||
            b.units.some(u=>!u.dead&&(u.meleeAction||u.beastAction))||keeperCastBusy(b)){this.settleWait=0;return true;}
        this.settleWait+=dt;
        if(this.settleWait<AUTOMATED_SETTLE)return true;
        if(!this.settleReported){this.settleReported=true;this.automationReceipt('player-settle-deadline');}
        return false;
    }
    automatedTailPending(age:number,reason:string){
        const b=this.b;
        if(age<AUTOMATED_SETTLE)return this.actionMotionPending();
        if(b.projectiles.length||b.volley){
            if(age<AUTOMATED_FLIGHT+6)return true;
            for(const p of [...b.projectiles])this.expireAutomatedProjectile(p);
            delete b.volley;
        }
        const turn=this.automatedTurn?.clock;
        const pending=this.actionMotionPending();
        if(pending&&(turn?!turn.tailRecovered:!this.transitionRecovery)){
            if(turn)turn.tailRecovered=true;else this.transitionRecovery=true;
            this.automationReceipt(reason);
        }
        return false;
    }
    private enemyTurnStep(dt:number){
        const b=this.b,t=b.enemyTurn!;
        let group=this.enemyGroup;
        while(!t.actions.length){
            if(!group){
                const tail=t.clock?.tail??0;
                if(tail<AUTOMATED_SETTLE&&(this.lurePlanning||this.waitingEnemyMoves()))return;
                if(this.automatedTailPending(tail,'team-settle-deadline'))return;
                if(this.lurePlanning||this.waitingEnemyMoves()){
                    this.automationReceipt('team-movement-deadline');
                    this.lurePlanning=undefined;
                    for(const u of b.units)if(u.side===1&&(u.aiMove?.waitingFlight||u.aiMove?.lureStakeId!==undefined))
                        this.clearAutomatedIntent(u);
                }
                delete b.enemyTurn;
                this.endTeam();
                return;
            }
            t.actions=b.queue.filter(id=>group!.members.includes(id)).flatMap(id=>{
                const u=this.unit(id);
                return this.eligibleEnemy(u)&&!(u.stun||0)?[{owner:id,state:'ready' as const}]:[];
            });
            if(!t.actions.length){
                t.cursor++;group=this.enemyGroup;
                continue;
            }
            b.active=t.actions[0].owner;delete t.lastActor;
            t.entry={elapsed:0,passed:false};
            if(!group.solo)t.startShot=b.shot;
            t.delivered=[];
            if(t.clock)Object.assign(t.clock,{group:0,execution:0,tail:0,tailRecovered:false});
            b.turnAge=0;
            b.reviewDamage={};b.reviewFocus=undefined;b.reviewLeft=0;
            this.emit('change');
            this.emit('save');
        }

        if(!this.automatedEntryReady(dt))return;
        if(group?.solo){
            const u=this.unit(t.actions[0].owner);
            if(!u&&t.actions[0].state!=='done'){
                t.actions[0].state='done';t.completed.push(t.actions[0].owner);
            }else if(u&&t.actions[0].state!=='done'&&!this.actorSettleBusy(u)){
                if(u?.groundedByPull)delete u.groundedByPull;
                if(u?.aiAim)u.aiAim.age+=dt;
                this.planForActor(u,()=>this.enemyAction());
            }
        }else{
            const actions=t.actions;
            const prioritized=t.priority&&actions.findIndex(a=>a.owner===t.priority&&a.state==='ready');
            if(typeof prioritized==='number'&&prioritized>=0)t.next=prioritized;
            delete t.priority;
            // A single planning budget is shared in rotating order. The HPX
            // frame and projectile updates run once, outside these decisions.
            let waiting:number|undefined;
            for(let i=0;i<actions.length;i++){
                const index=(t.next+i)%actions.length,a=actions[index],u=this.unit(a.owner)!;
                if(a.state==='done')continue;
                if(!u){a.state='done';delete a.volley;delete a.cast;t.completed.push(a.owner);continue;}
                this.groupPlanning.delete(u);
                this.planningYielded.delete(u);
                if(a.state==='flight'){
                    if(b.projectiles.some(p=>p.shot===a.shot)||a.volley||u.meleeAction||u.beastAction)continue;
                    this.finishAction(true,u);
                }else if(!this.eligibleEnemy(u)||(u.stun||0)>0){
                    this.finishAction(true,u);
                }else if(!this.actorSettleBusy(u)){
                    if(this.lurePlanning&&u.lureRound!==b.round&&lureStakeFor(this,u)){
                        this.groupPlanning.set(u,'waiting');
                        continue;
                    }
                    if(u.groundedByPull)delete u.groundedByPull;
                    if(u.aiAim)u.aiAim.age+=dt;
                    this.planForActor(u,()=>this.enemyAction(u));
                    if(this.groupPlanning.get(u)==='waiting')waiting??=index;
                }
                if(b.phase!=='enemy')return;
            }
            if(actions.length)t.next=waiting??(t.next+1)%actions.length;
        }
        if(t.actions.some(a=>a.state!=='done')||this.automatedTailPending(t.clock?.tail??0,'group-settle-deadline'))return;
        if(this.checkEnd((t.clock?.tail??0)>=AUTOMATED_SETTLE))return;
        if(!group?.solo&&Object.keys(b.reviewDamage??{}).length&&t.review<.4){
            t.review+=dt;
            return;
        }
        if(!t.delivered?.length)settled(this);
        t.delivered??=t.actions.filter(a=>a.state==='done'&&!t.completed.includes(a.owner)).map(a=>a.owner);
        while(t.completed.length){
            const id=t.completed.shift()!;
            t.delivered.push(id);
            if(this.onEnemyActorBoundary?.(id)||b.phase!=='enemy'){
                this.emit('save');
                return;
            }
        }
        t.cursor++;t.actions=[];t.next=0;t.review=0;b.turnAge=0;
        if(t.clock)Object.assign(t.clock,{group:0,execution:0,tail:0,tailRecovered:false});
        delete t.startShot;delete t.delivered;delete t.entry;
        this.emit('change');
        this.emit('save');
    }
    actorSettleBusy(u:Unit){return !!(u.airborne||u.jumping||u.enemyPush||u.equipmentState?.motion||
        u.platformDrop?.phase==='prepare'||Math.abs(u.vx)>3||Math.abs(u.vy)>3);}
    triggerDelays(side: Side) { const b = this.b; const due = b.zones.filter(z => z.triggerSide === side && z.triggerCount! <= b.teamEnds[side]); b.zones = b.zones.filter(z => !due.includes(z)); for (const z of due) {
        const at = z.attached ? this.unit(z.attached) : undefined;
        if(at?.eaterCapturedBy)continue;
        this.blast(at?.x ?? z.x, at ? at.y - at.h * .5 : z.y, z.radius,z.damage,z.owner,false,undefined,0,z);
        this.message('지연 표식이 폭발했다.');
    } for (const u of b.units)
        if (!u.eaterCapturedBy && u.side !== side && u.shieldUntil !== undefined && u.shieldUntil <= b.teamEnds[side]) {
            u.shield = 0;
            delete u.shieldUntil;
        } }
    endTeam(){if(this.b.phase==='summon')return;if(this.b.side===0&&this.runSummonTurn()>0)return;this.completeTeamTransition();}
    private newEnemyQueue=false;
    /** PACE (2026-12-18): every engaged enemy with a turn opportunity enters
     * the queue. There is no action-count ceiling, ranked shortlist or slot
     * reservation; order only decides which simultaneous batch moves first.
     * Ordering is a cheap pass (announced attacks, nearest band, fairness),
     * since every queued actor plans its own move and shot anyway. */
    enemyTurnOrder(units=this.combatEnemies()){
        const b=this.b;
        return units.map(unit=>{
            const target=this.enemyGroupTarget(unit);
            const distance=target?Math.hypot(unit.x-target.x,unit.y-target.y):Infinity;
            return {unit,warned:readyMonsterWarning(b,unit)?1:0,distance,band:Math.floor(distance/240)};
        }).sort((a,c)=>c.warned-a.warned||a.band-c.band||a.unit.lastAct-c.unit.lastAct||a.distance-c.distance||a.unit.id.localeCompare(c.unit.id));
    }
    switchTeam() {
        settled(this);const b = this.b;
        if (this.checkEnd())
            return;
        if (b.side === 0) {
            // 유인진목에 걸린 적은 일행을 보지 못했어도 이번 차례에 움직인다.
            if(b.stakes?.some(z=>z.skill==='M08'))for(const u of this.actors(1))
                if(!this.smallRoostHolding(u)&&lureStakeNear(this,u)){u.awake=true;u.aggroUntil=Math.max(u.aggroUntil??0,b.round);}
            this.refreshActivation();
            const ranked=this.enemyTurnOrder();
            delete b.automatedTransitionAge;b.side=1;this.newEnemyQueue=true;
            const engaged=new Set(ranked.map(p=>p.unit.id)),skipped = new Set<string>();
            for (const v of this.actors(1))
                if ((v.stun || 0) > 0) {
                    if(engaged.has(v.id))controlled(b,v,(v as any).honroStunOwner||'',`${v.id}:${Math.min(9,Math.floor(((v as any).honroContributionDamage||0)/Math.max(1,v.maxHp)*10))}`);
                    v.stun!--;
                    v.stunnedRound=b.round;
                    skipped.add(v.id);
                    this.fx('text', v.x, v.y - v.h - 15, '#ecd09a', 15, '기절');
                }
            const enemies=ranked.filter(p=>!skipped.has(p.unit.id)).map(p=>p.unit);
            b.queue = enemies.map(u => u.id);
            const queued=new Set(b.queue);
            for (const u of this.actors(1))
                u.acted = !queued.has(u.id);
            planWaitingFlights(this);
            if (!enemies.length) {
                if(this.waitingEnemyMoves()){b.active='';b.phase='enemy';b.turnAge=0;this.emit('change');return;}
                if(this.actors(1).some(u=>!this.smallRoostHolding(u)&&u.lureRound!==b.round&&lureStakeFor(this,u))){b.active='';b.phase='enemy';b.turnAge=0;this.emit('change');return;}
                this.endTeam();
                return;
            }
            b.active = enemies[0].id;
            b.phase = 'enemy';
            b.turnAge = 0;
        }
        else{
            delete b.automatedTransitionAge;
            this.newRound();
        }
        this.emit('change');
    }
    newRound() {
        const b = this.b;
        delete b.enemyTurn;
        b.round++; b.reviewDamage={};b.reviewFocus=undefined;this.applyPhysicsCues();this.sceneryRound?.();for(const u of b.units)if(u.summonKind==='eater')this.expireSummon(u);this.tickCurses();roundEffects(this);
        for(const u of b.units)if(u.enthrall&&!u.dead&&this.unit(u.enthrall.owner)?.dead!==false)this.releaseEnemy(u);
        b.side = 0;
        b.wind = b.mode === 'practice' ? b.practiceWind || 0 : b.mode === 'skirmish' && b.practiceWind !== undefined ? b.practiceWind : this.stage.wind[(b.round - 1) % this.stage.wind.length];
        for (const u of b.units) {
            delete u.search;
            if (u.dead || u.eaterCapturedBy)
                continue;
            u.acted = !!u.summoned||!!u.enthrall;
            if(this.expireSummon(u))continue;
            if (u.side === 0 && !u.summoned && (u.stun || 0) > 0) {
                u.stun!--;
                u.stunnedRound=b.round;
                u.acted = true;
                this.fx('text', u.x, u.y - u.h - 18, '#eed59b', 15, '기절 · 행동 불가');
            }
            delete u.moveTarget;delete u.aiMove;
            u.moveLeft = grantStanceMovement(u,!u.acted) * (u.bound > 0 ? .45 : 1);gearTurn(u);enemyEffectMovementBudget(u);monsterMovementBudget(this,u);if(rooted(this,u))u.moveLeft=0;
            if (u.side !== 2)
                u.focus = clamp(u.focus + gearRegen(u,u.regen), 0, u.maxFocus);
        }
        b.zones = b.zones.filter(z => z.expires >= b.round);
        for (const t of b.terrain) {
            if (t.expires && t.expires <= b.round && !t.broken) {
                t.broken = true;
                b.sceneVersion++;
            }
            if (!t.broken && t.moving) {
                const m = t.moving, nx = m.x + (b.round % 2 === 0 ? m.dx : 0), ny = m.y + (b.round % 2 === 0 ? m.dy : 0);
                for (const u of b.units)
                    if (!u.dead && !u.eaterCapturedBy && u.x >= t.x && u.x <= t.x + t.w && Math.abs(u.y - topAt(t, u.x)) < 5) {
                        u.x += nx - t.x;
                        u.y += ny - t.y;
                    }
                t.x = nx;
                t.y = ny;
                b.sceneVersion++;
            }
        }
        if (b.mode === 'campaign' && this.stage.objective === 'escort' && !(b as any).honroStage) {
            const car = this.unit('objective'), ally = this.heroesAlive()[0];
            if (car && !car.dead && ally) {
                const target = Math.max(car.spawnX, Math.min(...this.heroesAlive().map(u => u.x)) - 120);
                car.x += clamp(target - car.x, -250, 380);
                car.y = groundY(b.terrain, car.x);
            }
        }
        const boss = this.unit('boss');
        if (boss && !boss.dead && boss.boss === 4 && boss.awake) {
            boss.x = boss.spawnX + (b.round % 2 === 0 ? -120 : 0);
            boss.y = b.vertical ? boss.spawnY : groundY(b.terrain, boss.x);
            this.fx('rune', boss.x, boss.y, '#bab8e5', 65);
        }
        this.pruneExpiredSummons();
        this.refreshActivation();
        this.refreshIntents();
        this.campCheck();
        if (this.checkEnd())
            return;
        const allies = prioritizePlayerActors(b,this.heroesAlive());
        if(!allies.length){this.checkEnd();return;}
        b.active = (allies.find(u => !u.acted) || allies[0]).id;
        b.phase = 'aim';
        if (allies.every(u => u.acted))
            this.endTeam();
        b.turnAge = 0;
        this.emit('save');
    }
    refreshIntents() { for (const u of this.actors(1)) {
        if (u.boss) {
            u.intent = u.boss === 5 ? (this.b.round % 2 ? '도약 준비' : '방어 태세') : u.boss === 6 ? '낙성 인장' : this.b.round % 2 ? '장갑 · 포격' : '노출 · 공격';
        }
        else if(beastKind(u))u.intent=SKILLS[u.loadout[0]]?.name||'접근';
        else
            u.intent = ENEMIES[u.role]?.intent || '대기';
    } }
    enemyEffectSkill(u:Unit,skill:string){return enemyEffectEligible(this.b,u,skill);}
    tryEnemySpecialAction(u:Unit,target:Unit){
        const b=this.b,pilot=u.honroMonsterEffectSkill;
        if(pilot&&!(pilot==='HSH02'&&(target.enemySoftBind||target.enemyControlGrace||target.honroMonsterCondition))&&this.enemyEffectSkill(u,pilot)&&!(u.enemyEffectCooldown||0)&&prepareEnemyEffect(this,u,pilot,target,target.x>=u.x?35:145,.5))return true;
        if(beginKeeperRitual(this,u,target))return true;
        if(b.honroMonsterReworkRevision!==1||!(u.honroMonsterPattern||u.honroMonsterVariant))return false;
        const specialTarget=target.side===0&&!target.summoned?target:this.heroesAlive()
            .slice().sort((a,c)=>Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(u.x-c.x,u.y-c.y))[0];
        return !!specialTarget&&prepareMonsterPattern(this,u,specialTarget);
    }
    enemyAction(u=this.active){
        const b=this.b;
        if((u||b.queue.length>0)&&(this.unavailableActor(u)||u?.summonKind==='eater')){
            this.enemyPlanning.delete(u?.id??'');if(u)this.clearDisabledActor(u);
            this.finishAction(false,u);
            return;
        }
        if(u?.enemyEffectRecovery){delete u.enemyEffectRecovery;u.intent='예고 회복';this.finishAction(false,u);return;}
        if(u?.enemyEffectCast&&resolveEnemyEffect(this,u))return;
        if(monsterTurn(this,u))return;
        if(u?.aiMove||u?.moveTarget!==undefined)return;
        if(!u)return;
        if(u?.aiAim){
            if(u.aiAim.age<ENEMY_AIM_TELEGRAPH)return;
            const shot=u.aiAim;delete u.aiAim;
            const target=this.unit(shot.target??(shot as typeof shot&{targetId?:string}).targetId);
            if(!SKILLS[shot.skill]||(u.stun||0)>0||!this.fireFor(u,shot.skill,shot.angle,shot.power,true,target))this.finishAction(false,u);
            return;
        }
        if(!this.planningAvailable())return;
        let work=this.enemyPlanning.get(u.id);
        if(!work||this.planningStale(work.key,u)){
            if(work)this.planRestarts++;
            work={key:this.planningKey(u),steps:this.enemyActionSteps(u)};
            this.enemyPlanning.set(u.id,work);
        }
        if(this.continuePlanning(work.steps))this.enemyPlanning.delete(u.id);
    }
    private *enemyActionSteps(u:Unit):Generator<void,void,unknown>{
        const b=this.b;
        if(!u||this.unavailableActor(u)||u.summonKind==='eater'){this.finishAction(false,u);return;}
        if(u.aiMove||u.moveTarget!==undefined)return;
        if(!this.heroesAlive().length){this.checkEnd();return;}
        let target=monsterPriorityTarget(this,u)||targetFor(this,u);
        if(!target){this.finishAction(false,u);return;}
        if(u.lastAct!==b.round){
            if(flyingEnemy(u))u.moveLeft=Math.min(u.moveLeft,FLY_MOVE_BUDGET);
            if(u.lureRound!==b.round&&(flyingEnemy(u)||!u.fixed&&this.grounded(u))){
                const unableToFire=flyingEnemy(u)&&!u.loadout.some(id=>{const skill=SKILLS[id];return skill&&!skill.passive&&this.manaCost(skill,u)<=u.focus;});
                const plan=yield* planEnemyMoveSteps(this,u,target,unableToFire);u.lastAct=b.round;
                if(plan){u.aiMove=plan;u.intent=plan.intent;this.emit('change');return;}
            }else u.lastAct=b.round;
        }
        // All decisions below use the position reached by walking/jumping, not a planned position.
        target=monsterPriorityTarget(this,u)||targetFor(this,u)||target;
        if(this.tryEnemySpecialAction(u,target))return;
        if(beastKind(u)){
            const sk=SKILLS[u.loadout[0]];
            const distance=Math.abs(target.x-u.x)-u.r-target.r;
            if(sk&&distance<=beastReach(u)+Math.min(u.moveLeft,beastKind(u)==='boar'?72:24)&&Math.abs(target.y-u.y)<=45&&this.grounded(u)&&beastLaneClear(this,u,target)){
                u.facing=target.x>=u.x?1:-1;
                if(this.fireFor(u,sk.id,u.facing>0?0:180,.5,true,target))return;
            }
            u.shield=Math.max(u.shield,Math.round(u.maxHp*.08));u.shieldUntil=b.teamEnds[0]+1;u.intent='접근 불가 · 경계';this.finishAction(false,u);return;
        }
        if(u.role==='healer'){
            const hurt=this.actors(1).filter(v=>!v.summoned&&!v.honroObjectiveTarget&&Math.hypot(v.x-u.x,v.y-u.y)<720&&v.hp<v.maxHp-40).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0];
            if(hurt){const n=Math.min(hurt.maxHp-hurt.hp,Math.round(hurt.maxHp*.22));hurt.hp+=n;healed(b,hurt,u.id,hurt.hp-n,'action:npc-heal');this.fx('ring',hurt.x,hurt.y-hurt.h*.5,'#9ae0b7',60);this.fx('text',hurt.x,hurt.y-hurt.h-10,'#acefc3',18,'+'+n);this.message(`${u.name} · 아군 회복`);this.emit('sound',{name:'heal'});this.finishAction(false,u);return;}
        }
        if(u.role==='ward'&&b.round%3===1){
            for(const e of this.actors(1).filter(v=>!v.summoned&&!v.honroObjectiveTarget&&Math.hypot(v.x-u.x,v.y-u.y)<700)){e.shield=Math.max(e.shield,Math.round(e.maxHp*.16));e.shieldUntil=b.teamEnds[0]+1;}
            this.fx('ring',u.x,u.y-u.h*.5,'#beccea',75);this.message(`${u.name} · 방호 부여`);this.finishAction(false,u);return;
        }
        const available=u.loadout.map(id=>SKILLS[id]).filter(sk=>sk&&!sk.passive&&this.manaCost(sk,u)<=u.focus&&!enemyEffectEligible(b,u,sk.id));
        if(!available.length){u.shield=Math.max(u.shield,18);u.shieldUntil=b.teamEnds[0]+1;this.finishAction(false,u);return;}
        const betrayal=target.side===u.side&&target.id!==u.id&&(target.betrayalUntil||0)>=b.round;
        const betrayalSkill=available.find(v=>v.radius<70)||available[0];
        let choice=betrayal?{skill:betrayalSkill,aim:yield* this.searchShot(u,betrayalSkill,target,true)}:yield* chooseEnemyShotSteps(this,u,target,available);
        if(!betrayal&&smartAim(this)){
            // Weigh the reachable targets by what a real shot would achieve (finish a hero, join the
            // round's focus target), instead of committing to the nearest-first target and holding.
            let bestWorth=-Infinity,bestTarget=target,bestChoice=choice;
            for(const t of targetOptions(this,u,target,3)){
                const c=t===target?choice:yield* quickShotSteps(this,u,t,available);if(!c)continue;const v=shotViable(this,u,c.skill,t,c.aim.angle,c.aim.power);yield;
                if(!v.ok)continue;const worth=shotWorth(this,u,t,v as any)+(t===target?6:0);
                if(worth>bestWorth){bestWorth=worth;bestTarget=t;bestChoice=c;}
            }
            target=bestTarget;choice=bestChoice;
        }
        let sk=choice.skill,aim=choice.aim;
        const error=DIFFICULTIES[b.difficulty].aim;
        const safeAngle=aim.angle,safePower=aim.power;
        aim.angle=clamp(aim.angle+(this.random()-.5)*error*2,AIM_MIN,AIM_MAX);
        aim.power=clamp(aim.power+(this.random()-.5)*error*.012,.08,1);
        const mayMiss=!betrayal&&!u.boss&&!u.honroMonsterEffectSkill&&
            (b.difficulty==='explorer'||b.difficulty==='story')&&(sk.mode.startsWith('honro')||sk.mode==='arrow'||sk.mode==='pierce');
        let viable=shotViable(this,u,sk,target,aim.angle,aim.power,betrayal?target.id:undefined);
        if(!viable.ok){
            // Require a genuinely useful intended shot. At low difficulty only,
            // an ordinary shooter can release it with the sampled aim error.
            viable=shotViable(this,u,sk,target,safeAngle,safePower,betrayal?target.id:undefined);
            if(!mayMiss||!viable.ok){aim.angle=safeAngle;aim.power=safePower;}
        }
        if(!viable.ok&&!betrayal&&!smartAim(this)){
            const alternatives=this.b.units.filter(v=>!v.dead&&v.id!==target!.id&&(v.side===0||v.side===2&&((v as any).honroAlly||v.id==='objective')))
                .sort((a,c)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(c.x-u.x,c.y-u.y)).slice(0,b.difficulty==='explorer'?0:b.difficulty==='story'?1:2);
            for(const candidate of alternatives){const shot=yield* chooseEnemyShotSteps(this,u,candidate,available),test=shotViable(this,u,shot.skill,candidate,shot.aim.angle,shot.aim.power);
                if(test.ok){target=candidate;sk=shot.skill;aim=shot.aim;viable=test;break;}}
        }
        if(!viable.ok){
            // One bounded second reposition attempt is allowed after discovering a bad firing lane.
            if(u.lureRound!==b.round&&(flyingEnemy(u)||!u.fixed&&this.grounded(u))&&(flyingEnemy(u)?u.moveLeft>=24:u.moveLeft>90)&&(u as any).honroRepositionRound!==b.round){
                (u as any).honroRepositionRound=b.round;
                const retry=yield* planEnemyMoveSteps(this,u,target,true);
                if(retry){u.aiMove=retry;u.intent=viable.reason==='blocked'?'사선 변경':'사거리 확보';this.emit('change');return;}
            }
            u.shield=Math.max(u.shield,Math.round(u.maxHp*.08));u.shieldUntil=b.teamEnds[0]+1;u.intent=viable.reason==='blocked'?'사선 없음 · 방어':'공격 보류 · 방어';this.finishAction(false,u);return;
        }
        u.angle=aim.angle;u.lastPower=aim.power;u.facing=target.x>=u.x?1:-1;
        if(tacticsLevel(this)>=2&&target.side!==u.side)(b as any).honroAiFocus={round:b.round,target:target.id};
        // Show the decided shot (target mark + path) before release; enemyAction fires it unchanged.
        if(prepareEnemyEffect(this,u,sk.id,target,aim.angle,aim.power))return;
        this.actorSound(u,'prepare',sk.id);
        u.aiAim={skill:sk.id,angle:aim.angle,power:aim.power,target:target.id,age:0};this.emit('change');
        if(this.groupAction(u))this.emit('save');
    }
    cancelEnemyTurn(){
        const b=this.b;
        if(!b.enemyTurn)return;
        for(const p of b.projectiles)this.releaseCarried(p);
        b.projectiles=[];delete b.volley;delete b.enemyTurn;
        this.enemyPlanning.clear();this.lurePlanning=undefined;
        for(const u of b.units)if(u.side===1){
            delete u.aiAim;delete u.beastAction;delete u.meleeAction;delete u.moveTarget;delete u.aiMove;
        }
    }
    checkEnd(_settleExpired=false) {
        const b = this.b;
        if (b.mode === 'practice')
            return false;
        if (b.phase === 'won' || b.phase === 'lost')
            return true;
        const obj = this.unit('objective'), boss = this.unit('boss');
        // 섭혼은 적을 해결한 것이 아니다. 승패와 퀘스트는 원래 진영으로 판정한다.
        const thralls=b.units.filter(u=>u.enthrall&&!u.dead);for(const u of thralls)u.side=u.enthrall!.originalSide;
        const result=evaluateStageEnd(this.stage,b,this.heroesAlive(),this.alive(1),obj,boss);
        for(const u of thralls)u.side=0;
        const {win,lose,reason}=result;
        if (win || lose) {
            b.phase = win ? 'won' : 'lost';finishMonsterPatterns(this);clearEnemyEffects(b);clearKeeperRitual(b);delete b.summonTurn;
            delete b.visualReview;delete b.allyTurn;this.cancelEnemyTurn();
            b.winnerReason = reason;
            for(const p of b.projectiles)this.releaseCarried(p);b.projectiles = [];b.volley=undefined;
            this.cancelMovement();
            b.units.forEach(u => u.airborne = false);
            if (win && !b.rewardGranted && b.mode === 'campaign') {
                b.rewardGranted = true;
                const bonus = 105 + recommendedLevel(b.stageId) * 32 + (this.stage.boss ? 120 : 0);
                for (const cls of ['mage', 'archer', 'knight', 'occultist'] as const) {
                    const p = b.units.find(u => u.side === 0 && u.cls === cls);
                    if (p)
                        this.award(p, bonus);
                    else
                        grantXP(b.heroes[cls], bonus * .3);
                }
            }
            this.emit('result');
            this.emit('save');
            return true;
        }
        return false;
    }
    tick(dt = STEP) {
        const b = this.b;
        if(this.noncombatWalk()){if(!['won','lost'].includes(b.phase)){this.counter++;b.turnAge+=dt;this.stepUnits(dt);if(this.active?.side===0)this.active.moveLeft=movementCapacity(this.active);}return;}
        if(b.side===1&&['enemy','flight','review'].includes(b.phase)&&!b.enemyTurn){
            this.initializeEnemyTurn(!this.newEnemyQueue);
            this.newEnemyQueue=false;
        }
        this.automationSimulated+=dt;
        this.advanceAutomatedClock(dt,'simulation');
        tickEnemyEffects(this);
        tickMonsterPatterns(this);
        tickKeeperRitual(this,dt);
        if (b.phase === 'won' || b.phase === 'lost'){cleanupPassiveHistory(this);return;}
        if(b.phase==='review'){
            this.stepUnits(dt);stepEffects(this,dt);
            this.stepVolley(dt);
            for(const p of [...b.projectiles])if(b.projectiles.includes(p))this.stepProjectile(p,dt);
            if(this.settlePending(dt)){
                b.reviewLeft=this.actionReviewSeconds();
                return;
            }
            this.consumeActionReview(dt);
            return;
        }
        this.counter++;
        b.turnAge += dt;
        this.stepUnits(dt);
        tickRedesign(this,dt);stepEffects(this,dt);tickWarrior(this,dt);tickBeasts(this,dt);cleanupPassiveHistory(this);
        for (const z of b.zones) {
            if (z.attached) {
                const u = this.unit(z.attached);
                if (u) {
                    z.x = u.x;
                    z.y = u.y - u.h * .5;
                    if(z.worldAnchor)z.worldAnchor=this.damageAim(u).xyz??z.worldAnchor;
                }
            }
        }
        // A player can die while walking or falling in aim, before firing an
        // action. Finish that interrupted action once the other bodies settle.
        // checkEnd first preserves immediate victory/defeat and its rewards.
        const actor=this.active;
        if(b.phase==='aim' && b.side===0 && actor && (actor.dead || actor.hp<=0)){
            ;
            if(!this.settleBusy())this.finishAction();
            return;
        }
        if(b.phase==='summon'){
            for(const p of [...b.projectiles])if(b.projectiles.includes(p))this.stepProjectile(p,dt);
            if(b.phase==='summon')this.stepSummonTurn(dt);return;
        }
        if (b.phase === 'flight') {
            this.stepVolley(dt);
            for (const p of [...b.projectiles])
                if (b.projectiles.includes(p))
                    this.stepProjectile(p, dt);
            if(!this.settlePending(dt))
                b.resolveAge += dt;
            else
                b.resolveAge = 0;
            if (b.resolveAge > (0))
                this.finishAction();
        }
        else if (b.phase === 'enemy') {
            if((b.enemyTurn?.clock?.group??0)<AUTOMATED_PLANNING){
                this.lurePlanning??=planEnemyLuresSteps(this);
                if(this.continuePlanning(this.lurePlanning)?.done)this.lurePlanning=undefined;
            }
            this.stepVolley(dt);
            for(const a of b.enemyTurn?.actions??[])this.stepVolley(dt,a);
            for(const p of [...b.projectiles])if(b.projectiles.includes(p))this.stepProjectile(p,dt);
            if(b.phase==='enemy')this.enemyTurnStep(dt);
        }
        else if (b.phase === 'transition' && b.turnAge > .16){
            this.stepVolley(dt);
            for(const p of [...b.projectiles])if(b.projectiles.includes(p))this.stepProjectile(p,dt);
            if(this.automatedTailPending(b.automatedTransitionAge??0,'transition-settle-deadline'))return;
            this.switchTeam();
            if(this.newEnemyQueue&&b.side===1&&this.b.phase==='enemy'){
                this.initializeEnemyTurn(false);
                this.newEnemyQueue=false;
                this.emit('save');
            }
        }
        else if (b.phase === 'aim' && this.counter % Math.max(1,Math.round(.25/dt)) === 0)
            this.checkEnd();
    }
}



