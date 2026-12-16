import {CAVE_MATERIALS} from '../src/cte/environment-catalog.mjs';
const paths={
  new:'M13 3H5v18h14V9l-6-6Zm0 0v6h6M9 15h6m-3-3v6',
  open:'M3 18V6h7l2 2h8v10H3Zm0 0 4-7h15l-4 7',
  save:'M5 4h12l3 3v13H4V4h1Zm3 0v6h8V4M8 20v-6h8v6',
  undo:'m9 5-5 5 5 5M4 10h10a5 5 0 0 1 0 10',
  redo:'m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10',
  select:'m6 4 12 8-6 1-2 6-4-15Z',
  paint:'m8 13 9-9 3 3-9 9-3-3Zm1 1c-4-1-4 5-6 6 3 0 7-1 7-4',
  brush:'M13 5h7v7m0-7-6 6M3 3h8v18H3zm0 6h8m-8 6h8m-4-12v18',
  grid:'M4 4h16v16H4zm0 5h16M4 15h16M9 4v16m6-16v16',
  fit:'M9 4H4v5m11-5h5v5m0 6v5h-5M4 15v5h5',
  play:'m8 5 12 7-12 7V5Z',
  box:'M3 7 12 3l9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4M12 11v10',
  camera:'M4 9h16v10H4zm5 0 2-4h3l2 4m-2 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  material:'m4 9 8-4 8 4-8 4-8-4Zm0 4 8 4 8-4m-16 4 8 4 8-4',
  fill:'m4 12 6-7 7 7-6 6-7-6Zm3-7 7 7m-9 0h11m4 2c-3 3-3 5 0 5s3-2 0-5Z',
  sculpt:'m3 17 7-9 5 6 3-4 3 7H3Zm-1 4h20',
  raise:'M3 20h18M12 16V4m-5 5 5-5 5 5',
  lower:'M3 20h18M12 4v12m-5-5 5 5 5-5',
  plateau:'M3 19h4l4-7h5l4 7h1M9 7h10',
  smooth:'M3 17c4 0 4-8 9-8s5 7 9 7',
  cliff:'M3 8h8v8h10m-10-8 4-3 5 1m-5-1v10',
  eraseCliff:'M2 17h4l5-5h4l7-6M2 9h7m5 10h8',
  water:'M12 3c3 4 6 7 6 11a6 6 0 1 1-12 0c0-4 3-7 6-11Z',
  flood:'m5 10 5-5 6 5-5 6-6-6Zm2-6 6 6m-7 0h10m2 1c3 3 4 5 1 5s-2-3-1-5ZM4 20h16',
  flow:'M2 10c5-5 6 4 11 0l2-2m1-4 4 4-4 4M3 16c5-5 6 4 11 0m2 2h4',
  eraseWater:'m4 14 8-8 6 6-6 6H8l-4-4Zm5-5 6 6M3 21h18',
  generate:'m3 18 6-8 4 4 3-3 5 7H3Zm13-15v5m-2.5-2.5h5M6 6v3M4.5 7.5h3',
  presets:'M4 4h16v16H4zm0 6h16M10 4v6M4 16l4-4 4 4 3-2 5 6',
  bounds:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m3 3V7h10v10H7Z',
  exterior:'M8 8h8v8H8zM3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5',
  stamp:'M4 16h16v4H4zm5 0v-3l2-2V9a3 3 0 1 1 4 0v2l2 2v3M6 23h12',
  surface:'m4 9 8-4 8 4-8 4-8-4Zm0 4 8 4 8-4m-8 8h7m-3.5-3.5v7',
  sketch:'m14 5 4 4m-12 9 1-5L17 3l4 4-10 10-5 1ZM3 21c5-3 11 1 18-2',
  grade:'M4 20h14M4 18 18 6m-12 5 4 4m1-8 4 4m4-5 1-1',
  doodads:'m12 3 4 5h-2l4 5h-3l5 5H4l5-5H6l4-5H8l4-5Zm0 15v3',
  units:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9v-2a7 7 0 0 1 14 0v2H5Z',
  locations:'M7 3H3v4m14-4h4v4m0 10v4h-4m-10 0H3v-4m7-5h4m-2-2v4',
  eye:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  eyeOff:'m4 4 16 16M2 12s2-3 5-4m4-2c7-1 11 6 11 6s-2 3-5 4m-4 2C6 19 2 12 2 12',
  lock:'M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3m-4 4v3',
  unlock:'M5 10h14v11H5zm3 0V7a4 4 0 0 1 7.4-2m-3.4 9v3',
  copy:'M8 8h12v12H8zm8-4H4v12',
  cut:'m5 4 14 15m0-15L5 19m4-2a3 3 0 1 0-6 0 3 3 0 0 0 6 0Zm12 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  paste:'M8 4H4v17h16V4h-4M8 3h8v4H8zm0 9h8m-8 4h8',
  delete:'M4 7h16m-2 0-1 14H7L6 7m3 0V4h6v3m-5 4v6m4-6v6',
  settings:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  upload:'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
  flip:'m9 5-5 7 5 7V5Zm6 0 5 7-5 7V5Zm-3-2v18',
  rotate:'M20 11a8 8 0 1 1-6-7m1-2v5h-5',
  height:'M6 21V3m0 3h8m-8 4h4m-4 4h8m-8 4h4m4 1 3 2 3-2',
  walk:'M7 4c2-1 4 2 3 5s-5 3-5-1c0-2 1-3 2-4Zm10 6c2 0 3 2 3 4s-2 4-4 4-3-2-2-4 2-4 3-4Z',
  snap:'M4 5v10a8 8 0 0 0 16 0V5h-5v9a3 3 0 0 1-6 0V5H4Zm0 4h5m6 0h5',
  info:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-10v6m0-10v1',
  check:'m4 13 5 5L20 6',
  down:'m6 9 6 6 6-6',
  close:'m6 6 12 12M6 18 18 6',
  bridge:'M3 17h18m-16 0v-3a7 7 0 0 1 14 0v3M4 7v10m16-10v10',
  stairs:'M3 19h6v-5h6V9h6M4 15v4m8-9v4m7-9v4',
  ramp:'M4 18h16V6L4 18Z',
  waterfall:'M4 5h11v10m-3-7v9m6-12v12M4 20c3 2 4-2 7 0s4-2 7 0',
};

