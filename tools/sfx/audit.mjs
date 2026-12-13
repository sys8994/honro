import assert from 'node:assert/strict';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {act1Cutscenes} from '../../topview/src/act1-cutscenes.mjs';
import {C} from '../../topview/tests/skill-preview-fixture.mjs';
import {inventory,signature} from './registry-check.mjs';
import {observe} from './trace.mjs';
import {campaign} from './campaign.mjs';
import {receipt,identityIssues,required} from './review.mjs';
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
const identity=identityIssues(C);
const code=async file=>readFile(file,'utf8');
const engine=await code('shared/engine/src/engine.ts'),main=await code('shared/runtime/main.js');
const gear=await code('shared/engine/src/equipmentCombat.ts'),eq=await code('shared/runtime/equipment-state.js');
const player=await code('shared/engine/src/skillAudioPlayer.ts');
const describe=cue=>cue?cue.asset+' · '+[cue.eq,cue.hz&&Math.round(cue.hz)+'Hz','×'+(+((cue.rate??1).toFixed(3))),cue.tail&&+cue.tail.toFixed(3)+'s'].filter(Boolean).join(' '):'없음';
const linked=main.includes('.event(ev.skillAudio)')&&player.includes('(cue.rate??1)*rates');
const chargeShapes=new Set(C.CLASS_IDS.map(cls=>C.chargeTone(C.baseSkill(cls)).eq));
section('기예 · 경지 4, 충전 0.5 기준의 유효 Recipe');
const sharing=new Map();
for(const [id,p] of Object.entries(profiles))for(const phase of Object.keys(p.events)){
  const cue=C.skillAudioCue({skill:id,phase,rank:4,strength:.5});
  const key=signature(cue);
  if(!sharing.has(key))sharing.set(key,[]);
  sharing.get(key).push(id+'.'+phase);
}
const workFor={bow:'BOW',qi:'QI',stake:'QI',gourd:'JAR',sword:'STEEL',blade:'STEEL',spirit:'SPIRIT'};
for(const id of Object.keys(profiles).sort()){
  const p=profiles[id],target=skillName(id)+' · '+p.branch,mode=skills[id].mode;
  const charge=C.CHARGE_RECIPES[p.charge];
  const tone=C.chargeTone(id,.5),phase=C.gesturePhase(id);
  add(target,'charge / hold / cancel','입력 시',charge.attack+' → '+charge.loop+' · '+(tone.eq??'원본')+' ×'+tone.rate,
    'beginCharge → player · 40ms 겹침, 취소 20ms','시위는 고정. 다른 충전은 기예 계통별 결',
    !(chargeShapes.size===4&&player.includes('chargeTone(skill')&&main.includes('startCharge'))&&'CHARGE');
  if(identity.has(id))add(target,'고유 동작','개별성','—',phase,'경지·충전·중복 확인',workFor[p.family]);
  for(const [name,r] of Object.entries(p.events)){
    const cue=C.skillAudioCue({skill:id,phase:name,rank:4,strength:.5});
    const peers=sharing.get(signature(cue));
    const single=r.policy==='single';
    const family=single&&p.family==='spirit'?'방울 고정':single?'본체 1회':name==='flight'?'대표 비행 하나':
      name===phase?'고유 동작':peers.length>1?'물성·동작 공유 ×'+peers.length:'개별';
    const source=describe(cue)+' · '+r.recipe+' / '+r.policy+' p'+r.priority;
    for(const suffix of name==='flight'?['.start','.update','.stop']:['']){
      const key=id+'.'+name+suffix,proof=receipt(trace,key);
      add(target,name+suffix,'조건 성립 시',source,proof??'개별 시작 미확인',
        family+(cue.mergeContact?' · 본체 접촉 병합':''),!(linked&&proof)&&'OBS');
    }
  }
  for(const [phase,why] of Object.entries(p.quiet??{}))
    add(target,phase,'의도적 무음','—',trace.quiet.has(id+'.'+phase)?'발행→무음':'정책',why);
  for(const phase of required(p,mode))
    add(target,phase,'필수','—','동작 '+mode,'경로 누락',phase==='flight'?'AIR':workFor[p.family]);
  if(!p.events.flight&&!required(p,mode).includes('flight'))
    add(target,'flight.start/update/stop','비해당','—','연속 투사체 없음','준비·검격·신체 이동 또는 즉시 전개');
  if(p.branch==='curse'){
    const permanent=id==='O09';
    add(target,'status-end',permanent?'의도적 무음':'실제 만료',permanent?'—':C.ACCENTS.unseal?.asset,
      permanent?'전향 유지':'tickCurses','시작과 구별',!permanent&&!(engine.includes("actorSound(u,'unseal'")&&trace.controlled.has('unseal'))&&'SPIRIT');
  }
  if(p.branch==='summon'){
    const action={O11:'O11',O12:'O12',O13:'heal',O14:'bind',O15:'O01'}[id];
    const output=[...trace.automatic].find(k=>k.startsWith(action+'→'));
    const ok=output||action==='heal'&&receipt(trace,id+'.heal')||action==='bind'&&trace.controlled.has(action)&&
      (await code('shared/engine/src/eaterMechanics.ts')).includes("actorSound(u,'bind','O14')");
    add(target,'summon-action','소환 후',output??action,output?'시연 자동 발사':action==='heal'?'범위 수호':'실제 삼킨 대상이 있을 때',
      id==='O15'?'유료 시전 복제 · 방울 생략':'소환자 발동과 구별',!ok&&'SPIRIT');
  }
}
for(const key of trace.unknown)add('미등록 발행',key,'실제 사건','—','시연/조건 검사','등록·무음 결정 누락','OBS');
section('피격 대상 · 공통 물성, 가드와 접촉');
for(const model of ['human','hound','bone','wood','crow','ghost','steel']){
  const a=C.targetCue(model,'distance'),b=C.targetCue(model,'wave'),g=C.targetCue(model,'wave',true);
  add(model,'sharp / heavy / guard','실제 피해',describe(a)+' / '+describe(b)+' / '+describe(g),
    'hurt → soundTarget → targetCue','같은 물성은 진영 무관',!(a.rate!==b.rate&&g.asset===C.IMPACTS.steel.asset&&trace.controlled.has(C.surfaceOf(model)+'.receive'))&&'TARGET');
}
section('공유 전수 대조 · 같은 원천과 같은 처리의 구별');
let group=0;
for(const events of sharing.values()){
  if(events.length<2)continue;
  const [id,phase]=events[0].split('.'),cue=C.skillAudioCue({skill:id,phase,rank:4,strength:.5});
  const same=events.every(k=>k.endsWith('.'+phase));
  const single=cue.policy==='single'&&events.every(k=>C.PLAYER_SKILL_AUDIO[k.split('.')[0]].events[k.split('.')[1]].policy==='single');
  const shared=single||same&&['block','reflect','fracture','launch','heal','depart','pierce','hit','flight'].includes(phase)&&
    events.every(k=>C.gesturePhase(k.split('.')[0])!==phase);
  add('G'+(++group),events.join(' '),'공유 대조',describe(cue),'표준 입력 일치',
    single?'승인 시그니처 또는 같은 폭발 본체':shared?'공통 물성/행동, 개별 동작 별도':'중복 확인',!shared&&workFor[profiles[id].family]);
}
section('태세 · 패시브 · 장비');
for(const [cls,d] of trace.stances){
  assert(C.SYNTH_SFX[d.sound]);
  add(cls,d.id+' '+d.label,'진입',general(d.sound),'stance.available → install','해제 시 의도적 정적');
}
const numeric=new Set(['MP01','MP02','AP02','AP04','SP01','SP02','SP03','OP02']);
for(const [id,{delivered}] of trace.passive){
  const passive=numeric.has(id),signal=C.PASSIVE_SOUNDS[id];
  const ok=passive||(id==='AP01'?[...trace.automatic].some(k=>k.startsWith('A01→')):
    signal&&delivered.has(signal)&&trace.controlled.has(signal));
  add(skillName(id),'passive',passive?'수치·지속':'조건 발동',signal?describe(C.ACCENTS[signal]):id==='AP01'?'추가 시위':'—',
    passive?'기본 동작에 귀속':id==='AP01'?'자동 연사':joinSet(delivered),
    !ok?'발행/재생 확인 필요':passive?'별도 발음 생략':'시연 전달 및 재생 검사',!ok&&'PASS');
}
const effects=new Map(C.EQUIPMENT_EFFECTS.map(x=>[x.effectId,x]));
const linkedEffects=new Map([...(gear+'\n'+engine).matchAll(/actorSound\([^,]+,'(\w+)','(\w+)'\)/g)].map(m=>[m[2],m[1]]));
if(gear.includes("phase:'recoil',model:'ice',skill:'da_heal'"))linkedEffects.set('da_heal','recoil');
for(const id of ['so_land','da_cover'])if(gear.includes("'"+id+"'"))linkedEffects.set(id,linkedEffects.get('gear'));
const modifiers=new Set(['se_recover','hw_life','co_stable','co_wild','co_soul','co_armor','da_reserve','hw_takeoff','so_ground']);
const inherit={se_drop:'A11.block',da_stake:'M11.reflect',da_sky:'M05.burst',da_arc:'M03.burst',
  hw_jump_cost:'S04.landing',hw_guard:'S08.block',hw_blade:'S09.flight.start',so_echo:'O15.summon',co_jump:'jump'};
