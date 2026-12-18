import {equipmentActor,equipmentParam} from './equipment';
import {playerAttackForSkill} from './existence';
import type {Battle, ExistenceVector, Skill, Unit} from './types';

const definitions = {
    archer:{id:'focus',label:'집중 태세',sensitivity:.8,persistsWhenMoving:false,color:'#f0caaf',sound:'focusReady'},
    mage:{id:'weight',label:'중기 태세',sensitivity:1,persistsWhenMoving:false,color:'#d2c5a2',sound:'weightReady'},
    knight:{id:'blood',label:'연혈 태세',sensitivity:1,persistsWhenMoving:false,color:'#e2a598',sound:'bloodReady'},
    occultist:{id:'sight',label:'개안 태세',sensitivity:1,persistsWhenMoving:true,color:'#dbc3cd',sound:'sightReady'}
} as const;

export type StanceId = typeof definitions[keyof typeof definitions]['id'];
export interface StanceCast {
    readonly id: StanceId;
    readonly actor: string;
    readonly skill: string;
    readonly shot: number;
    readonly criticalBonus?: number;
}

export interface CastSpec {
    readonly stance?: StanceCast;
    readonly ki: number;
    readonly life?: Readonly<{blood:number; sacrifice:number; hp:number; substituteKi:number}>;
    readonly effect: number;
    readonly area: number;
    readonly width: number;
    readonly range: number;
    readonly elevation: number;
    readonly existence?: Readonly<ExistenceVector>;
}

export function usesSightVector(s:Skill){
    return s.damage>0&&!['O09','O11','O12','O13','O14','O15'].includes(s.id);
}

export function shiftToSoul(v:ExistenceVector):ExistenceVector {
    const form=Math.min(v.form,.1),qi=Math.min(v.qi,.1);
    return {form:v.form-form,qi:v.qi-qi,soul:v.soul+form+qi};
}

export function resolveCastSpec(u:Unit,s:Skill,ki:number,stance?:StanceCast,player=equipmentActor(u)):CastSpec {
    const weightedCast=stance?.id==='weight';
    const sacrificeCast=player&&s.cls==='knight'&&s.id==='S02'&&!s.enemyOnly;
    const blood=stance?.id==='blood'?Math.min(Math.floor(u.hp*.05),Math.max(0,Math.floor(u.hp-1))):0;
    const sacrifice=sacrificeCast?Math.floor((u.hp-blood)/3):0;
    const replacement=Math.floor(sacrifice/2);
    const substituteKi=replacement*equipmentParam(u,'hw_life','focusPerHp',0);
    const substitute=substituteKi>0&&u.focus>=ki+substituteKi;
    const life=blood||sacrificeCast?Object.freeze({blood,sacrifice,hp:blood+sacrifice-(substitute?replacement:0),substituteKi:substitute?substituteKi:0}):undefined;
    const rank=Math.max(1,Math.min(8,u.ranks[s.id]||1));
    const effect=weightedCast?.9:life?1+(sacrificeCast?8+.5*(rank-1):5)*(blood+sacrifice)/Math.max(1,u.maxHp):1;
    const base=player&&!s.enemyOnly&&s.cls==='occultist'?playerAttackForSkill(s):undefined;
    const existence=base&&(stance?.id==='sight'&&usesSightVector(s)?shiftToSoul(base):{...base});
    return Object.freeze({ki,effect,area:weightedCast?1.2:1,width:weightedCast?1.5:1,
        range:weightedCast?.9:1,elevation:weightedCast?.9:1,
        ...(stance?{stance}:null),...(life?{life}:null),...(existence?{existence:Object.freeze(existence)}:null)});
}

/** Input intent belongs to the current actor. Confirmed casts belong to battle data. */
export class CombatStance {
    private actor?:Unit;

    available(u?:Unit){return u&&equipmentActor(u)&&!u.dead&&!u.acted&&!u.search?definitions[u.cls]:undefined;}
    current(u?:Unit){return u&&this.actor===u?this.available(u):undefined;}
    toggle(u:Unit){
        if(!this.available(u))return false;
        this.actor=this.actor===u?undefined:u;
        return true;
    }
    clear(u?:Unit){if(!u||this.actor===u)this.actor=undefined;}
    leaveAim(u:Unit){if(!this.current(u)?.persistsWhenMoving)this.clear(u);}
    snapshot(b:Battle,u:Unit,s:Skill):StanceCast|null {
        const stance=this.current(u);
        if(!stance||s.cls!==u.cls||s.enemyOnly||s.passive||s.mode==='prepare')return null;
        return Object.freeze({id:stance.id,actor:u.id,skill:s.id,shot:b.shot+1,
            ...(stance.id==='focus'?{criticalBonus:.15}:null)});
    }
    matches(current:StanceCast|null,locked:StanceCast|null|undefined){
        return locked===undefined||current===locked||!!current&&!!locked&&current.id===locked.id&&
            current.actor===locked.actor&&current.skill===locked.skill&&current.shot===locked.shot;
    }
    accept(u:Unit,cast?:StanceCast){
        if(cast?.id==='focus')(u.stanceMoveDebt??={}).pending=true;
        this.leaveAim(u);
    }
}

/** Ordinary turn capacity. 수색 (PACE) raises the same capacity 1.6x, so
 * refunds and releases that clip to capacity cannot erase a chosen search. */
export const SEARCH_MOVE_SCALE=1.6;
export function movementCapacity(u:Unit){return u.maxMove*(u.stanceMoveDebt?.active ? .75 : 1)*(u.search?SEARCH_MOVE_SCALE:1);}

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
