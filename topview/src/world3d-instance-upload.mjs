// Repacked prefixes supersede pending writes even when a culled mesh missed
// the last upload. Never append one range per frame to an invisible buffer.
export function uploadPrefix(attr,count){
  if(!count)return;
  attr.clearUpdateRanges();
  attr.addUpdateRange(0,count*attr.itemSize);
  attr.needsUpdate=true;
}

export function uploadInstances(mesh){
  uploadPrefix(mesh.instanceMatrix,mesh.count);
  if(mesh.instanceColor)uploadPrefix(mesh.instanceColor,mesh.count);
}
