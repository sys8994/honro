// Campaign condition types shared by the CTE combiner and the battle UI.
// References carry IDs only. Placement and support belong to the battle.
const role = (name, symbol, color) => Object.freeze({name, symbol, color});
export const questRoles = Object.freeze({
  destination:role('도착','◇','#ead097'),
  witness:role('대화','▤','#ead097'),
  object:role('조사','▤','#ead097'),
  ritual:role('의식','✧','#b6deec'),
  hostile:role('제압','◆','#e49a82'),
  destructible:role('파괴','◆','#e49a82'),
  closing:role('닫기','◆','#e49a82'),
  rescue:role('구조','✚','#a7dec7'),
  protect:role('보호','⬟','#a7dec7'),
  blocker:role('차단','×','#e49a82')
});

export const questGlyphs={
  destination:[[0,-1],[1,0],[0,1],[-1,0],[0,-1]],
  witness:[[-1,-.72],[1,-.72],[1,.4],[0,.4],[-.55,1],[-.55,.4],[-1,.4],[-1,-.72]],
  object:[[-.8,-.92],[.65,-.92],[.82,.85],[-.8,.85],[-.8,-.92]],
  ritual:[[0,-1],[.26,-.26],[1,0],[.26,.26],[0,1],[-.26,.26],[-1,0],[-.26,-.26],[0,-1]],
  hostile:[[0,-1],[1,.55],[0,.25],[-1,.55],[0,-1]],
  destructible:[[-.85,-.85],[.85,-.85],[.85,.85],[-.85,.85],[-.85,-.85]],
  closing:[[-.85,-.85],[.85,-.85],[.85,.85],[-.85,.85],[-.85,-.85]],
  rescue:[[0,-1],[0,1],null,[-1,0],[1,0]],
  protect:[[-.85,-.8],[.85,-.8],[.68,.37],[0,1],[-.68,.37],[-.85,-.8]],
  blocker:[[-.65,-.65],[.65,.65],null,[-.65,.65],[.65,-.65]]
};
export function koreanParticle(name, closed, open) {
  const code=name.trim().at(-1)?.charCodeAt(0);
  const ending=code>=0xac00&&code<=0xd7a3?(code-0xac00)%28:0;
  return name+(ending&&!(ending===8&&open==='로')?closed:open);
}

const types = Object.freeze({
  arrival:{ref:'anchor',role:'destination',title:n=>n+' 도착',condition:()=> '동행 한 사람이 도착 범위에 들어가면 완료됩니다.'},
  dialogue:{ref:'event',role:'witness',title:n=>n+'에게 다가가기',condition:()=> '가까이 가면 대화가 시작됩니다. 끝까지 들으세요.'},
  follow:{ref:'event',role:'destination',title:n=>koreanParticle(n,'을','를')+' 따라가기',condition:(n,s)=>s.note},
  collect:{ref:'marker',role:'object',title:n=>n+' 확인',condition:n=>n+' 곁에서 확인하세요.',input:'확인',action:'ledger'},
  ritual:{ref:'marker',role:'ritual',title:(n,s)=>n+'에서 '+(s.actionName||'의식 시작'),condition:(n,s)=>s.performer?koreanParticle(s.performer,'이','가')+' '+(s.areaName??n)+'에 들어가야 합니다.':'의식 담당자가 '+n+'에 들어가야 합니다.',input:'의식 시작',action:'ritual'},
  install:{ref:'marker',role:'ritual',title:n=>n+' 설치',condition:()=> '설치할 터 안에 서고 가까운 위협이 없어야 합니다.',input:'설치',action:'receiver'},
  destroy:{ref:'object',role:'destructible',title:n=>n+' 파괴',condition:()=> '대상의 내구도가 모두 소진되면 완료됩니다.'},
  gate:{ref:'anchor',role:'closing',title:()=>'장승들이 끌어 올리는 돌문을 닫아라',condition:()=>'끄는 장승이 줄에서 떨어져 나갈수록 문이 내려옵니다.'},
  defeat:{ref:'actor',role:'hostile',title:n=>n+' 제압',condition:()=> '표시된 대상이 쓰러지면 완료됩니다.'},
  rescue:{ref:'marker',role:'rescue',title:n=>n+' 구조',condition:n=>n+' 곁에서 구조하세요. 가까운 위협이 구조를 막을 수 있습니다.',input:'구조',action:'rescue'},
  contact:{ref:'actor',role:'rescue',title:n=>n+'에 접근',condition:n=>'동행이 '+n+'에 가까이 가면 접촉이 성립합니다.'},
  escort:{ref:'actor',role:'protect',title:n=>n+' 호송',condition:()=> '호송 대상이 종착지에 도착하고, 그 자리를 위협하는 적이 없어야 합니다.'},
  roundGuard:{ref:'actor',role:'protect',title:n=>n+' 방어',condition:n=>koreanParticle(n,'을','를')+' 지킨 채 방어 라운드를 마치세요.'},
  refuge:{ref:'actor',role:'protect',title:()=>'피란민 대피',condition:()=>'피란민이 모두 화톳불에 닿고, 그 자리를 위협하는 적이 없어야 합니다.'},
  guard:{ref:'actor',role:'protect',title:n=>n+' 보호',condition:n=>koreanParticle(n,'을','를')+' 보호하며 필요한 적 행동 종료 횟수를 채우세요.'},
  wait:{feedbackRole:'protect',title:n=>n||'일행 보호',condition:()=> '일행을 쫓는 적이 없어야 합니다.'},
  cooperation:{feedbackRole:'witness',title:n=>n+'의 협력 기다리기',condition:()=> '협력하는 대화가 끝나면 이어집니다.'},
  withdraw:{ref:'actor',role:'destination',title:n=>n+' 곁으로 철수',condition:n=>'동행 모두 '+n+' 곁에 모이고, 근처에 남은 적이 없어야 합니다.'},
  evacuation:{ref:'anchor',role:'destination',title:n=>koreanParticle(n,'으로','로')+' 대피',condition:(n,s)=>s.safe?s.partyLabel.replace(/이$/,'')+' 모두 '+n+'에 모이고, 가까이 남은 적이 없어야 합니다.':s.partyLabel?s.partyLabel+' '+koreanParticle(n,'을','를')+' 모두 통과해야 합니다.':n+'의 대피 범위에 모두 들어가야 합니다.'}
});

