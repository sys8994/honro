import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {modelFiles,projectAuthors,gameData,imageGameData,restTypes} from '../shared/build.mjs';
import {packJson,unpackJson} from '../shared/json-pool.mjs';
import {act2Chapters,act2Plans,applyAct2Contracts,applyAct2Narrative} from '../shared/act2-data.mjs';
import {writeGenerated} from '../shared/write-generated.mjs';
import {planWebAssetRetention,validateAsset} from '../shared/web-retention.mjs';
import {compileCampaignStills} from '../shared/campaign-stills/build.mjs';
import {minify} from 'terser';
import {vectorKitRuntime} from '../tools/environment/vector-kit-runtime.mjs';
import sharp from 'sharp';
import {execFileSync} from 'node:child_process';
import {writePacket,labSource,labPacket,practiceSource,practicePacket} from './tools/cte-map-cli.mjs';
import {buildCteCampaign,validatedCteCampaign} from './tools/build-cte-campaign.mjs';
import {buildTitleKit} from './tools/build-title-kit.mjs';
import {backdrop} from './src/title/backdrop.mjs';
import {buildActorGeometry} from './tools/build-actor-geometry.mjs';
import {checkHceGameDefaults} from './tools/check-hce-game-defaults.mjs';
import {maintenanceRole} from './src/rest-layout.mjs';
import {campaign as registry,cteCampaignStages} from './src/cte/campaign-pilot.mjs';
import {validatedQuestCore} from './tools/check-quest-feedback.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const read = file => fs.readFile(path.join(root, file), 'utf8');
const out = path.join(here, 'generated');
async function emit(name, source,extension='mjs') {
  const hash = createHash('sha256').update(source).digest('hex').slice(0,16);
  const filename = name + '.' + hash + '.' + extension;
  await writeGenerated(path.join(out,filename),source);
  return 'topview/generated/' + filename;
}

