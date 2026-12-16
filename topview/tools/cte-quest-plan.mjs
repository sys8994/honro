import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
export {buildQuestPlan} from '../src/cte/campaign-quest.mjs';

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
  return {contract,chapter,path,witnessCompletion:narrative.scenes['1.events.witness']?.[0]?.[2]?.storyId,settle,ritualClass:context.HonroMission.WATER_RITUAL_CLASS,
    protectionTurns:context.HonroMission.FINALE_TURNS};
}
