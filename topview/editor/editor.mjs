import {createEditorViewport} from './viewport.mjs';
import {mapHistory,uniqueId,teamNames,itemCollection,anchorOf,translateItem} from './document.mjs';
import {CTE_TILESETS,RESIZE_ANCHORS,createMap,brushCells,lineCells,createTerrainStroke,fillMaterial,replaceMaterial,resizeMap,transformMap,transformTerrainSelection,copyTerrain,pasteTerrain,clearTerrain,generateTerrain} from './terrain-edit.mjs';
import {buildCtePacket,loadCteMap,serializeCteMap,resolveCtePlacement,previewCteFlood,GROUND_MATERIALS} from '../src/cte/map.mjs';
import {nearestWaterfallCandidate,traceWaterfall} from '../src/cte/waterfalls.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {CTE_ACTORS,cteActor} from '../src/cte/editor-actors.mjs';

const $=id=>document.getElementById(id),all=(selector,root=document)=>[...root.querySelectorAll(selector)];
const encode=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
const fixed=(n,places=2)=>Number.isFinite(n)?Number(n.toFixed(places)):0;
const world=$('world'),mini=$('minimap'),dialog=$('dialog'),loading=$('loading');
const mapFile=$('map-file'),form=$('dialog-form');
const storageKey='honro-cte-editor-recovery-v1',playKey='honro-cte-editor-test';
const catalogUrl=new URL('../editable/terrain/doodads.json',import.meta.url);
const LabUrl=new URL('../editable/cte/cte-lab.hmap.json',import.meta.url);
const terrainColors={grass:'#697b58',dirt:'#9a7758',rock:'#8a8e83',path:'#bba57b'};
const materialNames={grass:'풀밭',dirt:'흙',rock:'암반',path:'산길'};
const lightPresets=[['','전장 기본'],['dawn','새벽'],['noon','한낮'],['afternoon','오후'],['sunset','해질녘'],['night','밤']];
const layerNames={terrain:'지형',doodads:'장식물',units:'유닛 · 건물',locations:'위치'};
const layerIcons={terrain:'▧',doodads:'♧',units:'♟',locations:'□'};
const terrainTools={material:'재질',raise:'올리기',lower:'내리기',plateau:'평탄화',smooth:'부드럽게',
  cliff:'절벽',eraseCliff:'절벽 잇기',water:'물길 조형',eraseWater:'물 지우기',fill:'재질 채우기',flood:'물 채우기',flow:'흐름 방향'};
const surfacePresets=[['rolling','구릉'],['ridged','산악'],['valley','계곡'],['mixed','혼합']];
const structureNames={bridge:'교량',stairs:'계단',ramp:'비탈',waterfall:'폭포'};
const transformNames={rotateCW:'시계 방향 90° 회전',flipX:'좌우 반전',flipY:'상하 반전',mirrorX:'왼쪽 → 오른쪽 대칭',mirrorY:'위쪽 → 아래쪽 대칭'};
const assetNames={pine_a:'소나무',pine_b:'굽은 소나무',rock_small:'작은 바위',rock_large:'큰 바위',schist:'편암',
  shrine:'사당',hut:'초가',shed:'곳간',lookout:'망루',ruin_gate:'폐허 문',stone_lantern:'석등',grain_cart:'곡물 수레',shrub:'관목',
  stump:'그루터기',bedrock:'너럭바위',palisade:'목책',cargo:'짐 더미',well:'우물',guardtree:'당산나무',washstones:'물가 돌',
  erratic:'선바위',broken_pier:'끊어진 잔교',bell_rack:'종틀',altar:'제단',funeral_flags:'상여 깃발',terrace_wall:'돌담',
  'jangseung-watch':'장승 · 지킴', 'jangseung-quiet':'장승 · 고요', 'jangseung-worn':'장승 · 풍화'};
const favorites=['pine_a','pine_b','rock_small','rock_large','stone_lantern','shrub','lookout','hut','shrine','jangseung-watch'];
const baseIcons=new Set(['pine_a','pine_b','lookout','hut','shed','shrine','guardtree','bell_rack']);
const spriteIcons=new Set(['rock_small','rock_large','schist','stone_lantern','grain_cart','shrub','stump','bedrock','palisade','cargo',
  'well','washstones','erratic','broken_pier','altar','funeral_flags','terrace_wall','ruin_gate']);
const heroIcons={seolo:'party-seolo',damheo:'party-damheo',hwigyeom:'party-hwigyeom',sodan:'party-sodan'};
const animalIcons=new Set(['hound','boar','stag','bat','crow']);
const eye='<svg viewBox="0 0 24 24"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2"/></svg>';
const lock='<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg>';

const history=mapHistory();
const state={layer:'terrain',mode:'paint',tool:'material',material:'grass',size:1,shape:'square',falloff:'hard',
  amount:.25,level:0,waterLevel:0,flowX:0,flowY:0,asset:'pine_a',buildingAsset:'lookout',actor:'seolo',team:'player',scale:1,rotation:0,
  structure:'',width:2.5,waterFrom:'',waterTo:'',waterId:'',floodPreview:null,search:'',airZ:2.5,view:'isometric',grid:true,heights:false,walk:false,snap:true,
  visible:{terrain:true,doodads:true,units:true,locations:true},locked:{},selected:new Set(),rect:null,hover:null,connector:null,clipboard:null};
let catalog,actors,map,view,packet,collision,movement,issues=[],validPlacements=[];
let openHandle,savedRevision,pointer,pendingFrame=0,miniFrame=0,dialogApply,dialogUpdate,dialogAction,dialogPreview,recoveryTimer;
const performanceSamples=[];
const minimapBase=document.createElement('canvas');
minimapBase.width=mini.width;minimapBase.height=mini.height;
let miniTransform;

const title=()=>map.environment?.title||map.mapId;
const dirty=()=>savedRevision!==history.revision;
const selectable=()=>state.visible[state.layer]&&!state.locked[state.layer];
const placedById=new Map();
const idLabel=row=>row?.name||assetNames[row?.asset]||(row?.kind==='unit'?cteActor(row)?.name:null)||structureNames[row?.kind]||row?.id;
const projection=()=>map.grid;
const asWorld=(cx,cy)=>{
  const {origin,cellMeters}=projection();
  return {x:origin[0]+cx*cellMeters,y:origin[1]+cy*cellMeters};
};
const worldRect=r=>{
  const {cellMeters}=projection();
  return {...asWorld(r.x,r.y),width:r.width*cellMeters,height:r.height*cellMeters};
};
const selectionItems=()=>itemCollection(map,state.layer).filter(row=>state.selected.has(row.id));
const selectedWater=()=>map.water.find(row=>row?.id===state.waterId);
const waterTool=()=>state.layer==='terrain'&&state.mode==='paint'&&['flood','flow','eraseWater'].includes(state.tool);
const fallCandidates=()=>packet?.editorWaterfallCandidates??[];
const waterFlowOf=row=>Array.isArray(row?.flow)&&row.flow.length===2?row.flow:[0,0];
const cellCountInput='min="4" max="256" step="1"';

