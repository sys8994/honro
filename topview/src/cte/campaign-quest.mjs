import {cteBounds,validateCteLocation} from './map.mjs';
import {canReadQuestType} from './quest-guidance.mjs';
import {campaignQuestConditions,compileQuestPlan,journeyQuestPlan} from './quest-progress.mjs';

export function buildQuestPlan(stage,map,source) {
  const {contract,chapter,path,witnessCompletion,settle,ritualClass,protectionTurns}=source;
  const fail=message=>{throw Error(`CTE ${stage}장 / ${path} · ${message}`);};
  if(contract.objective==='act2'){
    const steps=chapter.initialState?.honroAct2Steps??contract.steps;
    return journeyQuestPlan(steps,id=>!!(map.anchors[id]?.surfaceId??map.actorSites[id]?.surfaceId),`CTE ${stage}장 / campaign.json`);
  }
  const socket=id=>map.placements[id]??(map.anchors[id]?id:undefined);
  const actors=chapter.units.map(u=>({...u,name:map.actorSites[u.id]?.name??u.name,socket:socket(u.id),support:map.actorSites[u.id]?.surfaceId}));
  const markers=chapter.markers.map(m=>({...m,socket:socket(m.id),
    ...(stage===5&&m.action==='ritual'?{actionName:'물길 비틀기',areaName:'물길진',performer:chapter.units.find(u=>u.side===0&&u.cls===ritualClass)?.name??'담허'}:{})}));
  const objects=chapter.terrains.filter(t=>(t.properties?.honroSeal||t.properties?.honroBinding)&&
    t.breakable&&t.properties.hp>0&&t.properties.maxHp>0).map(t=>({
      id:t.id,name:map.actorSites[t.id]?.name??(t.id.startsWith('bier-knot-')?'상여 결박 '+(Number(t.id.at(-1))+1):t.name),
      seal:!!t.properties.honroSeal,socket:socket(t.id)
    }));
  const witness=stage===1&&chapter.events.find(e=>e.id==='witness');
  if(stage===1){
    if(!witness||!witnessCompletion||!actors.some(u=>u.id==='npc-woodcutter'))fail('witness · 자동 증언 사건 또는 나무꾼 배우 누락');
    const exit=map.anchors.exit,mark=markers.find(m=>m.type==='exit'),site=map.anchors[mark?.socket];
    if(!site||exit.x!==site.x||exit.y!==site.y||exit.surfaceId!==site.surfaceId)fail('exit · 진입 마커와 출구 소켓이 다릅니다.');
  }
  const action=(key,count,missing)=>{
    const rows=markers.filter(m=>m.action===key);
    if(rows.length!==count)fail(key+' · '+missing);
    return rows;
  };
  const countSeals=count=>{
    if(objects.filter(t=>t.seal).length!==count)fail('binding · 실제 파괴 대상은 '+count+'개여야 합니다.');
  };
  switch(contract.objective){
    case 'ledger':
      action('ledger',1,'실제 확인 대상은 하나여야 합니다.');
      break;
    case 'seals':{
      const [ritual]=action('ritual',1,'실제 의식 터는 한 곳이어야 합니다.');
      if(ritual.id!=='receiver-5'||ritual.requiredClass!==ritualClass)fail('ritual · 유지 판정과 동일한 의식 담당자가 필요합니다: '+ritualClass);
      countSeals(1);
      if(!objects.some(t=>t.id==='cliff-cleat'&&t.seal))fail('cliff-cleat · 실제 유지 판정의 파괴 대상이 없습니다.');
      break;
    }
    case 'rescue3':{
      const rescue=action('rescue',3,'판정 대상 주민은 3명이어야 합니다.');
      const residents=Object.keys(map.actorSites).filter(id=>map.actorSites[id].role==='rescue');
      const targets=new Set(rescue.map(m=>m.target));
      if(targets.size!==3)fail('rescue · 서로 다른 세 주민이 필요합니다. 중복: '+rescue.map(m=>m.target).join(', '));
      if(residents.length!==targets.size||residents.some(id=>!targets.has(id)))
        fail('rescue · 구조 배우 목록과 목표 대상이 다릅니다: '+residents.join(', '));
      break;
    }
    case 'prepare':{
      const receivers=action('receiver',2,'판정 대상 받이진은 2곳이어야 합니다.');
      const sites=receivers.map(m=>map.anchors[m.socket]);
      if(sites.every(Boolean)&&sites[0].surfaceId===sites[1].surfaceId&&Math.hypot(sites[0].x-sites[1].x,sites[0].y-sites[1].y)<.01)
        fail('receiver · 두 설치 판정의 지지 위치가 같습니다.');
      break;
    }
    case 'bierboss':countSeals(2);break;
  }
  const field={actors,markers,objects,anchors:map.anchors,refuge:map.refuge,labels:{exit:stage===1?'고개 끝 능선':undefined},
    approach:map.approach?.event,
    events:[...(witness?[{id:witness.id,name:actors.find(u=>u.id==='npc-woodcutter').name,socket:witness.id,radius:map.campaignPlacement.triggerRadii.witness??2.4,
      completion:witnessCompletion}]:[]),
      ...(map.approach?[{id:map.approach.event,name:map.approach.name,note:map.approach.note,socket:map.approach.anchor,radius:map.approach.radius,completion:'event:'+map.approach.event}]:[])]};
  let phases;
  try{phases=campaignQuestConditions(map.questDestination?{...contract,destination:map.questDestination}:contract,field,settle,protectionTurns);}
  catch(error){fail(error.message);}
  const prefix=`CTE ${stage}장 / ${path} / campaign.json`;
  return compileQuestPlan(phases,field,prefix,canReadQuestType);
}