export const ledgerAlly='npc-hwigyeom';
const actor = id => ({kind:'actor',id});
const object = id => ({kind:'object',id});
const marker = id => ({kind:'marker',id});
const anchor = id => ({kind:'anchor',id});
const event = id => ({kind:'event',id});

/** Adapt the active campaign objective and interaction records. Free-order
 * steps share one phase. A condition in a later phase is still compiled. */
export function campaignQuestConditions(stage, field, settlementRounds, protectionTurns) {
  const phases=objectivePhases(stage,field,settlementRounds,protectionTurns);
  return field.approach?[[{id:'approach',type:'follow',ref:event(field.approach)}],...phases]:phases;
}
function objectivePhases(stage, field, settlementRounds, protectionTurns) {
  const byAction=action=>(field.markers??[]).filter(m=>m.action===action);
  const seals=(field.objects??[]).filter(t=>t.seal);
  const one=(id,type,ref,options)=>({id,type,ref,...options});
  const place=(id,name)=>({name,destination:anchor(id)});
  const breakSeals=()=>seals.map(t=>one(t.id,'destroy',object(t.id)));
  const after=stages=>settlementRounds?[...stages,[one('settle','wait',undefined,
    {count:settlementRounds,protect:stage.objective==='rescue3'?byAction('rescue').map(m=>actor(m.target)):undefined})]]:stages;
  switch(stage.objective){
    case 'arrival':{
      const {id='exit',stepId='exit',name=field.labels?.exit}=stage.destination??{};
      const reach=[one(stepId,'arrival',anchor(id),{name})];
      return field.events.some(e=>e.id==='witness')
        ? [[one('witness','dialogue',event('witness'))],reach] : [reach];
    }
    case 'overwatch':return [[one('procession','escort',actor('objective'),place('exit','장례 상여 나루'))]];
    // PACE 1: the ledger is information, not victory. Bring it back to
    // Hwigyeom with the pursuit shaken off (no extra settle wait).
    case 'ledger':return [byAction('ledger').map(m=>one(m.id,'collect',marker(m.id))),
      [one('withdraw','withdraw',actor(ledgerAlly),{name:'휘겸'})]];
    case 'defend':if(field.refuge)return [[one('refuge','refuge',actor('objective'),{...place(field.refuge.fire,'화톳불'),count:Object.keys(field.refuge.people).length})]];
      return [[one('protect','roundGuard',actor('objective'),{count:Math.max(1,(stage.holdRounds||6)-1)})]];
    case 'seals':return after([byAction('ritual').map(m=>one(m.id,'ritual',marker(m.id))),breakSeals()]);
    // Which of the posts down there has walked is found out, not pointed at.
    case 'rescue':return [[
      one('litter-contact','contact',actor('objective')),
      one('warden','defeat',actor('midboss-stage6'),{after:'litter-contact',seen:'midboss-stage6-seen'}),
      one('litter-escort','escort',actor('objective'),{...place('exit','북문 쉼터'),bearer:actor('ally-ropeguard'),after:'litter-contact'})
    ]];
    case 'rescue3':return after([byAction('rescue').map(m=>one(m.id,'rescue',marker(m.id)))]);
    case 'gate':return [[one('door','gate',anchor('gate-door'),{name:'돌문'})]];
    case 'prepare':return after([byAction('receiver').map(m=>one(m.id,'install',marker(m.id)))]);
    case 'sodan':return [
      [one('binding','destroy',object('sodan-binding'))],
      [one('cooperation','cooperation',undefined,{name:'소단'})],
      [one('protect','guard',actor('boss'),{count:protectionTurns})],
      [one('evacuate','evacuation',anchor('withdrawal'),{name:'고개 어귀',protect:[actor('boss')],count:4,partyLabel:'동행 셋과 소단이',safe:true})]
    ];
    default:throw Error('등록되지 않은 캠페인 목표 유형 '+stage.objective);
  }
}

