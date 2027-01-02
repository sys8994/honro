import {HitStop,blowBeat,blowWeight} from './hit-feel.mjs';
import {brink,cinema,ease,expiry,flightFrame,settle,shotPace} from './shot-cinema.mjs';
import {RESULT,STAND,ShotStory,chooseStand,fitArm,standEye} from './shot-director.mjs';
import {FramePacer,quietBattle} from './frame-pacing.mjs';
import {openRebirth} from './rebirth/index.mjs';
import {createHerd,firstBeasts} from './rebirth/m1/herd.mjs';
import {sceneryMotion} from './world3d-scenery.mjs';
import {openRenderer,worldResources,prepareDraws,reflectMaterial,compileView,pendingLinks,drained} from './world3d-renderer.mjs';
import * as encounterCamera from './encounter-camera.mjs';
import {createCutsceneArt} from './cutscene-art.mjs';
import {THREE} from '../characters/world-api.mjs';
import {worldTerrainSteps} from './world3d-terrain.mjs';
import {gently} from './steps.mjs';
import {buildWorldProps} from './world3d-props.mjs';
import {battleModels,loadWorldActors,savedModels} from './world3d-actors.mjs';
import {fieldZoom,tacticalZoom} from './perspective.mjs';
import {activeTargets,prepareQuestTargets} from './field-signals.mjs';
import {tickQuestFeedback} from './cte/quest-guidance.mjs';
import {actorBody,spriteSize} from './body.mjs';
import {drawWorldOverlay, WorldMarks, worldAimPreview} from './world3d-overlay.mjs';
import {WorldBattleDiagnostics} from './world3d-debug.mjs';
import {worldLight} from './world3d-light.mjs';
import {createRainAmbience,createWaterAmbience,waterEmitter} from './ui2-rest-audio.mjs';
import {placeMapRest} from './rest-layout.mjs';
import {createWorldSky,prepareForestCanopy} from './world3d-sky.mjs';

import {CameraImpacts} from './world3d-camera-impact.mjs';
import {createLand} from './world3d-land.mjs';
import {createCameraCutaway,bodyHidden,tacticalCutawayTarget,layeredCameraFloor,observedLayer,openSky,sightHidden,sightGrazes,structuralTerrain,earthen} from './world3d-camera-cutaway.mjs';
import {WorldProjectiles} from './world3d-projectiles.mjs';
import {artQLanternSocket,bridgeLantern} from './world3d-artq-light.mjs';
import {addAct1Connectors} from './world3d-connector-trim.mjs';
import {dressShrine} from './world3d-artq-shrine.mjs';
import {terrainArt} from './world3d-surface-art.mjs';
import {buildWorldEnvironment} from './world3d-environment.mjs';
import {objectArt} from './world3d-object-art.mjs';
import {loadFlightModels} from './world3d-vfx-models.mjs';
import {controlStyle,flightCamera} from './control-style.mjs';
import {actingFieldUnit,unitAt,artilleryCameraPitch,artilleryFov,cameraSeesBody,defaultArtilleryArm,tacticalActorPoint,tacticalFov as fov,tacticalMapPixelsPerMeter as mapPixelsPerMeter,tacticalPitch} from './tactical-camera.mjs';
import {clearFieldViewport} from './field-viewport.mjs';
import {drawSpiritSight,spiritBlink,drawEyelids} from './world3d-spirit-sight.mjs';
import {trackStance,stanceLook,drawStanceMark} from './stance-presence.mjs';
import {launchBand} from './actor-geometry.mjs';

const rad=Math.PI/180;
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
const defaultPitch=tacticalPitch;
const bendLead=14*Math.PI/180;
const clamp=THREE.MathUtils.clamp;
const guidePaint=new THREE.Color(),guidePale=new THREE.Color('#fffdf0');
const swapAxes=p=>({x:p.x,y:p.z,z:p.y});
const turnToward=(from,to,amount,limit=Infinity)=>{
  const delta=to-from;
  return from+clamp(Math.atan2(Math.sin(delta),Math.cos(delta))*amount,-limit,limit);
};

const cameraEye=(start,yaw,back,side,rise)=>({
  x:start.x+Math.sin(yaw)*back+Math.cos(yaw)*side,
  y:start.y+Math.cos(yaw)*back-Math.sin(yaw)*side,
  z:start.z+rise,
});

// The signed flank is relative to the fixed dialogue axis for both speakers.
export function dialogueEye(first,second,isFirst,flank,back,side){
  const distance=Math.hypot(second.x-first.x,second.y-first.y);
  const dx=(second.x-first.x)/distance,dy=(second.y-first.y)/distance;
  const actor=isFirst?first:second,forward=isFirst?1:-1;
  return {x:actor.x+dx*back*forward-dy*side*flank,
    y:actor.y+dy*back*forward+dx*side*flank};
}

export function cameraArm(e,start,yaw,back,side,rise,minimum) {
  const end=cameraEye(start,yaw,back,side,rise);
  if(!Number.isFinite(end.x+end.y+end.z))return null;
  // Actors and shots obey the field bounds. The camera eye can cross them,
  // but the sweep still respects every actual surface along the arm.
  const hit=e.sweepTerrain(start,end,.26);
  const t=hit?Math.max(0,hit.t-.03):1;
  if(t*back<minimum)return null;
  return new THREE.Vector3(start.x+(end.x-start.x)*t,start.z+rise*t,start.y+(end.y-start.y)*t);
}

// The body as the shoulder lens frames it: 1.35 m under the arm's root to the crown.
const shoulderHidden=(e,start,eye,opened)=>bodyHidden(p=>!!e.sweepTerrain(p,eye,.03),eye,{x:start.x,y:start.y,z:start.z-1.35},1.7,opened);
export function rearArtilleryEye(e,start,yaw,arm=defaultArtilleryArm,shoulder,pitch,opened){
  const side=arm*.20*(shoulder==='left'?-1:1),orbit=arm*Math.sqrt(.96);
  const angle=Number.isFinite(pitch)?pitch:Math.atan2(1.45,arm*.95);
  const back=orbit*Math.cos(angle),rise=orbit*Math.sin(angle);
  const eye=cameraEye(start,yaw,back,side,rise);
  if(!Number.isFinite(eye.x+eye.y+eye.z))return null;
  // Only what really hides the companion is opened, while the lens stays at the selected shoulder.
  return {position:new THREE.Vector3(eye.x,eye.z,eye.y),cutaway:shoulderHidden(e,start,eye,opened)};
}

export const rearArtilleryFov=()=>artilleryFov;

