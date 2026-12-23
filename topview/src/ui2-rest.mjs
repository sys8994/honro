import {campfireShadow} from './world3d-light.mjs';
import {createCampfireFlame} from './world3d-artq-effects.mjs';
import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';
import {actorHighlight} from './actor-highlight.mjs';
import {loadAct1Prop} from './world3d-props.mjs';
import {advanceRest,restGesture,restIdle,restSeats,restLight,showRestLight} from './rest-idle.mjs';
import {tavernSeatPose} from './cutscene-poses.mjs';
import {ENVIRONMENT_SFX,footContact,prewarmTavern,tavernSpatialCue,updateTavernAudio} from './ui2-rest-audio.mjs';
import {departureFrameStep,departureLength,departurePace,departurePreparationSeconds,tavernV4PreparationSeconds,
  departureWords,restCameraPose,authoredRestFov,restMarkerHeight,restViewAudit,sampleDeparture,visibleWatchPath} from './rest-layout.mjs';
import {frameTavernPortrait,tavernGlimpsePosition,tavernV4Beats} from './tavern-v4-route.mjs';
import {bindHoldAction} from './hold-action.mjs';
import {createSeoloRestBow} from './seolo-rest-bow.mjs';
import {addTavernMeal} from './tavern-meal.mjs';
import {restFace,speechOf} from './human-face.mjs';
import {captureRestProfile} from './rest-view-owner.mjs';
import {restBodyWidth,restLabels,restPropTarget,restPersonTarget} from './rest-targets.mjs';
import {blendFieldViewport,clearFieldViewport,expandDepartureProjection,measureFieldViewport} from './field-viewport.mjs';

const actorSites={
  archer:{kind:'seolo',phase:.13},
  mage:{kind:'damheo',phase:.56},
  knight:{kind:'hwigyeom',phase:.3},
  occultist:{kind:'sodan',phase:.78},
};
function campfire(world,own,foot,scale=1){
  const hearth=new THREE.Group();
  hearth.position.set(foot.x,foot.z,foot.y);
  hearth.scale.setScalar(scale);
  world.add(hearth);
  const stone=own(new THREE.DodecahedronGeometry(.145,0));
  const charcoal=own(new THREE.MeshStandardMaterial({color:0x413b30,roughness:.94}));
  const stones=own(new THREE.InstancedMesh(stone,charcoal,13)),mesh=new THREE.Object3D();
  hearth.add(applyShadowPolicy(stones));
  for(let i=0;i<13;i++){
    const a=i/13*Math.PI*2;
    mesh.position.set(.51*Math.cos(a),.085,.45*Math.sin(a));
    mesh.scale.set(1+.18*Math.sin(i*2),.64+.16*Math.sin(i*3),.76);
    mesh.rotation.set(a,.74*i,.22*i);mesh.updateMatrix();stones.setMatrixAt(i,mesh.matrix);
  }
  const log=own(new THREE.CylinderGeometry(.078,.094,.72,7));
  const wood=own(new THREE.MeshStandardMaterial({color:0x392620,roughness:.96}));
  const woodpile=own(new THREE.InstancedMesh(log,wood,4)),m=new THREE.Object3D();
  hearth.add(applyShadowPolicy(woodpile));
  for(let i=0;i<4;i++){
    m.rotation.set(Math.PI/2.15,i*.87,.12*Math.sin(i));m.position.y=.08+i*.045;m.updateMatrix();woodpile.setMatrixAt(i,m.matrix);
  }
  const embers=new THREE.Mesh(stone,own(new THREE.MeshBasicMaterial({color:0xd45424})));
  embers.scale.set(2.2,.4,1.7);embers.position.y=.16;hearth.add(embers);
  const light=new THREE.PointLight(0xff9951,12,5.8,2);
  light.position.y=.81;hearth.add(light);
  campfireShadow(light,own);
  const fire=createCampfireFlame();
  own(fire.mesh.geometry);own(fire.mesh.material);hearth.add(fire.mesh);
  const sparksGeo=own(new THREE.BufferGeometry());
  const sparks=new THREE.Float32BufferAttribute(new Float32Array(14*3),3);
  sparksGeo.setAttribute('position',sparks);
  const points=new THREE.Points(sparksGeo,own(new THREE.PointsMaterial({color:0xffac51,size:.026,
    transparent:true,opacity:.84,depthWrite:false,toneMapped:false})));
  points.frustumCulled=false;hearth.add(points);
  return t=>{
    light.intensity=12+Math.sin(t*8)*.8+Math.sin(t*11+.5)*.65;
    fire.update(t);
    for(let i=0;i<sparks.count;i++){
      const phase=(t*(.42+i*.017)+i*.219)%1;
      sparks.setXYZ(i,.18*Math.cos(i*5.4)+phase*.33*Math.sin(i*4+t),
        .19+phase*(.62+(i%3)*.25),.19*Math.sin(i*4)+phase*.16*Math.cos(t+i));
    }
    sparks.needsUpdate=true;
  };
}

function restMarker(world,own,role,height){
  const group=new THREE.Group();world.add(group);
  const wood=own(new THREE.MeshStandardMaterial({color:0x70543e,roughness:.92}));
  const edge=own(new THREE.MeshStandardMaterial({color:0xc8a873,roughness:1}));
  const add=(geometry,material,x,y,z)=>{
    const mesh=new THREE.Mesh(own(geometry),material);
    mesh.position.set(x,y,z);group.add(applyShadowPolicy(mesh));return mesh;
  };
  if(role==='journal'){
    const stone=own(new THREE.MeshStandardMaterial({color:0x575950,roughness:1}));
    const paper=own(new THREE.MeshStandardMaterial({color:0xf4deb0,roughness:1,emissive:0x302112}));
    const slab=add(new THREE.CylinderGeometry(.42,.49,.37,7),stone,0,.185,0);
    slab.scale.z=.79;
    // Twin page blocks, dark covers and a tied spine, tilted toward the reader.
    const book=new THREE.Group();group.add(book);
    book.position.y=.49;book.rotation.x=.36;
    for(const sign of [-1,1]){
      const leaf=new THREE.Group();book.add(leaf);leaf.rotation.z=sign*.14;
      for(const [geometry,material,x,y,z] of [
        [new THREE.BoxGeometry(.39,.028,.52),wood,.195,0,0],
        [new THREE.BoxGeometry(.35,.047,.48),paper,.186,.035,0],
        [new THREE.BoxGeometry(.023,.006,.37),wood,.067,.061,0],
        [new THREE.BoxGeometry(.012,.006,.26),wood,.124,.061,-.04]
      ]){
        const mesh=add(geometry,material,sign*x,y,z);leaf.add(mesh);
      }
    }
    book.add(add(new THREE.BoxGeometry(.026,.023,.58),edge,0,.056,.04));
  }else if(role==='supplies'){
    const pack=add(new THREE.DodecahedronGeometry(.45),wood,0,.29,0);
    pack.scale.set(1.16,.76,.88);
    add(new THREE.CylinderGeometry(.15,.15,.84,10).rotateZ(Math.PI/2),edge,0,.61,0);
    for(const x of [-.25,.25])add(new THREE.BoxGeometry(.055,.62,.72),wood,x,.405,0);
  }else if(role==='practice'){
    for(const x of [-.23,.23])add(new THREE.BoxGeometry(.075,.8,.085),wood,x,.4,-.07);
    add(new THREE.CylinderGeometry(.36,.36,.12,12).rotateX(Math.PI/2),edge,0,.76,0);
    const rings=own(new THREE.MeshStandardMaterial({color:0x87563d,side:THREE.DoubleSide}));
    for(const radius of [.125,.27])add(new THREE.RingGeometry(radius,radius+.027,18),rings,0,.76,.062);
  }else{
    add(new THREE.BoxGeometry(.12,height+.16,.14),wood,0,(height+.16)/2,0);
    const arrow=new THREE.Shape();
    arrow.moveTo(-.36,-.105);arrow.lineTo(.22,-.105);arrow.lineTo(.37,0);
    arrow.lineTo(.22,.105);arrow.lineTo(-.36,.105);arrow.closePath();
    add(new THREE.ExtrudeGeometry(arrow,{depth:.065,bevelEnabled:false}),edge,0,height,-.032);
  }
  return group;
}

