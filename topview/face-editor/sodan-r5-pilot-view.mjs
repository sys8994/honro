import {THREE,GLTFLoader,MeshoptDecoder} from '../characters/world-api.mjs';
import {CONTROLS,ZERO,ASSET_PATH,ASSET_SHA256,parsePilotGlb,pilotEvaluator,profileOf,readProfile,exportPilotGlb} from './sodan-r5-pilot-core.mjs';
const $=id=>document.getElementById(id),status=s=>$('status').textContent=s;
const ui=new Map(),locked=new Set(),history=[];let parsed,evaluator,parameters,defaults,model,renderer,scene,camera,bind,meshes,yaw=45,ab=false,showHair=true,clay=false;
const originalMaterials=new Map(),clayMaterial=new THREE.MeshStandardMaterial({color:0xc2ac98,roughness:.92});
const enabled=()=>document.querySelectorAll('button,input').forEach(e=>e.disabled=false);
const press=(id,value)=>$(id).setAttribute('aria-pressed',String(value));
function updateStatus(result,info=''){
  status((info?info+' · ':'')+'최소 삼각형 면적비 '+result.minAreaRatio.toFixed(3)+' · 기술 실증, 미술 미승인');
}
function setState(next,{record=true,info=''}={}){
  const result=evaluator.check(next);
  if(record&&JSON.stringify(next)!==JSON.stringify(parameters)){history.push({...parameters});if(history.length>100)history.shift();}
  parameters={...next};ab=false;press('ab',false);
  for(const c of CONTROLS){const {slider,value,check}=ui.get(c.id);slider.value=parameters[c.id];slider.disabled=locked.has(c.id);check.checked=locked.has(c.id);value.textContent=parameters[c.id].toFixed(3)+' · '+result.response[c.id].toFixed(2)+' '+c.unit;}
  $('undo').disabled=history.length===0;updateStatus(result,info);draw();
}
function draw(){
  if(!renderer)return;
  const result=evaluator.check(ab?ZERO:parameters);
  for(const [i,m] of meshes){m.morphTargetInfluences.splice(0,result.weights.length,...result.weights);
    m.visible=(showHair||i!==13)&&(!clay||![3,4,5,6,7,13].includes(i));
    m.material=clay&&[1,2,8,9,10,11,12].includes(i)?clayMaterial:originalMaterials.get(i);
  }
  const canvas=$('canvas'),rect=canvas.getBoundingClientRect(),aspect=Math.max(1,rect.width)/Math.max(1,rect.height);
  renderer.setSize(Math.max(1,rect.width),Math.max(1,rect.height),false);
  const target=new THREE.Vector3(0,.90,.045).applyMatrix4(bind),scale=new THREE.Vector3(0,.155,0).applyMatrix4(bind).distanceTo(new THREE.Vector3(0,0,0).applyMatrix4(bind)),theta=yaw*Math.PI/180;
  camera.left=-scale*aspect;camera.right=scale*aspect;camera.top=scale;camera.bottom=-scale;
  const direction=new THREE.Vector3(Math.sin(theta),.025,Math.cos(theta)).transformDirection(bind);camera.up.set(0,1,0).transformDirection(bind);
  camera.position.copy(target).addScaledVector(direction,scale*6);camera.lookAt(target);camera.updateProjectionMatrix();renderer.render(scene,camera);
}
function download(name,bytes,type){
  const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function init(){
  const response=await fetch(new URL(ASSET_PATH,import.meta.url));if(!response.ok)throw Error('후보 GLB를 불러올 수 없습니다. HTTP '+response.status);
  const raw=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
  if(hash!==ASSET_SHA256)throw Error('후보 GLB 해시 불일치');
  parsed=parsePilotGlb(raw);evaluator=pilotEvaluator(parsed);defaults={...parsed.parameters};parameters={...defaults};
  model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(raw,location.href);
  meshes=new Map();for(const [object,a] of model.parser.associations){if(!object.isSkinnedMesh||a.meshes!==0||a.primitives===undefined)continue;
    if(meshes.has(a.primitives)||object.morphTargetInfluences?.length!==12)throw Error('실제 로더의 morph layout 불일치');
    meshes.set(a.primitives,object);originalMaterials.set(a.primitives,object.material);object.frustumCulled=false;
    const p=parsed.primitives[a.primitives],g=object.geometry;
    if(g.attributes.position.count*3!==p.positions.length||g.morphAttributes.position?.length!==12)throw Error('실제 로더의 POSITION layout 불일치');
    for(let k=0;k<12;k++){const a=g.morphAttributes.position[k];for(let j=0;j<a.count;j++)if(Math.abs(a.getX(j)-p.targets[k].p[3*j])>1e-8||Math.abs(a.getY(j)-p.targets[k].p[3*j+1])>1e-8||Math.abs(a.getZ(j)-p.targets[k].p[3*j+2])>1e-8)throw Error('실제 로더의 morph delta 불일치');}
  }
  if(meshes.size!==14||model.animations.length!==52)throw Error('실제 로더의 primitive/clip 불일치');
  scene=new THREE.Scene();scene.background=new THREE.Color(0x22252a);scene.add(model.scene);scene.updateMatrixWorld(true);
  const skin=meshes.get(8).skeleton;bind=skin.bones[0].matrixWorld.clone().multiply(skin.boneInverses[0]);
  scene.add(new THREE.HemisphereLight(0xeae5dc,0x797983,1.72));const key=new THREE.DirectionalLight(0xffebe0,2.05);key.position.set(2,3,4);scene.add(key);
  const fill=new THREE.DirectionalLight(0xd8e5ff,.65);fill.position.set(-3,1,2);scene.add(fill);
  renderer=new THREE.WebGLRenderer({canvas:$('canvas'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.toneMapping=THREE.NeutralToneMapping;camera=new THREE.OrthographicCamera(-1,1,1,-1,.001,100);
  let group;
  for(const c of CONTROLS){
    if(group!==c.group){group=c.group;const h=document.createElement('h2');h.textContent=group;$('controls').append(h);}
    const el=document.createElement('div');el.className='control';const label=document.createElement('div');label.className='label';
    const name=document.createElement('label');name.textContent=c.label;name.htmlFor='r5-'+c.id;
    const value=document.createElement('output');value.className='value';value.htmlFor='r5-'+c.id;
    const lock=document.createElement('label'),check=document.createElement('input');check.type='checkbox';lock.append(check,' 잠금');label.append(name,value,lock);
    const slider=document.createElement('input');slider.type='range';slider.min=-1;slider.max=1;slider.step=.01;slider.id='r5-'+c.id;slider.value=parameters[c.id];
    const hint=document.createElement('span');hint.className='hint';hint.textContent=c.ends;el.append(label,slider,hint);$('controls').append(el);ui.set(c.id,{slider,value,check});
    check.addEventListener('change',()=>{check.checked?locked.add(c.id):locked.delete(c.id);slider.disabled=check.checked;});
    let start;
    slider.addEventListener('pointerdown',()=>{start={...parameters};});slider.addEventListener('keydown',()=>{start??={...parameters};});
    slider.addEventListener('input',()=>{if(locked.has(c.id))return;try{const req=Number(slider.value),r=evaluator.edit(parameters,c.id,req);setState(r.parameters,{record:false,info:r.limited?'요청 '+req.toFixed(3)+' / 적용 '+r.applied.toFixed(3):''});}catch(e){status(e.message);slider.value=parameters[c.id];}});
    slider.addEventListener('change',()=>{if(start&&JSON.stringify(start)!==JSON.stringify(parameters)){history.push(start);$('undo').disabled=false;}start=undefined;});
  }
  for(const b of document.querySelectorAll('[data-angle]'))b.addEventListener('click',()=>{yaw=Number(b.dataset.angle);draw();});
  $('ab').addEventListener('click',()=>{ab=!ab;press('ab',ab);draw();status(ab?'V9 원본 비교 (편집값 보존)':'R5 연구 후보');});
  $('hair').addEventListener('click',()=>{showHair=!showHair;press('hair',showHair);draw();});
  $('clay').addEventListener('click',()=>{clay=!clay;press('clay',clay);draw();});
  $('ref').addEventListener('click',()=>{const on=$('reference').classList.toggle('on');press('ref',on);});
  const reset=next=>{try{const p={...next};for(const id of locked)p[id]=parameters[id];setState(p);}catch(e){status(e.message);}};
  $('reset').addEventListener('click',()=>reset(defaults));$('zero').addEventListener('click',()=>reset(ZERO));
  $('undo').addEventListener('click',()=>{if(!history.length)return;try{const p=history.at(-1);evaluator.check(p);history.pop();setState(p,{record:false});}catch(e){status(e.message);}});
  $('save').addEventListener('click',()=>download('sodan-r5-pilot.json',JSON.stringify(profileOf(parameters),null,2),'application/json'));
  $('glb').addEventListener('click',()=>{try{download('sodan-r5-pilot.glb',exportPilotGlb(parsed,parameters),'model/gltf-binary');}catch(e){status(e.message);}});
  $('load').addEventListener('click',()=>$('file').click());$('file').addEventListener('change',async()=>{try{const f=$('file').files[0];if(!f)return;if(f.size>65536)throw Error('저장 파일이 너무 큽니다.');const p=readProfile(JSON.parse(await f.text()));setState(p);}catch(e){status(e.message);}finally{$('file').value='';}});
  new ResizeObserver(draw).observe($('canvas'));enabled();setState(parameters,{record:false});
}
init().catch(e=>{status('연구 후보 로딩 실패: '+e.message);console.error(e);});
