import {assignment} from './monster-behavior.mjs';
import {activeTargets,traceQuestGlyph,questDisplayColor} from './field-signals.mjs';
import {bindQuestPlan,observeQuestFeedback,recallQuest,canRecallQuest,hasQuestPlan,questStartsDialogue,questArrival,questWitnessReceipt,currentQuest,questSnapshot,selectQuest} from './cte/quest-guidance.mjs';
import {beginScene,holdScene,readyBattle} from './scene-ready.mjs';
import {rendererStats,suspendFrame} from './world3d-renderer.mjs';
import {controlStyle,touchControls} from './control-style.mjs';
import {partyIdentity} from './actor-geometry.mjs';
import {installCutsceneDirector} from './cutscene-director.mjs';
import {fieldPalette} from './palette.mjs';
import {placePractice} from './world3d-practice.mjs';
import {faceDeployment} from './deploy-facing.mjs';

import {groundProjection} from './space.mjs';
import {terrainSpace,center} from './terrain.mjs';
import {spatialEngine} from './engine.mjs';
import {groundScene} from './scene.mjs';
import {artilleryCameraPitch} from './tactical-camera.mjs';
import {groupEntryReady} from './encounter-camera.mjs';
import {riverPath} from './ground.mjs';
import {minimapFrame,minimapPoint} from './minimap-frame.mjs';
import {ledgerAlly} from './cte/quest-progress.mjs';
import {arrivalRadius} from './arrival-radius.mjs';
import {installJourneyField} from './genesis/journey-field.mjs';
import {installFlowField} from './genesis/flow-field.mjs';
import {minimapTextures} from './field-textures.mjs';
import {installRiverStory} from './river-chapters.mjs';
import {prepareMap3, projectBattle,map3SpawnActions} from './campaign-field.mjs';
import {installChapterMotion} from './chapter-motion.mjs';
import {bowPlane,actorBody} from './body.mjs';
import {perspectiveAmount,minimapFootprint} from './perspective.mjs';
import {campaign,cteCampaignPacketPath,matchesCteCampaignSave} from './cte/campaign-pilot.mjs';
import {updateTavernAudio} from './ui2-rest-audio.mjs';