export async function buildRestView(app,rest,{size,isCurrent=()=>rest.view.isConnected}={}){
  const {view,stage}=rest;
  const cast=rest.cast.split(',').filter(cls=>actorSites[cls]).map(cls=>[cls,actorSites[cls].kind]);
  const mapView=await globalThis.HonroTopview.openMapRest?.(stage,view,cast,isCurrent);
  if(!isCurrent()){mapView?.release();return null;}
  if(!mapView)throw Error('Missing campaign rest location for chapter '+stage);
  const owned=[];
  try{return await setupRest(app,rest,mapView,cast,owned,size,isCurrent);}
  catch(error){
    for(const resource of owned)resource.dispose();
    mapView.release();
    view.querySelector('.rest-speaker-mark')?.remove();
    throw error;
  }
}

async function setupRest(app,{stage,view},mapView,cast,owned,size,isCurrent){
  const {layout,group:world,actors}=mapView;
  const locomotion=actors.locomotion('seolo');
  const walkSupport=(x,y,ceiling)=>{
    const support=layout.floor(x,y);
    return support?.z<=ceiling?support:null;
  };
  const tavern=layout.rest.departure,v4=tavern?.version===4;
  const preparing=layout.rest.type==='preparation';
  const preparationSeconds=preparing?0:v4?tavernV4PreparationSeconds:departurePreparationSeconds;
  const loader=globalThis.HonroCampaignLoader;
  // Meet the native entry gate while the player is still in the tavern.
  if(tavern){prewarmTavern(app);loader.ensureStage(stage).catch(()=>{});}
  const own=resource=>{owned.push(resource);return resource;};
  const speakingRing=actorHighlight('speaker');
  own(speakingRing.geometry);own(speakingRing.material);world.add(speakingRing);
  view.dataset.restLocation=layout.rest.id;
  const inn=tavern&&mapView.rebirth?.tavern;
  if(layout.tavernMeal&&!inn?.has('soban'))addTavernMeal(world,own,layout.tavernMeal);
  const fire=!layout.campfire||layout.rest.objects.campfire?null:
    inn?.hearth(world,own,layout.campfire,.83)??campfire(world,own,layout.campfire,tavern?.83:1);
  if(layout.logSeats.size){
    const parts=await loadAct1Prop('cut-log');
    if(!isCurrent()||mapView.released){
      for(const resource of owned)resource.dispose();mapView.release();return null;
    }
    const bounds=new THREE.Box3(),matrix=new THREE.Matrix4(),fit=new THREE.Object3D();
    for(const part of parts){
      part.geometry.computeBoundingBox();
      matrix.makeRotationY(Math.PI/2).multiply(part.matrixWorld);
      bounds.union(part.geometry.boundingBox.clone().applyMatrix4(matrix));
    }
    const center=bounds.getCenter(new THREE.Vector3()),extent=bounds.getSize(new THREE.Vector3());
    const basis=new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z)
      .multiply(matrix.makeRotationY(Math.PI/2));
    for(const part of parts){
      const logs=own(new THREE.InstancedMesh(part.geometry,part.material,layout.logSeats.size));
      applyShadowPolicy(logs);
      let i=0;
      for(const seat of layout.logSeats.values()){
        fit.position.set(seat.x,seat.z+seat.radius,seat.y);fit.rotation.y=seat.heading;
        fit.scale.set(seat.length/extent.x,seat.radius*2/extent.y,seat.radius*2/extent.z);
        fit.updateMatrix();
        logs.setMatrixAt(i++,matrix.copy(fit.matrix).multiply(basis).multiply(part.matrixWorld));
      }
      world.add(logs);
    }
  }
  const markers=new Map();
  for(const role of ['supplies','journal','practice','departure']){
    if(layout.rest.objects[role]||!layout[role])continue;
    const marker=inn?.marker(world,role)??restMarker(world,own,role,restMarkerHeight(layout.rest,role)),foot=layout[role];
    marker.position.set(foot.x,foot.z,foot.y);
    if(tavern&&role==='journal')marker.scale.setScalar(.78);
    markers.set(role,marker);
  }
  const host=layout.innkeeper&&actors.createEntry({id:'rest-innkeeper'},'jumo');
  if(host){
    const foot=layout.innkeeper,[x,y]=layout.rest.center;
    host.root.position.set(foot.x,foot.z,foot.y);
    const guest=layout.tavernSeat??layout.actors.get('archer')??{x,y};
    host.root.rotation.y=Math.atan2(guest.x-foot.x,guest.y-foot.y);
  }
  const camera=new THREE.PerspectiveCamera(40,1,.08,200);
  const viewTarget=new THREE.Vector3(),walkTarget=new THREE.Vector3();
  const walkEye=new THREE.Vector3(),wantedEye=new THREE.Vector3(),wantedTarget=new THREE.Vector3();
  const markerHead=new THREE.Vector3(),farewellAt=new THREE.Vector3();
  const speakerMark=document.createElement('i');
  speakerMark.className='rest-speaker-mark';speakerMark.hidden=true;view.append(speakerMark);
  const projected=new THREE.Vector3();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const active=new Map();
  const idleScene=restIdle(undefined,stage,preparing),sitting=restSeats(idleScene,layout.logSeats);
  const people=new Map(),heads=new Map(),speakerRoots=new Map();
  let watchPath,targetsDirty=true,dialogueLines,participants=[];
  const objectSizes=new WeakMap();
  const cameraOffset=new THREE.Spherical(),cameraDelta=new THREE.Vector3();
  let controls,mode='rest',raf,disposed=false,mounted=false,force=true,last=0,time=0,frames=0;
  let width=0,height=0,zoom=1,yaw=0,pitch=0,departure,bowTime=0;
  let targetRevision=0;
  let lastDpr,drawQuality=1,slowFrames=0,stableFrames=0;
  let revealTime=0,revealFrame=false,frameTime=0,submitTime=0;
  let speaker,spokenAt=0,entryShaders,guestAttention=0;
  let hostGesture=0,guestGesture=0;
  const bowRestTime=()=>reduced.matches?Infinity:bowTime;
  const hushTavern=()=>updateTavernAudio(app,{stage,walking:!!departure&&!departure.arrived,battle:!!departure?.arrived,silent:true});
  const resumeClock=()=>{
    cancelAnimationFrame(raf);raf=0;
    last=0;force=true;width=0;
    if(document.hidden||mapView.paused){
      if(tavern||fire)hushTavern();
    }else if(mounted&&!disposed)raf=requestAnimationFrame(frame);
  };
  const observer=new ResizeObserver(()=>{
    if(!raf&&view.clientWidth&&view.clientHeight)resumeClock();
  });
  mapView.pause=()=>{entryShaders=undefined;delete view.dataset.ready;resumeClock();};
  mapView.refresh=resumeClock;

  function resetDeparture(){
    if(!departure)return;
    departure.targets.inert=false;
    if(departure.toolbar)departure.toolbar.inert=false;
    if(!mapView.released){
      clearFieldViewport(mapView.canvas);
      for(const {entry,site,face} of active.values()){
        actors.restorePose(entry);
        entry.root.position.set(site.x,site.height,site.z);
        entry.root.rotation.y=face;
      }
    }
    departure.cancelHold();departure.skip.remove();departure.caption.remove();departure.status.remove();
    delete view.dataset.departing;
    if(!departure.committed){
      app.tavernOpeningMusic=false;
      app.audio?.music?.sceneVolume(1);
      if(app.screen==='rest')app.updateAudio();
    }
    departure=null;
    width=0;force=true;
  }

  function dispose(){
    if(disposed)return;
    disposed=true;cancelAnimationFrame(raf);resetDeparture();
    observer.disconnect();
    document.removeEventListener('visibilitychange',resumeClock);
    if(mounted&&(tavern||fire)&&app.screen!=='battle')updateTavernAudio(app);
    for(const resource of owned)resource.dispose();
    mapView.release();
    view.remove();
  }

  function bind(restControls){
    if(!restControls){controls=null;return;}
    controls=restControls;targetsDirty=true;
    people.clear();heads.clear();speakerRoots.clear();dialogueLines=null;
    if(host){
      people.set('주모',host);heads.set(host,host.rig.getObjectByName('head'));
      speakerRoots.set(host,host.rig.getObjectByName('pelvis'));
    }
    const live=new Set();
    for(const [cls,button] of controls.people){
      const seat=cls==='archer'?layout.tavernSeat:null;
      const original=actorSites[cls],foot=seat??layout.actors.get(cls);
      if(!original||!foot)continue;
      const log=layout.logSeats.get(cls),onLog=sitting.has(cls)&&log;
      const place=!onLog&&log?.stand||foot;
      const site={...original,x:place.x,z:place.y,height:place.z,seated:!!seat||!!onLog,seatRole:seat?'daybed':onLog?'log':null};
      live.add(cls);
      let actor=active.get(cls);
      if(!actor){
        const entry=actors.createEntry({id:cls},site.kind);
        if(!seat)site.phase=(site.phase+idleScene.random()*.19)%1;
        const y=site.height;
        entry.root.position.set(site.x,y,site.z);
        const other=cls==='archer'&&layout.innkeeper||layout.campfire||layout.supplies;
        const guard=Math.atan2(...layout.forward)+({archer:-.65,mage:.18,knight:1.63}[cls]??0);
        const face=preparing?guard:seat&&layout.seatedPose?Math.atan2(layout.seatedPose.forward.x,layout.seatedPose.forward.z):Math.atan2(other.x-site.x,other.y-site.z);
        entry.root.rotation.y=face;
        const seated=site.seatRole==='log'?onLog.pose:site.seated?(layout.seatedPose??tavernSeatPose(layout.tavernDaybed,site,face,layout.floor)):null;
        const bearing=(target,fallback)=>{
          if(!target)return fallback;
          const yaw=Math.atan2(target.x-site.x,target.y-site.z)-face;
          return THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-1.24,1.24);
        };
        actor={entry,site,face,seated,preparing,pelvis:entry.rig.getObjectByName('pelvis'),
          road:bearing(layout.departure,-1.03),host:bearing(layout.innkeeper,-.4),lamp:bearing(tavern?.targets?.lantern,.64),
          knot:seat?bearing(tavern?.targets?.knot,0):0,locomotion:actors.locomotion(site.kind),head:entry.rig.getObjectByName('head'),
          feet:['foot_l','foot_r'].map(name=>entry.rig.getObjectByName(name)).filter(Boolean),response:-Infinity};
        restLight(actor,world,own,idleScene);
        active.set(cls,actor);
      }
      people.set(globalThis.HONRO_CONTENT.hero[cls].name,actor.entry);heads.set(actor.entry,actor.head);
      speakerRoots.set(actor.entry,actor.pelvis);
      actor.button=button;
      actor.talk=controls.talks.get(cls);
      actor.targetSize=null;
      actor.targetRevision=-1;
    }
    for(const [cls,actor] of active){
      if(live.has(cls))continue;
      actor.trick?.removeFromParent();actor.effect?.removeFromParent();actors.remove(cls,actor.entry);active.delete(cls);
    }
  }

  // The lens search audits scenery and is not free; resize and orbit reuse it.
  const basePoses=new Map(),probe=new THREE.PerspectiveCamera(40,1,.08,200);
  function basePose(aspect,lensZoom){
    const key=aspect.toFixed(4);
    if(!basePoses.has(key))basePoses.set(key,restCameraPose(layout,aspect));
    const pose=basePoses.get(key);
    // Pinch/wheel adjusts only the existing lens, never reruns scene search.
    return lensZoom===1?pose:{...pose,fov:authoredRestFov(pose,aspect,lensZoom)};
  }
  function placeLens(lens,pose,turn,tilt){
    const [ex,ez,ey]=pose.eye,[tx,tz,ty]=pose.target;
    lens.fov=pose.fov;
    lens.position.set(ex,ey,ez);viewTarget.set(tx,ty,tz);
    if(turn||tilt){
      cameraDelta.copy(lens.position).sub(viewTarget);
      cameraOffset.setFromVector3(cameraDelta);
      cameraOffset.theta+=turn;
      cameraOffset.phi+=tilt;
      lens.position.copy(cameraDelta.setFromSpherical(cameraOffset)).add(viewTarget);
      const support=layout.floor(lens.position.x,lens.position.z);
      if(support)lens.position.y=Math.max(lens.position.y,support.z+.45);
    }
    lens.lookAt(viewTarget);
    lens.updateProjectionMatrix();lens.updateMatrixWorld();
  }
  // Rest orbit stops where scenery would cover the party or its objects.
  let authoredCover={};
  function orbitClear(turn,tilt){
    if(!width||!height)return true;
    const aspect=width/height;
    probe.aspect=aspect;
    placeLens(probe,basePose(aspect,zoom),turn,tilt);
    const audit=restViewAudit(layout,probe,aspect);
    // The rebuilt yard's front wall is knee high. The authored shot already
    // looks over it, so orbiting only has to hide no more than that shot does.
    if(mapView.rebirth?.tavern){
      if(authoredCover.aspect!==aspect){
        placeLens(probe,basePose(aspect,zoom),0,0);
        authoredCover={aspect,central:restViewAudit(layout,probe,aspect).central};
      }
      return !audit.blocked.length&&audit.central<=authoredCover.central;
    }
    return !audit.blocked.length&&!audit.central;
  }

  function setCamera(w,h){
    const sideways=w/h;
    camera.aspect=sideways;
    placeLens(camera,basePose(sideways,mode==='rest'?zoom:1),mode==='rest'?yaw:0,mode==='rest'?pitch:0);
    for(const marker of markers.values())marker.rotation.y=Math.atan2(camera.position.x-marker.position.x,camera.position.z-marker.position.z);
    watchPath=visibleWatchPath(layout,camera);
    if(!sitting.has('archer'))idleScene.stroll=visibleWatchPath(layout,camera,layout.stroll);
    if(!sitting.has('occultist'))idleScene.tree=visibleWatchPath(layout,camera,layout.treePaths);
    targetRevision++;targetsDirty=true;
  }

  function anchor(button,x,y,z){
    projected.set(x,y,z).project(camera);
    button.style.setProperty('--rest-x',((projected.x+1)*50).toFixed(2)+'%');
    button.style.setProperty('--rest-y',((1-projected.y)*50).toFixed(2)+'%');
  }
  function anchorPerson(actor){
    // Idle breathing must not make an otherwise stationary touch target drift.
    // Reproject after lens/layout changes, not on every actor animation sample.
    if(actor.targetRevision===targetRevision&&!actor.moving&&!actor.wasMoving)return;
    actor.wasMoving=actor.moving;
    targetsDirty=true;
    const {site,button,head,talk,feet,entry}=actor;
    if(!actor.targetSize||actor.targetSize.width!==width||actor.targetSize.height!==height){
      const bodyWidth=restBodyWidth(width,height);
      actor.targetSize={width,height,bodyWidth};
      button.style.width=bodyWidth+'px';
    }
    const point=()=>({x:(projected.x+1)*width*.5,y:(1-projected.y)*height*.5});
    // The posed pelvis is authoritative; a seated root need not be under it.
    const pelvis=actor.pelvis;
    if(pelvis){pelvis.getWorldPosition(projected);projected.y=entry.root.position.y;}
    else projected.set(site.x,site.height,site.z+.03);
    projected.project(camera);
    const root=point();
    if(head){
      head.getWorldPosition(projected);
      projected.y+=site.seated?.24:.26;
      projected.project(camera);
    }else projected.set(site.x,site.height+(site.seated?1.37:1.87),site.z).project(camera);
    const headPoint=point(),footPoints=feet.map(foot=>{foot.getWorldPosition(projected);projected.project(camera);return point();});
    const target=restPersonTarget({root,head:headPoint,feet:footPoints,width:actor.targetSize.bodyWidth,viewportWidth:width});
    button.style.setProperty('--rest-x',root.x.toFixed(3)+'px');
    button.style.setProperty('--rest-y',target.body.bottom.toFixed(3)+'px');
    button.style.setProperty('--rest-target-height',target.height.toFixed(3)+'px');
    actor.target={body:target.body,talk:talk&&target.talk};
    if(talk)talk.style.setProperty('--rest-actor-height',target.height.toFixed(2)+'px');
    actor.targetRevision=targetRevision;
  }

  function restPropTargetForHost(){
    projected.copy(host.root.position).project(camera);
    const x=(projected.x+1)*width/2,bottom=(1-projected.y)*height/2;
    projected.copy(host.root.position);projected.y+=1.85;projected.project(camera);
    const top=(1-projected.y)*height/2,radius=(bottom-top)*.24;
    return {left:x-radius,right:x+radius,top,bottom};
  }

  function markSpeaker(entry){
    const hiddenByMenu=app.modal.classList.contains('open')&&!app.dialogue;
    speakingRing.visible=!!entry&&mode==='rest'&&!hiddenByMenu;
    if(speakingRing.visible){
      const p=speakerRoots.get(entry)??entry.root;
      p.getWorldPosition(markerHead);
      const floor=layout.floor(markerHead.x,markerHead.z);
      speakingRing.position.set(markerHead.x,(floor?.z??entry.root.position.y)+.04,markerHead.z);
    }
    const head=heads.get(entry);
    speakerMark.hidden=!head||mode!=='rest'||hiddenByMenu;
    if(speakerMark.hidden)return;
    head.getWorldPosition(markerHead);
    anchor(speakerMark,markerHead.x,markerHead.y+.20,markerHead.z);
    speakerMark.hidden=projected.z>1||Math.abs(projected.x)>.94||Math.abs(projected.y)>.94;
  }

  function enterBattleMusic(){
    if(app.tavernOpeningMusic)return;
    app.tavernOpeningMusic=true;
    app.audio?.music?.battleOpening(1);
    app.updateMusicLabel?.();
  }

  function warmEntry(){
    return entryShaders??=Promise.resolve().then(()=>mapView.prepareEntry(camera)).catch(error=>{
      entryShaders=undefined;
      throw error;
    });
  }

  function prepareBattle(attempt){
    attempt.loading=true;
    attempt.failed=false;
    attempt.status.hidden=true;
    Promise.all([loader.ensureStage(stage),warmEntry()]).then(()=>{attempt.loading=false;},()=>{
      attempt.loading=false;
      attempt.failed=true;
    });
  }

  function arrive(skipped=false){
    if(!departure||departure.arrived||document.hidden)return;
    departure.arrived=true;
    departure.skip.hidden=true;
    departure.cancelHold();
    departure.caption.hidden=true;
    if(tavern){
      if(skipped)updateTavernAudio(app,{stage,battle:true,skipped:true});
      enterBattleMusic();
    }
  }

  function keepArrival(now,elapsed,silent){
    const {entry}=active.get('archer');
    const {point,end}=departure;
    entry.root.position.set(point.x,point.z,point.y);
    entry.root.rotation.y=point.heading;
    const contact=entry.seoloFoot?.lift?{subject:{},locomotion,time}:undefined;
    actors.setPose(entry,{clip:'Idle',phase:0,active:true},time,{contact,lowReady:v4||preparing?1:0});
    camera.position.copy(end.eye);camera.lookAt(end.target);camera.fov=end.fov;
    camera.zoom=1;camera.near=end.near;camera.far=end.far;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    departure.distance=departure.length;
    departure.wait+=elapsed;
    if(tavern||fire)updateTavernAudio(app,{stage,battle:true,silent,now});
    if(departure.failed||departure.loading&&departure.wait>=.7){
      departure.status.hidden=false;
      const label=departure.failed?'전장을 불러오지 못했습니다.':'전장을 준비하고 있습니다…';
      if(departure.message.textContent!==label)departure.message.textContent=label;
      departure.retry.hidden=!departure.failed;
    }
  }

  function followDeparture({point,distance,elapsed,dt,width,height,beats}){
    const portrait=width<height,staged=tavern?.version>=3;
    const lead=sampleDeparture(layout.route,distance+1.05,layout.floor);
    const behind=sampleDeparture(layout.route,Math.max(0,distance-.42),layout.floor);
    const bearing=Math.atan2(lead.x-behind.x,lead.y-behind.y);
    const find=tavern?THREE.MathUtils.smoothstep(distance,tavern.discovery-2.1,tavern.discovery+1.1):0;
    const attention=tavern?1-THREE.MathUtils.smoothstep(Math.abs(distance-(tavern.knotStop??tavern.boundary)),.7,3.4):0;
    const guardView=(beats?.ready??0)*(1-find);
    const glimpseRoom=portrait?(beats?.glimpseFraming??0)*.73:0;
    const drag=(portrait?3.05+find*.55:4.15)-guardView*.23+glimpseRoom;
    const across=THREE.MathUtils.lerp(portrait?1.28:2.24,.62,find)+guardView*(portrait?.42:.67);
    wantedEye.set(point.x-Math.sin(bearing)*drag-Math.cos(bearing)*across,point.z+(portrait?2.12:2.31)+find*.85,
      point.y-Math.cos(bearing)*drag+Math.sin(bearing)*across);
    wantedTarget.set((point.x+lead.x)*.5,point.z+1.19,(point.y+lead.y)*.5);
    let portraitFov=63;
    if(tavern){
      const [x,y]=tavern.knot,z=layout.floor(x,y)?.z??point.z;
      if(staged)wantedEye.y+=attention*.18;
      wantedTarget.lerp(markerHead.set(x,tavern.knotZ??z+1.26,y),attention*(staged ? .65 : .43));
      if(mapView.discovery)wantedTarget.lerp(mapView.discovery,(portrait ? .34 : .44)*find);
      if(beats){
        for(const [key,weight] of [['lantern',beats.lanternGlance],['presence',beats.listen],['silhouette',beats.glance]]){
          if(weight<=0)continue;
          const source=tavern.targets[key];
          wantedTarget.lerp(markerHead.set(source.x,source.z+(key==='lantern'?-.14:.81),source.y),weight*(portrait?.22:.34));
        }
      }
      if(portrait&&beats){
        const {knot,lantern,presence,silhouette}=tavern.targets;
        const sentry=Math.max(attention,beats.lanternGlance);
        if(sentry>0){
          const subjects=attention>.1?[point,knot,lantern]:[point,lantern];
          portraitFov=frameTavernPortrait(wantedEye,wantedTarget,subjects,width/height,sentry);
        }else if(beats.listen>0){
          portraitFov=frameTavernPortrait(wantedEye,wantedTarget,[point,presence],width/height,beats.listen);
        }else if(beats.glimpseFraming>0){
          const subjects=[point,tavernGlimpsePosition(silhouette,0),tavernGlimpsePosition(silhouette,1)];
          portraitFov=frameTavernPortrait(wantedEye,wantedTarget,subjects,width/height,beats.glimpseFraming);
        }
      }
    }
    let weight=THREE.MathUtils.smoothstep(elapsed,.68,6.1);
    wantedEye.lerpVectors(departure.eye,wantedEye,weight);
    wantedTarget.lerpVectors(departure.target,wantedTarget,weight);
    const smoothing=1-Math.exp(-dt*(portrait?4.3:4.8));
    walkEye.lerp(wantedEye,smoothing);walkTarget.lerp(wantedTarget,smoothing);
    camera.position.copy(walkEye);wantedTarget.copy(walkTarget);
    mapView.clearEye(wantedTarget,camera.position);
    const start=staged?tavern.tacticalStart:departure.length-6.7;
    const finish=staged?tavern.tacticalEnd:departure.length;
    weight=THREE.MathUtils.smoothstep(distance,start,finish);
    const tactical=staged&&weight>0?mapView.entryLens(point,width,height,{x:Math.sin(point.heading),y:Math.cos(point.heading)}):departure.end;
    camera.position.lerp(tactical.eye,weight);
    wantedTarget.lerp(tactical.target,weight);
    const walkingFov=portrait?portraitFov:46-(staged?3*attention:0);
    camera.fov=THREE.MathUtils.lerp(THREE.MathUtils.lerp(departure.fov,walkingFov,
      THREE.MathUtils.smoothstep(elapsed,.68,6.1)),tactical.fov,weight);
    if(weight===1){camera.near=tactical.near;camera.far=tactical.far;camera.zoom=1;}
    camera.lookAt(wantedTarget);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }

  function frame(now,warming=false){
    const rest=app.ui2Rest;
    if(warming||rest?.view!==view||!rest.entry?.current())return paint(now,warming);
    try{paint(now,false);}catch(error){rest.fail(error);}
  }
  function paint(now,warming){
    if(disposed||mapView?.released||departure?.committed)return;
    if(departure&&!departure.ownsProfile()){dispose();return;}
    if(mapView.paused||!warming&&document.hidden){last=0;return;}
    if(!warming){
      raf=0;
      if(!view.isConnected){last=0;return;}
      if(mapView.preparing()){last=0;raf=requestAnimationFrame(frame);return;}
      if(mapView.canvas.parentNode!==view){view.prepend(mapView.canvas);force=true;width=0;}
    }
    if(!warming&&app.sceneEntry&&(app.sceneEntry!==app.ui2Rest?.entry||app.sceneEntry.submitted)){
      last=0;raf=requestAnimationFrame(frame);return;
    }
    const fullWidth=warming?size.width||innerWidth:view.clientWidth;
    const fullHeight=warming?size.height||innerHeight:view.clientHeight;
    if(!fullWidth||!fullHeight){last=0;return;}
    if(!warming)raf=requestAnimationFrame(frame);
    const dpr=warming?size.dpr:devicePixelRatio;
    const hostResized=fullWidth!==width||fullHeight!==height||lastDpr!==dpr;
    const revealing=!warming&&view.hasAttribute('data-entry-reveal');
    const silent=mode!=='rest'||app.modal.classList.contains('open');
    if(!warming&&silent&&tavern)hushTavern();
    const idle=mode==='maintenance'&&!app.dialogue&&!departure;
    if(!force&&!hostResized&&app.screen==='journey'&&!warming&&!departure)return;
    if(!force&&!hostResized&&!departure&&(now-last<(idle?60:mapView.rebirth?15:33)||!revealing&&!app.dialogue&&reduced.matches))return;
    const work=performance.now();
    const elapsed=last?Math.max(0,(now-last)/1000):0;
    const stepClock=departure&&!departure.arrived&&!silent?
      departureFrameStep(departure.elapsed,elapsed,departure.duration):0;
    let viewport={left:0,top:0,width:fullWidth,height:fullHeight};
    if(departure){
      const current=departure.viewport;
      if(current.width!==fullWidth||current.height!==fullHeight||current.dpr!==devicePixelRatio){
        current.rect=measureFieldViewport(app.root,view.getBoundingClientRect());
        current.width=fullWidth;current.height=fullHeight;current.dpr=devicePixelRatio;
      }
      // Keep rendering the whole rest view until the real battle HUD exists.
      // Shrinking this canvas early exposed the rest screen's green background
      // as an empty "HUD" panel, seconds before any controls were mounted.
      const staged=tavern?.version>=3,start=staged?tavern.tacticalStart:departure.length-6.7;
      const finish=staged?tavern.tacticalEnd:departure.length;
      const distance=departure.pace.sample(departure.elapsed+stepClock-preparationSeconds).meters;
      const weight=departure.arrived?1:THREE.MathUtils.smoothstep(distance,start,finish);
      viewport=blendFieldViewport(fullWidth,fullHeight,current.rect,weight);
    }
    const w=viewport.width,h=viewport.height,resized=w!==width||h!==height;
    const presented=departure&&!departure.arrived?stepClock:Math.min(elapsed,.05);
    if(last&&!departure)bowTime+=presented;
    time+=presented;last=now;
    let qualityChanged=false;
    if(idle){
      slowFrames=elapsed>.1?slowFrames+1:0;
      stableFrames=elapsed>0&&elapsed<.085?stableFrames+1:0;
      if(slowFrames>=5||stableFrames>=150){
        const next=slowFrames>=5?Math.max(.65,drawQuality-.2):Math.min(1,drawQuality+.2);
        qualityChanged=next!==drawQuality;drawQuality=next;
        slowFrames=stableFrames=0;
      }
    }else if(!mapView.rebirth&&tavern?.version>=3&&departure&&!departure.arrived&&drawQuality>.67){
      slowFrames=elapsed>.07?slowFrames+1:0;
      if(slowFrames===4){
        drawQuality=Math.max(.67,drawQuality*.82);
        slowFrames=0;
        qualityChanged=true;
      }
    }
    if(resized||qualityChanged||lastDpr!==dpr){
      lastDpr=dpr;
      // The rebuilt look scales itself; it starts from the display's own pixels.
      const [most,budget]=mapView.rebirth?[2,3700000]:[1.2,1350000];
      const scale=drawQuality*Math.min(most,dpr,Math.sqrt(budget/(fullWidth*fullHeight)));
      const pixelsW=Math.max(1,Math.floor(fullWidth*scale)),pixelsH=Math.max(1,Math.floor(fullHeight*scale));
      if(mapView.canvas.width!==pixelsW||mapView.canvas.height!==pixelsH)mapView.renderer.setSize(pixelsW,pixelsH,false);
    }
    if(resized){
      width=w;height=h;
      setCamera(w,h);
      if(departure){
        const point=departure.point;
        departure.end=mapView.entryLens(point,w,h,{x:Math.sin(point.heading),y:Math.cos(point.heading)});
      }
    }
    if(revealing){
      revealTime+=Math.min(elapsed,.10);
      const zoomIn=reduced.matches?1:THREE.MathUtils.smoothstep(revealTime,0,1.25);
      camera.zoom=THREE.MathUtils.lerp(.9,1,zoomIn);
      camera.updateProjectionMatrix();
      targetRevision++;
    }
    const wasAtArrival=departure?.shown;
    if(departure&&!departure.arrived&&!silent&&departure.elapsed>=departure.duration)arrive();
    const t=reduced.matches?0:time;
    let motion,poseMs,cameraMs;
    const dialogue=warming?null:app.dialogue;
    const arrivalTalk=dialogue?.id==='rest-interlude-v1-1-tavern';
    const line=mode==='rest'?dialogue?.lines?.[dialogue.index]:null;
    const current=line?`${dialogue.id}:${dialogue.index}`:null;
    if(current!==speaker){speaker=current;spokenAt=t;}
    const quiet=reduced.matches,listen=!!line,hostSpeaking=line?.[0]==='주모',guestSpeaking=line?.[0]==='설오';
    const gestureAge=t-spokenAt;
    const {smoothstep}=THREE.MathUtils;
    const phrase=(rise,fall,end)=>quiet?0:smoothstep(gestureAge,.08,rise)*(1-smoothstep(gestureAge,fall,end));
    const gestureEase=quiet?1:1-Math.exp(-presented*7);
    guestAttention=THREE.MathUtils.lerp(guestAttention,listen?1:0,gestureEase);
    if(dialogueLines!==dialogue?.lines){
      dialogueLines=dialogue?.lines;
      participants=dialogueLines?[...new Set(dialogueLines.map(row=>people.get(row[0])).filter(Boolean))]:[];
    }
    if(tavern)idleScene.afterTalk=!!app.profile.seen['rest-interlude-v1-1'];
    if(!departure)advanceRest(idleScene,active,presented,!!dialogue||silent||revealing||warming,quiet,watchPath);
    const speaking=people.get(line?.[0]);
    const attentionFor=entry=>{
      if(!speaking||!participants.includes(entry))return null;
      const partner=speaking!==entry?speaking:participants.find(other=>other!==entry);
      return heads.get(partner)?.getWorldPosition(markerHead);
    };
    fire?.(t);
    for(const actor of active.values()){
      const {entry,site,face,response,button,talk}=actor;
      if(departure&&(actor===active.get('archer')||preparing))continue;
      entry.root.position.set(site.x,site.height,site.z);
      const clip=site.seated&&entry.model.clips.has('RestIdle')?'RestIdle':
        site.seated&&entry.kind==='hwigyeom'&&entry.model.clips.has('Sit')?'Sit':
        preparing&&entry.model.clips.has('Guard')?'Guard':'Idle';
      const phase=clip==='Sit'||clip==='Idle'&&site.seated?site.phase:(t/entry.model.clips.get(clip).duration+site.phase)%1;
      const subject=actor.subject??={active:true};
      subject.clip=clip;subject.phase=phase;subject.blend=null;
      if(!site.seated&&entry.model.clips.has('Talk')){
        actor.speech=THREE.MathUtils.lerp(actor.speech??0,speaking===entry?1:0,gestureEase);
        if(actor.speech>.001)subject.blend={name:'Talk',phase:(t/entry.model.clips.get('Talk').duration+site.phase)%1,amount:actor.speech};
      }
      const layers=actor.layers??={gestures:[],lowReady:preparing&&entry.kind==='seolo'?1:0};
      if(!site.seated&&entry.kind==='damheo'&&!preparing)
        layers.staff??={sockets:actors.manifest.damheo.geometry.sockets,support:walkSupport};
      layers.gestures.length=0;layers.contact=null;
      const beat=reduced.matches?0:Math.sin(Math.PI*THREE.MathUtils.clamp((time-response)/1.55,0,1));
      entry.root.rotation.y=face;
      if(site.seated&&entry.kind==='seolo'){
        if(actor.bow===undefined){
          actors.setPose(entry,subject,time);
          actor.bow=createSeoloRestBow(entry,layout.floor,layout.tavernDaybed);
          if(actor.bow&&site.seatRole==='log'){
            const knot=entry.rig.getObjectByName('SignatureSeoloKnotSwing');
            if(knot)actor.knot=actor.bow.knotYaw(knot);
          }
        }
        if(actor.bow){
          layers.bow??={rig:actor.bow};
          layers.bow.time=site.seatRole==='daybed'?bowRestTime():Infinity;
        }
      }
      const partner=attentionFor(entry);
      if(partner)(actor.gaze??=new THREE.Vector3()).copy(partner);
      else if(listen)actor.gaze=null;
      const attention=guestAttention>.001?actor.gaze:null;
      restGesture(actor,idleScene,subject,layers,attention,guestAttention,beat,quiet,walkSupport);
      if(site.seatRole==='daybed'){
        const gesture=layers.gestures[0],{additive:pose}=gesture;
        guestGesture=THREE.MathUtils.lerp(guestGesture,guestSpeaking?phrase(.40,1.05,1.92):0,gestureEase);
        const local=attention&&entry.root.worldToLocal(markerHead.copy(attention));
        const turn=local?THREE.MathUtils.clamp(Math.atan2(local.x,local.z),-1.45,1.45)*guestAttention:0;
        const nod=hostSpeaking?phrase(.61,.65,1.13):0;
        pose.torso[0]=pose.torso[0]*(1-guestAttention)+.088*guestGesture;
        pose.torso[1]+=turn*.32;pose.torso[2]-=.052*guestGesture;
        pose.neck=[.046*nod,turn*.15,0];
        pose.head[0]+=.12*nod;
        gesture.name='resolve';gesture.weight=THREE.MathUtils.lerp(gesture.weight,guestGesture*.78,guestAttention);
        actor.lastGesture=gesture;
      }
      if(entry.humanFace!==null)layers.face=restFace(actor.expression??={mood:{}},attention,guestAttention,speaking===entry?line[1]:null,spokenAt+time-t,!listen);
      const strike=actors.setPose(entry,subject,time,layers);
      if(idleScene.actor===actor&&!silent&&!dialogue&&!quiet){
        if(subject.blend?.name==='Walk')footContact(app,entry.kind,strike,0,.38,undefined,entry.kind);
        if(idleScene.action==='tree'&&idleScene.time-idleScene.start>4.4&&idleScene.heard!==idleScene.turn){
          idleScene.heard=idleScene.turn;
          tavernSpatialCue(app,'sodan_release',idleScene.path.tree,layout.campfire,camera,.09);
        }
        if(idleScene.action==='leaves'&&idleScene.time-idleScene.start>.85&&idleScene.heard!==idleScene.turn){
          idleScene.heard=idleScene.turn;
          tavernSpatialCue(app,'branch',{x:site.x,y:site.z,z:site.height},layout.campfire,camera,.13);
        }
      }
      showRestLight(actor,camera,t);
      const selected=mode==='maintenance'&&button.getAttribute('aria-pressed')==='true';
      const hover=controls&&(button.matches(':hover,:focus-visible')||talk?.matches(':hover,:focus-visible'));
      actors.setFeedback(entry,selected?'selected':hover?'hover':null);
      if(controls)anchorPerson(actor);
    }
    if(host){
      const guest=active.get('archer');
      const goodbye=departure&&!quiet?smoothstep(departure.elapsed,.93,1.65)*(1-smoothstep(departure.elapsed,2.7,3.65)):0;
      const talking=hostSpeaking?phrase(.43,1.17,2.2):0;
      hostGesture=THREE.MathUtils.lerp(hostGesture,Math.max(talking,goodbye),gestureEase);
      const sway=quiet?0:Math.sin(t*1.41),breath=quiet?0:Math.sin(t*1.73+.4);
      const listening=guestSpeaking?phrase(.62,.69,1.31):0;
      const glance=listen||departure?0:smoothstep(Math.sin(t*.67),.52,1);
      const focus=departure?1-smoothstep(departure.elapsed,4,5):1;
      const attention=focus>0&&guest?.seated&&guest.head?.getWorldPosition(new THREE.Vector3());
      if(attention){
        attention.y+=.063+.045*glance-.082*talking-.056*listening;
        attention.x+=.12*glance;
      }
      actors.setPose(host,{clip:'Idle',phase:(t/host.model.clips.get('Idle').duration+.42)%1,active:true},time,{
        gestures:[{name:arrivalTalk&&dialogue.index===1?'point':'beckon',weight:hostGesture*.78,additive:{
        lookAt:attention,focus,standingLean:.025+.065*talking+.038*listening,eyeHeight:.10,
        torso:[-.11+breath*.025+talking*.055+listening*.075,-glance*.048,sway*.036+listening*.055],
        head:[.025*breath,0,-sway*.038],
        leftElbow:[-.09*glance,0,0],
      }}]});
    }
    if(controls?.fire&&layout.campfire){const {x,y,z}=layout.campfire;anchor(controls.fire,x,z+.18,y);}
    let look=0,discover=false,walkingFocus,beats,footSpeaker=hostSpeaking?host:guestSpeaking?active.get('archer')?.entry:null;
    if(departure?.arrived){
      keepArrival(now,elapsed,silent);
      look=1;discover=true;footSpeaker=null;
    }else if(departure){
      const {route,floor}=layout,{entry,face,site,seated,bow}=active.get('archer');
      const poseStart=performance.now();
      departure.elapsed+=stepClock;
      const walking=departure.elapsed-preparationSeconds;
      beats=departure.beats?.(walking);
      const {meters:distance,speed}=departure.pace.sample(walking);
      const origin=route[0],fromSeat=Math.hypot(origin.x-site.x,origin.y-site.z);
      const rise=THREE.MathUtils.smoothstep(departure.elapsed,.20,1.10);
      const step=THREE.MathUtils.smoothstep(departure.elapsed,1.28,preparationSeconds);
      const point=sampleDeparture(route,distance,floor);
      if(!v4&&walking<=0&&site.seated){
        point.x=THREE.MathUtils.lerp(site.x,origin.x,step);
        point.y=THREE.MathUtils.lerp(site.z,origin.y,step);
        point.z=floor(point.x,point.y)?.z??site.height;
      }
      entry.root.position.set(point.x,point.z,point.y);
      const toRoute=Math.atan2(origin.x-site.x,origin.y-site.z);
      const turn=THREE.MathUtils.smoothstep(departure.elapsed,1.08,1.83);
      const onward=site.seated?THREE.MathUtils.smoothstep(departure.elapsed,1.55,preparationSeconds):1;
      const sight=tavern?.version>=3?1-THREE.MathUtils.smoothstep(Math.abs(distance-(tavern.knotStop??tavern.boundary)),.10,1.50):0;
      const ahead=sampleDeparture(route,distance+.35,floor),behind=sampleDeparture(route,Math.max(0,distance-.35),floor);
      let bearing=Math.hypot(ahead.x-behind.x,ahead.y-behind.y)>.01?Math.atan2(ahead.x-behind.x,ahead.y-behind.y):point.heading;
      if(sight){
        const glance=Math.atan2(tavern.knot[0]-point.x,tavern.knot[1]-point.y);
        bearing+=Math.atan2(Math.sin(glance-bearing),Math.cos(glance-bearing))*sight;
      }
      const heading=toRoute+Math.atan2(Math.sin(bearing-toRoute),Math.cos(bearing-toRoute))*onward;
      if(v4){
        const headingWeight=THREE.MathUtils.smoothstep(departure.elapsed,2.53,preparationSeconds+.28);
        entry.root.rotation.y=face+Math.atan2(Math.sin(bearing-face),Math.cos(bearing-face))*headingWeight;
      }else entry.root.rotation.y=face+Math.atan2(Math.sin(heading-face),Math.cos(heading-face))*(preparing?1:turn);
      const stride=actors.strideMeters('seolo');
      const cover=v4?distance:distance+step*fromSeat;
      const start=locomotion?.start;
      const onPath=walking>0&&distance>0;
      const firstStep=v4&&start&&onPath&&distance<start.travelM;
      const phase=firstStep?distance/start.travelM:
        cover>0?((cover-(v4&&start?start.travelM:0))/stride+(v4&&start?start.walkPhase:0)+1)%1:.13;
      const stepping=firstStep||(walking>0?speed>.08:!v4&&step>0);
      const idlePhase=v4&&!onPath?site.phase:(t/entry.model.clips.get('Idle').duration+site.phase)%1;
      const subject={clip:firstStep?'Start':stepping?'Walk':'Idle',phase:stepping?phase:idlePhase,active:true,
        footContact:stepping};
      const layers={gestures:[]};
      if((!v4||!onPath)&&bow)layers.bow={rig:bow,time:departure.elapsed,preparation:preparationSeconds,restTime:departure.bowRestTime};
      if(locomotion?.contacts?.Walk){
        layers.contact={subject:{...subject,footContact:stepping&&walking>0},locomotion,time,support:walkSupport};
      }else if(stepping&&walking>0)layers.stride={phase,meters:cover,floor};
      if(v4&&departure.elapsed<.48&&departure.guest){
        const prior=departure.guest,fade=1-smoothstep(departure.elapsed,0,.48);
        const additive={};
        for(const key of ['head','torso','neck'])additive[key]=prior.additive[key].map(value=>value*fade);
        additive.stretch=(prior.additive.stretch??0)*fade;
        layers.gestures.push({...prior,weight:prior.weight*fade,additive});
      }else if(v4&&!onPath&&seated)layers.seat={pose:seated,elapsed:departure.elapsed};
      else if(!preparing&&walking<=0){
        const gesture=Math.sin(Math.PI*THREE.MathUtils.clamp((departure.elapsed-.32)/1.3,0,1));
        layers.gestures.push({name:departure.elapsed<1?'reach':'bowHead',weight:gesture*.70,rest:site.seated?1-rise:0,seated:true,seat:seated});
      }
      // Let the gaze return to the path before the seated actor turns away.
      // At a rear target, crossing the straight-back direction can otherwise
      // select the other side of the head while the feet start traveling.
      const farewell=THREE.MathUtils.smoothstep(departure.elapsed,0,.36)*
        (1-THREE.MathUtils.smoothstep(departure.elapsed,2.24,3.12));
      if(host&&farewell>0){
        const target=heads.get(host)?.getWorldPosition(markerHead);
        if(target){
          const local=entry.root.worldToLocal(target.clone());
          const turn=THREE.MathUtils.clamp(Math.atan2(local.x,local.z),-1.45,1.45)*farewell;
          layers.gestures.push({weight:0,additive:{neck:[0,turn*.15,0],lookAt:target,focus:farewell,eyeHeight:.035}});
        }
      }
      if(beats&&walking>0){
        layers.lowReady=beats.ready;
        const cues=[[sight*.7,'knot'],[beats.lanternGlance,'lantern'],[beats.glance,'silhouette'],[beats.listen,'presence']];
        let focus=0,glance=0;
        for(const [strength,key] of cues){
          const target=tavern.targets[key];
          if(!target||!strength)continue;
          const turned=Math.atan2(target.x-point.x,target.y-point.y)-entry.root.rotation.y;
          const turn=THREE.MathUtils.clamp(Math.atan2(Math.sin(turned),Math.cos(turned)),-1.05,1.05);
          // A rising higher priority cue takes over continuously.
          glance=glance*(1-strength)+turn*strength;
          focus=focus*(1-strength)+strength;
        }
        if(focus>0)layers.gestures.push({weight:0,additive:{torso:[.045*focus,.22*glance,0],head:[.03*focus,.59*glance,0]}});
      }
      const said=departure.words.find(row=>row.who!=='주모'&&departure.elapsed>=row.from&&departure.elapsed<row.to);
      layers.face={mood:{soft:.2*farewell,focus:.35*(1-farewell)*Number(walking>0)},target:farewell>.3&&host?heads.get(host)?.getWorldPosition(farewellAt):null,
        speech:speechOf(said?.text),spokenAt:said?time-(departure.elapsed-said.from):0};
      const strike=actors.setPose(entry,subject,time,layers);
      if(stepping)footContact(app,'archer',strike);
      poseMs=performance.now()-poseStart;
      const line=departure.words.find(row=>departure.elapsed>=row.from&&departure.elapsed<row.to);
      if(line!==departure.line){
        departure.line=line;departure.caption.hidden=!line;
        departure.dismissed=false;
        if(line)globalThis.HonroStoryBarks.present(departure.caption,app,[line.who,line.text],'tavern-'+line.from,
          ()=>{if(departure)departure.dismissed=true;});
      }
      footSpeaker=departure.dismissed||!line?null:line.who==='주모'?host:entry;
      if(tavern){
        const after=Math.max(0,walking-departure.pace.timeAt(tavern.boundary));
        look=beats?beats.night:tavern.version===3?
          THREE.MathUtils.smoothstep(distance,tavern.boundary-1.3,tavern.boundary+7.8):
          Math.min(1,after/6);
        discover=distance>=tavern.discovery;
        if(discover)enterBattleMusic();
        else app.audio?.music?.sceneVolume(Math.max(0,1-after/3));
        updateTavernAudio(app,{stage:1,distance,boundary:tavern.boundary,boundarySeconds:after,walking:true,
          fireDistance:Math.hypot(point.x-layout.campfire.x,point.y-layout.campfire.y),authoredCues:v4,listen:beats?.listen,silent,now});
        if(beats&&!silent){
          for(const [key,at,id,volume] of ENVIRONMENT_SFX.departureCues){
            const age=beats[key]-at;
            if(age<0||age>=.14||departure.heard.has(id))continue;
            const target=key==='crossing'?tavern.targets.lantern:key==='listening'?tavern.targets.presence:tavern.targets.silhouette;
            if(tavernSpatialCue(app,id,target,point,camera,volume))departure.heard.add(id);
          }
        }
      }
      const cameraStart=performance.now();
      followDeparture({point,distance,elapsed:departure.elapsed,dt:stepClock,width:w,height:h,beats});
      cameraMs=performance.now()-cameraStart;
      if(distance>1&&distance<departure.length-1)walkingFocus=point;
      departure.distance=distance;
      motion={point,speed,stridePhase:phase,clip:subject.clip,poseAt:entry.sample?.sampledAt,ready:beats?.ready,viewTarget:wantedTarget.toArray()};
    }else if((tavern||fire)&&!warming){
      updateTavernAudio(app,{stage,campfire:!!fire,silent,now});
    }
    if(departure)expandDepartureProjection(camera,viewport,fullWidth,fullHeight);
    markSpeaker(footSpeaker);
    for(const {entry} of active.values())entry.humanFace?.detail(camera,mapView.canvas?.height??h);
    const readyToDraw=performance.now();
    mapView.idle=idle&&!warming;
    const draw=mapView.render(camera,w,h,time,tavern?look:undefined,discover,walkingFocus,presented,warming,beats);
    submitTime=performance.now()-readyToDraw;
    frameTime=elapsed*1000;
    if(warming){last=0;return draw;}
    if(!draw)return;
    if(frames&&!view.dataset.ready&&!app.sceneEntry)view.dataset.ready='true';
    if(revealing){
      if(!revealFrame){revealFrame=true;performance.mark('honro-tavern-first-frame');}
      mapView.canvas.style.opacity=String(THREE.MathUtils.smoothstep(revealTime,0,reduced.matches?.20:.95));
      if(revealTime>=(reduced.matches?.20:1.25)){
        delete view.dataset.entryReveal;mapView.canvas.style.removeProperty('opacity');
        performance.mark('honro-tavern-reveal-complete');
      }
    }
    if(departure){
      const rect=mapView.canvas.getBoundingClientRect(),entry=active.get('archer').entry;
      const screenPoint=point=>{
        projected.copy(point).project(camera);
        return {x:rect.left+(projected.x+1)*rect.width/2,y:rect.top+(1-projected.y)*rect.height/2};
      };
      const foot=screenPoint(entry.root.position),head=heads.get(entry);
      head?.getWorldPosition(markerHead);
      departure.frame={at:now,elapsed:departure.elapsed,frameMs:elapsed*1000,poseAndCameraMs:readyToDraw-work,
        timelineStepMs:stepClock*1000,poseMs,cameraMs,submitMs:performance.now()-readyToDraw,
        motion,look,beats,eye:camera.position.toArray(),target:(departure.arrived?departure.end.target:wantedTarget).toArray(),
        fov:camera.fov,projectionZoom:camera.zoom,fieldZoom:departure.end.zoom,aspect:camera.aspect,
        viewport:{left:rect.left,top:rect.top,width:rect.width,height:rect.height},
        actorScreen:{foot,head:head?screenPoint(markerHead):null}};
    }
    if(controls?.objects&&targetsDirty){
      targetsDirty=false;
      controls.activateObjects();
      const props=[];
      for(const [role,button] of controls.objects){
        button.hidden=mode!=='rest'||!!departure;
        if(button.hidden)continue;
        let size=objectSizes.get(button);
        if(!size||size.width!==width||size.height!==height){
          const label=button.querySelector('span').getBoundingClientRect();
          size={width,height,labelWidth:label.width,labelHeight:label.height};
          objectSizes.set(button,size);
        }
        if(size.revision!==targetRevision){
          size.revision=targetRevision;
          Object.assign(size,restPropTarget(role,layout[role],camera,width,height,projected,!!tavern),{role,button});
          for(const [key,value] of [['rest-x',size.x],['rest-y',size.y],['hit-w',size.w],['hit-h',size.h]])
            button.style.setProperty('--'+key,value.toFixed(2)+'px');
        }
        props.push(size);
      }
      if(mode==='rest'&&!departure){
        const people=[...active.values()].map(actor=>actor.target).filter(Boolean);
        if(host)people.push({body:restPropTargetForHost()});
        restLabels(props,people,width,height);
        for(const {talk,target} of active.values()){
          if(!talk||!target?.bubble)continue;
          const {x,y}=target.bubble;
          if(target.lastX===x&&target.lastY===y)continue;
          target.lastX=x;target.lastY=y;
          talk.style.setProperty('--rest-x',x.toFixed(2)+'px');
          talk.style.setProperty('--rest-y',(y+38).toFixed(2)+'px');
        }
        for(const size of props){
          const {button,label}=size,x=label.x-size.x,y=label.y-size.y;
          if(size.lastX===x&&size.lastY===y)continue;
          size.lastX=x;size.lastY=y;
          button.style.setProperty('--label-x',x.toFixed(2)+'px');
          button.style.setProperty('--label-y',y.toFixed(2)+'px');
          button.toggleAttribute('data-target-overlap',!label.clear);
        }
      }
    }
    if(!frames&&!view.hasAttribute('data-entry-reveal')){
      if(stage===1&&!revealFrame)performance.mark('honro-tavern-first-frame');
      if(tavern)warmEntry().catch(()=>{});
      const reveal=()=>{
        frames=1;last=0;
        view.dataset.ready='true';
        if(controls)controls.targets.inert=false;
        if(controls?.toolbar)controls.toolbar.inert=false;
        globalThis.HonroRestJourney.nextStory(app);
      };
      const entry=app.ui2Rest?.entry;
      if(entry?.current())entry.presented(mapView.presented,reveal,mapView.rebirth?mapView.renderer.getContext():null);
      else reveal();
    }else if(frames)frames++;
    force=false;
    if(departure?.arrived){
      departure.shown=true;
      if(wasAtArrival&&!silent&&!departure.loading&&!departure.failed&&app.screen==='rest'&&departure.ownsProfile()){
        departure.committed=true;
        if(tavern)app.tavernHudEntry=true;
        departure.commit();
        const e=app.engine,u=e?.active;
        if(e&&app.scene?.applyEntryLens){
          u.tvHeading={...departure.end.heading};
          app.scene.applyEntryLens(departure.end,u);
          app.dirty=true;
        }
      }
    }
  }
  if(size){
    const people=new Map(cast.map(([cls])=>[cls,document.createElement('button')]));
    bind({people,talks:new Map()});
    await frame(performance.now(),true);
    bind(null);
    if(isCurrent()&&!mapView.released&&!mapView.paused&&tavern){
      await warmEntry().catch(()=>{});
      while(isCurrent()&&mapView.preparing())await new Promise(resolve=>setTimeout(resolve,10));
    }
  }

  return {
    attach(parent,next,restControls){
      resetDeparture();
      if(view.parentNode!==parent)parent.prepend(view);
      if(next!==mode){drawQuality=1;slowFrames=stableFrames=0;last=0;}
      if(next==='maintenance'&&mode!==next){zoom=1;yaw=0;pitch=0;}
      mode=next;bind(restControls);width=0;force=true;
      if(!mounted){
        mounted=true;last=0;
        document.addEventListener('visibilitychange',resumeClock);
        observer.observe(view);
      }
      if(!raf)resumeClock();
    },
    get released(){return !!mapView?.released;},
    depart(commit){
      if(departure)return true;
      const route=layout?.route;
      if(stage!==1||layout.rest.departureMode!=='authored-cinematic'||!v4||!route||!active.has('archer')||mode!=='rest'||!controls||!frames)return false;
      const length=departureLength(route),pace=departurePace(length,tavern);
      const fieldViewport={rect:measureFieldViewport(app.root,view.getBoundingClientRect()),
        width:view.clientWidth,height:view.clientHeight,dpr:devicePixelRatio};
      const skip=document.createElement('button');
      skip.className='ui2-rest-skip';skip.textContent='건너뛰기';
      skip.title='2초간 누르면 출발 연출을 건너뜁니다';skip.type='button';
      const cancelHold=bindHoldAction(skip,()=>arrive(true));
      const caption=document.createElement('div');
      caption.className='ui2-rest-caption';caption.setAttribute('role','status');caption.hidden=true;
      const status=document.createElement('aside'),message=document.createElement('span');
      status.className='campaign-loading ui2-arrival-status';status.hidden=true;message.setAttribute('role','status');
      const retry=document.createElement('button'),back=document.createElement('button');
      retry.type=back.type='button';retry.textContent='다시 시도';back.textContent=tavern?'주막으로 돌아가기':'쉼터로 돌아가기';
      retry.onclick=()=>prepareBattle(departure);
      back.onclick=()=>{
        resetDeparture();
        requestAnimationFrame(()=>controls?.objects?.get('departure')?.focus({preventScroll:true}));
      };
      status.append(message,retry,back);
      const toolbar=view.closest('.rest-screen')?.querySelector('.rest-screen-controls');
      departure={guest:active.get('archer').lastGesture,commit,skip,caption,status,message,retry,toolbar,cancelHold,length,viewport:fieldViewport,ownsProfile:captureRestProfile(app),wait:0,
        point:sampleDeparture(route,length,layout.floor),words:tavern?departureWords(tavern,pace):[],
        beats:v4?tavernV4Beats(pace,tavern):null,heard:new Set(),
        targets:controls.targets,elapsed:0,duration:preparationSeconds+pace.seconds,bowRestTime:bowRestTime(),pace,
        eye:camera.position.clone(),target:viewTarget.clone(),fov:camera.fov,
        end:mapView.entryLens(route.at(-1),width,height,{x:Math.sin(sampleDeparture(route,length,layout.floor).heading),y:Math.cos(sampleDeparture(route,length,layout.floor).heading)})};
      walkEye.copy(departure.eye);walkTarget.copy(departure.target);
      controls.targets.inert=true;if(toolbar)toolbar.inert=true;
      view.dataset.departing='';view.parentElement.append(caption,skip,status);skip.focus({preventScroll:true});
      prepareBattle(departure);
      last=performance.now();force=true;
      return true;
    },
    react(cls){const actor=active.get(cls);if(actor){actor.response=time;force=true;}},
    stats(){return {...mapView.stats(),...mapView.renderer.info.memory,scheduled:!!raf&&!disposed&&!mapView.paused,distance:departure?.distance,width,height,drawQuality,frames,frameTime,submitTime,
      revealTime,cameraZoom:camera.zoom,frame:departure?.frame};},
    refresh(){force=true;targetsDirty=true;},
    get zoomLevel(){return zoom;},
    setZoom(next){zoom=THREE.MathUtils.clamp(next,.86,1.24);width=0;force=true;},
    orbit(dx,dy){
      const turn=THREE.MathUtils.clamp(yaw-dx*.0034,-.30,.30);
      const tilt=THREE.MathUtils.clamp(pitch-dy*.0024,-.14,.14);
      // Take the whole step, else either axis alone, else hold the view.
      const step=[[turn,tilt],[turn,pitch],[yaw,tilt]].find(([a,b])=>(a!==yaw||b!==pitch)&&orbitClear(a,b));
      if(!step)return;
      [yaw,pitch]=step;
      width=0;force=true;
    },
    zoom(delta){this.setZoom(zoom*Math.exp(-delta*.001));},
    dispose,
  };
}
