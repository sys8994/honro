import {draftCtePlacement,resolveCtePlacement,validateCteLocation,validatePlacementOverlap} from '../src/cte/map.mjs';
import {cteActor} from '../src/cte/editor-actors.mjs';
import {createCteMovement,createCtePlacementIndex,placementsConflict} from '../src/cte/movement.mjs';

// Re-anchor to the picked triangle, not to a translated stale triangle ID.
export function terrainMountAt(row,hit,catalog){
  const mount=catalog[row.asset]?.surfaceMount,n=hit?.faceNormal??hit?.normal;
  if(!mount||!n||!hit?.triangleId||!['ground','cliff','terrainBody'].includes(hit.kind)||
    ![hit.x,hit.y,hit.z].every(Number.isFinite)||
    !(mount==='any'||mount==='ceiling'&&n.z<-.45||mount==='wall'&&Math.abs(n.z)<.60))
    throw Error('이 소품에 맞는 실제 암벽 또는 천장 표면을 선택하세요.');
  const {zOffset,ceiling,placementIssue,...rest}=row;
  return {...rest,x:hit.x,y:hit.y,z:hit.z,surfaceId:hit.surfaceId??row.surfaceId,
    terrainMount:{triangleId:hit.triangleId}};
}
export function createEditorPlacements(packet,catalog,rows) {
  const collision=packet.editorCollision,support=packet.editorSupportMovement;
  const options={collision,movement:support,doodads:catalog};
  const valid=createCtePlacementIndex(),candidates=createCtePlacementIndex();
  for(const row of packet.placements)valid.add(row,rows.get(row.id)?.index);
  for(const row of packet.editorPlacementCandidates)candidates.add(row,rows.get(row.id)?.index);
  const points=new Map([...packet.placements,...packet.draftPlacements].map(row=>[row.id,row]));
  // The authoring index changes before the baked scenery is recompiled for F5.
  // Use the same placement footprints as validation, rather than stale prop faces.
  const movement=createCteMovement({...packet,cte:{...packet.cte,solidSceneryVersion:undefined}},collision,{placementIndex:valid});
  const geometryIssues=new Map(),actorIssues=new Map(),locationIssues=new Map();
  const staticIssues=packet.diagnostics.filter(issue=>{
    if(!issue.id||issue.message.startsWith(issue.kind+': missing or duplicate ID'))return true;
    const issues=issue.kind==='entities'?geometryIssues:issue.kind==='locations'?locationIssues:null;
    if(!issues)return true;
    issues.set(issue.id,issue);return false;
  });
  for(const issue of packet.hydrology?.diagnostics??[]){
    if(!staticIssues.some(other=>other.id===issue.id&&other.message===issue.message))staticIssues.push(issue);
  }
  function inspectActor(row,id) {
    const actor=row?.kind==='unit'&&cteActor(row);
    const message=row?.kind!=='unit'?'':!actor?'등록된 유닛을 선택하세요.':
      row.team&&!actor.teams.includes(row.team)?'이 유닛이 사용할 수 없는 소속입니다.':'';
    if(message)actorIssues.set(id,{id,kind:'unit',message:id+' · '+message});
    else actorIssues.delete(id);
  }
  function supportPlacement(row) {
    try{return {row:resolveCtePlacement(row,options)};}
    catch(error){return {issue:{id:row.id,kind:'entities',message:error.message}};}
  }
  for(const {row,collection} of rows.values())if(collection==='entities')inspectActor(row,row.id);

  function update(ids,indexed) {
    const affected=new Set(ids),supports=new Map(),changed=[];
    const orderOf=id=>indexed.get(id)?.index??-1;
    const byOrder=(a,b)=>orderOf(a)-orderOf(b);
    for(const id of ids){
      const old=candidates.get(id),entry=indexed.get(id),row=entry?.row;
      if(old)changed.push(old);
      candidates.remove(id);
      if(row){
        const result=supportPlacement(row);
        supports.set(id,result);
        if(result.row){candidates.add(result.row,entry.index);changed.push(result.row);}
      }
    }
    let tested=0;
    function visitLater(footprint,visit) {
      const order=orderOf(footprint.id);
      for(const row of candidates.query(footprint)){
        if(affected.has(row.id)||orderOf(row.id)<=order)continue;
        tested++;
        if(!placementsConflict(row,footprint))continue;
        affected.add(row.id);visit?.(row.id);
      }
    }
    for(const footprint of changed)visitLater(footprint);
    const upsert=[],remove=[];
    const ordered=[...affected].sort(byOrder);
    for(let i=0;i<ordered.length;i++){
      const id=ordered[i],wasValid=Boolean(valid.get(id));
      valid.remove(id);
      const entry=indexed.get(id),row=entry?.row,previous=points.get(id);
      if(!row){
        points.delete(id);geometryIssues.delete(id);actorIssues.delete(id);
        if(previous)remove.push(id);
        continue;
      }
      const result=supports.get(id),candidate=result?.row??candidates.get(id);
      let issue=result?.issue;
      if(candidate){
        const neighbors=valid.query(candidate).filter(other=>orderOf(other.id)<entry.index)
          .sort((a,b)=>byOrder(a.id,b.id));
        tested+=neighbors.length;
        try{validatePlacementOverlap(candidate,neighbors);valid.add(candidate,entry.index);}
        catch(error){issue={id,kind:'entities',message:error.message};}
        // A neighbor whose acceptance did not change cannot change later results.
        const isValid=!issue;
        if(!ids.has(id)&&wasValid!==isValid)visitLater(candidate,next=>{
          let at=i+1;
          while(at<ordered.length&&byOrder(ordered[at],next)<0)at++;
          ordered.splice(at,0,next);
        });
      }
      if(issue)geometryIssues.set(id,issue);else geometryIssues.delete(id);
      if(ids.has(id))inspectActor(row,id);
      const next=issue?draftCtePlacement(row,collision,catalog,candidate?.vegetationPose?candidate:undefined):candidate;
      if(next){
        points.set(id,next);
        if(ids.has(id)||!previous||Boolean(previous.invalid)!==Boolean(next.invalid))upsert.push(next);
      }else if(previous){points.delete(id);remove.push(id);}
    }
    return {upsert,remove,tested,validated:ordered.length};
  }
  function updateLocations(ids,indexed) {
    for(const id of ids){
      const row=indexed.get(id)?.row;
      locationIssues.delete(id);
      if(row)try{validateCteLocation(row,packet.bounds);}
      catch(error){locationIssues.set(id,{id,kind:'locations',message:error.message});}
    }
  }
  return {movement,points,update,updateLocations,
    issues:()=>[...staticIssues,...locationIssues.values(),...geometryIssues.values(),...actorIssues.values()],
    preview:row=>{
      let placed;
      try{
        placed=resolveCtePlacement(row,options);
        const near=valid.query(placed).sort((a,b)=>(rows.get(a.id)?.index??-1)-(rows.get(b.id)?.index??-1));
        validatePlacementOverlap(placed,near);
        if(row.kind==='unit'&&!cteActor(row)?.teams?.includes(row.team))throw Error('유닛이나 소속을 다시 선택하세요.');
        return {row:placed};
      }catch(error){return {row:placed??draftCtePlacement(row,collision,catalog),issue:error.message};}
    }};
}
