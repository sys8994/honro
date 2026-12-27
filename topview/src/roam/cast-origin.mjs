// The live renderer, ballistics and trajectory guide share the shipped contact
// tables. glTF +Z is the actor's forward direction, north in the valley is -Z.
import {actorGeometryMetadata as bodies} from '../actor-geometry-data.mjs';
import {staffCastOrigin} from '../caster-motion.mjs';
import {seoloLaunchPose} from '../seolo-launch.mjs';

const staff=staffCastOrigin(bodies.damheo);
const bell=bodies.sodan.sockets.casts.BellRite.origin;
const blade=bodies.hwigyeom.sockets.markers.Wave.tip;

function toWorld(x,y,z,yaw,side,up,forward){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return {x:x-c*side+s*forward,y:y+up,z:z-s*side-c*forward};
}

export function bowOrigin(x,y,z,yaw,pitch,draw){
  const {side,up,forward,length}=seoloLaunchPose({pitch:pitch*180/Math.PI,draw,form:'precision'});
  const nock=toWorld(x,y,z,yaw,side,up,forward);
  const shaft=Math.cos(pitch)*length;
  return {nock,length,tip:{x:nock.x+Math.sin(yaw)*shaft,y:nock.y+Math.sin(pitch)*length,z:nock.z-Math.cos(yaw)*shaft}};
}

export function launchOrigin(kind,x,y,z,yaw,pitch=0,power=0){
  if(kind==='seolo')return bowOrigin(x,y,z,yaw,pitch,power).tip;
  const socket=kind==='damheo'?staff:kind==='hwigyeom'?blade:bell;
  return toWorld(x,y,z,yaw,...socket);
}