// Act 2 authors its own steps. The plan keeps their order, words and places;
// whether one is done is asked of the journey itself.
const journeyRole={interact:'object',rescue:'rescue',hold:'protect',reach:'destination',escort:'protect',destroy:'destructible',defeat:'hostile',clear:'hostile',when:'object'};
// What ends a step, when its chapter has no words of its own for it. Read at
// display, so that rewording it never retires a battle in progress.
export function journeyCondition(s){
  switch(s.kind){
    case 'reach':return types.arrival.condition(s.label,s);
    case 'defeat':return types.defeat.condition(s.label,s);
    case 'destroy':return types.destroy.condition(s.label,s);
    case 'escort':return '함께 가는 사람들이 모두 도착하면 완료됩니다.';
    case 'hold':return '가까이 온 적을 막으며 라운드를 채우세요.';
    case 'rescue':return s.spirit?'소단은 바로 혼을 떼어냅니다. 다른 동행은 붙은 혼을 먼저 제압하세요.':types.rescue.condition(s.label,s);
    default:return '';
  }
}
export function journeyQuestPlan(steps,placed,prefix){
  const fail=(id,message)=>{throw Error(prefix+' / '+id+' · '+message);};
  const phases=[];
  let group;
  for(const s of steps){
    if(s.optional)continue;
    const role=s.role??journeyRole[s.kind],title=s.title??s.label,sited=s.kind!=='clear'&&!s.nowhere;
    if(!role||!questRoles[role])fail(s.id,'미등록 목표 유형 '+s.kind);
    if(!title?.trim())fail(s.id,'공개 이름이 필요합니다.');
    const sites=[s.at??[]].flat();
    if(sited&&!sites.length&&!placed(s.id)&&!placed(s.target))fail(s.id,'지지면이 있는 소켓이 필요합니다.');
    for(const id of sites)if(!placed(id))fail(s.id,'지지면이 있는 소켓이 필요합니다: '+id);
    if(s.kind==='hold'&&!(s.rounds>0))fail(s.id,'양의 실제 진행 수치가 필요합니다.');
    const row={id:s.id,type:'journey',ref:sited?{kind:'marker',id:s.id}:undefined,title,condition:s.hint??'',
      role,feedbackRole:role,name:s.label,input:['interact','rescue'].includes(s.kind)?s.verb??'살피기':undefined,
      requiredClass:s.requiredClass,target:s.target,reach:['reach','escort'].includes(s.kind)?s.radius??3.2:undefined};
    if(s.parallelGroup&&s.parallelGroup===group)phases.at(-1).push(row);else phases.push([row]);
    group=s.parallelGroup;
  }
  if(!phases.length)fail('progress','진행 단계가 없습니다.');
  return phases;
}

