import * as T from 'three'
import {atelier,loadModel} from './look.js'
import {Archer,ACTIONS,ARCHERY,EXPRESSIONS} from './archer.js'
const $=id=>document.getElementById(id), val=id=>Number($(id).value)
const {PI,cos,sin,min,max,abs}=Math,V=(...p)=>new T.Vector3(...p),rad=PI/180
const view=$('view')
const W=()=>view.clientWidth,H=()=>view.clientHeight
const {scene,renderer,key,edge,bounce}=atelier(W(),H(),min(devicePixelRatio,1.65))
const canvas=renderer.domElement;view.prepend(canvas)
const cam=new T.PerspectiveCamera(27,W()/H(),.018,90)
const groups={
 '궁술':['aim','shot','rapid','nock','lift','draw','hold','fire','cancel','reaim','adjust','block'],
 '이동':['idle','start','walk','pace','run','stopL','stopR','turnL','turnR','aimForward','aimBack','aimLeft','aimRight'],
 '지형과 충격':['jump','float','fall','land','crash','slip','guard','hit','stagger','death'],
 '휴식':['sit','watch','shift','stretch','eat','pebble','rise'],
 '대화와 상호작용':['talk','listen','sitTalk','sitListen','nod','resolve','beckon','point','inspect','handle']
}
for(const [label,list] of Object.entries(groups)){
 const section=document.createElement('optgroup');section.label=label
 for(const k of list)section.append(new Option(ACTIONS[k][0],k))
 $('action').append(section)
}
for(const [k,[label]] of Object.entries(EXPRESSIONS))$('emotion').add(new Option(label,k))
function png(tag){return 'data:image/png;base64,'+$(tag).textContent}
const ranges=['intensity','az','el','draw','eyeX','eyeY','speech']
function track(id){
 const r=$(id),a=+r.min||0,b=+r.max||100
 r.style.setProperty('--p',(val(id)-a)/(b-a)*100+'%')
 if(id!=='seek')r.parentElement.querySelector('output').textContent=val(id)+(['az','el'].includes(id)?'°':'%')
}
const mode={gazeMode:'front',action:'aim',view:'full',time:0,clock:0,spin:false,run:true,yaw:-56,pitch:4,zoom:1,dx:0,dy:0,dirty:true,seek:false,count:0,blink:-1}
const hasArt=!!$('sourceA').textContent.trim()
if(!hasArt){
 $('ref').style.display='none'
 $('compare').textContent='사선 보기'
 $('compare').title='얼굴을 사선에서 보기 (C)'
}
const gazeLabels={front:'정면',camera:'카메라 응시',auto:'동작 연동',manual:'직접 조절'}
function gazeMode(next){
 mode.gazeMode=next
 if(next==='front'){setControl('eyeX',0);setControl('eyeY',0)}
 for(const el of document.querySelectorAll('[data-gaze]'))el.setAttribute('aria-pressed',String(el.dataset.gaze===next))
 $('gazeStatus').textContent=gazeLabels[next]
 mode.dirty=true
}
function showGaze([x,y]){
 if(mode.gazeMode==='camera'||mode.gazeMode==='auto'){
  setControl('eyeX',Math.round(x*100));setControl('eyeY',Math.round(y*100))
 }
 $('eyeDot').style.left=(x+1)*50+'%'
 $('eyeDot').style.top=(1-y)*50+'%'
}
for(const el of document.querySelectorAll('[data-gaze]'))el.onclick=()=>gazeMode(el.dataset.gaze)
const pad=$('eyePad')
function aimEyes(e){
 const r=$('padInset').getBoundingClientRect()
 const unit=f=>Math.round(100*max(-1,min(1,2*f-1)))
 setControl('eyeX',unit((e.clientX-r.left)/r.width))
 setControl('eyeY',unit((r.bottom-e.clientY)/r.height))
 gazeMode(val('eyeX')||val('eyeY')?'manual':'front')
}
pad.onpointerdown=e=>{if(e.isPrimary&&e.button===0){pad.setPointerCapture(e.pointerId);aimEyes(e)}}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))aimEyes(e)}
pad.ondblclick=()=>gazeMode('front')
function setRun(yes){
 mode.run=yes
 $('run').innerHTML='<svg width="17" height="17" viewBox="0 0 24 24">'+(yes?'<path stroke-width="3" d="M8 5v14M16 5v14"/>':'<path fill="currentColor" d="M7 4v16l12-8z"/>')+'</svg>'
}
const terrain={
 flat:()=>0,slope:(x,z)=>.14*z+.05*x,step:(x,z)=>Math.floor((z+.1)/.45)*.08
}
const floor=new T.Group();scene.add(floor)
const opaque=new T.MeshStandardMaterial({color:0x353535,roughness:.96})
const groundShadow=new T.ShadowMaterial({opacity:.43,transparent:true,depthWrite:false})
const stamp=new T.Mesh(new T.PlaneGeometry(60,60),groundShadow)
stamp.rotation.x=-PI/2;stamp.receiveShadow=true;floor.add(stamp)
const stair=new T.Group();floor.add(stair)
const box=new T.BoxGeometry(30,.08,.45)
const land=new T.Group();floor.add(land)
for(let i=-22;i<=42;i++){
 const b=new T.Mesh(box,opaque)
 b.position.set(0,.08*i-.04,.45*i+.125);b.receiveShadow=true;stair.add(b)
}
const tile=new T.Mesh(new T.PlaneGeometry(40,60),opaque);tile.receiveShadow=true;land.add(tile);tile.rotation.x=-PI/2
const grid=new T.GridHelper(40,80,0x868076,0x777267);grid.position.y=.0008;land.add(grid)
grid.material.transparent=true;grid.material.opacity=.14;grid.material.depthWrite=false
land.rotation.set(Math.atan(.14),0,-Math.atan(.05))
function groundChanged(){
 const v=$('terrain').value
 stamp.visible=v==='flat';land.visible=v==='slope';stair.visible=v==='step'
 scene.fog=v==='flat'?null:new T.FogExp2(0x393a37,.082)
 mode.dirty=true;mode.replay=true
}
groundChanged()
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
key.castShadow=true;key.shadow.mapSize.set(1024,1024)
Object.assign(key.shadow.camera,{left:-1.9,right:1.9,top:1.9,bottom:-1.9,near:.2,far:18})
key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00024;key.shadow.normalBias=.004
scene.add(key.target,edge.target,bounce.target)
const halo=new Uint8Array(128*128*4)
for(let i=0;i<128*128;i++){let r=((i%128-64)**2+(Math.floor(i/128)-64)**2)/4096;halo[4*i+3]=Math.floor(255*Math.pow(max(0,1-r),3))}
const tex=new T.DataTexture(halo,128,128);tex.magFilter=T.LinearFilter;tex.needsUpdate=true
const ao=[0,1,2].map((n)=>{
 const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
 o.rotation.x=-PI*.5;o.renderOrder=1;scene.add(o);return o
})
const phase01=t=>min(1,max(0,t))
const shift=(x,y,z)=>V(x,y,z)
function rotate(yaw,pitch=0){return new T.Quaternion().setFromEuler(new T.Euler(-pitch*rad,yaw*rad,0,'YXZ'))}
function fitCamera(actor,frame){
 const {root,b}=actor,center=root.position.clone(),kind=mode.view
 const heading=root.getWorldQuaternion(new T.Quaternion())
 const eyes=b.Head.getWorldPosition(V()).add(V(0,.054,.052).applyQuaternion(b.Head.getWorldQuaternion(new T.Quaternion())))
 const shotAxis=heading.clone().multiply(rotate(0,frame.aim?val('el')*frame.lift:0))
 const d=V(0,0,1).applyQuaternion(shotAxis)
 const bound=k=>b[k].getWorldPosition(V())
 const pelvis=bound('Hips')
 const collapsing=mode.action==='death'
 let focus=center.clone(),ref=0
 const lowered=phase01((.82-(pelvis.y-center.y))/.56)
 let span=frame.aim?2.42:2.13
 if(mode.action==='jump')span=2.74
 if(mode.action==='float'||mode.action==='fall')span=2.63
 if(mode.action==='stretch')span=2.38
 if(frame.aim)span+=max(0,sin(rad*val('el')))*.23
 focus.y+=span*.455-.31*lowered
 if(frame.aim)focus.add(V(0,0,.108).applyQuaternion(heading))
 if(collapsing)focus.z+=max(0,pelvis.z-center.z)*1.22
 else if(groups['휴식'].includes(mode.action)||mode.action.startsWith('sit'))focus.add(V(0,0,-.22*lowered).applyQuaternion(heading))
 let aimCam=kind==='first'||kind==='over'
 let az=mode.yaw
 if(kind==='face'){
  focus=eyes.clone().add(V(0,-.036,0))
  span=.49;az+=frame.aim?val('az'):0
 }
 if(!aimCam){
  cam.fov=kind==='face'?23:27
  const q=rotate(az,mode.pitch)
  const l=span/(2*Math.tan(cam.fov*rad/2))*mode.zoom*max(1,.84/cam.aspect)*(kind==='full'?1.102:1)
  const framed=mode.match&&kind==='face'&&!document.body.classList.contains('clean')
  if(framed){
   // Offset the film gate, preserving the perspective and the actual
   // pose. No lens shift is applied to the bow or its arrow.
   cam.setViewOffset(W(),H(),-W()*.233,0,W(),H())
  }else if(cam.view?.enabled)cam.clearViewOffset()
  focus.add(V(mode.dx,mode.dy,0).applyQuaternion(q).multiplyScalar(span*mode.zoom))
  cam.position.copy(focus).add(V(0,0,l).applyQuaternion(q));cam.lookAt(focus)
 }else{
  const anchor=eyes.clone(),right=V(-1,0,0).applyQuaternion(shotAxis),up=V(0,1,0).applyQuaternion(shotAxis)
  const first=kind==='first'
  cam.fov=first?69:48
  if(first&&frame.aim){
   // A small offset to the inside of the arrow line keeps the entire
   // grip to screen right. The camera never owns or moves a weapon.
   const center=b.Bow.getWorldPosition(V()).addScaledVector(d,-.609).addScaledVector(right,-.162).addScaledVector(up,.126)
   const weight=frame.lift*frame.lift*(3-2*frame.lift)
   anchor.lerp(center,weight)
   anchor.addScaledVector(d,max(0,eyes.clone().sub(anchor).dot(d)+.018))
  }
  if(first)cam.position.copy(anchor).addScaledVector(d,.083)
  else cam.position.copy(anchor).addScaledVector(right,.322).addScaledVector(d,-.86*mode.zoom).addScaledVector(up,.148)
  const target=anchor.clone().addScaledVector(d,first?25:2.36).addScaledVector(up,first?0:-.255)
  cam.up.copy(up);cam.lookAt(target);cam.up.set(0,1,0)
 }
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 $('reticle').hidden=kind!=='first'
 const lightAngle=kind==='face'?az+27:kind==='full'?az+48:(frame.aim?val('az'):0)
 const light=(a,x,y,z)=>{a.target.position.copy(center).y+=.86;a.position.copy(V(x,y,z).applyAxisAngle(V(0,1,0),rad*lightAngle)).add(a.target.position)}
 light(key,-4,5.8,5.8);light(edge,3,3,-4);light(bounce,4,-1,2)
 const ground=terrain[$('terrain').value]
 for(let i=0;i<3;i++){
  const obj=ao[i],p=i===2?pelvis:bound(i?'AnkleL':'AnkleR')
  const level=ground(p.x,p.z)
  obj.position.set(p.x,level+.002,p.z);obj.scale.set(i===2?1.6:.32,i===2?1.09:.47,1)
  obj.material.opacity=i===2?.32:.76*phase01(1.65-(p.y-level)*8)
  obj.visible=stamp.visible
 }
}
function timer(s){return min(s,999).toFixed(2)}
function present(f){
 const [title,duration]=ACTIONS[mode.action]
 $('current').textContent=title;$('timer').textContent=timer(f.phase*duration)+' / '+timer(duration)
 $('seek').value=10000*f.phase;track('seek')
 const fmt=v=>v.toArray().map(n=>n.toFixed(3)).join('  ')
 if($('meter').parentElement.open)$('meter').innerHTML=[['화살촉',fmt(f.tip)],['오늬',fmt(f.nock)],['방향',fmt(f.direction)],['이탈',mode.count+' 회']].map(([l,v])=>'<span>'+l+'</span><code>'+v+'</code>').join('')
}
let actor,frame,last=0,weights={calm:1},fade=false
function move(dt,overrides={}){
 let [,duration,loop]=ACTIONS[mode.action]
 if(mode.run){mode.time+=dt*val('speed');mode.clock+=dt*val('speed')}
 if(!loop&&mode.time>=duration){mode.time=duration;setRun(false)}
 if(mode.spin)mode.yaw+=dt*16
 const x=val('eyeX'),y=val('eyeY')
 const a=mode.blink>=0?(performance.now()-mode.blink)*.001:10
 const id=$('emotion').value
 const alpha=mode.seek||window.manual?1:1-Math.exp(-12*dt)
 fade=false
 for(const name of Object.keys(EXPRESSIONS)){
   const target=name===id?1:0
   const u=weights[name]||0
   weights[name]=u+(target-u)*alpha
   if(Math.abs(weights[name]-target)>.002)fade=true
   else weights[name]=target
 }
 const props={clock:mode.clock,action:mode.action,progress:mode.time/duration,dt,preview:true,transition:mode.replay?0:.23,
   restart:!!mode.replay,seek:mode.seek,azimuth:val('az'),elevation:val('el'),draw:val('draw')/100,expression:weights,intensity:val('intensity')/100,
   speech:val('speech')?val('speech')/100:undefined,gaze:mode.gazeMode==='auto'?'auto':mode.gazeMode==='front'?[0,0]:[x/100,y/100],blink:a<.38?sin(a/.38*PI)**2:undefined,
   ground:terrain[$('terrain').value],...overrides}
 frame=actor.update(props)
 if(mode.replay)mode.replay=false
 mode.seek=false
 fitCamera(actor,frame)
 if(mode.gazeMode==='camera'&&overrides.gaze===undefined&&overrides.gazeTarget==null)
  frame.gaze=actor.setGaze(actor.gazeForTarget(cam.position))
 showGaze(frame.gaze)
 renderer.render(scene,cam);present(frame);mode.dirty=false
 return frame
}
function tick(time){
 if(!window.manual&&(mode.run||mode.dirty||fade||mode.spin||actor.blend||time-mode.blink<430))move(last?min(.095,(time-last)*.001):0)
 last=time;requestAnimationFrame(tick)
}
function compare(on){
 mode.match=on
 $('match').hidden=$('tag').hidden=!on
 $('compare').classList.toggle('on',on)
 if(on&&!$('compareArt').src)$('compareArt').src=png('sourceA')
 mode.dirty=true
}
function selectCamera(viewId,clear=true){
 if(viewId!=='face'&&mode.match)compare(false)
 if(cam.view?.enabled)cam.clearViewOffset()
 mode.view=viewId
 document.querySelectorAll('[data-c]').forEach(o=>o.classList.toggle('on',o.dataset.c===mode.view))
 if(clear){mode.yaw=viewId==='face'?0:-56;mode.pitch=viewId==='face'?1:4;mode.zoom=viewId==='face'?.84:1;mode.dx=0;mode.dy=viewId==='face'?.081:0}
 mode.dirty=true
}
function change(k,restart=false){
 if(mode.match&&k!=='idle'&&k!=='talk'&&k!=='listen')compare(false)
 mode.time=0;mode.action=k;$('action').value=k
 mode.replay=restart;mode.dirty=true;setRun(true)
}
function home(){
 for(const id of ranges){$(id).value=$(id).defaultValue;track(id)}
 mode.spin=false;$('orbit').classList.remove('on')
 mode.clock=0;mode.count=0
 $('emotion').value='calm';$('terrain').value='flat';$('speed').value=1
 gazeMode('front');compare(false);mode.blink=-1
 $('reference').hidden=true;$('ref').classList.remove('on')
 groundChanged();selectCamera('face');change('idle',true)
}
$('action').onchange=()=>change($('action').value)
$('emotion').onchange=()=>mode.dirty=true
$('terrain').onchange=groundChanged
$('run').onclick=()=>{if(!mode.run&&mode.time>=ACTIONS[mode.action][1]&&!ACTIONS[mode.action][2])change(mode.action,true);else setRun(!mode.run);mode.dirty=true}
$('again').onclick=()=>change(mode.action,true)
$('go').onclick=()=>change('fire',true)
$('relax').onclick=()=>change('cancel',true)
$('blink').onclick=()=>{mode.blink=performance.now();mode.dirty=true}
function setControl(k,v){$(k).value=v;track(k)}
function preset(slow){
 home()
 $('reference').hidden=true;$('ref').classList.remove('on')
 if(!slow){
  change('idle',true);selectCamera('face')
  Object.assign(mode,{yaw:-32,pitch:2,time:.5,clock:.5,zoom:cam.aspect<.84?1.03/modeFit():.867,dy:.104})
  compare(hasArt)
 }else{
  change('rapid',true);selectCamera('full')
  $('speed').value=.5
  setControl('el',40)
  Object.assign(mode,{yaw:-74,pitch:5,zoom:.595,dy:.209,dx:.026})
 }
 mode.seek=true
}
function modeFit(){return Math.max(1,.84/cam.aspect)}
$('compare').onclick=()=>mode.match?compare(false):preset(false)
$('slow').onclick=()=>preset(true)
$('reset').onclick=home
$('orbit').onclick=()=>{$('orbit').classList.toggle('on',mode.spin=!mode.spin)}
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
$('ref').onclick=()=>{if(mode.match)compare(false);$('reference').hidden=!$('reference').hidden;$('ref').classList.toggle('on',!$('reference').hidden);if(!$('drawing').src)$('drawing').src=png('sourceA')}
function source(isA){$('drawing').src=png(isA?'sourceA':'sourceB');$('portrait').classList.toggle('on',isA);$('sheet').classList.toggle('on',!isA)}
$('portrait').onclick=()=>source(true);$('sheet').onclick=()=>source(false);$('drawing').onclick=()=>source(!$('portrait').classList.contains('on'))
$('seek').oninput=()=>{setRun(false);mode.time=val('seek')/10000*ACTIONS[mode.action][1];mode.clock=mode.time;mode.seek=true;mode.dirty=true;actor.blend=null}
for(const id of ranges)$(id).oninput=()=>{
 track(id)
 if(id==='eyeX'||id==='eyeY')gazeMode(val('eyeX')||val('eyeY')?'manual':'front')
 if(['az','el','draw'].includes(id)&&!['aim','aimLeft','aimRight','aimForward','aimBack'].includes(mode.action))change('aim',true)
 mode.dirty=true
}
for(const q of document.querySelectorAll('details'))q.ontoggle=()=>mode.dirty=true
for(const btn of document.querySelectorAll('[data-c]'))btn.onclick=()=>selectCamera(btn.dataset.c)
let drag=null
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,e.button===2||e.shiftKey];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
 if(!drag)return
 const x=e.clientX-drag[0],y=e.clientY-drag[1]
 if(drag[2]){mode.dx-=x/H();mode.dy+=y/H()}
 else{mode.yaw-=x*.37;mode.pitch=max(-84,min(84,mode.pitch+y*.31))}
 drag[0]=e.clientX;drag[1]=e.clientY;mode.dirty=true
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>drag=null
canvas.ondblclick=()=>selectCamera(mode.view)
canvas.onwheel=e=>{e.preventDefault();mode.zoom=max(.12,min(3,mode.zoom*Math.exp(.001*e.deltaY)));mode.dirty=true}
window.onkeydown=e=>{
 if(e.target.matches('select')&&e.code!=='Space'||e.target.matches('input')&&e.code!=='Space'&&e.key!=='g')return
 if(e.code==='Space'){e.preventDefault();$('run').click()}
 if(e.key==='c')$('compare').click()
 if(e.key==='s')$('slow').click()
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();setRun(false)
  const t=mode.time,dt=e.key==='ArrowLeft'?-1/60:1/60
  mode.time=max(0,min(ACTIONS[mode.action][1],t+dt))
  mode.clock+=mode.time-t;mode.seek=true;mode.dirty=true;actor.blend=null
 }
 if(e.key==='r'&&hasArt)$('ref').click()
 if(e.key==='g')gazeMode('front')
 if(e.key==='o')$('orbit').click()
 if('1234'.includes(e.key))selectCamera(['full','face','over','first'][+e.key-1])
 if(e.key==='h')document.body.classList.toggle('clean')
}
function size(){cam.aspect=W()/H();renderer.setSize(W(),H());mode.dirty=true}
new ResizeObserver(()=>{size();if(window.manual&&actor)move(0,{seek:true})}).observe(view)
async function modelUrl(){
 const data=$('binary').textContent.trim()
 if(data){
  const raw=atob(data),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
 }
 // In the repository version the model lives beside the viewer.
 // File URLs cannot fetch a sibling automatically in most browsers.
 if(location.protocol!=='file:'){
  try{
   const r=await fetch('./Archer.glb')
   if(r.ok){
    const file=await r.blob()
    if(await file.slice(0,4).text()==='glTF')return URL.createObjectURL(file)
   }
  }catch{}
 }
 const box=$('wait')
 box.innerHTML='<div>같은 폴더에 있는 모델을 선택하세요.</div><label id="loadLabel" for="openGLB">Archer.glb 열기</label><input id="openGLB" type="file" accept=".glb" hidden>'
 return new Promise(resolve=>{
  $('openGLB').onchange=async e=>{
   const file=e.target.files?.[0]
   if(!file)return
   if(await file.slice(0,4).text()!=='glTF'){box.firstElementChild.textContent='GLB 형식의 Archer.glb를 선택하세요.';return}
   box.textContent='모델을 불러오는 중입니다'
   resolve(URL.createObjectURL(file))
  }
 })
}
async function boot(){
 const url=await modelUrl()
 const {root,b}=await loadModel(scene,url)
 URL.revokeObjectURL(url)
 actor=new Archer(root,event=>{mode.count++;window.dispatchEvent(new CustomEvent('archer-release',{detail:event}))})
 home();move(0);$('wait').remove()
 Object.assign(window,{studio:{actor,mode,cam,renderer,scene,move,change,selectCamera,groundChanged,size,actions:ACTIONS,expressions:EXPRESSIONS}})
 requestAnimationFrame(tick)
}
boot().catch(e=>{$('wait').textContent=e.message;console.error(e)})