const G=globalThis, product=G.HonroTopview;
Object.assign(product,{hasQuestPlan,questStartsDialogue,questArrival,questWitnessReceipt,currentQuest,questSnapshot,selectQuest});
product.partyIdentity=partyIdentity;
const editorTestRuntime=product.cteEditorTest?await import('./cte/editor-playtest.mjs'):null;
const editorTestVersion=editorTestRuntime?.CTE_EDITOR_TEST;
// The same descriptions feed the field HUD and the party skill list.
const skills=G.HONRO_CORE.SKILLS;
// CTRL §9: pause after moving before the direct (현장형) view raises the aim (2026-12-16: 1.2→0.5 s).
const DIRECT_AIM_SETTLE=.5;
// A few steps keep the aim up; a longer way is walked with it lowered.
const DIRECT_AIM_WALK=1.2;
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
    rows:r=>[['발사 고도각','기본 45° · −30~55°'],['모서리',((.35+.20*(r-1)/7)*G.HONRO_CORE.FULL3D_AREA_SCALE).toFixed(2)+' m · 피해 100%'],['면',((.20+.15*(r-1)/7)*G.HONRO_CORE.FULL3D_AREA_SCALE).toFixed(2)+' m · 피해 45%'],['중복','대상당 가장 강한 피해 1회']]},
  M14:{name:'동심파',desc:'몸 주위의 정해진 반경에서 구면 띠를 일으킵니다. 반경은 축세로 조절하며, 띠 안쪽은 안전합니다.',
    rows:r=>[['반경','1.6~8 m'],['수직 각도','±15°'],['전체 두께',(G.HONRO_CORE.ringThickness(r)/112.5).toFixed(2)+' m'],['최소 위력','28%']]},
  M15:{name:'팔괘파',desc:'투사체가 적이나 지형에 닿으면 착탄점 위로 기벽이 솟습니다. 팔각형의 외곽과 여덟 기선, 중심 기둥에 닿아야 피해를 받습니다.',
    rows:r=>[['기벽 높이','5 m'],['외곽 반경',(G.HONRO_CORE.baguaRadius(r)/112.5).toFixed(2)+' m'],['기벽 중첩','최대 3선'],['중심 기둥','추가 피해']]},
  S05:{name:'회신참',desc:'한 바퀴 회전하며 검이 닿는 높이의 적을 한 번씩 벱니다. 축세로 사거리와 피해가 증가합니다.',
    rows:()=>[['기본 반경',(G.HONRO_CORE.SKILLS.S05.radius*G.HONRO_CORE.FULL3D_MELEE_AREA_SCALE*173/144/112.5).toFixed(2)+' m'],['전체 각도','360°'],['명중','검날 높이 · 대상당 1회']]}
};
product.maintenanceSkillPresentation=skillPresentation;
// Every field is spatial, so items read the same in the camp before the first battle.
for(const [id,benefit,limit] of [
  ['da_stake','반탄파가 지형에 반사할 때마다 왕로와 귀로의 피해가 각각 늘어납니다.','유효 반사당 +15%p · 최대 +60%p · 비행 거리와 폭 유지'],
  ['da_sky','천뢰호의 중심축에서 수평으로 가장 가까운 적에게 강한 벼락을 내립니다.','가장 가까운 적 180% · 나머지 60% · 상부 지형 관통'],
  ['hw_takeoff','도약 기예로 다른 Major 층의 지면에 안전하게 착지하면 소비 기력 일부를 돌려받습니다.','도약참·회풍참·파산격·파진연격 · 15% · 라운드당 1회'],
  ['so_land','연결로를 걸어 아래 Major 층에 도착하면 보호막을 얻습니다.','최대 체력 4% · 라운드당 1회 · 중첩 없음'],
  ['co_jump','연결로를 걸어 Major 층을 바꾸면 그 구간에서 소비한 이동력을 일부 돌려받습니다.','실제 소비 이동력 15% · 본인 턴당 1회'],
  ['co_soul','본인 턴에 연결로를 걸어 Major 층을 바꾸고 기예를 쓰면 형과 기의 절반을 혼으로 바꿉니다.','그 외 시전에서는 기존 형→기 변환']
])Object.assign(G.HONRO_CORE.EQUIPMENT_EFFECT_MAP[id],{benefit,limit,summary:benefit+' '+limit});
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
function unpack(response){
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
function load(path,delays=[],phase='field JSON'){
  return readAsset(path,phase,response=>path.endsWith('.gz')
    ?unpack(response)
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
product.rls=()=>({...rendererStats(),cpu:[...loaded.keys()],loading:loading.size,
  packets:campaignPackets.size,images:bitmaps.size,rest:G.HonroApp?.ui2Rest?.renderer?.released?null:G.HonroApp?.ui2Rest?.renderer?.stats()});
product.beginScene=beginScene;
product.prepareTrainingActor=app=>{
  app.scene.selectionChanged=true;
  readyBattle(app,true);
};
product.suspendFrame=app=>suspendFrame(app)||holdScene(app);
let destination;
function trimFields(limit=2){
  for(const [key,chapter] of loaded){
    if(loaded.size<=limit)break;
    if(key===destination||chapter.Scene.active)continue;
    loaded.delete(key);
    chapter.Scene.dispose();
    if(product.Scene===chapter.Scene){
      for(const name of ['space','projection','Engine','Scene','spatial'])delete product[name];
      map=space=miniFrame=miniGround=null;
    }
  }
}

let map,space,miniGround,miniFrame,viewW,viewH;
function bitmap(path,id){
  if(!bitmaps.has(path))bitmaps.set(path,readAsset(path,'field image',decodeBitmap,entryRetryDelays,true)
    .then(image=>fieldPalette(id,image,.88)).catch(error=>{bitmaps.delete(path);throw error;}));
  if(bitmaps.size>96)bitmaps.delete(bitmaps.keys().next().value);
  return bitmaps.get(path);
}
const fieldKey=(id,version)=>id+':'+version;
const campaignField=id=>!product.cteEditorTest&&campaign.has(id);
const defaultVersion=id=>editorTestVersion??campaign.entry(id).campaign;
const practiceVersion='practice';
// A title/next-stage hint retains at most one compressed blob. A real
// request streams directly if there was no hint and decodes only once.
function campaignPacket(id,hint=false){
  const prepared=loaded.get(fieldKey(id,campaign.entry(id).campaign));
  if(prepared)return Promise.resolve(prepared.packet);
  const path=cteCampaignPacketPath(id);
  let row=campaignPackets.get(id);
  if(!row){
    campaignPackets.clear();
    row={};
    campaignPackets.set(id,row);
    if(hint)row.bytes=readAsset(path,'CTE campaign packet',r=>r.blob(),entryRetryDelays)
      .catch(failed);
  }
  function failed(error){
    if(campaignPackets.get(id)===row)campaignPackets.delete(id);
    throw error;
  }
  if(hint)return row.packet??row.bytes;
  return row.packet??=(row.bytes
    ?row.bytes.then(blob=>{row.bytes=null;return unpack(new Response(blob));})
    :load(path,entryRetryDelays,'CTE campaign packet')).catch(failed);
}
async function loadField(id,version=defaultVersion(id),prefetch=false){
  const key=fieldKey(id,version);
  if(!prefetch){
    destination=key;
    // Retire cold CPU packets before decoding the next large map.
    // Keep the requested field and any live rest/battle owner for handoff.
    trimFields(0);
  }
  if(loaded.has(key))return loaded.get(key);
  if(loading.has(key))return loading.get(key);
  const promise=(async()=>{
    const campaignCte=campaignField(id)&&version===campaign.entry(id).campaign;
    const editorTest=version===editorTestVersion&&product.cteEditorTest;
    const practice=version===practiceVersion&&id===1;
    if(!campaignCte&&!editorTest&&!practice)throw Error('지원하지 않는 전장 요청입니다.');
    const [fieldPacket,{world3dScene},{createWorldCombat}]=await Promise.all([
      campaignCte?campaignPacket(id)
      :editorTest?load('editable/terrain/doodads.json',entryRetryDelays,'CTE Doodad catalog').then(editorTestRuntime.loadCteEditorField)
      :load('data/cte-practice-act1-world3d.json.gz',entryRetryDelays,'practice terrain packet'),
      import('./world3d-view.mjs'),import('./world3d-combat.mjs')]);
    const preview=fieldPacket.packet?fieldPacket:null;
    const packet=preview?.packet??fieldPacket;
    let m=preview?.map,collision=preview?.collision;
    if(campaignCte){
      const {cteCampaignMap}=await import('./cte/campaign-placement.mjs');
      const current=product.campaignRevisions[id];
      if(packet.campaign?.stage!==id||packet.cte?.mapId!==current.mapId||
         packet.elevationRevision!==current.elevationRevision||packet.campaign.bindingRevision!==current.bindingRevision){
        campaignPackets.delete(id);
        throw Error('CTE 장 배치 판본이 일치하지 않습니다.');
      }
      // Binding and play consume the same immutable indexed packet. Keep
      // the index local to this load so editor revisions cannot share it.
      const [{worldCollisionSteps},{gently}]=await Promise.all([import('./world3d-collision.mjs'),import('./steps.mjs')]);
      collision=await gently(worldCollisionSteps(packet));
      m=cteCampaignMap(packet,packet.campaign.manifest,collision);
    }else if(!m){
      const {cteRuntimeMap}=await import('./cte/map.mjs');
      m=cteRuntimeMap(packet);
    }
    const f={width:m.width*m.tileWidth,height:m.height*m.tileHeight};
    const files=editorTest?new Map():minimapTextures(m,id);
    const images=new Map(await Promise.all([...files].map(async ([key,path])=>[key,await bitmap('assets/'+path,key)])));
    const {elevationRevision}=packet;
    if(elevationRevision!==m.meta.elevationRevision)throw Error('고도 원본과 물리 지형 판본이 다릅니다.');
    const spatial=createWorldCombat(m,packet,collision);
    const terrain=terrainSpace(m,spatial),projection=groundProjection(terrain.cell,m.tileWidth,m.tileHeight);
    const Engine=spatialEngine(G.HONRO_CORE,terrain,projection,spatial);
    const Standard=groundScene(G.HonroScene,terrain,images,projection,f,null,null,true);
    const Scene=await world3dScene(Standard,{base,map:m,field:f,projection,packet,spatial});
    const item={images,map:m,space:terrain,field:f,projection,Engine,Scene,elevationRevision,spatial,packet};
    // The prologue/tavern never displays a minimap. Build it cooperatively
    // only when selectField mounts the battle, not underneath the first still.
    if(campaignCte)campaignPackets.delete(id);
    loaded.set(key,item);
    trimFields();
    return item;
  })();
  loading.set(key,promise);try{return await promise;}finally{loading.delete(key);}
}
// The walk lasts much longer than the cooperative raster. Start it when
// the player leaves the inn, keeping the opening fly-over free of this work.
product.prepareMinimap=id=>{
  const chapter=loaded.get(fieldKey(id,defaultVersion(id)));
  if(chapter)chapter.mini??=minimapGround(chapter);
};
function selectField(id,version=defaultVersion(id)){
  const chapter=loaded.get(fieldKey(id,version));if(!chapter)throw Error('아직 불러오지 않은 전장 '+id);
  skills.A11.desc=spatialDropDescription;
  product.skillPresentation=skillPresentation;
  for(const [id,row] of Object.entries(skillPresentation))Object.assign(skills[id],{name:row.name,desc:row.desc});
  ({map,space}=chapter);Object.assign(product,{space,projection:chapter.projection,Engine:chapter.Engine,Scene:chapter.Scene,spatial:chapter.spatial});
  viewW=map.width*map.tileWidth;viewH=map.height*map.tileHeight;
  miniFrame=minimapFrame(chapter);
  miniGround=chapter.mini??=minimapGround(chapter);
  return chapter;
}
product.openMapRest=async(id,host,classes,isCurrent)=>{
  if(!campaignField(id)||!product.campaignRests?.[id])return null;
  // Decode only the visible party in parallel with terrain preparation.
  const [chapter]=await Promise.all([loadField(id),import('./world3d-actors.mjs').then(async({loadWorldActors})=>{
    const {objectArt}=await import('./world3d-object-art.mjs');
    const {rebirthStageCast}=await import('./rebirth/index.mjs');
    return loadWorldActors(base,objectArt(location.search),classes.map(([,kind])=>kind),rebirthStageCast(id));
  })]);
  if(!isCurrent()||!chapter.packet?.campaign?.rest)return null;
  G.HonroApp?.ui2Rest?.entry?.progress('source');
  return chapter.Scene.openMapRest?.(host,classes,isCurrent);
};
// Warm CPU assets only. Activation belongs to openMapRest or battle mount.
product.prepareField=id=>loadField(id,defaultVersion(id),true);
product.prefetchNextField=app=>{
  const b=app.engine?.b,id=Number(b?.honroStage);
  if(!b||b.phase!=='won'||b.honroJourneyReplay||app.training||app.customMap||!campaign.has(id))return;
  const next=G.HonroSplitCampaign?.active(b)&&!b.honroSplit.finished?b.honroSplit.nextStage:campaign.next(id);
  if(!campaignField(next)||!product.campaignRests?.[next]||loaded.has(fieldKey(next,defaultVersion(next))))return;
  setTimeout(()=>(G.requestIdleCallback??(f=>f()))(()=>{
    performance.mark('honro-next-field-prefetch',{detail:{stage:next}});
    if(app.engine?.b!==b)return;
    product.prepareField(next).catch(error=>console.warn('Next field prefetch',error));
  },{timeout:1200}),400);
};
product.restReady=app=>app.ui2Rest?.view.dataset.ready==='true'&&app.root.contains(app.ui2Rest.view)&&!app.ui2Rest.renderer?.waiting;
product.beginRestDeparture=(app,id,kind,commit)=>{
  if(app.screen!=='rest'||G.HonroRestJourney.restNext(app)?.stageId!==id)return false;
  if(id!==1||product.campaignRests?.[id]?.departureMode!=='authored-cinematic')return false;
  if(!product.restReady(app)||app.dialogue)return true;
  return app.ui2Rest.renderer.depart(commit);
};
installRiverStory();
// World art is mounted by the native entry controller on demand.
product.controls={x:0,y:0};
// Save and skill formulas retain their native precision. HUD points use tenths.
product.movePoints=value=>Math.round(Math.max(0,value)/10);
product.atGroundSite=(b,u,m,radius,actor)=>{
  if(!m||u.dead||u.hp<=0)return false;
  const p=center(u);
  if(Math.hypot(p.x-m.x,p.y-m.y)>radius)return false;
  if(!b.tvMap3&&!b.tvCteCampaign)return true;
  const world=product.spatial,engine=G.HonroApp?.engine;
  const position=engine?.b===b?engine.actorWorld(u):world.toWorld(p.x,p.y);
  const {x,y,z}=position,goal=actor&&engine?.b===b?engine.actorWorld(actor):world.toWorld(m.x,m.y,0,m.surfaceId,Number.isFinite(m.z)?m.z+.035:Infinity);
  const floor=world.support(x,y,z+.035,surface=>surface.landable);
  const target=world.support(goal.x,goal.y,goal.z+.035,surface=>surface.landable);
  const offset=.22;
  return !!floor&&!!target&&Math.abs(z-floor.z)<.06&&Math.abs(z-goal.z)<.42&&
    !world.collision.sweep({x,y,z:z+offset},{...goal,z:goal.z+offset},0);
};
// PACE 1 (1-3): the ledger is only safe once every companion stands by
// Hwigyeom and no hostile that can still press the rally remains near it.
// PACE 2: a hostile counts only while it can act on the next enemy turn and is
// awake. Killing, stunning, capture by an eater, enthralling, or slipping past
// a sleeper all resolve the threat. 1-10's withdrawal uses the same rule.
const RALLY_SAFE_METERS=12;
const pressing=u=>u.side===1&&!u.dead&&u.hp>0&&!u.honroObjectiveTarget&&!u.summoned&&u.summonKind!=='eater'&&
  !u.eaterCapturedBy&&!u.enthrall&&!((u.stun||0)>0)&&!!u.awake;
product.rallyState=(b,rally,members,rallyMeters,actor)=>{
  if(!rally)return {inside:0,total:members.length,threats:[]};
  const scale=product.space?.map?.campaignPlacement?.unitsPerMeter??112.5;
  const radius=rallyMeters*scale;
  const inside=members.filter(u=>product.atGroundSite(b,u,rally,radius,actor)).length;
  const engine=G.HonroApp?.engine,live=engine?.b===b,world=product.spatial;
  const goal=live&&actor?engine.actorWorld(actor):live&&world?world.toWorld(rally.x,rally.y,0,rally.surfaceId,Number.isFinite(rally.z)?rally.z+.035:Infinity):null;
  const threats=b.units.filter(u=>pressing(u)&&(goal?
    (p=>Math.hypot(p.x-goal.x,p.y-goal.y,p.z-goal.z))(engine.actorWorld(u)):Math.hypot(center(u).x-rally.x,center(u).y-rally.y)/scale)<=RALLY_SAFE_METERS);
  return {inside,total:members.length,threats,radius,actor};
};
// PACE 2 (1-5 seals, 1-7 rescue): the after-objective settling turns only
// exist to let nearby pressure resolve. With no pressing hostile within the
// rally radius of any companion or ally, there is nothing left to settle.
product.pressingNear=b=>{
  const engine=G.HonroApp?.engine;
  if(engine?.b!==b)return null;
  const guarded=b.units.filter(u=>u.side!==1&&!u.dead&&u.hp>0&&!u.summoned).map(u=>engine.actorWorld(u));
  return b.units.filter(u=>pressing(u)&&(p=>guarded.some(q=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<=RALLY_SAFE_METERS))(engine.actorWorld(u)));
};
const LEDGER_RALLY_METERS=5;
product.ledgerAlly=b=>b.units.find(u=>u.id===ledgerAlly&&!u.dead&&u.hp>0&&Number.isFinite(u.x)&&Number.isFinite(u.y));
product.ledgerWithdrawal=b=>{
  const actor=product.ledgerAlly(b);
  return product.rallyState(b,actor&&center(actor),
    b.units.filter(u=>u.side===0&&!u.summoned&&!u.dead&&u.hp>0),LEDGER_RALLY_METERS,actor);
};
product.arrivalRadius=arrivalRadius;
product.atExit=(b,u,m)=>product.atGroundSite(b,u,m,arrivalRadius(120));
product.spawnBehavior=(u,stage)=>assignment(u,stage,product.space.map,product.space.map.campaignPlacement.unitsPerMeter);
product.map3SpawnActions=group=>map3SpawnActions(product.space,group);
product.rescueGuardOnShelf=(b,u,target)=>{
  const e=G.HonroApp?.engine,world=product.spatial;
  const foot=unit=>e?.b===b?e.actorWorld(unit):world.toWorld(center(unit).x,center(unit).y);
  const support=unit=>{const p=foot(unit);return world.support(p.x,p.y,p.z+.035,t=>t.landable);};
  const a=support(u),z=support(target);
  return !!a&&!!z&&Math.abs(a.z-z.z)<.42&&
    !world.collision.sweep({...a,z:a.z+.64},{...z,z:z.z+.64},.03);
};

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

const readStage=id=>Promise.all([campaignPacket(id),loader.ensureStage(id)]);
product.resolveTitleRoute=async(app,kind)=>{
  const p=app.profile,b=p.honroBattle;
  const stills=G.HonroCampaignStills,rest=G.HonroRestJourney;
  const opening=kind==='new'||kind==='debug-opening'||kind==='rest'&&stills.canOpenFresh(app);
  if(opening)return {prepare:()=>{
    readStage(1).catch(()=>{});
    // Neither asset loading nor the 3D first frame can delay the prologue itself.
    loadField(1,defaultVersion(1)).catch(()=>{});
    import('./ui2-rest.mjs').catch(()=>{});
    return stills.prepareTitleStill();
  }};
  const ending=G.HonroActEndings.pending(app);
  if(ending)return {prepare:()=>ending.stillsVersion===1
    ?stills.prepareTitleStill(ending):G.HonroActEndings.preload(app,ending.stage)?.ready};
  const battle=kind==='continue'?b:null;
  const id=battle?.honroStage??rest.titleRestStage(app);
  if(!campaign.has(id))return {};
  return {id,kind:battle?'campaign':'rest',prepare:async()=>{
    if(battle){
      await Promise.all([loadField(id,defaultVersion(id)),loader.ensureStage(id)]);
      await G.HonroCampaignLoader.ensureBattleArt(battle);
    }else{
      await loadField(id,defaultVersion(id));
    }
  }};
};
product.prefetchOpeningRest=app=>{
  if(!G.HonroCampaignStills.canOpenFresh(app))return;
  campaignPacket(1,true).catch(()=>{});
  loader.ensureStage(1).catch(()=>{});
  import('./ui2-rest.mjs').catch(()=>{});
  import('./rebirth/index.mjs').then(rebirth=>rebirth.warmRebirth()).catch(()=>{});
};
const journey=G.HonroJourneyContent, nativeNext=journey.next;
journey.next=profile=>{const q=nativeNext(profile);return q&&campaign.has(q.stageId)?q:null;};
G.HonroCampaignLoader={...loader,has(id,mode){
  return !!(campaign.has(id)&&(mode!=='practice'||G.HonroTraining)&&loaded.get(fieldKey(id,mode==='practice'?practiceVersion:defaultVersion(id)))?.Scene.actorsReady&&loader.has(id));
},
  prewarmNext(id){
    const next=campaign.next(id);
    if(next!==undefined){loader.prewarmNext(id);campaignPacket(next,true).catch(()=>{});}
  },
  hasBattleArt(b){
    return loaded.get(fieldKey(b.honroStage,defaultVersion(b.honroStage)))?.Scene.hasSavedActors(b);
  },
  async ensureBattleArt(b){
    G.HonroApp?.audio?.skills?.prepareScenery?.();
    const chapter=await loadField(b.honroStage);
    await chapter.Scene.prepareActors(b);
  },
  async ensureStage(id,mode){
    G.HonroApp?.audio?.skills?.prepareScenery?.();
    if(!campaign.has(id))throw Error('아직 이어지지 않은 장입니다.');
    const entry=G.HonroApp?.sceneEntry;
    try{
      await Promise.all([loadField(id,mode==='practice'?practiceVersion:defaultVersion(id)).then(chapter=>{
        entry?.progress('source');
        return chapter.Scene.prepareActors();
      }),loader.ensureStage(id),mode==='practice'&&G.HonroOptionalRuntime.load('training')]);
    }
    catch(error){console.error(`[Topview chapter ${id} entry]`,error);throw error;}
  }
};
installChapterMotion(product);
installJourneyField(product);
installCutsceneDirector(product);
function prepare(b,stage,spatial) {
  if(b.honroTopview){
    if(b.honroTopview!==1||!campaign.has(b.honroStage))throw Error('알 수 없는 탑뷰 지도 판본');
    return;
  }
  if(map.meta.cteCampaign&&b.mode==='campaign'){
    prepareMap3(b,space,stage);projectBattle(b,space);return;
  }
  if(b.honroStage!==1||b.mode!=='practice'||!spatial)throw Error('장 배치가 없습니다.');
  b.honroTopview=1;b.tvTerrainRevision=map.meta.revision;
  if(spatial?.cte)b.tvCteMapId=spatial.cte.mapId;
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
  // This immutable 460px canvas is repeatedly read by the HUD. Rasterize
  // each terrain batch as it is produced. Otherwise the first drawImage
  // can flush the entire map on the same GPU queue as the first world frame.
  const c=cv.getContext('2d',packet?.cte?{willReadFrequently:true}:{}),preview=new Image();
  const trees=map.objects.slice().sort((a,b)=>a.y-b.y);
  const blocked=riverPath(map.blockedWater||[]),water=riverPath(map.river||[]);
  async function paint(){
    c.setTransform(cv.width/W,0,0,cv.height/H,-left*cv.width/W,-top*cv.height/H);c.fillStyle='#294952';c.fillRect(left,top,W,H);
    if(preview.naturalWidth)c.drawImage(preview,0,0,W,H);
    if(packet?.cte){
      const colors={grass:'#63765a',path:'#a49370',dirt:'#7b6755',rock:'#727775',water:'#4f7b86',stairs:'#b8a787',ramp:'#a49370',cteDeck:'#c09c6e',caveDeckTimber:'#8b7359',caveDeckStone:'#818986'};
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
  const hud=app.ui1?.hud,scene=app.scene,e=app.engine;
  if(!u||hud&&(app.dialogue||app.done||!app.canInput()||e.noncombatWalk()||scene.directView()||scene.aimMode()))return;
  const dial=hud?.wind??document.querySelector('.tv-wind');if(!dial)return;
  const sk=G.HONRO_CORE.SKILLS[app.selected]||G.HONRO_CORE.SKILLS.A01;
  const muzzle=e.projectileOrigin(u,sk,u.angle,app.charging?app.power:u.lastPower);
  const v=e.forceSample({...muzzle,wind:sk.wind,gravityScale:sk.gravity??1,skill:sk.id,mode:sk.mode});
  const screen=(scene?.directionProjection?.(u,bowPlane)||product.projection).forward(v.x,v.y);
  const strength=Math.round(Math.hypot(v.x,v.y));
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
  const scale=app.ui1?.scale??1,touch=touchControls();
  let layout=miniLayouts.get(cv);
  if(layout?.frame!==miniFrame||layout.vw!==innerWidth||layout.vh!==innerHeight||layout.scale!==scale||layout.touch!==touch){
    const ratio=miniFrame.width/miniFrame.height;
    const maxHeight=getComputedStyle(cv).maxHeight;
    const heightCap=maxHeight.endsWith('px')?parseFloat(maxHeight):Infinity;
    const nominalWidth=touch?Math.min(innerWidth*.22,100*scale):130*scale;
    const w=miniFrame.world?Math.max(1,Math.floor(Math.min(nominalWidth,heightCap*ratio))):nominalWidth;
    const h=Math.max(1,Math.round(w/ratio));
    layout={frame:miniFrame,vw:innerWidth,vh:innerHeight,w,h,scale,touch};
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
    if(a.dead||!engine.playerSpiritVisible(a))continue;
    const foot=world?engine.actorWorld(a):center(a);
    if(!inside(foot))continue;
    const {x,y}=mapPoint(foot);
    c.fillStyle=a.side===0?'#f7e4a2':a.side===2||a.honroAlly?'#ddbc76':a.awake?'#ef8579':'#a88178';
    c.beginPath();c.arc(x,y,a.side===0?3:1.8,0,Math.PI*2);c.fill();
  }
  if(!scene.viewport||!Number.isFinite(scene.cx))return;
  for(const t of scene.missionGuide&&scene.questRenderGuide!==scene.missionGuide?activeTargets(scene,engine):scene.activeTargets||[]){
    const p=world?(t.unit?engine.actorWorld(t.unit):product.spatial.toWorldXY(t.x,t.y)):t;
    if(!inside(p))continue;
    const {x,y}=mapPoint(p);
    const radius=t.primary?5.5:3.4;
    if(t.arrivalRadius&&t.unit&&world){
      const r=t.arrivalRadius/product.spatial.scale;
      c.beginPath();c.ellipse(x,y,r*sx,r*sy,0,0,2*Math.PI);
      c.strokeStyle='#ead097';c.lineWidth=1;c.stroke();
    }
    traceQuestGlyph(c,t.questRole,x,y,radius);
    c.strokeStyle='#181b15';c.lineWidth=t.primary?4:2.6;c.stroke();
    c.strokeStyle=questDisplayColor(scene,t.questRole,t.primary);c.lineWidth=t.primary?1.8:1.2;c.stroke();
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
product.observeQuestFeedback=observeQuestFeedback;
product.recallQuest=recallQuest;
product.canRecallQuest=canRecallQuest;
product.helpControls=`<section><h3>전술형</h3><p>WASD로 이동하고 Space로 점프합니다. 목표 인장을 눌러 상세 내용을 봅니다. 상세창의 목표 확인 버튼이나 G키로 방향을 확인합니다. Z로 조준을 켜고 끕니다. 조준 중 WASD 또는 드래그로 각도를 조절하고 Space를 눌렀다 놓아 발사합니다. 마우스 직접 조준을 선택하면 좌클릭으로 충전·발사하고, 걸으면서도 조준할 수 있습니다.</p></section>
<section><h3>현장형</h3><p>WASD는 이동, Space는 점프입니다. 전장을 클릭해 마우스를 잠근 뒤 마우스로 조준하고 좌클릭을 눌렀다 놓아 발사합니다. 걸으면서도 조준하고 쏠 수 있습니다. V로 전술 조망과 직접 시점을 오갑니다.</p></section>
<section><h3>시점·태세와 탐색</h3><p>조준 중 우클릭이나 모바일 시점 버튼으로 어깨너머와 1인칭 시점을 오갑니다. Q나 모바일 태세 버튼으로 현재 동행의 고유 태세를 전환합니다. 시점은 능력에 영향을 주지 않으며 현장형 직접 시점에서도 같은 입력을 사용합니다. 소단의 개안은 이동 중에도 유지됩니다. 전술 조망에서는 좌드래그로 둘러보고 Ctrl+좌드래그로 회전하며 휠로 확대합니다. F는 수비, R은 수색(이번 차례 공격 대신 이동력 1.6배, 되돌릴 수 없음), 1–4는 기예 선택, E는 가까운 목표와 상호작용입니다.</p></section>
<section><h3>터치</h3><p>왼쪽 패드로 이동하거나 조준합니다. 조준 버튼으로 전환하고 충전륜을 눌렀다 놓아 발사합니다. 두 손가락으로 회전하거나 확대합니다. 설정의 조작 방식에서 현장형을 고르면 포격 시점에서 패드로 이동하고 전장을 끌어 조준하며, 전술 버튼으로 전술 조망을 오갑니다.</p></section>`;
product.configure=function(App) {
  const P=App.prototype,mount=P.mount,launch=P.launch,cancel=P.cancelInput,charge=P.beginCharge,rest=P.showRest,title=P.showTitle;
  const {renderBattleFrame,stopBattle,retry,resultContinue,updateAudio}=P;
  function mixBattle(app){
    const b=app.engine?.b;
    const silent=app.modal.classList.contains('open')||document.hidden;
    app.audio?.skills?.syncFlight?.(silent||app.done?undefined:b?.projectiles);
    if(silent||app.done){app.scene?.waterAudio?.stop();app.scene?.hushPass?.();}
    updateTavernAudio(app,{stage:!app.training?b?.honroStage:0,battle:true,
      silent,stir:app.scene?.stirring?.()??1});
  }
  P.updateAudio=function(...args){
    const result=updateAudio.apply(this,args);
    if(this.screen==='battle')mixBattle(this);
    else if(this.screen!=='rest'&&this.screen!=='camp')updateTavernAudio(this);
    return result;
  };

  const open=P.open,selectHero=P.selectHero,startTraining=P.startTraining;
  let selectingHero=false;
  P.selectHero=function(...args){
    const engine=this.engine,previous=engine?.b.active;
    selectingHero=true;
    try{
      const result=selectHero.apply(this,args);
      // Clear the outgoing unit's controls before the next input can arrive.
      // Waiting for the next tick would also cancel a fresh aim or charge.
      if(engine&&engine===this.engine&&engine.b.active!==previous)engine.syncControlTurn?.(this);
      return result;
    }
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
    return title.apply(this,args);
  };
  P.showRest=function(...args){
    if(product.cteEditorTest)return this.exitCteEditorTest();
    // The act ending of the last published chapter closes on the title.
    if(this.screen==='act-ending'&&!this.profile.honroBattle&&!this.profile.honroActEnding&&!this.debugRestStage&&
      !this.restDestination&&!G.HonroRestJourney.restNext(this)){
      this.persist();
      return this.showTitle();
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
    const tactical=s.directView?.()?s.tacticalReturn:null;
    const cx=tactical?.cx??s.cx,cy=tactical?.cy??s.cy,zoomLevel=tactical?.zoom??s.zoomLevel;
    const {viewYaw,viewPitch}=s,manual=tactical?.manual??s.manual;
    if(![cx,cy,zoomLevel,viewYaw,viewPitch].every(Number.isFinite))return;
    const view={cx,cy,zoomLevel,viewYaw,viewPitch,manual:!!manual};
    if(Object.keys(view).every(key=>view[key]===b.tvSavedView?.[key]))return;
    b.tvSavedView=view;
    return true;
  }
  P.stopBattle=function(...args){this.scene?.waterAudio?.stop();this.scene?.disposeFieldInput?.();return stopBattle.apply(this,args);};
  P.captureTurnView=function(){rememberView(this);};
  P.renderBattleFrame=function(...args){
    this.scene?.syncAim3d?.();
    const opening=this.tvFaceStart,e=this.engine;
    if(opening&&(e?.b!==opening.b||opening.b.round>1))this.tvFaceStart=null;
    else if(opening&&this.screen==='battle'&&!this.dialogue&&!this.scene?.cutscene&&!this.scene?.storyFrozen&&
      opening.b.side===0&&opening.b.phase==='aim'&&!opening.b.units.some(u=>u.side===0&&u.moving>0)){
      this.tvFaceStart=null;
      try{faceDeployment(this,questSnapshot(this,[]),opening.directions);}catch(error){console.warn('FACE-START',error);}
    }
    const result=renderBattleFrame.apply(this,args);
    mixBattle(this);
    const height=this.scene?.cteHeight,u=this.engine?.active;
    if(height&&u){
      const z=this.engine.actorWorld(u).z.toFixed(1)+' m';
      if(height.textContent!==z)height.textContent=z;
    }
    if(this.charging&&this.scene?.aim3dHud)product.renderAim3dHud?.(this);
    const hud=this.ui1?.hud;
    if(!args[3]&&hud&&!hud.sight.hidden&&!this.dialogue&&!this.done)hud.projectAim(this.scene);
    return result;
  };
  // The companion camera slows its own moment. Everything still runs on the same fixed steps.
  const playbackSpeed=P.playbackSpeed;
  P.playbackSpeed=function(){return playbackSpeed.call(this)*(this.scene?.artilleryAttack?.pace??1)*(this.scene?.hitStop?.pace??1);};
  installFlowField(product,P);
  P.beginCharge=function(){
    this.scene?.syncAim3d?.();
    if(this.scene?.canStartCharge?.()===false)return false;
    return charge.call(this);
  };
  const battleTitleMarkup=P.battleTitleMarkup;
  P.battleTitleMarkup=function(){
    if(product.cteEditorTest)return '<b class="cte-editor-map-title"></b><output class="cte-height" aria-label="현재 절대 고도"></output>';
    return battleTitleMarkup.call(this);
  };
  P.mount=function(b,opts){
    this.scene?.disposeFieldInput?.();
    this.audio?.skills?.cancelQuest();
    const version=b.tvCteEditorTest?editorTestVersion
      :b.mode==='practice'?practiceVersion:defaultVersion(b.honroStage);
    const chapter=selectField(b.honroStage,version);
    if(campaignField(b.honroStage)&&version===defaultVersion(b.honroStage)&&!opts?.freshReport&&!matchesCteCampaignSave(b,chapter))
      return this.discardBattle();
    if(chapter.elevationRevision)b.tvElevationRevision=chapter.elevationRevision;
    if(chapter.map.meta.cteCampaign){
      b.tvCteCampaign=campaign.entry(b.honroStage).campaign;b.tvCteMapId=chapter.packet.cte.mapId;
      b.tvCteBindingRevision=chapter.packet.campaign.bindingRevision;
      bindQuestPlan(b,chapter.packet.campaign.questPlan,opts?.freshReport===true);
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
    const continuous=!!this.tavernHudEntry;
    const result=mount.call(this,b,opts);bindField(this);
    readyBattle(this,continuous);
    // FACE-START: look along the road on deployment, and once more when the
    // opening lines end (a story step can leave a companion facing its walk).
    // The inn walk hands over its exact heading and tactical camera on
    // this same stack. Neither mount nor the next HUD tick should compute
    // a second route to the quest marker and turn the player back.
    if(!continuous&&opts?.freshReport&&this.engine?.b===b&&!this.training){
      const opening={b,directions:new WeakMap()};
      try{faceDeployment(this,questSnapshot(this,[]),opening.directions);}catch(error){console.warn('FACE-START',error);}
      this.tvFaceStart=opening;
    }else this.tvFaceStart=null;
    const v=b.tvSavedView,s=this.scene;
    if(product.ui3b&&!opts?.freshReport&&!this.dialogue&&s.world3d&&v&&[v.cx,v.cy,v.zoomLevel,v.viewYaw,v.viewPitch].every(Number.isFinite)){
      s.viewYaw=v.viewYaw;s.viewPitch=v.viewPitch;s.placeCamera(v.cx,v.cy,v.zoomLevel);
      if(s.directView?.())s.tacticalReturn={cx:v.cx,cy:v.cy,zoom:v.zoomLevel,manual:!!v.manual};
      else if(v.manual)G.HonroAttackCamera?.manual(s);
    }
    return result;
  };
  P.launch=function(id=1,training=false,skill=null){
    if(product.cteEditorTest)return this.retry();
    if(!campaign.has(id)||training&&id!==1){this.notify('아직 이어지지 않은 장입니다.');return;}
    if(G.HonroCampaignEntry.defer(this,id,()=>this.launch(id,training,skill),null,training?'practice':'campaign'))return;
    return launch.call(this,id,training,skill);
  };
  P.launchCteEditorTest=async function(){
    const id=editorTestRuntime.cteEditorStage();
    if(!campaign.has(id))throw Error('연결된 막과 장 번호, 전장 ID를 확인하세요.');
    const entry=beginScene(this,()=>this===G.HonroApp,{id});
    try{
      const [chapter]=await Promise.all([loadField(id,editorTestVersion),loader.ensureStage(id)]);
      if(!entry.current())return;
      await chapter.Scene.prepareActors();
      if(!entry.current())return;
      const launch=chapter.map.meta.cteCampaign?editorTestRuntime.launchCteEditorCampaign:editorTestRuntime.launchCteEditorBattle;
      const engine=entry.transfer(()=>launch(this,chapter));
      this.sceneEntry.onReady=()=>{
        G.HonroStartup.ready();
        editorTestRuntime.reportCtePlaytest('ready');
      };
      return engine;
    }catch(error){
      entry.cancel();
      throw error;
    }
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
  P.startTraining=function(cls,skill){
    if(G.HonroRestJourney.canPractice(this)===false||!G.HonroSplitCampaign.allowLaunch(this,1,true))return;
    if(G.HonroCampaignEntry.defer(this,1,()=>this.startTraining(cls,skill),null,'practice'))return;
    return startTraining.call(this,cls,skill);
  };
  P.displayAngle=function(u){const a=u.angle*Math.PI/180,v=(this.scene?.directionProjection?.(u,bowPlane)||product.projection).forward(Math.cos(a),-Math.sin(a));return (Math.atan2(v.x,-v.y)*180/Math.PI+360)%360;};

}
function bindField(app){
  const scene=app.scene,canvas=scene.canvas,control=product.controls,stick=document.getElementById('joystick');
  const controller=new AbortController(),{signal}=controller;
  const engine=app.engine,battle=engine.b,aim3d=engine.usesHybridAim;
  if(engine.combat3d?.cte)scene.cteHeight=app.root.querySelector('.cte-height');
  control.x=control.y=0;
  const hud=document.querySelector('.battle');hud.classList.add('tv-field');
  const mini=document.getElementById('minimap');
  const miniDock=mini.parentElement,pointers=new Map();
  let miniPointer=null,pair=null,orbit=false,dragged=false,start=null,aimDrag=false;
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
  reset.onclick=()=>{if(!scene.uiBlocked()&&!scene.authoredCamera&&!scene.directView?.()&&!pointers.size)scene.resetCameraAngle();};
  hud.querySelector('.battle-head')?.append(reset);
  function seekMini(ev){
    const r=mini.getBoundingClientRect();
    const {clientWidth,clientHeight,clientLeft,clientTop}=mini;
    if(!clientWidth||!clientHeight)return;
    const p=minimapPoint(miniFrame,(ev.clientX-r.left-clientLeft)/clientWidth,(ev.clientY-r.top-clientTop)/clientHeight);
    const at=miniFrame.world?product.spatial.toLegacy(p):p;
    scene.centerAt(at.x,at.y,true);
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
    miniDock.addEventListener(type,ev=>{
      if(type==='pointerdown'&&!scene.directView?.()&&!(aim3d&&scene.aimMode())&&!scene.uiBlocked()&&ev.button===0&&miniPointer===null){
        miniPointer=ev.pointerId;miniDock.setPointerCapture(miniPointer);scene.mousePoint=null;
      }
      if(ev.pointerId!==miniPointer)return;
      ev.preventDefault();ev.stopImmediatePropagation();
      if(type!=='pointercancel'&&type!=='lostpointercapture'&&!scene.uiBlocked())seekMini(ev);
      if(type!=='pointerdown'&&type!=='pointermove'){miniPointer=null;G.HonroAttackCamera.endGesture(scene);}
    },{signal,capture:true,passive:false});
  }
  const lock=document.createElement('button');
  lock.type='button';lock.id='move-lock';lock.className='fire-button movement-button';
  lock.dataset.lock='';lock.dataset.shortcut='Z';lock.setAttribute('aria-label','조준 모드');
  lock.setAttribute('aria-keyshortcuts','Z');lock.dataset.tooltip='조준 전환';
  lock.innerHTML='<span class="fire-inner">'+G.HonroFA.icon('crosshairs','',18)+'<span>조준</span></span>';
  const jump=document.getElementById('jump');
  if(jump){
    jump.dataset.tooltip='도약';jump.dataset.shortcut='Space';
    jump.setAttribute('aria-keyshortcuts','Space');
    jump.after(lock);
  }
  document.getElementById('drop')?.remove();
  const dial=stick.querySelector('.wind-gauge');dial.className='tv-wind';dial.setAttribute('role','img');
  for(const a of ['aria-valuenow','aria-valuemax','aria-valuemin'])dial.removeAttribute(a);
  dial.innerHTML='<i class="wind-compass" aria-hidden="true"><b></b></i><small></small>';
  product.windDial(app,app.engine.active);
  const stickLabel=stick.querySelector('.stick-mode');
  // The phase drives readiness and the lens. Input ownership is independent.
  let style=controlStyle(),overview=false,phase='move',idle=0,walked=0,viewPitch=0,viewYaw=null;
  let fpsPending=false,fpsFailed=false,mousePress=null;
  let resumeFps=false,unexpectedUnlockAt=-Infinity,fpsRequest=0;
  // 2026-12-16: the game itself releases the direct-view lock after a shot and
  // across turns. Browsers allow re-locking without a new click after a
  // programmatic exitPointerLock(), so the next controllable companion resumes
  // mouse aim at once; a refused request falls back to the click hint.
  let relockFps=false,lockRefused=0;
  scene.controlStyle=()=>style;
  // Walked freely (genesis/flow.mjs): eyes and feet go their own ways whatever
  // the control style, and nothing is aimed.
  const flow=()=>aim3d&&engine.flow?.on?engine.flow:null;
  scene.walkView=()=>app.engine===engine?flow():null;
  scene.restingPose=u=>flow()?.resting(u)??null;
  scene.directView=()=>!!flow()||aim3d&&style==='direct'&&!overview&&!engine.noncombatWalk();
  scene.directOverview=()=>style==='direct'&&overview;
  scene.directPitch=()=>flow()?0:viewPitch;
  scene.directYaw=()=>flow()?.yaw??viewYaw;
  scene.directMovement=(x,y,u)=>{
    const yaw=flow()?.yaw??scene.artilleryYaw??viewYaw??(u.angle*Math.PI/180-Math.PI/2),sin=Math.sin(yaw),cos=Math.cos(yaw);
    return {x:cos*x+sin*y,y:-sin*x+cos*y};
  };
  scene.shakeInput=()=>pointers.size>0||!!miniPointer||!!(control.x||control.y);
  scene.inputMode=()=>scene.directView()?'aim':engine.canAim()&&battle.tvMoveLocked?'aim':'move';
  scene.aimMode=()=>!engine.noncombatWalk()&&engine.canAim()&&app.canInput()&&!scene.uiBlocked()&&!scene.priorityCamera&&
    (scene.directView()?phase==='aim':scene.directOverview()?false:!!(battle.tvMoveLocked||app.charging));
  scene.directPhase=()=>flow()?'move':phase;
  scene.flowTurned=turn=>{
    phase='move';idle=0;viewYaw=null;viewPitch=0;
    resumeFps=turn==='enter';lockRefused=0;
    if(resumeFps&&!scene.fpsAimLocked)requestFpsAim();
  };
  // The eye-level lens is a viewing convenience for every companion. A
  // stance changes abilities alone and never moves the camera.
  scene.firstPersonView=(aiming=scene.aimMode())=>aiming&&!!app.tvFirstPerson;
  const mouseAim=()=>aim3d&&app.profile.settings.aim3dPcAim==='fps'&&!touchControls();
  const fpsAllowed=()=>canvas.isConnected&&app.scene===scene&&!document.hidden&&!scene.uiBlocked()&&
    !scene.priorityCamera&&(scene.directView()?app.canInput()||
      engine.active?.jumping&&battle.side===0&&battle.phase==='aim':
      mouseAim()&&!scene.directOverview()&&battle.tvMoveLocked&&app.canInput());
  // Entering the artillery view dismisses the floating target card; the
  // full portrait dialog (mobile) is a modal and owns its own close.
  function closeInspect(){
    if(app.scene===scene&&scene.inspectUnitId&&app.modalKind!=='unit-portrait')G.HonroUnitInfo?.close(app);
  }
  function enterAim(){phase='aim';idle=walked=0;closeInspect();}
  scene.advanceDirectPhase=(dt,moved=false,driving=false)=>{
    if(!scene.directView()||engine.noncombatWalk()||scene.uiBlocked()||scene.priorityCamera||battle.side!==0||document.hidden||resumeFps)return;
    if(engine.active?.jumping){phase='move';idle=0;return;}
    if(moved){
      idle=0;
      if(app.charging)walked=0;
      else if((walked+=dt)>=DIRECT_AIM_WALK)phase='move';
      return;
    }
    if(driving){idle=0;return;}
    walked=0;
    if(!engine.canAim()||phase==='aim'||app.charging)return;
    idle+=dt;
    if(idle>=DIRECT_AIM_SETTLE)enterAim();
  };
  scene.jumped=()=>{engine.stance.leaveAim(engine.active);if(scene.directView()){phase='move';idle=0;}};
  const canAdjust=()=>scene.playerCanInput?.()&&engine.canAim()&&!engine.noncombatWalk()&&!scene.priorityCamera&&
    !app.charging&&(scene.directView()||scene.aimMode());
  scene.canToggleStance=()=>canAdjust()&&!!engine.stance.available(engine.active);
  function toggleStance(){
    if(!scene.canToggleStance())return;
    if(!engine.stance.toggle(engine.active))return;
    app.uiAge=1;
    if(scene.directView())enterAim();
    const stance=engine.stance.current(engine.active);
    if(stance)app.audio?.play(stance.sound);
    showLock();
  }
  function toggleAimView(){
    if(!aim3d||!canAdjust())return;
    app.tvFirstPerson=!app.tvFirstPerson;app.uiAge=1;
    if(scene.directView())enterAim();
    showLock();
  }
  // The document, shared controls and product outlive this battle. A late
  // renderer handoff must not revoke a newer field's input bindings.
  scene.disposeFieldInput=()=>{
    if(signal.aborted)return;
    controller.abort();
    if(product.toggleStance===toggleStance){
      for(const key of ['toggleStance','updateAim3d','frameAim3d','showLock','toggleAim','resetFieldInput','releaseCameraInput'])
        delete product[key];
      held.clear();control.x=control.y=0;
    }
    reset.onclick=lock.onclick=null;
    releaseCameraInput();
    if(aim3d)releaseFpsAim();
  };
  product.toggleStance=toggleStance;
  const viewButton=document.createElement('button');
  viewButton.type='button';viewButton.id='aim-view-toggle';viewButton.className='fire-button movement-button';
  viewButton.hidden=true;viewButton.setAttribute('aria-label','1인칭 시점 전환');
  viewButton.innerHTML='<span class="fire-inner">'+G.HonroFA.icon('bullseye','',16)+'<span>시점</span></span>';
  viewButton.addEventListener('pointerdown',ev=>ev.stopPropagation(),{signal});
  viewButton.addEventListener('click',ev=>{ev.stopPropagation();toggleAimView();},{signal});
  const stanceButton=document.createElement('button');
  stanceButton.type='button';stanceButton.id='stance-toggle';stanceButton.className='fire-button movement-button';
  stanceButton.hidden=true;
  stanceButton.innerHTML='<span class="fire-inner">'+G.HonroFA.icon('crosshairs','',16)+'<span></span></span>';
  lock.closest('.battle-bottom').append(stanceButton,viewButton);
  stanceButton.addEventListener('pointerdown',ev=>ev.stopPropagation(),{signal});
  stanceButton.addEventListener('click',ev=>{ev.stopPropagation();toggleStance();},{signal});
  const stanceText=document.createElement('span');
  stanceText.className='combat-stance';stanceText.hidden=true;
  hud.querySelector('.battle-head')?.append(stanceText);
  function releaseFpsAim(){
    if(style==='direct'&&scene.fpsAimLocked&&document.pointerLockElement===canvas)relockFps=true;
    fpsPending=false;fpsRequest++;
    scene.fpsAimLocked=false;mousePress=null;
    if(document.pointerLockElement===canvas)document.exitPointerLock();
  }
  function fpsLockFailed(){
    if(!fpsPending)return;
    // No lock to be had here: the view turns by dragging.
    if(flow()){fpsPending=false;fpsFailed=++lockRefused>1;resumeFps=!fpsFailed;mousePress=null;showLock();return;}
    if(resumeFps&&scene.directView()){
      // A keyboard gesture is not accepted on every browser. Preserve the
      // direct lens and allow the next fresh click to retry.
      fpsPending=false;fpsFailed=false;mousePress=null;showLock();return;
    }
    fpsFailed=true;
    app.cancelInput();
    if(scene.directView()){setOverview(true);app.notify('마우스 잠금을 사용할 수 없습니다. V로 직접 시점을 다시 시도하거나 설정에서 전술형을 선택하세요.');}
    else app.notify('마우스 잠금을 사용할 수 없어 드래그 조준으로 전환했습니다.');
  }
  const canRequestLock=()=>!touchControls()&&fpsAllowed()&&document.hasFocus()&&!fpsPending&&!fpsFailed&&document.pointerLockElement!==canvas;
  function requestFpsAim(){
    if(!canRequestLock())return;
    releaseCameraInput();
    fpsPending=true;
    const request=++fpsRequest;
    try{
      if(!canvas.requestPointerLock){fpsLockFailed();return;}
      canvas.requestPointerLock()?.catch(()=>{if(request===fpsRequest)fpsLockFailed();});
    }catch{fpsLockFailed();}
  }
  function showLock(){
    const retreat=!!engine.active?.retreat||!!engine.active?.search;
    if(retreat)battle.tvMoveLocked=false;
    if(lock.isConnected){
      const disabled=!scene.canToggleAim();
      if(lock.disabled!==disabled)lock.disabled=disabled;
    }
    const aiming=scene.aimMode(),stance=engine.stance.current(engine.active);
    const available=engine.stance.available(engine.active);
    if(lock.isConnected&&lock.hidden!==(style==='direct'))lock.hidden=style==='direct';
    const pressed=String(aiming),direct=String(scene.directView());
    if(lock.getAttribute('aria-pressed')!==pressed)lock.setAttribute('aria-pressed',pressed);
    if(hud.dataset.aim!==pressed)hud.dataset.aim=pressed;
    if(hud.dataset.controlStyle!==style)hud.dataset.controlStyle=style;
    if(hud.dataset.directView!==direct)hud.dataset.directView=direct;
    if(!aim3d&&stickLabel)stickLabel.textContent=aiming?'조준':'이동';
    if(stanceButton.isConnected){
      const desktop=app.ui1?.desktop;
      const touchAim=!desktop&&touchControls()&&(aiming||scene.directView()&&engine.canAim()&&app.canInput());
      const showStance=desktop||!!(touchAim&&available),showView=desktop||!!(aim3d&&touchAim);
      if(stanceButton.hidden===showStance)stanceButton.hidden=!showStance;
      if(viewButton.hidden===showView)viewButton.hidden=!showView;
      const disableView=desktop?!scene.canRightView():app.charging;
      if(viewButton.disabled!==disableView)viewButton.disabled=disableView;
      const eye=String(!!app.tvFirstPerson);
      if(viewButton.getAttribute('aria-pressed')!==eye)viewButton.setAttribute('aria-pressed',eye);
      if(available&&stanceButton.dataset.stance!==available.id){
        stanceButton.dataset.stance=available.id;
        stanceButton.setAttribute('aria-label',available.label+' 전환');
        stanceButton.querySelector('.fire-inner > span:last-child').textContent=available.label.split(' ')[0];
      }
      const disableStance=desktop?!scene.canToggleStance():app.charging;
      if(stanceButton.disabled!==disableStance)stanceButton.disabled=disableStance;
      const active=String(!!stance);
      if(stanceButton.getAttribute('aria-pressed')!==active)stanceButton.setAttribute('aria-pressed',active);
    }
    const label=stance?.label??'';
    if(stanceText.hidden===!!stance)stanceText.hidden=!stance;
    if(stanceText.textContent!==label){stanceText.textContent=label;stanceText.style.color=stance?.color??'';}
    if(aim3d)product.renderAim3dHud?.(app);
  }
  function setOverview(value){
    resumeFps=false;unexpectedUnlockAt=-Infinity;relockFps=false;
    app.cancelInput();
    overview=value;
    if(value)engine.stance.leaveAim(engine.active);
    else if(engine.active)viewYaw=engine.active.angle*Math.PI/180-Math.PI/2;
    if(engine.canAct()&&!scene.priorityCamera){
      scene.setArtilleryView(!value);
      if(!value)G.HonroAttackCamera.resume(scene);
    }
    fpsFailed=false;
    showLock();
  }
  const enteringAim=()=>!battle.tvMoveLocked&&!app.charging;
  scene.canToggleAim=()=>style!=='direct'&&!engine.noncombatWalk()&&(!aim3d||scene.playerCanInput())&&!engine.active?.retreat&&!engine.active?.search&&
    (!aim3d||!enteringAim()||engine.canAim());
  function toggle(){
    if(style==='direct'||!app.canInput())return;
    if(engine.active?.retreat){app.notify('이탈보 중에는 이동과 점프만 가능합니다.');return;}
    if(engine.active?.search){app.notify('수색 중에는 이동·도약·상호작용만 할 수 있습니다.');return;}
    if(!scene.canToggleAim())return;
    if(!aim3d){battle.tvMoveLocked=!battle.tvMoveLocked;engine.keyboardWalker=null;showLock();app.dirty=true;return;}
    const entering=enteringAim();
    app.cancelInput();
    setAimMode(entering);
    if(entering){fpsFailed=false;requestFpsAim();}
  }
  const elevation=()=>engine.aimElevation?.(engine.active,skills[app.selected]);
  function setAimMode(aiming){
    if(aiming&&!engine.canAim())return;
    if(!aiming){
      engine.stance.leaveAim(engine.active);
      if(app.charging)app.cancelInput({keepPan:true});
    }
    if(aiming)closeInspect();
    battle.tvMoveLocked=aiming;
    scene.artilleryAiming=aiming;
    scene.artilleryElevation=elevation()?.angle;
    engine.keyboardWalker=null;
    scene.setArtilleryView(aiming);
    app.dirty=true;showLock();
  }
  function adjustAim(yawDelta,elevationDelta){
    const direct=scene.directView();
    if(scene.uiBlocked()||!(direct?fpsAllowed():scene.aimMode()))return;
    if(flow()){flow().look(yawDelta,elevationDelta);return;}
    const u=engine.active,el=elevation(),gain=engine.stance.current(u)?.sensitivity??1;
    yawDelta*=gain;elevationDelta*=gain;
    if(direct&&elevationDelta)viewPitch=Math.max(-55,Math.min(65,viewPitch-elevationDelta));
    if(yawDelta){
      const a=(u.angle-yawDelta)*Math.PI/180;
      engine.face(u,Math.cos(a),-Math.sin(a));
      if(direct)viewYaw=u.angle*Math.PI/180-Math.PI/2;
    }
    if(elevationDelta&&el&&el.min!==el.max)engine.setAimElevation(u,skills[app.selected],el.angle+elevationDelta);
    if(yawDelta||elevation()?.angle!==el?.angle){
      scene.artilleryElevation=elevation()?.angle;
      scene.alignArtillery();
      app.dirty=true;
    }
  }
  // A skill change keeps where the player is looking: the elevation carries to
  // the new skill (clamped to its bounds) and, in direct view, the residual
  // camera pitch absorbs any clamp so the lens does not jump.
  const carriedElevation=new Map();
  const lensPitch=angle=>artilleryCameraPitch(angle??0,scene.artilleryArm)*180/Math.PI;
  function carryAimAcrossSkills(u,from,to){
    const before=engine.aimElevation?.(u,from)?.angle;
    if(Number.isFinite(before))carriedElevation.set(u.id,before);
    const carry=carriedElevation.get(u.id);
    if(engine.aimElevation?.(u,to))engine.setAimElevation(u,to,carry);
    const after=engine.aimElevation?.(u,to)?.angle;
    if(scene.directView()){
      const camera=lensPitch(before)+viewPitch*.22;
      viewPitch=Math.max(-55,Math.min(65,(camera-lensPitch(after))/.22));
    }
  }
  if(aim3d){
    const selected=new Map();
    let lastPlayer=engine.active,lastShot=battle.shot,lastRound=battle.round,awaitingPlayer=!engine.canAct();
    battle.tvMoveLocked=false;
    scene.canToggleDirect=()=>style==='direct'&&!engine.noncombatWalk()&&!scene.uiBlocked();
    scene.fpsAimWanted=()=>fpsAllowed()&&!fpsFailed;
    // Capture external focus loss before the shared runtime clears held inputs.
    // A pointerlockchange may also arrive before blur/visibilitychange.
    scene.externalFpsLoss=()=>{
      if(scene.directView()&&!scene.uiBlocked()&&!scene.priorityCamera&&
          (scene.fpsAimLocked||fpsPending||performance.now()-unexpectedUnlockAt<300)){
        resumeFps=true;fpsFailed=false;
      }
      relockFps=false;
    };
    scene.resumeFpsFromKey=ev=>{
      if(resumeFps&&scene.directView()&&ev.isTrusted&&!ev.repeat&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey&&
          ['KeyW','KeyA','KeyS','KeyD'].includes(ev.code))requestFpsAim();
    };
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement===canvas){
        if(!fpsPending||!fpsAllowed()){releaseFpsAim();return;}
        fpsPending=false;resumeFps=false;unexpectedUnlockAt=-Infinity;scene.fpsAimLocked=true;scene.mousePoint=null;app.uiAge=1;showLock();
      }else if(scene.fpsAimLocked){
        if(scene.directView()){
          unexpectedUnlockAt=performance.now();
          if(document.hidden||!document.hasFocus())scene.externalFpsLoss();
        }
        app.cancelInput();
        if(!scene.directView())setAimMode(false);
      }
    },{signal});
    document.addEventListener('pointerlockerror',fpsLockFailed,{signal});
    scene.canEscapeAim=()=>!scene.uiBlocked()&&(scene.fpsAimLocked||fpsPending||app.charging||mouseAim()&&battle.tvMoveLocked);
    scene.escapeFpsAim=()=>{
      resumeFps=false;unexpectedUnlockAt=-Infinity;relockFps=false;
      if(!scene.canEscapeAim())return false;
      app.cancelInput();
      if(style==='tactical'&&mouseAim())setAimMode(false);
      return true;
    };
    scene.chargeBlocked=()=>scene.directOverview()||scene.uiBlocked()||scene.priorityCamera;
    scene.canStartCharge=()=>{
      if(scene.chargeBlocked())return false;
      if(scene.directView()&&engine.canAim()&&!engine.noncombatWalk())enterAim();
      return true;
    };
    scene.toggleDirectView=()=>{
      if(!scene.canToggleDirect())return;
      setOverview(!overview);
      if(!overview)requestFpsAim();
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
          scene.pendingLaunch=scene.artilleryAttack;
      }
      return accepted;
    };
    scene.aim3dHud=()=>{
      const shot=app.charging?app.spatialCharge:null,el=elevation();
      return {aiming:scene.aimMode(),elevation:shot?.rendered?shot.elevation:el?.angle,
        range:el?[el.min,el.max]:null,canToggle:scene.canToggleDirect()};
    };
    scene.resetAim3dElevation=()=>{
      const el=elevation();
      if(el&&scene.aimMode()){
        engine.setAimElevation(engine.active,skills[app.selected],el.default);
        scene.artilleryElevation=elevation()?.angle;
        scene.alignArtillery();app.dirty=true;showLock();
      }
    };
    scene.syncAim3dTurn=()=>{
      if(!engine.canAct()){if(!engine.active?.jumping)awaitingPlayer=true;return;}
      const u=engine.active;
      if(!awaitingPlayer&&lastPlayer===u&&lastShot===battle.shot&&lastRound===battle.round)return;
      if(lastPlayer!==u){engine.stance.clear(lastPlayer);viewYaw=null;viewPitch=0;carriedElevation.clear();}
      resumeFps=false;unexpectedUnlockAt=-Infinity;
      phase='move';idle=0;
      lastPlayer=u;lastShot=battle.shot;lastRound=battle.round;awaitingPlayer=false;
      const wasAiming=battle.tvMoveLocked;
      battle.tvMoveLocked=false;scene.artilleryAiming=false;
      app.cancelInput({keepPan:true});
      scene.resetArtilleryTurn?.(true);
      if(wasAiming)app.dirty=true;
    };
    scene.syncAim3d=()=>{
      scene.syncAim3dTurn();
      const next=controlStyle();
      if(next!==style&&engine.canAct()){
        app.cancelInput();engine.stance.leaveAim(engine.active);
        style=next;overview=false;phase='move';idle=0;viewYaw=null;viewPitch=0;resumeFps=false;unexpectedUnlockAt=-Infinity;relockFps=false;
        battle.tvMoveLocked=false;scene.setArtilleryView(false);
        if(next==='direct'&&!scene.priorityCamera)G.HonroAttackCamera.resume(scene);
      }
      // An accepted special follow-up can still use a click after launch.
      if((scene.fpsAimLocked||fpsPending)&&!fpsAllowed())app.cancelInput();
      if(engine.active?.dead)engine.stance.clear(engine.active);
      if(scene.playerCanInput()&&!scene.priorityCamera){
        if(scene.directView())scene.setArtilleryView(true);
        else if(engine.noncombatWalk())scene.setArtilleryView(false);
        else if(scene.directOverview())scene.setArtilleryView(false);
      }
      if(relockFps&&scene.directView()&&!scene.fpsAimLocked&&!fpsPending&&!touchControls()&&
          fpsAllowed()&&engine.canAct()&&document.hasFocus()&&!document.hidden){
        relockFps=false;resumeFps=true;requestFpsAim();
      }
      showLock();
      if(!scene.playerCanInput())return;
      const u=engine.active,previous=selected.get(u.id);
      if(previous!==app.selected){
        if(previous!==undefined)carryAimAcrossSkills(u,skills[previous],skills[app.selected]);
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
    // Held keys and sticks turn the aim once per displayed frame, like the
    // pointer does. The simulation reads the same heading at its next step.
    product.frameAim3d=(host,dt)=>{
      if(host.engine!==engine||!(dt>0)||!engine.canAct()||!host.canInput())return;
      const keys=product.controls,dx=keys.x,dy=keys.y;
      if(!dx&&!dy||scene.directView?.()||scene.mouseAiming?.()||!scene.aimMode?.())return;
      product.updateAim3d(engine,engine.active,dt,dx,dy,keys.source);
    };
    product.frameAim3d.engine=engine;
    scene.syncAim3d();
  }
  showLock();product.showLock=showLock;product.toggleAim=toggle;lock.onclick=toggle;
  const xy=ev=>{const r=canvas.getBoundingClientRect();return{x:ev.clientX-r.left,y:ev.clientY-r.top};};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function tap(point,select,touch){
    if(scene.uiBlocked())return;const e=app.engine,u=e.active;
    const aiming=scene.aimMode();
    if(aim3d&&aiming&&(touch||scene.artilleryVisible&&!scene.artilleryBlocked))return;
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
        const target=Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI;
        if(aim3d)adjustAim(((u.angle+target+540)%360)-180,0);
        else e.face(u,to.x-from.x,to.y-from.y);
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
  // Old saves may contain a player click route. AI retains the shared path planner.
  for(const u of battle.units)if(u.side===0&&!u.summoned)delete u.tvPath;
  // Replace gestures on the field alone. Native HUD charge/release, defend and
  // modal controls keep their original handlers.
  function handle(type,fn){canvas.addEventListener(type,ev=>{ev.preventDefault();ev.stopImmediatePropagation();fn(ev);},{signal,capture:true,passive:false});}
  canvas.addEventListener('contextmenu',ev=>ev.preventDefault(),{signal});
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
  const locked=()=>scene.fpsAimLocked&&document.pointerLockElement===canvas;
  scene.moveInput=()=>!scene.uiBlocked()&&app.canInput()&&
    (scene.directView()||scene.mouseAiming()||!app.charging&&!scene.aimMode())&&
    engine.worldBodies.canOrderMotion(engine.active);
  scene.canResumeLock=()=>scene.directView()&&resumeFps&&canRequestLock();
  scene.canRightView=()=>!pointers.size&&(!scene.directView()||locked())&&canAdjust();
  scene.mouseAiming=()=>locked()&&fpsAllowed();
  scene.leftPress=()=>{
    if(!scene.directView()&&(!fpsAllowed()||fpsFailed))return;
    if(scene.mouseAiming())return 'charge';
    if(!resumeFps&&!engine.canAct()&&battle.side===0)return 'follow';
    return canRequestLock()?'lock':'pending';
  };
  handle('pointerdown',ev=>{
    const mouse=ev.pointerType==='mouse';
    if(scene.uiBlocked()||scene.skipAftermath())return;
    if(mouse&&ev.button===2){
      if(scene.canRightView())toggleAimView();
      else if(scene.canResumeLock())requestFpsAim();
      return;
    }
    const dragLook=mouse&&fpsFailed&&!!flow();
    const left=mouse&&!dragLook&&ev.button===0&&!ev.ctrlKey&&scene.leftPress();
    if(left){
      if(left==='charge'){
        if(app.beginCharge())mousePress=ev.pointerId;
      }else if(left==='follow')app.beginCharge();
      else if(left==='lock')requestFpsAim();
      return;
    }
    const touchDirect=scene.directView()&&(ev.pointerType==='touch'||dragLook);
    if(scene.directView()&&!touchDirect||touchDirect&&pointers.size||ev.button!==0||pointers.size>=2||pointers.size&&
        (ev.pointerType!=='touch'||pointers.values().next().value.type!=='touch'))return;
    scene.mousePoint=null;const p=xy(ev);
    canvas.setPointerCapture(ev.pointerId);pointers.set(ev.pointerId,{...p,button:ev.button,type:ev.pointerType});
    if(pointers.size===1){
      start=p;orbit=!!(mouse&&ev.ctrlKey);
      aimDrag=!!(aim3d&&!orbit&&(touchDirect||mouse&&app.canInput()&&scene.aimMode()));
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
      if(ev.ctrlKey&&!scene.directView())scene.orbitCamera(dx,dy);
      else{
        const gain=(app.profile.settings.aimTurnScale??1)*.27;
        adjustAim(dx*gain,-dy*gain);
      }
      return;
    }
    const p=xy(ev),prev=pointers.get(ev.pointerId);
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
        const settings=app.profile.settings,flip=prev.type==='touch'&&scene.directView()&&settings.directPanInvert===true;
        const gain=(settings.aimTurnScale??1)*(flip?-.27:.27);
        adjustAim((p.x-origin.x)*gain,(origin.y-p.y)*gain);
      }else if(scene.panScreen)scene.panScreen(origin,p);
      else{const lens=scene.currentLens(),a=lens.ground(origin.x,origin.y),b=lens.ground(p.x,p.y);scene.pan(a.x-b.x,a.y-b.y,true);}
    }
  });
  function release(ev){
    if(mousePress===ev.pointerId){
      mousePress=null;
      if(ev.type==='pointerup'&&ev.button===0&&scene.mouseAiming())app.releaseCharge();
      else app.cancelInput();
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
      tap(xy(ev),down.button===0,ev.pointerType!=='mouse');
    if(!pointers.size)releaseCameraInput();
    else{
      if(pair)G.HonroAttackCamera.endGesture(scene);
      pair=null;start=pointers.values().next().value;dragged=true;
    }
  }
  handle('pointerup',release);handle('pointercancel',release);
  canvas.addEventListener('lostpointercapture',release,{signal});
  canvas.addEventListener('pointerleave',()=>{scene.mousePoint=null;},{signal});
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
      if(keepFpsLock&&scene.fpsAimLocked&&fpsAllowed())mousePress=null;
      else releaseFpsAim();
    }
    held.clear();control.x=control.y=0;
    const pointer=sid;sid=null;
    if(pointer!=null&&stick.hasPointerCapture(pointer))stick.releasePointerCapture(pointer);
    showLock();scene.mousePoint=null;
    stick.querySelector('#stick-knob')?.style.removeProperty('transform');
    // A regular pan keeps its pointer through a portrait/Tab switch. Follow
    // takes the newly selected hero when that pan ends. Orbits and pinches end.
    const activeCamera=keepCamera&&!scene.uiBlocked()&&G.HonroAttackCamera.status(scene)?.gesture;
    if(!activeCamera&&!(keepPan&&pointers.size===1&&dragged&&!orbit&&!pair&&!aimDrag))releaseCameraInput();
    engine.keyboardWalker=null;
  };
  product.releaseCameraInput=releaseCameraInput;
  document.getElementById('fire')?.addEventListener('pointercancel',ev=>{if(ev.pointerId===app.firePointer)app.cancelInput();},{signal,capture:true});
  if(aim3d)document.getElementById('fire')?.addEventListener('lostpointercapture',ev=>{if(ev.pointerId===app.firePointer)app.cancelInput();},{signal,capture:true});
  if(stick){
    stick.setAttribute('aria-label','자유 방향 이동 및 제자리 조준');
    const knob=stick.querySelector('#stick-knob');
    const push=ev=>{control.source='stick';const r=stick.getBoundingClientRect(),x=ev.clientX-r.left-r.width/2,y=ev.clientY-r.top-r.height/2,m=Math.hypot(x,y),mag=Math.min(1,Math.max(0,(m-5)/Math.max(1,r.width*.41-5)));
      control.x=m?x/m*mag:0;control.y=m?y/m*mag:0;if(knob)knob.style.transform="translate("+control.x*16+"px,"+control.y*16+"px)";};
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,ev=>{
      ev.stopImmediatePropagation();ev.preventDefault();
      if(type==='pointerdown'){if(!app.canInput()||sid!==null)return;engine.keyboardWalker=null;sid=ev.pointerId;stick.setPointerCapture(sid);push(ev);}
      else if(sid===ev.pointerId){if(type==='pointermove')push(ev);else{sid=null;control.x=control.y=0;if(knob)knob.style.transform="translate(0,0)";}}
    },{signal,capture:true,passive:false});
  }
}
const held=new Set(),dirs={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
for(const type of ['keydown','keyup'])window.addEventListener(type,ev=>{
  const editing=ev.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  const app=G.HonroApp;
  if(ev.code==='Escape'&&type==='keydown'&&!editing&&G.HonroApp?.screen==='battle'&&G.HonroApp.scene?.escapeFpsAim?.()){
    ev.preventDefault();ev.stopImmediatePropagation();return;
  }
  if(ev.code==='KeyV'&&type==='keydown'&&!editing&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&G.HonroApp?.screen==='battle'){
    const toggle=G.HonroApp.scene?.toggleDirectView;
    if(toggle){ev.preventDefault();ev.stopImmediatePropagation();if(!ev.repeat)toggle();}
    return;
  }
  if(ev.code==='KeyQ'&&type==='keydown'){
    if(!editing&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&G.HonroApp?.screen==='battle'&&G.HonroApp.canInput()){
      ev.preventDefault();ev.stopImmediatePropagation();if(!ev.repeat)product.toggleStance?.();
    }
    return;
  }
  if(ev.code==='KeyZ'&&type==='keydown'){
    if(!editing&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&G.HonroApp?.screen==='battle'&&G.HonroApp.canInput()){
      ev.preventDefault();ev.stopImmediatePropagation();if(!ev.repeat)product.toggleAim?.();
    }
    return;
  }
  if(editing&&type==='keydown')return;
  if(!dirs[ev.code])return;
  if(!(type==='keyup'&&held.has(ev.code))&&(G.HonroApp?.screen!=='battle'||G.HonroApp?.dialogue||G.HonroApp?.modal?.classList.contains('open')))return;
  if(type==='keydown'&&(!G.HonroApp.canInput()||ev.repeat&&!held.has(ev.code)))return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(type==='keydown'){G.HonroApp.scene?.resumeFpsFromKey?.(ev);held.add(ev.code);}else held.delete(ev.code);
  if(!held.size&&G.HonroApp?.engine)G.HonroApp.engine.keyboardWalker=null;
  const c=product.controls;
  c.source='keyboard';c.x=c.y=0;for(const key of held){c.x+=dirs[key][0];c.y+=dirs[key][1];}
},{capture:true});
function abandonInput(){if(G.HonroApp?.screen==='battle'){G.HonroApp.scene?.externalFpsLoss?.();product.releaseCameraInput?.();G.HonroApp.cancelInput();}}
window.addEventListener('blur',ev=>{if(ev.target===window)abandonInput();},{capture:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)abandonInput();},{capture:true});
