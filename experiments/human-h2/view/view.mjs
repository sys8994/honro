// Close observation of the shipped Seolo. Model, materials, light tables, film
// and pose code are the game's own modules; only this small stage is separate.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {createPipeline} from '../../../topview/src/rebirth/pipeline.mjs';
import {createLook} from '../../../topview/src/rebirth/look.mjs';
import {createSkyEnvironment,loadSky} from '../../../topview/src/rebirth/sky.mjs';
import {humanClock} from '../../../topview/src/rebirth/human.mjs';
import {outline,rebirthCast} from '../../../topview/src/rebirth/people.mjs';
import {loadModels} from '../../../topview/src/rebirth/cover.mjs';
import {loadWorldActors} from '../../../topview/src/world3d-actors.mjs';
import {tavernSeatPose} from '../../../topview/src/cutscene-poses.mjs';
import {createSeoloRestBow} from '../../../topview/src/seolo-rest-bow.mjs';
import {speechShapes} from '../../../topview/src/human-face.mjs';

const query=new URLSearchParams(location.search),canvas=document.querySelector('#view'),state=document.querySelector('#state'),caption=document.querySelector('#line');
const {smoothstep:ease,clamp,lerp}=THREE.MathUtils,V=(...a)=>new THREE.Vector3(...a);

const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:query.has('still')});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const look=createLook(),world=new THREE.Scene(),pipeline=createPipeline(renderer,look.fog),camera=new THREE.PerspectiveCamera(24,1,.05,120);
const sun=new THREE.DirectionalLight(),hemisphere=new THREE.HemisphereLight(),fire=new THREE.PointLight(0xff9448,0,9.5,2);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.012;sun.shadow.radius=1.6;
Object.assign(sun.shadow.camera,{left:-1.6,right:1.6,top:1.6,bottom:-1.6,near:.5,far:14});
fire.castShadow=true;fire.shadow.mapSize.set(512,512);fire.shadow.bias=-.00065;fire.shadow.normalBias=.018;
world.add(sun,sun.target,hemisphere,fire);
const backdrop=new THREE.Mesh(new THREE.SphereGeometry(40,32,20),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false}));
backdrop.raycast=()=>{};world.add(backdrop);
const ground=new THREE.Mesh(new THREE.CircleGeometry(9,64).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x4b3d2e,roughness:1}));
ground.receiveShadow=true;world.add(ground);

// The same evening the game shows: yard at dusk, the fire beside the seat, the mountain after.
const lights={
  dusk:{name:'주막 저녁',arrival:0,turn:0,fire:0,back:[.10,.085,.095]},
  fire:{name:'모닥불 곁',arrival:.55,turn:.9,fire:15,back:[.028,.027,.038],dim:.35},
  night:{name:'밤 산길',arrival:1,turn:0,fire:0,back:[.022,.032,.055]},
  shade:{name:'숲 그늘',arrival:.35,turn:2.7,fire:0,back:[.045,.055,.05],dim:.16},
  day:{name:'고른 빛',arrival:0,turn:0,fire:0,back:[.17,.175,.18],plain:true},
};
let light='dusk',environment;
function setLight(key){
  light=key;const l=lights[key],t=l.arrival,g=pipeline.grade;
  look.apply(t);environment.blend(t);world.environmentIntensity=look.mix('environment',t);
  sun.color.setRGB(...look.light('sun',t));sun.intensity=look.mix('strength',t)*(l.dim??1);
  hemisphere.color.setRGB(...look.light('sky',t));hemisphere.groundColor.setRGB(...look.light('ground',t));hemisphere.intensity=look.mix('fill',t);
  outline.rbRim.value.setRGB(...look.light('outline',t));
  // The game's sun stands in the west; here it stands front-left of the actor.
  const elevation=Math.asin(look.direction('direction',t).y),at=-.75+l.turn;
  sun.position.set(Math.sin(at)*Math.cos(elevation),Math.sin(elevation),Math.cos(at)*Math.cos(elevation)).multiplyScalar(6);sun.position.y+=1;sun.target.position.set(0,1,0);
  if(l.plain){
    sun.color.setRGB(1,.97,.93);sun.intensity=3.0;hemisphere.color.setRGB(.8,.86,1);hemisphere.groundColor.setRGB(.5,.46,.42);hemisphere.intensity=1.5;world.environmentIntensity=1.6;
    sun.position.set(-3.4,5,4.4);
  }
  g.exposure.value=look.mix('exposure',t);g.saturation.value=l.plain?1:look.mix('saturation',t);g.contrast.value=l.plain?1.08:look.mix('contrast',t);g.vignette.value=l.plain?.12:look.mix('vignette',t);g.bloomGain.value=look.mix('bloom',t);
  g.shadowsTint.value.fromArray(l.plain?[0,0,0]:look.mix('shadowsTint',t));g.lightsTint.value.fromArray(l.plain?[0,0,0]:look.mix('lightsTint',t));
  pipeline.compose.aoTint.value.setRGB(...look.mix('aoTint',t));pipeline.compose.shaftColor.value.setRGB(0,0,0);
  backdrop.material.color.setRGB(...l.back);
  look.fog.fogShape.value.set(0,.1,-3,0);
}

