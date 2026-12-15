import {editBoundary} from './boundary-edit.mjs';
import {addTerrainKits,sculptTerrain} from './terrain-kit.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {contextTerrain} from './context-terrain.mjs';
import {gradeTerrain,sketchTerrain} from './guide-terrain.mjs';
import {autoSurface} from './stamp-surface.mjs';
import {fitStructure} from './structure-fit.mjs';
import {seedDraftWater} from './map-draft-water.mjs';
import {assessMapDraft,draftProtection,previewDraftEnvironment} from './map-draft.mjs';

/** A bounded allow-list of the editor's existing geometry commands. */
export function applyMapDraftEdit(source,edit,catalog={}){
  const plan=source.authoring?.draft?.plan, base=['bridge','fence','environment'].includes(edit.operation)?source:structuredClone(source);
  const options={...edit.options,catalog};
  let outcome;
  switch(edit.operation){
  case 'kit':
    outcome=addTerrainKits(base,edit,plan?draftProtection(plan):undefined);
    break;
  case 'sculpt':
    outcome=sculptTerrain(base,edit,catalog);
    break;
  case 'context': outcome=contextTerrain(base,{mode:'context',...options}); break;
  case 'sketch': outcome=sketchTerrain(base,edit.points,options); break;
  case 'grade': outcome=gradeTerrain(base,edit.points,options); break;
  case 'surface': outcome=autoSurface(base,options); break;
  case 'bridge': case 'fence': outcome=editBoundary(base,edit,catalog);break;
  case 'environment': outcome=previewDraftEnvironment(base,catalog);break;
  case 'structure': outcome=fitStructure(base,edit.structure,catalog); break;
  case 'flood': {
    if(!edit.source?.id||base.water.some(row=>row.id===edit.source.id))throw Error('새 수역에 고유 ID가 필요합니다.');
    outcome=seedDraftWater(base,{water:[edit.source],outlets:[]});
    break;
  }
  default: throw Error('지원하는 수정 명령은 kit, sculpt, context, sketch, grade, surface, structure, bridge, fence, environment, flood입니다.');
  }
  const {map=outcome,issues=[]}=outcome??{};
  if(!map?.terrain)throw Error(issues.map(row=>row.message).join('\n')||'공통 편집기가 수정 가능한 영역을 찾지 못했습니다.');
  if(issues.length&&edit.allowPartial!==true)throw Error(issues.map(row=>row.message).join('\n'));
  const details={operation:edit.operation,issues,...(edit.operation==='environment'&&{environment:outcome.environment}),regions:outcome.regions,bodies:outcome.bodies,ports:outcome.ports};
  if(plan){
    const protectedAt=draftProtection(plan),{width:w,cellMeters:m,origin:[x,y]}=map.grid;
    if(map.terrain.heights.some((z,i)=>z!==source.terrain.heights[i]&&protectedAt(x+i%(w+1)*m,y+Math.floor(i/(w+1))*m,'terrain'))||
      map.terrain.materials.some((s,i)=>s!==source.terrain.materials[i]&&protectedAt(x+(i%w+.5)*m,y+(Math.floor(i/w)+.5)*m,'materials')))
      throw Error('보호 영역에 영향이 있어 편집을 취소했습니다.');
    const result=assessMapDraft(map,plan,catalog);
    result.receipt.edit=details;
    return result;
  }
  const packet=buildCtePacket(map,catalog);
  return {map,packet,receipt:{ok:true,diagnostics:[],edit:details}};
}
