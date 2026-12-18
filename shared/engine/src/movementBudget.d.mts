import type {Unit} from './types';

export const MOVEMENT_BUDGET_SCALE:number;
export const HERO_MOVEMENT_SCALE:number;
export function movementBudget(base:number):number;
export function setMovementBudget(unit:Unit,base:number,left?:number):void;
export function migrateMovementBudget(unit:Unit):void;