const lines=['산길 쪽으로 등불이 하나 꺼졌소.','바람이 바뀌었소. 오늘은 활줄을 조금 더 당겨 두겠소.','걱정 마시오. 해가 지기 전에 돌아오겠소.'];
const moves={
  stand:{name:'서기'},seat:{name:'앉기'},talk:{name:'앉아서 대화'},rise:{name:'일어나기'},walk:{name:'걷기'},run:{name:'달리기'},aim:{name:'조준과 발사'},
};
const faces={live:{name:'평소'},focus:{name:'집중'},speak:{name:'말하기'},look:{name:'시선 따라오기'},blink:{name:'눈 감기'},turn:{name:'고개 돌리기'}};
const frames={face:{name:'얼굴',span:.36,dy:.075,fov:22},bust:{name:'상반신',span:.95,dy:-.16,fov:26},body:{name:'전신',span:2.05,dy:-.66,fov:30}};
let move=query.get('move')??'stand',face=query.get('face')??'live',frame=query.get('frame')??'face',moveAt=0,faceAt=0;
const orbit={yaw:+(query.get('yaw')??-18)*Math.PI/180,pitch:+(query.get('pitch')??2)*Math.PI/180,zoom:+(query.get('zoom')??1),dx:0,dy:0};

function rows(id,table,get,set){
  const row=document.getElementById(id);
  for(const [key,{name}] of Object.entries(table)){
    const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.key=key;
    b.onclick=()=>{set(key);paint();};row.append(b);
  }
  const paint=()=>{for(const b of row.children)b.setAttribute('aria-pressed',b.dataset.key===get());};
  paint();return paint;
}

const [skyArt,library,inn]=await Promise.all([loadSky(),loadWorldActors(new URL('../../../topview/',import.meta.url),{finish:true},['seolo'],new Set(['seolo'])),loadModels('tavern/tavern_set.glb')]);
{ // The sky's cloud picture lights the environment maps too.
  const t=new THREE.Texture(skyArt.clouds);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;look.sky.cloudMap.value=t;
}
environment=createSkyEnvironment(renderer,look,[0,1].map(t=>({apply:()=>look.apply(t),earth:new THREE.Color(...look.mix('earth',t)),woods:new THREE.Color(...look.mix('woods',t))})));
world.environment=environment.texture;
const group=new THREE.Group();world.add(group);
const actors=library.create(group,null,null),entry=actors.createEntry({id:'viewer'},'seolo'),floor=()=>({z:0,landable:true});
const support=(x,y)=>({z:0,landable:true}),locomotion=actors.locomotion('seolo');

