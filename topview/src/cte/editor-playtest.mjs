import {buildCtePacket,cteRevisionPayload,loadCteMap,serializeCteMap} from './map.mjs';
import {cteActor} from './editor-actors.mjs';
import {compileRestMetadata,placeMapRest} from '../rest-layout.mjs';
import {createWorldCombat} from '../world3d-combat.mjs';
import {cteCampaignMap} from './campaign-placement.mjs';
import {campaignMapStage} from './campaign-quest.mjs';
import {bindCampaignPacket} from './campaign-packet.mjs';

export const CTE_EDITOR_TEST='cte-editor-test';
const payloadKey='honro-cte-editor-test';
export const cteEditorModeKey='honro-cte-editor-test-mode';
export function cteEditorStage(){
  if(sessionStorage.getItem(cteEditorModeKey)!=='campaign')return 1;
  return campaignMapStage(loadCteMap(sessionStorage.getItem(payloadKey)))??0;
}

export function reportCtePlaytest(state,error) {
  if(window.parent!==window)window.parent.postMessage({
    type:`honro-cte-playtest-${state}`,
    ...(error?{message:error.message}:null)
  },location.origin);
}

async function loadRestManifest(stage){
  const path=`../../editable/cte/act1-${String(stage).padStart(2,'0')}/campaign.json`;
  const response=await fetch(new URL(path,import.meta.url));
  if(!response.ok)throw Error('이 지도의 캠페인 배치 원천을 불러올 수 없습니다.');
  return response.json();
}

let sourceIndex;
export async function readEditorCampaign(stage,readManifest=loadRestManifest) {
  if(!Number.isInteger(stage)||stage<1||stage>10)throw Error('연결된 1막 장 번호와 전장 ID를 확인하세요.');
  sourceIndex??=fetch(new URL('../../generated/cte-editor-quest-sources.json',import.meta.url))
    .then(response=>{
      if(!response.ok)throw Error('제작용 캠페인 원천을 불러올 수 없습니다. 정식 빌드를 실행하세요.');
      return response.json();
    }).catch(error=>{sourceIndex=undefined;throw error;});
  const [manifest,index]=await Promise.all([readManifest(stage),sourceIndex]);
  if(!index[stage])throw Error('이 장의 캠페인 판정 원천이 없습니다.');
  return {manifest,rules:index[stage]};
}

async function editorRevision(packet){
  if(!globalThis.crypto?.subtle)return 'cte-editor-'+packet.cte.mapId;
  const data=serializeCteMap(cteRevisionPayload(packet));
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
  return 'cte1-'+Array.from(new Uint8Array(digest,0,8),n=>n.toString(16).padStart(2,'0')).join('');
}

export async function loadCteEditorField(catalog,input=sessionStorage.getItem(payloadKey),readManifest=loadRestManifest,
  mode=globalThis.sessionStorage?.getItem(cteEditorModeKey)??'terrain'){
  if(!input)throw Error('맵에디터에서 테스트할 지도를 여세요.');
  const source=loadCteMap(input),packet=buildCtePacket(source,catalog);
  const elevationRevision=await editorRevision(packet);
  if(mode==='campaign'){
    const {manifest,rules}=await readEditorCampaign(campaignMapStage(source),readManifest);
    const {campaign,map,collision}=bindCampaignPacket({...packet,elevationRevision},source,manifest,rules,{prepareSweeps:true});
    return {packet:{...packet,elevationRevision,campaign},map,collision};
  }
  // Explicit terrain practice keeps the editor's original custom scenario.
  // Linked maps with a rest marker also retain its independent layout check.
  const stage=packet.campaign?.stage;
  if(Number.isInteger(stage)&&stage>=1&&stage<=10&&
    source.locations.some(row=>row.id===`rest-site-act1-${String(stage).padStart(2,'0')}`)){
    const manifest=await readManifest(stage);
    if(manifest.mapId===source.mapId){
      const rest=compileRestMetadata(stage,source.locations,manifest,packet.placements);
      const field={...packet,campaign:{...packet.campaign,rest}};
      const cast=Object.keys(manifest.placements).filter(id=>id.startsWith('p-')).map(id=>id.slice(2));
      placeMapRest(field,createWorldCombat(cteCampaignMap(field,manifest),field),cast);
    }
  }
  const actors=packet.placements.filter(p=>p.kind==='unit').map(anchor=>{
    const actor=cteActor(anchor),team=anchor.team??actor?.team;
    if(!actor)throw Error(`${anchor.id}: 등록된 유닛 또는 건물을 선택하세요.`);
    if(!actor.teams.includes(team))throw Error(`${anchor.id}: ${actor.name}의 진영을 확인하세요.`);
    if(!!anchor.airborne!==!!actor.airborne)throw Error(`${anchor.id}: ${actor.name}의 공중 배치 설정을 확인하세요.`);
    return {anchor,actor,team};
  });
  if(!actors.some(({team})=>team==='player'))throw Error('플레이할 아군을 한 기 이상 배치하세요.');
  return {...packet,elevationRevision,editorActors:actors,campaign:{stage:1}};
}

