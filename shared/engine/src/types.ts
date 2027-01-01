import type {MonsterCondition,MonsterPatternKind,MonsterPhase,MonsterState,MonsterVariant,MonsterWindup} from './monsterPatterns';
import type {EnemyEffectSkill,EnemyEffectCast,EnemyEffectAttack,EnemySoftBind,EnemyPush} from './enemyEffects';
import type {DamageOrigin,DamageSequence,EquipmentUnitState} from './damageVariance';
import type {GleanLight} from './skillRules';
import type {PhysicsEnvironment,PhysicsPatch,PhysicsCue} from './physics';
export type ClassId = 'mage' | 'archer' | 'knight' | 'occultist';
export type Side = 0 | 1 | 2;
export type Material = 'rock' | 'stone' | 'wood' | 'metal' | 'ice' | 'barrel' | 'device' | 'support' | 'crystal';
export type WorldPoint = {x:number;y:number;z:number};
export type LodgedCharm={kind:'charm';id:number;model:'charm';owner:string;skill:string;shot:number;round:number;
    normal:WorldPoint;target?:string;anchorPoint?:WorldPoint;localNormal?:WorldPoint;scenery?:string;surface?:string;terrain?:string};
export type WorldFlight = WorldPoint & {
    /** 옆바람이 실어 준 속도의 몫과 접힌 깃(HPX §16). */
    windDose?: number;folded?: boolean;
    vx:number;vy:number;vz:number;
    /** Versioned persistent state. Descendants inherit the clock, never the identity. */
    version:1;id:number;mode:string;life:number;
    travelled?:number;distanceLimit?:number;
};
export type Vec = {
    footZ?: number;
    xyz?: WorldPoint;
    effectRadius?: number;
    x: number;
    y: number;
};
export type ExistenceVector = {form:number;qi:number;soul:number};
/** Optional spatial flight terms, independent of contact mass. */
export interface AirResponse {
    spin?:number; decay?:number; lift?:number; drag?:number; foldDrag?:number;
}
export interface Skill {
    air?:AirResponse;
    existenceAttack?: ExistenceVector;
    martial?: boolean;
    redesigned?: boolean;
    /** Hit damage is authored directly; the legacy balance normalizer must not rescale it. */
    authoredDamage?: boolean;
    basic?: boolean;
    capstone?: boolean;
    branch?: string;
    enemyOnly?: boolean;
    damageSpread?: number;
    legacyId?: string;
    passive?: boolean;
    ultimate?: boolean;
    cooldown?: number;
    id: string;
    cls: ClassId;
    name: string;
    tag: string;
    desc: string;
    cost: number;
    damage: number;
    radius: number;
    speed: number;
    wind: number;
    mode: string;
    color: string;
    icon: string;
    terrain: number;
    gravity?: number;
    phase?: 'terrain' | 'all';
    fuse?: number;
    drag?: number;
}
export interface Terrain {
    /** New Stage5 only: full visual/projectile fluid sheet; vertices remain its local body gate. */
    honroWaterFluidVertices?: Vec[];
    honroWaterFlowX?: number;
    honroWaterFlowY?: number;
    /** Optional clockwise world-space solid polygon (screen coordinates, y downward). */
    vertices?: Vec[];
    surfaceKind?: string;
    indestructible?: boolean;
    oneWay?: boolean;
    /** Body jump-through slab whose projectiles still hit every solid face. */
    projectileSolid?: boolean;
    id: string;
    x: number;
    y: number;
    w: number;
    h: number;
    mat: Material;
    hp: number;
    maxHp: number;
    slope?: number;
    link?: string[];
    expires?: number;
    owner?: string;
    moving?: {
        x: number;
        y: number;
        dx: number;
        dy: number;
    };
    device?: 'wind' | 'sluice' | 'ward';
    broken?: boolean;
    route?: boolean;
}
export interface Water {
    bottom?: Vec[];
    x: number;
    y: number;
    w: number;
    depth: number;
    frozen: number;
    kind?: 'water' | 'lava';
}
export interface Updraft {
    x: number;
    y: number;
    w: number;
    h: number;
    force: number;
    device?: string;
}
export interface Decoration {
    kind: 'tree' | 'pine' | 'ruin' | 'waterfall' | 'house' | 'spire' | 'banner' | 'crystal' | 'torch' | 'arch';
    x: number;
    y: number;
    size: number;
    variant: number;
}
export interface HeroProgress {
    /** Derived read-only personal/common snapshot; inventory belongs to campaign profile. */
    equipmentIds?: string[];
    /** Session-only Honro QA allocation; never persisted to the normal profile. */
    honroDebugSkills?: boolean;
    /** 허공터: 기초 단련도 수련점 없이 오간다. */
    honroFreeTraining?: boolean;
    martialRevision?: number;
    skillRevision?: number;
    occultRevision?: number;
    xp: number;
    ranks: Record<string, number>;
    statRanks?: Record<string, number>;
    statTraining?: number;
    kills: number;
    damage: number;
}
export type Roster = Record<ClassId, HeroProgress>;
export interface ForceField {
    id: string;
    kind: 'gravity' | 'storm' | 'repulsor';
    x: number;
    y: number;
    radius: number;
    strength: number;
}
export interface AIMovePlan {
    flightEscape?: boolean;
    /** Enemy-phase reserve movement, without an attack queue slot. */
    waitingFlight?: boolean;
    /** Forced M08 movement may run outside the attack queue; saved across Continue. */
    lureStakeId?:number;
    round:number;
    targetId:string;
    path:{x:number;y:number;jump:boolean;jumpX?:number}[];
    index:number;
    elapsed:number;
    stalled:number;
    lastX:number;
    lastY:number;
    jumping:boolean;
    intent:string;
}
export interface Unit {
    /** Authored character identity, independent of current team or profession. */
    partyKind?: 'seolo'|'damheo'|'hwigyeom'|'sodan';
    honroMonsterSpecies?:string;
    honroMonsterGroup?:string;
    honroCluster?:string;
    knotTrap?:{impact:Vec;radius:number;target:string;until:number;serial:number};
    honroMonsterPattern?:MonsterPatternKind;
    honroMonsterVariant?:MonsterVariant;
    honroMonsterWindup?:MonsterWindup;
    honroMonsterState?:MonsterState;
    honroMonsterGrowth?:number;
    honroMonsterCondition?:MonsterCondition;
    honroLastCombatSkill?:string;
    honroMonsterPushAt?:number;
    equipmentState?:EquipmentUnitState;
    equipmentIds?: string[];
    summonDamageOrigin?: DamageOrigin;
    curseDamageOrigin?: DamageOrigin;
    /** Optional overrides and temporary shifts; absent fields use the species/role baseline. */
    existenceDefense?: ExistenceVector;
    existenceHostile?: true;
    honroPossessed?: boolean;
    existenceShift?: Partial<ExistenceVector>;
    honroVariant?: string;
    honroType?: string;
    critChance?: number;
    critMultiplier?: number;
    martialGuard?: DamageOrigin & {shot?:number;round:number;reduction:number;reflect?:number;radius?:number;returned?:number;counter?:boolean;rank?:number;angle?:number;span?:number};
    /** 파진연격의 도약이 실제 착지를 기다리는 동안 지니는 두 번째 검기. */
    breach?: DamageOrigin & {skill:string;owner:string;side:Side;shot:number;damage:number;skillRank?:number};
    beastAction?: DamageOrigin & {skill:string;target:string;elapsed:number;damage:number;shot:number;facing:number;travel:number;struck:boolean;lastPosition?:Vec};
    meleeAction?: DamageOrigin & {skill:string;visualRank?:number;visualEdgeRank?:number;elapsed:number;index:number;damage:number;range:number;power:number;shot:number;target?:string;lifeCost?:number;angle?:number;span?:number};
    retreat?: boolean;
    /** PACE 수색: this turn's combat action was exchanged for 1.5x movement. */
    search?: boolean;
    prepared?: {rank:number;expires:number};
    gateTurn?: string;
    arrivalGuard?: number;
    slowed?: {factor:number;expires:number};
    shove?: DamageOrigin & {autonomous?:boolean;owner:string;damage:number;remaining:number;hit:string[];life:number};
    elite?: boolean;
    summoned?: boolean;
    summonOwner?: string;
    summonKind?: 'lantern' | 'gleaner' | 'echo' | 'sew' | 'eater';
    /** 소단이 직전에 부른 빛, 갈무리령이 품은 빛, 이미 거둔 사체. */
    gleanLast?: GleanLight;
    gleanLight?: GleanLight;
    gleaned?: true;
    /** 거두고 나르는 중인 혼. 저장에서 돌아와도 한 번만 나눈다. */
    glean?: {stage:'out'|'draw'|'back'|'give';corpse:string;age:number};
    /** 반향령의 대열 번호. */
    echoSlot?: number;
    summonExpires?: number;
    summonDismissed?: boolean;
    summonRank?: number;
    summonActionRound?: number;
    /** Captive remains alive for objectives but absent from combat until released. */
    eaterCapturedBy?: string;
    eaterReleasedShot?: number; // Legacy saves only; cleared on load.
    eaterReleasedProjectile?: number;
    eaterReleased?: boolean;
    eaterOrigin?: {x:number;y:number;xyz?:WorldPoint;support?:string};
    eaterRevision?: number;
    eaterTransferred?: number;
    eaterCaptureCount?: number;
    eaterCaptureRadius?: number;
    eaterSwallow?: number;
    summonAbsorbed?: number;
    summonGrowthHits?: number;
    summonFloating?: boolean;
    groundedByPull?: true;
    summonXYZ?: WorldPoint;
    spiritSight?: boolean;
    manifested?: boolean;
    spiritHidden?: boolean;
    manifestedUntil?: number;
    revealSpiritToParty?: boolean;
    formDamageTakenBonus?: number;
    soulAffinityBonus?: number;
    soulDefenseBonus?: number;
    soulBonusUntil?: number;
    enthrall?: DamageOrigin & {owner:string;actions:number;rank:number;originalSide:Side};
    earthbind?: DamageOrigin & {rank?:number;shot?:number;autonomous?:boolean;owner:string;until:number;damage:number;equipmentPull?:Vec & {used:boolean}};
    soulRemnants?: number;
    lastBranch?: string;
    /** 금빛 · 다음 공격 한 행동의 피해 증가 몫 */
    goldEdge?: number;
    knot?: {ally:string;rank:number};
    knotSpent?: {ally:string;round:number};
    poison?: DamageOrigin & {owner:string;fraction:number;left:number;shot?:number};
    wounds?: Record<string,{count:number;shot:number}>;
    weaken?: {kind:'pallor'|'thrall';owner:string;until:number;attack:number;armor:number}[];
    /** 휘돌이시의 감기 방향. 발사 전 같은 기예를 다시 골라 바꾼다. */
    airSpin?: 1|-1;
    /** 마지막 행동에서 스스로 걸은 길의 꺾인 지점(회귀망령). */
    footpath?: {round:number;points:WorldPoint[]};
    frozen?: {owner:string;round:number};
    hoist?: DamageOrigin & {owner:string;shot?:number;until:number;rank:number};
    lightness?: DamageOrigin & {owner:string;rank:number;until:number;mass:number;damage:number;shot?:number;ledger:Record<string,{total:number;paid:number;wait:number;quiet?:number}>;spread?:true};
    charmThread?: Partial<Record<'manifest'|'light'|'betray'|'earth',{extended:number;action:string}>>;
    /** 섭혼에서 돌아온 적대 혼령. */
    honroSpiritForm?: true;
    impactCooldown?: number;
    fallApexY?: number;
    impactSource?: string;
    curseOwner?: string;
    curseTurns?: number;
    curseDamage?: number;
    curseAutonomous?: boolean;
    curseAttack?: number;
    curseArmor?: number;
    betrayalUntil?: number;
    /** MONSTER-CORE kind id; stats are monsterStats(monsterKind, level). */
    monsterKind?: string;
    honroXpWeight?: number;
    aiMove?:AIMovePlan;
    /** Enemy aim telegraph: the chosen shot is shown for a moment, then fired unchanged. */
    honroMonsterEffectSkill?: EnemyEffectSkill;
    enemyEffectCast?: EnemyEffectCast;
    enemyEffectCooldown?: number;
    enemyEffectRecovery?: {attackId:string;serial:number};
    enemySoftBind?: EnemySoftBind;
    enemyPush?: EnemyPush;
    enemyControlGrace?: number;
    enemyEffectHits?: string[];
    aiAim?:{skill:string;angle:number;power:number;target:string;age:number};
    /** 오방봉진에 머무는 동안 커지는 피해 몫. 여러 진 가운데 가장 강한 하나. */
    sealWeak?:number;
    lureRound?:number;
    carriedBy?: number;
    lastStandUsed?: boolean;
    jumping?: boolean;
    /** Voluntary one-way descent; only the contacted top edges are ignored. */
    platformDrop?: {phase: 'prepare'|'fall'|'land'; elapsed: number; originY: number; contacts: {id: string; edge: number}[]};
    moving?: number;
    walkPhase?: number;
    landing?: number;
    stun?: number;
    stunUntil?: number;
    stunnedRound?: number;
    id: string;
    name: string;
    cls: ClassId;
    role: string;
    side: Side;
    x: number;
    y: number;
    vx: number;
    vy: number;
    hp: number;
    maxHp: number;
    r: number;
    h: number;
    focus: number;
    maxFocus: number;
    regen: number;
    level: number;
    attack: number;
    armor: number;
    shield: number;
    shieldUntil?: number;
    bound: number;
    mark: number;
    markSide?: Side;
    breaks: number;
    acted: boolean;
    moveLeft: number;
    maxMove: number;
    stanceMoveDebt?: {pending?: true; active?: true};
    movementBudgetRevision?: 1;
    walkSpeed: number;
    moveTarget?: number;
    angle: number;
    lastPower: number;
    loadout: string[];
    tune: number;
    facing: number;
    hurt: number;
    anim: number;
    airborne: boolean;
    fixed: boolean;
    groundedSentry?: boolean;
    boss?: number;
    honroMidboss?: boolean;
    honroFinalBoss?: boolean;
    honroAct4WreckBoss?: boolean;
    actionPolicy?: 'group' | 'solo';
    /** Stationary hostile quest device; never an AI actor or a kill quota. */
    honroObjectiveTarget?: boolean;
    spawnX: number;
    spawnY: number;
    intent: string;
    dead: boolean;
    healUsed?: number;
    ranks: Record<string, number>;
    group: number;
    awake: boolean;
    lastAct: number;
    aggroUntil: number;
    xpBudget: number;
    xpGranted: number;
    killRewarded: boolean;
    damageBy: Record<string, number>;
    cooldowns?: Record<string, number>;
}
/** Persisted cast provenance is independent of later capture/release allegiance. */
export interface CombatReportSource {cls?:string|null;side?:Side;kind:string;skill:string;id?:string|null;parent?:string|null;}
export interface Projectile extends DamageOrigin {
    air?:AirResponse;
    /** Monster pattern blow: the pattern owns its HPX impulse. */
    monsterPattern?: string;
    hpxImpact?:boolean;
    surfaceImpact?:boolean;
    hpxChildCount?:number;
    occultTrapId?:number;
    visualRank?:number;
    visualPassiveRank?:number;
    visualEnvironment?:string;
    xyz?: WorldFlight;
    worldSkill?: {kind:'ricochet';version?:1;ground:number;distance:number;travelled:number;vertices:WorldPoint[]}
      | {kind:'ricochet';version:2|3;reflectionCount:number;distance?:number;travelled:number;elapsed:number;
          vertices:WorldPoint[];samples:WorldPoint[];
          reflections:{point:WorldPoint;normal:WorldPoint;time:number;incoming:WorldPoint;outgoing:WorldPoint;surface?:string|number}[]}
      | {kind:'tetra';heading:number;splitAt:number;split?:WorldPoint;children?:((WorldPoint&{vx:number;vy:number;vz:number;landed?:true})[])};
    worldPulse?: {version:1;shape:{kind:string;[key:string]:unknown};elapsed:number;hits:Record<string,string[]>;directTarget?:string};
    worldWave?: {heading:number};
    worldConverge?: true;
    worldRain?: true;
    worldSword?: true;
    worldFragment?: {normal?:WorldPoint};
    worldArrow?: 'split'|'seek'|'chain';
    worldOrbit?: {frame?:{d:WorldPoint;right:WorldPoint;up:WorldPoint}};
    worldArc?: true;
    worldApex?: number;
    launchXYZ?: WorldPoint;
    /** Release-time contact held until the first XYZ step, including across saving. */
    launchObstruction?: WorldPoint & {t:number;id:string;kind:string;normal:WorldPoint;point:WorldPoint;
        level?:number;landable:boolean;surfaceId?:string;triangleId?:string|number};
    launchSupport?: {z:number;level?:number};
    enemyEffectAttack?: EnemyEffectAttack;
    enemyEffectWind?: number;
    honroReportSource?: CombatReportSource;
    /** Automatic continuation; inherited by child effects and serialized in flight. */
    autonomous?: boolean;
    waterfallTouched?: boolean;
    /** Versioned immutable root budget; child age resets never replenish it. */
    rangeRevision?: 1;
    stakeRangeRevision?: 2;
    planar?: {mode:string;seconds:number;arcSeconds?:number;arcStart?:number;goal:Vec;lob:boolean;stop:number;hit?:string;response?:string;terminal?:string;visual?:string;precision?:number};
    flightRange?: {x:number;y:number;distance?:number;seconds?:number;rush?:number};
    flightAge?: number;
    trajectorySpeedScale?: number;
    trajectoryDropScale?: number;
    wraithAirBurst?: boolean;
    existenceAttack?: ExistenceVector;
    launchElevation?: number;
    echoDelay?: number;
    echoSource?: string;
    soulBoost?: boolean;
    curve?: {start:Vec;spread:Vec;control:Vec;goal:Vec;duration:number;delay?:number;outwardRatio?:number};
    /** 여력이 병마다의 고유 효과와 충격에 곱하는 몫, 만파가 물결의 폭에 곱하는 몫. */
    effectBoost?: number;
    impulseBoost?: number;
    /** 여러 칼 가운데 지금 닿은 칼. 연출이 박자를 가르는 데만 읽는다. */
    stroke?: { index: number; count: number; force: number };
    waveWidth?: number;
    sizeBoost?: number;
    returning?: boolean;
    armorPierce?: number;
    flankSide?: 1|-1;
    flankDone?: boolean;
    /** 협참 · 벌어졌다 닫히는 옆 가속도(m/s²)와 교차까지의 시간. */
    /** 고리시의 풀린 쇠줄 · 세계 좌표와 미터 */
    ring?: {at:{x:number;y:number;z:number};axis:{x:number;y:number;z:number};radius:number;lift:number;power:number;direct?:string};
    /** 풍절시의 날개가 이미 벤 대상 */
    galeHit?: string[];
    scissor?: {side:1|-1;x:number;y:number;z:number;seconds:number;/** 짝이 먼저 벤 적과 그 피해 */mark?:{id:string;damage:number}};
    /** 회귀망령이 되짚을 길. */
    trace?: {points:WorldPoint[];index:number};
    discharged?: Record<string,{count:number;age:number;travel:number}>;
    orbit?: {seed:number;blades:{radius:number;omega:number;phase:number;mod:number;hits:Record<string,number>;lastHits:Record<string,number>;blocked?:true}[]};
    apexY?: number;
    preparedRank?: number;
    outboundHits?: string[];
    wraithVersion?: 1|2;
    wraithState?: 'outbound' | 'manifest' | 'return';
    wraithPath?: Vec[];
    wraithMarked?: string[];
    wraithCursor?: number;
    wraithPause?: number;
    wraithBurst?: boolean;
    contacts?: Vec[];
    targetPoint?: Vec;
    plannedTime?: number;
    maxAge?: number;
    secondary?: boolean;
    rootDamage?: number;
    returnAge?: number;
    followup?: boolean;
    gravityScale?: number;
    phaseMode?: 'terrain' | 'all';
    fuseAt?: number;
    skyReturn?: boolean;
    drag?: number;
    skillRank?: number;
    echoUsed?: boolean;
    carry?: string[];
    launchX?: number;
    launchY?: number;
    repeatIndex?: number;
    turnStraight?: number;
    chain?: number;
    emissions?: number;
    fieldHits?: string[];
    amplification?: number;
    id: number;
    skill: string;
    owner: string;
    side: Side;
    x: number;
    y: number;
    vx: number;
    vy: number;
    prevVy: number;
    age: number;
    radius: number;
    damage: number;
    blast: number;
    wind: number;
    mode: string;
    color: string;
    /** Missing on pre-split in-flight saves: retain their historical behavior. */
    reflectionVersion?: 1;
    bounces: number;
    pierces: number;
    apex: boolean;
    hit: string[];
    phase: number;
    body: boolean;
    returnX: number;
    returnY: number;
    trail: Vec[];
    child: boolean;
    rolled: number;
    shot: number;
    directId?: string;
    targetId?: string;
    ultimateBurst?: boolean;
}
export interface Zone extends DamageOrigin {
    worldAnchor?: WorldPoint;
    equipmentFrost?:boolean;
    honroReportSource?: CombatReportSource;
    /** Original cast identity for reporting; absent in legacy zones. */
    skill?: string;
    autonomous?: boolean;
    id: number;
    kind: 'fire' | 'frost' | 'delay' | 'bomb';
    x: number;
    y: number;
    radius: number;
    owner: string;
    side: Side;
    damage: number;
    expires: number;
    triggerSide?: Side;
    triggerCount?: number;
    attached?: string;
}
export interface EnemySpec {
    y?: number;
    role: string;
    x: number;
    hp?: number;
    boss?: number;
}
export interface Stage {
    physics?:PhysicsPatch & {timeline?:PhysicsCue[]};
    id: number;
    victoryRule?: {kind:'clear'|'boss'|'escort'|'survive'|'capture'|'scripted';target?:string;rounds?:number};
    eventScript?: {id:string;when:'start'|'round'|'unit-dead'|'position'|'objective';round?:number;once?:boolean;action?:string}[];
    region: number;
    local: number;
    name: string;
    subtitle: string;
    brief: string;
    outro: string;
    tip: string;
    objective: 'clear' | 'escort' | 'rescue' | 'defend' | 'wards';
    layout: number;
    wind: number[];
    enemies: EnemySpec[];
    solo?: ClassId;
    boss?: number;
    par: number;
}
export interface Battle {
    enemyTurn?: import('./groupTurn').EnemyTurn;
    allyTurn?: import('./groupTurn').EnemyTurn;
    automatedTransitionAge?: number;
    honroEquipmentRewardRevision?:2;
    honroMonsterEffectsRevision?: 1;
    honroMonsterReworkRevision?: 1;
    honroMonsterMist?:{point:Vec;radius:number;until:number};
    damageSequence?: DamageSequence;
    playerTurnOrder?: ClassId[];
    spBalanceRevision?: number;
    martialRevision?: number;
    occultRevision?: number;
    practiceCombat?: boolean;
    skillRevision?: number;
    cast?: {owner:string;skill:string;shot:number;cost:number;enemyDamage:number;refunded?:boolean;stanceCast?:import("./combatStance").StanceCast;castSpec?:import("./combatStance").CastSpec};
    /** 지박장 · 지박부가 붙은 채 쓰러진 자리. */
    graves?: {id:number;owner:string;attackSide?:Side;damageRoll?:number;shot?:number;x:number;y:number;xyz:WorldPoint;radius:number;rank:number;until:number;damage:number;attack:number;armor:number}[];
    /** 검막 · 정면에 세운 직사각 검풍. 남은 차단 수가 다하거나 만료되면 사라진다. */
    screens?: {id:number;owner:string;side:Side;rank:number;shot:number;until:number;left:number;blocks:number;origin:WorldPoint;normal:WorldPoint;width:number;height:number}[];
    stakes?: (DamageOrigin & {xyz?:WorldPoint;normal?:WorldPoint;equipmentHealScale?:number;rangeRevision?:2;id:number;skill:string;owner:string;side:Side;x:number;y:number;rank:number;damage:number;shot:number;active?:boolean;expires?:number;authoredPassage?:true;planted?:number;/** 파진목이 알린 축적 단계 */stage?:number;lastTriggerRound?:number;/** 유인진목이 이미 벤 적 */approached?:string[];/** 오방봉진에 들어선 라운드 */stay?:Record<string,number>;usedRounds?:Record<string,number>;inside?:string[];crossed?:Record<string,string>;budgetTurns?:Record<string,string>})[];
    physics?:PhysicsEnvironment;
    hpxWinds?:{x:number;y:number;z:number;cause:{owner:string;skill:string;shot:number;attackSide?:Side}}[];
    hpxClock?:{version:1;time:number;tick:number;sequence:number};
    summonTurn?:{entry?:import('./groupTurn').GroupEntryClock;queue:string[];index:number;stage:'approach'|'attack'|'wait';elapsed:number;hold:number;start?:Vec;destination?:Vec;targetId?:string;returnActive:string;practice:boolean;afterActor?:boolean;visualReview?:boolean};
    fires?: {id:string;x:number;y:number;z:number;level:number;seed:number;generation:number;round:number;scorched?:boolean}[];
    embers?: {x:number;y:number;z:number;surface:string;until:number}[];
    emberHits?: {round:number;ids:string[]};
    sceneryScorches?: string[];
    sceneryDamage?: {id:string;yaw:number;charred?:boolean;fall?:{yaw:number;length:number;rise:number}}[];
    lodgedTerrain?: {attachment:LodgedCharm;xyz:WorldPoint}[];
    vertical?: boolean;
    routePoints?: Vec[];
    volley?: {template: Projectile; remaining: number; elapsed: number; interval: number; index: number; angle: number; power: number};
    reviewLeft?: number;
    visualReview?: boolean;
    reviewFocus?: Vec;
    reviewDamage?: Record<string, number>;
    version: 2;
    revision?: number;
    controlMode?: 'move' | 'aim';
    fields: ForceField[];
    stageId: number;
    mode: 'campaign' | 'practice' | 'skirmish';
    difficulty: 'explorer' | 'story' | 'normal' | 'veteran' | 'nightmare';
    round: number;
    side: Side;
    phase: 'aim' | 'flight' | 'enemy' | 'ally' | 'transition' | 'review' | 'summon' | 'won' | 'lost';
    active: string;
    units: Unit[];
    terrain: Terrain[];
    waters: Water[];
    drafts: Updraft[];
    decor: Decoration[];
    width: number;
    height: number;
    projectiles: Projectile[];
    zones: Zone[];
    wind: number;
    teamEnds: number[];
    queue: string[];
    turnAge: number;
    resolveAge: number;
    nextId: number;
    shot: number;
    shotDamage: Record<string, number>;
    shots: number;
    hits: number;
    kills: number;
    items: Record<string, number>;
    events: string[];
    seed: number;
    rng: number;
    reinforced: number;
    sceneVersion: number;
    winnerReason: string;
    practiceWind?: number;
    /** 허공터의 하늘. 장의 시간표와 같은 모양이다. */
    practiceSky?: {id:string;start:string;end:string;endRound:number;profile:string;moon:string;weather:string;weatherStrength:number};
    practiceIdle?: boolean;
    practiceFocus?: boolean;
    practiceFallen?: Record<string,number>;
    practiceDistance?: number;
    startSide?: string;
    lastShots: Record<string, {
        angle: number;
        power: number;
        wind: number;
        skill: string;
        path: Vec[];
    }>;
    heroes: Roster;
    startXP: Record<ClassId, number>;
    rewardGranted: boolean;
    awardIds: string[];
    encounter: number;
    session: string;
}
export interface FX {
    lightningSeed?: number;
    critical?: boolean;
    kind: 'swordCut' | 'circulation' | 'qiBurst' | 'fireBloom' | 'lightningBolt' | 'inkImpact' | 'inkLine' | 'skillGeometry' | 'burst' | 'ring' | 'text' | 'line' | 'meteor' | 'slash' | 'spark' | 'rune';
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    life: number;
    color: string;
    size: number;
    text?: string;
    x2?: number;
    y2?: number;
}
export interface Settings {
    sound: boolean;
    music: boolean;
    volume: number;
    assist: boolean;
    questFeedback?: 'full' | 'subtle' | 'off';
    questContrast?: boolean;
    shake: boolean;
    quality: 'high' | 'low';
    difficulty: 'explorer' | 'story' | 'normal' | 'veteran' | 'nightmare';
    speed: number;
    playerSpeed: number;
    orientation: 'auto' | 'landscape' | 'portrait';
}
export interface Profile {
    playerTurnOrder?: ClassId[];
    version: 2;
    revision?: number;
    cleared: Record<string, {
        stars: number;
        rounds: number;
        shots: number;
        visits?: number;
    }>;
    party: ClassId[];
    loadouts: Record<ClassId, string[]>;
    tuning: Record<ClassId, number>;
    settings: Settings;
    saved: Battle | null;
    lastStage: number;
    mapNode: number;
    tutorial: boolean;
    heroes: Roster;
    migrated?: boolean;
}
export interface ActorVisualReceipt {
    targetId:string;
    kind:'ward'|'restore'|'circulation'|'summon'|'curse'|'prepare'|'motion';
    skill:string;
    rank?:number;
}
export type ActionMarker={phase:'prepare'|'release'|'contact'|'recovery';skill?:string;pattern?:MonsterPatternKind;
    shot:number;stroke?:number;elapsed?:number;windup?:number;strokes?:number;sinceContact?:number};
