import {MAP_DRAFT_LATEST_VERSION,normalizeMapDraftPlan} from './map-draft-plan.mjs';
import {TERRAIN_PRESETS} from './random-terrain.mjs';

export const draftLayers=[['terrain','지형'],['materials','재질'],['water','수계'],['scatter','자동 자연물']];
const basicPond='draft-pond',basicTrail='draft-trail';
export const draftDiagnosticPoint=({xy})=>{
  const point=Array.isArray(xy)?xy.slice(0,2):[xy?.x,xy?.y];
  return point.length===2&&point.every(Number.isFinite)?point:null;
};
const meters=n=>Number(n.toFixed(8));
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options=rows=>rows.map(([key,label])=>`<option value="${escape(key)}">${escape(label)}</option>`).join('');
const presetSelect=field=>`<select name="${field}">${options(TERRAIN_PRESETS.map(row=>[row.id,row.name]))}</select>`;
const number=(name,label,min,max,step='any')=>`<label><span>${label}</span><input type="number" name="${name}" min="${min}" max="${max}" step="${step}"></label>`;

export function basicDraftPlan({mapId='map-draft',title='새 지도',seed,grid,playBounds,tileset='yeonmok',base=0,range=6}) {
  return {schemaVersion:1,generatorVersion:MAP_DRAFT_LATEST_VERSION,mapId,title,seed,grid,playBounds,tileset,
    terrain:{preset:'rolling',base,range},ecology:{profile:'yeonmok-mountain',density:.25}};
}

export function draftFormMarkup({local=false,selection=false,locked=[]}={}) {
  return `<div class="draft-fields">
    ${local?`<label><span>재생성 범위</span><select name="draftScope">${selection?'<option value="selection">지형 선택 영역</option>':''}<option value="all">지도 전체</option></select></label>
      <fieldset class="draft-layers"><legend>재생성 계층</legend>${draftLayers.map(([key,label])=>`<label><input type="checkbox" name="draftLayer" value="${key}" ${locked.includes(key)?'disabled':'checked'}><span>${label}</span></label>`).join('')}</fieldset>`:''}
    <label><span>기본 지형</span>${presetSelect('draftPreset')}</label>
    <div class="draft-pair">${number('draftBase','기준 고도 m',-98000,98000)}${number('draftRange','고도차 m',0,2000)}</div>
    <div class="draft-pair">${number('draftSeed','Seed',0,4294967295,1)}${number('draftDensity','자연물 밀도',0,5)}</div>
    <label><span>수계</span><select name="draftWater">${options([['off','끄기'],['pond','연못'],['plan','Plan 설정 유지']])}</select></label>
    <label class="check-field"><input type="checkbox" name="draftTrail"><span>선택 산길 생성</span></label>
    <details class="advanced" data-draft-advanced><summary>고급 · Plan JSON</summary>
      <div class="palette-row">
        <button type="button" data-draft-action="import">Plan 불러오기</button><button type="button" data-draft-action="export">Plan 저장</button>
        <input type="file" id="draft-plan-file" hidden accept=".json,application/json">
      </div>
      ${selection?`<div class="draft-pair"><label><span>선택 영역 지형</span>${presetSelect('draftRegionPreset')}</label>${number('draftRegionFeather','전이 폭 m',0,400)}</div>
      <button type="button" data-draft-action="region">선택을 지역으로 추가</button>`:''}
      <label><span>기획 원본</span><textarea name="draftPlanJson" rows="9" aria-label="Plan JSON" spellcheck="false"></textarea></label>
    </details>
    <div class="palette-row">
      <button type="button" data-dialog-preview="draft">3D 미리보기</button>
      <button type="button" data-draft-action="reroll">Seed 다시 뽑기</button>
      <button type="button" data-draft-action="overlay" aria-pressed="true">기획선</button>
    </div>
    <div class="palette-row" aria-label="미리보기 시점">
      <button type="button" data-draft-action="game">게임 시점</button><button type="button" data-draft-action="top">정수리 시점</button>
    </div>
    <output id="draft-result" class="dialog-info" role="status" aria-live="polite"></output>
    <ul id="draft-diagnostics" class="draft-diagnostics"></ul>
  </div>`;
}