/** Resolve a typed condition against the sources that actually own placement. */
export function compileQuestPlan(phases, field, prefix='캠페인 목표', canRead) {
  const seen=new Set();
  const fail=(id,message)=>{throw Error(prefix+' / '+id+' · '+message);};
  const resolve=(ref,id)=>{
    const sources={actor:field.actors,marker:field.markers,object:field.objects,event:field.events};
    if(ref?.kind==='anchor'){
      if(!field.anchors[ref.id]?.surfaceId)fail(id,'지지면이 있는 소켓이 필요합니다: '+ref.id);
      return field.labels?.[ref.id];
    }
    const matches=sources[ref?.kind]?.filter(entry=>entry.id===ref.id);
    if(matches?.length>1)fail(id,'판정 대상 ID 중복: '+ref.id);
    const source=matches?.[0];
    if(!source)fail(id,'존재하지 않는 '+ref?.kind+' 참조: '+ref?.id);
    const socket=source.socket;
    if(socket&&!field.anchors[socket]?.surfaceId)fail(id,'유효한 지지면이 없는 참조: '+socket);
    if(!socket&&!source.support&&ref.kind!=='event')fail(id,'판정 대상의 배치 소켓이 없습니다: '+ref.id);
    if(ref.kind==='event'&&(!socket||!source.completion||!(source.radius>0)))fail(id,'사건 영역·범위·완료 사건이 필요합니다: '+ref.id);
    return source;
  };
  if(!Array.isArray(phases)||!phases.length)fail('progress','진행 단계가 없습니다.');
  const distinct=new Map();
  return phases.map((group,index)=>{
    if(!Array.isArray(group)||!group.length)fail('phase '+(index+1),'필수 하위 단계가 비었습니다.');
    return group.map(step=>{
      const {id,type,ref,name,destination,bearer,protect,after,seen:told,count}=step;
      if(typeof id!=='string'||!id||seen.has(id))fail(id,'진행 ID 누락 또는 중복');
      const definition=Object.hasOwn(types,type)?types[type]:null;
      if(!definition||canRead&&!canRead(type))fail(id,'미등록 유형 '+type);
      if(ref?.kind!==definition.ref)fail(id,'실제 '+definition.ref+' 참조가 필요합니다.');
      const source=ref&&resolve(ref,id);
      if(definition.action&&source.action!==definition.action)fail(id,'상호작용 판정과 유형이 다릅니다: '+ref.id);
      if(type==='rescue'){
        const resident=resolve(actor(source.target),id);
        if(!resident.honroCivilian||resident.name!==source.label)fail(id,'구조 표기와 실제 주민이 다릅니다: '+source.target);
      }
      if(['collect','ritual','install','rescue','destroy','defeat'].includes(type)){
        const key=type==='rescue'?source.target:ref.id, used=distinct.get(type)??new Set();
        if(used.has(key))fail(id,'동일 판정 대상 중복: '+key);
        used.add(key);distinct.set(type,used);
      }
      if(type==='defeat'&&(source.side!==1||source.hp<=0))fail(id,'제압 대상이 적 배우가 아닙니다: '+ref.id);
      if(['escort','contact','roundGuard','refuge'].includes(type)&&!source.honroCivilian)fail(id,'보호할 실제 대상이 필요합니다: '+ref.id);
      if(type==='ritual'&&!source.requiredClass)fail(id,'판정에 필요한 의식 담당자가 없습니다.');
      if(type==='escort'&&destination?.kind!=='anchor')fail(id,'호송 종착지가 없습니다.');
      if(destination)resolve(destination,id);
      if(bearer)resolve(bearer,id);
      protect?.forEach(r=>resolve(r,id));
      if(after&&!seen.has(after))fail(id,'선행 단계가 없습니다: '+after);
      if(told!==undefined&&(typeof told!=='string'||!told))fail(id,'목격 사건 ID를 확인하세요.');
      if(['roundGuard','refuge','guard','wait','evacuation'].includes(type)&&!(Number.isInteger(count)&&count>0))fail(id,'양의 실제 진행 수치가 필요합니다.');
      const label=(['escort','refuge'].includes(type)?source.name:name)||(typeof source==='string'?source:source?.name||source?.label);
      if(type!=='wait'&&(typeof label!=='string'||!label.trim()||label==='목표'))fail(id,'공개 이름이 필요합니다.');
      const title=definition.title(label,source??step),condition=definition.condition(label,source??step);
      const feedbackRole=definition.role??definition.feedbackRole;
      if(!title||!condition||!questGlyphs[feedbackRole]?.length||!Object.hasOwn(questRoles,feedbackRole)||(definition.action&&!definition.input))fail(id,'필수 안내 출력이 없습니다.');
      seen.add(id);
      return {id,type,ref,title,condition,role:definition.role,feedbackRole,name:label,
        input:definition.input,requiredClass:source?.requiredClass,destination,destinationName:['escort','refuge'].includes(type)?name:undefined,
        bearer,protect,after,seen:told,count,target:source?.target,eventCompletion:type==='dialogue'?source.completion:undefined};
    });
  });
}
