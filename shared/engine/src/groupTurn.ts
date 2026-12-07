import {SKILLS} from './data';
import type { Battle, Projectile, Unit, WorldPoint } from './types';

export interface ActionClock {
    age: number;
    execution: number;
    idle: number;
    committed: number;
}

export interface TurnClock {
    age: number;
    group: number;
    execution: number;
    tail: number;
    tailRecovered?: boolean;
}

export const AUTOMATED_IDLE = 3;
export const AUTOMATED_ACTOR = 10;
export const AUTOMATED_GROUP = 15;
export const AUTOMATED_PLANNING = 45;
export const AUTOMATED_FLIGHT = 26;
export const AUTOMATED_SETTLE = 8;

export interface EnemyAction {
    clock?: ActionClock;
    owner: string;
    state: 'ready' | 'flight' | 'done';
    shot?: number;
    volley?: Battle['volley'];
    cast?: Battle['cast'];
    shotDamage?: Record<string, number>;
    impulseHits?: Record<string, true>;
    navigation?: {
        phase: 'approach' | 'route' | 'move' | 'aim';
        probes: number;
        repositions: number;
        restarts: number;
        range?: number;
        reposition?: boolean;
        partial?: boolean;
        segments: number;
        checkedSpecial: boolean;
        blocked?: WorldPoint[];
        reroutes?: number;
        alternate?: string;
        probe?: {target:string;skill:string;index:number};
    };
}

export interface EnemyGroup {
    members: string[];
    solo: boolean;
}

export interface GroupEntryClock {
    elapsed: number;
    passed: boolean;
}
export interface AutomatedGroupEntry {
    key: string;
    phase: 'enemy'|'ally'|'summon';
    members: readonly string[];
    solo: boolean;
}

export interface EnemyTurn {
    entry?: GroupEntryClock;
    version: 1;
    groups: EnemyGroup[];
    cursor: number;
    actions: EnemyAction[];
    next: number;
    completed: string[];
    review: number;
    lastActor?: string;
    priority?: string;
    startShot?: number;
    delivered?: string[];
    clock?: TurnClock;
}

export function soloEnemy(u: Unit) {
    return !!(u.actionPolicy === 'solo' || u.boss || u.honroMidboss || u.honroFinalBoss ||
        u.honroAct4WreckBoss || u.id === 'boss' || u.id === 'act2-keeper');
}

interface Candidate {
    unit: Unit;
    position: WorldPoint;
    target?: string;
    support?: string;
}

export function enemyGroups(candidates: Candidate[], soloPolicy=soloEnemy): EnemyGroup[] {
    const solos: { indices: number[]; diameter: number; solo: boolean }[] = [];
    const groups: typeof solos = [];
    candidates.forEach(({unit}, i) => {
        const solo=soloPolicy(unit);
        (solo ? solos : groups).push({indices:[i],diameter:0,solo});
    });
    const distances = candidates.map(a => candidates.map(b => {
        const dz = Math.abs(a.position.z-b.position.z);
        const distance = Math.hypot(a.position.x-b.position.x, a.position.y-b.position.y, dz*2);
        const floors = a.support && b.support && a.support !== b.support && dz > 2 ? dz : 0;
        return distance + floors;
    }));

    while (groups.length > 1) {
        let best: { a: number; b: number; cost: number; diameter: number } | undefined;
        for (let a=0; a<groups.length; a++) for (let b=a+1; b<groups.length; b++) {
            const left=groups[a], right=groups[b];
            let diameter=Math.max(left.diameter,right.diameter), bonus=0;
            for (const i of left.indices) for (const j of right.indices) {
                diameter=Math.max(diameter,distances[i][j]);
                const x=candidates[i], y=candidates[j];
                bonus+=(x.target && x.target===y.target ? 2 : 0) +
                    (x.unit.group && x.unit.group===y.unit.group ? 1 : 0);
            }
            if (groups.length<=3 && diameter>25) continue;
            const cost=diameter-.5*Math.max(left.diameter,right.diameter)-bonus/(left.indices.length*right.indices.length);
            if (!best || cost<best.cost) best={a,b,cost,diameter};
        }
        if (!best) break;
        const {a,b,diameter}=best;
        groups[a].indices.push(...groups[b].indices);
        groups[a].indices.sort((i,j)=>i-j);
        groups[a].diameter=diameter;
        groups.splice(b,1);
    }

    return [...groups,...solos].sort((a,b)=>a.indices[0]-b.indices[0])
        .map(({indices,solo})=>({members:indices.map(i=>candidates[i].unit.id),solo}));
}

