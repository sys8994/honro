import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateSkillIcons} from '../tools/skill-icons/manifest.mjs';
import {restBackdropData} from '../tools/environment/rest-backdrop-assets.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=file=>readFile(path.join(root,file),'utf8');

// Live data inputs retained from the retired Game/Workshop builder. This does
// not load an engine, renderer, campaign pilot or obsolete execution path.
export async function gameData(){
  const catalog=JSON.parse(await read('shared/data/bgm.json'));
  const scores=JSON.parse(await read('shared/data/bgm-stages.json'));
  const files=(await readdir(path.join(root,'assets/bgm'))).filter(f=>/\.mp3$/i.test(f));
  const slots=new Map(catalog.map((t,i)=>[t.id,i]));
  if(catalog[0]?.id!=='01'||!slots.has('99')||slots.size!==catalog.length||files.length!==slots.size||
    catalog.some(t=>!/^\d{2}$/.test(t.id)||t.file!==`${t.id}_${t.place}_${t.title}.mp3`||!files.includes(t.file)))
    throw Error('BGM catalog and MP3 filenames disagree');
  for(const track of catalog){
    const bytes=await readFile(path.join(root,'assets/bgm',track.file));
    const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    if(blob!==track.gitBlob)throw Error('BGM version does not match its source bytes: '+track.file);
  }
  if(Object.keys(scores).length!==60)throw Error('Expected a BGM score for all 60 chapters');
  const stages={};
  for(let stage=1;stage<=60;stage++){
    const score=scores[stage];
    if(!score?.loop?.length||[score.start,...score.loop,...(score.event?[score.event]:[])].some(id=>!slots.has(id)))
      throw Error('Invalid BGM score for chapter '+stage);
    stages[stage]={start:slots.get(score.start),loop:score.loop.map(id=>slots.get(id)),...(score.event?{event:slots.get(score.event)}:{})};
  }
  return {HONRO_BGM_TRACKS:catalog.map(t=>'assets/bgm/'+t.file+'?v='+t.gitBlob),
    HONRO_BGM_METADATA:catalog.map(({id,file,place,title})=>({id,file,place,title})),HONRO_BGM_STAGES:stages,
    HONRO_PROGRESSION:JSON.parse(await read('game/config/progression.json')),HONRO_SKILL_AUDIO:await skillAudioData()};
}

export async function skillAudioSources(){
  const base=JSON.parse(await read('shared/assets/sfx/skills-v2/manifest.json'));
  const weapons=JSON.parse(await read('shared/assets/sfx/weapons-v3/manifest.json'));
  const arrows=JSON.parse(await read('shared/assets/sfx/weapons-v3/arrow-hits.json'));
  const thunder={...JSON.parse(await read('shared/assets/sfx/weapons-v3/cheonroe_thunder.json')),file:'cheonroe_thunder.mp3'};
  const bowstring={...JSON.parse(await read('shared/assets/sfx/bowstring-v4/manifest.json')),id:'bow_release',file:'bowstring_release.mp3'};
  const banks=[['foley-v1',Object.entries(JSON.parse(await read('shared/assets/sfx/foley-v1/manifest.json')).assets)],
    ['skills-v2',Object.entries(base.assets)],
    ['weapons-v3',weapons.assets.map(a=>[a.id,{...a,processing:weapons.processing}])],
    ['weapons-v3',arrows.assets.map(a=>[a.id,{...a,workTitle:'Fleshy Fight Sounds',processing:arrows.processing}])],
    ['weapons-v3',[[thunder.id,thunder]]],['bowstring-v4',[[bowstring.id,bowstring]]],
    ['enemy-v1',Object.entries(JSON.parse(await read('shared/assets/sfx/enemy-v1/manifest.json')).assets)]];
  const assets={};
  for(const [folder,entries]of banks)for(const [id,metadata]of entries){
    if(Object.hasOwn(assets,id))throw Error('Duplicate skill audio asset ID: '+id);
    if(!/^[a-z][a-z0-9_]*$/.test(id)||path.basename(metadata.file)!==metadata.file||!/\.(mp3|wav)$/.test(metadata.file))
      throw Error('Invalid skill audio source: '+id);
    assets[id]={metadata,file:'shared/assets/sfx/'+folder+'/'+metadata.file,
      credits:'shared/assets/sfx/'+folder+'/SOURCES.txt'};
  }
  return assets;
}

