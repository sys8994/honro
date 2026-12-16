import vm from 'node:vm';
import {stat} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {skillAudioSources} from '../../shared/build.mjs';
import {questFeedbackKinds} from '../src/cte/quest-feedback.mjs';

export function validateQuestFeedbackCues(cues,bank){
  for(const kind of questFeedbackKinds){
    const cue=cues?.[kind];
    if(!cue||!Object.hasOwn(bank,cue.asset)||!(cue.gain>0&&cue.tail>0))
      throw Error('캠페인 안내 음원 / '+kind+' · 기존 오디오 은행의 유효한 단발 음원이 필요합니다.');
  }
}

let checked;
export function validatedQuestCore(){
  return checked??=Promise.all([buildCore({topview:true}),skillAudioSources()]).then(async ([source,bank])=>{
    const context=vm.createContext({});
    vm.runInContext(source,context);
    const cues=context.HONRO_CORE.questGuideCues;
    validateQuestFeedbackCues(cues,bank);
    const assets=new Set(questFeedbackKinds.map(kind=>cues[kind].asset));
    await Promise.all([...assets].map(async id=>{
      const {file}=bank[id];
      const info=await stat(new URL('../../'+file,import.meta.url)).catch(()=>null);
      if(!info?.isFile()||!info.size)throw Error('캠페인 안내 음원 / '+id+' · 승인 음원 파일을 읽을 수 없습니다: '+file);
    }));
    return source;
  });
}