function notice(message='',isError=false) {
  $('notice').textContent=message;
  $('notice').dataset.error=String(isError);
  $('notice').title=message;
}
function status() {
  $('map-name').textContent=title();
  $('map-size').textContent=map.grid.width+' × '+map.grid.height;
  $('dirty-dot').hidden=!dirty();
  $('save-state').textContent=dirty()?'수정됨':'저장됨';
  $('tool-status').textContent=state.mode==='select'?'선택':state.layer==='terrain'
    ? terrainTools[state.tool]+' · '+(state.ctrl?9:state.size)+'×'+(state.ctrl?9:state.size)
    : state.structure&&state.layer==='doodads'?structureNames[state.structure]:layerNames[state.layer];
  $('coords').textContent=state.hover? `셀 ${state.hover.cellX}, ${state.hover.cellY}  ·  X ${fixed(state.hover.x)}  Y ${fixed(state.hover.y)}  Z ${fixed(state.hover.z)} m`+
    (Number.isFinite(state.hover.slope)?`  ·  ${fixed(state.hover.slope,1)}°`:'')+
    (state.hover.waterDepth>0?`  ·  수심 ${fixed(state.hover.waterDepth,3)} m · ${state.hover.walkable?'통행 가능':'통행 불가'}`:''):'셀 —';
  for(const button of all('[data-action=undo]'))button.disabled=!history.canUndo;
  for(const button of all('[data-action=redo]'))button.disabled=!history.canRedo;
  for(const button of all('[data-size]'))button.setAttribute('aria-pressed',String(Number(button.dataset.size)===(state.ctrl?9:state.size)));
  for(const button of all('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===state.mode));
  for(const button of all('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===state.view));
  for(const key of ['grid','heights','walk','snap'])for(const button of all(`[data-action=${key}]`))button.setAttribute('aria-pressed',String(state[key]));
}

function option(value,label,current) {
  return `<option value="${encode(value)}"${value===current?' selected':''}>${encode(label)}</option>`;
}
const number=(key,label,value,attributes='')=>`<label><span>${label}</span><input name="${key}" type="number" value="${encode(value)}" ${attributes} required></label>`;
const textInput=(key,label,value)=>`<label><span>${label}</span><input name="${key}" type="text" value="${encode(value)}" required></label>`;
const menuSelect=(key,label,values,current)=>`<label><span>${label}</span><select name="${key}">${values.map(([v,n])=>option(v,n,current)).join('')}</select></label>`;
const stateInput=(key,label,value,more='')=>`<label class="inline-field"><span>${label}</span><input data-setting="${key}" type="number" value="${encode(value)}" ${more}></label>`;
const stateSelect=(key,label,values,current)=>`<label class="inline-field"><span>${label}</span><select data-setting="${key}">${values.map(([v,n])=>option(v,n,current)).join('')}</select></label>`;
const toggle=(attr,key,label,active)=>`<button data-${attr}="${encode(key)}" aria-pressed="${!!active}">${encode(label)}</button>`;

function renderLayers() {
  $('layers').innerHTML=Object.entries(layerNames).map(([key,label])=>`<div class="layer">
    <button data-layer="${key}" aria-pressed="${key===state.layer}"><span class="layer-icon" aria-hidden="true">${layerIcons[key]}</span>${label}</button>
    <button data-eye="${key}" data-visible="${state.visible[key]}" aria-label="${label} ${state.visible[key]?'숨기기':'표시'}" title="${state.visible[key]?'계층 숨기기':'계층 표시'}">${eye}</button>
    <button data-lock="${key}" data-locked="${!!state.locked[key]}" aria-label="${label} ${state.locked[key]?'잠금 해제':'잠금'}" title="${state.locked[key]?'계층 잠금 해제':'계층 잠금'}">${lock}</button>
  </div>`).join('');
}

function terrainPalette() {
  const buttons=keys=>keys.map(key=>toggle('tool',key,terrainTools[key],state.tool===key)).join('');
  const water=waterTool(),sculpt=!water&&state.tool!=='water';
  return `<div class="palette-row">${GROUND_MATERIALS.map(key=>`<button class="swatch" data-material="${key}" aria-pressed="${key===state.material}"><i style="background:${terrainColors[key]}"></i>${materialNames[key]}</button>`).join('')}</div>
    <div class="palette-row">${buttons(['material','fill'])}</div>
    <div class="palette-row">${buttons(['raise','lower','plateau'])}</div>
    <div class="palette-row">${buttons(['smooth','cliff','eraseCliff'])}</div>
    <div class="palette-row">${buttons(['flood','flow','eraseWater'])}</div>
    <div class="palette-row">${buttons(['water'])}<button data-action="randomSurface">랜덤 지형</button></div>
    ${sculpt?`<div class="palette-row">${stateInput('amount','간격 m',state.amount,'min="0.01" max="8" step=".05"')}${stateInput('level','목표 m',state.level,'step=".05"')}</div>
    <div class="palette-row">${[0,3,6,9,12].map(z=>`<button class="preset" data-level="${z}" aria-pressed="${z===state.level}">${z} m</button>`).join('')}</div>
    ${stateSelect('falloff','가장자리',[['hard','균일'],['soft','부드럽게']],state.falloff)}`:''}
    ${!water||state.tool==='eraseWater'?stateSelect('shape','브러시 모양',[['square','사각'],['circle','원형']],state.shape):''}
    ${state.tool==='water'?`<p class="tool-help">바닥과 물가도 함께 조형합니다.</p><div class="palette-row">${stateInput('waterLevel','수위 m',state.waterLevel,'step=".05"')}</div>
      <div class="palette-row">${stateInput('flowX','흐름 X',state.flowX,'step=".1"')}${stateInput('flowY','흐름 Y',state.flowY,'step=".1"')}</div>`:''}
    ${water?`${state.tool==='flood'?stateInput('waterLevel','수위 m',state.waterLevel,'step="any" required'):''}<div id="water-controls"></div>`:''}`;
}

function renderWaterControls() {
  const panel=$('water-controls');
  if(!panel)return;
  const active=selectedWater(),preview=state.floodPreview;
  const rows=map.water.filter(row=>row?.id).map(row=>`<button data-water-id="${encode(row.id)}" aria-pressed="${row===active}">${encode(row.id)} · ${fixed(row.level,3)} m</button>`).join('');
  const hasPreview=preview&&!preview.error;
  const contacts=hasPreview?preview.contacts.map(c=>`${c.id} (${c.kind==='overlap'?'겹침':c.kind==='cliff'?'절벽 경계':'맞닿음'})`):[];
  const overlaps=hasPreview?preview.contacts.filter(c=>c.kind==='overlap'):[];
  const conflicts=hasPreview&&preview.contacts.some(c=>c.kind==='adjacent'&&c.differentLevel);
  const instruction=state.tool==='flood'?'바닥을 클릭해 수역을 미리 봅니다.':state.tool==='flow'?'수면에서 화살표 방향으로 드래그합니다.':'수역을 선택하고 배수합니다. 물길 조형 수역은 기존 지우개도 사용할 수 있습니다.';
  panel.innerHTML=`<p class="tool-help">${instruction}</p>${rows?`<div class="layer-items">${rows}</div>`:''}
    ${active?`<p class="tool-help">${encode(active.id)} · 흐름 ${waterFlowOf(active).map(n=>fixed(n,2)).join(', ')}</p>`:''}
    ${state.tool==='flood'&&active?'<div class="palette-row"><button data-action="newWater">새 수역</button><button data-action="floodPreview">재채우기 미리보기</button></div>':''}
    ${active?'<div class="palette-row"><button data-action="drainWater">선택 수역 배수</button></div>':''}
    ${preview?.error?`<p class="tool-help water-error">${encode(preview.error)}</p>`:''}
    ${hasPreview?`<div class="water-review"><output id="water-preview-summary">${fixed(preview.area,2)} m² · 면 ${preview.halves.length}개${preview.openEdges.length?' · 열린 지도 경계':''}</output>
      ${preview.oldCount?`<p>추가 ${preview.added}면 · 제외 ${preview.removed}면</p>`:''}
      ${contacts.length?`<p>${encode(contacts.join(' · '))}</p>`:''}
      ${preview.issues?.length?`<p class="water-error">${encode(preview.issues.map(item=>item.id||item.message).join(', '))} 검사 필요</p>`:''}
      <div class="palette-row"><button data-action="cancelFlood">취소</button>
      <button class="primary" data-action="applyFlood"${overlaps.length||conflicts?' disabled':''}>채우기 적용</button></div>
      ${overlaps.length&&!overlaps.some(c=>c.differentLevel)&&!conflicts?'<div class="palette-row"><button data-action="mergeFlood">겹친 같은 수위 수역과 병합</button></div>':''}</div>`:''}`;
}
function listItems() {
  return itemCollection(map,state.layer).map(row=>{
    const role=state.layer==='units'?` · ${row.editorBuilding?'건물':teamNames[row.team??cteActor(row)?.team]??'미지정'}`:'';
    return `<button data-item="${encode(row.id)}" class="${issues.some(issue=>issue.id===row.id)?'has-issue':''}" title="${encode(row.id)}"
      aria-pressed="${state.selected.has(row.id)}">${encode(idLabel(row)+role)}</button>`;
  }).join('');
}
function icon(id,category) {
  if(category==='doodad'||category==='building'){
    const path=baseIcons.has(id)?id+'-base':spriteIcons.has(id)?id:null;
    if(path)return `<img alt="" draggable="false" src="../assets/props/${path}.webp">`;
  }else {
    const path=heroIcons[id]||(animalIcons.has(id)?'turns-'+id:null);
    if(path)return `<img alt="" draggable="false" src="../assets/actors/${path}.webp">`;
  }
  return `<span class="asset-icon" aria-hidden="true">${category==='actor'?'♟':category==='building'?'▣':'◇'}</span>`;
}
function renderAssetGrid() {
  const grid=$('asset-grid');
  if(!grid)return;
  const build=state.layer==='units';
  const rows=Object.entries(catalog).filter(([,row])=>Number.isFinite(row.rx)
      && row.type!=='cliff' && (build?row.type==='building':row.type!=='building'))
    .sort(([a],[b])=>(favorites.includes(a)?favorites.indexOf(a):100)-(favorites.includes(b)?favorites.indexOf(b):100))
    .map(([id])=>({id,name:assetNames[id]??id,category:build?'building':'doodad'}));
  if(build)rows.unshift(...[...actors.values()].map(def=>({id:def.id,name:def.name,category:'actor'})));
  const find=state.search.toLocaleLowerCase();
  grid.innerHTML=rows.filter(row=>(row.name+' '+row.id).toLocaleLowerCase().includes(find)).map(({id,name,category})=>{
    const active=category==='actor'?state.actor===id&&!state.building:
      build?state.buildingAsset===id&&state.building:state.asset===id&&!state.structure;
    return `<button class="asset" data-asset="${encode(id)}" data-category="${category}" aria-pressed="${active}" title="${encode(name)} · ${encode(id)}">${icon(id,category)}<span>${encode(name)}</span></button>`;
  }).join('');
}

function renderPalette() {
  $('palette-title').textContent=layerNames[state.layer]+' 팔레트';
  let html='';
  if(state.layer==='terrain')html=terrainPalette();
  if(state.layer==='doodads'||state.layer==='units'){
    html=`<input type="search" id="asset-search" aria-label="에셋 찾기" placeholder="에셋 찾기" value="${encode(state.search)}">
      <div class="asset-grid" id="asset-grid" aria-label="에셋 목록"></div>`;
    if(state.layer==='doodads'){
      html+=`<div class="palette-row">${Object.entries(structureNames).map(([key,name])=>toggle('structure',key,name,state.structure===key)).join('')}</div>`;
      if(state.structure==='waterfall'){
        const waters=[['','자동 선택'],...map.water.filter(row=>row?.id).map(row=>[row.id,`${row.id} · ${fixed(row.level,3)} m`])];
        html+=stateSelect('waterFrom','상류',waters,state.waterFrom)+stateSelect('waterTo','하류',waters,state.waterTo)+
          '<p class="tool-help">강조된 입술을 드래그하거나 양 끝을 클릭합니다.</p>';
      }else if(state.structure)html+=stateInput('width','너비 m',state.width,'min=".8" step=".1"');
    }else if(!state.building){
      const def=actors.get(state.actor),teams=def?.teams??Object.keys(teamNames);
      html+=stateSelect('team','소속',teams.map(team=>[team,teamNames[team]]),state.team);
      if(def?.airborne)html+=stateInput('airZ','공중 Z m',state.airZ,'step=".1"');
    }
    if(!state.structure||state.layer==='units'){
      const scale=state.layer==='doodads'||state.building?stateInput('scale','크기',state.scale,'min=".25" max="3" step=".05"'):'';
      html+=`<div class="palette-row">${scale}${stateInput('rotation','방향 °',state.rotation,'step="5"')}</div>`;
    }
  }
  if(state.layer!=='terrain'){
    html+=`<div class="palette-row"><button data-mode="paint">${state.layer==='locations'?'위치 그리기':'연속 배치'}</button><button data-mode="select">선택</button>
      <button data-action="properties">속성</button></div><div id="layer-items" class="layer-items">${listItems()}</div>`;
  }
  $('palette').innerHTML=html;
  renderAssetGrid();
  renderWaterControls();
  status();
}
function renderIssues() {
  $('issue-count').textContent=issues.length;
  $('diagnostics').classList.toggle('has-issues',issues.length>0);
  $('issue-list').innerHTML=issues.map(issue=>`<button data-issue="${encode(issue.id??'')}" title="${encode(issue.message)}">${encode(issue.message)}</button>`).join('');
  if(issues.length)$('diagnostics').open=true;
  if($('layer-items'))$('layer-items').innerHTML=listItems();
}

function updateSource(fit=false) {
  const start=performance.now();
  try{
    packet=buildCtePacket(map,catalog,{draft:true});
    collision=packet.editorCollision??buildWorldCollision(packet);
    movement=packet.editorMovement??createCteMovement(packet,collision);
    validPlacements=packet.placements??[];
    issues=[...(packet.diagnostics??[])];
    for(const row of map.entities){
      if(row.kind!=='unit')continue;
      const actor=cteActor(row);
      if(!actor)issues.push({id:row.id,kind:'unit',message:row.id+' · 등록된 배우를 선택하세요.'});
      else if(row.team&&!actor.teams.includes(row.team))
        issues.push({id:row.id,kind:'unit',message:row.id+' · 이 배우가 사용할 수 없는 소속입니다.'});
    }
    placedById.clear();
    for(const p of [...validPlacements,...(packet.draftPlacements??[])])placedById.set(p.id,p);
    packet.diagnostics=issues;
    view.setMap(map,packet);
    if(fit)view.fit();
    loading.hidden=true;
    performanceSamples.push(performance.now()-start);
    if(performanceSamples.length>240)performanceSamples.shift();
    updateMinimapBase();
  }catch(error){
    issues=[{id:'',kind:'terrain',message:String(error.message??error)}];
    if(!packet)loading.textContent=issues[0].message;
  }
  renderIssues();renderWaterControls();updateOverlay();status();
}
function queueMap() {
  if(pendingFrame)return;
  pendingFrame=requestAnimationFrame(()=>{pendingFrame=0;updateSource();});
}
function finishQueued() {
  if(!pendingFrame)return;
  cancelAnimationFrame(pendingFrame);
  pendingFrame=0;
  updateSource();
}
function queueRecovery() {
  clearTimeout(recoveryTimer);
  recoveryTimer=setTimeout(()=>{
    if(!dirty())return;
    try{localStorage.setItem(storageKey,JSON.stringify(map));}
    catch{notice('브라우저 자동복구 공간이 부족합니다. JSON 파일로 저장하세요.',true);}
  },700);
}
function commit(before,label) {
  if(history.commit(before,map,label)){
    state.floodPreview=null;
    queueMap();queueRecovery();status();
  }
}
function edit(label,mutate) {
  const before=structuredClone(map);
  try{
    const replacement=mutate();
    if(replacement?.schemaVersion)map=replacement;
    commit(before,label);
    return true;
  }catch(error){
    map=before;
    queueMap();notice(error.message,true);
    return false;
  }
}
function setMap(source,{handle=null,unsaved=false,fit=true}={}) {
  map=source;openHandle=handle;history.reset();savedRevision=unsaved?undefined:history.revision;
  state.rect=null;state.selected.clear();state.hover=null;state.connector=null;
  state.waterId='';state.floodPreview=null;
  updateSource(fit);renderPalette();
  if(unsaved)queueRecovery();
}

function updateMinimapBase() {
  if(!map)return;
  const {width,height,cellMeters,origin}=map.grid;
  const k=Math.min((mini.width-12)/width,(mini.height-12)/height);
  const left=(mini.width-width*k)/2,top=(mini.height-height*k)/2;
  miniTransform={left,top,k,origin,cellMeters,width,height};
  const c=minimapBase.getContext('2d');
  c.fillStyle='#10191a';c.fillRect(0,0,mini.width,mini.height);
  const {materials,heights,voidMask,cliffEdges}=map.terrain;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,j=y*(width+1)+x;
    if(voidMask[i])continue;
    c.globalAlpha=1;
    c.fillStyle=terrainColors[materials[i]];
    c.fillRect(left+x*k,top+y*k,k+.5,k+.5);
    const z=(heights[j]+heights[j+1]+heights[j+width+1]+heights[j+width+2])/4;
    c.fillStyle=z>=0?'#ede4ad':'#101b1f';
    c.globalAlpha=clamp(Math.abs(z)*.024,0,.4);
    c.fillRect(left+x*k,top+y*k,k+.5,k+.5);
  }
  c.globalAlpha=1;
  c.fillStyle='#5592a0';
  const mx=x=>left+(x-origin[0])*k/cellMeters,my=y=>top+(y-origin[1])*k/cellMeters;
  c.beginPath();
  for(const water of packet?.editorWaters?.values()??[])for(const poly of water.wetFaces.values()){
    c.moveTo(mx(poly[0][0]),my(poly[0][1]));
    for(const [x,y] of poly.slice(1))c.lineTo(mx(x),my(y));
    c.closePath();
  }
  c.fill();
  c.strokeStyle='#262c24';c.lineWidth=2;c.beginPath();
  for(const {axis,x,y} of cliffEdges){
    c.moveTo(left+x*k,top+y*k);
    c.lineTo(left+(x+Number(axis==='x'))*k,top+(y+Number(axis==='y'))*k);
  }
  c.stroke();
  c.lineWidth=3;c.strokeStyle='#cbb18b';
  for(const row of state.visible.doodads?map.structures.filter(r=>r.start&&r.end):[]){
    c.beginPath();c.moveTo(mx(row.start[0]),my(row.start[1]));c.lineTo(mx(row.end[0]),my(row.end[1]));c.stroke();
  }
  for(const row of map.entities){
    if(!state.visible[row.kind==='unit'||row.editorBuilding?'units':'doodads'])continue;
    c.fillStyle=row.team==='player'?'#a7e6ab':row.team==='enemy'?'#f69586':row.kind==='unit'?'#c6bb8c':'#183331';
    c.beginPath();c.arc(mx(row.x),my(row.y),row.kind==='unit'?4:3,0,2*Math.PI);c.fill();
  }
  if(state.visible.locations){
    c.strokeStyle='#e5cd82';c.lineWidth=1.6;
    for(const row of map.locations)c.strokeRect(mx(row.rect.x),my(row.rect.y),row.rect.width*k/cellMeters,row.rect.height*k/cellMeters);
  }
  queueMinimap();
}
function queueMinimap(){
  if(!miniFrame)miniFrame=requestAnimationFrame(()=>{miniFrame=0;drawMinimap();});
}
function drawMinimap() {
  if(!miniTransform)return;
  const c=mini.getContext('2d'),{left,top,k,origin,cellMeters,width,height}=miniTransform;
  c.drawImage(minimapBase,0,0);
  const water=state.floodPreview;
  if(waterTool()&&water?.polygons){
    c.fillStyle='#b1e7dd9e';c.beginPath();
    for(const poly of water.polygons){
      poly.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](left+(x-origin[0])*k/cellMeters,top+(y-origin[1])*k/cellMeters));
      c.closePath();
    }
    c.fill();
  }
  const box=view.bounds();
  if(!box)return;
  const x=left+(box.x-origin[0])*k/cellMeters,y=top+(box.y-origin[1])*k/cellMeters,w=box.width*k/cellMeters,h=box.height*k/cellMeters;
  c.save();
  c.beginPath();c.rect(left,top,width*k,height*k);c.clip();
  c.fillStyle='#d9efd416';c.strokeStyle='#e7f2d6';c.lineWidth=2;
  c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h);
  c.restore();
}

