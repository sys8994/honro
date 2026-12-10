import {CTE_TILESETS} from './terrain-edit.mjs';
import {TERRAIN_PRESETS} from './random-terrain.mjs';
import {TERRAIN_TYPE_PRESETS,generateTerrainPresetPlan} from './terrain-preset.mjs';

const worldSizes=[[64,48],[100,100],[150,70],[192,144]];
export const DEFAULT_CELL_METERS=1;
const size=([width,height])=>`${width} × ${height}`;
const meters=value=>Number(value.toFixed(2));
const field=(name,title,value,min,max,step='any')=>
  `<label><span>${title}</span><input name="${name}" type="number" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`;
const choices=(name,rows)=>rows.map(({id,label,preview='',extra='',checked=false})=>
  `<label class="map-choice"><input name="${name}" type="radio" value="${id}"${checked?' checked':''}><span class="map-choice-card">${preview}<span>${label}</span>${extra}</span></label>`).join('');
const optionIcon=(path)=>`<svg aria-hidden="true" viewBox="0 0 32 19" fill="none"><path d="${path}"/></svg>`;

export function newMapContent({draftContent=''}={}) {
  return `<div class="new-map-fields">
    <label class="new-map-title"><span>이름</span><input name="title" value="새 지도" required></label>
    <fieldset class="map-choices"><legend>지도 유형</legend><div class="size-choices">${choices('mapType',[{id:'general',label:'일반',checked:true},{id:'cave',label:'공동'},{id:'floating',label:'부유'}])}</div></fieldset>
    <fieldset class="map-choices"><legend>타일셋</legend><div class="theme-choices">
      ${choices('tileset',CTE_TILESETS.map(row=>({id:row.id,label:row.name,checked:row===CTE_TILESETS[0],
        preview:`<span aria-hidden="true" class="theme-chip theme-${row.material}"></span>` })))}
    </div></fieldset>
    <fieldset class="map-choices"><legend>지도 크기 (m)</legend>
      <div class="size-choices">${choices('sizePreset',worldSizes.map(dimensions=>
        ({id:dimensions.join('x'),label:size(dimensions),checked:dimensions===worldSizes[1]})))}</div>
      <div class="metric-fields">${field('width','가로',100,1.6,2048)}${field('height','세로',100,1.6,2048)}
      </div>
      <output id="world-size" class="dialog-info" aria-live="polite"></output>
    </fieldset>
    <fieldset class="map-choices" id="new-map-general"><legend>시작 지형</legend><div class="terrain-start-choices">
      ${choices('startTerrain',[
        {id:'flat',label:'평지',checked:true,preview:optionIcon('M3 14h26M6 10h20')},
        {id:'preset',label:'프리셋',preview:optionIcon('M3 15 12 6l6 6 4-4 7 7Z')},
        {id:'random',label:'자동 생성',preview:optionIcon('m6 15 7-8 5 5 3-3 6 6M24 2v5m-2.5-2.5h5')},
        ...(draftContent?[{id:'draft',label:'맵 초안 생성',preview:optionIcon('M4 14 12 5l5 6 4-4 7 7M9 16l6-3 7 3')}]:[])
      ])}
    </div>
    <div id="new-map-presets" class="map-preset-choices" hidden>
      ${choices('preset',TERRAIN_PRESETS.map(row=>({id:row.id,label:row.name,checked:row.id==='rolling',
        preview:`<img src="./${row.thumbnail}" alt="" loading="lazy">` })))}
    </div></fieldset>
    <fieldset id="new-map-volume" class="map-choices" hidden><legend>지형 조형</legend><input name="artVersion" type="hidden" value="2"><input name="environmentPreset" type="hidden" value="cave">
      <label><span>프리셋</span><select name="volumePreset">${TERRAIN_TYPE_PRESETS.cave.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></label>
      <div class="metric-fields" id="volume-shape">${field('volumeHeight','높이 범위 (m)',40,8,160)}<div id="volume-density">${field('volumeDensity','밀도 (%)',60,0,100,1)}</div>${field('volumeVariation','자연 변이 (%)',75,0,100,1)}</div>
      <details class="advanced" id="volume-advanced"><summary>고급 설정</summary>${field('volumeSeed','시드',17,0,4294967295,1)}</details>
      <p>지형의 형태만 생성합니다. 캐릭터·이벤트·필수 이동 경로는 배치하지 않습니다.</p>
    </fieldset>
    <details class="advanced" id="new-map-height"><summary>고급 설정</summary><div class="new-map-advanced">
      ${field('initialHeight','기준 고도 (m)',0,-100000,100000)}${field('playInset','플레이 여백',0,0,1024)}${field('cell','격자 간격',DEFAULT_CELL_METERS,.4,8)}
    </div></details>
    <div class="new-map-preview-buttons" id="new-map-simple-preview">
      <button type="button" data-dialog-preview="new-map">3D 미리보기</button>
      <button type="button" data-dialog-preview="cave-section" id="new-map-cave-section" hidden>공동 내부 단면</button>
      <button type="button" data-dialog-reroll id="new-map-reroll" hidden>다시 뽑기</button>
    </div>
    ${draftContent?`<section id="new-map-draft-controls" hidden>${draftContent}</section>`:''}
  </div>`;
}

