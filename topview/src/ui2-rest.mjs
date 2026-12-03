import {THREE,GLTFLoader} from '../characters/world-api.mjs';
import {loadWorldActors} from './world3d-actors.mjs';
import {objectArt} from './world3d-object-art.mjs';
import {restFov,restObjectHeight,sampleDeparture} from './rest-layout.mjs';

const base=new URL('../',import.meta.url);
const assets=new URL('assets/world3d/',base);
const actorSites={
  archer:{kind:'seolo',x:-1.68,z:.36,phase:.13},
  mage:{kind:'damheo',x:-.84,z:-1.23,phase:.56,seated:true},
  knight:{kind:'hwigyeom',x:1.65,z:.32,phase:.3},
  occultist:{kind:'sodan',x:.62,z:-1.45,phase:.78},
};
const props={
  hut:'act1/hut.glb',wood:'act1/firewood-stack.glb',log:'act1/cut-log.glb',
  pine:'props/pine-compact.glb',rock:'props/rock.glb',fern:'act1/fern.glb',
  cairn:'act1/seonang-cairn.glb',basket:'act1/cargo_basket.glb',
};
const objectSites={campfire:[0,0],practice:[-2.35,1.05],departure:[2.35,1.05]};
let library;

function loadLibrary(){
  if(library)return library;
  const loader=new GLTFLoader(),textures=new THREE.TextureLoader();
  library=Promise.all([
    loadWorldActors(base,objectArt(new URLSearchParams()),Object.values(actorSites).map(p=>p.kind)),
    Promise.all(Object.entries(props).map(async ([key,file])=>[key,(await loader.loadAsync(new URL(file,assets).href)).scene])),
    textures.loadAsync(new URL('materials/cc0-forest-color.webp',assets).href),
    textures.loadAsync(new URL('materials/forest-normal.webp',assets).href),
  ]).then(([actors,models,color,normal])=>{
    color.colorSpace=THREE.SRGBColorSpace;
    for(const texture of [color,normal]){
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(17,17);
    }
    return {actors,models:Object.fromEntries(models),color,normal};
  }).catch(error=>{library=undefined;throw error;});
  return library;
}

function groundHeight(x,z){
  const edge=THREE.MathUtils.smoothstep(Math.hypot(x,z*.88),2.25,7);
  return -.025+edge*(.22*Math.cos(x*.32+z*.17)+.34*Math.sin(z*.43)+.17*Math.sin(x*.91-z*.26));
}

function createGround(library){
  const geo=new THREE.PlaneGeometry(60,60,65,65).rotateX(-Math.PI/2);
  const pos=geo.attributes.position,colors=[];
  const path=new THREE.Color(0xab9574),forest=new THREE.Color(0x7b8266),color=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    pos.setY(i,groundHeight(x,z));
    const d=Math.min(Math.hypot(x,z*.9)/3.3,Math.abs(z+Math.sin(x*.35)*1.5+.8)/1.7);
    color.copy(path).lerp(forest,THREE.MathUtils.smoothstep(d,.4,1.1));
    color.multiplyScalar(.93+.07*Math.sin(.7*x-1.2*z));
    colors.push(color.r,color.g,color.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    map:library.color,normalMap:library.normal,normalScale:new THREE.Vector2(.36,.36),vertexColors:true,roughness:.94,
  }));
}

function dressClearing(world,models){
  const place=(key,x,z,height,yaw=0)=>{
    const root=models[key].clone(true);
    const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    const scale=height/size.y;
    const frame=new THREE.Group();
    root.position.sub(center);root.position.y+=size.y/2;
    frame.add(root);frame.scale.setScalar(scale);frame.rotation.y=yaw;
    frame.position.set(x,groundHeight(x,z),z);
    world.add(frame);
  };
  place('hut',-3.1,-3.5,2.85,.25);
  place('wood',-2.65,-1.32,.63,-.45);
  place('log',-.95,-1.52,.38,1.45);
  place('log',1.76,-.54,.38,.6);
  place('basket',-2.43,-.39,.48,.25);
  place('cairn',2.89,-3.06,1.55,-.43);
  for(const row of [[-6.2,-4,4.9],[-4.55,-6.9,5.6],[-2.9,-8.3,5.1],[-.4,-9.7,6.5],
    [2.3,-8.7,5.2],[4.5,-7.9,6.3],[6.4,-5.5,5.4],[-8,-6,7.1],[8,-9,7.4],[3.9,-13,6.2],[-2.8,-13,6.8]]){
    const [x,z,h]=row;place('pine',x,z,h,x*.8);
  }
  for(const [x,z,h] of [[-4.25,1.05,.81],[-3.4,2.1,.4],[3.05,1.75,.55],[4.1,.25,.88],[1.9,-3.24,.43],[-1.6,-4.5,.38],[1.5,-6.1,.79]]){
    place('rock',x,z,h,x*.57);
  }
  for(const [x,z,h] of [[-3.03,1.21,.44],[-4.2,.4,.7],[2.95,.66,.53],[3.9,1.14,.43],[-1.87,-2.2,.38],[1.8,-2.6,.44]]){
    place('fern',x,z,h,x);
  }
}

