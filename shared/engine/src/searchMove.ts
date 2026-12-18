/** PACE 1 (2026-12-18) · 수색: a hero gives up this turn's combat action for
 * a larger move. The budget is 1.6x the hero's current ordinary capacity
 * (stance debt included); what was already spent this turn stays spent.
 * The engine owns the rule. UI only shows the reason the engine returns.
 *
 * PACE 2: 수색 never loosens a movement restriction. While any effect limits
 * this turn's movement (속박 `bound`, 적 매듭 `enemySoftBind`, 몬스터 부착 등
 * `honroMonsterCondition.factor`) the hero cannot start a search, so every
 * cap, its withheld remainder and the later refund keep their ordinary meaning.
 * A restriction that lands after a search began caps the searched budget the
 * same way it caps an ordinary one (caps use maxMove x factor, refunds clip to
 * movementCapacity which already includes the search scale). */
import type {Unit} from './types';
import {movementCapacity,SEARCH_MOVE_SCALE} from './combatStance';
export {SEARCH_MOVE_SCALE};
export interface SearchHost{b:{phase:string;side:number;round:number};canAct():boolean;noncombatWalk():boolean;}
export function searchCapacity(u:Unit){return u.search?movementCapacity(u):movementCapacity(u)*SEARCH_MOVE_SCALE;}
/** True while a status effect limits this turn's movement. */
export function movementRestricted(u:Unit){return (u.bound||0)>0||!!u.enemySoftBind||!!u.honroMonsterCondition?.factor;}
/** '' when the active hero may switch to search now, otherwise the reason. */
export function searchBlock(e:SearchHost,u?:Unit):string{
 if(!u||u.side!==0||u.summoned||u.enthrall||u.dead)return '동행만 수색할 수 있습니다.';
 if(u.search)return '이미 수색 중입니다.';
 if(e.noncombatWalk())return '전투 중에만 선택할 수 있습니다.';
 if(!e.canAct())return '내 차례에 선택할 수 있습니다.';
 if(u.retreat)return '이탈보 중에는 수색할 수 없습니다.';
 if(u.meleeFollow)return '공격을 이어가는 중에는 수색할 수 없습니다.';
 if(movementRestricted(u))return '이동이 묶인 동안에는 수색할 수 없습니다.';
 return '';
}
/** Grants the extra 0.6x of ordinary capacity once; spent movement is not refunded. */
export function beginSearch(e:SearchHost,u:Unit){
 const reason=searchBlock(e,u);
 if(reason)return reason;
 const ordinary=movementCapacity(u);
 u.search=true;
 u.moveLeft=Math.max(0,u.moveLeft)+ordinary*(SEARCH_MOVE_SCALE-1);
 return '';
}
export const SEARCH_LOCKED='수색 중에는 이동·도약·상호작용만 할 수 있습니다.';
