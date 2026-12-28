import {campaign} from './cte/campaign-pilot.mjs';
import {startDss} from './dss-startup.mjs';

const cteEditorTest=document.documentElement.hasAttribute('data-honro-editor-playtest');
// Realtime combat experiment: the game's own title and battle on a page and a storage of its own.
const realtime=document.documentElement.hasAttribute('data-honro-realtime');
// The open world of act 1: the same battle on one map without chapters.
const openworld=document.documentElement.hasAttribute('data-honro-openworld');
const ui3b=!cteEditorTest;
const storageKey=key=>cteEditorTest?`honro-cte-editor-test:${key}`:openworld?`honro-openworld:${key}`:realtime?`honro-realtime:${key}`:key;
const profileKey=storageKey('honro-topview-1-profile-v6');
const previousProfileKey=storageKey('honro-topview-1-profile-v1');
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
globalThis.HonroTopview={campaign,cteEditorTest,realtime,openworld,cteCampaign:!cteEditorTest,world3d:true,ui3b,profileKey,previousProfileKey,storageKey,canvasFont};
let startup;
try {
  if(!cteEditorTest&&!realtime&&(!location.pathname.endsWith('/')||location.search)){
    document.getElementById('app').textContent='혼로는 정식 게임 주소에서 실행할 수 있습니다.';
    throw Error('Invalid HONRO entry address');
  }
  if(!cteEditorTest&&document.documentElement.dataset.dssPacket){
    startup=startDss(globalThis.HonroTopview);
    await startup.firstFrame;
    performance.mark('honro-game-background-start');
  }
  const response=await fetch(new URL('../generated/native.json',import.meta.url));
  if(!response.ok)throw Error('데모 빌드가 필요합니다. node topview/build.mjs');
  const {modules,styles,campaignRests,campaignRevisions}=await response.json();
  globalThis.HonroTopview.campaignRevisions=campaignRevisions;
  globalThis.HonroTopview.campaignRests=campaignRests;
  document.documentElement.dataset.honroUi='';
  const uiStyles=['topview/ui.css','topview/maintenance.css'];
  if(ui3b)uiStyles.push('topview/ui3b.css','topview/panel-art.css');
  if(startup)uiStyles.push('topview/style.css');
  uiStyles.push('topview/ui4.css','topview/armory.css');
  if(realtime)uiStyles.push('topview/realtime.css');
  if(openworld)uiStyles.push('topview/openworld.css');
  const css=[...styles,...uiStyles].map(file=>new Promise((resolve,reject)=>{
    const link=document.createElement('link');link.rel='stylesheet';link.href=new URL(file,document.baseURI);
    if(startup)link.fetchPriority='low';
    link.onload=resolve;link.onerror=()=>reject(Error(file));document.head.append(link);
  }));
  // Fetch the module graph concurrently while preserving the native evaluation
  // order. Several decorators capture their predecessor at registration time.
  const urls=modules.map(file=>new URL(file,document.baseURI));
  const preload=url=>{
    if(!url)return;
    const link=document.createElement('link');link.rel='modulepreload';link.href=url;
    if(startup)link.fetchPriority='low';
    document.head.append(link);
  };
  urls.slice(0,startup?4:urls.length).forEach(preload);
  if(!startup)document.head.append(document.querySelector('link[href="topview/style.css"]'));
  const ui=import('./ui-shell.mjs');
  await Promise.all([...css,ui,cteEditorTest&&globalThis.HonroStartup.firstPaint()]);
  if(!startup)globalThis.HonroStartup.progress('소리와 이야기 준비');
  for(const [i,url] of urls.entries()){
    if(cteEditorTest&&url.pathname.includes('/core.'))globalThis.HonroStartup.progress('전투 규칙 준비');
    if(cteEditorTest&&url.pathname.endsWith('/install.mjs'))globalThis.HonroStartup.progress('여정 연결');
    if(startup){
      preload(urls[i+4]);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    await import(url);
    if(ui&&url.pathname.endsWith('/install.mjs'))(await ui).bindUi(globalThis.HonroTopview);
  }
  await globalThis.HONRO_APP_READY;
  if(cteEditorTest)await globalThis.HonroApp.launchCteEditorTest();
  else performance.mark('honro-game-background-ready');
} catch(error) {
  console.error(error);
  if(cteEditorTest){
    const {reportCtePlaytest}=await import('./cte/editor-playtest.mjs');
    reportCtePlaytest('error',error);
    const message=document.createElement('p');
    message.className='startup-status';
    message.textContent=error.message;
    document.getElementById('app').replaceChildren(message);
  }else if(startup)startup.failed();
  else globalThis.HonroStartup.failed();
}
