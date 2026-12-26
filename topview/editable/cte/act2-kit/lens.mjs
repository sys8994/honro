// Where the first tactical frame of the game puts its eye (world3d-view.mjs).
import * as cut from '../../../src/world3d-camera-cutaway.mjs';

const rad=Math.PI/180;
/** foot {x,y,z} -> focus and eye in world metres, and how much of the arm was left. */
export function tacticalEye(packet,collision,foot,{yaw=0,pitch=42,distance=16.3,roofs=cut.overheadRoofs(packet,collision)}={}){
  const focus={x:foot.x,y:foot.y,z:foot.z+1.72*.62},start={...focus,z:focus.z+.35},turn=yaw*rad,wanted=pitch*rad;
  const endAt=p=>({x:focus.x+Math.sin(turn)*Math.cos(p)*distance,y:focus.y+Math.cos(turn)*Math.cos(p)*distance,z:focus.z+Math.sin(p)*distance});
  const reaches=new Map(),reachAt=p=>{
    if(!reaches.has(p)){const end=endAt(p),reach=cut.tacticalArmReach(collision,start,end);reaches.set(p,reach===null||!roofs?reach:Math.min(reach,roofs.reach(start,end)));}
    return reaches.get(p);
  };
  const covered=!!roofs?.within(start),need=covered?cut.tacticalRoofTilt(reachAt,wanted):cut.tacticalClearTilt(reachAt,wanted,80*rad);
  const free=e=>!collision.solidAt(e,cut.structuralTerrain)&&!(roofs&&(covered||roofs.reach(start,e)<1));
  let tilt=covered?need:wanted,end=endAt(tilt),t=reachAt(tilt)??1;
  if(t<1&&need!==null&&need>tilt&&!free(end)){tilt=need;end=endAt(tilt);t=1;}
  if(t<1&&(need!==null&&!covered||cut.openSky(collision,start,roofs?400:8))&&free(end))t=1;
  return {focus,covered,eye:{x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t,z:start.z+(end.z-start.z)*t},arm:+(distance*t).toFixed(1),wanted:distance,pitch:Math.round(tilt/rad)};
}
