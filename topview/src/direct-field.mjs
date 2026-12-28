import {THREE} from '../characters/world-api.mjs';
import {actorBody} from './body.mjs';
import {tacticalMapPixelsPerMeter as mapPixelsPerMeter} from './tactical-camera.mjs';

const rad=Math.PI/180,clamp=THREE.MathUtils.clamp;
// First-person sight lens for a tool planted at its release point, in actor
// metres. `back`, `lateral` and `rise` place the lens from that point; x/y
// are its place on screen (NDC), mirrored for the other hand.
const sightLens={back:.62,lateral:.20,rise:.10,x:.44,portraitX:.58,y:-.10,low:-30,high:18};
// Seolo's first-person sight, independent of the over-the-shoulder side.
// The lens is set from the full-draw arrow at the current aim, not from the
// arrow in the hand, so raising and drawing the bow move it on screen.
// `lateral`/`rise`: eye from that arrow's line (m, + = right/up of it);
// x/y: where that arrow tip sits on screen (NDC).
const seoloSight={lateral:-.10,rise:.05,x:.22,y:-.14,portraitX:.38,fov:56,portraitFov:67};
export const swapAxes=p=>({x:p.x,y:p.z,z:p.y});
export const cameraEye=(start,yaw,back,side,rise)=>({
  x:start.x+Math.sin(yaw)*back+Math.cos(yaw)*side,
  y:start.y+Math.cos(yaw)*back-Math.sin(yaw)*side,
  z:start.z+rise,
});