export async function world3dScene(Base,{base,map,field,projection,packet,spatial}) {
  const world=new THREE.Scene();
  const landscape=new THREE.Group(),props=new THREE.Group(),dynamicProps=new THREE.Group();
  world.add(landscape,props,dynamicProps);
  const query=new URLSearchParams(location.search);
  const art=terrainArt(query);
  const finish=objectArt(query);
  const rebirth=await openRebirth(packet);
  const terrain=await gently(worldTerrainSteps(map,packet,landscape,art,spatial,undefined,dynamicProps,rebirth?.terrain));
  const fall=waterEmitter(packet,spatial?.collision,terrain.water[0]?.geometry.attributes.waterCurrent?.array);
  const departureMeta=packet.campaign?.rest?.departure;
  const tavernTargets=departureMeta?.version===4?departureMeta.targets:null;
  const party=packet.campaign?.manifest?globalThis.HonroStageRules?.stageParty(packet.campaign.stage):null;
  const needed=battleModels(packet,party);
  let battleReady=!packet.campaign?.manifest;
  const [propsReport,actorLibrary,projectileModels,,forest]=await Promise.all([
    buildWorldProps(map,props,terrain,finish,null,{shadows:true,animatedMounts:true,dynamicGroup:dynamicProps,
      lanternId:tavernTargets?.lantern.id,artSet:rebirth?.props}),
    loadWorldActors(base,finish,battleReady?needed:[],rebirth?.cast),
    query.get('vfx')==='0'?null:loadFlightModels(),terrain.ready,prepareForestCanopy(),
  ]);
  const styles=map.meta.map3?Object.fromEntries(packet.connectors.map(link=>[link.id,link.finish??'off'])):undefined;
  const trim=!packet.cte&&packet.collision&&(styles||art?.materialFinish)
    ?addAct1Connectors({THREE,scene:landscape,map,packet,terrain,styles}):null;
  if(trim)await trim.ready;
  const layered=!!packet.cte?.terrainBodyIds?.length,land=layered?createLand(packet,earthen):null;
  const cutaway=createCameraCutaway({clean:!!rebirth,land});
  const terrainMaterials=new Set(),roles=new Map();
  // Decks and bridge timber open like any prop; rock bodies open in the sight
  // window; ground and cliffs only where one looks out from inside them.
  const openable=new Set(['water','cteDeck','caveDeckTimber','caveDeckStone','bridgeSupport']);
  const includeCover=mesh=>{
    if(mesh.isMesh&&mesh.userData.terrain!=='water'&&mesh.material.isMeshStandardMaterial)terrainMaterials.add(mesh.material);
  };
  landscape.traverse(includeCover);
  landscape.traverse(mesh=>{if(mesh.isMesh&&mesh.userData.terrain&&!openable.has(mesh.userData.terrain))roles.set(mesh.material,mesh.userData.terrain==='bodyRock'?'rock':'earth');});
  const propCutawayMaterial=propsReport.installCutaway(cutaway.install);
  let environment;
  if(!packet.cte&&art?.scatter&&!map.meta.map3){
    const decoration=new THREE.Group();
    decoration.name='Terrain decoration';
    environment=buildWorldEnvironment(map,packet,propsReport,decoration,art.quality);
    decoration.traverse(includeCover);
    world.add(decoration);
  }
  if(query.get('artq')!=='0'&&query.get('artqProps')!=='0'&&query.get('artqShrine')!=='0'){
    const shrine=dressShrine(world,propsReport.placed);
    if(shrine)terrainMaterials.add(shrine);
  }
  const depth=rebirth?.terrain.prepass(landscape,cutaway,roles);
  if(cutaway.solid)world.add(cutaway.solid);
  for(const material of terrainMaterials)if(!depth?.has(material))cutaway.install(material,roles.get(material));
  const showLantern=query.get('artq')!=='0'&&query.get('artqLamp')!=='0';
  const artLamp=showLantern?bridgeLantern(world,artQLanternSocket(new URLSearchParams(),{propsReport}),
    query.get('artqLamp')):null;
  // Prepared worlds retain the scene graph and decoded sources. Only the
  // selected view may attach a renderer to them.
  const projectiles=()=>new WorldProjectiles(world,spatial,terrain.scale,projectileModels,
        query.get('artq')!=='0'&&query.get('artqFx')!=='legacy',query.get('impact')!=='baseline',query.get('vfx3')!=='0',query.get('vfx4')!=='0',query.get('vfx5')!=='0');
  let departingShots;
  let slot,screen,renderer,lighting,device,disposed=false;
  function bind(next){
    renderer=next;
    screen=next.domElement;
    const {width,height}=screen;
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000,0);
    renderer.setPixelRatio(1);
    renderer.setSize(width,height,false);
    lighting?.release();
    lighting=worldLight(world,renderer,landscape,props,artLamp,!!packet.cte,null,
      packet.environment?.look==='cave'?'cave':null,packet.placements??[],packet.environmentZones??[],packet.environment?.airReach,rebirth);
  }
  function retire(){
    if(!slot)return;
    departingShots?.dispose();
    departingShots?.group.removeFromParent();
    departingShots=null;
    const old=slot;
    slot=null;
    try{
      lighting?.release();
      propsReport.releaseGpu?.();
      worldResources(world,true,terrain,actorLibrary.models);
    }finally{
      screen.remove();
      screen=renderer=lighting=null;
      old.release();
    }
  }
  function activate(){
    if(disposed)throw Error('이미 종료된 전장입니다.');
    if(slot)return;
    screen=document.createElement('canvas');
    screen.className='tv-world3d';
    screen.setAttribute('aria-hidden','true');
    slot=openRenderer(screen,map.meta.cteCampaign?'stage-'+map.meta.stage:packet.editorActors?'editor':'practice',{
      // The film draws a single full-screen triangle to the canvas. MSAA, if
      // selected, belongs to its offscreen scene, never to the finished image.
      antialias:!rebirth,
      dispose(){
        mounted?.releaseWorld();
        restView?.release();
        retire();
      },
      pause(){
        restView?.pause?.();
        // Unregister the old Three dispose handlers while the GL handles
        // still belong to the lost generation.
        lighting?.release();
        lighting=null;
        propsReport.releaseGpu?.();
        worldResources(world,true,terrain,actorLibrary.models);
        if(mounted){mounted.effectFrameAt=undefined;mounted.fieldBatch=null;}
      },
      rebind:bind,
      refresh(){
        if(restView)return restView.refresh?.();
        const app=globalThis.HonroApp;
        if(!mounted||app?.scene!==mounted)return;
        mounted._pausedBattleFrame=null;
        mounted.effectFrameAt=undefined;
        mounted.render(app.engine,0,app.selected,app.power,false,0,true);
        return !mounted.fieldBatch;
      },
      resources:()=>({...worldResources(world,false,terrain),actors:actorLibrary.stats()}),
    });
    try{
      const {gl}=slot,info=gl.getExtension('WEBGL_debug_renderer_info');
      device=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
      bind(slot.renderer);
    }catch(error){retire();throw error;}
  }
  const ground=terrain.ground;
  const aimSurfaces=[...ground,...terrain.water];
  const unitOccluders=[...ground,...terrain.occlusion];
  const pickSegment=new THREE.Box3(),pickSector=new THREE.Box3();
  // Where the view ends. A chapter with something out at sea may ask for more.
  const viewEnd=rebirth?.sight??200,camera=new THREE.PerspectiveCamera(fov,1,.08,viewEnd);
  const cameraBounds=packet.cte?packet.cameraBounds.map((n,i)=>{
    const horizontal=i%2===0;
    const meters=(n-packet.cte.grid.origin[horizontal?0:1])/packet.metersPerCell;
    return meters*(horizontal?map.tileWidth:map.tileHeight);
  }):[0,0,field.width,field.height];
  // Static map extent in metres: 0.6 of the longer side of the camera bounds.
  const mapReach=packet.cte?Math.max(packet.cameraBounds[2]-packet.cameraBounds[0],packet.cameraBounds[3]-packet.cameraBounds[1])*.6:0;
  const aim=new THREE.Vector3(),projected=new THREE.Vector3(),local=new THREE.Vector3();
  const combatPoint=new THREE.Vector3();
  const ndc=new THREE.Vector2(),caster=new THREE.Raycaster(),hitPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  let mounted,restView;
  const createSky=()=>rebirth?rebirth.sky(world):createWorldSky(world,map.meta.stage,packet,
    ground.find(mesh=>['grass','cteGround'].includes(mesh.userData.terrain)),art,forest,terrain.textures);
  const back=new THREE.Vector3(),firstVisible=hits=>hits.find(({point,object,face})=>!cutaway.faded(point.x,point.y,point.z,roles.get(object?.material),!!face&&back.copy(face.normal).transformDirection(object.matrixWorld).dot(caster.ray.direction)>0));
  function toScreen(point,w,h,k,distance,lens=camera) {
    projected.copy(point).project(lens);
    const depth=-local.copy(point).applyMatrix4(lens.matrixWorldInverse).z;
    // Screen pixels per map pixel at this depth, from the lens actually shown.
    // A shortened tactical arm or an aim lens keeps labels true to the body.
    return {x:(1+projected.x)*w/2,y:(1-projected.y)*h/2,scale:h*lens.projectionMatrix.elements[5]/(2*mapPixelsPerMeter*Math.max(.1,depth)),depth};
  }
  // Tactical arm (TERRAIN-PLAY 2026-12-26): distance and pitch are the player's
  // and stay so, in the open, under a roof, past a pillar and in a narrow gully.
  // Rock or earth in the way is opened by the sight window, never answered by a
  // shorter arm or another tilt.
  const armLift=1,observedHeadroom=2;
  // On a map with a cave roof every height counts as a roof, not only 8 m.
  const skyReach=packet.cte?.overheadBodyIds?.length?400:8;
  function setView(cx,cy,zoom,w,h,yaw,pitch,focusZ,lens=camera,look=aim,collide=true) {
    const focus=projection.inverse(cx,cy);
    look.copy(terrain.position(focus.x,focus.y));
    if(Number.isFinite(focusZ))look.y=focusZ;
    const distance=h/(2*Math.tan(fov*Math.PI/360)*zoom*mapPixelsPerMeter);
    lens.fov=fov;
    lens.aspect=w/h;
    let arm=distance;
    const place=()=>{
      const run=Math.cos(pitch)*arm;
      lens.position.set(look.x+Math.sin(yaw)*run,look.y+Math.sin(pitch)*arm,look.z+Math.cos(yaw)*run);
    };
    if(collide&&spatial?.collision)place();
    else{
      place();
      // Authored cinematics keep their legacy eye: the near plane stays above
      // the surface at the camera.
      for(let i=0;i<12;i++){
        const {x,y,z}=lens.position,floor=layered?layeredCameraFloor(spatial?.collision,x,z,y):spatial?.support(x,z);
        if(!floor||y>=floor.z+.35)break;
        if(pitch<80*rad)pitch=Math.min(80*rad,pitch+5*rad);
        else arm+=(floor.z+.35-y)/Math.sin(pitch)+.05;
        place();
      }
    }
    // A zoom beyond the normal follow distance looks across the whole map.
    // The far plane grows with it, as the fog offset already does.
    const normal=h/(2*Math.tan(fov*Math.PI/360)*tacticalZoom(w,h).normal*mapPixelsPerMeter);
    lens.far=viewEnd+Math.max(0,arm-normal);
    lens.lookAt(look);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    return {distance:arm,pitch};
  }
  // From one stand to another about what both look at.
  function homeward(from,look,to,goal,mix){
    const a=from.clone().sub(look),b=to.clone().sub(goal),n=a.length(),m=b.length();
    const yaw=Math.atan2(a.x,a.z),turn=Math.atan2(b.x,b.z)-yaw,up=Math.asin(clamp(a.y/n,-1,1));
    const at=yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*mix,tilt=up+(Math.asin(clamp(b.y/m,-1,1))-up)*mix,arm=n+(m-n)*mix;
    return a.set(Math.sin(at)*Math.cos(tilt)*arm,Math.sin(tilt)*arm,Math.cos(at)*Math.cos(tilt)*arm).add(look.clone().lerp(goal,mix));
  }
  const leavesHide=(eye,at)=>!!rebirth?.props.veiled?.(eye,{x:at.x,y:at.y,z:at.z-.35},true);
  function artilleryLook(position,center,yaw,pitch,ahead){
    const x=center.x-Math.sin(yaw)*ahead,y=center.y-Math.cos(yaw)*ahead;
    const distance=Math.hypot(x-position.x,y-position.z);
    return new THREE.Vector3(x,position.y-Math.tan(pitch)*distance,y);
  }
  function followLens(base,foot,yaw,pitch,back,side){
    const eye=cameraEye(base,yaw,Math.cos(pitch)*back,side,Math.sin(pitch)*back),position=new THREE.Vector3(eye.x,eye.z,eye.y);
    return {eye,position,look:artilleryLook(position,foot,yaw,pitch,7.5),fov:50};
  }
  function shotProjectile(e,shot){
    return e.b.projectiles.find(p=>p.id===shot.projectile&&p.shot===shot.shot&&p.xyz);
  }
  function screenRay(x,y,w,h,lens=camera) {
    ndc.set(x/w*2-1,1-y/h*2);
    caster.setFromCamera(ndc,lens);
    return caster.ray;
  }
  function surfacePoint(x,y,w,h,height=0) {
    const ray=screenRay(x,y,w,h);
    ray.origin.y-=height/mapPixelsPerMeter;
    const hits=caster.intersectObjects(aimSurfaces,false);
    return (cutaway.tactical?firstVisible(hits):hits[0])?.point;
  }
  // A free-space floor under the focus, on the layer nearest the reference
  // height; never simply the highest surface of a cave or a floating island.
  const observed=new THREE.Vector3();
  function observedHeight(cx,cy,reference,from,footprint=0,picked=false){
    const p=projection.inverse(cx,cy),q=terrain.position(p.x,p.y,0,observed);
    const c=spatial?.collision;
    // Looked at `from` under open sky, panning goes on over floors under open
    // sky: it passes over an arch, a rock lip or a cave roof instead of diving
    // under it. Under a roof (inside a cave) it keeps that floor, and a
    // surface picked with the cursor is honoured (CAM-P0). A floor under less
    // headroom than a standing body is never a place to look at.
    const outside=!picked&&!!from&&!!c&&openSky(c,from,skyReach);
    const spansAt=(x,y)=>{
      const all=c?.supportSpans?.(x,y)??[],open=all.filter(span=>!(span.ceilingZ-span.z<observedHeadroom));
      const spans=open.length?open:all,sky=outside?spans.filter(span=>!Number.isFinite(span.ceilingZ)):[];
      return sky.length?sky:spans;
    };
    const centre=spansAt(q.x,q.z),floor=observedLayer(centre,reference)??(Number.isFinite(reference)?reference:q.y);
    // Under a roof the footprint stays under a roof (the cave, not the hill
    // over its walls); under open sky it stays under open sky.
    const roofed=Number.isFinite(centre.find(span=>span.z===floor)?.ceilingZ);
    // The view follows the ground of its footprint, not every pit, pool,
    // crest or gully that crosses the exact centre: the centre and eight
    // floors around it on the same layer.
    const heights=[floor];
    if(footprint>0)for(let i=0;i<8;i++){
      const a=i*Math.PI/4,ring=spansAt(q.x+Math.cos(a)*footprint,q.z+Math.sin(a)*footprint);
      const z=observedLayer(ring.filter(span=>Number.isFinite(span.ceilingZ)===roofed),floor);
      if(Number.isFinite(z))heights.push(z);
    }
    // A mean, with the centre counted twice, changes by a fraction of an
    // edge as each sample crosses it, where a median would flip whole.
    return {floor,roofed,height:(heights.reduce((sum,z)=>sum+z,floor))/(heights.length+1)};
  }

  function planePoint(x,y,w,h,height,lens=camera) {
    hitPlane.constant=-height;
    return screenRay(x,y,w,h,lens).intersectPlane(hitPlane,new THREE.Vector3());
  }
  function fieldHit(x,y,w,h,visual=false,lens=camera){
    if(x<0||y<0||x>=w||y>=h)return null;
    const {origin,direction}=screenRay(x,y,w,h,lens);
    const start={x:origin.x,y:origin.z,z:origin.y};
    const end={x:start.x+direction.x*lens.far,y:start.y+direction.z*lens.far,z:start.z+direction.y*lens.far};
    // Filter intersections only for the aiming cursor. Movement and combat keep their original collision surfaces.
    const accept=visual&&cutaway.active?({kind,a,n})=>{
      if(kind==='water')return true;
      const speed=n.x*direction.x+n.y*direction.z+n.z*direction.y;
      if(Math.abs(speed)<1e-8)return true;
      const distance=((a.x-start.x)*n.x+(a.y-start.y)*n.y+(a.z-start.z)*n.z)/speed;
      return distance>=lens.near&&!cutaway.faded(start.x+direction.x*distance,start.z+direction.y*distance,start.y+direction.z*distance,{kind});
    }:undefined;
    const room=spatial.scenery?.room;
    const cut=room&&propsReport.instance(room.id)?.inside;
    return spatial.collision.sweep(start,end,0,cut?f=>
      !(f.id===room.id&&/\/solid\/[345]$/.test(f.surfaceId))&&(!accept||accept(f)):accept);
  }
  function fieldLanding(x,y,w,h,allowWading=false,lens=camera){
    const hit=fieldHit(x,y,w,h,cutaway.tactical,lens);
    const movement=spatial.movement;
    if(allowWading&&hit&&movement?.hasExterior&&!movement.withinPlay(hit.point))return null;
    if(hit?.landable)return hit;
    if(allowWading&&hit?.kind==='water'&&movement?.waterDepthLimit!==undefined){
      const {x,y,z}=hit.point;
      const floor=movement.surfaceAt(x,y,z,packet.cte.terrainSurfaceId);
      return movement.canStand(floor)?{...floor,point:floor}:null;
    }
    if(hit?.kind!=='riser')return null;
    // Exactly at a stair lip, the ray approaches the riser more directly
    // than the tread. Accept the tread only if it meets that same point.
    const p=hit.point;
    const tread=spatial.support(p.x,p.y,p.z+.001,t=>t.landable&&t.id===hit.id);
    return tread&&Math.abs(tread.z-p.z)<.001?{...tread,point:tread}:null;
  }

  return class World3dReviewScene extends Base {
    static get active(){return !!slot;}
    static get actorsReady(){return battleReady;}
    static hasSavedActors(battle){
      return savedModels(battle).every(kind=>actorLibrary.models.has(kind));
    }
    static async prepareActors(battle){
      // A save can contain recruits, summons or variants outside the
      // current spawn table. Resolve exactly the identities play will use.
      if(battle)await Promise.all(savedModels(battle).map(actorLibrary.ensure));
      if(battleReady)return;
      await Promise.all(needed.map(actorLibrary.ensure));
      if(!disposed)battleReady=true;
    }
    static dispose(){
      if(slot||disposed)return;
      disposed=true;
      propsReport.dispose();
      rebirth?.dispose();
      for(const material of depth?.values()??[])material.dispose();
      terrain.dispose();
      world.clear();
    }
    static async openMapRest(host,cast,isCurrent=()=>host.isConnected){
      const layout=placeMapRest(packet,spatial,cast.map(([cls])=>cls));
      if(!layout)return null;
      const models=cast.map(([,kind])=>kind);
      if(layout.innkeeper)models.push('jumo');
      const beasts=layout.rest.departure?firstBeasts(packet.campaign.manifest,
        (x,y)=>spatial.support(x,y,Infinity,p=>p.landable&&p.kind!=='water')):[];
      models.push(...beasts.map(row=>row.kind),...rebirth?.pass?.campers?.()??[]);
      await Promise.all(models.map(kind=>actorLibrary.ensure(kind)));
      if(!isCurrent()||disposed)return null;
      mounted?.releaseWorld(true);restView?.release(true);
      activate();
      const group=new THREE.Group(),sky=createSky();
      const actors=actorLibrary.create(group,terrain,projection,rebirth?.kit);
      rebirth?.pass?.gather?.(actors,true);
      const battle={honroStage:map.meta.stage,round:1};
      // Lamps and logs as the waiting battle left them, or all as first found.
      const waiting=globalThis.HonroApp?.profile?.honroBattle;
      if(waiting?.honroStage===battle.honroStage&&Number.isFinite(waiting.wind))battle.wind=waiting.wind;
      rebirth?.pass?.update(waiting?.honroStage===battle.honroStage?waiting:battle,0,camera);
      if(rebirth?.tricks!==rebirth?.pass)rebirth.tricks?.update(waiting?.honroStage===battle.honroStage?waiting:battle,0,camera);
      const stillLook={mapRest:true,warmProps:rebirth?propsReport:null,warmTextures:()=>terrain.uploadTextures(),reducedMotion:{matches:true},
        environmentReduced:matchMedia('(prefers-reduced-motion: reduce)'),tavernV3:layout.rest.departure?.version>=3};
      const walkingFocus={point:new THREE.Vector3(),floor:0,yaw:0};
      let walkerOpened=false;
      const frustum=new THREE.Frustum(),viewProjection=new THREE.Matrix4(),lightReach=new THREE.Sphere();
      const costs={terrainMs:0,vegetationMs:0,lightAndSubmitMs:0,practicalLights:0};
      let practicals,compiled,linking,upcoming,lampsWereLit;
      const nothing=new THREE.Group();
      world.add(group);
      const lampLights=[];
      for(const [x,y,z] of rebirth?.lamps??layout.rest.lamps??[]){
        const glow=rebirth?new THREE.PointLight(0xffa04e,9,5.2,2):new THREE.PointLight(0xffaf61,6.3,3.1,2);
        glow.position.set(x,z,y);group.add(glow);
        if(rebirth?.tavern)lampLights.push(glow);
      }
      if(rebirth?.tavern)rebirth.tavern.lights=lampLights;
      const threshold=tavernTargets&&(rebirth?new THREE.PointLight(0xffa04e,2.3,5,2):new THREE.PointLight(0xffad62,7.8,4.1,2));
      if(threshold){
        const {x,y,z}=tavernTargets.lantern;
        threshold.position.set(x,z+(rebirth?.25:-.15),y);threshold.visible=!!rebirth;group.add(threshold);
      }
      const herd=createHerd({actors,group,rows:beasts});
      screen.classList.add('ui2-rest-canvas');
      host.prepend(screen);
      const view={layout,group,actors,herd:herd.rows,rebirth,released:false,
        get canvas(){return screen;},
        get renderer(){return renderer;},
        presented:()=>restView===view&&slot?.ready(),
        get paused(){return !slot?.gl||slot.state==='lost'||slot.state==='failed'||slot.gl.isContextLost();},
        prepareDeparture(lens){
          if(!rebirth?.tavern||view.released||view.paused||departingShots)return;
          // Compile real shot materials on the live renderer. No second
          // canvas, simulated shot or battle. The field takes ownership.
          departingShots=projectiles();
          departingShots.group.visible=false;
          const draws=departingShots.prepare({units:[{loadout:['A01']}]},actors,stillLook.environmentReduced.matches);
          const lights=[];
          group.traverseVisible(node=>{if(node.isPointLight)lights.push(node);});
          const first=renderer.info.programs.length;
          try{
            for(const light of lights)light.visible=false;
            const batch=new THREE.Group();
            batch.children.push(...draws);
            lighting.compileOverlay?.(draws,lens);
            renderer.compile(batch,lens,world);
          }finally{for(const light of lights)light.visible=true;}
          const linked=pendingLinks(renderer,first);
          // Poll without holding the walk. A short or cancelled walk can
          // always fall back to the regular prepareEffects path.
          const step=()=>{
            if(view.released||view.paused||!departingShots)return;
            if(linked?.())requestAnimationFrame(step);
          };
          if(linked)requestAnimationFrame(step);
        },
        prepareEntry(lens){
          if(view.released||view.paused)return;
          // The battlefield drops the tavern's point lights. Warm that shader
          // variant on this renderer while the tavern still owns the canvas.
          const lights=[];
          group.traverse(node=>{if(node.isPointLight)lights.push([node,node.visible]);});
          // During the first view, queue the variants that become visible
          // beyond the yard. Only the live world gets a warm draw.
          const extra=rebirth&&new THREE.Group();
          const first=extra&&renderer.info.programs.length;
          if(extra){
            propsReport.prepareLods?.(extra);
            renderer.compile(world,lens);
            renderer.compile(extra,lens,world);
          }
          for(const [light] of lights)light.visible=false;
          try{
            // Submit both variants without Three's unbounded async program
            // polling. There is no pending JS lease when the owner changes.
            renderer.compile(world,lens);
            if(extra){
              renderer.compile(extra,lens,world);
              const pending=pendingLinks(renderer,first),info=renderer.info;
              // ANGLE can defer driver compilation until the first draw.
              // Exercise the unlit variant on the existing tiny HDR target
              // on the next rest frame after linking finishes.
              upcoming=()=>{
                if(renderer.info!==info||!renderer.honroWarmTarget)return false;
                if(pending?.())return true;
                const target=renderer.getRenderTarget();
                const saved=lights.map(([light])=>light.visible);
                try{
                  for(const [light] of lights)light.visible=false;
                  renderer.setRenderTarget(renderer.honroWarmTarget);
                  renderer.render(world,lens);
                }finally{
                  renderer.setRenderTarget(target);
                  lights.forEach(([light],i)=>{light.visible=saved[i];});
                }
                return false;
              };
            }
            if(threshold&&!rebirth){threshold.visible=true;renderer.compile(world,lens);}
          }finally{
            for(const [light,visible] of lights)light.visible=visible;
          }
        },
        settled:()=>drained(renderer),
        preparing(){
          if(view.released||view.paused)return false;
          if(compiled===slot?.generation&&linking?.())return true;
          // Finish the road draw before revealing the dialogue. Never submit
          // a warm draw on a retired owner or across a GL generation.
          if(upcoming?.())return true;
          upcoming=null;
          return false;
        },
        render(lens,w,h,time,blend,walker,dt=0,warming=false,beats,field=null){
          if(walker){
            // Keep the actor readable when the walking camera passes behind a near bough.
            walkingFocus.point.set(walker.x,walker.z+1.18,walker.y);
            // The banks of the road beside them are never opened, only what hangs over.
            let bank=walker.z;
            const dx=lens.position.x-walker.x,dy=lens.position.z-walker.y,span=Math.hypot(dx,dy)||1;
            if(rebirth)for(let t=.05;t<1.1;t+=.15)for(const side of [-1.3,-.65,0,.65,1.3]){
              bank=Math.max(bank,rebirth.ground.height(walker.x+dx*t-dy/span*side,walker.y+dy*t+dx/span*side));
            }
            walkingFocus.floor=bank+.12;
            walkingFocus.yaw=Math.atan2(lens.position.x-walker.x,lens.position.z-walker.y);
            const eye=swapAxes(lens.position),lost=!!spatial?.collision&&bodyHidden(p=>spatial.collision.occluded(eye,p,0,f=>f.kind!=='water'),eye,walker,1.7,walkerOpened)||
              leavesHide(eye,{x:walker.x,y:walker.y,z:walker.z+1.35});
            walkerOpened=lost;
            cutaway.update(lens.position,walkingFocus,lost?1:0,.45,dt,stillLook.reducedMotion.matches);
          }else cutaway.update(null,null);
          stillLook.tavernBlend=blend;stillLook.idle=!!view.idle;
          if(field)herd.draw(field,{lens,height:h,time,dt,reduced:stillLook.environmentReduced.matches});
          if(stillLook.tavernV3){
            if(!practicals){
              practicals=[];
              group.traverse(node=>{if(node.isPointLight&&node!==threshold&&node.distance>0)practicals.push(node);});
            }
            // Three shades every visible material with every registered point
            // light. Use the prewarmed zero-light variant once the lamps'
            // full influence is out of shot, keeping the other variant intact.
            viewProjection.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
            frustum.setFromProjectionMatrix(viewProjection);
            const seesLight=light=>{
              light.getWorldPosition(lightReach.center);
              lightReach.radius=light.distance;
              return frustum.intersectsSphere(lightReach);
            };
            if(threshold){
              threshold.intensity=rebirth?2.3:7.8;
              threshold.visible=threshold.intensity>0&&seesLight(threshold);
            }
            // The new look shades more materials: its lamps come and go together,
            // so the map needs two shader variants instead of four.
            const lit=practicals.some(seesLight)||!!(rebirth&&threshold?.visible);
            for(const light of practicals)light.visible=lit;
            if(rebirth&&threshold)threshold.visible=lit;
            // Three draws shadows before it counts the lights, with shaders for the lights of the
            // frame before. Count them first, or a cut to the lamps links a set it uses once.
            if(rebirth&&lit!==lampsWereLit)renderer.compile(nothing,lens,world);
            lampsWereLit=lit;
            costs.practicalLights=(lit?practicals.length:0)+(threshold?.visible?1:0);
          }
          const start=performance.now();
          terrain.update(time,false);
          const terrainDone=performance.now();
          propsReport.updateCamera?.(lens,h);
          propsReport.animateMounts?.(time,1,beats?.gust??0);
          const propsDone=performance.now();
          if(view.released||view.paused||warming&&!isCurrent())return false;
          if(warming){
            const owner=slot,generation=owner.generation;
            const live=()=>slot===owner&&slot.generation===generation&&!view.released&&!view.paused&&isCurrent();
            return lighting.render(lens,actors.entries,null,stillLook,battle,sky,time,live)
              .then(()=>live()&&owner.present());
          }
          if(!slot.frames&&compiled!==slot.generation){
            compiled=slot.generation;
            linking=compileView(renderer,world,lens,propsReport);
            if(linking?.())return false;
          }
          linking=null;
          lighting.render(lens,actors.entries,null,stillLook,battle,sky,time);
          costs.terrainMs=terrainDone-start;
          costs.vegetationMs=propsDone-terrainDone;
          costs.lightAndSubmitMs=performance.now()-propsDone;
          return slot.present();
        },
        standable:(foot,radius)=>spatial.movement.canStand(foot,radius,undefined,false,undefined,true),
        clearEye(target,eye){
          const hit=spatial.collision.sweep({x:target.x,y:target.z,z:target.y},
            {x:eye.x,y:eye.z,z:eye.y},.14);
          if(hit)eye.lerpVectors(target,eye,Math.max(.25,hit.t-.055));
          const floor=spatial.support(eye.x,eye.z,Infinity,p=>p.landable);
          if(floor)eye.y=Math.max(eye.y,floor.z+.42);
        },
        stats:()=>({...lighting?.stats(),...costs}),
        // `ahead`: how far past the actor it looks, metres; `zoom`: share of the usual one.
        entryLens(foot,w,h,heading={x:1,y:0},{yaw=0,pitch=defaultPitch,ahead=.27,zoom:share=1}={}){
          const point=terrain.legacy(new THREE.Vector3(foot.x,foot.z,foot.y));
          const axis=projection.forward(1,1),zoom=tacticalZoom(w,h).normal*share;
          const focus=tacticalActorPoint(point,spriteSize('seolo'),yaw,axis.y,heading,spatial.scale,ahead);
          const p=projection.forward(focus.x,focus.y);
          const cx=clamp(p.x,cameraBounds[0],cameraBounds[2]),cy=clamp(p.y,cameraBounds[1],cameraBounds[3]);
          setView(cx,cy,zoom,w,h,yaw,pitch,foot.z);
          return {eye:camera.position.clone(),target:aim.clone(),fov,zoom,cx,cy,
            projectionZoom:camera.zoom,aspect:camera.aspect,viewport:{width:w,height:h},
            near:camera.near,far:camera.far,pitch,yaw,ahead,foot:{...foot},heading:{...heading}};
        },
        // Where the field stands behind somebody who has just come to a stop,
        // for those who play from there.
        directLens(foot,w,h,{x,y},elevation=0){
          const pose=followLens({...foot,z:foot.z+1.35},foot,Math.atan2(-x,-y),artilleryCameraPitch(elevation),4.5,0);
          const {near,far}=camera;
          return {eye:pose.position,target:pose.look,fov:pose.fov,near,far,aspect:w/h};
        },
        release(handoff=false){
          if(view.released)return;
          view.released=true;
          cutaway.update(null,null);
          upcoming=null;
          if(!handoff)worldResources(group,true);
          else if(rebirth?.tavern){
            // This actor is exclusive to the inn. Keep the parsed CPU
            // source for a return visit but release its 2K GPU atlases
            // before the field allocates its own actor and effect buffers.
            const keeper=actorLibrary.models.get('jumo');
            if(keeper)worldResources(keeper.scene,true);
          }
          group.removeFromParent();sky.detach();
          actors.dispose();sky.dispose();
          clearFieldViewport(screen);
          screen.classList.remove('ui2-rest-canvas');
          if(restView===view)restView=null;
          if(!handoff)retire();
        },
      };
      return restView=view;
    }
    constructor(canvas){
      super(canvas);
      mounted?.releaseWorld(true);
      restView?.release(true);
      activate();
      mounted=this;
      this.world3d=true;
      this.shadowAffects=(bounds,camera)=>lighting?.shadowAffects(bounds,camera);
      this.prepareShadowView=(camera,battle)=>lighting?.prepareShadowView(camera,this,battle,this.sky);
      this.viewYaw=0;this.viewPitch=defaultPitch;
      this.artilleryView=false;
      this.artilleryVisible=false;
      this.artilleryArm=defaultArtilleryArm;
      this.fieldWorld=spatial;
      if(spatial.scenery)this.scenery=sceneryMotion(world,spatial,propsReport,landscape.getObjectByName('cteBoundaries'));
      this.actorGroup=new THREE.Group();
      world.add(this.actorGroup);
      this.sky=createSky();
      this.actors3d=actorLibrary.create(this.actorGroup,terrain,projection,rebirth?.kit);
      rebirth?.pass?.gather?.(this.actors3d,false);
      this.marks3d=new WorldMarks(world,terrain,spatial);
      if(map.meta.map3||map.meta.cteCampaign)this.cutsceneArt=createCutsceneArt(world,map,terrain,propsReport.placed);
      this.diagnostics=new WorldBattleDiagnostics(world,packet);
      this.projectiles3d=departingShots??projectiles();
      this.projectiles3d.group.visible=true;
      departingShots=null;
      this.hitStop=new HitStop();
      this.cameraImpacts=query.get('shake')==='0'?null:new CameraImpacts(query.get('vfx5')!=='0');
      this.pacer=new FramePacer();
      this.worldStats={device};
      const host=canvas.parentElement;
      host.classList.add('tv-world3d-view');
      canvas.before(screen);
      // The native app replaces its battle subtree when retrying, resting or leaving.
      this.worldObserver=new MutationObserver(()=>{if(!canvas.isConnected)this.releaseWorld();});
      // HUD text changes at aim frequency. Reading the DOM rect after
      // those writes forces synchronous layout on the rendering thread.
      // The battle canvas has no border or padding. Keep fractional CSS
      // bounds from layout, and still evaluate DPR on every size request.
      if(typeof ResizeObserver!=='undefined'){
        this.worldSize=new ResizeObserver(([entry])=>{this.contentRect=entry.contentRect;});
        this.worldSize.observe(canvas);
      }
      this.worldObserver.observe(host.closest('.battle').parentElement,{childList:true,subtree:true});
    }
    size(b=this.battle){
      if(!this.contentRect)return super.size(b);
      const {width,height}=this.contentRect,w=Math.max(1,width),h=Math.max(1,height);
      const d=this._pixelRatio(w,h,b),x=Math.round(w*d),y=Math.round(h*d);
      if(this.canvas.width!==x)this.canvas.width=x;
      if(this.canvas.height!==y)this.canvas.height=y;
      return {w,h,d};
    }
    entryContext(){return rebirth?slot?.gl:null;}
    presented(){return mounted===this&&!this.actors3d.pending.size&&this.presentedGeneration===slot?.generation&&slot?.ready();}
    prepareEffects(battle){
      const fresh=this.preparedGeneration!==slot.generation;
      if((!fresh&&!this.selectionChanged)||this.actors3d.pending.size)return;
      const batch=this.fieldBatch?.generation===slot.generation?this.fieldBatch:null;
      const draws=batch?.draws??this.projectiles3d.prepare(battle,this.actors3d,this.reducedMotion.matches,fresh);
      if(fresh){
        if(!batch)lighting.prepareFixtures(draws);
        const first=renderer.info.programs.length;
        const loading=!batch&&(slot.state==='restoring'||globalThis.HonroApp?.sceneEntry);
        const textures=loading&&rebirth?new Set():null;
        const materials=batch?.materials??this.compileField(draws,textures);
        if(loading){
          const linking=pendingLinks(renderer,first,textures);
          if(linking?.()){
            this.fieldBatch={materials,draws,generation:slot.generation,linking};
            return false;
          }
        }
        this.fieldBatch=null;
        this.prepareFieldMaterials(draws,materials);
      }
      if(draws.length)prepareDraws(renderer,world,camera,draws);
      this.preparedGeneration=slot.generation;
      this.selectionChanged=false;
    }
    compileField(draws,textures){
      // The aim camera can expose more of the deployed cast and current
      // terrain. Compile LOD variants without allocating extra batches.
      const visible=new THREE.Group();
      lighting.compileOverlay?.(draws,camera);
      propsReport.prepareLods?.(visible);
      visible.children.push(this.marks3d.ink,this.marks3d.facing,this.actorGroup,...draws);
      world.traverseVisible(o=>{
        if(o.material&&o.layers.test(camera.layers)&&!o.isSkinnedMesh)visible.children.push(o);
      });
      rebirth?.prepareScenery(visible);
      // Low sight lines reach beyond the opening frustum. Spread uploads
      // of the same instanced materials over the shader linking frames.
      if(textures)for(const o of visible.children)if(o.isInstancedMesh||o.isBatchedMesh){
        const m=o.material;
        for(const map of [m.map,m.normalMap,m.roughnessMap,m.aoMap,m.metalnessMap,m.emissiveMap])
          if(map?.image?.width>=256)textures.add(map);
      }
      return renderer.compile(visible,camera,world);
    }
    prepareFieldMaterials(draws,materials){
      // Transparent double-sided materials have two programs. Resolving
      // only the last one leaves the reverse face to stall the aim camera.
      if(!(materials instanceof Set))return;
      const programs=new Map();
      for(const material of materials)programs.set(material,reflectMaterial(renderer,material));
      // A driver can defer vertex setup until a real skinned or instanced
      // draw. Borrow one deployed example per program for the same tiny pass.
      const selected=new Set();
      world.traverse(mesh=>{
        if(!(mesh.isSkinnedMesh||mesh.isBatchedMesh||mesh.isInstancedMesh&&mesh.count&&mesh.visible))return;
        const program=programs.get(mesh.material);
        if(!program||selected.has(program))return;
        selected.add(program);
        draws.push(mesh);
      });
    }
    hushPass(){rebirth?.pass?.hush();rebirth?.tricks?.hush();}
    // How much of wind and insects the place has just now.
    stirring(){return rebirth?.pass?.stir?.()??1;}
    releaseWorld(handoff=false){
      if(this.worldReleased)return;
      this.worldReleased=true;
      this.worldSize?.disconnect();
      this.fieldBatch=null;
      this.worldObserver?.disconnect();
      this.disposeFieldInput?.();
      this.scenery?.dispose();
      this.rainAudio?.dispose();
      this.waterAudio?.stop();this.hushPass();
      lighting?.releaseParticles();
      cutaway.update(null,null);
      this.cameraImpacts?.cancel();
      this.hitStop?.clear();
      if(!handoff)worldResources(this.actorGroup,true);
      this.marks3d?.dispose();
      this.cutsceneArt?.dispose();
      this.diagnostics?.dispose();
      this.projectiles3d?.dispose();
      this.actors3d?.dispose();
      this.sky?.dispose();
      this.actorGroup?.removeFromParent();
      if(mounted===this){
        mounted=null;
        if(!handoff)retire();
      }
    }
    // A blow that landed: the body gives, and for one of ours time catches and the view is knocked.
    // A ward that held gives only a short resistance.
    feelHit({hit,xyz},guarded=false){
      const e=this.lastEngine,u=hit&&e?.unit(hit.targetId);
      if(!u||!guarded&&!(hit.actual>0)||!hit.direction||!xyz)return;
      const weight=guarded?0:blowWeight(hit.actual,u.maxHp),kill=!guarded&&(u.dead||u.hp<=0),blow=hit.blow;
      const {accent,beat,holds,weight:felt}=blowBeat({blow,weight,guarded});
      this.actors3d?.struck(u.id,hit.direction,felt);
      if(e.b.side!==0||u.side!==1||this.reducedMotion.matches)return;
      // A landing that sweeps all round is one deep knock of its own.
      if(!blow?.ring)this.cameraImpacts?.recordBlow({point:xyz,direction:hit.direction,accent,cast:blow?.shot,beat,wave:blow?.direct===false},e.b);
      if(holds)this.hitStop.strike({weight:felt,kill});
    }
    recordActorMotion(ev){this.actors3d.recordMotion(this,ev);}
    // Cameras that ride an actor use the displayed body, not the latest HPX step.
    presentedActorWorld(e,u){return this.actors3d?.presentedWorld(e,u,this.motionAlpha??1)??e.actorWorld(u);}
    event(ev){
      encounterCamera.observeEncounter?.(this,this.lastEngine,ev);
      if(ev.type==='encounterContact')return;
      if(ev.type==='fx')this.artilleryAttack?.story.note(ev);
      if(ev.type==='fx'&&ev.name==='hpxImpulse')return this.cameraImpacts?.recordImpulse(ev,this.lastEngine?.b);
      if(ev.type==='fx'&&ev.name==='gimmick'){
        rebirth?.tricks?.record(ev);
        if(ev.event!=='ring')this.cameraImpacts?.recordImpulse({name:'gimmick',xyz:ev.xyz,impulse:ev.event==='burst'?620:520*(ev.power??1),shot:'gimmick:'+ev.id,skill:'gimmick:'+ev.id},this.lastEngine?.b);
        return;
      }
      // The scene of the chapter reads where the door stands; the lens only feels it come down.
      if(ev.type==='fx'&&ev.name==='gate'){
        if(ev.event==='fell'||ev.event==='heave')this.cameraImpacts?.recordImpulse({name:'gimmick',xyz:ev.xyz,impulse:ev.event==='fell'?900:150,shot:'gate:'+ev.event,skill:'gate:'+ev.event},this.lastEngine?.b);
        return;
      }
      if(ev.type==='fx'&&ev.name==='sceneryImpact')return this.scenery?.react(this.lastEngine?.b,ev.hits);
      if(ev.type==='fx'&&ev.name==='worldDamage')this.feelHit(ev);
      if(ev.type==='fx'&&ev.name==='worldGuard')return this.feelHit(ev,true);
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
    initializeFieldCamera(u,zoom){
      if(!u)return super.initializeFieldCamera(u);
      const support=u.tvCteSupport;
      const foot=this.lastEngine?.actorWorld(u)??spatial.toWorld(u.x,u.y-u.h*.5,0,support?.surfaceId,
        Number.isFinite(support?.z)?support.z+.003:Infinity);
      const heading=u.tvHeading??{x:u.facing??1,y:0};
      const axis=projection.forward(1,1),focus=tacticalActorPoint(
        spatial.toLegacy(foot,true),actorBody(u).size,this.viewYaw??0,axis.y,heading,spatial.scale,.27);
      const p=projection.forward(focus.x,focus.y),{w,h}=this.size();
      this.tacticalUnit=tacticalZoom(w,h).normal;
      this.placeCamera(p.x,p.y,zoom??this.tacticalUnit);
      this.artilleryTrackingZ=foot.z;
    }
    applyEntryLens(lens,u){
      this.viewYaw=lens.yaw??0;this.viewPitch=lens.pitch??defaultPitch;
      this.placeCamera(lens.cx,lens.cy,lens.zoom);
      this.artilleryTrackingZ=lens.foot.z;
      const heading=lens.heading??u?.tvHeading??{x:u?.facing??1,y:0};
      // What it looks ahead by beyond a stander's usual is let go with the first step.
      const past=spatial.scale*((lens.ahead??.27)-.27);
      this.moveLook={actor:u?.id,x:heading.x*spatial.scale*.27,y:heading.y*spatial.scale*.27,
        z:lens.foot.z,carryX:heading.x*past,carryY:heading.y*past};
      this.entryCameraActor=u?.id;
      this.lens=null;
      if(!lens.direct||!this.directView?.())return;
      // The picture on the screen is already the one from behind: go on from it.
      const {eye,target,fov}=lens.direct,stand=new THREE.PerspectiveCamera();
      stand.position.copy(eye);stand.lookAt(target);
      this.setArtilleryView(true);
      this.artilleryPose=null;
      this.artilleryDisplay={position:eye.clone(),rotation:stand.quaternion.clone(),fov,depth:eye.distanceTo(target)};
    }
    actorVisible({u,body,renderFoot,root}){
      if(root?.visible===false)return false;
      const now=performance.now(),prior=this.overlayVisibility?.get(u.id),p=renderFoot;
      const matrix=camera.matrixWorld.elements;
      const eye={x:camera.position.x,y:camera.position.z,z:camera.position.y};
      const key=[p.x,p.y,p.z,body.size,eye.x,eye.y,eye.z,matrix[8],matrix[9],matrix[10],cutaway.active];
      if(prior&&now-prior.at<80&&prior.key.every((n,i)=>Math.abs(n-key[i])<(i<7?.035:.003)))return prior.visible;
      const height=body.size/mapPixelsPerMeter,half=body.rx/mapPixelsPerMeter*.7;
      const samples=[.88,.50,.15].map(heightPart=>({x:p.x,y:p.z,z:p.y+height*heightPart}));
      for(const side of [-1,1])samples.push({x:p.x+matrix[0]*half*side,y:p.z+matrix[2]*half*side,z:p.y+height*.5});
      const visible=cameraSeesBody(spatial.collision,eye,samples,cutaway.faded);
      this.overlayVisibility??=new Map();
      this.overlayVisibility.set(u.id,{at:now,key,visible});
      return visible;
    }
    get authoredCamera(){return !!(this.cutscene||this.storyFrame||this.storyFrozen||this.storyTween&&!this.storyTween.released);}
    storyRelease(camera,duration){
      // The page may have changed its height behind the scene (the HUD of the
      // entry, a turned phone): the view goes back to its metres, not its pixels.
      const {w,h}=this.size(),share=tacticalZoom(w,h).normal/(this.tacticalUnit??tacticalZoom(w,h).normal);
      if(camera&&share!==1)camera={...camera,scale:camera.scale*share};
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
    // Tactical focus height (CAMERA_BOUNDS 2026-12-14). Following an actor
    // uses its height; exploring by hand uses the surface observed at the
    // focus, on the layer nearest the height already shown. Rotation alone
    // never changes the layer; empty air keeps the last height.
    settleTacticalFocus(e,dt){
      if(!this.authoredCamera)this.tacticalUnit=tacticalZoom(this.viewport.w,this.viewport.h).normal;
      if(this.cutscene){this.focusHeight=this.focusTarget=this.focusFloor=this.focusLayer=this.focusPicked=undefined;this.focusFromActor=undefined;return;}
      const reduced=this.reducedMotion.matches,shown=this.focusHeight;
      let target=this.manual?undefined:this.artilleryTrackingZ;
      // A result where nobody stands is watched at the ground there, not at the shooter's height.
      if(target===undefined&&!this.manual&&layered&&e?.active&&this.fieldCameraOwner!=='impact-review'&&
        !this.priorityCamera&&!this.artilleryPose&&!this.artilleryTransition)
        target=this.presentedActorWorld(e,actingFieldUnit(e))?.z;
      // On its way to an actor still far off, the view keeps to the ground below
      // it: that actor's height may lie deep inside the hill between them.
      if(Number.isFinite(target)&&Number.isFinite(shown)&&['player-movement','active-actor','selected-actor','actor-transition','enemy','ally','summon'].includes(this.fieldCameraOwner)){
        const at=e?.active&&this.presentedActorWorld(e,actingFieldUnit(e));
        if(at&&Math.hypot(at.x-aim.x,at.y-aim.z)>7)target=undefined;
      }
      const actor=Number.isFinite(target);
      // The layer reference is the last chosen height, not the blend toward it.
      let floor=target;
      if(!actor){
        // The footprint grows with the view: about a sixth of the arm.
        const footprint=clamp((this.lens?.distance??10)*.16,1,8);
        // A surface picked with the cursor under a roof (a cave floor) stays
        // the layer while the centre remains under that roof.
        const picked=this.surfaceHint!==undefined||!!this.focusPicked;
        const seen=observedHeight(this.cx??field.width/2,this.cy??field.height/2,this.surfaceHint??this.focusLayer??this.focusTarget??shown,Number.isFinite(shown)?{x:aim.x,y:aim.z,z:Math.max(aim.y,this.focusFloor??-Infinity)+armLift}:null,footprint,picked);
        target=seen.height;floor=seen.floor;
        this.focusPicked=picked&&seen.roofed;
      }else this.focusPicked=false;
      this.surfaceHint=undefined;
      if(Number.isFinite(target)){this.focusTarget=target;this.focusLayer=floor;this.focusFloor=Math.max(floor,target);}
      // Changing between actor and surface continues from the shown height.
      if(actor!==this.focusFromActor){this.focusFromActor=actor;this.focusBlend=Number.isFinite(shown)?.6:0;}
      this.focusBlend=Math.max(0,(this.focusBlend??0)-dt);
      const smooth=!reduced&&Number.isFinite(shown)&&(!actor||this.focusBlend>0);
      if(Number.isFinite(target))this.focusHeight=smooth?shown+(target-shown)*-Math.expm1(-dt/.22):target;
    }
    // What the tactical eye looks at, and whether rock or earth hides it. The rays are
    // cast again only once the eye, the look point or the actor has moved.
    sightWindow(e){
      const u=actingFieldUnit(e),foot=u?e.actorWorld(u):null,p=camera.position;
      const key=[p.x,p.y,p.z,aim.x,aim.y,aim.z,foot?.x??0,foot?.y??0,foot?.z??0],last=this.sight;
      if(last&&last.key.every((v,i)=>Math.abs(v-key[i])<.04))return last;
      const near=foot&&Math.hypot(foot.x-aim.x,foot.y-aim.z)<8&&Math.abs(foot.z-aim.y)<3,look={x:aim.x,y:aim.z,z:Math.max(aim.y,this.focusFloor??-Infinity)+.9};
      const side=back.setFromMatrixColumn(camera.matrixWorld,0);
      const eye={x:p.x,y:p.z,z:p.y};
      return this.sight={key,depth:Math.max(p.distanceTo(aim),near?-local.set(foot.x,foot.z+1,foot.y).applyMatrix4(camera.matrixWorldInverse).z:0),
        floor:near?Math.min(foot.z,aim.y):aim.y,
        hidden:sightGrazes(land,eye,near?{...foot,z:foot.z+1}:look)||sightHidden(spatial.collision,eye,near?[look,{...foot,z:foot.z+1},...[-.35,.35].map(d=>({x:foot.x+side.x*d,y:foot.y+side.z*d,z:foot.z+1}))]:[look])};
    }
    restoreTacticalCamera(){
      if(!this.tacticalReturn||!this.lastEngine?.canAct()||this.priorityCamera)return;
      const {cx,cy,zoom}=this.tacticalReturn,u=this.lastEngine.active;
      this.tacticalReturn=null;
      // Leaving the artillery view centres the selected companion at the
      // tactical zoom it was entered from, never an earlier panned pose.
      if(u&&!u.dead)this.initializeFieldCamera(u,zoom);
      else this.placeCamera(cx,cy,zoom);
      if(this.manual)globalThis.HonroAttackCamera?.resume(this);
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
      }else{
        this.artilleryAttack=null;
        this.artilleryBlocked=false;
        this.restoreTacticalCamera();
      }
    }
    alignArtillery(){this.artilleryObserver=null;}
    resetArtilleryTurn(autoView){
      if(autoView)this.artilleryView=false;
      this.artilleryAiming=false;
      this.artilleryAttack=null;
      this.artilleryActor=null;
      this.artilleryObserver=null;
      this.artilleryYaw=this.artilleryPitch=this.artilleryHeading=undefined;
      // updateArtilleryCamera blends from the last displayed pose on this frame.
      // Clearing the pose here would leave no outgoing lens to blend.
      this.tacticalReturn=null;
      this.artilleryTrackingZ=undefined;
      this.artilleryVisible=this.artilleryBlocked=false;
      this.lens=null;
    }
    captureArtilleryLaunch(e,skillId,angle){
      if(this.priorityCamera||!e.canAct())return null;
      const {active:u,b}=e,C=globalThis.HONRO_CORE,skill=C.SKILLS[skillId];
      if(!skill||skill.passive||u.side!==0||u.summoned)return null;
      const melee=C.meleeSkill(skill),rear=this.artilleryVisible&&this.artilleryView&&this.artilleryDisplay;
      const heading=(Number.isFinite(angle)?angle:u.angle)*rad-Math.PI/2;
      let launchPose;
      if(rear){
        const {position:eye,rotation,fov}=this.artilleryDisplay,position=eye.clone();
        const look=new THREE.Vector3(0,0,-1).applyQuaternion(rotation).add(position);
        launchPose={...this.artilleryPose,position,look,fov};
      }
      return {actor:u.id,skill,melee,heading,priorShot:b.shot,launchPose,actorYaw:rear?this.artilleryYaw:heading,
        option:rear?flightCamera(globalThis.HonroApp?.profile?.settings):'tactical'};
    }
    acceptArtilleryLaunch(e,capture){
      if(!capture||capture.priorShot===e.b.shot)return;
      const {skill,actor}=capture,u=e.unit(actor),shot=e.b.shot;
      if(!u)return;
      const roots=e.b.projectiles.filter(p=>p.owner===actor&&p.shot===shot);
      const followActor=skill.cls==='knight'&&(capture.melee||u.airborne||roots.some(p=>p.body));
      const representative=roots.find(p=>p.xyz&&p.id===e.b.volley?.template?.id)??
        roots.find(p=>p.xyz&&!p.child)??roots.find(p=>p.xyz);
      if(!followActor&&!representative)return;
      this.tacticalReturn=null;
      this.artilleryAttack={...capture,shot,followActor,projectile:representative?.id,
        story:new ShotStory({actor,shot,representative:representative?.id}),
        lastPoint:representative?.xyz,clock:0,phase:'launch',plain:this.reducedMotion.matches,
        flightSpeed:representative?.xyz?Math.hypot(representative.xyz.vx,representative.xyz.vy,representative.xyz.vz):0};
      if(!followActor)this.artilleryTransition=null;
      if(this.artilleryEngine!==e){
        this.artilleryEngine=e;
        const previous=e.onWorldContact;
        e.onWorldContact=(projectile,hit)=>{
          previous?.call(e,projectile,hit);
          const attack=this.artilleryAttack;
          if(mounted!==this||!attack||projectile.shot!==attack.shot||projectile.owner!==attack.actor||!hit.xyz)return;
          const at=hit.worldSurface?.point??hit.xyz;
          attack.story.contact(at,hit.unit?.id);
          if(projectile.id===attack.projectile)attack.impact??={...at};
        };
      }
    }
    artilleryFocus(e){
      const attack=this.artilleryAttack;
      if(!attack||attack.followActor||e.b.side!==0||e.b.shot!==attack.shot||e.active?.id!==attack.actor)return null;
      const {phase,reviewFocus:result}=e.b,{x,y,h}=e.active;
      if(phase!=='flight'&&phase!=='review')return null;
      // The engine names the shooter when nobody was hit. Watch where it came down instead: too short, or too far?
      const missed=attack.impact&&result&&Math.hypot(result.x-x,result.y-(y-h))<2;
      if(phase==='review'&&result&&!missed)return null;
      // The one shot while it is alone; then wherever the cast has gone: along
      // a wall it bent at, over the front that spreads, to where spirits meet.
      const view=attack.view,flying=!view||view.stage==='lone'?shotProjectile(e,attack)?.xyz:null;
      // A loosened pile is watched down its chute, not at the cut rope.
      const point=spatial.pass?.front(e.b)??spatial.gimmicks?.front(e.b)??spatial.gate?.front(e.b)??flying??(view?.points.length?view.centre:null)??attack.impact??attack.lastPoint;
      if(!point)return null;
      const lead=flying?THREE.MathUtils.clamp(attack.flightSpeed*.003,.024,.095):0;
      const ahead=lead?{x:point.x+point.vx*lead,y:point.y+point.vy*lead,z:point.z+point.vz*lead}:point;
      const contact=lead?e.sweepTerrain(point,ahead,.02):null;
      const center=contact?.point??ahead;
      const ground=spatial.support(center.x,center.y,center.z+.04)?.z??center.z;
      return {...spatial.toLegacy(center),z:Math.min(center.z,ground+5),
        speed:lead?THREE.MathUtils.clamp(17+attack.flightSpeed*.45,18,38):12,launch:attack.clock===0&&!attack.launchPose};
    }
    shoulderOpened(){return this.artilleryPose?.kind==='rear'&&!!this.artilleryPose.cutaway;}
    artilleryRearPose(e,foot,yaw,pitch,shoulder,facing=yaw,arm=this.artilleryArm){
      const base={x:foot.x,y:foot.y,z:foot.z+1.35};
      const eye=rearArtilleryEye(e,base,yaw,arm,shoulder,pitch,this.shoulderOpened());
      if(!eye)return null;
      const {position}=eye;
      return {...eye,cutaway:eye.cutaway||leavesHide(swapAxes(position),base),kind:'rear',look:artilleryLook(position,foot,yaw,pitch,7.5),
        focus:{point:new THREE.Vector3(base.x,base.z,base.y),floor:foot.z+.12,yaw:facing},
        fov:rearArtilleryFov(pitch),elevation:foot.z};
    }
    directActorPose(e,foot,yaw,pitch,phase,shoulder){
      const rear=phase==='move',base={...foot,z:foot.z+1.35};
      const zoom=this.directZoom??1,back=(rear?4.5:3)*zoom,side=rear?0:shoulder==='left'?-.5:.5;
      const {eye,position,look,fov}=followLens(base,foot,yaw,pitch,back,side);
      return {position,kind:'rear',view:rear?'move':'aim',look,
        cutaway:shoulderHidden(e,base,eye,this.shoulderOpened())||leavesHide(eye,base),fov,elevation:foot.z,
        focus:{point:new THREE.Vector3(base.x,base.z,base.y),floor:foot.z+.12,yaw}};
    }
    // The guide's start does not ride the charge (2026-12-19). A swinging
    // bell, rising gourd or coiling blade moved the hand-tool socket every
    // frame, so the predicted path shook. The point shown on the last frame
    // before the charge is held, actor-local, until release; turning or
    // tilting the aim carries it about the shoulder with the lens.
    // 손이 무기를 바꿔 쥐는 동안에는 그 기예와 태세로 마지막에 겨눈 자리를 쓰고,
    // 그런 자리가 없으면 몸에서 정한 본래 발사점을 쓴다(null). 어느 쪽이든 충전이
    // 시작된 뒤에는 바꾸지 않아 예고와 발사가 같은 원점을 읽는다.
    steadyLaunch(e,u,skill,tool,foot,{charging,angle,elevation}){
      const key=`${u.id}|${skill.id}|${e.stance?.current?.(u)?.id??''}`,yaw=(angle??u.angle??0)*rad,tilt=(elevation??0)*rad;
      const fx=Math.cos(yaw),fy=-Math.sin(yaw),pivot=foot.z+1.3;
      if(this.launchRest?.battle!==e.b)this.launchRest={battle:e.b,points:new Map()};
      const {points}=this.launchRest;
      if(!charging){
        this.launchHold=null;
        if(tool.settled){
          const dx=tool.x-foot.x,dy=tool.y-foot.y,dz=tool.z-pivot,forward=dx*fx+dy*fy,side=dx*fy-dy*fx;
          points.set(key,{side,forward:forward*Math.cos(tilt)+dz*Math.sin(tilt),up:dz*Math.cos(tilt)-forward*Math.sin(tilt)});
          return {x:tool.x,y:tool.y,z:tool.z};
        }
      }else if(this.launchHold?.key!==key||this.launchHold.battle!==e.b)this.launchHold={key,battle:e.b,local:points.get(key)??null};
      const local=charging?this.launchHold.local:points.get(key);
      if(!local)return null;
      const {side,forward:f0,up:u0}=local;
      const forward=f0*Math.cos(tilt)-u0*Math.sin(tilt),up=u0*Math.cos(tilt)+f0*Math.sin(tilt);
      return {x:foot.x+forward*fx+side*fy,y:foot.y+forward*fy-side*fx,z:pivot+up};
    }
    focusActorPose(e,u,foot,shoulder,yaw,frame){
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
    artilleryChasePose(e,shot,point,dt,view){
      const yaw=Math.hypot(point.vx,point.vy)>.3?Math.atan2(-point.vx,-point.vy):shot.yaw??shot.heading;
      const f=flightFrame({clock:shot.clock,speed:shot.flightSpeed,vx:point.vx,vy:point.vy,vz:point.vz});
      // A volley is flown with as a volley: room for its width from the first arrow.
      const room=Math.min(5.5,view.spread*1.15)+(view.live>1?1.1:0);
      shot.room=(shot.room??0)+(Math.max(shot.room??0,room)-(shot.room??0))*(1-Math.exp(-dt*3.2));
      f.back+=shot.room;f.rise+=shot.room*.38;
      const pitch=clamp(9-f.climb/rad*.36+shot.room*1.4,-12,34)*rad;
      const pace=THREE.MathUtils.clamp(5+shot.flightSpeed*.24,6,14);
      shot.yaw=shot.yaw===undefined?yaw:turnToward(shot.yaw,yaw,Math.min(1,dt*pace),dt*160*rad);
      shot.pitch=THREE.MathUtils.lerp(shot.pitch??pitch,pitch,Math.min(1,dt*pace));
      const base={x:point.x,y:point.y,z:point.z+.28};
      const safe=cameraArm(e,base,shot.yaw,f.back,f.side,f.rise,1.1);
      const wasInside=this.artilleryPose?.kind==='chase'&&this.artilleryPose.cutaway;
      this.artilleryChaseClearAge=wasInside&&safe?(this.artilleryChaseClearAge??0)+dt:0;
      const cutaway=!safe||wasInside&&!this.reducedMotion.matches&&this.artilleryChaseClearAge<.17;
      let position=safe;
      if(cutaway){
        const eye=cameraEye(base,shot.yaw,f.back,f.side,f.rise);
        if(!Number.isFinite(eye.x+eye.y+eye.z))return null;
        position=new THREE.Vector3(eye.x,eye.z,eye.y);
      }
      const returning=!!view.lead.worldConverge||view.lead.mode==='bladePull';
      const near=brink(point,{within:returning?cinema.open:cinema.brink,sweep:(from,to)=>e.sweepTerrain(from,to,.02),
        bodies:e.b.units.filter(u=>u.side===1&&!u.dead).map(u=>{const foot=this.presentedActorWorld(e,u);return {x:foot.x,y:foot.y,z:foot.z+.8,reach:1.35};})});
      // Time leans in only for the one blow that ends it.
      shot.near=near!==null&&near<cinema.brink&&view.last&&!view.lead.worldSkill&&!view.lead.worldConverge;
      shot.opening||=returning&&(near!==null||!!view.lead.worldConverge&&expiry(view.lead)<cinema.open);
      const ground=spatial.support(point.x,point.y,point.z)?.z??point.z-.8;
      return {position,cutaway,kind:'chase',home:cinema.home,look:artilleryLook(position,point,shot.yaw,shot.pitch,f.ahead),
        focus:{point:new THREE.Vector3(base.x,base.z,base.y),floor:Math.min(point.z-.2,ground+.12),yaw:shot.yaw},
        fov:f.fov,elevation:point.z};
    }
    shotBody(e,id){
      const u=e.unit(id),at=u&&this.presentedActorWorld(e,u);
      return at&&Number.isFinite(at.x+at.y+at.z)?{x:at.x,y:at.y,z:at.z,height:actorBody(u).size/mapPixelsPerMeter}:null;
    }
    // Whoever the blade can reach, seen with the one who swings it.
    strikeView(e,owner,heading){
      const me=this.shotBody(e,owner.id),reach=(owner.meleeAction?.range??0)/e.combat3d.scale+.9;
      const fx=-Math.sin(heading),fy=-Math.cos(heading),foes=[];
      for(const u of e.b.units){
        if(u.dead||u.side===owner.side||u.id===owner.id)continue;
        const at=this.shotBody(e,u.id);if(!at)continue;
        const x=at.x-me.x,y=at.y-me.y,d=Math.hypot(x,y);
        if(d<reach&&Math.abs(at.z-me.z)<2.4&&(x*fx+y*fy)>d*.3)foes.push({at,d});
      }
      foes.sort((p,q)=>p.d-q.d);
      const points=[{...me,z:me.z+.9},{...me,z:me.z+me.height*.95}];
      for(const {at} of foes.slice(0,3))points.push({...at,z:at.z+.05},{...at,z:at.z+Math.min(at.height,2.2)*.85});
      if(!foes.length)points.push({x:me.x+fx*1.7,y:me.y+fy*1.7,z:me.z+.1},{x:me.x+fx*1.7,y:me.y+fy*1.7,z:me.z+1.3});
      const n=points.length,centre=points.reduce((c,p)=>({x:c.x+p.x/n,y:c.y+p.y/n,z:c.z+p.z/n}),{x:0,y:0,z:0});
      return {stage:'strike',points,centre};
    }
    // Where a body coming down will stand, once that is nearly now.
    touchdown(v){
      const t=.34,to={x:v.x+v.vx*t,y:v.y+v.vy*t,z:v.z+v.vz*t};
      const floor=v.vz<-1?spatial.support(to.x,to.y,v.z+.5)?.z:undefined;
      return floor!==undefined&&to.z-floor<1?{x:to.x,y:to.y,z:floor}:null;
    }
    // Whoever a leap is about to pass over: from behind the one who leaps they
    // would be under the picture just when the blade comes down.
    beneath(e,owner,v){
      const me=this.shotBody(e,owner.id),n=v.vx*v.vx+v.vy*v.vy||1;
      return e.b.units.filter(u=>!u.dead&&u.side===1).map(u=>({id:u.id,at:this.shotBody(e,u.id)})).filter(({at})=>{
        if(!at)return false;
        const x=at.x-me.x,y=at.y-me.y,t=clamp((x*v.vx+y*v.vy)/n,0,.36);
        return Math.hypot(x-v.vx*t,y-v.vy*t)<2.1&&me.z+v.vz*t-at.z>.9;
      }).map(({id})=>id);
    }
    landingView(e,owner,view,at){
      const body=this.shotBody(e,owner.id),me=at?{...body,...at}:body,r=this.artilleryAttack.sweep??1.5,ring=[0,1,2,3].map(i=>({x:me.x+Math.cos(i*Math.PI/2)*r,y:me.y+Math.sin(i*Math.PI/2)*r,z:me.z+.05}));
      const under=(this.artilleryAttack.beneath??[]).map(id=>this.shotBody(e,id)).filter(Boolean).flatMap(p=>[{...p,z:p.z+.1},{...p,z:p.z+p.height*.9}]);
      // The ground to land on joins once the leap is on its way down to it.
      const points=[...at||!under.length?ring:[{...me,z:me.z+.05}],{...me,z:me.z+me.height*.95},...under,...view.stage==='result'?view.points:[]],n=points.length;
      return {...view,stage:'landing',points,centre:points.reduce((c,p)=>({x:c.x+p.x/n,y:c.y+p.y/n,z:c.z+p.z/n}),{x:0,y:0,z:0})};
    }
    // One place to stand and watch from, taken once for each thing that
    // happens and then kept: the lens steps back if the scene grows, follows
    // whoever is thrown, and never circles looking for a better one.
    artilleryStandPose(e,shot,view,dt){
      const shown=this.artilleryDisplay;if(!shown)return null;
      const storm=e.b.whirls?.at(-1),front=view.stage==='result'?spatial.pass?.front(e.b)??spatial.gimmicks?.front(e.b)??spatial.gate?.front(e.b):null;
      // 살아 있는 회오리는 한 사람보다 크다. 밑동부터 꼭대기까지 한눈에 들어오게 물러선다.
      if(storm)view={...view,points:[storm.center,{...storm.center,z:storm.center.z+storm.height}],centre:{...storm.center,z:storm.center.z+storm.height*.45}};
      else if(front)view={...view,points:[front,...view.points],centre:{x:front.x,y:front.y,z:front.z+.5}};
      else if(!view.points.length&&shot.lastPoint){
        const {x,y,z}=shot.lastPoint;view={...view,points:[{x,y,z}],centre:{x,y,z}};
      }
      if(!view.points.length||!Number.isFinite(view.centre.x+view.centre.y+view.centre.z))return null;
      const rule=STAND[view.stage],{w,h}=this.viewport??this.size(),portrait=w<h,fov=portrait?rule.tallFov??54:44,lens={fov,aspect:w/h,wide:rule.wide,tall:rule.tall};
      const rig=shot.rig??={};let s=rig.stand;
      if(s?.stage!==view.stage){
        const yaw=view.out??s?.yaw??shot.yaw??shot.actorYaw??shot.heading,near=rig.eye?.at;
        // Seen from outside the edge, on the side the eye already is.
        const beside=view.out===undefined||!near?0:Math.sin(Math.atan2(near.x-view.centre.x,near.y-view.centre.y)-yaw);
        const arm=clamp(fitArm(view.points,view.centre,yaw,rule.pitch,lens),rule.near,rule.far);
        const step=Math.max(1,view.points.length/4),seen=[view.centre,...[0,1,2,3].map(i=>view.points[Math.floor(i*step)]).filter(Boolean)].map(p=>({...p,z:p.z+.3}));
        // A pull ends at the one who pulls: that place has to be clear as well.
        const pulled=view.stage==='tether'?this.shotBody(e,shot.actor):null;
        const pick=chooseStand({yaw,lean:rule.lean,pitch:rule.pitch,portrait:portrait&&!beside,held:beside?0:s?.side,prefer:beside?Math.sign(beside):shot.shoulder==='left'?-1:1},(at,pitch)=>{
          const eye=standEye(view.centre,at,pitch,arm);
          return (seen.reduce((n,p)=>n+(e.sweepTerrain(p,eye,.08)?1:0),0)+(leavesHide(eye,seen[0])||pulled&&leavesHide(standEye(pulled,at,pitch,arm),pulled)?2:0))/seen.length;
        });
        // Stepping back for something large and then lunging at a body would
        // be two moves. The outcome is watched from about as far.
        s=rig.stand={stage:view.stage,...pick,arm:s&&s.stage!=='strike'&&view.stage==='result'?Math.min(rule.far,s.arm*.85):0,stay:0,calm:0,centre:view.centre,joined:!!rig.eye||view.stage!=='strike'};
        rig.lift??=0;
      }
      s.stay+=dt;shot.stay=s.stay;shot.near=false;
      if(view.stage!=='strike')s.centre=view.centre;
      const fit=clamp(fitArm(view.points,s.centre,s.yaw,s.pitch,lens),rule.near,rule.far);
      // Steps back at once, and closes in only when everything has gathered.
      // It never backs into a tree for the sake of the last half metre.
      const veiled=arm=>leavesHide(standEye(s.centre,s.yaw,s.pitch,arm),s.centre);
      if(view.closing)s.arm+=(fit-s.arm)*(1-Math.exp(-dt*3));
      else if(fit>s.arm+.02){
        if(!s.arm||!veiled(fit)||veiled(s.arm))s.arm=fit;
      }
      // A body dragged along can carry the view behind a tree. Come in under
      // the branches when everything fits nearer; otherwise they thin out.
      let leaves=veiled(s.arm);
      if(leaves)for(let near=s.arm-.5;near>=fit;near-=.5)if(!veiled(near)){s.arm=near;leaves=false;break;}
      const last=view.stage==='result',yaw=s.yaw+(last?s.side*(.04+.10*Math.min(2.5,s.stay)):0),arm=s.arm+(last?1.1*Math.min(1,s.stay):0);
      const goal=standEye(s.centre,yaw,s.pitch,arm);
      if(!rig.eye){
        const from=shown.position,ahead=new THREE.Vector3(0,0,-1).applyQuaternion(shown.rotation),speed=shot.yaw===undefined?0:Math.min(9,shot.flightSpeed*.3);
        const reach=Math.max(2,Math.hypot(s.centre.x-from.x,s.centre.y-from.z,s.centre.z-from.y));
        rig.eye=s.joined?{at:{x:from.x,y:from.z,z:from.y},v:{x:-Math.sin(shot.yaw??0)*speed,y:-Math.cos(shot.yaw??0)*speed,z:0}}:{at:{...goal},v:{x:0,y:0,z:0}};
        rig.look={at:s.joined?{x:from.x+ahead.x*reach,y:from.z+ahead.z*reach,z:from.y+ahead.y*reach}:{...s.centre},v:{x:0,y:0,z:0}};
        rig.fov=s.joined?shown.fov:fov;
      }
      // A wave that starts at once waits a breath, pressed down, for the eye.
      shot.arriving=view.stage==='ring'&&Math.hypot(rig.eye.at.x-goal.x,rig.eye.at.y-goal.y,rig.eye.at.z-goal.z)>arm*.16;
      // The instant of contact belongs to the blow. A large move waits it out.
      if(view.fresh)s.calm=.09;
      const pace=s.calm>0?.2:1;s.calm-=dt;
      // Whoever was met on the way may lie well behind: that is caught up with at once.
      if(s.rate===undefined)s.rate=rule.rate*(last?clamp(Math.hypot(rig.eye.at.x-goal.x,rig.eye.at.y-goal.y)/3,1,2.4):1);
      const eased=settle(rig.eye,goal,dt*pace,s.rate),look=settle(rig.look,s.centre,dt*pace,s.rate*1.7);
      const floor=spatial.support(eased.x,eased.y,eased.z+.5)?.z;
      if(floor!==undefined&&eased.z<floor+.45)eased.z=floor+.45;
      const at={...eased};
      // A bank between the lens and the spot is looked over, never cut open:
      // there is nothing to see inside the ground.
      const subject={...s.centre,z:s.centre.z+.3};
      // Something slim that the lens only passes on its way is let by.
      const most=e.sweepTerrain(subject,goal,.1)?4.5:1;
      let lift=0;while(lift<most&&e.sweepTerrain(subject,{...at,z:at.z+lift},.1))lift+=.5;
      const buried=lift>=4.5;rig.lift+=((buried?0:lift)-rig.lift)*Math.min(1,dt*(lift>rig.lift?9:2));
      at.z+=rig.lift;
      rig.fov+=(fov-rig.fov)*Math.min(1,dt*3.4);
      return {position:new THREE.Vector3(at.x,at.z,at.y),kind:'stand',joined:s.joined,stage:view.stage,home:shot.followActor?undefined:cinema.home,cutaway:buried||leaves,
        look:new THREE.Vector3(look.x,look.z,look.y),
        focus:{point:new THREE.Vector3(subject.x,subject.z,subject.y),floor:s.centre.z-.7,yaw},fov:rig.fov,elevation:s.centre.z};
    }
    // One press leaves the scene early. The outcome is already decided.
    skipAftermath(){
      const shot=this.artilleryAttack;
      if(!shot||shot.phase!=='after'||shot.skip||shot.stay<.25)return false;
      return shot.skip=true;
    }
    // A bending arrow can carry its guide off the side of the screen. The lens
    // turns toward the bend by as much as it takes to hold the far half of the
    // path, never more, and leaves the bow where it stood. The aim does not move.
    // Charging lengthens the path, so the turn may only grow until release.
    leadBend(pose,frame,dt,aiming,reduce){
      const path=aiming&&pose&&frame.skill?.mode==='spinArrow'?this.pred?.points:null;
      let want=0;
      if(path?.length>3){
        const look=pose.look.clone().sub(pose.position),yaw=Math.atan2(look.z,look.x);
        const wide=Math.tan(pose.fov*rad/2)*(this.viewport?this.viewport.w/this.viewport.h:16/9);
        const across=(x,z)=>{const a=Math.atan2(z-pose.position.z,x-pose.position.x)-yaw,t=Math.atan2(Math.sin(a),Math.cos(a));return Math.tan(clamp(t,-1.3,1.3))/wide;};
        const shift=pose.anchor?pose.anchor.x-across(pose.anchor.point.x,pose.anchor.point.z):0;
        let left=0,right=0;
        for(let i=path.length>>1;i<path.length;i++){const q=path[i].xyz??path[i];if(!Number.isFinite(q.x+q.y))continue;const at=across(q.x,q.y)+shift;left=Math.min(left,at+.70);right=Math.max(right,at-.70);}
        const over=right>-left?right:left;
        want=clamp(Math.atan(over*wide),-bendLead,bendLead);
      }
      const now=this.bendTurn??0;
      if(frame.charging&&Math.abs(want)<Math.abs(now)&&path)want=now;
      this.bendTurn=reduce?want:now+(want-now)*(1-Math.exp(-dt*5));
      if(Math.abs(this.bendTurn)<1e-4)this.bendTurn=0;
      if(!pose||!this.bendTurn||!aiming)return;
      const turn=this.bendTurn,arm=pose.look.clone().sub(pose.position);
      pose.look=pose.position.clone().add(new THREE.Vector3(arm.x*Math.cos(turn)-arm.z*Math.sin(turn),arm.y,arm.x*Math.sin(turn)+arm.z*Math.cos(turn)));
      if(pose.anchor){
        const wide=Math.tan(pose.fov*rad/2)*(this.viewport?this.viewport.w/this.viewport.h:16/9);
        pose.anchor={...pose.anchor,x:clamp(pose.anchor.x-Math.tan(turn)/wide,-.78,.78)};
      }
    }
    updateArtilleryCamera(e,dt,frame,shown){
      const priority=this.priorityCamera,previous=this.artilleryPose;
      const ready=e.canAct(),owner=e.active,reduce=this.reducedMotion.matches;
      const phase=e.b.phase;
      let attack=this.artilleryAttack;
      if(attack&&(priority||globalThis.HonroAttackCamera?.blocksFocus(this)||e.b.side!==0||
        e.b.shot!==attack.shot||owner?.id!==attack.actor||
        phase!=='flight'&&phase!=='review'&&!(phase==='aim'&&attack.followActor&&owner?.retreat))){
        this.artilleryAttack=attack=null;
      }
      if(!this.artilleryView&&!frame.focus&&!attack&&!previous&&!this.artilleryTransition)return;
      const {direct,focus,shoulder}=frame;
      const airborne=direct&&owner?.jumping&&phase==='aim'&&e.b.side===0&&!this.uiBlocked?.();
      const ownerAllowed=!direct||!this.uiBlocked?.()&&!globalThis.HonroAttackCamera?.blocksFocus(this);
      const canAim=(this.artilleryView||focus)&&!priority&&ownerAllowed&&owner?.side===0&&(ready||airborne);
      let pose=null;
      let duration=.30;
      if(e.flow&&!priority&&!this.cutscene){
        const f=e.flow,foot=this.presentedActorWorld(e,owner);
        // Give the pair headroom and space below the nearer feet. Leave
        // both the orbit and the player's zoom setting free throughout.
        const pair=f.sodan&&f.friends.get(f.sodan)?.stay&&f.request!=='closed'&&f.neighbour(owner)===f.sodan;
        f.pairSpace=(f.pairSpace??0)+((pair?1:0)-(f.pairSpace??0))*(1-Math.exp(-dt*3));
        const base={...foot,z:foot.z+1.4-.28*f.pairSpace},arm=f.zoom*(4.6+1.18*f.pairSpace);
        const back=arm*Math.cos(f.pitch),rise=arm*Math.sin(f.pitch);
        // Look over the free shoulder while taking hold. Keep the player's
        // own yaw and pitch. The ordinary wall sweep owns the entire offset.
        const target=f.grip?1:0;
        f.shoulder=(f.shoulder??0)+(target-(f.shoulder??0))*(1-Math.exp(-dt*6));
        const eye=cameraArm(e,base,f.yaw,back,1.12*f.shoulder,rise,0);
        const span=Math.hypot(eye.x-base.x,eye.z-base.y,eye.y-base.z);
        // Shorten before crossing the wall. Ease back out after a pillar.
        f.arm=Math.min(span,(f.arm??span)+dt*7);
        eye.lerp(new THREE.Vector3(base.x,base.z,base.y),1-f.arm/Math.max(.001,span));
        this.artilleryYaw=f.yaw;this.artilleryPitch=f.pitch;
        pose={position:eye,kind:'rear',view:'move',look:artilleryLook(eye,foot,f.yaw,f.pitch,8),
          fov:58,elevation:foot.z,focus:{point:new THREE.Vector3(base.x,base.z,base.y),floor:foot.z+.12,yaw:f.yaw}};
      }else if(canAim){
        const foot=shown??this.presentedActorWorld(e,owner);
        const heading=frame.angle*rad-Math.PI/2;
        if(this.artilleryActor!==owner.id){
          this.artilleryActor=owner.id;
          this.artilleryYaw=heading;
          this.artilleryHeading=heading;
          this.artilleryObserver=null;
        }
        const yaw=direct?(frame.directYaw??heading):
          this.artilleryObserver?.yaw??(this.artilleryAiming&&ready?heading:this.artilleryHeading??heading);
        const amount=reduce?1:Math.min(1,dt*16);
        // An explicit orbit and tactical tracking retain their own easing.
        this.artilleryYaw=frame.aiming&&!this.artilleryObserver?heading:turnToward(this.artilleryYaw??yaw,yaw,amount);
        if(!this.artilleryObserver&&(this.artilleryAiming||this.artilleryHeading===undefined))this.artilleryHeading=heading;
        const aimPitch=artilleryCameraPitch((frame.aiming?frame.elevation:this.artilleryElevation)??0,this.artilleryArm);
        const pitch=direct?clamp(aimPitch+frame.directPitch*rad*.22,-35*rad,55*rad):
          this.artilleryObserver?.pitch??aimPitch;
        this.artilleryPitch=THREE.MathUtils.lerp(this.artilleryPitch??pitch,pitch,amount);
        pose=direct?this.directActorPose(e,foot,this.artilleryYaw,this.artilleryPitch,frame.directPhase,shoulder):
          this.artilleryRearPose(e,foot,this.artilleryYaw,this.artilleryPitch,shoulder,this.artilleryAiming?heading:yaw);
        if(focus&&pose)pose=this.focusActorPose(e,owner,foot,pose,this.artilleryYaw,frame);
      }else if(attack&&!ready){
        attack.clock+=dt;attack.shoulder=shoulder;
        const projectile=shotProjectile(e,attack),{story}=attack;
        if(projectile)attack.lastPoint=projectile.xyz;
        let view=attack.view=story.read(e.b,id=>this.shotBody(e,id),dt,z=>HONRO_CORE.stakeRanges(e,z).effect/HONRO_CORE.COMBAT_UNITS_PER_METER,
          at=>spatial.support(at.x,at.y,at.z+.5));
        if(attack.phase!=='resolve'){
          const activeBody=attack.melee?['flight','review'].includes(e.b.phase):
            attack.followActor&&(owner.airborne||e.b.phase==='flight'&&attack.clock<.22);
          if(activeBody){
            const foot=this.presentedActorWorld(e,owner);
            const velocity=owner.airborne?projectile?.xyz:null;
            const yaw=velocity&&Math.hypot(velocity.vx,velocity.vy)>.6?
              Math.atan2(-velocity.vx,-velocity.vy):attack.heading;
            attack.actorYaw=turnToward(attack.actorYaw??attack.heading,yaw,Math.min(1,dt*6),dt*70*rad);
            // A leap that breaks the ground is waited for where it comes down.
            const breach=velocity&&projectile.mode==='warriorBreach'&&!attack.plain;
            if(breach)attack.sweep=HONRO_CORE.crossfallRule(projectile.skillRank).radius;
            const due=breach?attack.due??=this.touchdown(velocity):null;
            // A dash is run with up to the first cut. From there the eye keeps its
            // ground, and whoever dashes goes on through the picture.
            const through=velocity&&!attack.plain&&story.struck.size>0;
            if(velocity&&!attack.plain&&!through&&!attack.beneath?.length)attack.beneath=this.beneath(e,owner,velocity);
            if((due||through||attack.beneath?.length)&&this.artilleryDisplay){
              pose=this.artilleryStandPose(e,attack,this.landingView(e,owner,view,due),dt);
            }else if(attack.melee&&!attack.plain&&this.artilleryDisplay){
              // One close place for every cut, and after the last one the body it threw.
              const swinging=!!owner.meleeAction||attack.clock<.1;
              pose=this.artilleryStandPose(e,attack,swinging||!story.struck.size?this.strikeView(e,owner,attack.heading):view,dt);
              if(!attack.launchPose)duration=.20;
            }else{
              // The floor it will land on opens up below a falling body.
              const fall=velocity?ease(-velocity.vz/(Math.hypot(velocity.vx,velocity.vy,velocity.vz)||1),.25,.85):0;
              attack.fall=(attack.fall??0)+(fall-(attack.fall??0))*(1-Math.exp(-dt*6));
              pose=this.artilleryRearPose(e,foot,attack.actorYaw,(this.artilleryPitch??13*rad)+attack.fall*13*rad,shoulder,undefined,this.artilleryArm*(1+.38*attack.fall));
            }
            attack.phase=pose?'launch':'resolve';
          }else if(attack.followActor&&!attack.melee&&!attack.plain&&previous){
            pose=this.artilleryStandPose(e,attack,this.landingView(e,owner,view),dt);
            attack.phase=pose?'stand':'resolve';
          }else if(!attack.followActor&&attack.option==='chase'&&projectile&&view.stage==='lone'&&!attack.rig&&
            !(attack.plain&&attack.impact)&&!(attack.opening&&!attack.plain)){
            pose=this.artilleryChasePose(e,attack,projectile.xyz,dt,view);
            attack.phase=pose?'chase':'resolve';
            duration=THREE.MathUtils.clamp(.40-attack.flightSpeed*.006,.18,.34);
          }else if(!attack.followActor&&attack.option==='chase'&&!attack.plain){
            if(view.stage==='lone'){
              // Before the hook bites or the spirits rise, their way is already open.
              view={...view,...attack.opening&&story.foresee(projectile,id=>this.shotBody(e,id))||{stage:'volley'}};
            }
            pose=this.artilleryStandPose(e,attack,view,dt);
            attack.phase=!pose?'resolve':view.live?'stand':'after';
            attack.slow=!story.complex;
            if(attack.skip&&e.b.phase==='review')e.b.reviewLeft=Math.min(e.b.reviewLeft??0,.02);
          }else{
            attack.phase='resolve';
          }
        }
        if(attack.phase==='resolve'){
          const quickContact=(attack.impact||!projectile)&&attack.clock<.27;
          duration=quickContact ? .22 : (attack.followActor||attack.option==='chase') ? .40 : .30;
        }
      }
      this.leadBend(pose,frame,dt,canAim&&frame.aiming,reduce);
      if(previous?.home&&!pose?.home&&!attack?.skip)duration=previous.home;
      e.cinemaReview=attack&&attack.option==='chase'&&!attack.followActor&&!attack.plain?RESULT[attack.story.complex?'complex':'plain']:0;
      if(attack)attack.pace=shotPace(attack,dt);
      this.canvas.closest('.battle')?.toggleAttribute('data-shot-cinema',!!e.cinemaReview&&!attack.skip&&attack.phase!=='launch'&&attack.phase!=='resolve');
      this.artilleryPose=pose;
      this.artilleryVisible=pose?.kind==='rear';
      this.artilleryBlocked=canAim&&!pose;
      this.cutawayDt=dt;
      const wasTransitioning=!!this.artilleryTransition;
      if(priority||reduce)this.artilleryTransition=null;
      else if((pose?.kind!==previous?.kind&&!pose?.joined||pose?.view!==previous?.view||pose?.kind==='chase'&&pose.cutaway!==previous?.cutaway)&&this.artilleryDisplay){
        const {position,rotation,fov}=this.artilleryDisplay;
        const sameView=pose?.kind===previous?.kind&&pose?.view===previous?.view;
        this.artilleryTransition={position:position.clone(),rotation:rotation.clone(),fov,age:0,
          duration:sameView ? .22 : duration,anchor:previous?.anchor,focusActor:previous?.focusActor,cutaway:previous?.cutaway,focus:previous?.focus,hold:!pose&&(previous?.home||previous?.kind==='stand')?previous.look.clone():null};
      }
      if(this.artilleryTransition){
        this.artilleryTransition.age+=dt;
        if(this.artilleryTransition.age>=this.artilleryTransition.duration)this.artilleryTransition=null;
      }
      if(pose||previous||wasTransitioning)this.lens=null;
    }
    orbitCamera(dx,dy){
      if(Math.abs(dx)+Math.abs(dy)<.001)return;
      if(this.artilleryView&&!this.priorityCamera&&this.lastEngine?.canAct()){
        const yaw=this.artilleryObserver?.yaw??this.artilleryYaw??0;
        const pitch=this.artilleryObserver?.pitch??this.artilleryPitch??0;
        const next={yaw:yaw-dx*.36*rad,pitch:clamp(pitch+dy*.28*rad,-55*rad,75*rad)};
        if(next.yaw===yaw&&next.pitch===pitch)return;
        globalThis.HonroReinforcementCamera.cancel(this,true);
        this.artilleryObserver=next;
        return;
      }
      const yaw=THREE.MathUtils.euclideanModulo(this.viewYaw-dx*.36*rad,2*Math.PI);
      const pitch=clamp(this.viewPitch+dy*.28*rad,25*rad,80*rad);
      if(yaw===this.viewYaw&&pitch===this.viewPitch)return;
      globalThis.HonroReinforcementCamera.cancel(this,true);
      this.viewYaw=yaw;this.viewPitch=pitch;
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
      // One continuous zoom: the farthest manual zoom out reaches across the
      // map's own extent, never closer than the shared viewport profile.
      const reach=h=>mapReach?h/(2*Math.tan(fov*rad/2)*mapReach*mapPixelsPerMeter):Infinity;
      const min=Math.min(this.cutscene?.shot?.kind==='establish'?limit.normal*.36:tacticalZoom(view.w,view.h).min,reach(view.h));
      const zoom=THREE.MathUtils.clamp(want,min,limit.max);
      return {x:THREE.MathUtils.clamp(x,cameraBounds[0],cameraBounds[2]),
        y:THREE.MathUtils.clamp(y,cameraBounds[1],cameraBounds[3]),zoom};
    }
    currentLens(){
      const {w,h}=this.viewport??this.size(),k=this.zoomLevel;
      const cx=this.cx??field.width/2,cy=this.cy??field.height/2;
      const fixed=this.authoredCamera||globalThis.HonroReinforcementCamera?.active(this);
      const release=this.storyTween?.released?this.storyTween.progress??0:1;
      const shortestYaw=Math.atan2(Math.sin(this.viewYaw),Math.cos(this.viewYaw));
      const viewYaw=fixed?(this.cutscene?.focusYaw??0):release===1?this.viewYaw:shortestYaw*release;
      const requestedPitch=fixed?(this.cutscene?.focusPitch??defaultPitch):THREE.MathUtils.lerp(defaultPitch,this.viewPitch,release);
      const current=this.lens,focusZ=this.cutscene?.focusZ??this.focusHeight,medium=this.cutscene?.mediumPose;
      if(current&&current.cx===cx&&current.cy===cy&&current.k===k&&current.w===w&&current.h===h&&
         current.viewYaw===viewYaw&&current.requestedPitch===requestedPitch&&current.focusZ===focusZ&&current.medium===medium)return current;
      const view=setView(cx,cy,k,w,h,viewYaw,requestedPitch,focusZ,camera,aim,!this.cutscene||skyReach>8);
      let {distance,pitch}=view;
      let yaw=viewYaw;
      const pose=medium??this.artilleryPose,transition=medium?null:this.artilleryTransition;
      let cutawayFocus=pose?.focus,cutawayProgress=pose?.cutaway?1:0,inside=pose?.cutaway?1:0;
      const elevation=pose?.elevation??aim.y;
      if(pose||transition){
        if(pose){
          camera.position.copy(pose.position);
          camera.lookAt(pose.look);
          camera.fov=pose.fov;
        }
        if(transition){
          const t=transition.age/transition.duration,mix=t*t*(3-2*t);
          const end=camera.position.clone(),start=transition.position;
          const next=camera.position,held=transition.hold&&!pose;
          // On the way home the outcome stays where it was in the picture: the
          // eye climbs around it to the tactical stand instead of turning away.
          if(held){
            next.copy(homeward(start,transition.hold,end,aim,mix));
            // Branches that the way back leads through thin out for it.
            transition.leaves??=[.25,.5,.75].some(m=>leavesHide(swapAxes(homeward(start,transition.hold,end,aim,m)),swapAxes(transition.hold)));
          }
          else next.copy(start).lerp(end,mix);
          // Only an intermediate eye close enough to the rear target can use the local mask.
          const blendCutaway=(pose?.kind==='rear'||pose?.cutaway||transition.cutaway)&&pose?.focus&&next.distanceTo(pose.focus.point)<8.5;
          const crossed=!!this.lastEngine.sweepTerrain(swapAxes(end),swapAxes(next),.20);
          if(blendCutaway&&crossed)cutawayProgress=1;
          if(!blendCutaway&&crossed){
            camera.position.copy(end);
            this.artilleryTransition=null;
          }else{
            if(held)camera.lookAt(local.copy(transition.hold).lerp(aim,mix));
            else camera.quaternion.slerp(transition.rotation,1-mix);
            camera.fov=THREE.MathUtils.lerp(transition.fov,camera.fov,mix);
            inside=THREE.MathUtils.lerp(transition.cutaway?1:0,inside,mix);
            if(!pose){cutawayFocus=transition.focus;cutawayProgress=transition.leaves?inside=Math.min(1,3-3*mix):transition.cutaway?1-mix:0;}
          }
        }
        distance=h/(2*Math.tan(camera.fov*rad/2)*k*mapPixelsPerMeter);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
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
        camera.getWorldDirection(local);
        yaw=Math.atan2(-local.x,-local.z);
        pitch=Math.asin(clamp(-local.y,-1,1));
      }
      if(!layered||pose||transition||this.priorityCamera||this.cutscene)
        cutaway.update(camera.position,this.priorityCamera?null:cutawayFocus,cutawayProgress,inside,this.cutawayDt??0,this.reducedMotion.matches);
      this.cutawayDt=0;
      const screen=(x,y)=>{
        const p=projection.inverse(x,y);
        const at=toScreen(terrain.position(p.x,p.y),w,h,k,distance);
        // Behind-camera objectives still indicate their direction at the near edge.
        return at.depth>.08?at:{...at,x:w/2+Math.sign(local.x)*w/2,y:h+32};
      };
      const corners=packet.cte?undefined:[[0,0],[w,0],[w,h],[0,h]].flatMap(([x,y])=>{
        const p=planePoint(x,y,w,h,elevation)??(pose&&screenRay(x,y,w,h).at(camera.far*.5,new THREE.Vector3()));
        if(!p)return [];
        // Reproject each corner against the surface under its horizontal
        // footprint. Off-map rays keep the focus plane for minimap clipping.
        const floor=spatial.elevated&&spatial.support(p.x,p.z,Infinity,t=>t.landable||t.kind==='water');
        const contact=floor&&planePoint(x,y,w,h,floor.z);
        const q=terrain.legacy(contact||p);
        return [projection.forward(q.x,q.y)];
      });
      return this.lens={medium,cx,cy,k,w,h,screen,corners,distance,elevation,yaw,viewYaw,requestedPitch,pitch,focusZ,opticalX:w/2};
    }
    minimapView(){
      const lens=this.currentLens();
      if(lens.minimap)return lens.minimap;
      const {w,h,elevation}=lens;
      const direction=swapAxes(camera.getWorldDirection(new THREE.Vector3()));
      const focus=swapAxes(planePoint(w/2,h/2,w,h,elevation)??aim);
      const corners=[[0,0],[w-.001,0],[w-.001,h-.001],[0,h-.001]].map(([x,y])=>{
        const hit=fieldHit(x,y,w,h);
        if(hit)return {x:hit.x,y:hit.y};
        // Rays beyond terrain still bound the view, including those above
        // the horizon. The minimap clips the result to playable world XY.
        const p=planePoint(x,y,w,h,elevation)??screenRay(x,y,w,h).at(camera.far,new THREE.Vector3());
        return {x:p.x,y:p.z};
      });
      return lens.minimap={focus,direction,corners};
    }
    translateView(dx,dz){
      const expected={x:aim.x+dx,y:aim.z+dz,z:aim.y};
      const q=spatial.toLegacy(expected);
      const at=projection.forward(q.x,q.y);
      this.placeCamera(at.x,at.y);
    }
    canPanScreen(){return !this.artilleryView||!this.lastEngine?.canAct();}
    panScreen(from,to){
      if(!this.canPanScreen())return;
      const {w,h,elevation}=this.currentLens();
      const a=planePoint(from.x,from.y,w,h,elevation),b=planePoint(to.x,to.y,w,h,elevation);
      if(!a||!b)return;
      const x=this.cx,y=this.cy;
      this.translateView(a.x-b.x,a.z-b.z);
      if(Math.hypot(this.cx-x,this.cy-y)>.001)globalThis.HonroReinforcementCamera.cancel(this,true);
    }
    zoom(f,x,y,gesture=false){
      if(this.artilleryView&&!this.priorityCamera&&this.lastEngine?.canAct()){
        if(this.directView?.()){this.directZoom=clamp((this.directZoom??1)/f,.76,1.55);return;}
        this.artilleryArm=clamp(this.artilleryArm/f,3,8);
        return;
      }
      const {w,h,elevation}=this.currentLens();
      const zoom=this.cameraLimits(this.cx,this.cy,this.zoomLevel*f).zoom;
      if(Math.abs(zoom-this.zoomLevel)<1e-6)return;
      const surface=surfacePoint(x,y,w,h);
      if(surface)this.surfaceHint=surface.y;
      const anchor=surface??planePoint(x,y,w,h,elevation);
      globalThis.HonroReinforcementCamera.cancel(this,gesture);
      this.placeCamera(this.cx,this.cy,zoom);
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
    aimHudCamera(){
      // The lens is already resolved for this rendered frame.
      return camera.matrixWorldInverse.elements;
    }
    screenXYZ(point){
      const {w,h,k,distance}=this.currentLens();
      return toScreen(combatPoint.set(point.x,point.z,point.y),w,h,k,distance);
    }
    questProjection(point,{w,h}){
      const at=toScreen(combatPoint.set(point.x,point.z,point.y),w,h),matrix=camera.projectionMatrix.elements;
      at.bearingX=local.x*matrix[0]*w;at.bearingY=-local.y*matrix[5]*h;
      return at;
    }
    questSiteVisible(id,point){
      const eye={x:camera.position.x,y:camera.position.z,z:camera.position.y};
      const cache=this.questOcclusion??=new Map(),prior=cache.get(id),now=performance.now();
      if(prior&&now-prior.at<500&&prior.cutaway===cutaway.active&&
        Math.hypot(prior.eye.x-eye.x,prior.eye.y-eye.y,prior.eye.z-eye.z)<.055&&
        Math.hypot(prior.point.x-point.x,prior.point.y-point.y,prior.point.z-point.z)<.02)return prior.visible;
      const visible=cameraSeesBody(spatial.collision,eye,[point],cutaway.faded);
      if(cache.size>=8&&!cache.has(id))cache.clear();
      cache.set(id,{eye,point,at:now,visible,cutaway:cutaway.active});
      return visible;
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
      return fieldHit(x,y,w,h,true)?.point??null;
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
    frameDialogueMedium(e,points,speaker,flank){
      const {w,h}=this.viewport??this.size();
      const [{world:a},{world:b}]=points,{world:p,u}=points[speaker];
      const height=actorBody(u).size/mapPixelsPerMeter;
      const focus={...p,z:p.z+height*.74};
      const from=terrain.legacy(new THREE.Vector3(p.x,p.z,p.y)),at=projection.forward(from.x,from.y);
      const frame={...this.cameraLimits(at.x,at.y,fieldZoom(w,h).normal),z:focus.z};
      for(const sign of flank?[flank]:[1,-1]){
        for(const back of [1.05,.87,1.24])for(const side of [.65,.89]){
          const candidate=dialogueEye(a,b,speaker===0,sign,height*back,height*side);
          for(const rise of [.87,1.04]){
            const eye={...candidate,z:p.z+height*rise};
            const floor=spatial.support(eye.x,eye.y,skyReach>8?eye.z+.3:Infinity);
            if(floor&&floor.z+.3>eye.z||e.sweepTerrain(focus,eye,.19))continue;
            const position=new THREE.Vector3(eye.x,eye.z,eye.y);
            const look=new THREE.Vector3(focus.x,focus.z+height*.06,focus.y);
            return {frame,position,look,fov:44,elevation:p.z,flank:sign,kind:'dialogue'};
          }
        }
      }
      return null;
    }
    encounterScreen(at){
      const p=this.screenXYZ(at);
      return {...p,right:local.x,down:-local.y};
    }
    encounterCover(){
      const {h}=this.viewport??this.size(),deck=this.uiMarkerBounds;
      return [...(this.actingMarkerCover?.rects??[]),...(deck?[{...deck,bottom:h}]:[])];
    }
    fieldCoverage(points,margin){
      const {w,h}=this.currentLens(),eye=swapAxes(camera.position);
      const cover=this.encounterCover();
      let count=0,occluded=0;
      for(const {u,world:at} of points){
        const height=u?actorBody(u).size/mapPixelsPerMeter:.25;
        const torso={...at,z:at.z+height*.58};
        const samples=[at,torso,{...at,z:at.z+height}];
        const visible=samples.map(p=>this.screenXYZ(p)).every(p=>p.depth>.1&&
          p.x>=w*margin&&p.x<=w*(1-margin)&&p.y>=h*margin&&p.y<=h*(1-margin)&&
          !cover.some(r=>p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom));
        if(!visible)continue;
        if(!cameraSeesBody(spatial.collision,eye,[torso,samples[2]]))occluded++;
        else count++;
      }
      return {coverage:count/(points.length||1),occluded:occluded>0&&count===0};
    }
    frameCutscene(points,maxZoom,focusHeight,options={}){
      const {yaw=0,pitch=defaultPitch,minZoom=0,field=false}=options;
      const {w,h}=this.viewport??this.size();
      const fit=this.fitCamera??=new THREE.PerspectiveCamera(fov,1,camera.near,camera.far);
      const look=this.fitLook??=new THREE.Vector3();
      const bounds=points.flatMap(({u,world:p})=>{
        if(!p)return [];
        const radius=u?Math.max(.4,actorBody(u).rx/mapPixelsPerMeter):.38;
        const height=u?Math.max(1.65,actorBody(u).size/mapPixelsPerMeter):.7;
        return [-radius,radius].flatMap(dx=>[0,height].map(dz=>
          new THREE.Vector3(p.x+Math.cos(yaw)*dx,p.z+dz,p.y-Math.sin(yaw)*dx)));
      });
      if(!bounds.length)return null;
      const box=new THREE.Box3().setFromPoints(bounds);
      const mid=box.getCenter(new THREE.Vector3());
      const base=terrain.legacy(mid),at=projection.forward(base.x,base.y);
      let view=this.cameraLimits(at.x,at.y,maxZoom);
      const z=focusHeight?mid.y:undefined,cover=field?this.encounterCover():[];
      let held=false;
      for(let i=0;i<8;i++){
        const {distance}=setView(view.x,view.y,view.zoom,w,h,yaw,pitch,z,fit,look);
        const sample=bounds.map(p=>toScreen(p,w,h,view.zoom,distance,fit));
        const left=Math.min(...sample.map(p=>p.x)),right=Math.max(...sample.map(p=>p.x));
        const top=Math.min(...sample.map(p=>p.y)),bottom=Math.max(...sample.map(p=>p.y));
        let safeTop=h*.09,safeBottom=h*(field ? .85 : .72);
        for(const rect of cover){
          if(rect.left>right||rect.right<left)continue;
          if(rect.top<h*.24)safeTop=Math.max(safeTop,rect.bottom+6);
          if(rect.bottom>h*.8&&rect.top>h*.56)safeBottom=Math.min(safeBottom,rect.top-6);
        }
        const dx=(left+right)/2-w*.5,dy=(top+bottom-safeTop-safeBottom)/2;
        // Whether this lens really holds every subject is reported: the
        // encounter camera narrows its subject before it accepts a miss.
        held=left>=w*.07&&right<=w*.93&&top>=safeTop&&bottom<=safeBottom&&sample.every(p=>p.depth>.1);
        if(held&&Math.abs(dx)<w*.05&&Math.abs(dy)<h*.07)break;
        const point=planePoint(w/2+dx,h/2+dy,w,h,look.y,fit);
        const p=point&&terrain.legacy(point),next=p&&projection.forward(p.x,p.y);
        if(!next||sample.some(p=>p.depth<=.1))view=this.cameraLimits(view.x,view.y,Math.max(minZoom,view.zoom*.78));
        else view=this.cameraLimits(next.x,next.y,(right-left>w*.85||bottom-top>(field?safeBottom-safeTop:h*.62))?Math.max(minZoom,view.zoom*.85):view.zoom);
      }
      return {...view,z,fit:held};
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
      const selectable=u=>this.renderedEngine?.playerSpiritVisible(u)??true;
      const unit=this.actors3d.pick(ray,Infinity,selectable);
      if(!unit)return null;
      // Only the nearest selectable box can win. Geometry behind that
      // contact cannot occlude it. Restore the shared ray for terrain aim.
      const {pickBounds}=this.actors3d.entries.get(unit.id);
      const distance=ray.origin.distanceTo(ray.intersectBox(pickBounds,combatPoint));
      const far=caster.far;
      try{
        caster.far=distance;
        pickSegment.makeEmpty().expandByPoint(ray.origin).expandByPoint(combatPoint);
        const candidates=unitOccluders.filter(mesh=>!mesh.shadowCullBox||
          pickSegment.intersectsBox(pickSector.copy(mesh.shadowCullBox).applyMatrix4(mesh.matrixWorld)));
        const landHits=caster.intersectObjects(candidates,false);
        if(cutaway.active)return firstVisible(landHits)||propsReport.visualOccluded(caster,firstVisible,distance)?null:unit;
        if(landHits.length)return null;
        const prop=propsReport.pick?propsReport.pick(ray,distance+1e-7):caster.intersectObject(props,true)[0];
        return prop&&prop.distance<=distance?null:unit;
      }finally{caster.far=far;}
    }
    render(e,dt,selected,power,charging,effectDt=dt,paused=false,frameAt){
      if(this.worldReleased||this!==mounted||!slot?.gl||slot.gl.isContextLost()||!lighting||document.hidden)return;
      if(this.fieldBatch?.generation===slot.generation&&this.fieldBatch.linking())return;
      if(this.canvas.isConnected&&screen.parentNode!==this.canvas.parentNode)this.canvas.before(screen);
      const now=performance.now(),elapsed=(now-(this.effectFrameAt??now))/1000;
      this.effectFrameAt=now;
      let visibleDt=paused||document.hidden?0:Math.min(.20,elapsed);
      this.renderedEngine=e;
      const {b}=e,previous=this.reviewFrame;
      const sameReview=previous?.engine===e&&previous.phase===b.phase&&previous.active===b.active&&previous.shot===b.shot&&
        previous.summonStage===b.summonTurn?.stage&&previous.summonIndex===b.summonTurn?.index;
      // Advance only a review that has been displayed. Commit its turn
      // boundary before drawing the camera and HUD for the incoming actor.
      const previousActor=b.active;
      e.visualReviewManaged=true;
      if(slot.state==='active')e.advanceVisualReview(sameReview?visibleDt:0,!sameReview||previous.effects);
      this.syncAim3dTurn?.();
      // Sodan's 개안 opens like an eye (user, 2026-12-15): the lids close
      // from above and below, the sight changes while they are shut, and
      // they open again, .3 s in all. Presentation only; the stance itself
      // changes at once.
      const sight=!this.cutscene&&!this.storyFrozen&&e.stance.current(e.active)?.id==='sight';
      const blinkActor=e.active?.id??null,sameEyes=this.spiritBlinkActor===blinkActor;
      this.spiritBlinkActor=blinkActor;
      this.spiritBlink=spiritBlink(this.spiritBlink,sight,performance.now(),!sameEyes||this.reducedMotion.matches||!!this.cutscene);
      this.spiritViewing=this.spiritBlink.shown;
      // STANCE-SHOW: the switch and the stance in force (stance-presence.mjs).
      const stanceId=!this.cutscene&&!this.storyFrozen?e.stance.current(e.active)?.id??null:null;
      const stanceClock=performance.now()/1000;
      this.stanceState=trackStance(this.stanceState,e.active?.id??null,stanceId,stanceClock);
      this.actors3d.stanceSwitch=this.reducedMotion.matches?null:{unit:e.active?.id,state:this.stanceState,now:stanceClock};
      const app=globalThis.HonroApp;
      if(previousActor!==b.active&&app?.scene===this){
        ({selected,power,charging}=app);
      }
      this.prepareFrame(e,dt,paused);
      if(!this.artilleryView)this.restoreTacticalCamera();
      const pacer=this.pacer;
      const scheduled=frameAt!==undefined&&app?.scene===this&&slot.state==='active'&&!app.sceneEntry;
      // Opening a menu may start a return from the sight. Its clock is
      // frozen at zero too. Resume that blend on the first tick after close.
      const menu=scheduled&&paused&&!dt&&!effectDt&&!charging&&sameReview&&!app.dialogue&&!app.done&&
        !this.cutscene&&!this.storyFrame&&!this.storyTween&&!this.storyFrozen&&!this.pendingLaunch&&
        !this.actors3d.pending.size&&!this.fieldBatch&&app.modal?.classList.contains('open')&&
        (app.modalKind==='pause-dialog'||app.modalKind==='settings-dialog'||app.modalKind==='settings-help');
      const resume=pacer.held;
      if(pacer.holdMenu(frameAt,menu))return;
      const paced=scheduled&&(pacer.settings.idle||pacer.settings.fps)&&!paused&&!charging&&sameReview;
      const quiet=paced&&quietBattle(this,app,b,now);
      const submit=pacer.due(frameAt??now,quiet,0,resume||!scheduled||!sameReview||this.selectionChanged);
      // Keep HPX, camera ownership and visual reviews on the app clock. Only
      // coalesce passive poses and scenery while the player is thinking.
      this.motionTime??=0;
      if(!paused)this.motionTime+=dt;
      if(!submit&&paced&&(pacer.coast||quiet&&frameAt-pacer.quietSince>=400)){
        this.time+=dt;
        pacer.effects+=effectDt;pacer.visible+=visibleDt;pacer.passive+=dt;
        return;
      }
      if(!paused){effectDt+=pacer.effects;visibleDt+=pacer.visible;}
      const tick=dt;
      if(!paused&&sameReview)dt+=pacer.passive;
      pacer.effects=pacer.visible=pacer.passive=0;
      if(!paused)this.hitStop.step(dt);
      const start=performance.now();
      const time=this.reducedMotion.matches?0:this.time;
      this.activeTargets=activeTargets(this,e);
      const C=globalThis.HONRO_CORE,skill=C.SKILLS[selected],owner=e.active;
      const direct=!!this.directView?.(),aiming=!!this.aimMode?.(),focus=!!this.firstPersonView?.(aiming);
      let guidePower=charging?power:owner?.lastPower??power;
      // A previous shot can cost more than the current actor can pay. In
      // that case preview the start of a new charge with the same simulator.
      if(e.usesHybridAim&&aiming&&!charging&&guidePower&&owner&&skill&&
        !e.canAfford(skill,owner,guidePower)&&e.canAfford(skill,owner,0))guidePower=0;
      const input={skill,power,charging,angle:owner?.angle,elevation:owner&&skill?e.aimElevation?.(owner,skill)?.angle:undefined,
        fallbackSkill:C.SKILLS.A01,guidePower,
        aiming,focus,shoulder:app?.profile?.settings?.aim3dShoulder,
        direct,directPhase:this.directPhase?.(),directYaw:direct?this.directYaw():null,directPitch:direct?this.directPitch():0,
        stanceCast:charging?app?.spatialCharge?.stanceCast:undefined};
      e.inspectWorldImpact=!!this.viewOptions?.debugWorldImpact;
      const frame=this.actors3d.aimFrame(e,input,this.motionTime,paused?0:dt);
      this.soundFocus=aim;
      // An eye-level lens needs this frame's skeleton. Resolve before culling
      // the other units. No provisional lens writes transition or mask state.
      let lens,prediction,guideMs,presentedLaunch;
      const resolveLens=shown=>{
        this.updateArtilleryCamera(e,dt,frame,shown);
        this.settleTacticalFocus(e,dt);
        lens=this.currentLens();
        // Only this composition may supply the socket. The preview simulator
        // and a release between paints both receive this same snapshot.
        const tool=shown&&skill&&this.artilleryPose?.view==='focus'&&this.actors3d.focusTool(owner.id);
        if(tool){
          const foot=e.actorWorld(owner);
          const xyz=this.steadyLaunch(e,owner,skill,tool,foot,input);
          if(xyz)presentedLaunch={unit:owner.id,skill:skill.id,xyz,foot};
        }else this.launchHold=null;
        const beforeGuide=performance.now();
        // An uncharged preview only feeds the displayed guide and highlights.
        // Keep the last displayed prediction between paints. Charging still
        // prepares every release snapshot, including its precise tool socket.
        prediction=!submit&&aiming&&!charging&&!paused&&b.phase==='aim'&&b.side===0
          ?this.pred:worldAimPreview(this,e,frame,paused,presentedLaunch);
        guideMs=performance.now()-beforeGuide;
        return prediction?.highlighted??prediction?.affected;
      };
      if(!focus)resolveLens();
      const actors=this.actors3d.update(e,paused?0:dt,charging,this.motionTime,this,camera,
        prediction?.highlighted??prediction?.affected,frame,focus?resolveLens:null);
      if(!lens)resolveLens();
      const ui=this.ctx,{d}=this.viewport;
      const {w,h}=lens,pixelRatio=rebirth?Math.min(2,d,Math.sqrt(3700000/(w*h))):Math.min(1.45,d,Math.max(1,Math.sqrt(1750000/(w*h))));
      const normalDepth=h/(2*Math.tan(fov*rad/2)*tacticalZoom(w,h).normal*mapPixelsPerMeter);
      const tactical=!this.priorityCamera&&!this.cutscene&&!this.artilleryPose&&!this.artilleryTransition;
      if(layered&&tactical){
        const owner=this.fieldCameraOwner==='impact-review'&&e.b.reviewFocus&&unitAt(e,e.b.reviewFocus)||actingFieldUnit(e);
        const foot=owner&&e.actorWorld(owner),body=owner&&actorBody(owner);
        const target=foot&&body?tacticalCutawayTarget(spatial.collision,camera.position,foot,body.size/mapPixelsPerMeter,body.rx/mapPixelsPerMeter,rebirth?.props.veiled,this.tacticalOpened):null;
        this.tacticalOpened=!!target;
        cutaway.update(camera.position,target,1,0,dt,this.reducedMotion.matches);
      }else if(rebirth&&this.cutscene?.mediumPose)cutaway.update(null,null); // an authored lens looks past nothing
      cutaway.look(camera,layered&&!this.artilleryPose&&!this.artilleryTransition&&!this.cutscene?.mediumPose?this.sightWindow(e):null,dt,this.reducedMotion.matches,!!this.artilleryPose&&this.artilleryPose.view!=='focus');
      cutaway.solid?.userData.follow(aim,lens.distance*12);
      // A landmark shot can put the eye well outside normal follow range.
      // Its authored look point, not the inactive tactical zoom, sets depth.
      const view=this.cutscene?.mediumPose;
      const depth=tactical?lens.distance:view?view.position.distanceTo(view.look):0;
      const fogOffset=Math.max(0,depth-normalDepth);
      if(renderer.domElement.width!==Math.floor(w*pixelRatio)||renderer.domElement.height!==Math.floor(h*pixelRatio)){
        renderer.setDrawingBufferSize(w,h,pixelRatio);
      }
      this.visibleActors=[...actors.values()];
      this.cutsceneArt?.update(this,e);
      this.hoverUnitId=this.mousePoint&&!this.uiBlocked?.()?this.pickScreenUnit(this.mousePoint)?.id:null;
      const cursor=this.hoverUnitId?'pointer':'';
      if(this.canvas.style.cursor!==cursor)this.canvas.style.cursor=cursor;
      prepareQuestTargets(this,e,actors,lens,tactical&&!this.artilleryView,aiming||charging);
      if(this.questFeedback)tickQuestFeedback(this,e,app,performance.now(),{paused,aiming,charging});
      this.marks3d.update(this,e,actors,time);
      this.diagnostics.update(e,prediction,this.viewOptions);
      const beforeProjectiles=performance.now();
      // A stance turns the guide from the pale class colour into a strong
      // flowing ribbon; from the eyes a plain guide also gets a thin band.
      const stanceShown=stanceLook(stanceId),classColor=C.CLASSES[e.active?.cls]?.color??'#ddd7bf';
      // A rush guide is the feet path: draw it in the launch band in every
      // view, like every other art's guide (2026-12-18).
      const rushLift=e.active?.cls==='knight'&&skill?.branch==='rush'?launchBand.rush:0;
      // One guide for every view: the soft stroke seen from the eyes, a little firmer. Its width
      // is held on screen, so it does not thin out past the shoulder or from above.
      const ribbon=prediction?.insufficientFocus?null:stanceShown?{color:stanceShown.guide,core:stanceShown.core,width:.045,minAngle:.0065,alpha:.92,shade:.26,flow:true,overArms:focus}:
        {color:guidePaint.set(classColor).lerp(guidePale,.35).getStyle(),width:.028,minAngle:.0046,alpha:.84,shade:.26,flow:false,overArms:focus};
      this.projectiles3d.guideStyle={stance:stanceId,lift:rushLift,ribbon,key:`${stanceId}|${rushLift}|${ribbon?.color}|${ribbon?.width}`};
      this.projectiles3d.update(e,prediction,prediction?.insufficientFocus?'#bd6863':stanceShown?.guide??classColor,effectDt,time,skill,this.reducedMotion.matches,camera,this.actors3d.entries,visibleDt,this.questWisps);
      const projectileVisualMs=performance.now()-beforeProjectiles;
      const waterfallTime=!this.reducedMotion.matches&&e.b.honroStage===5?time+(this.cutscene?.clock??0):time;
      terrain.update(waterfallTime,!!e.b.honroState?.waterfallSight);
      this.cameraImpacts?.bind(e.b);
      const blocked=this.reducedMotion.matches||paused||charging||this.authoredCamera||
        globalThis.HonroReinforcementCamera?.active(this)||this.shakeInput?.()||this.uiBlocked?.();
      const offset=this.cameraImpacts?.sample(dt,lens,p=>this.screenXYZ(p),blocked);
      const grid=camera.projectionMatrix.elements,shift=offset&&(offset.x||offset.y);
      const x0=grid[8],y0=grid[9];
      let renderMs;
      this.scenery?.update(b,paused?0:effectDt,camera,app?.audio?.skills);
      rebirth?.pass?.update(b,paused?0:effectDt,camera,app,paused);
      if(rebirth?.tricks!==rebirth?.pass)rebirth.tricks?.update(b,paused?0:effectDt,camera,app,paused);
      if(fall&&app?.scene===this&&app.screen==='battle'&&!app.done&&(!this.cutscene||rebirth?.sound)&&!paused&&
        !app.training&&!app.modal?.classList.contains('open')){
        const heard=this.cutscene?.mediumPose?.position??aim;
        (this.waterAudio??=(rebirth?.sound??createWaterAmbience)(fall)).update(app.audio,heard,camera,rebirth?.sound?
          {scene:!!this.cutscene,shot:!!e.b.projectiles?.length}:undefined);
      }else this.waterAudio?.stop();
      const rain=app?.scene===this&&app.screen==='battle'&&!app.done&&!paused&&!this.cutscene?lighting.rain:0;
      if(rain>0)(this.rainAudio??=createRainAmbience()).update(app.audio,rain);
      else this.rainAudio?.stop();
      if(paused)pacer.overlay=0;
      else pacer.overlay+=effectDt;
      const advance=()=>{
        this.time+=tick;
        this.reviewFrame={engine:e,phase:b.phase,active:b.active,shot:b.shot,summonStage:b.summonTurn?.stage,
          summonIndex:b.summonTurn?.index,effects:this.projectiles3d.hasMajorEffect(b)};
      };
      // A release can land between this tick and the next deadline. Keep
      // only that tick's draw, not a second simulation or a copied canvas.
      const paint=()=>{
        propsReport.updateCamera?.(camera,h);
        propsReport.animateMounts?.(time,0,0,this.scenery?.field.broken);
        rebirth?.kit?.update(camera,this.scenery?.field.broken);
        // The target view changes before the lens has moved. On both legs
        // of the blend keep the whole body until the camera reaches it.
        const subject=this.artilleryPose?.focusActor??(e.canAct()&&this.artilleryTransition?.focusActor);
        const mask=subject&&(!this.artilleryTransition||
          this.actors3d.entries.get(subject)?.pickBounds.distanceToPoint(camera.position)<=camera.near);
        const focusActor=!this.priorityCamera&&!paused&&mask?subject:null;
        const restoreFocus=this.actors3d.focusView(focusActor,camera);
        try{
          // An off-axis projection shifts the world and its canvas labels in
          // CSS pixels. Viewpoint, zoom, picking and the HUD keep their basis.
          if(shift){grid[8]-=2*offset.x/w;grid[9]+=2*offset.y/h;}
          if(lighting.render(camera,actors,this.marks3d,this,e.b,this.sky,time,undefined,fogOffset,this.artilleryPose?.look??aim)===false)return;
          if(!slot.present())return;
          pacer.presented(frameAt??now);
          this.artilleryDisplay??={position:new THREE.Vector3(),rotation:new THREE.Quaternion(),fov:camera.fov};
          this.artilleryDisplay.position.copy(camera.position);
          this.artilleryDisplay.rotation.copy(camera.quaternion);
          this.artilleryDisplay.fov=camera.fov;
          this.artilleryDisplay.depth=camera.position.distanceTo(this.artilleryPose?.look??aim);
          renderMs=performance.now()-start;
          ui.setTransform(d,0,0,d,0,0);
          ui.clearRect(0,0,w,h);
          if(this.spiritViewing)drawSpiritSight(ui,w,h,time);
          drawWorldOverlay(this,e,ui,lens,projection,actors,selected,power,charging,time,pacer.overlay);
          pacer.overlay=0;
          drawStanceMark(ui,w,h,this.stanceState,stanceClock,{reduced:this.reducedMotion.matches});
          if(this.spiritBlink.closed>0)drawEyelids(ui,w,h,this.spiritBlink.closed);
        }finally{
          restoreFocus();
          if(shift){grid[8]=x0;grid[9]=y0;}
        }
        // A moving camera invalidates the ~2,000-batch diagnostic scan. Only
        // enumerate it when the diagnostic fields are actually inspected.
        let report;
        const propStats=()=>report??=propsReport.stats?.()??propsReport;
        this.worldStats={device,elevationRevision:packet.elevationRevision,collisionTriangles:spatial.collision.stats.triangles,...renderer.info.render,...renderer.info.memory,...lighting.stats(),actors:actors.size,
          get props(){return propStats().instances;},get propBatches(){return propStats().batches;},
          get propTriangles(){return propStats().triangles;},get propAlphaTriangles(){return propStats().alphaTriangles;},
          get propLod(){return propsReport.stats&&propStats();},environment,connectorTrim:trim?.parts,
          guideMs,projectileVisualMs,flightVfx:this.projectiles3d.stats,
          cameraImpact:offset&&{...offset,starts:this.cameraImpacts.starts},
          width:screen.width,height:screen.height,submitMs:renderMs,frameWorkMs:performance.now()-start};
        this.presentedGeneration=slot.generation;
        return presentedLaunch?{...frame,presentedLaunch}:frame;
      };
      if(!submit){
        advance();
        if(charging)return {pendingPaint:paint};
        return;
      }
      const shown=paint();
      if(shown)advance();
      return shown;
    }
  };
}
