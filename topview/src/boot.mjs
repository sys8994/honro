import {CTE_PILOT} from './cte/campaign-pilot.mjs';

const params=new URLSearchParams(location.search);
const review=document.documentElement.hasAttribute('data-honro-world3d');
const terrainLab=!review&&params.get('field')==='terrain-lab';
const cteLab=!review&&params.get('field')==='cte-lab';
const cteEditorTest=!review&&params.get('field')==='cte-editor-test';
const ctePilot=!review&&params.get('field')===CTE_PILOT;
const planarReview=!review&&!terrainLab&&!cteLab&&!cteEditorTest&&!ctePilot&&params.get('view')==='xy';
const world3d=!terrainLab&&!planarReview;
// Only the independently packaged preview stamps a revision into the entry.
const aim3dRevision=document.querySelector('meta[name="honro-aim3d-revision"]')?.content;
const ui3b=world3d&&!review&&!cteLab&&!cteEditorTest&&!aim3dRevision;
const ui3bReview=ui3b&&params.get('ui')==='3b';
const cteCampaign=ui3b&&!ctePilot&&!ui3bReview;
if(ui3b){
  document.documentElement.dataset.ui3b='';
  document.querySelector('meta[name="viewport"]')?.setAttribute('content','width=device-width,initial-scale=1,viewport-fit=cover');
}
// Field selection and review storage are independent. The combined address
// opens the CTE field with its own review record.
const namespace=cteEditorTest?'honro-cte-editor-test':cteLab?'honro-cte1-lab'
  :ctePilot?(ui3bReview?'honro-ui3b-cte2-pilot':'honro-cte2-pilot')
  :ui3bReview?'honro-ui3b':aim3dRevision?'honro-aim3d-20261201':null;
const storageKey=key=>namespace?`${namespace}:${key}`:key;
const profileKey=storageKey(review?'honro-yeonmok-world3d-review-v1':
  terrainLab?'honro-terrain-lab-profile-v1':planarReview?'honro-topview-xy-diagnostic-v1':'honro-topview-1-profile-v1');
const canvasFonts=new Map();
let typeWidth,typeHeight;
function canvasFont(role,fallback,weight=500){
  if(!ui3b)return fallback;
  if(typeWidth!==innerWidth||typeHeight!==innerHeight){
    canvasFonts.clear();typeWidth=innerWidth;typeHeight=innerHeight;
  }
  const key=role+':'+weight;
  if(!canvasFonts.has(key)){
    const style=getComputedStyle(document.documentElement);
    const size=style.getPropertyValue('--type-'+role+'-size').trim();
    if(!size)return fallback;
    canvasFonts.set(key,`${weight} ${size} ${style.getPropertyValue('--type-sans').trim()}`);
  }
  return canvasFonts.get(key);
}
globalThis.HonroTopview={terrainLab,cteLab,cteEditorTest,ctePilot,cteCampaign,world3d,review,ui3b,ui3bReview,profileKey,storageKey,aim3dRevision,canvasFont};
try {
  const response=await fetch(new URL('../generated/native.json',import.meta.url));
  if(!response.ok)throw Error('데모 빌드가 필요합니다. node topview/build.mjs');
  const {modules,styles}=await response.json();
  if(world3d)document.documentElement.dataset.honroUi='';
  const uiStyles=world3d?['topview/ui.css','topview/maintenance.css']:[];
  if(ui3b)uiStyles.push('topview/ui3b.css');
  const css=[...styles,...uiStyles].map(file=>new Promise((resolve,reject)=>{
    const link=document.createElement('link');link.rel='stylesheet';link.href=new URL(file,document.baseURI);
    link.onload=resolve;link.onerror=()=>reject(Error(file));document.head.append(link);
  }));
  // Fetch the module graph concurrently while preserving the native evaluation
  // order. Several decorators capture their predecessor at registration time.
  const urls=modules.map(file=>new URL(file,document.baseURI));
  for(const url of urls){
    const link=document.createElement('link');link.rel='modulepreload';link.href=url;
    document.head.append(link);
  }
  document.head.append(document.querySelector('link[href="topview/style.css"]'));
  const ui=world3d?import('./ui-shell.mjs'):null;
  await Promise.all([...css,ui,globalThis.HonroStartup.firstPaint()]);
  globalThis.HonroStartup.progress('소리와 이야기 준비');
  for(const url of urls){
    if(url.pathname.includes('/core.'))globalThis.HonroStartup.progress('전투 규칙 준비');
    if(url.pathname.endsWith('/install.mjs'))globalThis.HonroStartup.progress('여정 연결');
    await import(url);
    if(ui&&url.pathname.endsWith('/install.mjs'))(await ui).bindUi(globalThis.HonroTopview);
  }
  await globalThis.HONRO_APP_READY;
  if(cteEditorTest)await globalThis.HonroApp.launchCteEditorTest();
} catch(error) {
  console.error(error);
  if(cteEditorTest){
    const {reportCtePlaytest}=await import('./cte/editor-playtest.mjs');
    reportCtePlaytest('error',error);
    const message=document.createElement('p');
    message.className='startup-status';
    message.textContent=error.message;
    document.getElementById('app').replaceChildren(message);
  }else globalThis.HonroStartup.failed();
}
