// Native story, reinforcement, manual and attack ownership all use world centers.
// Only the final world-to-screen transform and framing of a walking body differ.
import {center} from './terrain.mjs';
import {actorBody,bowPlane} from './body.mjs';
import {actingFieldUnit,tacticalActorPoint,unitAt} from './tactical-camera.mjs';
import * as encounter from './encounter-camera.mjs';

export function followField(scene,e,dt,projection,width,height){
  const {HonroReinforcementCamera:inserts,HonroStoryFraming:story,HonroAttackCamera:attack}=globalThis;
  const b=e.b,active=e.active,now=performance.now(),axis=projection.forward(1,1);
  scene.artilleryTrackingZ=undefined;
  if(scene.cutscene?.camera(scene,e,width,height)){
    encounter.suspendEncounter?.(scene);
    scene.groupArrival=null;
    scene.fieldCameraOwner='cutscene';
    scene.moveLook=null;
    if(scene.cutscene.card?.reinforcement)inserts?.interrupt(scene);
    return;
  }
  const unit=id=>b.units.find(u=>u.id===id)||b.honroConvoyActors?.find(u=>u.id===id);
  const yaw=!scene.authoredCamera?(scene.viewYaw??0):0;
  const offset=(p,amount)=>({x:p.x-Math.sin(yaw)*amount/axis.y,y:p.y-Math.cos(yaw)*amount/axis.y});
  const actorPoint=u=>tacticalActorPoint(center(u),actorBody(u).size,yaw,axis.y);
  const subject=e.usesWorldCombat?actingFieldUnit(e):active;
  const automating=b.side===1||b.phase==='ally'||b.phase==='summon';
  const grouped=(e.automatedGroup??e.enemyGroup)?.solo===false;
  const automation=grouped?`${b.phase}:group:${(e.automatedTurn??b.enemyTurn).cursor}`:subject?.id;
  if(!grouped)scene.encounterFrame=null;
  if(!scene.storyFrame&&!scene.storyFrozen&&!scene.storyTween&&!inserts?.active(scene))
    attack?.update(scene,e,automating?automation:undefined,now);
  const turn=subject&&['aim','enemy','ally','summon'].includes(b.phase)&&
    `${b.session}:${b.round}:${b.side}:${subject.id}`;
  const before={x:scene.x,y:scene.y,scale:scene.scale};
  const returning=scene.storyTween?.cutscene&&!scene.storyFrozen;
  // Newcomers whose own scene waits behind the words on screen are shown there, not under these.
  if(scene.storyFrame&&b.honroState?.storyQueue?.some(row=>row[2]?.reinforcementIds?.length))inserts?.interrupt(scene);
  const inserted=!returning&&inserts?.update(scene,e,width,height,now);
  if(inserted&&attack?.blocksFocus(scene))Object.assign(scene,before);
  let moveFollow=false;
  scene.fieldCameraOwner=scene.manual?'manual':inserted?'reinforcement':'idle';
  if(!inserted){
    if(scene.storyFrame){
      scene.fieldCameraOwner='dialogue';
      story?.apply(scene,e,now);
    }
    else if(scene.storyTween){
      scene.fieldCameraOwner=returning?'cutscene-return':'story-transition';
      const tw=scene.storyTween,u=tw.kind==='unit'&&unit(tw.id);
      const target=u&&!u.dead?{...actorPoint(u),scale:tw.targetScale}:tw.to;
      if(target){
        // A scene more than 15 m off was in another place: the view cuts back,
        // rather than fly there through whatever hill lies between.
        const elsewhere=returning&&Math.hypot(target.x-tw.from.x,target.y-tw.from.y)>15*e.combat3d.scale;
        const raw=elsewhere||scene.reducedMotion.matches?1:Math.max(0,Math.min(1,(now-tw.start)/Math.max(1,tw.duration)));
        const t=raw*raw*(3-2*raw);
        tw.progress=t;
        for(const k of ['x','y','scale'])scene[k]=tw.from[k]+(target[k]-tw.from[k])*t;
        if(raw===1&&tw.kind==='static'){
          scene.manual=!!tw.manual;scene.storyTween=null;
          if(returning)attack?.returnedFromStory(scene,e,tw.manual);
        }
      }
    }else if(scene.goalFocus){
      scene.fieldCameraOwner='objective';
      scene.x=scene.goalFocus.x;scene.y=scene.goalFocus.y;
    }else if(encounter.followGroupEntry(scene,e,projection,width,height)){
      scene.moveLook=null;
    }else if(!scene.manual&&!attack?.blocksFocus(scene)&&grouped&&!scene.storyFrozen&&!scene.artilleryTransition){
      encounter.followEncounter(scene,e,projection,width,height);
      scene.moveLook=null;
    }else if(automating&&!grouped&&!scene.manual&&!attack?.blocksFocus(scene)&&!scene.storyFrozen&&encounter.followHappening(scene,e,projection,width,height)){
      scene.moveLook=null;
    }else if(!scene.manual&&!attack?.blocksFocus(scene)&&!grouped&&subject){
      const speaker=now<scene.speakerUntil&&unit(scene.speakerId),focus=now<scene.focusUntil&&unit(scene.focusId);
      const tracked=scene.artilleryFocus?.(e);
      const reviewing=b.phase==='review'||b.phase==='ally'&&b.honroState?.allyQueue?.phase==='after'||b.phase==='summon'&&b.summonTurn?.stage==='wait';
      const projectilePhase=automating||b.phase==='flight'||b.phase==='review';
      const missile=e.usesWorldCombat?projectilePhase&&b.projectiles.find(q=>q.owner===subject.id&&q.shot===b.shot&&!q.child):
        b.projectiles.find(q=>!q.child)||b.projectiles[0];
      let p,speed;
      const entering=turn&&!missile&&!tracked&&!reviewing&&e.usesWorldCombat&&
        encounter.enterActor(scene,e,subject,turn,projection,width,height);
      if(entering){p={x:scene.x,y:scene.y};speed=1;}
      else if(speaker){p=actorPoint(speaker);speed=6.4;scene.fieldCameraOwner='speaker';}
      else if(tracked){p=tracked;speed=tracked.speed;scene.artilleryTrackingZ=tracked.z;scene.fieldCameraOwner='artillery-flight';}
      else if(missile){p=offset(missile,bowPlane);speed=7;scene.fieldCameraOwner='projectile';}
      else if(b.phase==='transition'&&b.reviewFocus){
        // The blink between two turns holds still on what was just watched.
        p={x:scene.x,y:scene.y};speed=1;scene.artilleryTrackingZ=scene.focusHeight;scene.fieldCameraOwner='impact-review';
      }
      else if(reviewing&&b.reviewFocus){
        p=b.reviewFocus;speed=7.2;scene.fieldCameraOwner='impact-review';
        // Up or down the slope from the shooter, and reached as smoothly as the place itself.
        const seen=e.usesWorldCombat&&unitAt(e,p),z=seen?e.actorWorld(seen)?.z:undefined,shown=scene.focusHeight;
        if(Number.isFinite(z))scene.artilleryTrackingZ=scene.reducedMotion.matches||!Number.isFinite(shown)?z:
          shown+(z-shown)*-Math.expm1(-dt*speed);
      }
      else if(focus){p=actorPoint(focus);speed=6;scene.fieldCameraOwner='selected-actor';}
      else if(e.usesWorldCombat&&b.side===0&&b.phase==='aim'&&!scene.artilleryView&&!scene.artilleryTransition&&
        !scene.aimMode?.()&&!active.retreat){
        moveFollow=true;
        scene.fieldCameraOwner='player-movement';
        const base=actorPoint(active),foot=e.actorWorld(active),heading=active.tvHeading;
        const reduced=scene.reducedMotion.matches,walking=active.moving>.01&&!active.airborne;
        const scale=e.combat3d.scale,look=reduced?0:(walking?1:.27)*scale;
        const x=(heading?.x??active.facing)*look,y=(heading?.y??0)*look;
        const m=scene.moveLook?.actor===active.id?scene.moveLook:
          {actor:active.id,x:0,y:0,z:foot.z,carryX:scene.x-base.x,carryY:scene.y-base.y};
        const smooth=reduced?1:-Math.expm1(-dt/.23);
        m.x+=(x-m.x)*smooth;m.y+=(y-m.y)*smooth;m.z+=(foot.z-m.z)*smooth;
        if(walking){m.carryX*=1-smooth;m.carryY*=1-smooth;}
        scene.moveLook=m;
        scene.artilleryTrackingZ=m.z;
        p={x:base.x+m.x+m.carryX,y:base.y+m.y+m.carryY};
      }else{
        p=actorPoint(subject);speed=automating?8:4.2;
        scene.fieldCameraOwner=automating?b.phase:'active-actor';
      }
      const dx=p.x-scene.x,dy=p.y-scene.y;
      if(automating&&!moveFollow&&Number.isFinite(speed))speed*=1.25;
      let amount=moveFollow||scene.reducedMotion.matches||p.launch?1:-Math.expm1(-dt*speed);
      if(e.usesWorldCombat&&!scene.reducedMotion.matches&&!moveFollow&&!tracked&&!missile){
        // A new actor or impact may be across the field. Bound the tactical
        // pan from the current rendered center, preserving projectile pursuit.
        const travel=Math.min(1.2,24*dt)*e.combat3d.scale*(automating?1.25:1);
        amount=Math.min(amount,travel/(Math.hypot(dx,dy)||1));
      }
      scene.x+=dx*amount;scene.y+=dy*amount;
    }
  }
  if(grouped&&!scene.fieldCameraOwner.startsWith('encounter'))
    encounter.suspendEncounter(scene,{preserveResults:scene.fieldCameraOwner==='manual'});
  // A zoom the player sets by hand, in either turn, is the one to keep.
  if(scene.fieldCameraOwner==='manual')scene.encounterHome=null;
  if(!moveFollow)scene.moveLook=null;
  const point=projection.forward(scene.x,scene.y);
  scene.placeCamera(point.x,point.y,scene.scale/axis.x);
  if(scene.fieldCameraOwner==='encounter-entry')encounter.commitGroupEntry(scene,e);
  inserts?.checkpoint(scene);
}