function campfire(world,own,foot){
  const hearth=new THREE.Group();
  hearth.position.set(foot.x,foot.z,foot.y);
  world.add(hearth);
  const stone=own(new THREE.DodecahedronGeometry(.145,0));
  const charcoal=own(new THREE.MeshStandardMaterial({color:0x413b30,roughness:.94}));
  for(let i=0;i<13;i++){
    const a=i/13*Math.PI*2,mesh=new THREE.Mesh(stone,charcoal);
    mesh.position.set(.51*Math.cos(a),.085,.45*Math.sin(a));
    mesh.scale.set(1+.18*Math.sin(i*2),.64+.16*Math.sin(i*3),.76);
    mesh.rotation.set(a,.74*i,.22*i);hearth.add(mesh);
  }
  const log=own(new THREE.CylinderGeometry(.078,.094,.72,7));
  const wood=own(new THREE.MeshStandardMaterial({color:0x392620,roughness:.96}));
  for(let i=0;i<4;i++){
    const m=new THREE.Mesh(log,wood);
    m.rotation.set(Math.PI/2.15,i*.87,.12*Math.sin(i));m.position.y=.08+i*.045;hearth.add(m);
  }
  const embers=new THREE.Mesh(stone,own(new THREE.MeshBasicMaterial({color:0xd45424})));
  embers.scale.set(2.2,.4,1.7);embers.position.y=.16;hearth.add(embers);
  const light=new THREE.PointLight(0xff9951,12,5.8,2);
  light.position.y=.81;hearth.add(light);
  const flames=[];
  for(let i=0;i<5;i++){
    const geo=own(new THREE.CylinderGeometry(1,1,1,11,10,true));
    const positions=geo.attributes.position;
    const colors=[];
    const low=new THREE.Color(i<2?0xe27831:0xbc401b),center=new THREE.Color(i<2?0xffd481:0xff913e),tip=new THREE.Color(0xce4a1c);
    const tint=new THREE.Color();
    for(let v=0;v<positions.count;v++){
      const y=positions.getY(v)+.5,angle=Math.atan2(positions.getX(v),positions.getZ(v));
      const r=(i<2?.19:.15)*Math.pow(Math.max(0,1-y),.74)*(.42+Math.pow(Math.sin(Math.PI*y),.72));
      positions.setX(v,Math.sin(angle)*r+y*y*.14+.038*Math.sin(y*6.7+i));
      positions.setZ(v,Math.cos(angle)*r*.82+.052*Math.sin(y*4+i)*y);
      tint.copy(y<.33?low:center).lerp(y<.33?center:tip,y<.33?y/.33:(y-.33)/.67);
      colors.push(tint.r,tint.g,tint.b,(i<2?.86:.49)*(1-THREE.MathUtils.smoothstep(y,.54,1)));
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
    const m=new THREE.Mesh(geo,own(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false})));
    m.position.set(Math.cos(i*2.4)*.13,.5,Math.sin(i*2.4)*.14);
    flames.push(m);hearth.add(m);
  }
  const sparksGeo=own(new THREE.BufferGeometry());
  const sparks=new THREE.Float32BufferAttribute(new Float32Array(14*3),3);
  sparksGeo.setAttribute('position',sparks);
  const points=new THREE.Points(sparksGeo,own(new THREE.PointsMaterial({color:0xffac51,size:.026,
    transparent:true,opacity:.84,depthWrite:false,toneMapped:false})));
  points.frustumCulled=false;hearth.add(points);
  return (t,highlight)=>{
    light.intensity=(highlight?15:12)+Math.sin(t*8)*.8+Math.sin(t*11+.5)*.65;
    for(const [i,m] of flames.entries()){
      const h=(i<2?.74:.55)+.18*Math.sin(t*8.1+i*2.6)+.09*Math.sin(t*16.1+i);
      m.position.y=.16+h*.5;m.scale.y=h;
      m.scale.x=.8+Math.sin(t*7+i)*.19;
      m.rotation.set(.19*Math.cos(t*7+i),i*1.07+t*.23,.22*Math.sin(t*7+i*2));
    }
    for(let i=0;i<sparks.count;i++){
      const phase=(t*(.42+i*.017)+i*.219)%1;
      sparks.setXYZ(i,.18*Math.cos(i*5.4)+phase*.33*Math.sin(i*4+t),
        .22+phase*(.8+(i%3)*.36),.19*Math.sin(i*4)+phase*.16*Math.cos(t+i));
    }
    sparks.needsUpdate=true;
  };
}

