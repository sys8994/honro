import vm from 'node:vm';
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
  return checked??=Promise.all([buildCore({topview:true}),skillAudioSources()]).then(([source,bank])=>{
    const context=vm.createContext({});
    vm.runInContext(source,context);
    validateQuestFeedbackCues(context.HONRO_CORE.questGuideCues,bank);
    return source;
  });
}