export function campaignMapStage(source){
  const campaign=source.campaign;
  if(campaign?.mode==='campaign'||Object.hasOwn(campaign??{},'goal')||Object.hasOwn(campaign??{},'questSites')||
    /^act1-\d{2}(?:-|$)/.test(source.mapId)||source.locations?.some(row=>/^rest-site-act1-\d{2}$/.test(row.id)))
    return campaign?.stage??0;
  return null;
}

// Linked stages retain their victory rules. Independently placeable targets
// can refer to an HMAP location. Others are coupled to actors, props or routes.
export function editableQuestTargets(source){
  const {contract,chapter}=source;
  if(contract.objective==='rescue3')return chapter.markers.filter(m=>m.action==='rescue')
    .map(m=>({id:m.target,name:m.label,type:'구조',kind:'actor'}));
  const action=({prepare:'receiver',ledger:'ledger'})[contract.objective];
  if(action)return chapter.markers.filter(m=>m.action===action)
    .map(m=>({id:m.id,name:m.label,type:action==='receiver'?'설치':'조사',kind:'marker'}));
  return [];
}

export function bindQuestLocations(source,manifest,rules){
  const {goal,questSites}=source.campaign??{};
  if(goal===undefined&&questSites===undefined)return manifest;
  const fail=(id,message)=>{throw Error(`CTE ${manifest.stage}장 / ${source.mapId} / ${id} · ${message}`);};
  const anchors={...manifest.anchors},placements={...manifest.placements},actorSites={...manifest.actorSites};
  const bind=id=>{
    const site=source.locations.find(row=>row.id===id);
    if(typeof site?.name!=='string'||!site.name.trim())fail(id,'공개 이름이 있는 실제 지도 위치가 필요합니다.');
    validateCteLocation(site,cteBounds(source).terrainBounds);
    const {x,y,width,height}=site.rect,idOfAnchor='quest-site-'+id;
    if(Object.hasOwn(manifest.anchors,idOfAnchor))fail(id,'이미 쓰는 캠페인 소켓 ID입니다.');
    anchors[idOfAnchor]={xy:[x+width/2,y+height/2],...(site.surfaceId?{surfaceId:site.surfaceId}:{})};
    return {anchor:idOfAnchor,name:site.name};
  };
  let questDestination;
  if(goal!==undefined){
    const id=goal?.id;
    if(!id||!/^[a-z][a-z0-9-]*$/.test(id)||id==='witness')fail(id??'goal','고유한 영문 목표 ID를 지정하세요.');
    if(goal.type!=='arrival'||rules.contract.objective!=='arrival')
      fail(id,'등록되지 않았거나 이 캠페인 판정과 맞지 않는 목표 유형: '+goal.type);
    const target=bind(goal.target);
    questDestination={id:target.anchor,stepId:id,name:target.name};
  }
  if(questSites!==undefined){
    if(!questSites||typeof questSites!=='object'||Array.isArray(questSites))fail('questSites','목표 대상 ID와 위치 ID의 목록이 필요합니다.');
    const editable=editableQuestTargets(rules);
    for(const [id,location] of Object.entries(questSites)){
      const target=editable.find(row=>row.id===id);
      if(!target)fail(id,'이 캠페인에서 위치를 연결할 수 있는 판정 대상이 아닙니다.');
      const {anchor}=bind(location);
      placements[id]=anchor;
      if(target.kind==='actor')actorSites[id]={...actorSites[id],site:anchor};
    }
  }
  return {...manifest,anchors,placements,actorSites,...(questDestination&&{questDestination})};
}