function snapped(point,vertices=false) {
  if(!state.snap)return {...point,x:fixed(point.x,4),y:fixed(point.y,4)};
  const {origin,cellMeters}=projection();
  if(vertices)return {...point,...asWorld(Math.round((point.x-origin[0])/cellMeters),Math.round((point.y-origin[1])/cellMeters))};
  return {...point,...asWorld(point.cellX+.5,point.cellY+.5)};
}
function rowFor(hit,id) {
  const p=snapped(hit);
  const ground=hit.kind==='water'||hit.kind==='cliff'||hit.kind==='void'?map.terrain.surfaceId:hit.surfaceId??map.terrain.surfaceId;
  const base={id,x:p.x,y:p.y,surfaceId:ground,rotation:state.rotation*Math.PI/180};
  if(state.layer==='doodads'||state.building){
    return {...base,kind:'doodad',asset:state.layer==='units'?state.buildingAsset:state.asset,scale:state.scale,
      ...(state.layer==='units'?{editorBuilding:true}:null)};
  }
  const def=actors.get(state.actor);
  if(!def)throw Error('유닛을 선택하세요.');
  return {...base,kind:'unit',asset:def.id,team:state.team,radius:def.radius,
    ...(def.airborne?{airborne:true,z:state.airZ}:null)};
}
function validatePlacement(row,other=validPlacements) {
  if(!collision||!movement)throw Error('지지면을 불러오는 중입니다.');
  const placed=resolveCtePlacement(row,{collision,movement,bounds:packet.cte.playBounds,doodads:catalog,placements:other});
  if(row.kind==='unit'){
    const def=actors.get(row.asset);
    if(!def?.teams?.includes(row.team))throw Error('배우나 소속을 다시 선택하세요.');
  }
  return placed;
}
function placeEntity(hit,current) {
  const row=rowFor(hit,uniqueId(map,state.layer==='units'&&!state.building?'unit':'prop'));
  const cell=row.x+'|'+row.y+'|'+row.surfaceId;
  if(current.visited.has(cell))return;
  current.visited.add(cell);
  try{
    const p=validatePlacement(row,[...new Map([...validPlacements,...current.placed].map(obj=>[obj.id,obj])).values()]);
    map.entities.push(row);
    current.placed.push(p);
    current.changed=true;
    state.selected=new Set([row.id]);
    notice(idLabel(row)+' 배치됨');
    queueMap();
  }catch(error){
    notice(error.message,true);
  }
}
function locationAt(a,b) {
  const {cellMeters,origin,width,height}=projection();
  const x0=origin[0],y0=origin[1],right=x0+width*cellMeters,bottom=y0+height*cellMeters;
  const unit=state.snap?cellMeters:.05;
  let x=clamp(Math.min(a.x,b.x),x0,right-unit),y=clamp(Math.min(a.y,b.y),y0,bottom-unit);
  const x1=clamp(Math.max(a.x,b.x),x+unit,right),y1=clamp(Math.max(a.y,b.y),y+unit,bottom);
  return {x:fixed(x,4),y:fixed(y,4),width:fixed(x1-x,4),height:fixed(y1-y,4)};
}
function placementOverlay() {
  const hit=state.hover;
  if(!selectable()||state.mode!=='paint'||!hit||!['doodads','units'].includes(state.layer)||state.layer==='doodads'&&state.structure)return null;
  const row=rowFor(hit,'preview');
  let valid=false,z=hit.z;
  try{
    const p=validatePlacement(row);
    valid=true;z=p.z;
    return {...p,valid,kind:row.kind,radius:p.radius};
  }catch(error){
    if(!pointer)notice(error.message,true);
  }
  return {...row,z,valid,radius:row.radius??.38};
}
function updateOverlay() {
  if(!view||!map)return;
  const hit=state.hover;
  let brush=null,rect=state.rect?worldRect(state.rect):null,connector=null;
  if(hit&&state.layer==='terrain'&&state.mode==='paint'&&selectable()&&!['fill','flood','flow'].includes(state.tool)){
    brush={cells:brushCells(map,hit.cellX,hit.cellY,state.ctrl?9:state.size,state.shape)};
  }
  if(pointer?.rubber)rect=pointer.rubber;
  const showFalls=state.layer==='doodads'&&state.structure==='waterfall'&&state.mode==='paint'&&selectable();
  if(state.connector&&hit&&state.layer==='doodads'&&!showFalls){
    const end=snapped(hit,true);
    const floor=movement?.surfaceAt(end.x,end.y);
    connector={start:state.connector,end:{...end,z:floor?.z??end.z},width:state.width,valid:!!floor};
  }
  const ghost=placementOverlay();
  const preview=state.tool==='flood'&&waterTool()?state.floodPreview:null;
  const activeWater=waterTool()?selectedWater():null;
  let waterFlow=null;
  if(pointer?.action==='flow'&&pointer.lastHit){
    const {row,start,lastHit}=pointer;
    waterFlow={start,end:{x:lastHit.x,y:lastHit.y,z:row.level}};
  }else if(activeWater){
    const seed=activeWater.seed,cell=activeWater.cells?.[0];
    const anchor=seed??(cell&&asWorld(cell[0]+.5,cell[1]+.5));
    const [x,y]=waterFlowOf(activeWater),z=activeWater.level;
    if(anchor&&(x||y))waterFlow={start:{x:anchor.x,y:anchor.y,z},end:{x:anchor.x+x,y:anchor.y+y,z}};
  }
  view.setOverlay({brush,selection:{ids:state.selected,rect},ghost,connector,
    waterPreview:preview?.polygons?preview:null,waterFlow,
    waterfallCandidates:showFalls?fallCandidates():null,waterfallPath:showFalls?pointer?.path??state.fallPath:null});
}
function brushAt(hit,current,e) {
  const cell=[hit.cellX,hit.cellY],before=current.lastCell??cell;
  const centers=(current.lastCell?lineCells(before,cell):[cell]);
  current.lastCell=cell;
  state.ctrl=!!e.ctrlKey;
  const config={tool:state.tool,material:state.material,level:state.tool==='water'?state.waterLevel:state.level,
    amount:state.amount,falloff:state.falloff,flow:[state.flowX,state.flowY]};
  if(state.tool==='fill'){
    if(!current.changed){
      fillMaterial(map,...cell,state.material);
      current.changed=true;
      queueMap();
    }
    return;
  }
  const cells=new Map();
  let changed=false;
  const blended=state.falloff==='soft'&&['raise','lower','plateau','smooth'].includes(state.tool);
  for(const [x,y] of centers){
    const size=state.ctrl?9:state.size,key=[x,y,size].join(',');
    if(current.visited.has(key))continue;
    current.visited.add(key);
    const stamp=brushCells(map,x,y,size,state.shape);
    if(blended)changed=current.terrain.apply(stamp,{...config,center:[x,y],brushSize:size})||changed;
    else for(const cell of stamp)cells.set(cell.join(','),cell);
  }
  if(cells.size)changed=current.terrain.apply([...cells.values()],config)||changed;
  if(changed){current.changed=true;queueMap();}
}

