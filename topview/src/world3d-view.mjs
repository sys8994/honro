import {createCutsceneArt,loadCutsceneGate,withdrawalGateId} from './cutscene-art.mjs';
import {THREE} from '../characters/world-api.mjs';
import {buildWorldTerrain} from './world3d-terrain.mjs';
import {buildWorldProps} from './world3d-props.mjs';
import {loadWorldActors} from './world3d-actors.mjs';
import {fieldZoom} from './perspective.mjs';
import {activeTargets} from './field-signals.mjs';
import {actorBody} from './body.mjs';
import {drawWorldOverlay, WorldMarks, worldAimPreview} from './world3d-overlay.mjs';
import {WorldBattleDiagnostics} from './world3d-debug.mjs';
import {worldLight} from './world3d-light.mjs';
import {previewView} from './world3d-skill-preview-view.mjs';
import {CameraImpacts} from './world3d-camera-impact.mjs';
import {WorldProjectiles} from './world3d-projectiles.mjs';
import {artQLanternSocket,bridgeLantern} from './world3d-artq-light.mjs';
import {addAct1Connectors} from './world3d-connector-trim.mjs';
import {dressShrine} from './world3d-artq-shrine.mjs';
import {terrainArt} from './world3d-surface-art.mjs';
import {buildWorldEnvironment} from './world3d-environment.mjs';
import {objectArt} from './world3d-object-art.mjs';
import {loadFlightModels} from './world3d-vfx-models.mjs';

const mapPixelsPerMeter=40;
const fov=38;
const rad=Math.PI/180;
const defaultPitch=44*rad;
const clamp=THREE.MathUtils.clamp;
const artilleryFov=50;
const swapAxes=p=>({x:p.x,y:p.z,z:p.y});

