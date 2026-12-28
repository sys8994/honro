// One GPU slot for the game document, including the title. CPU field builders
// never request it. A detached canvas can still own a live WebGL context.
import {rest} from './steps.mjs';
import {THREE} from '../characters/world-api.mjs';

let current,generation=0,blocked,waitingFrame;
const contexts=new Set();
function liveCount(){
  let live=0;
  for(const gl of contexts)if(!gl.isContextLost())live++;
  counts.peak=Math.max(counts.peak,live);
  return live;
}
const events=[],counts={created:0,retired:0,lost:0,restored:0,recovered:0,failed:0,peak:0};
function record(slot,type){
  counts[type]++;
  events.push({type,owner:slot.name,generation:slot.generation,at:Math.round(performance.now())});
  if(events.length>32)events.shift();
}

export function rendererStats(){
  const slot=current,canvas=slot?.canvas,info=slot?.renderer?.info;
  return {...counts,resources:slot?.owner.resources?.(),events:events.slice(),generation,owner:slot?.name,
    live:liveCount(),state:slot?.state,frames:slot?.frames,
    lastFrame:slot?.at,intervalMs:slot?.interval,firstFrameMs:slot?.first,
    memory:info&&{...info.memory,programs:info.programs.length},draw:info&&{...info.render},
    canvas:canvas&&{connected:canvas.isConnected,width:canvas.width,height:canvas.height,
      css:[canvas.clientWidth,canvas.clientHeight],visible:canvas.checkVisibility?.({visibilityProperty:true,opacityProperty:true})}};
}

// Suspend the existing app RAF. Only the owning view can restart it.
export function suspendFrame(app){
  // isContextLost can become true one frame before the loss event arrives.
  if(!blocked&&!(document.hidden&&app.scene?.world3d)&&
     !(current?.owner.rebind&&current.gl?.isContextLost()))return false;
  waitingFrame=app;
  return true;
}
function resume(slot){
  if(blocked!==slot)return;
  blocked=null;
  slot.notice?.remove();
  for(const [node,inert] of slot.inputs)node.inert=!!globalThis.HonroApp?.sceneEntry||inert;
  wakeApp();
}
function wakeApp(){
  if(blocked||document.hidden)return;
  const app=waitingFrame;
  waitingFrame=null;
  if(app)requestAnimationFrame(now=>{app.prev=now;app.frame(now);});
}

if(typeof window!=='undefined')for(const type of ['keydown','keyup']){
  window.addEventListener(type,event=>{
    if(blocked)event.stopImmediatePropagation(); // Keep native recovery buttons, suppress game shortcuts.
  },true);
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
  const app=globalThis.HonroApp;
  if(app){
    app.prev=performance.now();app.reportClock=null;
    if(app.scene){app.scene.effectFrameAt=undefined;app.scene._pausedBattleFrame=null;}
  }
  wakeApp();
});