function hitAt(e) {
  const surface=waterTool()&&state.tool==='flood'&&!e.altKey?'ground':'any';
  return view.pick(e.clientX,e.clientY,{surface});
}

function waterAt(hit) {
  if(hit?.kind==='water')return map.water.find(row=>row?.id===hit.id);
  const above=hit&&collision?.support(hit.x,hit.y,Infinity,face=>face.kind==='water'&&face.a.z>hit.z+1e-7);
  return above&&map.water.find(row=>row?.id===above.id);
}
function chooseWater(row) {
  state.waterId=row?.id??'';
  state.floodPreview=null;
  if(row){
    state.waterLevel=row.level;
    [state.flowX,state.flowY]=waterFlowOf(row);
  }else {state.flowX=0;state.flowY=0;}
  const level=$('palette').querySelector('[data-setting=waterLevel]');
  if(row&&level)level.value=row.level;
  renderWaterControls();updateOverlay();queueMinimap();
}
function cancelFlood() {
  state.floodPreview=null;
  renderWaterControls();updateOverlay();queueMinimap();
}
function floodSource(source,preview,join=[]) {
  const old=selectedWater()??source.water.find(item=>join.includes(item?.id)),id=old?.id??uniqueId(source,'water');
  source.waterPolicy='depth';
  const row={...old,id,level:preview.level,seed:preview.seed,halves:preview.halves,cells:preview.cells,
    flow:waterFlowOf(old)};
  source.water=source.water.filter(item=>item?.id===id||!join.includes(item?.id));
  const at=source.water.findIndex(item=>item?.id===id);
  if(at<0)source.water.push(row);else source.water[at]=row;
  if(join.length)source.structures=source.structures.map(item=>item.kind==='waterfall'?
    {...item,from:join.includes(item.from)?id:item.from,to:join.includes(item.to)?id:item.to}:item);
  return id;
}
function floodPreview(seed=selectedWater()?.seed) {
  finishQueued();
  try{
    if(!seed)throw Error('새 시작점을 지정하려면 수위 아래 지면을 클릭하세요.');
    const row=selectedWater(),id=row?.id;
    const result=previewCteFlood(map,seed,state.waterLevel,{excludeId:id});
    const actual=packet?.editorWaters?.get(id)?.wetFaces;
    const covered=new Set(result.halves.map(([x,y,half])=>(y*map.grid.width+x)*2+half));
    const removePolygons=[...actual??[]].filter(([index])=>!covered.has(index)).map(([,poly])=>poly);
    const extra=result.contacts.some(c=>c.kind==='overlap'||(c.kind==='adjacent'&&c.differentLevel))?[]:
      (()=>{
        const draft=structuredClone(map);floodSource(draft,result);
        return buildCtePacket(draft,catalog,{draft:true}).diagnostics.filter(issue=>!issues.some(a=>a.id===issue.id&&a.message===issue.message));
      })();
    state.floodPreview={...result,removePolygons,guideLevel:row?.level,issues:extra,
      oldCount:actual?.size??0,removed:removePolygons.length,added:[...covered].filter(i=>!actual?.has(i)).length};
    notice('물 미리보기 · 적용하면 수면만 생깁니다.');
  }catch(error){
    state.floodPreview={error:error.message};notice(error.message,true);
  }
  renderWaterControls();updateOverlay();queueMinimap();
}
function applyFlood(merge=false) {
  const preview=state.floodPreview;
  if(!waterTool()||!selectable()||!preview?.polygons)return;
  const overlaps=preview.contacts.filter(c=>c.kind==='overlap');
  if((overlaps.length&&(!merge||overlaps.some(c=>c.differentLevel)))||preview.contacts.some(c=>c.kind==='adjacent'&&c.differentLevel))return;
  const joined=[...new Set(overlaps.map(c=>c.id))];
  if(joined.length&&!window.confirm(`${joined.join(', ')}의 수면을 병합하고 폭포 참조를 다시 연결하시겠습니까?`))return;
  let id;
  if(edit(joined.length?'수역 병합':'물 채우기',()=>{
    if(joined.length){
      const draft=structuredClone(map);id=floodSource(draft,preview,joined);
      const references=new Set(map.structures.filter(row=>joined.includes(row.from)||joined.includes(row.to)).map(row=>row.id));
      const error=buildCtePacket(draft,catalog,{draft:true}).diagnostics.find(issue=>references.has(issue.id));
      if(error)throw Error(error.message);
      return draft;
    }
    id=floodSource(map,preview);
  })){
    chooseWater(map.water.find(row=>row?.id===id));notice('수면을 적용했습니다.');
  }
}
function drainWater() {
  const active=selectedWater();
  if(!active||!waterTool()||!selectable())return;
  const falls=map.structures.filter(row=>row.from===active.id||row.to===active.id);
  if(falls.length&&!window.confirm(`배수하면 ${falls.map(row=>row.id).join(', ')} 연결을 수정해야 합니다. 배수하시겠습니까?`))return;
  edit('수역 배수',()=>{map.water=map.water.filter(row=>row?.id!==active.id);});
  chooseWater();notice('수면을 제거했습니다.');
}
function floodClick(hit) {
  const ids=hit.triangleId?.split('/'),half=Number(ids?.at(-1));
  const seed={x:hit.x,y:hit.y,...(ids?.at(-3)==='cell'&&(half===0||half===1)?{triangle:[hit.cellX,hit.cellY,half]}:null)};
  floodPreview(seed);
}
function objectAt(e) {
  return view.pickObject(e.clientX,e.clientY,state.layer);
}
function frameSelection(a,b) {
  const x=Math.min(a.cellX,b.cellX),y=Math.min(a.cellY,b.cellY);
  return {x,y,width:Math.abs(a.cellX-b.cellX)+1,height:Math.abs(a.cellY-b.cellY)+1};
}
function rowAt(id) {
  return [...map.entities,...map.structures,...map.locations].find(row=>row.id===id);
}
function removeSelection() {
  const ids=state.selected;
  map.entities=map.entities.filter(row=>!ids.has(row.id));
  map.structures=map.structures.filter(row=>!ids.has(row.id));
  map.locations=map.locations.filter(row=>!ids.has(row.id));
  ids.clear();
}
function putRow(row) {
  const rows=row.rect?map.locations:row.start?map.structures:map.entities;
  const i=rows.findIndex(old=>old.id===row.id);
  if(i<0)rows.push(row);else rows[i]=row;
}
function choose(id,extend=false) {
  if(!extend)state.selected.clear();
  if(id){
    if(extend&&state.selected.has(id))state.selected.delete(id);
    else state.selected.add(id);
  }
  for(const button of all('#layer-items [data-item]'))button.setAttribute('aria-pressed',state.selected.has(button.dataset.item));
  updateOverlay();
}
function applyDrag(current,hit) {
  const from=snapped(current.hit,state.layer==='locations'),to=snapped(hit,state.layer==='locations');
  const dx=to.x-from.x,dy=to.y-from.y;
  for(const row of current.rows){
    const moved=translateItem(row,dx,dy);
    if(current.resizeId===row.id){
      const rect=row.rect;
      const opposite={x:current.handle.east?rect.x:rect.x+rect.width,y:current.handle.south?rect.y:rect.y+rect.height};
      const corner={x:(current.handle.east?rect.x+rect.width:rect.x)+dx,y:(current.handle.south?rect.y+rect.height:rect.y)+dy};
      moved.rect=locationAt(opposite,corner);
    }
    if(!moved.rect&&!moved.start&&current.rows.length===1&&moveSupport(hit))
      moved.surfaceId=hit.surfaceId;
    putRow(moved);
  }
  current.changed=true;
  queueMap();
}
const moveSupport=hit=>hit.surfaceId&&['ground','deck','bridge','stairs','ramp'].includes(hit.kind);
function locationHandle(e) {
  if(state.layer!=='locations'||state.selected.size!==1)return null;
  const [id]=state.selected,row=rowAt(id);
  if(!row?.rect)return null;
  const r=row.rect;
  for(const east of [false,true])for(const south of [false,true]){
    const screen=view.screen(r.x+(east?r.width:0),r.y+(south?r.height:0));
    if(screen&&Math.hypot(e.clientX-screen.x,e.clientY-screen.y)<12)return {id,east,south};
  }
  return null;
}
function connectorClick(hit) {
  const p=snapped(hit,true);
  if(!state.connector){
    state.connector=p;notice('끝점을 클릭하세요.');updateOverlay();return;
  }
  const start=state.connector;
  state.connector=null;
  const kind=state.structure,id=uniqueId(map,kind);
  const row={id,kind,start:[start.x,start.y],end:[p.x,p.y],
    ...(kind==='waterfall'?{from:state.waterFrom,to:state.waterTo}:{width:state.width})};
  edit(structureNames[kind]+' 설치',()=>{
    map.structures.push(row);
    const draft=buildCtePacket(map,catalog,{draft:true});
    const issue=draft.diagnostics?.find(problem=>problem.id===id);
    if(issue)throw Error(issue.message);
    state.selected=new Set([id]);notice(structureNames[kind]+' 설치됨');
  });
  updateOverlay();
}

function waterfallTool() {
  return state.mode==='paint'&&state.layer==='doodads'&&state.structure==='waterfall'&&selectable();
}
function waterfallPoint(event,hit) {
  const options={from:state.waterFrom,to:state.waterTo};
  let pick;
  for(const candidate of fallCandidates()){
    if(options.from&&candidate.from!==options.from||options.to&&candidate.to!==options.to)continue;
    const a=view.screen(...candidate.start,candidate.upperZ),b=view.screen(...candidate.end,candidate.upperZ);
    const x=b.x-a.x,y=b.y-a.y;
    const t=clamp(((event.clientX-a.x)*x+(event.clientY-a.y)*y)/(x*x+y*y||1),0,1);
    const d=Math.hypot(a.x+x*t-event.clientX,a.y+y*t-event.clientY);
    if(d<14&&(!pick||d<pick.distance))pick={candidate,distance:d,
      point:candidate.start.map((v,i)=>v+(candidate.end[i]-v)*t)};
  }
  return pick??(hit&&nearestWaterfallCandidate(fallCandidates(),[hit.x,hit.y],options));
}
function traceFall(start,end) {
  const {from,to}=start.candidate;
  return traceWaterfall(fallCandidates(),start.point,end.point,{from,to});
}
function placeFall(start,end) {
  try{
    const {from,to,lip,start:a,end:b}=traceFall(start,end);
    const id=uniqueId(map,'waterfall');
    if(!edit('폭포 설치',()=>{
      map.structures.push({id,kind:'waterfall',from,to,start:a,end:b,lip});
      const issue=buildCtePacket(map,catalog,{draft:true}).diagnostics.find(row=>row.id===id);
      if(issue)throw Error(issue.message);
      state.selected=new Set([id]);
    }))return false;
    state.connector=null;state.fallPath=null;notice('폭포를 연결했습니다.');return true;
  }catch(error){notice(error.message,true);return false;}
}

