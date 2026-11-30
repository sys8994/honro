import {THREE} from '../characters/world-api.mjs';
import {buildWorldTerrain} from './world3d-terrain.mjs';
import {buildWorldProps} from './world3d-props.mjs';
import {loadWorldActors} from './world3d-actors.mjs';
import {fieldZoom} from './perspective.mjs';
import {activeTargets} from './field-signals.mjs';
import {actorBody} from './body.mjs';
import {drawWorldOverlay, WorldMarks, worldAimPreview} from './world3d-overlay.mjs';
import {WorldProjectiles} from './world3d-projectiles.mjs';
import {worldLight} from './world3d-light.mjs';
import {bridgeLantern} from './world3d-artq-light.mjs';
import {dressShrine} from './world3d-artq-shrine.mjs';
import {terrainArt} from './world3d-surface-art.mjs';
import {buildWorldEnvironment} from './world3d-environment.mjs';
import {objectArt} from './world3d-object-art.mjs';

const mapPixelsPerMeter=40;
const fov=38;
const pitch=44*Math.PI/180;

export async function world3dScene(Base,{base,map,field,projection,packet,spatial}) {
  const world=new THREE.Scene();
  const landscape=new THREE.Group(),props=new THREE.Group();
  world.add(landscape,props);
  if(new URLSearchParams(location.search).get('collision')==='1'){
    const {showCollisionShapes}=await import('./world3d-debug.mjs');
    showCollisionShapes(world,packet);
  }
  const art=terrainArt(location.search);
  const finish=objectArt(location.search);
  const terrain=buildWorldTerrain(map,packet,landscape,art);
  const [propsReport,actorLibrary]=await Promise.all([
    buildWorldProps(map,props,terrain,finish),loadWorldActors(base,finish),terrain.ready,
  ]);
  let environment;
  if(art?.scatter){
    const decoration=new THREE.Group();
    decoration.name='Terrain decoration';
    environment=buildWorldEnvironment(map,packet,propsReport,decoration,art.quality);
    world.add(decoration);
  }
  const query=new URLSearchParams(location.search);
  if(query.get('artq')!=='0'&&query.get('artqProps')!=='0'&&query.get('artqShrine')!=='0'){
    dressShrine(world,propsReport.placed);
  }
  const review=location.pathname.endsWith('/world3d.html');
  const showSamples=review&&query.has('art5')&&query.get('art5')!=='0';
  const showLantern=review&&query.get('artq')!=='0'&&query.get('artqLamp')!=='0';
  const previewModule=showSamples||showLantern?await import('./world3d-art5-preview.mjs'):null;
  const art5Preview=showSamples?await previewModule.prepareArt5Preview(query,{map,terrain,packet,propsReport}):null;
  const artLamp=showLantern?bridgeLantern(world,previewModule.artQPreviewLanternSocket(query,{propsReport}),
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
  function setView(cx,cy,zoom,w,h) {
    const focus=projection.inverse(cx,cy);
    aim.copy(terrain.position(focus.x,focus.y));
    const distance=h/(2*Math.tan(fov*Math.PI/360)*zoom*mapPixelsPerMeter);
    camera.aspect=w/h;
    camera.position.set(aim.x,aim.y+Math.sin(pitch)*distance,aim.z+Math.cos(pitch)*distance);
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return distance;
  }
  function screenRay(x,y,w,h) {
    ndc.set(x/w*2-1,1-y/h*2);
    caster.setFromCamera(ndc,camera);
    return caster.ray;
  }
  function worldPoint(x,y,w,h,height=0) {
    const ray=screenRay(x,y,w,h);
    ray.origin.y-=height/mapPixelsPerMeter;
    const hit=caster.intersectObjects(aimSurfaces,false)[0];
    if(hit)return terrain.legacy(hit.point);
    if(ray.intersectPlane(hitPlane,local))return terrain.legacy(local);
    return projection.inverse(camera.position.x*mapPixelsPerMeter,field.height);
  }

  return class World3dReviewScene extends Base {
    constructor(canvas){
      super(canvas);
      mounted?.releaseWorld();
      mounted=this;
      this.world3d=true;
      this.actorGroup=new THREE.Group();
      world.add(this.actorGroup);
      this.actors3d=actorLibrary.create(this.actorGroup,terrain,projection);
      this.marks3d=new WorldMarks(world,terrain,spatial);
      this.projectiles3d=new WorldProjectiles(world,spatial,terrain.scale);
      if(art5Preview)this.art5Preview=art5Preview(world);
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
      this.marks3d?.dispose();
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
        if(this.projectiles3d.record(worldEvent))return;
      }
      super.event(ev);
      if(ev.type==='fx'&&ev.name==='text'&&ev.xyz){
        const fx=this.arcFx?.fxs?.at(-1);
        if(fx?.kind==='text')fx.xyz=ev.xyz;
      }
    }
    get strength(){return 0;}
    cameraLimits(x,y,want=this.zoomLevel){
      const view=this.viewport??this.size();
      const limit=fieldZoom(view.w,view.h);
      const zoom=THREE.MathUtils.clamp(want,limit.min,limit.max);
      return {x:THREE.MathUtils.clamp(x,0,field.width),y:THREE.MathUtils.clamp(y,0,field.height),zoom};
    }
    currentLens(){
      const {w,h}=this.viewport??this.size(),k=this.zoomLevel;
      const cx=this.cx??field.width/2,cy=this.cy??field.height/2;
      const current=this.lens;
      if(current&&current.cx===cx&&current.cy===cy&&current.k===k&&current.w===w&&current.h===h)return current;
      const distance=setView(cx,cy,k,w,h);
      const screen=(x,y)=>{
        const p=projection.inverse(x,y);
        const at=toScreen(terrain.position(p.x,p.y),w,h,k,distance);
        // Behind-camera objectives still indicate their direction at the near edge.
        return at.depth>.08?at:{...at,x:w/2+(x-cx)*k,y:h+32};
      };
      const ground=(x,y)=>{
        const p=worldPoint(x,y,w,h);
        return projection.forward(p.x,p.y);
      };
      const corners=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>ground(x,y));
      return this.lens={cx,cy,k,w,h,screen,ground,corners,distance,opticalX:w/2};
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
      if(at)return this.screenXYZ({...at,z:at.z+(actorBody(u).size+4)/mapPixelsPerMeter});
      return ev.xyz?this.screenXYZ(ev.xyz):super.damageNumberAnchor(u,ev);
    }
    world(x,y,height=0){
      const {w,h}=this.currentLens();
      return worldPoint(x,y,w,h,height);
    }
    directionProjection(u,height=0){
      const x=u.x,y=u.y-u.h*.5,step=8;
      const root=this.lastEngine?.actorWorld?.(u);
      const q=root&&{...root,z:root.z+height/mapPixelsPerMeter};
      const unit=spatial?step/spatial.scale:0;
      const p=q?this.screenXYZ(q):this.screenPoint(x,y,height);
      const a=q?this.screenXYZ({...q,x:q.x+unit}):this.screenPoint(x+step,y,height);
      const b=q?this.screenXYZ({...q,y:q.y+unit}):this.screenPoint(x,y+step,height);
      const xx=(a.x-p.x)/step,xy=(a.y-p.y)/step,yx=(b.x-p.x)/step,yy=(b.y-p.y)/step;
      const det=xx*yy-xy*yx;
      if(Math.abs(det)<1e-5)return projection;
      return {forward:(x,y)=>({x:xx*x+yx*y,y:xy*x+yy*y}),inverse:(x,y)=>({x:(yy*x-yx*y)/det,y:(xx*y-xy*x)/det})};
    }
    frameStorySubjects(box,rect,reinforcement,maxScale){
      const {w,h}=this.viewport??this.size(),axis=projection.forward(1,1);
      const a=projection.forward(box.x,box.y),b=projection.forward(box.right,box.bottom);
      const width=Math.max(b.x-a.x,reinforcement?1200*axis.x:1),height=Math.max(1,b.y-a.y);
      let k=Math.min(maxScale/axis.x,rect.w/width,rect.h/height)*.87;
      const focus={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      let v=this.cameraLimits(focus.x,focus.y,k);
      for(let i=0;i<3;i++){
        const distance=setView(v.x,v.y,v.zoom,w,h);
        const point=(x,y)=>{
          const p=projection.inverse(x,y);
          return toScreen(terrain.position(p.x,p.y),w,h,v.zoom,distance);
        };
        const samples=[point(a.x,a.y),point(b.x,a.y),point(a.x,b.y),point(b.x,b.y)];
        const mid=point(focus.x,focus.y);
        if(i===0){
          const p=worldPoint(w/2+mid.x-(rect.x+rect.w/2),h/2+mid.y-(rect.y+rect.h/2),w,h);
          const at=projection.forward(p.x,p.y);
          v=this.cameraLimits(at.x,at.y,v.zoom);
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
      const ray=screenRay(point.x,point.y,w,h);
      const unit=this.actors3d.pick(ray,Infinity);
      if(!unit)return null;
      const land=caster.intersectObjects(unitOccluders,false)[0]?.distance??Infinity;
      const scenery=caster.intersectObject(props,true)[0]?.distance??Infinity;
      return this.actors3d.pick(ray,Math.min(land,scenery));
    }
    render(e,dt,selected,power,charging,effectDt=dt,paused=false){
      this.prepareFrame(e,dt,paused);
      const lens=this.currentLens(),ui=this.ctx,{d}=this.viewport;
      const {w,h}=lens,pixelRatio=Math.min(1.45,d,Math.max(1,Math.sqrt(1750000/(w*h))));
      if(renderer.domElement.width!==Math.floor(w*pixelRatio)||renderer.domElement.height!==Math.floor(h*pixelRatio)){
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(w,h,false);
      }
      const start=performance.now();
      const time=this.reducedMotion.matches?0:this.time;
      this.activeTargets=activeTargets(this,e);
      const actors=this.actors3d.update(e,paused?0:dt,charging,this.time,this,camera);
      this.visibleActors=[...actors.values()];
      this.hoverUnitId=this.mousePoint&&!this.uiBlocked?.()?this.pickScreenUnit(this.mousePoint)?.id:null;
      const cursor=this.hoverUnitId?'pointer':'';
      if(this.canvas.style.cursor!==cursor)this.canvas.style.cursor=cursor;
      this.marks3d.update(this,e,actors,time);
      const C=globalThis.HONRO_CORE,skill=C.SKILLS[selected];
      const beforeGuide=performance.now();
      const prediction=worldAimPreview(this,e,skill,power,charging);
      const afterGuide=performance.now();
      this.projectiles3d.update(e,prediction,C.CLASSES[e.active?.cls]?.color??'#ddd7bf',effectDt,time,skill);
      const projectileVisualMs=performance.now()-afterGuide;
      terrain.update(time);
      this.art5Preview?.update(camera,paused?0:dt,this.reducedMotion.matches);
      lighting.render(camera,actors,this.marks3d,this,e.b);
      const renderMs=performance.now()-start;
      ui.setTransform(d,0,0,d,0,0);
      ui.clearRect(0,0,w,h);
      drawWorldOverlay(this,e,ui,lens,projection,actors,selected,power,charging,time,effectDt);
      this.worldStats={device,...renderer.info.render,...renderer.info.memory,...lighting.stats(),actors:actors.size,
        props:propsReport.instances,propBatches:propsReport.batches,propTriangles:propsReport.triangles,
        propAlphaTriangles:propsReport.alphaTriangles,
        guideMs:afterGuide-beforeGuide,projectileVisualMs,environment,
        width:screen.width,height:screen.height,submitMs:renderMs,frameWorkMs:performance.now()-start};
      this.time+=dt;
    }
  };
}
