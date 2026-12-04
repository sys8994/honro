import {THREE} from '../characters/world-api.mjs';
import {setCutscenePose,steadyWalk} from './cutscene-poses.mjs';
import {tavernAmbience} from './ui2-rest-audio.mjs';
import {restFov,restObjectHeight,sampleDeparture} from './rest-layout.mjs';
import {createSeoloRestBow} from './seolo-rest-bow.mjs';
import {applySeoloFootContact,restoreSeoloFootContact} from './seolo-foot-contact.mjs';

const actorSites={
  archer:{kind:'seolo',phase:.13},
  mage:{kind:'damheo',phase:.56},
  knight:{kind:'hwigyeom',phase:.3},
  occultist:{kind:'sodan',phase:.78},
};
const preparationSeconds=1.45;
const walkingSpeed=1.2;
const departureLines=[
  [1.0,3.5,'주모','고갯마루에선 발밑을 봐요.'],
  [5.1,8.7,'설오','홍만 씨가 배에 탄 얼굴을 기억하고 있으면 좋겠군.'],
];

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

export async function buildRestView(app,rest){
  const {view,stage}=rest;
  const cast=[...rest.controls.people.keys()].filter(cls=>actorSites[cls]).map(cls=>[cls,actorSites[cls].kind]);
  const mapView=await globalThis.HonroTopview.openMapRest?.(stage,view,cast);
  if(!mapView)throw Error('Missing campaign rest location for chapter '+stage);
  if(!view.isConnected){mapView.release();return null;}
  const {layout,renderer,group:world,actors}=mapView;
  const locomotion=actors.locomotion('seolo');
  const walkSupport=(x,y,ceiling)=>{
    const support=layout.floor(x,y);
    return support?.z<=ceiling?support:null;
  };
  const ambience=layout.innkeeper&&tavernAmbience(app.audio);
  const owned=[];
  const own=resource=>{owned.push(resource);return resource;};
  view.dataset.restLocation=layout.rest.id;
  const fire=layout.rest.objects.campfire?null:campfire(world,own,layout.campfire);
  const markers=new Map();
  for(const role of ['practice','departure']){
    if(layout.rest.objects[role])continue;
    const marker=restMarker(world,own,role),foot=layout[role];
    marker.position.set(foot.x,foot.z,foot.y);
    markers.set(role,marker);
  }
  const host=layout.innkeeper&&actors.createEntry({id:'rest-innkeeper'},'village_woman');
  if(host){
    const foot=layout.innkeeper,[x,y]=layout.rest.center;
    host.root.position.set(foot.x,foot.z,foot.y);
    const guest=layout.tavernSeat??layout.actors.get('archer')??{x,y};
    host.root.rotation.y=Math.atan2(guest.x-foot.x,guest.y-foot.y);
  }
  const camera=new THREE.PerspectiveCamera(40,1,.08,200);
  const viewTarget=new THREE.Vector3(),walkTarget=new THREE.Vector3();
  const projected=new THREE.Vector3();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const active=new Map();
  const cameraOffset=new THREE.Spherical(),cameraDelta=new THREE.Vector3();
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
  let width=0,height=0,zoom=1,yaw=0,pitch=0,departure,bowTime=0;
  let speaker,spokenAt=0;
  const bowRestTime=()=>reduced.matches?Infinity:bowTime;
  const resumeClock=()=>{last=0;if(document.hidden)ambience?.update(0,true);};
  document.addEventListener('visibilitychange',resumeClock);

  function resetDeparture(){
    if(!departure)return;
    departure.targets.inert=false;
    if(departure.toolbar)departure.toolbar.inert=false;
    const {entry,shadow,site,bow}=active.get('archer');
    bow?.restore();
    restoreSeoloFootContact(entry);
    entry.root.position.set(site.x,site.height,site.z);
    shadow.position.set(site.x,site.height+.018,site.z);
    departure.skip.remove();departure.caption.remove();delete view.dataset.departing;
    departure=null;
  }

  function bind(restControls){
    if(!restControls){controls=null;return;}
    controls=restControls;
    const live=new Set();
    for(const [cls,button] of controls.people){
      const seat=cls==='archer'?layout.tavernSeat:null;
      const original=actorSites[cls],foot=seat??layout.actors.get(cls);
      if(!original||!foot)continue;
      const site={...original,x:foot.x,z:foot.y,height:foot.z,seated:!!seat};
      live.add(cls);
      let actor=active.get(cls);
      if(!actor){
        const entry=actors.createEntry({id:cls},site.kind);
        const shadow=new THREE.Mesh(shadeGeo,shadeMat);
        const y=site.height;
        entry.root.position.set(site.x,y,site.z);
        const other=cls==='archer'&&layout.innkeeper||layout.campfire;
        const face=Math.atan2(other.x-site.x,other.y-site.z);
        entry.root.rotation.y=face;
        shadow.position.set(site.x,y+.018,site.z);world.add(shadow);
        actor={entry,site,face,shadow,head:entry.rig.getObjectByName('head'),response:-Infinity};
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
    const maintenance=mode==='maintenance';
    const minimum=maintenance?.19:.28;
    camera.aspect=sideways;
    camera.fov=restFov(sideways,mode==='rest'?zoom:1,minimum);
    const {rest:meta,forward,floor}=layout,[x,z]=meta.center,y=floor(x,z)?.z??layout.campfire.z;
    const cameraPose=sideways<1&&meta.camera?.portrait||meta.camera;
    if(cameraPose){
      const [ex,ez,ey]=cameraPose.eye,[tx,tz,ty]=cameraPose.target;
      camera.position.set(ex,ey,ez);viewTarget.set(tx,ty,tz);
    }else{
      camera.position.set(x-forward[0]*5.6+forward[1]*2.5,y+5,z-forward[1]*5.6-forward[0]*2.5);
      viewTarget.set(x,y+.75,z);
    }
    if(mode==='rest'&&(yaw||pitch)){
      cameraDelta.copy(camera.position).sub(viewTarget);
      cameraOffset.setFromVector3(cameraDelta);
      cameraOffset.theta+=yaw;
      cameraOffset.phi+=pitch;
      camera.position.copy(cameraDelta.setFromSpherical(cameraOffset)).add(viewTarget);
      const support=floor(camera.position.x,camera.position.z);
      if(support)camera.position.y=Math.max(camera.position.y,support.z+.45);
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
    const y=site.height;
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

  function frame(now){
    if(disposed||mapView?.released)return;
    raf=requestAnimationFrame(frame);
    if(document.hidden||!view.isConnected)return;
    const w=view.clientWidth,h=view.clientHeight;
    if(!w||!h)return;
    const resized=w!==width||h!==height;
    const silent=mode!=='rest'||app.modal.classList.contains('open');
    ambience?.update(Math.max(0,(departure?.elapsed??0)-preparationSeconds)*walkingSpeed,silent);
    if(!force&&!resized&&(now-last<33||!departure&&!app.dialogue&&(reduced.matches||silent)))return;
    const elapsed=last?(now-last)/1000:0;
    if(!departure)bowTime+=elapsed;
    time+=last?Math.min(.08,(now-last)/1000):0;last=now;
    if(resized){
      width=w;height=h;
      const scale=Math.min(1.2,devicePixelRatio,Math.sqrt(1350000/(w*h)));
      renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false);
      setCamera(w,h);
      if(departure)departure.end=mapView.entryLens(layout.route.at(-1),w,h);
    }
    const t=reduced.matches?0:time;
    const dialogue=app.dialogue;
    const current=dialogue?.id==='rest-interlude-v1-1-tavern'?dialogue.index:null;
    if(current!==speaker){speaker=current;spokenAt=t;}
    if(host){
      actors.setPose(host,{clip:'Idle',phase:(t/host.model.clips.get('Idle').duration+.42)%1,active:true},now/1000);
      const goodbye=departure?Math.sin(Math.PI*THREE.MathUtils.clamp((departure.elapsed-.95)/2.5,0,1)):0;
      const talking=current===1||current===2?Math.sin(Math.PI*THREE.MathUtils.clamp((t-spokenAt)/1.2,0,1)):0;
      setCutscenePose(host,current===1?'point':'beckon',Math.max(talking,goodbye)*.85);
    }
    fire?.(t,(controls?.objects?.get('campfire')??controls?.fire)?.matches(':hover,:focus-within'));
    for(const actor of active.values()){
      const {entry,site,head,face,response,button,talk}=actor;
      if(departure&&actor===active.get('archer'))continue;
      actor.bow?.restore();
      if(head&&actor.baseHead)head.quaternion.copy(actor.baseHead);
      entry.root.position.y=site.height;
      const phase=((site.seated?0:t)/entry.model.clips.get('Idle').duration+site.phase)%1;
      actors.setPose(entry,{clip:'Idle',phase,active:true},now/1000);
      const beat=reduced.matches?0:Math.sin(Math.PI*THREE.MathUtils.clamp((time-response)/1.55,0,1));
      entry.root.rotation.y=site.seated?face:face*(1-.66*beat)+.07*Math.sin(t*.47+site.phase*3);
      if(head){actor.baseHead??=head.quaternion.clone();actor.baseHead.copy(head.quaternion);head.rotateX(.075*beat);}
      if(site.seated){
        if(actor.bow===undefined)actor.bow=createSeoloRestBow(entry,layout.floor,layout.tavernDaybed);
        actor.bow?.sample();
        setCutscenePose(entry,'resolve',current===0||current===3?.32:0,1,true);
        actor.bow?.place(bowRestTime());
      }
      const selected=mode==='maintenance'&&button.getAttribute('aria-pressed')==='true';
      const hover=controls&&(button.matches(':hover,:focus-visible')||talk?.matches(':hover,:focus-visible'));
      actors.setFeedback(entry,selected?'selected':hover?'hover':null);
      if(controls)anchorPerson(actor);
    }
    if(controls?.fire){const {x,y,z}=layout.campfire;anchor(controls.fire,x,z+.18,y);}
    if(departure){
      const {route,floor}=layout,{entry,shadow,face,site,bow}=active.get('archer');
      departure.elapsed+=elapsed;
      const walking=departure.elapsed-preparationSeconds;
      const distance=Math.max(0,walking)*walkingSpeed;
      const origin=route[0],fromSeat=Math.hypot(origin.x-site.x,origin.y-site.z);
      const rise=THREE.MathUtils.smoothstep(departure.elapsed,.12,.83);
      const step=THREE.MathUtils.clamp((departure.elapsed-.82)/(preparationSeconds-.82),0,1);
      const point=sampleDeparture(route,distance,floor);
      if(walking<=0&&site.seated){
        point.x=THREE.MathUtils.lerp(site.x,origin.x,step);
        point.y=THREE.MathUtils.lerp(site.z,origin.y,step);
        point.z=floor(point.x,point.y)?.z??site.height;
      }
      const dx=point.x-site.x,dy=point.y-site.z,dz=point.z-site.height;
      entry.root.position.set(point.x,point.z,point.y);
      const toRoute=Math.atan2(origin.x-site.x,origin.y-site.z);
      const turn=THREE.MathUtils.smoothstep(departure.elapsed,.60,1.03);
      const onward=site.seated?THREE.MathUtils.smoothstep(departure.elapsed,1.16,preparationSeconds):1;
      const heading=toRoute+Math.atan2(Math.sin(point.heading-toRoute),Math.cos(point.heading-toRoute))*onward;
      entry.root.rotation.y=face+Math.atan2(Math.sin(heading-face),Math.cos(heading-face))*turn;
      const stride=actors.strideMeters('seolo');
      const cover=distance+step*fromSeat;
      const subject={clip:cover>0?'Walk':'Idle',phase:cover>0?(cover/stride)%1:.13,active:true,footContact:true};
      bow?.restore();
      actors.setPose(entry,subject,now/1000);
      bow?.sample();
      if(walking<=0){
        const gesture=Math.sin(Math.PI*THREE.MathUtils.clamp((departure.elapsed-.52)/.9,0,1));
        setCutscenePose(entry,departure.elapsed<1?'reach':'bowHead',gesture*.65,site.seated?1-rise:0,true);
      }
      if(cover>0&&locomotion?.contacts?.Walk)applySeoloFootContact(entry,subject,locomotion,now/1000,walkSupport);
      else if(walking>0)steadyWalk(entry);
      bow?.place(departure.elapsed,preparationSeconds,departure.bowRestTime);
      shadow.position.set(point.x,point.z+.018,point.y);
      const line=departureLines.find(([start,end])=>walking>=start&&walking<end);
      if(line!==departure.line){
        departure.line=line;departure.caption.hidden=!line;
        if(line)departure.caption.textContent=`${line[2]} · ${line[3]}`;
      }
      const {eye,target,end,fov,duration}=departure;
      const blend=THREE.MathUtils.smoothstep(departure.elapsed,duration-3.2,duration);
      camera.position.set(eye.x+dx,eye.y+dz,eye.z+dy).lerp(end.eye,blend);
      const support=floor(camera.position.x,camera.position.z);
      if(support)camera.position.y=Math.max(camera.position.y,support.z+.35);
      walkTarget.set(target.x+dx,target.y+dz,target.z+dy).lerp(end.target,blend);
      camera.fov=THREE.MathUtils.lerp(fov,end.fov,blend);
      camera.lookAt(walkTarget);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    mapView.render(camera,w,h,time);
    if(controls?.objects){
      controls.activateObjects();
      for(const [role,button] of controls.objects){
        const foot=layout[role];
        anchor(button,foot.x,foot.z+restObjectHeight[role],foot.y);
        button.hidden=mode!=='rest'||!!departure;
      }
    }
    if(!frames++){
      view.dataset.ready='true';
      view.querySelector('.ui2-rest-status').hidden=true;
      if(controls)controls.targets.inert=false;
      globalThis.HonroRestJourney.nextStory(app);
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
      if(next==='maintenance'&&mode!==next){zoom=1;yaw=0;pitch=0;}
      mode=next;bind(restControls);width=0;force=true;
    },
    get released(){return !!mapView?.released;},
    depart(commit){
      if(departure)return true;
      const route=layout?.route;
      if(!route||!active.has('archer')||mode!=='rest'||!controls||!frames)return false;
      const length=route.slice(1).reduce((total,p,i)=>total+Math.hypot(p.x-route[i].x,p.y-route[i].y),0);
      const skip=document.createElement('button');
      skip.className='ui2-rest-skip';skip.textContent='출발 연출 건너뛰기';skip.type='button';
      skip.addEventListener('click',finishDeparture,{once:true});
      const caption=document.createElement('p');
      caption.className='ui2-rest-caption';caption.setAttribute('role','status');caption.hidden=true;
      const toolbar=view.closest('.rest-screen')?.querySelector('.rest-screen-controls');
      departure={commit,skip,caption,toolbar,targets:controls.targets,elapsed:0,duration:preparationSeconds+length/walkingSpeed,
        eye:camera.position.clone(),target:viewTarget.clone(),fov:camera.fov,end:mapView.entryLens(route.at(-1),width,height),bowRestTime:bowRestTime()};
      controls.targets.inert=true;if(toolbar)toolbar.inert=true;
      view.dataset.departing='';view.parentElement.append(caption,skip);skip.focus({preventScroll:true});
      last=performance.now();force=true;
      return true;
    },
    react(cls){const actor=active.get(cls);if(actor){actor.response=time;force=true;}},
    refresh(){force=true;},
    get zoomLevel(){return zoom;},
    setZoom(next){zoom=THREE.MathUtils.clamp(next,.86,1.24);width=0;force=true;},
    orbit(dx,dy){
      yaw=THREE.MathUtils.clamp(yaw-dx*.0034,-.30,.30);
      pitch=THREE.MathUtils.clamp(pitch-dy*.0024,-.14,.14);
      width=0;force=true;
    },
    zoom(delta){this.setZoom(zoom*Math.exp(-delta*.001));},
    dispose(){
      disposed=true;cancelAnimationFrame(raf);resetDeparture();
      active.get('archer')?.bow?.restore();
      document.removeEventListener('visibilitychange',resumeClock);
      ambience?.stop();
      for(const resource of owned)resource.dispose();
      mapView.release();
      view.remove();
    },
  };
}