export const chromeIcon=name=>`<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="${paths[name]??paths.settings}"/></svg>`;
export const layerIcon=name=>chromeIcon(name==='terrain'?'sculpt':name==='structures'?'bridge':name);

const commands={
  new:['새 지도','new','새 지도와 초기 고도·재질을 지정합니다.','Ctrl+N'],
  open:['열기','open','저장된 지도 JSON을 엽니다.','Ctrl+O'],
  openAct1:['1막 지도 열기','open','운영 1막의 1~10장을 편집 가능한 사본으로 엽니다.'],
  save:['저장','save','현재 지도를 JSON으로 저장합니다.','Ctrl+S'],
  saveAs:['다른 이름으로 저장','save','별도 파일 이름으로 현재 지도를 저장합니다.','Ctrl+Shift+S'],
  export:['JSON 다운로드','download'],import:['JSON 가져오기','upload'],
  recover:['자동복구 열기','open'],sample:['CTE 시험장 예제','box'],
  x1Lab:['암반 비교 지도','box'],x1Compare:['암반 비교 전환','surface'],x2Lab:['자유 조형 실증 지도','box'],x3Cave:['다층 공동 실증 지도','box'],x3Floating:['부유섬 실증 지도','box'],x3Mixed:['혼합 지형 실증 지도','box'],envA2P1:['ENV-A2 산지·동굴 재질 비교','box'],envA2P2:['ENV-A2 산지·동굴 환경 애셋','box'],x2CavePose:['실증 동굴 입구 시점','fit'],x2IslandPose:['실증 부유섬 하면 시점','fit'],
  presetGallery:['지형 프리셋 갤러리','presets','실제 3D로 렌더한 8종 지형 예제를 엽니다.'],
  undo:['실행 취소','undo','직전 지도 편집을 되돌립니다.','Ctrl+Z','되돌릴 편집이 없습니다.'],
  redo:['다시 실행','redo','되돌린 지도 편집을 다시 적용합니다.','Ctrl+Y','다시 적용할 편집이 없습니다.'],
  copy:['복사','copy','선택 영역이나 항목을 복사합니다.','Ctrl+C','먼저 영역을 선택하세요.'],
  cut:['잘라내기','cut','선택을 복사한 후 현재 지도에서 지웁니다.','Ctrl+X'],
  paste:['붙여넣기','paste','커서 위치에 보관한 선택을 붙입니다.','Ctrl+V'],
  pasteOffset:['고도 오프셋 붙여넣기','height'],
  delete:['삭제','delete','현재 선택을 제거합니다.','Del'],
  properties:['선택 속성','settings','선택 항목의 속성을 오른쪽에 엽니다.','Enter'],
  rotateCW:['시계 방향 90° 회전','rotate'],flipX:['좌우 반전','flip'],flipY:['상하 반전','flip'],
  mirrorX:['왼쪽 → 오른쪽 대칭','flip'],mirrorY:['위쪽 → 아래쪽 대칭','flip'],
  fit:['지도 전체 보기','fit','편집 영역 전체를 3D 화면에 맞춥니다.'],
  resetCamera:['시점 리셋','rotate','기본 게임 시점으로 돌아갑니다.'],
  grid:['격자 표시','grid','실제 지형에 격자를 겹쳐 표시합니다.'],heights:['고도 표시','height'],
  walk:['통행 표시','walk'],snap:['격자에 맞추기','snap'],showBounds:['영역 경계 표시','bounds'],
  replace:['재질 일괄 바꾸기','fill'],randomSurface:['지형 생성','generate','신규 형상, 주변 맞춤 또는 자연화로 지형을 다듬습니다.'],
  mapDraft:['맵 초안 생성','generate','Plan에서 지형·수계·산길·자연물을 미리 보거나 선택 영역을 재생성합니다.'],
  resize:['지도 크기 변경','fit','기준점과 새 영역 생성 방법을 지정합니다.'],mapSettings:['지도 속성','settings'],
  hydrologySettings:['자동 수계 설정','water','지형을 따라 생기는 물길과 하류 수역을 미리 보고 적용합니다.'],
  bounds:['맵 영역 설정','bounds','전투 영역과 카메라 중심 제한을 지정합니다.'],
  exterior:['외곽 지형 생성','exterior','플레이 영역 외부의 실제 지형을 다듬습니다.'],
  stampLibrary:['지형 스탬프','stamp','저장한 지형을 선택해 배치합니다.'],
  saveStamp:['스탬프로 저장','stamp','선택한 지형을 다시 사용할 수 있게 보관합니다.',null,'지형 영역을 선택하세요.'],
  autoSurface:['재질 자동 제안','surface','경사와 실제 수변을 기준으로 재질을 제안합니다.'],
  sketch:['가이드 지형 조형','sketch','선을 따라 능선 또는 골짜기를 만듭니다.'],
  grade:['산길 경사 조정','grade','끝점 높이를 유지하며 선택한 폭의 산길을 다듬습니다.'],
  validate:['지금 검사','check'],play:['플레이테스트','play','연결된 지도는 캠페인 목표로, 일반 지도는 지형 테스트로 엽니다.','F5'],
  terrainPlay:['일반 지형 테스트','play','배치한 유닛으로 지형과 전투만 시험합니다.'],
  campaignBehaviors:['배치 임무','check','기본 배치와 증원의 임무와 습성을 설정합니다.'],
  campaignGoals:['캠페인 목표','check','판정 위치와 자동 안내를 편집하고 확인합니다.'],
  help:['조작법','info'],select:['선택','select','개별 항목이나 드래그 영역을 선택합니다.','Esc'],
  paint:['그리기','paint','활성 브러시 또는 배치 도구를 사용합니다.','B'],
  camera:['시점','camera','중클릭 또는 왼쪽 드래그로 회전하고, 우클릭 드래그나 Ctrl+왼쪽 드래그로 화면을 이동합니다.','C'],
};

