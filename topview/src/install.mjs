import {partyIdentity} from './actor-geometry.mjs';
import {installCutsceneDirector} from './cutscene-director.mjs';
import {fieldPalette} from './palette.mjs';
import {placePractice} from './world3d-practice.mjs';
import {installSpatialPreviews} from './world3d-skill-preview.mjs';
import {groundProjection} from './space.mjs';
import {terrainSpace,center} from './terrain.mjs';
import {spatialEngine} from './engine.mjs';
import {groundScene} from './scene.mjs';
import {groupEntryReady} from './encounter-camera.mjs';
import {riverPath} from './ground.mjs';
import {minimapFrame,minimapPoint} from './minimap-frame.mjs';
import {arrivalRadius} from './arrival-radius.mjs';
import {fieldTextures} from './field-textures.mjs';
import {installRiverStory} from './river-chapters.mjs';
import {prepareMap3, projectBattle,map3SpawnActions} from './campaign-field.mjs';
import {installChapterMotion} from './chapter-motion.mjs';
import {bowPlane,actorBody} from './body.mjs';
import {perspectiveAmount,minimapFootprint} from './perspective.mjs';
import {CTE_CAMPAIGN,cteCampaignStages,cteCampaignPacketPath,matchesCteCampaignSave,matchesCteCampaignPacket} from './cte/campaign-pilot.mjs';
import {updateTavernAudio} from './ui2-rest-audio.mjs';
import {unsupportedWorldSkillSave} from './world3d-skill-geometry.mjs';

const G=globalThis, product=G.HonroTopview;
product.partyIdentity=partyIdentity;
const editorTestRuntime=product.cteEditorTest?await import('./cte/editor-playtest.mjs'):null;
const editorTestVersion=editorTestRuntime?.CTE_EDITOR_TEST;
// The same descriptions feed the field HUD and the party skill list.
const skills=G.HONRO_CORE.SKILLS;
for(const [id,desc] of Object.entries({
  A11:'앞사람을 넘어 곡사한다. 엄폐물이나 조준한 거리에서 떨어진다. 오래 날수록 위력이 커진다.',
  A13:'열린 사선에서 가까운 적을 추적한다. 비행 시간이 길수록 피해가 커진다.',
  M02:'빙호는 엄폐물에 부딪히면 튕기고, 남은 비행 시간이 끝나면 터진다. 비행 중 다시 눌러 일찍 터뜨릴 수 있다. 얼음 파편이 적을 둔화시킨다.',
  M11:'반탄파는 중력을 따라 날아 지형에 반사한 뒤 지나온 곡선과 자신에게 돌아오는 직선을 함께 때린다.',
  M12:'발사점과 반사점에 찍힌 기운을 삼각형으로 잇는다. 탁 트인 곳에서는 조준한 끝에 짧은 삼각진을 맺는다.',
  A15:'화살 한 발이 비행 도중 일곱 갈래로 나뉘어, 열린 사선에 있는 적들을 나눠 쫓는다.',
  M05:'착탄 0.35초 뒤, 타격 범위의 적 머리 위로 천뢰가 떨어진다.',
  S04:'조준한 거리로 뛰어든다. 비행 중 다시 누르면 급강하한다. 도약 최고점과 착지점의 높이 차가 클수록 착지 피해가 커진다.',
  S13:'적을 뛰어넘어 착지한 자리에서 벤다. 이어서 평참이나 검술을 한 번 쓸 수 있다.',
  O03:'지형이나 캐릭터, 또는 조준한 거리에서 원혼비가 갈라져 주변을 내리친다.'
}))skills[id].desc=desc;
skills.A14.desc=skills.A14.desc.replace('수평거리','비행 거리');
for(const s of Object.values(skills))if(s.cls==='archer'&&G.HONRO_CORE.PLAYER_RANGE_TUNING[s.id]){
  const factor=G.HONRO_CORE.precisionFactor(s);if(factor>1)s.desc+=` 목표 원 안에 직접 명중하면 피해가 ${factor}배가 된다.`;
}
const spatialDropDescription=skills.A11.desc.replace('엄폐물이나 조준한 거리에서 떨어진다.', '실제 지형에 닿으면 착점 주위를 때린다.');
const CWave=G.HONRO_CORE.waveArcDimensions;
const skillPresentation={
  A15:{name:skills.A15.name,desc:'화살은 실제 정점에서 일곱 갈래로 벌어집니다. 잠시 퍼진 뒤 열린 사선의 표적을 쫓으며, 같은 적에 최대 네 발이 맞습니다.',
    rows:()=>[['분열','중앙 1발 · 둘레 6발'],['분열 반각','45°'],['같은 적','최대 4발 · 100 / 70 / 50 / 35%']]},
  S12:{name:skills.S12.name,desc:'각 검기가 탄도의 진행축 둘레를 공전합니다. 지형에 닿은 검기는 사라지며, 각 검기는 적 하나를 최대 두 번 벱니다.',
    rows:r=>[['공전 검기',G.HONRO_CORE.ORBIT_BLADES[r-1]+'개'],['검기별 대상 명중','최대 2회'],['예고','중심 궤적 하나']]},
  O16:{name:skills.O16.name,desc:'혼령들이 공중으로 흩어진 뒤 대표 혼령의 실제 귀결점에 모입니다. 각각의 경로와 귀결점에 피해를 줍니다.',
    rows:r=>[['혼령 수',(10+Math.floor(r/2))+'기'],['발산 높이','고도각 20~90°'],['귀결','대표 혼령의 한 접촉점']]},
  A09:{name:'월벽시',desc:'고각으로 쏩니다. 화살이 처음 닿은 캐릭터를 직접 때리며, 지형에 닿으면 멈춥니다. 실제 낙차가 클수록 피해가 커집니다.',
    rows:()=>[['발사 고도각','기본 60° · −60~80°'],['발사 속력','6~17 m/s'],['맞히는 방식','첫 접촉 · 단일 대상']]},
  M03:{name:'원호파',desc:'충돌 방향을 중심으로 얇은 구면 파동이 펼쳐집니다. 접촉한 대상과 파동 외곽에 닿는 적을 때립니다.',
    rows:r=>[['수평 전체 각도',CWave(r).span+'°'],['수직 전체 각도',Math.round(35+20*(r-1)/7)+'°'],['파면 두께',(CWave(r).thickness/112.5).toFixed(2)+' m']]},
  M05:{name:'천뢰호',desc:'착탄 0.35초 뒤 착탄점부터 15m 위까지 범위 안의 적 머리 위에 각각 천뢰가 내립니다. 위쪽 지형도 천뢰를 막지 못합니다.',
    rows:()=>[['대기','0.35초'],['유효 높이','착탄점부터 15 m'],['낙뢰','범위 안 적마다 1회']]},
  M11:{name:'반탄파',desc:'고도각과 중력에 따라 날며 캐릭터를 통과합니다. 지형에 한 번 반사하면 실제 곡선 궤적과 담허에게 돌아오는 직선이 동시에 적을 때립니다.',
    rows:r=>[['최대 비행 거리','2~18 m'],['반사','기본 1회'],['기선 전체 폭',(.30+.20*(r-1)/7).toFixed(2)+' m'],['중첩','왕로와 귀로 각각 1회']]},
  M12:{name:'사면파',desc:'정점을 지나 세 갈래로 갈라집니다. 세 갈래가 모두 지형에 닿으면 공중 분열점과 착점이 이루는 사면체의 모서리와 면이 적을 때립니다.',
    rows:r=>[['발사 고도각','기본 45° · −30~55°'],['모서리',((.35+.20*(r-1)/7).toFixed(2))+' m · 피해 100%'],['면',((.20+.15*(r-1)/7).toFixed(2))+' m · 피해 45%'],['중복','대상당 가장 강한 피해 1회']]},
  M14:{name:'동심파',desc:'몸 주위의 정해진 반경에서 구면 띠를 일으킵니다. 반경은 축세로 조절하며, 띠 안쪽은 안전합니다.',
    rows:r=>[['반경','1.6~8 m'],['수직 각도','±15°'],['전체 두께',((34+16*(r-1)/7)*G.HONRO_CORE.MAGE_AREA_SCALE/112.5).toFixed(2)+' m'],['최소 위력','28%']]},
  M15:{name:'팔괘파',desc:'투사체가 적이나 지형에 닿으면 착탄점 위로 기벽이 솟습니다. 팔각형의 외곽과 여덟 기선, 중심 기둥에 닿아야 피해를 받습니다.',
    rows:r=>[['기벽 높이','5 m'],['외곽 반경',((220+(r-1)*10)/112.5).toFixed(2)+' m'],['기벽 중첩','최대 3선'],['중심 기둥','추가 피해']]},
  S05:{name:'회신참',desc:'한 바퀴 회전하며 검이 닿는 높이의 적을 한 번씩 벱니다. 축세로 사거리와 피해가 증가합니다.',
    rows:()=>[['기본 반경','1.54 m'],['전체 각도','360°'],['명중','검날 높이 · 대상당 1회']]}
};
product.maintenanceSkillPresentation=skillPresentation;
const stakeEffect=G.HONRO_CORE.EQUIPMENT_EFFECT_MAP.da_stake;
const spatialStake={benefit:'반탄파가 지형에 반사할 때마다 왕로와 귀로의 피해가 각각 늘어납니다.',
  limit:'유효 반사당 +15%p · 최대 +60%p · 비행 거리와 폭 유지'};
spatialStake.summary=spatialStake.benefit+' '+spatialStake.limit;
const skyEffect=G.HONRO_CORE.EQUIPMENT_EFFECT_MAP.da_sky;
const spatialSky={benefit:'천뢰호의 중심축에서 수평으로 가장 가까운 적에게 강한 벼락을 내립니다.',
  limit:'가장 가까운 적 180% · 나머지 60% · 상부 지형 관통'};