// The retired Game/Workshop builder also owned these live styles. Keep their
// source order and immutable URLs in the normal 3D build, including font subsets.
export async function refreshGameStyles(previous) {
  const sources=['game/vendor/ui/arcfall-layout.css','game/vendor/style.css',
    ...['hud','presentation','controls','unit-info','guide','skill-presentation','journey','title','fonts',
      'act3-void','act-endings','skill-icons','clear-report','equipment','game-interface','ux-polish'].map(n=>`game/src/${n}.css`)];
  const assets=new Map(),fonts=new Map();
  for(const file of previous.files)if(file.path.startsWith('web/fonts/')){validateAsset(file);fonts.set(file.sha256,file.path);}
  async function asset(folder,name,extension,body) {
    const bytes=Buffer.isBuffer(body)?body:Buffer.from(body),sha256=createHash('sha256').update(bytes).digest('hex');
    const stem=name.replace(/[^a-zA-Z0-9_-]+/g,'-');
    const file=folder==='fonts'&&fonts.get(sha256)||`web/${folder}/${stem}.${sha256.slice(0,16)}.${extension}`;
    assets.set(file,{bytes,record:{path:file,bytes:bytes.length,sha256}});
    if(folder==='fonts')fonts.set(sha256,file);
    return file;
  }
  const styles=[];
  for(const source of sources){
    // The current first paint and post-load title have different rule sets.
    // Preserve both cascades; title.css remains the critical inline source.
    const input=source==='game/src/title.css'?'game/src/title-runtime.css':source;
    let css=(await read(input)).replace(/\r\n/g,'\n');
    if(source==='game/src/fonts.css'){
      const refs=[...new Set([...css.matchAll(/url\("(\.\.\/\.\.\/shared\/assets\/fonts\/[^"]+)"\)/g)].map(m=>m[1]))];
      for(const ref of refs){
        const file=path.posix.normalize(path.posix.join('game/src',ref));
        if(!file.startsWith('shared/assets/fonts/')||!file.endsWith('.woff2'))throw Error('Unsupported font source '+ref);
        const target=await asset('fonts',path.posix.basename(file,'.woff2'),'woff2',await fs.readFile(path.join(root,file)));
        css=css.replaceAll(ref,path.posix.relative('web/styles',target));
      }
    }
    styles.push(await asset('styles',source.replace(/\.css$/,''),'css',css));
  }
  // Do not overwrite a content-addressed path if the working copy was altered.
  for(const [file,{bytes}]of assets){
    const existing=await fs.readFile(path.join(root,file)).catch(e=>{if(e.code!=='ENOENT')throw e;});
    if(existing&&!existing.equals(bytes))throw Error('Immutable style asset changed: '+file);
  }
  for(const [file,{bytes}]of assets){
    await fs.mkdir(path.dirname(path.join(root,file)),{recursive:true});
    await writeGenerated(path.join(root,file),bytes);
  }
  const old=new Map(previous.files.map(f=>[f.path,f]));
  if(JSON.stringify(styles)===JSON.stringify(previous.styles)&&[...assets.values()].every(({record:f})=>old.get(f.path)?.sha256===f.sha256))
    return {manifest:previous,changed:false};
  const replaced=new Set(previous.styles);
  for(const file of previous.styles){
    const css=await read(file);
    for(const [,ref]of css.matchAll(/url\(["']?([^\s"')]+)["']?\)/g)){
      const target=path.posix.normalize(path.posix.join(path.posix.dirname(file),ref));
      if(target.startsWith('web/fonts/'))replaced.add(target);
    }
  }
  const files=[...previous.files.filter(f=>!replaced.has(f.path)),...[...assets.values()].map(f=>f.record)];
  const retention=planWebAssetRetention(previous,files);
  const manifest={...previous,styles,files,previousGenerations:retention.previousGenerations,
    previousFiles:[...new Map([...retention.previousFiles,...retention.obsoleteFiles].map(f=>[f.path,f])).values()]};
  await writeGenerated(path.join(root,'web/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return {manifest,changed:true};
}

// Refresh the live score, balance, sound and UI art from source without invoking
// the retired web application builder. Existing packet URLs stay byte-identical
// until an actual input changes; published older graphs keep their own records.
export async function refreshGameData(previous){
  const values={...await gameData(),...await imageGameData()},assets=new Map(),replaced=new Set(),wrappers=new Map();
  const old=new Map(previous.files.map(f=>[f.path,f]));
  for(const record of old.values())validateAsset(record);
  const mediaByHash=new Map(previous.files.filter(f=>f.path.startsWith('web/graphics/'))
    .map(f=>[f.sha256,f.path]));
  const asset=(folder,name,extension,body,preferred)=>{
    const bytes=Buffer.isBuffer(body)?body:Buffer.from(body),sha256=createHash('sha256').update(bytes).digest('hex');
    const file=folder==='graphics'&&(old.get(preferred)?.sha256===sha256?preferred:mediaByHash.get(sha256))||`web/${folder}/${name}.${sha256.slice(0,16)}.${extension}`;
    assets.set(file,{bytes,record:{path:file,bytes:bytes.length,sha256}});
    return file;
  };
  const staleMedia=new Set();
  for(const [name,value]of Object.entries(values)){
    const wrapper=[...previous.common,...previous.gameOnly].find(f=>path.basename(f).startsWith(name+'.'));
    if(!wrapper)throw Error('Missing source data registration '+name);
    const body=await read(wrapper),packet=body.match(/loadData\("(web\/data\/[\w.-]+\.json)"/)?.[1];
    const header=body.match(/^import\{loadData,loadProject\}from"(\.\/load-data\.[a-f0-9]+\.js)";/)?.[0];
    if(!packet||!header)throw Error('Unexpected source data registration '+name);
    const refs=[],before=JSON.parse(await read(packet));
    function collect(node){
      if(!node||typeof node!=='object')return;
      if(node.$honroAsset){staleMedia.add(node.$honroAsset);return;}
      for(const child of Object.values(node))collect(child);
    }
    collect(before);
    function externalize(node,prior,at=[]){
      if(typeof node==='string'){
        const data=/^data:(image\/[\w+.-]+|audio\/(?:mpeg|wav));base64,([\s\S]+)$/.exec(node);
        if(!data)return node;
        const extension={'image/svg+xml':'svg','image/png':'png','image/webp':'webp','audio/mpeg':'mp3','audio/wav':'wav'}[data[1]];
        if(!extension)throw Error('Unsupported game media '+data[1]);
        const file=asset('graphics',name.toLowerCase()+'-'+at.join('-'),extension,Buffer.from(data[2],'base64'),prior?.$honroAsset);
        staleMedia.delete(file);refs.push(at);return {$honroAsset:file};
      }
      if(node&&typeof node==='object')for(const key of Object.keys(node))
        node[key]=externalize(node[key],prior?.[key],[...at,Array.isArray(node)?Number(key):key]);
      return node;
    }
    externalize(value,before);
    const nextPacket=asset('data',name,'json',JSON.stringify(value)+'\n');
    const next=asset('runtime',name,'js',`${header}globalThis.${name}=await loadData(${JSON.stringify(nextPacket)},${JSON.stringify(refs)},{svgSources:false});\n`);
    wrappers.set(wrapper,next);replaced.add(wrapper);replaced.add(packet);
  }
  // Reject an altered immutable path before any output or manifest is written.
  for(const [file,entry]of assets){
    const {bytes}=entry;
    const present=await fs.readFile(path.join(root,file)).catch(e=>{if(e.code!=='ENOENT')throw e;});
    if(present&&!present.equals(bytes))throw Error('Immutable data asset changed: '+file);
    entry.present=!!present;
  }
  for(const [file,{bytes,present}]of assets){
    if(!present){await fs.mkdir(path.dirname(path.join(root,file)),{recursive:true});await writeGenerated(path.join(root,file),bytes);}
  }
  if([...assets.values()].every(({record:f})=>old.get(f.path)?.sha256===f.sha256)&&
    [...wrappers].every(([before,after])=>before===after))return {manifest:previous,changed:false};
  // A media source may share bytes with another current packet. Only remove its old
  // asset record when no other current JSON still consumes that exact path.
  for(const f of previous.files){
    if(!staleMedia.size)break;
    if(replaced.has(f.path)||!f.path.startsWith('web/data/')||!f.path.endsWith('.json'))continue;
    const text=await read(f.path);
    for(const file of staleMedia)if(text.includes(file))staleMedia.delete(file);
  }
  for(const file of staleMedia)replaced.add(file);
  const files=[...previous.files.filter(f=>!replaced.has(f.path)&&!assets.has(f.path)),...[...assets.values()].map(a=>a.record)];
  const retention=planWebAssetRetention(previous,files);
  const manifest={...previous,common:previous.common.map(f=>wrappers.get(f)||f),gameOnly:previous.gameOnly.map(f=>wrappers.get(f)||f),files,
    previousGenerations:retention.previousGenerations,
    previousFiles:[...new Map([...retention.previousFiles,...retention.obsoleteFiles].map(f=>[f.path,f])).values()]};
  await writeGenerated(path.join(root,'web/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return {manifest,changed:true};
}
// A chapter whose shell was authored anew in shared/data/campaign.json (its
// mapRevision moved on) replaces its published packet and brings its own art.
async function refreshChapters(previous){
  const source=JSON.parse(await read('shared/data/campaign.json')),project=JSON.parse(await read(previous.project)),library=new Map(source.library.map(a=>[a.id,a]));
  const gone=new Set(),added=[],hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  const publish=async(name,value)=>{
    const bytes=Buffer.from(JSON.stringify(value)+'\n'),sha256=hash(bytes),file=`web/data/${name}.${sha256.slice(0,16)}.json`;
    await writeGenerated(path.join(root,file),bytes);added.push({path:file,bytes:bytes.length,sha256});return file;
  };
  for(const [i,row]of project.catalog.entries()){
    const stage=source.stages.find(s=>s.id===row.id);
    if(!stage||!(stage.metadata.mapRevision>row.metadata.mapRevision))continue;
    const name='chapter-'+String(row.metadata.stageId).padStart(2,'0'),old=JSON.parse(await read(project.stageLibraries[i])).map?.(a=>a.id);
    if(!old)throw Error('Cannot replace a pooled chapter library: '+name);
    const uses=[...new Set((stage.elements??[]).map(e=>e.assetId))],shared=new Set(JSON.parse(await read(project.shared)).map(a=>a.id)),own=uses.filter(id=>!shared.has(id)).map(id=>library.get(id));
    if(own.some(a=>!a))throw Error('Missing chapter art: '+name);
    gone.add(project.stages[i]).add(project.stageLibraries[i]);
    project.stages[i]=await publish(name,stage);project.stageLibraries[i]=await publish(name+'-assets',own);
    project.libraryOrder=[...project.libraryOrder.filter(id=>!old.includes(id)),...own.map(a=>a.id)];
    Object.assign(row,{name:stage.name,width:stage.width,height:stage.height,backdrop:stage.backdrop,metadata:stage.metadata});
  }
  if(!added.length)return previous;
  gone.add(previous.project);
  const next=await publish('campaign',project),fresh=new Set(added.map(f=>f.path));
  const files=[...previous.files.filter(f=>!gone.has(f.path)&&!fresh.has(f.path)),...new Map(added.map(f=>[f.path,f])).values()],kept=planWebAssetRetention(previous,files);
  const swap=v=>typeof v==='string'&&v===previous.project?next:v;
  const manifest={...previous,project:swap(previous.project),files,previousGenerations:kept.previousGenerations,
    previousFiles:[...new Map([...kept.previousFiles,...kept.obsoleteFiles].map(f=>[f.path,f])).values()]};
  await writeGenerated(path.join(root,'web/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}
// The first paint and the running app share the title template and wordmark.
async function titleShell(manifest, base, editorPlaytest=false, dssPacket) {
  const packet = manifest.files.find(f => /^web\/data\/HONRO_TITLE_ART\.[a-f0-9]+\.json$/.test(f.path));
  const assets = JSON.parse(await read(packet.path));
  const art = Object.fromEntries(Object.entries(assets).map(([key,value]) => [key,value.$honroAsset]));
  const context = vm.createContext({});
  vm.runInContext(await read('game/vendor/ui/fa.js'),context);
  vm.runInContext(await read('shared/runtime/title-markup.js'),context);
  const brand={logo:art.logo,hanja:art.hanja,loading:true};
  const markup = context.HonroTitleMarkup.render(editorPlaytest
    ?{...brand,scene:context.HonroTitleMarkup.scene(art),settingsIcon:context.HonroFA.icon('gear','',19)}
    :{...brand,backdrop:backdrop(),dss:true});
  const body = (await read('game/templates/body.html')).replace('<!--HONRO_STARTUP_TITLE-->',markup);
  const images=[['logo',''],['hanja','']];
  if(editorPlaytest)images.unshift(['landscape','(orientation: landscape)'],['portrait','(orientation: portrait)']);
  const preloads=images.map(([key,media])=>`<link rel="preload" as="image" href="${art[key]}"${media?` media="${media}"`:''} fetchpriority="high">`).join('');
  const entry=editorPlaytest?'data-honro-editor-playtest':`data-ui3b data-dss-packet="${dssPacket}"`;
  const initialLinks=editorPlaytest?'<link rel="stylesheet" href="topview/style.css">'
    :`<link rel="preload" as="fetch" href="${dssPacket}" crossorigin><link rel="modulepreload" href="topview/src/dss-player.mjs">`;
  return `<!doctype html>
<html lang="ko" ${entry}><head><meta charset="utf-8"><base href="${base}"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101b20"><title>혼로 · HONRO</title><link rel="icon" href="data:,"><style>${await read('game/src/title-runtime.css')}${await read('game/src/title.css')}</style>${preloads}${initialLinks}</head>${body}<script>${await read('shared/runtime/startup-shell.js')}</script><script type="module" src="topview/src/boot.mjs"></script></body></html>
`;
}
export async function buildTopview() {
  await fs.mkdir(out, {recursive:true});
  await writePacket(labSource,labPacket);
  await writePacket(practiceSource,practicePacket);
  for(const stage of cteCampaignStages)await buildCteCampaign(stage);
  // Pages serves the terrain library; the editable plates are excluded from deployment.
  await fs.copyFile(path.join(here,'assets/source/act1/valley-depth.webp'),path.join(here,'assets/terrain/valley-depth.webp'));
  return buildTopviewRuntime();
}

// UI and runtime packages consume the already built terrain and web manifest.
export async function buildTopviewRuntime() {
  // Attest each currently shipped packet before writing any runtime output.
  const campaignRevisions={},campaignRests={},editorSources={};
  for(const stage of cteCampaignStages){
    const {cte,elevationRevision,campaign}=await validatedCteCampaign(stage,editorSources);
    const {bindingRevision,rest}=campaign;
    campaignRevisions[stage]={mapId:cte.mapId,elevationRevision,bindingRevision};
    if(!rest)throw Error(`Missing campaign rest for chapter ${stage}`);
    campaignRests[stage]={locationId:rest.id,type:rest.type,departureMode:rest.departureMode,journalRole:'journal',maintenanceRole:maintenanceRole(rest),practice:rest.practice!==false};
  }
  await checkHceGameDefaults();
  await fs.mkdir(out, {recursive:true});
  await writeGenerated(path.join(out,'cte-editor-quest-sources.json'),JSON.stringify(editorSources)+'\n');
  await buildActorGeometry();
  // The common engine source is excluded by Pages. Publish the same function
  // body for the native adapter, including its older-core migration fallback.
  await writeGenerated(path.join(here,'src/movement-budget.mjs'),
    '// Generated from shared/engine/src/movementBudget.mjs by topview/build.mjs.\n'+
    await read('shared/engine/src/movementBudget.mjs'));
  const styles=await refreshGameStyles(JSON.parse(await read('web/manifest.json')));
  const {manifest:refreshed,changed:dataChanged}=await refreshGameData(styles.manifest),manifest=await refreshChapters(refreshed);
  const coreSource=await validatedQuestCore();
  const core = await emit('core', (await minify(coreSource,{compress:false,mangle:false})).code);
  const loader = await emit('campaign-loader', (await read('shared/web-loader.js')).replace('/* JSON_POOL_DECODER */',unpackJson.toString()));
  const nativeProject=JSON.parse(await read(manifest.project));
  const indices=registry.catalogIndices(nativeProject.catalog);
  const subset=entries=>indices.map(i=>entries[i]);
  const actOneProject={
    base:nativeProject.base,shared:nativeProject.shared,unitTemplates:nativeProject.unitTemplates,
    catalog:subset(nativeProject.catalog),stages:subset(nativeProject.stages),stageLibraries:subset(nativeProject.stageLibraries),
    assetPaths:{base:nativeProject.assetPaths.base,shared:nativeProject.assetPaths.shared,
      stages:subset(nativeProject.assetPaths.stages),stageLibraries:subset(nativeProject.assetPaths.stageLibraries)},
    assetEncodings:{shared:nativeProject.assetEncodings.shared,stageLibraries:subset(nativeProject.assetEncodings.stageLibraries)}
  };
  const project=await emit('act1-project',JSON.stringify(actOneProject),'json');
  const chapter = await emit('chapter', `import {loadCampaign} from './${path.basename(loader)}';
globalThis.HONRO_PROJECT=await loadCampaign(${JSON.stringify(project)},[${projectAuthors.join(',')}],{deferFirstStage:true});`);
  const files = manifest.files.map(entry => entry.path);
  const gameArt = files.find(f => /^web\/runtime\/game-art\.[a-f0-9]+\.js$/.test(f));
  if (!gameArt) throw Error('Missing character presentation');
  // Data registrations and ordered code have different dependency boundaries.
  // The original packet loaders hydrate asset URLs. Run independent packets together.
  const originals=[...manifest.common,...manifest.gameOnly];
  const original=name=>{
    const file=originals.find(f=>path.basename(f).split('.')[0]===name);
    if(!file)throw Error('Missing original module '+name);
    return file;
  };
  const packets=['HONRO_BGM_TRACKS','HONRO_BGM_METADATA','HONRO_BGM_STAGES','HONRO_SKILL_ICON_MANIFEST',
    'HONRO_EQUIPMENT_ICONS','HONRO_PROGRESSION','HONRO_NARRATIVE_V0','HONRO_OPEN_STRUCTURES','narrative-data',
    'HONRO_PORTRAIT_VARIANTS','HONRO_REST_BACKDROPS','HONRO_SKILL_AUDIO','HONRO_MUKJONG_AUDIO'];
  const packetBodies=await Promise.all([gameArt,...packets.map(original)].map(read));
  // Inline the tiny native registration wrappers. Data URLs, asset hydration,
  // checksums and decoding still belong to the exact published native loader.
  const header=packetBodies[0].match(/^import\{loadData,loadProject\}from"\.\/(load-data\.[a-f0-9]+\.js)";/);
  if(!header||!packetBodies.every(body=>body.startsWith(header[0])))throw Error('Unexpected campaign packet loader');
  // Keep the published compatibility tables, and compile the active catalogue
  // directly from its source so a native release needs no legacy web rebuild.
  const narrativeLoader=packetBodies[packets.indexOf('narrative-data')+1];
  const narrativePath=narrativeLoader.match(/loadData\("(web\/data\/narrative-data\.[a-f0-9]+\.json)"/)?.[1];
  if(!narrativePath)throw Error('Missing published narrative pool');
  const narrative=unpackJson(JSON.parse(await read(narrativePath)));
  const act2=await act2Chapters();
  narrative.HONRO_STAGE_CONTRACTS=applyAct2Contracts(JSON.parse(await read('shared/data/stage-contracts.json')),act2);
  narrative.HONRO_NARRATIVE_CATALOGUE=applyAct2Narrative(JSON.parse(await read('shared/data/narrative-current.json')),act2);
  narrative.HONRO_ACT2_JOURNEY=act2Plans(act2);
  const nativeNarrative=await emit('act1-narrative',JSON.stringify(packJson(narrative)),'json');
  // Who is drawn as whom comes from the source; the published packet only holds the pictures.
  const {named,actors}=JSON.parse(await read('game/config/npc-portraits.json'));
  packetBodies[0]+=`\nObject.assign(globalThis.HONRO_NPC_PORTRAITS,${JSON.stringify({named,actors})});`;
  const registrations=packetBodies.map(body=>'(async()=>{'+body.slice(header[0].length).replace(narrativePath,nativeNarrative)+'})()');
  const timeline=JSON.stringify(JSON.parse(await read('shared/data/timeline.json')));
  const portraits=JSON.parse(await read('game/config/story-portraits.json'));
  const nativePortraits=Object.entries(portraits).filter(([,entry])=>entry.image?.startsWith('topview/'));
  const portraitBindings=await Promise.all(nativePortraits.map(async ([name,entry])=>{
    const {image,...metadata}=entry;
    await fs.access(path.join(root,image));
    return `globalThis.HONRO_STORY_PORTRAITS[${JSON.stringify(name)}]={...${JSON.stringify(metadata)},src:new URL(${JSON.stringify('../../'+image)},import.meta.url).href};`;
  }));
  const data=await emit('act1-data',`import{loadData,loadProject}from"../../web/runtime/${header[1]}";\nglobalThis.HONRO_TIMELINE=${timeline};globalThis.HONRO_REST_TYPES=${JSON.stringify(await restTypes())};\nawait Promise.all([\n${registrations.join(',\n')}\n]);\n${portraitBindings.join('\n')}`);
  async function group(name,scripts){
    const parts=await Promise.all(scripts.map(read));
    const source=parts.map(part=>'(()=>{\n'+part+'\n})();').join('\n');
    return emit('act1-'+name,(await minify(source,{compress:false,mangle:false})).code);
  }
  const runtime=name=>'shared/runtime/'+name+'.js';
  // Keep the original decorators and their registration order for the playable act.
  const models=modelFiles.map(runtime);
  const maps=['bounds','environment','geometry','terrain-domain','stage7-reentry','platform-passages','open-structures','projectile-targets','visual-style','vector-art','space-layout','schema','units','compiler'].map(n=>'shared/map/'+n+'.js');
  const model=await group('campaign-rules',[...models,...['camera','attack-camera','reinforcement-camera'].map(runtime),...maps]);
  const view=await group('presentation',['renderer','time-of-day','combat-feedback','tooltips'].map(runtime));
  // Retain the published registration order and asset manifests when replacing
  // components that the current topview build uses directly from shared source.
  async function adaptPublished(name,groupName,components){
    const body=await read(original(groupName));
    const loader=body.match(/from"\.\/(load-data\.[a-f0-9]+\.js)"/)?.[1];
    const parts=body.split('await yieldIfNeeded();');
    if(!loader)throw Error('Missing published loader in '+groupName);
    for(const [owner, source] of Object.entries(components)){
      const assigned=scope=>{const assignment=new RegExp('\\b'+scope+'\\.'+owner+'\\s*=(?!=)');return parts.findIndex(part=>assignment.test(part));};
      const index=assigned('G')>=0?assigned('G'):assigned('globalThis');
      if(index<0)throw Error('Missing published component '+owner);
      const header=index===0?body.match(/^import[^;]+;/)?.[0]:'';
      if(index===0&&!header)throw Error('Missing component loader '+owner);
      if(source===null){parts[index]=header;continue;}
      const publish=async(kind,name,extension,bytes)=>{
        const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16);
        const file=`web/${kind}/${name}.${hash}.${extension}`;
        const dest=path.join(root,file);
        let present;
        try{present=await fs.readFile(dest);}catch(error){if(error.code!=='ENOENT')throw error;}
        if(!present?.equals(bytes))await writeGenerated(dest,bytes);
        return file;
      };
      const prefix=source==='campaign-stills'?await compileCampaignStills({root,sharp,emit:publish}):'';
      if(source==='act-endings-content'){
        // The published packet carries the endings of its own day; ours come from the catalogue, picture and all.
        const endings=structuredClone(narrative.HONRO_NARRATIVE_CATALOGUE.actEndings);
        for(const [id,row] of Object.entries(endings))for(const key of ['image','portraitImage'])
          row[key]=await publish('graphics',`ending-${id}-${key}`,'webp',await fs.readFile(path.join(root,row[key])));
        parts[index]=header+(await read(runtime(source))).replace('structuredClone(G.HonroNarrativeCatalogue.data.actEndings)',()=>JSON.stringify(endings))+';';
        continue;
      }
      parts[index]=header+prefix+(await read(source.includes('/')?source:runtime(source)))+';';
    }
    return emit(name,parts.join('await yieldIfNeeded();').replace('./'+loader,'../../web/runtime/'+loader));
  }
  const camp=await adaptPublished('act1-camp','ordered-game-22',{
    HonroFA:'game/vendor/ui/fa.js',HonroSkillImages:'skill-images',
    HonroCampRenderer:'camp-renderer',HonroCampaignEntry:'campaign-entry',
    HonroPortraits:'portraits',HonroNPCPortraits:'npc-portraits',HonroUI:'ui-bridge'
  });
  const story=await adaptPublished('act1-story','ordered-game-23',{
    HonroStory:'story',HonroStoryBarks:'story-barks',HonroInteractions:'interactions',
    HONRO_ACT_ENDINGS:'act-endings-content',HonroCampaignStills:'campaign-stills',HonroMukjongAudio:'mukjong-audio',HonroActEndings:'act-endings',HonroAct23V4FieldTalk:'act23-v4-field-talk'
  });
  const menu=await adaptPublished('act1-menu','ordered-game-24',{
    HonroJourneyArt:'journey-art',HonroJourneyImages:null,HonroRestJourney:'rest-journey',
    HonroHitHaptics:'hit-haptics',HonroMenuUI:'menu-ui',HonroClearReportUI:'clear-report-ui',HonroEquipmentUI:'equipment-ui'
  });
  // These shared authoring libraries still serve portraits/rest and presentation.
  // Preserve the original wrapper and one yield while reading their real source.
  async function commonSource(name,source){
    const previous=await read(original(name));
    const header=previous.match(/^import\{yieldIfNeeded\}from"\.\/([^"/]+)";/);
    if(!header)throw Error('Missing published common loader '+name);
    const body=(await minify('(()=>{"use strict";'+source+'})();',{compress:false,mangle:false})).code;
    return emit(name,header[0].replace('./'+header[1],'../../web/runtime/'+header[1])+body+'await yieldIfNeeded();');
  }
  const fullscreen=await commonSource('ordered-common-1',await read(runtime('fullscreen-input')));
  const vectorKit=await commonSource('ordered-common-3',await vectorKitRuntime());
  const vectorRig=await commonSource('ordered-common-13',await read(runtime('party-rig')));
  const partyPresentation=await commonSource('ordered-common-14',
    (await read('shared/assets/rebuild-game-adapter.mjs')).replace(/^export /gm,'')+
    '\nglobalThis.resolveRebuildCharacter=resolveRebuildCharacter;globalThis.HonroArcherVisual=HonroArcherVisual;globalThis.HonroPartyVisual=HonroPartyVisual;');
  const titleMarkup=await group('title-markup',[runtime('title-markup')]);
  const training=await group('training',[runtime('training-field'),runtime('training-meter'),runtime('training')]);
  const optional=await emit('act1-optional',`globalThis.HONRO_OPTIONAL_MODULES={
  training:{url:new URL(${JSON.stringify('./'+path.basename(training))},import.meta.url).href,global:'HonroTraining'}
};
`+(await read(runtime('optional-runtime-loader'))));
  const main=await emit('native-main',await read(runtime('main')));
  const stageRules=await group('stage-rules',[runtime('stage-rules')]);
  const brand=await emit('act1-title-brand','globalThis.HONRO_TITLE_LOGO=globalThis.HONRO_TITLE_ART.logo;globalThis.HONRO_TITLE_HANJA=globalThis.HONRO_TITLE_ART.hanja;');
  const modules=[data,brand,fullscreen,titleMarkup,core,
    vectorKit,model,chapter,vectorRig,original('party-alias'),partyPresentation,view,camp,stageRules,
    story,menu,optional,'topview/src/install.mjs',main];
  const previous=await fs.readFile(path.join(out,'native.json'),'utf8').then(JSON.parse).catch(error=>{
    if(error.code!=='ENOENT')throw error;
    return {};
  });
  const metadata={modules,project,optional:[training],styles:manifest.styles,campaignRests,campaignRevisions,
    ...((previous.files||previous.previousFiles)?{previousFiles:[...new Map([...(previous.files??[]),...(previous.previousFiles??[])].map(file=>[file.path,file])).values()]}:{}),
    ...(previous.publishedGenerations?{publishedGenerations:previous.publishedGenerations}:{}),
    ...(previous.expiredFiles?{expiredFiles:previous.expiredFiles}:{})};
  await writeGenerated(path.join(out,'native.json'),JSON.stringify(metadata,null,2)+'\n');
  const publicHtml = await titleShell(manifest,'./',false,await buildTitleKit());
  await writeGenerated(path.join(root,'index.html'),publicHtml);
  await writeGenerated(path.join(here,'editor/playtest.html'),await titleShell(manifest,'../../',true));
  // Only attested publication dates consume protected release slots. Unpublished
  // outputs from the preceding build can expire without refreshing those dates.
  execFileSync(process.execPath,[path.join(root,'tools/release/retain-published-web.mjs'),'--native','--recorded','--prune'],{cwd:root,stdio:'inherit'});
  if(styles.changed||dataChanged||manifest!==refreshed)execFileSync(process.execPath,[path.join(root,'tools/release/retain-published-web.mjs'),'--recorded','--prune'],{cwd:root,stdio:'inherit'});
  console.log('Topview chapter ready, '+modules.length+' native/adapter modules');
  return publicHtml;
}
if (process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) await buildTopview();