// The inn's own platform, brought to the middle of the stage.
const bench=new THREE.Group(),parts=inn.get('pyeongsang_seat')[0],box=new THREE.Box3();
for(const {geometry,material} of parts){geometry.computeBoundingBox();box.union(geometry.boundingBox);const m=new THREE.Mesh(geometry,material);m.castShadow=m.receiveShadow=true;bench.add(m);}
const daybed={x:0,y:0,z:0,rotation:0,visual:{act1Model:{solid:[2.2,1.3,.42],scale:1}}};
let seat=null,seatRoot=V(),bow=null;
function placeBench(){
  // Oriented bounds: the set was modelled in map space, at the platform's own angle.
  const at=box.getCenter(V());let best=[Infinity,0,null];const v=V();
  for(let a=0;a<180;a+=1){
    const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r),lo=[1e9,1e9],hi=[-1e9,-1e9];
    for(const {geometry:{attributes:{position:p}}} of parts)for(let i=0;i<p.count;i+=7){v.fromBufferAttribute(p,i).sub(at);const x=c*v.x-s*v.z,z=s*v.x+c*v.z;lo[0]=Math.min(lo[0],x);hi[0]=Math.max(hi[0],x);lo[1]=Math.min(lo[1],z);hi[1]=Math.max(hi[1],z);}
    const area=(hi[0]-lo[0])*(hi[1]-lo[1]);if(area<best[0]-1e-4&&hi[0]-lo[0]>=hi[1]-lo[1])best=[area,r,[hi[0]-lo[0],hi[1]-lo[1]]];
  }
  const [,turn,[long,wide]]=best,high=.3895;
  // A rolled mat lies on it: the deck is the level most upward faces share.
  const level=new Map(),n=V();
  for(const {geometry:{attributes:{position:p,normal:m}}} of parts)for(let i=0;i<p.count;i++)if(n.fromBufferAttribute(m,i).y>.95){const k=Math.round(p.getY(i)*100);level.set(k,(level.get(k)??0)+1);}
  const deck=[...level].sort((a,b)=>b[1]-a[1])[0][0]/100;
  bench.children.forEach(m=>m.position.set(-at.x,high-deck,-at.z));bench.children.forEach(m=>m.updateMatrix());bench.rotation.y=turn+Math.PI;
  daybed.visual.act1Model.solid=[long,wide,high];
  seat=tavernSeatPose(daybed,{x:-long*.16,z:wide*.5},0,floor);seatRoot.set(seat.hip.x,0,seat.hip.z);
  globalThis.__bench=[long,wide,high,turn*180/Math.PI,deck,box.min.y,box.max.y];
}
placeBench();world.add(bench);

