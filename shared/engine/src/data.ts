import {installWarriorSkills} from './warriorData';
import type { Skill, ClassId, Stage, EnemySpec } from './types';
import {installSkillRedesign} from './skillRedesignData';
import {installOccultRedesign} from './occultData';
import {installEnemySkillDamage} from './enemySkillDamage';
import {attackForSkill} from './existence';
export const CLASSES: Record<ClassId, {
    name: string;
    person: string;
    epithet: string;
    desc: string;
    color: string;
    hp: number;
    icon: string;
    start: string[];
    order: string[];
}> = {
    mage: { name: '마법사', person: '이렌', epithet: '재를 읽는 자', desc: '운석과 산개탄으로 엄폐 너머를 무너뜨린다.', color: '#e7ae67', hp: 180, icon: 'flame', start: ['M01', 'M05', 'M06', 'M02'], order: ['M01', 'M05', 'M06', 'M02', 'M03', 'M04', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12'] },
    archer: { name: '궁수', person: '카엘', epithet: '바람의 끝', desc: '작은 틈, 반사면, 적의 빈틈을 정확히 꿰뚫는다.', color: '#86cbb2', hp: 175, icon: 'arrow', start: ['A01', 'A02', 'A04', 'A05'], order: ['A01', 'A02', 'A04', 'A05', 'A03', 'A06', 'A07', 'A08', 'A09', 'A10', 'A11', 'A12'] },
    knight: { name: '검사', person: '레온', epithet: '성벽을 넘는 검', desc: '몸을 날려 진입하고, 착지한 곳을 다음 전선으로 만든다.', color: '#b2c3e9', hp: 240, icon: 'sword', start: ['S01', 'S02', 'S06', 'S09'], order: ['S01', 'S02', 'S06', 'S09', 'S03', 'S04', 'S05', 'S07', 'S08', 'S10', 'S11', 'S12'] },
    occultist: { name: '심령술사', person: '마르엔', epithet: '경계를 듣는 자', desc: '유령·저주·소환귀로 물리 법칙과 적의 전열을 비튼다.', color: '#b796d9', hp: 195, icon: 'rune', start: ['O01', 'O06', 'O11', 'O02'], order: ['O01','O02','O03','O04','O05','O06','O07','O08','O09','O10','O11','O12','O13','O14','O15'] }
};
import {enemySkillDefinitions} from './enemySkillDefinitions';

// Player IDs are built once. NPC definitions never seed or overwrite a hero.
export const SKILLS: Record<string, Skill> = {};
installSkillRedesign(SKILLS);
installWarriorSkills(SKILLS);
installOccultRedesign(SKILLS);
for (const npc of enemySkillDefinitions()) SKILLS[npc.id]=npc;
installEnemySkillDamage(SKILLS);
for(const skill of Object.values(SKILLS))if(skill.damage>0||['O11','O12','O14'].includes(skill.id))skill.existenceAttack=attackForSkill(skill);
export const THEMES = [
    { name: '회색 변경', eng: 'THE GREY MARCH', sky: ['#243a48', '#8c8a76', '#c3a67c'], far: '#596b6a', mid: '#405454', stone: '#536268', top: '#939d90', accent: '#d5b37a', mist: '#a8b5a1', flag: '#82685a', regionText: '무너진 관문 너머, 아직 꺼지지 않은 불빛.' },
    { name: '산악 수도원', eng: 'THE WINDWARD ABBEY', sky: ['#253b58', '#7d9eaf', '#cfbda2'], far: '#647a91', mid: '#405a72', stone: '#536879', top: '#b2b6af', accent: '#c8bf99', mist: '#bdd1d3', flag: '#8b918f', regionText: '바람은 기도를 듣지 않는다. 다만 궤적을 바꾼다.' },
    { name: '침수된 연금 지구', eng: 'THE DROWNED QUARTER', sky: ['#183b40', '#567977', '#b7ac86'], far: '#4d7977', mid: '#315a5c', stone: '#52696b', top: '#8bac9d', accent: '#a7d5bc', mist: '#99c0ae', flag: '#62837a', regionText: '물이 삼킨 거리에서 오래된 연금술이 깨어난다.' },
    { name: '흑요 채석장', eng: 'THE OBSIDIAN DEPTHS', sky: ['#151b2b', '#2a3043', '#57536a'], far: '#363b51', mid: '#262c42', stone: '#414555', top: '#828598', accent: '#b7a5d2', mist: '#7d829c', flag: '#615d78', regionText: '낮은 천장, 검은 광석. 빛은 반사되어 돌아온다.' },
    { name: '왕성 외곽', eng: 'THE IRON CITADEL', sky: ['#292c3f', '#796a75', '#c7957d'], far: '#666471', mid: '#403f55', stone: '#555662', top: '#97929a', accent: '#d8a796', mist: '#aa9a9f', flag: '#87484d', regionText: '두 겹의 성문도, 한 번의 완벽한 궤적은 막지 못한다.' },
    { name: '낙성 관측성', eng: 'THE FALLING STAR', sky: ['#10172b', '#28344f', '#5d6884'], far: '#424c70', mid: '#293553', stone: '#4c5773', top: '#a1a9c3', accent: '#d7c494', mist: '#8f9cbd', flag: '#586b92', regionText: '별이 떨어진 자리에, 마지막 계약이 기다린다.' }
];
export const ENEMIES: Record<string, {
    name: string;
    cls: ClassId;
    skills: string[];
    intent: string;
}> = {
    bow: { name: '변경 장궁병', cls: 'archer', skills: ['A01', 'A04'], intent: '정밀 사격' }, crossbow: { name: '왕성 석궁병', cls: 'archer', skills: ['A02', 'A05'], intent: '관통 사격' }, slinger: { name: '투석 척후병', cls: 'mage', skills: ['M01', 'M02'], intent: '포물선 사격' }, guard: { name: '철벽 방패병', cls: 'knight', skills: ['S11', 'S09'], intent: '방패 견제' }, leaper: { name: '검은 도약기사', cls: 'knight', skills: ['S01', 'S05', 'S06'], intent: '도약 준비' }, fire: { name: '재의 화염술사', cls: 'mage', skills: ['M01', 'M06'], intent: '범위 공격' }, frost: { name: '빙결 수도사', cls: 'mage', skills: ['M03', 'M02'], intent: '냉기 공격' }, storm: { name: '전격 연금사', cls: 'mage', skills: ['M04', 'M01'], intent: '전격 공격' }, bomber: { name: '폭뢰 공병', cls: 'archer', skills: ['A08', 'M07'], intent: '지연 폭발' }, healer: { name: '종루 치유사', cls: 'mage', skills: ['M01'], intent: '회복 준비' }, ward: { name: '결계 수호자', cls: 'mage', skills: ['M09', 'M02'], intent: '방호 준비' }, ballista: { name: '고정 쇠뇌', cls: 'archer', skills: ['A02', 'A04'], intent: '중량 사격' }
};
const names = [
    ['폐관문의 첫 불꽃', '성벽 아래의 사수', '부서진 도개교', '회색 숲의 계약', '화물 마차의 호위', '보루 골렘'],
    ['맞바람 순례길', '풍혈의 절벽', '쌍둥이 종탑', '현수교의 수호자', '폭풍 관측소', '종루의 대포주교'],
    ['물에 잠긴 시장', '냉각 수로', '붕괴한 증류소', '연금 운송선', '방수문의 선택', '수로의 심장'],
    ['검은 갱도', '거울 암석실', '낙석 화랑', '수직 승강로', '갱도의 포로들', '균열의 파수꾼'],
    ['이중 성문', '사수들의 회랑', '깃발을 지키는 밤', '결계의 세 탑', '배수로의 우회', '흑철 기사단장'],
    ['별빛 경사로', '끊어진 천문교', '붉은 관측실', '세 개의 조준선', '마지막 엄폐물', '관측성의 주인']
];
const briefs = [
    ['처음 맡은 계약은 단순했다. 폐관문을 점거한 척후병을 몰아내라. 이렌은 바람을 읽고 손안의 불꽃을 조용히 응축했다.', '성벽의 작은 창 너머에서 시위가 당겨지는 소리가 들린다. 카엘에게 필요한 것은 더 큰 폭발이 아니라, 정확한 한 발이다.', '다리는 끊어졌지만 계약은 끝나지 않았다. 레온은 무너진 난간을 밟고, 검이 닿을 곳을 바라본다.', '길 위에서 만난 셋은 같은 계약서를 내민다. 이제 두 사람의 한 발이 서로의 길을 만들 차례다.', '마차에는 보석이 아니라 겨울을 날 약품이 실려 있다. 네 번의 라운드 동안 마차를 지켜라. 소수의 증원이 온다.', '관문의 수호 장치가 사람과 적을 구분하지 못한다. 장갑은 두껍지만, 엄폐와 코어 사이에는 틈이 있다.'],
    ['깃발은 동쪽을 가리키지만 가야 할 길은 서쪽이다. 맞바람에서 높은 궤적은 더 오래 흔들린다.', '절벽 아래서 솟는 기류가 낙엽을 하늘로 들어 올린다. 저 바람을 피할 것인가, 이용할 것인가.', '두 종탑 사이로 서로 다른 높이의 시선이 교차한다. 높은 곳의 사수와 낮은 곳의 방패병을 갈라놓아라.', '교량의 지지대는 아직 버티고 있다. 적의 발판을 무너뜨릴 수 있지만, 그 길을 나도 건너야 할지 모른다.', '오래된 풍향 장치가 폭풍을 붙잡고 있다. 장치를 파괴하면 해당 기류도 멎는다.', '종루의 마지막 수호자는 내려오지 않는다. 지붕을 부수거나, 종의 옆을 지나는 궤적을 찾아라.'],
    ['집들의 지붕만 물 위로 남았다. 같은 물에 발을 담갔다면, 전격은 편을 가리지 않는다.', '얕은 수로가 밤새 얼어붙었다. 착지와 밀림에 남는 짧은 미끄러짐을 이용하라.', '유리와 청동 사이로 휘발성 잔류물이 빛난다. 저 용기를 맞히는 한 발이면 전장은 크게 달라진다.', '버려진 운송선이 수문 주기에 맞춰 움직인다. 발판은 라운드 사이에만 이동한다.', '남은 수문 손잡이에 화살 자국이 보인다. 장치를 맞히면 물길의 수위가 바뀐다.', '수로의 모든 전력이 중앙 기관으로 모인다. 보조 연결 장치를 끊으면 코어의 방호가 약해진다.'],
    ['머리 위는 검은 암반이다. 하늘에서 떨어지는 기술보다 낮은 궤도와 단단한 벽이 답이 될 때가 있다.', '광석 표면에 불빛이 또렷하게 비친다. 튕겨 들어오는 한 발은 방패의 방향을 무의미하게 만든다.', '지지대가 비명을 낸다. 표시된 버팀목을 부수면 연결된 바위가 무너져 아래를 덮친다.', '광부들의 승강기가 마지막 동력으로 오르내린다. 다음 위치를 읽어 전선을 옮겨라.', '포로들이 적의 엄폐물 바로 옆에 갇혀 있다. 무작정 큰 폭발을 쓰지 말고, 모두 살아서 나갈 길을 찾아라.', '어둠 속 거대한 파수꾼이 두 굴 사이를 오간다. 다음 위치와 외피가 열리는 라운드를 읽어라.'],
    ['첫 문을 부순 뒤에도 두 번째 벽이 남아 있다. 파괴가 끝날 때까지 기다릴지, 작은 사격 틈을 찾을지 선택하라.', '서로 다른 높이의 사수들이 성벽을 지킨다. 그들의 의도는 읽을 수 있지만 날아오는 화살은 진짜다.', '깃발이 쓰러지면 후방의 사람들이 길을 잃는다. 네 라운드의 증원을 버티고 남은 적을 제압하라.', '세 장치의 빛이 수비대의 갑옷을 감싼다. 장치를 부숴 결계를 해제하고 전장을 정리하라.', '위쪽 정면으로 갈 수도, 낮은 배수로에서 출발할 수도 있다. 준비 화면에서 진입로를 선택하라.', '기사단장은 말없이 검을 든다. 방어 태세가 풀리는 순간, 그도 몸을 날린다.'],
    ['별빛 아래 매끈한 경사판이 늘어서 있다. 모든 반사면은 새로운 발사대와 같다.', '천문교의 가운데가 비어 있다. 이동 발판과 기류가 만들어주는 순간의 길을 잡아라.', '관측 장치 사이에서 불꽃과 물길이 교차한다. 안전해 보이는 엄폐도 폭발 앞에서는 오래 버티지 못한다.', '세 명의 적이 각기 다른 방향으로 준비한다. 정밀 사수, 범위 마법사, 도약기사. 누구의 다음 한 발을 막을 것인가.', '오늘의 엄폐는 다음 라운드의 잔해가 된다. 벽이 무너질수록 전장은 넓어지고 판단할 시간은 선명해진다.', '관측성의 주인은 하늘에 인장을 찍는다. 별이 떨어지기 전, 우리가 쏠 마지막 궤적을 정하자.']
];
const tips = ['짧게 눌러도 발사된다. 45° · 약 50%에서 시작해 지난 발을 보정해 보자.', '관통시는 얇은 목재를 통과한다. 화살은 폭발하지 않으니 몸통을 직접 노려라.', '도약은 공격이자 이동이다. 낙성강타는 정점을 지나면 수직으로 내려온다.', '아군 순서를 바꿀 수 있다. 첫 발로 길을 열고 다음 발로 마무리하라.', '회복약은 사격 대신 사용한다. 마차 체력과 증원 예고를 확인하라.', '붉은 장갑 상태에서는 피해가 줄어든다. 파쇄와 파갑, 약점 노출을 활용하라.'];
const regionRoles = [['bow', 'slinger', 'guard', 'fire'], ['bow', 'frost', 'guard', 'healer'], ['storm', 'bomber', 'ward', 'bow'], ['crossbow', 'guard', 'slinger', 'bomber'], ['leaper', 'crossbow', 'healer', 'ward'], ['fire', 'crossbow', 'leaper', 'storm']];
export const STAGES: Stage[] = names.flatMap((ns, r) => ns.map((name, l) => {
    const id = r * 6 + l + 1;
    let en: EnemySpec[] = [{ role: regionRoles[r][l % 4], x: 965 }, { role: regionRoles[r][(l + 1) % 4], x: 1200 }];
    if (id <= 3)
        en = [{ role: id === 3 ? 'guard' : id === 2 ? 'bow' : 'slinger', x: 955, hp: id === 3 ? 78 : 62 }];
    if (r >= 1 && l === 3)
        en.push({ role: regionRoles[r][(l + 2) % 4], x: 770 });
    if (id === 34)
        en = [{ role: 'crossbow', x: 890 }, { role: 'fire', x: 1110 }, { role: 'leaper', x: 1270 }];
    const objective = id === 5 ? 'escort' : id === 23 ? 'rescue' : id === 27 ? 'defend' : id === 28 ? 'wards' : 'clear';
    return { id, region: r, local: l, name, subtitle: `${String(id).padStart(2, '0')} / ${THEMES[r].eng}`, brief: briefs[r][l], outro: l === 5 ? ['관문이 열렸다. 북쪽 산맥에서 종소리가 들려온다.', '바람이 잠잠해졌다. 계곡 아래, 물에 잠긴 도시가 나타난다.', '수문이 멎고 도시의 불빛이 돌아온다. 물 아래 길은 검은 갱도로 이어진다.', '포로들은 지상으로, 용병단은 왕성으로 향한다. 이제 남은 것은 마지막 계약이다.', '기사단장은 검을 거두고 길을 내준다. 관측성 위로 별 하나가 떨어진다.', '별은 더 이상 떨어지지 않는다. 세 사람은 새벽빛 속에서 계약서를 접었다. 아직 가보지 않은 길은 많다.'][r] : '계약을 마쳤다. 남은 불빛을 뒤로하고, 용병단은 다음 전장으로 향한다.', tip: r === 0 ? tips[l] : briefs[r][l].split('. ').slice(-1)[0], objective, layout: l, wind: r === 0 ? [0, 12, -8, 6] : r === 1 ? [-30, -18, 20, 34, -24] : r === 3 ? [0, 4, -4] : [14, -20, 8, 28, -14], enemies: en, solo: id <= 3 ? (['mage', 'archer', 'knight'] as ClassId[])[id - 1] : undefined, boss: l === 5 ? r + 1 : undefined, par: l === 5 ? 10 : 8 };
}));
export const ITEM_INFO = { heal: { name: '회복약', desc: '현재 용병의 체력 65 회복', icon: 'potion' }, focus: { name: '집중약', desc: '집중력 4 회복 · 이번 행동 소비', icon: 'rune' }, cleanse: { name: '정화약', desc: '구속·매듭실·파갑·표식 제거, 체력 22 회복 · 이번 행동 소비', icon: 'snow' }, ward: { name: '방호 부적', desc: '다음 적 차례까지 방호 60', icon: 'shield' } };
THEMES[0].name = '변경의 숲';
THEMES[0].sky = ['#172e36', '#638477', '#c6b995'];
THEMES[3].name = '용암 채석장';
THEMES[3].sky = ['#211b29', '#4c3037', '#986355'];
THEMES[3].accent = '#efab88';
for (const stage of STAGES) {
    stage.solo = undefined;
    stage.par = 18 + stage.region * 3;
}
ITEM_INFO.heal.desc = '최대 HP의 45% 회복';
ITEM_INFO.focus.name = '마나 물약';
ITEM_INFO.focus.desc = '최대 MP의 60% 회복';
ITEM_INFO.ward.desc = '다음 적 차례까지 최대 HP의 20% 방호';
STAGES[4].brief = '숲길을 막은 적들을 제압하고 구호 마차를 지켜라. 용병단이 전진하면 마차도 뒤를 따른다.';
STAGES[26].brief = '성벽의 깃발을 지키며 수비대를 제압하라. 가까운 적부터 전선을 정리하는 편이 안전하다.';
STAGES[28].brief = '성벽 위와 아래의 길이 갈라진다. 용병의 이동과 도약으로 유리한 진입로를 고르자.';
for (const stage of STAGES)
    stage.tip = '지면을 눌러 이동하고, 용병 근처를 드래그하여 조준하세요.';
THEMES[5].name='천공 첨탑';THEMES[5].eng='THE ASCENDING SPIRE';THEMES[5].regionText='층층이 떠 있는 관측 회랑. 마지막 별은 가장 높은 곳에 있다.';
const spireNames=['천공의 첫 계단','부유하는 회랑','별빛 승강로','폭풍의 나선','정상의 세 관문','첨탑의 주인'];
for(let i=0;i<6;i++){STAGES[30+i].name=spireNames[i];STAGES[30+i].brief='발판과 회랑을 따라 위로 전진하며 수비대를 제압하라. 점프와 고각·하향 사격으로 서로 다른 층을 공략한다.';}
for(const id of [8,11,17,22]){STAGES[id-1].subtitle='수직 원정';STAGES[id-1].tip='왼손 스와이프와 점프로 발판을 올라가세요. 미니맵에서 위층도 살펴볼 수 있습니다.';}