const toolNotes={
  material:['paint','연속 드래그로 선택한 재질을 칠합니다.'],fill:['fill','같은 재질로 이어진 면을 채웁니다.'],
  raise:['raise','드래그하는 곳의 고도를 설정한 간격만큼 올립니다.'],
  lower:['lower','드래그하는 곳의 고도를 설정한 간격만큼 내립니다.'],
  plateau:['plateau','드래그하는 곳을 지정한 절대 높이로 맞춥니다.'],
  smooth:['smooth','공유 정점의 높이를 평균 쪽으로 완화합니다.'],
  cliff:['cliff','양측 높이가 독립적인 실제 절벽을 만듭니다.'],
  eraseCliff:['eraseCliff','기존 절벽을 지우고 양쪽 정점을 잇습니다.'],
  flood:['flood','지면을 보존하고 하나의 연결된 저지대를 수위에 맞춰 채웁니다.'],
  water:['water','바닥과 물가를 조형하면서 물길을 만듭니다.'],
  flow:['flow','수면 위에서 드래그한 XY 방향으로 흐름을 지정합니다.'],
  eraseWater:['eraseWater','수역을 선택해 배수하거나 이전 방식의 물길을 지웁니다.'],
};
const groups={
  material:['재질','material',['material','fill'],'지표 재질을 칠하거나 연결 면을 채웁니다.'],
  sculpt:['고도','sculpt',['raise','lower','plateau','smooth'],'연속 지면의 절대 고도와 경사를 조정합니다.'],
  water:['수역','water',['flood','water','flow','eraseWater'],'수면, 바닥 조형, 흐름과 배수를 편집합니다.'],
  generate:['생성','generate',[],'지형 생성, 스탬프와 가이드 도구를 엽니다.'],
};
const escapeHTML=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hint=(title,detail,shortcut,disabled)=>`aria-label="${escapeHTML(title)}" data-tip="${escapeHTML(title)}"${detail?` data-tip-detail="${escapeHTML(detail)}"`:''}${shortcut?` data-tip-key="${escapeHTML(shortcut)}"`:''}${disabled?` data-tip-disabled="${escapeHTML(disabled)}"`:''}`;

