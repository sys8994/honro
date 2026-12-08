import type {Battle, Skill, Unit} from './types';

const focus = {
    id:'focus',
    label:'집중 태세',
    sensitivity:.8,
    persistsWhenMoving:false,
    criticalBonus:.15
} as const;

export interface StanceCast {
    readonly id: typeof focus.id;
    readonly actor: string;
    readonly skill: string;
    readonly shot: number;
    readonly criticalBonus: number;
}

function available(u?:Unit & {honroAlly?:boolean;honroCivilian?:boolean}) {
    return u?.side===0&&!u.dead&&!u.acted&&!u.summoned&&!u.enthrall&&!u.honroAlly&&!u.honroCivilian&&u.cls==='archer' ? focus : undefined;
}

/** Input intent belongs to the current actor. Committed casts and move debt belong to battle data. */
export class CombatStance {
    private actor?:Unit;

    available(u?:Unit){return available(u);}
    current(u?:Unit){return u&&this.actor===u?available(u):undefined;}
    toggle(u:Unit){
        if(!available(u))return false;
        this.actor=this.actor===u?undefined:u;
        return true;
    }
    clear(u?:Unit){if(!u||this.actor===u)this.actor=undefined;}
    leaveAim(u:Unit){if(!this.current(u)?.persistsWhenMoving)this.clear(u);}
    snapshot(b:Battle,u:Unit,s:Skill):StanceCast|null {
        const stance=this.current(u);
        if(!stance||s.cls!==u.cls||s.enemyOnly||s.passive||s.mode==='prepare')return null;
        return Object.freeze({id:stance.id,actor:u.id,skill:s.id,shot:b.shot+1,criticalBonus:stance.criticalBonus});
    }
    commit(b:Battle,u:Unit,s:Skill,locked?:StanceCast|null){
        const candidate=this.snapshot(b,u,s);
        const cast=locked===undefined?candidate:locked&&candidate&&
            locked.id===candidate.id&&locked.actor===u.id&&locked.skill===s.id&&locked.shot===candidate.shot?candidate:null;
        if(cast?.id==='focus') (u.stanceMoveDebt??={}).pending=true;
        this.clear(u);
        return cast??undefined;
    }
}

const focusMovement=.75;
export function movementCapacity(u:Unit){return u.maxMove*(u.stanceMoveDebt?.active?focusMovement:1);}

export function grantStanceMovement(u:Unit,eligible:boolean){
    const debt=u.stanceMoveDebt;
    if(debt?.pending&&eligible){
        delete debt.pending;
        debt.active=true;
    }
    return movementCapacity(u);
}

export function completeStanceMovement(u:Unit){
    const debt=u.stanceMoveDebt;
    if(!debt)return;
    delete debt.active;
    if(!debt.pending)delete u.stanceMoveDebt;
}
