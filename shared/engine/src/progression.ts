import {SPATIAL_ARROW_SPREAD} from './spatialPolicy';
import {equipmentStats,validateEquipmentIds,equipmentActor} from './equipment';
import {damageSpread} from './damageVariance';
import {GATE_SEARCH_RADIUS,gateActivationRadius} from './gateTravel';
import {preparedShot} from './skillRedesignData';
import {waveArcDimensions,shatterStakeDimensions,MAGE_AREA_SCALE,stakeRadius,STAKE_RANGE_REVISION,COMBAT_UNITS_PER_METER,full3dAreaScale,full3dMeleeAreaScale,baguaRadius,ringThickness,fireGourdRadius,CHAIN_ARROW_REACH,IRON_SPEED_SCALE} from './mageGeometry';
import * as R from './skillRules';
import {SKILL_LAYOUTS} from './skillTree';
export {SKILL_LAYOUTS} from './skillTree';
import {eaterCaptureRadius} from './eaterMechanics';
export {eaterCaptureRadius} from './eaterMechanics';
import {HERO_ARMOR_CAP,passiveTuning,durabilityPower} from './passiveBalance';
import {ORBIT_BLADES} from './warriorData';
import {multishotProfile} from './projectileGrowth';
import type { ClassId, HeroProgress, Roster, Profile, Unit } from './types';
import {SKILLS} from './data';
import { clamp } from './math';
import { MANA_COST_MULTIPLIER,PLAYER_MAGE_DAMAGE_MULTIPLIER,PLAYER_MAGE_OFFENSE_BOOST,PLAYER_ARCHER_DAMAGE_MULTIPLIER,movementBudget,migrateMovementBudget,HERO_MOVEMENT_SCALE } from './balance';
import {EATER_BASE_HP,SPIRIT_HP,SPIRIT_TURNS,SEW_TURNS,MANIFEST_FORM_BONUS,MANIFEST_TURNS,BETRAY_TURNS} from './occultData';
export const CLASS_IDS: ClassId[] = ['mage', 'archer', 'knight', 'occultist'];
export const MAX_LEVEL = 80;
// One authored growth step spans two hero levels. Monster levels and skill ranks keep their units.
export const growthSteps = (level:number) => Math.max(0,level-1)/2;
export const heroLevelFor = (level:number) => 2*level-1;
export const ULTIMATES:Record<ClassId,string>={mage:'M99',archer:'A99',knight:'S99',occultist:'O16'};
export interface Talent {id:string;cls:ClassId;branch:number;row:number;name:string;skill?:string;passive?:'power'|'vitality'|'mana'|'mobility'|'defense'|'regen'|'special';required:number;prereq?:string;maxRank:number;icon:string;desc:string;}
export const BRANCHES:Record<ClassId,{name:string;color:string;tag:string}[]>={
 mage:[{name:'호리병술',color:'#b98a61',tag:'봉인과 해방'},{name:'파문술',color:'#bbc9cb',tag:'파면과 울림'},{name:'진법',color:'#a9b496',tag:'진목과 전장'},{name:'도법',color:'#dfcd9f',tag:'습득 시 자동 적용'}],
 archer:[{name:'절명',color:'#bfc8ae',tag:'수평거리'},{name:'곡사',color:'#bbc9cb',tag:'최고점과 낙차'},{name:'강궁',color:'#b9a28a',tag:'충돌 속력과 충격'},{name:'궁술 기예',color:'#dfcd9f',tag:'습득 시 자동 적용'}],
 knight:[{name:'검술',color:'#cbd2c6',tag:'근거리와 축세'},{name:'돌격',color:'#c1aa8d',tag:'도약과 돌파'},{name:'검기',color:'#a9c5c7',tag:'검압과 포격'},{name:'무예',color:'#dfcd9f',tag:'습득 시 자동 적용'}],
 occultist:[{name:'혼행',color:'#aebfb3',tag:'혼의 자유로운 포격'},{name:'주박',color:'#c1a88e',tag:'부적으로 묶고 부리기'},{name:'초혼',color:'#9fb5aa',tag:'곁에 머무는 혼'},{name:'영매술',color:'#d5c4a4',tag:'습득 시 자동 적용'}]
};
const layouts=SKILL_LAYOUTS;
// Each branch opens at a different pace, while every old rank remains legal in existing saves.
const unlockLevels=[[1,3,5,8,10],[1,2,6,8,12],[1,3,5,7,11],[1,2,4,9,12]];
export const TALENTS:Talent[]=CLASS_IDS.flatMap(cls=>layouts[cls].flatMap((ids,branch)=>ids.map((id,row)=>({id,cls,branch,row,name:SKILLS[id].name,skill:id,passive:branch===3?'special' as const:undefined,required:heroLevelFor(unlockLevels[branch][row]),prereq:branch!==3&&row>0?ids[row-1]:undefined,maxRank:8,icon:SKILLS[id].icon,desc:SKILLS[id].desc}))));
/** Passive ranks depend on training, never on an active-skill slot. */
export function passiveRank(u:Pick<Unit,'side'|'ranks'>,id:string){return u.side===0&&SKILLS[id]?.passive?clamp(Math.floor(u.ranks[id]||0),0,8):0;}
/** Keep the first three ranks' bonuses. Later ranks have gentler, but nonzero, gains. */
export function rankPower(rank:number){const r=clamp(rank,0,8);return Math.min(3,r)+Math.max(0,r-3)*.25;}
export function passivePower(u:Pick<Unit,'side'|'ranks'>,id:string){return rankPower(passiveRank(u,id));}
// Compatibility for existing effect integrations; now explicitly a learned-passive strength.
export const equippedRank = passivePower;
export function skillDamageFactor(rank:number){const n=clamp(rank-1,0,7);return 1+Math.min(2,n)*.16+Math.max(0,n-2)*.08;}
/** 파진연격은 통과·착지 배율이 이미 경지의 성장이므로 공통 피해 성장을 다시 곱하지 않는다. */
export const skillRankDamage=(id:string,rank:number)=>id==='S13'?1:skillDamageFactor(rank);
export function skillRadiusFactor(rank:number){const n=clamp(rank-1,0,7);return 1+Math.min(2,n)*.05+Math.max(0,n-2)*.02;}
export function skillManaFactor(rank:number){const n=clamp(rank-1,0,7);return 1-Math.min(2,n)*.08-Math.max(0,n-2)*.035;}
export function knockbackResistance(rank:number){const r=clamp(rank,0,8);return Math.min(.80,Math.min(3,r)*.22+Math.max(0,r-3)*.028);}
export function volleyCount(rank:number){return 1+Math.min(5,Math.max(0,Math.floor(rank)));}
export function volleyDamage(rank:number,index=1){return passiveTuning(rank).volleyFirst*Math.pow(.66,Math.max(0,index-1));}
export function requiredRankLevel(n:Talent, rank:number){return Math.min(MAX_LEVEL,n.required+2*Math.floor(Math.max(0,rank-1)/2));}
export interface EffectRow {label:string; value:string;}
/** Keep rank plateaus, but omit mechanics that never change with investment. */
export function skillGrowthRows(id:string,rank:number):EffectRow[]{
 const all=Array.from({length:8},(_,i)=>skillEffectRows(id,i+1)),variable=new Set<string>();
 for(const row of all[0])if(new Set(all.map(rows=>rows.find(r=>r.label===row.label)?.value)).size>1)variable.add(row.label);
 return skillEffectRows(id,rank).filter(row=>variable.has(row.label)&&!(id==='M99'&&row.label==='봉쇄 유지'));
}
/** These values are shared by the detail panel and the actual formulas below/in Engine. */
export function skillEffectRows(id:string,rank:number):EffectRow[]{
 const rows=skillBaseEffectRows(id,rank),s=SKILLS[id],spread=s?damageSpread(s):0;
 return spread&&s.damage>0?[...rows,{label:'피해 기준',value:`표시 수치는 평균 · 행동당 ±${Math.round(spread*100)}%`}]:rows;
}
const PRIMARY_DAMAGE:Record<string,string>={S07:'기준 베기 피해',M12:'모서리 피해',M04:'폭발 피해',M13:'기준 피해'};
/** 기예마다 다른 규칙 한 벌. 전투와 같은 원천을 읽는다. */
function ruleRows(id:string,rr:number,dmg:number):EffectRow[]{
 const pct=(v:number)=>`${+(v*100).toFixed(1)}%`,num=(v:number)=>`${+v.toFixed(1)}`,mix=(a:number,b:number)=>R.rankMix(a,b,rr),units=(v:number)=>num(v/COMBAT_UNITS_PER_METER)+' m',row=(label:string,value:string):EffectRow=>({label,value}),stake={rangeRevision:STAKE_RANGE_REVISION,rank:rr},range=(id:string)=>row('설치 거리','기본의 '+pct(R.stakeRangeGrowth(id,rr)));
 switch(id){
  case 'A14':return [row('추가 치명 확률',pct(mix(.18,.39))+'p'),row('추가 치명 배율','+'+(+mix(.20,.55).toFixed(2)))];
  case 'A07':{const v=R.poisonRule(rr);return [row('독 피해','라운드 끝마다 최대 HP의 '+pct(v.fraction)),row('독 유지',`${v.ticks}라운드`),row('우두머리','독 피해 ¼'),row('재명중','남은 기간만 갱신')];}
  case 'A06':return [row('피해에 따른 체력 회수',pct(mix(.05,.12))),row('피해에 따른 기력 회수',pct(mix(.03,.07))),row('한 사격 회복 상한','최대 체력 15% · 기력 18%')];
  case 'A10':{const v=preparedShot(rr);return [row('즉시 기력 회복',pct(v.focus)),row('집중 유지','2턴 · 다음 절명 사격 1회'),row('사격 피해 가산',pct(v.damage)),row('치명 확률 가산',pct(v.critical)),row('방어 무시',pct(v.pierce))];}
  case 'A99':return [row('처형 발동 거리','11 m 이상 · 치명타'),row('처형 잔여 체력',pct(mix(.12,.22))),row('추가 치명 확률',pct(mix(.25,.39))+'p'),row('추가 치명 배율','+'+(+mix(.50,.85).toFixed(2))),row('보스 추가 피해','잃은 체력에 따라 최대 25%')];
  case 'A09':return [row('감기 방향','같은 기예를 다시 선택하면 전환')];
  case 'A11':return [row('고리 반경',num(R.ringRule(rr).radius)+' m')];
  case 'A12':{const calm=R.galeRule(rr),full=R.galeRule(rr,R.WIND_DOSE_FULL);return [row('날개 폭',num(calm.half*2)+' m'),row('풍압 피해',num(dmg*calm.share)),row('옆바람을 받으면',`폭 최대 ${num(full.half*2)} m · 풍압 최대 ${num(dmg*full.share)}`),row('직격한 적','풍압의 절반을 한 번 더')];}
  case 'A13':return [row('추적','시야가 열린 적 하나'),row('시야 상실','마지막 속도로 날아감')];
  case 'A15':return [row('분열','충전에 따른 시점 또는 첫 접촉'),row('분열 화살','7발'),row('같은 적 명중 상한','4발'),row('연속 명중 피해','100 / 70 / 50 / 35%')];
  case 'A05':return [row('충격량','평사의 '+pct(2.6*(1+.06*(rr-1))))];
  case 'A02':return [row('추가 관통',`${[1,1,2,2,3,3,4,5][rr-1]}회`),row('관통 후 피해','이전의 88%'),row('지형 관통','얇은 목재')];
  case 'A03':return [row('추가 도약',`${Math.round(mix(1,5))}회`),row('도약 거리',units(CHAIN_ARROW_REACH)),row('도약 후 피해','이전의 72%')];
  case 'A08':return [row('분출 시간','1.5초'),row('파편',`${8+2*(rr-1)}개`),row('파편 비행',`0.6초 · 초속 ${num(560*IRON_SPEED_SCALE/COMBAT_UNITS_PER_METER)} m`),row('파편 피해',num(dmg*.20)),row('대상별 파편 피해 상한','직격의 65%')];
  case 'M06':{const v=fireGourdRadius(rr);return [row('폭발 반경',units(v)),row('불꽃 파편',`${5+rr}개`),row('파편 피해',num(dmg*.18)),row('대상별 파편 명중','최대 2회')];}
  case 'M02':return [row('자동 폭발','1.76~3.2초 · 충전량에 따라 증가'),row('빙결','다음 이동 기회 한 번 차단'),row('얼음 파편',`${5+rr}개`),row('파편 피해',num(dmg*.16)),row('대상별 파편 명중','최대 2회')];
  case 'M04':{const v=R.dischargeRule(rr);return [row('방전 거리',num(v.reach)+' m'),row('방전 피해',num(dmg*v.damage)),row('비행 중 방전',`대상마다 최대 ${v.limit}회`)];}
  case 'M13':{const v=R.whirlRule(rr);return [row('회오리',`반경 ${v.radius} m · 높이 ${v.height} m · ${v.seconds}초`),row('풍속',`초속 ${num(v.speed)} m`),row('체류 피해',`${v.interval}초마다 ${num(dmg*v.damage)}`)];}
  case 'M05':return [row('낙뢰','착탄 0.35초 뒤 · 위 15 m까지'),row('천장','관통')];
  case 'M03':{const v=waveArcDimensions(rr);return [row('펼침 방향','충돌 지점에서 진행 방향의 양옆'),row('원호 각도',`${v.span}°`),row('원호 두께',units(v.thickness))];}
  case 'M11':return [row('기본 반사','1회'),row('왕로·귀로','각각 대상당 1회'),row('공격 폭',`${num(.30+.20*(rr-1)/7)} m`)];
  case 'M12':return [row('면 피해',num(dmg*.45)),row('중복 명중','대상당 1회')];
  case 'M14':return [row('구면 반경','충전에 따라 2~8 m'),row('파면 두께',units(ringThickness(rr))),row('안쪽 피해',pct(R.resonanceRule.inside)),row('중복 명중','더 강한 쪽 한 번')];
  case 'M15':return [row('중심 추가 피해',num(dmg*62/34)),row('기선 두께',units((20+2*(rr-1))*MAGE_AREA_SCALE)),row('전개','여덟 획 · 약 0.5초'),row('중복 명중','최대 3선')];
  case 'M07':return [range(id),row('감지 거리',units(stakeRadius(shatterStakeDimensions.trigger,stake))),row('폭발 반경',units(stakeRadius(shatterStakeDimensions.effect,stake))),row('쉬는 라운드마다','피해 +35 · 75 · 120%'),row('폭발 반경 증가','+15 · 30 · 50%')];
  case 'M10':return [range(id),row('체력 회복',pct(.06+.01*rr)),row('기력 회복',pct(.07+.01*rr)),row('이동력 회복',pct(.12+.03*rr))];
  case 'M08':return [range(id),row('유인 반경',units(stakeRadius(R.lureRange,stake))),row('피해','처음 다가온 적 · 1회')];
  case 'M09':return [range(id),row('첫 설치','발밑·착탄점에 한 쌍'),row('동시 설치','2개 · 초과 시 오래된 진목 교체'),row('이동','진목 위에서 E · 턴당 1회'),row('도착 기력 회복',rr<2?'없음':rr===2?'8%':'10%'),row('도착 체력 회복',rr<4?'없음':rr===4?'6%':'8%'),row('도착 이동력 회복',rr<6?'없음':rr===6?'16%':'24%'),row('도착 방호',rr===8?'적 행동 종료까지':'없음')];
  case 'M99':return [range(id),row('봉쇄 유지',`${stakeDuration(id,rr)}턴`),row('경계 피해',num(dmg*22/35)+' · 턴당 1회'),row('내부 감속','45%'),row('내부 이동력 감소','35%'),row('머문 라운드마다','받는 피해 +10 · 20 · 30%')];
  case 'S05':return [row('베기','위에서 땅까지 · 대상당 1회')];
  case 'S07':return [row('세 번의 베기',R.COMBO_CUTS.map(c=>pct(c.damage)).join(' / ')),row('칼면',R.COMBO_CUTS.map(c=>c.roll+'°').join(' · ')),row('명중','칼면에 닿은 적마다')];
  case 'S08':{const v=R.guardRule(rr);return [row('유인 반경',v.radius+' m · 적이 휘겸을 먼저 노림'),row('받는 피해 감소',pct(v.reduction)),row('반사','줄이기 전 피해의 '+pct(v.reflect)),row('유지','다음 내 턴까지')];}
  case 'S02':return [row('체력 비용','현재 체력의 '+pct(R.THRUST.life)),row('칼끝',`끝 ${pct(R.THRUST.tip)} 구간에서 방어 ${pct(R.THRUST.pierce)} 무시`),row('명중','가장 앞의 적 하나')];
  case 'S01':return [row('경로 명중','각 적 1회 · 길 양옆으로 밀침'),row('정지','벽 · 낭떠러지 · 물 앞')];
  case 'S06':return [row('경로 명중','각 적 1회 · 관통')];
  case 'S04':{const v=R.flankRule(rr);return [row('베기 거리',num(v.reach)+' m'),row('베기','뛰어오른 가장 높은 곳에서 한쪽')];}
  case 'S15':return [row('첫 적','베고 멈추며 앞으로 밀침'),row('밀치는 힘','달려든 빠르기와 서로의 무게'),row('정지','벽 · 낭떠러지 · 물 앞')];
  case 'S13':{const v=R.crossfallRule(rr);return [row('도약 거리',num(v.distance)+' m'),row('통과 베기',`폭 ${num(v.width)} m · 피해 ${pct(v.pass)}`),row('착지 검기',`반경 ${num(v.radius)} m · 피해 ${pct(v.landing)}`)];}
  case 'S09':return [row('검기 높이',R.groundBladeRule.height+' m'),row('명중','길 위의 모든 적 · 각 1회'),row('뒤에 선 적','앞선 적의 85% · 최소 50%')];
  case 'S11':return [row('검기','두 갈래 · 각각 첫 적이나 벽에서 멈춤'),row('교차 거리',`충전에 따라 ${R.scissorRule.near}~${R.scissorRule.far} m`),row('두 날을 모두 맞은 적','두 피해 합의 +'+pct(R.scissorPair(rr)))];
  case 'S14':{const v=R.bladeScreenRule(rr);return [row('설치 거리','충전에 따라 5~12 m'),row('크기',`폭 ${num(v.width)} m · 높이 ${num(v.height)} m`),row('차단',`적 투사체 ${v.blocks}발`),row('유지',`${v.rounds}라운드`)];}
  case 'S10':return [row('견인','적과 아군 모두 검기 반대 방향')];
  case 'S12':return [row('공전 검기',`${ORBIT_BLADES[rr-1]}개`),row('검기별 대상 명중','최대 2회')];
  case 'O02':return [row('쇠약',`공격 −${pct(R.pallorRule.attack)} · 방어 −${pct(R.pallorRule.armor)}p`),row('쇠약 유지',`${R.pallorRule.rounds}라운드`),row('명중','통과한 적마다 1회')];
  case 'O03':{const v=R.hoistRule(rr);return [row('띄우는 높이',num(v.height)+' m'),row('공중 구속',`${v.rounds}라운드 · 공격은 가능`),row('풀림','만료 또는 다른 피격 때 떨어짐')];}
  case 'O05':return [row('역주행','맞은 적이 직전에 움직인 길'),row('역주행 명중','다른 적마다 1회')];
  case 'O16':return [row('귀결 혼령',`${10+Math.floor(rr/2)}기`)];
  case 'O08':return [row('현형 유지',`${MANIFEST_TURNS[rr-1]}턴`),row('형 피해 반응',`+${pct(MANIFEST_FORM_BONUS[rr-1])}p`)];
  case 'O06':{const v=R.lightnessRule(rr);return [row('무게',pct(v.mass)),row('유지',`${v.rounds}라운드`),row('충격 추가 피해','100 N·s마다 '+num(v.damage))];}
  case 'O07':return [row('증오 유지',`${BETRAY_TURNS[rr-1]}턴`)];
  case 'O10':{const v=R.earthbindRule(rr);return [row('이동 봉쇄',`${v.rounds}라운드 · 매 라운드 피해`),row('지박령',`반경 ${num(v.radius)} m · ${v.fieldRounds}라운드`),row('지박령 영역',`피해 절반 · 공격 −${pct(v.attack)} · 방어 −${pct(v.armor)}p`)];}
  case 'O09':{const v=R.enthrallRule(rr);return [row('조종',`${v.actions}회 행동`),row('풀려난 뒤',`공격과 최대 HP ${pct(v.weakened)}`),row('우두머리',`${v.bossActions}회 행동 · 이후 공격 −${pct(v.bossAttack)} ${v.bossRounds}라운드`)];}
  case 'O12':return [row('등불귀 유지',`${SPIRIT_TURNS[rr-1]}턴`),row('기초 HP',`${SPIRIT_HP.lantern}`),row('대상 수',rr<4?'1명':'최대 2명')];
  case 'O11':{const g=R.gleanRule(rr);return [row('갈무리령 유지',`${SPIRIT_TURNS[rr-1]}턴`),row('기초 HP',`${SPIRIT_HP.gleaner}`),row('거두러 가는 거리',num(g.move)+' m'),row('나누는 거리',num(g.reach)+' m'),row('누구나','HP '+pct(g.hp)+' · 기력 '+pct(g.mp)),row('붉은 빛','HP '+pct(g.red)+' 추가'),row('푸른 빛','기력 '+pct(g.blue)+' 추가'),row('금빛','다음 공격 +'+pct(g.gold))];}
  case 'O15':{const v=R.echoRule(rr);return [row('반향령',`${v.count}기 · 기초 HP ${SPIRIT_HP.echo}`),row('유지',`${SPIRIT_TURNS[rr-1]}턴`),row('반향 피해','한 기마다 '+pct(v.power))];}
  case 'O13':return [row('매혼령 유지',`${SEW_TURNS[rr-1]}턴`),row('붉은 실','내 턴이 끝날 때 실 위의 적마다 1회 · 벽 통과')];
  case 'O14':return [row('포획 유지',`${[2,2,2,3,3,3,4,4][rr-1]}턴`),row('포획 반경',units(eaterCaptureRadius(rr))),row('기초 HP',`${Math.round(EATER_BASE_HP*(1+.07*(rr-1)))} × 경지 보정`),row('피해 전달','포획 적 각각 · 남은 먹귀 HP까지')];
 }
 return [];
}
function skillBaseEffectRows(id:string,rank:number):EffectRow[]{
 const s=SKILLS[id];if(!s)return [];const r=clamp(rank,0,8),p=rankPower(r),pct=(v:number)=>`${+(v*100).toFixed(1)}%`,num=(v:number)=>`${+v.toFixed(1)}`;
 const row=(label:string,value:string):EffectRow=>({label,value});
 if(!s.passive){
  const rr=s.basic?1:Math.max(1,r),newStake={rangeRevision:STAKE_RANGE_REVISION,rank:rr},dmg=Math.round(s.damage*skillRankDamage(s.id,rr)*(s.cls==='mage'&&s.redesigned&&!s.enemyOnly?PLAYER_MAGE_DAMAGE_MULTIPLIER*PLAYER_MAGE_OFFENSE_BOOST:1*(s.cls==='archer'&&s.redesigned&&!s.enemyOnly?PLAYER_ARCHER_DAMAGE_MULTIPLIER:1))*10)/10,mp=Math.round(s.cost*skillManaFactor(rr)*MANA_COST_MULTIPLIER),rad=s.redesigned?({M03:waveArcDimensions(rr).radius,M15:baguaRadius(rr),M07:stakeRadius(shatterStakeDimensions.effect,newStake),M10:stakeRadius(45,newStake),M08:stakeRadius(260,newStake),M09:gateActivationRadius(newStake),M99:stakeRadius(220,newStake)} as Record<string,number>)[id]??Math.round(s.radius*skillRadiusFactor(rr)*full3dAreaScale(id)*full3dMeleeAreaScale(id)*(s.cls==='mage'&&s.branch==='gourd'?MAGE_AREA_SCALE:1)):Math.round(s.radius*skillRadiusFactor(rr)*full3dAreaScale(id));
  if(s.martial){
   const melee=s.branch==='sword'&&s.damage>0,charge=['melee','meleeWide','meleeDown','meleeCombo','lifeThrust'].includes(s.mode);
   return [...(dmg>0?[row(PRIMARY_DAMAGE[id]??'기본 피해',num(dmg))]:[]),row('기력',num(mp)),
    ...(charge?[row('속발 / 최대 축세 피해','88% / 149%'),row('속발 비용','75%'),row('속발 수세','최대 12% 피해 감소 · 다음 내 턴까지'),row('축세 빈틈','최대 5% 받는 피해 증가 · 다음 내 턴까지')]:[]),
    ...(melee?[row('근접 사거리',num(s.radius*full3dMeleeAreaScale(id)/COMBAT_UNITS_PER_METER)+' m')]:[]),
    ...(['melee','meleeWide'].includes(s.mode)?[row('기본 전체 각도',`${(s.mode==='meleeWide'?48:25)+(rr-1)*1.5}°`),row('사거리 속발→최대 축세','90% → 125%'),row('각도 속발→최대 축세','135% → 65%')]:[]),
    ...ruleRows(id,rr,dmg),...(s.cooldown?[row('재사용 대기',`${s.cooldown}턴`)]:[])];
  }
  const branchRows:EffectRow[]=s.cls==='archer'&&s.branch&&s.id!=='A10'?[row('계통 위력',s.branch==='distance'?`수평거리 16 m에서 최대 +${s.id==='A99'?60:40}%`:s.branch==='drop'?`낙차 8 m에서 최대 +${s.id==='A15'?55:s.id==='A13'?35:45}%`:`충돌 속력에 따라 최대 +${s.id==='A08'?35:45}%`)]:[];
  const multi=multishotProfile(s,rr);return [...(s.damage===0?[]:[row(s.mode==='triple'?'화살당 피해':PRIMARY_DAMAGE[id]??'기본 피해',`${Math.round(dmg*(s.mode==='triple'?(multi?.damageScale||1):1)*10)/10}`)]),...(multi?[row(s.mode==='triple'?'화살 수':multi.waves>1?'파생탄 최대 수':'파생 투사체 수',`${multi.count}`)]:[]),...(s.mode==='triple'&&multi?[row('산개 범위',`좌우 ±${SPATIAL_ARROW_SPREAD.scatter.yaw}° · 상하 ±${SPATIAL_ARROW_SPREAD.scatter.pitch}°`)]:[]),...(rad>=.5*COMBAT_UNITS_PER_METER&&!['O02','O14','M06','M04','M10','M09','M13','M14','M12','M11'].includes(id)?[row('효과 반경',num(rad/COMBAT_UNITS_PER_METER)+' m')]:[]),row('기력',`${mp}`),...ruleRows(id,rr,dmg),...branchRows,...(s.branch==='stake'?[row('진목 지속',`${stakeDuration(id,rr)}턴`),row('반복 발동',id==='M10'?'아군마다 턴당 1회':id==='M09'?'동행마다 턴당 1회':id==='M99'?'지속 봉쇄 · 경계 피해 턴당 1회':'턴당 1회')]:[]),...(s.cooldown?[row('재사용 대기',`${s.cooldown}턴`)]:[])];
 }
 const t=passiveTuning(r),d=durabilityPower(r);
 const rows:Record<string,EffectRow[]>={
 MP01:[row('나눠 주는 기력',pct(R.returnedMana(r))+' · 실제 쓴 기력 기준'),row('조건','직전 자기 턴과 다른 계열의 도술'),row('제외','기본기 · 무료 시전')],
 MP02:[row('최대 기력','+'+num(R.manaPool(r)))],
 MP03:[row('추가 비용',r?'+5% · 파문술':'없음'),row('파문 피해','보유 기력 100마다 +'+pct(R.waveReserve(r).damage)),row('파문 폭·두께','보유 기력 100마다 +'+pct(R.waveReserve(r).width)),row('기력 부족','강화 없이 기본 비용만 사용')],
 MP04:[row('호리병 충격','+'+pct(R.gourdMastery(r).impulse-1)),row('화호','파편 피해 +'+pct(R.gourdMastery(r).effect-1)),row('빙호','빙결 반경 +'+pct(R.gourdMastery(r).effect-1)),row('뇌호','방전 거리 +'+pct(R.gourdMastery(r).effect-1)),row('선풍호','체류 피해 +'+pct(R.gourdMastery(r).effect-1)),row('천뢰호','낙뢰 반경 +'+pct(R.gourdMastery(r).effect-1))],
 MP05:[row('다른 진 하나마다','+'+pct(R.linkedStakes(r))),row('강화 대상','파진 피해 · 회생량 · 유인 힘 · 축지 반경 · 오방 경계 피해'),row('축지','한 쌍을 하나로 계산')],
 AP01:[row('추가 발사',`${Math.min(5,r)}발`),row('첫 후속타',pct(volleyDamage(r))),row('후속 감쇠','66%')],AP02:[row('추가 치명 확률',pct(t.criticalChance)+'p'),row('추가 치명 배율','+'+t.criticalMultiplier.toFixed(2))],AP03:[row('후퇴 이동력',pct(t.retreat))],AP04:[row('계통 위력 가산','+'+pct(t.trajectory)+'p')],AP05:[row('상처 하나의 추가 피해',num(R.woundDamage(r))+' · 공격력 비례'),row('적용','대상마다 행동당 한 번'),row('상처','직접 명중마다 하나 · 전투 동안 유지'),row('제외','파편 · 독 · 추가 시위')],
 SP01:[row('최대 축세 추가 위력',pct(t.swordCharge)),row('최대 축세 추가 사거리',pct(t.swordReach)),row('돌격 위력',pct(t.rushDamage)),row('검기 속도·크기',pct(t.bladeGeometry))],SP02:[row('최대 HP',pct(.05*d)),row('피해 감소',pct(.03*d)),row('전체 방어 상한',pct(HERO_ARMOR_CAP)),row('밀치기 저항',pct(knockbackResistance(r)))],SP03:[row('이동 거리',pct(.10*p)),row('점프 높이 계수',pct(.025*Math.max(0,r-1))),row('돌격 속도',pct(.015*r)),row('점프 소비',num(26.25*Math.max(25,75-5*r)/75))],SP04:[row('남은 이동력 1 m마다','피해 +'+pct(R.momentumPerMetre(r))),row('산정','시전 순간 한 번 · 이동력은 줄지 않음')],SP05:[row('불굴 잔여 HP',pct(t.lastStandHp)),row('발동 횟수','전투당 1회'),row('회복 자세',pct(t.lastStandGuard)+' 피해 감소 · 다음 내 턴까지')],
 OP01:[row('주박이 붙은 적 하나마다','동행 공격 +'+pct(R.partyCharm(r)))],OP02:[row('주박에 걸린 적에게 주는 혼행·초혼 피해','+'+pct(R.charmAffinity(r))),row('혼행·초혼 명중','대상 부적 1턴 연장'),row('부적마다 연장 한도',`${R.charmExtension(r)}회`)],OP03:[row('소환령이 나누는 피해',pct(R.soulShareOf(r)))],OP04:[row('결속','턴 종료 때 2 m 안 가장 가까운 동료'),row('방호','4 m보다 멀어지면 각자 최대 HP '+pct(R.knotRule(r).ward)+' · 1라운드')],OP05:[row('점등','직접 쓴 혼행 3회'),row('네 번째 혼행','기력 0 · 피해 +'+pct(R.remnantRule(r).damage))]
 };return rows[id]||[];
}
export const activeSkills=(ids:string[])=>ids.filter(id=>SKILLS[id]&&!SKILLS[id].passive);
export function ultimateProgress(h:HeroProgress,cls:ClassId){const ids=layouts[cls].slice(0,3).flat();const learned=ids.filter(id=>(h.ranks[id]||0)>0).length;return {learned,total:ids.length};}
export function ultimateUnlocked(_h:HeroProgress,_cls:ClassId){return false;}
export function ultimateSkill(cls:ClassId){return ULTIMATES[cls];}
export const TALENT_MAP: Record<string, Talent> = Object.fromEntries(TALENTS.map(n => [n.id, n]));
export const baseSkill = (cls: ClassId) => cls === 'mage' ? 'M01' : cls === 'archer' ? 'A01' : cls === 'knight' ? 'S00' : 'O01';
export function xpToNext(level:number) {
 const l=clamp(Math.floor(level),1,MAX_LEVEL);
 return l===MAX_LEVEL?0:Math.round(.75*(180+90*Math.pow(Math.floor(growthSteps(l)),1.65)));
}
// Both the field HUD and training checks read these cumulative thresholds frequently.
const thresholds=[0,0];
for(let l=1;l<MAX_LEVEL;l++)thresholds.push(thresholds[l]+xpToNext(l));
export const xpAtLevel=(level:number)=>thresholds[clamp(Math.ceil(level),1,MAX_LEVEL)];
export const XP_CAP=thresholds[MAX_LEVEL];
export function levelOf(hero:HeroProgress|number) {
 const xp=typeof hero==='number'?hero:hero.xp;
 let level=1;
 while(level<MAX_LEVEL&&xp>=thresholds[level+1])level++;
 return level;
}
export function xpFraction(h: HeroProgress) { const l = levelOf(h); return l === MAX_LEVEL ? 1 : (h.xp - xpAtLevel(l)) / xpToNext(l); }
export function freshHero(cls: ClassId): HeroProgress { const second=cls==='mage'?'M03':cls==='archer'?'A05':cls==='knight'?'S09':'O08'; return { xp: 0, ranks: cls!=='occultist'?{[baseSkill(cls)]:1}:{[baseSkill(cls)]:1,[second]:1}, statTraining:0, kills: 0, damage: 0, skillRevision:1, martialRevision:1,occultRevision:cls==='occultist'?1:undefined }; }
export function freshRoster(): Roster { return { mage: freshHero('mage'), archer: freshHero('archer'), knight: freshHero('knight'), occultist: freshHero('occultist') }; }
export function pointsEarned(h: HeroProgress) { return 3 + (levelOf(h) - 1); }
export const STAT_KEYS=['hp','mp','attack','armor','critChance','critMultiplier','move'] as const;
export type StatKey=typeof STAT_KEYS[number];
export const STAT_LABELS:Record<StatKey,string>={hp:'체력',mp:'기력',attack:'공격',armor:'방어',critChance:'치명 확률',critMultiplier:'치명 배율',move:'이동력'};
// Generalist training trades half the former per-SP gains for unconditional coverage of seven axes.
// Saved SP/ranks are unchanged; specialization has a larger gain on its supported axis.
export const STAT_GAINS:Record<ClassId,Record<StatKey,number>>={
 mage:{hp:.0175,mp:.030,attack:.020,armor:.005,critChance:.0025,critMultiplier:.0175,move:.0125},
 archer:{hp:.015,mp:.0175,attack:.025,armor:.004,critChance:.004,critMultiplier:.025,move:.0125},
 knight:{hp:.0275,mp:.0175,attack:.015,armor:.0075,critChance:.002,critMultiplier:.015,move:.0225},
 occultist:{hp:.020,mp:.0275,attack:.020,armor:.005,critChance:.003,critMultiplier:.0175,move:.015}
};
export function statTrainingRank(h:HeroProgress){return h.statTraining??Object.values(h.statRanks||{}).reduce((sum,n)=>sum+n,0);}
export function investStat(h:HeroProgress,cls:ClassId,delta=1){if(![1,-1].includes(delta))return false;const old=statTrainingRank(h);if(delta>0&&(pointsLeft(h,cls)<1||old>=60)||delta<0&&old<=0)return false;h.statTraining=old+delta;delete h.statRanks;return true;}
export function statGainLabel(cls:ClassId,key:StatKey){const n=STAT_GAINS[cls][key];return key==='critMultiplier'?`+${+n.toFixed(4)}×`:key==='armor'||key==='critChance'?`+${+(n*100).toFixed(2)}%p`:`+${+(n*100).toFixed(2)}%`;}
export function pointsSpent(h: HeroProgress, cls: ClassId) { return Object.entries(h.ranks).reduce((s, [id, r]) => s + (TALENT_MAP[id]?.cls === cls ? r - (id === baseSkill(cls) ? 1 : 0) : 0), 0)+statTrainingRank(h); }
export function pointsLeft(h: HeroProgress, cls: ClassId) { if(h.honroFreeTraining)return 60-statTrainingRank(h);return Math.max(0, pointsEarned(h) - (h.honroDebugSkills ? statTrainingRank(h) : pointsSpent(h, cls))); }
export function trainReason(h: HeroProgress, id: string) { const n = TALENT_MAP[id]; if (!n)
    return '알 수 없는 기술'; if (!h.ranks[baseSkill(n.cls)])
    return '다른 직업의 기술'; const rank = h.ranks[id] || 0; if (rank >= n.maxRank)
    return '최대 랭크'; if(h.honroDebugSkills)return ''; if (levelOf(h) < requiredRankLevel(n,rank+1))
    return `용병 Lv.${requiredRankLevel(n,rank+1)} 필요`; if (n.prereq && !(h.ranks[n.prereq] > 0))
    return `${TALENT_MAP[n.prereq].name} Lv.1 필요`; if (pointsLeft(h, n.cls) < 1)
    return '스킬 포인트 부족'; return ''; }
