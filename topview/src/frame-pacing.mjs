import {graphics} from './graphics-settings.mjs';
export {frameOptions} from './graphics-settings.mjs';

// The title, rest and battle already own their RAFs. Only a successful 3D
// submission spends a deadline. A missed refresh never creates a backlog.
let input=0,visibility=0;
if(typeof window!=='undefined'&&typeof document!=='undefined'){
  const wake=()=>{input++;};
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','wheel','keydown','keyup'])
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
    this.visibility=visibility;
    this.input=input;
  }
  due(now,quiet,ceiling=0,force=false){
    if(this.visibility!==visibility||now<this.last||now-this.last>250)this.reset();
    if(!quiet||this.input!==input||force)this.quietSince=undefined;
    this.input=input;
    const still=quiet&&!force?now-(this.quietSince??=now):0;
    const held=ceiling>0&&ceiling<20,asleep=held||this.settings.idle&&still>=2500;
    const fps=asleep&&!held?20:Math.min(this.settings.fps||Infinity,ceiling||Infinity);
    const period=1000/fps;
    if(period!==this.period){
      // An input or a scripted transition wakes on this very callback.
      this.next=this.last===undefined||this.sleeping&&!asleep?undefined:this.last+period;
      this.period=period;
    }
    this.sleeping=asleep;
    return force||!period||!(now+.5<this.next);
  }
  // The app loop asks before any other work. A refresh that will not be drawn
  // costs nothing then: the next drawn one advances by the whole interval.
  // Whoever is held longer than a frame (asleep, or behind a menu) wakes on input.
  early(now){
    return !!this.period&&this.next!==undefined&&this.visibility===visibility&&
      now>=this.last&&now-this.last<=250&&now+.5<this.next&&!(this.sleeping&&this.input!==input);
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
  const old=clock.pose;
  const {cx,cy,focusHeight,viewYaw,viewPitch,zoomLevel}=scene;
  if(!old||Math.abs(old.cx-cx)>.001||Math.abs(old.cy-cy)>.001||Math.abs(old.focusHeight-focusHeight)>.001||
    old.viewYaw!==viewYaw||old.viewPitch!==viewPitch||old.zoomLevel!==zoomLevel){
    clock.pose={cx,cy,focusHeight,viewYaw,viewPitch,zoomLevel};
    return false;
  }
  // Held aim rests as well, once its lens has come to a stop. `artilleryDisplay`
  // is the lens last shown; a breathing hand moves it by less than this.
  const shown=scene.artilleryDisplay,aiming=!!scene.aimMode?.()||!!scene.directView?.()||!!scene.artilleryView;
  if(aiming){
    const held=clock.lens;
    const still=!!shown&&!!held&&held.position.distanceToSquared(shown.position)<1e-4&&
      held.rotation.angleTo(shown.rotation)<.002&&Math.abs(held.fov-shown.fov)<.01;
    if(shown&&!still)clock.lens={position:shown.position.clone(),rotation:shown.rotation.clone(),fov:shown.fov};
    if(!still)return false;
  }
  return b.side===0&&b.phase==='aim'&&app.canInput()&&!app.done&&!app.dialogue&&!app.sceneEntry&&
    !app.charging&&!app.keys?.size&&!app.spacePress&&!app.firePointer&&
    !scene.shakeInput?.()&&!scene.artilleryTransition&&!scene.artilleryAttack&&!scene.pendingLaunch&&
    !scene.cutscene&&!scene.storyFrame&&!scene.storyTween&&!scene.storyFrozen&&!scene.goalFocus&&
    !scene.priorityCamera&&!scene.editorView&&!scene.groupArrival&&!scene.selectionChanged&&
    !scene.actors3d.pending.size&&!scene.fieldBatch&&!scene.reviewFrame?.effects&&
    !(scene.focusUntil>now)&&!(scene.speakerUntil>now)&&!b.projectiles.length&&
    !globalThis.HonroReinforcementCamera?.active(scene)&&
    !b.units.some(u=>u.moving>0||u.tvPath?.length||u.jumping||u.airborne||u.retreat||u.enemyEffectCast||u.honroMonsterWindup);
}