export interface Event {
    xyz?:WorldPoint;
    xyz2?:WorldPoint;
    visual?:{skill?:string;rank?:number};
    actorVisual?:ActorVisualReceipt;
    cutOrigin?:{owner:string;skill:string;rank?:number;edgeRank?:number};
    id?:string;
    kind?:MonsterPatternKind;
    phase?:MonsterPhase;
    executed?: boolean;
    previousLevel?: number;
    lightningSeed?: number;
    damage?: number;
    targetId?: string;
    attackId?: string;
    critical?: boolean;
    fieldAudio?: import('./fieldAudio').FieldSignal;
    contactAudio?: import('./skillAudioMap').ContactAudioSignal;
    skillAudio?: import('./skillAudioMap').SkillAudioSignal;
    action?: ActionMarker;
    actor?: string;
    group?: number;
    round?: number;
    automationPhase?: Battle['phase'];
    reason?: string;
    elapsed?: number;
    idle?: number;
    wallIdle?: number;
    clock?: 'wall' | 'simulation';
    position?: WorldPoint;
    command?: unknown;
    moveLeft?: number;
    remaining?: number;
    type: 'enemyStall' | 'fx' | 'sound' | 'change' | 'save' | 'result' | 'message' | 'xp' | 'level' | 'monsterPattern' | 'actorAction';
    name?: string;
    text?: string;
    x?: number;
    y?: number;
    size?: number;
    color?: string;
    value?: number;
    cls?: ClassId;
    x2?: number;
    y2?: number;
}