export function train(h: HeroProgress, id: string) { if (trainReason(h, id))
    return false; h.ranks[id] = (h.ranks[id] || 0) + 1; return true; }
export function untrainReason(h: HeroProgress, id: string) {
 const n=TALENT_MAP[id]; if(!n)return '알 수 없는 기술';
 const rank=h.ranks[id]||0; if(rank<=0)return '미습득 기술';
 if(id===baseSkill(n.cls)&&rank<=1)return '기본기는 Lv.1 아래로 내릴 수 없습니다';
 // A rank above 1 can always be refunded because prerequisites only require Lv.1.
 if(rank>1||h.honroDebugSkills)return '';
 const dependent=TALENTS.find(t=>t.cls===n.cls&&t.prereq===id&&(h.ranks[t.id]||0)>0);
 if(dependent)return `${dependent.name}의 선행 기술입니다`;
 return '';
}
export function untrain(h: HeroProgress, id: string) {
 if(untrainReason(h,id))return false;
 const next=(h.ranks[id]||0)-1; if(next>0)h.ranks[id]=next; else delete h.ranks[id];
 return true;
}
export function resetTalents(h: HeroProgress, cls: ClassId) { h.ranks = { [baseSkill(cls)]: 1 }; h.statTraining=0;delete h.statRanks; }
export function autoTrain(h:HeroProgress,cls:ClassId){
 const owned=()=>TALENTS.filter(n=>n.cls===cls&&n.branch<3&&(h.ranks[n.id]||0)>0);
 let guard=100;
 while(pointsLeft(h,cls)>0&&guard-->0){
  const candidates=TALENTS.filter(n=>n.cls===cls&&!trainReason(h,n.id));
  if(!candidates.length)break;
  candidates.sort((a,b)=>{
   const value=(n:Talent)=>{const r=h.ranks[n.id]||0;return n.branch===3? (r===0?9:5-r*.7) : (r===0?(owned().length<5?8:2)-n.row*.15:7-r*.45+(n.id===baseSkill(cls)?.7:0));};
   return value(b)-value(a)||a.branch-b.branch||a.row-b.row;
  });train(h,candidates[0].id);
 }
}
export function knownSkills(h: HeroProgress, cls: ClassId) { const out=Object.values(SKILLS).filter(s => s.cls === cls && !s.enemyOnly && !s.ultimate && (s.basic || (h.honroDebugSkills && !!TALENT_MAP[s.id]) || (h.ranks[s.id] || 0) > 0)).map(s => s.id); if(ultimateUnlocked(h,cls)&&SKILLS[ULTIMATES[cls]])out.push(ULTIMATES[cls]); return out; }
export function sanitizeLoadout(p: Profile, cls: ClassId) {
 const known=activeSkills(knownSkills(p.heroes[cls],cls)),base=baseSkill(cls),old=p.loadouts[cls],list=[base],used=new Set([base]);
 // An explicit blank is a saved user choice. Missing/invalid old entries still auto-fill.
 for(let i=1;i<4;i++){const id=old[i];if(id===''||known.includes(id)&&!used.has(id)){list[i]=id;if(id)used.add(id);}}
 for(let i=1;i<4;i++)if(list[i]===undefined){const id=known.find(id=>!used.has(id));if(id){list[i]=id;used.add(id);}}
 while(list.length>1&&list[list.length-1]===undefined)list.pop();
 for(let i=1;i<list.length;i++)if(list[i]===undefined)list[i]='';
 p.loadouts[cls]=list;return list;
}
export function criticalStats(cls:ClassId,level=1,ranks:Record<string,number>={}){
 const base={archer:[.08,1.75,.002,.015],mage:[.04,1.5,.001,.01],knight:[.05,1.6,.0012,.012],occultist:[.06,1.55,.0015,.012]}[cls],L=growthSteps(level),pass=cls==='archer'?(ranks.AP02||0):0;
 return {critChance:Math.min(.65,base[0]+L*base[2]+passiveTuning(pass).criticalChance),critMultiplier:Math.min(3,base[1]+L*base[3]+passiveTuning(pass).criticalMultiplier)};
}
export function stakeDuration(id:string,rank=1){return (id==='M09'?6:id==='M10'?4:2)+Math.max(0,rank-1)+1;}
// Hwigyeom trades defense for attack on heavy sword charges, so the base guard is 10% higher (2026-12-13).
export const HWIGYEOM_ARMOR_SCALE=1.10;
export function heroStats(h:HeroProgress,cls:ClassId,loadout:string[]=[]){const level=levelOf(h),i=CLASS_IDS.indexOf(cls),L=growthSteps(level);
 const rank=(id:string)=>TALENT_MAP[id]?.cls===cls?rankPower(h.ranks[id]||0):0,vitality=cls==='knight'?durabilityPower(h.ranks.SP02||0):0,mobility=0,leap=rank('SP03'),defense=vitality;
 const hpBase=[390,365,610,460][i], hpGain=[32,30,48,36][i], armorBase=[.06,.08,.22,.11][i];
 const gain=STAT_GAINS[cls],invested=(key:StatKey)=>statTrainingRank(h)*gain[key],hp=(hpBase+L*hpGain)*(1+vitality*.05)*(1+invested('hp')),atkBase=[1.75,1.75,1.75,1.86][i],atkGain=[.18,.18,.18,.19][i],crit=criticalStats(cls,level,h.ranks),mp=Math.round(([120,96,104,144][i]+L*[8,6,7,9.5][i])*(1+invested('mp'))+(cls==='mage'?R.manaPool(h.ranks.MP02||0):0));
 const base={...crit,critChance:Math.min(.75,crit.critChance+invested('critChance')),critMultiplier:Math.min(3.5,crit.critMultiplier+invested('critMultiplier')),level,hp:Math.round(hp),mp,attack:(atkBase+L*atkGain)*(1+invested('attack')),armor:Math.min(HERO_ARMOR_CAP,(armorBase+L*.008+defense*.03)*(cls==='knight'?HWIGYEOM_ARMOR_SCALE:1)+invested('armor')),move:Math.round(([1120,1100,1210,1150][i]+L*36)*(1+mobility*.08+leap*.10)*(1+invested('move'))),speed:Math.round(([282,305,300,296][i]+L*5)*(1+mobility*.04)),regen:[14,14,14,18][i]+Math.floor(L*.6)};
 const stats=equipmentStats(base,h.equipmentIds||[],cls);
 return {...stats,move:movementBudget(stats.move)*HERO_MOVEMENT_SCALE};}