const record=(value:unknown)=>!!value&&typeof value==='object'&&!Array.isArray(value);
const finiteRange=(value:number,low:number,high:number)=>Number.isFinite(value)&&value>=low&&value<=high;
const integer=(value:number,low:number,high:number)=>Number.isSafeInteger(value)&&value>=low&&value<=high;
const validClock=(clock:unknown,keys:string[])=>record(clock)&&keys.every(key=>
    finiteRange((clock as Record<string,number>)[key],0,1e5));
export function validGroupEntry(entry?:GroupEntryClock){
    return entry===undefined||record(entry)&&typeof entry.passed==='boolean'&&finiteRange(entry.elapsed,0,1);
}
const validPoint=(p:WorldPoint)=>record(p)&&[p.x,p.y,p.z].every(v=>finiteRange(v,-1e4,1e4));
const finiteLedger=(ledger:Record<string,number>,predicate:(value:number)=>boolean)=>
    record(ledger)&&Object.values(ledger).every(predicate);
const projectileModes=()=>new Set([...Object.values(SKILLS).map(s=>s.mode),'meteor','grappletravel','iceShard',
    'stormBolt','seekChild','arcBolt','hunterBolt','nightBolt','spiritRain','summonBolt','convergeSpirit','ironChip',
    'fireChip','frostChip','ironEmitter','microEmitter','microWait','skyWait']);

export function validProjectileRecord(q:Projectile,owners:ReadonlySet<string>,modes:ReadonlySet<string>){
    return record(q)&&[q.id,q.x,q.y,q.vx,q.vy,q.prevVy,q.age,q.radius,q.damage,q.blast,q.wind,q.bounces,
        q.pierces,q.phase,q.returnX,q.returnY,q.rolled,q.shot].every(v=>finiteRange(v,-1e14,1e14))&&
        owners.has(q.owner)&&Object.hasOwn(SKILLS,q.skill)&&modes.has(q.mode)&&Array.isArray(q.hit)&&q.hit.length<=100&&
        Array.isArray(q.trail)&&q.trail.length<=400&&q.trail.every(p=>record(p)&&
            finiteRange(p.x,-1e14,1e14)&&finiteRange(p.y,-1e14,1e14))&&typeof q.body==='boolean'&&typeof q.child==='boolean';
}

export function validVolley(v:NonNullable<Battle['volley']>,owners:ReadonlySet<string>,modes=projectileModes()){
    return record(v)&&integer(v.remaining,0,5)&&finiteRange(v.elapsed,0,2)&&[.5,1].includes(v.interval)&&
        finiteRange(v.index,0,6)&&Number.isFinite(v.angle)&&finiteRange(v.power,0,1)&&
        validProjectileRecord(v.template,owners,modes)&&SKILLS[v.template.skill].cls==='archer'&&!SKILLS[v.template.skill].passive;
}

const ineligible=(u:Unit)=>u.side!==1||u.dead||u.hp<=0||!!u.eaterCapturedBy||!!u.enthrall||
    !!u.honroObjectiveTarget||u.summonKind==='eater'||!!u.honroMonsterState?.attachedTo||!!u.honroMonsterState?.mergedInto;
type ReturnReceipt=Projectile&{keeperReturned?:boolean;keeperEchoOrigin?:{owner:string;shot:number}};
function reflectedFrom(p:ReturnReceipt,a:EnemyAction){
    return p.keeperReturned===true&&p.keeperEchoOrigin?.owner===a.owner&&p.keeperEchoOrigin.shot===a.shot;
}

interface AllyQueueSave {
    ids: string[];
    index: number;
    returnActive: string;
    phase: 'begin'|'move'|'act'|'flight'|'after';
    elapsed: number;
    actors?: Record<string,{phase:string;elapsed:number;restarts?:number}>;
}

