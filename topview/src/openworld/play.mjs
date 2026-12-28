// The open world of act 1, played in real time (openworld.html). Everything the
// player fights with belongs to the campaign; this file says when and where.
import {Realtime} from '../realtime.mjs';
import {applyRows} from './words.mjs';
import {WORLD_STAGE,openWorld} from './world.mjs';
import {anchors,narrative,plan} from './story.mjs';

const G=globalThis;
G.HONRO_ACT2_JOURNEY[WORLD_STAGE]=plan;
applyRows(G,WORLD_STAGE,plan,narrative);

/** The map as the campaign asks for a chapter of its own. */
export async function worldPacket(product){
  const progress=(done,total)=>G.HonroApp?.sceneEntry?.progress?.('source',done/total);
  const [packet,{journeyQuestPlan}]=await Promise.all([openWorld(progress),import('../cte/quest-progress.mjs')]);
  const manifest={schemaVersion:1,stage:WORLD_STAGE,mapId:packet.cte.mapId,anchors,placements:{'p-archer':'start'},actorSites:{},spawnSites:{}};
  packet.campaign={...packet.campaign,stage:WORLD_STAGE,manifest,bindingRevision:'openworld-1',questPlan:journeyQuestPlan(plan.steps,id=>!!anchors[id],'openworld')};
  product.campaignRevisions[WORLD_STAGE]={mapId:packet.cte.mapId,elevationRevision:packet.elevationRevision,bindingRevision:'openworld-1'};
  return packet;
}
export {configureRealtime,bindRealtime} from '../realtime-play.mjs';
