import {coveredGround} from './terrain-coverage.mjs';
import {localEnvironmentLighting} from '../src/world3d-environment-zones.mjs';
import {cavePracticalLights} from '../src/world3d-cave-lights.mjs';
import {THREE} from '../characters/world-api.mjs';
import {buildWorldTerrain,createTerrainMaterialPool} from '../src/world3d-terrain.mjs';
import {terrainArt} from '../src/world3d-surface-art.mjs';
import {worldCoordinates} from '../src/world3d-coordinates.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement,createCtePlacementIndex} from '../src/cte/movement.mjs';
import {cteRuntimeMap} from '../src/cte/map.mjs';
import {cliffEdgeId} from '../src/cte/vegetation.mjs';
import {createWorldPropBatches} from '../src/world3d-props.mjs';
import {objectArt} from '../src/world3d-object-art.mjs';
import {loadWorldActors} from '../src/world3d-actors.mjs';
import {cteActor} from '../src/cte/editor-actors.mjs';
import {readWorldLook} from '../src/world3d-look.mjs';

const RAD=Math.PI/180, clamp=THREE.MathUtils.clamp;
const topview=new URL('../',import.meta.url);
const asWorld=p=>({x:p.x,y:p.z,z:p.y});
const toThree=({x,y,z})=>new THREE.Vector3(x,z,y);
const position=p=>Array.isArray(p)?{x:p[0],y:p[1],z:p[2]}:p;
const cellKey=(x,y)=>x+','+y;
const color={grid:0xeee1ad,brush:0x87e5d3,invalid:0xf4685d,selection:0xffdd79,
  location:0xb8dc89,player:0x9ccdec,enemy:0xeb9378,neutral:0xcad8a4,connector:0x89c0dc,
  flood:0x63c5f4,flow:0x9ff6ed};

function cellGeometry(packet) {
  const cells=new Map(),{width,cellMeters,origin}=packet.cte.grid;
  for(const group of packet.collision.surfaces){
    if(group.kind!=='ground')continue;
    for(let i=0;i<group.points.length;i+=9){
      const vertices=[0,3,6].map(n=>({x:group.points[i+n],y:group.points[i+n+1],z:group.points[i+n+2]}));
      for(const [index,face] of coveredGround(vertices,group.triangleIds[i/9],packet.cte.grid)){
        if(!cells.has(index))cells.set(index,{x:index%width,y:Math.floor(index/width),triangles:[],sides:[[],[],[],[]]});
        const cell=cells.get(index);
        cell.triangles.push(face);
        const left=origin[0]+cell.x*cellMeters,top=origin[1]+cell.y*cellMeters;
        const boundaries=[['y',top],['x',left+cellMeters],['y',top+cellMeters],['x',left]];
        for(let j=0;j<3;j++){
          const a=face[j],b=face[(j+1)%3];
          for(const [side,[axis,value]] of boundaries.entries())if(Math.abs(a[axis]-value)<1e-7&&Math.abs(b[axis]-value)<1e-7)
            cell.sides[side].push([a,b]);
        }
      }
    }
  }
  return cells;
}

function clear(group) {
  for(const item of [...group.children]){
    item.geometry?.dispose();
    item.material?.map?.dispose();
    item.material?.dispose();
    item.removeFromParent();
  }
}

function lines(group,positions,tint,opacity=1) {
  if(!positions.length)return;
  const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const material=new THREE.LineBasicMaterial({color:tint,transparent:opacity<1,opacity,depthWrite:false,toneMapped:false});
  group.add(new THREE.LineSegments(geometry,material));
}

function tintFaces(group,positions,tint,opacity) {
  if(!positions.length)return;
  const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const material=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity,side:THREE.DoubleSide,
    depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1});
  group.add(new THREE.Mesh(geometry,material));
}

function label(group,text,at,tint,scale) {
  const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
  const font='600 24px system-ui,sans-serif';
  ctx.font=font;cv.width=Math.ceil(ctx.measureText(text).width)+18;cv.height=36;
  ctx.fillStyle='#142425e9';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.font=font;ctx.fillStyle='#'+tint.toString(16).padStart(6,'0');ctx.textBaseline='middle';
  ctx.fillText(text,9,18);
  const texture=new THREE.CanvasTexture(cv);
  texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.SpriteMaterial({map:texture,depthWrite:false,toneMapped:false});
  const sprite=new THREE.Sprite(material);
  sprite.position.copy(toThree(at));
  sprite.scale.set(cv.width/cv.height*scale,scale,1);
  group.add(sprite);
}

function sameSurfaces(a,b) {
  if(JSON.stringify(a?.cte?.fences)!==JSON.stringify(b?.cte?.fences)||JSON.stringify(a?.cte?.links)!==JSON.stringify(b?.cte?.links))return false;
  if(JSON.stringify(a?.environmentZones)!==JSON.stringify(b?.environmentZones))return false;
  if((a?.environment?.look==='cave')!==(b?.environment?.look==='cave'))return false;
  if(JSON.stringify(a?.visualMaterials)!==JSON.stringify(b?.visualMaterials))return false;
  if(a?.editorCollision&&a.editorCollision===b.editorCollision)return true;
  if(!a||JSON.stringify(a.falls)!==JSON.stringify(b.falls))return false;
  for(const field of ['surfaces','surfaceFields','surfaceEffects']){
    const before=a[field]??{},after=b[field]??{};
    if(Object.keys(before).length!==Object.keys(after).length)return false;
    for(const [key,points] of Object.entries(after)){
      const other=before[key];
      if(!other||points.length!==other.length||points.some((v,i)=>v!==other[i]))return false;
    }
  }
  return true;
}