export function validEnemyTurn(b:Battle){return validTurn(b,b.enemyTurn);}
export function validAllyTurn(b:Battle){
    if(b.allyTurn===undefined)return true;
    const q=(b as Battle&{honroState?:{allyQueue?:AllyQueueSave}}).honroState?.allyQueue;
    if(!q||!record(q)||!Array.isArray(q.ids)||!integer(q.index,0,q.ids.length)||!record(q.actors)||
        !Array.isArray(b.units)||!b.units.some(u=>u?.id===q.returnActive)||!validTurn(b,b.allyTurn,q))return false;
    const t=b.allyTurn,pending=t.groups.slice(t.cursor).flatMap(group=>group.members);
    if(pending.length!==q.ids.length-q.index||pending.some((id,i)=>id!==q.ids[q.index+i]))return false;
    return Object.keys(q.actors!).length===t.actions.length&&t.actions.every(a=>{
        const state=Object.hasOwn(q.actors!,a.owner)&&q.actors![a.owner];
        return state&&record(state)&&['begin','move','act','flight','after','done'].includes(state.phase)&&
            finiteRange(state.elapsed,0,1e5)&&(state.restarts===undefined||integer(state.restarts,0,3))&&
            ((state.phase==='done')===(a.state==='done'))&&
            (state.phase!=='flight'||a.state==='flight');
    });
}