// Native battle markup renders names inside multiple strings.
const safeName=(name,fallback)=>typeof name==='string'&&name.trim()
  ?name.slice(0,80).replace(/[<>&"']/g,c=>String.fromCharCode(c.charCodeAt(0)+0xfee0))
  :fallback;

function makeActor(G,battle,profile,stage,spatial,entry,index) {
  const {actor,anchor,team}=entry;
  const id=`cte-editor-unit-${index}`;
  const groundedZ=anchor.z-(anchor.zOffset??0);
  const p=spatial.toLegacy({...anchor,z:groundedZ},anchor);
  const unit=G.HonroUnits.create({
    kind:actor.cls??actor.archetype??(actor.building?'object:gate':'object:civilian'),
    id,x:p.x,y:p.y,spawnIndex:index,team:team==='neutral'?'npc':team,
    // MONSTER-CORE: a monster is kind + explicit level; editor anchors may author one.
    ...(actor.archetype?{level:anchor.level??1}:{})
  },battle,profile,stage);
  const scale=anchor.scale??1,rotation=anchor.rotation??(team==='enemy'?-Math.PI/2:Math.PI/2);
  const heading={x:Math.sin(rotation),y:Math.cos(rotation)};
  if(actor.building){
    Object.assign(unit,{fixed:true,loadout:[],attack:0,hp:actor.hp,maxHp:actor.hp,
      h:actor.height*52,maxMove:0,moveLeft:0,walkSpeed:0});
  }
  if(team==='neutral')Object.assign(unit,{fixed:true,loadout:[],acted:true});
  return Object.assign(unit,{
    name:safeName(anchor.name??anchor.label,actor.name),
    y:p.y+unit.h/2,spawnY:p.y+unit.h/2,r:anchor.radius*spatial.scale,
    angle:Math.atan2(-heading.y,heading.x)*180/Math.PI,facing:heading.x>=0?1:-1,tvHeading:heading,
    tvCteAnchorId:anchor.id,tvCteActorModel:unit.honroMonsterSpecies??actor.model,tvCteActorScale:scale,
    tvCteActorRotation:rotation,tvCteZOffset:actor.airborne?0:(anchor.zOffset??0),
    ...(actor.airborne?{tvCteAirZ:anchor.z}:{tvCteSupport:p})
  });
}

export function launchCteEditorBattle(app,chapter,G=globalThis) {
  const {packet,map,space,spatial}=chapter;
  const {editorActors,elevationRevision}=packet;
  const {fresh,content,core}=G.HONRO_TOOLS;
  const id=packet.cte.mapId;
  const enemies=editorActors.filter(({team})=>team==='enemy').length;
  const players=[...new Set(editorActors.filter(({team})=>team==='player').map(({actor})=>actor.cls))];

  app.stopBattle();
  app.close();
  app.customMap={
    project:{stages:[{id,metadata:{campaign:false}}]},stageId:id,
    returnProfile:app.profile,returnStageId:app.stageId
  };
  const profile=fresh();
  profile.settings=structuredClone(app.customMap.returnProfile.settings);
  profile.recruited=profile.party=players;
  app.profile=profile;
  app.stageId=1;
  app.training=false;
  app.stage={...content.stages[0],name:map.meta.title,w:space.width,h:space.height,
    objective:'authored',goal:enemies?'배치한 적 처치':'맵 탐색',story:[],outro:[],
    storySummary:'편집한 전장 테스트'};

  const battle=core.createBattle(1,profile,'practice',{party:[players[0]],wind:0});
  Object.assign(battle,{
    mode:'campaign',honroCustom:true,honroCanonical:true,honroAuthoredId:id,honroMapOrigin:'workshop',
    honroStage:1,honroTopview:1,tvCteEditorTest:true,tvCteMapId:id,
    tvElevationRevision:elevationRevision,tvTerrainRevision:elevationRevision,
    width:space.width,height:space.height,vertical:false,
    physics:core.makePhysics({gravity:{x:0,y:0}}),wind:0,
    terrain:[],waters:[],drafts:[],fields:[],decor:[],routePoints:[],
    honroElements:[],honroLandmarks:[],honroSurfaceZones:[],honroMarkers:[],honroEvents:[],
    honroState:{flags:{},collected:[],hold:0,lastRound:1},
    honroObjectives:enemies?[{id:'cte-editor-clear',type:'clear',label:'배치한 적 처치'}]:[]
  });
  if(spatial.movement?.hasExterior){
    // Native winged AI uses this region for patrol and recoil; retain the
    // full battle size for projectiles, rendering and the minimap.
    const [x,y,right,bottom]=packet.cte.playBounds;
    const leftTop=spatial.toLegacy({x,y}),rightBottom=spatial.toLegacy({x:right,y:bottom});
    battle.honroMap={...battle.honroMap,flightRegion:{
      left:leftTop.x,top:leftTop.y,right:rightBottom.x,bottom:rightBottom.y
    }};
  }
  battle.units=editorActors.map((entry,index)=>makeActor(G,battle,profile,app.stage,spatial,entry,index));
  G.HonroMonsterRoster?.adoptSpecies(battle);
  battle.active=battle.units.find(u=>u.side===0).id;
  core.initializePlayerTurnOrder(battle,profile);
  app.mount(battle,{freshReport:true,reportScope:'custom'});
  app.root.querySelector('.cte-editor-map-title').textContent=map.meta.title;
  return app.engine;
}


export function launchCteEditorCampaign(app,chapter,G=globalThis){
  const {fresh,content,makeWorld}=G.HONRO_TOOLS;
  const id=chapter.packet.campaign.stage;
  app.stopBattle();
  app.close();
  const profile=fresh();
  profile.settings=structuredClone(app.profile.settings);
  profile.recruited=profile.party=G.HonroStageRules.stageParty(id);
  app.profile=profile;app.stageId=id;app.stage=content.stages[id-1];app.training=false;
  const battle=makeWorld(app.stage,profile);
  battle.tvCteEditorTest=true;
  G.HonroStageRules.sanitizeStageBattle(battle);
  app.mount(battle,{freshReport:true,reportScope:'custom'});
  app.root.querySelector('.cte-editor-map-title').textContent=chapter.map.meta.title;
  G.HonroStory.start(app,G.HonroObjectives.entry(app),{title:app.stage.name,after:'entry'});
  return app.engine;
}
