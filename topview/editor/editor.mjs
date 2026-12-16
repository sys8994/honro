import {missions,minds,triggers,combatSites} from '../src/monster-behavior.mjs';
import {campaignMapStage,editableQuestTargets} from '../src/cte/campaign-quest.mjs';
import {bindCampaignPacket} from '../src/cte/campaign-packet.mjs';
import {cteEditorModeKey,readEditorCampaign} from '../src/cte/editor-playtest.mjs';
import {FENCES,BRIDGES} from '../src/cte/boundaries.mjs';
import {editBoundary} from './boundary-edit.mjs';
import {CAVE_BRIDGE_STYLES} from '../src/cte/cave-structures.mjs';
import {ENVIRONMENT_ZONES} from '../src/cte/environment-zones.mjs';
import {createEditorViewport} from './viewport.mjs';
import {REGION_CHOICES,regionMatches,regionSearch,validateRegionTags,TERRAIN_REGIONS,visibleProfileChoices,CAVE_MATERIALS,visualMaterialAt} from '../src/cte/environment-catalog.mjs';
import {makeRockProfile,ROCK_PROFILE_CHOICES} from '../src/cte/rock-surface.mjs';
import {makeTerrainBody,meshTerrainBody,previewTerrainSculpt,terrainBodyCenter} from '../src/cte/terrain-sculpt.mjs';
import {editTerrainBodies,terrainOnlyEditable,terrainBodyEditable} from './terrain-body-edit.mjs';
import {createCteX2Lab} from './terrain-sculpt-lab.mjs';
import {createCteX3MixedLab,createCteX3CaveLab,createCteX3FloatingLab,createEnvA2P1Lab,createEnvA2FinalLab} from './terrain-x3-labs.mjs';
import {applyMapRowChanges,indexMapRows,mapHistory,uniqueId,writeMapRow,teamNames,itemCollection,anchorOf,translateItem,mapStructurePoints} from './document.mjs';
import {createEditorPlacements,terrainMountAt} from './placement-edit.mjs';
import {RESIZE_ANCHORS,createMap,brushCells,lineCells,createTerrainStroke,fillMaterial,replaceMaterial,resizeMap,setMapBounds,transformMap,transformTerrainSelection,copyTerrain,pasteTerrain,clearTerrain,CTE_X1_LAB_ID,cteX1LabProfile,createCteX1Lab} from './terrain-edit.mjs';
import {TERRAIN_PRESETS,generateTerrain,contextTerrain} from './random-terrain.mjs';
import {createTerrainStamp,previewTerrainStamp,readStampLibrary,writeStampLibrary,autoSurface} from './stamp-surface.mjs';
import {sketchTerrain,gradeTerrain} from './guide-terrain.mjs';
import {renderTerrainPalette,terrainPreview,layerIcon,chromeIcon,chromeCommand,syncEditorChrome,installEditorChrome} from './ui.mjs';
import {applyCteHydrology,buildCtePacket,previewCteVolumeSculpt,previewCteVolumeRecipe,cteVolumeRegions,setCteVolumeRegion,createCteVolumeRegion,cliffAttachmentAt,draftCtePlacement,loadCteMap,serializeCteMap,previewCteFlood,cteBounds,GROUND_MATERIALS} from '../src/cte/map.mjs';
import {cliffAttachmentPose,cliffEdgeId,pineTrunkRange,remapCliffAttachment,supportsPineTrunk,vegetationProfile} from '../src/cte/vegetation.mjs';
import {freshVegetationSeed,nextVegetationSeed,updateVegetationRows,vegetationCandidate,vegetationDefaults,vegetationLabels} from './vegetation-tools.mjs';
import {traceWaterfall} from '../src/cte/waterfalls.mjs';
import {CTE_ACTORS,cteActor} from '../src/cte/editor-actors.mjs';
import {mountLocal} from '../src/cte/mount.mjs';
import {weatherOptions} from '../src/world3d-weather.mjs';
import {dssScenery,titleScene,titleSceneSource} from '../src/dss-scenes.mjs';
import {objectGizmo,dragObject} from './object-transform.mjs';
import {connectorEnd, connectorPlacementIssue, fitStructure} from './structure-fit.mjs';
import {DEFAULT_CELL_METERS,newMapContent,syncNewMapForm,makeNewMap,mapDimensions,readMetricGrid} from './map-size-dialog.mjs';
import {fitMapSize} from './map-size.mjs';
import {TERRAIN_KITS,OUTCROP_KITS,addTerrainKits} from './terrain-kit.mjs';
import {draftProtection,generateMapDraft,mapDraftPacketRevision,previewDraftEnvironment} from './map-draft.mjs';
import {addDraftRegion,basicDraftPlan,draftDiagnosticPoint,draftFormMarkup,draftLayers,draftResultMarkup,parseDraftText,synchronizeDraftBasics,updateDraftBasic} from './map-draft-ui.mjs';

const $=id=>document.getElementById(id),all=(selector,root=document)=>[...root.querySelectorAll(selector)];
const encode=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
const fixed=(n,places=2)=>Number.isFinite(n)?Number(n.toFixed(places)):0;
const world=$('world'),mini=$('minimap'),dialog=$('dialog'),loading=$('loading');
const mapFile=$('map-file'),form=$('dialog-form');
const storageKey='honro-cte-editor-recovery-v1',playKey='honro-cte-editor-test',stampKey='honro-cte-editor-stamps-v1';
const vegetationKey='honro-cte-editor-vegetation-v1';
const catalogUrl=new URL('../editable/terrain/doodads.json',import.meta.url);
const LabUrl=new URL('../editable/cte/cte-lab.hmap.json',import.meta.url);
const terrainColors={grass:'#697b58',dirt:'#9a7758',rock:'#8a8e83',path:'#bba57b'};
const materialNames={grass:'풀밭',dirt:'흙',rock:'암반',path:'산길'};
for(const [id,style] of Object.entries(CAVE_MATERIALS)){terrainColors[id]=style.color;materialNames[id]=style.label;}
const lightPresets=[['','전장 기본'],['dawn','새벽'],['noon','한낮'],['afternoon','오후'],['sunset','해질녘'],['night','밤'],['cave','동굴']];
const layerNames={terrain:'지형',doodads:'장식물',units:'유닛 · 건물',structures:'구조물',locations:'위치'};
const terrainTools={material:'재질',raise:'올리기',lower:'내리기',plateau:'평탄화',smooth:'부드럽게',
  cliff:'절벽',eraseCliff:'절벽 잇기',water:'물길 조형',eraseWater:'물 지우기',fill:'재질 채우기',flood:'물 채우기',flow:'흐름 방향'};
const surfacePresets=TERRAIN_PRESETS.map(row=>[row.id,row.name]);
const elevationTools=new Set(['raise','lower','plateau','smooth']);
const cliffPlantHelp='절벽에 붙이려면 절벽 부착을 지원하는 자연물의 경사 접지를 켜세요.';
const structureNames={bridge:'교량',stairs:'계단',ramp:'경사로',waterfall:'폭포'};
const transformNames={rotateCW:'시계 방향 90° 회전',flipX:'좌우 반전',flipY:'상하 반전',mirrorX:'왼쪽 → 오른쪽 대칭',mirrorY:'위쪽 → 아래쪽 대칭'};
const assetNames={pine_a:'소나무',pine_b:'굽은 소나무',rock_small:'작은 바위',rock_large:'큰 바위',schist:'편암',
  shrine:'사당',hut:'주막 본채 · 초가',shed:'주막 별채 · 곳간',lookout:'망루',ruin_gate:'폐허 문',stone_lantern:'석등',grain_cart:'곡물 수레',shrub:'관목',
  stump:'그루터기',bedrock:'너럭바위',palisade:'목책',cargo:'짐 더미',well:'우물',guardtree:'당산나무',washstones:'물가 돌',
  erratic:'선바위',broken_pier:'끊어진 잔교',bell_rack:'종틀',altar:'제단',funeral_flags:'상여 깃발',terrace_wall:'돌담',
  'jangseung-watch':'장승 · 지킴', 'jangseung-quiet':'장승 · 고요', 'jangseung-worn':'장승 · 풍화',
  'tavern-daybed':'주막 평상', 'tavern-eave-lantern':'처마 한지등','naru-pine':'나루 소나무',pier:'나루 잔교',
  'soul-knot-rust':'혼매듭 · 적갈색','soul-knot-wine':'혼매듭 · 자주색','soul-knot-violet':'혼매듭 · 보라색'};
const favorites=['pine_a','pine_b','rock_small','rock_large','stone_lantern','shrub','lookout','hut','shrine','jangseung-watch'];
const baseIcons=new Set(['pine_a','pine_b','lookout','hut','shed','shrine','guardtree','bell_rack']);
const spriteIcons=new Set(['rock_small','rock_large','schist','stone_lantern','grain_cart','shrub','stump','bedrock','palisade','cargo',
  'well','washstones','erratic','broken_pier','altar','funeral_flags','terrace_wall','ruin_gate']);
const history=mapHistory();
const state={layer:'terrain',mode:'paint',tool:'material',material:'grass',size:1,shape:'square',falloff:'hard',
  limitRaise:false,raiseMax:5,limitLower:false,lowerMin:0,smoothPlateau:true,plateauTransition:5,
  randomness:0,variationMeters:2,terrainSeed:314159,
  sculptKitDepth:0,sculptKitStep:0,sculptKitLean:0,
  sculptKit:'spire',sculptKitMode:'volume',sculptKitOffset:0,sculptKitWidth:7,sculptKitHeight:18,sculptKitYaw:0,sculptKitVariation:75,
  sculptTool:'push',sculptEnvironment:'cave',sculptMaterial:'limestone-dry',sculptAxis:'normal',sculptShape:'circle',sculptRadius:1,sculptDepth:.6,sculptSoftness:.35,
  sculptRandomness:0,sculptVariation:2,sculptSeed:314159,sculptProfileKind:'granite-fractured',sculptProfileDirection:32,sculptProfileWeathering:.25,sculptThrough:false,sculptPlaneZ:5,sectionEnabled:false,sectionZ:3,
  amount:.25,smoothStrength:1,level:0,waterLevel:0,flowX:0,flowY:0,asset:'pine_a',buildingAsset:'lookout',actor:'seolo',team:'player',scale:1,rotation:0,
  structure:'bridge',strength:.55,bridgeStyle:'timber',structureAngle:'free',width:2.5,structureDrop:1.2,waterId:'',floodPreview:null,search:'',airZ:2.5,view:'game',grid:true,heights:false,walk:false,snap:true,
  visible:{terrain:true,doodads:true,units:true,structures:true,locations:true},locked:{},selected:new Set(),rect:null,hover:null,connector:null,clipboard:null,
  boundsVisible:true,interiorView:false,assetCategory:'all',regionFilter:'all',workflow:null};
let catalog,actors,map,view,packet,movement,placements,issues=[],indexedRows,issueIds=new Set();
let openHandle,savedRevision,pointer,pendingFrame=0,miniFrame=0,dialogApply,dialogUpdate,dialogAction,dialogPreview,recoveryTimer;
let pendingFull=false,issueListDirty=true,pendingStampId;
let mountPick,closeDssPreview,sculptPreview=null,sculptHover=null,sculptFrame=0,sculptDragFrame=0,sculptHoverTimer=0;
const sculptMeshes=new WeakMap();
const pendingEntities=new Set(),pendingLocations=new Set(),nextIds=new Map();
const vegetationSeeds=new Map();
let vegetationSettings={},nextPlant=null;
let boundsPreview,domainCache,stampLibrary=[],objectOverlay,draftOverlay,draftMinimap,draftPreviewCamera=false;
const performanceSamples=[];
const compilePhases=[],compileCache={};
const editPhases=[],editStats={fullCompiles:0,rowUpdates:0,validated:0,overlapTests:0};
const rowHistoryMs=[],minimapMs=[];
const previewSamples=[];
const minimapBase=document.createElement('canvas');
minimapBase.width=mini.width;minimapBase.height=mini.height;
let miniTransform;

const title=()=>map.environment?.title||map.mapId;
const dirty=()=>savedRevision!==history.revision;
const selectable=()=>state.visible[state.layer]&&!state.locked[state.layer];
const assetLabel=id=>catalog?.[id]?.name??assetNames[id]??id;
const idLabel=row=>row?.name||catalog?.[row?.asset]?.name||assetNames[row?.asset]||(row?.kind==='unit'?cteActor(row)?.name:null)||CAVE_BRIDGE_STYLES[row?.style]?.label||structureNames[row?.kind]||row?.id;
const projection=()=>map.grid;
const asWorld=(cx,cy)=>{
  const {origin,cellMeters}=projection();
  return {x:origin[0]+cx*cellMeters,y:origin[1]+cy*cellMeters};
};
const worldRect=r=>{
  const {cellMeters}=projection();
  return {...asWorld(r.x,r.y),width:r.width*cellMeters,height:r.height*cellMeters};
};
const selectionItems=()=>[...state.selected].map(id=>indexedRows?.get(id)).filter(entry=>entry&&itemInLayer(entry.row,state.layer))
  .sort((a,b)=>a.index-b.index).map(entry=>entry.row);
const itemInLayer=(row,layer)=>layer==='locations'?Boolean(row.rect):layer==='structures'?Boolean(row.start):
  layer==='units'?row.kind==='unit'||Boolean(row.editorBuilding):layer==='doodads'&&row.kind==='doodad'&&!row.editorBuilding;
const selectedWater=()=>map.water.find(row=>row?.id===state.waterId);
const waterTool=()=>state.layer==='terrain'&&state.mode==='paint'&&['flood','flow','eraseWater'].includes(state.tool);
const autoHydrology=()=>map.hydrology?.mode==='auto';
const fallCandidates=()=>packet?.editorWaterfallCandidates??[];
const waterFlowOf=row=>Array.isArray(row?.flow)&&row.flow.length===2?row.flow:[0,0];
const blankMap=()=>createMap({width:52,height:38,cellMeters:DEFAULT_CELL_METERS,
  hydrology:{mode:'auto',autoBasins:true,flowVersion:2}});

