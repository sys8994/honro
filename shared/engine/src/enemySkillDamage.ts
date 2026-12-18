import type {Skill} from './types';

/**
 * MONSTER-CORE M3-A4: authored damage of the NPC/monster copies of hero skills (L-prefixed, plus the
 * enemy-only S99). These copies used to pass through balanceModel.skillBalanceFactor on every hit;
 * the effective value at the time of removal is now the authored value, and future tuning happens
 * here. Hero skills are untouched.
 */
export const ENEMY_SKILL_DAMAGE:Readonly<Record<string,number>>=Object.freeze({
  LA01:67,LA02:71.5,LA03:62,LA04:46.8,LA05:48.1,LA06:46.7,LA07:50.5,LA08:58.7,LA09:58.7,LA10:72.1,LA11:48.8,
  LA12:115,LA13:88.8,LA14:92,LA15:62.3,LA99:82.9,LM01:63.8,LM02:68.2,LM03:32.7,LM04:41.4,LM05:111.7,LM06:46,
  LM07:36.4,LM08:20,LM09:19.9,LM10:64.9,LM11:63.2,LM12:70.9,LM13:81.7,LM14:98.7,LM15:92.2,LM99:75.4,LO01:34.6,LO08:17.2,
  LO09:53.6,LO10:48.7,LO13:22.4,LO14:24.7,LO15:14.4,LO99:55.4,LS01:46.7,LS02:112.6,LS03:40.9,LS04:58.7,
  LS05:20.2,LS06:19.1,LS07:44.5,LS08:37.9,LS09:50.8,LS10:59.9,LS11:60.8,LS12:78.4,LS13:39.8,LS14:60.7,LS15:62.5,
  LS99:106.8,S99:56.3
});

/** Every enemy copy must be listed: an unlisted copy would silently keep the legacy hero value. */
export function installEnemySkillDamage(skills:Record<string,Skill>){
 for(const s of Object.values(skills))if(s.enemyOnly&&s.legacyId){
  const damage=ENEMY_SKILL_DAMAGE[s.id];
  if(damage===undefined)throw Error('MONSTER-CORE: enemy skill copy '+s.id+' has no authored damage');
  Object.assign(s,{damage,authoredDamage:true});
 }
}