export function chromeCommand(id,{attribute='action',iconOnly=false,disabled=false,primary=false}={}) {
  const [title,icon,detail,shortcut,reason]=commands[id];
  return `<button type="button" data-${attribute}="${id}" ${hint(title,detail,shortcut,reason)}${disabled?' disabled':''}${primary?' class="primary"':''}>${chromeIcon(icon)}${iconOnly?'':`<span>${title}</span>${shortcut?`<kbd>${shortcut}</kbd>`:''}`}</button>`;
}

export const terrainPreview=id=>`<img class="terrain-preview" alt="" src="../assets/world3d/props/cave-thumbnails/${id}.webp" draggable="false">`;

let displayedGroup='material',previousTool;
export function renderTerrainPalette({state,terrainTools,GROUND_MATERIALS,terrainColors,materialNames,stateInput,stateSelect,waterTool,profileControls=''}) {
  const currentGroup=Object.keys(groups).find(key=>groups[key][2].includes(state.tool));
  if(state.tool!==previousTool&&currentGroup)displayedGroup=currentGroup;
  previousTool=state.tool;
  const shape=()=>stateSelect('shape','모양',[['square','사각'],['circle','원형']],state.shape);
  const falloff=()=>stateSelect('falloff','가장자리',[['hard','균일'],['soft','부드럽게']],state.falloff);
  const toggle=(key,label,detail)=>`<label class="sculpt-toggle" ${hint(label,detail)}><input type="checkbox" data-setting="${key}"${state[key]?' checked':''}><span>${label}</span></label>`;
  const level=()=>`<div class="level-settings">${stateInput('level','목표 m',state.level,'step=".05"')}<details data-dropdown class="inline-dropdown"><summary aria-expanded="false" ${hint('고도 프리셋','절대 고도 값을 빠르게 선택합니다.')}>${chromeIcon('down')}</summary><div class="menu level-menu">${[0,3,6,9,12].map(z=>`<button type="button" data-level="${z}" aria-pressed="${z===state.level}">${z} m</button>`).join('')}</div></details></div>`;
  const swatches=`<div class="swatches" role="group" aria-label="지표 재질">${GROUND_MATERIALS.map(key=>`<button class="swatch" type="button" data-material="${key}" aria-pressed="${key===state.material}" ${hint(materialNames[key])}>${CAVE_MATERIALS[key]?terrainPreview(key):`<i aria-hidden="true" style="--swatch:${terrainColors[key]}"></i>`}<span>${materialNames[key]}</span></button>`).join('')}</div>`;
  const sculptSetting=()=>{
    if(state.tool==='smooth')return stateInput('smoothStrength','강도',state.smoothStrength,'min="0" max="1" step=".1"');
    if(state.tool==='plateau')return level()+toggle('smoothPlateau','부드러운 평탄화','브러시 안을 평탄하게 맞추고 바깥 지형과 자연스럽게 이어 줍니다.')+
      (state.smoothPlateau?stateInput('plateauTransition','전이 범위 m',state.plateauTransition,'min="0" step=".1"'):'');
    const raise=state.tool==='raise',enabled=raise?'limitRaise':'limitLower';
    const limit=raise?'raiseMax':'lowerMin',label=raise?'최대 높이':'최소 높이';
    return stateInput('amount','간격 m',state.amount,'min="0.01" max="8" step=".05"')+
      toggle(enabled,label+' 적용',raise?'지정한 높이보다 높아지지 않도록 올립니다.':'지정한 높이보다 낮아지지 않도록 내립니다.')+
      (state[enabled]?stateInput(limit,label+' m',state[limit],'min="-100000" max="100000" step="any"'):'')+
      `<label class="inline-field"><span>자연 변이 <output id="cte-x1-randomness-value">${state.randomness??0}%</output></span>
      <input aria-label="자연 변이" data-setting="randomness" type="range" min="0" max="100" step="1" value="${state.randomness??0}"></label>
      <details class="panel-options"><summary>변이 설정</summary>${stateInput('variationMeters','변이 크기 (m)',state.variationMeters??2,'min=".1" max="64" step=".1"')}
      ${stateInput('terrainSeed','Seed',state.terrainSeed??314159,'min="0" max="4294967295" step="1"')}</details>`;
  };
  const localSettings={
    material:()=>`${swatches}${state.mode!=='select'?profileControls:''}<details class="panel-options"><summary>브러시 모양</summary>${shape()}</details>`,
    sculpt:()=>`${sculptSetting()}<details class="panel-options"><summary>브러시 설정</summary>${state.tool==='plateau'?'':falloff()}${shape()}</details>`,
    water:()=>`${state.tool==='water'?`<p class="tool-help">바닥과 물가를 함께 조형합니다.</p>${stateInput('waterLevel','수위 m',state.waterLevel,'step="any"')}<div class="palette-row">${stateInput('flowX','흐름 X',state.flowX,'step=".1"')}${stateInput('flowY','흐름 Y',state.flowY,'step=".1"')}</div><details class="panel-options"><summary>브러시 모양</summary>${shape()}</details>`:''}${waterTool()?`${state.tool==='flood'?stateInput('waterLevel','수위 m',state.waterLevel,'step="any" required'):''}<div id="water-controls"></div>`:''}`,
  };
  const bar=Object.entries(groups).map(([key,[name,picture,,description]])=>`<button type="button" class="group-tool" data-tool-group="${key}" aria-pressed="${key===displayedGroup}" aria-controls="terrain-group-${key}" ${hint(name,description)}>${chromeIcon(picture)}</button>`).join('');
  const subtools=(name,keys,selected)=>{
    const buttons=keys.map(tool=>{
      const [picture,description]=toolNotes[tool];
      return `<button class="tool-icon" type="button" data-tool="${tool}" aria-pressed="${state.tool===tool&&state.mode==='paint'}" ${hint(terrainTools[tool],description,tool==='flood'||tool==='fill'||tool==='flow'?'':'Ctrl · 9×9')}>${chromeIcon(picture)}</button>`;
    }).join('');
    const active=selected?terrainTools[state.tool]:name;
    return `<div class="subtools" role="group" aria-label="${name} 도구">${buttons}<span class="active-tool-name">${escapeHTML(active)}</span></div>`;
  };
  const body=Object.entries(groups).map(([key,[name,,keys]])=>{
    const selected=key===currentGroup&&state.mode==='paint';
    const contents=key==='generate'?`<div class="generation-tools">${['mapDraft','randomSurface','presetGallery','exterior','stampLibrary','autoSurface','sketch','grade'].map(id=>chromeCommand(id)).join('')}</div>`:`${subtools(name,keys,selected)}${selected||key==='material'?localSettings[key]():''}`;
    return `<section class="terrain-group" id="terrain-group-${key}" data-group-panel="${key}"${displayedGroup===key?'':' hidden'}>${contents}</section>`;
  }).join('');
  const wallTools=['cliff','eraseCliff'],wallActive=wallTools.includes(state.tool)&&state.mode==='paint';
  const walls=`<details class="panel-options"${wallActive?' open':''}><summary data-tool-group="cliff" ${hint('직접 벽 편집','양쪽 높이가 독립적인 기존 절벽을 그리거나 잇습니다.')}>직접 벽 편집</summary>${subtools('직접 벽',wallTools,wallActive)}${state.tool==='cliff'?level():''}${shape()}</details>`;
  const selection=state.mode==='select'?`<div class="selection-actions" role="group" aria-label="선택 편집">${chromeCommand('copy',{disabled:!state.rect})}${chromeCommand('saveStamp',{disabled:!state.rect})}</div>`:'';
  return `${selection}${state.mode==='select'?profileControls:''}<div class="tool-groups" role="group" aria-label="지형 기능 그룹">${bar}</div>${body}${walls}`;
}

