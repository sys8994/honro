import assert from 'node:assert/strict';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {C} from '../../topview/tests/skill-preview-fixture.mjs';
import {inventory,signature} from './registry-check.mjs';
import {observe} from './trace.mjs';
import {campaign} from './campaign.mjs';
import {needs} from './needs.mjs';

const {rows:files,bank,checked}=await inventory(C);
const trace=await observe(bank);
const {PLAYER_SKILL_AUDIO:profiles,SKILLS:skills,SFX_RECIPES:recipes}=C;
const titles=[],work=new Map(),all=[];
function add(target,phase,need,current,evidence,status,...tasks){
  const refs=tasks.filter(Boolean);
  const event=target+' · '+phase;
  assert(!all.includes(event),'duplicate '+event);
  all.push(event);
  for(const id of refs){
    assert(needs[id],id);
    if(!work.has(id))work.set(id,{events:[],sources:new Set()});
    const task=work.get(id);
    task.events.push(event);
    task.sources.add(current.split(' · ')[0]);
  }
  titles.at(-1).rows.push([target,phase,need,current,evidence,status,refs.map(k=>'SFX-'+k).join(', ')||'—']);
}
const section=name=>titles.push({name,rows:[]});
const route=name=>C.RECORDED_SFX[name]?.asset+' / '+name;
const general=name=>C.RECORDED_SFX[name]?route(name):C.SYNTH_SFX[name]?'synth:'+name:'—';
const skillName=id=>id+' '+skills[id].name;
const checkedKey=key=>trace.started.has(key)?'발행→해석→재생 제어':trace.receipts.has(key)?'발행→해석, 개별 시작 없음':'등록/해석만';
section('기예 · 경지 4, 충전 0.5 기준의 유효 Recipe');
const sharing=new Map();
for(const [id,p] of Object.entries(profiles))for(const phase of Object.keys(p.events)){
  const cue=C.skillAudioCue({skill:id,phase,rank:4,strength:.5});
  const key=signature(cue);
  if(!sharing.has(key))sharing.set(key,[]);
  sharing.get(key).push(id+'.'+phase);
}
const workFor={bow:'BOW',qi:'QI',stake:'QI',gourd:'JAR',sword:'STEEL',blade:'STEEL',spirit:'SPIRIT'};
// Additional expected actions are derived from mechanics, independently of
// what the sound registry currently covers. Never assign every phase to all skills.
const extra={
  pierce:'pierce',recoveryArrow:'recover',ironFlower:'split',chainArrow:'chain',turnArrow:'turn',
  return:'return',seekRain:'split',dropArrow:'accelerate',breakArrow:'terrain-break',executeArrow:'execute',
  waveBounce:'reflect',gourdIce:'detonate',gourdBurst:'chain',gourdSky:'strike',
  warriorDive:'landing',warriorFollow:'follow',bladePierce:'pierce',bladeOrbit:'revolve',
  wraithReturn:'return',phaseWraith:'pierce',spiritConverge:'converge',reverseGhost:'reverse'
};
for(const id of Object.keys(profiles).sort()){
  const p=profiles[id],target=skillName(id)+' · '+p.branch,mode=skills[id].mode;
  const charge=C.CHARGE_RECIPES[p.charge];
  add(target,'charge / hold / cancel','입력 시',charge.attack+' → '+charge.loop,'App.beginCharge → player · 취소 20ms','attack 1회, 해제음 생략'+(p.charge==='qi'?' · 기/검/혼 공용':''),p.charge==='qi'&&'CHARGE');
  for(const [phase,r] of Object.entries(p.events)){
    const cue=C.skillAudioCue({skill:id,phase,rank:4,strength:.5});
    const peers=sharing.get(signature(cue));
    const single=r.policy==='single',hit=['hit','block','burst'].includes(phase);
    const family=single&&p.family==='spirit'?'방울 고정':single?'본체 1회':phase==='flight'?'곡사 마찰 1개':
      ['summon','depart','heal','plant','swing'].includes(phase)?'같은 동작/물성':
      peers.length>1?(new Set(peers.map(x=>x.split('.')[1])).size>1?'다른 사건 동일 음색':'개별 정체성 검토'):'개별';
    const issue=(!single&&hit&&peers.length>1||phase==='launch'&&peers.length>1&&!single||
      ['status','trigger','reflect'].includes(phase)||['M13','M06'].includes(id)&&hit);
    const source=cue.asset+' · '+r.recipe+' / '+r.policy+' p'+r.priority;
    for(const suffix of phase==='flight'?['.start','.update','.stop']:['']){
      const key=id+'.'+phase+suffix;
      const missing=!trace.receipts.has(key);
      const policy=single?' · 시그니처 병합':cue.mergeContact?' · 동시 접촉 병합':!missing&&!trace.started.has(key)?' · 원인 확인':'';
      add(target,phase+suffix,'조건 성립 시',source,checkedKey(key),family+(peers.length>1?' ×'+peers.length:'')+policy,
        issue&&workFor[p.family],hit&&!single&&'TARGET',(missing||!single&&!cue.mergeContact&&!trace.started.has(key))&&'OBS');
    }
  }
  for(const [phase,why] of Object.entries(p.quiet??{}))
    add(target,phase,'의도적 무음','—',trace.quiet.has(id+'.'+phase)?'발행→무음':'정책',why);
  const path=['bow','blade','gourd','spirit','qi','stake'].includes(p.family)&&mode!=='prepare'&&mode!=='waveRing';
  if(!p.events.flight)add(target,'flight.start/update/stop',path?'청각 필요 검토':'비해당','—','루프 없음',
    path?'주요 투사체 선별, 군집 대표만':'이동체 루프 대상 외',path&&'AIR');
  const expected=[extra[mode],p.branch==='curse'?'status-end':null,p.branch==='summon'?'summon-action':null];
  for(const phase of expected.filter(Boolean))if(!p.events[phase]){
    const task=['pierce','terrain-break'].includes(phase)?'TARGET':['turn','chain','split','return','accelerate','reverse','revolve'].includes(phase)?'AIR':workFor[p.family];
    add(target,phase,'조건 성립 시','—','동작 '+mode,'전용 연결 없음 · 공통음과 대조',task);
  }
}
section('공유 전수 대조 · 같은 원천과 같은 처리의 구별');
let group=0;
for(const events of sharing.values()){
  if(events.length<2)continue;
  const [id,phase]=events[0].split('.'),cue=C.skillAudioCue({skill:id,phase,rank:4,strength:.5});
  const same=events.every(k=>k.endsWith('.'+phase));
  const single=cue.policy==='single',shared=single||['summon','depart','heal','plant','swing','flight'].includes(phase)&&same;
  add('G'+(++group),events.join(' '),'공유 대조',cue.asset+' · '+cue.recipe,'유효 파라미터 일치',
    single?'한 행동/폭발 본체':shared?'같은 동작':'공유 위험 · '+(same?'기예 구별':'의미 충돌'),!shared&&workFor[profiles[id].family]);
}
section('태세 · 패시브 · 장비');
for(const [cls,d] of trace.stances){
  assert(C.SYNTH_SFX[d.sound]);
  add(cls,d.id+' '+d.label,'진입',general(d.sound),'stance.available → install','해제 시 의도적 정적');
}
const numeric=new Set(['MP01','MP02','AP02','AP04','SP01','SP02','SP03','OP01','OP02']);
const signals={MP05:'qiRebound',SP04:'sword',AP05:'arrowhit'};
for(const [id,{raw,delivered}] of trace.passive){
  const name=signals[id],passive=numeric.has(id),requested=name&&raw.has(name),heard=requested&&delivered.has(name);
  add(skillName(id),'passive',''+(passive?'수치·지속':'조건 발동'),name?general(name):'—',
    requested?'동일 이름 요청→'+(heard?'전달':'억제'):'시연 중 일반음 '+([...delivered].join('/')||'없음'),
    passive?'별도 발음 생략 · 기본 동작에 귀속':requested&&!heard?'일반음이 scope를 통과하지 않음':'전용 발동 구별 미확인',!passive&&'PASS');
}
const effects=new Map(C.EQUIPMENT_EFFECTS.map(x=>[x.effectId,x]));
for(const item of C.EQUIPMENT_ITEMS){
  const e=effects.get(item.effectId);
  assert(e||!item.effectId,item.itemId);
  add(item.itemId+' '+item.name,e?e.effectId+' / '+e.targetSkills.join(','):'stat',e?'효과 조건 검토':'비해당',
    '—',e?'효과 정의 · '+(e.candidateId??e.effectId):'기본 옵션',e?'개별 소리 미등록 · '+e.summary.slice(0,74):'수치 옵션, 장착은 UI 소유',e&&'GEAR');
}
for(const id of effects.keys())assert(C.EQUIPMENT_ITEMS.some(x=>x.effectId===id),'unassigned '+id);
await campaign({C,section,add,general,trace});