export function artilleryLook(position,center,yaw,pitch,ahead){
  const x=center.x-Math.sin(yaw)*ahead,y=center.y-Math.cos(yaw)*ahead;
  const distance=Math.hypot(x-position.x,y-position.z);
  return new THREE.Vector3(x,position.y-Math.tan(pitch)*distance,y);
}
export function directActorPose(e,foot,yaw,pitch,phase,shoulder){
  const rear=phase==='move',base={...foot,z:foot.z+1.35};
  const zoom=this.directZoom??1,back=(rear?4.5:3)*zoom,side=rear?0:shoulder==='left'?-.5:.5;
  const eye=cameraEye(base,yaw,Math.cos(pitch)*back,side,Math.sin(pitch)*back);
  const position=new THREE.Vector3(eye.x,eye.z,eye.y);
  return {position,kind:'rear',view:rear?'move':'aim',look:artilleryLook(position,foot,yaw,pitch,7.5),
    cutaway:!!e.sweepTerrain(base,eye,.26),fov:50,elevation:foot.z,
    focus:{point:new THREE.Vector3(base.x,base.z,base.y),floor:foot.z+.12,yaw}};
}
// The guide's start does not ride the charge (2026-12-19). A swinging
// bell, rising gourd or coiling blade moved the hand-tool socket every
// frame, so the predicted path shook. The point shown on the last frame
// before the charge is held, actor-local, until release; turning or
// tilting the aim carries it about the shoulder with the lens.
export function steadyLaunch(e,u,skill,tool,foot,{charging,angle,elevation}){
  const key=`${u.id}|${skill.id}`,yaw=(angle??u.angle??0)*rad,tilt=(elevation??0)*rad;
  const fx=Math.cos(yaw),fy=-Math.sin(yaw),pivot=foot.z+1.3;
  const toLocal=p=>{
    const dx=p.x-foot.x,dy=p.y-foot.y,dz=p.z-pivot;
    const forward=dx*fx+dy*fy,side=dx*fy-dy*fx;
    return {side,forward:forward*Math.cos(tilt)+dz*Math.sin(tilt),up:dz*Math.cos(tilt)-forward*Math.sin(tilt)};
  };
  if(!charging){
    this.launchHold=null;
    this.launchRest={key,battle:e.b,local:toLocal(tool)};
    return tool;
  }
  if(this.launchHold?.key!==key||this.launchHold.battle!==e.b){
    const rest=this.launchRest?.key===key&&this.launchRest.battle===e.b?this.launchRest.local:toLocal(tool);
    this.launchHold={key,battle:e.b,local:rest};
  }
  const {side,forward:f0,up:u0}=this.launchHold.local;
  const forward=f0*Math.cos(tilt)-u0*Math.sin(tilt),up=u0*Math.cos(tilt)+f0*Math.sin(tilt);
  return {x:foot.x+forward*fx+side*fy,y:foot.y+forward*fy-side*fx,z:pivot+up};
}
export function focusActorPose(e,u,foot,shoulder,yaw,frame){
  const {skill,launchState:launch}=frame;
  const position=this.actors3d.focusEye(u.id,yaw);
  if(!position)return shoulder;
  if(!launch){
    const sight=e.firstPersonSight?.(u,skill);
    if(!sight)return shoulder;
    const origin=new THREE.Vector3(sight.origin.x,sight.origin.z,sight.origin.y);
    const axis=new THREE.Vector3(sight.axis.x,sight.axis.z,sight.axis.y);
    const portrait=this.viewport&&this.viewport.w<this.viewport.h;
    const base={...foot,z:foot.z+1.28};
    const sightPose=(lens,anchor)=>({...shoulder,position:lens,anchor,view:'focus',focusActor:u.id,
      look:lens.clone().add(origin.clone().sub(lens).addScaledVector(axis,4.8).normalize()),
      fov:portrait?65:56,elevation:foot.z,cutaway:!!e.sweepTerrain(base,swapAxes(lens),.12)});
    // A hand-held tool is posed in front of the eyes; hand and lens turn
    // together about the shoulder, so the path runs from the hand's side
    // to the centre at every elevation.
    if(!sight.fixed)return sightPose(this.actors3d.focusLens(u.id)??position,undefined);
    // A planted staff stays at its real release point. Sight past it as
    // Seolo sights past the arrow: behind the fork on the aimed line,
    // toward the body, with the fork held at one place on screen.
    const tune={...sightLens,...globalThis.HonroSightTune};
    const flat=new THREE.Vector3(axis.x,0,axis.z).normalize();
    // Limit downward lens travel above the arm while preserving the full aim axis.
    const elevation=Math.asin(clamp(axis.y,-1,1)),limit=tune.high*rad;
    const tilt=elevation>0?limit*Math.tanh(elevation/limit):Math.max(elevation,tune.low*rad);
    const line=flat.clone().multiplyScalar(Math.cos(tilt)).setY(Math.sin(tilt));
    const right=new THREE.Vector3(-flat.z,0,flat.x);
    const side=Math.sign(new THREE.Vector3(foot.x,origin.y,foot.y).sub(origin).dot(right))||1;
    const lens=origin.clone().addScaledVector(line,-tune.back*sight.size).addScaledVector(right,side*tune.lateral*sight.size);
    lens.y+=tune.rise*sight.size;
    return sightPose(lens,{point:origin,x:-side*(portrait?tune.portraitX:tune.x),y:tune.y});
  }
  const full=e.seoloLaunchState?.(u,frame.skill?.cls==='archer'?frame.skill:frame.fallbackSkill,launch.angle,1,0,
    {elevation:launch.pitch,sweep:false})??launch;
  const muzzle=new THREE.Vector3(full.xyz.x,full.xyz.z,full.xyz.y);
  const axis=new THREE.Vector3(full.axis.x,full.axis.z,full.axis.y);
  const right=new THREE.Vector3(-axis.z,0,axis.x);
  if(right.lengthSq()<1e-6)right.set(Math.cos(yaw),0,-Math.sin(yaw));
  right.normalize();
  // Keep the measured eye depth along the sight line. Clamping the
  // transverse offset switched from shaft to head motion mid-draw.
  const up=right.clone().cross(axis);
  const eyeOffset=position.clone().sub(muzzle);
  position.addScaledVector(right,seoloSight.lateral-eyeOffset.dot(right)).addScaledVector(up,seoloSight.rise-eyeOffset.dot(up));
  const ray=muzzle.clone().sub(position).addScaledVector(axis,4.8).normalize();
  const look=position.clone().add(ray);
  const portrait=this.viewport&&this.viewport.w<this.viewport.h;
  const anchor={point:muzzle,x:portrait?seoloSight.portraitX:seoloSight.x,y:seoloSight.y};
  const eye=swapAxes(position),base={...foot,z:foot.z+1.28};
  return {...shoulder,position,look,anchor,view:'focus',focusActor:u.id,
    fov:portrait?seoloSight.portraitFov:seoloSight.fov,elevation:foot.z,cutaway:!!e.sweepTerrain(base,eye,.12)};
}

export function sightAnchor(camera,pose,transition){
  const anchor=pose?.anchor??transition?.anchor;
  if(anchor){
    const q=anchor.point.clone().applyMatrix4(camera.matrixWorldInverse);
    if(-q.z>camera.near){
      const screen=anchor.point.clone().project(camera);
      const t=transition?clamp(transition.age/transition.duration,0,1):1;
      const weight=pose?.anchor?(transition?.anchor?1:t):1-t;
      camera.projectionMatrix.elements[8]+=clamp(screen.x-anchor.x,-1.05,1.05)*weight;
      camera.projectionMatrix.elements[9]+=clamp(screen.y-anchor.y,-.85,.85)*weight;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
  }
}

export function spatialEffect(ev,engine,spatial){
  let worldEvent=ev;
  if(ev.name==='lightningBolt'&&!ev.xyz2&&ev.targetId){
    const unit=engine?.unit(ev.targetId),foot=unit&&engine.actorWorld?.(unit);
    if(foot){
      const head={...foot,z:foot.z+actorBody(unit).size/mapPixelsPerMeter};
      const sky={...head,z:head.z+5.7};
      const ceiling=spatial?.collision.sweep({...head,z:head.z+.04},sky,0);
      worldEvent={...ev,xyz:ceiling??sky,xyz2:head};
    }
  }
  return worldEvent;
}