const line=null;
const menus=[
  ['파일',['new','open','openAct1','save','saveAs',line,'export','import','recover',line,'presetGallery','sample']],
  ['편집',['undo','redo',line,'copy','cut','paste','pasteOffset','delete','properties','saveStamp',line,'rotateCW','flipX','flipY','mirrorX','mirrorY']],
  ['보기',['resetCamera','fit','grid','heights','walk','snap','showBounds']],
  ['도구',['bounds','resize','mapSettings','hydrologySettings',line,'mapDraft','randomSurface','exterior','stampLibrary','autoSurface','sketch','grade',line,'replace']],
  ['테스트',['campaignGoals','campaignBehaviors','validate','play','terrainPlay',line,'x1Lab','x1Compare','x2Lab','x3Cave','x3Floating','x3Mixed','envA2P1','envA2P2',line,'x2CavePose','x2IslandPose']],['도움말',['help']],
];
const query=s=>document.querySelector(s);
const closureList=()=>[...document.querySelectorAll('details[data-dropdown][open]')];
const focusSummary=details=>details.querySelector('summary')?.focus({preventScroll:true});
const dismiss=(details,focus=false)=>{details.open=false;if(focus)focusSummary(details);};

export function syncEditorChrome(state) {
  const effective=state.ctrl?9:state.size;
  const brush=query('#brush-current');
  const sculpt=state.mode==='sculpt',label=sculpt?`${state.sculptRadius} m`:`${effective}×${effective}`;
  if(brush&&brush.textContent!==label)brush.textContent=label;
  for(const button of document.querySelectorAll('#brush-menu [data-size]')){const value=Number(button.dataset.size);const label=sculpt?`${Math.min(value,8)} m`:`${value}×${value}`;button.textContent=label;button.dataset.tip=label+' 브러시';button.hidden=false;}
  const world=query('#world');
  if(world.dataset.editorMode!==state.mode)world.dataset.editorMode=state.mode;
  const playBounds=state.showBounds??state.boundsVisible??true;
  for(const button of document.querySelectorAll('[data-action=showBounds]')){
    if(button.getAttribute('aria-pressed')!==String(playBounds))button.setAttribute('aria-pressed',String(playBounds));
  }
  for(const button of document.querySelectorAll('.selection-actions button'))button.disabled=!state.rect;
}