export function applyHero(u:Unit,h:HeroProgress,full=false,reason:'growth'|'equipment'|'restore'='growth'){
 migrateMovementBudget(u);
 const ids=equipmentActor(u)?(h.equipmentIds??u.equipmentIds??[]):[],s=heroStats({...h,equipmentIds:ids},u.cls,u.loadout),dh=s.hp-u.maxHp,dm=s.mp-u.maxFocus,oldMove=u.maxMove,preserve=reason!=='growth',refill=full&&!preserve;
 u.level=s.level;u.hp=u.dead?0:refill?s.hp:clamp(u.hp+(preserve?0:Math.max(0,dh)),0,s.hp);u.maxHp=s.hp;u.focus=refill?s.mp:clamp(u.focus+(preserve?0:Math.max(0,dm)),0,s.mp);u.maxFocus=s.mp;
 u.attack=s.attack;u.armor=s.armor;u.critChance=s.critChance;u.critMultiplier=s.critMultiplier;u.maxMove=s.move;u.walkSpeed=s.speed;u.regen=s.regen;u.moveLeft=refill?s.move:clamp(u.moveLeft+(preserve?0:Math.max(0,s.move-oldMove)),0,s.move);u.ranks={...h.ranks};
 if(ids.length||u.equipmentIds||h.equipmentIds)u.equipmentIds=validateEquipmentIds(ids,u.cls);
}
/** Only an actual XP grant may call this; applying stats/loading never refills. */
export function applyLevelUp(u:Unit,h:HeroProgress,before:number){
 const after=levelOf(h);if(after<=before||u.level>=after)return null;
 const alive=!u.dead&&u.hp>0,hp=u.hp,focus=u.focus;
 applyHero(u,h,alive,alive?'growth':'restore');
 if(!alive){u.hp=0;u.focus=clamp(focus,0,u.maxFocus);}
 return {before,after,alive,hp:Math.max(0,u.hp-hp),focus:Math.max(0,u.focus-focus)};
}
export function grantXP(h: HeroProgress, amount: number) { const before = levelOf(h); const actual = Math.max(0, Math.min(XP_CAP - h.xp, Math.round(amount))); h.xp += actual; return { actual, before, after: levelOf(h) }; }
export function recommendedLevel(stage: number) { return [1,1,2,2,3,4,4,5,5,6,7,8,8,9,10,10,11,12,12,13,14,15,16,17,17,18,19,20,21,22,22,23,23,24,24,25][clamp(Math.floor(stage),1,36)-1]; }
// Legacy profile mapNode validation retains its original prerequisite graph.
export interface MapNode {
    id: number;
    links: number[];
    previous: number[];
    level: number;
}
const nodes: MapNode[] = [];
for (let r = 0; r < 6; r++) {
    for (let l = 0; l < 6; l++) {
        const id = r * 6 + l + 1;
        const edges = [[1, 2], [3], [4], [5], [5], r < 5 ? [6] : []][l].map(a => r * 6 + 1 + a);
        nodes.push({ id, links: edges, previous: [], level: recommendedLevel(id) });
    }
}
for (const n of nodes)
    for (const to of n.links) {
        const node = nodes.find(a => a.id === to);
        if (node)
            node.previous.push(n.id);
    }
const MAP_NODES = nodes.sort((a, b) => a.id - b.id);
export function isOpen(p: Profile, id: number) { const n = MAP_NODES[id - 1]; return !!n && (id === 1 || !!p.cleared[String(id)] || n.previous.some(v => !!p.cleared[String(v)])); }
