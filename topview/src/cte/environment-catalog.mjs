// ENV-A2 classification is presentation metadata, never a placement constraint.
export const REGION_CHOICES=Object.freeze([['all','전체 지역'],['common','공통'],['mountain','산지'],['cave','동굴'],['village','마을'],['temple','사찰']]);
const labels=new Map(REGION_CHOICES);
export const regionMatches=(tags,region)=>region==='all'||!tags||tags.includes(region);
export const regionSearch=tags=>(tags??[]).map(tag=>tag+' '+(labels.get(tag)??'')).join(' ');
export function validateRegionTags(catalog){
  for(const [id,asset] of Object.entries(catalog)){
    const tags=asset.regionTags;
    if(!Array.isArray(tags)||!tags.length||new Set(tags).size!==tags.length||tags.some(tag=>tag==='all'||!labels.has(tag)))
      throw Error('Invalid region tags: '+id);
  }
}
export const TERRAIN_REGIONS=Object.freeze({grass:['common','mountain','village'],path:['common','mountain','village','temple'],dirt:['common','mountain','cave','village'],rock:['common','mountain','cave','temple'],'limestone-dry':['cave'],'rock-wet':['cave'],'cave-sediment':['cave'],'slate-weathered':['cave','village','temple']});
export const PROFILE_REGIONS=Object.freeze({'granite-fractured':['common','mountain'],'vertical-joints':['common','mountain','cave'],'layered-weathered':['common','mountain','cave'],'limestone-karst':['cave'],'flowstone-eroded':['cave']});
export const visibleProfileChoices=(choices,region,current)=>choices.filter(([id])=>id===current||regionMatches(PROFILE_REGIONS[id],region));

// Physical IDs stay fixed. Paint controls PBR finish and the default
// morphology of exposed surfaces. Codes 1–4 are the base substrates.
export const CAVE_MATERIALS=Object.freeze({
  'limestone-dry':{code:5,profile:'limestone-karst',physical:'rock',label:'건조 석회암',color:'#b7b29d',tint:[1.18,1.12,.96],normal:.32,rough:.98,rate:.72},
  // Wetness is a finish (tint, gloss, moss rate), not a geology: no profile of its own.
  'rock-wet':{code:6,physical:'rock',label:'습윤 암반',color:'#555f5d',tint:[.65,.72,.70],normal:.61,rough:.77,rate:.85},
  'cave-sediment':{code:7,physical:'dirt',label:'동굴 퇴적토',color:'#8d7660',tint:[.91,.73,.54],normal:.29,rough:.95,rate:.84},
  'slate-weathered':{code:8,profile:'layered-weathered',physical:'path',label:'풍화 판석',color:'#777d80',tint:[.67,.75,.79],normal:.55,rough:.83,rate:1.22},
});
export function physicalMaterial(id){
  if(Object.hasOwn(CAVE_MATERIALS,id))return CAVE_MATERIALS[id].physical;
  if(['grass','path','dirt','rock'].includes(id))return id;
  throw Error('알 수 없는 지표 재질: '+id);
}
export const visualMaterialAt=(terrain,i)=>terrain.visualMaterials?.[i]??terrain.materials[i];
export function setVisualOverride(terrain,i,id){
  if(id!==undefined){
    if(!Object.hasOwn(CAVE_MATERIALS,id)||CAVE_MATERIALS[id].physical!==terrain.materials[i])throw Error('지표 재질과 시각 재질 불일치: '+id);
    (terrain.visualMaterials??={})[i]=id;
  }else if(terrain.visualMaterials&&Object.hasOwn(terrain.visualMaterials,i)){
    delete terrain.visualMaterials[i];
    if(!Object.keys(terrain.visualMaterials).length)delete terrain.visualMaterials;
  }
}
export function paintTerrainCell(terrain,i,id){
  const physical=physicalMaterial(id);
  terrain.materials[i]=physical;
  setVisualOverride(terrain,i,physical===id?undefined:id);
}
export function remapVisualMaterials(target,source,count,sourceIndex){
  delete target.visualMaterials;
  if(!source.visualMaterials)return;
  for(let i=0;i<count;i++)setVisualOverride(target,i,source.visualMaterials[sourceIndex(i)]);
}
export function validateVisualMaterials(terrain,count){
  const values=terrain.visualMaterials;
  if(values===undefined)return;
  if(!values||typeof values!=='object'||Array.isArray(values))throw Error('visualMaterials must be a sparse cell map');
  for(const [key,id] of Object.entries(values)){
    const i=Number(key);
    if(!Number.isInteger(i)||i<0||i>=count||String(i)!==key||!Object.hasOwn(CAVE_MATERIALS,id)||CAVE_MATERIALS[id].physical!==terrain.materials[i])
      throw Error('Invalid visual material at cell '+key+': '+id);
  }
}
