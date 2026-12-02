import {CTE_TILESETS,createMap} from './terrain-edit.mjs';
import {TERRAIN_PRESETS,generateTerrain} from './random-terrain.mjs';

const worldSizes=[[64,48],[100,100],[150,70],[192,144]];
const size=([width,height])=>`${width} × ${height}`;
const meters=value=>Number(value.toFixed(2));
const field=(name,title,value,min,max,step='any')=>
  `<label><span>${title}</span><input name="${name}" type="number" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`;
const choices=(name,rows)=>rows.map(({id,label,preview='',extra='',checked=false})=>
  `<label class="map-choice"><input name="${name}" type="radio" value="${id}"${checked?' checked':''}><span class="map-choice-card">${preview}<span>${label}</span>${extra}</span></label>`).join('');
const optionIcon=(path)=>`<svg aria-hidden="true" viewBox="0 0 32 19" fill="none"><path d="${path}"/></svg>`;

export function newMapContent() {
  return `<div class="new-map-fields">
    <label class="new-map-title"><span>이름</span><input name="title" value="새 지도" required></label>
    <fieldset class="map-choices"><legend>타일셋</legend><div class="theme-choices">
      ${choices('tileset',CTE_TILESETS.map(row=>({id:row.id,label:row.name,checked:row===CTE_TILESETS[0],
        preview:`<span aria-hidden="true" class="theme-chip theme-${row.material}"></span>` })))}
    </div></fieldset>
    <fieldset class="map-choices"><legend>지도 크기 (m)</legend>
      <div class="size-choices">${choices('sizePreset',worldSizes.map(dimensions=>
        ({id:dimensions.join('x'),label:size(dimensions),checked:dimensions===worldSizes[1]})))}</div>
      <div class="metric-fields">${field('width','가로',100,1.6,2048)}${field('height','세로',100,1.6,2048)}
        ${field('playInset','플레이 여백',0,0,1024)}</div>
      <output id="world-size" class="dialog-info" aria-live="polite"></output>
    </fieldset>
    <fieldset class="map-choices"><legend>시작 지형</legend><div class="terrain-start-choices">
      ${choices('startTerrain',[
        {id:'flat',label:'평지',checked:true,preview:optionIcon('M3 14h26M6 10h20')},
        {id:'preset',label:'프리셋',preview:optionIcon('M3 15 12 6l6 6 4-4 7 7Z')},
        {id:'random',label:'자동 생성',preview:optionIcon('m6 15 7-8 5 5 3-3 6 6M24 2v5m-2.5-2.5h5')}
      ])}
    </div>
    <div id="new-map-presets" class="map-preset-choices" hidden>
      ${choices('preset',TERRAIN_PRESETS.map(row=>({id:row.id,label:row.name,checked:row.id==='rolling',
        preview:`<img src="./${row.thumbnail}" alt="" loading="lazy">` })))}
    </div></fieldset>
    <details class="advanced"><summary>고급 설정</summary><div class="new-map-advanced">
      ${field('cell','목표 셀 크기 (m)',2,.4,8)}${field('initialHeight','기준 고도 (m)',0,-100000,100000)}
    </div></details>
    <div class="new-map-preview-buttons">
      <button type="button" data-dialog-preview="new-map">3D 미리보기</button>
      <button type="button" data-dialog-reroll id="new-map-reroll" hidden>다시 뽑기</button>
    </div>
  </div>`;
}

function mapDimensions(data) {
  const value=name=>{
    const raw=data.get(name);
    if(raw==null||raw==='')throw Error('크기와 플레이 여백의 값을 모두 입력하세요.');
    return Number(raw);
  };
  const target=value('cell'),widthMeters=value('width'),heightMeters=value('height'),playInset=value('playInset');
  if(!Number.isFinite(target)||target<.4||target>8)throw Error('셀 크기는 0.4~8m입니다.');
  if(![widthMeters,heightMeters].every(n=>Number.isFinite(n)&&n>=1.6&&n<=2048))
    throw Error('가로와 세로를 1.6~2048m 사이로 입력하세요.');
  let width=Math.round(widthMeters/target),height=Math.round(heightMeters/target),cellMeters=target,best=Infinity;
  // Prefer an exact meter extent whenever both dimensions share a viable
  // square-cell resolution. Arbitrary decimal ratios may still need rounding.
  for(let w=4;w<=256;w++){
    const step=widthMeters/w,h=Math.round(heightMeters/step),error=Math.abs(step-target);
    if(step<.4||step>8||h<4||h>256||Math.abs(h*step-heightMeters)>1e-7||error>=best)continue;
    width=w;height=h;cellMeters=step;best=error;
  }
  if(![width,height].every(n=>Number.isInteger(n)&&n>=4&&n<=256))
    throw Error('가로와 세로는 각각 4~256셀 안에 들어가야 합니다. 크기 또는 셀 크기를 조정하세요.');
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
  const type=form.elements.startTerrain.value;
  form.querySelector('#new-map-presets').hidden=type!=='preset';
  form.querySelector('#new-map-reroll').hidden=type!=='random';
  const output=form.querySelector('#world-size');
  try{
    const {width,height,cellMeters,playBounds:[x,y,right,bottom]}=mapDimensions(new FormData(form));
    output.textContent=`지형 ${size([meters(width*cellMeters),meters(height*cellMeters)])} m · 플레이 ${size([meters(right-x),meters(bottom-y)])} m`;
    output.classList.remove('warning');
  }catch(error){
    output.textContent=error.message;
    output.classList.add('warning');
  }
}

export function makeNewMap(data,seed=17) {
  const dimensions=mapDimensions(data);
  const initialHeight=Number(data.get('initialHeight')??0);
  const source=createMap({...dimensions,title:String(data.get('title')??'').trim()||'새 지도',
    tileset:data.get('tileset')??CTE_TILESETS[0].id,initialHeight});
  const type=data.get('startTerrain');
  if(type==='flat')return source;
  const preset=type==='random'?TERRAIN_PRESETS[seed%TERRAIN_PRESETS.length]:
    TERRAIN_PRESETS.find(row=>row.id===data.get('preset'));
  if(!preset)throw Error('시작 지형을 선택하세요.');
  const {id,range,correlation,detail,direction}=preset;
  return generateTerrain(source,{seed,preset:id,range,correlation,detail,direction,base:initialHeight});
}
