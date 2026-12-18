/** Shared combat tuning constants. Monster/NPC stats live only in monsterKinds.ts. */
import type { Battle } from "./types";
export const ACTION_REVIEW_SECONDS = .65;
export const WORLD_ACTION_REVIEW_SECONDS = 1.4;
export const CHARGE_ACCELERATION = 480;
export const MAX_CHARGE_SECONDS = 5;
export const VOLLEY_INTERVAL = .5;
export {MOVEMENT_BUDGET_SCALE,HERO_MOVEMENT_SCALE,movementBudget,setMovementBudget,migrateMovementBudget} from './movementBudget.mjs';
export const MANA_COST_MULTIPLIER = 1.95;
/** Damheo's offensive cast budget; applied once before descendants inherit damage. */
export const PLAYER_MAGE_DAMAGE_MULTIPLIER = 1.20;
/** Additional player-only tuning; legacy side-zero NPC budgets stay at 1.20. */
export const PLAYER_MAGE_OFFENSE_BOOST = 1.18;
/** 2026-12-16 user balance: Seolo's player arrows hit 20% harder (not NPC archer copies). */
export const PLAYER_ARCHER_DAMAGE_MULTIPLIER = 1.20;
/** MONSTER-CORE: difficulty never scales stats. It only changes enemy aim error. */
export const DIFFICULTIES = {
 explorer: {name:'탐험', aim:4.4},
 story: {name:'원정', aim:3.4},
 normal: {name:'전술', aim:2.25},
 veteran: {name:'숙련', aim:1.25},
 nightmare: {name:'결전', aim:.62}
} as const;
export function setDifficulty(b:Battle,difficulty:Battle['difficulty']){b.difficulty=difficulty;}
