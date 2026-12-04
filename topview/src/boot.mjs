const cteEditorTest=document.documentElement.hasAttribute('data-honro-editor-playtest');
const ui3b=!cteEditorTest;
const storageKey=key=>cteEditorTest?`honro-cte-editor-test:${key}`:key;
const profileKey=storageKey('honro-topview-1-profile-v1');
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
    canvasFonts.set(key,`${weight} ${size} ${style.getPropertyValue('--type-serif').trim()||'serif'}`);
  }
  return canvasFonts.get(key);
}
globalThis.HonroTopview={cteEditorTest,cteCampaign:!cteEditorTest,world3d:true,ui3b,profileKey,storageKey,canvasFont};
try {
  if(!cteEditorTest&&(!location.pathname.endsWith('/')||location.search)){
    document.getElementById('app').textContent='혼로는 정식 게임 주소에서 실행할 수 있습니다.';
    throw Error('Invalid HONRO entry address');
  }
  const response=await fetch(new URL('../generated/native.json',import.meta.url));
  if(!response.ok)throw Error('데모 빌드가 필요합니다. node topview/build.mjs');
  const {modules,styles}=await response.json();
  document.documentElement.dataset.honroUi='';
  const uiStyles=['topview/ui.css','topview/maintenance.css'];
  if(ui3b)uiStyles.push('topview/ui3b.css','topview/panel-art.css');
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
  const ui=import('./ui-shell.mjs');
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
