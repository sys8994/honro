import {
  AmbientLight, AnimationMixer, DirectionalLight, LoopOnce, LoopRepeat, MeshLambertMaterial,
  OrthographicCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {cpuSkin} from './skin-cpu.mjs';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const now=()=>performance.now();
const loop=name=>name==='Idle'||name==='Walk';

export const characterCamera={span:128, ppm:40, sine:.5, anchorX:64, anchorY:96};
const fullCell={left:-64,top:-96,width:128,height:128};
const tightCell={left:-60,top:-88,width:120,height:120};

function specializeSkinning(models){
  const materials=new Set();
  for(const model of models.values())model.scene.traverse(part=>{
    if(part.isSkinnedMesh&&part.material.isMeshStandardMaterial)materials.add(part.material);
  });
  for(const material of materials){
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <skinbase_vertex>',`
        #ifdef USE_SKINNING
          mat4 boneMatX = getBoneMatrix( skinIndex.x );
          mat4 boneMatY = mat4( 0.0 );
          mat4 boneMatZ = mat4( 0.0 );
          mat4 boneMatW = mat4( 0.0 );
          if ( skinWeight.y != 0.0 ) boneMatY = getBoneMatrix( skinIndex.y );
          if ( skinWeight.z != 0.0 ) boneMatZ = getBoneMatrix( skinIndex.z );
          if ( skinWeight.w != 0.0 ) boneMatW = getBoneMatrix( skinIndex.w );
        #endif
      `).replace('#include <skinning_vertex>',`
        #ifdef USE_SKINNING
          transformed = ( skinMatrix * vec4( transformed, 1.0 ) ).xyz;
        #endif
      `);
    };
    material.customProgramCacheKey=()=> 'honro-standard-skinned-v1';
  }
}

// All terrain, actor visibility, and gameplay effects remain in their native
// painter order. This atlas publishes one live WebGL render for that painter.
export async function loadAtlas(base,manifest,options) {
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const models=new Map(await Promise.all(Object.entries(manifest).map(async ([kind,card])=>{
    const model=await loader.loadAsync(new URL(kind+'.glb',base).href);
    model.clips=new Map(model.animations.map(action=>[action.name,action]));
    for(const [name,duration] of Object.entries(card.clips)){
      if(Math.abs((model.clips.get(name)?.duration??0)-duration)>1e-4)throw Error(`${kind}/${name} length drifted`);
    }
    return [kind,model];
  })));
  if(options.specialize)specializeSkinning(models);
  const fits=card=>card.bounds&&card.bounds[0]<=58&&card.bounds[1]<=86&&card.bounds[2]<=30;
  return new CharacterAtlas(models,{...options,tight:options.tight&&Object.values(manifest).every(fits)});
}

class CharacterAtlas {
  constructor(models,options) {
    this.models=models;
    this.options=options;
    this.entries=new Map();
    this.slots=[];
    this.scene=new Scene();
    this.retained=options.path==='retained';
    this.cell=options.tight?tightCell:fullCell;
    this.canvas=options.path==='bitmap'||this.retained?new OffscreenCanvas(1,1):document.createElement('canvas');
    this.image=this.canvas;
    this.copy=null;
    if(options.path==='copy'){
      this.image=document.createElement('canvas');
      this.copy=this.image.getContext('2d',{willReadFrequently:true});
    }
    this.facade=new WebGLRenderer({canvas:this.canvas,alpha:true,antialias:false,stencil:false,
      preserveDrawingBuffer:options.path==='direct'||this.retained,powerPreference:'high-performance'});
    this.facade.autoClear=!this.retained;
    this.facade.setPixelRatio(1);
    this.facade.outputColorSpace=SRGBColorSpace;
    this.facade.setClearColor(0,0);
    this.gl=this.facade.getContext();
    const gl=this.gl,debug=gl.getExtension('WEBGL_debug_renderer_info');
    this.device={renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
      vendor:gl.getParameter(debug?debug.UNMASKED_VENDOR_WEBGL:gl.VENDOR),version:gl.getParameter(gl.VERSION),
      maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE)};
    if(this.options.cpu==='auto')this.options.cpu=/SwiftShader/i.test(this.device.renderer);
    this.device.skinning=this.options.cpu?'cpu':'gpu';
    this.timer=options.profile?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null;
    this.queries=[];
    this.gpuSamples=[];
    this.scene.add(new AmbientLight('#9aaeb0',1.15));
    for(const [color,power,position] of [['#ffebc7',2.02,[-9,16,0]],['#ccdbec',.75,[2,6,8]]]){
      const light=new DirectionalLight(color,power);
      light.position.set(...position);this.scene.add(light);
    }
    const {ppm,sine}={...characterCamera,...options.projection},{width,height,top}=this.cell;
    this.spanX=width/ppm;this.spanY=height/ppm;
    const radius=this.spanX/2,flat=Math.sqrt(1-sine**2)/Math.sqrt(2);
    this.camera=new OrthographicCamera(-radius,radius,radius,-radius,.02,50);
    this.camera.position.set(flat*18,sine*18,flat*18);
    this.camera.lookAt(0,0,0);
    this.right=new Vector3(1,0,0).applyQuaternion(this.camera.quaternion);
    this.up=new Vector3(0,1,0).applyQuaternion(this.camera.quaternion);
    this.camera.position.addScaledVector(this.up,-(top+height/2)/ppm);
    this.camera.updateMatrixWorld(true);
    this.serial=0;
    this.profile={};
    this.dirty=[];
    this.canvas.addEventListener('webglcontextrestored',()=>{this.pixelX=null;this.materialChanged=true;});
  }

  beginQuery(){
    const gl=this.gl,timer=this.timer;
    if(!timer)return null;
    while(this.queries.length&&gl.getQueryParameter(this.queries[0],gl.QUERY_RESULT_AVAILABLE)){
      const ready=this.queries.shift();
      if(gl.getParameter(timer.GPU_DISJOINT_EXT))this.gpuSamples.length=0;
      else this.gpuSamples.push(gl.getQueryParameter(ready,gl.QUERY_RESULT)/1e6);
      gl.deleteQuery(ready);
    }
    if(this.queries.length>=6)return null;
    const query=gl.createQuery();
    gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
    return query;
  }

  entry(id,kind) {
    const current=this.entries.get(id);
    if(current?.kind===kind)return current;
    if(current)this.release(id,current);
    const model=this.models.get(kind),root=clone(model.scene);
    const meshes=[];
    let nodes=0,bones=0;
    root.traverse(object=>{
      nodes++;if(object.isBone)bones++;
      if(object.isSkinnedMesh){object.frustumCulled=false;meshes.push(object);}
    });
    if(this.options.shareSkin&&meshes.length>1){
      const first=meshes[0].skeleton;
      for(const mesh of meshes.slice(1)){
        const skin=mesh.skeleton;
        if(skin===first||skin.bones.length!==first.bones.length)continue;
        if(skin.bones.every((bone,i)=>bone===first.bones[i]&&skin.boneInverses[i].equals(first.boneInverses[i]))){
          mesh.skeleton=first;skin.dispose();
        }
      }
    }
    const cpu=this.options.cpu?meshes.map(cpuSkin).filter(Boolean):[];
    this.scene.add(root);
    const skinCount=new Set(meshes.map(mesh=>mesh.skeleton)).size;
    const stagger=[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0)/997;
    const entry={id,kind,root,meshes,cpu,nodes,bones,skinCount,stagger,mixer:new AnimationMixer(root),model,slot:-1,stamp:0};
    this.entries.set(id,entry);
    return entry;
  }

  release(id,entry){
    this.scene.remove(entry.root);
    for(const skin of entry.cpu)skin.dispose();
    entry.mixer.stopAllAction();entry.mixer.uncacheRoot(entry.root);
    for(const skin of new Set(entry.meshes.map(mesh=>mesh.skeleton)))skin.dispose();
    this.entries.delete(id);
  }

  clear(){
    for(const [id,entry] of this.entries)this.release(id,entry);
    this.slots.length=0;
    this.lastCount=0;
  }

  resize(pixelX,pixelY,cols,rows){
    const w=cols*pixelX,h=rows*pixelY;
    this.facade.setSize(w,h,false);
    if(this.copy){
      this.image.width=w;this.image.height=h;
      this.copy.globalCompositeOperation='copy';
    }
    this.camera.left=-cols*this.spanX/2;this.camera.right=cols*this.spanX/2;
    this.camera.top=rows*this.spanY/2;this.camera.bottom=-rows*this.spanY/2;
    this.camera.updateProjectionMatrix();
  }

  pose(entry,subject,seconds,zoom,reentered,deferIdle){
    const clip=entry.model.clips.get(subject.clip)??entry.model.clips.get('Idle');
    const swapped=entry.clip!==clip;
    if(swapped){
      if(entry.action){entry.action.stop();entry.mixer.uncacheAction(entry.clip);}
      entry.action=entry.mixer.clipAction(clip).reset().setLoop(loop(clip.name)?LoopRepeat:LoopOnce,Infinity).play();
      entry.clip=clip;entry.phase=null;
    }
    const relaxed=this.options.pace&&clip.name==='Idle'&&!subject.active;
    const tick=relaxed?Math.floor(seconds*(zoom<1.36?12:18)+entry.stagger):null;
    const waiting=relaxed&&!swapped&&!reentered&&!entry.active&&(entry.tick===tick||deferIdle);
    entry.active=subject.active;
    if(!waiting&&entry.phase!==subject.phase){
      entry.action.time=clip.duration*Math.min(.999999,subject.phase);
      entry.mixer.update(0);
      entry.phase=subject.phase;
      entry.tick=tick;entry.sampledAt=seconds;
      entry.stamp++;
      return true;
    }
    return false;
  }

  setMaterial(mode){
    if(this.materialMode===mode)return;
    this.materialMode=mode;
    this.materialChanged=true;
    if(mode!=='lite'){
      this.scene.overrideMaterial=null;
      return;
    }
    this.flat??=new MeshLambertMaterial({vertexColors:true});
    this.scene.overrideMaterial=this.flat;
  }

  draw(subjects,live,zoom,seconds,budget=Infinity){
    const profile=this.profile={poseMs:0,setupMs:0,submitMs:0,publishMs:0,poses:0,passes:0};
    const start=now();
    for(const [id,entry] of this.entries){
      if(!live.has(id))this.release(id,entry);
      else {entry.wasShown=entry.shown;entry.shown=false;entry.root.visible=false;}
    }
    if(!subjects.length){this.lastCount=0;this.slots.length=0;return;}
    const scale=(this.options.pixel??160)/characterCamera.span;
    const pixelX=Math.round(this.cell.width*scale),pixelY=Math.round(this.cell.height*scale);
    const cols=Math.min(6,subjects.length),rows=Math.ceil(subjects.length/cols);
    const layout=pixelX!==this.pixelX||pixelY!==this.pixelY||cols!==this.cols||rows!==this.rows;
    const redraw=layout||this.lastCount!==subjects.length||this.materialChanged;
    if(layout)this.resize(pixelX,pixelY,cols,rows);
    this.lastCount=subjects.length;this.cols=cols;this.rows=rows;this.pixelX=pixelX;this.pixelY=pixelY;
    this.dirty.length=0;
    const deferred=redraw?null:this.deferIdle(subjects,budget);
    for(let slot=0;slot<subjects.length;slot++){
      const subject=subjects[slot],entry=this.entry(subject.id,subject.kind);
      subject.entry=entry;entry.shown=true;
      let changed=this.slots[slot]!==entry;
      this.slots[slot]=entry;
      const poseTime=now();
      if(this.pose(entry,subject,seconds,zoom,!entry.wasShown,deferred?.has(entry))){profile.poses++;changed=true;}
      profile.poseMs+=now()-poseTime;
      if(entry.yaw!==subject.yaw){
        entry.root.rotation.y=subject.yaw;entry.yaw=subject.yaw;entry.stamp++;changed=true;
      }
      if(layout||entry.slot!==slot){
        const x=(slot%cols+.5-cols/2)*this.spanX;
        const y=(rows/2-Math.floor(slot/cols)-.5)*this.spanY;
        entry.root.position.copy(this.right).multiplyScalar(x).addScaledVector(this.up,y);
        entry.slot=slot;changed=true;
      }
      if(changed||redraw)this.dirty.push(entry);
    }
    profile.setupMs=now()-start-profile.poseMs;
    this.slots.length=subjects.length;
    if(!this.dirty.length)return;
    this.materialChanged=false;
    if(this.options.cpu){
      const skinStart=now();
      for(const entry of this.dirty){
        entry.root.updateMatrixWorld(true);
        for(const skin of entry.cpu)skin.update();
      }
      profile.cpuSkinMs=now()-skinStart;
    }
    const query=this.beginQuery(),submit=now();
    const r=this.facade,partial=this.retained&&!redraw&&this.dirty.length*3<subjects.length*2;
    if(partial){
      r.setScissorTest(true);
      for(const entry of this.dirty){
        const slot=entry.slot;
        r.setScissor(slot%cols*pixelX,(rows-1-Math.floor(slot/cols))*pixelY,pixelX,pixelY);
        r.clear(true,true,false);entry.root.visible=true;
      }
      r.setScissorTest(false);
    }else{
      for(const entry of this.slots)entry.root.visible=true;
      if(this.retained)r.clear(true,true,false);
    }
    this.facade.render(this.scene,this.camera);
    profile.rasterized=partial?this.dirty.length:subjects.length;
    profile.submitMs=now()-submit;
    if(query){this.gl.endQuery(this.timer.TIME_ELAPSED_EXT);this.queries.push(query);}
    const publish=now();
    if(this.copy)this.copy.drawImage(this.canvas,0,0);
    else if(this.options.path==='bitmap'){
      const next=this.canvas.transferToImageBitmap();
      if(this.image!==this.canvas)this.image.close();
      this.image=next;
    }
    profile.publishMs=now()-publish;
    profile.passes=1;
    this.serial++;
  }

  drawWorld(subjects,width,height){
    const start=now();
    const ppm=characterCamera.ppm;
    if(this.canvas.width!==width||this.canvas.height!==height){
      this.facade.setSize(width,height,false);
      this.camera.left=-width/(2*1.25*ppm);this.camera.right=-this.camera.left;
      this.camera.top=height/(2*1.25*ppm);this.camera.bottom=-this.camera.top;
      const flat=Math.sqrt(1-characterCamera.sine**2)/Math.sqrt(2);
      this.camera.position.set(flat*18,characterCamera.sine*18,flat*18);
      this.camera.updateProjectionMatrix();
    }
    this.lastCount=subjects.length;
    for(const subject of subjects){
      const entry=this.entry(subject.id,subject.kind);
      subject.entry=entry;entry.shown=true;
      this.pose(entry,subject,0,1.70,false,false);
      entry.root.rotation.y=subject.yaw;
      entry.root.position.copy(this.right).multiplyScalar(subject.x/ppm).addScaledVector(this.up,-subject.y/ppm);
      if(entry.cpu.length){
        entry.root.updateMatrixWorld(true);
        for(const skin of entry.cpu)skin.update();
      }
    }
    const submit=now(),query=this.beginQuery();
    this.facade.render(this.scene,this.camera);
    if(query){this.gl.endQuery(this.timer.TIME_ELAPSED_EXT);this.queries.push(query);}
    this.profile={setupMs:submit-start,submitMs:now()-submit,passes:1,rasterized:subjects.length};
    this.serial++;
  }

  deferIdle(subjects,budget){
    if(!this.options.budget||subjects.length<=budget)return null;
    const idles=[];
    for(const subject of subjects){
      const entry=this.entries.get(subject.id);
      if(subject.clip==='Idle'&&!subject.active&&entry?.kind===subject.kind&&entry.clip?.name==='Idle'&&
          !entry.active&&entry.wasShown&&entry.yaw===subject.yaw&&entry.phase!==subject.phase)idles.push(entry);
    }
    const updating=Math.max(1,budget-(subjects.length-idles.length),Math.ceil(idles.length/6));
    if(updating>=idles.length)return null;
    idles.sort((a,b)=>b.sampledAt-a.sampledAt);
    return new Set(idles.slice(0,idles.length-updating));
  }

  paint(context,entry,x,y){
    const {left,top,width,height}=this.cell,px=this.pixelX,py=this.pixelY,slot=entry.slot;
    context.drawImage(this.image,slot%this.cols*px,Math.floor(slot/this.cols)*py,px,py,
      x+left,y+top,width,height);
  }

  stats(){
    const {calls,triangles}=this.facade.info.render,memory=this.facade.info.memory;
    let nodes=0,bones=0,skins=0,meshes=0,skinBytes=0;
    const materials=new Set();
    for(const entry of this.entries.values()){
      if(!entry.shown)continue;
      nodes+=entry.nodes;bones+=entry.bones;
      skins+=entry.skinCount;
      meshes+=entry.meshes.length;
      for(const mesh of entry.meshes){
        if(Array.isArray(mesh.material))for(const material of mesh.material)materials.add(material);
        else materials.add(mesh.material);
      }
      for(const skin of entry.cpu)skinBytes+=skin.bytes;
    }
    return {device:this.device,serial:this.serial,nodes,bones,skins,meshes,materials:materials.size,skinBytes,calls:this.lastCount?calls:0,
      triangles:this.lastCount?triangles:0,count:this.lastCount??0,retained:this.entries.size,
      memory:{...memory},surface:[this.canvas.width,this.canvas.height],
      supportsGpuTime:!!this.timer,gpuSamples:this.gpuSamples.splice(0),...this.profile};
  }
}