export function readMetricGrid(data) {
  const value=name=>{
    const raw=data.get(name);
    if(raw==null||raw==='')throw Error('가로, 세로와 격자 간격을 입력하세요.');
    return Number(raw);
  };
  const cellMeters=value('cell'),widthMeters=value('width'),heightMeters=value('height');
  if(!Number.isFinite(cellMeters)||cellMeters<.4||cellMeters>8)throw Error('격자 간격은 0.4~8m입니다.');
  if(![widthMeters,heightMeters].every(n=>Number.isFinite(n)&&n>=1.6&&n<=2048))
    throw Error('가로와 세로를 1.6~2048m 사이로 입력하세요.');
  const width=Math.round(widthMeters/cellMeters),height=Math.round(heightMeters/cellMeters);
  if(![width,height].every(n=>Number.isInteger(n)&&n>=4&&n<=256))
    throw Error('이 간격에서는 가로·세로 각각 4~256칸이어야 합니다. 지도 크기나 격자 간격을 조정하세요.');
  return {width,height,cellMeters};
}

export function mapDimensions(data) {
  const {width,height,cellMeters}=readMetricGrid(data),playInset=Number(data.get('playInset'));
  const [w,h]=[width*cellMeters,height*cellMeters];
  if(!Number.isFinite(playInset)||playInset<0||2*playInset>=Math.min(w,h))
    throw Error('플레이 여백은 짧은 지도 변의 절반보다 작아야 합니다.');
  return {width,height,cellMeters,playBounds:[playInset,playInset,w-playInset,h-playInset]};
}

export function syncNewMapForm(form,event) {
  const field=event?.target.name;
  if(field==='sizePreset'){
    const [width,height]=event.target.value.split('x');
    form.elements.width.value=width;
    form.elements.height.value=height;
  }else if(field==='width'||field==='height'){
    const selected=`${+form.elements.width.value}x${+form.elements.height.value}`;
    for(const radio of form.elements.sizePreset)radio.checked=radio.value===selected;
  }
  const mapType=form.elements.mapType?.value??'general',special=mapType!=='general';
  const type=form.elements.startTerrain.value;
  form.querySelector('#new-map-general').hidden=special;
  form.querySelector('#new-map-volume').hidden=!special;
  const volumePreset=form.elements.volumePreset;
  if(special&&(!TERRAIN_TYPE_PRESETS[mapType].some(p=>p.id===volumePreset.value)||field==='mapType')){
    volumePreset.replaceChildren(...TERRAIN_TYPE_PRESETS[mapType].map(p=>new Option(p.name,p.id)));
  }
  const empty=special&&volumePreset.value==='empty';
  form.querySelector('#volume-shape').hidden=empty;
  form.querySelector('#volume-density').hidden=!['pillar-cavern','archipelago'].includes(volumePreset.value);
  form.querySelector('#volume-advanced').hidden=empty;
  form.querySelector('#new-map-presets').hidden=special||type!=='preset';
  form.querySelector('#new-map-reroll').hidden=empty||!special&&type!=='random';
  form.querySelector('#new-map-cave-section').hidden=mapType!=='cave';
  form.querySelector('#new-map-height').hidden=false;
  form.querySelector('#new-map-simple-preview').hidden=!special&&type==='draft';
  const draft=form.querySelector('#new-map-draft-controls');
  if(draft)draft.hidden=special||type!=='draft';
  const output=form.querySelector('#world-size');
  try{
    const {width,height,cellMeters,playBounds:[x,y,right,bottom]}=mapDimensions(new FormData(form));
    output.textContent=`지형 ${size([meters(width*cellMeters),meters(height*cellMeters)])} m · ${size([width,height])}칸 · 플레이 ${size([meters(right-x),meters(bottom-y)])} m`;
    output.classList.remove('warning');
  }catch(error){
    output.textContent=error.message;
    output.classList.add('warning');
  }
}

export function makeNewMap(data,seed=17) {
  const dimensions=mapDimensions(data);
  const initialHeight=Number(data.get('initialHeight')??0);
  const mapType=data.get('mapType')??'general';
  if(mapType!=='general'){
    return generateTerrainPresetPlan({kind:'terrain-preset',version:1,mapType,preset:data.get('volumePreset'),
      mapId:'new-map',title:String(data.get('title')??'').trim()||'새 지도',tileset:data.get('tileset')??CTE_TILESETS[0].id,
      ...(mapType==='cave'&&data.get('environmentPreset')==='cave'?{environmentPreset:'cave'}:null),grid:{width:dimensions.width,height:dimensions.height,cellMeters:dimensions.cellMeters,origin:[0,0]},
      playBounds:dimensions.playBounds,initialHeight,seed:Number(data.get('volumeSeed')),
      heightMeters:Number(data.get('volumeHeight')),density:Number(data.get('volumeDensity'))/100,variation:Number(data.get('volumeVariation'))/100,...(data.get('artVersion')==='2'?{artVersion:2}:{})});
  }
  const type=data.get('startTerrain');
  return generateTerrainPresetPlan({kind:'terrain-preset',version:1,mapType:'general',preset:type==='preset'?data.get('preset'):type==='draft'?'flat':type,
    mapId:'new-map',title:String(data.get('title')??'').trim()||'새 지도',tileset:data.get('tileset')??CTE_TILESETS[0].id,initialHeight,seed,
    grid:{width:dimensions.width,height:dimensions.height,cellMeters:dimensions.cellMeters,origin:[0,0]},playBounds:dimensions.playBounds,...(data.get('artVersion')==='2'?{artVersion:2}:{})});
}