function beginPointer(e) {
  if(pointer||!map||dialog.open)return;
  if(e.button===1||e.button===2){
    e.preventDefault();
    pointer={id:e.pointerId,action:e.button===1?'pan':'orbit',x:e.clientX,y:e.clientY,travel:0};
    world.setPointerCapture(e.pointerId);return;
  }
  if(e.button!==0)return;
  const hit=hitAt(e);
  if(!hit&&!waterfallTool())return;
  if(!selectable()){notice('표시된 잠금 해제 계층을 선택하세요.',true);return;}
  world.focus({preventScroll:true});e.preventDefault();
  state.hover=hit;
  if(e.altKey){if(hit)sampleAt(e,hit);return;}
  if(waterfallTool()){
    const start=waterfallPoint(e,hit);
    if(start){
      pointer={id:e.pointerId,action:'waterfall',start,hit,x:e.clientX,y:e.clientY};
      world.setPointerCapture(e.pointerId);return;
    }
    if(!fallCandidates().length&&hit&&state.waterFrom&&state.waterTo){connectorClick(hit);return;}
    notice('상류와 하류가 맞닿는 입술을 고르세요.',true);return;
  }
  if(state.mode==='paint'&&state.layer==='doodads'&&state.structure){connectorClick(hit);return;}
  if(waterTool()){
    if(state.tool==='flood'){floodClick(hit);return;}
    const row=waterAt(hit);
    if(state.tool==='flow'){
      if(!row){notice('흐름을 바꿀 수면 위에서 시작하세요.',true);return;}
      chooseWater(row);
      const start={x:hit.x,y:hit.y,z:row.level};
      pointer={id:e.pointerId,action:'flow',row,start,x:e.clientX,y:e.clientY};
      world.setPointerCapture(e.pointerId);return;
    }
    if(row?.halves){chooseWater(row);notice('선택 수역 배수로 수면을 제거합니다.');return;}
  }
  const prior=state.mode==='select'&&state.layer==='terrain'?null:structuredClone(map);
  const current=pointer={id:e.pointerId,hit,prior,visited:new Set(),placed:[],x:e.clientX,y:e.clientY,travel:0};
  world.setPointerCapture(e.pointerId);
  if(state.mode==='select'){
    if(state.layer==='terrain'){
      current.action='selectTerrain';
      state.rect=frameSelection(hit,hit);
    }else {
      const handle=locationHandle(e),row=handle?rowAt(handle.id):objectAt(e);
      if(row){
        if(e.shiftKey||!state.selected.has(row.id))choose(row.id,e.shiftKey);
        current.action=e.shiftKey?'click':'moveItems';
        current.rows=selectionItems().map(row=>structuredClone(row));
        if(handle){current.resizeId=handle.id;current.handle=handle;}
      }else{
        current.action='selectItems';current.add=e.shiftKey;
        if(!e.shiftKey)state.selected.clear();
      }
    }
  }else if(state.layer==='terrain'){
    current.action='terrain';
    current.terrain=createTerrainStroke(map);
    try{brushAt(hit,current,e);}catch(error){finishPointer(e,true);notice(error.message,true);return;}
  }else if(state.layer==='locations'){
    current.action='newLocation';
    current.start=snapped(hit,true);
    current.rubber=locationAt(current.start,current.start);
  }else {
    current.action='place';current.prevPlace=[hit.cellX,hit.cellY];placeEntity(hit,current);
  }
  updateOverlay();status();
}
function movePointer(e) {
  if(!map)return;
  const hit=hitAt(e);
  const current=pointer;
  if(!current||current.id!==e.pointerId){
    state.hover=hit;state.ctrl=e.ctrlKey;
    if(state.connector?.candidate&&waterfallTool()){
      const end=waterfallPoint(e,hit);
      try{state.fallPath=end?traceFall(state.connector,end):null;}catch{state.fallPath=null;}
    }
    updateOverlay();status();return;
  }
  if(current.action==='pan'||current.action==='orbit'){
    const dx=e.clientX-current.x,dy=e.clientY-current.y;
    current.travel+=Math.hypot(dx,dy);
    if(current.travel>=4){
      world.classList.add('moving');
      if(current.action==='pan')view.pan(dx,dy);else {view.orbit(dx,dy);state.view='orbit';}
    }
    current.x=e.clientX;current.y=e.clientY;status();return;
  }
  if(current.action==='waterfall'){
    const end=waterfallPoint(e,hit);
    current.end=end;current.travel=Math.hypot(e.clientX-current.x,e.clientY-current.y);
    try{current.path=end?traceFall(current.start,end):null;}catch{current.path=null;}
    updateOverlay();return;
  }
  if(current.action==='flow'){
    current.lastHit=view.pointOnPlane?.(e.clientX,e.clientY,current.row.level)??hit;
    current.travel=Math.hypot(e.clientX-current.x,e.clientY-current.y);
    state.hover=hit;updateOverlay();status();return;
  }
  if(!hit)return;
  current.lastHit=hit;
  state.hover=hit;
  current.travel=Math.hypot(e.clientX-current.x,e.clientY-current.y);
  const samples=e.getCoalescedEvents?.()??[];
  if(current.action==='terrain'){
    try{
      for(const sample of samples){
        const p=hitAt(sample);
        if(p)brushAt(p,current,e);
      }
      brushAt(hit,current,e);
    }catch(error){finishPointer(e,true);notice(error.message,true);return;}
  }
  if(current.action==='place'){
    if(state.snap&&current.prevPlace){
      for(const [x,y] of lineCells(current.prevPlace,[hit.cellX,hit.cellY])){
        const p=asWorld(x+.5,y+.5),surface=movement?.surfaceAt(p.x,p.y);
        if(surface)placeEntity({...surface,cellX:x,cellY:y},current);
      }
    }
    placeEntity(hit,current);
    current.prevPlace=[hit.cellX,hit.cellY];
  }
  if(current.action==='selectTerrain')state.rect=frameSelection(current.hit,hit);
  if(current.action==='selectItems'&&current.travel>4)current.rubber=locationAt(current.hit,hit);
  if(current.action==='newLocation')current.rubber=locationAt(current.start,snapped(hit,true));
  if(current.action==='moveItems'&&current.travel>4)applyDrag(current,hit);
  updateOverlay();status();
}
function finishPointer(e,cancel=false) {
  const p=pointer;
  if(!p||e?.pointerId!==undefined&&e.pointerId!==p.id)return;
  pointer=null;
  world.classList.remove('moving');
  if(world.hasPointerCapture(p.id))world.releasePointerCapture(p.id);
  if(p.action==='orbit'&&p.travel<4){
    state.connector=null;state.fallPath=null;state.rect=null;state.selected.clear();cancelFlood();notice('');
  }
  if(cancel){
    if(p.prior){map=p.prior;queueMap();}
    updateOverlay();status();return;
  }
  if(p.action==='waterfall'){
    if(p.travel>4){
      if(p.end)placeFall(p.start,p.end);
      else notice('이어지는 절벽 입술에서 드래그를 끝내세요.',true);
    }else if(state.connector?.candidate)placeFall(state.connector,p.start);
    else{state.connector=p.start;notice('같은 입술의 끝점을 클릭하세요.');}
    updateOverlay();return;
  }
  if(p.action==='flow'){
    if(p.lastHit&&p.travel>=3){
      const flow=[fixed(p.lastHit.x-p.start.x,3),fixed(p.lastHit.y-p.start.y,3)];
      edit('수역 흐름 방향',()=>{map.water=map.water.map(row=>row?.id===p.row.id?{...row,flow}:row);});
      notice('흐름 방향을 저장했습니다.');
    }
    renderWaterControls();updateOverlay();return;
  }
  let editLocation;
  try{
    if(p.terrain)p.terrain.finish();
    if(p.action==='selectItems'&&p.rubber){
      const r=p.rubber;
      for(const row of itemCollection(map,state.layer)){
        const {x,y}=anchorOf(row);
        if(x>=r.x&&x<=r.x+r.width&&y>=r.y&&y<=r.y+r.height){
          if(p.add&&state.selected.has(row.id))state.selected.delete(row.id);
          else state.selected.add(row.id);
        }
      }
    }
    if(p.action==='newLocation'){
      editLocation={id:uniqueId(map,'loc'),name:'위치 '+(map.locations.length+1),note:'',rect:p.rubber};
      putRow(editLocation);state.selected=new Set([editLocation.id]);p.changed=true;
    }
    if(p.changed&&p.prior)commit(p.prior,p.terrain?terrainTools[state.tool]:state.layer==='locations'?'위치 편집':state.layer==='terrain'?'지형 편집':'배치 편집');
  }catch(error){map=p.prior;queueMap();notice(error.message,true);}
  updateOverlay();renderIssues();status();
  if(editLocation)properties();
}
function sampleAt(e,hit) {
  if(state.layer==='terrain'){
    const i=hit.cellY*map.grid.width+hit.cellX;
    state.material=map.terrain.materials[i];
    state.level=fixed(hit.z,3);
    if(hit.kind==='water')state.waterLevel=fixed(hit.z,3);
    notice(materialNames[state.material]+' · '+state.level+' m 채취');
  }else {
    const picked=objectAt(e),row=picked&&rowAt(picked.id);
    if(!row)return;
    if(row.start){
      state.structure=row.kind;state.width=row.width??2.5;
      state.waterFrom=row.from??'';state.waterTo=row.to??'';
    }else if(row.kind==='unit'){
      const actor=cteActor(row);
      if(actor){state.actor=actor.id;state.team=row.team??actor.team;state.building=false;state.airZ=row.z??state.airZ;}
      state.rotation=fixed((row.rotation??0)*180/Math.PI,2);
    }else if(row.kind==='doodad'){
      if(row.editorBuilding){state.buildingAsset=row.asset;state.building=true;}
      else {state.asset=row.asset;state.structure='';}
      state.scale=row.scale??1;state.rotation=fixed((row.rotation??0)*180/Math.PI,2);
    }else choose(row.id);
    notice(idLabel(row)+' 채취');
  }
  renderPalette();updateOverlay();
}

