import {readFile,writeFile} from 'node:fs/promises';
import {translateItem} from '../../../editor/document.mjs';
import {applyMapDraftEdit} from '../../../editor/map-draft-edit.mjs';
import {mapDraftPacketRevision} from '../../../editor/map-draft.mjs';
import {serializeCteMap} from '../../../src/cte/map.mjs';

const readJson=url=>readFile(url,'utf8').then(JSON.parse);
const file=name=>new URL(name,import.meta.url);
const source=await readJson(file('draft.hmap.json'));
const catalog=await readJson(file('../../terrain/doodads.json'));
const rockId='draft-veg-43-42';
const rockIndex=source.entities.findIndex(row=>row.id===rockId);
if(rockIndex<0)throw Error('암턱 아래 판석의 원본 ID를 찾을 수 없습니다.');
const rock=source.entities[rockIndex];
// Keep the gnarled pine and move the loose schist out of its root footprint.
const position=translateItem(rock,-.60,1.20);
delete position.generatedBy;
const working={...source,entities:source.entities.with(rockIndex,position)};
const operation={operation:'structure',structure:{id:'east-stone-steps',kind:'stairs',
  start:[47,46.6],end:[43.5,45.3],width:2.3,drop:.72}};
const {map,packet,receipt}=applyMapDraftEdit(working,operation,catalog);
if(!receipt.ok||!packet)throw Error(receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass')
  .map(d=>d.id+' · '+d.message).join('\n'));
const link=packet.cte.links.find(row=>row.id===operation.structure.id);
const heights=map.terrain.heights.map((z,i)=>Math.abs(z-source.terrain.heights[i])).filter(z=>z>1e-7);
receipt.packetRevision=await mapDraftPacketRevision(packet);
receipt.refinement={
  structure:{...operation.structure,actualZ:link.endZ},
  movedDoodad:{id:rockId,from:[rock.x,rock.y],to:[position.x,position.y]},
  changedVertices:heights.length,maximumHeightChange:Math.max(0,...heights),
};
await writeFile(file('final.hmap.json'),serializeCteMap(map));
await writeFile(file('final.receipt.json'),serializeCteMap(receipt));
console.log(map.mapId,receipt.packetRevision,receipt.refinement);