spatialSky.summary=spatialSky.benefit+' '+spatialSky.limit;
const majorEquipment=[
  ['hw_takeoff','도약 기예로 다른 Major 층의 지면에 안전하게 착지하면 소비 기력 일부를 돌려받습니다.','도약참·회풍참·파산격·파진연격 · 15% · 라운드당 1회'],
  ['so_land','연결로를 걸어 아래 Major 층에 도착하면 보호막을 얻습니다.','최대 체력 4% · 라운드당 1회 · 중첩 없음'],
  ['co_jump','연결로를 걸어 Major 층을 바꾸면 그 구간에서 소비한 이동력을 일부 돌려받습니다.','실제 소비 이동력 15% · 본인 턴당 1회'],
  ['co_soul','본인 턴에 연결로를 걸어 Major 층을 바꾸고 기예를 쓰면 형과 기의 절반을 혼으로 바꿉니다.','그 외 시전에서는 기존 형→기 변환']
].map(([id,benefit,limit])=>{
  const effect=G.HONRO_CORE.EQUIPMENT_EFFECT_MAP[id];
  return {effect,spatial:{benefit,limit,summary:benefit+' '+limit}};
});
const base=new URL('../',import.meta.url);
product.mapEditorUrl=new URL('editor/',base).href;
product.faceEditorUrl=new URL('face-editor/',base).href;
const entryRetryDelays=[250,750];
function assetError(phase,url,status,cause){
  return Object.assign(new Error(`${phase} ${url} (HTTP ${status??'unavailable'})${cause?': '+cause:''}`,{cause}),{assetStatus:status});
}
async function readAsset(path,phase,read,delays=[],retryDecode=false){
  const url=new URL(path,base);
  for(let attempt=0;;attempt++){
    let response;
    try{response=await fetch(url,attempt?{cache:'reload'}:undefined);}
    catch(cause){throw assetError(phase,url,undefined,cause);}
    let failure,retryable;
    if(!response.ok){
      failure=assetError(phase,url,response.status);
      retryable=[502,503,504].includes(response.status);
    }else{
      try{return await read(response);}
      catch(cause){
        failure=assetError(phase,url,response.status,cause);
        retryable=retryDecode&&cause.name==='EncodingError';
        retryDecode=false;
      }
    }
    const delay=delays[attempt];
    if(!retryable||delay===undefined)throw failure;
    console.warn('[Topview entry retry]',failure.message);
    await new Promise(resolve=>setTimeout(resolve,delay));
  }
}
function load(path,delays=[],phase='field JSON'){
  return readAsset(path,phase,response=>path.endsWith('.gz')
    ?new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
    :response.json(),delays);
}
async function decodeBitmap(response){
  const source=URL.createObjectURL(await response.blob());
  try{
    const image=new Image();
    image.src=source;
    await image.decode();
    return image;
  }finally{URL.revokeObjectURL(source);}
}
const loaded=new Map(),loading=new Map(),bitmaps=new Map(),campaignPackets=new Map();
const miniLayouts=new WeakMap();
let map,space,miniGround,miniFrame,viewW,viewH;
function bitmap(path,id){
  if(!bitmaps.has(path))bitmaps.set(path,readAsset(path,'field image',decodeBitmap,entryRetryDelays,true)
    .then(image=>fieldPalette(id,image,.88)).catch(error=>{bitmaps.delete(path);throw error;}));
  return bitmaps.get(path);
}
const fieldKey=(id,version)=>id+':'+version;
const campaignField=id=>!product.cteEditorTest&&cteCampaignStages.includes(id);
const defaultVersion=()=>editorTestVersion??CTE_CAMPAIGN;
const practiceVersion='practice';
const previewVersion='skill-preview';
function campaignPacket(id){
  if(!campaignPackets.has(id))campaignPackets.set(id,load(cteCampaignPacketPath(id),entryRetryDelays,'CTE campaign packet')
    .catch(error=>{campaignPackets.delete(id);throw error;}));
  return campaignPackets.get(id);
}
async function loadField(id,version=defaultVersion(id),beforeRenderer){
  const key=fieldKey(id,version);
  if(loaded.has(key))return loaded.get(key);
  if(loading.has(key))return loading.get(key);
  const promise=(async()=>{
    const campaignCte=version===CTE_CAMPAIGN&&campaignField(id);
    const editorTest=version===editorTestVersion&&product.cteEditorTest;
    const practice=version===practiceVersion&&id===1,preview=version===previewVersion&&id===1;
    if(!campaignCte&&!editorTest&&!practice&&!preview)throw Error('지원하지 않는 전장 요청입니다.');
    const packet=await (campaignCte?campaignPacket(id)
      :editorTest?load('editable/terrain/doodads.json',entryRetryDelays,'CTE Doodad catalog').then(editorTestRuntime.loadCteEditorField)
      :practice?load('data/cte-lab-world3d.json.gz',entryRetryDelays,'practice terrain packet')
      :load('data/yeonmok-world3d-hybrid.json',entryRetryDelays,'skill presentation geometry'));
    let m;
    if(campaignCte){
      const {cteCampaignMap}=await import('./cte/campaign-placement.mjs');
      if(packet.campaign?.stage!==id||!packet.campaign.bindingRevision)throw Error('CTE 장 배치 판본이 일치하지 않습니다.');
      m=cteCampaignMap(packet,packet.campaign.manifest);
    }else if(preview){
      m=await load('data/yeonmok.json',entryRetryDelays,'skill presentation map');
    }else{
      const {cteRuntimeMap}=await import('./cte/map.mjs');
      m=cteRuntimeMap(packet);
    }
    const f={width:m.width*m.tileWidth,height:m.height*m.tileHeight};
    const files=editorTest||preview?new Map():fieldTextures(campaignCte?{...m,objects:[]}:m,id);
    const images=new Map(await Promise.all([...files].map(async ([key,path])=>[key,await bitmap('assets/'+path,key)])));
    const [{world3dScene},{createWorldCombat}]=await Promise.all([
      import('./world3d-view.mjs'),import('./world3d-combat.mjs')]);
    const {elevationRevision}=packet;
    if(elevationRevision!==m.meta.elevationRevision)throw Error('고도 원본과 물리 지형 판본이 다릅니다.');
    const spatial=createWorldCombat(m,packet);
    const terrain=terrainSpace(m,spatial),projection=groundProjection(terrain.cell,m.tileWidth,m.tileHeight);
    const Engine=spatialEngine(G.HONRO_CORE,terrain,projection,spatial);
    if(preview){
      const Scene=await world3dScene(null,{base,map:m,projection,packet,spatial,previewOnly:true});
      const item={Scene,spatial,space:terrain,Engine};
      loaded.set(key,item);return item;
    }
    const Standard=groundScene(G.HonroScene,terrain,images,projection,f,null,null,true);
    const Scene=await world3dScene(Standard,{base,map:m,field:f,projection,packet,spatial,beforeRenderer});
    const item={images,map:m,space:terrain,field:f,projection,Engine,Scene,elevationRevision,spatial,packet};
    // The prologue/tavern never displays a minimap. Build it cooperatively
    // only when selectField mounts the battle, not underneath the first still.
    loaded.set(key,item);return item;
  })();
  loading.set(key,promise);try{return await promise;}finally{loading.delete(key);}
}
function selectField(id,version=defaultVersion(id)){
  const chapter=loaded.get(fieldKey(id,version));if(!chapter)throw Error('아직 불러오지 않은 전장 '+id);
  skills.A11.desc=spatialDropDescription;
  product.skillPresentation=skillPresentation;
  for(const [id,row] of Object.entries(skillPresentation))Object.assign(skills[id],{name:row.name,desc:row.desc});
  Object.assign(stakeEffect,spatialStake);
  Object.assign(skyEffect,spatialSky);
  for(const row of majorEquipment)Object.assign(row.effect,row.spatial);
  ({map,space}=chapter);Object.assign(product,{space,projection:chapter.projection,Engine:chapter.Engine,Scene:chapter.Scene,spatial:chapter.spatial});
  viewW=map.width*map.tileWidth;viewH=map.height*map.tileHeight;
  miniFrame=minimapFrame(chapter);
  miniGround=chapter.mini??=minimapGround(chapter);
  return chapter;
}
product.openMapRest=async(id,host,classes,isCurrent)=>{
  if(!campaignField(id)||!product.campaignRests?.[id])return null;
  const chapter=await loadField(id);
  if(!chapter.packet?.campaign?.rest)return null;
  return chapter.Scene.openMapRest?.(host,classes,isCurrent);
};
product.restReady=app=>app.ui2Rest?.view.dataset.ready==='true'&&app.root.contains(app.ui2Rest.view);
product.beginRestDeparture=(app,id,kind,commit)=>{
  if(app.screen!=='rest'||G.HonroRestJourney.restNext(app)?.stageId!==id)return false;
  if(id!==1||product.campaignRests?.[id]?.departureMode!=='authored-cinematic')return false;
  if(!product.restReady(app)||app.dialogue)return true;
  return app.ui2Rest.renderer.depart(commit);
};
installRiverStory();
installSpatialPreviews(G,()=>loadField(1,previewVersion));
// World art is mounted by the native entry controller on demand.
product.controls={x:0,y:0};
// Save and skill formulas retain their native precision. HUD points use tenths.
product.movePoints=value=>Math.round(Math.max(0,value)/10);
product.atGroundSite=(b,u,m,radius)=>{
  if(!m||u.dead||u.hp<=0)return false;
  const p=center(u);
  if(Math.hypot(p.x-m.x,p.y-m.y)>radius)return false;
  if(!b.tvMap3&&!b.tvCteCampaign)return true;
  const world=product.spatial,engine=G.HonroApp?.engine;
  const position=engine?.b===b?engine.actorWorld(u):world.toWorld(p.x,p.y);
  const {x,y,z}=position,goal=world.toWorld(m.x,m.y,0,m.surfaceId,Number.isFinite(m.z)?m.z+.035:Infinity);
  const floor=world.support(x,y,z+.035,surface=>surface.landable);
  const target=world.support(goal.x,goal.y,goal.z+.035,surface=>surface.landable);
  const offset=.22;
  return !!floor&&!!target&&Math.abs(z-floor.z)<.06&&Math.abs(z-goal.z)<.42&&
    !world.collision.sweep({x,y,z:z+offset},{...goal,z:goal.z+offset},0);
};
product.arrivalRadius=arrivalRadius;
product.atExit=(b,u,m)=>product.atGroundSite(b,u,m,arrivalRadius(120));
product.map3SpawnActions=group=>map3SpawnActions(product.space,group);
product.rescueGuardOnShelf=(b,u,target)=>{
  const e=G.HonroApp?.engine,world=product.spatial;
  const foot=unit=>e?.b===b?e.actorWorld(unit):world.toWorld(center(unit).x,center(unit).y);
  const support=unit=>{const p=foot(unit);return world.support(p.x,p.y,p.z+.035,t=>t.landable);};
  const a=support(u),z=support(target);
  return !!a&&!!z&&Math.abs(a.z-z.z)<.42&&
    !world.collision.sweep({...a,z:a.z+.64},{...z,z:z.z+.64},.03);
};

