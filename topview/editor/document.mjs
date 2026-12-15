const gridArrays=new Set(['heights','materials','voidMask']);
const own=(object,key)=>Object.hasOwn(object,key);

function diff(before,after,path=[],changes=[]) {
  if(path.length===2&&path[0]==='terrain'&&gridArrays.has(path[1])&&Array.isArray(before)&&Array.isArray(after)&&before.length===after.length){
    for(let i=0;i<before.length;i++)if(before[i]!==after[i])changes.push([[...path,i],before[i],after[i]]);
    return changes;
  }
  if(path.length===0||(path.length===1&&path[0]==='terrain')){
    for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
      const was=own(before,key)?before[key]:undefined,is=own(after,key)?after[key]:undefined;
      diff(was,is,[...path,key],changes);
    }
  }else if(JSON.stringify(before)!==JSON.stringify(after)){
    changes.push([path,structuredClone(before),structuredClone(after)]);
  }
  return changes;
}
function apply(source,changes,index) {
  for(const [path,...values] of changes){
    const parent=path.slice(0,-1).reduce((object,key)=>object[key],source);
    const key=path.at(-1),value=values[index];
    if(value===undefined)delete parent[key];else parent[key]=structuredClone(value);
  }
}

export function indexMapRows(source) {
  const indexed=new Map();
  for(const collection of ['entities','structures','locations','water'])for(const [index,row] of source[collection].entries()){
    if(row?.id&&!indexed.has(row.id))indexed.set(row.id,{row,index,collection});
  }
  return indexed;
}

export function writeMapRow(source,indexed,collection,id,row,index=source[collection].length) {
  const rows=source[collection],old=indexed.get(id);
  if(row&&old){
    rows[old.index]=row;
    indexed.set(id,{...old,row});
    return;
  }
  if(!row&&!old)return;
  const start=old?.index??index;
  if(row&&start===rows.length){
    rows.push(row);
    indexed.set(id,{row,index:start,collection});
    return;
  }
  if(row)rows.splice(start,0,row);
  else {rows.splice(start,1);indexed.delete(id);}
  for(let i=start;i<rows.length;i++)if(rows[i]?.id)indexed.set(rows[i].id,{row:rows[i],index:i,collection});
}

export function applyMapRowChanges(source,indexed,changes,key) {
  // Delete from the end and insert from the start to restore authoring order.
  const other=key==='before'?'after':'before';
  for(const {id,collection} of changes.filter(change=>!change[key]).sort((a,b)=>b[other].index-a[other].index))
    writeMapRow(source,indexed,collection,id,null);
  for(const change of changes.filter(change=>change[key]).sort((a,b)=>a[key].index-b[key].index)){
    const {id,collection}=change,{row,index}=change[key];
    writeMapRow(source,indexed,collection,id,structuredClone(row),index);
  }
}

export function mapHistory(limit=40) {
  let past=[],future=[],serial=0,revision=0,lastRows;
  function record(edit,label) {
    past.push({...edit,label,from:revision,to:++serial});
    if(past.length>limit)past.shift();
    revision=serial;
    future=[];
    return true;
  }
  function restore(source,index,edit,key) {
    lastRows=edit.rows;
    if(lastRows)applyMapRowChanges(source,index??indexMapRows(source),lastRows,key);
    else apply(source,edit.changes,key==='before'?0:1);
  }
  return {
    get revision(){return revision;},
    get canUndo(){return past.length>0;},
    get canRedo(){return future.length>0;},
    get lastRows(){return lastRows;},
    reset(){past=[];future=[];revision=++serial;lastRows=undefined;},
    commit(before,after,label){
      const changes=diff(before,after);
      return changes.length>0&&record({changes},label);
    },
    commitRows(changes,label){
      const rows=Array.from(changes).filter(({before,after})=>JSON.stringify(before?.row)!==JSON.stringify(after?.row));
      return rows.length>0&&record({rows:structuredClone(rows)},label);
    },
    undo(source,indexed){
      const edit=past.pop();
      if(!edit)return;
      restore(source,indexed,edit,'before');
      future.push(edit);
      revision=edit.from;
      return edit.label;
    },
    redo(source,indexed){
      const edit=future.pop();
      if(!edit)return;
      restore(source,indexed,edit,'after');
      past.push(edit);
      revision=edit.to;
      return edit.label;
    }
  };
}

export function uniqueId(map,prefix) {
  const ids=new Set([map.terrain.surfaceId,...[map.entities,map.water,map.structures,map.locations,map.fences??[]].flatMap(rows=>rows.map(row=>row?.id))]);
  let index=1;
  while(ids.has(prefix+'-'+index))index++;
  return prefix+'-'+index;
}

export const teamNames={player:'아군',enemy:'적',neutral:'중립'};
export function itemCollection(map,layer) {
  if(layer==='locations')return map.locations.filter(Boolean);
  if(layer==='doodads')return map.entities.filter(row=>row?.kind==='doodad'&&!row.editorBuilding);
  if(layer==='structures')return map.structures.filter(Boolean);
  if(layer==='units')return map.entities.filter(row=>row?.kind==='unit'||row?.editorBuilding);
  return [];
}
export function anchorOf(row) {
  if(row.rect)return {x:row.rect.x+row.rect.width/2,y:row.rect.y+row.rect.height/2};
  if(row.start&&row.end)return {x:(row.start[0]+row.end[0])/2,y:(row.start[1]+row.end[1])/2};
  return {x:row.x,y:row.y};
}
export function mapStructurePoints(row,project) {
  const result={...row};
  const point=value=>Array.isArray(value)&&value.length===2&&value.every(Number.isFinite)?project(value):value;
  for(const key of ['start','end','upperPoint','lowerPoint'])if(Object.hasOwn(row,key))result[key]=point(row[key]);
  if(Array.isArray(row.lip))result.lip=row.lip.map(point);
  return result;
}
export function remapAutoBasin(row,ids) {
  const from=ids.get(row.autoBasin?.from);
  return from===undefined?row:{...row,autoBasin:{...row.autoBasin,from}};
}
export function mapDrainedBasins(hydrology,project) {
  const rows=hydrology?.drainedBasins;
  if(!Array.isArray(rows))return hydrology;
  return {...hydrology,drainedBasins:rows.flatMap(row=>{
    if(![row?.seed?.x,row?.seed?.y].every(Number.isFinite))return [row];
    const point=project([row.seed.x,row.seed.y]);
    return point?[{...row,seed:{...row.seed,x:point[0],y:point[1]}}]:[];
  })};
}
export function translateItem(row,dx,dy) {
  const result=structuredClone(row);
  if(result.start&&result.end)return mapStructurePoints(result,([x,y])=>[x+dx,y+dy]);
  if(result.rect){
    result.rect.x+=dx;result.rect.y+=dy;
  }else {
    result.x+=dx;result.y+=dy;
  }
  return result;
}
