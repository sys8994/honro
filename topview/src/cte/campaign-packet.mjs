import {bindQuestLocations,buildQuestPlan} from './campaign-quest.mjs';
import {cteCampaignMap} from './campaign-placement.mjs';
import {compileRestMetadata,placeMapRest} from '../rest-layout.mjs';
import {createWorldCombat} from '../world3d-combat.mjs';
import {createCteMovement} from './movement.mjs';
import {buildWorldCollision} from '../world3d-collision.mjs';

export function bindCampaignPacket(packet,hmap,manifest,rules,{checkRest=true,prepareSweeps=false,collision:existingCollision}={}){
  const {rest,...nativeManifest}=manifest;
  const stage=hmap.campaign?.stage;
  if(nativeManifest.questDestination!==undefined)throw Error('도착 목표는 HMAP의 캠페인 목표와 위치에 연결하세요.');
  if(stage!==manifest.stage||rules.contract.id!==stage)throw Error('HMAP과 캠페인 장 참조가 다릅니다: '+stage);
  if(hmap.campaign.behaviors!==undefined)nativeManifest.behaviors=hmap.campaign.behaviors;
  const effective=bindQuestLocations(hmap,nativeManifest,rules);
  const collision=existingCollision??buildWorldCollision(packet,0,{prepareSweeps});
  const map=cteCampaignMap(packet,effective,collision);
  if(hmap.campaign.goal!==undefined||hmap.campaign.questSites!==undefined){
    const movement=createCteMovement(packet,collision);
    const boundSiteIds=[effective.questDestination?.id,...Object.keys(hmap.campaign.questSites??{}).map(id=>effective.placements[id])];
    for(const id of new Set(boundSiteIds.filter(Boolean))){
      const {xy:[x,y]}=effective.anchors[id],site=map.anchors[id];
      if(!movement.canStand(movement.surfaceAt(x,y,site.z+.03,site.surfaceId)))
        throw Error(`CTE ${stage}장 / ${id} · 판정 위치에 설 수 있는 지형이 필요합니다.`);
    }
  }
  const questPlan=buildQuestPlan(stage,map,rules);
  const restMetadata=compileRestMetadata(stage,hmap.locations,manifest,packet.placements);
  const campaign={...packet.campaign,stage,manifest:effective,questPlan,...(restMetadata&&{rest:restMetadata})};
  if(checkRest&&restMetadata?.route){
    const cast=Object.keys(effective.placements).filter(id=>id.startsWith('p-')).map(id=>id.slice(2));
    placeMapRest(packet,createWorldCombat(map,packet,collision),cast);
  }
  return {campaign,map,collision};
}