function showDialog(title,content,apply,label='적용') {
  dialogUpdate=null;dialogAction=null;
  $('dialog-title').textContent=title;
  $('dialog-body').innerHTML=content;
  $('dialog-confirm').textContent=label;
  dialogApply=apply;
  if(!dialog.open)dialog.showModal();
  const first=$('dialog-body').querySelector('input,textarea,select,button');
  first?.focus();
}
function properties() {
  if(!selectable())return;
  const [row]=selectionItems();
  if(!row){notice('속성을 볼 항목을 선택하세요.');return;}
  if(row.rect){
    const r=row.rect;
    showDialog('위치 속성',textInput('name','이름',row.name)+
      number('x','X m',r.x,'step="any"')+number('y','Y m',r.y,'step="any"')+
      number('width','너비 m',r.width,'min=".05" step="any"')+number('height','높이 m',r.height,'min=".05" step="any"')+
      `<label><span>Note</span><textarea name="note" rows="6" aria-label="Location Note">${encode(row.note)}</textarea></label>`,data=>edit('위치 속성',()=>{
        putRow({...row,name:data.get('name'),note:data.get('note'),rect:{...row.rect,x:+data.get('x'),y:+data.get('y'),width:+data.get('width'),height:+data.get('height')}});
      }));
    return;
  }
  if(row.start){
    const waterOptions=map.water.filter(w=>w?.id).map(w=>[w.id,w.id]);
    const setting=row.kind==='waterfall'
      ?menuSelect('from','상류',waterOptions,row.from)+menuSelect('to','하류',waterOptions,row.to)
      :number('width','너비 m',row.width,'min=".8" step="any"');
    showDialog(idLabel(row)+' 속성',number('sx','시작 X m',row.start[0],'step="any"')+
      number('sy','시작 Y m',row.start[1],'step="any"')+number('ex','끝 X m',row.end[0],'step="any"')+
      number('ey','끝 Y m',row.end[1],'step="any"')+setting,data=>edit('연결 구조 속성',()=>{
        const start=[+data.get('sx'),+data.get('sy')],end=[+data.get('ex'),+data.get('ey')];
        const from=data.get('from'),to=data.get('to');
        if(row.kind==='waterfall'&&row.lip&&(from!==row.from||to!==row.to||String(start)!==String(row.start)||String(end)!==String(row.end))){
          const traced=traceWaterfall(fallCandidates(),start,end,{from,to});
          putRow({...row,start:traced.start,end:traced.end,lip:traced.lip,from:traced.from,to:traced.to});
        }else putRow({...row,start,end,...(row.kind==='waterfall'?{from,to}:{width:+data.get('width')})});
      }));
    return;
  }
  const actor=cteActor(row),surfaceOptions=[[map.terrain.surfaceId,'지표면'],...(packet?.cte?.links??[]).map(link=>[link.id,link.id])];
  const team=actor?menuSelect('team','소속',actor.teams.map(t=>[t,teamNames[t]]),row.team??actor.team):'';
  const height=row.airborne?number('z','공중 Z m',row.z,'step="any"'):number('zOffset','지지면 오프셋 m',row.zOffset??0,'step="any"');
  showDialog(idLabel(row)+' 속성',textInput('name','이름',row.name??idLabel(row))+
    number('x','X m',row.x,'step="any"')+number('y','Y m',row.y,'step="any"')+
    number('rotation','방향 °',fixed((row.rotation??0)*180/Math.PI),'step="any"')+
    number('scale','크기',row.scale??1,'min=".25" max="3" step="any"')+
    menuSelect('surfaceId','지지면',surfaceOptions,row.surfaceId)+height+team,data=>edit('배치 속성',()=>{
      const scale=+data.get('scale');
      putRow({...row,x:+data.get('x'),y:+data.get('y'),name:data.get('name'),rotation:+data.get('rotation')*Math.PI/180,
        scale,surfaceId:data.get('surfaceId'),...(row.airborne?{z:+data.get('z')}:{zOffset:+data.get('zOffset')}),
        ...(actor?{asset:row.asset??actor.id,team:data.get('team'),radius:actor.radius*scale}:null)});
    }));
}

function copySelection() {
  if(!selectable())return false;
  if(state.layer==='terrain'){
    if(!state.rect){notice('복사할 지형을 드래그로 선택하세요.');return false;}
    state.clipboard={layer:'terrain',data:copyTerrain(map,state.rect)};
  }else{
    const rows=selectionItems();
    if(!rows.length){notice('복사할 항목을 선택하세요.');return false;}
    const points=rows.map(anchorOf);
    state.clipboard={layer:state.layer,data:structuredClone(rows),origin:{x:Math.min(...points.map(p=>p.x)),y:Math.min(...points.map(p=>p.y))}};
  }
  notice('선택 영역을 복사했습니다.');
  return true;
}
function deleteSelection() {
  if(!selectable())return;
  if(state.layer==='terrain'){
    const r=state.rect;
    if(!r){notice('지울 셀을 드래그로 선택하세요.');return;}
    edit('지형 지우기',()=>{
      clearTerrain(map,r);
    });
  }else if(state.selected.size)edit('선택 삭제',removeSelection);
}
function pasteSelection(zOffset=0) {
  const clip=state.clipboard;
  if(!clip||clip.layer!==state.layer||!selectable()){
    notice('같은 계층에서 선택을 복사한 뒤 붙여넣으세요.');return;
  }
  const fallback=state.rect?[state.rect.x,state.rect.y]:[Math.floor(map.grid.width/2),Math.floor(map.grid.height/2)];
  const cell=state.hover?[state.hover.cellX,state.hover.cellY]:fallback;
  if(state.layer==='terrain'){
    edit('지형 붙여넣기',()=>{
      pasteTerrain(map,clip.data,...cell,zOffset);
      state.rect=null;
    });
  }else{
    const target=state.hover?snapped(state.hover,state.layer==='locations'):asWorld(cell[0]+.5,cell[1]+.5);
    edit('항목 붙여넣기',()=>{
      const ids=new Set();
      for(const row of clip.data){
        const clone=translateItem(row,target.x-clip.origin.x,target.y-clip.origin.y);
        clone.id=uniqueId(map,row.rect?'loc':row.start?row.kind:row.kind==='unit'?'unit':'prop');
        if(clone.airborne)clone.z+=zOffset;
        putRow(clone);ids.add(clone.id);
      }
      const temp=buildCtePacket(map,catalog,{draft:true});
      const trouble=temp.diagnostics?.find(issue=>ids.has(issue.id));
      if(trouble)throw Error(trouble.message);
      state.selected=ids;
    });
  }
}
function changedCheck() {
  return !dirty()||window.confirm('저장하지 않은 지도가 있습니다. 다른 지도를 여시겠습니까?');
}
function readSource(raw) {
  const source=loadCteMap(raw);
  buildCtePacket(source,catalog,{draft:true});
  return source;
}
function newMap() {
  if(!changedCheck())return;
  const tiles=CTE_TILESETS.map(({id,name})=>[id,name]),initial=CTE_TILESETS[0];
  showDialog('새 지도',textInput('title','이름','새 지도')+
    menuSelect('tileset','타일셋',tiles,initial.id)+number('width','가로 셀',32,cellCountInput)+
    number('height','세로 셀',24,cellCountInput)+number('cell','셀 크기 m',1.6,'min=".4" max="8" step="any"')+
    menuSelect('material','초기 재질',Object.entries(materialNames),initial.material)+
    number('initialHeight','초기 절대고도 m',initial.height,'min="-100000" max="100000" step="any"')+
    '<output id="world-size" class="dialog-info"></output><p class="tool-help">축당 4~256셀 · 최대 65,536셀</p>',data=>{
      const material=data.get('material'),initialHeight=+data.get('initialHeight');
      const source=createMap({title:data.get('title'),tileset:data.get('tileset'),material,initialHeight,
        width:+data.get('width'),height:+data.get('height'),cellMeters:+data.get('cell')});
      state.material=material;state.level=initialHeight;
      setMap(source,{unsaved:true});
      notice('새 지도를 만들었습니다.');
    },'만들기');
  dialogUpdate=()=>{
    const data=new FormData(form),m=+data.get('cell');
    $('world-size').textContent=`${fixed(+data.get('width')*m,2)} × ${fixed(+data.get('height')*m,2)} m`;
  };
  dialogUpdate();
}
async function openMap(forceImport=false) {
  if(!changedCheck())return;
  if(!forceImport&&window.showOpenFilePicker){
    try{
      const [handle]=await window.showOpenFilePicker({multiple:false,types:[{description:'혼로 지도',accept:{'application/json':['.json']}}]});
      setMap(readSource(await (await handle.getFile()).text()),{handle});
      notice('지도를 열었습니다.');
      return;
    }catch(error){
      if(error.name==='AbortError')return;
      if(!['SecurityError','NotAllowedError','NotSupportedError'].includes(error.name)){notice(error.message,true);return;}
    }
  }
  mapFile.click();
}
function markSaved(revision) {
  savedRevision=revision;
  if(!dirty())localStorage.removeItem(storageKey);
  status();
  notice(issues.length?'검사 오류가 남은 지도 초안을 저장했습니다.':'JSON 지도를 저장했습니다.');
}
function download(json,name) {
  const url=URL.createObjectURL(new Blob([json],{type:'application/json;charset=UTF-8'}));
  const anchor=Object.assign(document.createElement('a'),{href:url,download:name});
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),500);
}
async function saveMap(as=false,exportFile=false) {
  finishQueued();
  const json=serializeCteMap(map),revision=history.revision,filename=map.mapId+'.hmap.json';
  let handle=as?null:openHandle;
  if(!exportFile&&(handle||window.showSaveFilePicker)){
    try{
      handle??=await window.showSaveFilePicker({suggestedName:filename,types:[{description:'혼로 지도',accept:{'application/json':['.json']}}]});
      const output=await handle.createWritable();
      await output.write(json);
      await output.close();
      openHandle=handle;
      markSaved(revision);
      return;
    }catch(error){
      if(error.name==='AbortError')return;
      if(!['SecurityError','NotAllowedError','NotSupportedError'].includes(error.name)){notice(error.message,true);return;}
    }
  }
  download(json,filename);
  markSaved(revision);
}
function recover() {
  const saved=localStorage.getItem(storageKey);
  if(!saved){notice('복구할 지도가 없습니다.');return;}
  if(changedCheck())setMap(readSource(saved),{unsaved:true});
}

