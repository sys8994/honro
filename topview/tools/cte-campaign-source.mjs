import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {authored} from '../src/cte/campaign-pilot.mjs';
import {questSource} from './cte-quest-plan.mjs';
import {serializeCteMap} from '../src/cte/map.mjs';

export const campaignFolder=stage=>new URL(`../editable/cte/${authored.entry(stage).folder}/`,import.meta.url);
export const digest=value=>createHash('sha256').update(serializeCteMap(value)).digest('hex');
export function bindingRevision(elevationRevision,manifest){
  const goal=manifest.questDestination;
  const placement=goal?{...manifest,questDestination:{id:goal.id,stepId:goal.stepId}}:manifest;
  return authored.entry(manifest.stage).campaign+'-'+digest({elevationRevision,manifest:placement}).slice(0,16);
}

export async function campaignSource(stage){
  const [manifest,rules]=await Promise.all([
    readFile(new URL('campaign.json',campaignFolder(stage)),'utf8').then(JSON.parse),questSource(stage)
  ]);
  return {manifest,rules};
}

export function editorQuestSource(rules){
  const {units,markers,events,terrains}=rules.chapter;
  const pick=(row,keys)=>Object.fromEntries(keys.filter(key=>Object.hasOwn(row,key)).map(key=>[key,row[key]]));
  return {...rules,chapter:{
    ...(rules.contract.objective==='act2'?{initialState:pick(rules.chapter.initialState,['honroAct2Steps'])}:null),
    units:units.map(row=>pick(row,['id','name','side','hp','cls','honroCivilian'])),
    markers:markers.map(row=>pick(row,['id','type','label','action','target','requiredClass'])),
    events:events.filter(row=>row.id==='witness').map(row=>({id:row.id})),
    terrains:terrains.filter(row=>row.properties?.honroSeal||row.properties?.honroBinding)
      .map(row=>({...pick(row,['id','name','breakable']),properties:pick(row.properties,['honroSeal','honroBinding','hp','maxHp'])}))
  }};
}
