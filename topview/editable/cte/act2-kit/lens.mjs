// Where the tactical frame of the game puts its eye (world3d-view.mjs): distance
// and pitch as asked, a little more tilt only for a slope behind the eye, and
// whether rock then has to open for the view.
import * as cut from '../../../src/world3d-camera-cutaway.mjs';

const rad=Math.PI/180;
/** foot {x,y,z} -> focus and eye in world metres. */
export function tacticalEye(collision,foot,{yaw=0,pitch=42,distance=16.3}={}){
  const focus={x:foot.x,y:foot.y,z:foot.z+1.72*.62},start={...focus,z:focus.z+.35},turn=yaw*rad,wanted=pitch*rad;
  const endAt=p=>({x:focus.x+Math.sin(turn)*Math.cos(p)*distance,y:focus.y+Math.cos(turn)*Math.cos(p)*distance,z:focus.z+Math.sin(p)*distance});
  const tilt=cut.tacticalClearTilt(p=>cut.tacticalArmReach(collision,start,endAt(p)),wanted,Math.min(80*rad,wanted+16*rad))??wanted,eye=endAt(tilt);
  return {focus,eye,pitch:Math.round(tilt/rad),hidden:cut.sightHidden(collision,eye,[{...foot,z:foot.z+.9},{...foot,z:foot.z+1}])};
}
