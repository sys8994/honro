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
  rescue:role('구조','✚','#a7dec7'),
  protect:role('보호','⬟','#a7dec7'),
  blocker:role('차단','×','#e49a82')
});

const types = Object.freeze({
  arrival:{ref:'anchor',role:'destination',title:n=>n+' 도착',condition:'동행 한 사람이 도착 범위에 들어가면 완료됩니다.'},
  dialogue:{ref:'event',role:'witness',title:n=>n+'에게 다가가기',condition:'가까이 가면 대화가 시작됩니다. 증언을 끝까지 들으세요.'},
  collect:{ref:'marker',role:'object',title:n=>n+' 확인',condition:'장부 가까이에서 확인하세요.',input:'장부 확인',action:'ledger'},
  ritual:{ref:'marker',role:'ritual',title:n=>n+'에서 물길 비틀기',condition:'담허가 물길진 안에 서야 합니다.',input:'물길 비틀기',action:'ritual'},
  install:{ref:'marker',role:'ritual',title:n=>n+' 설치',condition:'설치할 터 안에 서고 가까운 위협이 없어야 합니다.',input:'받이진 설치',action:'receiver'},
  destroy:{ref:'object',role:'destructible',title:n=>n+' 파괴',condition:'대상의 내구도가 모두 소진되면 완료됩니다.'},
  defeat:{ref:'actor',role:'hostile',title:n=>n+' 제압',condition:'표시된 대상이 쓰러지면 완료됩니다.'},
  rescue:{ref:'marker',role:'rescue',title:n=>n+' 구조',condition:'주민 곁에서 구조하세요. 가까운 위협이 구조를 막을 수 있습니다.',input:'구조',action:'rescue'},
  contact:{ref:'actor',role:'rescue',title:n=>n+'에게 다가가기',condition:'동행이 운반대에 가까이 가면 접촉이 성립합니다.'},
  escort:{ref:'actor',role:'protect',title:n=>n+' 호송',condition:'운반 대상이 종착지에 도착하면 완료됩니다.'},
  roundGuard:{ref:'actor',role:'protect',title:n=>n+' 방어',condition:'피란문을 지킨 채 방어 라운드를 마치세요.'},
  guard:{ref:'actor',role:'protect',title:n=>n+' 보호',condition:'대상을 보호하며 필요한 적 행동 종료 횟수를 채우세요.'},
  wait:{title:n=>n||'일행 보호',condition:'필요한 적 행동이 모두 끝날 때까지 일행을 보호하세요.'},
  cooperation:{title:n=>n+'의 협력 기다리기',condition:'바깥 주박이 풀렸습니다. 소단이 힘을 맡기는 대화가 끝나면 이어집니다.'},
  evacuation:{ref:'anchor',role:'destination',title:n=>n+'으로 대피',condition:'동행 셋과 소단이 모두 외문을 통과해야 합니다.'}
});

const actor = id => ({kind:'actor',id});
const object = id => ({kind:'object',id});
const marker = id => ({kind:'marker',id});
const anchor = id => ({kind:'anchor',id});
const event = id => ({kind:'event',id});

/** Adapt the active campaign objective and interaction records. Free-order
 * steps share one phase. A condition in a later phase is still compiled. */
