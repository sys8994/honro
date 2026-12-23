import {pineModelScale,pineTrunkOffset} from './vegetation.mjs';

export function extendPineMount(parent,z){
  const extension=parent.trunkExtension;
  if(!extension)return z;
  const model=parent.visual.act1Model;
  const modelScale=model?model.axes[1]*model.scale:pineModelScale(parent.visual.height);
  const embed=(parent.vegetationPose?.normal.z??0)*(parent.vegetationPose?.embed??0);
  return z+pineTrunkOffset((z+embed)/modelScale,extension);
}

// Mount coordinates use a parent's yaw and scale, with the middle axis up.
export function mountWorld(parent,[x,z,y]){
  const yaw=parent.rotation??0,scale=parent.scale??1,c=Math.cos(yaw),s=Math.sin(yaw);
  return {x:parent.x+scale*(x*c+y*s),y:parent.y+scale*(y*c-x*s),z:parent.z+extendPineMount(parent,scale*z)};
}

export function mountLocal(parent,{x,y,z}){
  const yaw=parent.rotation??0,scale=parent.scale??1,c=Math.cos(yaw),s=Math.sin(yaw);
  const dx=x-parent.x,dy=y-parent.y,dz=z-parent.z;
  let height=dz;
  if(extendPineMount(parent,dz)!==dz){
    // The smooth height mapping increases monotonically, even within the stretch.
    let low=dz-parent.trunkExtension,high=dz;
    for(let i=0;i<32;i++){
      const mid=(low+high)/2;
      if(extendPineMount(parent,mid)<dz)low=mid;else high=mid;
    }
    height=(low+high)/2;
  }
  return [(dx*c-dy*s)/scale,height/scale,(dx*s+dy*c)/scale];
}