export function openRenderer(canvas,name,owner){
  if(current)current.owner.dispose();
  if(current)throw Error('이전 그래픽 연결을 종료하지 못했습니다.');
  const alpha=name!=='title',antialias=owner.antialias??true;
  const slot={name,owner,state:'active'};
  let gl,listeners,timer,recoveryFrame;
  function create(){
    gl=canvas.getContext('webgl2',{antialias,alpha,powerPreference:'high-performance'});
    if(!gl)throw Error('혼로의 3D 지도를 열려면 WebGL 2가 필요합니다.');
    Object.assign(slot,{gl,canvas,generation:++generation,start:performance.now(),at:0,first:null,frames:0});
    contexts.add(gl);liveCount();record(slot,'created');
    listeners=new AbortController();
    slot.renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha,antialias});
    // Three's own restored handler rebuilds its caches before our lighting pass.
    const {signal}=listeners;
    canvas.addEventListener('webglcontextlost',lost,{signal});
    canvas.addEventListener('webglcontextrestored',restored,{signal});
    document.addEventListener('visibilitychange',refresh,{signal});
  }
  function retire(){
    clearTimeout(timer);
    cancelAnimationFrame(recoveryFrame);
    if(!gl)return;
    listeners.abort();
    slot.renderer?.dispose();
    slot.renderer=null;
    if(!gl.isContextLost()){
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      if(!gl.isContextLost())throw Error('그래픽 연결을 해제할 수 없습니다.');
    }else{
      // Capture only this retired context, never the next generation.
      const old=gl;
      canvas.addEventListener('webglcontextrestored',()=>old.getExtension('WEBGL_lose_context')?.loseContext(),{once:true});
    }
    contexts.delete(gl);
    gl=slot.gl=null;
    record(slot,'retired');
  }
  slot.release=()=>{
    if(current!==slot)return;
    retire();current=null;
    if(blocked===slot)resume(slot);else wakeApp();
  };
  function lost(event){
    event.preventDefault();
    if(current!==slot||slot.state==='lost')return;
    record(slot,'lost');slot.state='lost';
    cancelAnimationFrame(recoveryFrame);
    if(!owner.rebind)return; // DSS owns its title status and relaunch.
    if(!blocked){
      blocked=slot;
      const app=globalThis.HonroApp;
      slot.inputs=app?.sceneEntry?.inputs??['app','modal'].map(id=>document.getElementById(id)).filter(Boolean).map(node=>[node,node.inert]);
      for(const [node] of slot.inputs)node.inert=true;
      if(app){app.cancelInput();app.keys.clear();app.reportClock=null;}
      slot.notice=document.createElement('aside');
      slot.notice.className='campaign-loading scene-recovery';slot.notice.setAttribute('role','status');
      document.body.append(slot.notice);
    }
    slot.notice.textContent='여정을 다시 잇고 있습니다.';
    clearTimeout(timer);
    timer=setTimeout(retry,8000);
    owner.pause();
  }
  function retry(){
    if(current!==slot||blocked!==slot||document.hidden)return;
    clearTimeout(timer);
    try{
      if(!slot.retried){
        slot.retried=true;
        slot.notice.textContent='여정을 다시 잇고 있습니다.';
        owner.pause();
        retire();
        const next=canvas.cloneNode(false);
        canvas.replaceWith(next);canvas=next;
        create();
        restored();
        return;
      }
    }catch(error){console.warn('WebGL recovery',error);}
    record(slot,'failed');slot.state='failed';
    slot.notice.textContent='길을 열지 못했습니다. 마지막 저장은 유지됩니다. ';
    const button=document.createElement('button');
    button.textContent='다시 시도';
    button.onclick=()=>{slot.retried=false;retry();};
    slot.notice.append(button);
  }
  function refresh(){
    if(current!==slot||blocked!==slot||slot.state==='failed')return;
    clearTimeout(timer);
    cancelAnimationFrame(recoveryFrame);
    if(document.hidden)return;
    timer=setTimeout(retry,8000);
    // Battle RAF is suspended until present(). Only poll an unfinished
    // restore, without extending the recovery deadline on each poll.
    const expected=slot.generation;
    function paint(){
      if(current!==slot||slot.generation!==expected||slot.state!=='restoring'||document.hidden)return;
      if(owner.refresh()===false)recoveryFrame=requestAnimationFrame(paint);
    }
    paint();
  }
  function restored(event){
    if(current!==slot||!gl||gl.isContextLost())return;
    if(event){
      Object.assign(slot,{generation:++generation,start:performance.now(),at:0,first:null,frames:0});
      record(slot,'restored');
    }
    if(!owner.rebind)return;
    slot.state='restoring';
    try{
      owner.rebind(slot.renderer);
      refresh();
    }catch(error){console.warn('WebGL restore',error);retry();}
  }
  slot.ready=()=>current===slot&&slot.state==='active'&&slot.frames>0&&gl&&!gl.isContextLost()&&
    canvas.isConnected&&canvas.clientWidth>0&&canvas.clientHeight>0&&gl.drawingBufferWidth>0&&gl.drawingBufferHeight>0;
  slot.present=()=>{
    if(current!==slot||!gl||gl.isContextLost()||!gl.drawingBufferWidth||!gl.drawingBufferHeight||
       !slot.renderer.info.render.calls)return false;
    const now=performance.now();
    slot.interval=slot.at?now-slot.at:0;slot.at=now;slot.frames++;
    slot.first??=now-slot.start;
    if(slot.state==='restoring'&&canvas.isConnected&&canvas.clientWidth&&canvas.clientHeight&&!document.hidden){
      clearTimeout(timer);slot.state='active';slot.retried=false;
      record(slot,'recovered');resume(slot);
    }
    return slot.state==='active';
  };
  current=slot;
  try{create();}catch(error){slot.release();throw error;}
  return slot;
}

