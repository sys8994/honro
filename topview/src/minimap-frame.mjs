// Only the playable field belongs on the tactical map. Terrain extensions
// still exist in the world, including the tavern, but are not navigation space.
export function minimapFrame({map,packet}){
  if(packet?.cte?.playBounds){
    const [x,y,right,bottom]=packet.cte.playBounds;
    return {left:x,top:y,width:right-x,height:bottom-y,world:true};
  }
  return {left:0,top:0,width:map.width*map.tileWidth,height:map.height*map.tileHeight};
}

export function minimapPoint(frame,u,v){
  const clamp=n=>Math.max(0,Math.min(1,n));
  return {x:frame.left+clamp(u)*frame.width,y:frame.top+clamp(v)*frame.height};
}
