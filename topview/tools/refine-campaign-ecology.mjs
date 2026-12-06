import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {assessMapDraft,generateMapDraft,mapDraftPacketRevision} from '../editor/map-draft.mjs';
import {distanceToLine,normalizeMapDraftPlan} from '../editor/map-draft-plan.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {serializeCteMap} from '../src/cte/map.mjs';

const read=url=>readFile(url,'utf8').then(JSON.parse);
const catalogFile=new URL('../editable/terrain/doodads.json',import.meta.url);

async function source(stage){
  const dir=new URL(`../editable/cte/act1-${String(stage).padStart(2,'0')}/`,import.meta.url);
  const [base,plan,campaign,receipt]=await Promise.all(
    ['final.hmap.json','plan.mapplan.json','campaign.json','final.receipt.json'].map(name=>read(new URL(name,dir))));
  if(plan.ecology?.playBoundsOnly!==true)throw Error(`CTE ${stage} · 플레이 영역의 자연물 계획이 필요합니다.`);
  // The final grid can be wider than the draft after the authored rest extension.
  // Keep the extended grid and the refined route/anchor inputs from the HMAP.
  return {stage,dir,base,plan:{...plan,grid:base.grid,playBounds:base.playBounds},campaign,receipt};
}

function reserveScatter(campaign){
  function xy(site){
    if(typeof site==='string')return xy(campaign.anchors[site]);
    return Array.isArray(site)?site:site.xy;
  }
  const sites=[...Object.values(campaign.anchors),...[
    ...Object.values(campaign.actorSites),...Object.values(campaign.spawnSites)
  ].map(row=>row.site)].map(xy);
  const convoy=campaign.convoy?.map(xy)??[];
  const sightLines=campaign.stage===2?[
    ['archerPerch','leftBasin'],['overwatchMiddle','rightBasin'],['overwatchFerry','right-cliff']
  ]:campaign.stage===5?[['shoreShot','cleat']]:[];
  const lines=sightLines.map(line=>line.map(xy));
  return (x,y)=>sites.some(([a,b])=>(x-a)**2+(y-b)**2<.85**2)||
    convoy.length>1&&distanceToLine(convoy,x,y)<1.24||
    lines.some(line=>distanceToLine(line,x,y)<1);
}

function checkResult(entry,result){
  if(!result.packet||!result.receipt.ok){
    const errors=result.receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass')
      .map(d=>`${d.id} · ${d.message}`).join('\n');
    throw Error(`CTE ${entry.stage} · ${errors}`);
  }
  const {base,campaign}=entry,{map,packet}=result;
  for(const key of Object.keys(base).filter(key=>!['entities','authoring'].includes(key)))
    if(!isDeepStrictEqual(map[key],base[key]))throw Error(`CTE ${entry.stage} · ${key} 원천 변경`);
  cteCampaignMap(packet,campaign);
  return result;
}

async function save(entry,{map,packet,receipt}){
  const files={'final.hmap.json':map,'final.receipt.json':{...entry.receipt,...receipt,
    packetRevision:await mapDraftPacketRevision(packet)}};
  for(const [name,data] of Object.entries(files))await writeFile(new URL(name,entry.dir),serializeCteMap(data));
  console.log(entry.stage,files['final.receipt.json'].packetRevision,JSON.stringify(receipt.scatter??{}));
}

export async function refineCampaignEcology(stage){
  const catalog=await read(catalogFile);
  const entry=await source(stage===9?10:stage);
  const shared=entry.stage===10?await source(9):null;
  const reservations=[entry,shared].filter(Boolean).map(({campaign})=>reserveScatter(campaign));
  const result=checkResult(entry,generateMapDraft(entry.plan,catalog,{
    base:entry.base,layers:['scatter'],reserveScatter:(x,y)=>reservations.some(reserve=>reserve(x,y))
  }));
  if(shared){
    const doodads=map=>map.entities.filter(row=>row.kind==='doodad');
    if(!isDeepStrictEqual(doodads(shared.base),doodads(entry.base)))
      throw Error('공유 09/10 자연물 원천이 다릅니다.');
    const map={...shared.base,entities:[...shared.base.entities.filter(row=>row.kind!=='doodad'),...doodads(result.map)],
      authoring:{...shared.base.authoring,draft:{...result.map.authoring.draft,plan:normalizeMapDraftPlan(shared.plan)}}};
    const assessed=checkResult(shared,assessMapDraft(map,shared.plan,catalog));
    Object.assign(map.authoring.draft,{planHash:assessed.receipt.planHash});
    await save(shared,assessed);
  }
  await save(entry,result);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const stages=process.argv.slice(2).map(Number);
  if(!stages.length||stages.some(stage=>!Number.isInteger(stage)||stage<1||stage>10))
    throw Error('refine-campaign-ecology.mjs STAGE [STAGE…]');
  for(const stage of new Set(stages.map(stage=>stage===9?10:stage)))await refineCampaignEcology(stage);
}