/** Core import and the campaign loader use the same shot and turn invariants. */
function validTurn(b:Battle,t?:EnemyTurn,ally?:AllyQueueSave){
    if(t===undefined)return true;
    const queue=ally?.ids??b.queue;
    if(!record(t)||t.version!==1||(ally?b.side!==0||b.phase!=='ally':b.side!==1||!['enemy','flight','review'].includes(b.phase))||
        !Array.isArray(b.units)||!Array.isArray(b.projectiles)||!Array.isArray(queue)||
        !Array.isArray(t.groups)||t.groups.length>80||!integer(t.cursor,0,t.groups.length)||
        !Array.isArray(t.actions)||!Array.isArray(t.completed)||!integer(t.next,0,Math.max(0,t.actions.length-1))||
        !finiteRange(t.review,0,1)||!integer(b.shot,0,Number.MAX_SAFE_INTEGER))return false;
    const unavailable=(u:Unit)=>ally?u.dead||u.hp<=0||!!u.eaterCapturedBy:ineligible(u);
    const soloPolicy=(u:Unit)=>ally?u.actionPolicy==='solo':soloEnemy(u);
    if(!validGroupEntry(t.entry))return false;
    if(t.clock!==undefined&&(!validClock(t.clock,['age','group','execution','tail'])||
        t.clock.tailRecovered!==undefined&&typeof t.clock.tailRecovered!=='boolean'))return false;
    if(b.units.some(u=>!record(u)||typeof u.id!=='string'))return false;
    const units=new Map(b.units.map(u=>[u.id,u])), owners=new Set(units.keys());
    const queued=new Set(queue), members=new Set<string>();
    let grouped=0;
    if(queued.size!==queue.length||queue.some(id=>!units.has(id)))return false;
    for(const g of t.groups){
        if(!record(g)||typeof g.solo!=='boolean'||!Array.isArray(g.members)||!g.members.length||
            (g.solo?g.members.length!==1:++grouped>3))return false;
        for(const id of g.members){
            const u=units.get(id);
            const legacyActive=g===t.groups[0]&&g.solo&&b.active===id&&t.actions[0]?.owner===id;
            if(!u||members.has(id)||!g.solo&&soloPolicy(u)||!queued.has(id)&&!unavailable(u)&&!legacyActive||
                ally&&!(u as Unit&{honroAlly?:boolean}).honroAlly)return false;
            members.add(id);
        }
    }
    if(!ally&&queue.some(id=>!members.has(id)&&!unavailable(units.get(id)!)&&!units.get(id)!.acted)||
        t.lastActor!==undefined&&!units.has(t.lastActor)||t.priority!==undefined&&!members.has(t.priority))return false;
    const group=t.groups[t.cursor], actions=new Map<string,EnemyAction>(), shots=new Map<number,EnemyAction>();
    const solo=!ally&&group?.solo===true;
    if(t.actions.length>(group?.members.length??0)||t.actions.length&&b.active!==t.actions[0]?.owner||
        !ally&&b.phase!=='enemy'&&(!solo||t.actions[0]?.state!=='ready')||
        t.startShot!==undefined&&(!t.actions.length||solo||!integer(t.startShot,0,b.shot)))return false;
    const modes=projectileModes();
    for(const a of t.actions){
        if(!record(a)||!group?.members.includes(a.owner)||actions.has(a.owner)||
            !['ready','flight','done'].includes(a.state))return false;
        if(a.clock!==undefined&&!validClock(a.clock,['age','execution','idle','committed']))return false;
        const u=units.get(a.owner)!;
        if(!ally&&(a.state==='done'&&!u.acted||a.state!=='done'&&u.acted&&!unavailable(u)&&!(u.stun||0))||
            a.state==='flight'&&a.shot===undefined||a.state==='ready'&&a.shot!==undefined||
            solo&&(a.state==='flight'||a.cast!==undefined||a.volley!==undefined))return false;
        actions.set(a.owner,a);
        if(a.shot!==undefined){
            if(!integer(a.shot,(t.startShot??0)+1,b.shot)||shots.has(a.shot))return false;
            shots.set(a.shot,a);
        }
        if(a.cast!==undefined&&(!record(a.cast)||a.state!=='flight'||a.cast.owner!==a.owner||a.cast.shot!==a.shot||
            !Object.hasOwn(SKILLS,a.cast.skill)||!finiteRange(a.cast.cost,0,1e6)||!finiteRange(a.cast.enemyDamage,0,1e9)||
            a.cast.refunded!==undefined&&typeof a.cast.refunded!=='boolean'))return false;
        if(a.volley!==undefined&&(!validVolley(a.volley,owners,modes)||a.state!=='flight'||a.volley.remaining===0||
            a.volley.template.owner!==a.owner||a.volley.template.shot!==a.shot))return false;
        const nav=a.navigation;
        if(nav!==undefined&&(!record(nav)||!['approach','route','move','aim'].includes(nav.phase)||
            !integer(nav.probes,0,5)||!integer(nav.repositions,0,1)||!integer(nav.restarts,0,2)||
            !integer(nav.segments,0,6)||typeof nav.checkedSpecial!=='boolean'||
            nav.range!==undefined&&!finiteRange(nav.range,0,1e4)||nav.phase==='route'&&nav.range===undefined||
            [nav.partial,nav.reposition].some(v=>v!==undefined&&typeof v!=='boolean')||
            nav.reroutes!==undefined&&!integer(nav.reroutes,0,2)||
            nav.alternate!==undefined&&!units.has(nav.alternate)||
            nav.blocked!==undefined&&(!Array.isArray(nav.blocked)||nav.blocked.length>3||!nav.blocked.every(validPoint))||
            nav.probe!==undefined&&(!record(nav.probe)||nav.phase!=='aim'||nav.probes===0||
                !units.has(nav.probe.target)||!Object.hasOwn(SKILLS,nav.probe.skill)||!integer(nav.probe.index,0,16))))return false;
        if(a.shotDamage!==undefined&&!finiteLedger(a.shotDamage,v=>finiteRange(v,0,1e9))||
            a.impulseHits!==undefined&&(!record(a.impulseHits)||Object.values(a.impulseHits).some(v=>v!==true)))return false;
        const aim=u.aiAim;
        if(a.state==='ready'&&aim!==undefined&&(!record(aim)||!Object.hasOwn(SKILLS,aim.skill)||
            !units.has(aim.target??(aim as typeof aim&{targetId?:string}).targetId!)||
            !finiteRange(aim.angle,-360,360)||!finiteRange(aim.power,0,1)||!finiteRange(aim.age,0,120)))return false;
    }
    if(t.actions.length&&group!.members.some(id=>{
        const u=units.get(id)!;
        return !actions.has(id)&&(ally||!u.acted&&!u.stun&&!unavailable(u));
    }))return false;
    const done=[...actions.values()].filter(a=>a.state==='done');
    if(t.delivered!==undefined&&(!Array.isArray(t.delivered)||t.delivered.length&&!t.actions.every(a=>a.state==='done')))return false;
    const completion=[...(t.delivered??[]),...t.completed];
    if(new Set(completion).size!==completion.length||completion.some(id=>actions.get(id)?.state!=='done')||
        t.delivered!==undefined&&completion.length!==done.length)return false;

    if(!solo&&t.actions.length){
        const ids=new Set<number>();
        for(const p of b.projectiles){
            if(!record(p)||!integer(p.id,1,Number.MAX_SAFE_INTEGER)||ids.has(p.id))return false;
            ids.add(p.id);
            const a=shots.get(p.shot);
            if(a&&(a.state!=='flight'||p.owner!==a.owner&&!reflectedFrom(p,a)||
                !validProjectileRecord(p,owners,modes)||p.xyz!==undefined&&!validPoint(p.xyz)))return false;
            if(!a&&actions.has(p.owner)&&t.startShot!==undefined&&p.shot>t.startShot&&!p.autonomous)return false;
        }
    }
    return true;
}