export function createEditorViewport(canvas,{onChange=()=>{},onError=console.warn,catalog={}}={}) {
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
  if(!gl)throw new Error('3D 맵 편집에는 WebGL 2가 필요합니다.');
  const renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true});
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));
  renderer.toneMapping=THREE.NeutralToneMapping;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#172423');
  const landscape=new THREE.Group(),props=new THREE.Group(),buildings=new THREE.Group(),actorsGroup=new THREE.Group();
  const guides=new THREE.Group(),marks=new THREE.Group(),brushLayer=new THREE.Group();
  const waterMarks=new THREE.Group(),waterGesture=new THREE.Group();
  const domainMarks=new THREE.Group(),authorMarks=new THREE.Group();
  const placedPreview=new THREE.Group(),sculptLayer=new THREE.Group(),sculptCursor=new THREE.Group();
  let sculptCursorState=null;
  const propPreview=new THREE.Group();
  scene.add(landscape,props,buildings,actorsGroup,guides,marks,brushLayer,waterMarks,waterGesture,domainMarks,authorMarks,placedPreview,propPreview,sculptLayer,sculptCursor);
  const hemi=new THREE.HemisphereLight(),sun=new THREE.DirectionalLight();
  scene.add(hemi,sun);
  const caveLamps=cavePracticalLights(scene);

  const settings={view:'game',grid:true,heights:false,walk:false,visible:{terrain:true,doodads:true,units:true,locations:true,structures:true}};
  const params=new URLSearchParams(location.search),art=terrainArt(params),finish=objectArt(params);
  const materials=createTerrainMaterialPool(art);
  const ortho=new THREE.OrthographicCamera(-1,1,1,-1,.05,400);
  const game=new THREE.PerspectiveCamera(38,1,.08,400);
  const target=new THREE.Vector3(),raycaster=new THREE.Raycaster();
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  let camera=game,span=20,yaw=0,pitch=44*RAD,free=null,sectionZ=null;
  const freeDirection=()=>new THREE.Vector3(Math.sin(free.yaw)*Math.cos(free.pitch),Math.sin(free.pitch),Math.cos(free.yaw)*Math.cos(free.pitch));
  let packet,source,collision,movement,cells,map,terrain,wh=1,ww=1,scope=80,bodyHeightRange=null;
  let frame=0,waterTimer=0,waterInterval=0,disposed=false,redrawGuides=true,redrawMarks=true,redrawBrush=true;
  let redrawWaterMarks=true,redrawWaterGesture=true,redrawDomain=true,redrawAuthor=true;
  const propControllers=[props,buildings].map(group=>createWorldPropBatches(group,finish));
  const ghostProps=createWorldPropBatches(propPreview,finish,{ghost:true});
  const frameCpuMs=[],pickMs=[];
  let overlay={},invalid=new Set(),assetLibrary,actorRenderer,actorsTask=0;
  let objectPoints=new Map(),actorRows=new Map(),structureRows=new Map(),fallbackPoints=createCtePlacementIndex();
  let ghostKey,ghostTask=0,ghostActors,ghostMaterials=[],ghostPending=false,ghostRequest;
  let lookPreset=null,selectionKey,brushKey;

  function schedule() {
    if(disposed||frame)return;
    frame=requestAnimationFrame(draw);
  }

  function useLook() {
    const preset=source.environment?.look??source.environment?.lighting;
    if(lookPreset===preset)return;
    lookPreset=preset;
    const {left:look}=readWorldLook(null,null,null,preset,true);
    hemi.color.setHex(look.sky);hemi.groundColor.setHex(look.ground);hemi.intensity=look.fill;
    sun.color.setHex(look.sun);sun.intensity=look.strength;sun.position.fromArray(look.direction);
    renderer.toneMappingExposure=look.exposure;
  }

  function upFace(x,y,id) {
    return collision?.support(x,y,Infinity,face=>face.landable&&(!id||face.surfaceId===id));
  }
  function zAt(x,y) { return upFace(x,y)?.z??target.y; }

  function updateCamera() {
    if(free){
      camera=game;game.fov=60;game.aspect=ww/wh;game.far=Math.max(400,scope*4);
      game.position.copy(free.position);game.up.set(0,1,0);
      game.lookAt(game.position.clone().add(freeDirection()));
      game.updateProjectionMatrix();game.updateMatrixWorld();return;
    }
    game.fov=38;
    const viewRange=Math.max(scope,span*3),distance=viewRange*2;
    if(settings.view==='game'){
      camera=game;
      game.aspect=ww/wh;
      const distance=span/(2*Math.tan(38*RAD/2));
      let angle=pitch,arm=distance;
      game.far=Math.max(200,arm+viewRange*2);
      for(let i=0;i<12;i++){
        const reach=Math.cos(angle)*arm;
        game.position.set(target.x+Math.sin(yaw)*reach,target.y+Math.sin(angle)*arm,target.z+Math.cos(yaw)*reach);
        const floor=upFace(game.position.x,game.position.z);
        if(!floor||game.position.y>=floor.z+.35)break;
        if(angle<80*RAD)angle=Math.min(80*RAD,angle+5*RAD);
        else arm+=(floor.z+.35-game.position.y)/Math.sin(angle)+.05;
      }
      game.lookAt(target);
    }else{
      camera=ortho;
      const aspect=ww/wh;
      Object.assign(ortho,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2,far:distance+viewRange*2});
      if(settings.view==='top'){
        ortho.up.set(0,0,-1);
        ortho.position.set(target.x,target.y+distance,target.z);
      }else{
        ortho.up.set(0,1,0);
        const a=settings.view==='isometric'?Math.PI/4:yaw,b=settings.view==='isometric'?Math.PI/6:pitch;
        ortho.position.set(target.x+Math.sin(a)*Math.cos(b)*distance,
          target.y+Math.sin(b)*distance,target.z+Math.cos(a)*Math.cos(b)*distance);
      }
      ortho.lookAt(target);
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }

  function canvasRay(clientX,clientY) {
    const rect=canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(2*(clientX-rect.left)/rect.width-1,
      1-2*(clientY-rect.top)/rect.height),camera);
    return raycaster.ray;
  }

  // Visual editor section only. The same ray intersection predicate is
  // used for picking and sculpting. Never mutate the physical packet.
  function section(z){
    sectionZ=Number.isFinite(z)?z:null;
    renderer.clippingPlanes=sectionZ===null?[]:[new THREE.Plane(new THREE.Vector3(0,-1,0),sectionZ)];
    schedule();
  }
  function sectionAccept(face,a,b){
    if(sectionZ===null)return true;
    const n=face.n,d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z};
    const speed=n.x*d.x+n.y*d.y+n.z*d.z;
    if(Math.abs(speed)<1e-10)return true;
    const t=(n.x*(face.a.x-a.x)+n.y*(face.a.y-a.y)+n.z*(face.a.z-a.z))/speed;
    return a.z+d.z*t<=sectionZ+1e-7;
  }
  function sculptCamera(enabled){
    if(enabled&&!free){
      const d=camera.getWorldDirection(new THREE.Vector3());
      free={position:camera.position.clone(),yaw:Math.atan2(d.x,d.z),pitch:Math.asin(clamp(d.y,-.9999,.9999))};
    }else if(!enabled){free=null;sculptOverlay(null);sculptBrush(null);}
    changed(true);
  }
  function sculptPose(at,look){
    if(!free)return;
    free.position.copy(toThree(at));
    const d=toThree(look).sub(free.position).normalize();
    free.yaw=Math.atan2(d.x,d.z);free.pitch=Math.asin(clamp(d.y,-.9999,.9999));changed();
  }
  function sculptLook(dx,dy){
    if(!free)return;
    free.yaw-=dx*.005;free.pitch=clamp(free.pitch-dy*.005,-89*RAD,89*RAD);changed();
  }
  function sculptMove(forward,right,up){
    if(!free)return;
    const d=freeDirection(),r=d.clone().cross(new THREE.Vector3(0,1,0)).normalize();
    free.position.addScaledVector(d,forward).addScaledVector(r,right);free.position.y+=up;changed();
  }
  function sculptDirection(){return asWorld(freeDirection());}
  function sculptPanDepth(x,y){
    if(!free)return undefined;
    const hit=sculptPick(x,y);
    return Math.max(.25,hit?toThree(hit).sub(free.position).dot(freeDirection()):Math.max(2,free.position.distanceTo(target)));
  }
  function sculptPan(dx,dy,depth){
    if(!free)return;
    const distance=depth??Math.max(2,free.position.distanceTo(target));
    const scale=2*Math.max(.25,distance)*Math.tan(game.fov*RAD/2)/Math.max(1,canvas.getBoundingClientRect().height);
    const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
    const up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
    // Grab the scene: a fixed point projects in the direction of the mouse.
    free.position.addScaledVector(right,-dx*scale).addScaledVector(up,dy*scale);changed();
  }
  function sculptBrush(hit,radius=1,shape='circle',valid=true){
    clear(sculptCursor);sculptCursorState=null;
    if(!hit?.normal||!Number.isFinite(radius)||radius<=0){schedule();return;}
    const n=toThree(hit.normal).normalize(),center=toThree(hit).addScaledVector(n,.035);
    const u=new THREE.Vector3().crossVectors(Math.abs(n.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0),n).normalize();
    const v=new THREE.Vector3().crossVectors(n,u).normalize();
    const offsets=shape==='square'?[[-1,-1],[1,-1],[1,1],[-1,1]]:
      Array.from({length:64},(_,i)=>[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]);
    const geometry=new THREE.BufferGeometry().setFromPoints(offsets.map(([a,b])=>center.clone().addScaledVector(u,a*radius).addScaledVector(v,b*radius)));
    const ring=new THREE.LineLoop(geometry,new THREE.LineBasicMaterial({color:valid?0xffdd43:0xff5533,depthTest:false,depthWrite:false,toneMapped:false}));
    ring.renderOrder=1000;sculptCursor.add(ring);
    sculptCursorState={center:asWorld(center),radius,shape,valid,visible:ring.visible};
    schedule();
  }
  const sculptBrushState=()=>sculptCursorState&&structuredClone(sculptCursorState);
  function sculptPick(x,y){
    if(!collision||!free)return null;
    const ray=canvasRay(x,y);
    const a=asWorld(ray.origin),b=asWorld(ray.at(game.far,new THREE.Vector3()));
    const hit=collision.sweep(a,b,0,t=>t.kind!=='prop'&&sectionAccept(t,a,b));
    return hit&&{...hit.point,normal:hit.faceNormal,kind:hit.kind,id:hit.id};
  }
  const sculptPositions=faces=>faces.flatMap(([a,b,c])=>[a,c,b].flatMap(([x,y,z])=>[x,z,y]));
  function sculptOverlay(preview){
    clear(sculptLayer);
    landscape.traverse(o=>{if(o.userData?.cteSurface==='bodyRock'||o.name==='bodyRock')o.visible=!preview?.drag||!!preview?.creating||preview.blocked;});
    if(!preview){schedule();return;}
    if(preview.drag&&!preview.blocked){
      let faces=preview.after;
      if(!preview.creating){
        const others=(packet?.collision?.surfaces??[]).filter(s=>s.kind==='terrainBody'&&s.id!==preview.candidate.id);
        faces=faces.concat(others.flatMap(s=>{const f=[];for(let i=0;i<s.points.length;i+=9)f.push([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]);return f;}));
      }
      const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(sculptPositions(faces),3));
      geometry.computeVertexNormals();
      const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x74746b,roughness:.95,side:THREE.DoubleSide}));
      sculptLayer.add(mesh);
      tintFaces(sculptLayer,sculptPositions(preview.added),0xffdd43,.65);
    }else tintFaces(sculptLayer,sculptPositions(preview.creating?preview.after:preview.removed),preview.blocked?0xff5533:0xffdd43,.7);
    if(preview.plane){
      const [x,y,z]=preview.plane,r=preview.radius;
      const g=new THREE.BufferGeometry().setFromPoints([[-r,-r],[r,-r],[r,r],[-r,r],[-r,-r]].map(([a,b])=>new THREE.Vector3(x+a,z,y+b)));
      sculptLayer.add(new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffdd43})));
    }
    schedule();
  }

  function pickMount(clientX,clientY){
    const terrain=pick(clientX,clientY,{inspect:false});
    const ray=canvasRay(clientX,clientY);
    const limit=terrain?ray.origin.distanceTo(toThree(terrain))+.03:Infinity;
    const hit=propControllers[0].pick(ray,limit,undefined,true);
    return hit&&{id:hit.id,x:hit.point.x,y:hit.point.z,z:hit.point.y};
  }

  function planePoint(x,y,z=target.y) {
    plane.constant=-z;
    return canvasRay(x,y).intersectPlane(plane,new THREE.Vector3());
  }

  function pointOnPlane(x,y,z) {
    const point=planePoint(x,y,z);
    return point?asWorld(point):null;
  }

  function pick(clientX,clientY,{surface='any',inspect=true,radius=.28}={}) {
    if(!collision)return null;
    const ray=canvasRay(clientX,clientY);
    // The ray starts at a projected interval around the map, so near maps
    // incur no unnecessary iteration through the world's distant grid buckets.
    const extent=Math.max(200,scope+span*4);
    const focusDistance=ray.origin.distanceTo(target);
    const a=asWorld(ray.at(Math.max(0,focusDistance-extent),new THREE.Vector3()));
    const b=asWorld(ray.at(focusDistance+extent,new THREE.Vector3()));
    const hit=collision.sweep(a,b,0,face=>{
      if(face.kind==='prop'||!sectionAccept(face,a,b))return false;
      if(surface==='ground')return face.kind==='ground';
      if(surface==='land'||surface==='support')return face.landable;
      return true;
    });
    if(!hit)return null;
    const {point:p,normal,kind}=hit,{width,height,cellMeters,origin}=packet.cte.grid;
    const dx=kind==='cliff'?normal.x*1e-5:0,dy=kind==='cliff'?normal.y*1e-5:0;
    const groundIndex=kind==='ground'?Number(hit.triangleId?.split('/').at(-2)):NaN;
    const cellX=Number.isInteger(groundIndex)?groundIndex%width:clamp(Math.floor((p.x+dx-origin[0])/cellMeters),0,width-1);
    const cellY=Number.isInteger(groundIndex)?Math.floor(groundIndex/width):clamp(Math.floor((p.y+dy-origin[1])/cellMeters),0,height-1);
    const info={...p,kind,id:hit.id,surfaceId:hit.surfaceId,normal,faceNormal:hit.faceNormal,landable:hit.landable,triangleId:hit.triangleId,
      cellX,cellY,material:kind==='ground'?source.terrain.materials[cellY*width+cellX]:kind,
      slope:Math.acos(clamp(Math.abs(normal.z),0,1))/RAD};
    if(!inspect)return info;
    const support=kind==='water'?movement.surfaceAt(p.x,p.y,p.z,packet.cte.terrainSurfaceId):hit.landable?{...info}:null;
    if(!support)return {...info,waterDepth:null,walkable:false,support:null};
    const waterDepth=movement.waterDepth?.(support)??(kind==='water'?Math.max(0,p.z-support.z):0);
    return {...info,waterDepth,walkable:movement.canStand(support,radius),support};
  }

  function screen(x,y,z) {
    const q=toThree({x,y,z:z??zAt(x,y)}).project(camera),box=canvas.getBoundingClientRect();
    return {x:box.left+(q.x+1)*.5*box.width,y:box.top+(1-q.y)*.5*box.height,depth:q.z};
  }

  function distanceToScreenSegment(x,y,a,b) {
    const dx=b.x-a.x,dy=b.y-a.y;
    const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
  }

  function bounds() {
    if(!packet)return null;
    const rect=canvas.getBoundingClientRect(),points=[
      [rect.left,rect.top],[rect.right,rect.top],[rect.right,rect.bottom],[rect.left,rect.bottom]
    ].map(([x,y])=>planePoint(x,y)).filter(Boolean);
    if(points.length<2)return null;
    const [left,top,right,bottom]=packet.bounds;
    const x=clamp(Math.min(...points.map(p=>p.x)),left,right),y=clamp(Math.min(...points.map(p=>p.z)),top,bottom);
    const w=clamp(Math.max(...points.map(p=>p.x)),left,right)-x;
    const h=clamp(Math.max(...points.map(p=>p.z)),top,bottom)-y;
    return {x,y,width:w,height:h};
  }

  function pickObject(clientX,clientY,layer) {
    if(!settings.visible[layer])return null;
    if(layer==='locations'){
      const hit=pick(clientX,clientY,{inspect:false});
      if(!hit)return null;
      const row=[...source.locations].reverse().find(row=>{
        const r=row?.rect;
        return r&&hit.x>=r.x&&hit.x<=r.x+r.width&&hit.y>=r.y&&hit.y<=r.y+r.height;
      });
      return row&&{id:row.id,kind:'location',x:hit.x,y:hit.y,z:hit.z};
    }
    const worldHit=pick(clientX,clientY,{inspect:false});
    const limit=worldHit?raycaster.ray.origin.distanceTo(toThree(worldHit))+.08:Infinity;
    const prop=layer==='units'?propControllers[1].pick(raycaster.ray,limit):
      layer==='doodads'?propControllers[0].pick(raycaster.ray,limit):null;
    if(layer==='units')for(const hit of raycaster.intersectObject(actorsGroup,true)){
      if(hit.distance>Math.min(limit,prop?.distance??Infinity))break;
      let id;
      for(let parent=hit.object;parent&&!id;parent=parent.parent)id=parent.userData.unitId;
      const row=objectPoints.get(id);
      if(row)return row;
    }
    if(prop&&objectPoints.has(prop.id))return objectPoints.get(prop.id);
    let nearest=null,distance=Infinity;
    const candidates=layer==='structures'?structureRows.values():worldHit?fallbackPoints.query({
      x:worldHit.x,y:worldHit.y,radius:Math.max(4,span*.09)
    }):[];
    for(const row of candidates){
      const which=row.kind==='structure'?'structures':row.kind==='unit'||row.editorBuilding?'units':'doodads';
      if(layer!==which)continue;
      if(row.attachment?.edge&&!row.invalid&&(!worldHit||worldHit.kind!=='cliff'||worldHit.id!==cliffEdgeId(row.attachment.edge)||
        Math.hypot(row.x-worldHit.x,row.y-worldHit.y,row.z-worldHit.z)>Math.max(.25,row.radius)))continue;
      const p=screen(row.x,row.y,row.z);
      const top=row.attachment?p:screen(row.x,row.y,row.z+(row.kind==='unit'?1.4:.65));
      let d=distanceToScreenSegment(clientX,clientY,p,top);
      if(row.path){
        const path=row.path.map(({x,y,z})=>screen(x,y,z));
        for(let i=1;i<path.length;i++)d=Math.min(d,distanceToScreenSegment(clientX,clientY,path[i-1],path[i]));
      }
      const threshold=Math.max(13,Math.min(32,(row.radius??.35)*wh/span));
      if(d<distance&&d<=threshold){nearest=row;distance=d;}
    }
    return nearest;
  }

  function put(target,at,offset=.035) { target.push(at.x,at.z+offset,at.y); }
  function segment(target,a,b) { put(target,a);put(target,b); }
  function draped(target,a,b,spacing=.5,lift=0) {
    const samples=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(packet.cte.grid.cellMeters*spacing)));
    let previous={...a,z:(Number.isFinite(a.z)?a.z:zAt(a.x,a.y))+lift};
    for(let i=1;i<=samples;i++){
      const t=i/samples,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
      const z=Number.isFinite(a.z)&&Number.isFinite(b.z)?a.z+(b.z-a.z)*t:zAt(x,y);
      const next={x,y,z:z+lift};segment(target,previous,next);previous=next;
    }
  }

  function rectangle(target,{x,y,width,height}) {
    const corners=[{x,y},{x:x+width,y},{x:x+width,y:y+height},{x,y:y+height}];
    for(let i=0;i<4;i++)draped(target,corners[i],corners[(i+1)%4]);
  }

  function circle(target,p,r) {
    const n=p.vegetationPose?.normal;
    if(n){
      const horizontal=Math.hypot(n.x,n.y),u=horizontal>.001?
        {x:n.y/horizontal,y:-n.x/horizontal}:{x:1,y:0};
      const v={x:-n.z*u.y,y:n.z*u.x,z:n.x*u.y-n.y*u.x};
      const point=i=>{
        const a=r*Math.cos(i*Math.PI/8),b=r*Math.sin(i*Math.PI/8);
        return {x:p.x+u.x*a+v.x*b+n.x*.04,y:p.y+u.y*a+v.y*b+n.y*.04,z:p.z+v.z*b+n.z*.04};
      };
      for(let i=0;i<16;i++)segment(target,point(i),point(i+1));
      return;
    }
    const point=i=>({x:p.x+r*Math.cos(i*Math.PI/8),y:p.y+r*Math.sin(i*Math.PI/8),z:p.z});
    for(let i=0;i<16;i++)draped(target,point(i),point(i+1));
  }

  function addPolygon(faces,ring) {
    for(let i=1;i+1<ring.length;i++)for(const p of [ring[0],ring[i],ring[i+1]])put(faces,p,.055);
  }

  function polygonGuide(group,polygons,tint,opacity,level) {
    const faces=[],outline=[],edges=new Map();
    const pointKey=p=>[p.x,p.y,p.z].map(value=>Math.round(value*1e5)).join(',');
    for(const polygon of polygons){
      const ring=polygon.map(([x,y,z])=>({x,y,z:level??z}));
      addPolygon(faces,ring);
      const keys=ring.map(pointKey);
      for(let i=0;i<ring.length;i++){
        const next=(i+1)%ring.length;
        const a=keys[i],b=keys[next];
        if(a===b)continue;
        const key=a<b?`${a}|${b}`:`${b}|${a}`;
        if(edges.has(key))edges.delete(key);
        else edges.set(key,[ring[i],ring[next]]);
      }
    }
    for(const [a,b] of edges.values())segment(outline,a,b);
    tintFaces(group,faces,tint,opacity);
    lines(group,outline,tint,.85);
  }

  function buildGuides() {
    clear(guides);
    if(!cells||!settings.visible.terrain||!settings.grid&&!settings.walk&&!settings.heights)return;
    const edges=[],blocked=[],deep=[];
    const {width,cellMeters,origin}=packet.cte.grid;
    const depthPolicy=Number.isFinite(packet.cte.waterDepthLimit);
    const spacing=Math.max(1,Math.ceil(40/(cellMeters*wh/span)));
    for(const [index,cell] of cells){
      if(settings.grid){
        const above=cells.get(index-width),left=cell.x>0?cells.get(index-1):null;
        for(const [side,segments] of cell.sides.entries()){
          const other=side===0?above?.sides[2]:side===3?left?.sides[1]:null;
          const same=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-7;
          for(const [a,b] of segments)if(!other?.some(([c,d])=>same(a,d)&&same(b,c)))segment(edges,a,b);
        }
      }
      if(settings.walk||settings.heights){
        const x=origin[0]+(cell.x+.5)*cellMeters,y=origin[1]+(cell.y+.5)*cellMeters;
        const face=movement.surfaceAt(x,y);
        const issue=settings.walk?movement.standIssue(face,.28):undefined;
        const deepOnly=depthPolicy&&(issue==='water exceeds the walk depth'||issue?.startsWith('footprint touches deep water'));
        if(issue&&!deepOnly)for(const tri of cell.triangles)for(const pt of tri)put(blocked,pt,.055);
        if(settings.heights&&face&&cell.x%spacing===0&&cell.y%spacing===0)
          label(guides,face.z.toFixed(1),{x,y,z:face.z+.16},color.grid,Math.max(.22,span/wh*17));
      }
    }
    if(settings.walk&&depthPolicy){
      const levels=new Map(source.water.map(row=>[row.id,row.level]));
      for(const [id,row] of packet.editorWaters??[])levels.set(id,row.level);
      for(const {id,points,level} of packet.cte.deepWater??[]){
        // Draw the exact depth cutoff on the visible water surface. The
        // compiler owns the XY footprint and movement uses it under the deck.
        const waterZ=level??levels.get(id);
        addPolygon(deep,points.map(([x,y,z])=>({x,y,z:waterZ??
          collision.support(x,y,Infinity,f=>f.kind==='water'&&f.id===id)?.z??z})));
      }
    }
    tintFaces(guides,blocked,color.invalid,.22);
    tintFaces(guides,deep,color.invalid,.34);
    lines(guides,edges,color.grid,.35);
  }

  function waterfallGuide(edges,faces,path,high,low,normal) {
    if(!path||path.length<2||!Number.isFinite(high)||!Number.isFinite(low))return;
    const dx=(normal?.x??normal?.[0]??0)*.035,dy=(normal?.y??normal?.[1]??0)*.035;
    const point=([x,y],z)=>({x:x+dx,y:y+dy,z});
    for(let i=1;i<path.length;i++){
      const a=point(path[i-1],high+.045),b=point(path[i],high+.045);
      const c=point(path[i],low+.045),d=point(path[i-1],low+.045);
      segment(edges,a,b);segment(edges,d,c);
      if(i===1)segment(edges,a,d);
      if(i===path.length-1)segment(edges,b,c);
      addPolygon(faces,[a,b,c,d]);
    }
  }

  function resizeOutline(bounds,initialHeight,skip=2) {
    const [left,top,right,bottom]=bounds;
    const corners=[[left,top],[right,top],[right,bottom],[left,bottom]],edges=[];
    for(let i=0;i<4;i++){
      const [x,y]=corners[i],[xx,yy]=corners[(i+1)%4];
      const parts=Math.ceil(2*Math.hypot(xx-x,yy-y)/packet.cte.grid.cellMeters);
      const sample=t=>{
        const a=x+(xx-x)*t,b=y+(yy-y)*t;
        return {x:a,y:b,z:(upFace(a,b,packet.cte.terrainSurfaceId)?.z??initialHeight??target.y)+.11};
      };
      for(let j=0;j<parts;j+=skip)segment(edges,sample(j/parts),sample((j+1)/parts));
    }
    return edges;
  }

  function buildDomain() {
    clear(domainMarks);
    const domain=overlay.domain;
    if(!domain)return;
    const [left,top,right,bottom]=domain.play;
    // The overlay uses copies of the actual ground triangles and stays out of
    // ray picking. Clip the four exterior strips at the requested boundaries.
    const outside=[],strips=[[0,left,-1],[0,right,1],[1,top,-1],[1,bottom,1]];
    const clip=(ring,axis,value,side)=>{
      const key=axis===0?'x':'y',result=[];
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length],d=(a[key]-value)*side,e=(b[key]-value)*side;
        if(d>=0)result.push(a);
        if(d*e<0){const t=d/(d-e);result.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});}
      }
      return result;
    };
    if(settings.visible.terrain&&domain.shade!==false&&domain.play.some((n,i)=>n!==packet.bounds[i]))for(const cell of cells.values()){
      for(const tri of cell.triangles){
        if(tri.every(p=>p.x>=left&&p.x<=right&&p.y>=top&&p.y<=bottom))continue;
        addPolygon(outside,clip(tri,...strips[0]));addPolygon(outside,clip(tri,...strips[1]));
        const middle=clip(clip(tri,0,left,1),0,right,-1);
        addPolygon(outside,clip(middle,...strips[2]));addPolygon(outside,clip(middle,...strips[3]));
      }
    }
    tintFaces(domainMarks,outside,0x111827,.27);
    lines(domainMarks,resizeOutline(domain.play,undefined,1),0xe7d18b);
    if(domain.camera)lines(domainMarks,resizeOutline(domain.camera,undefined),0x85b4ce);
  }

  function buildAuthorMarks() {
    clear(authorMarks);
    const {handles,guide,draft}=overlay;
    if(draft)buildDraftMarks(draft);
    if(handles?.length){
      const edges=[];
      for(const [x,y] of handles)circle(edges,{x,y,z:zAt(x,y)+.17},Math.max(.12,span/wh*6));
      lines(authorMarks,edges,0xf8dea0);
    }
    if(!guide)return;
    const points=guide.points.map(position),edges=[],nodes=[],warnings=[];
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(i)draped(edges,points[i-1],p,.25,.10);
      circle(nodes,{...p,z:zAt(p.x,p.y)+.15},Math.max(.11,span/wh*(guide.selected===i?7:4)));
    }
    for(const issue of guide.issues??[]){
      const path=(issue.points??[]).map(position).filter(Boolean);
      for(let i=1;i<path.length;i++)draped(warnings,path[i-1],path[i],.25,.14);
      if(path.length===1)circle(warnings,{...path[0],z:zAt(path[0].x,path[0].y)+.18},.32);
    }
    lines(authorMarks,edges,0x8de9dd);
    lines(authorMarks,nodes,0xf4df9d);
    lines(authorMarks,warnings,color.invalid);
  }

  function buildDraftMarks({plan,receipt,selection,region}) {
    const regions=[],features=[],paths=[],protection=[],water=[],anchors=[],warnings=[];
    const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
    const line=(out,points,closed=false,lift=.16)=>{
      const ring=(points??[]).map(position).filter(valid);
      if(closed&&ring.length)ring.push(ring[0]);
      for(let i=1;i<ring.length;i++){
        const a=ring[i-1],b=ring[i];
        draped(out,a,b,Math.max(.45,Math.hypot(a.x-b.x,a.y-b.y)/48),lift);
      }
    };
    const shape=(out,area)=>{
      if(area?.rect){
        const [a,b,c,d]=area.rect;
        line(out,[[a,b],[c,b],[c,d],[a,d]],true);
      }else if(area?.circle){
        const {center:[x,y],radius}=area.circle;
        line(out,Array.from({length:24},(_,i)=>[x+radius*Math.cos(i*Math.PI/12),y+radius*Math.sin(i*Math.PI/12)]),true);
      }else if(area?.polygon)line(out,area.polygon,true);
    };
    const point=(out,at,size,text,tint)=>{
      const p=position(at);
      if(!valid(p))return;
      const z=Number.isFinite(p.z)?p.z:zAt(p.x,p.y);
      const r=Math.max(size,span/wh*4);
      circle(out,{x:p.x,y:p.y,z:z+.20},r);
      if(text)label(authorMarks,text,{x:p.x,y:p.y,z:z+.4},tint,Math.max(.24,span/wh*16));
    };
    for(const row of plan.regions)shape(row.id===region?anchors:regions,row.shape);
    for(const row of plan.protectedAreas)shape(protection,row.shape);
    for(const row of plan.features){shape(features,row.shape);line(features,row.points);}
    for(const row of plan.water)point(water,[...row.seed,row.level],.5,row.id,0x90d4ff);
    for(const row of plan.outlets){
      const [x,y]=row.lip,[u,v]=row.direction;
      const level=plan.water.find(w=>w.id===row.from)?.level;
      point(water,[x,y,level],.45,row.id,0x90d4ff);
      line(water,[[x,y,level],[x+u*3,y+v*3,level]],false,.24);
    }
    for(const row of plan.anchors){
      const actual=receipt.anchors?.find(anchor=>anchor.id===row.id);
      if(actual?.ok)point(anchors,actual,.4,row.name??row.id,0xffdec1);
      else if(row.xy)point(anchors,row.xy,.4,row.name??row.id,0xffdec1);
      shape(anchors,row.shape);
    }
    for(const row of plan.routes){
      const actual=receipt.routes?.find(route=>route.id===row.id);
      const guide=row.guide??[row.from,...(row.via??[]),row.to].map(id=>plan.anchors.find(anchor=>anchor.id===id)?.xy).filter(Boolean);
      line(actual?.connected?paths:features,actual?.points?.length?actual.points:guide,false,.23);
      shape(features,row.corridor);
    }
    for(const row of receipt.diagnostics)if(row.status!=='pass'&&Array.isArray(row.xy))point(warnings,row.xy,.55,null,color.invalid);
    if(selection){
      const {cellMeters:m,origin:[x,y]}=packet.cte.grid;
      const a=x+m*selection.x,b=y+m*selection.y;
      rectangle(anchors,{x:a,y:b,width:selection.width*m,height:selection.height*m});
    }
    lines(authorMarks,regions,0xa9c4ef,.8);lines(authorMarks,features,0xe4bf9b,.86);
    lines(authorMarks,paths,0x81eed5);lines(authorMarks,protection,0xf0d28d);
    lines(authorMarks,water,0x76d3ff);lines(authorMarks,anchors,0xffdec1);lines(authorMarks,warnings,color.invalid);
  }

  function buildWaterMarks() {
    clear(waterMarks);
    const preview=overlay.waterPreview;
    if(settings.visible.terrain&&preview){
      const tint=preview.valid===false?color.invalid:color.flood;
      const polygons=preview.polygons??[],projected=polygons.filter(ring=>ring[0]?.[2]<preview.guideLevel);
      polygonGuide(waterMarks,polygons,tint,.36);
      if(preview.hydrology?.polygons?.length)polygonGuide(waterMarks,preview.hydrology.polygons,color.flow,.38);
      if(projected.length)polygonGuide(waterMarks,projected,tint,.23,preview.guideLevel);
      if(preview.removePolygons?.length)polygonGuide(waterMarks,preview.removePolygons,color.invalid,.20);
    }
    if(settings.visible.doodads&&overlay.waterfallCandidates?.length){
      const edges=[],faces=[];
      for(const {start,end,upperZ,lowerZ,normal} of overlay.waterfallCandidates)
        waterfallGuide(edges,faces,[start,end],upperZ,lowerZ,normal);
      tintFaces(waterMarks,faces,color.flood,.19);lines(waterMarks,edges,color.flood,.95);
    }
    const resize=overlay.resizePreview;
    if(resize){
      if(resize.oldBounds)lines(waterMarks,resizeOutline(resize.oldBounds,resize.initialHeight),color.invalid);
      if(resize.newBounds)lines(waterMarks,resizeOutline(resize.newBounds,resize.initialHeight),color.flow);
    }
  }

  function buildWaterGesture() {
    clear(waterGesture);
    const path=overlay.waterfallPath;
    if(settings.visible.doodads&&path){
      const edges=[],faces=[],tint=path.valid===false?color.invalid:color.selection;
      if(path.segments?.length){
        for(const {start,end,normal} of path.segments)waterfallGuide(edges,faces,[start,end],path.upperZ,path.lowerZ,normal);
      }else if(path.lip)waterfallGuide(edges,faces,path.lip,path.upperZ,path.lowerZ,path.normal);
      tintFaces(waterGesture,faces,tint,.38);lines(waterGesture,edges,tint);
    }
    const flows=overlay.waterFlow;
    if(!settings.visible.terrain||!flows)return;
    const arrows=[];
    for(const {start,end} of Array.isArray(flows)?flows:[flows]){
      if(!start||!end)continue;
      const a=position(start),b=position(end),dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
      if(length<1e-4)continue;
      const z=a.z??b.z??zAt(a.x,a.y),size=Math.min(length*.38,.44),x=dx*size/length,y=dy*size/length;
      const endPoint={x:b.x,y:b.y,z:z+.075};
      segment(arrows,{x:a.x,y:a.y,z:z+.075},endPoint);
      for(const side of [-.6,.6])segment(arrows,endPoint,{x:b.x-x+y*side,y:b.y-y-x*side,z:z+.075});
    }
    lines(waterGesture,arrows,color.flow);
  }

  function buildMarks() {
    clear(marks);
    const selected=new Set(overlay.selection?.ids??[]);
    const draftAnchorLabels=overlay.draft?new Set(overlay.draft.plan.anchors.map(row=>'draft-anchor-'+row.id)):null;
    const edges=[],problems=[],selection=[],teams={player:[],enemy:[],neutral:[]};
    if(settings.visible.locations)for(const row of source.locations){
      if(!row?.rect||![row.rect.x,row.rect.y,row.rect.width,row.rect.height].every(Number.isFinite))continue;
      rectangle(selected.has(row.id)?selection:edges,row.rect);
      const {x,y}=row.rect;
      if(!draftAnchorLabels?.has(row.id))label(marks,row.name||row.id,{x,y,z:zAt(x,y)+.26},selected.has(row.id)?color.selection:color.location,
        Math.max(.24,span/wh*19));
    }
    const marked=new Set([...invalid,...actorRows.keys(),...selected]);
    for(const id of marked){
      const row=objectPoints.get(id);
      if(!row)continue;
      const which=row.kind==='structure'?'structures':row.kind==='unit'||row.editorBuilding?'units':'doodads';
      if(!settings.visible[which])continue;
      const broken=row.invalid||invalid.has(row.id);
      if(!broken&&!selected.has(row.id)&&row.kind!=='unit')continue;
      const r=Math.max(row.radius??.28,.30),kind=broken?problems:selected.has(row.id)?selection:teams[row.team]??teams.neutral;
      if(row.foundations?.length){
        for(const ring of row.foundations)for(let i=0;i<ring.length;i++){
          const a=position(ring[i]),b=position(ring[(i+1)%ring.length]);
          draped(kind,a,b);
        }
      }else circle(kind,row,r);
      if(broken){
        segment(problems,{x:row.x-r,y:row.y-r,z:row.z+.10},{x:row.x+r,y:row.y+r,z:row.z+.10});
        segment(problems,{x:row.x+r,y:row.y-r,z:row.z+.10},{x:row.x-r,y:row.y+r,z:row.z+.10});
      }
    }
    if(settings.visible.structures)for(const row of source.structures){
      if(row?.start&&row.end&&(row.invalid||invalid.has(row.id)||selected.has(row.id))){
        const target=invalid.has(row.id)?problems:selection;
        const fall=objectPoints.get(row.id)?.path;
        const path=fall??[position(row.start),position(row.end)];
        for(let i=1;i<path.length;i++)draped(target,path[i-1],path[i]);
      }
    }
    if(overlay.selection?.rect)rectangle(selection,overlay.selection.rect);
    lines(marks,edges,color.location,.87);lines(marks,problems,color.invalid);lines(marks,selection,color.selection);
    for(const [team,points] of Object.entries(teams))lines(marks,points,color[team],.94);
  }

  function buildBrush() {
    clear(brushLayer);
    const paint=[],border=[],{width}=packet.cte.grid;
    const brush=overlay.brush;
    const tint=brush?.pending?color.selection:brush?.valid===false?color.invalid:color.brush;
    const footprint=(brush?.cells??[]).map(value=>Array.isArray(value)?{x:value[0],y:value[1]}:value)
      .filter(({x,y})=>x>=0&&x<width&&cells.has(y*width+x));
    const members=new Set(footprint.map(({x,y})=>cellKey(x,y)));
    for(const {x,y} of footprint){
      const cell=cells.get(y*width+x);
      for(const tri of cell.triangles)for(const pt of tri)put(paint,pt,.045);
      for(const [side,[dx,dy]] of [[0,-1],[1,0],[0,1],[-1,0]].entries())
        if(!members.has(cellKey(x+dx,y+dy)))for(const [a,b] of cell.sides[side])segment(border,a,b);
    }
    tintFaces(brushLayer,paint,tint,.17);lines(brushLayer,border,tint,.85);
    const ghost=overlay.ghost;
    if(ghost){
      const r=ghost.radius??.4,ring=[];
      circle(ring,{...ghost,z:ghost.z??zAt(ghost.x,ghost.y)},r);
      lines(brushLayer,ring,ghost.valid===false?color.invalid:color.brush);
    }
    const connector=overlay.connector;
    if(connector?.start){
      const start=position(connector.start),end=position(connector.end),edge=[];
      const a={...start,z:start.z??zAt(start.x,start.y)};
      circle(edge,a,Math.max(.15,packet.cte.grid.cellMeters/6));
      if(end){
        const b={...end,z:end.z??zAt(end.x,end.y)};
        circle(edge,b,Math.max(.15,packet.cte.grid.cellMeters/6));
        segment(edge,a,b);
        if(connector.width){
          const length=Math.hypot(b.x-a.x,b.y-a.y)||1;
          const dx=(b.y-a.y)/length*connector.width*.5,dy=(a.x-b.x)/length*connector.width*.5;
          const at=(p,s)=>({...p,x:p.x+s*dx,y:p.y+s*dy});
          for(const s of [-1,1])segment(edge,at(a,s),at(b,s));
          segment(edge,at(a,-1),at(a,1));segment(edge,at(b,-1),at(b,1));
        }
      }
      lines(brushLayer,edge,connector.valid===false?color.invalid:color.connector);
    }
  }

  function draw(now) {
    frame=0;if(!packet||disposed)return;
    const start=performance.now();
    if(redrawGuides){redrawGuides=false;buildGuides();}
    if(redrawMarks){redrawMarks=false;buildMarks();}
    if(redrawBrush){redrawBrush=false;buildBrush();updateGhost();}
    if(redrawWaterMarks){redrawWaterMarks=false;buildWaterMarks();}
    if(redrawWaterGesture){redrawWaterGesture=false;buildWaterGesture();}
    if(redrawDomain){redrawDomain=false;buildDomain();}
    if(redrawAuthor){redrawAuthor=false;buildAuthorMarks();}
    terrain.update(reducedMotion.matches?0:now/1000,true);
    for(const controller of propControllers)controller.updateCamera(camera,wh);
    if(propPreview.visible)ghostProps.updateCamera(camera,wh);
    caveLamps.update(objectPoints.values(),camera);
    localEnvironmentLighting(packet.environmentZones,target,sun,hemi,()=>renderer.render(scene,camera));
    frameCpuMs.push(performance.now()-start);
    if(frameCpuMs.length>240)frameCpuMs.shift();
  }

  function storePoint(row) {
    objectPoints.set(row.id,row);
    if(row.kind==='unit')actorRows.set(row.id,row);
    else actorRows.delete(row.id);
    if(row.kind==='structure')structureRows.set(row.id,row);
    if(row.kind==='unit'||row.invalid||row.attachment||!row.visual)fallbackPoints.add(row);
    else fallbackPoints.remove(row.id);
  }

  function setMap(nextSource,nextPacket,{points, movement:movementOverride,issues}={}) {
    const changedGrid=!packet||JSON.stringify(packet.cte.grid)!==JSON.stringify(nextPacket.cte.grid);
    const changedGeometry=!sameSurfaces(packet,nextPacket);
    source=nextSource;packet=nextPacket;
    map=cteRuntimeMap(packet);
    collision=packet.editorCollision??buildWorldCollision(packet);
    movement=movementOverride??packet.editorMovement??createCteMovement(packet,collision);
    if(changedGeometry){
      terrain?.dispose();
      const spatial=worldCoordinates(map,packet,collision);
      terrain=buildWorldTerrain(map,packet,landscape,art,spatial,materials);
      const boundary=landscape.getObjectByName('cteBoundaries');
      if(boundary)boundary.visible=settings.visible.structures;
      terrain.ready.then(schedule,onError);
      cells=cellGeometry(packet);
      const [left,top,right,bottom]=packet.bounds;
      let low=Infinity,high=-Infinity;
      for(const cell of cells.values())for(const tri of cell.triangles)for(const p of tri){
        low=Math.min(low,p.z);high=Math.max(high,p.z);
      }
      let bodyLow=Infinity,bodyHigh=-Infinity;
      for(const surface of packet.collision.surfaces)if(surface.kind==='terrainBody')for(let i=2;i<surface.points.length;i+=3){
        bodyLow=Math.min(bodyLow,surface.points[i]);bodyHigh=Math.max(bodyHigh,surface.points[i]);
      }
      bodyHeightRange=Number.isFinite(bodyLow)?[bodyLow,bodyHigh]:null;
      low=Math.min(low,bodyLow);high=Math.max(high,bodyHigh);
      scope=Math.max(65,Math.hypot(right-left,bottom-top)+(Number.isFinite(high-low)?high-low:0));
      updateCamera();
    }
    invalid=new Set((issues??packet.diagnostics??[]).map(row=>row.id));
    objectPoints=new Map();actorRows=new Map();structureRows=new Map();fallbackPoints=createCtePlacementIndex();
    for(const row of points??[...packet.placements,...packet.draftPlacements??[]])storePoint(row);
    const waterLevels=new Map(source.water.map(row=>[row.id,row.level]));
    for(const row of source.structures){
      const start=position(row?.start),end=position(row?.end);
      if(!start||!end)continue;
      const x=(start.x+end.x)/2,y=(start.y+end.y)/2;
      const lip=Array.isArray(row.lip)&&row.lip.length>=2&&row.lip.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))
        ?row.lip:[row.start,row.end];
      const path=row.kind==='waterfall'?lip.map(p=>({...position(p),z:waterLevels.get(row.from)})):null;
      storePoint({id:row.id,kind:'structure',x,y,z:zAt(x,y),radius:.5,path});
    }
    updateProps([...objectPoints.values()]);
    updateActors();
    useLook();
    if(changedGeometry||settings.walk)redrawGuides=true;
    redrawMarks=redrawBrush=redrawWaterMarks=redrawWaterGesture=redrawDomain=redrawAuthor=true;
    if(changedGrid)fit();
    const activeFlow=packet.hydrology?.outlets?.length||packet.falls?.some(fall=>fall.auto);
    const hasWater=packet.surfaces.water?.length||packet.falls?.length;
    const interval=hasWater?(activeFlow?42:110):0;
    if(interval!==waterInterval){
      clearInterval(waterTimer);
      waterInterval=interval;
      waterTimer=interval?setInterval(()=>{if(!document.hidden&&!reducedMotion.matches)schedule();},interval):0;
    }
    schedule();
    return changedGeometry;
  }

  function updateProps(rows,removed) {
    const normalized=cteRuntimeMap({...packet,placements:rows});
    const upsert=[[],[]],remove=[[],[]];
    for(const row of normalized.objects){
      if(!row.width||!row.height)continue;
      upsert[Number(Boolean(row.cteAnchor.editorBuilding))].push(row);
    }
    if(removed)for(const row of removed){
      if(row.kind==='doodad')remove[Number(Boolean(row.editorBuilding))].push(row.id);
    }
    propControllers.forEach((controller,i)=>{
      if(removed&&!upsert[i].length&&!remove[i].length)return;
      const operation=removed?controller.updateObjects(normalized,terrain,{upsert:upsert[i],remove:remove[i]}):
        controller.setMap({...normalized,objects:upsert[i]},terrain);
      operation.then(schedule,error=>{if(!disposed)onError(error);});
    });
  }

  function updateEntities(nextSource,{upsert,remove},invalidIds,{locations=false}={}) {
    source=nextSource;
    const removed=[];
    let changedActors=false;
    for(const id of remove){
      const old=objectPoints.get(id);
      if(!old)continue;
      removed.push(old);objectPoints.delete(id);fallbackPoints.remove(id);
      changedActors=actorRows.delete(id)||changedActors;
    }
    for(const row of upsert){
      const old=objectPoints.get(row.id);
      if(old?.kind==='doodad'&&(row.kind!==old.kind||Boolean(row.editorBuilding)!==Boolean(old.editorBuilding)||!row.visual))removed.push(old);
      changedActors=changedActors||row.kind==='unit'||old?.kind==='unit';
      storePoint(row);
    }
    if(upsert.length||removed.length)updateProps(upsert,removed);
    if(changedActors)updateActors();
    invalid=invalidIds;
    if(settings.walk&&(upsert.length||remove.length))redrawGuides=true;
    if(locations||upsert.length||remove.length)redrawMarks=true;
    schedule();
  }

  function updateActors() {
    const rows=[...actorRows.values()];
    const task=++actorsTask;
    if(!rows.length){
      actorRenderer?.dispose();actorRenderer=null;return;
    }
    assetLibrary??=loadWorldActors(topview,finish,[]);
    assetLibrary.then(async library=>{
      const models=rows.map(row=>cteActor(row)?.model);
      await Promise.all([...new Set(models.filter(Boolean))].map(model=>library.ensure(model)));
      if(disposed||task!==actorsTask)return;
      actorRenderer??=library.create(actorsGroup,terrain,null);
      const active=new Set(rows.map(row=>row.id));
      for(const [id,value] of actorRenderer.entries)if(!active.has(id))actorRenderer.remove(id,value);
      for(let i=0;i<rows.length;i++){
        const row=rows[i],model=models[i];
        let entry=actorRenderer.entries.get(row.id);
        if(entry&&entry.kind!==model){actorRenderer.remove(row.id,entry);entry=null;}
        if(!model)continue;
        if(!entry){
          entry=actorRenderer.createEntry(row,model);
          actorRenderer.setPose(entry,{clip:'Idle',phase:.12,active:true},0);
        }
        entry.root.position.set(row.x,row.z,row.y);
        entry.root.rotation.y=row.rotation??0;
        entry.root.scale.setScalar(row.scale??1);
      }
      schedule();
    }).catch(error=>{if(task===actorsTask)onError(error);});
  }

  function dropGhost() {
    ghostActors?.dispose();ghostActors=null;
    for(const {material} of ghostMaterials)material.dispose();
    ghostMaterials=[];
    placedPreview.clear();
  }

  function tintGhost() {
    const valid=overlay.ghost?.valid!==false;
    const tint=new THREE.Color(valid?'#bde2d3':'#ed6c60');
    for(const {material,base} of ghostMaterials)material.color?.copy(base).multiply(tint);
  }

  function makeGhostTranslucent(group) {
    const known=new Map();
    const clone=source=>{
      if(known.has(source))return known.get(source);
      const material=source.clone();
      material.transparent=true;material.depthWrite=false;material.opacity=.48;
      ghostMaterials.push({material,base:source.color?.clone()});
      known.set(source,material);
      return material;
    };
    group.traverse(part=>{
      if(part.isMesh)part.material=Array.isArray(part.material)?part.material.map(clone):clone(part.material);
    });
    tintGhost();
  }

  function updateGhost() {
    const row=overlay.ghost,actor=row?.kind==='unit'?cteActor(row):null;
    const prop=row?.kind==='doodad'&&row.visual;
    propPreview.visible=Boolean(prop);
    if(prop){
      // Keep one preview slot and coalesce hover changes while the asset loads.
      const previewMap=cteRuntimeMap({...packet,placements:[{...row,id:'-preview'}]});
      ghostRequest={map:previewMap,terrain};
      ghostProps.setGhostValid(row.valid!==false);
      applyGhostProp();
    }else ghostRequest=null;
    const scale=row?.scale??1,rotation=row?.rotation??0;
    const key=actor?JSON.stringify([row.asset,scale,rotation]):null;
    if(actor)placedPreview.position.set(row.x,row.z??zAt(row.x,row.y),row.y);
    if(key===ghostKey){tintGhost();return;}
    ghostKey=key;
    const task=++ghostTask;
    dropGhost();
    if(!key)return;
    assetLibrary??=loadWorldActors(topview,finish,[]);
    assetLibrary.then(async library=>{
      await library.ensure(actor.model);
      if(disposed||task!==ghostTask)return;
      ghostActors=library.create(placedPreview,terrain,null);
      const entry=ghostActors.createEntry({id:'-preview'},actor.model);
      entry.root.rotation.y=rotation;
      entry.root.scale.setScalar(scale);
      ghostActors.setPose(entry,{clip:'Idle',phase:.12,active:true},0);
      makeGhostTranslucent(entry.root);schedule();
    }).catch(error=>{if(task===ghostTask)onError(error);});
  }

  function applyGhostProp() {
    if(disposed||ghostPending||!ghostRequest)return;
    const request=ghostRequest;
    ghostRequest=null;
    ghostPending=true;
    ghostProps.updateObjects(request.map,request.terrain,{upsert:request.map.objects}).then(schedule,onError).finally(()=>{
      ghostPending=false;applyGhostProp();
    });
  }

  function changed(rescale=false) {
    updateCamera();
    if(rescale){
      if(settings.heights)redrawGuides=true;
      if(source?.locations.length)redrawMarks=true;
      if(overlay.handles?.length||overlay.guide||overlay.draft)redrawAuthor=true;
    }
    schedule();onChange();
  }

  function setOptions(next) {
    settings.visible={...settings.visible,...next.visible};
    const {visible,...rest}=next;
    Object.assign(settings,rest);
    landscape.visible=settings.visible.terrain;
    const boundary=landscape.getObjectByName('cteBoundaries');
    if(boundary)boundary.visible=settings.visible.structures;
    props.visible=settings.visible.doodads;buildings.visible=actorsGroup.visible=settings.visible.units;
    redrawGuides=redrawMarks=redrawWaterMarks=redrawWaterGesture=redrawDomain=true;
    changed(true);
  }

  function setOverlay(next) {
    if('selection' in next){
      const key=JSON.stringify([[...next.selection?.ids??[]],next.selection?.rect]);
      if(key!==selectionKey){redrawMarks=true;selectionKey=key;}
    }
    for(const key of ['waterPreview','waterfallCandidates','resizePreview'])
      if(key in next&&next[key]!==overlay[key])redrawWaterMarks=true;
    for(const key of ['waterfallPath','waterFlow'])
      if(key in next&&next[key]!==overlay[key])redrawWaterGesture=true;
    if('domain' in next&&next.domain!==overlay.domain)redrawDomain=true;
    if(['handles','guide','draft'].some(key=>key in next&&next[key]!==overlay[key]))redrawAuthor=true;
    if('draft' in next&&Boolean(next.draft)!==Boolean(overlay.draft))redrawMarks=true;
    Object.assign(overlay,next);
    const key=JSON.stringify([overlay.brush,overlay.connector,overlay.ghost]);
    if(key!==brushKey){redrawBrush=true;brushKey=key;}
    if(redrawMarks||redrawBrush||redrawWaterMarks||redrawWaterGesture||redrawDomain||redrawAuthor)schedule();
  }

  function fit() {
    if(!packet)return;
    const [left,top,right,bottom]=packet.bounds,w=right-left,h=bottom-top;
    target.set((left+right)/2,0,(top+bottom)/2);
    target.y=bodyHeightRange&&source?.terrain.voidMask.every(Boolean)?(bodyHeightRange[0]+bodyHeightRange[1])/2:zAt(target.x,target.z);
    if(settings.view==='isometric'){
      span=Math.max((w+h)/Math.SQRT2*(wh/ww),(w+h)/(2*Math.SQRT2))*1.21;
    }else if(settings.view==='game'){
      span=Math.max(w*wh/ww,h*.82)*1.35;
    }else span=Math.max(w*wh/ww,h)*1.12;
    if(bodyHeightRange)span=Math.max(span,(bodyHeightRange[1]-bodyHeightRange[0])*1.5);
    changed(true);
  }

  function focus(x,y) {
    target.set(x,zAt(x,y),y);changed();
  }
  function resetCamera() {
    const wasFree=!!free;
    free=null;settings.view='game';yaw=0;pitch=44*RAD;
    fit();
    if(wasFree)sculptCamera(true);
  }
  function cameraPose() {
    return {target:target.toArray(),span,yaw,pitch,...(free?{free:{position:asWorld(free.position),direction:sculptDirection()}}:{})};
  }
  function restoreCamera(pose) {
    target.fromArray(pose.target);
    ({span,yaw,pitch}=pose);
    changed(true);
  }

  function pan(dx,dy,depth) {
    if(free){sculptPan(dx,dy,depth);return;}
    const rect=canvas.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const a=planePoint(x,y),b=planePoint(x+dx,y+dy);
    if(!a||!b)return;
    target.add(a.sub(b));changed();
  }

  function orbit(dx,dy) {
    yaw-=dx*.007;
    pitch=clamp(pitch+dy*.006,12*RAD,87*RAD);
    changed();
  }

  function zoom(deltaY,x,y) {
    if(free){sculptMove(clamp(-deltaY*.012,-5,5),0,0);return;}
    const hit=pick(x,y,{inspect:false}),level=hit?.z??target.y;
    const before=planePoint(x,y,level);
    span=clamp(span*Math.exp(clamp(deltaY,-500,500)*.0014),1.6,9000);
    updateCamera();
    const after=planePoint(x,y,level);
    if(before&&after)target.add(before.sub(after));
    changed(true);
  }

  const resize=new ResizeObserver(entries=>{
    const {width,height}=entries[0].contentRect;
    if(width>0&&height>0){
      ww=width;wh=height;renderer.setSize(width,height,false);changed(true);
    }
  });
  const initial=canvas.getBoundingClientRect();
  if(initial.width&&initial.height){
    ww=initial.width;wh=initial.height;renderer.setSize(ww,wh,false);
  }
  resize.observe(canvas);
  updateCamera();

  function dispose() {
    if(disposed)return;
    disposed=true;resize.disconnect();clearInterval(waterTimer);cancelAnimationFrame(frame);
    actorRenderer?.dispose();for(const controller of propControllers)controller.dispose();
    dropGhost();ghostProps.dispose();terrain?.dispose();materials.dispose();
    for(const group of [guides,marks,brushLayer,waterMarks,waterGesture,domainMarks,authorMarks,placedPreview,sculptLayer,sculptCursor])clear(group);
    renderer.dispose();
  }
  function stats() {
    const {render,memory,programs}=renderer.info;
    return {calls:render.calls,triangles:render.triangles,geometries:memory.geometries,textures:memory.textures,
      programs:programs.length,frameCpuMs:[...frameCpuMs],pickMs:[...pickMs],props:propControllers.map(controller=>controller.stats())};
  }
  return {setMap,updateEntities,stats,setOptions,pick,pickMount,pointOnPlane,section,sculptCamera,sculptPose,sculptLook,sculptMove,sculptDirection,sculptPick,sculptOverlay,sculptBrush,sculptBrushState,sculptPanDepth,setOverlay,pan,orbit,zoom,focus,fit,resetCamera,cameraPose,restoreCamera,bounds,screen,dispose,
    preloadAsset(asset){
      const group=catalog[asset]?.type==='building'?1:0;
      propControllers[group].preload(catalog[asset]?.art??asset)?.catch(onError);
    },
    pickObject(...args){
      const started=performance.now(),row=pickObject(...args);
      pickMs.push(performance.now()-started);
      if(pickMs.length>240)pickMs.shift();
      return row;
    }};
}