function restMarker(world,own,role){
  const group=new THREE.Group();world.add(group);
  const wood=own(new THREE.MeshStandardMaterial({color:0x70543e,roughness:.92}));
  const edge=own(new THREE.MeshStandardMaterial({color:0xc8a873,roughness:1}));
  const add=(geometry,material,x,y,z)=>{
    const mesh=new THREE.Mesh(own(geometry),material);
    mesh.position.set(x,y,z);group.add(mesh);return mesh;
  };
  if(role==='practice'){
    for(const x of [-.23,.23])add(new THREE.BoxGeometry(.075,.8,.085),wood,x,.4,-.07);
    add(new THREE.CylinderGeometry(.36,.36,.12,12).rotateX(Math.PI/2),edge,0,.76,0);
    const rings=own(new THREE.MeshStandardMaterial({color:0x87563d,side:THREE.DoubleSide}));
    for(const radius of [.125,.27])add(new THREE.RingGeometry(radius,radius+.027,18),rings,0,.76,.062);
  }else{
    add(new THREE.BoxGeometry(.12,1.18,.14),wood,0,.59,0);
    const arrow=new THREE.Shape();
    arrow.moveTo(-.36,-.105);arrow.lineTo(.22,-.105);arrow.lineTo(.37,0);
    arrow.lineTo(.22,.105);arrow.lineTo(-.36,.105);arrow.closePath();
    add(new THREE.ExtrudeGeometry(arrow,{depth:.065,bevelEnabled:false}),edge,0,1.02,-.032);
  }
  return group;
}

