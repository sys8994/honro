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
export const TERRAIN_REGIONS=Object.freeze({grass:['common','mountain','village'],path:['common','mountain','village','temple'],dirt:['common','mountain','cave','village'],rock:['common','mountain','cave','temple']});
export const PROFILE_REGIONS=Object.freeze({'granite-fractured':['common','mountain'],'vertical-joints':['common','mountain','cave'],'layered-weathered':['common','mountain','cave'],'limestone-karst':['cave'],'flowstone-eroded':['cave']});
export const visibleProfileChoices=(choices,region,current)=>choices.filter(([id])=>id===current||regionMatches(PROFILE_REGIONS[id],region));
