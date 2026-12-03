import fs from 'node:fs/promises';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {createGzip} from 'node:zlib';
import path from 'node:path';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {buildCore} from '../game/engine/build.mjs';
import {modelFiles,projectAuthors} from '../shared/build.mjs';
import {unpackJson} from '../shared/json-pool.mjs';
import {writeGenerated} from '../shared/write-generated.mjs';
import {minify} from 'terser';
import {writePacket,labSource,labPacket} from './tools/cte-map-cli.mjs';
import {buildCteCampaign} from './tools/build-cte-campaign.mjs';
import {CTE_PILOT,cteCampaignStages} from './src/cte/campaign-pilot.mjs';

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
// Use the original first-paint markup, responsive paintings, ink logo and startup controller.
async function titleShell(manifest, base) {
  const packet = manifest.files.find(f => /^web\/data\/HONRO_TITLE_ART\.[a-f0-9]+\.json$/.test(f.path));
  const assets = JSON.parse(await read(packet.path));
  const art = Object.fromEntries(Object.entries(assets).map(([key,value]) => [key,value.$honroAsset]));
  const context = vm.createContext({});
  vm.runInContext(await read('game/vendor/ui/fa.js'),context);
  vm.runInContext(await read('shared/runtime/title-markup.js'),context);
  const markup = context.HonroTitleMarkup.render({scene:context.HonroTitleMarkup.scene(art),logo:art.logo,hanja:art.hanja,loading:true,settingsIcon:context.HonroFA.icon('gear','',19)});
  const body = (await read('game/templates/body.html')).replace('<!--HONRO_STARTUP_TITLE-->',markup);
  const preloads = [['landscape','(orientation: landscape)'],['portrait','(orientation: portrait)'],['logo',''],['hanja','']].map(([key,media]) => `<link rel="preload" as="image" href="${art[key]}"${media?' media="'+media+'"':''} fetchpriority="high">`).join('');
  const uiPaint = `<script>(()=>{const q=new URLSearchParams(location.search),f=q.get('field');if(!document.documentElement.hasAttribute('data-honro-world3d')&&!document.querySelector('meta[name="honro-aim3d-revision"]')&&!['terrain-lab','cte-lab','cte-editor-test'].includes(f)&&(f===${JSON.stringify(CTE_PILOT)}||q.get('view')!=='xy')){document.documentElement.dataset.ui3b='';document.querySelector('meta[name=viewport]').content='width=device-width,initial-scale=1,viewport-fit=cover';}})()</script>`;
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><base href="${base}"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">${uiPaint}<meta name="theme-color" content="#101b20"><title>혼로 · HONRO</title><link rel="icon" href="data:,"><style>${await read('game/src/title.css')}</style>${preloads}<link rel="stylesheet" href="topview/style.css"></head>${body}<script>${await read('shared/runtime/startup-shell.js')}</script><script type="module" src="topview/src/boot.mjs"></script></body></html>
`;
}
export async function buildTopview() {
  execFileSync(process.env.PYTHON || 'python3',[path.join(here,'authoring/bake_contract.py')],{stdio:'inherit'});
  await fs.mkdir(out, {recursive:true});
  // Keep the compiler's canonical JSON in Git. Pages downloads the same
  // data compressed, without placing two copies of the maps in the site.
  const dataDir=path.join(here,'data');
  await writePacket(labSource,labPacket);
  for(const stage of cteCampaignStages)await buildCteCampaign(stage);
  for(const name of await fs.readdir(dataDir)){
    if(!name.endsWith('-world3d-map3.json'))continue;
    const source=path.join(dataDir,name), target=source+'.gz';
    const temporary=target+'.tmp';
    try{
      await pipeline(createReadStream(source),createGzip({level:6}),createWriteStream(temporary));
      await fs.rename(temporary,target);
    } finally {
      await fs.rm(temporary,{force:true});
    }
  }
  // Pages serves the terrain library; the editable plates are excluded from deployment.
  await fs.copyFile(path.join(here,'assets/source/act1/valley-depth.webp'),path.join(here,'assets/terrain/valley-depth.webp'));
  return buildTopviewRuntime({prune: true});
}

// UI and runtime packages consume the already built terrain and web manifest.
export async function buildTopviewRuntime({prune = false} = {}) {
  await fs.mkdir(out, {recursive:true});
  const manifest = JSON.parse(await read('web/manifest.json'));
  const core = await emit('core', (await minify(await buildCore({topview:true}), {compress:false,mangle:false})).code);
  const loader = await emit('campaign-loader', (await read('shared/web-loader.js')).replace('/* JSON_POOL_DECODER */',unpackJson.toString()));
  const actOneAuthors=projectAuthors.filter(name=>!/^Honro(?:Act2|Stage1[1-9])/.test(name));
  const nativeProject=JSON.parse(await read(manifest.project));
  const indices=nativeProject.catalog.flatMap((s,i)=>s.metadata.stageId<=10?[i]:[]);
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
globalThis.HONRO_PROJECT=await loadCampaign(${JSON.stringify(project)},[${actOneAuthors.join(',')}],{deferFirstStage:true});`);
  const files = manifest.files.map(entry => entry.path);
  const gameArt = files.find(f => /^web\/runtime\/game-art\.[a-f0-9]+\.js$/.test(f));
  const title = files.find(f => /^web\/runtime\/title-scene\.[a-f0-9]+\.js$/.test(f));
  if (!gameArt || !title) throw Error('Missing native title and character presentation');
  // Data registrations and ordered code have different dependency boundaries.
  // The original packet loaders hydrate asset URLs. Run independent packets together.
  const originals=[...manifest.common,...manifest.gameOnly];
  const original=name=>{
    const file=originals.find(f=>path.basename(f).split('.')[0]===name);
    if(!file)throw Error('Missing original module '+name);
    return file;
  };
  const packets=['HONRO_BGM_TRACKS','HONRO_BGM_METADATA','HONRO_BGM_STAGES','HONRO_SKILL_ICON_MANIFEST',
    'HONRO_EQUIPMENT_ICONS','HONRO_BALANCE','HONRO_NARRATIVE_V0','HONRO_OPEN_STRUCTURES','narrative-data',
    'HONRO_PORTRAIT_VARIANTS','HONRO_REST_BACKDROPS','HONRO_TIMELINE','HONRO_SKILL_AUDIO','HONRO_JOURNEY_MAPS'];
  const packetBodies=await Promise.all([gameArt,...packets.map(original)].map(read));
  // Inline the tiny native registration wrappers. Data URLs, asset hydration,
  // checksums and decoding still belong to the exact published native loader.
  const header=packetBodies[0].match(/^import\{loadData,loadProject\}from"\.\/(load-data\.[a-f0-9]+\.js)";/);
  if(!header||!packetBodies.every(body=>body.startsWith(header[0])))throw Error('Unexpected campaign packet loader');
  const registrations=packetBodies.map(body=>'(async()=>{'+body.slice(header[0].length)+'})()');
  const data=await emit('act1-data',`import{loadData,loadProject}from"../../web/runtime/${header[1]}";\nawait Promise.all([\n${registrations.join(',\n')}\n]);`);
  async function group(name,scripts){
    const parts=await Promise.all(scripts.map(read));
    const source=parts.map(part=>'(()=>{\n'+part+'\n})();').join('\n');
    return emit('act1-'+name,(await minify(source,{compress:false,mangle:false})).code);
  }
  const runtime=name=>'shared/runtime/'+name+'.js';
  // Keep the original decorators and their registration order for the playable act.
  const omittedModel=/^(?:stage(?:1[1-9]|[23][0-9])|act23-|act3-v4-|act2-compact|act2-pacing|act3-void|stage14-vertical|keeper-ritual|act3-journey$)/;
  const models=modelFiles.filter(name=>!omittedModel.test(name)).map(runtime);
  const maps=['bounds','environment','geometry','terrain-domain','stage7-reentry','platform-passages','open-structures','projectile-targets','visual-style','vector-art','space-layout','schema','units','compiler'].map(n=>'shared/map/'+n+'.js');
  const model=await group('campaign-rules',[...models,...['camera','attack-camera','reinforcement-camera'].map(runtime),...maps]);
  const view=await group('presentation',['renderer','art-dark','terrain-skirt','time-of-day','combat-feedback','tooltips'].map(runtime));
  // Retain the published registration order and asset manifests when replacing
  // components that the current topview build uses directly from shared source.
  async function adaptPublished(name,groupName,components){
    const body=await read(original(groupName));
    const loader=body.match(/from"\.\/(load-data\.[a-f0-9]+\.js)"/)?.[1];
    const parts=body.split('await yieldIfNeeded();');
    if(!loader)throw Error('Missing published loader in '+groupName);
    for(const [owner, source] of Object.entries(components)){
      const index=parts.findIndex(part=>part.includes('G.'+owner+'={'));
      if(index<1)throw Error('Missing published component '+owner);
      parts[index]=(await read(runtime(source)))+';';
    }
    return emit(name,parts.join('await yieldIfNeeded();').replace('./'+loader,'../../web/runtime/'+loader));
  }
  const camp=await adaptPublished('act1-camp','ordered-game-22',{
    HonroUI:'ui-bridge',HonroCampRenderer:'camp-renderer'
  });
  const story=await adaptPublished('act1-story','ordered-game-23',{HonroStory:'story',HonroInteractions:'interactions'});
  const menu=await adaptPublished('act1-menu','ordered-game-24',{
    HonroMenuUI:'menu-ui',
    HonroEquipmentUI:'equipment-ui',
    HonroRestJourney:'rest-journey',
  });
  const titleMarkup=await group('title-markup',[runtime('title-markup')]);
  const training=await group('training',[runtime('training')]);
  const skillPreview=await group('skill-preview',[runtime('skill-preview')]);
  const optional=await emit('act1-optional',`globalThis.HONRO_OPTIONAL_MODULES={
  training:{url:new URL(${JSON.stringify('./'+path.basename(training))},import.meta.url).href,global:'HonroTraining'}
};
`+(await read(runtime('optional-runtime-loader'))));
  const main=await emit('native-main',await read(runtime('main')));
  const modules=[data,title,original('ordered-common-1'),titleMarkup,core,
    original('ordered-common-3'),model,chapter,original('ordered-common-13'),original('party-alias'),original('ordered-common-14'),view,camp,original('shared-runtime-stage-rules'),
    story,skillPreview,menu,optional,'topview/src/install.mjs',main];
  const metadata={modules,project,optional:[training],styles:manifest.styles,nativeEntry:manifest.gameEntry};
  await writeGenerated(path.join(out,'native.json'),JSON.stringify(metadata,null,2)+'\n');
  const publicHtml = await titleShell(manifest,'./');
  await writeGenerated(path.join(here,'index.html'),publicHtml.replace('<base href="./">','<base href="../">'));
  await writeGenerated(path.join(here,'world3d.html'),publicHtml
    .replace('<base href="./">','<base href="../">')
    .replace('<html lang="ko">','<html lang="ko" data-honro-world3d>')
    .replace('<title>혼로 · HONRO</title>','<title>혼로 · 연목 3D 검토판</title>'));
  for (const entry of ['index.html','HONRO.html']) await writeGenerated(path.join(root,entry),publicHtml);
  const live = new Set([...modules,loader,project,training].map(file => path.basename(file)));
  for (const file of prune ? await fs.readdir(out) : []) {
    if (/^(core|chapter|campaign-loader|act1-[a-z-]+|native-combat-feedback|native-profile-store|native-objectives|native-mission|native-main|native-field-ordered-(?:common|game)-\d+)\.[a-f0-9]{16}\.(?:mjs|json)$/.test(file) && !live.has(file)) await fs.unlink(path.join(out,file));
  }
  console.log('Topview chapter ready, '+modules.length+' native/adapter modules');
  return publicHtml;
}
if (process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) await buildTopview();