function buildToolbar() {
  const quick=id=>chromeCommand(id,{iconOnly:true});
  const mode=id=>{
    const [title,icon,detail,shortcut]=commands[id];
    return `<button type="button" data-mode="${id}" ${hint(title,detail,shortcut)}>${chromeIcon(icon)}<span>${title}</span></button>`;
  };
  const separator='<span class="separator" aria-hidden="true"></span>';
  const brush=`<details data-dropdown id="brush-menu" class="quick-menu"><summary ${hint('브러시 크기','브러시의 지속 크기를 설정합니다.','[ / ] · Ctrl 9×9')}>${chromeIcon('brush')}<span id="brush-current">1×1</span>${chromeIcon('down')}</summary><div class="menu size-menu">${[1,3,5,9].map(size=>`<button type="button" data-size="${size}" ${hint(`${size}×${size} 브러시`)}>${size}×${size}</button>`).join('')}</div></details>`;
  query('#quick-tools').innerHTML=`${quick('new')}${quick('open')}${quick('save')}${separator}${quick('undo')}${quick('redo')}${separator}${mode('select')}${mode('paint')}${mode('camera')}${quick('resetCamera')}${separator}${brush}${quick('grid')}${quick('fit')}`;
  query('#menus').innerHTML=menus.map(([label,list])=>`<details data-dropdown><summary>${label}</summary><div class="menu">${list.map(id=>id===null?'<hr>':chromeCommand(id,{attribute:['rotateCW','flipX','flipY','mirrorX','mirrorY'].includes(id)?'transform':'action'})).join('')}</div></details>`).join('');
  query('#test-button-slot').innerHTML=chromeCommand('play',{primary:true});
}

