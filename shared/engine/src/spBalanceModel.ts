import {SKILLS} from './data';
import {TALENT_MAP,skillEffectRows,type EffectRow} from './progression';
import {SKILL_LAYOUTS} from './skillTree';
import {multishotProfile} from './projectileGrowth';
import * as R from './skillRules';

/**
 * 진단 전용. 이 파일의 어떤 값도 실제 피해, 기력, SP, 예측, AI, 툴팁에 쓰이지 않는다.
 * 기예마다 고유성 전체를 보정계수 K 하나로만 반영하고 모든 경지가 같은 K를 쓴다.
 */
export const BALANCE_K:Record<string,{k:number;why:string}>={
 M04:{k:1.10,why:'가는 길의 적마다 두 번까지 방전'},
 M05:{k:1.05,why:'천장을 지나 범위 안 모두에게 낙뢰'},
 M02:{k:1.10,why:'범위 빙결'},
 M13:{k:1.05,why:'남는 회오리가 끌고 띄움'},
 M03:{k:1.05,why:'양옆으로 번지는 넓은 파동'},
 M12:{k:1.05,why:'면과 모서리의 넓은 범위'},
 M15:{k:1.10,why:'여러 선이 겹치는 넓은 팔각'},
 M07:{k:1.05,why:'쉰 라운드마다 커지나 적이 와야 터짐'},
 M99:{k:1.10,why:'가두고 약하게 만듦'},
 A07:{k:1.10,why:'최대 체력에 비례하는 독'},
 A06:{k:1.05,why:'체력과 기력을 되찾음'},
 A99:{k:1.05,why:'처형과 추가 치명'},
 A11:{k:1.05,why:'좁은 원 안의 여러 적'},
 A13:{k:1.10,why:'추적'},
 A15:{k:1.10,why:'추적하는 일곱 발'},
 A12:{k:1.05,why:'날개 폭으로 쓸어 벰'},
 A05:{k:1.05,why:'크게 밀침'},
 A02:{k:1.05,why:'관통'},
 A03:{k:1.05,why:'이웃한 적에게 튐'},
 S02:{k:.95,why:'체력을 쓰고 좁은 한 명'},
 S15:{k:1.05,why:'첫 몸을 멀리 밀침'},
 S13:{k:1.05,why:'길과 착지 둘레를 함께 벰'},
 S09:{k:1.05,why:'땅을 따라 여러 적을 지남'},
 S10:{k:1.05,why:'끌어당김'},
 S12:{k:1.10,why:'여러 검기가 두 번까지'},
 O02:{k:1.05,why:'벽을 지나며 약화를 남김'},
 O03:{k:1.10,why:'띄워 묶음'},
 O05:{k:1.05,why:'적이 걸어온 길의 적까지'},
 O16:{k:1.10,why:'넓게 모여드는 혼령'},
 O10:{k:1.10,why:'발을 묶음'},
 O13:{k:1.05,why:'세워 둔 턴마다 반복'},
};
export const K_RANGE=[.90,1.10] as const;
/** 한 번의 시전에서 반드시 이어지는 타격의 합. 조건에 따라 더 맞는 몫은 conditions에 글로만 남긴다. */
const fixedHits=(id:string,rank:number)=>id==='S07'?R.COMBO_CUTS.reduce((sum,c)=>sum+c.damage,0):id==='S13'?R.crossfallRule(rank).pass:id==='A04'?multishotProfile(SKILLS.A04,rank)!.count:1;
const conditions:Record<string,string>={
 M03:'직격과 파동을 함께',M04:'병 하나가 같은 적을 두 번까지',M11:'왕로와 귀로에 한 번씩',M15:'세 선까지 겹침',M07:'세 라운드를 쉬면 220%',
 A04:'한 번에 쏜 화살 전부의 합',A15:'한 적에게 네 발까지 255%',A08:'파편 65%까지',A03:'도약마다 72%',A12:'옆바람과 날개',A07:'라운드마다 독',
 S13:'착지 검기를 함께',S11:'양날 교차 +20~30%',S12:'검기마다 두 번까지',S09:'뒤로 갈수록 85%',S02:'칼끝에서 방어 절반',O16:'혼령 여럿이 겹침',O13:'턴마다 한 번',
};

export interface BalanceRow {id:string;rank:number;power:number;cost:number;sp:number;k:number;why:string;compare:number;condition:string;values:EffectRow[];}
export function balanceRow(id:string,rank:number):BalanceRow {
 const rows=skillEffectRows(id,rank),s=SKILLS[id],{k,why}=BALANCE_K[id]??{k:1,why:''};
 const cost=s.passive?0:Number(rows.find(r=>r.label==='기력')?.value??0);
 const first=rows.findIndex(r=>r.label==='기력'),power=!s.passive&&s.damage>0&&first>0?Number(rows[0].value)*fixedHits(id,rank):0;
 return {id,rank,power,cost,sp:investedPoints(id,rank),k,why,compare:power*k,condition:conditions[id]??'',values:rows.slice(s.passive?0:first+1)};
}
/** 이 경지까지 드는 최소 SP. 같은 계열의 앞 기예를 한 단계씩 배운 값을 포함한다. */
export function investedPoints(id:string,rank:number){const t=TALENT_MAP[id];return t?(t.passive?0:t.row)+rank:0;}
/** 기본기 4, 액티브 60, 패시브 20과 모든 경지 644가지를 누락 없이 만든다. */
export function auditCases(){
 const basics=['M01','A01','S00','O01'].map(id=>({id,rank:1}));
 const learned=Object.values(SKILL_LAYOUTS).flat(2).flatMap(id=>Array.from({length:8},(_,i)=>({id,rank:i+1})));
 return [...basics,...learned];
}
/** 잘못된 값과 투자 역전. 서로 다른 기예의 높고 낮음은 결함으로 세지 않는다. */
export function balanceFaults(){
 const faults:string[]=[],cases=auditCases(),seen=new Set<string>();
 for(const {id,rank} of cases){
  const key=id+':'+rank,row=balanceRow(id,rank),s=SKILLS[id];
  if(seen.has(key))faults.push(key+' 중복');seen.add(key);
  if(![row.power,row.cost,row.sp,row.compare].every(v=>Number.isFinite(v)&&v>=0)||!s.passive&&!s.basic&&s.damage>0&&row.power<=0)faults.push(key+' 잘못된 값');
  if(row.k<K_RANGE[0]||row.k>K_RANGE[1])faults.push(key+' K 범위');
  if(!row.values.length&&row.power===0)faults.push(key+' 효과 없음');
  if(rank<2)continue;
  const before=balanceRow(id,rank-1);
  if(row.power<before.power)faults.push(key+' 위력 역전');
  if(row.cost>before.cost)faults.push(key+' 기력 역전');
  if(row.sp!==before.sp+1)faults.push(key+' SP 누락');
  if(row.power===before.power&&row.cost===before.cost&&JSON.stringify(row.values)===JSON.stringify(before.values))faults.push(key+' 늘지 않음');
 }
 return faults;
}
