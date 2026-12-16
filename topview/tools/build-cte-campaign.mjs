import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {cteCampaignPacketPath,cteCampaignStages} from '../src/cte/campaign-pilot.mjs';
import {cteRevisionPayload,serializeCteMap} from '../src/cte/map.mjs';
import {compileFile} from './cte-map-cli.mjs';
import {compileRestMetadata,placeMapRest} from '../src/rest-layout.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {buildQuestPlan,questSource} from './cte-quest-plan.mjs';

const digest=value=>createHash('sha256').update(serializeCteMap(value)).digest('hex');

export async function buildCteCampaign(stage){
  if(!cteCampaignStages.includes(stage))throw Error('CTE 1막 장은 1~10입니다.');
  const folder=new URL(`../editable/cte/act1-${String(stage).padStart(2,'0')}/`,import.meta.url);
  const [packet,manifest,source,{cteCampaignMap},goals]=await Promise.all([
    compileFile(new URL('final.hmap.json',folder)),
    readFile(new URL('campaign.json',folder),'utf8').then(JSON.parse),
    readFile(new URL('final.hmap.json',folder),'utf8').then(JSON.parse),
    import('../src/cte/campaign-placement.mjs'),questSource(stage)
  ]);
  const {rest,...battleManifest}=manifest;
  const restMetadata=compileRestMetadata(stage,source.locations,manifest,packet.placements);
  const bindingRevision='cte-act1-'+digest({elevationRevision:packet.elevationRevision,manifest:battleManifest}).slice(0,16);
  packet.campaign={...packet.campaign,stage,manifest:battleManifest,bindingRevision,
    ...(restMetadata&&{rest:restMetadata})};
  const map=cteCampaignMap(packet,battleManifest);
  packet.campaign.questPlan=buildQuestPlan(stage,map,goals);
  packet.campaign.mapSourceHash=digest(source);
  if(restMetadata.route){
    const classes=Object.keys(manifest.placements).filter(id=>id.startsWith('p-')).map(id=>id.slice(2));
    placeMapRest(packet,createWorldCombat(map,packet),classes);
  }
  const target=new URL('../'+cteCampaignPacketPath(stage),import.meta.url);
  await writeGenerated(fileURLToPath(target),gzipSync(JSON.stringify(packet)+'\n',{level:6}));
  return {stage,elevationRevision:packet.elevationRevision,bindingRevision,
    goals:packet.campaign.questPlan.flat().map(({id,title,ref,role})=>({id,title,ref,role}))};
}

export async function validatedCteCampaign(stage){
  const target=new URL('../'+cteCampaignPacketPath(stage),import.meta.url);
  const folder=new URL(`../editable/cte/act1-${String(stage).padStart(2,'0')}/`,import.meta.url);
  const [bytes,current,source,hmap,{cteCampaignMap}]=await Promise.all([
    readFile(target),readFile(new URL('campaign.json',folder),'utf8').then(JSON.parse),
    questSource(stage),readFile(new URL('final.hmap.json',folder),'utf8').then(JSON.parse),import('../src/cte/campaign-placement.mjs')
  ]);
  const packet=JSON.parse(gunzipSync(bytes)),{rest,...manifest}=current;
  const stale=()=>{throw Error(`CTE ${stage}장 / ${cteCampaignPacketPath(stage)} · 캠페인 결합 또는 목표 패킷을 다시 빌드하세요.`);};
  if(packet.campaign.stage!==stage||packet.campaign.mapSourceHash!==digest(hmap)||
    serializeCteMap(packet.campaign.manifest)!==serializeCteMap(manifest)||
    packet.elevationRevision!=='cte1-'+digest(cteRevisionPayload(packet)).slice(0,16)||
    packet.campaign.bindingRevision!=='cte-act1-'+digest({elevationRevision:packet.elevationRevision,manifest}).slice(0,16))stale();
  const plan=buildQuestPlan(stage,cteCampaignMap(packet,manifest),source);
  if(JSON.stringify(plan)!==JSON.stringify(packet.campaign.questPlan))stale();
  return packet;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  for(const stage of args.length?args.map(Number):cteCampaignStages)
    console.log(await buildCteCampaign(stage));
}
