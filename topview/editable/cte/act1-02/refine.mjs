import {readFile,writeFile} from 'node:fs/promises';
import {applyMapDraftEdit} from '../../../editor/map-draft-edit.mjs';
import {mapDraftPacketRevision} from '../../../editor/map-draft.mjs';
import {serializeCteMap} from '../../../src/cte/map.mjs';

const readJson=url=>readFile(url,'utf8').then(JSON.parse);
const file=name=>new URL(name,import.meta.url);
const source=await readJson(file('draft.hmap.json'));
const draft=await readJson(file('draft.receipt.json'));
const catalog=await readJson(file('../../terrain/doodads.json'));
const conflictId='draft-veg-16-20';
const conflict=source.entities.find(row=>row.id===conflictId&&row.generatedBy);
if(!draft.ok||!conflict)throw Error('확인한 02 초안과 경사 조정에 닿는 자동 자연물이 필요합니다.');

const anchor=id=>{
  const {x,y,z}=draft.anchors.find(row=>row.id===id&&row.ok);
  return [x,y,z];
};
const operation={operation:'grade',
  points:[anchor('overwatch-ferry'),[19.7,32],[20.3,28],[19.9,24],[19.1,20],anchor('north-foothill')],
  options:{width:1.8,maxSlope:34.8,actorRadius:.38,paint:true}};
const working={...source,campaign:{...source.campaign,stage:2},
  entities:source.entities.filter(row=>row!==conflict)};
const {map,packet,receipt}=applyMapDraftEdit(working,operation,catalog);
if(!receipt.ok||!packet)throw Error(receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass')
  .map(d=>d.id+' · '+d.message).join('\n'));

const heights=map.terrain.heights.map((z,i)=>Math.abs(z-source.terrain.heights[i])).filter(z=>z>1e-7);
receipt.packetRevision=await mapDraftPacketRevision(packet);
receipt.refinement={
  grade:operation,
  clearedGeneratedDoodad:{id:conflict.id,asset:conflict.asset,xy:[conflict.x,conflict.y]},
  changedVertices:heights.length,
  changedMaterialCells:map.terrain.materials.filter((s,i)=>s!==source.terrain.materials[i]).length,
  maximumHeightChange:Math.max(0,...heights)
};
map.authoring.refinement=receipt.refinement;
await writeFile(file('final.hmap.json'),serializeCteMap(map));
await writeFile(file('final.receipt.json'),serializeCteMap(receipt));
console.log(map.mapId,receipt.packetRevision,receipt.refinement,
  receipt.routes.filter(r=>r.id.startsWith('north')).map(r=>({id:r.id,connected:r.connected,length:r.length,reason:r.reason})));