export async function skillAudioData(){
  const assets={};
  for(const [id,{metadata,file}] of Object.entries(await skillAudioSources())){
    assets[id]={...metadata,src:'data:audio/'+(metadata.file.endsWith('.wav')?'wav':'mpeg')+';base64,'+
      (await readFile(path.join(root,file))).toString('base64')};
  }
  return {version:3,assets};
}

// Only rest policy survives the old atlas. Keep later acts' authored types.
export async function restTypes(){
  const {acts}=JSON.parse(await read('shared/assets/journey-maps/v1/manifest.json'));
  const later=JSON.parse(await read('shared/act6-journey/map.json'));
  return Object.fromEntries([...acts,later].flatMap(act=>act.stages.map(row=>[row.stageNumber,row.restType??'rest'])));
}

export async function imageGameData(){
  const icons=await validateSkillIcons({allowPending:true});
  if(icons.errors.length)throw Error(icons.errors.join('\n'));
  const image=async file=>{
    const absolute=path.resolve(root,file),relative=path.relative(path.join(root,'shared/assets'),absolute);
    if(relative.startsWith('..')||path.isAbsolute(relative)||!['.webp','.png','.svg'].includes(path.extname(file)))
      throw Error('Invalid game image source '+file);
    const type={'.webp':'webp','.png':'png','.svg':'svg+xml'}[path.extname(file)];
    return 'data:image/'+type+';base64,'+(await readFile(absolute)).toString('base64');
  };
  const skillIcons={...icons.source,complete:icons.complete,icons:{}};
  for(const [id,item]of Object.entries(icons.source.icons))
    skillIcons.icons[id]={...item,url:item.status==='ready'?await image(item.file):null};
  const equipment={},items=JSON.parse(await read('game/docs/equipment/honro_equipment_52_v03.json')).items;
  if(items.length!==52)throw Error('Equipment requires all 52 approved definitions');
  for(const item of items)equipment[item.itemId]=await image(item.iconAssetProposal);
  return {HONRO_SKILL_ICON_MANIFEST:skillIcons,HONRO_EQUIPMENT_ICONS:equipment,
    HONRO_PORTRAIT_VARIANTS:JSON.parse(await read('game/config/portrait-variants.json')),
    HONRO_REST_BACKDROPS:structuredClone(await restBackdropData())};
}

// Ordered source registrations used by the Full 3D campaign and CTE Playtest.
export const modelFiles=[
  "action-prompts",
  "narrative-catalogue",
  "content",
  "story-content-v0",
  "story-content-v1",
  "story-content",
  "terrain-space",
  "map-engine",
  "battlefield-layouts",
  "clear-report",
  "split-campaign",
  "campaign-map-revision",
  "stake-crossing",
  "contribution-xp",
  "progression",
  "equipment-state",
  "profile-store",
  "encounters",
  "world",
  "act1-roster",
  "allies",
  "sodan-withdrawal",
  "mission",
  "objectives",
  "objective-contributions",
  "combat-status",
  "authored",
  "act2-content",
  "act2",
  "act2-journey",
  "act3-content",
  "act3-objectives",
  "objective-revision",
  "objective-guidance",
  "journey-content",
  "story-staging",
  "story-direction",
  "story-framing",
  "stage8-bier",
  "encounter-density",
  "route-branches",
  "narrative-revision",
  "stage2-airborne",
  "stage5-waterfall-geometry",
  "stage5-waterfall",
  "stage5-positioning",
  "stage6-pursuit",
  "quest-targets",
  "story-canon-v1",
  "bell-anomaly",
  "act2-vanish",
  "evidence-quests",
  "stage2-layered-road",
  "player-turn-order",
  "act1-review-repairs",
  "p1-placement",
  "opening-companies",
  "campaign-reinforcements",
  "monster-rework-roster",
  "monster-diversity-data",
  "monster-diversity",
  "monster-scale"
];

export const projectAuthors=[
  "HonroAct1Roster",
  "HonroObjectiveRevision",
  "HonroNarrativeRevision",
  "HonroStage2Airborne",
  "HonroBellAnomaly",
  "HonroStoryCanonV1",
  "HonroEvidenceQuests",
  "HonroNarrativeCatalogue",
  "HonroAct1ReviewRepairs",
  "HonroP1Placement",
  "HonroOpeningCompanies",
  "HonroAct2Journey"
];