// Dispose uploads only after the last view lets go. Three's dispose events
// free GL handles; shared image and typed-array sources stay reusable.
export function worldResources(world,release=false,terrain,models){
  const geometries=new Set(),materials=new Set(),textures=new Set(terrain?.uploadTextures()),arrays=new Set();
  function collect(node){
    if(release)node.shadow?.restCache?.dispose();
    if(release&&node.isInstancedMesh)node.dispose();
    if(node.geometry)geometries.add(node.geometry);
    if(node.customDepthMaterial)materials.add(node.customDepthMaterial);
    if(node.customDistanceMaterial)materials.add(node.customDistanceMaterial);
    if(node.material)for(const m of [].concat(node.material))materials.add(m);
    if(node.skeleton?.boneTexture)textures.add(node.skeleton.boneTexture);
    if(node.shadow?.map)textures.add(node.shadow.map.texture);
  }
  world.traverse(collect);
  // Removed actors (a fallen enemy, changed party or practice selection)
  // may no longer be reachable through the scene when its GL slot retires.
  if(release&&models)for(const model of models.values())model.scene.traverse(collect);
  for(const material of materials){
    for(const v of Object.values(material))if(v?.isTexture)textures.add(v);
    for(const u of Object.values(material.uniforms??{}))if(u?.value?.isTexture)textures.add(u.value);
  }
  if(release){
    for(const resource of [...geometries,...materials,...textures])resource.dispose();
    return;
  }
  for(const g of geometries){
    for(const a of [...Object.values(g.attributes),g.index])if(a)arrays.add(a.array);
  }
  const sizes={};
  let rgbaBytes=0,textureBytes=0;
  for(const t of textures){
    const {width:w,height:h}=t.image??{};
    if(!w||!h)continue;
    const bytes=t.type===THREE.FloatType?4:t.type===THREE.HalfFloatType?2:1;
    const channels=t.format===THREE.RedFormat?1:t.format===THREE.RGFormat?2:t.format===THREE.RGBFormat?3:4;
    for(let x=w,y=h;;x=Math.max(1,x>>1),y=Math.max(1,y>>1)){
      textureBytes+=x*y*bytes*channels;
      if(!t.generateMipmaps||x===1&&y===1)break;
    }
    const key=w+'x'+h+'/'+t.format+'/'+t.type+(t.generateMipmaps?'/mip':'');
    sizes[key]=(sizes[key]??0)+1;
    rgbaBytes+=w*h*4*(t.generateMipmaps?4/3:1);
  }
  return {sizes,textureBytes,rgbaBytes:Math.round(rgbaBytes),attributeBytes:[...arrays].reduce((n,a)=>n+(a?.byteLength??0),0)};
}

// Three r179 reflects programs on first use. Let the driver finish the batch
// before asking for uniforms, including both sides of transparent materials.
// Resolves once the driver has done what was sent to it. Asking it anything
// sooner (a program's log, a limit) holds the page until it has caught up.
export async function drained(renderer){
  const gl=renderer?.getContext?.();
  if(!gl?.fenceSync||document.hidden)return rest();
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),until=performance.now()+4000;
  if(!fence)return rest();
  gl.flush();
  do await new Promise(resolve=>setTimeout(resolve,4));
  while(!document.hidden&&!gl.isContextLost()&&gl.getSyncParameter(fence,gl.SYNC_STATUS)!==gl.SIGNALED&&performance.now()<until);
  gl.deleteSync(fence);
}

// The first draw of a world sends every buffer and map in it. Here a few
// surfaces join at a time, and the last of these pictures is the whole one.
export async function drawInParts(renderer,world,draw,live){
  const kinds=new Map(),masks=new Map();
  world.traverseVisible(o=>{
    if(!o.isMesh||!o.layers.mask||!o.material.isMeshStandardMaterial)return;
    const rows=kinds.get(o.material)??kinds.set(o.material,[]).get(o.material);
    rows.push(o);masks.set(o,o.layers.mask);
  });
  const show=o=>{if(masks.has(o)){o.layers.mask=masks.get(o);masks.delete(o);}};
  try{
    for(const o of masks.keys())o.layers.mask=0;
    let many=2;
    for(const waiting=[...kinds.values()];waiting.length;){
      waiting.splice(0,many).flat().forEach(show);
      const began=performance.now();
      draw();
      many=performance.now()-began>24?Math.max(1,many>>1):many*2;
      await drained(renderer);
      if(!live())return;
    }
  }finally{[...masks.keys()].forEach(show);}
  draw();
}

