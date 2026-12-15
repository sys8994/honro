import {fitStructure} from './structure-fit.mjs';
import {fencePath} from '../src/cte/boundaries.mjs';

// Shared transaction for MapPlan edits and pointer guides. Never mutate the live map.
export function editBoundary(source,{operation,row,remove=false},catalog){
  if(!row?.id)throw Error('구조물 ID가 필요합니다.');
  const map=structuredClone(source);
  if(operation==='fence'){
    const rows=map.fences??=[],i=rows.findIndex(r=>r.id===row.id);
    if(remove){
      if(i<0)throw Error('울타리를 찾지 못했습니다.');
      rows.splice(i,1);return {map};
    }
    const {length}=fencePath(row);
    rows[i<0?rows.length:i]=structuredClone(row);
    map.fences=rows;
    return {map,length};
  }
  if(operation!=='bridge')throw Error('울타리 또는 교량을 선택하세요.');
  const i=map.structures.findIndex(r=>r.id===row.id);
  if(i>=0){
    if(map.structures[i].kind!=='bridge')throw Error('다른 구조물의 ID입니다.');
    map.structures.splice(i,1);
  }
  if(remove){
    if(i<0)throw Error('교량을 찾지 못했습니다.');
    return {map};
  }
  const next=fitStructure(map,{...row,kind:'bridge'},catalog);
  if(i>=0)next.structures.splice(i,0,next.structures.pop());
  return {map:next,length:Math.hypot(row.start[0]-row.end[0],row.start[1]-row.end[1])};
}