export function synchronizeDraftBasics(form,plan) {
  const fields=form.elements;
  fields.draftPreset.value=plan.terrain?.preset??'rolling';
  fields.draftBase.value=plan.terrain?.base??0;
  fields.draftRange.value=plan.terrain?.range??6;
  fields.draftSeed.value=plan.seed;
  fields.draftDensity.value=plan.ecology?.density??0;
  fields.draftTrail.disabled=fields.draftWater.disabled=Boolean(plan.worldcraft);
  const namedWater=plan.water?.some(row=>row.id!==basicPond)||plan.outlets?.length;
  fields.draftWater.value=namedWater?'plan':plan.water?.length?'pond':'off';
  fields.draftTrail.checked=Boolean(plan.routes?.some(row=>row.id===basicTrail));
  if(fields.draftScope){
    const scope=fields.draftScope,selected=scope.value;
    for(const option of [...scope.options])if(option.value.startsWith('region:'))option.remove();
    if(plan.worldcraft){
      for(const option of [...scope.options])option.disabled=option.value!=='selection';
      scope.value='selection';
      return;
    }
    for(const region of plan.regions??[])scope.add(new Option(`지역 · ${region.id}`,`region:${region.id}`));
    if([...scope.options].some(option=>option.value===selected))scope.value=selected;
  }
}

export function updateDraftBasic(plan,field,value) {
  const next=structuredClone(plan);
  const terrain=next.terrain??(next.terrain={}),grid=next.grid;
  const [ox,oy]=grid.origin??[0,0],w=grid.width*grid.cellMeters,h=grid.height*grid.cellMeters;
  const world=(x,y)=>[meters(ox+x*w),meters(oy+y*h)];
  const pond=()=>({id:basicPond,seed:world(.67,.63),level:(terrain.base??0)+.6,
    basinRadius:Math.max(1.6,Math.min(9,Math.min(w,h)*.12)),required:false});
  const trail=()=>({id:basicTrail,guide:[world(.21,.70),world(.46,.54),world(.71,.36)],
    width:2.1,corridorMeters:5,maxSlope:23,required:false});
  if(field==='draftPreset'){
    terrain.preset=value;
    const defaults=TERRAIN_PRESETS.find(row=>row.id===value);
    if(defaults)for(const key of ['range','correlation','detail','direction'])terrain[key]=defaults[key];
  }
  if(field==='draftBase'||field==='draftRange')terrain[field==='draftBase'?'base':'range']=value;
  if(field==='draftSeed')next.seed=value;
  if(field==='draftDensity')next.ecology={profile:'yeonmok-mountain',...next.ecology,density:value};
  if(field==='draftWater'&&value!=='plan'){
    next.water=value==='pond'?[pond()]:[];
    next.outlets=[];
  }
  if(field==='draftTrail')next.routes=[...(next.routes??[]).filter(row=>row.id!==basicTrail),...(value?[trail()]:[])];
  if(field==='draftBase'||field==='grid')next.water=next.water?.map(row=>row.id===basicPond?pond():row);
  if(field==='grid')next.routes=next.routes?.map(row=>row.id===basicTrail?trail():row);
  return next;
}

export function parseDraftText(text) {
  let plan;
  try{plan=JSON.parse(text);}
  catch{throw Error('Plan JSON 형식을 확인하세요.');}
  return normalizeMapDraftPlan(plan);
}

export function addDraftRegion(plan,rect,preset,featherMeters) {
  const {grid:{origin:[ox,oy],cellMeters:m}}=plan;
  const old=plan.regions??[],ids=new Set(old.map(region=>region.id));
  let index=1;
  while(ids.has(`region-${index}`))index++;
  const {x,y,width,height}=rect;
  return {...plan,regions:[...old,{id:`region-${index}`,shape:{rect:[ox+x*m,oy+y*m,ox+(x+width)*m,oy+(y+height)*m].map(meters)},
    terrain:{preset,base:plan.terrain?.base??0,range:TERRAIN_PRESETS.find(row=>row.id===preset)?.range??6},featherMeters}]};
}

export function draftResultMarkup({map,receipt}) {
  const diagnostics=receipt.diagnostics??[];
  const routes=receipt.routes??[];
  const parts=[`절벽 ${map.terrain.cliffEdges.length}개`,`수역 ${map.water.length}개`,
    `장식물 ${map.entities.filter(row=>row?.kind==='doodad').length}개`];
  if(receipt.regions?.length)parts.unshift('입체 암반 '+receipt.regions.length+'곳');
  if(routes.length)parts.push(`연결 경로 ${routes.filter(row=>row.connected).length}/${routes.length}`);
  return {summary:`${receipt.ok?'적용 가능':'필수 조건 미충족'} · ${parts.join(' · ')}`,
    diagnostics:diagnostics.map((issue,index)=>{
      const xy=draftDiagnosticPoint(issue),at=xy?` (${xy.map(n=>Number(n.toFixed(2))).join(', ')} m)`:'';
      const text=`${issue.hard?'필수':'참고'} · ${issue.message??issue.id??issue.kind}${at}`;
      return `<li class="${issue.hard&&issue.status!=='pass'?'draft-error':''}">${at?`<button type="button" data-draft-action="focus" data-draft-issue="${index}">${escape(text)}</button>`:escape(text)}</li>`;
    }).join('')};
}
