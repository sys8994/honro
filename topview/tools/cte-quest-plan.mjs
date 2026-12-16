import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {canReadQuestType} from '../src/cte/quest-guidance.mjs';
import {campaignQuestConditions,compileQuestPlan} from '../src/cte/quest-progress.mjs';

const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const json=path=>read(path).then(JSON.parse);

export async function questSource(stage) {
  const [contracts,index,narrativeAuthor,narrative,objectives,mission]=await Promise.all([
    json('shared/data/stage-contracts.json'),json('web/manifest.json'),read('shared/runtime/narrative-revision.js'),json('shared/data/narrative-current.json'),
    read('shared/runtime/objectives.js'),read('shared/runtime/mission.js')
  ]);
  const project=await json(index.project);
  const position=project.catalog.findIndex(entry=>entry.metadata.stageId===stage);
  if(position<0)throw Error(`CTE ${stage}장 / ${index.project} · 캠페인 장 원천이 없습니다.`);
  const path=project.stages[position],raw=await json(path);
  // The release loader applies this owner before building quest bodies.
  const context=vm.createContext({});
  for(const runtime of [narrativeAuthor,objectives,mission])vm.runInContext(runtime,context);
  const contract=contracts.find(entry=>entry.id===stage);
  if(!contract)throw Error(`CTE ${stage}장 / shared/data/stage-contracts.json · 캠페인 진행 조건이 없습니다.`);
  const chapter=context.HonroNarrativeRevision.author({stages:[raw]}).stages[0];
  const settle=context.HonroObjectives.settlement(chapter.initialState,contract).rounds;
  return {contract,chapter,path,narrative,settle,ritualClass:context.HonroMission.WATER_RITUAL_CLASS,
    protectionTurns:context.HonroMission.FINALE_TURNS};
}

export function buildQuestPlan(stage,map,source) {
  const {contract,chapter,path,narrative,settle,ritualClass,protectionTurns}=source;
  const fail=message=>{throw Error(`CTE ${stage}장 / ${path} · ${message}`);};
  const socket=id=>map.placements[id]??(map.anchors[id]?id:undefined);
  const actors=chapter.units.map(u=>({...u,socket:socket(u.id),support:map.actorSites[u.id]?.surfaceId}));
  const markers=chapter.markers.map(m=>({...m,socket:socket(m.id)}));
  const objects=chapter.terrains.filter(t=>(t.properties?.honroSeal||t.properties?.honroBinding)&&
    t.breakable&&t.properties.hp>0&&t.properties.maxHp>0).map(t=>({
      id:t.id,name:t.id.startsWith('bier-knot-')?'상여 결박 '+(Number(t.id.at(-1))+1):t.name,
      seal:!!t.properties.honroSeal,socket:socket(t.id)
    }));
  const witness=stage===1&&chapter.events.find(e=>e.id==='witness');
  const witnessCompletion=stage===1&&narrative.scenes['1.events.witness']?.[0]?.[2]?.storyId;
  if(stage===1){
    if(!witness||!witnessCompletion||!actors.some(u=>u.id==='npc-woodcutter'))fail('witness · 자동 증언 사건 또는 나무꾼 배우 누락');
    const exit=map.anchors.exit,mark=markers.find(m=>m.type==='exit'),site=map.anchors[mark?.socket];
    if(!site||exit.x!==site.x||exit.y!==site.y||exit.surfaceId!==site.surfaceId)fail('exit · 진입 마커와 출구 소켓이 다릅니다.');
  }
  if(contract.objective==='seals'&&markers.filter(m=>m.action==='ritual'&&m.requiredClass===ritualClass).length!==1)
    fail('ritual · 유지 판정과 동일한 의식 담당자가 필요합니다: '+ritualClass);
  if(contract.objective==='rescue3'&&markers.filter(m=>m.action==='rescue').length!==3)fail('rescue · 판정 대상 주민은 3명이어야 합니다.');
  if(contract.objective==='prepare'&&markers.filter(m=>m.action==='receiver').length!==2)fail('receiver · 판정 대상 받이진은 2곳이어야 합니다.');
  if(contract.objective==='bierboss'&&objects.filter(t=>t.seal).length!==2)fail('binding · 판정 대상 상여 결박은 2개여야 합니다.');
  const field={actors,markers,objects,anchors:map.anchors,labels:{exit:stage===1?'고개 끝 능선':undefined},
    events:witness?[{id:witness.id,socket:witness.id,radius:map.campaignPlacement.triggerRadii.witness??2.4,
      completion:witnessCompletion}]:[]};
  let phases;
  try{phases=campaignQuestConditions(contract,field,settle,protectionTurns);}
  catch(error){fail(error.message);}
  const prefix=`CTE ${stage}장 / ${path} / campaign.json`;
  return compileQuestPlan(phases,field,prefix,canReadQuestType);
}