export async function world3dScene(Base,{base,map,field,projection,packet,spatial}) {
  const world=new THREE.Scene();
  const landscape=new THREE.Group(),props=new THREE.Group();
  world.add(landscape,props);
  const query=new URLSearchParams(location.search);
  const art=terrainArt(query);
  const finish=objectArt(query);
  const terrain=buildWorldTerrain(map,packet,landscape,art,spatial);
  const gate=loadCutsceneGate(base,map);
  const [propsReport,actorLibrary,projectileModels,gateModel]=await Promise.all([
    gate.then(model=>buildWorldProps(map,props,terrain,finish,model&&withdrawalGateId)),loadWorldActors(base,finish,undefined,map.meta.stage),
    query.get('vfx')==='0'?null:loadFlightModels().catch(error=>{
      console.warn('Full 3D projectile models unavailable',error);return null;
    }),gate,terrain.ready,
  ]);
  const styles=map.meta.map3?Object.fromEntries(packet.connectors.map(link=>[link.id,link.finish??'off'])):undefined;
  const trim=packet.collision&&(styles||art?.materialFinish)
    ?addAct1Connectors({THREE,scene:landscape,map,packet,terrain,styles}):null;
  if(trim)await trim.ready;
  let environment;
  if(art?.scatter&&!map.meta.map3){
    const decoration=new THREE.Group();
    decoration.name='Terrain decoration';
    environment=buildWorldEnvironment(map,packet,propsReport,decoration,art.quality);
    world.add(decoration);
  }
  if(query.get('artq')!=='0'&&query.get('artqProps')!=='0'&&query.get('artqShrine')!=='0'){
    dressShrine(world,propsReport.placed);
  }
  const review=location.pathname.endsWith('/world3d.html');
  const showSamples=review&&query.has('art5')&&query.get('art5')!=='0';
  const showLantern=query.get('artq')!=='0'&&query.get('artqLamp')!=='0';
  const previewModule=showSamples?await import('./world3d-art5-preview.mjs'):null;
  const art5Preview=showSamples?await previewModule.prepareArt5Preview(query,{map,terrain,packet,propsReport}):null;
  const artLamp=showLantern?bridgeLantern(world,artQLanternSocket(review?query:new URLSearchParams(),{propsReport}),
    query.get('artqLamp'),!!art5Preview):null;
  const screen=document.createElement('canvas');
  const gl=screen.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'});
  if(!gl)throw Error('연목 3D 검토판을 시작하려면 WebGL 2가 필요합니다.');
  const renderer=new THREE.WebGLRenderer({canvas:screen,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0x000000,0);
  renderer.setPixelRatio(1);
  const lighting=worldLight(world,renderer,landscape,props,artLamp);
  screen.className='tv-world3d';
  screen.setAttribute('aria-hidden','true');
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const device=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
  const ground=terrain.ground;
  const aimSurfaces=[...ground,...terrain.water];
  const unitOccluders=[...ground,...terrain.occlusion];
  const camera=new THREE.PerspectiveCamera(fov,1,.08,200);
  const aim=new THREE.Vector3(),projected=new THREE.Vector3(),local=new THREE.Vector3();
  const combatPoint=new THREE.Vector3();
  const ndc=new THREE.Vector2(),caster=new THREE.Raycaster(),hitPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  let mounted;
  function toScreen(point,w,h,k,distance) {
    projected.copy(point).project(camera);
    const depth=-local.copy(point).applyMatrix4(camera.matrixWorldInverse).z;
    return {x:(1+projected.x)*w/2,y:(1-projected.y)*h/2,scale:k*distance/Math.max(.1,depth),depth};
  }
  function setView(cx,cy,zoom,w,h,yaw,pitch,focusZ) {
    const focus=projection.inverse(cx,cy);
    aim.copy(terrain.position(focus.x,focus.y));
    if(Number.isFinite(focusZ))aim.y=focusZ;
    const distance=h/(2*Math.tan(fov*Math.PI/360)*zoom*mapPixelsPerMeter);
    camera.fov=fov;
    camera.aspect=w/h;
    let arm=distance;
    const place=()=>{
      const run=Math.cos(pitch)*arm;
      camera.position.set(aim.x+Math.sin(yaw)*run,aim.y+Math.sin(pitch)*arm,aim.z+Math.cos(yaw)*run);
    };
    place();
    // Keep the near plane above the physical surface at the camera, while a
    // ridge between the viewer and the focus still occludes the battlefield.
    for(let i=0;i<12;i++){
      const {x,y,z}=camera.position,floor=spatial?.support(x,z);
      if(!floor||y>=floor.z+.35)break;
      if(pitch<80*rad)pitch=Math.min(80*rad,pitch+5*rad);
      else arm+=(floor.z+.35-y)/Math.sin(pitch)+.05;
      place();
    }
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return {distance:arm,pitch};
  }
  function artilleryPosition(foot,yaw,arm) {
    const collision=spatial.collision;
    const start={x:foot.x,y:foot.y,z:foot.z+1.35};
    const dx=Math.sin(yaw)*arm+Math.cos(yaw)*.23;
    const dy=Math.cos(yaw)*arm-Math.sin(yaw)*.23;
    const [left,top,right,bottom]=collision.bounds;
    const tx=dx>0?(right-.25-start.x)/dx:dx<0?(left+.25-start.x)/dx:Infinity;
    const ty=dy>0?(bottom-.25-start.y)/dy:dy<0?(top+.25-start.y)/dy:Infinity;
    const limit=Math.min(1,tx,ty);
    if(limit*arm<1.45)return null;
    const rise=1.45*Math.min(1,arm/5);
    const end={x:start.x+dx*limit,y:start.y+dy*limit,z:start.z+rise*limit};
    const hit=collision.sweep(start,end,.26);
    const t=hit?Math.max(0,hit.t-.03):1;
    if(t*limit*arm<1.45)return null;
    return new THREE.Vector3(start.x+dx*limit*t,start.z+rise*limit*t,start.y+dy*limit*t);
  }
  function screenRay(x,y,w,h) {
    ndc.set(x/w*2-1,1-y/h*2);
    caster.setFromCamera(ndc,camera);
    return caster.ray;
  }
  function surfacePoint(x,y,w,h,height=0) {
    const ray=screenRay(x,y,w,h);
    ray.origin.y-=height/mapPixelsPerMeter;
    return caster.intersectObjects(aimSurfaces,false)[0]?.point;
  }
  function planePoint(x,y,w,h,height) {
    hitPlane.constant=-height;
    return screenRay(x,y,w,h).intersectPlane(hitPlane,new THREE.Vector3());
  }
  function fieldHit(x,y,w,h){
    if(x<0||y<0||x>=w||y>=h)return null;
    const {origin,direction}=screenRay(x,y,w,h);
    const start={x:origin.x,y:origin.z,z:origin.y};
    const end={x:start.x+direction.x*camera.far,y:start.y+direction.z*camera.far,z:start.z+direction.y*camera.far};
    return spatial.collision.sweep(start,end);
  }
  function fieldLanding(x,y,w,h){
    const hit=fieldHit(x,y,w,h);
    if(hit?.landable)return hit;
    if(hit?.kind!=='riser')return null;
    // Exactly at a stair lip, the ray approaches the riser more directly
    // than the tread. Accept the tread only if it meets that same point.
    const p=hit.point;
    const tread=spatial.support(p.x,p.y,p.z+.001,t=>t.landable&&t.id===hit.id);
    return tread&&Math.abs(tread.z-p.z)<.001?{...tread,point:tread}:null;
  }

  return class World3dReviewScene extends Base {
    static createSkillPreview(canvas,fixture){
      return previewView(canvas,{packet,spatial,terrain,projection,actorLibrary,projectileModels,polished:query.get('vfx4')!=='0',growth:query.get('vfx5')!=='0'},fixture);
    }
    constructor(canvas){
      super(canvas);
      mounted?.releaseWorld();
      mounted=this;
      this.world3d=true;
      this.viewYaw=0;this.viewPitch=defaultPitch;
      this.artilleryView=false;
      this.artilleryVisible=false;
      this.artilleryArm=5;
      this.actorGroup=new THREE.Group();
      world.add(this.actorGroup);
      this.actors3d=actorLibrary.create(this.actorGroup,terrain,projection);
      this.marks3d=new WorldMarks(world,terrain,spatial);
      if(map.meta.map3)this.cutsceneArt=createCutsceneArt(world,map,terrain,propsReport.placed,gateModel);
      this.diagnostics=new WorldBattleDiagnostics(world,packet);
      this.projectiles3d=new WorldProjectiles(world,spatial,terrain.scale,projectileModels,
        query.get('artq')!=='0'&&query.get('artqFx')!=='legacy',query.get('impact')!=='baseline',query.get('vfx3')!=='0',query.get('vfx4')!=='0',query.get('vfx5')!=='0');
      if(art5Preview)this.art5Preview=art5Preview(world);
      this.cameraImpacts=query.get('shake')==='0'?null:new CameraImpacts(query.get('vfx5')!=='0');
      this.worldStats={device};
      const host=canvas.parentElement;
      host.classList.add('tv-world3d-view');
      canvas.before(screen);
      this.art5Preview?.attach(host,()=>{
        const {x,y}=this.art5Preview.focus;
        this.centerAt(x,y,true);
        this.manual=true;
        this.placeCamera(this.cx,this.cy,1.7);
      });
      // The native app replaces its battle subtree when retrying, resting or leaving.
      this.worldObserver=new MutationObserver(()=>{if(!canvas.isConnected)this.releaseWorld();});
      this.worldObserver.observe(host.closest('.battle').parentElement,{childList:true,subtree:true});
    }
    releaseWorld(){
      if(this.worldReleased)return;
      this.worldReleased=true;
      this.worldObserver?.disconnect();
      this.cameraImpacts?.cancel();
      this.marks3d?.dispose();
      this.cutsceneArt?.dispose();
      this.diagnostics?.dispose();
      this.projectiles3d?.dispose();
      this.actors3d?.dispose();
      this.art5Preview?.dispose();
      this.actorGroup?.removeFromParent();
      if(mounted===this){screen.remove();mounted=null;}
    }
    recordActorMotion(ev){this.actors3d.recordMotion(this,ev);}
    event(ev){
      if(ev.type==='fx'&&this.projectiles3d&&!(ev.damage>0&&ev.targetId)){
        let worldEvent=ev;
        if(ev.name==='lightningBolt'&&!ev.xyz2&&ev.targetId){
          const engine=this.lastEngine,unit=engine?.unit(ev.targetId),foot=unit&&engine.actorWorld?.(unit);
          if(foot){
            const head={...foot,z:foot.z+actorBody(unit).size/mapPixelsPerMeter};
            const sky={...head,z:head.z+5.7};
            const ceiling=spatial?.collision.sweep({...head,z:head.z+.04},sky,0);
            worldEvent={...ev,xyz:ceiling??sky,xyz2:head};
          }
        }
        this.cameraImpacts?.record(worldEvent,this.lastEngine?.b);
        if(worldEvent.name==='worldLanding'||this.projectiles3d.record(worldEvent,this.lastEngine))return;
      }
      super.event(ev);
      if(ev.type==='fx'&&ev.name==='text'&&ev.xyz){
        const fx=this.arcFx?.fxs?.at(-1);
        if(fx?.kind==='text')fx.xyz=ev.xyz;
      }
    }
    get strength(){return 0;}
    get authoredCamera(){return !!(this.cutscene||this.storyFrame||this.storyFrozen||this.storyTween&&!this.storyTween.released);}
    storyRelease(camera,duration){
      if(!camera?.cutscene)return super.storyRelease(camera,duration);
      // The intervening actor turns took place behind Story's input lock.
      // Rebind the saved view to this renderer's current Camera owner.
      const live=globalThis.HonroAttackCamera?.snapshot(this);
      super.storyRelease({...camera,cameraToken:live?.cameraToken,cameraIntent:live?.cameraIntent},duration);
      if(this.storyTween?.released)this.storyTween.cutscene=true;
    }
    get priorityCamera(){
      return this.authoredCamera||this.storyTween||this.goalFocus||globalThis.HonroReinforcementCamera?.active(this);
    }
    restoreTacticalCamera(){
      if(!this.tacticalReturn||!this.lastEngine?.canAct()||this.priorityCamera)return;
      const {cx,cy,zoom,manual}=this.tacticalReturn;
      this.tacticalReturn=null;
      this.placeCamera(cx,cy,zoom);
      if(manual)globalThis.HonroAttackCamera?.manual(this);
      else if(this.manual)globalThis.HonroAttackCamera?.resume(this);
    }
    setArtilleryView(enabled,recenter=false){
      if(recenter)this.tacticalReturn=null;
      if(this.artilleryView===enabled)return;
      this.artilleryView=enabled;
      if(enabled){
        this.tacticalReturn??={cx:this.cx,cy:this.cy,zoom:this.zoomLevel,manual:this.manual};
        this.artilleryYaw=undefined;
        this.artilleryPitch=undefined;
        this.artilleryHeading=undefined;
        this.artilleryObserver=null;
      }else if(!this.artilleryLaunchTime)this.restoreTacticalCamera();
    }
    alignArtillery(){this.artilleryObserver=null;}
    updateArtilleryCamera(e,dt){
      const priority=this.priorityCamera,wasVisible=this.artilleryVisible;
      const wasTransitioning=!!this.artilleryTransition;
      if(!this.artilleryView&&!wasVisible&&!wasTransitioning){
        this.artilleryLaunchTime=0;
        this.artilleryBlocked=false;
        return;
      }
      const ready=e.canAct(),owner=e.active;
      const launch=e.b.side===0&&e.b.projectiles.some(p=>p.owner===owner?.id&&!p.child);
      if(ready)this.artilleryLaunchTime=0;
      else this.artilleryLaunchTime=(this.artilleryLaunchTime??0)+dt;
      // Keep the launch in the chosen view. The existing field camera then
      // follows the projectile and the result through the review window.
      const launching=wasVisible&&launch&&this.artilleryLaunchTime<.24;
      const canUse=this.artilleryView&&!priority&&owner?.side===0&&(ready||launching);
      let pose=null;
      if(canUse){
        const foot=e.actorWorld(owner);
        const heading=owner.angle*rad-Math.PI/2;
        if(this.artilleryActor!==owner.id){
          this.artilleryActor=owner.id;
          this.artilleryYaw=heading;
          this.artilleryHeading=heading;
          this.artilleryObserver=null;
        }
        const yaw=this.artilleryObserver?.yaw??(this.artilleryAiming&&ready?heading:this.artilleryHeading??heading);
        const amount=this.reducedMotion.matches?1:Math.min(1,dt*16);
        const from=this.artilleryYaw??yaw,difference=yaw-from;
        this.artilleryYaw=from+Math.atan2(Math.sin(difference),Math.cos(difference))*amount;
        if(!this.artilleryObserver&&(this.artilleryAiming&&ready||this.artilleryHeading===undefined)){
          this.artilleryHeading=heading;
        }
        const position=foot&&artilleryPosition(foot,this.artilleryYaw,this.artilleryArm);
        if(position){
          const footPitch=Math.atan2(position.y-foot.z,Math.hypot(position.x-foot.x,position.z-foot.y));
          const aimPitch=clamp(13-(this.artilleryElevation??0)*.17,-5,22)*rad;
          const pitch=this.artilleryObserver?.pitch??Math.max(aimPitch,footPitch-23*rad);
          this.artilleryPitch=THREE.MathUtils.lerp(this.artilleryPitch??pitch,pitch,amount);
          pose={position,yaw:this.artilleryYaw,pitch:this.artilleryPitch,elevation:foot.z};
        }
      }
      this.artilleryPose=pose;
      this.artilleryVisible=!!pose;
      this.artilleryBlocked=!!(canUse&&!pose);
      if(priority||this.reducedMotion.matches)this.artilleryTransition=null;
      else if(this.artilleryVisible!==wasVisible&&this.artilleryDisplay){
        const {position,rotation,fov}=this.artilleryDisplay;
        this.artilleryTransition={position:position.clone(),rotation:rotation.clone(),fov,age:0};
      }
      if(this.artilleryTransition){
        this.artilleryTransition.age+=dt;
        if(this.artilleryTransition.age>=.30)this.artilleryTransition=null;
      }
      if(pose||wasVisible||wasTransitioning)this.lens=null;
    }
    orbitCamera(dx,dy){
      globalThis.HonroReinforcementCamera.cancel(this,true);
      if(this.artilleryView&&!this.priorityCamera&&this.lastEngine?.canAct()){
        const yaw=this.artilleryObserver?.yaw??this.artilleryYaw??0;
        const pitch=this.artilleryObserver?.pitch??this.artilleryPitch??0;
        this.artilleryObserver={yaw:yaw-dx*.36*rad,pitch:clamp(pitch+dy*.28*rad,-55*rad,75*rad)};
        return;
      }
      this.viewYaw=THREE.MathUtils.euclideanModulo(this.viewYaw-dx*.36*rad,2*Math.PI);
      this.viewPitch=clamp(this.viewPitch+dy*.28*rad,25*rad,80*rad);
    }
    resetCameraAngle(){
      globalThis.HonroReinforcementCamera.cancel(this);
      if(this.artilleryView){
        this.alignArtillery();
        const actor=this.lastEngine?.active;
        if(actor)this.artilleryHeading=actor.angle*rad-Math.PI/2;
        return;
      }
      this.viewYaw=0;this.viewPitch=defaultPitch;
    }
    cameraLimits(x,y,want=this.zoomLevel){
      const view=this.viewport??this.size();
      const limit=fieldZoom(view.w,view.h);
      // Preserve the last valid lens when restored or authored framing has
      // an incomplete center. Both interpolation and picking need a finite pose.
      if(!Number.isFinite(x))x=Number.isFinite(this.cx)?this.cx:field.width/2;
      if(!Number.isFinite(y))y=Number.isFinite(this.cy)?this.cy:field.height/2;
      if(!Number.isFinite(want))want=Number.isFinite(this.zoomLevel)?this.zoomLevel:limit.normal;
      const zoom=THREE.MathUtils.clamp(want,limit.min,limit.max);
      return {x:THREE.MathUtils.clamp(x,0,field.width),y:THREE.MathUtils.clamp(y,0,field.height),zoom};
    }
    currentLens(){
      const {w,h}=this.viewport??this.size(),k=this.zoomLevel;
      const cx=this.cx??field.width/2,cy=this.cy??field.height/2;
      const fixed=this.authoredCamera||globalThis.HonroReinforcementCamera?.active(this);
      const viewYaw=fixed?0:this.viewYaw,requestedPitch=fixed?defaultPitch:this.viewPitch;
      const current=this.lens,focusZ=this.cutscene?.focusZ;
      if(current&&current.cx===cx&&current.cy===cy&&current.k===k&&current.w===w&&current.h===h&&
         current.viewYaw===viewYaw&&current.requestedPitch===requestedPitch&&current.focusZ===focusZ)return current;
      let {distance,pitch}=setView(cx,cy,k,w,h,viewYaw,requestedPitch,focusZ);
      let yaw=viewYaw;
      const pose=this.artilleryPose,transition=this.artilleryTransition;
      const elevation=pose?.elevation??aim.y;
      if(pose||transition){
        if(pose){
          camera.position.copy(pose.position);
          const run=Math.cos(pose.pitch);
          camera.lookAt(aim.set(
            pose.position.x-Math.sin(pose.yaw)*run,
            pose.position.y-Math.sin(pose.pitch),
            pose.position.z-Math.cos(pose.yaw)*run));
          camera.fov=artilleryFov;
        }
        if(transition){
          const t=transition.age/.30,mix=t*t*(3-2*t);
          const end=camera.position.clone(),start=transition.position;
          const next=camera.position.copy(start).lerp(end,mix);
          // A straight blend across a wall or ceiling cannot display a safe
          // intermediate view. Use the already validated destination pose.
          if(spatial.collision.sweep(swapAxes(end),swapAxes(next),.20)){
            camera.position.copy(end);
            this.artilleryTransition=null;
          }else{
            camera.quaternion.slerp(transition.rotation,1-mix);
            camera.fov=THREE.MathUtils.lerp(transition.fov,camera.fov,mix);
          }
        }
        distance=h/(2*Math.tan(camera.fov*rad/2)*k*mapPixelsPerMeter);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        camera.getWorldDirection(local);
        yaw=Math.atan2(-local.x,-local.z);
        pitch=Math.asin(clamp(-local.y,-1,1));
      }
      this.artilleryDisplay??={position:new THREE.Vector3(),rotation:new THREE.Quaternion(),fov};
      this.artilleryDisplay.position.copy(camera.position);
      this.artilleryDisplay.rotation.copy(camera.quaternion);
      this.artilleryDisplay.fov=camera.fov;
      const screen=(x,y)=>{
        const p=projection.inverse(x,y);
        const at=toScreen(terrain.position(p.x,p.y),w,h,k,distance);
        // Behind-camera objectives still indicate their direction at the near edge.
        return at.depth>.08?at:{...at,x:w/2+Math.sign(local.x)*w/2,y:h+32};
      };
      const corners=[[0,0],[w,0],[w,h],[0,h]].flatMap(([x,y])=>{
        const p=planePoint(x,y,w,h,elevation)??(pose&&screenRay(x,y,w,h).at(camera.far*.5,new THREE.Vector3()));
        if(!p)return [];
        // Reproject each corner against the surface under its horizontal
        // footprint. Off-map rays keep the focus plane for minimap clipping.
        const floor=spatial.elevated&&spatial.support(p.x,p.z,Infinity,t=>t.landable||t.kind==='water');
        const contact=floor&&planePoint(x,y,w,h,floor.z);
        const q=terrain.legacy(contact||p);
        return [projection.forward(q.x,q.y)];
      });
      return this.lens={cx,cy,k,w,h,screen,corners,distance,elevation,yaw,viewYaw,requestedPitch,pitch,focusZ,opticalX:w/2};
    }
    translateView(dx,dz){
      const expected={x:aim.x+dx,y:aim.z+dz,z:aim.y};
      const q=spatial.toLegacy(expected);
      const at=projection.forward(q.x,q.y);
      this.placeCamera(at.x,at.y);
    }
    panScreen(from,to){
      if(this.artilleryView&&this.lastEngine?.canAct())return;
      const {w,h,elevation}=this.currentLens();
      const a=planePoint(from.x,from.y,w,h,elevation),b=planePoint(to.x,to.y,w,h,elevation);
      if(!a||!b)return;
      globalThis.HonroReinforcementCamera.cancel(this,true);
      this.translateView(a.x-b.x,a.z-b.z);
    }
    zoom(f,x,y,gesture=false){
      if(this.artilleryView&&!this.priorityCamera&&this.lastEngine?.canAct()){
        this.artilleryArm=clamp(this.artilleryArm/f,3,8);
        return;
      }
      const {w,h,elevation}=this.currentLens();
      const anchor=surfacePoint(x,y,w,h)??planePoint(x,y,w,h,elevation);
      globalThis.HonroReinforcementCamera.cancel(this,gesture);
      this.placeCamera(this.cx,this.cy,this.zoomLevel*f);
      if(!anchor)return;
      for(let i=0;i<2;i++){
        this.currentLens();
        const next=planePoint(x,y,w,h,anchor.y);
        if(!next||Math.hypot(anchor.x-next.x,anchor.z-next.z)<.002)break;
        this.translateView(anchor.x-next.x,anchor.z-next.z);
      }
    }
    screenPoint(x,y,height=0){
      const {w,h,k,distance}=this.currentLens();
      return toScreen(terrain.position(x,y,height/mapPixelsPerMeter),w,h,k,distance);
    }
    pointXYZ(x,y,height=0){
      if(spatial)return spatial.toWorld(x,y,height/mapPixelsPerMeter);
      const p=terrain.position(x,y,height/mapPixelsPerMeter,combatPoint);
      return {x:p.x,y:p.z,z:p.y};
    }
    screenXYZ(point){
      const {w,h,k,distance}=this.currentLens();
      return toScreen(combatPoint.set(point.x,point.z,point.y),w,h,k,distance);
    }
    damageNumberAnchor(u,ev){
      const at=u&&this.lastEngine?.actorWorld?.(u);
      const point=at?this.screenXYZ({...at,z:at.z+(actorBody(u).size+4)/mapPixelsPerMeter}):
        ev.xyz?this.screenXYZ(ev.xyz):super.damageNumberAnchor(u,ev);
      return point.depth<=.08?{x:-1000,y:-1000}:point;
    }
    world(x,y,height=0){
      const {w,h}=this.currentLens();
      if(!height&&spatial.elevated){
        const floor=fieldLanding(x,y,w,h);
        if(floor)return spatial.toLegacy(floor.point,floor);
      }
      const hit=surfacePoint(x,y,w,h,height);
      return hit?terrain.legacy(hit):null;
    }
    aimTarget(x,y){
      const {w,h}=this.currentLens();
      return fieldHit(x,y,w,h)?.point??null;
    }
    moveTarget(x,y){
      const {w,h}=this.currentLens();
      const hit=fieldLanding(x,y,w,h);
      return hit?spatial.toLegacy(hit.point,hit):null;
    }
    directionProjection(u,height=0){
      if(this.artilleryVisible){
        this.currentLens();
        camera.getWorldDirection(local);
        const length=Math.hypot(local.x,local.z)||1;
        const x=local.x/length,y=local.z/length;
        return {forward:(dx,dy)=>({x:-y*dx+x*dy,y:-x*dx-y*dy}),
          inverse:(sx,sy)=>({x:-y*sx-x*sy,y:x*sx-y*sy})};
      }
      const x=u.x,y=u.y-u.h*.5,step=8;
      const root=this.lastEngine?.actorWorld?.(u);
      let q=root?{...root,z:root.z+height/mapPixelsPerMeter}:this.pointXYZ(x,y,height);
      const unit=spatial?step/spatial.scale:0;
      let p=this.screenXYZ(q);
      // An actor can be behind a manually panned or rotated camera. Use the
      // camera's tangent at the focus for controls until the actor is visible.
      if(p.depth<.25){
        q={x:aim.x,y:aim.z,z:aim.y};p=this.screenXYZ(q);
      }
      const a=this.screenXYZ({...q,x:q.x+unit}),b=this.screenXYZ({...q,y:q.y+unit});
      const xx=(a.x-p.x)/step,xy=(a.y-p.y)/step,yx=(b.x-p.x)/step,yy=(b.y-p.y)/step;
      const det=xx*yy-xy*yx;
      if(Math.abs(det)<1e-5){
        const {yaw,pitch}=this.currentLens(),cos=Math.cos(yaw),sin=Math.sin(yaw),grade=Math.sin(pitch);
        return {forward:(x,y)=>({x:cos*x-sin*y,y:grade*(sin*x+cos*y)}),
          inverse:(x,y)=>({x:cos*x+sin*y/grade,y:-sin*x+cos*y/grade})};
      }
      return {forward:(x,y)=>({x:xx*x+yx*y,y:xy*x+yy*y}),inverse:(x,y)=>({x:(yy*x-yx*y)/det,y:(xx*y-xy*x)/det})};
    }
    frameCutscene(points,maxZoom,focusHeight){
      const {w,h}=this.viewport??this.size();
      const bounds=points.flatMap(({u,world:p})=>{
        if(!p)return [];
        const radius=u?Math.max(.4,actorBody(u).rx/mapPixelsPerMeter):.38;
        const height=u?Math.max(1.65,actorBody(u).size/mapPixelsPerMeter):.7;
        return [-radius,radius].flatMap(dx=>[0,height].map(dz=>
          new THREE.Vector3(p.x+dx,p.z+dz,p.y)));
      });
      if(!bounds.length)return null;
      const box=new THREE.Box3().setFromPoints(bounds);
      const mid=box.getCenter(new THREE.Vector3());
      const base=terrain.legacy(mid),at=projection.forward(base.x,base.y);
      let view=this.cameraLimits(at.x,at.y,maxZoom);
      const z=focusHeight?mid.y:undefined;
      for(let i=0;i<8;i++){
        const {distance}=setView(view.x,view.y,view.zoom,w,h,0,defaultPitch,z);
        const sample=bounds.map(p=>toScreen(p,w,h,view.zoom,distance));
        const left=Math.min(...sample.map(p=>p.x)),right=Math.max(...sample.map(p=>p.x));
        const top=Math.min(...sample.map(p=>p.y)),bottom=Math.max(...sample.map(p=>p.y));
        const dx=(left+right)/2-w*.5,dy=(top+bottom)/2-h*.42;
        if(left>=w*.07&&right<=w*.93&&top>=h*.09&&bottom<=h*.72&&Math.abs(dx)<w*.05&&Math.abs(dy)<h*.07&&sample.every(p=>p.depth>.1))break;
        const point=planePoint(w/2+dx,h/2+dy,w,h,aim.y);
        const p=point&&terrain.legacy(point),next=p&&projection.forward(p.x,p.y);
        if(!next||sample.some(p=>p.depth<=.1))view=this.cameraLimits(view.x,view.y,view.zoom*.78);
        else view=this.cameraLimits(next.x,next.y,(right-left>w*.85||bottom-top>h*.62)?view.zoom*.85:view.zoom);
      }
      this.lens=null;
      return {...view,z};
    }
    frameStorySubjects(box,rect,reinforcement,maxScale){
      const {w,h}=this.viewport??this.size(),axis=projection.forward(1,1);
      const a=projection.forward(box.x,box.y),b=projection.forward(box.right,box.bottom);
      const width=Math.max(b.x-a.x,reinforcement?1200*axis.x:1),height=Math.max(1,b.y-a.y);
      let k=Math.min(maxScale/axis.x,rect.w/width,rect.h/height)*.87;
      const focus={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      let v=this.cameraLimits(focus.x,focus.y,k);
      for(let i=0;i<3;i++){
        const {distance}=setView(v.x,v.y,v.zoom,w,h,0,defaultPitch);
        const point=(x,y)=>{
          const p=projection.inverse(x,y);
          return toScreen(terrain.position(p.x,p.y),w,h,v.zoom,distance);
        };
        const samples=[point(a.x,a.y),point(b.x,a.y),point(a.x,b.y),point(b.x,b.y)];
        const mid=point(focus.x,focus.y);
        if(i===0){
          const x=w/2+mid.x-(rect.x+rect.w/2),y=h/2+mid.y-(rect.y+rect.h/2);
          const ground=surfacePoint(x,y,w,h)??planePoint(x,y,w,h,aim.y);
          if(ground){
            const p=terrain.legacy(ground),at=projection.forward(p.x,p.y);
            v=this.cameraLimits(at.x,at.y,v.zoom);
          }
          continue;
        }
        if(samples.every(p=>p.x>=rect.x&&p.x<=rect.x+rect.w&&p.y>=rect.y&&p.y<=rect.y+rect.h))break;
        k*=.85;v=this.cameraLimits(v.x,v.y,k);
      }
      this.lens=null;
      return {camera:{...projection.inverse(v.x,v.y),scale:v.zoom*axis.x},
        boundary:{overscanX:false,overscanY:false}};
    }
    pickScreenUnit(point){
      if(!this.actors3d)return null;
      const {w,h}=this.currentLens();
      if(point.x<0||point.y<0||point.x>=w||point.y>=h)return null;
      const ray=screenRay(point.x,point.y,w,h);
      const unit=this.actors3d.pick(ray,Infinity);
      if(!unit)return null;
      const land=caster.intersectObjects(unitOccluders,false)[0]?.distance??Infinity;
      const scenery=caster.intersectObject(props,true)[0]?.distance??Infinity;
      return this.actors3d.pick(ray,Math.min(land,scenery));
    }
    render(e,dt,selected,power,charging,effectDt=dt,paused=false){
      this.prepareFrame(e,dt,paused);
      if(!this.artilleryView)this.restoreTacticalCamera();
      this.updateArtilleryCamera(e,dt);
      const lens=this.currentLens(),ui=this.ctx,{d}=this.viewport;
      const {w,h}=lens,pixelRatio=Math.min(1.45,d,Math.max(1,Math.sqrt(1750000/(w*h))));
      if(renderer.domElement.width!==Math.floor(w*pixelRatio)||renderer.domElement.height!==Math.floor(h*pixelRatio)){
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(w,h,false);
      }
      const start=performance.now();
      const time=this.reducedMotion.matches?0:this.time;
      this.activeTargets=activeTargets(this,e);
      const C=globalThis.HONRO_CORE,skill=C.SKILLS[selected];
      e.inspectWorldImpact=!!this.viewOptions?.debugWorldImpact;
      const beforeGuide=performance.now();
      const prediction=worldAimPreview(this,e,skill,power,charging);
      const afterGuide=performance.now();
      const actors=this.actors3d.update(e,paused?0:dt,charging,this.time,this,camera,prediction?.affected);
      this.visibleActors=[...actors.values()];
      this.cutsceneArt?.update(this,e);
      this.hoverUnitId=this.mousePoint&&!this.uiBlocked?.()?this.pickScreenUnit(this.mousePoint)?.id:null;
      const cursor=this.hoverUnitId?'pointer':'';
      if(this.canvas.style.cursor!==cursor)this.canvas.style.cursor=cursor;
      this.marks3d.update(this,e,actors,time);
      this.diagnostics.update(e,prediction,this.viewOptions);
      const beforeProjectiles=performance.now();
      this.projectiles3d.update(e,prediction,C.CLASSES[e.active?.cls]?.color??'#ddd7bf',effectDt,time,skill,this.reducedMotion.matches,camera,this.actors3d.entries);
      const projectileVisualMs=performance.now()-beforeProjectiles;
      const waterfallTime=!this.reducedMotion.matches&&e.b.honroStage===5?time+(this.cutscene?.clock??0):time;
      terrain.update(waterfallTime,!!e.b.honroState?.waterfallSight);
      this.art5Preview?.update(camera,paused?0:dt,this.reducedMotion.matches);
      this.cameraImpacts?.bind(e.b);
      const blocked=this.reducedMotion.matches||paused||charging||this.authoredCamera||
        globalThis.HonroReinforcementCamera?.active(this)||this.shakeInput?.()||this.uiBlocked?.();
      const offset=this.cameraImpacts?.sample(dt,lens,p=>this.screenXYZ(p),blocked);
      const grid=camera.projectionMatrix.elements,shift=offset&&(offset.x||offset.y);
      const x0=grid[8],y0=grid[9];
      let renderMs;
      try{
        // An off-axis projection shifts the world and its canvas labels in
        // CSS pixels. Viewpoint, zoom, picking and the HUD keep their basis.
        if(shift){grid[8]-=2*offset.x/w;grid[9]+=2*offset.y/h;}
        lighting.render(camera,actors,this.marks3d,this,e.b);
        renderMs=performance.now()-start;
        ui.setTransform(d,0,0,d,0,0);
        ui.clearRect(0,0,w,h);
        drawWorldOverlay(this,e,ui,lens,projection,actors,selected,power,charging,time,effectDt);
      }finally{
        if(shift){grid[8]=x0;grid[9]=y0;}
      }
      this.worldStats={device,elevationRevision:packet.elevationRevision,collisionTriangles:spatial.collision.stats.triangles,...renderer.info.render,...renderer.info.memory,...lighting.stats(),actors:actors.size,
        props:propsReport.instances,propBatches:propsReport.batches,propTriangles:propsReport.triangles,
        propAlphaTriangles:propsReport.alphaTriangles,environment,connectorTrim:trim?.parts,
        guideMs:afterGuide-beforeGuide,projectileVisualMs,flightVfx:this.projectiles3d.stats,
        cameraImpact:offset&&{...offset,starts:this.cameraImpacts.starts},
        width:screen.width,height:screen.height,submitMs:renderMs,frameWorkMs:performance.now()-start};
      this.time+=dt;
    }
  };
}