// The owner polls during entry only. A missing/broken completion signal
// falls back to normal first use, never to a false "presented" frame.
export function pendingLinks(renderer,first=0,textures){
  if(!renderer.info?.programs)return;
  // r179 replaces info (and its program cache) on context restoration
  // even though the WebGLRenderer object itself survives.
  const info=renderer.info,programs=info.programs.slice(first);
  const until=performance.now()+10000;
  return ()=>{
    if(renderer.info!==info||performance.now()>=until)return false;
    const start=performance.now();
    if(textures)for(const map of textures){
      renderer.initTexture(map);
      textures.delete(map);
      if(performance.now()-start>16)return true;
    }
    while(programs.length){
      const program=programs.at(-1);
      // A material can retire between compile and the next frame (e.g.
      // the PMREM generator). Its GL program is no longer queryable.
      if(program.program&&program.isReady&&program.usedTimes!==0&&info.programs.includes(program)){
        if(!program.isReady())return true;
        program.getUniforms();
      }
      programs.pop();
      if(programs.length&&performance.now()-start>8)return true;
    }
    return false;
  };
}

export function compileView(renderer,world,camera,props,maps=[]){
  world.updateMatrixWorld();
  camera.updateMatrixWorld();
  const frustum=new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  // compile() walks hidden descendants too. Select visible leaves and
  // neighbouring LOD programs explicitly, retaining the original lights.
  const visible=new THREE.Group(),textures=new Set(maps);
  props?.prepareLods?.(visible,true);
  visible.traverse=visit=>{
    for(const mesh of visible.children)visit(mesh);
    world.traverseVisible(mesh=>{
      if(!(mesh.isMesh||mesh.isLine||mesh.isPoints)||!mesh.layers.test(camera.layers)||
        mesh.material.visible===false||mesh.frustumCulled&&!frustum.intersectsObject(mesh))return;
      visit(mesh);
      // Queue only the maps used by actual visible surfaces. Compiling an
      // adjacent LOD must not upload that LOD's images or instance buffers.
      if(props&&mesh.count!==0){
        const m=mesh.material;
        for(const map of [m.map,m.normalMap,m.roughnessMap]){
          if(map?.image?.width>=1024&&map.image.height>=1024)textures.add(map);
        }
      }
    });
  };
  const first=renderer.info.programs.length;
  renderer.compile(visible,camera,world);
  return pendingLinks(renderer,first,textures);
}

// Only the bundled r179 exposes these program maps. Reflection is a warm-up
// hint: if unavailable, keep compile() and Three's normal first draw intact.
export function reflectMaterial(renderer,material){
  if(THREE.REVISION!=='179')return;
  const state=renderer.properties?.get?.(material);
  if(state?.programs instanceof Map){
    for(const program of state.programs.values())program?.getUniforms?.();
  }else state?.currentProgram?.getUniforms?.();
  return state?.currentProgram;
}

// Submit the actual buffers and shader variants before the first world draw.
// A tiny viewport on the active canvas keeps the normal output colour space.
// Borrow leaf references without reparenting any lights, bones or VFX.
export function prepareDraws(renderer,world,camera,draws){
  const pass=new THREE.Scene(),viewport=renderer.getViewport(new THREE.Vector4());
  pass.fog=world.fog;pass.environment=world.environment;pass.environmentIntensity=world.environmentIntensity;
  world.traverseVisible(o=>{if(o.isLight)pass.children.push(o);});
  const restore=[],warm=renderer.honroWarmTarget;
  try{
    for(const mesh of new Set(draws)){
      const {visible,frustumCulled,count,geometry}=mesh;
      const {start,count:size}=geometry.drawRange;
      restore.push(()=>{
        mesh.visible=visible;mesh.frustumCulled=frustumCulled;
        if(mesh.isInstancedMesh)mesh.count=count;
        geometry.setDrawRange(start,size);
      });
      mesh.visible=true;mesh.frustumCulled=false;
      if(mesh.isInstancedMesh)mesh.count=1;
      // Dynamic ribbons and lines have no live vertices at entry.
      if(!size||geometry.attributes.position.usage===THREE.DynamicDrawUsage)geometry.setDrawRange(0,3);
      pass.children.push(mesh);
    }
    // r179's depth pass runs before setupLights. Compile on this same
    // scene first so its initial shadow program keys contain the live lights.
    renderer.compile(pass,camera);
    if(warm)renderer.setRenderTarget(warm);
    else renderer.setViewport(0,0,1,1);
    renderer.render(pass,camera);
  }finally{
    if(warm)renderer.setRenderTarget(null);
    renderer.setViewport(viewport);
    for(const reset of restore.reverse())reset();
    pass.children.length=0;
  }
}
