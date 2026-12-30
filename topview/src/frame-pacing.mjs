import {graphics} from './graphics-settings.mjs';
export {frameOptions} from './graphics-settings.mjs';

// The title, rest and battle already own their RAFs. Only a successful 3D
// submission spends a deadline. A missed refresh never creates a backlog.
let input=0,visibility=0;
if(typeof window!=='undefined'&&typeof document!=='undefined'){
  const wake=()=>{input++;};
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','wheel','keydown','keyup','resize','change'])
    window.addEventListener(type,wake,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{visibility++;});
}

export class FramePacer {
  constructor(settings=graphics.frames){
    this.settings=settings;
    this.reset();
  }
  reset(){
    this.next=this.last=this.quietSince=this.pose=undefined;
    this.effects=this.visible=this.overlay=this.passive=0;
    this.period=0;
    this.sleeping=false;
    this.held=false;
    this.menuSince=undefined;
    this.coast=false;
    this.visibility=visibility;
    this.input=input;
  }
  // A paused battle has a zero-delta clock. Let the overlay settle, then
  // retain the composited canvas until the menu, viewport or input changes.
  holdMenu(now,paused){
    if(!paused||!this.settings.idle||this.input!==input||this.visibility!==visibility)this.menuSince=undefined;
    this.held=!!(paused&&this.settings.idle&&now-(this.menuSince??=now)>=500);
    return this.held;
  }
  due(now,quiet,ceiling=0,force=false){
    if(this.visibility!==visibility||now<this.last||now-this.last>250)this.reset();
    if(!quiet||this.input!==input||force)this.quietSince=undefined;
    this.input=input;
    const still=quiet&&!force?now-(this.quietSince??=now):0;
    const asleep=this.settings.idle&&still>=2500;
    const fps=asleep?(still>=8000?12:15):Math.min(this.settings.fps||Infinity,ceiling||Infinity);
    const period=1000/fps;
    if(period!==this.period){
      // An input or a scripted transition wakes on this very callback.
      this.next=this.last===undefined||this.sleeping&&!asleep?undefined:this.last+period;
      this.period=period;
    }
    this.sleeping=asleep;
    return force||!period||!(now+.5<this.next);
  }
  presented(now){
    this.last=now;
    const {period,next}=this;
    // Carry fractional refreshes (notably 60 on 90 Hz) across submissions.
    this.next=period&&next<=now+.5&&now-next<period-.5?next+period:now+period;
  }
}

// A turn waiting at the tactical controls can still have an incoming camera,
// a walking companion or an effect whose final frame has not been shown.
export function quietBattle(scene,app,b,now){
  const clock=scene.pacer;
  clock.coast=false;
  const old=clock.pose;
  const {cx,cy,focusHeight,viewYaw,viewPitch,zoomLevel}=scene;
  const aiming=!!scene.aimMode?.(),actor=app.engine?.active;
  const direct=!!scene.directView?.(),yaw=actor?.angle,pitch=scene.artilleryElevation,focus=app.tvFirstPerson;
  const eyeYaw=direct&&scene.directYaw?.(),eyePitch=direct&&scene.directPitch?.();
  const changed=!old||Math.abs(old.cx-cx)>.001||Math.abs(old.cy-cy)>.001||Math.abs(old.focusHeight-focusHeight)>.001||
    old.viewYaw!==viewYaw||old.viewPitch!==viewPitch||old.zoomLevel!==zoomLevel||
    old.aiming!==aiming||old.yaw!==yaw||old.pitch!==pitch||old.focus!==focus||old.skill!==app.selected||
    old.eyeYaw!==eyeYaw||old.eyePitch!==eyePitch;
  if(changed)clock.pose={cx,cy,focusHeight,viewYaw,viewPitch,zoomLevel,aiming,yaw,pitch,focus,eyeYaw,eyePitch,skill:app.selected};
  // A settled lens can turn between submissions. HPX and control sampling
  // still run on every tick, including the first tick of a new charge.
  const flow=app.engine?.flow;
  if(flow)return !flow.motion&&flow.rest>1&&!scene.artilleryTransition&&!scene.cutscene&&!scene.storyFrozen&&
    !scene.priorityCamera&&!scene.actors3d.pending.size&&!app.dialogue&&!app.sceneEntry&&!scene.shakeInput?.();
  const ready=b.side===0&&b.phase==='aim'&&app.canInput()&&!app.done&&!app.dialogue&&!app.sceneEntry&&
    !app.charging&&!app.spacePress&&!app.firePointer&&
    !scene.artilleryTransition&&!scene.artilleryAttack&&!scene.pendingLaunch&&
    !scene.cutscene&&!scene.storyFrame&&!scene.storyTween&&!scene.storyFrozen&&!scene.goalFocus&&
    !scene.priorityCamera&&!scene.editorView&&!scene.groupArrival&&!scene.selectionChanged&&
    !scene.actors3d.pending.size&&!scene.fieldBatch&&!scene.reviewFrame?.effects&&
    !(scene.focusUntil>now)&&!(scene.speakerUntil>now)&&!b.projectiles.length&&
    !globalThis.HonroReinforcementCamera?.active(scene)&&
    !b.units.some(u=>u.moving>0||u.tvPath?.length||u.jumping||u.airborne||u.retreat||u.enemyEffectCast||u.honroMonsterWindup);
  clock.coast=!!(ready&&aiming&&scene.artilleryPose&&!scene.artilleryObserver);
  return ready&&!changed&&!app.keys?.size&&!scene.shakeInput?.()&&
    (clock.coast||!aiming&&!direct&&!scene.artilleryView);
}