function installTooltip() {
  const popup=query('#editor-tooltip');
  const title=popup.querySelector('strong'),detail=popup.querySelector('span'),shortcut=popup.querySelector('kbd');
  let target=null;
  function hide(){
    if(target){
      const described=(target.getAttribute('aria-describedby')??'').split(/\s+/).filter(id=>id&&id!==popup.id);
      if(described.length)target.setAttribute('aria-describedby',described.join(' '));else target.removeAttribute('aria-describedby');
    }
    target=null;
    if(!popup.hidden){
      if(typeof popup.hidePopover==='function'&&popup.matches(':popover-open'))popup.hidePopover();
      popup.hidden=true;
    }
  }
  function show(element){
    if(element!==target||!element.isConnected||element.closest('[hidden]'))return hide();
    title.textContent=element.dataset.tip||element.getAttribute('aria-label')||element.dataset.legacyTip;
    if(!title.textContent)return hide();
    detail.textContent=element.disabled?(element.dataset.tipDisabled??element.dataset.tipDetail??''):element.dataset.tipDetail??'';
    shortcut.textContent=element.dataset.tipKey??'';
    detail.hidden=!detail.textContent;shortcut.hidden=!shortcut.textContent;
    popup.hidden=false;
    if(typeof popup.showPopover==='function')popup.showPopover();
    const r=element.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;
    const x=Math.min(innerWidth-w-8,Math.max(8,r.left+(r.width-w)/2));
    popup.style.left=`${x}px`;
    popup.style.top=`${r.bottom+9+h<=innerHeight? r.bottom+9:Math.max(8,r.top-h-9)}px`;
    const described=(element.getAttribute('aria-describedby')??'').split(/\s+/).filter(Boolean);
    element.setAttribute('aria-describedby',[...new Set([...described,popup.id])].join(' '));
  }
  function trigger(element){
    if(!element||element===target)return;
    hide();
    if(element.hasAttribute('title')){element.dataset.legacyTip=element.title;element.removeAttribute('title');}
    target=element;show(element);
  }
  const match=e=>e.target.closest?.('[data-tip], [data-legacy-tip], button[title]');
  document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')trigger(match(e));});
  document.addEventListener('pointerout',e=>{if(target&&target.contains(e.target)&&!(e.relatedTarget instanceof Node&&target.contains(e.relatedTarget)))hide();});
  document.addEventListener('focusin',e=>{
    const item=match(e);
    if(item?.matches(':focus-visible'))trigger(item);
  });
  for(const type of ['focusout','pointerdown','click','scroll','cancel','close'])document.addEventListener(type,hide,true);
  window.addEventListener('resize',hide);window.addEventListener('blur',hide);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();},true);
}

