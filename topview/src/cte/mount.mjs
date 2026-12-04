// Mount coordinates use a parent's yaw and scale, with the middle axis up.
export function mountWorld(parent,[x,z,y]){
  const yaw=parent.rotation??0,scale=parent.scale??1,c=Math.cos(yaw),s=Math.sin(yaw);
  return {x:parent.x+scale*(x*c+y*s),y:parent.y+scale*(y*c-x*s),z:parent.z+scale*z};
}

export function mountLocal(parent,{x,y,z}){
  const yaw=parent.rotation??0,scale=parent.scale??1,c=Math.cos(yaw),s=Math.sin(yaw);
  const dx=x-parent.x,dy=y-parent.y;
  return [(dx*c-dy*s)/scale,(z-parent.z)/scale,(dx*s+dy*c)/scale];
}