for(const item of C.EQUIPMENT_ITEMS){
  const e=effects.get(item.effectId),id=item.effectId;
  assert(e||!id,item.itemId);
  const signal=linkedEffects.get(id),silent=!e||modifiers.has(id),inherited=inherit[id];
  const ok=silent||signal&&trace.controlled.has(signal)||inherited&&(inherited==='jump'?general('jump')!=='—':receipt(trace,inherited));
  add(item.itemId+' '+item.name,e?id+' / '+e.targetSkills.join(','):'stat',silent?'수치 보정':'조건 발동',
    signal?describe(C.ACCENTS[signal]):inherited??'—',e?e.summary.slice(0,70):'기본 옵션',
    !ok?'분류 또는 전달 누락':silent?'이중 발음 없음':inherited?'실제 동작에 귀속':'발동 경로 대조 및 재생 검사',!ok&&'GEAR');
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
  const sources=sites.get(name),quiet=name==='click',special=['playerSkill','bodyContact','mukjongKeeper','field'].includes(name);
  const known=quiet||special||general(name)!=='—';
  const current=special?'전용 분기':general(name);
  const implicit=[...trace.stances.values()].some(d=>d.sound===name)||Object.values(recipes).some(r=>r.asset==='synth:'+name)||
    Object.values(act1Cutscenes).some(c=>c.beats.some(b=>b.sound===name));
  add('AudioEngine',name,quiet?'의도적 무음':'호출 시',current,sources?joinSet(sources):'직접 리터럴 없음',
    quiet?'일반 입력 생략':special?'App.mount':!known?'미등록':implicit?'간접 소비':sources?'일반 호출, 기예 scope에서는 Registry 우선':'대체용 · 직접 호출 없음',
    !known&&'LEGACY');
}
const dispatch=new Map([
  ['shared/runtime/main.js ev.name','field / contact / playerSkill / 묵종 분기 후 일반음'],
  ['shared/runtime/story-staging.js step.sound','sodanBell · skip 억제'],
  ['topview/src/cutscene-director.mjs beat.sound','연출표의 방울'],
  ['topview/src/install.mjs stance.sound','태세 정의별 확인']
]);
for(const site of dynamic)add('동적 호출',site,'조건 확인','—','호출부와 등록 대조',dispatch.get(site)??'경로 미확인',!dispatch.has(site)&&'LEGACY');
for(const [phase,name] of Object.entries({turn:'turn',message:'dialogue',supply:'heal',level:'heal',victory:'win',defeat:'lose','sound-test':'boom'}))
  add('UI',phase,'신규 진입',general(name),joinSet(sites.get(name)??[]),'공통 신호');