const nativeCapacity=G.HonroEncounters.populationCap;
G.HonroEncounters.populationCap=b=>b.honroTopview&&Number.isInteger(b.tvPopulation)&&b.honroStage!==8?b.tvPopulation:nativeCapacity(b);
const rules=G.HonroStageRules, sanitize=rules.sanitizeStageBattle;
rules.sanitizeStageBattle=b=>b?.honroTopview?b:sanitize(b);
const place=G.HonroTerrain.place;
G.HonroTerrain.place=function(b,u,options){
  if(!b.honroTopview)return place.call(this,b,u,options);
  const pos=Number.isFinite(options?.x)&&Number.isFinite(options?.y)?{x:options.x,y:options.y}:center(u);
  const others=b.units.filter(v=>v.id!==u.id),accept=options?.accept?(p=>options.accept(p.x,p.y+u.h*.5)):null;
  const free=space.free(pos,u.r,options?.flying,others,accept,options?.clearance??4);
  const p=free&&(!Number.isFinite(options?.maxDistance)||Math.hypot(free.x-pos.x,free.y-pos.y)<=options.maxDistance)?free:null;
  return p?{x:p.x,y:p.y+u.h*.5}:null;
};
const top=G.HonroWorld.top;
G.HonroWorld.top=function(b,x,y,...args){return b.honroTopview?(Number.isFinite(y)?y:space.point(map.meta.stage>1?'start':'cart-wave').y):top.call(this,b,x,y,...args);};
const loader=G.HonroCampaignLoader;
const inAct=id=>Number.isInteger(id)&&id>=1&&id<=10;
const restartSavedBattle=new WeakSet();
const compatibleSurface=(b,chapter)=>b.honroTopview===1&&matchesCteCampaignSave(b,chapter)&&!G.HonroCampaignMapRevision.obsolete(b)&&!unsupportedWorldSkillSave(b);
product.restBattleNeedsRestart=b=>{
  if(!inAct(b?.honroStage)||!b.session||!Array.isArray(b.units)||['won','lost'].includes(b.phase))return false;
  const chapter=loaded.get(fieldKey(b.honroStage,defaultVersion()));
  return b.honroTopview!==1||G.HonroCampaignMapRevision.obsolete(b)||unsupportedWorldSkillSave(b)||
    !!chapter&&!matchesCteCampaignSave(b,chapter);
};
function showCteRestart(app){
  const skill=unsupportedWorldSkillSave(app.profile.honroBattle);
  const title=skill?'현재 전투 규격으로 다시 시작':'현재 지도에서 다시 시작';
  const reason=skill?'저장된 전투에는 이전 규격의 반탄파가 비행 중입니다.':'저장된 전투는 이전 지도에서 진행했습니다.';
  const action=skill?'이 장 다시 시작':'현재 지도에서 시작';
  app.open('<h2>'+title+'</h2><p>'+reason+' 이 장을 처음부터 다시 시작합니다. 성장·장착·완료 기록을 이어서 사용합니다.</p><div class="actions"><button data-action="close">취소</button><button class="primary" data-action="confirm-cte-restart">'+action+'</button></div>','cte-restart');
}
const readStage=id=>Promise.all([campaignPacket(id),loader.ensureStage(id)]);
product.resolveTitleRoute=async(app,kind)=>{
  const p=app.profile,b=p.honroBattle;
  const stills=G.HonroCampaignStills,rest=G.HonroRestJourney;
  const opening=kind==='new'||kind==='debug-opening'||kind==='rest'&&stills.canOpenFresh(app);
  if(opening)return {prepare:beforeRenderer=>{
    readStage(1).catch(()=>{});
    // Compile the shared field only after the outgoing DSS gives up its context.
    // Neither asset loading nor the 3D first frame can delay the prologue itself.
    loadField(1,defaultVersion(1),beforeRenderer).catch(()=>{});
    import('./ui2-rest.mjs').catch(()=>{});
    return stills.prepareTitleStill();
  }};
  const ending=G.HonroActEndings.pending(app);
  if(ending)return {prepare:()=>ending.stillsVersion===1
    ?stills.prepareTitleStill(ending):G.HonroActEndings.preload(app,ending.stage)?.ready};
  const resume=kind==='continue'||kind==='restart'||kind==='rest'&&
    (p.honroMapRestart||b&&!rest.canSuspend(p,b)&&!app.debugMode);
  const battle=resume?b:null;
  const id=p.honroMapRestart||battle?.honroStage||
    (resume?G.HonroCampaignLoader.destination(p):rest.titleRestStage(app));
  if(!inAct(id))return {};
  if(battle&&kind!=='restart'&&inAct(battle.honroStage)){
    const packet=await campaignPacket(battle.honroStage);
    if(battle.honroTopview!==1||!matchesCteCampaignPacket(battle,packet)||G.HonroCampaignMapRevision.obsolete(battle)||unsupportedWorldSkillSave(battle)){
      restartSavedBattle.add(battle);
      return {confirm:()=>showCteRestart(app)};
    }
  }
  return {prepare:async beforeRenderer=>{
    if(resume){
      await Promise.all([loadField(id,defaultVersion(id),beforeRenderer),loader.ensureStage(id)]);
      if(battle&&kind!=='restart')await G.HonroCampaignLoader.ensureBattleArt(battle);
    }else{
      await loadField(id,defaultVersion(id),beforeRenderer);
    }
  }};
};
product.prefetchOpeningRest=app=>{
  if(!G.HonroCampaignStills.canOpenFresh(app))return;
  campaignPacket(1).catch(()=>{});
  readStage(1).catch(()=>{});
  import('./ui2-rest.mjs').catch(()=>{});
};
const journey=G.HonroJourneyContent, nativeNext=journey.next;
journey.next=profile=>{const q=nativeNext(profile);return q&&inAct(q.stageId)?q:null;};
G.HonroCampaignLoader={...loader,destination:profile=>Math.min(10,loader.destination(profile)),has(id,mode){
  return inAct(id)&&loaded.has(fieldKey(id,mode==='practice'?practiceVersion:defaultVersion(id)))&&loader.has(id);
},
  prewarmNext(id){
    if(id<10){loader.prewarmNext(id);campaignPacket(id+1).catch(()=>{});}
  },
  hasBattleArt(b){
    if(restartSavedBattle.has(b))return true;
    const art=loader.hasBattleArt?.(b)??true;
    if(!art||!inAct(b?.honroStage))return art;
    const chapter=loaded.get(fieldKey(b.honroStage,defaultVersion()));
    return compatibleSurface(b,chapter);
  },
  async ensureBattleArt(b){
    const id=b?.honroStage;
    if(!inAct(id))return loader.ensureBattleArt?.(b);
    const chapter=await loadField(id);
    if(!compatibleSurface(b,chapter)){restartSavedBattle.add(b);return;}
    await loader.ensureBattleArt?.(b);
  },
  async ensureStage(id,mode){
    if(!inAct(id))throw Error('탑뷰 1막의 마지막 장은 소단 — 놓지 못한 밤입니다.');
    try{await Promise.all([loadField(id,mode==='practice'?practiceVersion:defaultVersion(id)),loader.ensureStage(id)]);}
    catch(error){console.error(`[Topview chapter ${id} entry]`,error);throw error;}
  }
};
installChapterMotion(product);
installCutsceneDirector(product);
function prepare(b,stage,spatial) {
  if(b.honroTopview){
    if(b.honroTopview!==1||!inAct(b.honroStage))throw Error('알 수 없는 탑뷰 지도 판본');
    return;
  }
  if(map.meta.cteCampaign&&b.mode==='campaign'){
    prepareMap3(b,space,stage);projectBattle(b,space);return;
  }
  if(b.honroStage!==1||b.mode!=='practice'||!spatial)throw Error('장 배치가 없습니다.');
  b.honroTopview=1;b.tvTerrainRevision=map.meta.revision;
  if(spatial?.cte)b.tvCteMapId=spatial.cte.mapId;
  b.tvPopulation=b.units.filter(u=>u.side===1).length+(b.honroEvents??[]).filter(ev=>ev.once&&ev.action?.type==='spawn').reduce((n,ev)=>n+ev.action.n,0);
  b.width=space.width;b.height=space.height;b.vertical=false;
  for(const key of ['terrain','waters','drafts','fields','decor','honroElements','honroWorldTerrain','honroLandmarks','honroSurfaceZones','routePoints'])b[key]=[];
  b.wind=b.practiceWind;const cross=space.point('crosswind');
  b.physics=G.HONRO_CORE.makePhysics({gravity:{x:0,y:0},regions:[{id:'개울 횡풍',x:cross.x-330,y:cross.y-280,w:660,h:560,gravity:{x:-65,y:115},projectileOnly:true}]});
  placePractice(b,space,spatial);
  b.sceneVersion++;
}

