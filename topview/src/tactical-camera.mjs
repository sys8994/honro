// The arrival shot and ordinary field follow share this body framing.
export const tacticalPitch=42*Math.PI/180;
export const tacticalFov=38;
export const tacticalMapPixelsPerMeter=40;
export const artilleryFov=50;
export const defaultArtilleryArm=4.25;
export const tacticalDistanceScale=.85;

export function tacticalActorPoint(foot,size,yaw,axisY,heading,scale=1,lead=0){
  const rise=size*.62/axisY;
  return {
    x:foot.x-Math.sin(yaw)*rise+(heading?.x??0)*scale*lead,
    y:foot.y-Math.cos(yaw)*rise+(heading?.y??0)*scale*lead,
  };
}

export function artilleryCameraPitch(elevation,arm=defaultArtilleryArm){
  // Positive camera pitch looks down. High aim lifts the lens toward the sky.
  const upward=Math.min(12,Math.asin(Math.min(1,1/(arm*Math.sqrt(.96))))*180/Math.PI);
  const angle=13-elevation*.60,limit=angle<0?upward:34;
  return limit*Math.tanh(angle/limit)*Math.PI/180;
}

// Whoever stands where a result is being watched: the one who was hit, or the
// one who loosed and hit nothing.
export function unitAt(e,p){
  let found,near=1.5*e.combat3d.scale;
  for(const u of e.b.units){
    const d=Math.hypot(u.x-p.x,u.y-u.h*.7-p.y);
    if(d<near){near=d;found=u;}
  }
  return found;
}

export function actingFieldUnit(e){
  const b=e.b,unit=id=>b.units.find(u=>u.id===id)||b.honroConvoyActors?.find(u=>u.id===id);
  const allies=b.honroState?.allyQueue,summons=b.summonTurn;
  if(b.phase==='ally'&&allies)return unit(allies.ids[allies.index])??e.active;
  if(b.phase==='summon'&&summons)return unit(summons.queue[summons.index])??e.active;
  return e.active;
}

// Keep a tall actor's marker readable below the actual top HUD, even when its
// head extends above a short landscape viewport. The world ring stays at feet.
export function actingMarkerAnchor(head,foot,width,height,cover=[]){
  if(head.depth<=.1||foot.depth<=.1||head.x<-18||head.x>width+18||
      Math.max(head.y,foot.y)<0||Math.min(head.y,foot.y)>height)return null;
  let x=Math.max(20,Math.min(width-20,head.x));
  let y=Math.max(42,Math.min(height-10,head.y-4));
  // Only panels that intersect the complete stroked arrow can displace it.
  // A live line below the actor must not push its marker down to the footer.
  const top=Math.max(8,...cover.filter(r=>x+18>=r.left&&x-18<=r.right&&
    y+3>(r.top??0)-6&&y-33<r.bottom+6).map(r=>r.bottom+6));
  if(head.y-4<top+34)x=Math.max(20,Math.min(width-20,x+(x<width/2?30:-30)));
  y=Math.max(top+34,y);
  return {x,y:Math.min(height-10,y)};
}

// Collision uses the same finite surfaces as the renderer and picking path.
// Foliage and water have no opaque body contact and do not hide an enemy bar.
export function cameraSeesBody(collision,eye,samples,faded=()=>false){
  return samples.some(sample=>{
    const delta={x:sample.x-eye.x,y:sample.y-eye.y,z:sample.z-eye.z};
    const opaque=triangle=>{
      if(triangle.kind==='water')return false;
      const n=triangle.n,a=triangle.a;
      const speed=n.x*delta.x+n.y*delta.y+n.z*delta.z;
      if(Math.abs(speed)<1e-10)return true;
      const t=((a.x-eye.x)*n.x+(a.y-eye.y)*n.y+(a.z-eye.z)*n.z)/speed;
      const hit={x:eye.x+delta.x*t,y:eye.y+delta.y*t,z:eye.z+delta.z*t};
      return !faded(hit.x,hit.z,hit.y,triangle);
    };
    return !collision.occluded(eye,sample,0,opaque);
  });
}
