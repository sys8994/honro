// The preview enters the same campaign and practice loaders as the journey.
// Never replace the normal save with a jump to a later battle.
import {actTwoPreview} from './options.mjs';

const destinations=[
  [1,'1장 연목 고갯길'],[2,'2장 강 건너 상여길'],[5,'5장 폭포 틈의 한 발'],
  [10,'10장 소단 — 놓지 못한 밤'],[0,'허공터 · 담허 연폭호'],
];
// A preview of act 2 opens its own published chapters.
function fields(){
  const {campaign}=globalThis.HonroTopview,chapters=actTwoPreview(document.documentElement.dataset.honroPreview)?
    campaign.stages.map(id=>campaign.entry(id)).filter(row=>row.act===2):[];
  return chapters.length?chapters.map(({stage})=>[stage,`${stage}장 ${globalThis.HONRO_CONTENT.stages.find(row=>row.id===stage).name}`]):destinations;
}

export function addFieldPicker(title,app){
  if(title.querySelector('.rb-fields'))return;
  const open=document.createElement('button');
  open.type='button';open.className='rb-fields';open.textContent='전장 선택';
  open.setAttribute('aria-haspopup','dialog');
  open.onclick=()=>{
    if(app.screen!=='title'||app.sceneEntry||globalThis.HonroTopview.titleInputLocked(app))return;
    const list=fields().map(([id,label])=>`<button type="button" data-field="${id}">${label}</button>`).join('');
    app.open(`<h2>디버그 전장</h2><div class="rb-choices">${list}</div>
      <p>장 선택 시 기존 디버그 전투 기록이 교체됩니다.</p>`,'rb-picker');
    for(const button of app.modal.querySelectorAll('[data-field]'))button.onclick=()=>{
      if(app.screen!=='title'||app.modalKind!=='rb-picker')return;
      const id=Number(button.dataset.field);
      app.close();
      if(!app.debugMode)app.setDebugMode(true);
      if(id)app.launch(id);
      else app.startTraining(globalThis.HONRO_CORE.SKILLS.M13.cls,'M13');
    };
  };
  title.append(open);
}