function strictCompile() {
  const result=buildCtePacket(map,catalog);
  for(const row of map.entities.filter(row=>row.kind==='unit')){
    const actor=cteActor(row);
    if(!actor||!actor.teams.includes(row.team??actor.team))throw Error(`${row.id} · 배우와 소속을 다시 선택하세요.`);
  }
  return result;
}
function openPlaytest() {
  if(pointer)finishPointer(undefined);
  finishQueued();
  try{
    strictCompile();
    if(!map.entities.some(row=>row.kind==='unit'&&cteActor(row)?.cls&&(row.team??cteActor(row)?.team)==='player'))
      throw Error('플레이테스트를 시작하려면 아군 동행을 하나 이상 배치하세요.');
    sessionStorage.setItem(playKey,JSON.stringify(map));
    $('play-status').textContent='전장을 준비하는 중…';
    $('playtest').hidden=false;
    const playUrl=new URL('../../?field=cte-editor-test',location.href);
    const look=map.environment?.look??map.environment?.lighting;
    if(typeof look==='string'&&look)playUrl.searchParams.set('look',look);
    $('test-game').src=playUrl;
  }catch(error){notice(error.message,true);}
}
function closePlaytest() {
  $('playtest').hidden=true;
  $('test-game').removeAttribute('src');
  sessionStorage.removeItem(playKey);
  world.focus({preventScroll:true});
  notice('편집 상태로 돌아왔습니다.');
}
function optionDialog() {
  const look=map.environment?.look??map.environment?.lighting??'';
  const looks=lightPresets.some(([id])=>id===look)?lightPresets:[...lightPresets,[look,String(look)]];
  showDialog('지도 속성',textInput('title','이름',title())+textInput('id','지도 ID',map.mapId)+
    menuSelect('look','조명',looks,look),data=>edit('지도 속성',()=>{
    const id=data.get('id');
    if(!/^[a-z0-9][a-z0-9-]*$/.test(id))throw Error('지도 ID는 소문자, 숫자, 하이픈으로 작성하세요.');
    map.mapId=id;
    map.environment={...map.environment,title:data.get('title')};
    const nextLook=data.get('look');
    if(nextLook!==look){
      if(nextLook)map.environment.look=nextLook;
      else {delete map.environment.look;delete map.environment.lighting;}
    }
  }));
}
function resizeDialog() {
  if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}
  let preview,inputs;
  const compute=data=>{
    const args=[+data.get('width'),+data.get('height'),data.get('anchor')];
    if(inputs!==args.join(',')){preview=resizeMap(map,...args);inputs=args.join(',');}
    return preview;
  };
  showDialog('지도 크기 변경',number('width','가로 셀',map.grid.width,cellCountInput)+number('height','세로 셀',map.grid.height,cellCountInput)+
    menuSelect('anchor','고정할 위치',RESIZE_ANCHORS,'center')+
    '<output id="resize-summary" class="dialog-info"></output><ul id="resize-impacts"></ul>',data=>{
      const next=compute(data);
      return edit('지도 크기 변경',()=>{
        state.selected.clear();state.rect=null;state.connector=null;state.fallPath=null;
        notice(next.removed.length?'표시한 경계와 배치 변경을 적용했습니다.':'지도 크기를 변경했습니다.');
        return next.map;
      });
    });
  dialog.classList.add('map-preview-dialog');
  dialogUpdate=()=>{
    const output=$('resize-summary'),list=$('resize-impacts');
    if(!form.checkValidity()){
      output.textContent='4~256 사이의 셀 수를 입력하세요.';list.replaceChildren();view.setOverlay({resizePreview:null});return;
    }
    try{
      const {oldBounds,newBounds,removedCells,changes}=compute(new FormData(form));
      const rect=box=>`(${fixed(box[0])}, ${fixed(box[1])}) – (${fixed(box[2])}, ${fixed(box[3])})`;
      output.textContent=`${rect(oldBounds)} → ${rect(newBounds)} m · 잘리는 셀 ${removedCells}개`;
      const category={entities:'배치',locations:'위치',water:'수역',structures:'연결로'},result={removed:'삭제',cropped:'일부 잘림',seed:'시작점 재지정'};
      list.innerHTML=Object.entries(changes).flatMap(([kind,rows])=>rows.map(row=>`<li>${category[kind]} ${encode(row.id)} · ${result[row.kind]}</li>`)).join('');
      view.setOverlay({resizePreview:{oldBounds,newBounds,initialHeight:map.authoring?.initialHeight??0}});
    }catch(error){output.textContent=error.message;list.replaceChildren();view.setOverlay({resizePreview:null});}
  };
  dialogUpdate();
}

function randomSurface() {
  if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}
  finishQueued();
  const area=state.layer==='terrain'?state.rect:null;
  const current=map.authoring?.randomSurface??{};
  const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  const scopes=[['all','지도 전체'],...(area?[['selection','현재 선택 영역']]:[])];
  const read=data=>({preset:data.get('preset'),mode:data.get('mode'),range:+data.get('range'),base:+data.get('base'),
    correlation:+data.get('correlation'),detail:+data.get('detail'),seed:+data.get('seed'),rect:data.get('scope')==='selection'?area:undefined});
  let preview,previewKey;
  const compute=data=>{
    const options=read(data),key=JSON.stringify(options);
    if(previewKey!==key){preview=generateTerrain(map,options);previewKey=key;}
    return preview;
  };
  showDialog('랜덤 지형',menuSelect('preset','유형',surfacePresets,current.preset??'rolling')+
    menuSelect('scope','범위',scopes,area?'selection':'all')+
    menuSelect('mode','높이 적용',[['replace','기존 높이 대체'],['add','기존 높이에 추가']],current.mode??'replace')+
    number('range','전체 고도차 m',current.range??8,'min="0" max="500" step="any"')+
    number('base','기준 절대고도 m',current.base??map.authoring?.initialHeight??0,'min="-100000" max="100000" step="any"')+
    number('correlation','상관 길이 m',current.correlation??20,'min=".4" max="500" step="any"')+
    number('detail','세부 굴곡 %',current.detail??30,'min="0" max="100" step="any"')+
    number('seed','Seed',current.seed??seed(),'min="0" max="4294967295" step="1"')+
    '<div class="palette-row"><button type="button" data-dialog-preview="terrain">3D 미리보기</button><button type="button" data-dialog-reroll>다시 뽑기</button></div><output id="terrain-preview-result" aria-live="polite"></output>',data=>
      edit('랜덤 지형 적용',()=>{const result=compute(data);notice('랜덤 지형을 적용했습니다.');return result;}));
  dialog.classList.add('map-preview-dialog');
  dialogAction=button=>{
    if(button.hasAttribute('data-dialog-reroll'))form.elements.seed.value=seed();
    if(!form.reportValidity())return;
    const result=$('terrain-preview-result');
    try{
      const next=compute(new FormData(form)),draft=buildCtePacket(next,catalog,{draft:true});
      view.setMap(next,draft);dialogPreview=true;
      result.textContent=draft.diagnostics.length?`미리보기 · 배치·수계 검사 ${draft.diagnostics.length}건`:'미리보기 · 적용 전';
    }catch(error){result.textContent=error.message;}
  };
  dialogUpdate=()=>{
    if(dialogPreview){view.setMap(map,packet);dialogPreview=false;}
    $('terrain-preview-result').textContent='';
  };
}
function help() {
  showDialog('조작법',`<ul>
    <li>왼쪽 드래그로 브러시를 연속 적용합니다. Ctrl을 누르는 동안 9×9, [ ]로 기본 크기를 바꿉니다.</li>
    <li>Alt+클릭은 재질·고도·에셋을 채취합니다. V는 선택, B는 그리기입니다.</li>
    <li>휠은 커서 중심 확대, 휠 드래그는 이동, 오른쪽 드래그는 회전입니다.</li>
    <li>선택 모드에서 드래그로 영역을 잡고 Shift로 선택을 더하거나 뺍니다.</li>
    <li>Ctrl Z/Y는 실행 취소·다시 실행, Ctrl C/X/V는 복사·잘라내기·붙여넣기입니다.</li>
    <li>골을 만든 뒤 물 채우기에서 수위를 입력하고 바닥을 클릭합니다. 미리보기를 적용하면 수면이 생깁니다.</li>
    <li>위치를 그리거나 더블클릭하면 이름과 Note를 편집합니다. Ctrl S로 저장하고 F5로 테스트합니다.</li>
  </ul><p><a href="../../game/docs/topview/WORLD_3D_CTE16_STATUS.ko.md" target="_blank" rel="noopener">자세한 사용법 및 검증 기록 ↗</a></p>`,()=>true,'닫기');
}

const actions={
  new:newMap,open:()=>openMap(),import:()=>openMap(true),save:()=>saveMap(),saveAs:()=>saveMap(true),
  export:()=>saveMap(true,true),recover,properties,help,play:openPlaytest,closePlay:closePlaytest,mapSettings:optionDialog,
  randomSurface,floodPreview,cancelFlood,applyFlood:()=>applyFlood(),mergeFlood:()=>applyFlood(true),drainWater,
  newWater:()=>chooseWater(),
  sample:async()=>{
    if(!changedCheck())return;
    const response=await fetch(LabUrl);
    if(!response.ok)throw Error('CTE 시험장 예제를 불러오지 못했습니다.');
    setMap(readSource(await response.text()));
    notice('CTE 시험장 예제를 열었습니다.');
  },
  undo:()=>{
    const label=history.undo(map);
    if(label){state.connector=null;state.fallPath=null;cancelFlood();queueMap();queueRecovery();notice(label+' 실행 취소');status();}
  },
  redo:()=>{
    const label=history.redo(map);
    if(label){state.connector=null;state.fallPath=null;cancelFlood();queueMap();queueRecovery();notice(label+' 다시 실행');status();}
  },
  copy:copySelection,cut:()=>copySelection()&&deleteSelection(),paste:()=>pasteSelection(),delete:deleteSelection,
  pasteOffset:()=>showDialog('고도 오프셋 붙여넣기',number('offset','고도 오프셋 m',0,'step="any"'),data=>pasteSelection(+data.get('offset')),'붙여넣기'),
  fit:()=>view.fit(),resize:resizeDialog,
  validate:()=>{
    finishQueued();
    try{strictCompile();notice('전체 지형과 배치를 검사했습니다.');}
    catch(error){notice(error.message,true);}
  },
  replace:()=>{
    const opts=Object.entries(materialNames);
    showDialog('재질 일괄 바꾸기',menuSelect('from','기존 재질',opts,state.material)+menuSelect('to','새 재질',opts,'path'),
      data=>edit('재질 바꾸기',()=>replaceMaterial(map,data.get('from'),data.get('to'))));
  }
};
for(const key of ['grid','heights','walk','snap'])actions[key]=()=>{
  state[key]=!state[key];view.setOptions({[key]:state[key]});updateOverlay();status();
};

