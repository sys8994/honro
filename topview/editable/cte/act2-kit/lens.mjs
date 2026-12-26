// Where the tactical frame of the game puts its eye (world3d-view.mjs): distance
// and pitch as asked, and whether rock or earth then has to open for the view.
import * as cut from '../../../src/world3d-camera-cutaway.mjs';

const rad=Math.PI/180;
/** foot {x,y,z} -> focus and eye in world metres. */
export function tacticalEye(collision,foot,{yaw=0,pitch=42,distance=16.3}={}){
  const focus={x:foot.x,y:foot.y,z:foot.z+1.72*.62},turn=yaw*rad,run=Math.cos(pitch*rad)*distance;
  const eye={x:focus.x+Math.sin(turn)*run,y:focus.y+Math.cos(turn)*run,z:focus.z+Math.sin(pitch*rad)*distance};
  return {focus,eye,pitch,hidden:cut.sightHidden(collision,eye,[{...foot,z:foot.z+.9},{...foot,z:foot.z+1}])};
}