export async function buildRestView(app,rest,canvas){
  const {view,stage}=rest;
  const cast=[...rest.controls.people.keys()].filter(cls=>actorSites[cls]).map(cls=>[cls,actorSites[cls].kind]);
  const mapView=await globalThis.HonroTopview.openMapRest?.(stage,view,cast);
  const layout=mapView?.layout;
  const loaded=mapView?null:await loadLibrary();
  if(!view.isConnected)return null;
  const renderer=mapView?.renderer??new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  const world=mapView?.group??new THREE.Scene();
  const owned=[];
  const own=resource=>{owned.push(resource);return resource;};
  if(mapView){
    canvas.remove();view.dataset.restLocation=layout.rest.id;
  }else{
    renderer.setPixelRatio(1);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.2;
    world.background=new THREE.Color(0x293732);
    world.fog=new THREE.FogExp2(0x35413a,.061);
    world.add(new THREE.HemisphereLight(0xb5c6bb,0x5f3732,2.05));
    const moon=new THREE.DirectionalLight(0xb5ccdf,1.7);
    moon.position.set(-3,8,-4);world.add(moon);
    const fill=new THREE.DirectionalLight(0xd8b890,.45);fill.position.set(4,5,8);world.add(fill);
    const floor=createGround(loaded);
    own(floor.geometry);own(floor.material);world.add(floor);
    dressClearing(world,loaded.models);
  }
  const objectFoot=role=>{
    if(layout)return layout[role];
    const [x,y]=objectSites[role];return {x,y,z:groundHeight(x,y)};
  };
  const fire=layout?.rest.objects.campfire?null:campfire(world,own,objectFoot('campfire'));
  const markers=new Map();
  for(const role of ['practice','departure']){
    if(layout?.rest.objects[role])continue;
    const marker=restMarker(world,own,role),foot=objectFoot(role);
    marker.position.set(foot.x,foot.z,foot.y);
    markers.set(role,marker);
  }
  const actors=mapView?.actors??loaded.actors.create(world);
  const host=layout?.innkeeper&&actors.createEntry({id:'rest-innkeeper'},'village_woman');
  if(host){
    const foot=layout.innkeeper,[x,y]=layout.rest.center;
    host.root.position.set(foot.x,foot.z,foot.y);
    host.root.rotation.y=Math.atan2(x-foot.x,y-foot.y);
  }
  const camera=new THREE.PerspectiveCamera(40,1,.08,layout?200:68);
  const viewTarget=new THREE.Vector3(),walkTarget=new THREE.Vector3();
  const projected=new THREE.Vector3();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const active=new Map();
  const axis=new THREE.Vector3(),localAxis=new THREE.Vector3();
  const rotation=new THREE.Quaternion(),parentRotation=new THREE.Quaternion();
  const shade=new THREE.CanvasTexture((()=>{
    const disk=document.createElement('canvas');disk.width=disk.height=64;
    const ctx=disk.getContext('2d'),fade=ctx.createRadialGradient(32,32,3,32,32,31);
    fade.addColorStop(0,'#121510b0');fade.addColorStop(1,'#12151000');
    ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);return disk;
  })());
  own(shade);
  const shadeGeo=own(new THREE.PlaneGeometry(1.18,.87).rotateX(-Math.PI/2));
  const shadeMat=own(new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
  let controls,mode='rest',raf,disposed=false,force=true,last=0,time=0,frames=0;
  let width=0,height=0,zoom=1,departure;
  const resumeClock=()=>{last=0;};

  function resetDeparture(){
    if(!departure)return;
    departure.targets.inert=false;
    if(departure.toolbar)departure.toolbar.inert=false;
    const {entry,shadow,site}=active.get('archer');
    entry.root.position.set(site.x,site.height,site.z);
    shadow.position.set(site.x,site.height+.018,site.z);
    departure.skip.remove();delete view.dataset.departing;
    document.removeEventListener('visibilitychange',resumeClock);
    departure=null;
  }

  function bind(restControls){
    if(!restControls){controls=null;return;}
    controls=restControls;
    const live=new Set();
    for(const [cls,button] of controls.people){
      const original=actorSites[cls],foot=layout?.actors.get(cls);
      if(!original||layout&&!foot)continue;
      const site=foot?{...original,x:foot.x,z:foot.y,height:foot.z,seated:false}:original;
      live.add(cls);
      let actor=active.get(cls);
      if(!actor){
        const entry=actors.createEntry({id:cls},site.kind);
        const shadow=new THREE.Mesh(shadeGeo,shadeMat);
        const y=site.height??groundHeight(site.x,site.z);
        entry.root.position.set(site.x,y-(site.seated?.43:0),site.z);
        const face=layout?Math.atan2(layout.campfire.x-site.x,layout.campfire.y-site.z):Math.atan2(-site.x,1.3-site.z);
        entry.root.rotation.y=face;
        shadow.position.set(site.x,y+.018,site.z);world.add(shadow);
        const knees=site.seated?['thigh_l','thigh_r','calf_l','calf_r'].map(bone=>entry.rig.getObjectByName(bone)):null;
        actor={entry,site,face,shadow,knees,head:entry.rig.getObjectByName('head'),response:-Infinity};
        active.set(cls,actor);
      }
      actor.button=button;
      actor.talk=controls.talks.get(cls);
    }
    for(const [cls,actor] of active){
      if(live.has(cls))continue;
      actors.remove(cls,actor.entry);actor.shadow.removeFromParent();active.delete(cls);
    }
  }

  function setCamera(w,h){
    const sideways=w/h;
    const sheet=mode==='camp'&&sideways>1.28;
    const center=sheet?1.62:0;
    const maintenance=mode==='maintenance';
    const minimum=maintenance?.19:.28;
    camera.aspect=sideways;
    camera.fov=restFov(sideways,mode==='rest'?zoom:1,minimum);
    if(layout){
      const {rest:meta,forward,floor}=layout,[x,z]=meta.center,y=floor(x,z)?.z??layout.campfire.z;
      const cameraPose=sideways<1&&meta.camera?.portrait||meta.camera;
      if(cameraPose){
        const [ex,ez,ey]=cameraPose.eye,[tx,tz,ty]=cameraPose.target;
        camera.position.set(ex,ey,ez);viewTarget.set(tx,ty,tz);
      }else{
        camera.position.set(x-forward[0]*5.6+forward[1]*2.5,y+5,z-forward[1]*5.6-forward[0]*2.5);
        viewTarget.set(x,y+.75,z);
      }
    }else{
      camera.position.set(1.22+center,3.45,8.1);
      viewTarget.set(center,maintenance?.87:.96,0);
    }
    camera.lookAt(viewTarget);
    for(const marker of markers.values())marker.rotation.y=Math.atan2(camera.position.x-marker.position.x,camera.position.z-marker.position.z);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }

  function anchor(button,x,y,z){
    projected.set(x,y,z).project(camera);
    button.style.setProperty('--rest-x',((projected.x+1)*50).toFixed(2)+'%');
    button.style.setProperty('--rest-y',((1-projected.y)*50).toFixed(2)+'%');
  }
  function anchorPerson(actor){
    const {site,button,head,talk}=actor;
    const y=site.height??groundHeight(site.x,site.z);
    anchor(button,site.x,y,site.z+.03);
    const foot=projected.y;
    projected.set(site.x,y+(site.seated?1.37:1.87),site.z).project(camera);
    const actorHeight=(projected.y-foot)*height*.5;
    button.style.setProperty('--rest-target-height',Math.max(mode==='maintenance'?44:72,actorHeight+27)+'px');
    if(head){
      head.getWorldPosition(projected);
      projected.y+=site.seated?.24:.26;
      projected.project(camera);
    }
    if(talk){
      const x=(projected.x+1)*width*.5,y=(1-projected.y)*height*.5;
      talk.style.setProperty('--rest-x',Math.round(THREE.MathUtils.clamp(x+(y<54?(x<width*.5?27:-27):0),23,width-23))+'px');
      talk.style.setProperty('--rest-y',Math.round(Math.max(55,y))+'px');
      talk.style.setProperty('--rest-actor-height',Math.round(actorHeight)+'px');
    }
  }

  function sit(entry,bones){
    entry.root.getWorldQuaternion(rotation);
    axis.set(1,0,0).applyQuaternion(rotation);
    for(const [i,bone] of bones.entries()){
      if(!bone)continue;
      bone.parent.getWorldQuaternion(parentRotation).invert();
      localAxis.copy(axis).applyQuaternion(parentRotation);
      bone.quaternion.premultiply(rotation.setFromAxisAngle(localAxis,i<2?-1.42:1.65));
    }
  }

  function frame(now){
    if(disposed||mapView?.released)return;
    raf=requestAnimationFrame(frame);
    if(document.hidden||!view.isConnected)return;
    const w=view.clientWidth,h=view.clientHeight;
    if(!w||!h)return;
    const resized=w!==width||h!==height;
    if(!force&&!resized&&(now-last<33||!departure&&(reduced.matches||app.modal.classList.contains('open'))))return;
    const elapsed=last?(now-last)/1000:0;
    time+=last?Math.min(.08,(now-last)/1000):0;last=now;
    if(resized){
      width=w;height=h;
      const scale=Math.min(1.2,devicePixelRatio,Math.sqrt(1350000/(w*h)));
      renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false);
      setCamera(w,h);
      if(departure)departure.end=mapView.entryLens(layout.route.at(-1),w,h);
    }
    const t=reduced.matches?0:time;
    if(host)actors.setPose(host,{clip:'Idle',phase:(t/host.model.clips.get('Idle').duration+.42)%1,active:true},now/1000);
    fire?.(t,(controls?.objects?.get('campfire')??controls?.fire)?.matches(':hover,:focus-within'));
    for(const actor of active.values()){
      const {entry,site,head,knees,face,response,button,talk}=actor;
      if(departure&&actor===active.get('archer'))continue;
      if(head&&actor.baseHead)head.quaternion.copy(actor.baseHead);
      if(knees&&actor.baseLegs)knees.forEach((bone,i)=>bone?.quaternion.copy(actor.baseLegs[i]));
      const phase=((site.seated?0:t)/entry.model.clips.get('Idle').duration+site.phase)%1;
      actors.setPose(entry,{clip:'Idle',phase,active:true},now/1000);
      const beat=reduced.matches?0:Math.sin(Math.PI*THREE.MathUtils.clamp((time-response)/1.55,0,1));
      entry.root.rotation.y=site.seated?face:face*(1-.66*beat)+.07*Math.sin(t*.47+site.phase*3);
      if(head){actor.baseHead??=head.quaternion.clone();actor.baseHead.copy(head.quaternion);head.rotateX(.075*beat);}
      if(knees){
        if(!actor.seat){
          actor.baseLegs=knees.map(bone=>bone?.quaternion.clone());
          sit(entry,knees);actor.seat=knees.map(bone=>bone?.quaternion.clone());
        }else knees.forEach((bone,i)=>bone?.quaternion.copy(actor.seat[i]));
      }
      const selected=mode==='maintenance'&&button.getAttribute('aria-pressed')==='true';
      const hover=controls&&(button.matches(':hover,:focus-visible')||talk?.matches(':hover,:focus-visible'));
      actors.setFeedback(entry,selected?'selected':hover?'hover':null);
      if(controls)anchorPerson(actor);
    }
    if(controls?.fire)anchor(controls.fire,0,.18,.07);
    if(departure){
      const {route,floor}=layout,{entry,shadow}=active.get('archer');
      departure.elapsed+=elapsed;
      const distance=Math.max(0,departure.elapsed-.65)*1.2;
      const point=sampleDeparture(route,distance,floor),origin=route[0];
      const dx=point.x-origin.x,dy=point.y-origin.y,dz=point.z-origin.z;
      entry.root.position.set(point.x,point.z,point.y);entry.root.rotation.y=point.heading;
      const stride=actors.manifest.seolo.strideM??1.2;
      actors.setPose(entry,{clip:distance?'Walk':'Idle',phase:(distance/stride)%1,active:true},now/1000);
      shadow.position.set(point.x,point.z+.018,point.y);
      const {eye,target,end,fov,duration}=departure;
      const blend=THREE.MathUtils.smoothstep(departure.elapsed,duration-3.2,duration);
      camera.position.set(eye.x+dx,eye.y+dz,eye.z+dy).lerp(end.eye,blend);
      const support=floor(camera.position.x,camera.position.z);
      if(support)camera.position.y=Math.max(camera.position.y,support.z+.35);
      walkTarget.set(target.x+dx,target.y+dz,target.z+dy).lerp(end.target,blend);
      camera.fov=THREE.MathUtils.lerp(fov,end.fov,blend);
      camera.lookAt(walkTarget);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    if(mapView)mapView.render(camera,w,h,time);
    else renderer.render(world,camera);
    if(controls?.objects){
      controls.activateObjects();
      for(const [role,button] of controls.objects){
        const foot=objectFoot(role);
        anchor(button,foot.x,foot.z+restObjectHeight[role],foot.y);
        button.hidden=mode!=='rest'||!!departure;
      }
    }
    if(!frames++){
      view.dataset.ready='true';
      view.querySelector('.ui2-rest-status').hidden=true;
    }
    force=false;
    if(departure&&departure.elapsed>=departure.duration)finishDeparture();
  }
  raf=requestAnimationFrame(frame);

  function finishDeparture(){
    const commit=departure?.commit;
    resetDeparture();
    if(view.isConnected&&app.screen==='rest')commit?.();
  }

  return {
    attach(parent,next,restControls){
      resetDeparture();
      parent.prepend(view);
      mode=next;bind(restControls);width=0;force=true;
    },
    get released(){return !!mapView?.released;},
    depart(commit){
      if(departure)return true;
      const route=layout?.route;
      if(!route||!active.has('archer')||mode!=='rest'||!controls||!frames||reduced.matches)return false;
      const length=route.slice(1).reduce((total,p,i)=>total+Math.hypot(p.x-route[i].x,p.y-route[i].y),0);
      const skip=document.createElement('button');
      skip.className='ui2-rest-skip';skip.textContent='출발 연출 건너뛰기';skip.type='button';
      skip.addEventListener('click',finishDeparture,{once:true});
      const toolbar=view.closest('.rest-screen')?.querySelector('.rest-screen-controls');
      departure={commit,skip,toolbar,targets:controls.targets,elapsed:0,duration:.65+length/1.2,
        eye:camera.position.clone(),target:viewTarget.clone(),fov:camera.fov,end:mapView.entryLens(route.at(-1),width,height)};
      controls.targets.inert=true;if(toolbar)toolbar.inert=true;
      view.dataset.departing='';view.parentElement.append(skip);skip.focus({preventScroll:true});
      document.addEventListener('visibilitychange',resumeClock);
      last=performance.now();force=true;
      return true;
    },
    react(cls){const actor=active.get(cls);if(actor){actor.response=time;force=true;}},
    refresh(){force=true;},
    get zoomLevel(){return zoom;},
    setZoom(next){zoom=THREE.MathUtils.clamp(next,.86,1.24);width=0;force=true;},
    zoom(delta){this.setZoom(zoom*Math.exp(-delta*.001));},
    dispose(){
      disposed=true;cancelAnimationFrame(raf);resetDeparture();
      for(const resource of owned)resource.dispose();
      if(mapView)mapView.release();
      else{actors.dispose();renderer.dispose();renderer.forceContextLoss();}
      view.remove();
    },
  };
}