function closeMenus(except) {
  for(const item of all('#menus details[open]'))if(item!==except)item.open=false;
}
function selectLayer(layer) {
  state.layer=layer;state.mode='paint';state.search='';state.rect=null;state.selected.clear();state.connector=null;
  state.fallPath=null;state.floodPreview=null;
  renderLayers();renderPalette();updateOverlay();
}
function dispatch(action) {
  try{Promise.resolve(actions[action]?.()).catch(error=>notice(error.message,true));}
  catch(error){notice(error.message,true);}
}
function transformSelection(action) {
  if(!selectable())return;
  const full=action.startsWith('mirror')||state.mode!=='select'
    ||(state.layer==='terrain'?!state.rect:!state.selected.size);
  edit(transformNames[action],()=>{
    const originalIssues=issues;
    let next=map,rect=state.rect;
    const changedWater=new Set(),onWaterRemap=ids=>ids.forEach(id=>changedWater.add(id));
    if(full){
      if(Object.values(state.locked).some(Boolean))throw Error('지도 전체를 변환하려면 계층 잠금을 해제하세요.');
      next=transformMap(map,action,{onWaterRemap});
    }else if(state.layer==='terrain'){
      ({map:next,rect}=transformTerrainSelection(map,state.rect,action,{onWaterRemap}));
    }else{
      const rows=selectionItems(),points=rows.map(anchorOf);
      const x=(Math.min(...points.map(p=>p.x))+Math.max(...points.map(p=>p.x)))/2;
      const y=(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2;
      const turn=action==='rotateCW';
      const transform=(a,b)=>turn?[x-(b-y),y+(a-x)]:action==='flipX'?[2*x-a,b]:[a,2*y-b];
      for(const row of rows){
        let transformed;
        if(row.rect){
          const r=row.rect,[a,b]=transform(r.x,r.y),[c,d]=transform(r.x+r.width,r.y+r.height);
          transformed={...row,rect:{...r,x:Math.min(a,c),y:Math.min(b,d),width:Math.abs(c-a),height:Math.abs(d-b)}};
        }else if(row.start){
          transformed={...row,start:transform(...row.start),end:transform(...row.end),
            ...(row.lip?{lip:row.lip.map(p=>transform(...p))}:null)};
        }else{
          const [x,y]=transform(row.x,row.y),yaw=row.rotation??0;
          transformed={...row,x,y,rotation:turn?yaw-Math.PI/2:action==='flipX'?Math.PI-yaw:-yaw};
        }
        putRow(transformed);
      }
    }
    const afterIssues=buildCtePacket(next,catalog,{draft:true}).diagnostics??[];
    const issue=afterIssues.find(row=>!originalIssues.some(old=>old.id===row.id&&old.kind===row.kind));
    if(issue)throw Error(issue.message);
    state.rect=full?null:rect;
    state.connector=null;state.fallPath=null;
    if(changedWater.size)notice(`새 지형 대각선에서 ${[...changedWater].join(', ')}의 물 면을 다시 계산했습니다.`);
    return next;
  });
}
function buttonClick(e) {
  const button=e.target.closest('button');
  if(!button)return;
  const d=button.dataset;
  if(d.dialogClose!==undefined){dialog.close();return;}
  if(d.dialogPreview!==undefined||d.dialogReroll!==undefined){dialogAction?.(button);return;}
  if(d.action){closeMenus();dispatch(d.action);return;}
  if(d.transform){closeMenus();transformSelection(d.transform);return;}
  if(d.layer){selectLayer(d.layer);return;}
  if(d.eye||d.lock){
    const key=d.eye??d.lock;
    if(d.eye){state.visible[key]=!state.visible[key];view.setOptions({visible:state.visible});updateMinimapBase();}
    else state.locked[key]=!state.locked[key];
    renderLayers();updateOverlay();return;
  }
  if(d.view){state.view=d.view;view.setOptions({view:state.view});status();return;}
  if(d.mode){
    state.mode=d.mode;state.connector=null;state.fallPath=null;cancelFlood();
    if(state.layer==='terrain')renderPalette();else status();
    return;
  }
  if(d.size){state.size=Number(d.size);status();updateOverlay();return;}
  if(d.tool){state.tool=d.tool;state.mode='paint';state.floodPreview=null;renderPalette();updateOverlay();queueMinimap();return;}
  if(d.material){state.material=d.material;state.mode='paint';state.tool='material';state.floodPreview=null;renderPalette();updateOverlay();queueMinimap();return;}
  if(d.level!==undefined){state.level=Number(d.level);renderPalette();return;}
  if(d.structure){state.structure=state.structure===d.structure?'':d.structure;state.connector=null;state.fallPath=null;state.mode='paint';renderPalette();updateOverlay();return;}
  if(d.asset){
    state.mode='paint';state.structure='';state.connector=null;
    if(d.category==='actor'){
      state.building=false;
      state.actor=d.asset;
      const actor=actors.get(state.actor);
      state.team=actor.team;
    }else if(d.category==='building'){state.building=true;state.buildingAsset=d.asset;}
    else state.asset=d.asset;
    renderPalette();updateOverlay();return;
  }
  if(d.waterId){chooseWater(d.waterId===state.waterId?null:map.water.find(row=>row?.id===d.waterId));return;}
  if(d.issue!==undefined){
    const row=rowAt(d.issue);
    if(row){
      selectLayer(row.rect?'locations':row.kind==='unit'||row.editorBuilding?'units':'doodads');
      state.mode='select';choose(row.id);
      const {x,y}=anchorOf(row);view.focus(x,y);status();
    }else{
      const water=map.water.find(item=>item?.id===d.issue);
      if(water){
        selectLayer('terrain');state.tool='flood';renderPalette();chooseWater(water);
        const cell=water.cells?.[0],loc=water.seed??(cell&&asWorld(cell[0]+.5,cell[1]+.5));
        if(loc)view.focus(loc.x,loc.y);
      }
    }
    notice(issues.find(issue=>issue.id===d.issue)?.message??'',true);
    return;
  }
  if(d.item){state.mode='select';choose(d.item,e.shiftKey);status();}
}

function keyDown(e) {
  if(dialog.open||$('playtest').hidden===false)return;
  const input=e.target.closest?.('textarea,input,select,[contenteditable],#menus details[open]');
  if(input)return;
  if(e.key==='Control'){
    if(!state.ctrl){state.ctrl=true;updateOverlay();status();}
    return;
  }
  if(e.key==='Escape'){
    if(pointer)finishPointer(undefined,true);
    state.connector=null;state.fallPath=null;state.rect=null;closeMenus();choose();cancelFlood();status();return;
  }
  const key=e.key.toLowerCase(),command=e.ctrlKey||e.metaKey;
  const action=command?({z:e.shiftKey?'redo':'undo',y:'redo',c:'copy',x:'cut',v:'paste',s:e.shiftKey?'saveAs':'save',o:'open',n:'new'})[key]
    :({delete:'delete',backspace:'delete',f5:'play',enter:state.mode==='select'?'properties':undefined})[key];
  if(action){e.preventDefault();if(!e.repeat)dispatch(action);return;}
  if(command||e.altKey||e.repeat)return;
  if(key==='v'||key==='b'){
    state.mode=key==='v'?'select':'paint';state.connector=null;state.fallPath=null;cancelFlood();
    if(state.layer==='terrain')renderPalette();
  }
  else if(['[',']'].includes(key)){state.size=[1,3,5,9][clamp([1,3,5,9].indexOf(state.size)+(key==='['?-1:1),0,3)];}
  else return;
  e.preventDefault();updateOverlay();status();
}

function installEvents() {
  document.addEventListener('click',buttonClick);
  document.addEventListener('click',e=>{if(!e.target.closest('#menus'))closeMenus();});
  for(const details of all('#menus details'))details.addEventListener('toggle',()=>{if(details.open)closeMenus(details);});
  $('palette').addEventListener('input',e=>{
    if(e.target.id==='asset-search'){state.search=e.target.value;renderAssetGrid();return;}
    const setting=e.target.dataset.setting;
    if(setting){
      const value=e.target.type==='number'?e.target.valueAsNumber:e.target.value;
      if(value===''||typeof value!=='number'||Number.isFinite(value))state[setting]=value;
      if(setting==='waterLevel'&&state.tool==='flood'){
        const seed=state.floodPreview?.seed;
        if(seed&&Number.isFinite(value))floodPreview(seed);else cancelFlood();
      }
      if(setting==='waterFrom'||setting==='waterTo'){state.connector=null;state.fallPath=null;}
      updateOverlay();status();
    }
  });
  $('palette').addEventListener('dblclick',e=>{if(e.target.closest('[data-item]'))properties();});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    try{if(dialogApply?.(new FormData(form))!==false)dialog.close();}
    catch(error){notice(error.message,true);}
  });
  form.addEventListener('input',()=>dialogUpdate?.());
  dialog.addEventListener('close',()=>{
    dialog.classList.remove('map-preview-dialog');
    dialogUpdate=null;dialogAction=null;
    view.setOverlay({resizePreview:null});
    if(dialogPreview){
      dialogPreview=false;
      if(pendingFrame)finishQueued();else view.setMap(map,packet);
    }
  });
  mapFile.addEventListener('change',async()=>{
    try{
      const [file]=mapFile.files;
      if(file){setMap(readSource(await file.text()));notice(file.name+' 열림');}
    }catch(error){notice(error.message,true);}
    finally{mapFile.value='';}
  });
  world.addEventListener('contextmenu',e=>e.preventDefault());
  world.addEventListener('pointerdown',beginPointer);
  world.addEventListener('pointermove',movePointer);
  world.addEventListener('pointerup',e=>finishPointer(e));
  world.addEventListener('pointercancel',e=>finishPointer(e,true));
  world.addEventListener('lostpointercapture',e=>finishPointer(e,true));
  world.addEventListener('pointerleave',()=>{if(!pointer){state.hover=null;updateOverlay();status();}});
  world.addEventListener('wheel',e=>{e.preventDefault();view.zoom(e.deltaY,e.clientX,e.clientY);},{passive:false});
  world.addEventListener('dblclick',e=>{
    if(state.layer==='terrain'||!selectable())return;
    const row=objectAt(e);
    if(row){choose(row.id);properties();}
  });
  const jump=e=>{
    if(!miniTransform)return;
    const rect=mini.getBoundingClientRect(),m=miniTransform;
    const x=clamp(((e.clientX-rect.left)*mini.width/rect.width-m.left)/m.k,0,m.width);
    const y=clamp(((e.clientY-rect.top)*mini.height/rect.height-m.top)/m.k,0,m.height);
    const p=asWorld(x,y);view.focus(p.x,p.y);
  };
  mini.addEventListener('pointerdown',e=>{mini.setPointerCapture(e.pointerId);jump(e);});
  mini.addEventListener('pointermove',e=>{if(mini.hasPointerCapture(e.pointerId))jump(e);});
  window.addEventListener('keydown',keyDown);
  window.addEventListener('keyup',e=>{if(e.key==='Control'){state.ctrl=false;updateOverlay();status();}});
  window.addEventListener('blur',()=>{if(pointer)finishPointer(undefined,true);state.ctrl=false;updateOverlay();status();});
  window.addEventListener('beforeunload',e=>{
    if(map&&dirty()){
      try{localStorage.setItem(storageKey,JSON.stringify(map));}catch{}
      e.preventDefault();e.returnValue='';
    }
  });
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==$('test-game').contentWindow||$('playtest').hidden)return;
    if(e.data?.type==='honro-cte-playtest-ready')$('play-status').textContent='실제 전투';
    if(e.data?.type==='honro-cte-playtest-error')$('play-status').textContent=e.data.message;
    if(e.data?.type==='honro-cte-playtest-exit')closePlaytest();
  });
}

async function init() {
  const response=await fetch(catalogUrl);
  if(!response.ok)throw Error('기존 장식물 카탈로그를 불러오지 못했습니다.');
  catalog=await response.json();
  actors=new Map(Object.entries(CTE_ACTORS));
  view=createEditorViewport(world,{catalog,onChange:queueMinimap,onError:error=>notice(error.message??String(error),true)});
  view.setOptions({view:state.view,grid:state.grid,visible:state.visible});
  renderLayers();installEvents();
  const recovery=localStorage.getItem(storageKey);
  if(recovery){
    try{setMap(readSource(recovery),{unsaved:true});notice('이전 편집을 자동복구했습니다.');}
    catch(error){setMap(createMap());notice(error.message,true);}
  }else setMap(createMap());
  // Read-only inspection for browser QA and map review.
  window.HonroCteEditor={
    snapshot:()=>structuredClone(map),
    screen:(x,y,z)=>view.screen(x,y,z),
    pick:(x,y,options)=>view.pick(x,y,options),
    state:()=>({layer:state.layer,mode:state.mode,brush:state.ctrl?9:state.size,view:state.view,dirty:dirty(),
      issues:structuredClone(issues),selection:[...state.selected],bounds:view.bounds(),buildMs:[...performanceSamples],
      flood:state.floodPreview?structuredClone(state.floodPreview):null})
  };
}
init().catch(error=>{loading.textContent=error.message;notice(error.message,true);});
