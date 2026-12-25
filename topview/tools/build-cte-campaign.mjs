import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {authored,cteCampaignStages} from '../src/cte/campaign-pilot.mjs';
import {cteRevisionPayload,serializeCteMap} from '../src/cte/map.mjs';
import {bindCampaignPacket} from '../src/cte/campaign-packet.mjs';
import {buildQuestPlan} from '../src/cte/campaign-quest.mjs';
import {compileFile} from './cte-map-cli.mjs';
import {bindingRevision,campaignFolder,campaignSource,digest,editorQuestSource} from './cte-campaign-source.mjs';

export async function buildCteCampaign(stage){
  if(!authored.has(stage))throw Error(`CTE 장은 ${authored.stages[0]}~${authored.stages.at(-1)}입니다.`);
  const target=new URL('../'+authored.entry(stage).packet,import.meta.url);
  const packet=await compileFile(new URL('final.hmap.json',campaignFolder(stage)),undefined,{expectedStage:stage});
  await writeGenerated(fileURLToPath(target),gzipSync(JSON.stringify(packet)+'\n',{level:6}));
  return {stage,elevationRevision:packet.elevationRevision,bindingRevision:packet.campaign.bindingRevision,
    goals:packet.campaign.questPlan.flat().map(({id,title,ref,role})=>({id,title,ref,role}))};
}

export async function validatedCteCampaign(stage,editorSources){
  const path=authored.entry(stage).packet,target=new URL('../'+path,import.meta.url);
  const [bytes,{manifest,rules},hmap]=await Promise.all([
    readFile(target),campaignSource(stage),readFile(new URL('final.hmap.json',campaignFolder(stage)),'utf8').then(JSON.parse)
  ]);
  const packet=JSON.parse(gunzipSync(bytes));
  const {campaign,map}=bindCampaignPacket(packet,hmap,manifest,rules,{checkRest:false});
  const stale=()=>{throw Error(`CTE ${stage}장 / ${path} · 캠페인 결합 또는 목표 패킷을 다시 빌드하세요.`);};
  if(packet.campaign.stage!==stage||packet.campaign.mapSourceHash!==digest(hmap)||
    serializeCteMap(packet.campaign.manifest)!==serializeCteMap(campaign.manifest)||
    packet.elevationRevision!=='cte1-'+digest(cteRevisionPayload(packet)).slice(0,16)||
    packet.campaign.bindingRevision!==bindingRevision(packet.elevationRevision,campaign.manifest)||
    JSON.stringify(campaign.questPlan)!==JSON.stringify(packet.campaign.questPlan))stale();
  if(editorSources){
    const compact=editorQuestSource(rules);
    const compactPlan=buildQuestPlan(stage,map,compact);
    if(JSON.stringify(compactPlan)!==JSON.stringify(campaign.questPlan))throw Error('CTE '+stage+'장 · 에디터 퀘스트 원천이 정식 계획과 다릅니다.');
    editorSources[stage]=compact;
  }
  return packet;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  for(const stage of args.length?args.map(Number):cteCampaignStages)
    console.log(await buildCteCampaign(stage));
}
