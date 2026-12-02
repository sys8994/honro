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

export function mapHistory(limit=40) {
  let past=[],future=[],serial=0,revision=0;
  return {
    get revision(){return revision;},
    get canUndo(){return past.length>0;},
    get canRedo(){return future.length>0;},
    reset(){past=[];future=[];revision=++serial;},
    commit(before,after,label){
      const changes=diff(before,after);
      if(!changes.length)return false;
      past.push({changes,label,from:revision,to:++serial});
      if(past.length>limit)past.shift();
      revision=serial;
      future=[];
      return true;
    },
    undo(source){
      const edit=past.pop();
      if(!edit)return;
      apply(source,edit.changes,0);
      future.push(edit);
      revision=edit.from;
      return edit.label;
    },
    redo(source){
      const edit=future.pop();
      if(!edit)return;
      apply(source,edit.changes,1);
      past.push(edit);
      revision=edit.to;
      return edit.label;
    }
  };
}

export function uniqueId(map,prefix) {
  const ids=new Set([map.terrain.surfaceId,...[map.entities,map.water,map.structures,map.locations].flatMap(rows=>rows.map(row=>row.id))]);
  let index=1;
  while(ids.has(prefix+'-'+index))index++;
  return prefix+'-'+index;
}

export const teamNames={player:'아군',enemy:'적',neutral:'중립'};
export function itemCollection(map,layer) {
  if(layer==='locations')return map.locations;
  if(layer==='doodads')return map.entities.filter(row=>row.kind==='doodad'&&!row.editorBuilding);
  if(layer==='structures')return map.structures;
  if(layer==='units')return map.entities.filter(row=>row.kind==='unit'||row.editorBuilding);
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
