import type { Battle, Unit, WorldPoint } from './types';

export interface ActionClock {
    age: number;
    execution: number;
    idle: number;
    committed: number;
    /** Seconds this actor spent computing (holding the shared planning
     * budget) without moving. Thinking is not progress the player can see. */
    thinking?: number;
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
/** Visible-stall limit for an actor that only plans (route/aim search) and
 * never moves. Waiting for another actor's share of the budget is excluded. */
// PACE 2 close-out: 6 s. A first guide flood toward a distant objective
// (1-4 gate, ~34 m) costs 0.44-0.65 s CPU, i.e. 3.7-5.4 s under the 4 ms/frame
// budget at 30 fps; at 4 s the watchdog cut that legitimate search and the
// actor lost its whole turn. The flood is cached afterwards (~8 ms).
export const AUTOMATED_THINKING = 6;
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

    // PACE 1: complete-linkage clustering keeps one cluster-to-cluster
    // matrix of the farthest member pair and the summed pair bonus. A merge
    // updates one row (max and sum are exact), so each pass costs O(k²)
    // instead of revisiting every member pair. Merge order is unchanged.
    const span: number[][] = groups.map(left => groups.map(right => distances[left.indices[0]][right.indices[0]]));
    const ties: number[][] = groups.map(left => groups.map(right => {
        const x=candidates[left.indices[0]], y=candidates[right.indices[0]];
        return (x.target && x.target===y.target ? 2 : 0) + (x.unit.group && x.unit.group===y.unit.group ? 1 : 0);
    }));
    while (groups.length > 1) {
        let best: { a: number; b: number; cost: number; diameter: number } | undefined;
        for (let a=0; a<groups.length; a++) for (let b=a+1; b<groups.length; b++) {
            const left=groups[a], right=groups[b];
            const diameter=Math.max(left.diameter,right.diameter,span[a][b]);
            if (groups.length<=3 && diameter>25) continue;
            const cost=diameter-.5*Math.max(left.diameter,right.diameter)-ties[a][b]/(left.indices.length*right.indices.length);
            if (!best || cost<best.cost) best={a,b,cost,diameter};
        }
        if (!best) break;
        const {a,b,diameter}=best;
        groups[a].indices.push(...groups[b].indices);
        groups[a].indices.sort((i,j)=>i-j);
        groups[a].diameter=diameter;
        for (let c=0; c<groups.length; c++) {
            span[a][c]=span[c][a]=Math.max(span[a][c],span[b][c]);
            ties[a][c]=ties[c][a]=ties[a][c]+ties[b][c];
        }
        groups.splice(b,1);span.splice(b,1);ties.splice(b,1);
        for (const row of span) row.splice(b,1);
        for (const row of ties) row.splice(b,1);
    }

    return [...groups,...solos].sort((a,b)=>a.indices[0]-b.indices[0])
        .map(({indices,solo})=>({members:indices.map(i=>candidates[i].unit.id),solo}));
}