export function campaignQuestConditions(stage, field, settlementRounds, protectionTurns) {
  const byAction=action=>(field.markers??[]).filter(m=>m.action===action);
  const seals=(field.objects??[]).filter(t=>t.seal);
  const one=(id,type,ref,options)=>({id,type,ref,...options});
  const place=(id,name)=>({name,destination:anchor(id)});
  const breakSeals=()=>seals.map(t=>one(t.id,'destroy',object(t.id)));
  const after=stages=>settlementRounds?[...stages,[one('settle','wait',undefined,
    {count:settlementRounds,protect:stage.objective==='rescue3'?byAction('rescue').map(m=>actor(m.target)):undefined})]]:stages;
  switch(stage.objective){
    case 'arrival':{
      const {id='exit',name=field.labels?.exit}=stage.destination??{};
      const reach=[one('exit','arrival',anchor(id),{name})];
      return field.events.some(e=>e.id==='witness')
        ? [[one('witness','dialogue',event('witness'),{name:'나무꾼'})],reach] : [reach];
    }
    case 'overwatch':return [[one('procession','escort',actor('objective'),place('exit','장례 상여 나루'))]];
    case 'ledger':return after([byAction('ledger').map(m=>one(m.id,'collect',marker(m.id)))]);
    case 'defend':return [[one('protect','roundGuard',actor('objective'),{count:Math.max(1,(stage.holdRounds||6)-1)})]];
    case 'seals':return after([byAction('ritual').map(m=>one(m.id,'ritual',marker(m.id))),breakSeals()]);
    case 'rescue':return [[
      one('warden','defeat',actor('midboss-stage6')),
      one('litter-contact','contact',actor('objective')),
      one('litter-escort','escort',actor('objective'),{...place('exit','북문 쉼터'),bearer:actor('ally-ropeguard'),after:'litter-contact'})
    ]];
    case 'rescue3':return after([byAction('rescue').map(m=>one(m.id,'rescue',marker(m.id)))]);
    case 'bierboss':return after([breakSeals(),[one('bier','defeat',actor('boss'))]]);
    case 'prepare':return after([byAction('receiver').map(m=>one(m.id,'install',marker(m.id)))]);
    case 'sodan':return [
      [one('binding','destroy',object('sodan-binding'))],
      [one('cooperation','cooperation',undefined,{name:'소단'})],
      [one('protect','guard',actor('boss'),{count:protectionTurns})],
      [one('evacuate','evacuation',anchor('exit'),{name:'동쪽 외문',protect:[actor('boss')],count:4})]
    ];
    default:throw Error('등록되지 않은 캠페인 목표 유형 '+stage.objective);
  }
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
    const source=sources[ref?.kind]?.find(entry=>entry.id===ref.id);
    if(!source)fail(id,'존재하지 않는 '+ref?.kind+' 참조: '+ref?.id);
    const socket=source.socket;
    if(socket&&!field.anchors[socket]?.surfaceId)fail(id,'유효한 지지면이 없는 참조: '+socket);
    if(!socket&&!source.support&&ref.kind!=='event')fail(id,'판정 대상의 배치 소켓이 없습니다: '+ref.id);
    if(ref.kind==='event'&&(!socket||!source.completion||!(source.radius>0)))fail(id,'사건 영역·범위·완료 사건이 필요합니다: '+ref.id);
    return source;
  };
  if(!Array.isArray(phases)||!phases.length)fail('progress','진행 단계가 없습니다.');
  return phases.map((group,index)=>{
    if(!Array.isArray(group)||!group.length)fail('phase '+(index+1),'필수 하위 단계가 비었습니다.');
    return group.map(step=>{
      const {id,type,ref,name,destination,bearer,protect,after,count}=step;
      if(typeof id!=='string'||!id||seen.has(id))fail(id,'진행 ID 누락 또는 중복');
      const definition=Object.hasOwn(types,type)?types[type]:null;
      if(!definition||canRead&&!canRead(type))fail(id,'미등록 유형 '+type);
      if(ref?.kind!==definition.ref)fail(id,'실제 '+definition.ref+' 참조가 필요합니다.');
      const source=ref&&resolve(ref,id);
      if(definition.action&&source.action!==definition.action)fail(id,'상호작용 판정과 유형이 다릅니다: '+ref.id);
      if(type==='rescue')resolve(actor(source.target),id);
      if(type==='ritual'&&!source.requiredClass)fail(id,'판정에 필요한 의식 담당자가 없습니다.');
      if(type==='escort'&&destination?.kind!=='anchor')fail(id,'호송 종착지가 없습니다.');
      if(destination)resolve(destination,id);
      if(bearer)resolve(bearer,id);
      protect?.forEach(r=>resolve(r,id));
      if(after&&!seen.has(after))fail(id,'선행 단계가 없습니다: '+after);
      if(['roundGuard','guard','wait','evacuation'].includes(type)&&!(Number.isInteger(count)&&count>0))fail(id,'양의 실제 진행 수치가 필요합니다.');
      const label=(type==='escort'?source.name:name)||(typeof source==='string'?source:source?.name||source?.label);
      if(type!=='wait'&&(typeof label!=='string'||!label.trim()||label==='목표'))fail(id,'공개 이름이 필요합니다.');
      const title=definition.title(label);
      if(!title||!definition.condition||(ref&&!Object.hasOwn(questRoles,definition.role))||(definition.action&&!definition.input))fail(id,'필수 안내 출력이 없습니다.');
      seen.add(id);
      return {id,type,ref,title,condition:definition.condition,role:definition.role,name:label,
        input:definition.input,requiredClass:source?.requiredClass,destination,destinationName:type==='escort'?name:undefined,
        bearer,protect,after,count,target:source?.target,eventCompletion:type==='dialogue'?source.completion:undefined};
    });
  });
}
