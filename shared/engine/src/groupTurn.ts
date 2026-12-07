import type { Battle, Unit, WorldPoint } from './types';

export interface EnemyAction {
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
    };
}

export interface EnemyGroup {
    members: string[];
    solo: boolean;
}

export interface EnemyTurn {
    version: 1;
    groups: EnemyGroup[];
    cursor: number;
    actions: EnemyAction[];
    next: number;
    completed: string[];
    review: number;
    lastActor?: string;
    priority?: string;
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

export function enemyGroups(candidates: Candidate[]): EnemyGroup[] {
    const solos: { indices: number[]; diameter: number; solo: boolean }[] = [];
    const groups: typeof solos = [];
    candidates.forEach(({unit}, i) => (soloEnemy(unit) ? solos : groups).push({
        indices: [i], diameter: 0, solo: soloEnemy(unit),
    }));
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

/** Shared by core save import and the campaign profile loader. */
export function validEnemyTurn(b: Battle) {
    const t=b.enemyTurn;
    if (t===undefined) return true;
    if (!t || t.version!==1 || b.side!==1 || !['enemy','flight','review'].includes(b.phase) ||
        !Array.isArray(t.groups) || t.groups.length>80 || !Array.isArray(b.queue) ||
        !Number.isInteger(t.cursor) || t.cursor<0 || t.cursor>t.groups.length ||
        !Number.isInteger(t.next) || t.next<0 || !Number.isFinite(t.review) || t.review<0 || t.review>1 ||
        !Array.isArray(t.actions) || !Array.isArray(t.completed)) return false;
    const units=new Set(b.units.map(u=>u.id)), members=new Set<string>();
    let grouped=0;
    for (const g of t.groups) {
        if (!g || typeof g.solo!=='boolean' || !Array.isArray(g.members) || !g.members.length ||
            g.solo && g.members.length!==1 || !g.solo && ++grouped>3) return false;
        for (const id of g.members) {
            if (!units.has(id) || members.has(id)) return false;
            members.add(id);
        }
    }
    if(t.lastActor!==undefined&&!units.has(t.lastActor)||t.priority!==undefined&&!members.has(t.priority))return false;
    const group=t.groups[t.cursor], actionIds=new Set<string>(), shots=new Set<number>();
    if (t.actions.length>(group?.members.length??0) || t.next>t.actions.length ||
        group && !group.solo && b.phase!=='enemy') return false;
    for (const a of t.actions) {
        if (!a || !group?.members.includes(a.owner) || actionIds.has(a.owner) ||
            !['ready','flight','done'].includes(a.state) || a.state==='flight' && a.shot===undefined ||
            a.shot!==undefined && (!Number.isSafeInteger(a.shot) || a.shot<1 || a.shot>b.shot || shots.has(a.shot))) return false;
        actionIds.add(a.owner);
        if (a.shot!==undefined) shots.add(a.shot);
        if (a.cast && (a.cast.owner!==a.owner || a.cast.shot!==a.shot ||
            typeof a.cast.skill!=='string' || !Number.isFinite(a.cast.cost) || !Number.isFinite(a.cast.enemyDamage))) return false;
        if (a.volley && (a.state!=='flight' || a.volley.template?.owner!==a.owner ||
            a.volley.template.shot!==a.shot || !Number.isInteger(a.volley.remaining) ||
            a.volley.remaining<1 || a.volley.remaining>5 ||
            ![a.volley.elapsed,a.volley.interval,a.volley.index,a.volley.angle,a.volley.power].every(Number.isFinite) ||
            a.volley.interval<=0)) return false;
        const nav=a.navigation;
        if (nav && (!['approach','route','move','aim'].includes(nav.phase) ||
            ![nav.probes,nav.repositions,nav.restarts,nav.segments].every(n=>Number.isInteger(n)&&n>=0&&n<=8) ||
            nav.range!==undefined&&(!Number.isFinite(nav.range)||nav.range<0) ||
            nav.phase==='route'&&nav.range===undefined ||
            typeof nav.checkedSpecial!=='boolean')) return false;
        for (const ledger of [a.shotDamage,a.impulseHits]) {
            if (ledger!==undefined && (!ledger || typeof ledger!=='object' || Array.isArray(ledger) ||
                Object.values(ledger).some(v=>v!==true&&!Number.isFinite(v)))) return false;
        }
    }
    return new Set(t.completed).size===t.completed.length && t.completed.every(id=>members.has(id));
}