const bell=await readFile('shared/runtime/mukjong-audio.js','utf8');
const [,interval,max]=bell.match(/INTERVAL=(\d+),MAX_SEMITONES=(\d+)/);
const row=bell.match(/const ROW='([^']+)'/)[1];
add('묵종 B',row,'후속 보존','mukjong-b','line / messageSound','진입 1회, Continue·회고 억제');
add('묵종 B','18 rounds / keeper','후속 보존','mukjong-b','tone / keeper / pitch dialogue',
  interval+' 활성 라운드 단위, +'+max+' 반음 상한, 억제·duck 보존');
section('공통·UI와 구형 경로 · 문자열 호출 위치는 발행 증거와 구별');
const sites=new Map(),dynamic=new Set();
for(const dir of ['shared/engine/src','shared/runtime','topview/src']){
  for(const f of (await readdir(dir,{recursive:true})).sort()){
    if(!/\.(mjs|ts|js)$/.test(f))continue;
    const file=dir+'/'+f,lines=(await readFile(file,'utf8')).split('\n');
    for(const line of lines){
      for(const match of line.matchAll(/(?:emit\(\s*['"]sound['"]\s*,\s*\{\s*name\s*:\s*|\baudio\??\.play(?:\?\.)?\(\s*)([^\n)}]+)/g)){
        const tokens=[...match[1].matchAll(/['"]([\w-]+)['"]/g)].map(x=>x[1]);
        if(!tokens.length)dynamic.add(file+' '+match[1].slice(0,42));
        for(const name of tokens){
          if(!sites.has(name))sites.set(name,new Set());
          sites.get(name).add(file);
        }
      }
    }
  }
}
for(const name of [...new Set([...Object.keys(C.SYNTH_SFX),...Object.keys(C.RECORDED_SFX),...sites.keys()])].sort()){
  const sources=sites.get(name),quiet=name==='click',special=['playerSkill','bodyContact','mukjongKeeper'].includes(name);
  const known=quiet||special||general(name)!=='—';
  const current=special?'전용 분기':general(name);
  const implicit=Object.values(skills).some(s=>C.legacyLaunchCue(s.id,s.mode,s.cls)===name||
    C.legacyHitCue(s.cls,s.branch==='wave'||s.id==='M01')===name)||[...trace.stances.values()].some(d=>d.sound===name)||Object.values(recipes).some(r=>r.asset==='synth:'+name);
  add('AudioEngine',name,quiet?'의도적 무음':'호출 시',current,sources?joinSet(sources):'직접 리터럴 없음',
    quiet?'일반 입력 생략':special?'App.mount':!known?'동적 표현/미등록 조사':implicit?'간접 소비':sources?'조건·scope 미확인':'간접/대체/미사용 확인',
    !known||!implicit&&!special&&!quiet&&!sources?'LEGACY':null);
}
for(const site of dynamic)add('동적 호출',site,'조건 확인','—','소스 탐색','변수 분기 대조','LEGACY');
for(const [phase,name] of Object.entries({turn:'turn',message:'dialogue',supply:'heal',level:'heal',victory:'win',defeat:'lose','sound-test':'boom'}))
  add('UI',phase,'신규 진입',general(name),joinSet(sites.get(name)??[]),'공통 신호');
add('UI','click','의도적 무음','—','AudioEngine.play 즉시 반환','일반 클릭은 신호를 남기지 않음');
for(const phase of ['equip','reward','warning','defend','pause / transition'])
  add('UI',phase,'의미 검토','—','독립 cue 미확인',phase.startsWith('pause')?'루프 정지 우선':'기존 신호와 분리 검토','UI');
section('2~6막 기획 범위 · 정식 1막 분모 제외');
for(const [target,goal] of [['2막 동굴·잠운사','지하수·낙석·사건 종'],['3막 도시·왕궁','마루·생활과 부재'],
  ['4막 해안·대숲','파도·바람·대나무'],['5막 산성·하늘우물','고도·수직 반향'],['6막 무명사','사찰 외부와 내부 문턱·의식']])
  add(target,'bed / 지역 / 의식','후속','—','승인 기획 §2',goal,'FUTURE');

const table=(heads,rows)=>[heads,heads.map(()=> '---'),...rows].map(row=>'| '+row.map(x=>String(x).replaceAll('|','∣').replaceAll('\n',' ')).join(' | ')+' |').join('\n');
const banner='> npm run audit:sfx 로 생성. 직접 수정하지 않는다. [운영 절차](WORLD_3D_SFX_SOP.ko.md) · [승인 기획](WORLD_3D_SOUND_DESIGN_NOTES.ko.md)';
const coverage=[
  '# SFX 1.0 · Coverage Matrix',banner,
  '[Phase 2 개발 목록](WORLD_3D_SFX_PHASE2_BACKLOG.ko.md) · '+all.length+'행, 활성 '+Object.keys(profiles).length+'종, 패시브 '+trace.passive.size+'종, 장비 '+C.EQUIPMENT_ITEMS.length+'종 / 효과 '+effects.size+'종.',
  '기예의 등록된 ID·phase '+checked.size+'쌍. flight를 세 상태로 펼친 뒤 격리 시연에서 해석한 고유 키 '+trace.receipts.size+'개, 재생 시작 또는 루프 제어 '+trace.started.size+'개. 미시작 '+joinSet([...trace.receipts].filter(x=>!trace.started.has(x)))+'. 자동 발사는 별도 관측 '+joinSet(trace.automatic)+'.',
  '무음인 시연 엔진에서 발행을 관찰한 뒤 같은 player와 Web Audio 대역으로 재생 제어를 검사했다. 실제 청취나 전 장 연결 수락을 뜻하지 않는다. 발동 조건과 장면별 미확인은 표에 남긴다. 일반음의 / 뒤는 합성 fallback이다.',
  ...titles.flatMap(({name,rows})=>['## '+name,table(['대상','사건 / phase','적용','현재 원천 · Recipe','근거','진단 / 무음 사유','인계'],rows)]),
  '## 실파일 · 기존 고지와 처리 정보의 위치',table(['ID','파일','B','용도','출처·가공 고지'],files)
].join('\n\n')+'\n';
function joinSet(s){return [...s].sort().join(', ')||'없음';}
const backlog=[
  '# SFX 1.0 · Phase 2 개발 필요 목록',banner,
  '동일 작업은 한 번만 개발한다. [사건별 표](WORLD_3D_SFX_COVERAGE.ko.md)에서 SFX-ID를 검색하면 적용 대상과 현재 경로를 역추적할 수 있다. P1은 사건 판독·중복·연결, P2는 구분·공간·정리, P3는 후속 막 편입 시 검토다. OBS는 구현 필요성을 먼저 판별한다.',
  '전 행 공통 권리 조건은 재사용 시 manifest와 가공·귀속 고지 유지, 신규 원천은 상업 게임 배포와 편집 허용 근거 및 저자·URL·라이선스 기록이다. 묵종·활시위·방울 승인본을 보존한다. 기술 검수 후 장치 청취를 별도로 진행한다.',
  table(['ID','순위','대상 / 사건','현재 요약','목표','조치','재사용 후보','완료 조건'],
    [...work.keys()].sort((a,b)=>needs[a][0].localeCompare(needs[b][0])||a.localeCompare(b)).map(id=>{
      const [priority,what,goal,action,reuse,done]=needs[id],{events,sources}=work.get(id);
      return ['SFX-'+id,priority,what+' ('+events.length+'행)',joinSet(sources),goal,action,reuse,done];
    })),
  '## 사건 색인',...[...work.keys()].sort().flatMap(id=>['### SFX-'+id,work.get(id).events.join(' / ')])
].join('\n\n')+'\n';
for(const [name,content] of [['COVERAGE',coverage],['PHASE2_BACKLOG',backlog]]){
  const file='game/docs/topview/WORLD_3D_SFX_'+name+'.ko.md';
  if(process.argv.includes('--check')){
    if(await readFile(file,'utf8')!==content)throw Error('Out of date: '+file+' · npm run audit:sfx');
  }else await writeFile(file,content);
}
console.log({recordings:files.length,registered:checked.size,emitted:trace.receipts.size,started:trace.started.size,rows:all.length,packages:work.size});
