const params=new URLSearchParams(location.search);
const review=document.documentElement.hasAttribute('data-honro-world3d');
const terrainLab=!review&&params.get('field')==='terrain-lab';
const cteLab=!review&&params.get('field')==='cte-lab';
const cteEditorTest=!review&&params.get('field')==='cte-editor-test';
const planarReview=!review&&!terrainLab&&!cteLab&&!cteEditorTest&&params.get('view')==='xy';
const world3d=!terrainLab&&!planarReview;
const ui3b=world3d&&!review&&!cteLab&&!cteEditorTest&&params.get('ui')==='3b';
if(ui3b){
  document.documentElement.dataset.ui3b='';
  document.querySelector('meta[name="viewport"]')?.setAttribute('content','width=device-width,initial-scale=1,viewport-fit=cover');
}
// Only the independently packaged preview stamps a revision into the entry.
const aim3dRevision=document.querySelector('meta[name="honro-aim3d-revision"]')?.content;
const storageKey=key=>cteEditorTest?`honro-cte-editor-test:${key}`
  :cteLab?`honro-cte1-lab:${key}`:ui3b?`honro-ui3b:${key}`:aim3dRevision?`honro-aim3d-20261201:${key}`:key;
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
globalThis.HonroTopview={terrainLab,cteLab,cteEditorTest,world3d,review,ui3b,profileKey,storageKey,aim3dRevision,canvasFont};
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