function notice(message='',isError=false) {
  $('notice').textContent=message;
  $('notice').dataset.error=String(isError);
  $('notice').title=message;
}
function structureFeedback(message='',isError=false) {
  state.structureFeedback=message;
  state.structureError=isError;
  const output=$('structure-feedback');
  if(output){output.textContent=message;output.dataset.error=String(isError);}
}
function status() {
  syncEditorChrome(state);
  $('map-name').textContent=title()+(map.mapType==='scenery'?' · 연출 지도':'');
  $('map-size').textContent=map.grid.width+' × '+map.grid.height;
  $('dirty-dot').hidden=!dirty();
  $('save-state').textContent=dirty()?'수정됨':'저장됨';
  const workflow=state.workflow;
  $('tool-status').textContent=workflow?(workflow.type==='bounds'?'맵 영역':workflow.type==='stamp'?'스탬프 위치':workflow.mode==='grade'?'산길 경사 조정':'스케치 지형'):
    state.mode==='sculpt'?'3D Sculpt · '+state.sculptRadius+' m':state.mode==='camera'?'시점':state.mode==='select'?'선택':state.layer==='terrain'
    ? terrainTools[state.tool]+' · '+(state.ctrl?9:state.size)+'×'+(state.ctrl?9:state.size)+
      (pointer?.wetStroke?.size?' · 놓아서 수계 갱신':'')
    : state.layer==='structures'?structureNames[state.structure]:layerNames[state.layer];
  $('coords').textContent=state.hover? `셀 ${state.hover.cellX}, ${state.hover.cellY}  ·  X ${fixed(state.hover.x)}  Y ${fixed(state.hover.y)}  Z ${fixed(state.hover.z)} m`+
    (Number.isFinite(state.hover.slope)?`  ·  ${fixed(state.hover.slope,1)}°`:'')+
    (state.hover.waterDepth>0?`  ·  수심 ${fixed(state.hover.waterDepth,3)} m · ${state.hover.walkable?'통행 가능':'통행 불가'}`:''):'셀 —';
  for(const button of all('[data-action=undo]'))button.disabled=!history.canUndo;
  for(const button of all('[data-action=redo]'))button.disabled=!history.canRedo;
  for(const button of all('[data-size]'))button.setAttribute('aria-pressed',String((state.mode==='sculpt'?Math.min(8,Number(button.dataset.size)):Number(button.dataset.size))===(state.mode==='sculpt'?state.sculptRadius:state.ctrl?9:state.size)));
  for(const button of all('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===state.mode));
  for(const button of all('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===state.view));
  for(const key of ['grid','heights','walk','snap'])for(const button of all(`[data-action=${key}]`))button.setAttribute('aria-pressed',String(state[key]));
}

function option(value,label,current) {
  return `<option value="${encode(value)}"${value===current?' selected':''}>${encode(label)}</option>`;
}
const number=(key,label,value,attributes='')=>`<label><span>${label}</span><input name="${key}" type="number" value="${encode(value)}" ${attributes} required></label>`;
const checkbox=(key,label,checked=false)=>`<label class="check-field"><input name="${key}" type="checkbox" ${checked?'checked':''}><span>${label}</span></label>`;
const optionalNumber=(data,key)=>data.get(key)===''||!data.has(key)?undefined:+data.get(key);
const textInput=(key,label,value)=>`<label><span>${label}</span><input name="${key}" type="text" value="${encode(value)}" required></label>`;
const menuSelect=(key,label,values,current)=>`<label><span>${label}</span><select name="${key}">${values.map(([v,n])=>option(v,n,current)).join('')}</select></label>`;
const stateInput=(key,label,value,more='')=>`<label class="inline-field"><span>${label}</span><input data-setting="${key}" type="number" value="${encode(value)}" ${more}></label>`;
const stateSelect=(key,label,values,current)=>`<label class="inline-field"><span>${label}</span><select data-setting="${key}">${values.map(([v,n])=>option(v,n,current)).join('')}</select></label>`;

function renderLayers() {
  $('layers').innerHTML=Object.entries(layerNames).filter(([key])=>map?.mapType!=='scenery'||key!=='units').map(([key,label])=>`<div class="layer">
    <button data-layer="${key}" aria-pressed="${key===state.layer}"><span class="layer-icon" aria-hidden="true">${layerIcon(key)}</span>${label}</button>
    <button data-eye="${key}" data-visible="${state.visible[key]}" aria-label="${label} ${state.visible[key]?'숨기기':'표시'}" title="${state.visible[key]?'계층 숨기기':'계층 표시'}">${chromeIcon(state.visible[key]?'eye':'eyeOff')}</button>
    <button data-lock="${key}" data-locked="${!!state.locked[key]}" aria-label="${label} ${state.locked[key]?'잠금 해제':'잠금'}" title="${state.locked[key]?'계층 잠금 해제':'계층 잠금'}">${chromeIcon(state.locked[key]?'lock':'unlock')}</button>
  </div>`).join('');
}

let terrainBodyClipboard=null;
function selectedTerrainBody(){
  if(state.layer!=='terrain'||state.mode!=='select'||state.selected.size!==1)return null;
  const [id]=state.selected;
  return (map?.terrainBodies??[]).find(body=>body.id===id)??null;
}
function heightProfileControls(){
  const current=map?.terrain.surfaceProfile,r=state.rect;
  if(!r&&!current)return '<p class="tool-help">암반 표면: 선택 모드에서 결을 바꿀 암반 영역을 지정하세요.</p>';
  return stateSelect('heightSurfaceKind','암반 표면',[['none','재질·키트 기본값'],...visibleProfileChoices(ROCK_PROFILE_CHOICES,state.regionFilter,current?.kind)],current?.kind??'none')+(['limestone-karst','flowstone-eroded'].includes(current?.kind)?terrainPreview(current.kind):'')+'<p class="tool-help">선택 안의 암반 결을 바꿉니다. 수계·기초·체적 조형의 접합부는 유지합니다.</p>'+(current?'<details class="panel-options"><summary>고급 표면 설정</summary>'+stateInput('heightProfileDirection','결 방향 (°)',current.directionDeg??32,'min="0" max="360" step="1"')+stateInput('heightProfileWeathering','풍화도',current.weathering??.25,'min="0" max="1" step=".05"')+stateInput('heightProfileJoint','절리 간격 (m)',current.jointSpacingM??1.2,'min=".4" max="24" step=".1"')+'</details>':'');
}
function setHeightProfile(kind){
  if(!selectable()||state.layer!=='terrain')return;
  const prior=map.terrain.surfaceProfile?.rect;
  const r=state.rect??(prior?{x:prior[0],y:prior[1],width:prior[2],height:prior[3]}:null);
  if(kind!=='none'&&!r){notice('암반 영역을 먼저 선택하세요.',true);renderPalette();return;}
  edit('암반 표면',()=>{const next=structuredClone(map);if(kind==='none')delete next.terrain.surfaceProfile;else next.terrain.surfaceProfile={...makeRockProfile(kind,state.terrainSeed,map.grid.cellMeters*.5),rect:[r.x,r.y,r.width,r.height]};const check=buildCtePacket(next,catalog);if(kind!=='none'&&(!check.cte.surfaceProfileStats?.eligibleCells||check.cte.surfaceProfileStats.scale===0))throw Error('선택 영역에 보호되지 않은 건조 암반 면이 없습니다.');return next;});
  finishQueued();renderPalette();
}
function caveCameraCandidates(){
  const bodies=(map?.terrainBodies??[]).filter(b=>b.base.shape==='cavern'||b.environmentZone==='cave');
  const cuts=map?cteVolumeRegions(map).filter(region=>region.environmentZone==='cave').flatMap(region=>region.ops):[];
  return [
    ...bodies.map(body=>terrainBodyCenter(body)),
    ...cuts.map(op=>op.center.map((v,i)=>v+op.direction[i]*Math.min(op.depth*.5,op.radius))),
  ];
}
function caveCameraButton(){
  return caveCameraCandidates().length?`<button type="button" data-cte-x4-interior aria-pressed="${state.interiorView}">공동 내부 보기</button>`:'';
}
function toggleCaveCamera(){
  if(state.interiorView){
    state.interiorView=false;view.sculptCamera(state.mode==='sculpt');renderPalette();updateOverlay();return;
  }
  const collision=packet?.editorCollision;
  for(const [x,y] of caveCameraCandidates()){
    const span=collision?.supportSpans(x,y,f=>['ground','terrainBody'].includes(f.kind))
      .find(row=>Number.isFinite(row.ceilingZ)&&row.clearance>1.3);
    if(!span)continue;
    const z=span.z+Math.min(1.45,span.clearance*.5);
    state.interiorView=true;view.sculptCamera(true);
    view.sculptPose({x,y,z},{x:x+2,y:y+.8,z:z+.35});
    view.section(null);state.sectionEnabled=false;renderPalette();updateOverlay();
    notice('우클릭 드래그: 패닝 · 중클릭 드래그: 시선 · WASD/Q/E: 이동');
    return;
  }
  notice('시점을 둘 수 있는 공동 내부를 찾지 못했습니다.',true);
}
function terrainPalette() {
  const entry='<div class="panel-options"><button type="button" data-cte-x2-mode aria-pressed="'+(state.mode==='sculpt')+'">'+(state.mode==='sculpt'?'높이맵 편집':'자유 3D 조형')+'</button></div>';
  const section=(map?.terrainBodies?.length||map?.terrain.volumeSculpt)?'<details class="panel-options" '+(state.sectionEnabled?'open':'')+'><summary>보기 · 단면</summary><label class="check-field"><input type="checkbox" data-setting="sectionEnabled" '+(state.sectionEnabled?'checked':'')+'> 단면 표시</label>'+(state.sectionEnabled?stateInput('sectionZ','절단 높이 (m)',state.sectionZ,'step=".1"'):'')+caveCameraButton()+'<p>표시와 선택 범위만 바뀝니다.</p></details>':'';
  if(state.mode==='sculpt')return entry+sculptPalette()+section;
  const body=selectedTerrainBody();
  // Scenery deliberately has no picking surface in the game.
  const list=state.mode==='select'&&map.terrainBodies?.some(b=>b.embed||b.scenic)
    ?stateSelect('outcrop','암체',[['','선택 해제'],...map.terrainBodies.filter(b=>b.embed||b.scenic)
      .map(b=>[b.id,(b.scenic?'원경 · ':'')+b.id])],body?.id??''):'';
  if(body)return entry+list+'<div class="panel-options"><strong>지형체 선택됨</strong><p>끌어서 이동 · 모서리로 크기 · 위쪽 손잡이로 회전</p><button type="button" data-action="properties">속성</button> <button type="button" data-action="copy">복사</button> <button type="button" data-action="duplicateTerrainBody">복제</button> <button type="button" data-action="delete">삭제</button></div>'+section;
  return entry+list+renderTerrainPalette({state,terrainTools,GROUND_MATERIALS:[...GROUND_MATERIALS,...Object.keys(CAVE_MATERIALS)].filter(id=>id===state.material||regionMatches(TERRAIN_REGIONS[id],state.regionFilter)),terrainColors,materialNames,stateInput,stateSelect,waterTool,profileControls:heightProfileControls()})+section;
}
function sculptPalette(){
  const tool=state.sculptTool,brush=['push','pull','smooth'].includes(tool),cut=['push','pull'].includes(tool);
  const kit=tool==='kit',preset=TERRAIN_KITS[state.sculptKit],solidKit=kit&&state.sculptKitMode!=='volume';
  const advanced=(kit?stateInput('sculptSeed','시드',state.sculptSeed,'min="0" max="4294967295" step="1"'):'')+
    (solidKit?stateInput('sculptKitDepth','깊이 (m, 0 자동)',state.sculptKitDepth,'min="0" max="160" step="any"')+
      stateInput('sculptKitStep','간격 (m, 0 자동)',state.sculptKitStep,'min="0" max="4" step="any"')+
      (['spire','wall'].includes(state.sculptKit)?stateInput('sculptKitLean','기울기',state.sculptKitLean,'min="-.45" max=".45" step=".05"'):''):'')+
    (cut?stateSelect('sculptAxis','방향',[['normal','표면 법선'],['camera','카메라 시선'],['x','X축'],['y','Y축'],['z','Z축']],state.sculptAxis):'')+
    (brush||tool==='body'?stateSelect('sculptShape','모양',[['circle','원형'],['square','사각형']],state.sculptShape):'')+
    (brush?stateInput('sculptSoftness','부드러움',state.sculptSoftness,'min="0" max="1" step=".05"'):'')+
    (cut?stateInput('sculptVariation','변이 길이 (m)',state.sculptVariation,'min=".1" max="64" step=".1"')+stateInput('sculptSeed','시드',state.sculptSeed,'min="0" max="4294967295" step="1"'):'')+
    (tool==='profile'&&state.sculptProfileKind!=='none'?stateInput('sculptProfileDirection','암반 결 방향 (°)',state.sculptProfileDirection,'min="0" max="360" step="1"')+stateInput('sculptProfileWeathering','풍화도',state.sculptProfileWeathering,'min="0" max="1" step=".05"')+stateInput('sculptSeed','시드',state.sculptSeed,'min="0" max="4294967295" step="1"'):'');
  return stateSelect('sculptTool','도구',[['push','밀기 (깎기)'],['pull','당기기 (쌓기)'],['smooth','다듬기'],['profile','암반 표면'],['material','재질'],['environment','환경 프리셋'],['kit','입체 지형 키트'],['region','3D 조형 영역 만들기'],['body','지형체 만들기']],tool)+
    (kit?stateSelect('sculptKit','지형',Object.entries(TERRAIN_KITS).map(([id,k])=>[id,k.name]),state.sculptKit)+
      (OUTCROP_KITS.includes(state.sculptKit)?stateSelect('sculptKitMode','결합',[['volume','국소 체적'],['embed','박힌 암체'],['scenic','원경 암체']],state.sculptKitMode):'')+
      (state.sculptKitMode!=='volume'?stateInput('sculptKitOffset','밑면 높이차 (m)',state.sculptKitOffset,'step=".5"'):'')+
      stateInput('sculptKitWidth','폭 (m)',state.sculptKitWidth,solidKit?'min=".4" max="160" step="any"':'min="'+(preset.width*.72)+'" max="'+(preset.width*1.6)+'" step="any"')+
      stateInput('sculptKitHeight','높이 (m)',state.sculptKitHeight,solidKit?'min=".4" max="160" step="any"':'min="'+(preset.height*.65)+'" max="'+(preset.height*2.2)+'" step="any"')+
      stateInput('sculptKitYaw','방향 (°)',state.sculptKitYaw,'min="-360" max="360" step="1"')+
      stateInput('sculptKitVariation','자연 변이 (%)',state.sculptKitVariation,'min="0" max="100" step="5"')+
      (state.sculptKitMode==='scenic'?'<p>클릭한 지면에서 가장 가까운 격자 바깥에 원경을 놓습니다. 충돌은 없습니다.</p>':state.sculptKitMode==='embed'?'<p>지면에 높이의 22%를 묻습니다. 높이차로 올리거나 내리세요.</p>':'<p>높이맵을 클릭해 암반으로 결합합니다. 1m 이하 격자와 비어 있는 건조한 터가 필요합니다.</p>'):'')+
    (!['kit','profile','material','environment'].includes(tool)?stateInput('sculptRadius','반경 (m)',state.sculptRadius,'min=".2" max="8" step=".1"'):'')+
    (brush||tool==='body'?stateInput('sculptDepth',tool==='smooth'?'강도 (m)':tool==='body'?'반높이 (m)':'변형 깊이 (m)',state.sculptDepth,'min=".05" max="12" step=".05"'):'')+
    (cut?stateInput('sculptRandomness','자연 변이 (%)',state.sculptRandomness,'min="0" max="100" step="5"'):'')+
    (cut||kit?'<label class="check-field"><input type="checkbox" data-setting="sculptThrough" '+(state.sculptThrough?'checked':'')+'> 관통/분리 허용 (반대편 보호 해제)</label>':'')+
    (tool==='body'?stateInput('sculptPlaneZ','작업 평면 Z (m)',state.sculptPlaneZ,'step=".1"'):'')+
    (tool==='region'?'<p>높이맵 지면을 클릭해 3D 조형 영역을 만들면 해당 영역이 암반으로 전환됩니다.</p>':'')+
    (tool==='environment'?stateSelect('sculptEnvironment','환경',ENVIRONMENT_ZONES,state.sculptEnvironment)+(state.sculptEnvironment==='none'?'':terrainPreview(state.sculptEnvironment))+'<p>지형체 또는 3D 조형 영역을 클릭해 적용합니다.</p>':'')+
    (tool==='material'?stateSelect('sculptMaterial','암반 재질',[['rock','기존 암반'],...Object.entries(CAVE_MATERIALS).filter(([id,p])=>p.physical==='rock'&&(id===state.sculptMaterial||regionMatches(TERRAIN_REGIONS[id],state.regionFilter))).map(([id,p])=>[id,p.label])],state.sculptMaterial)+(CAVE_MATERIALS[state.sculptMaterial]?terrainPreview(state.sculptMaterial):'')+'<p>지형체 또는 3D 조형 영역을 클릭하여 적용합니다.</p>':'')+
    (tool==='profile'?stateSelect('sculptProfileKind','암반 표면',[['none','재질·키트 기본값'],...visibleProfileChoices(ROCK_PROFILE_CHOICES,state.regionFilter,state.sculptProfileKind)],state.sculptProfileKind)+(['limestone-karst','flowstone-eroded'].includes(state.sculptProfileKind)?terrainPreview(state.sculptProfileKind):'')+'<p>지형체 또는 3D 조형 영역을 클릭해 선택한 표면을 적용합니다.</p>':'')+
    (brush?'<p>좌클릭/드래그로 조형합니다. 일반 지면은 재질을 유지하는 높이 조형, 지형체는 자유 3D 조형입니다. 옆면/동굴 가공은 3D 영역을 사용하세요.</p>':'')+
    (cut&&map?.terrain.volumeSculpt?'<p>혼합 체적 영역은 관통 허용이 필요합니다. 보호 영역·경계·얇은 조형은 제한됩니다.</p>':'')+
    (advanced?'<details class="panel-options"><summary>고급 설정</summary>'+advanced+'</details>':'')+
    '<details class="panel-options"><summary>자유 시점 조작법</summary><p>우클릭 드래그: 화면 이동 · 중클릭 드래그: 시선 · WASD: 이동 · Q/E: 높이 · 휠: 전후 · Esc: 취소/선택</p></details>';
}
const xyzArray=p=>[p.x,p.y,p.z];
function clearSculpt(){
  if(sculptFrame)cancelAnimationFrame(sculptFrame);
  if(sculptDragFrame)cancelAnimationFrame(sculptDragFrame);
  clearTimeout(sculptHoverTimer);sculptHoverTimer=0;
  sculptFrame=0;sculptDragFrame=0;sculptHover=null;sculptPreview=null;view?.sculptOverlay(null);view?.sculptBrush(null);
}
const sculptBrushTool=()=>['push','pull','smooth'].includes(state.sculptTool);
// Keep mixed-volume seams and their one-cell halo intact when using the
// ordinary heightfield brush. Full topology edits still use the volume recipe.
function sculptGroundCells(source,hit,radius,shape){
  const {width,height,cellMeters:m,origin:[ox,oy]}=source.grid;
  const cx=Math.floor((hit.x-ox)/m),cy=Math.floor((hit.y-oy)/m);
  const n=Math.ceil(radius/m),cells=[],regions=cteVolumeRegions(source);
  for(let y=cy-n;y<=cy+n;y++)for(let x=cx-n;x<=cx+n;x++){
    if(x<0||y<0||x>=width||y>=height||source.terrain.voidMask[y*width+x])continue;
    if(regions.some(({cells:[a,b,c,d]})=>x>=a-1&&x<=c&&y>=b-1&&y<=d))continue;
    const dx=(x-cx)*m,dy=(y-cy)*m;
    if(shape==='square'?Math.max(Math.abs(dx),Math.abs(dy))<=radius:Math.hypot(dx,dy)<=radius)cells.push([x,y]);
  }
  return {cells,center:[cx,cy],size:Math.max(1,2*radius/m)};
}
function sculptOperation(hit,settings=state){
  const {sculptTool:tool,sculptRadius:radius,sculptDepth:depth}=settings;
  const normal=xyzArray(hit.normal),cam=xyzArray(view.sculptDirection());
  let direction=normal.map(v=>-v);
  if(settings.sculptAxis==='camera')direction=cam;
  else if(settings.sculptAxis!=='normal'){
    const axis=['x','y','z'].indexOf(settings.sculptAxis);
    direction=[0,0,0];direction[axis]=cam[axis]>=0?1:-1;
  }
  if(tool==='pull')direction=direction.map(v=>-v);
  return {tool,center:xyzArray(hit),normal,direction,radius,depth,shape:settings.sculptShape,
    softness:settings.sculptSoftness,randomness:settings.sculptRandomness/100,variationMeters:settings.sculptVariation,
    seed:settings.sculptSeed,allowThrough:settings.sculptThrough};
}
function sculptAt(x,y,commitKit){
  if(!selectable())return null;
  const tool=state.sculptTool,radius=state.sculptRadius,depth=state.sculptDepth;
  if(tool==='kit'){
    const hit=view.sculptPick(x,y);
    if(hit?.kind!=='ground')return null;
    if(!state.sculptThrough)throw Error('암반 결합에는 관통/분리 허용을 선택하세요.');
    const use=state.sculptKit,at=[hit.x,hit.y],w=state.sculptKitWidth;
    const marker={creating:true,region:true,candidate:{},after:[],added:[],removed:[],blocked:false,
      plane:[...at,hit.z+.03],radius:w/2};
    if(!commitKit)return marker;
    const ids=new Set([...cteVolumeRegions(map),...(map.terrainBodies??[]),...map.entities,...map.water,...map.locations,...map.structures].map(r=>r.id));
    let i=1;
    while(ids.has(use+'-'+i))i++;
    const mode=state.sculptKitMode;
    if(mode!=='volume')at.push(hit.z-.22*state.sculptKitHeight+state.sculptKitOffset);
    if(mode==='scenic'){
      const {origin:[l,t],width,height,cellMeters:m}=map.grid,r=l+width*m,b=t+height*m;
      const edge=[hit.x-l,r-hit.x,hit.y-t,b-hit.y];
      const side=edge.indexOf(Math.min(...edge));
      at[side>>1]=[l-w,r+w,t-w,b+w][side];
    }
    const kit={id:use+'-'+i,use,mode,at,width:w,height:state.sculptKitHeight,yawDeg:state.sculptKitYaw,variation:state.sculptKitVariation/100};
    if(mode!=='volume'){
      if(state.sculptKitDepth)kit.depth=state.sculptKitDepth;
      if(state.sculptKitStep)kit.step=state.sculptKitStep;
      if(['spire','wall'].includes(use))kit.lean=state.sculptKitLean;
    }
    const plan=map.authoring?.draft?.plan;
    const next=addTerrainKits(map,{seed:state.sculptSeed,allowThrough:state.sculptThrough,kits:[kit]},plan?draftProtection(plan):undefined).map;
    return {...marker,next,outcrop:mode==='volume'?undefined:next.terrainBodies.at(-1)};
  }
  if(tool==='region'){
    const hit=view.sculptPick(x,y);
    if(hit?.kind!=='ground')return null;
    const {recipe,next}=createCteVolumeRegion(map,[hit.x,hit.y],radius);
    const [a,b,c,d]=recipe.cells,{cellMeters:m,origin:[ox,oy]}=map.grid;
    return {creating:true,region:true,candidate:recipe,next,after:[],added:[],removed:[],blocked:false,
      plane:[ox+(a+c)*m/2,oy+(b+d)*m/2,hit.z+.03],radius:(c-a)*m/2};
  }
  if(tool==='body'){
    const p=view.pointOnPlane(x,y,state.sculptPlaneZ);
    if(!p)return null;
    let i=1;const ids=new Set([map.terrain.surfaceId,...cteVolumeRegions(map).map(b=>b.id),...(map.terrainBodies??[]).map(b=>b.id),...(map.entities??[]).map(r=>r.id)]);
    while(ids.has('sculpt-body-'+i))i++;
    const candidate=makeTerrainBody('sculpt-body-'+i,xyzArray(p),[Math.max(.35,radius),Math.max(.35,radius),Math.max(.35,depth)],{shape:state.sculptShape==='circle'?'ellipsoid':'box'});
    const after=meshTerrainBody(candidate);
    return {creating:true,candidate,after,added:after,removed:[],blocked:false,plane:xyzArray(p),radius};
  }
  const hit=view.sculptPick(x,y);
  if(hit?.kind==='ground'&&sculptBrushTool()){
    const footprint=sculptGroundCells(map,hit,radius,state.sculptShape);
    const blocked=!footprint.cells.length||(!['normal','z'].includes(state.sculptAxis)&&tool!=='smooth');
    return {ground:true,hit,blocked,reason:!footprint.cells.length?'3D 영역 경계는 높이 브러시로 편집할 수 없습니다.':'일반 지면은 Z축 높이 조형만 지원합니다. 자유 방향은 3D 영역을 사용하세요.',added:[],removed:[]};
  }
  if(hit?.kind!=='terrainBody')return null;
  const region=cteVolumeRegions(map).find(b=>b.id===hit.id),volume=!!region;
  const body=region??(map.terrainBodies??[]).find(b=>b.id===hit.id);
  if(!body)return null;
  if(tool==='environment'){
    const candidate={...body};
    if(state.sculptEnvironment==='none')delete candidate.environmentZone;else candidate.environmentZone=state.sculptEnvironment;
    return {body,candidate,volume,creating:true,bodyProfile:!volume,material:true,after:[],added:[],removed:[],blocked:false};
  }
  if(tool==='material'){
    const candidate={...body};
    if(state.sculptMaterial==='rock')delete candidate.visualMaterial;else candidate.visualMaterial=state.sculptMaterial;
    return {body,candidate,volume,creating:true,bodyProfile:!volume,material:true,after:[],added:[],removed:[],blocked:false};
  }
  if(tool==='profile'){
    const candidate={...body};
    if(state.sculptProfileKind==='none')delete candidate.surfaceProfile;
    else candidate.surfaceProfile={...makeRockProfile(state.sculptProfileKind,state.sculptSeed,volume?0:body.step),directionDeg:state.sculptProfileDirection,weathering:state.sculptProfileWeathering};
    if(volume)return {...previewCteVolumeRecipe(map,candidate,catalog,packet),creating:true,profile:true};
    const after=meshTerrainBody(candidate),before=meshTerrainBody(body);
    return {candidate,body,after,added:after,removed:before,creating:true,profile:true,bodyProfile:true,blocked:false};
  }
  const operation=sculptOperation(hit);
  if(volume&&tool!=='smooth'&&!state.sculptThrough)return {body,hit,operation,volume,blocked:true,reason:'혼합 체적 영역: 관통/분리 허용을 켜야 합니다.',added:[],removed:[]};
  if(volume)return {...previewCteVolumeSculpt(map,operation,catalog,packet,body.id),hit};
  let before=sculptMeshes.get(body);
  if(!before){before=meshTerrainBody(body);sculptMeshes.set(body,before);}
  return {...previewTerrainSculpt(body,operation,before),body,before,operation,hit};
}
function showSculpt(x,y,commitKit=false){
  const hit=view.sculptPick(x,y);
  try{
    const p=sculptAt(x,y,commitKit);
    sculptPreview=p;
    view.sculptOverlay(p&&!p.ground&&p.candidate?p:null);
    if(sculptBrushTool())view.sculptBrush(hit,state.sculptRadius,state.sculptShape,!!p&&!p.blocked);
    if(p?.blocked)notice(p.reason??'반대편 보호: 관통/분리를 명시적으로 허용해야 합니다.',true);
    else if(p?.ground)notice('일반 지면 · 좌클릭/드래그로 높이 조형 (재질 유지)');
    else if(p?.region)notice('3D 조형 영역 · 클릭 확정 (흙/풀 → 암반)');
    else if(p?.material)notice('암반 재질 · 클릭 확정');
    else if(p?.profile)notice(p.candidate.surfaceProfile?'암반 결 적용 · 클릭 확정':'재질 기본값 복원 · 클릭 확정');
    else if(p)notice('노란색 변경 영역 · 좌클릭/드래그로 조형');
    else notice(hit?'이 표면은 현재 도구로 편집할 수 없습니다. 지형 잠금/도구/영역을 확인하세요.':'지형을 가리키거나 작업 평면에 지형체를 만드세요.',!!hit);
    return p;
  }catch(error){sculptPreview=null;view.sculptOverlay(null);view.sculptBrush(hit,state.sculptRadius,state.sculptShape,false);notice(error.message,true);return null;}
}
function queueSculpt(x,y){
  sculptHover={x,y};
  clearTimeout(sculptHoverTimer);sculptHoverTimer=0;
  if(sculptFrame)return;
  sculptFrame=requestAnimationFrame(()=>{
    sculptFrame=0;
    if(state.mode!=='sculpt'||!sculptHover||pointer)return;
    const {x,y}=sculptHover,hit=view.sculptPick(x,y);
    if(!sculptBrushTool()||hit?.kind!=='terrainBody'){showSculpt(x,y);return;}
    // Keep the cursor responsive while the expensive volume preview waits
    // until the pointer settles. Click always calculates the exact preview.
    const mixed=cteVolumeRegions(map).some(r=>r.id===hit.id);
    const valid=selectable()&&(!mixed||state.sculptTool==='smooth'||state.sculptThrough);
    sculptPreview=null;view.sculptOverlay(null);
    view.sculptBrush(hit,state.sculptRadius,state.sculptShape,valid);
    if(!valid)notice(mixed?'혼합 체적 영역: 관통/분리 허용을 켜야 합니다.':'지형 계층 잠금을 해제하세요.',true);
    sculptHoverTimer=setTimeout(()=>{sculptHoverTimer=0;if(!pointer&&state.mode==='sculpt'&&sculptHover?.x===x&&sculptHover?.y===y)showSculpt(x,y);},140);
  });
}
// Ground strokes reuse the established heightfield snapshot/weight evaluator.
// Only a committed stroke affects history; Escape restores the original map.
function sculptGroundStamp(p,hit){
  const {cells,center,size}=sculptGroundCells(map,hit,p.settings.sculptRadius,p.settings.sculptShape);
  if(!cells.length)return false;
  const key=center.join(',');
  if(p.visited.has(key))return true;
  p.visited.add(key);
  const s=p.settings;
  const changed=p.terrain.apply(cells,{tool:s.sculptTool==='pull'?'raise':s.sculptTool==='push'?'lower':'smooth',
    amount:s.sculptDepth,smoothStrength:Math.min(1,s.sculptDepth),falloff:s.sculptSoftness>0?'soft':'hard',
    center,brushSize:size,randomness:s.sculptRandomness,variationMeters:s.sculptVariation,seed:s.sculptSeed});
  if(changed){p.changed=true;if(!(autoHydrology()&&map.water.length))queueMap();}
  return true;
}
function beginSculpt(e){
  e.preventDefault();world.focus({preventScroll:true});finishQueued();
  if(![0,1,2].includes(e.button))return;
  if(sculptFrame){cancelAnimationFrame(sculptFrame);sculptFrame=0;}
  clearTimeout(sculptHoverTimer);sculptHoverTimer=0;
  if(e.button!==0){
    clearSculpt();pointer={id:e.pointerId,action:e.button===2?'sculptPan':'sculptLook',x:e.clientX,y:e.clientY,
      panDepth:view.sculptPanDepth(e.clientX,e.clientY)};
  }else{
    const initial=showSculpt(e.clientX,e.clientY,true);
    if(!initial||initial.blocked)return;
    const p=pointer={id:e.pointerId,action:'sculpt',x:e.clientX,y:e.clientY,initial,preview:initial,
      lastScreen:[e.clientX,e.clientY],lastHit:initial.hit,settings:{...state},samples:1,path:[],
      changed:!!(initial.added.length||initial.removed.length)};
    if(initial.ground){
      p.prior=structuredClone(map);p.terrain=createTerrainStroke(map);p.visited=new Set();
      try{sculptGroundStamp(p,initial.hit);}catch(error){map=p.prior;pointer=null;queueMap();notice(error.message,true);return;}
    }else view.sculptOverlay({...initial,drag:true});
  }
  world.setPointerCapture(e.pointerId);
}
function extendSculpt(p){
  if(p.initial.creating||!p.path.length)return;
  const path=p.path.splice(0),s=p.settings;
  let cursorHit=null,valid=false,reason='';
  // Collect actual visible surface hits, not screen-Y depth changes.
  // Fixed world-space spacing keeps brush coverage independent of event rate.
  const ops=[];
  for(const point of path){
    const from=p.lastScreen;
    const count=Math.max(1,Math.min(128,Math.ceil(Math.hypot(point[0]-from[0],point[1]-from[1])/6)));
    for(let i=1;i<=count;i++){
      const x=from[0]+(point[0]-from[0])*i/count,y=from[1]+(point[1]-from[1])*i/count;
      const hit=view.sculptPick(x,y);cursorHit=hit;
      valid=!!hit&&(p.initial.ground?hit.kind==='ground':hit.kind==='terrainBody'&&hit.id===p.initial.body.id);
      if(!valid){p.lastHit=null;reason='획은 최초 지형 표면에서만 적용됩니다.';continue;}
      if(p.initial.ground){
        const {origin:[ox,oy],cellMeters:m}=map.grid;
        const cell=h=>[Math.floor((h.x-ox)/m),Math.floor((h.y-oy)/m)];
        const centers=p.lastHit?lineCells(cell(p.lastHit),cell(hit)):[cell(hit)];
        for(const [cx,cy] of centers)valid=sculptGroundStamp(p,{x:ox+(cx+.5)*m,y:oy+(cy+.5)*m});
        p.lastHit=hit;
        if(!valid)reason='3D 영역 경계 보호';
        continue;
      }
      if(p.lastHit&&Math.hypot(hit.x-p.lastHit.x,hit.y-p.lastHit.y,hit.z-p.lastHit.z)<s.sculptRadius*.7)continue;
      // Existing recipe budgets and protected reverse faces remain enforced.
      if(p.samples>=24||p.preview.candidate.ops.length+ops.length>=96){valid=false;reason='한 획의 조형 한도에 도달했습니다. 놓고 다음 획을 시작하세요.';break;}
      const op=sculptOperation(hit,s);
      if(p.initial.volume){
        ops.push(op);p.samples++;p.lastHit=hit;
      }else{
        try{
          const q=previewTerrainSculpt(p.preview.candidate,op,p.preview.after);
          if(q.blocked){valid=false;reason='반대편 보호: 관통/분리 허용이 필요합니다.';continue;}
          if(q.added.length||q.removed.length){
            p.preview={...q,body:p.initial.body,before:p.initial.before,operation:op,hit};
            p.changed=true;
          }
          p.samples++;p.lastHit=hit;
        }catch(error){valid=false;reason=error.message;}
      }
    }
    p.lastScreen=point;
  }
  if(ops.length){
    try{
      const candidate={...p.preview.candidate,ops:[...p.preview.candidate.ops,...ops]};
      const q=previewCteVolumeRecipe(map,candidate,catalog,packet);
      if(q.added.length||q.removed.length){p.preview={...q,operation:ops.at(-1),hit:p.lastHit};p.changed=true;}
    }catch(error){valid=false;reason=error.message;}
  }
  if(!p.initial.ground){sculptPreview=p.preview;view.sculptOverlay({...p.preview,drag:true});}
  view.sculptBrush(cursorHit,s.sculptRadius,s.sculptShape,valid);
  if(!valid&&reason)notice(reason,true);
}
function moveSculpt(e){
  if(pointer&&pointer.id!==e.pointerId)return;
  if(pointer?.action==='sculptLook'||pointer?.action==='sculptPan'){
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(pointer.action==='sculptPan')view.pan(dx,dy,pointer.panDepth);else view.sculptLook(dx,dy);
    pointer.x=e.clientX;pointer.y=e.clientY;return;
  }
  if(pointer?.action==='sculpt'){
    pointer.path.push([e.clientX,e.clientY]);
    if(!sculptDragFrame)sculptDragFrame=requestAnimationFrame(()=>{
      sculptDragFrame=0;if(pointer?.action==='sculpt')try{extendSculpt(pointer);}catch(error){finishPointer(undefined,true);notice(error.message,true);}
    });
    return;
  }
  if(!pointer)queueSculpt(e.clientX,e.clientY);
}
function finishSculpt(p,e,cancel){
  if(sculptDragFrame){cancelAnimationFrame(sculptDragFrame);sculptDragFrame=0;}
  if(!cancel&&e&&[e.clientX,e.clientY].some((v,i)=>v!==p.lastScreen[i]))p.path.push([e.clientX,e.clientY]);
  try{if(!cancel)extendSculpt(p);}catch(error){cancel=true;notice(error.message,true);}
  clearSculpt();
  if(p.initial.ground){
    if(cancel){map=p.prior;queueMap();finishQueued();return;}
    if(!p.changed){notice('변경된 지형이 없습니다. 반경/강도를 확인하세요.',true);return;}
    try{p.terrain.finish();commit(p.prior,'3D 높이 조형');}
    catch(error){map=p.prior;queueMap();notice(error.message,true);}
    finishQueued();return;
  }
  const preview=p.preview;
  if(cancel||!preview||preview.blocked)return;
  if(!preview.creating&&!p.changed){notice('변경된 지형이 없습니다. 반경/깊이를 확인하세요.',true);return;}
  const committed=edit(preview.region?'3D 암반 영역':'3D Sculpt',()=>{
    let next=preview.region?structuredClone(preview.next):structuredClone(map);
    if(preview.volume)next=setCteVolumeRegion(next,preview.candidate);
    else if(preview.bodyProfile)next.terrainBodies=next.terrainBodies.map(b=>b.id===preview.candidate.id?preview.candidate:b);
    else if(!preview.region&&preview.creating)(next.terrainBodies??=[]).push(preview.candidate);
    else if(!preview.region)next.terrainBodies=next.terrainBodies.map(b=>b.id===preview.candidate.id?preview.candidate:b);
    buildCtePacket(next,catalog,{draft:false});
    return next;
  });
  if(committed&&preview.region){
    const step=preview.outcrop?.step??0;
    state.sculptTool='push';
    state.sculptRadius=Math.max(state.sculptRadius,.8,Math.ceil(step*15)/10);
    state.sculptDepth=Math.max(state.sculptDepth,1.5,Math.ceil(step*5)/10);
    renderPalette();
    notice(preview.outcrop?.scenic?'원경 생성 완료. 지형 선택 모드의 암체 목록에서 위치와 방향을 조정하세요.':
      '영역 생성 완료. 관통/분리 허용을 선택한 뒤 밀기/당기기를 사용하세요.');
  }
  finishQueued();
}
function hydrologyReport(draft) {
  const {outlets=[],generated=[]}=draft.hydrology??{};
  const polygons=[];
  for(const row of generated){
    const faces=draft.editorWaters?.get(row.id)?.wetFaces;
    for(const face of faces?.values()??[])polygons.push(face);
  }
  let generatedArea=0;
  for(const poly of polygons){
    const [x,y]=poly[0];
    for(let i=1;i+1<poly.length;i++){
      const [ax,ay]=poly[i],[bx,by]=poly[i+1];
      generatedArea+=Math.abs((ax-x)*(by-y)-(ay-y)*(bx-x))/2;
    }
  }
  return {outlets,generated,generatedArea,polygons};
}
function hydrologySummary({outlets=[],generated=[],generatedArea=0}) {
  const width=outlets.reduce((sum,outlet)=>sum+outlet.width,0);
  return `유출구 ${outlets.length}개${width>0?` · 총 ${fixed(width,2)} m`:''} · 새 하류 수역 ${generated.length}개${generatedArea>0?` · ${fixed(generatedArea,2)} m²`:''}`;
}
function renderWaterControls() {
  const panel=$('water-controls');
  if(!panel)return;
  const active=selectedWater(),preview=state.floodPreview;
  const auto=autoHydrology();
  const rows=map.water.filter(row=>row?.id).map(row=>`<button data-water-id="${encode(row.id)}" aria-pressed="${row===active}">${encode(row.id)} · ${fixed(row.level,3)} m</button>`).join('');
  const hasPreview=preview&&!preview.error;
  const contactNames={overlap:'겹침',cliff:'절벽 경계',adjacent:'맞닿음',spill:'유출 연결'};
  const contacts=hasPreview?preview.contacts.map(c=>`${c.id} (${contactNames[c.kind]})`):[];
  const overlaps=hasPreview?preview.contacts.filter(c=>c.kind==='overlap'):[];
  const conflicts=!auto&&hasPreview&&preview.contacts.some(c=>c.kind==='adjacent'&&c.differentLevel);
  const outlets=active?packet?.hydrology?.outlets?.filter(outlet=>outlet.from===active.id)??[]:[];
  const instruction=state.tool==='flood'?'바닥을 클릭해 수역을 미리 봅니다.':state.tool==='flow'?'수면에서 화살표 방향으로 드래그합니다.':'수역을 선택하고 배수합니다. 물길 조형 수역은 기존 지우개도 사용할 수 있습니다.';
  panel.innerHTML=`<p class="tool-help">${instruction}</p>
    <div class="palette-row"><button data-action="hydrologySettings">${auto?'자동 수계 켜짐':'자동 수계 설정'}</button></div>
    ${auto&&state.tool==='flood'?'<p class="tool-help">고도 브러시로 둑을 낮추면 물이 지형을 따라 흐릅니다.</p>':''}
    ${rows?`<div class="layer-items">${rows}</div>`:''}
    ${active?`<p class="tool-help">${encode(active.id)} · 흐름 ${waterFlowOf(active).map(n=>fixed(n,2)).join(', ')}</p>`:''}
    ${auto&&active?`<div class="palette-row"><button data-action="toggleWaterAuto" aria-pressed="${active.autoFlow!==false}">이 수역 자동 흐름</button></div>`:''}
    ${outlets.length?`<div class="water-outlets">${outlets.map(outlet=>`<p class="tool-help">유출 폭 ${fixed(outlet.width,3)} m · ${Number.isFinite(outlet.lowerZ)?`${fixed(outlet.upperZ,2)} → ${fixed(outlet.lowerZ,2)} m`:'열린 물길'}${outlet.receivers?.length?` · ${encode(outlet.receivers.join(', '))}`:''}</p>`).join('')}</div>`:''}
    ${state.tool==='flood'&&active?'<div class="palette-row"><button data-action="newWater">새 수역</button><button data-action="floodPreview" data-tip="재채우기 미리보기" data-tip-description="저장한 시작점에서 현재 수위로 미리 봅니다.">재채우기</button></div>':''}
    ${active?'<div class="palette-row"><button data-action="drainWater">선택 수역 배수</button></div>':''}
    ${preview?.error?`<p class="tool-help water-error">${encode(preview.error)}</p>`:''}
    ${hasPreview?`<div class="water-review"><output id="water-preview-summary">${fixed(preview.area,2)} m² · 면 ${preview.halves.length}개${preview.openEdges.length?' · 열린 지도 경계':''}</output>
      ${preview.oldCount?`<p>추가 ${preview.added}면 · 제외 ${preview.removed}면</p>`:''}
      ${preview.hydrology?`<p id="flood-hydrology-summary">${hydrologySummary(preview.hydrology)}</p>`:''}
      ${contacts.length?`<p>${encode(contacts.join(' · '))}</p>`:''}
      ${preview.issues?.length?`<details><summary class="water-error">검사 ${preview.issues.length}건</summary>${preview.issues.map(item=>`<p class="water-error">${encode(item.message)}</p>`).join('')}</details>`:''}
      <div class="palette-row"><button data-action="cancelFlood">취소</button>
      <button class="primary" data-action="applyFlood"${overlaps.length||conflicts?' disabled':''}>채우기 적용</button></div>
      ${!auto&&overlaps.length&&!overlaps.some(c=>c.differentLevel)&&!conflicts?'<div class="palette-row"><button data-action="mergeFlood">겹친 같은 수위 수역과 병합</button></div>':''}</div>`:''}`;
}
function listItems() {
  return itemCollection(map,state.layer).map(row=>{
    const role=state.layer==='units'?` · ${row.editorBuilding?'건물':teamNames[row.team??cteActor(row)?.team]??'미지정'}`:'';
    return `<button data-item="${encode(row.id)}" class="${issueIds.has(row.id)?'has-issue':''}" title="${encode(row.id)}"
      aria-pressed="${state.selected.has(row.id)}">${encode(idLabel(row)+role)}</button>`;
  }).join('');
}
function icon(id,category) {
  if(category==='doodad'||category==='building'){
    const thumbnail=catalog?.[id]?.thumbnail;
    if(typeof thumbnail==='string'&&/^world3d\/[a-zA-Z0-9_/-]+\.(?:webp|png|jpg|svg)$/.test(thumbnail))return `<img alt="" loading="lazy" draggable="false" src="../assets/${encode(thumbnail)}">`;
    const path=baseIcons.has(id)?id+'-base':spriteIcons.has(id)?id:null;
    if(path)return `<img alt="" draggable="false" src="../assets/props/${path}.webp">`;
  }else return `<img alt="" loading="lazy" draggable="false" src="./portraits/${encode(id)}.webp">`;
  return `<span class="asset-icon" aria-hidden="true">${category==='actor'?'♟':category==='building'?'▣':'◇'}</span>`;
}
function renderAssetGrid() {
  const grid=$('asset-grid');
  if(!grid)return;
  const build=state.layer==='units';
  const rows=Object.entries(catalog).filter(([,row])=>Number.isFinite(row.rx)
      && row.type!=='cliff' && (!build||row.type==='building'))
    .sort(([a],[b])=>(favorites.includes(a)?favorites.indexOf(a):100)-(favorites.includes(b)?favorites.indexOf(b):100))
    .map(([id,row])=>({id,name:assetLabel(id),category:build?'building':'doodad',type:row.type,regionTags:row.regionTags}));
  if(build)rows.unshift(...[...actors.values()].map(def=>({id:def.id,name:def.name,category:'actor',type:def.paletteGroup??(def.building?'building':def.archetype?'monster':'character')})));
  const find=state.search.toLocaleLowerCase();
  const group=state.assetCategory;
  grid.innerHTML=rows.filter(row=>regionMatches(row.regionTags,state.regionFilter)&&(row.name+' '+row.id+' '+regionSearch(row.regionTags)).toLocaleLowerCase().includes(find)&&
    (group==='all'||group==='favorites'&&favorites.includes(row.id)||group==='decor'&&row.type!=='building'||row.type===group))
    .map(({id,name,category})=>{
    const active=category==='actor'?state.actor===id&&!state.building:
      build?state.buildingAsset===id&&state.building:state.asset===id;
    return `<button class="asset" data-asset="${encode(id)}" data-category="${category}" aria-pressed="${active}" data-tip="${encode(name)}" data-tip-description="${encode(id)}">${icon(id,category)}<span>${encode(name)}</span></button>`;
  }).join('');
}

function renderPalette() {
  const placementOpen=$('palette').querySelector('[data-placement-settings]')?.open;
  const advancedOpen=$('palette').querySelector('[data-vegetation-advanced]')?.open;
  $('palette-title').textContent=layerNames[state.layer]+' 팔레트';
  let html='';
  if(state.layer==='terrain')html=terrainPalette();
  if(state.layer==='doodads'||state.layer==='units'){
    const unitLayer=state.layer==='units';
    const groups=[['all','전체'],['favorites','즐겨찾기'],...(unitLayer?[['character','주요 캐릭터'],['monster','몬스터'],['building','건물']]:[['decor','장식물'],['building','장식 건물']])];
    const selected=unitLayer?(state.building?state.buildingAsset:state.actor):state.asset;
    html=`<div class="asset-current"><strong>${encode(catalog?.[selected]?.name??assetNames[selected]??actors.get(selected)?.name??structureNames[selected]??selected)}</strong></div>
      <div class="asset-toolbar"><select id="asset-category" aria-label="에셋 분류">${groups.map(([k,v])=>option(k,v,state.assetCategory)).join('')}</select>
      <input type="search" id="asset-search" aria-label="에셋 찾기" placeholder="찾기" value="${encode(state.search)}"></div>
      <div class="asset-grid" id="asset-grid" aria-label="에셋 목록"></div>`;
    if(!unitLayer)html+=caveCameraButton();
    if(!unitLayer&&catalog[selected]?.act1Model?.mount)
      html+='<button type="button" data-action="placeMount">3D 표면에 걸기</button>';
    if(unitLayer&&!state.building){
      const def=actors.get(state.actor),teams=def?.teams??Object.keys(teamNames);
      html+=stateSelect('team','소속',teams.map(team=>[team,teamNames[team]]),state.team);
      if(def?.airborne)html+=stateInput('airZ','공중 Z m',state.airZ,'step=".1"');
    }
    const scale=state.layer==='doodads'||state.building?stateInput('scale','크기',state.scale,'min=".55" max="1.6" step=".05"'):'';
    const profile=!unitLayer&&vegetationProfile(selected);
    const trunk=!unitLayer&&supportsPineTrunk(selected)?vegetationNumber('trunkExtension','줄기 연장 (m)',vegetationSettings[selected]?.trunkExtension??0,trunkLimits):'';
    html+=`<details class="panel-options" data-placement-settings ${placementOpen?'open':''}><summary>배치 설정</summary><div class="palette-row">${scale}${stateInput('rotation','방향 °',state.rotation,'step="5"')}</div>${trunk}${profile?vegetationPalette(selected,profile,advancedOpen):''}</details>`;
  }
  if(state.layer==='structures'){
    if(autoHydrology()&&state.structure==='waterfall')state.structure='bridge';
    const kind=state.structure;
    const detail=kind==='bridge'?'연결할 양 끝을 클릭하세요. 양쪽 진입로와 아래 지형을 필요에 따라 조정합니다.':
      kind==='waterfall'?'상류를 먼저, 하류를 다음에 클릭하세요. 물이 있는 쪽의 수위를 기준으로 두 수역과 물가를 맞춥니다.':
        '위쪽 발판을 먼저, 아래쪽 발판을 다음에 클릭하세요. 두 발판을 설정한 높이차로 맞춥니다.';
    const tools=Object.entries(structureNames).filter(([key])=>key!=='waterfall'||!autoHydrology());
    html=`<div class="subtools" role="group" aria-label="구조물 종류">${tools.map(([key,name])=>
      `<button data-structure="${key}" aria-pressed="${kind===key}" data-tip="${name}" aria-label="${name}">${chromeIcon(key)}</button>`).join('')}</div>
      <strong>${structureNames[kind]}</strong><p class="tool-help">${detail}</p>${stateInput('width','너비 m',state.width,'min=".8" step=".1"')}`;
    if(kind==='bridge'){
      const styles=Object.entries(CAVE_BRIDGE_STYLES).filter(([id,style])=>id===state.bridgeStyle||regionMatches(style.regionTags,state.regionFilter));
      html+=`<div class="palette-row">${Object.entries(BRIDGES).map(([id,style])=>
        `<button data-bridge-style="${id}" aria-pressed="${state.bridgeStyle===id}">${style.label}</button>`).join('')}</div>`;
      if(state.bridgeStyle==='timber')html+=stateInput('strength','짜임 0~1',state.strength,'min="0" max="1" step=".05"');
      html+='<button data-path="bridge">교량 가이드 · 미리보기</button>';
      html+=`<div class="asset-grid" aria-label="교량 외형"><button class="asset" data-bridge-style="" aria-pressed="${!state.bridgeStyle}">${chromeIcon('bridge')}<span>기본 목교</span></button>${styles.map(([id,style])=>
        `<button class="asset" data-bridge-style="${id}" aria-pressed="${state.bridgeStyle===id}"><img alt="" src="../assets/world3d/props/cave-thumbnails/${id}.webp"><span>${style.label}</span></button>`).join('')}</div>`;
    }
    const paths=(map.fences??[]).map(row=>[row,FENCES[row.style]?.label]).concat(
      map.structures.filter(row=>row.kind==='bridge').map(row=>[row,BRIDGES[row.style]?.label??'교량']));
    html=`<div class="palette-row"><button data-path="fence">울타리·담장 그리기</button><button data-action="placeEnvironment">생활 공간 채우기</button></div>
      ${paths.length?`<details class="panel-options"><summary>경로 다시 편집 · ${paths.length}</summary>
      ${paths.map(([row,label])=>`<button data-path="${row.kind==='bridge'?'bridge':'fence'}" data-path-id="${encode(row.id)}">${label} · ${encode(row.id)}</button>`).join('')}</details>`:''}`+html;
    if(kind!=='bridge')html+=stateInput('structureDrop','높이차 m',state.structureDrop,'min=".1" step=".1"');
    if(kind!=='waterfall'){
      html+=stateSelect('structureAngle','각도 스냅',[['free','자유'],['8','8방향 · 45°'],['16','16방향 · 22.5°']],state.structureAngle);
      html+='<output class="tool-help" id="structure-preview"></output>';
    }
    html+=`<output class="structure-feedback" id="structure-feedback" role="status" data-error="${!!state.structureError}">${encode(state.structureFeedback||'')}</output>`;
  }
  if(state.layer!=='terrain'){
    html+=`<details id="layer-item-panel" class="panel-options" ${state.layer==='locations'?'open':''}><summary>배치 목록</summary><div id="layer-items" class="layer-items">${state.layer==='locations'?listItems():''}</div></details>`;
  }
  if(['terrain','doodads','units','structures'].includes(state.layer))html=stateSelect('regionFilter','지역',REGION_CHOICES,state.regionFilter)+html;
  $('palette').innerHTML=html;
  $('layer-item-panel')?.addEventListener('toggle',renderItemList);
  renderAssetGrid();
  renderWaterControls();
  status();
}
const vegetationCheck=(key,label,value)=>`<label class="check-field"><input type="checkbox" data-veg="${key}" ${value?'checked':''}><span>${label}</span></label>`;
const vegetationNumber=(key,label,value,limits)=>`<label class="inline-field"><span>${label}</span><input type="number" data-veg="${key}" value="${encode(value)}" ${limits}></label>`;
const trunkLimits=`min="0" max="${pineTrunkRange.maxExtension}" step="any"`;
function seedForAsset(asset) {
  if(!vegetationSeeds.has(asset))vegetationSeeds.set(asset,freshVegetationSeed());
  return vegetationSeeds.get(asset);
}
function currentPlant() {
  if(state.layer!=='doodads'||!(vegetationProfile(state.asset)||supportsPineTrunk(state.asset)))return null;
  const asset=state.asset,seed=seedForAsset(asset),settings=vegetationSettings[asset];
  if(nextPlant?.asset!==asset||nextPlant.seed!==seed||nextPlant.settings!==settings||nextPlant.scale!==state.scale||nextPlant.rotation!==state.rotation){
    nextPlant={asset,seed,settings,scale:state.scale,rotation:state.rotation,
      shape:vegetationCandidate(asset,seed,settings,{scale:state.scale,rotation:state.rotation*Math.PI/180})};
  }
  return nextPlant.shape;
}
function vegetationPalette(asset,profile,advancedOpen) {
  const settings={...vegetationDefaults,...vegetationSettings[asset]};
  const limits='min="-1" max="1" step=".05"';
  return `<div class="vegetation-settings">${vegetationCheck('auto','자동 변형',settings.auto)}
    <div class="vegetation-random" ${settings.auto?'':'hidden'}>${vegetationNumber('scaleMin','크기 최소',settings.scaleMin,'min=".55" max="1.6" step=".05"')}
    ${vegetationNumber('scaleMax','크기 최대',settings.scaleMax,'min=".55" max="1.6" step=".05"')}
    ${vegetationCheck('yaw','방향 무작위',settings.yaw)}${vegetationCheck('tint','색조 변주',settings.tint)}
    ${vegetationNumber('strength','변형 강도',settings.strength,'min="0" max="1" step=".05"')}</div>
    ${vegetationCheck('slopeAdapt','경사 접지',settings.slopeAdapt)}
    <details class="panel-options" data-vegetation-advanced ${advancedOpen?'open':''}><summary>고급</summary>
      <div class="palette-row">${vegetationNumber('seed','다음 Seed',seedForAsset(asset),'min="0" max="4294967295" step="1"')}
      <button type="button" data-veg-reroll data-tip="다음 배치 Seed를 다시 뽑습니다.">재추첨</button></div>
      <label class="inline-field"><span>변형 부위</span><select data-veg-part aria-label="변형 부위"><option value="">전체</option>${profile.parameters.map(key=>option(key,vegetationLabels[key],settings.part)).join('')}</select></label>
      ${profile.parameters.map(key=>`<div class="palette-row" data-veg-parameter="${key}" ${settings.part&&settings.part!==key?'hidden':''}>
      ${vegetationNumber(`${key}-min`,`${vegetationLabels[key]} 최소`,settings.limits?.[key]?.min??-1,limits)}${vegetationNumber(`${key}-max`,`${vegetationLabels[key]} 최대`,settings.limits?.[key]?.max??1,limits)}</div>`).join('')}
    </details></div>`;
}
function syncVegetationSeed(seed) {
  vegetationSeeds.set(state.asset,seed);
  const input=$('palette').querySelector('[data-veg="seed"]');
  if(input&&input!==document.activeElement)input.value=seed;
}
function changeVegetationSetting(input) {
  const key=input.dataset.veg,asset=state.asset;
  if(!(vegetationProfile(asset)||supportsPineTrunk(asset)))return;
  if(key==='seed'){
    if(input.validity.valid&&Number.isInteger(input.valueAsNumber))syncVegetationSeed(input.valueAsNumber);
  }else{
    const previous=vegetationSettings[asset]??{},settings={...previous};
    if(input.hasAttribute('data-veg-part')){
      settings.part=input.value;
      for(const row of all('[data-veg-parameter]',$('palette')))row.hidden=Boolean(settings.part&&row.dataset.vegParameter!==settings.part);
    }else if(input.type==='checkbox'){
      settings[key]=input.checked;
      if(key==='auto')$('palette').querySelector('.vegetation-random').hidden=!input.checked;
    }else{
      if(!input.validity.valid||!Number.isFinite(input.valueAsNumber))return;
      const [parameter,end]=key.split('-');
      if(end)settings.limits={...settings.limits,[parameter]:{...settings.limits?.[parameter],[end]:input.valueAsNumber}};
      else settings[key]=input.valueAsNumber;
    }
    vegetationSettings[asset]=settings;
    try{localStorage.setItem(vegetationKey,JSON.stringify(vegetationSettings));}catch{}
  }
  updateOverlay();
}
function recordTiming(samples,started) {
  samples.push(performance.now()-started);
  if(samples.length>240)samples.shift();
}
function renderItemList() {
  if($('layer-item-panel')?.open)$('layer-items').innerHTML=listItems();
}
function setIssues(next) {
  issueListDirty=issueListDirty||next.length!==issues.length||next.some((row,i)=>row.id!==issues[i]?.id||row.message!==issues[i]?.message);
  issues=next;
  if(issueListDirty)issueIds=new Set(next.map(row=>row.id));
}
function renderIssues() {
  $('issue-count').textContent=issues.length;
  const pane=$('diagnostics'),hadIssues=pane.classList.contains('has-issues');
  pane.classList.toggle('has-issues',issues.length>0);
  if(issueListDirty)$('issue-list').innerHTML=issues.map(issue=>`<button data-issue="${encode(issue.id??'')}" title="${encode(issue.message)}">${encode(issue.message)}</button>`).join('');
  issueListDirty=false;
  if(issues.length&&!hadIssues)pane.open=true;
  const cleanup=$('delete-invalid'),count=invalidPlacements().size;
  cleanup.hidden=!count;
  cleanup.textContent=`오류 배치 ${count}개 삭제`;
  renderItemList();
}
function invalidPlacements() {
  const ids=new Set(issues.filter(issue=>['entities','unit','structures'].includes(issue.kind)).map(issue=>issue.id));
  return new Set([...ids].filter(id=>['entities','structures'].includes(indexedRows?.get(id)?.collection)));
}
function deleteInvalid() {
  finishQueued();
  const ids=invalidPlacements();
  if(!ids.size)return;
  if(issues.some(issue=>issue.message.startsWith('entities: missing or duplicate ID'))||
    [...ids].some(id=>indexedRows.get(id)?.collection==='structures')){
    edit('오류 배치 삭제',()=>{
      map.entities=map.entities.filter(row=>!ids.has(row?.id));
      map.structures=map.structures.filter(row=>!ids.has(row?.id));
    });
  }else editRows('오류 배치 삭제',changes=>{
    const entries=[...ids].map(id=>indexedRows.get(id)).filter(Boolean).sort((a,b)=>b.index-a.index);
    for(const {row} of entries)trackRow('entities',row.id,null,changes);
  });
  for(const id of ids)state.selected.delete(id);
  refreshInspector();
  notice(`오류 배치 ${ids.size}개를 삭제했습니다. Ctrl+Z로 되돌릴 수 있습니다.`);
}

function updateSource(fit=false) {
  const start=performance.now();
  const previous=packet;
  const modeChanged=Boolean(packet?.hydrology)!==autoHydrology();
  indexedRows=indexMapRows(map);nextIds.clear();
  try{
    packet=buildCtePacket(map,catalog,{draft:true,cache:compileCache});
    const compiled=performance.now();
    placements=createEditorPlacements(packet,catalog,indexedRows);
    movement=placements.movement;
    setIssues(placements.issues());
    const beforeView=performance.now();
    const rebuilt=restoreViewport();
    editStats.fullCompiles++;
    compilePhases.push({buildMs:compiled-start,viewportMs:performance.now()-beforeView,rebuilt});
    if(compilePhases.length>240)compilePhases.shift();
    if(fit)view.fit();
    loading.hidden=true;
    performanceSamples.push(performance.now()-start);
    if(performanceSamples.length>240)performanceSamples.shift();
    if(previous?.editorCollision!==packet.editorCollision||modeChanged)updateMinimapBase();
    else queueMinimap();
  }catch(error){
    setIssues([{id:'',kind:'terrain',message:String(error.message??error)}]);
    if(!packet)loading.textContent=issues[0].message;
  }
  renderIssues();
  if(modeChanged){state.connector=null;structureFeedback();renderPalette();}
  else renderWaterControls();
  updateOverlay();status();
}
function restoreViewport() {
  return view.setMap(map,packet,{points:placements?.points.values(),movement,issues});
}
function flushChanges() {
  if(pendingFull){
    const stamped=rowAt(pendingStampId);
    pendingFull=false;pendingEntities.clear();pendingLocations.clear();pendingStampId=undefined;
    updateSource();announceStamp(stamped);return;
  }
  const started=performance.now();
  const delta=placements?.update(pendingEntities,indexedRows)??{upsert:[],remove:[],validated:0,tested:0};
  if(pendingLocations.size)placements?.updateLocations(pendingLocations,indexedRows);
  const validated=performance.now();
  if(pendingEntities.size||pendingLocations.size)setIssues(placements?.issues()??issues);
  view.updateEntities(map,delta,issueIds,{locations:pendingLocations.size>0});
  const applied=performance.now();
  editStats.rowUpdates++;editStats.validated+=delta.validated;editStats.overlapTests+=delta.tested;
  editPhases.push({validationMs:validated-started,viewportMs:applied-validated,
    validated:delta.validated,overlapTests:delta.tested,updated:delta.upsert.length,removed:delta.remove.length});
  if(editPhases.length>240)editPhases.shift();
  const stamped=rowAt(pendingStampId);
  pendingStampId=undefined;
  pendingEntities.clear();pendingLocations.clear();
  if(!pointer?.rowChanges){queueMinimap();renderIssues();}
  updateOverlay();status();
  announceStamp(stamped);
}
function announceStamp(stamped) {
  if(stamped){
    const label=idLabel(stamped),issue=issueIds.has(stamped.id);
    notice(issue?`${label} 초안 배치 · 배치 검사에서 확인하세요.`:`${label} 배치됨`,issue);
  }
}
function queueUpdate() {
  if(pendingFrame)return;
  pendingFrame=requestAnimationFrame(()=>{
    pendingFrame=0;
    flushChanges();
  });
}
function queueMap() {pendingFull=true;queueUpdate();}
function queueRowChanges(changes) {
  for(const {id,collection} of changes){
    // With detailed terrain, row edits can change protectedGround and its rock halo.
    // Resolve geometry and every dependent support together on the queued frame.
    if((map?.terrain.materials.includes('rock')||map?.terrain.volumeSculpt||map?.terrainBodies?.length)&&
      ['entities','locations','structures'].includes(collection))pendingFull=true;
    if(collection==='entities'){
      pendingEntities.add(id);
      if(placements?.points.get(id)?.mount||rowAt(id)?.mount||
        map.entities.some(row=>(row.mount?.parent??row.mountTo)===id))pendingFull=true;
    }
    else if(collection==='locations')pendingLocations.add(id);
  }
  queueUpdate();
}
function finishQueued() {
  if(!pendingFrame)return;
  cancelAnimationFrame(pendingFrame);
  pendingFrame=0;
  flushChanges();
}
function queueRecovery() {
  clearTimeout(recoveryTimer);
  recoveryTimer=setTimeout(()=>{
    if(!dirty())return;
    if(pointer?.wetStroke){queueRecovery();return;}
    try{localStorage.setItem(storageKey,JSON.stringify(map));}
    catch{notice('브라우저 자동복구 공간이 부족합니다. JSON 파일로 저장하세요.',true);}
  },700);
}
function hydrologyChanged(before) {
  if(!autoHydrology())return false;
  for(const key of ['grid','water','hydrology','structures']){
    if(JSON.stringify(before[key])!==JSON.stringify(map[key]))return true;
  }
  const terrain=map.terrain,old=before.terrain;
  return terrain.heights.some((z,i)=>z!==old.heights[i])||
    terrain.voidMask.some((value,i)=>value!==old.voidMask[i])||
    JSON.stringify(terrain.cliffEdges)!==JSON.stringify(old.cliffEdges)||
    JSON.stringify(terrain.splitVertices)!==JSON.stringify(old.splitVertices);
}
function commit(before,label,resolve=false,hydrologyResolved=false) {
  if(!hydrologyResolved&&(resolve||hydrologyChanged(before))){
    const count=map.water.length;
    map=applyCteHydrology(map,{cache:compileCache});
    if(map.water.length>count)notice(`하류 수역 ${map.water.length-count}개가 생겼습니다. 수역 팔레트에서 수위를 조절할 수 있습니다.`);
  }
  // Terrain edits must not silently detach an existing surface decoration.
  const retainedMounts=map.entities.filter(row=>row.terrainMount);
  if(retainedMounts.length){
    const checked=buildCtePacket(map,catalog,{draft:true,cache:compileCache});
    const supported=new Set(checked.placements.filter(row=>!row.invalid&&row.terrainPose).map(row=>row.id));
    if(retainedMounts.some(row=>!supported.has(row.id)))throw Error('지형 부착물이 지지면을 잃습니다. 먼저 부착물을 이동하거나 삭제하세요.');
  }
  if(history.commit(before,map,label)){
    state.floodPreview=null;
    queueMap();queueRecovery();status();
  }
}
function edit(label,mutate,{resolveHydrology=false,hydrologyResolved=false}={}) {
  finishQueued();
  const before=structuredClone(map);
  try{
    const replacement=mutate();
    if(replacement?.schemaVersion)map=replacement;
    if(replacement?.schemaVersion&&(map.terrainBodies?.length||before.terrainBodies?.length)){
      const locked=changedLockedDraftLayer(before,map);
      if(locked)throw Error(locked+' 레이어가 잠겨 있습니다.');
    }
    commit(before,label,resolveHydrology,hydrologyResolved);
    return true;
  }catch(error){
    map=before;
    queueMap();notice(error.message,true);
    return false;
  }
}
function commitRows(changes,label) {
  const started=performance.now(),changed=history.commitRows(changes.values(),label);
  recordTiming(rowHistoryMs,started);
  if(changed){
    queueRecovery();queueMinimap();status();
  }
}
function editRows(label,mutate) {
  finishQueued();
  const changes=new Map();
  try{
    mutate(changes);
    commitRows(changes,label);
    return true;
  }catch(error){
    applyMapRowChanges(map,indexedRows,[...changes.values()],'before');
    queueRowChanges(changes.values());
    notice(error.message,true);
    return false;
  }
}
function setMap(source,{handle=null,unsaved=false,fit=true}={}) {
  if(state.mode==='sculpt'){if(pointer)finishPointer(undefined,true);clearSculpt();view.sculptCamera(false);state.mode='paint';}
  if(state.interiorView){state.interiorView=false;view.sculptCamera(false);}
  finishQueued();
  resetWorkflow();
  dialogPreview=null;boundsPreview=null;
  closeInspector();
  mountPick=null;
  state.sectionEnabled=false;view.section(null);
  map=source;openHandle=handle;history.reset();savedRevision=unsaved?undefined:history.revision;
  if(map.mapType==='scenery'&&state.layer==='units')state.layer='doodads';
  state.rect=null;state.selected.clear();state.hover=null;state.connector=null;
  state.waterId='';state.floodPreview=null;
  updateSource(fit);renderLayers();renderPalette();
  if(unsaved)queueRecovery();
}

function updateMinimapBase() {
  const source=draftMinimap?.map??map,activePacket=draftMinimap?.packet??packet;
  if(!source)return;
  const {width,height,cellMeters,origin}=source.grid;
  const k=Math.min((mini.width-12)/width,(mini.height-12)/height);
  const left=(mini.width-width*k)/2,top=(mini.height-height*k)/2;
  miniTransform={left,top,k,origin,cellMeters,width,height};
  const c=minimapBase.getContext('2d');
  c.fillStyle='#10191a';c.fillRect(0,0,mini.width,mini.height);
  const {materials,heights,voidMask,cliffEdges}=source.terrain;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,j=y*(width+1)+x;
    if(voidMask[i])continue;
    c.globalAlpha=1;
    c.fillStyle=terrainColors[visualMaterialAt(source.terrain,i)];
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
  if(source.hydrology?.mode==='auto'){
    const points=activePacket?.surfaces.water??[];
    for(let i=0;i<points.length;i+=9){
      c.moveTo(mx(points[i]),my(points[i+2]));
      c.lineTo(mx(points[i+3]),my(points[i+5]));
      c.lineTo(mx(points[i+6]),my(points[i+8]));
      c.closePath();
    }
  }else{
    for(const water of activePacket?.editorWaters?.values()??[])for(const poly of water.wetFaces.values()){
      c.moveTo(mx(poly[0][0]),my(poly[0][1]));
      for(const [x,y] of poly.slice(1))c.lineTo(mx(x),my(y));
      c.closePath();
    }
  }
  c.fill();
  c.strokeStyle='#262c24';c.lineWidth=2;c.beginPath();
  for(const {axis,x,y} of cliffEdges){
    c.moveTo(left+x*k,top+y*k);
    c.lineTo(left+(x+Number(axis==='x'))*k,top+(y+Number(axis==='y'))*k);
  }
  c.stroke();
  queueMinimap();
}
function queueMinimap(){
  if(!miniFrame)miniFrame=requestAnimationFrame(()=>{
    miniFrame=0;
    const started=performance.now();
    drawMinimap();recordTiming(minimapMs,started);
  });
}
function drawMinimap() {
  if(!miniTransform)return;
  const source=draftMinimap?.map??map;
  const c=mini.getContext('2d'),{left,top,k,origin,cellMeters,width,height}=miniTransform;
  c.drawImage(minimapBase,0,0);
  const mx=x=>left+(x-origin[0])*k/cellMeters,my=y=>top+(y-origin[1])*k/cellMeters;
  c.lineWidth=3;c.strokeStyle='#cbb18b';
  for(const row of state.visible.doodads?source.structures.filter(r=>r?.start&&r.end):[]){
    c.beginPath();c.moveTo(mx(row.start[0]),my(row.start[1]));c.lineTo(mx(row.end[0]),my(row.end[1]));c.stroke();
  }
  for(const row of source.entities){
    if(!Number.isFinite(row?.x)||!Number.isFinite(row?.y))continue;
    if(!state.visible[row.kind==='unit'||row.editorBuilding?'units':'doodads'])continue;
    c.fillStyle=row.team==='player'?'#a7e6ab':row.team==='enemy'?'#f69586':row.kind==='unit'?'#c6bb8c':'#183331';
    c.beginPath();c.arc(mx(row.x),my(row.y),row.kind==='unit'?4:3,0,2*Math.PI);c.fill();
  }
  if(state.visible.locations){
    c.strokeStyle='#e5cd82';c.lineWidth=1.6;
    for(const row of source.locations)if(row?.rect)c.strokeRect(mx(row.rect.x),my(row.rect.y),row.rect.width*k/cellMeters,row.rect.height*k/cellMeters);
  }
  const domain=domainOverlay();
  if(domain){
    const rect=b=>[left+(b[0]-origin[0])*k/cellMeters,top+(b[1]-origin[1])*k/cellMeters,
      (b[2]-b[0])*k/cellMeters,(b[3]-b[1])*k/cellMeters];
    c.save();c.beginPath();c.rect(left,top,width*k,height*k);c.clip();
    const [x,y,w,h]=rect(domain.play);
    c.beginPath();c.rect(left,top,width*k,height*k);c.rect(x,y,w,h);c.fillStyle='#10172568';c.fill('evenodd');
    c.strokeStyle='#f0d48d';c.lineWidth=2;c.strokeRect(x,y,w,h);
    if(domain.camera){c.setLineDash([5,4]);c.strokeStyle='#9cd1ed';c.strokeRect(...rect(domain.camera));}
    c.restore();
  }
  const water=state.floodPreview;
  if(!draftMinimap&&waterTool()&&water?.polygons){
    c.fillStyle='#b1e7dd9e';c.beginPath();
    for(const poly of [...water.polygons,...(water.hydrology?.polygons??[])]){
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
  const layered=hit.landable&&(hit.kind==='terrainBody'||packet?.cte.volumeSurfaceId!==undefined&&packet.cte.volumeSurfaceId===hit.surfaceId);
  const support=layered?movement.supportNear(hit,p.x,p.y):null;
  const base={id,x:p.x,y:p.y,surfaceId:ground,rotation:state.rotation*Math.PI/180,
    ...(layered?(support?{ceiling:support.z+.01}:{placementIssue:'선택한 지지층에서 배치할 수 없습니다.'}):null)};
  if(state.layer==='doodads'||state.building){
    const plant=currentPlant(),asset=state.layer==='units'?state.buildingAsset:state.asset;
    const surfaceMount=catalog[asset]?.surfaceMount;
    if(surfaceMount){
      const row={...base,kind:'doodad',asset,scale:state.scale,x:hit.x,y:hit.y,z:hit.z};
      try{return terrainMountAt(row,hit,catalog);}
      catch(error){return {...row,placementIssue:error.message};}
    }
    const profile=vegetationProfile(asset),onCliff=hit.kind==='cliff'&&profile;
    const mayAttach=onCliff&&profile.cliff&&plant?.slopeAdapt;
    const attachment=mayAttach?cliffAttachmentAt(packet,hit):null;
    const placementIssue=mayAttach?'절벽 부착점의 바깥 면을 찾지 못했습니다.':cliffPlantHelp;
    return {...base,kind:'doodad',asset,scale:state.scale,...plant,
      ...(onCliff?{x:hit.x,y:hit.y,z:hit.z,...(attachment?{attachment}:{placementIssue})}:null),
      ...(state.layer==='units'?{editorBuilding:true}:null)};
  }
  const def=actors.get(state.actor);
  if(!def)throw Error('유닛을 선택하세요.');
  return {...base,kind:'unit',asset:def.id,team:state.team,radius:def.radius,
    ...(def.airborne?{airborne:true,z:state.airZ}:null)};
}
function nextRowId(prefix) {
  let index=nextIds.get(prefix)??1,id;
  do{id=prefix+'-'+index++;}while(indexedRows.has(id)||id===map.terrain.surfaceId);
  nextIds.set(prefix,index);
  return id;
}
function checkedTerrainMount(row){
  finishQueued();
  const preview=placements?.preview(row);
  if(!preview||preview.issue)throw Error(preview?.issue??'부착 지형을 확인할 수 없습니다.');
  return row;
}
function placeEntity(hit,current) {
  const row=rowFor(hit,'');
  if(row.placementIssue){notice(row.placementIssue,true);return;}
  const cell=row.attachment?`${hit.id}|${Math.floor(row.attachment.along*2)}|${Math.floor(row.z/.65)}`:
    `${row.x}|${row.y}|${row.surfaceId}|${row.ceiling??''}`;
  if(current.visited.has(cell))return;
  current.visited.add(cell);
  row.id=nextRowId(row.kind==='unit'?'unit':'prop');
  if(row.terrainMount){try{checkedTerrainMount(row);}catch(error){notice(error.message,true);return;}}
  putRow(row,current.rowChanges);
  if(row.variation)syncVegetationSeed(nextVegetationSeed(row.variation.seed));
  pendingStampId=row.id;
  current.changed=true;
  state.selected=new Set([row.id]);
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
  if(!selectable()||state.mode!=='paint'||!hit||!['doodads','units'].includes(state.layer))return null;
  const row=rowFor(hit,'preview');
  if(row.placementIssue){
    if(!pointer)notice(row.placementIssue,true);
    return {...draftCtePlacement(row,packet.editorCollision,catalog),...row,valid:false};
  }
  const preview=placements?.preview(row);
  if(!preview)return null;
  if(preview.issue&&!pointer)notice(preview.issue,true);
  return {...row,...preview.row,z:preview.row?.z??hit.z,valid:!preview.issue,radius:preview.row?.radius??row.radius??.38};
}
function updateOverlay() {
  if(!view||!map)return;
  if(state.mode==='sculpt'){view.setOverlay({brush:null,selection:{ids:[],rect:null},ghost:null,connector:null,domain:null,handles:null,guide:null,waterPreview:null,waterFlow:null,draft:null});return;}
  if(draftMinimap){
    view.setOverlay({brush:null,selection:{ids:[],rect:null},ghost:null,connector:null,
      domain:domainOverlay(),handles:null,guide:null,waterPreview:null,waterFlow:null,draft:draftOverlay});
    drawObjectOverlay();
    return;
  }
  const hit=state.hover;
  let brush=null,rect=state.rect?worldRect(state.rect):null,connector=null;
  if(hit&&!state.workflow&&state.layer==='terrain'&&state.mode==='paint'&&selectable()&&!['fill','flood','flow'].includes(state.tool)){
    brush={cells:brushCells(map,hit.cellX,hit.cellY,state.ctrl?9:state.size,state.shape)};
  }
  if(pointer?.wetStroke?.size)brush={cells:[...pointer.wetStroke.values()],pending:true};
  if(pointer?.action==='newLocation')rect=pointer.rubber;
  const structureStart=pointer?.action==='structureDrag'?pointer.start:state.connector;
  const structurePreview=$('structure-preview');
  if(structurePreview)structurePreview.textContent='';
  if(structureStart&&hit&&state.layer==='structures'){
    const end=pointer?.end??structurePoint(hit,structureStart);
    const floor=movement?.surfaceAt(end.x,end.y,Infinity,map.terrain.surfaceId);
    const kind=state.structure;
    const issue=kind==='waterfall'?'':connectorPlacementIssue(map,connectorRow(structureStart,end),cteBounds(map).terrainBounds);
    connector={start:structureStart,end:{...end,z:floor?.z??end.z},width:state.width,valid:!!floor&&!issue};
    if(structurePreview){
      const dx=end.x-structureStart.x,dy=end.y-structureStart.y;
      const angle=(Math.atan2(dy,dx)*180/Math.PI+360)%360;
      const measurement=`${fixed(angle,1)}° · 길이 ${fixed(Math.hypot(dx,dy),2)}m · 폭 ${state.width}m`;
      structurePreview.textContent=measurement+' · '+(issue||(!floor?'끝점에 지면이 필요합니다.':'끝점을 클릭해 접합을 확인합니다.'));
    }
  }
  const ghost=state.workflow?null:placementOverlay();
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
  const domain=domainOverlay(),work=state.workflow;
  view.setOverlay({brush,selection:{ids:state.selected,rect},ghost,connector,domain,
    handles:domain?.handles??null,guide:work?.type==='guide'?{points:work.points,selected:work.selected,issues:work.result?.issues}:null,
    waterPreview:preview?.polygons?preview:null,waterFlow,draft:draftOverlay});
  drawObjectOverlay();
}

function boundsHandles(bounds) {
  const [l,t,r,b]=bounds,x=(l+r)/2,y=(t+b)/2;
  return [[l,t,0,1],[x,t,null,1],[r,t,2,1],[r,y,2,null],
    [r,b,2,3],[x,b,null,3],[l,b,0,3],[l,y,0,null]];
}
function domainOverlay() {
  const work=state.workflow?.type==='bounds'?state.workflow:null;
  if(!state.boundsVisible&&!work&&!boundsPreview)return null;
  const candidate=boundsPreview??work?.candidate??map;
  const {playBounds,cameraBounds,cameraExplicit}=cteBounds(candidate);
  const camera=cameraExplicit?cameraBounds:null,drag=pointer?.action==='bounds';
  const key=JSON.stringify([playBounds,camera,work?.kind,drag]);
  if(domainCache?.key===key)return domainCache.value;
  const handles=work?boundsHandles(work.kind==='camera'?camera??playBounds:playBounds).map(row=>row.slice(0,2)):null;
  const value={play:playBounds,camera,handles,shade:!drag};
  domainCache={key,value};
  return value;
}
function brushAt(hit,current,e) {
  const cell=[hit.cellX,hit.cellY],before=current.lastCell??cell;
  const centers=(current.lastCell?lineCells(before,cell):[cell]);
  current.lastCell=cell;
  state.ctrl=!!e.ctrlKey;
  const plateau=state.tool==='plateau';
  const heightLimit=state.tool==='raise'&&state.limitRaise?state.raiseMax:
    state.tool==='lower'&&state.limitLower?state.lowerMin:undefined;
  const config={tool:state.tool,material:state.material,level:state.tool==='water'?state.waterLevel:state.level,
    amount:state.amount,smoothStrength:state.smoothStrength,falloff:plateau?'hard':state.falloff,flow:[state.flowX,state.flowY],
    heightLimit,plateauTransition:plateau&&state.smoothPlateau?state.plateauTransition:0,...current.naturalVariation};
  if(state.tool==='cliff'){
    const point=[hit.x,hit.y];
    if(current.strokePoint)config.stroke={a:current.strokePoint,b:point,size:state.ctrl?9:state.size,square:state.shape==='square'};
    current.strokePoint=point;
  }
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
  const blended=state.falloff==='soft'&&['raise','lower','smooth'].includes(state.tool);
  for(const [x,y] of centers){
    const size=state.ctrl?9:state.size,key=[x,y,size].join(',');
    if(current.visited.has(key))continue;
    current.visited.add(key);
    const stamp=brushCells(map,x,y,size,state.shape);
    if(current.wetStroke)for(const point of stamp)if(current.wetStroke.size<2048)current.wetStroke.set(point.join(','),point);
    if(blended)changed=current.terrain.apply(stamp,{...config,center:[x,y],brushSize:size})||changed;
    else for(const cell of stamp)cells.set(cell.join(','),cell);
  }
  if(cells.size)changed=current.terrain.apply([...cells.values()],config)||changed;
  if(changed){
    current.changed=true;
    // Leave the last precise terrain and water visible during the gesture.
    // The marked stroke follows the mouse, and pointer-up commits its new mesh.
    if(!current.wetStroke)queueMap();
  }
}

function hitAt(e) {
  const sculpt=autoHydrology()&&state.layer==='terrain'&&state.mode==='paint'&&elevationTools.has(state.tool);
  const surface=!e.altKey&&(waterTool()&&state.tool==='flood'||sculpt)?'ground':'any';
  return view.pick(e.clientX,e.clientY,{surface});
}

function waterAt(hit) {
  if(hit?.kind==='water')return map.water.find(row=>row?.id===hit.id);
  const above=hit&&packet?.editorCollision.support(hit.x,hit.y,Infinity,face=>face.kind==='water');
  return above?.z>hit?.z+1e-7&&map.water.find(row=>row?.id===above.id);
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
    if(!result.halves.length)throw Error(result.hydrology?.diagnostics?.[0]?.message??'시작점에 채울 수 있는 물 영역이 없습니다.');
    const actual=packet?.editorWaters?.get(id)?.wetFaces;
    const covered=new Set(result.halves.map(([x,y,half])=>(y*map.grid.width+x)*2+half));
    const removePolygons=[...actual??[]].filter(([index])=>!covered.has(index)).map(([,poly])=>poly);
    const conflicts=result.contacts.some(c=>c.kind==='overlap'||(!autoHydrology()&&c.kind==='adjacent'&&c.differentLevel));
    let hydrology=result.hydrology,extra=[];
    if(!conflicts){
      const draft=structuredClone(map);floodSource(draft,result);
      const previewPacket=buildCtePacket(draft,catalog,{draft:true});
      if(previewPacket.hydrology)hydrology=hydrologyReport(previewPacket);
      extra=previewPacket.diagnostics.filter(issue=>!issues.some(a=>a.id===issue.id&&a.message===issue.message));
    }
    state.floodPreview={...result,hydrology,removePolygons,guideLevel:row?.level,issues:extra,
      oldCount:actual?.size??0,removed:removePolygons.length,added:[...covered].filter(i=>!actual?.has(i)).length};
    notice(autoHydrology()?'물 미리보기 · 적용하면 지형을 따라 수계가 갱신됩니다.':'물 미리보기 · 적용하면 수면만 생깁니다.');
  }catch(error){
    state.floodPreview={error:error.message};notice(error.message,true);
  }
  renderWaterControls();updateOverlay();queueMinimap();
}
function applyFlood(merge=false) {
  const preview=state.floodPreview;
  if(!waterTool()||!selectable()||!preview?.polygons)return;
  const overlaps=preview.contacts.filter(c=>c.kind==='overlap');
  if((overlaps.length&&(!merge||autoHydrology()||overlaps.some(c=>c.differentLevel)))||
    (!autoHydrology()&&preview.contacts.some(c=>c.kind==='adjacent'&&c.differentLevel)))return;
  const joined=[...new Set(overlaps.map(c=>c.id))];
  if(joined.length&&!window.confirm(`${joined.join(', ')}의 수면을 병합하고 폭포 참조를 다시 연결하시겠습니까?`))return;
  const original=new Set(map.water.map(row=>row?.id));
  let id;
  if(edit(joined.length?'수역 병합':'물 채우기',()=>{
    id=floodSource(map,preview,joined);
  })){
    chooseWater(map.water.find(row=>row?.id===id));
    const downstream=map.water.filter(row=>row?.id!==id&&!original.has(row?.id)).length;
    notice(downstream?`수면을 적용했고 하류 수역 ${downstream}개가 생겼습니다.`:'수면을 적용했습니다.');
  }
}
function drainWater() {
  const active=selectedWater();
  if(!active||!waterTool()||!selectable())return;
  const falls=map.structures.filter(row=>row.from===active.id||row.to===active.id);
  if(falls.length&&!window.confirm(`배수하면 ${falls.map(row=>row.id).join(', ')} 연결을 수정해야 합니다. 배수하시겠습니까?`))return;
  if(!edit('수역 배수',()=>{
    map.water=map.water.filter(row=>row?.id!==active.id);
    if(autoHydrology()&&active.autoBasin){
      const {id,seed}=active;
      const drained=Array.isArray(map.hydrology.drainedBasins)?map.hydrology.drainedBasins:[];
      const rows=drained.filter(row=>row!==id&&row?.id!==id);
      const marker=seed?{id,seed:{x:seed.x,y:seed.y}}:id;
      map.hydrology={...map.hydrology,drainedBasins:[...rows,marker]};
    }
  }))return;
  chooseWater();notice('수면을 제거했습니다.');
}
function toggleWaterAuto() {
  const row=selectedWater();
  if(!row||!autoHydrology()||!waterTool()||!selectable())return;
  edit('수역 자동 흐름',()=>{map.water=map.water.map(water=>water===row?{...row,autoFlow:row.autoFlow===false}:water);});
}
function floodClick(hit) {
  const ids=hit.triangleId?.split('/'),half=Number(ids?.at(-1));
  const seed={x:hit.x,y:hit.y,...(ids?.at(-3)==='cell'&&(half===0||half===1)?{triangle:[hit.cellX,hit.cellY,half]}:null)};
  floodPreview(seed);
}
function objectAt(e) {
  return view.pickObject(e.clientX,e.clientY,state.layer);
}
function startMount(row){
  const asset=row?.asset??state.asset;
  const type=catalog[asset]?.act1Model?.mount;
  if(!type)return;
  state.mode='select';
  mountPick={row,asset,type};
  world.focus({preventScroll:true});
  notice('나무, 장승 또는 건물의 실제 표면에서 부착점을 클릭하세요. Esc로 취소합니다.');
}
function placeOnSurface(e){
  const hit=view.pickMount(e.clientX,e.clientY),parent=hit&&placements.points.get(hit.id);
  if(!parent||parent.invalid||parent.mount||parent.mountTo||
    parent.id===mountPick.row?.id||catalog[parent.asset]?.act1Model?.mount){
    notice('부착할 나무, 장승 또는 건물의 표면을 다시 선택하세요.',true);
    return;
  }
  const {row,asset,type}=mountPick;
  const {mountTo,zOffset,...existing}=row??{};
  const id=row?.id??nextRowId('prop');
  const child={id,kind:'doodad',asset,x:hit.x,y:hit.y,surfaceId:parent.surfaceId??map.terrain.surfaceId,
    scale:state.scale,rotation:state.rotation*Math.PI/180,...existing,
    mount:{parent:parent.id,point:mountLocal(parent,hit),pivot:type==='trunk'?[-.034,.155,0]:[0,0,0]}};
  mountPick=null;
  editRows('소품 부착',changes=>putRow(child,changes));
  choose(id);properties();
}
function frameSelection(a,b) {
  const x=Math.min(a.cellX,b.cellX),y=Math.min(a.cellY,b.cellY);
  return {x,y,width:Math.abs(a.cellX-b.cellX)+1,height:Math.abs(a.cellY-b.cellY)+1};
}
function rowAt(id) {
  const entry=indexedRows?.get(id);
  return entry?.collection==='water'?undefined:entry?.row;
}
function removeSelection(changes) {
  const ids=state.selected;
  for(const row of map.entities){
    if(ids.has(row.mount?.parent??row.mountTo))ids.add(row.id);
  }
  if(changes){
    const entries=[...ids].map(id=>indexedRows.get(id)).filter(Boolean).sort((a,b)=>b.index-a.index);
    for(const entry of entries)trackRow(entry.collection,entry.row.id,null,changes);
  }else{
    map.entities=map.entities.filter(row=>!ids.has(row.id));
    map.structures=map.structures.filter(row=>!ids.has(row.id));
    map.locations=map.locations.filter(row=>!ids.has(row.id));
  }
  ids.clear();
}
function trackRow(collection,id,row,changes) {
  const change=changes.get(id)??{id,collection,before:indexedRows.get(id)};
  writeMapRow(map,indexedRows,collection,id,row);
  change.after=indexedRows.get(id);
  changes.set(id,change);
  queueRowChanges([change]);
}
function putRow(row,changes) {
  const collection=row.rect?'locations':row.start?'structures':'entities';
  if(changes){trackRow(collection,row.id,row,changes);return;}
  const rows=map[collection];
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
  refreshInspector();
  updateOverlay();
}
function selectedGizmo() {
  if(state.mode!=='select'||state.workflow||!selectable())return null;
  const body=selectedTerrainBody();
  if(body&&terrainBodyEditable(map,body)){
    const [x,y,z]=terrainBodyCenter(body),t=body.transform??{scale:1,yawDeg:0};
    const original={id:body.id,kind:'terrainBody',x,y,scale:t.scale,rotation:-t.yawDeg*Math.PI/180};
    const row=pointer?.action==='terrainBodyGizmo'&&pointer.preview?pointer.preview:pointer?.action==='terrainBodyDrag'&&pointer.offset?{...original,x:x+pointer.offset[0],y:y+pointer.offset[1]}:original;
    const [a,b]=body.base.half.map(v=>v*row.scale),c=Math.cos(-row.rotation),s=Math.sin(-row.rotation);
    const foundations=[[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>({x:row.x+c*u-s*v,y:row.y+s*u+c*v}))];
    return {...objectGizmo(row,{x:row.x,y:row.y,z,rotation:row.rotation,radius:Math.max(a,b),foundations},view.screen),terrainBody:true};
  }
  const [row,...others]=selectionItems();
  if(!row||others.length||row.start||row.rect||row.terrainMount)return null;
  const placed=placements?.points.get(row.id);
  return placed&&Number.isFinite(placed.z)?objectGizmo(row,placed,view.screen):null;
}
function gizmoHit(e) {
  const gizmo=selectedGizmo();
  let match,distance=9;
  for(const handle of gizmo?.grips??[]){
    const at=view.screen(handle.x,handle.y,handle.z);
    const gap=Math.hypot(at.x-e.clientX,at.y-e.clientY);
    if(at.depth<1&&gap<=distance){match=handle;distance=gap;}
  }
  return match?{gizmo,handle:match}:null;
}
function marqueeBox(p) {
  const x=Math.min(p.x,p.lastX),y=Math.min(p.y,p.lastY);
  return {x,y,right:Math.max(p.x,p.lastX),bottom:Math.max(p.y,p.lastY)};
}
function drawObjectOverlay() {
  if(!objectOverlay||!view)return;
  if(draftMinimap){objectOverlay.replaceChildren();return;}
  const rect=world.getBoundingClientRect();
  const current=pointer?.action==='selectItems'&&pointer.travel>4?marqueeBox(pointer):null;
  const gizmo=current?null:selectedGizmo();
  let markup=current?`<rect class="selection-marquee" x="${current.x-rect.left}" y="${current.y-rect.top}" width="${current.right-current.x}" height="${current.bottom-current.y}"/>`:'';
  if(gizmo){
    const points=gizmo.grips.map(p=>{
      const at=view.screen(p.x,p.y,p.z);
      return {...p,sx:fixed(at.x-rect.left),sy:fixed(at.y-rect.top),depth:at.depth};
    });
    if(points.every(p=>p.depth<1)){
      const north=points[1],rotate=points.at(-1);
      markup+=`<g class="object-gizmo" aria-hidden="true" stroke="#f4e5a6" stroke-width="1.5">
        <polygon points="${[0,2,4,6].map(i=>points[i].sx+','+points[i].sy).join(' ')}" fill="none"/>
        <line x1="${north.sx}" y1="${north.sy}" x2="${rotate.sx}" y2="${rotate.sy}"/>
        ${points.slice(0,8).map(p=>`<rect data-grip="${p.id}" x="${p.sx-3.5}" y="${p.sy-3.5}" width="7" height="7" fill="#233a39"/>`).join('')}
        <circle data-grip="rotate" cx="${rotate.sx}" cy="${rotate.sy}" r="4.5" fill="#233a39"/></g>`;
    }
  }
  if(objectOverlay.innerHTML!==markup)objectOverlay.innerHTML=markup;
}
function inMarquee(row,box) {
  const {x,y}=anchorOf(row);
  const z=placements?.points.get(row.id)?.z;
  const a=view.screen(x,y,z),b=Number.isFinite(z)?view.screen(x,y,z+(row.kind==='unit'?1.4:.65)):a;
  return a.depth<1&&Math.max(a.x,b.x)>=box.x&&Math.min(a.x,b.x)<=box.right
    &&Math.max(a.y,b.y)>=box.y&&Math.min(a.y,b.y)<=box.bottom;
}
function applyDrag(current,hit) {
  if(current.rows.some(row=>row.terrainMount)){
    if(current.rows.length!==1){notice('지형 부착물은 한 개씩 실제 표면으로 이동하세요.',true);return;}
    try{
      const moved=checkedTerrainMount(terrainMountAt(current.rows[0],hit,catalog));
      putRow(moved,current.rowChanges);current.changed=true;
    }catch(error){notice(error.message,true);}
    return;
  }
  const from=snapped(current.hit,state.layer==='locations'),to=snapped(hit,state.layer==='locations');
  const dx=to.x-from.x,dy=to.y-from.y;
  for(const row of current.rows){
    const moved=translateItem(row,dx,dy);
    if(row.mount){
      const parent=placements.points.get(row.mount.parent);
      if(!parent||current.rows.some(item=>item.id===parent.id))continue;
      const delta=mountLocal({...parent,x:0,y:0,z:0},{x:dx,y:dy,z:0});
      moved.mount={...row.mount,offset:delta.map((n,i)=>n+(row.mount.offset?.[i]??0))};
    }
    if(current.resizeId===row.id){
      const rect=row.rect;
      const opposite={x:current.handle.east?rect.x:rect.x+rect.width,y:current.handle.south?rect.y:rect.y+rect.height};
      const corner={x:(current.handle.east?rect.x+rect.width:rect.x)+dx,y:(current.handle.south?rect.y+rect.height:rect.y)+dy};
      moved.rect=locationAt(opposite,corner);
    }
    const profile=vegetationProfile(row.asset),onCliff=hit.kind==='cliff'&&current.rows.length===1&&profile;
    const attachment=onCliff&&profile.cliff&&(row.attachment||row.slopeAdapt)?cliffAttachmentAt(packet,hit):null;
    if(attachment){
      Object.assign(moved,{x:hit.x,y:hit.y,z:hit.z,attachment});
    }else if(row.attachment){
      moved.attachment=remapCliffAttachment(row,map,map,([x,y])=>[x+dx,y+dy]).attachment;
    }else if(onCliff){
      notice(cliffPlantHelp,true);continue;
    }else if(!moved.rect&&!moved.start&&current.rows.length===1&&moveSupport(hit))moved.surfaceId=hit.surfaceId;
    putRow(moved,current.rowChanges);
  }
  current.changed=true;
  if(!current.rowChanges)queueMap();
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
function connectorClick(point) {
  if(!state.connector){
    state.connector=point;
    structureFeedback(state.structure==='bridge'?'시작점이 정해졌습니다. 반대편을 클릭하세요.':'위쪽이 정해졌습니다. 아래쪽을 클릭하세요.');
    updateOverlay();return;
  }
  placeStructure(state.connector,point);
}
function structureTerrainChanged(source,next) {
  return JSON.stringify([next.terrain,next.water])!==JSON.stringify([source.terrain,source.water]);
}
function connectorRow(start,end,id) {
  const kind=state.structure;
  return {id,kind,start:[start.x,start.y],end:[end.x,end.y],width:state.width,
    ...(kind!=='bridge'?{drop:state.structureDrop}:state.bridgeStyle?{style:state.bridgeStyle,...(state.bridgeStyle==='timber'?{strength:state.strength}:{})}:null)};
}
function placeStructure(start,end) {
  const kind=state.structure,id=uniqueId(map,kind),row=connectorRow(start,end,id);
  try {
    finishQueued();
    const next=fitStructure(map,row,catalog,packet);
    const shaped=structureTerrainChanged(map,next);
    if(shaped&&state.locked.terrain)throw Error('자동 조형하려면 지형 계층의 잠금을 해제하세요.');
    edit(structureNames[kind]+' 설치',()=>next);
    state.selected=new Set([id]);state.connector=null;
    structureFeedback(structureNames[kind]+(shaped?' 설치됨 · 주변 지형을 함께 조정했습니다.':' 설치됨'));
    renderPalette();refreshInspector();
  }catch(error){
    structureFeedback(error.message,true);
  }
  updateOverlay();
}

function waterfallTool() {
  return !autoHydrology()&&state.layer==='structures'&&state.structure==='waterfall'&&state.mode==='paint'&&selectable();
}
function structurePoint(hit,start=state.connector) {
  if(!hit)return null;
  if(waterfallTool())return {x:fixed(hit.x,4),y:fixed(hit.y,4),z:hit.z};
  const p=start&&state.structureAngle!=='free'?
    connectorEnd([start.x,start.y],[hit.x,hit.y],state.structureAngle):null;
  const out=p?{...hit,x:p[0],y:p[1]}:snapped(hit,true);
  const floor=movement?.surfaceAt(out.x,out.y,Infinity,map.terrain.surfaceId);
  return {...out,z:floor?.z??out.z};
}

function resetWorkflow(restore=true) {
  const work=state.workflow;
  if(!work)return;
  state.workflow=null;
  if(restore&&work.preview&&packet)restoreViewport();
  renderWorkflow();updateOverlay();queueMinimap();
}
function inactivePreview(work) {
  if(work.preview){restoreViewport();work.preview=false;}
  work.result=null;
}
function renderWorkflow() {
  const panel=$('workflow-panel');
  if(!panel)return;
  const work=state.workflow;
  status();
  panel.hidden=!work;
  if(!work){panel.replaceChildren();return;}
  if(work.type==='bounds'){
    const {playBounds:b,terrainBounds:t}=cteBounds(work.candidate);
    const share=(b[2]-b[0])*(b[3]-b[1])/((t[2]-t[0])*(t[3]-t[1]));
    panel.innerHTML=`<h3>맵 영역</h3><div class="palette-row"><button data-action="drawPlay" aria-pressed="${work.kind==='play'}">플레이</button>
      <button data-action="drawCamera" aria-pressed="${work.kind==='camera'}">카메라</button></div>
      <p class="tool-help">모서리 또는 변을 끌거나 새 사각형을 그립니다.</p>
      <output id="bounds-gesture-size">${fixed(b[2]-b[0])} × ${fixed(b[3]-b[1])} m · ${fixed(share*100,1)}%</output>
      <p class="tool-help" id="bounds-gesture-impact">${encode(work.impact??'')}</p>
      <div class="palette-row"><button data-action="cancelWorkflow">취소</button><button class="primary" data-action="applyBounds">영역 적용</button></div>`;
    return;
  }
  if(work.type==='stamp'){
    panel.innerHTML='<h3>스탬프 위치</h3><p class="tool-help">왼쪽 위 셀을 클릭합니다.</p><button data-action="cancelWorkflow">취소</button>';
    return;
  }
  const {mode,options,result,points}=work,grade=mode==='grade';
  const field=(key,label,value,extra='')=>`<label>${label}<input type="number" data-workflow-setting="${key}" value="${value}" ${extra}></label>`;
  const fence=mode==='fence',bridge=mode==='bridge';
  const choices=fence?FENCES:{'':{label:'기본 목교'},...BRIDGES,...CAVE_BRIDGE_STYLES};
  const kind=`<label>종류<select data-workflow-setting="style">${Object.entries(choices).map(([id,v])=>option(id,v.label,options.style)).join('')}</select></label>`;
  panel.innerHTML=`<h3>${fence?'울타리·담장':bridge?'교량':grade?'산길 경사 조정':'스케치 지형'}</h3><p class="tool-help">클릭으로 점을 놓고, 기존 점을 끌어서 이동합니다.</p>
    <div class="workflow-settings">${fence?kind+`<label><input type="checkbox" data-workflow-setting="curve" ${options.curve?'checked':''}>부드러운 곡선</label>
      <label>비울 거리 m<input type="text" placeholder="1.5-3, 6-8" data-workflow-setting="gaps" value="${encode(options.gaps)}"></label>
      ${work.row?'<button data-action="removeFence">담 전체 삭제</button>':''}`:
      bridge?kind+field('width','폭 m',options.width,'min=".8" step=".1"')+field('strength','목교 짜임',options.strength,'min="0" max="1" step=".05"'):`${grade?'':`<label>형상<select data-workflow-setting="kind">${option('ridge','능선',options.kind)}${option('valley','골짜기',options.kind)}</select></label>`}
    ${field('width','폭 m',options.width,'min=".4" step="any"')}
    ${grade?field('maxSlope','목표 경사 °',options.maxSlope,'min="1" max="35" step="any"')+
      `<label><input data-workflow-setting="paint" type="checkbox" ${options.paint?'checked':''}>산길 재질</label>`:
      field('amount','높이차 m',options.amount,'min="0" step="any"')+
      `<label>단면<select data-workflow-setting="hardness">${option('soft','완만하게',options.hardness)}${option('hard','날카롭게',options.hardness)}</select></label>`+
      field('seed','Seed',options.seed,'min="0" max="4294967295" step="1"')}`}
    </div><output>${points.length}점${result?.length?` · ${fixed(result.length)} m`:''}${result?.skippedSpans?` · 적용 ${result.completedSpans}구간 · 건너뜀 ${result.skippedSpans}구간`:''}</output>
    ${result?.issues?.length?`<ul class="workflow-issues">${result.issues.slice(0,5).map(issue=>`<li>${encode(issue.message)}</li>`).join('')}</ul>`:''}
    <div class="palette-row"><button data-action="deleteGuidePoint" ${work.selected==null?'disabled':''}>점 삭제</button>
      <button data-action="previewGuide" ${points.length<2?'disabled':''}>미리보기</button></div>
    <div class="palette-row"><button data-action="cancelWorkflow">취소</button>
      <button class="primary" data-action="applyGuide" ${result?.map&&work.preview?'':'disabled'}>적용</button></div>`;
}

function beginWorkflowPointer(e,hit) {
  const work=state.workflow;
  if(!work)return false;
  const p=work.type==='guide'?guidePoint(e,hit,work):
    hit??(work.type==='bounds'&&work.kind==='camera'?view.pointOnPlane(e.clientX,e.clientY,0):null);
  if(!p)return true;
  if(work.type==='stamp'){
    const {stamp,options}=work;
    resetWorkflow();stampDialog(stamp,{...options,x:p.cellX,y:p.cellY});return true;
  }
  if(work.type==='bounds'){
    const {playBounds,cameraBounds}=cteBounds(work.candidate),box=work.kind==='camera'?cameraBounds:playBounds;
    const handle=boundsHandles(box).find(([x,y])=>{
      const point=view.screen(x,y);return Math.hypot(e.clientX-point.x,e.clientY-point.y)<=13;
    });
    const position=snapped(p,true);
    pointer={id:e.pointerId,action:'bounds',origin:position,handle,box,priorBounds:work.candidate};
  }else{
    inactivePreview(work);
    const index=work.points.findIndex(([x,y])=>{
      const point=view.screen(x,y);return Math.hypot(e.clientX-point.x,e.clientY-point.y)<=10;
    });
    const prior=work.points.slice();
    if(index<0&&work.mode==='bridge'&&work.points.length===2)return true;
    if(index<0)work.points.push([fixed(p.x,4),fixed(p.y,4)]);
    work.selected=index<0?work.points.length-1:index;
    pointer={id:e.pointerId,action:'guide',moving:index>=0,priorPoints:prior};
  }
  world.setPointerCapture(e.pointerId);renderWorkflow();updateOverlay();return true;
}
function guidePoint(e,hit,work) {
  if(hit)return hit;
  const last=work.points.at(-1);
  const z=(last&&movement?.surfaceAt(...last)?.z)??map.authoring?.initialHeight??0;
  return view.pointOnPlane(e.clientX,e.clientY,z);
}
function moveWorkflowPointer(e,hit) {
  const work=state.workflow,current=pointer;
  if(!work)return;
  if(current.action==='guide'){
    const at=guidePoint(e,hit,work);
    if(!at)return;
    const point=[fixed(at.x,4),fixed(at.y,4)];
    if(current.moving||work.mode==='bridge')work.points[work.selected]=point;
    else{
      const last=work.points.at(-1);
      if(Math.hypot(point[0]-last[0],point[1]-last[1])>=map.grid.cellMeters*.38){
        work.points.push(point);work.selected=work.points.length-1;
      }
    }
  }else{
    const worldHit=hit??(work.kind==='camera'?view.pointOnPlane(e.clientX,e.clientY,0):null);
    if(!worldHit)return;
    const p=snapped(worldHit,true),o=current.origin;
    let box;
    if(current.handle){
      box=[...current.box];
      const [, ,x,y]=current.handle,m=map.grid.cellMeters;
      if(x!=null)box[x]=x===0?Math.min(p.x,box[2]-m):Math.max(p.x,box[0]+m);
      if(y!=null)box[y]=y===1?Math.min(p.y,box[3]-m):Math.max(p.y,box[1]+m);
    }else box=[Math.min(o.x,p.x),Math.min(o.y,p.y),Math.max(o.x,p.x),Math.max(o.y,p.y)];
    try{work.candidate=setMapBounds(work.candidate,work.kind==='camera'?{cameraBounds:box}:{playBounds:box});}
    catch{return;}
  }
  updateOverlay();queueMinimap();
}

function beginPointer(e) {
  if(pointer||!map||dialog.open)return;
  if(state.mode==='sculpt'){beginSculpt(e);return;}
  if(mountPick&&e.button===0){
    e.preventDefault();
    finishQueued();
    placeOnSurface(e);
    return;
  }
  if(e.button===1||e.button===2||e.button===0&&state.mode==='camera'){
    e.preventDefault();
    world.focus({preventScroll:true});
    const action=e.button===0?'cameraDrag':e.button===2?'pan':'orbit';
    pointer={id:e.pointerId,action,x:e.clientX,y:e.clientY,travel:0,button:e.button,panDepth:state.interiorView?view.sculptPanDepth(e.clientX,e.clientY):undefined};
    world.setPointerCapture(e.pointerId);return;
  }
  if(e.button!==0)return;
  if(pendingFull||state.mode==='paint'&&state.layer==='terrain')finishQueued();
  const transform=gizmoHit(e);
  if(transform){
    const start=view.pointOnPlane(e.clientX,e.clientY,transform.gizmo.z);
    if(start){
      e.preventDefault();world.focus({preventScroll:true});
      pointer={id:e.pointerId,action:transform.gizmo.terrainBody?'terrainBodyGizmo':'objectTransform',rowChanges:new Map(),start,...transform};
      world.setPointerCapture(e.pointerId);return;
    }
  }
  const hit=hitAt(e);
  const objectSelect=state.mode==='select'&&state.layer!=='terrain';
  if(!hit&&!objectSelect&&!waterfallTool()&&!state.workflow){if(selectedTerrainBody()){choose(null);renderPalette();}return;}
  if(!selectable()){notice('표시된 잠금 해제 계층을 선택하세요.',true);return;}
  world.focus({preventScroll:true});e.preventDefault();
  state.hover=hit;
  if(e.altKey){
    const sampled=waterTool()&&hit?.kind==='water'&&waterAt(hit);
    if(sampled)chooseWater(sampled);
    else if(hit)sampleAt(e,hit);
    return;
  }
  if(beginWorkflowPointer(e,hit))return;
  if(state.mode==='select'&&state.layer==='terrain'&&hit?.kind==='terrainBody'&&(map.terrainBodies??[]).some(b=>b.id===hit.id)){
    state.rect=null;choose(hit.id);properties();renderPalette();
    const start=view.pointOnPlane(e.clientX,e.clientY,hit.z);
    if(start&&terrainBodyEditable(map,selectedTerrainBody())){pointer={id:e.pointerId,action:'terrainBodyDrag',bodyId:hit.id,start,z:hit.z,x:e.clientX,y:e.clientY};world.setPointerCapture(e.pointerId);}
    return;
  }
  if(state.mode==='select'&&state.layer==='terrain'&&selectedTerrainBody()){state.selected.clear();renderPalette();refreshInspector();}
  if(state.mode==='paint'&&state.layer==='structures'){
    const start=structurePoint(hit);
    if(!start){structureFeedback('지형 위에서 시작점과 끝점을 고르세요.',true);return;}
    if(waterfallTool()&&!state.connector){
      pointer={id:e.pointerId,action:'structureDrag',start,hit,x:e.clientX,y:e.clientY};
      world.setPointerCapture(e.pointerId);return;
    }
    connectorClick(start);return;
  }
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
  const current=pointer={id:e.pointerId,hit,visited:new Set(),x:e.clientX,y:e.clientY,travel:0};
  world.setPointerCapture(e.pointerId);
  if(state.mode==='select'){
    if(state.layer==='terrain'){
      current.action='selectTerrain';
      state.rect=frameSelection(hit,hit);
    }else {
      const handle=locationHandle(e),row=handle?rowAt(handle.id):objectAt(e);
      if(hit&&row&&(handle||e.ctrlKey)){
        if(!state.selected.has(row.id))choose(row.id);
        current.action='moveItems';
        if(state.layer==='structures')current.prior=structuredClone(map);else current.rowChanges=new Map();
        current.rows=selectionItems().map(row=>structuredClone(row));
        if(handle){current.resizeId=handle.id;current.handle=handle;}
      }else{
        current.action='selectItems';current.add=e.shiftKey;current.clicked=row?.id;
        current.lastX=e.clientX;current.lastY=e.clientY;
      }
    }
  }else if(state.layer==='terrain'){
    current.action='terrain';
    current.prior=structuredClone(map);
    if(autoHydrology()&&map.water.length&&state.tool!=='material'&&state.tool!=='fill')current.wetStroke=new Map();
    current.naturalVariation={randomness:state.randomness,variationMeters:state.variationMeters,seed:state.terrainSeed};
    current.terrain=createTerrainStroke(map);
    try{brushAt(hit,current,e);}catch(error){finishPointer(e,true);notice(error.message,true);return;}
  }else if(state.layer==='locations'){
    current.action='newLocation';current.rowChanges=new Map();
    current.start=snapped(hit,true);
    current.rubber=locationAt(current.start,current.start);
  }else {
    current.action='place';current.rowChanges=new Map();current.prevPlace=hit;placeEntity(hit,current);
  }
  updateOverlay();status();
}
function movePointer(e) {
  if(!map)return;
  if(state.mode==='sculpt'){moveSculpt(e);return;}
  const current=pointer;
  if(current?.id===e.pointerId&&['pan','orbit','cameraDrag'].includes(current.action)){
    const dx=e.clientX-current.x,dy=e.clientY-current.y;
    current.travel+=Math.hypot(dx,dy);
    if(current.travel>=4){
      world.classList.add('moving');
      if(current.action==='pan'||current.action==='cameraDrag'&&e.ctrlKey)view.pan(dx,dy,current.panDepth);
      else if(state.interiorView)view.sculptLook(dx,dy);else view.orbit(dx,dy);
    }
    current.x=e.clientX;current.y=e.clientY;status();return;
  }
  if(current?.id===e.pointerId&&current.action==='terrainBodyDrag'){
    const at=view.pointOnPlane(e.clientX,e.clientY,current.z);
    if(at){current.offset=[at.x-current.start.x,at.y-current.start.y,0];drawObjectOverlay();notice('놓아서 지형체 이동 확정');}
    return;
  }
  if(current?.id===e.pointerId&&current.action==='terrainBodyGizmo'){
    const at=view.pointOnPlane(e.clientX,e.clientY,current.gizmo.z);
    if(at){current.preview=dragObject(current.gizmo,current.handle,current.start,at);drawObjectOverlay();notice('놓아서 지형체 변환 확정');}
    return;
  }
  if(current?.id===e.pointerId&&current.action==='objectTransform'){
    const at=view.pointOnPlane(e.clientX,e.clientY,current.gizmo.z);
    if(at&&Math.hypot(at.x-current.start.x,at.y-current.start.y)>.005){
      putRow(dragObject(current.gizmo,current.handle,current.start,at),current.rowChanges);current.changed=true;drawObjectOverlay();
    }
    return;
  }
  const hit=hitAt(e);
  if(!current||current.id!==e.pointerId){
    state.hover=hit;state.ctrl=e.ctrlKey;
    if(state.mode==='select')world.dataset.grip=gizmoHit(e)?.handle.id??'';
    updateOverlay();status();return;
  }
  if(current.action==='bounds'||current.action==='guide'){moveWorkflowPointer(e,hit);return;}
  if(current.action==='structureDrag'){
    current.end=structurePoint(hit);
    current.travel=Math.hypot(e.clientX-current.x,e.clientY-current.y);
    state.hover=hit;
    updateOverlay();return;
  }
  if(current.action==='selectItems'){
    current.lastX=e.clientX;current.lastY=e.clientY;
    current.travel=Math.hypot(e.clientX-current.x,e.clientY-current.y);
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
    const previous=current.prevPlace;
    if(hit.kind==='cliff'||previous?.kind==='cliff'){
      for(const sample of samples){
        const point=hitAt(sample);
        if(point?.kind==='cliff')placeEntity(point,current);
      }
    }else if(state.snap&&previous){
      for(const [x,y] of lineCells([previous.cellX,previous.cellY],[hit.cellX,hit.cellY]).slice(1,-1)){
        const p=asWorld(x+.5,y+.5),surface=movement?.surfaceAt(p.x,p.y);
        if(surface)placeEntity({...surface,cellX:x,cellY:y},current);
      }
    }
    placeEntity(hit,current);
    current.prevPlace=hit;
  }
  if(current.action==='selectTerrain')state.rect=frameSelection(current.hit,hit);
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
  if(['sculptLook','sculptPan','sculpt'].includes(p.action)){
    if(p.action==='sculpt')finishSculpt(p,e,cancel);else clearSculpt();
    // Keep the brush visible at rest after a click or camera drag.
    if(!cancel&&e&&state.mode==='sculpt'){
      const b=world.getBoundingClientRect();
      if(e.clientX>=b.left&&e.clientX<b.right&&e.clientY>=b.top&&e.clientY<b.bottom)queueSculpt(e.clientX,e.clientY);
    }
    return;
  }
  if(p.action==='terrainBodyDrag'||p.action==='terrainBodyGizmo'){
    if(!cancel&&p.action==='terrainBodyDrag'&&p.offset&&Math.hypot(...p.offset)>.01)edit('지형체 이동',()=>editTerrainBodies(map,{action:'transform',id:p.bodyId,offset:p.offset},catalog));
    if(!cancel&&p.action==='terrainBodyGizmo'&&p.preview){const a=p.gizmo.row,b=p.preview;edit('지형체 변환',()=>editTerrainBodies(map,{action:'transform',id:a.id,offset:[b.x-a.x,b.y-a.y,0],yawDeg:-(b.rotation-a.rotation)*180/Math.PI,scale:b.scale/a.scale},catalog));}
    finishQueued();refreshInspector();renderPalette();updateOverlay();return;
  }
  if(p.action==='bounds'||p.action==='guide'){
    const work=state.workflow;
    if(work){
      if(p.action==='bounds'){
        if(cancel)work.candidate=p.priorBounds;
        work.impact=boundsImpact(work.candidate);
      }else if(cancel){work.points=p.priorPoints;work.selected=null;}
    }
    renderWorkflow();updateOverlay();queueMinimap();return;
  }
  if(!cancel&&p.button===2&&p.travel<4){
    state.connector=null;state.rect=null;state.selected.clear();refreshInspector();cancelFlood();notice('');
  }
  if(cancel){
    if(p.prior){map=p.prior;queueMap();}
    if(p.rowChanges?.size){
      applyMapRowChanges(map,indexedRows,[...p.rowChanges.values()],'before');
      queueRowChanges(p.rowChanges.values());
    }
    updateOverlay();status();return;
  }
  if(p.action==='structureDrag'){
    if(p.travel>4){
      if(p.end)placeStructure(p.start,p.end);
      else structureFeedback('지형 위에 끝점을 지정하세요.',true);
    }else connectorClick(p.start);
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
    if(p.action==='selectItems'){
      if(p.travel<=4)choose(p.clicked,p.add);
      else{
        if(!p.add)state.selected.clear();
        const box=marqueeBox(p);
        for(const row of itemCollection(map,state.layer))if(inMarquee(row,box)){
          if(p.add&&state.selected.has(row.id))state.selected.delete(row.id);
          else state.selected.add(row.id);
        }
      }
    }
    if(p.action==='newLocation'){
      editLocation={id:nextRowId('loc'),name:'위치 '+(map.locations.length+1),note:'',rect:p.rubber};
      putRow(editLocation,p.rowChanges);state.selected=new Set([editLocation.id]);p.changed=true;
    }
    if(p.changed&&p.rowChanges)commitRows(p.rowChanges,state.layer==='locations'?'위치 편집':'배치 편집');
    if(p.changed&&p.prior)commit(p.prior,p.terrain?terrainTools[state.tool]:state.layer==='locations'?'위치 편집':state.layer==='terrain'?'지형 편집':'배치 편집');
  }catch(error){
    if(p.prior){map=p.prior;queueMap();}
    if(p.rowChanges?.size){
      applyMapRowChanges(map,indexedRows,[...p.rowChanges.values()],'before');
      queueRowChanges(p.rowChanges.values());
    }
    notice(error.message,true);
  }
  refreshInspector();updateOverlay();renderIssues();status();
  if(p.action==='selectTerrain')renderPalette();
  if(editLocation)properties();
}
function sampleAt(e,hit) {
  if(state.layer==='terrain'){
    const i=hit.cellY*map.grid.width+hit.cellX;
    if(hit.kind==='terrainBody'){
      const part=cteVolumeRegions(map).find(p=>p.id===hit.id)??map.terrainBodies?.find(p=>p.id===hit.id);
      state.material=part?.visualMaterial??'rock';
    }else state.material=visualMaterialAt(map.terrain,i);
    state.level=fixed(hit.z,3);
    if(hit.kind==='water')state.waterLevel=fixed(hit.z,3);
    notice(materialNames[state.material]+' · '+state.level+' m 채취');
  }else {
    const picked=objectAt(e),row=picked&&rowAt(picked.id);
    if(!row)return;
    if(row.start){
      state.structure=row.kind==='waterfall'&&autoHydrology()?'bridge':row.kind;state.width=row.width??2.5;state.bridgeStyle=row.style??'';
      state.structureDrop=row.drop??1.2;
    }else if(row.kind==='unit'){
      const actor=cteActor(row);
      if(actor){state.actor=actor.id;state.team=row.team??actor.team;state.building=false;state.airZ=row.z??state.airZ;}
      state.rotation=fixed((row.rotation??0)*180/Math.PI,2);
    }else if(row.kind==='doodad'){
      if(row.editorBuilding){state.buildingAsset=row.asset;state.building=true;}
      else state.asset=row.asset;
      state.scale=row.scale??1;state.rotation=fixed((row.rotation??0)*180/Math.PI,2);
    }else choose(row.id);
    notice(idLabel(row)+' 채취');
  }
  renderPalette();updateOverlay();
}

function showDialog(title,content,apply,label='적용') {
  resetWorkflow();
  resetDialogTerrain();
  dialog.classList.remove('map-preview-dialog','gallery-dialog');
  dialogUpdate=null;dialogAction=null;
  $('dialog-title').textContent=title;
  $('dialog-body').innerHTML=content;
  $('dialog-confirm').textContent=label;
  $('dialog-confirm').disabled=false;
  dialogApply=apply;
  if(!dialog.open)dialog.showModal();
  const first=$('dialog-body').querySelector('input,textarea,select,button');
  first?.focus();
}
function properties() {
  $('inspector').hidden=false;
  refreshInspector();
}
function closeInspector() {
  $('inspector').hidden=true;
}
function showInspector(title,content,apply) {
  $('inspector-title').textContent=title;
  $('inspector-body').innerHTML=`<form class="inspector-form">${content}
    <button type="submit" class="primary">적용</button><output class="inspector-error" role="status"></output></form>`;
  const fields=$('inspector-body').querySelector('form');
  fields.addEventListener('submit',e=>{
    e.preventDefault();
    if(apply(new FormData(fields)))refreshInspector();
    else fields.querySelector('output').textContent=$('notice').textContent;
  });
}
function vegetationInspector(rows) {
  const profiles=rows.map(row=>row.kind==='doodad'&&vegetationProfile(row.asset));
  const single=rows.length===1?rows[0]:null,variation=single?.variation;
  const optional=(name,label,value,limits)=>`<label><span>${label}</span><input type="number" name="${name}" value="${encode(value)}" ${limits}></label>`;
  const trunk=rows.every(row=>row.kind==='doodad'&&supportsPineTrunk(row.asset))?
    optional('trunkExtension','줄기 연장 (m)',single?single.trunkExtension??0:undefined,trunkLimits):'';
  if(profiles.some(profile=>!profile))return trunk;
  const parameters=profiles[0].parameters.filter(key=>profiles.every(profile=>profile.parameters.includes(key)));
  return `<fieldset><legend>자연물 변형</legend>
    ${trunk}
    ${menuSelect('slopeAdapt','경사 접지',[['keep','유지'],['on','적용'],['off','해제']],single?.slopeAdapt===true?'on':single?.slopeAdapt===false?'off':'keep')}
    ${optional('vegSeed','Seed',variation?.seed,'step="1" min="0" max="4294967295"')}
    ${checkbox('vegReroll','적용할 때 Seed 재추첨')}
    ${optional('vegStrength','변형 강도',variation?.strength,'step="any" min="0" max="1"')}
    ${parameters.map(key=>optional(`veg-${key}`,vegetationLabels[key],variation?.parameters?.[key],'step="any" min="-1" max="1"')).join('')}
    ${single?.attachment?`<p class="tool-help">절벽 ${encode(`${single.attachment.edge?.axis}:${single.attachment.edge?.x}:${single.attachment.edge?.y}`)} · Ctrl+드래그로 부착 위치 이동</p>${number('vegHeightRatio','절벽 상대 높이',single.attachment.heightRatio,'step="any" min="0" max="1"')}`:''}
    </fieldset>`;
}
function refreshInspector() {
  if($('inspector').hidden)return;
  const body=selectable()?selectedTerrainBody():null;
  if(body){
    const [x,y,z]=terrainBodyCenter(body),t=body.transform??{yawDeg:0,scale:1};
    if(!terrainBodyEditable(map,body)){$('inspector-title').textContent='지형체 속성';$('inspector-body').textContent='이 지도에서는 독립 지형체 변환이 안전하게 제한됩니다.';return;}
    showInspector('지형체 속성',number('x','X (m)',x,'step="any"')+number('y','Y (m)',y,'step="any"')+number('z','높이 (m)',z,'step="any"')+number('yaw','회전 (°)',t.yawDeg,'step="any"')+number('scale','크기',t.scale,'min=".25" max="4" step="any"'),data=>edit('지형체 속성',()=>editTerrainBodies(map,{action:'transform',id:body.id,offset:[+data.get('x')-x,+data.get('y')-y,+data.get('z')-z],yawDeg:+data.get('yaw')-t.yawDeg,scale:+data.get('scale')/t.scale},catalog)));
    return;
  }
  const rows=selectable()?selectionItems():[];
  const [row]=rows;
  if(rows.length>1){
    const controls=vegetationInspector(rows);
    if(controls){
      showInspector(`${rows.length}개 자연물 속성`,controls,data=>editRows('자연물 변형',changes=>{
        for(const changed of updateVegetationRows(rows,data).values())putRow(changed,changes);
      }));
      return;
    }
  }
  if(!row||rows.length>1){
    $('inspector-title').textContent='속성';
    $('inspector-body').textContent=rows.length>1?`${rows.length}개 선택됨 · 하나를 선택하면 크기와 방향을 편집할 수 있습니다.`:'속성을 볼 항목을 선택하세요.';
    return;
  }
  if(row.rect){
    const r=row.rect;
    showInspector('위치 속성',textInput('name','이름',row.name)+
      number('x','X m',r.x,'step="any"')+number('y','Y m',r.y,'step="any"')+
      number('width','너비 m',r.width,'min=".05" step="any"')+number('height','높이 m',r.height,'min=".05" step="any"')+
      `<label><span>Note</span><textarea name="note" rows="6" aria-label="Location Note">${encode(row.note)}</textarea></label>`,data=>editRows('위치 속성',changes=>{
        putRow({...row,name:data.get('name'),note:data.get('note'),rect:{...row.rect,x:+data.get('x'),y:+data.get('y'),width:+data.get('width'),height:+data.get('height')}},changes);
      }));
    return;
  }
  if(row.start){
    if(Number.isFinite(row.drop)){
      const start=row.upperPoint??row.start,end=row.lowerPoint??row.end;
      showInspector(idLabel(row)+' 속성',number('sx','위쪽 X m',start[0],'step="any"')+
        number('sy','위쪽 Y m',start[1],'step="any"')+number('ex','아래쪽 X m',end[0],'step="any"')+
        number('ey','아래쪽 Y m',end[1],'step="any"')+number('width','너비 m',row.width,'min=".8" step="any"')+
        number('drop','높이차 m',row.drop,'min=".1" step="any"'),data=>edit('구조물 다시 맞춤',()=>{
          const request={...row,start:[+data.get('sx'),+data.get('sy')],end:[+data.get('ex'),+data.get('ey')],
            width:+data.get('width'),drop:+data.get('drop')};
          if(request.width===row.width&&request.drop===row.drop&&String(request.start)===String(start)&&String(request.end)===String(end))
            return map;
          const source={...map,structures:map.structures.filter(item=>item.id!==row.id)};
          const next=fitStructure(source,request,catalog);
          if(state.locked.terrain&&structureTerrainChanged(source,next))
            throw Error('자동 조형하려면 지형 계층의 잠금을 해제하세요.');
          const updated=next.structures.pop();
          next.structures.splice(map.structures.indexOf(row),0,updated);
          return next;
        }));
      return;
    }
    const waterOptions=map.water.filter(w=>w?.id).map(w=>[w.id,w.id]);
    const setting=row.kind==='waterfall'
      ?menuSelect('from','상류',waterOptions,row.from)+menuSelect('to','하류',waterOptions,row.to)
      :number('width','너비 m',row.width,'min=".8" step="any"');
    showInspector(idLabel(row)+' 속성',number('sx','시작 X m',row.start[0],'step="any"')+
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
  const degrees=fixed((row.rotation??0)*180/Math.PI);
  const mountControls=catalog[row.asset]?.act1Model?.mount?
    '<button type="button" data-action="reassignMount">3D 부착점 선택</button>':'';
  if(row.terrainMount){
    showInspector(idLabel(row)+' 지형 부착 속성',
      '<p class="tool-help">Ctrl+드래그로 실제 표면의 부착점을 이동합니다. 방향은 표면 법선 기준입니다.</p>'+
      textInput('name','이름',row.name??idLabel(row))+
      number('rotation','표면 기준 회전 °',degrees,'step="any"')+
      number('scale','크기',row.scale??1,'min=".55" max="1.6" step="any"'),
      data=>editRows('지형 부착 속성',changes=>putRow(checkedTerrainMount({...row,name:data.get('name'),
        rotation:+data.get('rotation')*Math.PI/180,scale:+data.get('scale')}),changes)));
    return;
  }
  if(row.mount){
    const axes=['X','높이','Y'];
    const fields=(kind,label,values)=>axes.map((axis,i)=>number(kind+i,label+' '+axis,values?.[i]??0,'step="any"')).join('');
    showInspector(idLabel(row)+' 부착 속성',`<p>부모 ${encode(row.mount.parent)}</p>`+mountControls+
      fields('point','부착점',row.mount.point)+fields('offset','오프셋',row.mount.offset)+fields('pivot','회전축',row.mount.pivot)+
      number('rotation','부모 기준 회전 °',degrees,'step="any"')+number('scale','크기',row.scale??1,'step="any" min=".55" max="1.6"'),
      data=>editRows('부착점 조정',changes=>{
        const values=kind=>axes.map((_,i)=>+data.get(kind+i));
        putRow({...row,scale:+data.get('scale'),rotation:+data.get('rotation')*Math.PI/180,
          mount:{...row.mount,point:values('point'),offset:values('offset'),pivot:values('pivot')}},changes);
      }));
    return;
  }
  showInspector(idLabel(row)+' 속성',textInput('name','이름',row.name??idLabel(row))+
    number('x','X m',row.x,'step="any"')+number('y','Y m',row.y,'step="any"')+
    number('rotation','방향 °',degrees,'step="any"')+
    number('scale','크기',row.scale??1,row.kind==='doodad'?'min=".55" max="1.6" step="any"':'min=".25" max="3" step="any"')+
    (row.attachment?'':menuSelect('surfaceId','지지면',surfaceOptions,row.surfaceId)+height)+mountControls+team+vegetationInspector(rows),data=>editRows('배치 속성',changes=>{
      const scale=+data.get('scale'),turn=+data.get('rotation');
      const rotation=turn===degrees?row.rotation??0:turn*Math.PI/180;
      const x=+data.get('x'),y=+data.get('y'),plant=updateVegetationRows(rows,data).get(row.id)??row;
      let attachment=row.attachment;
      let wallPosition;
      if(attachment){
        if(row.x!==x||row.y!==y)attachment=remapCliffAttachment(row,map,map,([a,b])=>[a+x-row.x,b+y-row.y]).attachment;
        attachment={...attachment,heightRatio:+data.get('vegHeightRatio')};
        if(attachment.edge)wallPosition=cliffAttachmentPose(movement.cliffAt(cliffEdgeId(attachment.edge)),attachment);
      }
      putRow({...plant,x,y,name:data.get('name'),rotation,scale,
        ...(attachment?{attachment,z:wallPosition?.z??row.z}:{surfaceId:data.get('surfaceId'),...(row.airborne?{z:+data.get('z')}:{zOffset:+data.get('zOffset')})}),
        ...(actor?{asset:row.asset??actor.id,team:data.get('team'),radius:actor.radius*scale}:null)},changes);
    }));
}

function copySelection() {
  if(!selectable())return false;
  const body=selectedTerrainBody();
  if(body){terrainBodyClipboard=structuredClone(body);state.clipboard={layer:'terrainBody'};notice('지형체를 복사했습니다.');return true;}
  if(state.layer==='terrain'){
    if(!state.rect){notice('복사할 지형을 드래그로 선택하세요.');return false;}
    state.clipboard={layer:'terrain',data:copyTerrain(map,state.rect,{attachedOnly:true})};
  }else{
    const rows=selectionItems();
    if(!rows.length){notice('복사할 항목을 선택하세요.');return false;}
    const points=rows.map(anchorOf);
    state.clipboard={layer:state.layer,data:structuredClone(rows),grid:structuredClone(map.grid),
      origin:{x:Math.min(...points.map(p=>p.x)),y:Math.min(...points.map(p=>p.y))}};
  }
  notice('선택 영역을 복사했습니다.');
  return true;
}
function deleteSelection() {
  if(!selectable())return;
  const body=selectedTerrainBody();
  if(body){if(edit('지형체 삭제',()=>editTerrainBodies(map,{action:'delete',id:body.id},catalog))){state.selected.clear();renderPalette();refreshInspector();}return;}
  if(state.layer==='terrain'){
    const r=state.rect;
    if(!r){notice('지울 셀을 드래그로 선택하세요.');return;}
    edit('지형 지우기',()=>{
      clearTerrain(map,r);
    });
  }else if(state.selected.size){
    if(state.layer==='structures')edit('선택 삭제',removeSelection);else editRows('선택 삭제',removeSelection);
    refreshInspector();
  }
}
function pasteSelection(zOffset=0) {
  if(state.layer==='terrain'&&state.clipboard?.layer==='terrainBody'&&terrainBodyClipboard&&selectable()){
    const body=terrainBodyClipboard,scale=body.transform?.scale??1;
    const [x,y,z]=terrainBodyCenter(body),at=state.hover;
    const offset=at?[at.x-x,at.y-y,at.z-z+zOffset+body.base.half[2]*scale*1.3]:[0,0,zOffset+body.base.half[2]*scale*2.5];
    const oldIds=new Set((map.terrainBodies??[]).map(b=>b.id));
    if(edit('지형체 붙여넣기',()=>editTerrainBodies(map,{action:'paste',body,offset},catalog))){const next=map.terrainBodies.find(b=>!oldIds.has(b.id));if(next){setMode('select');choose(next.id);properties();renderPalette();}}
    return;
  }
  const clip=state.clipboard;
  if(!clip||clip.layer!==state.layer||!selectable()){
    notice('같은 계층에서 선택을 복사한 뒤 붙여넣으세요.');return;
  }
  const fallback=state.rect?[state.rect.x,state.rect.y]:[Math.floor(map.grid.width/2),Math.floor(map.grid.height/2)];
  const cell=state.hover?[state.hover.cellX,state.hover.cellY]:fallback;
  if(state.layer==='terrain'){
    edit('지형 붙여넣기',()=>{
      pasteTerrain(map,clip.data,...cell,zOffset,{vegetation:true});
      state.rect=null;
    });
  }else{
    if(clip.data.some(row=>row.terrainMount)){
      if(clip.data.length!==1||!state.hover||zOffset!==0){notice('부착물 하나를 복사하고 실제 지형 표면을 선택하세요.',true);return;}
      if(editRows('지형 부착물 복제',changes=>{
        const clone=checkedTerrainMount(terrainMountAt({...clip.data[0],id:nextRowId('prop')},state.hover,catalog));
        putRow(clone,changes);state.selected=new Set([clone.id]);
      }))refreshInspector();
      return;
    }
    const wall=state.hover?.kind==='cliff'&&clip.data.length===1&&clip.data[0].attachment&&cliffAttachmentAt(packet,state.hover);
    const target=wall?state.hover:state.hover?snapped(state.hover,state.layer==='locations'):asWorld(cell[0]+.5,cell[1]+.5);
    const editItems=state.layer==='structures'?edit:editRows;
    if(editItems('항목 붙여넣기',changes=>{
      const ids=new Set();
      for(const row of clip.data){
        const dx=target.x-clip.origin.x,dy=target.y-clip.origin.y,clone=translateItem(row,dx,dy);
        if(wall)Object.assign(clone,{attachment:wall,z:target.z});
        else if(row.attachment)clone.attachment=remapCliffAttachment(row,{grid:clip.grid},map,([x,y])=>[x+dx,y+dy]).attachment;
        const prefix=row.rect?'loc':row.start?row.kind:row.kind==='unit'?'unit':'prop';
        clone.id=changes?nextRowId(prefix):uniqueId(map,prefix);
        if(clone.airborne)clone.z+=zOffset;
        putRow(clone,changes);ids.add(clone.id);
      }
      state.selected=ids;
    }))refreshInspector();
  }
}
function changedCheck() {
  return !dirty()||window.confirm('저장하지 않은 지도가 있습니다. 다른 지도를 여시겠습니까?');
}
function readSource(raw) {
  const source=loadCteMap(raw);
  buildCtePacket(source,catalog,{draft:true,cache:compileCache});
  return source;
}

const draftSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const newDraftMode=()=>form.elements.startTerrain?.value==='draft'&&(!form.elements.mapType||form.elements.mapType.value==='general');
const draftEntityLayer=row=>row?.kind==='unit'||row?.editorBuilding?'units':'doodads';
const lockedDraftLayers=()=>draftLayers.filter(([key])=>state.locked[key==='scatter'?'doodads':'terrain']).map(([key])=>key);
function changedLockedDraftLayer(before,after) {
  const different=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
  if(state.locked.terrain&&(['grid','terrain','terrainBodies','water','hydrology','playBounds'].some(key=>different(before[key],after[key]))||
    different(before.environment?.cameraBounds,after.environment?.cameraBounds)))return '지형';
  if(state.locked.structures&&different(before.fences,after.fences))return layerNames.structures;
  for(const key of ['locations','structures'])if(state.locked[key]&&different(before[key],after[key]))return layerNames[key];
  for(const key of ['doodads','units'])if(state.locked[key]&&different(before.entities.filter(row=>draftEntityLayer(row)===key),
    after.entities.filter(row=>draftEntityLayer(row)===key)))return layerNames[key];
}
function clearDraftPreview() {
  draftOverlay=null;
  if(draftPreviewCamera){draftPreviewCamera=false;view.setOptions({view:state.view});}
  const previous=draftMinimap;draftMinimap=null;
  resetDialogTerrain();boundsPreview=null;updateOverlay();
  if(previous)updateMinimapBase();else queueMinimap();
}
function draftDialogControls({base,area,initial}) {
  const text=form.elements.draftPlanJson,output=$('draft-result'),diagnostics=$('draft-diagnostics');
  let inspected,preview,publishToken=0,showPlan=true;
  const active=()=>text.isConnected&&dialog.open&&(base||newDraftMode());
  const result=(message,error=false)=>{output.textContent=message;output.classList.toggle('warning',error);};
  const read=()=>parseDraftText(text.value);
  const syncGeometry=plan=>{
    if(base)return;
    const {grid:{width,height,cellMeters,origin:[x,y]},playBounds:[left,top,right,bottom]}=plan;
    form.elements.title.value=plan.title;
    form.elements.width.value=width*cellMeters;form.elements.height.value=height*cellMeters;
    form.elements.cell.value=cellMeters;
    form.elements.playInset.value=Math.min(left-x,top-y,x+width*cellMeters-right,y+height*cellMeters-bottom);
    form.elements.tileset.value=plan.tileset;
    syncNewMapForm(form,{target:form.elements.width});
  };
  const write=(plan,geometry=false)=>{
    text.value=JSON.stringify(plan,null,2);
    synchronizeDraftBasics(form,plan);
    if(geometry)syncGeometry(plan);
  };
  function invalidate(message='설정을 바꿨습니다. 다시 미리 보세요.') {
    publishToken++;
    preview=null;
    if(active())$('dialog-confirm').disabled=true;
    result(message);
  }
  function overlay() {
    draftOverlay=inspected&&showPlan?{plan:inspected.plan,receipt:inspected.result.receipt,selection:inspected.selection,region:inspected.region}:null;
    updateOverlay();
  }
  async function publish() {
    if(!active()||!form.reportValidity())return;
    const request=++publishToken;
    preview=null;
    $('dialog-confirm').disabled=true;
    result('초안 생성 중…');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(!active()||request!==publishToken)return;
    const started=performance.now();
    try{
      const plan=read(),data=new FormData(form);
      const scope=data.get('draftScope');
      const selection=base&&scope==='selection'?area:undefined;
      const region=base&&scope?.startsWith('region:')?scope.slice(7):undefined;
      const layers=base?data.getAll('draftLayer'):undefined;
      if(base&&!layers.length)throw Error('잠금이 해제된 재생성 계층을 하나 이상 선택하세요.');
      const generated=generateMapDraft(plan,catalog,{...(base?{base,selection,region,layers}:null)});
      const locked=base&&changedLockedDraftLayer(base,generated.map);
      if(locked){
        generated.receipt.ok=false;
        generated.receipt.diagnostics.push({kind:'protection',hard:true,status:'fail',message:`잠긴 ${locked} 계층을 변경하는 후보입니다.`});
      }
      if(generated.receipt.ok)generated.receipt.packetRevision=await mapDraftPacketRevision(generated.packet);
      if(!active()||request!==publishToken)return;
      const {summary,diagnostics:markup}=draftResultMarkup(generated);
      const first=!inspected;
      const draftPacket=generated.previewPacket??buildCtePacket(generated.map,catalog,{draft:true});
      showTerrainPreview(generated.map,'map-draft',started,draftPacket);
      draftMinimap={map:generated.map,packet:draftPacket};
      preview=generated.receipt.ok?{plan,map:generated.map}:null;
      inspected={plan,result:generated,selection,region};
      boundsPreview=generated.map;
      synchronizeDraftBasics(form,plan);
      result(summary,!generated.receipt.ok);diagnostics.innerHTML=markup;
      $('dialog-confirm').disabled=!preview;
      overlay();updateMinimapBase();
      if(first&&!base)view.fit();
    }catch(error){result(error.message,true);}
  }
  function apply() {
    if(!preview)return false;
    const {plan,map:next}=preview;
    clearDraftPreview();
    if(!base){
      const blank=createMap({id:plan.mapId,...plan.grid,title:plan.title,tileset:plan.tileset,initialHeight:plan.terrain.base});
      blank.grid.origin=[...plan.grid.origin];blank.playBounds=[...plan.playBounds];
      if(plan.cameraBounds)blank.environment.cameraBounds=[...plan.cameraBounds];
      setMap(blank,{unsaved:true});
      state.material=blank.authoring.initialMaterial;state.level=blank.authoring.initialHeight;
    }
    if(!edit(base?'맵 초안 재생성':'맵 초안 생성',()=>next,{hydrologyResolved:true}))return false;
    notice(base?'맵 초안 변경을 적용했습니다.':'맵 초안을 만들었습니다.');
    return true;
  }
  function input(event) {
    const {target}=event,name=target.name;
    if(name==='draftPlanJson'||name==='draftScope'||name==='draftLayer'){invalidate();return;}
    if(name==='draftRegionPreset'||name==='draftRegionFeather')return;
    if(name==='startTerrain'){
      $('dialog-confirm').disabled=newDraftMode()&&!preview;
      return;
    }
    const geometry=!base&&['title','tileset','width','height','cell','playInset','sizePreset'].includes(name);
    if(!geometry&&!name?.startsWith('draft'))return;
    invalidate();
    try{
      let plan=read();
      if(geometry){
        if(['title','tileset'].includes(name))plan[name]=target.value;
        else{
          const {playBounds,...grid}=mapDimensions(new FormData(form)), origin=plan.grid.origin;
          plan=updateDraftBasic({...plan,grid:{...grid,origin},playBounds:playBounds.map((edge,i)=>edge+origin[i%2])},'grid');
        }
      }else{
        if(target.type==='number'&&(!target.validity.valid||!Number.isFinite(target.valueAsNumber)))return;
        const value=target.type==='number'?target.valueAsNumber:target.type==='checkbox'?target.checked:target.value;
        plan=updateDraftBasic(plan,name,value);
      }
      write(plan);
    }catch(error){result(error.message,true);}
  }
  async function action(button) {
    const id=button.dataset.draftAction;
    try{
      if(id==='import'){$('draft-plan-file').click();return;}
      if(id==='export'){const plan=read();download(JSON.stringify(plan,null,2)+'\n',plan.mapId+'.mapplan.json');return;}
      if(id==='overlay'){showPlan=!showPlan;button.setAttribute('aria-pressed',String(showPlan));overlay();return;}
      if(id==='focus'){
        const issue=inspected?.result.receipt.diagnostics[+button.dataset.draftIssue];
        const xy=issue&&draftDiagnosticPoint(issue);
        if(xy)view.focus(...xy);
        return;
      }
      if(id==='top'||id==='game'){
        if(!inspected)return;
        draftPreviewCamera=true;view.setOptions({view:id});view.fit();return;
      }
      if(id==='region'){
        const data=new FormData(form);
        if(!area||!form.reportValidity())return;
        write(addDraftRegion(read(),area,data.get('draftRegionPreset'),+data.get('draftRegionFeather')));
        invalidate('선택 영역을 지역으로 추가했습니다.');return;
      }
      if(id==='reroll'){
        const plan=read(),seed=draftSeed();
        write(updateDraftBasic(plan,'draftSeed',seed===plan.seed?(seed+1)>>>0:seed));
        invalidate();
      }
      await publish();
    }catch(error){result(error.message,true);}
  }
  const file=$('draft-plan-file');
  text.addEventListener('change',()=>{
    try{synchronizeDraftBasics(form,read());}
    catch(error){result(error.message,true);}
  });
  file.addEventListener('change',async()=>{
    try{
      if(!file.files[0])return;
      if(!active())return;
      invalidate('Plan을 읽는 중…');
      const plan=parseDraftText(await file.files[0].text());
      if(!active())return;
      write(plan,true);invalidate('Plan을 불러왔습니다. 3D 미리보기로 검사하세요.');
    }catch(error){result(error.message,true);}
    finally{file.value='';}
  });
  if(area){form.elements.draftRegionPreset.value='ridged';form.elements.draftRegionFeather.value=5;}
  write(initial);
  if(active())$('dialog-confirm').disabled=true;
  return {apply,input,action,reset:()=>{preview=null;inspected=null;publishToken++;diagnostics.innerHTML='';clearDraftPreview();}};
}

function newMap() {
  if(!changedCheck())return;
  let seed=draftSeed(),controls;
  showDialog('새 지도',newMapContent({draftContent:draftFormMarkup()}),data=>{
    if(newDraftMode())return controls.apply();
    const source=makeNewMap(data,seed);
    if(source.authoring?.terrainPreset)buildCtePacket(source,catalog);
    view.section(null);
    state.material=source.authoring.initialMaterial;
    state.level=source.authoring.initialHeight;
    setMap(source,{unsaved:true});
    notice('새 지도를 만들었습니다.');
  },'만들기');
  dialog.classList.add('map-preview-dialog');
  form.elements.volumeSeed.value=String(seed>>>0);
  const blank=makeNewMap(new FormData(form),seed);
  controls=draftDialogControls({initial:basicDraftPlan({mapId:blank.mapId,title:blank.environment.title,grid:blank.grid,playBounds:blank.playBounds,seed})});
  dialogUpdate=e=>{
    syncNewMapForm(form,e);
    if(['startTerrain','mapType'].includes(e.target.name)){
      controls.reset();
      if(!newDraftMode())$('dialog-confirm').disabled=false;
      $('dialog-confirm').textContent=newDraftMode()?'초안 적용':'만들기';
    }
    controls.input(e);
    if(!newDraftMode()){resetDialogTerrain();boundsPreview=null;updateOverlay();queueMinimap();}
  };
  dialogAction=button=>{
    if(newDraftMode())return controls.action(button);
    if(button.dataset.dialogReroll!==undefined){seed=draftSeed();if(form.elements.mapType.value!=='general')form.elements.volumeSeed.value=String(seed>>>0);}
    if(!form.reportValidity())return;
    try{
      const next=makeNewMap(new FormData(form),seed);
      showTerrainPreview(next,'new-map');
      view.section(button.dataset.dialogPreview==='cave-section'?next.terrainBodies[0].base.center[2]:null);
      boundsPreview=next;updateOverlay();queueMinimap();view.fit();
    }catch(error){$('world-size').textContent=error.message;}
  };
  syncNewMapForm(form);
}

function mapDraftDialog() {
  finishQueued();
  const base=map,area=state.layer==='terrain'&&state.rect?{...state.rect}:undefined;
  const {terrainBounds,playBounds}=cteBounds(base);
  const saved=base.authoring?.draft?.plan;
  const kits=saved?.worldcraft;
  if(kits&&!area){notice('키트의 암반 영역 전체를 포함하도록 지형을 선택하세요.',true);return;}
  const plan=saved?{...saved,grid:base.grid,playBounds}:basicDraftPlan({mapId:base.mapId,title:title(),grid:base.grid,playBounds,
    tileset:base.environment?.tileset,base:base.authoring?.initialHeight,seed:draftSeed()});
  let controls;
  showDialog('맵 초안 생성',`<p class="dialog-info">${fixed(terrainBounds[2]-terrainBounds[0])} × ${fixed(terrainBounds[3]-terrainBounds[1])} m · 기존 지도에 적용</p>`+
    draftFormMarkup({local:true,selection:Boolean(area),locked:kits?[...lockedDraftLayers(),'materials','water','scatter']:lockedDraftLayers()}),()=>controls.apply(),'초안 적용');
  dialog.classList.add('map-preview-dialog');
  controls=draftDialogControls({base,area,initial:plan});
  if(kits){
    for(const control of form.querySelectorAll('[name^=draft]:not([name=draftLayer],[name=draftPlanJson],[name=draftScope]),[data-draft-action=region],[data-draft-action=reroll]'))control.disabled=true;
    form.elements.draftScope.value='selection';
    form.querySelector('[data-draft-advanced]').open=true;
    $('draft-result').textContent='선택한 영역의 worldcraft.kits 설정만 변경하세요. 수동 조형과 충돌하면 원본을 유지합니다.';
  }
  dialogUpdate=controls.input;dialogAction=controls.action;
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
function openAct1() {
  const titles=['연목 고갯길','강 건너 상여길','서낭나루','문 밖에 남은 사람들',
    '폭포 틈의 한 발','끊어진 나무다리','돌당골','돌아오는 빈 상여','바람 없는 마당','소단 — 놓지 못한 밤'];
  const maps=titles.map((title,i)=>{
    const stage=i+1,id=`act1-${String(stage).padStart(2,'0')}`;
    return {id,stage,title,source:new URL(`../editable/cte/${id}/final.hmap.json`,import.meta.url)};
  });
  maps.push({id:titleScene.id,title:'혼이 머무는 나루',source:titleSceneSource});
  const choices=maps.map(({id,stage,title})=>[id,stage?`${stage}장 · ${title}`:`연출 지도 · ${title}`]);
  showDialog('1막 지도 열기',menuSelect('act1Map','장',choices,choices[0][0])+
    '<p>F5로 전장을 시험하거나 연출 지도의 실제 타이틀 구도를 미리 봅니다.</p>'+
    '<output id="act1-load-status" class="dialog-info" role="status"></output>',data=>{
    const button=$('dialog-confirm');
    const entry=maps.find(row=>row.id===data.get('act1Map'));
    if(button.disabled||!entry||!changedCheck())return false;
    const output=$('act1-load-status');
    button.disabled=true;
    output.textContent=`${entry.title}을 불러오는 중…`;
    loadAct1(entry,output).catch(error=>{
      if(!dialog.open||!output.isConnected)return;
      button.disabled=false;
      output.textContent=error.message;
    });
    return false;
  },'사본 열기');
}
async function loadAct1(entry,output) {
  const response=await fetch(entry.source,{cache:'no-cache'});
  if(!response.ok)throw Error(`${entry.title} 지도를 불러오지 못했습니다.`);
  const raw=await response.text();
  if(!dialog.open||!output.isConnected)return;
  const source=readSource(raw);
  setMap(source);
  dialog.close();
  notice(source.mapType==='scenery'?'타이틀 원천 지도를 열었습니다. 파일 → 저장에서 final.hmap.json으로 저장하세요.':
    `${entry.stage}장 · ${entry.title} 편집용 사본을 열었습니다.`);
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
  if(pointer)finishPointer(undefined);
  finishQueued();
  const json=serializeCteMap(map),revision=history.revision,filename=map.mapType==='scenery'?'final.hmap.json':map.mapId+'.hmap.json';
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
    if(!actor||!actor.teams.includes(row.team??actor.team))throw Error(`${row.id} · 유닛과 소속을 다시 선택하세요.`);
  }
  return result;
}
function openDssPreview(){
  const scenery=strictCompile();
  const defaults=map.environment.dss;
  const controls=Object.entries(defaults.cameras).map(([name,pose])=>{
    const vector=(key,label)=>['X','높이','Y'].map((axis,i)=>
      number(name+key+i,label+' '+axis,pose[key][i],'step=".01"')).join('');
    return `<details><summary>${name==='landscape'?'가로':'세로'} 카메라</summary>`+
      vector('eye','눈')+vector('target','초점')+number(name+'fov','시야각 °',pose.fov,'min="15" max="100" step=".1"')+'</details>';
  }).join('');
  const read=data=>{
    const cameras=Object.fromEntries(Object.keys(defaults.cameras).map(name=>{
      const coordinates=kind=>[0,1,2].map(i=>+data.get(name+kind+i));
      return [name,{eye:coordinates('eye'),target:coordinates('target'),fov:+data.get(name+'fov')}];
    }));
    const look={...defaults.look,preset:data.get('light'),exposure:+data.get('exposure')};
    return {...map,environment:{...map.environment,dss:{...defaults,cameras,look}}};
  };
  showDialog('타이틀 연출 미리보기',`<div class="dss-preview">
      <select name="framing" aria-label="미리보기 화면 방향"><option value="landscape">가로</option><option value="portrait">세로</option></select>
      <button type="button" data-dialog-preview>미리보기 갱신</button>
      <div id="dss-preview-frame"></div><output id="dss-preview-status" role="status"></output>
    </div>`+controls+menuSelect('light','시간대',lightPresets.filter(([key])=>key),defaults.look.preset)+
    number('exposure','노출',defaults.look.exposure,'min=".1" max="3" step=".01"'),data=>{
    const next=read(data);
    dssScenery(next,scenery);
    return edit('연출 카메라와 조명',()=>{map.environment=next.environment;});
  });
  async function preview(){
    closeDssPreview?.();
    const controller=new AbortController();
    let raf,scene;
    closeDssPreview=()=>{controller.abort();cancelAnimationFrame(raf);scene?.dispose();};
    const host=$('dss-preview-frame'),status=$('dss-preview-status');
    const canvas=document.createElement('canvas'),data=new FormData(form);
    canvas.dataset.framing=data.get('framing');
    canvas.setAttribute('aria-label','타이틀 3D 카메라');
    host.replaceChildren(canvas);status.textContent='풍경을 준비하고 있습니다.';
    try{
      const packet=dssScenery(read(data),scenery);
      const {createDssView}=await import('../src/dss-view.mjs');
      scene=await createDssView(titleScene,packet,canvas,controller.signal);
      if(controller.signal.aborted){scene.dispose();return;}
      let width=0,height=0;
      const start=performance.now();
      function render(now){
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if(w&&h){
          if(w!==width||h!==height){width=w;height=h;scene.resize(w,h,1);}
          scene.draw((now-start)/1000);
        }
        raf=requestAnimationFrame(render);
      }
      render(start);status.textContent='';
    }catch(error){
      if(!controller.signal.aborted)status.textContent=error.message;
    }
  }
  dialogAction=preview;
  dialogUpdate=e=>{if(e.target.name==='framing')preview();};
  preview();
}
async function campaignBehaviors(){
  if(pointer)finishPointer(undefined);
  finishQueued();
  const source=map,stage=campaignMapStage(source);
  if(stage===null){notice('파일 → 1막 지도 열기에서 캠페인 지도를 여세요.',true);return;}
  try{
    const input=await readEditorCampaign(stage);
    if(source!==map)return;
    const m=input.manifest,rows=combatSites(m),values=source.campaign.behaviors??{};
    const choice=(key,name,items)=>menuSelect(key,name,[['','기본값'],...items],'');
    const ids=keys=>Array.from(new Set(keys),key=>[key,key]);
    const fields=menuSelect('actor','배치',rows.map(([id,s])=>[id,(m.spawnSites[id]?'증원 ':'')+id+' · '+(s.kind??s.role)]),rows[0][0])+
      choice('mission','임무',Object.entries(missions))+choice('mind','습성',Object.entries(minds))+
      choice('anchor','영역 중심',ids([...Object.keys(m.anchors),...Object.keys(m.actorSites)]))+
      number('radius','거리 (m) · 비우면 기본값','','min="1" max="60" step="any"')+
      choice('target','호위·목적 대상',ids([...Object.keys(m.actorSites),...Object.keys(m.placements)]))+
      textInput('alarm','경보 무리','')+choice('trigger','대기 해제',Object.entries(triggers))+
      textInput('flag','사건 깃발','')+choice('after','대기 해제 후',Object.entries(missions).filter(([k])=>k!=='wait'));
    const keys=['mission','mind','anchor','radius','target','alarm','trigger','flag','after'];
    const refresh=()=>{
      for(const k of ['radius','flag','alarm'])form.elements[k].required=false;
      const row=values[form.elements.actor.value];
      for(const k of keys)form.elements[k].value=row?.[k]??'';
    };
    showDialog('배치 임무',fields,data=>{
      const id=data.get('actor'),behaviors={...values},row={};
      for(const k of keys){
        const value=data.get(k)?.trim();
        if(value)row[k]=k==='radius'?Number(value):value;
      }
      if(Object.keys(row).length)behaviors[id]=row;else delete behaviors[id];
      const campaign={...source.campaign,behaviors};
      if(!Object.keys(behaviors).length)delete campaign.behaviors;
      bindCampaignPacket(packet,{...source,campaign},m,input.rules,{checkRest:false,collision:packet.editorCollision});
      edit('배치 임무',()=>{map.campaign=campaign;});
    },'임무 적용');
    dialogUpdate=event=>{if(event.target.name==='actor')refresh();};
    refresh();
  }catch(error){notice(error.message,true);}
}
async function campaignGoals(){
  if(pointer)finishPointer(undefined);
  finishQueued();
  const source=map,stage=campaignMapStage(source);
  if(stage===null){notice('파일 → 1막 지도 열기에서 캠페인 지도를 여세요.',true);return;}
  try{
    const input=await readEditorCampaign(stage);
    if(source!==map)return;
    const placementPacket=packet;
    const editable=editableQuestTargets(input.rules);
    const editArrival=input.rules.contract.objective==='arrival';
    const goal=source.campaign?.goal;
    const locations=source.locations.filter(row=>row.name.trim());
    const fallback=state.hover??{x:packet.cte.playBounds[0]+1,y:packet.cte.playBounds[1]+1};
    const pos=location=>location?{x:location.rect.x+location.rect.width/2,y:location.rect.y+location.rect.height/2}:fallback;
    const fields=editArrival
      ?'<p>도착 목표를 추가하면 증언 이후의 도착 판정이 이 위치를 사용합니다.</p>'+
        menuSelect('questType','목표 종류',[['arrival','도착']], 'arrival')+
        textInput('questId','목표 ID',goal?.id??'arrival-point')
      :editable.length?menuSelect('questActor','목표 종류 · 실제 대상',editable.map(row=>[row.id,row.type+' · '+row.name]),editable[0].id):'';
    const first=goal?.target??source.campaign?.questSites?.[editable[0]?.id]??'';
    const site=locations.find(row=>row.id===first);
    const options=[['','새 위치'],...locations.map(row=>[row.id,row.name+' · '+row.id])];
    const formFields=fields?fields+menuSelect('questLocation','판정 위치',options,first)+
      textInput('questName','위치 이름',site?.name??'')+
      number('questX','중심 X (m)',pos(site).x,'step="any"')+
      number('questY','중심 Y (m)',pos(site).y,'step="any"')+
      '<button type="button" data-dialog-preview>현재 입력의 자동 안내 보기</button>':'';
    const inspect=candidate=>{
      const {campaign,map:field}=bindCampaignPacket(placementPacket,candidate,input.manifest,input.rules,{checkRest:false,collision:placementPacket.editorCollision});
      const items=campaign.questPlan.map(group=>group.map(step=>{
        const target=step.target??step.ref?.id;
        const socket=field.placements[target]??target;
        const site=field.actorSites[target]??field.anchors[socket];
        const meters=site?' · '+fixed(site.x*candidate.grid.cellMeters+candidate.grid.origin[0])+
          ', '+fixed(site.y*candidate.grid.cellMeters+candidate.grid.origin[1])+
          ', 높이 '+fixed(site.z)+' m':'';
        return '<li><b>'+encode(step.title)+'</b> · '+encode(target??step.id)+encode(meters)+'<br>'+encode(step.condition)+'</li>';
      }).join('')).join('');
      return '<ol>'+items+'</ol>';
    };
    const candidate=data=>{
      const target=data.get('questLocation')||uniqueId(source,'quest-location');
      const name=data.get('questName').trim(),x=Number(data.get('questX')),y=Number(data.get('questY'));
      if(!name||!data.get('questX')||!data.get('questY')||!Number.isFinite(x)||!Number.isFinite(y))throw Error('판정 위치의 공개 이름과 중심 좌표를 입력하세요.');
      const old=locations.find(row=>row.id===target),width=old?.rect.width??1,height=old?.rect.height??1;
      const row={...old,id:target,name,note:old?.note??'',rect:{x:x-width/2,y:y-height/2,width,height}};
      const campaign=editArrival?{...source.campaign,goal:{id:data.get('questId').trim(),type:data.get('questType'),target}}:
        {...source.campaign,questSites:{...source.campaign?.questSites,[data.get('questActor')]:target}};
      return {...source,campaign,locations:[...source.locations.filter(r=>r.id!==target),row]};
    };
    let current;
    try{current=inspect(source);}catch(error){current='<p>'+encode(error.message)+'</p>';}
    showDialog('캠페인 목표',formFields+'<div id="quest-author-preview" aria-live="polite">'+current+'</div>',data=>{
      if(!fields)return;
      const next=candidate(data);
      inspect(next);
      edit('캠페인 목표',()=>{map.campaign=next.campaign;map.locations=next.locations;});
    },fields?'판정과 안내 적용':'닫기');
    dialogAction=()=>{
      const output=$('quest-author-preview');
      try{output.innerHTML=inspect(candidate(new FormData(form)));}
      catch(error){output.textContent=error.message;}
    };
    dialogUpdate=e=>{
      const select=form.elements.questLocation;
      if(e.target.name==='questActor')select.value=source.campaign?.questSites?.[e.target.value]??'';
      if(e.target!==select&&e.target.name!=='questActor')return;
      const row=locations.find(loc=>loc.id===select.value),point=pos(row);
      form.elements.questName.value=row?.name??'';
      form.elements.questX.value=point.x;form.elements.questY.value=point.y;
    };
  }catch(error){notice(error.message,true);}
}
function openPlaytest(terrainOnly=false) {
  if(pointer)finishPointer(undefined);
  finishQueued();
  try{
    if(map.mapType==='scenery'){openDssPreview();return;}
    const mode=!terrainOnly&&campaignMapStage(map)!==null?'campaign':'terrain';
    if(mode==='terrain'){
      strictCompile();
      if(!map.entities.some(row=>row.kind==='unit'&&cteActor(row)?.cls&&(row.team??cteActor(row)?.team)==='player'))
        throw Error('플레이테스트를 시작하려면 아군 동행을 하나 이상 배치하세요.');
    }
    sessionStorage.setItem(playKey,JSON.stringify(map));
    sessionStorage.setItem(cteEditorModeKey,mode);
    $('play-status').textContent=mode==='campaign'?'캠페인 판정과 전장을 준비하는 중…':'지형 전장을 준비하는 중…';
    $('playtest').hidden=false;
    const playUrl=new URL('./playtest.html',location.href);
    const look=map.environment?.look??map.environment?.lighting;
    if(typeof look==='string'&&look)playUrl.searchParams.set('look',look);
    const weather=map.environment?.previewWeather;
    if(weatherOptions.some(([id])=>id===weather))playUrl.searchParams.set('weather',weather);
    $('test-game').src=playUrl;
  }catch(error){notice(error.message,true);}
}
function closePlaytest() {
  $('playtest').hidden=true;
  $('test-game').removeAttribute('src');
  sessionStorage.removeItem(playKey);
  sessionStorage.removeItem(cteEditorModeKey);
  world.focus({preventScroll:true});
  notice('편집 상태로 돌아왔습니다.');
}
function optionDialog() {
  const look=map.environment?.look??map.environment?.lighting??'';
  const looks=lightPresets.some(([id])=>id===look)?lightPresets:[...lightPresets,[look,String(look)]];
  const weather=map.environment?.previewWeather??'';
  const previewWeather=map.mapType==='scenery'?'':menuSelect('weather','F5 날씨',[
    ['','전장 기본'],...weatherOptions,
  ],weather);
  showDialog('지도 속성',textInput('title','이름',title())+textInput('id','지도 ID',map.mapId)+
    menuSelect('look','조명',looks,look)+previewWeather,data=>edit('지도 속성',()=>{
    const id=data.get('id');
    if(!/^[a-z0-9][a-z0-9-]*$/.test(id))throw Error('지도 ID는 소문자, 숫자, 하이픈으로 작성하세요.');
    if(id!==map.mapId&&campaignMapStage(map)!==null)map.campaign={...map.campaign,mode:'campaign'};
    map.mapId=id;
    map.environment={...map.environment,title:data.get('title')};
    const nextLook=data.get('look');
    if(nextLook!==look){
      if(nextLook)map.environment.look=nextLook;
      else {delete map.environment.look;delete map.environment.lighting;}
    }
    if(data.has('weather')){
      const nextWeather=data.get('weather');
      if(nextWeather)map.environment.previewWeather=nextWeather;
      else delete map.environment.previewWeather;
    }
  }));
}

function hydrologyDialog() {
  if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}
  finishQueued();
  const current=map.hydrology,legacy=map.structures.filter(row=>row.kind==='waterfall').length;
  let candidate;
  showDialog('자동 수계 설정',
    checkbox('enabled','지형 기반 자동 흐름',autoHydrology())+
    checkbox('autoBasins','물을 받는 분지에 새 수역 생성',current?.autoBasins!==false)+
    menuSelect('flowVersion','흐르는 물 가장자리',[['1','기존 CTE1.8'],['2','곡선 물가 (CTE1.9)']],
      String(autoHydrology()?current.flowVersion??1:current?.flowVersion??2))+
    (current?.drainedBasins?.length?checkbox('restoreBasins','배수한 하류 수역을 다시 생성하도록 허용'):'')+
    '<p>상류 둑을 낮추면 지형에 맞춰 계류와 폭포가 생깁니다. 수위와 지면 높이는 편집한 값으로 유지됩니다.</p>'+
    (legacy?`<p>기존 수동 폭포 ${legacy}개의 데이터와 참조를 보존합니다.</p>`:'')+
    '<button type="button" data-dialog-preview="hydrology">3D 미리보기</button>'+
    '<output id="hydrology-preview-summary" class="dialog-info" aria-live="polite"></output><ul id="hydrology-preview-issues"></ul>',
    ()=>candidate?edit('자동 수계 설정',()=>candidate,{resolveHydrology:true}):false);
  dialog.classList.add('map-preview-dialog');
  const confirm=$('dialog-confirm'),summary=$('hydrology-preview-summary'),diagnostics=$('hydrology-preview-issues');
  function sync() {
    const enabled=form.elements.enabled.checked;
    form.elements.autoBasins.disabled=!enabled;
    form.elements.flowVersion.disabled=!enabled;
    if(form.elements.restoreBasins)form.elements.restoreBasins.disabled=!enabled;
    candidate=null;confirm.disabled=true;
    summary.textContent='';diagnostics.replaceChildren();
    resetDialogTerrain();
  }
  dialogUpdate=sync;
  dialogAction=()=>{
    const data=new FormData(form),next={...map};
    if(data.has('enabled')){
      next.hydrology={...current,mode:'auto',autoBasins:data.has('autoBasins')};
      if(data.get('flowVersion')==='2')next.hydrology.flowVersion=2;
      else delete next.hydrology.flowVersion;
      if(data.has('restoreBasins'))delete next.hydrology.drainedBasins;
    }else if(current)next.hydrology={...current,mode:'legacy'};
    try{
      const started=performance.now(),draft=buildCtePacket(next,catalog,{draft:true});
      showTerrainPreview(next,'hydrology',started,draft);
      summary.textContent=draft.hydrology?hydrologySummary(hydrologyReport(draft)):'구판 수계 · 미리보기';
      const messages=new Set([...draft.diagnostics,...draft.hydrology?.diagnostics??[]].map(row=>row.message));
      diagnostics.replaceChildren(...[...messages].map(message=>Object.assign(document.createElement('li'),{textContent:message})));
      candidate=next;confirm.disabled=false;
    }catch(error){summary.textContent=error.message;}
  };
  sync();
}

function boundsImpact(source) {
  const draft=buildCtePacket(source,catalog,{draft:true}),{playBounds:b}=cteBounds(source);
  const contains=(x,y)=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3];
  const affected=draft.diagnostics.filter(issue=>!issues.some(old=>old.id===issue.id&&old.message===issue.message));
  const locations=source.locations.filter(({rect:r})=>!contains(r.x,r.y)||!contains(r.x+r.width,r.y+r.height));
  const connectors=source.structures.filter(row=>row.start&&row.end&&(!contains(...row.start)||!contains(...row.end)));
  return [affected.length?`배치 확인 ${affected.map(row=>row.id??row.message).join(', ')}`:'',
    locations.length?`영역 밖 위치 ${locations.map(row=>row.id).join(', ')}`:'',
    connectors.length?`영역 밖 연결 ${connectors.map(row=>row.id).join(', ')}`:''].filter(Boolean).join(' · ');
}
function boundsDialog() {
  finishQueued();
  const {terrainBounds,playBounds,cameraBounds,cameraExplicit}=cteBounds(map);
  const labels=['왼쪽 X','위쪽 Y','오른쪽 X','아래쪽 Y'];
  const names=['left','top','right','bottom'];
  const cameras=names.map(name=>'camera'+name[0].toUpperCase()+name.slice(1));
  const fields=(ids,box)=>ids.map((id,i)=>number(id,labels[i]+' m',fixed(box[i],4),'step="any"')).join('');
  const forData=data=>setMapBounds(map,{playBounds:names.map(name=>+data.get(name)),
    cameraBounds:data.get('cameraMode')==='manual'?cameras.map(name=>+data.get(name)):null});
  const publish=()=>{
    if(!form.reportValidity())return false;
    try{
      const candidate=forData(new FormData(form)),{playBounds:b}=cteBounds(candidate);
      boundsPreview=candidate;updateOverlay();queueMinimap();
      const [l,t,r,d]=terrainBounds,share=(b[2]-b[0])*(b[3]-b[1])/((r-l)*(d-t));
      $('bounds-summary').textContent=`플레이 ${fixed(b[2]-b[0])} × ${fixed(b[3]-b[1])} m · ${fixed(100*share,1)}%`;
      $('bounds-impact').textContent=boundsImpact(candidate);
      return true;
    }catch(error){$('bounds-impact').textContent=error.message;return false;}
  };
  showDialog('맵 영역 설정',`<p class="dialog-info">실제 지형 ${fixed(terrainBounds[2]-terrainBounds[0])} × ${fixed(terrainBounds[3]-terrainBounds[1])} m</p>`+
    fields(names,playBounds)+menuSelect('cameraMode','카메라 중심',[['auto','플레이 영역과 같게'],['manual','직접 지정']],cameraExplicit?'manual':'auto')+
    `<div class="workflow-settings" id="camera-fields">${fields(cameras,cameraBounds)}</div>`+
    '<output id="bounds-summary" class="dialog-info"></output><p id="bounds-impact" class="warning"></p>'+
    '<div class="palette-row"><button type="button" data-dialog-preview="bounds">미리보기</button><button type="button" data-action="drawBounds">지도에서 그리기</button></div>',data=>{
      const candidate=forData(data);return edit('맵 영역 변경',()=>candidate);
    });
  dialog.classList.add('map-preview-dialog');
  dialogUpdate=()=>{
    const manual=form.elements.cameraMode.value==='manual';
    $('camera-fields').hidden=!manual;
    for(const name of cameras)form.elements[name].disabled=!manual;
    if(boundsPreview){boundsPreview=null;updateOverlay();queueMinimap();}
  };
  dialogAction=()=>publish();
  dialogUpdate();publish();
}
function drawBounds() {
  if(dialog.open&&!boundsPreview&&dialogAction?.()===false)return;
  const candidate=boundsPreview??map;
  if(dialog.open)dialog.close();
  if(state.layer!=='terrain')selectLayer('terrain');
  state.mode='paint';
  state.workflow={type:'bounds',candidate,kind:'play',impact:boundsImpact(candidate)};
  renderWorkflow();updateOverlay();queueMinimap();
}
function applyBounds() {
  const work=state.workflow;
  if(work?.type!=='bounds'||!selectable())return;
  const {playBounds,cameraBounds,cameraExplicit}=cteBounds(work.candidate);
  const next=setMapBounds(map,{playBounds,cameraBounds:cameraExplicit?cameraBounds:null});
  resetWorkflow();edit('맵 영역 변경',()=>next);
}
function setBoundsGesture(kind) {
  const work=state.workflow;
  if(work?.type!=='bounds')return;
  work.kind=kind;
  if(kind==='camera'){
    const {cameraBounds}=cteBounds(work.candidate);
    work.candidate=setMapBounds(work.candidate,{cameraBounds});
  }
  renderWorkflow();updateOverlay();queueMinimap();
}
function showTerrainPreview(next,tool,started=performance.now(),draft=buildCtePacket(next,catalog,{draft:true})) {
  dialogPreview??=view.cameraPose();
  view.setMap(next,draft);
  previewSamples.push({tool,width:next.grid.width,height:next.grid.height,ms:performance.now()-started});
  if(previewSamples.length>80)previewSamples.shift();
  return draft.diagnostics;
}
function resetDialogTerrain() {
  if(!dialogPreview)return;
  const pose=dialogPreview;
  dialogPreview=null;
  if(pendingFrame)finishQueued();else restoreViewport();
  view.restoreCamera(pose);
  view.section(state.sectionEnabled?state.sectionZ:null);
}
function resizeDialog() {
  if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}
  finishQueued();
  let preview,inputs;
  const seed=map.authoring?.randomSurface?.seed??17;
  const compute=(data,generate=false)=>{
    const {width,height,cellMeters}=readMetricGrid(data),size=[width,height,data.get('anchor')];
    const mode=cellMeters!==map.grid.cellMeters?'fit':data.get('extend');
    const options={expandPlayBounds:data.has('expandPlayBounds'),cellMeters};
    if(generate&&mode!=='initial'&&mode!=='fit')options.extend={preset:mode,seed,material:data.get('extendMaterial')};
    const reset=data.has('resetPlayBounds'),key=JSON.stringify([size,mode,options,reset]);
    if(inputs!==key){
      const original=mode==='fit'?fitMapSize(map,...size,options):resizeMap(map,...size,options);
      preview=reset&&original.playBoundsChange.requiresReset?resizeMap(map,...size,{...options,playBounds:original.newBounds}):original;
      preview.playBoundsResetAvailable=original.playBoundsChange.requiresReset;
      inputs=key;
    }
    return preview;
  };
  const {width,height,cellMeters}=map.grid;
  showDialog('지도 크기 변경',`<div class="metric-fields">
    ${number('width','가로 m',fixed(width*cellMeters,6),'min="1.6" max="2048" step="any"')}
    ${number('height','세로 m',fixed(height*cellMeters,6),'min="1.6" max="2048" step="any"')}
    ${number('cell','격자 m',cellMeters,'min=".4" max="8" step="any"')}</div>`+
    menuSelect('anchor','고정할 위치',RESIZE_ANCHORS,'center')+
    menuSelect('extend','새 지형',[['auto','주변 자연 확장'],['initial','초기값으로 채우기'],['fit','전체 지도 늘이기 · 줄이기'],...surfacePresets],'auto')+
    menuSelect('extendMaterial','새 셀 재질',[['adjacent','인접 재질'],['initial','초기 재질']],'adjacent')+
    checkbox('expandPlayBounds','플레이 영역도 확장')+
    `<div id="resize-reset-play" hidden>${checkbox('resetPlayBounds','새 전체 지형을 플레이 영역으로 지정')}</div>`+
    '<output id="resize-summary" class="dialog-info"></output><ul id="resize-impacts"></ul><button type="button" data-dialog-preview="resize">3D 미리보기</button>',data=>{
      const next=compute(data,true);
      if(next.playBoundsChange?.requiresReset)throw Error('새 경계와 플레이 영역이 겹치지 않습니다. 크기나 기준점을 바꿔 주세요.');
      return edit('지도 크기 변경',()=>{
        state.selected.clear();state.rect=null;state.connector=null;dialogPreview=null;
        notice(next.removed.length?'표시한 경계와 배치 변경을 적용했습니다.':'지도 크기를 변경했습니다.');
        return next.map;
      });
    });
  dialog.classList.add('map-preview-dialog');
  const update=(generated=false)=>{
    const output=$('resize-summary'),list=$('resize-impacts');
    const resampling=form.elements.cell.valueAsNumber!==map.grid.cellMeters;
    form.elements.extend.disabled=resampling;
    form.elements.extendMaterial.disabled=resampling||form.elements.extend.value==='fit';
    if(!form.checkValidity()){
      output.textContent='지도 크기와 격자 간격을 확인하세요.';list.replaceChildren();view.setOverlay({resizePreview:null});return;
    }
    try{
      const data=new FormData(form);
      if(resampling&&!generated){
        const {width,height,cellMeters}=readMetricGrid(data);
        $('resize-reset-play').hidden=true;
        form.elements.resetPlayBounds.disabled=true;
        output.textContent=`${fixed(width*cellMeters)} × ${fixed(height*cellMeters)} m · ${width} × ${height}칸 · 전체 지형 보간`;
        list.replaceChildren();view.setOverlay({resizePreview:null});return;
      }
      const start=performance.now(),next=compute(data,generated);
      const {oldBounds,newBounds,removedCells,changes}=next;
      const rect=box=>`(${fixed(box[0])}, ${fixed(box[1])}) – (${fixed(box[2])}, ${fixed(box[3])})`;
      const change=next.playBoundsChange;
      $('resize-reset-play').hidden=!next.playBoundsResetAvailable;
      form.elements.resetPlayBounds.disabled=!next.playBoundsResetAvailable;
      const resizedPlay=cteBounds(next.map).playBounds;
      const {width,height,cellMeters}=next.map.grid;
      output.textContent=`${fixed(width*cellMeters)} × ${fixed(height*cellMeters)} m · ${width} × ${height}칸`+
        (resampling?' · 전체 지형 보간':removedCells?` · 잘리는 셀 ${removedCells}개`:'');
      const category={entities:'배치',locations:'위치',water:'수역',structures:'연결로'},result={removed:'삭제',cropped:'일부 잘림',seed:'시작점 재지정'};
      const playLine=change?.requiresReset?'기존 플레이 영역이 완전히 잘립니다. 새 범위에 전체 지형을 지정하거나 크기·기준점을 바꿉니다.':`플레이 영역 ${rect(resizedPlay)} m`;
      list.innerHTML=`<li>${encode(playLine)}</li>`+
        (next.warnings??[]).map(message=>`<li>${encode(message)}</li>`).join('')+Object.entries(changes).flatMap(([kind,rows])=>rows.map(row=>`<li>${category[kind]} ${encode(row.id)} · ${result[row.kind]}</li>`)).join('');
      view.setOverlay({resizePreview:{oldBounds,newBounds,initialHeight:map.authoring?.initialHeight??0}});
      if(generated&&!change?.requiresReset){
        const warnings=showTerrainPreview(next.map,'resize',start);
        if(warnings.length)list.append(Object.assign(document.createElement('li'),{textContent:`배치·수계 검사 ${warnings.length}건`}));
        boundsPreview=next.map;updateOverlay();queueMinimap();
      }
    }catch(error){output.textContent=error.message;list.replaceChildren();view.setOverlay({resizePreview:null});}
  };
  dialogUpdate=()=>{resetDialogTerrain();boundsPreview=null;update(false);updateOverlay();queueMinimap();};
  dialogAction=()=>update(true);
  update();
}

function randomSurface(exterior=false) {
  if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}
  finishQueued();
  const area=state.layer==='terrain'?state.rect:null;
  const current=map.authoring?.randomSurface??{};
  const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  const scopes=[['all','지도 전체'],...(area?[['selection','현재 선택 영역']]:[])];
  const read=data=>({preset:data.get('preset'),mode:exterior?'exterior':data.get('mode'),range:optionalNumber(data,'range'),
    base:optionalNumber(data,'base'),correlation:optionalNumber(data,'correlation'),detail:optionalNumber(data,'detail'),
    direction:optionalNumber(data,'direction'),sharpness:optionalNumber(data,'sharpness'),seed:+data.get('seed'),rect:data.get('scope')==='selection'?area:undefined});
  let preview,previewKey;
  const compute=data=>{
    const options=read(data),key=JSON.stringify([options,data.get('margin'),data.get('extendMaterial')]);
    if(previewKey===key)return preview;
    if(options.mode==='context'&&!options.rect)throw Error('주변 맞춤은 먼저 지형 영역을 선택해야 합니다.');
    if(exterior){
      const margin=+data.get('margin');
      if(margin){
        preview=resizeMap(map,map.grid.width+2*margin,map.grid.height+2*margin,'center',{
          extend:{...options,material:data.get('extendMaterial')}}).map;
      }else preview=map;
      preview=contextTerrain(preview,options);
    }else if(['context','naturalize'].includes(options.mode))preview=contextTerrain(map,options);
    else{
      const preset=options.preset==='auto'?'rolling':options.preset;
      const defaults=TERRAIN_PRESETS.find(row=>row.id===preset);
      preview=generateTerrain(map,{...options,preset,range:options.range??defaults.range,
        correlation:options.correlation??defaults.correlation,detail:options.detail??defaults.detail,
        base:options.base??map.authoring?.initialHeight??0,direction:options.direction??defaults.direction});
    }
    previewKey=key;
    return preview;
  };
  const optional=(key,label,value,extra='')=>number(key,label,value??'',extra).replace(' required','');
  const caption=exterior?'외곽 지형 생성':'랜덤 지형';
  showDialog(caption,menuSelect('preset','유형',[['auto','자동'],...surfacePresets],exterior?'auto':current.preset??'rolling')+
    (exterior?number('margin','사방 확장 셀',0,'min="0" max="126" step="1"')+
      menuSelect('extendMaterial','새 셀 재질',[['adjacent','인접 재질'],['initial','초기 재질']],'adjacent')+
      '<p class="tool-help">플레이 영역과 경계는 유지합니다. 기존 외곽도 다시 조형합니다.</p>':
      menuSelect('scope','범위',scopes,area?'selection':'all')+
      menuSelect('mode','높이 적용',[['replace','새 형상 · 대체'],['add','새 형상 · 추가'],['context','주변 맞춤'],['naturalize','기존 형상 다듬기']],
        ['replace','add','context','naturalize'].includes(current.mode)?current.mode:'replace'))+
    number('seed','Seed',current.seed??seed(),'min="0" max="4294967295" step="1"')+
    `<details class="advanced"><summary>고급 설정</summary>${optional('range','전체 고도차 m',exterior?undefined:current.range,'min="0" max="500" step="any"')+
    optional('base','기준 절대고도 m',exterior?undefined:current.base,'min="-100000" max="100000" step="any"')+
    optional('correlation','상관 길이 m',exterior?undefined:current.correlation,'min=".4" max="500" step="any"')+
    optional('detail','세부 굴곡 %',exterior?undefined:current.detail,'min="0" max="100" step="any"')+
    optional('direction','방향 °',current.direction,'min="-360" max="360" step="any"')+
    optional('sharpness','능선 선명도 %',current.sharpness,'min="0" max="100" step="any"')}</details>`+
    '<div class="palette-row"><button type="button" data-dialog-preview="terrain">3D 미리보기</button><button type="button" data-dialog-reroll>다시 뽑기</button></div><output id="terrain-preview-result" aria-live="polite"></output>',data=>
      edit(caption,()=>{const result=compute(data);notice(caption+'을 적용했습니다.');return result;}));
  dialog.classList.add('map-preview-dialog');
  dialogAction=button=>{
    if(button.hasAttribute('data-dialog-reroll'))form.elements.seed.value=seed();
    if(!form.reportValidity())return;
    const result=$('terrain-preview-result'),start=performance.now();
    try{
      const warnings=showTerrainPreview(compute(new FormData(form)),exterior?'exterior':'terrain',start);
      result.textContent=warnings.length?`미리보기 · 배치·수계 검사 ${warnings.length}건`:'미리보기 · 적용 전';
    }catch(error){result.textContent=error.message;}
  };
  dialogUpdate=e=>{
    resetDialogTerrain();
    const field=e?.target.name;
    if(field==='mode'&&['context','naturalize'].includes(e.target.value))form.elements.preset.value='auto';
    if(field==='preset'||field==='mode'&&['context','naturalize'].includes(e.target.value)){
      const row=TERRAIN_PRESETS.find(item=>item.id===form.elements.preset.value);
      for(const name of ['range','correlation','detail','direction','sharpness'])form.elements[name].value=row?.[name]??'';
    }
    $('terrain-preview-result').textContent='';
  };
}

function presetGallery() {
  const cards=TERRAIN_PRESETS.map(row=>`<button type="button" class="preset-card" data-preset-load="${row.id}">
    <img src="${encode(row.thumbnail)}" alt="" width="160" height="100"><strong>${encode(row.name)}</strong>
    <small>${encode(row.description)} · ${row.range} m</small></button>`).join('');
  showDialog('지형 프리셋',`<div class="preset-gallery">${cards}</div>`,()=>true,'닫기');
  dialog.classList.add('gallery-dialog');
}
async function loadPreset(id) {
  const preset=TERRAIN_PRESETS.find(row=>row.id===id);
  if(!preset||!changedCheck())return;
  const response=await fetch(new URL(preset.sample,import.meta.url));
  if(!response.ok)throw Error('프리셋 원본을 불러올 수 없습니다.');
  const source=readSource(await response.text());
  dialog.close();setMap(source);notice(`${preset.name} 예제를 열었습니다.`);
}
function storeStamps(stamps) {
  localStorage.setItem(stampKey,writeStampLibrary(stamps));
  stampLibrary=stamps;
}
function saveStamp() {
  if(state.layer!=='terrain'||!state.rect){notice('먼저 복사할 지형을 선택하세요.',true);return;}
  const rect={...state.rect};
  showDialog('선택을 스탬프로 저장',textInput('name','이름','지형 스탬프')+
    checkbox('includeWater','수역과 폭포도 포함')+checkbox('includeVegetation','자연물도 포함'),data=>{
      const stamp=createTerrainStamp(map,rect,{name:data.get('name'),includeWater:data.has('includeWater'),includeVegetation:data.has('includeVegetation')});
      storeStamps([...stampLibrary,stamp]);
      notice(stamp.warnings?.length?stamp.warnings.join(' · '):'스탬프를 라이브러리에 저장했습니다.');
    },'저장');
}
function openStampLibrary() {
  const cards=stampLibrary.map(row=>`<button type="button" data-stamp-id="${encode(row.id)}" class="preset-card">
    <img src="${encode(row.thumbnail)}" alt="" width="160" height="100"><strong>${encode(row.name)}</strong>
    <small>${row.width} × ${row.height}셀 · 기준 ${fixed(row.baseHeight)} m</small></button>`).join('');
  showDialog('지형 스탬프',`${cards?`<div class="preset-gallery">${cards}</div>`:'<p>지형을 선택한 뒤 스탬프로 저장하세요.</p>'}
    <div class="palette-row"><button type="button" data-dialog-library="export" ${cards?'':'disabled'}>JSON 다운로드</button>
      <button type="button" data-dialog-library="import">JSON 가져오기</button></div><input type="file" id="stamp-file" hidden accept=".json,application/json">`,()=>true,'닫기');
  dialog.classList.add('gallery-dialog');
  dialogAction=button=>{
    if(button.dataset.dialogLibrary==='export')download(writeStampLibrary(stampLibrary),'honro-stamps.json');
    else $('stamp-file').click();
  };
  $('stamp-file').addEventListener('change',async e=>{
    try{
      const [file]=e.target.files;
      if(!file)return;
      const imported=readStampLibrary(await file.text());
      storeStamps([...new Map([...stampLibrary,...imported].map(row=>[row.id,row])).values()]);
      openStampLibrary();
    }catch(error){notice(error.message,true);}
  },{once:true});
}
function stampDialog(stamp,initial={}) {
  if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}
  finishQueued();
  const start=state.rect??{x:state.hover?.cellX??0,y:state.hover?.cellY??0};
  const sourceHasWater=Boolean(stamp.source?.water.length);
  const sourceHasVegetation=Boolean(stamp.source?.entities.length);
  const settings={x:Math.min(start.x,Math.max(0,map.grid.width-stamp.width)),y:Math.min(start.y,Math.max(0,map.grid.height-stamp.height)),
    rotation:'0',scale:'1',heightMode:'relative',zOffset:0,feather:2,includeWater:sourceHasWater,
    includeVegetation:sourceHasVegetation,...initial};
  const options=data=>({x:+data.get('x'),y:+data.get('y'),rotation:+data.get('rotation'),scale:+data.get('scale'),
    flipX:data.has('flipX'),flipY:data.has('flipY'),heightMode:data.get('heightMode'),zOffset:+data.get('zOffset'),
    feather:+data.get('feather'),includeWater:data.has('includeWater'),includeVegetation:data.has('includeVegetation')});
  let latest,key;
  const compute=data=>{
    const next=options(data),signature=JSON.stringify(next);
    if(signature!==key){latest=previewTerrainStamp(map,stamp,next);key=signature;}
    return latest;
  };
  showDialog('스탬프 배치',`<p class="dialog-info">${encode(stamp.name)} · ${stamp.width} × ${stamp.height}셀</p>`+
    number('x','왼쪽 X 셀',settings.x,'min="0" step="1"')+number('y','위쪽 Y 셀',settings.y,'min="0" step="1"')+
    menuSelect('rotation','회전',[['0','0°'],['90','90°'],['180','180°'],['270','270°']],String(settings.rotation))+
    `<div class="palette-row">${checkbox('flipX','좌우 반전',settings.flipX)}${checkbox('flipY','상하 반전',settings.flipY)}</div>`+
    menuSelect('scale','배율',[['1','1×'],['2','2×']],String(settings.scale))+
    menuSelect('heightMode','높이',[['relative','배치 지면 기준'],['absolute','원본 절대고도']],settings.heightMode)+
    number('zOffset','높이 오프셋 m',settings.zOffset,'step="any"')+number('feather','가장자리 혼합 셀',settings.feather,'min="0" max="8" step="1"')+
    (sourceHasWater?checkbox('includeWater','수역과 폭포도 포함',settings.includeWater):'')+
    (sourceHasVegetation?checkbox('includeVegetation','자연물도 포함',settings.includeVegetation):'')+
    '<div class="palette-row"><button type="button" data-dialog-pick="stamp">지도에서 위치 지정</button><button type="button" data-dialog-preview="stamp">3D 미리보기</button></div><output id="stamp-result" class="dialog-info"></output>',data=>
      edit('스탬프 적용',()=>{const next=compute(data);notice('지형 스탬프를 적용했습니다.');return next.map;}));
  dialog.classList.add('map-preview-dialog');
  dialogAction=button=>{
    if(button.dataset.dialogPick){
      const current=options(new FormData(form));dialog.close();
      if(state.layer!=='terrain')selectLayer('terrain');
      state.mode='paint';
      state.workflow={type:'stamp',stamp,options:current};renderWorkflow();updateOverlay();return;
    }
    if(!form.reportValidity())return;
    const output=$('stamp-result'),started=performance.now();
    try{
      const result=compute(new FormData(form));
      const warnings=showTerrainPreview(result.map,'stamp',started);
      output.textContent=[`높이 이동 ${fixed(result.zOffset)} m`,...result.warnings,
        ...(warnings.length?[`배치·수계 검사 ${warnings.length}건`]:[])].join(' · ');
    }catch(error){output.textContent=error.message;}
  };
  dialogUpdate=()=>{resetDialogTerrain();$('stamp-result').textContent='';};
}
function surfaceDialog() {
  if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}
  finishQueued();
  const area=state.layer==='terrain'?state.rect:null;
  const scopes=[['all','지도 전체'],['exterior','플레이 영역 밖'],...(area?[['selection','현재 선택 영역']]:[])];
  let preview,key;
  const compute=data=>{
    const options={rect:area,scope:data.get('scope'),protection:data.get('protection'),slopeDegrees:+data.get('slopeDegrees'),
      shoreMeters:+data.get('shoreMeters'),transitionDegrees:+data.get('transitionDegrees'),seed:+data.get('seed')};
    const signature=JSON.stringify(options);
    if(key!==signature){preview=autoSurface(map,{...options,packet,catalog});key=signature;}
    return preview;
  };
  showDialog('자동 재질',menuSelect('scope','범위',scopes,area?'selection':'all')+
    menuSelect('protection','기존 재질',[['manual','수동 지정 보호'],['initial','초기 재질만 변경'],['replace','모두 대체']],'manual')+
    `<details class="advanced"><summary>경사·물가 설정</summary>${number('slopeDegrees','암반 기준 °',31,'min="5" max="80" step="any"')+
    number('shoreMeters','물가 거리 m',1.6,'min="0" max="32" step="any"')+
    number('transitionDegrees','전이 폭 °',6,'min="0" max="20" step="any"')+
    number('seed','Seed',17,'min="0" max="4294967295" step="1"')}</details>`+
    '<button type="button" data-dialog-preview="surface">3D 미리보기</button><output id="surface-result" class="dialog-info"></output>',data=>
      edit('자동 재질 적용',()=>{const result=compute(data);notice(`재질 ${result.changed}셀을 변경했습니다.`);return result.map;}));
  dialog.classList.add('map-preview-dialog');
  dialogAction=()=>{
    if(!form.reportValidity())return;
    const output=$('surface-result'),started=performance.now();
    try{
      const next=compute(new FormData(form)),warnings=showTerrainPreview(next.map,'surface',started);
      output.textContent=`변경 ${next.changed}셀 · 보호 ${next.protected}셀${warnings.length?` · 배치·수계 검사 ${warnings.length}건`:''}`;
    }catch(error){output.textContent=error.message;}
  };
  dialogUpdate=()=>{resetDialogTerrain();$('surface-result').textContent='';};
}
function placeEnvironment(){
  if(!selectable())return;
  resetWorkflow();finishQueued();
  const started=performance.now(),source=map,revision=history.revision;
  const {map:next,environment:{props,fences}}=previewDraftEnvironment(source,catalog);
  if(!props.length&&!fences.length){notice('비어 있는 생활 공간이 없습니다. 건물이나 장소 용도를 확인하세요.');return;}
  const locked=changedLockedDraftLayer(source,next);
  if(locked)throw Error(locked+' 계층의 잠금을 해제하세요.');
  const draft=buildCtePacket(next,catalog,{draft:true});
  if(draft.diagnostics.length)throw Error(draft.diagnostics[0].message);
  showDialog('생활 공간 미리보기',`<p>생활 소품 ${props.length}점 · 담장 ${fences.length}곳</p>
    <p>건물과 장소 용도를 바탕으로 빈 곳을 채웁니다. 이미 적용한 장소는 지워도 다시 채우지 않습니다.</p>`,()=>{
    if(source!==map||revision!==history.revision)throw Error('지도가 변경되었습니다. 다시 미리 보세요.');
    edit('생활 공간 채우기',()=>next);renderPalette();
  });
  dialog.classList.add('map-preview-dialog');
  showTerrainPreview(next,'environment',started,draft);
}
function beginBoundary(mode,id){
  if(!selectable())return;
  const fence=mode==='fence';
  const row=(fence?map.fences??[]:map.structures).find(r=>r.id===id);
  resetWorkflow();finishQueued();state.mode='paint';state.connector=null;
  const points=row?structuredClone(fence?row.points:[row.start,row.end]):[];
  const options=fence?{style:row?.style??'brush',curve:row?.curve??false,gaps:(row?.gaps??[]).map(p=>p.join('–')).join(', ')}:
    {style:row?row.style??'':state.bridgeStyle,width:row?.width??state.width,strength:row?.strength??state.strength};
  state.workflow={type:'guide',mode,points,options,row,selected:null,id:id??uniqueId(map,mode)};
  if(row)view.focus(...points[0]);
  world.focus({preventScroll:true});renderWorkflow();updateOverlay();
}
function boundaryPreview(work){
  const {points,options:o,mode,id}=work;
  const row={...work.row,id,style:o.style};
  if(mode==='fence'){
    const gaps=o.gaps.trim()?o.gaps.split(',').map(pair=>{
      const match=pair.trim().match(/^([0-9.]+)\s*[-–~]\s*([0-9.]+)$/);
      if(!match)throw Error('빈 구간 예시 1.5-3, 6-8');
      return [+match[1],+match[2]];
    }):[];
    Object.assign(row,{points,curve:o.curve,gaps});
  }else{
    if(points.length!==2)throw Error('교량의 양 끝점만 지정하세요.');
    if(!row.style)delete row.style;
    if(o.style==='timber')row.strength=o.strength;else delete row.strength;
    Object.assign(row,{start:points[0],end:points[1],width:o.width});
  }
  const result=editBoundary(map,{operation:mode,row},catalog);
  const locked=changedLockedDraftLayer(map,result.map);
  if(locked)throw Error(locked+' 계층의 잠금을 해제하세요.');
  return result;
}
function startGuide(mode) {
  if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}
  resetWorkflow();cancelFlood();finishQueued();
  if(state.layer!=='terrain')selectLayer('terrain');
  state.mode='paint';
  state.workflow={type:'guide',mode,points:[],selected:null,rect:state.rect?{...state.rect}:undefined,
    options:{kind:'ridge',width:mode==='grade'?4:6,amount:3,hardness:'soft',seed:17,maxSlope:22,paint:true}};
  world.focus({preventScroll:true});renderWorkflow();updateOverlay();
}
function previewGuide() {
  const work=state.workflow;
  if(work?.type!=='guide'||work.points.length<2)return;
  finishQueued();inactivePreview(work);
  try{
    const started=performance.now(),args={...work.options,rect:work.rect,catalog};
    work.revision=history.revision;work.source=map;
    const boundary=['bridge','fence'].includes(work.mode);
    work.result=boundary?boundaryPreview(work):(work.mode==='grade'?gradeTerrain:sketchTerrain)(map,work.points,args);
    if(work.result.map){
      const draft=buildCtePacket(work.result.map,catalog,{draft:true});
      if(boundary&&draft.diagnostics.length)throw Error(draft.diagnostics[0].message);
      view.setMap(work.result.map,draft);work.preview=true;
      previewSamples.push({tool:work.mode,width:map.grid.width,height:map.grid.height,ms:performance.now()-started});
      notice(draft.diagnostics.length?`미리보기 · 배치·수계 검사 ${draft.diagnostics.length}건`:'미리보기 · 적용 전');
    }else notice(work.result.issues[0]?.message??'가이드 범위를 확인하세요.',true);
  }catch(error){notice(error.message,true);}
  renderWorkflow();updateOverlay();
}
function applyGuide() {
  const work=state.workflow;
  if(work?.type!=='guide'||!work.preview||!work.result?.map||!selectable())return;
  if(work.source!==map||work.revision!==history.revision){resetWorkflow();notice('지도가 바뀌어 미리보기를 취소했습니다.',true);return;}
  resetWorkflow(false);
  if(['fence','bridge'].includes(work.mode)){
    edit('구조물 경로 적용',()=>work.result.map);renderPalette();return;
  }
  edit(work.mode==='grade'?'산길 경사 조정':'스케치 지형 적용',()=>work.result.map);
  notice(work.result.skippedSpans?`적용 ${work.result.completedSpans}구간 · 건너뜀 ${work.result.skippedSpans}구간`:'지형에 적용했습니다.');
}
function deleteGuidePoint() {
  const work=state.workflow;
  if(work?.type!=='guide'||work.selected==null)return;
  inactivePreview(work);
  work.points.splice(work.selected,1);work.selected=null;
  renderWorkflow();updateOverlay();
}

function help() {
  showDialog('조작법',`<ul>
    <li>파일 → 1막 지도 열기에서 1~10장 중 하나를 사본으로 엽니다. 편집한 지도는 JSON으로 저장하고 파일 → 열기로 다시 엽니다.</li>
    <li>왼쪽 드래그로 브러시를 연속 적용합니다. Ctrl을 누르는 동안 9×9, [ ]로 기본 크기를 바꿉니다.</li>
    <li>Esc는 선택, B는 그리기, C는 시점입니다. Alt+클릭으로 재질·고도·에셋을 채취하고 R로 배치 방향을 45° 돌립니다.</li>
    <li>우클릭 드래그로 화면을 이동하고 중클릭 드래그로 회전합니다. 시점 도구에서는 왼쪽 드래그 회전/Ctrl+왼쪽 드래그 이동도 가능합니다. 휠로 확대·축소하고 상단 리셋 아이콘으로 게임 시점에 돌아갑니다.</li>
    <li>선택 모드에서 드래그로 범위를 잡고 Shift로 항목을 더하거나 뺍니다. 선택 항목을 옮길 때는 Ctrl+드래그를 사용합니다.</li>
    <li>Ctrl Z/Y는 실행 취소·다시 실행, Ctrl C/X/V는 복사·잘라내기·붙여넣기입니다.</li>
    <li>왼쪽의 아이콘 그룹에서 재질·고도·절벽·수역·생성 도구를 고릅니다. 아이콘을 가리키면 도구 이름과 단축키가 보입니다.</li>
    <li>도구 메뉴에서 플레이 영역을 지정하고, 선택 영역을 주변 지형에 맞춰 채우거나 선을 그어 능선·산길을 조형합니다.</li>
    <li>구조물 → 울타리·담장 그리기 또는 교량 가이드에서 점을 놓고 미리보기 후 적용합니다. 빈 구간은 경로 시작점부터 미터로 입력합니다. 경로 다시 편집에서 점이나 종류를 바꿉니다.</li>
    <li>골을 만든 뒤 물 채우기에서 수위를 입력하고 바닥을 클릭합니다. 자동 수계가 켜진 지도에서는 고도 브러시로 물가의 둑을 낮추면 계류나 폭포가 생깁니다.</li>
    <li>Enter 또는 더블클릭으로 오른쪽 속성을 엽니다. 한 개를 선택하면 사각 핸들과 회전 핸들을 드래그할 수 있습니다. Ctrl S로 저장하고 F5로 테스트합니다.</li>
  </ul><p><a href="https://github.com/sys8994/honro/blob/master/game/docs/topview/WORLD_3D_CTE17_STATUS.ko.md" target="_blank" rel="noopener">자세한 사용법 및 검증 기록 ↗</a></p>`,()=>true,'닫기');
}

const actions={
  new:newMap,open:()=>openMap(),openAct1,import:()=>openMap(true),save:()=>saveMap(),saveAs:()=>saveMap(true),
  export:()=>saveMap(true,true),recover,properties,closeInspector,help,play:()=>openPlaytest(),terrainPlay:()=>openPlaytest(true),campaignGoals,campaignBehaviors,closePlay:closePlaytest,mapSettings:optionDialog,
  mapDraft:mapDraftDialog,randomSurface:()=>randomSurface(),presetGallery,exterior:()=>randomSurface(true),
  placeMount:()=>startMount(),reassignMount:()=>startMount(selectionItems()[0]),
  bounds:boundsDialog,drawBounds,applyBounds,drawPlay:()=>setBoundsGesture('play'),drawCamera:()=>setBoundsGesture('camera'),
  showBounds:()=>{state.boundsVisible=!state.boundsVisible;updateOverlay();queueMinimap();status();},
  saveStamp,stampLibrary:openStampLibrary,autoSurface:surfaceDialog,
  placeEnvironment,
  removeFence:()=>{
    const w=state.workflow;if(w?.mode!=='fence'||!w.row||!selectable())return;
    resetWorkflow();edit('담 삭제',()=>editBoundary(map,{operation:'fence',row:w.row,remove:true},catalog).map);renderPalette();
  },
  sketch:()=>startGuide('sketch'),grade:()=>startGuide('grade'),previewGuide,applyGuide,deleteGuidePoint,cancelWorkflow:()=>resetWorkflow(),
  floodPreview,cancelFlood,applyFlood:()=>applyFlood(),mergeFlood:()=>applyFlood(true),drainWater,toggleWaterAuto,hydrologySettings:hydrologyDialog,
  newWater:()=>chooseWater(),
  x1Lab:()=>{if(changedCheck())setMap(createCteX1Lab(),{unsaved:true});},
  x1Compare:()=>{if(map?.mapId!==CTE_X1_LAB_ID){notice('암반 비교 지도를 먼저 여세요.');return;}edit('암반 표면 비교',()=>{if(map.terrain.surfaceProfile)delete map.terrain.surfaceProfile;else map.terrain.surfaceProfile=cteX1LabProfile();});},
  x2Lab:()=>{if(changedCheck()){setMap(createCteX2Lab(),{unsaved:true});selectLayer('terrain');setMode('sculpt');view.sculptPose({x:-2,y:7,z:2.8},{x:7,y:7,z:2.8});}},
  x3Cave:()=>{if(changedCheck()){setMap(createCteX3CaveLab(),{unsaved:true});selectLayer('terrain');}},
  x3Floating:()=>{if(changedCheck()){setMap(createCteX3FloatingLab(),{unsaved:true});selectLayer('terrain');}},
  x3Mixed:()=>{if(changedCheck()){setMap(createCteX3MixedLab(),{unsaved:true});selectLayer('terrain');}},
  envA2P2:()=>{if(changedCheck()){setMap(createEnvA2FinalLab(),{unsaved:true});selectLayer('terrain');}},
  envA2P1:()=>{if(changedCheck()){setMap(createEnvA2P1Lab(),{unsaved:true});selectLayer('terrain');}},
  x2CavePose:()=>{if(state.mode==='sculpt'&&map.mapId==='cte-x2-sculpt-lab'){clearSculpt();view.sculptPose({x:-2,y:7,z:2.8},{x:7,y:7,z:2.8});}},
  x2IslandPose:()=>{if(state.mode==='sculpt'&&map.mapId==='cte-x2-sculpt-lab'){clearSculpt();view.sculptPose({x:18,y:4,z:2},{x:18,y:7,z:5});}},
  sample:async()=>{
    if(!changedCheck())return;
    const response=await fetch(LabUrl);
    if(!response.ok)throw Error('CTE 시험장 예제를 불러오지 못했습니다.');
    setMap(readSource(await response.text()));
    notice('CTE 시험장 예제를 열었습니다.');
  },
  undo:()=>{
    if(pointer)finishPointer(undefined);
    finishQueued();
    resetWorkflow();
    const label=history.undo(map,indexedRows);
    if(label){
      state.connector=null;cancelFlood();
      if(state.layer==='terrain'){for(const id of state.selected)if(!map.terrainBodies?.some(b=>b.id===id))state.selected.delete(id);renderPalette();}
      if(state.layer==='structures')renderPalette();
      if(history.lastRows)queueRowChanges(history.lastRows);else queueMap();
      queueRecovery();refreshInspector();notice(label+' 실행 취소');status();
    }
  },
  redo:()=>{
    if(pointer)finishPointer(undefined);
    finishQueued();
    resetWorkflow();
    const label=history.redo(map,indexedRows);
    if(label){
      state.connector=null;cancelFlood();
      if(state.layer==='terrain'){for(const id of state.selected)if(!map.terrainBodies?.some(b=>b.id===id))state.selected.delete(id);renderPalette();}
      if(state.layer==='structures')renderPalette();
      if(history.lastRows)queueRowChanges(history.lastRows);else queueMap();
      queueRecovery();refreshInspector();notice(label+' 다시 실행');status();
    }
  },
  copy:copySelection,cut:()=>copySelection()&&deleteSelection(),paste:()=>pasteSelection(),delete:deleteSelection,deleteInvalid,
  duplicateTerrainBody:()=>{const body=selectedTerrainBody();if(!body||!selectable())return;const oldIds=new Set(map.terrainBodies.map(b=>b.id));if(edit('지형체 복제',()=>editTerrainBodies(map,{action:'duplicate',id:body.id,offset:[0,0,body.base.half[2]*(body.transform?.scale??1)*2.5]},catalog))){const next=map.terrainBodies.find(b=>!oldIds.has(b.id));if(next){choose(next.id);properties();renderPalette();}}},
  pasteOffset:()=>showDialog('고도 오프셋 붙여넣기',number('offset','고도 오프셋 m',0,'step="any"'),data=>pasteSelection(+data.get('offset')),'붙여넣기'),
  fit:()=>view.fit(),resetCamera:()=>{state.view='game';state.interiorView=false;view.sculptCamera(state.mode==='sculpt');view.resetCamera();renderPalette();status();},resize:resizeDialog,
  validate:async()=>{
    finishQueued();
    const source=map;
    try{
      const stage=campaignMapStage(source);
      const input=stage===null?null:await readEditorCampaign(stage);
      if(source!==map)return;
      const packet=strictCompile();
      if(input)bindCampaignPacket(packet,source,input.manifest,input.rules);
      notice(input?'전체 지형과 캠페인 판정을 검사했습니다.':'전체 지형과 배치를 검사했습니다.');
    }catch(error){notice(error.message,true);}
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
  if(state.mode==='sculpt'&&layer!=='terrain')setMode('paint');
  resetWorkflow();
  mountPick=null;
  state.layer=layer;state.search='';state.assetCategory='all';state.rect=null;state.selected.clear();state.connector=null;
  state.floodPreview=null;
  if(layer==='doodads')view.preloadAsset(state.asset);
  if(layer==='units'&&state.building)view.preloadAsset(state.buildingAsset);
  structureFeedback();renderLayers();renderPalette();refreshInspector();updateOverlay();
}
function setMode(mode) {
  if(pointer)finishPointer(undefined,true);
  resetWorkflow();
  mountPick=null;
  if(state.mode==='sculpt'||mode==='sculpt'){clearSculpt();view.sculptCamera(mode==='sculpt'||state.interiorView);state.hover=null;}
  if(mode!=='select'&&selectedTerrainBody()){state.selected.clear();refreshInspector();}
  state.mode=mode;state.connector=null;world.dataset.grip='';structureFeedback();cancelFlood();
  renderPalette();updateOverlay();
}
function dispatch(action) {
  if(action==='resize'&&terrainOnlyEditable(map)){if(state.locked.terrain){notice('지형 계층 잠금을 해제하세요.',true);return;}terrainBodyBoundsDialog();return;}
  const kitEdit=action==='mapDraft'&&map?.authoring?.draft?.plan?.worldcraft;
  if(!kitEdit&&(map?.terrainBodies?.length||map?.terrain.volumeSculpt)&&['resize','randomSurface','exterior','presetGallery','mapDraft'].includes(action)){notice('X2 지형체가 있는 지도의 전체 크기/지형 재생성은 지원하지 않습니다.',true);return;}
  if(state.mode==='sculpt'){if(pointer)finishPointer(undefined,true);clearSculpt();}
  try{Promise.resolve(actions[action]?.()).catch(error=>notice(error.message,true));}
  catch(error){notice(error.message,true);}
}
function transformSelection(action) {
  const selected=selectedTerrainBody();
  if(action==='rotateCW'&&selected&&selectable()){edit('지형체 회전',()=>editTerrainBodies(map,{action:'transform',id:selected.id,yawDeg:90},catalog));finishQueued();refreshInspector();return;}
  if(action==='rotateCW'&&!state.rect&&terrainOnlyEditable(map)&&!Object.values(state.locked).some(Boolean)){edit('독립 지형 회전',()=>editTerrainBodies(map,{action:'rotate-map'},catalog));return;}
  if(map?.terrainBodies?.length||map?.terrain.volumeSculpt){notice('이 3D 지형과 결합된 변환은 지원하지 않습니다.',true);return;}
  if(!selectable())return;
  const full=action.startsWith('mirror')||state.mode!=='select'
    ||(state.layer==='terrain'?!state.rect:!state.selected.size);
  if(full?map.entities.some(row=>row.terrainMount):selectionItems().some(row=>row.terrainMount)){
    notice('지형 부착물의 평면 변환은 지원하지 않습니다. 부착 속성에서 회전하거나 실제 표면으로 이동하세요.',true);return;
  }
  const editItems=full||state.layer==='terrain'||state.layer==='structures'?edit:editRows;
  editItems(transformNames[action],changes=>{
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
          transformed=mapStructurePoints(row,p=>transform(...p));
        }else{
          const [x,y]=transform(row.x,row.y),yaw=row.rotation??0;
          transformed={...remapCliffAttachment(row,map,map,([a,b])=>transform(a,b)),x,y,
            rotation:turn?yaw-Math.PI/2:action==='flipX'?Math.PI-yaw:-yaw};
        }
        putRow(transformed,changes);
      }
    }
    state.rect=full?null:rect;
    state.connector=null;
    if(changedWater.size)notice(`새 지형 대각선에서 ${[...changedWater].join(', ')}의 물 면을 다시 계산했습니다.`);
    return next;
  });
}
function terrainBodyBoundsDialog(){
  const g=map.grid;
  showDialog('독립 지형 지도 경계',number('width','가로 (셀)',g.width,'min="1" step="1"')+number('height','세로 (셀)',g.height,'min="1" step="1"')+
    number('ox','원점 X (m)',g.origin[0],'step="any"')+number('oy','원점 Y (m)',g.origin[1],'step="any"')+
    checkbox('crop','경계 밖의 지형체 전체 삭제 허용')+'<p class="dialog-info">지형체 일부를 절단하는 Crop은 지원하지 않습니다. 확장한 공간은 빈 공간으로 유지됩니다.</p>',
    data=>edit('독립 지형 경계',()=>editTerrainBodies(map,{action:'bounds',width:+data.get('width'),height:+data.get('height'),origin:[+data.get('ox'),+data.get('oy')],crop:data.has('crop')},catalog)));
}
function buttonClick(e) {
  const button=e.target.closest('button');
  if(!button)return;
  const d=button.dataset;
  if(d.cteX4Interior!==undefined){toggleCaveCamera();return;}
  if(d.cteX2Mode!==undefined){setMode(state.mode==='sculpt'?'paint':'sculpt');return;}
  if(state.mode==='sculpt'&&(d.view||d.tool||d.material))setMode('paint');
  if(d.vegReroll!==undefined){syncVegetationSeed(freshVegetationSeed());updateOverlay();return;}
  if(d.dialogClose!==undefined){dialog.close();return;}
  if(d.draftAction!==undefined||d.dialogPreview!==undefined||d.dialogReroll!==undefined||d.dialogPick!==undefined||d.dialogLibrary!==undefined){dialogAction?.(button);return;}
  if(d.presetLoad){loadPreset(d.presetLoad).catch(error=>notice(error.message,true));return;}
  if(d.stampId){const stamp=stampLibrary.find(row=>row.id===d.stampId);if(stamp)stampDialog(stamp);return;}
  if(d.action){closeMenus();dispatch(d.action);return;}
  if(d.transform){closeMenus();transformSelection(d.transform);return;}
  if(d.layer){selectLayer(d.layer);return;}
  if(d.eye||d.lock){
    const key=d.eye??d.lock;
    if(d.eye){state.visible[key]=!state.visible[key];view.setOptions({visible:state.visible});updateMinimapBase();}
    else state.locked[key]=!state.locked[key];
    renderLayers();refreshInspector();updateOverlay();return;
  }
  if(d.view){state.view=d.view;view.setOptions({view:state.view});status();return;}
  if(d.mode){
    setMode(d.mode);
    return;
  }
  if(d.size){if(state.mode==='sculpt'){state.sculptRadius=clamp(Number(d.size),.2,8);clearSculpt();renderPalette();}else state.size=Number(d.size);status();updateOverlay();return;}
  if(d.tool){resetWorkflow();state.tool=d.tool;state.mode='paint';state.floodPreview=null;renderPalette();updateOverlay();queueMinimap();return;}
  if(d.material){resetWorkflow();state.material=d.material;state.mode='paint';state.tool='material';state.floodPreview=null;renderPalette();updateOverlay();queueMinimap();return;}
  if(d.level!==undefined){state.level=Number(d.level);renderPalette();return;}
  if(d.path){beginBoundary(d.path,d.pathId);return;}
  if(d.bridgeStyle!==undefined){
    resetWorkflow();
    state.bridgeStyle=d.bridgeStyle;
    state.width=BRIDGES[d.bridgeStyle]?.width??CAVE_BRIDGE_STYLES[d.bridgeStyle]?.width??2.5;
    state.connector=null;state.mode='paint';structureFeedback();renderPalette();updateOverlay();return;
  }
  if(d.structure){
    resetWorkflow();
    if(autoHydrology()&&d.structure==='waterfall')return;
    state.structure=d.structure;state.connector=null;state.mode='paint';structureFeedback();renderPalette();updateOverlay();return;
  }
  if(d.asset){
    state.mode='paint';state.connector=null;
    if(d.category==='actor'){
      state.building=false;
      state.actor=d.asset;
      const actor=actors.get(state.actor);
      state.team=actor.team;
    }else if(d.category==='building'){state.building=true;state.buildingAsset=d.asset;}
    else state.asset=d.asset;
    if(d.category!=='actor')view.preloadAsset(d.asset);
    renderPalette();updateOverlay();return;
  }
  if(d.waterId){chooseWater(d.waterId===state.waterId?null:map.water.find(row=>row?.id===d.waterId));return;}
  if(d.issue!==undefined){
    const row=rowAt(d.issue);
    if(row){
      selectLayer(row.rect?'locations':row.start?'structures':row.kind==='unit'||row.editorBuilding?'units':'doodads');
      state.mode='select';choose(row.id);
      const {x,y}=anchorOf(row);if(Number.isFinite(x)&&Number.isFinite(y))view.focus(x,y);status();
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
  if(e.key==='Escape'){
    e.preventDefault();
    if(e.target.closest?.('textarea,input,select,[contenteditable]'))world.focus({preventScroll:true});
    closeMenus();if(state.mode==='sculpt'&&pointer){finishPointer(undefined,true);return;}setMode('select');return;
  }
  const input=e.target.closest?.('textarea,input,select,[contenteditable],#menus details[open],details[data-dropdown][open]');
  if(input)return;
  if(e.key==='Control'){
    if(!state.ctrl){state.ctrl=true;updateOverlay();status();}
    return;
  }
  const key=e.key.toLowerCase(),command=e.ctrlKey||e.metaKey;
  if((state.mode==='sculpt'||state.interiorView)&&!command&&'wasdqe'.includes(key)&&key.length===1){e.preventDefault();if(pointer)return;clearSculpt();const step=e.shiftKey?1:.3;view.sculptMove(key==='w'?step:key==='s'?-step:0,key==='d'?step:key==='a'?-step:0,key==='e'?step:key==='q'?-step:0);return;}
  if(!command&&['delete','backspace'].includes(key)&&state.workflow?.type==='guide'){
    e.preventDefault();deleteGuidePoint();return;
  }
  const action=command?({z:e.shiftKey?'redo':'undo',y:'redo',c:'copy',x:'cut',v:'paste',s:e.shiftKey?'saveAs':'save',o:'open',n:'new'})[key]
    :({delete:'delete',backspace:'delete',f5:'play',enter:state.mode!=='camera'?'properties':undefined})[key];
  if(action){e.preventDefault();if(!e.repeat)dispatch(action);return;}
  if(command||e.altKey||e.repeat)return;
  if(key==='b'||key==='c'){setMode(key==='b'?'paint':'camera');}
  else if(key==='r'&&state.mode==='paint'&&['doodads','units'].includes(state.layer)){
    state.rotation=((state.rotation+45)%360+360)%360;renderPalette();
  }
  else if(['[',']'].includes(key)){if(state.mode==='sculpt'){if(pointer)return;const hover=sculptHover;state.sculptRadius=clamp(Math.round((state.sculptRadius+(key==='['?-.5:.5))*10)/10,.2,8);clearSculpt();renderPalette();if(hover)queueSculpt(hover.x,hover.y);}else state.size=[1,3,5,9][clamp([1,3,5,9].indexOf(state.size)+(key==='['?-1:1),0,3)];}
  else return;
  e.preventDefault();updateOverlay();status();
}

function installEvents() {
  document.addEventListener('click',buttonClick);
  document.addEventListener('click',e=>{if(!e.target.closest('#menus'))closeMenus();});
  for(const details of all('#menus details'))details.addEventListener('toggle',()=>{if(details.open)closeMenus(details);});
  $('palette').addEventListener('input',e=>{
    if(e.target.dataset.setting==='regionFilter'){state.regionFilter=e.target.value;renderPalette();return;}
    if(e.target.id==='asset-search'){state.search=e.target.value;renderAssetGrid();return;}
    if(e.target.id==='asset-category'){state.assetCategory=e.target.value;renderAssetGrid();return;}
    if(e.target.dataset.veg||e.target.hasAttribute('data-veg-part')){changeVegetationSetting(e.target);return;}
    const setting=e.target.dataset.setting;
    if(setting){
      if(e.target.type==='checkbox'){
        state[setting]=e.target.checked;
        if(setting.startsWith('sculpt')||setting==='sectionEnabled')clearSculpt();
        if(setting==='sectionEnabled')view.section(state.sectionEnabled?state.sectionZ:null);
        renderPalette();
        $('palette').querySelector(`[data-setting="${setting}"]`)?.focus({preventScroll:true});
        updateOverlay();return;
      }
      const value=['number','range'].includes(e.target.type)?e.target.valueAsNumber:e.target.value;
      if(setting==='outcrop'){
        state.rect=null;choose(value||null);if(value)properties();renderPalette();return;
      }
      if(setting==='plateauTransition'&&value<0)return;
      if(setting.startsWith('sculpt'))clearSculpt();
      if(setting==='randomness'){
        const out=$('cte-x1-randomness-value');if(out)out.textContent=value+'%';
      }
      if(value===''||typeof value!=='number'||Number.isFinite(value))state[setting]=value;
      if(setting==='heightSurfaceKind'){setHeightProfile(value);return;}
      if(setting==='sculptProfileKind'&&value!=='none'){const defaults=makeRockProfile(value,state.sculptSeed);state.sculptProfileDirection=defaults.directionDeg;state.sculptProfileWeathering=defaults.weathering;}
      if(setting==='sculptKit'){
        if(!OUTCROP_KITS.includes(value))state.sculptKitMode='volume';
        state.sculptKitDepth=state.sculptKitStep=state.sculptKitLean=0;
        state.sculptKitWidth=TERRAIN_KITS[value].width;
        state.sculptKitHeight=TERRAIN_KITS[value].height;
      }
      if(setting==='sculptKitMode'&&value==='volume'){
        const {width,height}=TERRAIN_KITS[state.sculptKit];
        if(state.sculptKitWidth<width*.72||state.sculptKitWidth>width*1.6)state.sculptKitWidth=width;
        if(state.sculptKitHeight<height*.65||state.sculptKitHeight>height*2.2)state.sculptKitHeight=height;
      }
      if(setting==='sculptTool'||setting==='sculptProfileKind'||setting==='sculptKit'||setting==='sculptKitMode'){renderPalette();$('palette').querySelector(`[data-setting="${setting}"]`)?.focus({preventScroll:true});}
      if(setting==='sectionZ'){clearSculpt();view.section(state.sectionEnabled?state.sectionZ:null);}
      if(setting==='waterLevel'&&state.tool==='flood'){
        const seed=state.floodPreview?.seed;
        if(seed&&Number.isFinite(value))floodPreview(seed);else cancelFlood();
      }
      updateOverlay();status();
    }
  });
  $('palette').addEventListener('change',e=>{
    const field={heightProfileDirection:'directionDeg',heightProfileWeathering:'weathering',heightProfileJoint:'jointSpacingM'}[e.target.dataset.setting];
    if(!field||!map.terrain.surfaceProfile||!selectable()||!Number.isFinite(e.target.valueAsNumber))return;
    const value=e.target.valueAsNumber;
    edit('암반 표면 설정',()=>{const next=structuredClone(map);next.terrain.surfaceProfile={...next.terrain.surfaceProfile,[field]:value};buildCtePacket(next,catalog);return next;});
    finishQueued();renderPalette();
  });
  $('workflow-panel').addEventListener('input',e=>{
    const work=state.workflow,key=e.target.dataset.workflowSetting;
    if(!key||work?.type!=='guide')return;
    const value=e.target.type==='number'?e.target.valueAsNumber:e.target.type==='checkbox'?e.target.checked:e.target.value;
    if(typeof value==='number'&&!Number.isFinite(value))return;
    work.options[key]=value;inactivePreview(work);
    $('workflow-panel').querySelector('[data-action=applyGuide]').disabled=true;
    $('workflow-panel').querySelector('.workflow-issues')?.remove();
    updateOverlay();
  });
  $('palette').addEventListener('dblclick',e=>{if(e.target.closest('[data-item]'))properties();});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    try{if(dialogApply?.(new FormData(form))!==false)dialog.close();}
    catch(error){notice(error.message,true);}
  });
  form.addEventListener('input',e=>dialogUpdate?.(e));
  dialog.addEventListener('close',()=>{
    closeDssPreview?.();closeDssPreview=null;
    dialog.classList.remove('map-preview-dialog','gallery-dialog');
    dialogUpdate=null;dialogAction=null;
    view.setOverlay({resizePreview:null});
    if(draftMinimap||draftPreviewCamera)clearDraftPreview();
    if(boundsPreview){boundsPreview=null;updateOverlay();queueMinimap();}
    resetDialogTerrain();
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
  world.addEventListener('pointerleave',()=>{if(!pointer){if(state.mode==='sculpt')clearSculpt();state.hover=null;updateOverlay();status();}});
  world.addEventListener('wheel',e=>{e.preventDefault();if(state.mode==='sculpt'){if(pointer)return;clearSculpt();}view.zoom(e.deltaY,e.clientX,e.clientY);if(state.mode==='sculpt')queueSculpt(e.clientX,e.clientY);},{passive:false});
  world.addEventListener('dblclick',e=>{
    if(state.mode==='camera'||state.layer==='terrain'||!selectable())return;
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
    if(e.data?.type==='honro-cte-playtest-ready')$('play-status').textContent=sessionStorage.getItem(cteEditorModeKey)==='campaign'?'실제 전투 · 캠페인 목표':'실제 전투';
    if(e.data?.type==='honro-cte-playtest-error')$('play-status').textContent=e.data.message;
    if(e.data?.type==='honro-cte-playtest-exit')closePlaytest();
  });
}

async function init() {
  const response=await fetch(catalogUrl);
  if(!response.ok)throw Error('기존 장식물 카탈로그를 불러오지 못했습니다.');
  catalog=await response.json();
  validateRegionTags(catalog);
  try{vegetationSettings=JSON.parse(localStorage.getItem(vegetationKey))??{};}catch{}
  actors=new Map(Object.entries(CTE_ACTORS));
  objectOverlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
  objectOverlay.setAttribute('class','object-overlay');
  objectOverlay.setAttribute('aria-hidden','true');
  world.after(objectOverlay);
  view=createEditorViewport(world,{catalog,onChange:()=>{queueMinimap();drawObjectOverlay();},onError:error=>notice(error.message??String(error),true)});
  view.setOptions({view:state.view,grid:state.grid,visible:state.visible});
  installEditorChrome();
  $('palette').after(Object.assign(document.createElement('section'),{id:'workflow-panel',className:'guide-controls',hidden:true}));
  try{const saved=localStorage.getItem(stampKey);if(saved)stampLibrary=readStampLibrary(saved);}catch{stampLibrary=[];}
  renderLayers();installEvents();
  const recovery=localStorage.getItem(storageKey);
  if(recovery){
    try{setMap(readSource(recovery),{unsaved:true});notice('이전 편집을 자동복구했습니다.');}
    catch(error){setMap(blankMap());notice(error.message,true);}
  }else setMap(blankMap());
  // Read-only inspection for browser QA and map review.
  window.HonroCteEditor={
    snapshot:()=>structuredClone(map),
    sculpt:()=>sculptPreview&&structuredClone({candidate:sculptPreview.candidate,operation:sculptPreview.operation,removed:sculptPreview.removed.length,added:sculptPreview.added.length,blocked:sculptPreview.blocked,ground:!!sculptPreview.ground}),
    sculptBrush:()=>view.sculptBrushState(),
    screen:(x,y,z)=>view.screen(x,y,z),
    pick:(x,y,options)=>view.pick(x,y,options),
    mountSurface:(x,y)=>view.pickMount(x,y),
    placement:id=>structuredClone(placements?.points.get(id)),
    state:()=>({adaptiveVersion:packet?.cte.adaptiveVersion,layer:state.layer,mode:state.mode,brush:state.ctrl?9:state.size,view:state.view,dirty:dirty(),
      issues:structuredClone(issues),selection:[...state.selected],bounds:view.bounds(),buildMs:[...performanceSamples],
      compile:structuredClone({stages:compileCache.stats??{},phases:compilePhases}),
      objectEdits:structuredClone({stats:editStats,phases:editPhases,rowHistoryMs,minimapMs}),render:view.stats(),
      vegetationCandidate:structuredClone(currentPlant()),
      camera:view.cameraPose(),
      hydrology:packet?.hydrology?structuredClone({
        outlets:packet.hydrology.outlets,generated:packet.hydrology.generated?.map(row=>row.id),
        diagnostics:packet.hydrology.diagnostics
      }):null,
      draftPreview:draftOverlay?structuredClone({seed:draftOverlay.plan.seed,receipt:draftOverlay.receipt}):null,
      flood:state.floodPreview?structuredClone(state.floodPreview):null,previews:structuredClone(previewSamples),
      workflow:state.workflow?{type:state.workflow.type,points:structuredClone(state.workflow.points),
        bounds:state.workflow.candidate&&cteBounds(state.workflow.candidate),issues:structuredClone(state.workflow.result?.issues)}:null})
  };
}
init().catch(error=>{loading.textContent=error.message;notice(error.message,true);});
