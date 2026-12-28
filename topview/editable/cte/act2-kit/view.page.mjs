// The real terrain, props, light and film of the game around one compiled
// packet, without the battle. Opened only by view.mjs.
import {THREE} from '../../../characters/world-api.mjs';
import {cteRuntimeMap} from '../../../src/cte/map.mjs';
import {buildWorldCollision} from '../../../src/world3d-collision.mjs';
import {worldCoordinates} from '../../../src/world3d-coordinates.mjs';
import {buildWorldTerrain} from '../../../src/world3d-terrain.mjs';
import {buildWorldProps} from '../../../src/world3d-props.mjs';
import {createWorldSky,prepareForestCanopy} from '../../../src/world3d-sky.mjs';
import {worldLight} from '../../../src/world3d-light.mjs';
import {terrainArt} from '../../../src/world3d-surface-art.mjs';
import {objectArt} from '../../../src/world3d-object-art.mjs';
import * as cut from '../../../src/world3d-camera-cutaway.mjs';
import {createLand} from '../../../src/world3d-land.mjs';
import * as rebirthModule from '../../../src/rebirth/index.mjs';
import {tacticalEye} from './lens.mjs';

const rad=Math.PI/180;
let scene;

export async function open(look,flags={}){
  const packet=await (await fetch('/packet.json')).json();
  // A scratch map may borrow the look of a registered field or of one profile.
  if(look&&/-(cte\d+|g\d+)$|^practice/.test(look))packet.cte.mapId=look;
  else if(look)rebirthModule.fields?.set?.(packet.cte.mapId,look);
  const collision=buildWorldCollision(packet),map=cteRuntimeMap(packet);
  const world=new THREE.Scene(),landscape=new THREE.Group(),props=new THREE.Group(),dynamic=new THREE.Group();
  world.add(landscape,props,dynamic);
  const art=terrainArt(new URLSearchParams()),finish=objectArt(new URLSearchParams());
  const rebirth=await rebirthModule.openRebirth(packet);
  const spatial=Object.assign(worldCoordinates(map,packet,collision),{collision});
  const terrain=buildWorldTerrain(map,packet,landscape,art,spatial,undefined,dynamic,rebirth?.terrain);
  const [report,,canopy]=await Promise.all([
    buildWorldProps(map,props,terrain,finish,null,{shadows:true,animatedMounts:true,dynamicGroup:dynamic,artSet:rebirth?.props}),
    terrain.ready,prepareForestCanopy()]);
  const cutaway=cut.createCameraCutaway({clean:!!rebirth,land:createLand(packet,cut.earthen)}),roles=new Map(),materials=new Set();
  const openable=new Set(['water','cteDeck','caveDeckTimber','caveDeckStone','bridgeSupport']);
  landscape.traverse(o=>{
    if(!o.isMesh)return;
    if(o.userData.terrain!=='water'&&o.material.isMeshStandardMaterial)materials.add(o.material);
    if(o.userData.terrain&&!openable.has(o.userData.terrain))roles.set(o.material,o.userData.terrain==='bodyRock'?'rock':'earth');
  });
  if(cutaway.solid)world.add(cutaway.solid);
  report.installCutaway?.(cutaway.install);
  const depth=rebirth?.terrain.prepass(landscape,cutaway,roles);
  for(const m of materials)if(!depth?.has(m))cutaway.install(m,roles.get(m));
  const canvas=document.createElement('canvas');document.body.append(canvas);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:!rebirth,preserveDrawingBuffer:true,alpha:true});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const sky=rebirth?rebirth.sky(world):createWorldSky(world,map.meta.stage,packet,
    terrain.ground.find(m=>['grass','cteGround'].includes(m.userData.terrain)),art,canopy,terrain.textures);
  const lighting=worldLight(world,renderer,landscape,props,null,true,null,
    packet.environment?.look==='cave'?'cave':null,packet.placements,packet.environmentZones??[],packet.environment?.airReach,rebirth);
  scene={flags,packet,collision,map,world,renderer,canvas,rebirth,terrain,report,cutaway,sky,lighting,dynamic};
  return {rebirth:!!rebirth,mapId:packet.cte.mapId,triangles:collision.stats.triangles};
}

// A 1.72 m figure for scale, never the hero's own model.
function figure(at,color=0x6f7482){
  const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color,roughness:.85});
  const part=(geometry,y,x=0)=>{const o=new THREE.Mesh(geometry,m);o.position.set(x,y,0);o.castShadow=o.receiveShadow=true;g.add(o);};
  part(new THREE.CapsuleGeometry(.075,.62,4,10),.40,-.1);part(new THREE.CapsuleGeometry(.075,.62,4,10),.40,.1);
  part(new THREE.CapsuleGeometry(.17,.44,6,14),1.06);part(new THREE.SphereGeometry(.115,16,12),1.60);
  g.position.set(at.x,at.z,at.y);scene.world.add(g);g.userData.figure=true;
}

