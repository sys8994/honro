import {THREE} from '../characters/world-api.mjs';
import {buildWorldTerrain,createTerrainMaterialPool} from '../src/world3d-terrain.mjs';
import {terrainArt} from '../src/world3d-surface-art.mjs';
import {worldCoordinates} from '../src/world3d-coordinates.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {cteRuntimeMap} from '../src/cte/map.mjs';
import {buildWorldProps} from '../src/world3d-props.mjs';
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
  location:0xb8dc89,player:0x9ccdec,enemy:0xeb9378,neutral:0xcad8a4,connector:0x89c0dc};

function cellGeometry(packet) {
  const cells=new Map(),width=packet.cte.grid.width;
  for(const group of packet.collision.surfaces){
    if(group.kind!=='ground')continue;
    for(let i=0;i<group.points.length;i+=9){
      const parts=group.triangleIds[i/9].split('/');
      const index=Number(parts.at(-2)),half=Number(parts.at(-1));
      if(!cells.has(index))cells.set(index,{x:index%width,y:Math.floor(index/width),triangles:[]});
      const face=[0,3,6].map(n=>({x:group.points[i+n],y:group.points[i+n+1],z:group.points[i+n+2]}));
      cells.get(index).triangles[half]=face;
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
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));
  renderer.toneMapping=THREE.NeutralToneMapping;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#172423');
  const landscape=new THREE.Group(),props=new THREE.Group(),buildings=new THREE.Group(),actorsGroup=new THREE.Group();
  const guides=new THREE.Group(),marks=new THREE.Group(),brushLayer=new THREE.Group();
  const placedPreview=new THREE.Group();
  scene.add(landscape,props,buildings,actorsGroup,guides,marks,brushLayer,placedPreview);
  const hemi=new THREE.HemisphereLight(),sun=new THREE.DirectionalLight();
  scene.add(hemi,sun);

  const settings={view:'isometric',grid:true,heights:false,walk:false,visible:{terrain:true,doodads:true,units:true,locations:true}};
  const params=new URLSearchParams(location.search),art=terrainArt(params),finish=objectArt(params);
  const materials=createTerrainMaterialPool(art);
  const ortho=new THREE.OrthographicCamera(-1,1,1,-1,.05,400);
  const game=new THREE.PerspectiveCamera(38,1,.08,400);
  const target=new THREE.Vector3(),raycaster=new THREE.Raycaster();
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  let camera=ortho,span=20,yaw=Math.PI/4,pitch=Math.PI/6;
  let packet,source,collision,movement,cells,map,terrain,wh=1,ww=1,scope=80;
  let frame=0,waterTimer=0,disposed=false,redrawGuides=true,redrawMarks=true,redrawBrush=true;
  let overlay={},objectPoints=[],invalid=new Set(),assetLibrary,actorRenderer;
  let propReports=[],propStamp,propsTask=0,actorsTask=0;
  let ghostKey,ghostTask=0,ghostReport,ghostActors,ghostMaterials=[];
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
    const viewRange=Math.max(scope,span*3),distance=viewRange*2;
    if(settings.view==='game'){
      camera=game;
      game.aspect=ww/wh;
      const distance=span/(2*Math.tan(38*RAD/2));
      let angle=44*RAD,arm=distance;
      game.far=Math.max(200,arm+viewRange*2);
      for(let i=0;i<12;i++){
        game.position.set(target.x,target.y+Math.sin(angle)*arm,target.z+Math.cos(angle)*arm);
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

  function planePoint(x,y,z=target.y) {
    plane.constant=-z;
    return canvasRay(x,y).intersectPlane(plane,new THREE.Vector3());
  }

  function pick(clientX,clientY,{surface='any'}={}) {
    if(!collision)return null;
    const ray=canvasRay(clientX,clientY);
    // The ray starts at a projected interval around the map, so near maps
    // incur no unnecessary iteration through the world's distant grid buckets.
    const extent=Math.max(200,scope+span*4);
    const focusDistance=ray.origin.distanceTo(target);
    const a=asWorld(ray.at(Math.max(0,focusDistance-extent),new THREE.Vector3()));
    const b=asWorld(ray.at(focusDistance+extent,new THREE.Vector3()));
    const hit=collision.sweep(a,b,0,face=>{
      if(face.kind==='prop')return false;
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
    return {...p,kind,id:hit.id,surfaceId:hit.surfaceId,normal,landable:hit.landable,triangleId:hit.triangleId,
      cellX,cellY,material:kind==='ground'?source.terrain.materials[cellY*width+cellX]:kind,
      slope:Math.acos(clamp(Math.abs(normal.z),0,1))/RAD};
  }

  function screen(x,y,z) {
    const q=toThree({x,y,z:z??zAt(x,y)}).project(camera),box=canvas.getBoundingClientRect();
    return {x:box.left+(q.x+1)*.5*box.width,y:box.top+(1-q.y)*.5*box.height,depth:q.z};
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
      const hit=pick(clientX,clientY);
      if(!hit)return null;
      const row=[...source.locations].reverse().find(row=>{
        const r=row?.rect;
        return r&&hit.x>=r.x&&hit.x<=r.x+r.width&&hit.y>=r.y&&hit.y<=r.y+r.height;
      });
      return row&&{id:row.id,kind:'location',x:hit.x,y:hit.y,z:hit.z};
    }
    const worldHit=pick(clientX,clientY);
    const limit=worldHit?raycaster.ray.origin.distanceTo(toThree(worldHit))+.08:Infinity;
    const group=layer==='units'?[actorsGroup,buildings]:[props];
    for(const hit of raycaster.intersectObjects(group,true)){
      if(hit.distance>limit)break;
      let id=hit.object.userData.objectIds?.[hit.instanceId];
      for(let parent=hit.object;parent&&!id;parent=parent.parent)id=parent.userData.unitId;
      const row=objectPoints.find(candidate=>candidate.id===id);
      if(row)return row;
    }
    let nearest=null,distance=Infinity;
    for(const row of objectPoints){
      const which=row.kind==='unit'||row.editorBuilding?'units':'doodads';
      if(layer!==which)continue;
      const p=screen(row.x,row.y,row.z);
      const top=screen(row.x,row.y,row.z+(row.kind==='unit'?1.4:.65));
      const qx=top.x-p.x,qy=top.y-p.y;
      const t=clamp(((clientX-p.x)*qx+(clientY-p.y)*qy)/(qx*qx+qy*qy||1),0,1);
      const d=Math.hypot(clientX-(p.x+t*qx),clientY-(p.y+t*qy));
      const threshold=Math.max(13,Math.min(32,(row.radius??.35)*wh/span));
      if(d<distance&&d<=threshold){nearest=row;distance=d;}
    }
    return nearest;
  }

  function put(target,at,offset=.035) { target.push(at.x,at.z+offset,at.y); }
  function segment(target,a,b) { put(target,a);put(target,b); }
  function draped(target,a,b) {
    const samples=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(packet.cte.grid.cellMeters*.5)));
    let previous={...a,z:Number.isFinite(a.z)?a.z:zAt(a.x,a.y)};
    for(let i=1;i<=samples;i++){
      const t=i/samples,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
      const z=Number.isFinite(a.z)&&Number.isFinite(b.z)?a.z+(b.z-a.z)*t:zAt(x,y);
      const next={x,y,z};segment(target,previous,next);previous=next;
    }
  }

  function rectangle(target,{x,y,width,height}) {
    const corners=[{x,y},{x:x+width,y},{x:x+width,y:y+height},{x,y:y+height}];
    for(let i=0;i<4;i++)draped(target,corners[i],corners[(i+1)%4]);
  }

  function circle(target,p,r) {
    const point=i=>({x:p.x+r*Math.cos(i*Math.PI/8),y:p.y+r*Math.sin(i*Math.PI/8),z:p.z});
    for(let i=0;i<16;i++)draped(target,point(i),point(i+1));
  }

  function buildGuides() {
    clear(guides);
    if(!cells||!settings.visible.terrain||!settings.grid&&!settings.walk&&!settings.heights)return;
    const edges=[],blocked=[];
    const {width,cellMeters,origin}=packet.cte.grid;
    const spacing=Math.max(1,Math.ceil(40/(cellMeters*wh/span)));
    for(const [index,cell] of cells){
      const [a,b,c]=cell.triangles[0],d=cell.triangles[1][2];
      if(settings.grid){
        const above=cells.get(index-width),left=cell.x>0?cells.get(index-1):null;
        if(a.z!==above?.triangles[1][2].z||b.z!==above?.triangles[0][2].z)segment(edges,a,b);
        if(a.z!==left?.triangles[0][1].z||d.z!==left?.triangles[0][2].z)segment(edges,d,a);
        segment(edges,b,c);segment(edges,c,d);
      }
      if(settings.walk||settings.heights){
        const x=origin[0]+(cell.x+.5)*cellMeters,y=origin[1]+(cell.y+.5)*cellMeters;
        const face=movement.surfaceAt(x,y);
        if(settings.walk&&!movement.canStand(face,.28))for(const tri of cell.triangles)for(const pt of tri)put(blocked,pt,.055);
        if(settings.heights&&face&&cell.x%spacing===0&&cell.y%spacing===0)
          label(guides,face.z.toFixed(1),{x,y,z:face.z+.16},color.grid,Math.max(.22,span/wh*17));
      }
    }
    tintFaces(guides,blocked,color.invalid,.22);
    lines(guides,edges,color.grid,.35);
  }

  function buildMarks() {
    clear(marks);
    const selected=new Set(overlay.selection?.ids??[]);
    const edges=[],problems=[],selection=[],teams={player:[],enemy:[],neutral:[]};
    if(settings.visible.locations)for(const row of source.locations){
      if(!row?.rect||![row.rect.x,row.rect.y,row.rect.width,row.rect.height].every(Number.isFinite))continue;
      rectangle(selected.has(row.id)?selection:edges,row.rect);
      const {x,y}=row.rect;
      label(marks,row.name||row.id,{x,y,z:zAt(x,y)+.26},selected.has(row.id)?color.selection:color.location,
        Math.max(.24,span/wh*19));
    }
    for(const row of objectPoints){
      const which=row.kind==='unit'||row.editorBuilding?'units':'doodads';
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
    if(settings.visible.doodads)for(const row of source.structures){
      if(row?.start&&row.end&&(row.invalid||invalid.has(row.id)||selected.has(row.id))){
        draped(invalid.has(row.id)?problems:selection,position(row.start),position(row.end));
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
    const tint=brush?.valid===false?color.invalid:color.brush;
    const footprint=(brush?.cells??[]).map(value=>Array.isArray(value)?{x:value[0],y:value[1]}:value)
      .filter(({x,y})=>x>=0&&x<width&&cells.has(y*width+x));
    const members=new Set(footprint.map(({x,y})=>cellKey(x,y)));
    for(const {x,y} of footprint){
      const cell=cells.get(y*width+x);
      const [a,b,c]=cell.triangles[0],d=cell.triangles[1][2];
      for(const tri of cell.triangles)for(const pt of tri)put(paint,pt,.045);
      if(!members.has(cellKey(x,y-1)))segment(border,a,b);
      if(!members.has(cellKey(x+1,y)))segment(border,b,c);
      if(!members.has(cellKey(x,y+1)))segment(border,c,d);
      if(!members.has(cellKey(x-1,y)))segment(border,d,a);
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
    if(redrawGuides){redrawGuides=false;buildGuides();}
    if(redrawMarks){redrawMarks=false;buildMarks();}
    if(redrawBrush){redrawBrush=false;buildBrush();updateGhost();}
    terrain.update(now/1000,true);
    renderer.render(scene,camera);
  }

  function setMap(nextSource,nextPacket) {
    const changedGrid=!packet||JSON.stringify(packet.cte.grid)!==JSON.stringify(nextPacket.cte.grid);
    const changedGeometry=!sameSurfaces(packet,nextPacket);
    source=nextSource;packet=nextPacket;
    map=cteRuntimeMap(packet);
    collision=packet.editorCollision??buildWorldCollision(packet);
    movement=packet.editorMovement??createCteMovement(packet,collision);
    if(changedGeometry){
      terrain?.dispose();
      const spatial=worldCoordinates(map,packet,collision);
      terrain=buildWorldTerrain(map,packet,landscape,art,spatial,materials);
      terrain.ready.then(schedule,onError);
      cells=cellGeometry(packet);
      const [left,top,right,bottom]=packet.bounds;
      let low=Infinity,high=-Infinity;
      for(const cell of cells.values())for(const tri of cell.triangles)for(const p of tri){
        low=Math.min(low,p.z);high=Math.max(high,p.z);
      }
      scope=Math.max(65,Math.hypot(right-left,bottom-top)+(high-low||0));
      updateCamera();
    }
    invalid=new Set((packet.diagnostics??[]).map(row=>row.id));
    objectPoints=[...packet.placements,...packet.draftPlacements??[]];
    for(const row of source.structures){
      const start=position(row?.start),end=position(row?.end);
      if(!start||!end)continue;
      const x=(start.x+end.x)/2,y=(start.y+end.y)/2;
      objectPoints.push({id:row.id,kind:'structure',x,y,z:zAt(x,y),radius:.5});
    }
    updateModels();
    useLook();
    if(changedGeometry||settings.walk)redrawGuides=true;
    redrawMarks=redrawBrush=true;
    if(changedGrid)fit();
    clearInterval(waterTimer);
    waterTimer=packet.surfaces.water?.length?setInterval(()=>{if(!document.hidden)schedule();},110):0;
    schedule();
  }

  function updateModels() {
    const normalized=cteRuntimeMap({...packet,placements:[...packet.placements,...packet.draftPlacements??[]]});
    normalized.objects=normalized.objects.filter(row=>row.width&&row.height);
    const stamp=JSON.stringify(normalized.objects.map(o=>[o.id,o.asset,o.x,o.y,o.width,o.height,
      o.cteAnchor.z,o.cteAnchor.rotation,o.cteAnchor.editorBuilding]));
    if(stamp!==propStamp){
      propStamp=stamp;
      const task=++propsTask;
      const pending=[props,buildings].map(async (to,i)=>{
        const group=new THREE.Group();
        const objects=normalized.objects.filter(o=>Number(Boolean(o.cteAnchor.editorBuilding))===i);
        const report=objects.length?await buildWorldProps({...normalized,objects},group,terrain,finish):null;
        return {to,group,report};
      });
      Promise.allSettled(pending).then(results=>{
        for(const [i,settled] of results.entries()){
          if(settled.status==='rejected'){
            if(task===propsTask)onError(settled.reason);
            continue;
          }
          const {to,group,report}=settled.value;
          if(disposed||task!==propsTask){report?.dispose();continue;}
          propReports[i]?.dispose();propReports[i]=report;
          to.clear();to.add(group);
        }
        schedule();
      });
    }

    const rows=objectPoints.filter(row=>row.kind==='unit');
    const task=++actorsTask;
    if(!rows.length){
      actorRenderer?.dispose();return;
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
    ghostReport?.dispose();ghostReport=null;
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
    const item=row?.kind==='doodad'&&Object.hasOwn(catalog,row.asset)?catalog[row.asset]:null;
    const scale=row?.scale??1,rotation=row?.rotation??0;
    const visual=row?.visual??(item?.rx?{
      width:item.width*scale,height:item.height*scale,anchor:item.anchor,modelAsset:item.art,
      ...(item.act1Model?{act1Model:{...item.act1Model,scale}}:{})
    }:null);
    const key=actor||visual?JSON.stringify([row.kind,row.asset,scale,rotation,visual]):null;
    const [ox,oy]=packet.cte.grid.origin;
    if(row)placedPreview.position.set(row.x-(actor?0:ox),row.z??zAt(row.x,row.y),row.y-(actor?0:oy));
    if(key===ghostKey){tintGhost();return;}
    ghostKey=key;
    const task=++ghostTask;
    dropGhost();
    if(!key)return;
    if(actor){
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
    }else{
      const preview={...row,id:'-preview',x:ox,y:oy,z:0,visual};
      const previewMap=cteRuntimeMap({...packet,placements:[preview]});
      const group=new THREE.Group();
      buildWorldProps(previewMap,group,terrain,finish).then(report=>{
        if(disposed||task!==ghostTask){report.dispose();return;}
        ghostReport=report;placedPreview.add(group);
        makeGhostTranslucent(group);schedule();
      },error=>{if(task===ghostTask)onError(error);});
    }
  }

  function changed(rescale=false) {
    updateCamera();
    if(rescale){
      if(settings.heights)redrawGuides=true;
      if(source?.locations.length)redrawMarks=true;
    }
    schedule();onChange();
  }

  function setOptions(next) {
    settings.visible={...settings.visible,...next.visible};
    const {visible,...rest}=next;
    Object.assign(settings,rest);
    landscape.visible=settings.visible.terrain;
    props.visible=settings.visible.doodads;buildings.visible=actorsGroup.visible=settings.visible.units;
    redrawGuides=redrawMarks=true;
    changed(true);
  }

  function setOverlay(next) {
    if('selection' in next){
      const key=JSON.stringify([[...next.selection?.ids??[]],next.selection?.rect]);
      if(key!==selectionKey){redrawMarks=true;selectionKey=key;}
    }
    Object.assign(overlay,next);
    const key=JSON.stringify([overlay.brush,overlay.connector,overlay.ghost]);
    if(key!==brushKey){redrawBrush=true;brushKey=key;}
    if(redrawMarks||redrawBrush)schedule();
  }

  function fit() {
    if(!packet)return;
    const [left,top,right,bottom]=packet.bounds,w=right-left,h=bottom-top;
    target.set((left+right)/2,0,(top+bottom)/2);
    target.y=zAt(target.x,target.z);
    if(settings.view==='isometric'){
      span=Math.max((w+h)/Math.SQRT2*(wh/ww),(w+h)/(2*Math.SQRT2))*1.21;
    }else if(settings.view==='game'){
      span=Math.max(w*wh/ww,h*.82)*1.35;
    }else span=Math.max(w*wh/ww,h)*1.12;
    changed(true);
  }

  function focus(x,y) {
    target.set(x,zAt(x,y),y);changed();
  }

  function pan(dx,dy) {
    const rect=canvas.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const a=planePoint(x,y),b=planePoint(x+dx,y+dy);
    if(!a||!b)return;
    target.add(a.sub(b));changed();
  }

  function orbit(dx,dy) {
    if(settings.view!=='orbit'){
      yaw=settings.view==='game'?0:Math.PI/4;
      pitch=settings.view==='top'?84*RAD:settings.view==='game'?44*RAD:30*RAD;
      settings.view='orbit';
    }
    yaw-=dx*.007;
    pitch=clamp(pitch+dy*.006,12*RAD,87*RAD);
    changed();
  }

  function zoom(deltaY,x,y) {
    const hit=pick(x,y),level=hit?.z??target.y;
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
    actorRenderer?.dispose();for(const report of propReports)report?.dispose();
    dropGhost();terrain?.dispose();materials.dispose();
    for(const group of [guides,marks,brushLayer,placedPreview])clear(group);
    renderer.dispose();
  }
  return {setMap,setOptions,pick,pickObject,setOverlay,pan,orbit,zoom,focus,fit,bounds,screen,dispose};
}