const seated=()=>move==='seat'||move==='talk'||move==='rise';
const additive={torso:[0,0,0],neck:[0,0,0],head:[0,0,0]},gazeAt=V(),speech=lines.map(text=>speechShapes(text));
let time=0,last=0,spoken=0,spokenAt=0,distance=0,shots=0;
function pose(dt){
  const t=time-moveAt,s=seated();
  bench.visible=s;
  entry.root.position.set(0,0,0);entry.root.rotation.y=0;
  const talking=move==='talk'||face==='speak',camLocal=gazeAt.copy(camera.position);
  if(talking&&time-spokenAt>speech[spoken].duration+1.5){spoken=(spoken+1)%lines.length;spokenAt=time+.2;}
  const speaking=talking&&time>=spokenAt&&time<spokenAt+speech[spoken].duration;
  const text=speaking?lines[spoken]:'';if(caption.textContent!==text)caption.textContent=text;
  additive.torso=[.02*Math.sin(t*1.84),0,0];additive.head=[0,0,0];additive.neck=[0,0,0];additive.lookAt=null;
  const mood={focus:face==='focus'?1:0,soft:face==='focus'||face==='blink'?0:face==='speak'||move==='talk'?.45:.75};
  let target=null;
  if(face==='blink'){const k=(time-faceAt)%2.6;mood.shut=ease(k,.4,.9)*(1-ease(k,1.7,2.1));}
  if(face==='look')target=camLocal;
  if(face==='turn'){const a=.92*Math.sin((time-faceAt)*.9);additive.head=[.05*Math.sin(t*.7),a*.7,0];additive.neck=[0,a*.18,0];additive.torso[1]=a*.12;}
  if(move==='talk'){
    const beat=Math.sin((time-spokenAt)*1.7),side=clamp(Math.atan2(camLocal.x-seatRoot.x,camLocal.z-seatRoot.z),-.8,.8);
    target=camLocal;additive.head=[.03*beat*speaking,side*.45,.02*beat];additive.neck=[0,side*.12,0];additive.torso[1]+=side*.14;
  }
  const layers={gestures:[],face:{mood,target,speech:speaking?speech[spoken]:null,spokenAt}};
  let subject={clip:'Idle',phase:(time/2)%1,active:true,blend:null};
  if(s){
    entry.root.position.copy(seatRoot);
    subject={clip:entry.model.clips.has('RestIdle')?'RestIdle':'Idle',phase:(time/entry.model.clips.get(entry.model.clips.has('RestIdle')?'RestIdle':'Idle').duration)%1,active:true,blend:null};
    if(!bow){actors.setPose(entry,subject,time);bow=createSeoloRestBow(entry,floor,daybed);}
    if(move==='rise'){
      const e=t%5.2,[a,b]=seat.feet;
      entry.root.position.set((a.x+b.x)/2,0,(a.z+b.z)/2);
      subject={clip:'Idle',phase:.13,active:true,blend:null};layers.seat={pose:seat,elapsed:e};if(bow)layers.bow={rig:bow,time:e,preparation:2.9,restTime:Infinity};
    }else{
      layers.gestures.push({name:move==='talk'?'resolve':null,weight:move==='talk'&&speaking?.35*ease(time-spokenAt,.1,.6):0,rest:1,seated:true,seat,additive});
      if(bow)layers.bow={rig:bow,time:Infinity};
    }
  }else if(move==='walk'||move==='run'){
    const clip=move==='walk'?'Walk':'Run',d=entry.model.clips.get(clip).duration;
    subject={clip,phase:(t/d)%1,active:true,footContact:false};
    if(face==='turn')layers.gestures.push({weight:0,additive});
  }else if(move==='aim'){
    const k=t%6.4,clips=[['Draw',.5,1.75],['Hold',1.75,3.5],['Release',3.5,3.85],['Recover',3.85,4.5]];
    for(const [clip,a,b] of clips)if(k>=a&&k<b)subject={clip,phase:clip==='Hold'?((k-a)/.5)%1:(k-a)/(b-a),active:true,blend:null};
    if(face==='live')delete mood.focus;
    if(k>=.5&&k<4)layers.face.mood={focus:1};
  }else layers.gestures.push({weight:0,additive});
  actors.setPose(entry,subject,time,layers);
  if(query.has('dump'))globalThis.__entry=entry;
}
const lens=V(),focus=V();
function shoot(){
  const f=frames[frame],head=entry.rig.getObjectByName('head').getWorldPosition(focus);
  if(frame==='body')head.lerp(V(entry.root.position.x,head.y,entry.root.position.z),.7);
  const aspect=innerWidth/innerHeight,span=f.span/orbit.zoom*Math.max(1,.72/aspect),d=span/2/Math.tan(f.fov*Math.PI/360);
  // A slow, shared aim point: steps of the walk stay visible in the frame.
  shoot.at=shoot.at&&shoot.frame===frame+move?shoot.at.lerp(head,.16):head.clone();shoot.frame=frame+move;
  const at=lens.copy(shoot.at);at.y+=f.dy*(frame==='face'?1:Math.max(1,.72/aspect)**.2);
  camera.fov=f.fov;camera.aspect=aspect;
  camera.position.set(at.x+Math.sin(orbit.yaw)*Math.cos(orbit.pitch)*d,Math.max(.06,at.y+Math.sin(orbit.pitch)*d),at.z+Math.cos(orbit.yaw)*Math.cos(orbit.pitch)*d);
  camera.lookAt(at);
  const r=V(1,0,0).applyQuaternion(camera.quaternion),u=V(0,1,0).applyQuaternion(camera.quaternion);
  const aside=!query.has('bare')&&innerHeight<=480&&aspect>=1.5?Math.min(.4*innerWidth,350)/2/innerHeight:0;      // beside the column of choices
  camera.position.addScaledVector(r,-(orbit.dx+aside)*span).addScaledVector(u,orbit.dy*span);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
let scale=Math.min(2,devicePixelRatio),width=0,height=0,slow=0,quick=0;
function size(){
  const w=innerWidth,h=innerHeight,s=Math.min(scale,Math.sqrt(3700000/(w*h)));
  if(w===width&&h===height&&s===size.s)return;
  width=w;height=h;size.s=s;renderer.setPixelRatio(1);renderer.setSize(Math.round(w*s),Math.round(h*s),false);
}
const stats=globalThis.__human={frames:0,ms:[],entry,actors,THREE,world,renderer,pipeline,orbit,sun,fire,set(o){if(o.move!==undefined){move=o.move;moveAt=time;}if(o.face!==undefined){face=o.face;faceAt=time;}if(o.frame!==undefined)frame=o.frame;if(o.light!==undefined)setLight(o.light);if(o.yaw!==undefined)orbit.yaw=o.yaw*Math.PI/180;if(o.pitch!==undefined)orbit.pitch=o.pitch*Math.PI/180;for(const k of ['zoom','dx','dy'])if(o[k]!==undefined)orbit[k]=o[k];spokenAt=time;},
  // Still frames for measurement: advance the clock by hand.
  step(dt){advance(dt);},seek(at,step=1/30){while(time<at-1e-6)simulate(Math.min(step,at-time));draw();},get time(){return time;}};
function simulate(dt){
  time+=dt;humanClock.hmTime.value=time;pose(dt);shoot();
  const l=lights[light];
  if(l.fire){fire.position.set(1.25+(seated()?seatRoot.x:0),.55,1.35+(seated()?seatRoot.z:0));fire.intensity=l.fire*(1+.06*Math.sin(time*8)+.05*Math.sin(time*11+.5)+.05*Math.sin(time*2.3));}
  fire.visible=!!l.fire;
  entry.humanFace?.detail(camera,innerHeight*size.s);
}
function draw(){
  size();shoot();
  const lamp=pipeline.compose;lamp.lampTotal.value=0;
  pipeline.shadowLight=sun;pipeline.render(()=>{renderer.clear();renderer.render(world,camera);},camera,null);stats.frames++;
}
function advance(dt){size();simulate(dt);draw();}
setLight(query.get('light')??'dusk');
const paintMoves=rows('moves',moves,()=>move,k=>{move=k;moveAt=time;spokenAt=time+.4;if(k==='talk'||k==='aim')face='live';if(frame==='face'&&k!=='stand'&&k!=='seat'&&k!=='talk')frame='body';if(frame==='face'&&k==='talk')frame='bust';paintFaces();paintFrames();});
const paintFaces=rows('faces',faces,()=>face,k=>{face=k;faceAt=time;spokenAt=time+.2;});
const paintFrames=rows('frames',frames,()=>frame,k=>{frame=k;orbit.zoom=1;orbit.dx=orbit.dy=0;});
rows('lights',lights,()=>light,setLight);
if(query.has('bare'))document.querySelectorAll('header,nav').forEach(n=>n.remove());

const touch=new Map();let pinch=0,middle=null;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;middle=null;});
canvas.addEventListener('pointermove',e=>{
  const p=touch.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p[0],dy=e.clientY-p[1];touch.set(e.pointerId,[e.clientX,e.clientY]);
  if(touch.size===1){if(e.shiftKey){orbit.dx+=dx/innerHeight;orbit.dy+=dy/innerHeight;}else{orbit.yaw-=dx*.0075;orbit.pitch=clamp(orbit.pitch+dy*.005,-.5,1.2);}return;}
  const [a,b]=[...touch.values()],gap=Math.hypot(a[0]-b[0],a[1]-b[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  if(pinch)orbit.zoom=clamp(orbit.zoom*gap/pinch,.4,5);
  if(middle){orbit.dx=clamp(orbit.dx+(mid[0]-middle[0])/innerHeight,-.8,.8);orbit.dy=clamp(orbit.dy+(mid[1]-middle[1])/innerHeight,-.8,.8);}
  pinch=gap;middle=mid;
});
for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>{touch.delete(e.pointerId);pinch=0;middle=null;});
canvas.addEventListener('wheel',e=>{e.preventDefault();orbit.zoom=clamp(orbit.zoom*Math.exp(-e.deltaY*.0012),.4,5);},{passive:false});
addEventListener('keydown',e=>{const k={ArrowLeft:[.08,0],ArrowRight:[-.08,0],ArrowUp:[0,.05],ArrowDown:[0,-.05]}[e.key];if(k&&e.target.tagName!=='BUTTON'){orbit.yaw+=k[0];orbit.pitch=clamp(orbit.pitch+k[1],-.5,1.2);}});

state.hidden=true;document.documentElement.dataset.ready='true';
if(query.has('still'))advance(1/60);
else requestAnimationFrame(function loop(now){
  requestAnimationFrame(loop);
  const dt=last?Math.min(.05,(now-last)/1000):1/60;
  if(last){ // Phones keep their pace: give up pixels before frames.
    if(now-last>40)slow++;else{slow=Math.max(0,slow-1);}
    if(slow>25&&scale>.9){scale*=.86;slow=0;}
  }
  last=now;if(!document.hidden)advance(dt);
});
