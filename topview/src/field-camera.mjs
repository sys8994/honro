// Native story, reinforcement, manual and attack ownership all use world centers.
// Only the final world-to-screen transform and framing of a walking body differ.
import {center} from './terrain.mjs';
import {actorBody,bowPlane} from './body.mjs';

export function followField(scene,e,dt,projection,width,height){
  const {HonroReinforcementCamera:inserts,HonroStoryFraming:story,HonroAttackCamera:attack}=globalThis;
  const b=e.b,active=e.active,now=performance.now(),axis=projection.forward(1,1);
  scene.artilleryTrackingZ=undefined;
  if(scene.cutscene?.camera(scene,e,width,height)){
    if(scene.cutscene.card.reinforcement)inserts?.interrupt(scene);
    return;
  }
  const unit=id=>b.units.find(u=>u.id===id)||b.honroConvoyActors?.find(u=>u.id===id);
  const yaw=!scene.authoredCamera?(scene.viewYaw??0):0;
  const offset=(p,amount)=>({x:p.x-Math.sin(yaw)*amount/axis.y,y:p.y-Math.cos(yaw)*amount/axis.y});
  const actorPoint=u=>offset(center(u),actorBody(u).size*.51);
  if(!scene.storyFrame&&!scene.storyFrozen&&!scene.storyTween&&!inserts?.active(scene))attack?.update(scene,e);
  const before={x:scene.x,y:scene.y,scale:scene.scale};
  const returning=scene.storyTween?.cutscene&&!scene.storyFrozen;
  const inserted=!returning&&inserts?.update(scene,e,width,height,now);
  if(inserted&&attack?.blocksFocus(scene))Object.assign(scene,before);
  if(!inserted){
    if(scene.storyFrame)story?.apply(scene,e,now);
    else if(scene.storyTween){
      const tw=scene.storyTween,u=tw.kind==='unit'&&unit(tw.id);
      const target=u&&!u.dead?{...actorPoint(u),scale:tw.targetScale}:tw.to;
      if(target){
        const raw=scene.reducedMotion.matches?1:Math.max(0,Math.min(1,(now-tw.start)/Math.max(1,tw.duration)));
        const t=raw*raw*(3-2*raw);
        for(const k of ['x','y','scale'])scene[k]=tw.from[k]+(target[k]-tw.from[k])*t;
        if(raw===1&&tw.kind==='static'){
          scene.manual=!!tw.manual;scene.storyTween=null;
          if(returning)attack?.returnedFromStory(scene,e,tw.manual);
        }
      }
    }else if(scene.goalFocus){
      scene.x=scene.goalFocus.x;scene.y=scene.goalFocus.y;
    }else if(!scene.manual&&active){
      const speaker=now<scene.speakerUntil&&unit(scene.speakerId),focus=now<scene.focusUntil&&unit(scene.focusId);
      const tracked=scene.artilleryFocus?.(e);
      const missile=b.projectiles.find(q=>!q.child)||b.projectiles[0];
      const reviewing=b.phase==='review'||b.phase==='ally'&&b.honroState?.allyQueue?.phase==='after'||b.phase==='summon'&&b.summonTurn?.stage==='wait';
      let p,speed;
      if(speaker){p=actorPoint(speaker);speed=6.4;}
      else if(tracked){p=tracked;speed=7;scene.artilleryTrackingZ=tracked.z;}
      else if(missile){p=offset(missile,bowPlane);speed=7;}
      else if(reviewing&&b.reviewFocus){p=b.reviewFocus;speed=7.2;}
      else if(focus){p=actorPoint(focus);speed=6;}
      else{p=actorPoint(active);speed=4.2;}
      const amount=scene.reducedMotion.matches?1:Math.min(1,dt*speed);
      scene.x+=(p.x-scene.x)*amount;scene.y+=(p.y-scene.y)*amount;
    }
  }
  const point=projection.forward(scene.x,scene.y);
  scene.placeCamera(point.x,point.y,scene.scale/axis.x);
  inserts?.checkpoint(scene);
}