add('UI','click','의도적 무음','—','AudioEngine.play 즉시 반환','일반 클릭은 신호를 남기지 않음');
for(const [phase,hook] of Object.entries({
  equip:eq.includes("},'equip')")&&main.includes("?'warning':'equip'"),
  reward:eq.includes("},'reward')"),warning:eq.includes("ui?.('warning')"),
  defend:engine.includes("actorSound(u,'defend')")
})){
  const ok=hook&&trace.controlled.has(phase);
  add('UI',phase,'실제 사건',describe(C.ACCENTS[phase]),phase==='defend'?'방어 진입':'저장 결과',ok?'단발 · 일반 클릭 제외':'연결 조사',!ok&&'UI');
}
add('UI','pause / transition','의도적 무음','—','setPaused / stopAll','잔류 루프 정리 우선',!player.includes('if(value)this.stopAll()')&&'UI');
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
  '조건 검사에서 별도로 '+trace.conditional.size+'키를 발행했다. 시연 외 '+[...trace.conditional.keys()].filter(k=>!trace.receipts.has(k)).length+'키. wall·ground·body·arc·low는 3D 전투 고정 장면이다. A99 임계 피해, A07 파괴, O02 관통, O12 조기 접촉, 소환 만료는 계산 경계에 조건을 직접 주입했다.',
  '재생 검사는 실제 player와 Web Audio 대역을 사용했다. 시작·제어와 이미 시작된 본체 병합을 구분한다. 개체·장비는 경로 대조와 팔레트 검사이며 모든 배치의 실청을 뜻하지 않는다. 일반음의 / 뒤는 합성 대체음이다.',
  ...titles.flatMap(({name,rows})=>['## '+name,table(['대상','사건 / phase','적용','현재 원천 · Recipe','근거','진단 / 무음 사유','인계'],rows)]),
  '## 실파일 · 기존 고지와 처리 정보의 위치',table(['ID','파일','B','용도','출처·가공 고지'],files)
].join('\n\n')+'\n';
function joinSet(s){return [...s].sort().join(', ')||'없음';}
const open=[...work.keys()].filter(id=>id!=='FUTURE');
const backlog=[
  '# SFX 1.0 · Phase 2 미해결 항목과 후속 범위',banner,
  '**현행 미해결 '+open.length+'개 작업** · '+open.reduce((n,k)=>n+work.get(k).events.length,0)+'개 행 연결. 아래 P3 후속 막은 별도다. [제작·검수 보고](WORLD_3D_SFX_PHASE2_REPORT.ko.md)에서 청감 인계를 확인한다.',
  '동일 작업은 한 번만 개발한다. [사건별 표](WORLD_3D_SFX_COVERAGE.ko.md)에서 SFX-ID를 검색하면 적용 대상과 현재 경로를 역추적할 수 있다. P1은 사건 판독·중복·연결, P2는 구분·공간·정리, P3는 후속 막 편입 시 검토다. OBS는 구현 필요성을 먼저 판별한다.',
  '전 행 공통 권리 조건은 재사용 시 manifest와 가공·귀속 고지 유지, 신규 원천은 상업 게임 배포와 편집 허용 근거 및 저자·URL·라이선스 기록이다. 묵종·활시위·방울 승인본을 보존한다. 기술 검수 후 장치 청취를 별도로 진행한다.',
  table(['ID','순위','대상 / 사건','현재 요약','목표','조치','재사용 후보','완료 조건'],
    [...work.keys()].sort((a,b)=>needs[a][0].localeCompare(needs[b][0])||a.localeCompare(b)).map(id=>{
      const [priority,what,goal,action,reuse,done]=needs[id],{events,sources}=work.get(id);
      return ['SFX-'+id,priority,what+' ('+events.length+'행)',joinSet(sources),goal,action,reuse,done];
    })),
  '## 현행 검사 결과',table(['범위','대상','미해결 연결','판정 기준'],Object.entries(needs).filter(([k])=>k!=='FUTURE')
    .map(([id,v])=>['SFX-'+id,v[1],work.get(id)?.events.length??0,v[5]])),
  '## 사건 색인',...[...work.keys()].sort().flatMap(id=>['### SFX-'+id,work.get(id).events.join(' / ')])
].join('\n\n')+'\n';
for(const [name,content] of [['COVERAGE',coverage],['PHASE2_BACKLOG',backlog]]){
  const file='game/docs/topview/WORLD_3D_SFX_'+name+'.ko.md';
  if(process.argv.includes('--check')){
    if(await readFile(file,'utf8')!==content)throw Error('Out of date: '+file+' · npm run audit:sfx');
  }else await writeFile(file,content);
}
console.log({recordings:files.length,registered:checked.size,emitted:trace.receipts.size,started:trace.started.size,rows:all.length,open,future:work.get('FUTURE')?.events.length});
if(process.argv.includes('--check')&&open.length)throw Error('Unresolved SFX: '+open.join(', '));
