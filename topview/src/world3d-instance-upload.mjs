// Repacked prefixes supersede pending writes even when a culled mesh missed
// the last upload. Never append one range per frame to an invisible buffer.
export function uploadInstances(mesh){
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    if(!attr)continue;
    attr.clearUpdateRanges();
    attr.addUpdateRange(0,mesh.count*attr.itemSize);
    attr.needsUpdate=true;
  }
}