function minimapGround(chapter){
  const {map,field,images,packet,spatial}=chapter,{left,top,width:W,height:H}=minimapFrame(chapter);
  const cv=document.createElement('canvas');cv.width=460;cv.height=Math.round(460*H/W);
  const c=cv.getContext('2d'),preview=new Image();
  const trees=map.objects.slice().sort((a,b)=>a.y-b.y);
  const blocked=riverPath(map.blockedWater||[]),water=riverPath(map.river||[]);
  async function paint(){
    c.setTransform(cv.width/W,0,0,cv.height/H,-left*cv.width/W,-top*cv.height/H);c.fillStyle='#294952';c.fillRect(left,top,W,H);
    if(preview.naturalWidth)c.drawImage(preview,0,0,W,H);
    if(packet?.cte){
      const colors={grass:'#63765a',path:'#a49370',dirt:'#7b6755',rock:'#727775',water:'#4f7b86',stairs:'#b8a787',ramp:'#a49370',cteDeck:'#c09c6e'};
      for(const [material,points] of Object.entries(packet.surfaces)){
        if(!colors[material])continue;
        let surface=new Path2D(),slice=performance.now();
        for(let i=0;i<points.length;i+=9){
          surface.moveTo(points[i],points[i+2]);
          surface.lineTo(points[i+3],points[i+5]);
          surface.lineTo(points[i+6],points[i+8]);surface.closePath();
          // A single stage-wide compound path makes Canvas tessellation stall
          // the opening (62 s in the reported first-cut reproduction). Keep
          // the same baked triangles, but rasterize bounded batches and yield
          // to input/paint rather than hiding synchronous work in a Promise.
          if(i%2304===2295||i+9===points.length){
            c.fillStyle=colors[material];c.fill(surface);surface=new Path2D();
            if(performance.now()-slice>8){
              await new Promise(resolve=>setTimeout(resolve,0));slice=performance.now();
            }
          }
        }
      }
      c.strokeStyle='#29302d';c.lineWidth=3/spatial.scale;c.beginPath();
      for(const {ends:[a,b]} of packet.cte.cliffs){
        c.moveTo(...a);c.lineTo(...b);
      }
      c.stroke();
      drawDoodads();
      return;
    }
    if(map.meta.map3){
      for(const [tier,rings] of Object.entries(map.relief.levels)){
        c.fillStyle=['#567164','#63775d','#77856c','#8a8c73','#a3a085','#b7ad95'][tier];
        c.fill(riverPath(rings),'evenodd');
      }
      c.strokeStyle='#a69974';
      for(const route of map.trails){
        c.lineWidth=route.width*.46;c.beginPath();
        route.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
      }
    }
    c.fillStyle='#111c24a6';c.fill(riverPath(map.relief?.void||[]),'evenodd');
    for(const f of map.relief?.faces||[]){
      c.fillStyle='#1a252a4d';c.fill(riverPath(f.face),'evenodd');
    }
    c.fillStyle='#121c233e';c.fill(blocked,'evenodd');c.fillStyle='#527d8063';c.fill(water,'evenodd');
    drawDoodads();
    for(const link of [...(map.decks||[]).map(d=>[d.start,d.end]),...(map.relief?.connectors||[]).map(v=>v.axis)]){
      c.beginPath();c.moveTo(...link[0]);c.lineTo(...link[1]);c.strokeStyle='#e5c993a6';c.lineWidth=8;c.stroke();
    }
  }
  function drawDoodads(){
    for(const obj of trees){
      const anchor=obj.cteAnchor;
      if(anchor&&(anchor.x<left||anchor.x>left+W||anchor.y<top||anchor.y>top+H))continue;
      const scale=anchor?spatial.scale:1,width=obj.width/scale,height=obj.height/scale;
      const x=(anchor?anchor.x:obj.x*map.tileWidth)-width*obj.anchor[0];
      const y=(anchor?anchor.y:obj.y*map.tileHeight)-height*obj.anchor[1];
      const base=images.get(obj.asset)||images.get(obj.asset+'-base'),cap=images.get(obj.asset+'-roof')||images.get(obj.asset+'-crown');
      if(base)c.drawImage(base,x,y,width,height);
      if(cap)c.drawImage(cap,x,y,width,height);
    }
  }
  performance.mark('honro-minimap-start');
  paint().then(()=>performance.mark('honro-minimap-ready')).catch(error=>console.warn('Minimap terrain',error));
  if(!map.meta.map3&&!map.meta.cte){preview.onload=paint;preview.src=new URL('assets/terrain/'+(field.folder||'yeonmok')+'/preview.webp',base);}
  return cv;
}
product.windDial=function(app,u){
  const dial=document.querySelector('.tv-wind');if(!dial||!u)return;
  const e=app.engine,sk=G.HONRO_CORE.SKILLS[app.selected]||G.HONRO_CORE.SKILLS.A01;
  const muzzle=e.projectileOrigin(u,sk,u.angle,app.charging?app.power:u.lastPower);
  const v=e.forceSample({...muzzle,wind:sk.wind,gravityScale:sk.gravity??1,skill:sk.id,mode:sk.mode});
  const screen=(app.scene?.directionProjection?.(u,bowPlane)||product.projection).forward(v.x,v.y),strength=Math.round(Math.hypot(v.x,v.y));
  const angle=(Math.atan2(screen.x,-screen.y)*180/Math.PI+360)%360;
  const label=strength?['북','북동','동','남동','남','남서','서','북서'][Math.round(angle/45)%8]+' '+strength:'잔잔';
  const sig=label+'|'+Math.round(angle);
  if(dial.dataset.reading===sig)return;
  dial.dataset.reading=sig;dial.dataset.calm=String(!strength);
  dial.style.setProperty('--bearing',angle+'deg');dial.style.setProperty('--reach',Math.min(1,strength/160).toFixed(2));
  dial.querySelector('small').textContent=label;dial.setAttribute('aria-label','바람 '+label);
};
product.minimap=function(app){
  if(!app.minimapVisible||!app.scene)return;
  const cv=document.getElementById('minimap'),dpr=Math.min(2,devicePixelRatio||1);
  let layout=miniLayouts.get(cv);
  if(layout?.frame!==miniFrame||layout.vw!==innerWidth||layout.vh!==innerHeight){
    const ratio=miniFrame.width/miniFrame.height;
    const maxHeight=getComputedStyle(cv).maxHeight;
    const heightCap=maxHeight.endsWith('px')?parseFloat(maxHeight):Infinity;
    const nominalWidth=innerWidth<700?100:145;
    const w=miniFrame.world?Math.max(1,Math.floor(Math.min(nominalWidth,heightCap*ratio))):nominalWidth;
    const h=Math.max(1,Math.round(w/ratio));
    layout={frame:miniFrame,vw:innerWidth,vh:innerHeight,w,h};
    miniLayouts.set(cv,layout);
  }
  const {w,h}=layout;
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)||cv.style.width!==w+'px'){
    cv.style.setProperty('width',w+'px','important');cv.style.setProperty('height',h+'px','important');
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  }
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.imageSmoothingEnabled=true;c.drawImage(miniGround,0,0,w,h);
  const {left,top,width,height,world}=miniFrame;
  const sx=w/width,sy=h/height,scene=app.scene,engine=app.engine;
  const inside=p=>p.x>=left&&p.x<=left+width&&p.y>=top&&p.y<=top+height;
  const mapPoint=p=>({x:(p.x-left)*sx,y:(p.y-top)*sy});
  for(const a of engine.b.units){
    if(a.dead)continue;
    const foot=world?engine.actorWorld(a):center(a);
    if(!inside(foot))continue;
    const {x,y}=mapPoint(foot);
    c.fillStyle=a.side===0?'#f7e4a2':a.side===2||a.honroAlly?'#ddbc76':a.awake?'#ef8579':'#a88178';
    c.beginPath();c.arc(x,y,a.side===0?3:1.8,0,Math.PI*2);c.fill();
  }
  if(!scene.viewport||!Number.isFinite(scene.cx))return;
  for(const t of scene.activeTargets||[]){
    const p=world?product.spatial.toWorldXY(t.x,t.y):t;
    if(!inside(p))continue;
    const {x,y}=mapPoint(p);
    c.strokeStyle='#ffdf91';c.lineWidth=1.3;c.beginPath();
    c.moveTo(x,y-3);c.lineTo(x+3,y);c.lineTo(x,y+3);c.lineTo(x-3,y);c.closePath();c.stroke();
  }
  const lens=scene.currentLens();
  const view=world?scene.minimapView():{focus:{x:scene.cx,y:scene.cy},direction:{x:-Math.sin(lens.yaw),y:-Math.cos(lens.yaw)}};
  const shape=world
    ?minimapFootprint(view.corners,width,height,left,top)
    :minimapFootprint(lens.corners,viewW,scene.world3d?viewH:undefined);
  c.beginPath();
  shape.forEach((p,i)=>{const {x,y}=mapPoint(p);if(i)c.lineTo(x,y);else c.moveTo(x,y);});
  c.closePath();c.strokeStyle='#e8dcc9';c.lineWidth=.9;c.stroke();
  if(inside(view.focus)){
    const {x,y}=mapPoint(view.focus),dx=view.direction.x*sx,dy=view.direction.y*sy,len=Math.hypot(dx,dy);
    if(!(len>1e-8))return;
    const u=dx/len,v=dy/len;
    c.beginPath();c.moveTo(x+u*11,y+v*11);c.lineTo(x-u*3-v*3,y-v*3+u*3);c.lineTo(x-u*3+v*3,y-v*3-u*3);
    c.closePath();c.fillStyle='#edcb8d';c.fill();
  }
};
const tickUnitInfo=G.HonroUnitInfo.tick;
G.HonroUnitInfo.tick=function(app){
  tickUnitInfo(app);
  const scene=app.scene,panel=document.getElementById('unit-info');
  if(innerWidth<=600||!scene?.pickScreenUnit||!panel||panel.hidden)return;
  const u=app.engine.unit(scene.inspectUnitId);if(!u)return;
  const foot=center(u),body=actorBody(u),pt=scene.screenPoint(foot.x,foot.y,body.size+body.lift),z=pt.scale;
  if(scene.world3d&&pt.depth<=.08)return;
  const bounds=scene.canvas.getBoundingClientRect(),r=panel.getBoundingClientRect();
  const deck=document.getElementById('battle-bottom')?.getBoundingClientRect();
  const roof=Math.max(76,bounds.top+8),floor=Math.min(bounds.bottom,deck?.top??bounds.bottom)-10;
  const x=bounds.left+pt.x,y=bounds.top+pt.y,offset=body.rx*z+12;
  panel.style.left=Math.max(12,Math.min(innerWidth-r.width-12,x+offset+r.width>innerWidth-12?x-offset-r.width:x+offset))+'px';
  panel.style.top=Math.max(roof,Math.min(floor-r.height,y))+'px';
};
product.helpControls=`<section><h3>이동과 조준</h3><p>터치에서는 왼쪽 원형 패드로 걷습니다. 조준 모드를 켜고 패드를 밀면 가리킨 방향으로 서서히 조준합니다. 전장의 적을 누르면 정보가 열리고, 행동할 수 있는 동행을 누르면 교대합니다.</p><p>컴퓨터에서는 방향키나 WASD로 걷고, 지면을 우클릭하면 이동하며, 버튼을 누른 채 커서를 옮기면 목적지가 바뀝니다. Z로 조준 모드를 전환하거나 Shift를 누른 동안 방향키로 정밀 조준하세요. 조준 중 지점을 좌클릭하면 바로 겨눕니다. 설정의 플레이 메뉴에서 조준·충전 속도를 조절할 수 있습니다.</p><p>연목 Full 3D에서는 Ctrl을 누른 채 좌드래그하거나, 화면 위의 두 손가락을 함께 옮겨 시점을 돌립니다. 두 손가락 간격으로 확대·축소하고 ↶ 버튼으로 기본 시점에 돌아옵니다.</p></section>
<section><h3>사격과 엄호</h3><p>이동 모드에서 Space를 누르면 점프합니다. 조준 모드에서는 발사 버튼이나 Space를 누른 채 힘을 모았다가 놓으세요. 다리와 물길 건너편도 겨눌 수 있습니다. 바위나 동행이 먼저 맞는지 예상 궤적을 확인하세요. F는 수비, 1–4는 기예 선택, E는 가까운 목표와 상호작용입니다.</p></section>
<section><h3>화면 둘러보기</h3><p>전장이나 미니맵을 끌어 둘러보고, 휠 또는 두 손가락으로 확대합니다. 동행 초상을 누르면 그 동행으로 시야를 되돌립니다.</p></section>`;
product.configure=function(App) {
  const P=App.prototype,mount=P.mount,launch=P.launch,cancel=P.cancelInput,charge=P.beginCharge,rest=P.showRest,title=P.showTitle;
  const {renderBattleFrame,releaseCharge,stopBattle,flushBattleSave,retry,resultContinue,updateAudio}=P;
  function mixBattle(app){
    const b=app.engine?.b;
    updateTavernAudio(app,{stage:!app.training?b?.honroStage:0,battle:true,
      silent:app.modal.classList.contains('open')||document.hidden});
  }
  P.updateAudio=function(...args){
    const result=updateAudio.apply(this,args);
    if(this.screen==='battle')mixBattle(this);
    else if(this.screen!=='rest'&&this.screen!=='camp')updateTavernAudio(this);
    return result;
  };
  const continueCampaign=P.continue;
  const open=P.open,selectHero=P.selectHero,startTraining=P.startTraining;
  let selectingHero=false;
  P.selectHero=function(...args){
    selectingHero=true;
    try{return selectHero.apply(this,args);}
    finally{selectingHero=false;}
  };
  P.open=function(html,kind,...args){
    if(product.cteEditorTest&&(kind==='pause-dialog'||kind==='result')){
      const result=open.call(this,html,kind,...args);
      const exit=this.modal.querySelector(kind==='pause-dialog'
        ?'[data-action="rest"],[data-action="title"]':'[data-action="result-continue"]');
      if(exit){
        const text=exit.querySelector('strong')??exit;
        text.textContent='맵에디터로 돌아가기';
        if(kind==='pause-dialog')exit.dataset.action='title';
      }
      return result;
    }
    if(kind!=='settings-dialog'||this.settingsPage!=='screen'||this.scene?.world3d)return open.call(this,html,kind,...args);
    const settings=this.profile.settings,on=settings.perspective!==false;
    const amount=perspectiveAmount(settings.perspectiveAmount);
    const controls=`<div class="setting">
      <label for="tv-perspective">전장 원근감</label>
      <input id="tv-perspective" type="checkbox" data-setting="perspective" ${on?'checked':''}>
    </div><div class="volume-setting">
      <label for="tv-perspective-amount">원근 강도 <output data-volume-for="perspectiveAmount">${Math.round(amount*100)}%</output></label>
      <input id="tv-perspective-amount" type="range" min="0" max="1" step=".01" value="${amount}" data-setting="perspectiveAmount" ${on?'':'disabled'}>
    </div>`;
    const result=open.call(this,html.replace(/(<\/div>)$/,controls+'$1'),kind,...args);
    const toggle=this.modal.querySelector('#tv-perspective');
    const slider=this.modal.querySelector('#tv-perspective-amount');
    const output=this.modal.querySelector('[data-volume-for="perspectiveAmount"]');
    toggle.addEventListener('change',()=>{slider.disabled=!toggle.checked;});
    slider.addEventListener('input',()=>{
      // Preview while dragging. The native settings handler persists on change.
      settings.perspectiveAmount=slider.valueAsNumber;
      output.textContent=Math.round(slider.valueAsNumber*100)+'%';
    });
    return result;
  };
  P.showTitle=function(...args){
    if(product.cteEditorTest){
      if(this.customMap||this.screen==='battle')this.exitCteEditorTest();
      return;
    }
    if(this.training)return title.apply(this,args);
    const p=this.profile,j=p.honroJourney;
    if(j&&!j.topviewAct1Campaign&&!this.debugMode&&!this.profileStore.locked){
      // The one-chapter product put completed players back at chapter one's rest.
      // Restore its next rest, retaining records and earned growth.
      const oldEnding=j.restStageId===1&&j.stageId===1&&p.lastStage===1&&p.cleared[1]&&!p.cleared[2]&&!p.honroBattle&&!p.honroActEnding;
      j.topviewAct1Campaign=1;
      if(oldEnding){j.restStageId=2;delete j.pendingDirect;this.persist();}
    }
    return title.apply(this,args);
  };
  P.showRest=function(...args){
    if(product.cteEditorTest)return this.exitCteEditorTest();
    if(this.profile.cleared[10]&&this.profile.seen?.['act-ending-v1:10']&&!this.profile.honroBattle&&!this.profile.honroActEnding&&!this.debugRestStage&&
      !this.restDestination&&!this.profile.honroJourney?.restStageId){
      delete G.HonroRestJourney.state(this.profile).restStageId;
      this.persist();
      return this.screen==='act-ending'?this.showTitle():this.showMap();
    }
    return rest.apply(this,args);
  };
  P.cancelInput=function({keepPan=false,keepFpsLock=false,keepCamera=false}={}){
    const result=cancel.call(this);
    product.resetFieldInput?.(selectingHero||keepPan,keepFpsLock,keepCamera);
    return result;
  };
  function rememberView(app){
    const b=app.engine?.b,s=app.scene;
    if(!product.ui3b||!s?.world3d||!b||app.training||app.customMap||app.dialogue||app.done)return;
    const {cx,cy,zoomLevel,viewYaw,viewPitch,manual,artilleryView}=s;
    if(![cx,cy,zoomLevel,viewYaw,viewPitch].every(Number.isFinite))return;
    const view={cx,cy,zoomLevel,viewYaw,viewPitch,manual:!!manual,artilleryView:!!artilleryView};
    if(Object.keys(view).every(key=>view[key]===b.tvSavedView?.[key]))return;
    b.tvSavedView=view;
    return true;
  }
  P.stopBattle=function(...args){rememberView(this);this.scene?.disposeFpsAim?.();return stopBattle.apply(this,args);};
  P.flushBattleSave=function(...args){
    // A camera-only gesture can be the last input before pagehide.
    if(rememberView(this))this.dirty=true;
    return flushBattleSave.apply(this,args);
  };
  P.continue=function(...args){
    const saved=this.profile.honroBattle,id=saved?.honroStage;
    if(inAct(id)&&restartSavedBattle.has(saved)){
      showCteRestart(this);
      return;
    }
    return continueCampaign.apply(this,args);
  };
  P.confirmCteRestart=function(){
    const saved=this.profile.honroBattle;
    if(this.modalKind!=='cte-restart'||!restartSavedBattle.has(saved))return;
    const commit=()=>{
      this.close();
      G.HonroCampaignMapRevision.discard(this.profile,{incompatibleSurface:true});
      return continueCampaign.call(this);
    };
    if(!product.commitTitleRoute?.(this,'restart',commit))return commit();
  };
  P.renderBattleFrame=function(...args){
    this.scene?.syncAim3d?.();
    const result=renderBattleFrame.apply(this,args);
    mixBattle(this);
    const height=this.scene?.cteHeight,u=this.engine?.active;
    if(height&&u){
      const z=this.engine.actorWorld(u).z.toFixed(1)+' m';
      if(height.textContent!==z)height.textContent=z;
    }
    if(this.charging&&this.scene?.aim3dHud)product.renderAim3dHud?.(this);
    return result;
  };
  P.beginCharge=function(){
    this.scene?.syncAim3d?.();
    const ok=charge.call(this);
    if(ok){
      this.scene?.startAim3dCharge?.();
      product.cancelFieldMove?.();
    }
    return ok;
  };
  P.releaseCharge=function(source){
    if(!this.scene?.fpsOwnsCharge||source==='fps')return releaseCharge.call(this);
  };
  const battleTitleMarkup=P.battleTitleMarkup;
  P.battleTitleMarkup=function(){
    if(product.cteEditorTest)return '<b class="cte-editor-map-title"></b><output class="cte-height" aria-label="현재 절대 고도"></output>';
    return battleTitleMarkup.call(this);
  };
  P.mount=function(b,opts){
    this.scene?.disposeFpsAim?.();
    const version=b.tvCteEditorTest?editorTestVersion
      :b.mode==='practice'?practiceVersion:defaultVersion();
    const chapter=selectField(b.honroStage,version);
    if(version===CTE_CAMPAIGN&&!opts?.freshReport&&!compatibleSurface(b,chapter))
      throw Error(unsupportedWorldSkillSave(b)
        ?'이전 규격의 반탄파 비행 기록입니다. 타이틀의 이어하기에서 현재 장 재시작을 확인해 주세요.'
        :'저장한 CTE 지형 판본을 찾을 수 없습니다.');
    if(chapter.elevationRevision)b.tvElevationRevision=chapter.elevationRevision;
    if(chapter.map.meta.cteCampaign){
      b.tvCteCampaign=version;b.tvCteMapId=chapter.packet.cte.mapId;
      b.tvCteBindingRevision=chapter.packet.campaign.bindingRevision;
    }
    if(!opts?.freshReport&&chapter.spatial){
      for(const u of b.units){
        const saved=u.tvAimElevation?.skill;
        if(saved&&u.side===0&&!u.summoned&&G.HonroStakeCrossing.skills(b,u).includes(saved))this.selectedByUnit[u.id]=saved;
      }
    }
    prepare(b,this.stage,chapter.spatial);
    const bounds={left:0,top:0,right:space.width,bottom:space.height};
    const localBounds=([x,y,z,w])=>{
      const a=chapter.spatial.toLegacy({x,y}),end=chapter.spatial.toLegacy({x:z,y:w});
      return {left:a.x,top:a.y,right:end.x,bottom:end.y};
    };
    b.honroPlayBounds=chapter.packet?.cte?localBounds(chapter.packet.cte.playBounds):bounds;
    b.honroTerrainBounds={...bounds};
    b.honroCamera={...b.honroCamera,focusBounds:chapter.packet?.cte?localBounds(chapter.packet.cameraBounds):{...bounds}};
    const result=mount.call(this,b,opts);bindField(this);
    const v=b.tvSavedView,s=this.scene;
    if(product.ui3b&&!opts?.freshReport&&!this.dialogue&&s.world3d&&v&&[v.cx,v.cy,v.zoomLevel,v.viewYaw,v.viewPitch].every(Number.isFinite)){
      s.viewYaw=v.viewYaw;s.viewPitch=v.viewPitch;s.placeCamera(v.cx,v.cy,v.zoomLevel);
      if(v.manual)G.HonroAttackCamera?.manual(s);
      if(v.artilleryView)s.setArtilleryView(true);
    }
    return result;
  };
  P.launch=function(id=1,training=false,skill=null){
    if(product.cteEditorTest)return this.retry();
    if(!inAct(id)||training&&id!==1){this.notify('탑뷰 1막은 소단의 동쪽 외문까지 이어집니다.');return;}
    if(G.HonroCampaignEntry.defer(this,id,()=>this.launch(id,training,skill),null,training?'practice':'campaign'))return;
    return launch.call(this,id,training,skill);
  };
  P.launchCteEditorTest=async function(){
    const chapter=await loadField(1,editorTestVersion);
    const engine=editorTestRuntime.launchCteEditorBattle(this,chapter);
    G.HonroStartup.ready();
    editorTestRuntime.reportCtePlaytest('ready');
    return engine;
  };
  P.exitCteEditorTest=function(){
    this.stopBattle();
    this.close();
    this.screen='title';
    const link=document.createElement('a');
    link.href=new URL('editor/',base);
    link.textContent='맵에디터로 돌아가기';
    this.root.replaceChildren(link);
    this.updateAudio();
    editorTestRuntime.reportCtePlaytest('exit');
  };
  P.retry=function(...args){
    if(!product.cteEditorTest)return retry.apply(this,args);
    return this.launchCteEditorTest().catch(error=>{
      console.error(error);
      this.notify(error.message);
      editorTestRuntime.reportCtePlaytest('error',error);
    });
  };
  P.resultContinue=function(...args){
    if(product.cteEditorTest)return this.exitCteEditorTest();
    return resultContinue.apply(this,args);
  };
  P.startTraining=function(){
    if(G.HonroRestJourney.canPractice(this)===false||!G.HonroSplitCampaign.allowLaunch(this,1,true))return;
    if(G.HonroCampaignEntry.defer(this,1,()=>this.startTraining(),null,'practice'))return;
    return startTraining.call(this);
  };
  P.displayAngle=function(u){const a=u.angle*Math.PI/180,v=(this.scene?.directionProjection?.(u,bowPlane)||product.projection).forward(Math.cos(a),-Math.sin(a));return (Math.atan2(v.x,-v.y)*180/Math.PI+360)%360;};

}
function bindField(app){
  const scene=app.scene,canvas=scene.canvas,control=product.controls,stick=document.getElementById('joystick');
  const engine=app.engine,battle=engine.b,aim3d=engine.usesHybridAim;
  if(engine.combat3d?.cte)scene.cteHeight=app.root.querySelector('.cte-height');
  const moveCursor=document.createElement('span');
  moveCursor.className='tv-move-cursor';moveCursor.hidden=true;moveCursor.setAttribute('aria-hidden','true');
  for(let i=0;i<4;i++)moveCursor.append(document.createElement('i'));
  canvas.after(moveCursor);
  moveCursor.addEventListener('animationend',ev=>{if(ev.target===moveCursor&&!moveHold)moveCursor.hidden=true;});
  control.x=control.y=0;
  const hud=document.querySelector('.battle');hud.classList.add('tv-field');
  const mini=document.getElementById('minimap');
  const miniDock=mini.parentElement,pointers=new Map();
  let miniPointer=null,pair=null,orbit=false,dragged=false,start=null,aimDrag=false,moveHold=null,moveActor=null;
  const battleEngine=app.engine;
  battleEngine.onAutomatedGroupEntry=request=>app.scene!==scene||app.engine!==battleEngine||
    groupEntryReady(scene,battleEngine,request);
  battleEngine.presentationRate=()=>app.engine===battleEngine?app.playbackSpeed():1;
  scene.uiBlocked=()=>app.screen!=='battle'||app.done||app.dialogue||scene.authoredCamera||app.modal.classList.contains('open');
  if(aim3d)scene.playerCanInput=()=>!scene.uiBlocked()&&app.canInput();
  const reset=document.createElement('button');
  reset.type='button';reset.className='icon tv-camera-reset';reset.id='camera-reset';
  reset.textContent='↶';reset.setAttribute('aria-label','기본 시점 복귀');
  reset.dataset.tooltip='기본 시점 복귀 · Ctrl+좌드래그 / 두 손가락으로 시점 돌리기';
  reset.onclick=()=>{if(!scene.uiBlocked()&&!scene.authoredCamera&&!moveHold&&!pointers.size)scene.resetCameraAngle();};
  hud.querySelector('.battle-head')?.append(reset);
  function seekMini(ev){
    const r=mini.getBoundingClientRect();
    const {clientWidth,clientHeight,clientLeft,clientTop}=mini;
    if(!clientWidth||!clientHeight)return;
    const p=minimapPoint(miniFrame,(ev.clientX-r.left-clientLeft)/clientWidth,(ev.clientY-r.top-clientTop)/clientHeight);
    const at=miniFrame.world?product.spatial.toLegacy(p):p;
    if(aim3d&&scene.artilleryView)scene.setArtilleryView(false,true);
    scene.centerAt(at.x,at.y,true);
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
    miniDock.addEventListener(type,ev=>{
      if(type==='pointerdown'&&!scene.uiBlocked()&&ev.button===0&&miniPointer===null){
        miniPointer=ev.pointerId;miniDock.setPointerCapture(miniPointer);scene.mousePoint=null;
      }
      if(ev.pointerId!==miniPointer)return;
      ev.preventDefault();ev.stopImmediatePropagation();
      if(type!=='pointercancel'&&type!=='lostpointercapture'&&!scene.uiBlocked())seekMini(ev);
      if(type!=='pointerdown'&&type!=='pointermove'){miniPointer=null;G.HonroAttackCamera.endGesture(scene);}
    },{capture:true,passive:false});
  }
  const lock=document.createElement('button');
  lock.type='button';lock.id='move-lock';lock.className='fire-button movement-button';
  lock.dataset.lock='';lock.dataset.shortcut='Z';lock.setAttribute('aria-label','조준 모드');
  lock.setAttribute('aria-keyshortcuts','Z Shift');lock.dataset.tooltip='Z 조준 전환 · Shift를 누른 동안 제자리 조준';
  lock.innerHTML='<span class="fire-inner">'+G.HonroFA.icon('crosshairs','',18)+'<span>조준 모드</span></span>';
  const jump=document.getElementById('jump');
  if(jump){
    jump.dataset.tooltip='이동 모드에서 Space로 도약';jump.dataset.shortcut='Space';
    jump.setAttribute('aria-keyshortcuts','Space');
    jump.after(lock);
  }
  document.getElementById('drop')?.remove();
  const dial=stick.querySelector('.wind-gauge');dial.className='tv-wind';dial.setAttribute('role','img');
  for(const a of ['aria-valuenow','aria-valuemax','aria-valuemin'])dial.removeAttribute(a);
  dial.innerHTML='<i class="wind-compass" aria-hidden="true"><b></b></i><small></small>';
  product.windDial(app,app.engine.active);
  const stickLabel=stick.querySelector('.stick-mode');
  scene.shakeInput=()=>pointers.size>0||!!miniPointer||!!moveHold||!!(control.x||control.y||control.shift)||
    battle.phase==='aim'&&!!app.engine?.active?.tvPath?.length;
  scene.inputMode=()=>engine.canAim()&&(battle.tvMoveLocked||control.shift)?'aim':'move';
  scene.aimMode=()=>engine.canAim()&&(aim3d?scene.playerCanInput()&&!!(battle.tvMoveLocked||control.shift||app.charging):
    !!(battle.tvMoveLocked||control.shift||app.charging)&&app.canInput());
  let fpsPending=false,fpsFailed=false;
  const mouseAim=()=>aim3d&&app.profile.settings.aim3dPcAim==='fps'&&matchMedia('(any-pointer: fine)').matches;
  const fpsAllowed=()=>mouseAim()&&canvas.isConnected&&app.scene===scene&&!document.hidden&&
    battle.tvMoveLocked&&scene.artilleryView&&!scene.artilleryBlocked&&scene.playerCanInput();
  function releaseFpsAim(){
    fpsPending=false;
    scene.fpsAimLocked=false;scene.fpsOwnsCharge=false;
    if(document.pointerLockElement===canvas)document.exitPointerLock();
  }
  function fpsLockFailed(){
    if(!fpsPending)return;
    fpsFailed=true;
    app.cancelInput();
    app.notify('마우스 잠금을 사용할 수 없어 드래그 조준으로 전환했습니다.');
  }
  function requestFpsAim(){
    if(!fpsAllowed()||fpsPending||fpsFailed||document.pointerLockElement===canvas)return;
    releaseCameraInput();
    fpsPending=true;
    try{
      if(!canvas.requestPointerLock){fpsLockFailed();return;}
      canvas.requestPointerLock()?.catch(fpsLockFailed);
    }catch{fpsLockFailed();}
  }
  function showLock(){
    const retreat=!!engine.active?.retreat;
    if(retreat)battle.tvMoveLocked=false;
    lock.disabled=retreat;
    const aiming=engine.canAim()&&!!(battle.tvMoveLocked||control.shift);
    lock.setAttribute('aria-pressed',String(aiming));hud.dataset.aim=String(aiming);
    if(stickLabel)stickLabel.textContent=aiming?'조준':'이동';
    if(aim3d)product.renderAim3dHud?.(app);
  }
  function toggle(){
    if(!app.canInput())return;
    if(engine.active?.retreat){app.notify('이탈보 중에는 이동과 점프만 가능합니다.');return;}
    if(!aim3d){battle.tvMoveLocked=!battle.tvMoveLocked;product.cancelFieldMove();showLock();app.dirty=true;return;}
    if(!scene.playerCanInput())return;
    const entering=!battle.tvMoveLocked&&!app.charging;
    app.cancelInput();
    setAimMode(entering);
    if(entering){fpsFailed=false;requestFpsAim();}
  }
  const elevation=()=>engine.aimElevation?.(engine.active,skills[app.selected]);
  const autoView=()=>app.profile.settings.aim3dAutoView!==false;
  function setAimMode(aiming){
    if(aiming&&!engine.canAim())return;
    if(!aiming&&app.charging)app.cancelInput({keepPan:true});
    battle.tvMoveLocked=aiming;
    scene.artilleryAiming=aiming;
    scene.artilleryElevation=elevation()?.angle;
    product.cancelFieldMove();engine.keyboardWalker=null;
    if(autoView())scene.setArtilleryView(aiming);
    app.dirty=true;showLock();
  }
  function adjustAim(yawDelta,elevationDelta){
    if(!scene.aimMode()||scene.uiBlocked())return;
    const u=engine.active,el=elevation();
    if(yawDelta){
      const a=(u.angle-yawDelta)*Math.PI/180;
      engine.face(u,Math.cos(a),-Math.sin(a));
    }
    if(elevationDelta&&el&&el.min!==el.max)engine.setAimElevation(u,skills[app.selected],el.angle+elevationDelta);
    if(yawDelta||elevation()?.angle!==el?.angle){
      scene.artilleryElevation=elevation()?.angle;
      scene.alignArtillery();
      app.dirty=true;
    }
  }
  if(aim3d){
    const selected=new Map();
    let lastPlayer=engine.active,lastShot=battle.shot,lastRound=battle.round,awaitingPlayer=!engine.canAct();
    battle.tvMoveLocked=false;
    const viewAvailable=()=>!scene.uiBlocked()&&(app.canInput()||scene.artilleryVisible||scene.artilleryAttack);
    const controller=new AbortController(),{signal}=controller;
    scene.fpsAimWanted=()=>fpsAllowed()&&!fpsFailed;
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement===canvas){
        if(!fpsPending||!fpsAllowed()){releaseFpsAim();return;}
        fpsPending=false;scene.fpsAimLocked=true;scene.mousePoint=null;showLock();
      }else if(scene.fpsAimLocked){
        app.cancelInput();
        setAimMode(false);
      }
    },{signal});
    document.addEventListener('pointerlockerror',fpsLockFailed,{signal});
    scene.disposeFpsAim=()=>{releaseFpsAim();controller.abort();};
    scene.escapeFpsAim=()=>{
      if(!mouseAim()||!battle.tvMoveLocked||!scene.playerCanInput())return false;
      app.cancelInput();setAimMode(false);return true;
    };
    const fire=engine.fire;
    engine.fire=function(skillId,angle,power,ai,...args){
      const player=!ai&&this.active?.side===0&&this.canAct();
      const shot=player?scene.captureArtilleryLaunch?.(this,skillId,angle):null;
      const accepted=fire.call(this,skillId,angle,power,ai,...args);
      if(accepted&&player){
        scene.acceptArtilleryLaunch?.(this,shot);
        releaseFpsAim();
        if(scene.artilleryAttack?.projectile&&app.engine===this&&app.scene===scene)
          app.renderBattleFrame(this,0,0,false);
      }
      return accepted;
    };
    scene.aim3dHud=()=>{
      const shot=app.charging?app.spatialCharge:null,el=elevation();
      const artillery=scene.artilleryView&&(app.canInput()||scene.artilleryVisible)||
        scene.artilleryAttack?.melee&&scene.artilleryVisible;
      return {aiming:scene.aimMode(),view:artillery?'artillery':'tactical',
        elevation:shot?.rendered?shot.elevation:el?.angle,range:el?[el.min,el.max]:null,
        fallback:scene.artilleryBlocked,canToggle:viewAvailable()};
    };
    scene.toggleAim3dView=()=>{
      if(!viewAvailable())return;
      if(scene.fpsAimLocked||fpsPending)app.cancelInput();
      if(scene.artilleryAttack?.melee&&scene.artilleryVisible&&!scene.artilleryView)scene.artilleryAttack=null;
      else scene.setArtilleryView(!scene.artilleryView);
      showLock();
    };
    scene.resetAim3dElevation=()=>{
      const el=elevation();
      if(el)adjustAim(0,el.default-el.angle);
    };
    scene.startAim3dCharge=()=>{
      if(battle.tvMoveLocked||control.shift)return;
      product.resetFieldInput(false);
      setAimMode(true);
    };
    scene.syncAim3dTurn=()=>{
      if(!engine.canAct()){awaitingPlayer=true;return;}
      const u=engine.active;
      if(!awaitingPlayer&&lastPlayer===u&&lastShot===battle.shot&&lastRound===battle.round)return;
      lastPlayer=u;lastShot=battle.shot;lastRound=battle.round;awaitingPlayer=false;
      const wasAiming=battle.tvMoveLocked;
      battle.tvMoveLocked=false;scene.artilleryAiming=false;
      app.cancelInput({keepPan:true});
      scene.resetArtilleryTurn?.(autoView());
      if(wasAiming)app.dirty=true;
    };
    scene.syncAim3d=()=>{
      scene.syncAim3dTurn();
      if((scene.fpsAimLocked||fpsPending)&&!fpsAllowed())app.cancelInput();
      if(!scene.playerCanInput())return;
      const u=engine.active,previous=selected.get(u.id);
      if(previous!==app.selected){
        if(previous!==undefined)engine.setAimElevation?.(u,skills[app.selected]);
        selected.set(u.id,app.selected);
      }
      scene.artilleryAiming=scene.aimMode();
      scene.artilleryElevation=elevation()?.angle;
    };
    product.updateAim3d=(e,u,dt,dx,dy,source)=>{
      if(e!==engine||u!==engine.active||!dx&&!dy)return;
      const gain=app.profile.settings.aimTurnScale??1,stick=source==='stick';
      adjustAim(Math.max(-1,Math.min(1,dx))*dt*(stick?108:58)*gain,
        -Math.max(-1,Math.min(1,dy))*dt*(stick?52:38)*gain);
    };
    scene.syncAim3d();
  }
  showLock();product.showLock=showLock;product.toggleAim=toggle;lock.onclick=toggle;
  const xy=ev=>{const r=canvas.getBoundingClientRect();return{x:ev.clientX-r.left,y:ev.clientY-r.top};};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function tap(point,shift,select,touch){
    if(scene.uiBlocked())return;const e=app.engine,u=e.active;
    const aiming=app.canInput()&&e.canAim()&&(battle.tvMoveLocked||control.shift||shift||app.charging);
    if(aim3d&&aiming&&(touch||scene.artilleryView&&!scene.artilleryBlocked))return;
    if(!touch&&aiming){
      if(e.usesWorldCombat){
        const picked=scene.pickScreenUnit(point,2);
        const from=e.aimWorld(u);
        let to;
        if(picked&&picked!==u)to=e.aimWorld(picked);
        else if(scene.aimTarget)to=scene.aimTarget(point.x,point.y);
        else{
          const ground=scene.world(point.x,point.y);
          if(ground)to=e.combat3d.toWorld(ground.x,ground.y);
        }
        if(!to)return;
        delete u.tvPath;e.face(u,to.x-from.x,to.y-from.y);
        if(aim3d)scene.alignArtillery();
        app.dirty=true;return;
      }
      const raised=scene.world(point.x,point.y,bowPlane),a=e.damageAim(u);
      const targets=e.b.units.filter(v=>v.side===1&&!v.dead).map(v=>e.damageAim(v));
      const target=targets.filter(t=>((raised.x-t.x)/t.rx)**2+((raised.y-t.y)/t.ry)**2<=1).sort((v,w)=>dist(v,raised)-dist(w,raised))[0]||raised;
      delete u.tvPath;e.face(u,target.x-a.x,target.y-a.y);app.dirty=true;return;
    }
    if(select){
      const hit=scene.pickScreenUnit(point,touch?7:2);
      if(hit){
        if(hit.side===0&&!hit.summoned)app.selectHero(hit.id);
        G.HonroUnitInfo.show(app,hit);return;
      }
      G.HonroUnitInfo.close(app);return;
    }
  }
  function stopMoveHold(){
    const id=moveHold?.id;moveHold=null;
    if(id!=null)moveCursor.classList.remove('held');
    if(id!=null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  }
  function moveCursorTo(point){
    moveCursor.style.setProperty('--cursor-x',point.x+'px');
    moveCursor.style.setProperty('--cursor-y',point.y+'px');
    moveCursor.classList.add('held');moveCursor.hidden=false;
  }
  product.cancelFieldMove=()=>{
    stopMoveHold();
    if(moveActor)delete moveActor.tvPath;
    if(app.engine?.active)delete app.engine.active.tvPath;
    moveActor=null;moveCursor.hidden=true;delete moveCursor.dataset.cteCost;
  };
  function updateMove(force=false){
    const hold=moveHold,u=app.engine?.active,now=performance.now();
    if(!hold)return;
    if(hold.actor!==u||!app.canInput()||scene.aimMode()){product.cancelFieldMove();return;}
    if(!hold.pending||!force&&now-hold.lastAt<95)return;
    const {x,y}=hold.pending;hold.pending=null;hold.lastAt=now;
    const rect=canvas.getBoundingClientRect();
    if(x<0||y<0||x>=rect.width||y>=rect.height||document.elementFromPoint(rect.left+x,rect.top+y)!==canvas)return;
    const goal=scene.moveTarget(x,y);
    const threshold=(app.engine.combat3d?.scale??100)*.3;
    if(!goal||hold.lastGoal&&goal.surfaceId===hold.lastGoal.surfaceId&&dist(goal,hold.lastGoal)<threshold)return;
    hold.lastGoal=goal;
    if(u.moveLeft<=0)return;
    const plan=engine.combat3d?.cte?engine.planWalk(u,goal):null;
    const path=plan?.points??space.route(center(u),goal,u.r);
    if(plan)moveCursor.dataset.cteCost=path.length?`이동 ${product.movePoints(plan.cost)}`:'통행 불가';
    if(!path.length)return;
    G.HonroAttackCamera.resume(scene);u.tvPath=path;moveActor=u;
    app.dirty=true;
  }
  product.updateFieldMove=updateMove;
  // Replace gestures on the field alone. Native HUD charge/release, defend and
  // modal controls keep their original handlers.
  function handle(type,fn){canvas.addEventListener(type,ev=>{ev.preventDefault();ev.stopImmediatePropagation();fn(ev);},{capture:true,passive:false});}
  canvas.addEventListener('contextmenu',ev=>ev.preventDefault());
  function measurePair(){
    const [a,b]=pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:dist(a,b)};
  }
  function advancePair(){
    const now=measurePair();
    let prior=pair.previous;
    pair.previous=now;
    if(!pair.mode){
      const initial=pair.initial,shift=dist(now,initial),span=Math.abs(now.span-initial.span);
      if(shift>=12&&(shift>span*1.18||shift>=28&&shift>=span)){
        pair.mode='orbit';
        prior={x:initial.x+(now.x-initial.x)*12/shift,y:initial.y+(now.y-initial.y)*12/shift};
      }else if(span>=10&&(span>shift*1.18||span>=28&&span>shift)){
        pair.mode='pinch';
        prior={span:Math.max(1,initial.span+Math.sign(now.span-initial.span)*10)};
      }else return;
    }
    if(pair.mode==='orbit')scene.orbitCamera(now.x-prior.x,now.y-prior.y);
    else if(now.span>1&&prior.span>1)scene.zoom(now.span/prior.span,now.x,now.y,true);
  }
  handle('pointerdown',ev=>{
    const mouse=ev.pointerType==='mouse';
    if(scene.uiBlocked())return;
    if(mouse&&document.pointerLockElement===canvas){
      if(ev.button===0&&scene.fpsAimLocked&&fpsAllowed()&&!app.charging)
        scene.fpsOwnsCharge=app.beginCharge();
      return;
    }
    if(mouse&&ev.button===0&&!ev.ctrlKey&&fpsAllowed()&&!fpsFailed){
      requestFpsAim();return;
    }
    scene.mousePoint=null;const p=xy(ev);
    if(mouse&&ev.button===2){
      if(ev.buttons!==2||ev.shiftKey||pointers.size||!app.canInput()||scene.aimMode()||control.x||control.y)return;
      moveHold={id:ev.pointerId,actor:app.engine.active,screen:p,pending:p,lastAt:-Infinity};
      moveCursorTo(p);canvas.setPointerCapture(ev.pointerId);updateMove(true);return;
    }
    if(ev.button!==0||moveHold||pointers.size>=2||pointers.size&&
        (ev.pointerType!=='touch'||pointers.values().next().value.type!=='touch'))return;
    canvas.setPointerCapture(ev.pointerId);pointers.set(ev.pointerId,{...p,button:ev.button,type:ev.pointerType});
    if(pointers.size===1){
      start=p;orbit=!!(mouse&&ev.ctrlKey);
      aimDrag=!!(aim3d&&mouse&&!orbit&&app.canInput()&&scene.aimMode());
      dragged=orbit;
    }
    else if(pointers.size===2){
      const initial=measurePair();
      pair={initial,previous:initial,mode:null,frame:null};dragged=true;
    }
  });
  handle('pointermove',ev=>{
    if(ev.pointerType==='mouse'&&document.pointerLockElement===canvas){
      if(!scene.fpsAimLocked||!fpsAllowed())return;
      const {movementX:dx,movementY:dy}=ev;
      if(ev.ctrlKey)scene.orbitCamera(dx,dy);
      else{
        const gain=(app.profile.settings.aimTurnScale??1)*.27;
        adjustAim(dx*gain,-dy*gain);
      }
      return;
    }
    const p=xy(ev),prev=pointers.get(ev.pointerId);
    if(moveHold?.id===ev.pointerId){
      if(!(ev.buttons&2)){stopMoveHold();return;}
      if(ev.buttons!==2){product.cancelFieldMove();return;}
      moveCursorTo(p);
      if(dist(p,moveHold.screen)<1)return;
      moveHold.screen=p;
      moveHold.pending=p;return;
    }
    if(!prev){if(ev.pointerType==='mouse'&&!ev.buttons&&!scene.uiBlocked())scene.mousePoint=p;return;}
    pointers.set(ev.pointerId,{...prev,...p});
    if(scene.uiBlocked()){releaseCameraInput();return;}
    if(pair){
      // A browser dispatches the two fingers' movement separately. Decide
      // from the complete pair, or a parallel drag looks like a pinch.
      if(pair.frame===null){
        pair.frame=requestAnimationFrame(()=>{
          pair.frame=null;
          if(!scene.uiBlocked())advancePair();
        });
      }
      return;
    }
    if(orbit){
      scene.orbitCamera(p.x-prev.x,p.y-prev.y);
      return;
    }
    if(!start)return;
    const origin=dragged?prev:start;
    if(dist(start,p)>(ev.pointerType==='mouse'?5:8))dragged=true;
    if(dragged&&prev.button===0){
      if(aimDrag){
        const gain=(app.profile.settings.aimTurnScale??1)*.27;
        adjustAim((p.x-origin.x)*gain,(origin.y-p.y)*gain);
      }else if(scene.panScreen)scene.panScreen(origin,p);
      else{const lens=scene.currentLens(),a=lens.ground(origin.x,origin.y),b=lens.ground(p.x,p.y);scene.pan(a.x-b.x,a.y-b.y,true);}
    }
  });
  function release(ev){
    if(scene.fpsOwnsCharge&&ev.pointerType==='mouse'){
      if(ev.type==='pointerup'&&ev.button===0&&scene.fpsAimLocked&&fpsAllowed()){
        app.releaseCharge('fps');scene.fpsOwnsCharge=false;
      }else if(ev.type!=='pointerup'||ev.button===0)app.cancelInput();
      return;
    }
    if(moveHold?.id===ev.pointerId){
      if(ev.type==='pointerup'&&ev.button===2){
        const p=xy(ev);moveCursorTo(p);
        if(dist(p,moveHold.screen)>=1)moveHold.pending=p;
        updateMove(true);stopMoveHold();
      }
      else product.cancelFieldMove();
      return;
    }
    const down=pointers.get(ev.pointerId);if(!down)return;
    if(ev.type!=='pointerup'){releaseCameraInput();return;}
    if(pair?.frame!=null){
      cancelAnimationFrame(pair.frame);
      if(!scene.uiBlocked())advancePair();
    }
    pointers.delete(ev.pointerId);
    if(ev.button===down.button&&!dragged&&!pair&&!orbit&&!ev.ctrlKey)
      tap(xy(ev),ev.shiftKey,down.button===0,ev.pointerType!=='mouse');
    if(!pointers.size)releaseCameraInput();
    else{
      if(pair)G.HonroAttackCamera.endGesture(scene);
      pair=null;start=pointers.values().next().value;dragged=true;
    }
  }
  handle('pointerup',release);handle('pointercancel',release);
  canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('pointerleave',()=>{scene.mousePoint=null;});
  handle('wheel',ev=>{if(!scene.uiBlocked()){scene.cameraImpacts?.cancel();const p=xy(ev);scene.zoom(Math.exp(-ev.deltaY*.001),p.x,p.y);}});
  function releaseCameraInput(){
    const ids=[...pointers.keys()],miniId=miniPointer;
    if(pair?.frame!=null)cancelAnimationFrame(pair.frame);
    pointers.clear();miniPointer=null;pair=null;start=null;orbit=false;dragged=false;aimDrag=false;
    for(const id of ids)if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    if(miniId!==null&&miniDock.hasPointerCapture(miniId))miniDock.releasePointerCapture(miniId);
    G.HonroAttackCamera.endGesture(scene);
  }
  let sid=null;
  product.resetFieldInput=(keepPan,keepFpsLock,keepCamera)=>{
    if(aim3d){
      if(keepFpsLock&&scene.fpsAimLocked&&fpsAllowed())scene.fpsOwnsCharge=false;
      else releaseFpsAim();
    }
    held.clear();shiftKeys.clear();control.shift=false;control.x=control.y=0;
    const pointer=sid;sid=null;
    if(pointer!=null&&stick.hasPointerCapture(pointer))stick.releasePointerCapture(pointer);
    showLock();scene.mousePoint=null;
    stick.querySelector('#stick-knob')?.style.removeProperty('transform');
    // A regular pan keeps its pointer through a portrait/Tab switch. Follow
    // takes the newly selected hero when that pan ends. Orbits and pinches end.
    const activeCamera=keepCamera&&!scene.uiBlocked()&&G.HonroAttackCamera.status(scene)?.gesture;
    if(!activeCamera&&!(keepPan&&pointers.size===1&&dragged&&!orbit&&!pair&&!aimDrag))releaseCameraInput();
    product.cancelFieldMove();if(app.engine)app.engine.keyboardWalker=null;
  };
  product.releaseCameraInput=releaseCameraInput;
  document.getElementById('fire')?.addEventListener('pointercancel',ev=>{if(ev.pointerId===app.firePointer)app.cancelInput();},{capture:true});
  if(aim3d)document.getElementById('fire')?.addEventListener('lostpointercapture',ev=>{if(ev.pointerId===app.firePointer)app.cancelInput();},{capture:true});
  if(stick){
    stick.setAttribute('aria-label','자유 방향 이동 및 제자리 조준');
    const knob=stick.querySelector('#stick-knob');
    const push=ev=>{control.source='stick';const r=stick.getBoundingClientRect(),x=ev.clientX-r.left-r.width/2,y=ev.clientY-r.top-r.height/2,m=Math.hypot(x,y),mag=Math.min(1,Math.max(0,(m-5)/Math.max(1,r.width*.41-5)));
      control.x=m?x/m*mag:0;control.y=m?y/m*mag:0;if(knob)knob.style.transform="translate("+control.x*16+"px,"+control.y*16+"px)";};
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,ev=>{
      ev.stopImmediatePropagation();ev.preventDefault();
      if(type==='pointerdown'){if(!app.canInput()||sid!==null)return;product.cancelFieldMove();sid=ev.pointerId;stick.setPointerCapture(sid);push(ev);}
      else if(sid===ev.pointerId){if(type==='pointermove')push(ev);else{sid=null;control.x=control.y=0;if(knob)knob.style.transform="translate(0,0)";}}
    },{capture:true,passive:false});
  }
}
const held=new Set(),shiftKeys=new Set(),dirs={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
for(const type of ['keydown','keyup'])window.addEventListener(type,ev=>{
  const editing=ev.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  const app=G.HonroApp;
  if(ev.code==='Escape'&&type==='keydown'&&!editing&&G.HonroApp?.screen==='battle'&&G.HonroApp.scene?.escapeFpsAim?.()){
    ev.preventDefault();ev.stopImmediatePropagation();return;
  }
  if(ev.code==='KeyV'&&type==='keydown'&&!editing&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&G.HonroApp?.screen==='battle'){
    const toggle=G.HonroApp.scene?.toggleAim3dView;
    if(toggle){ev.preventDefault();ev.stopImmediatePropagation();if(!ev.repeat)toggle();}
    return;
  }
  if(ev.code==='KeyZ'&&type==='keydown'){
    if(!editing&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&G.HonroApp?.screen==='battle'&&G.HonroApp.canInput()){
      ev.preventDefault();ev.stopImmediatePropagation();if(!ev.repeat)product.toggleAim?.();
    }
    return;
  }
  if(editing&&type==='keydown')return;
  if(ev.code==='ShiftLeft'||ev.code==='ShiftRight'){
    if(type==='keydown'&&(G.HonroApp?.screen!=='battle'||!G.HonroApp?.canInput()))return;
    if(type==='keyup')shiftKeys.delete(ev.code);else shiftKeys.add(ev.code);
    product.controls.shift=!!shiftKeys.size||ev.shiftKey;product.showLock?.();
    if(!product.controls.shift&&!app?.engine?.b.tvMoveLocked&&app?.charging)app.cancelInput({keepPan:true});
    if(product.controls.shift&&type==='keydown')product.cancelFieldMove?.();
    return;
  }
  if(!dirs[ev.code])return;
  if(!(type==='keyup'&&held.has(ev.code))&&(G.HonroApp?.screen!=='battle'||G.HonroApp?.dialogue||G.HonroApp?.modal?.classList.contains('open')))return;
  if(type==='keydown'&&!G.HonroApp.canInput())return;
  ev.preventDefault();ev.stopImmediatePropagation();if(type==='keydown')held.add(ev.code);else held.delete(ev.code);
  if(type==='keydown')product.cancelFieldMove?.();
  if(!held.size&&G.HonroApp?.engine)G.HonroApp.engine.keyboardWalker=null;
  const c=product.controls;
  // A new turn or a modal clears transient input. A still-held physical Shift
  // is reported on the next arrow event even without a second Shift keydown.
  c.shift=ev.shiftKey;product.showLock?.();c.source='keyboard';c.x=c.y=0;for(const key of held){c.x+=dirs[key][0];c.y+=dirs[key][1];}
},{capture:true});
function abandonInput(){if(G.HonroApp?.screen==='battle'){product.releaseCameraInput?.();G.HonroApp.cancelInput();}}
window.addEventListener('blur',abandonInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)abandonInput();});