/** Places the lens as the game's first tactical frame does, or freely. */
export function shoot({at,z,surfaceId,mode='tactical',yaw=0,pitch,zoom=1,eye,target,fov,w=960,h=600,figures=true,crowd=[],time=4,late,stat}){
  const {collision,renderer,lighting,cutaway,packet,terrain,report,sky,world,rebirth}=scene;
  for(const o of [...world.children])if(o.userData.figure)world.remove(o);
  const support=(x,y,ceiling=Infinity,id)=>collision.support(x,y,ceiling,f=>f.landable&&(!id||f.surfaceId===id));
  const floor=at&&support(at[0],at[1],Number.isFinite(z)?z+1.2:Infinity,surfaceId);
  const foot=at&&{x:at[0],y:at[1],z:Number.isFinite(z)?z:floor?.z??0};
  if(figures&&foot)figure(foot);
  for(const [x,y,cz,id] of crowd){const s=support(x,y,Number.isFinite(cz)?cz+1.2:Infinity,id);if(s)figure({x,y,z:s.z},0x7b6452);}
  const lens=new THREE.PerspectiveCamera(fov??(mode==='tactical'?38:50),w/h,.08,260),note={};
  let focus=null;
  if(mode==='tactical'){
    const shot=tacticalEye(collision,foot,{yaw,pitch,distance:(h>=w?23:16.3)/zoom});
    focus=new THREE.Vector3(shot.focus.x,shot.focus.z,shot.focus.y);
    lens.position.set(shot.eye.x,shot.eye.z,shot.eye.y);lens.lookAt(focus);
    Object.assign(note,{pitch:shot.pitch,hidden:shot.hidden});
  }else if(eye){
    lens.position.set(eye[0],eye[2],eye[1]);lens.lookAt(target[0],target[2],target[1]);
  }else{ // eye level, just behind the shoulder
    const turn=yaw*rad,p=(pitch??4)*rad,back=mode==='far'?9:3.4,side=.5;
    const head={x:foot.x+Math.cos(turn)*side,y:foot.y-Math.sin(turn)*side,z:foot.z+1.75},behind={x:head.x+Math.sin(turn)*back,y:head.y+Math.cos(turn)*back,z:head.z-.2+back*Math.sin(p)};
    const t=Math.max(0,(collision.sweep(head,behind,.2,cut.structuralTerrain)?.t??1.01)-.01);
    lens.position.set(head.x+(behind.x-head.x)*t,head.z+(behind.z-head.z)*t,head.y+(behind.y-head.y)*t);
    lens.lookAt(foot.x-Math.sin(turn)*20,foot.z+1.5-20*Math.tan(p),foot.y-Math.cos(turn)*20);
  }
  lens.updateProjectionMatrix();lens.updateMatrixWorld();
  // stat: what the picture is spent on, by name, in triangles.
  const spent=new Map(),direct=renderer.renderBufferDirect;
  if(stat)renderer.renderBufferDirect=(camera,view,geometry,material,object,group)=>{
    const n=(group?Math.min(group.count,geometry.drawRange.count):geometry.index?.count??geometry.attributes.position.count)/3*(object.isInstancedMesh?object.count:geometry.isInstancedBufferGeometry?geometry.instanceCount:1);
    let name='';for(let o=object;o&&name.length<60;o=o.parent)if(o.name)name+=o.name+' < ';spent.set(name||material.type,(spent.get(name||material.type)??0)+Math.round(n));direct.call(renderer,camera,view,geometry,material,object,group);};
  renderer.setPixelRatio(1);renderer.setSize(w,h,false);
  if(rebirth&&Number.isFinite(late))rebirth.late=late;
  const target3=focus&&foot?cut.tacticalCutawayTarget(collision,lens.position,foot,1.72,.3,rebirth?.props.veiled):null;
  cutaway.update(lens.position,target3,1,0,1,true);
  cutaway.look(lens,focus?{floor:foot.z,depth:lens.position.distanceTo(focus),hidden:note.hidden}:null,1,true);
  if(focus)cutaway.solid?.userData.follow(focus,200);
  report.updateCamera?.(lens,h);
  terrain.update(time,false);
  world.updateMatrixWorld(true);
  // A chapter's light follows the place in view.
  const seen=foot??(eye&&{x:eye[0],y:eye[1],z:eye[2]})??{x:0,y:0,z:0};
  const battle={honroStage:packet.campaign?.stage??0,units:[{id:'p-archer',hpx:{position:{x:seen.x,y:seen.y,z:seen.z}}}],round:1,honroJourney:{steps:{},flags:scene.flags,holds:{},seen:{}}};
  rebirth?.pass?.update(battle,0,lens);
  const stub={reducedMotion:{matches:false},actors3d:{entries:new Map()}};
  const paint=()=>lighting.render(lens,new Map(),null,stub,battle,sky,time,undefined,0,focus);
  // The light follows the place: only a first picture needs a second pass.
  paint();if(!scene.drawn)paint();scene.drawn=true;
  renderer.renderBufferDirect=direct;
  return {...note,...(stat&&{spent:[...spent].sort((a,b)=>b[1]-a[1]).slice(0,+stat>1?+stat:14)}),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError()};
}
globalThis.kitView={open,shoot};
