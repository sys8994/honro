// Only the playable field belongs on the tactical map. Terrain extensions
// still exist in the world, including the tavern, but are not navigation space.
export function minimapFrame({map,packet,spatial}){
  if(packet?.cte?.playBounds){
    const [x,y,right,bottom]=packet.cte.playBounds;
    const a=spatial.toLegacy({x,y}),b=spatial.toLegacy({x:right,y:bottom});
    return {left:a.x,top:a.y,width:b.x-a.x,height:b.y-a.y};
  }
  return {left:0,top:0,width:map.width*map.tileWidth,height:map.height*map.tileHeight};
}
