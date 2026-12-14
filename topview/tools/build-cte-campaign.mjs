import {createHash} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {cteCampaignPacketPath,cteCampaignStages} from '../src/cte/campaign-pilot.mjs';
import {serializeCteMap} from '../src/cte/map.mjs';
import {compileFile} from './cte-map-cli.mjs';
import {compileRestMetadata,placeMapRest} from '../src/rest-layout.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';

export async function buildCteCampaign(stage,{adaptive=false}={}){
  if(!cteCampaignStages.includes(stage))throw Error('CTE 1막 장은 1~10입니다.');
  const folder=new URL(`../editable/cte/act1-${String(stage).padStart(2,'0')}/`,import.meta.url);
  const [packet,manifest,source,{cteCampaignMap}]=await Promise.all([
    compileFile(new URL('final.hmap.json',folder),undefined,{adaptive}),
    readFile(new URL('campaign.json',folder),'utf8').then(JSON.parse),
    readFile(new URL('final.hmap.json',folder),'utf8').then(JSON.parse),
    import('../src/cte/campaign-placement.mjs')
  ]);
  const {rest,battleSaveCompatibility,...battleManifest}=manifest;
  const restMetadata=compileRestMetadata(stage,source.locations,manifest,packet.placements);
  const bindingRevision='cte-act1-'+createHash('sha256').update(serializeCteMap({
    elevationRevision:packet.elevationRevision,manifest:battleManifest
  })).digest('hex').slice(0,16);
  // An exterior-only edit may keep one previous battle revision. Bind that
  // exception to the exact reviewed destination so later edits cannot reuse it.
  const compatibleBattle=battleSaveCompatibility?.to?.elevationRevision===packet.elevationRevision&&
    battleSaveCompatibility.to.bindingRevision===bindingRevision?battleSaveCompatibility.from:null;
  packet.campaign={...packet.campaign,stage,manifest:battleManifest,bindingRevision,
    ...(compatibleBattle&&{compatibleBattle}),...(restMetadata&&{rest:restMetadata})};
  const map=cteCampaignMap(packet,battleManifest);
  if(restMetadata.route){
    const classes=Object.keys(manifest.placements).filter(id=>id.startsWith('p-')).map(id=>id.slice(2));
    placeMapRest(packet,createWorldCombat(map,packet),classes);
  }
  const target=new URL((adaptive?'../../_local/cte-a2/':'../')+cteCampaignPacketPath(stage),import.meta.url);
  if(adaptive)await mkdir(new URL('.',target),{recursive:true});
  await writeGenerated(fileURLToPath(target),gzipSync(JSON.stringify(packet)+'\n',{level:6}));
  return {stage,elevationRevision:packet.elevationRevision,bindingRevision};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const adaptive=process.argv.includes('--cte-adaptive');
  const args=process.argv.slice(2).filter(x=>x!=='--cte-adaptive');
  if(adaptive&&!args.length)throw Error('Specify the pilot stages for _local/cte-a2');
  for(const stage of args.length?args.map(Number):cteCampaignStages)
    console.log(await buildCteCampaign(stage,{adaptive}));
}
