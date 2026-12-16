import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {questSource} from './cte-quest-plan.mjs';
import {serializeCteMap} from '../src/cte/map.mjs';

export const campaignFolder=stage=>new URL(`../editable/cte/act1-${String(stage).padStart(2,'0')}/`,import.meta.url);
export const digest=value=>createHash('sha256').update(serializeCteMap(value)).digest('hex');
export function bindingRevision(elevationRevision,manifest){
  const goal=manifest.questDestination;
  const placement=goal?{...manifest,questDestination:{id:goal.id,stepId:goal.stepId}}:manifest;
  return 'cte-act1-'+digest({elevationRevision,manifest:placement}).slice(0,16);
}

export async function campaignSource(stage){
  if(!Number.isInteger(stage)||stage<1||stage>10)throw Error('1막 캠페인 장 참조는 1~10이어야 합니다: '+stage);
  const [manifest,rules]=await Promise.all([
    readFile(new URL('campaign.json',campaignFolder(stage)),'utf8').then(JSON.parse),questSource(stage)
  ]);
  return {manifest,rules};
}

export function editorQuestSource(rules){
  const {units,markers,events,terrains}=rules.chapter;
  const pick=(row,keys)=>Object.fromEntries(keys.filter(key=>Object.hasOwn(row,key)).map(key=>[key,row[key]]));
  return {...rules,chapter:{
    units:units.map(row=>pick(row,['id','name','side','hp','cls','honroCivilian'])),
    markers:markers.map(row=>pick(row,['id','type','label','action','target','requiredClass'])),
    events:events.filter(row=>row.id==='witness').map(row=>({id:row.id})),
    terrains:terrains.filter(row=>row.properties?.honroSeal||row.properties?.honroBinding)
      .map(row=>({...pick(row,['id','name','breakable']),properties:pick(row.properties,['honroSeal','honroBinding','hp','maxHp'])}))
  }};
}
