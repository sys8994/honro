// Generated from shared/engine/src/movementBudget.mjs by topview/build.mjs.
/** Ordinary turn movement. Speed, jump costs and authored skill travel keep their units. */
export const MOVEMENT_BUDGET_SCALE=1.30;
export function movementBudget(base){return base*MOVEMENT_BUDGET_SCALE;}
/** PACE 1 (2026-12-18): the four playable heroes walk 15% farther per turn (user 2026-12-18: 35% → 15%, 수색 carries the long moves) on
 * the large Full 3D fields. Applied once to the hero's stat budget (equipment
 * and growth included), never to monsters, allies or summons. */
export const HERO_MOVEMENT_SCALE=1.15;
export function setMovementBudget(u,base,left=base){
  const kind=u.honroVariant||u.honroType;
  const definition=globalThis.HonroWorld?.archetypes?.[kind||''];
  const airborne=definition?.flying&&!u.honroObjectiveTarget&&!u.groundedSentry&&!u.boss&&!u.honroMidboss&&
    !u.honroFinalBoss&&!u.honroAct2Boss;
  const mobile=!u.fixed||u.summonFloating||airborne;
  const factor=mobile?MOVEMENT_BUDGET_SCALE:1;
  u.maxMove=base*factor;u.moveLeft=Math.max(0,Math.min(base,left))*factor;
  u.movementBudgetRevision=1;
}
/** Preserve the spent fraction once when loading an earlier battle or a raw authored actor. */
export function migrateMovementBudget(u){
  if(u.movementBudgetRevision===1)return;
  const old=u.maxMove;
  setMovementBudget(u,old,u.moveLeft);
  const factor=old>0?u.maxMove/old:1;
  if(u.enemySoftBind)u.enemySoftBind.withheld*=factor;
  if(u.honroMonsterCondition?.withheld)u.honroMonsterCondition.withheld*=factor;
}