export function installEditorChrome() {
  buildToolbar();installTooltip();
  document.addEventListener('pointerdown',e=>{
    for(const details of closureList())if(!details.contains(e.target))dismiss(details);
  },true);
  document.addEventListener('click',e=>{
    const button=e.target.closest?.('button');
    if(!button)return;
    const menu=button.closest('details[data-dropdown]');
    if(menu&&!button.disabled){
      dismiss(menu,true);
      if(button.dataset.level!==undefined)queueMicrotask(()=>{
        if(!menu.isConnected&&!query('dialog[open]'))query('.level-settings summary')?.focus({preventScroll:true});
      });
    }
    const {toolGroup}=button.dataset;
    if(toolGroup){
      displayedGroup=toolGroup;
      for(const item of document.querySelectorAll('button[data-tool-group]'))item.setAttribute('aria-pressed',String(item===button));
      for(const panel of document.querySelectorAll('[data-group-panel]'))panel.hidden=panel.dataset.groupPanel!==toolGroup;
    }
    if(e.detail===0&&['tool','layer','structure'].some(key=>button.dataset[key])){
      queueMicrotask(()=>{
        if(button.isConnected||query('dialog[open]'))return;
        const key=['tool','layer','structure'].find(key=>button.dataset[key]);
        document.querySelector(`[data-${key}="${button.dataset[key]}"]`)?.focus({preventScroll:true});
      });
    }
  },true);
  document.addEventListener('keydown',e=>{
    const popup=e.target.closest?.('details[data-dropdown][open]');
    if(e.key==='Escape'&&closureList().length){
      e.preventDefault();
      for(const details of closureList())dismiss(details,details===popup);
      return;
    }
    if(!popup||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    const buttons=[...popup.querySelectorAll('.menu button:not(:disabled)')];
    if(!buttons.length)return;
    e.preventDefault();
    const i=buttons.indexOf(document.activeElement);
    const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:e.key==='ArrowDown'?(i+1)%buttons.length:(i<=0?buttons.length-1:i-1);
    buttons[next].focus();
  },true);
  document.addEventListener('toggle',e=>{
    if(!e.target.matches?.('details[data-dropdown]'))return;
    e.target.querySelector('summary')?.setAttribute('aria-expanded',String(e.target.open));
    if(e.target.open)for(const other of closureList())if(other!==e.target)dismiss(other);
  },true);
  for(const summary of document.querySelectorAll('details[data-dropdown] > summary'))summary.setAttribute('aria-expanded','false');
}
