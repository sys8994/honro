// 〈마중〉 촬영장. 게임의 지형·소품·하늘·광원·필름을 그대로 열고, 전투 대신 배우와
// 카메라와 시간만 직접 다룬다. 게임 파일은 읽기만 한다.
import {THREE} from '../../topview/characters/world-api.mjs';
import {cteRuntimeMap} from '../../topview/src/cte/map.mjs';
import {buildWorldCollision} from '../../topview/src/world3d-collision.mjs';
import {worldCoordinates} from '../../topview/src/world3d-coordinates.mjs';
import {buildWorldTerrain} from '../../topview/src/world3d-terrain.mjs';
import {buildWorldProps} from '../../topview/src/world3d-props.mjs';
import {prepareForestCanopy} from '../../topview/src/world3d-sky.mjs';
import {worldLight} from '../../topview/src/world3d-light.mjs';
import {terrainArt} from '../../topview/src/world3d-surface-art.mjs';
import {objectArt} from '../../topview/src/world3d-object-art.mjs';
import {createCameraCutaway,earthen} from '../../topview/src/world3d-camera-cutaway.mjs';
import {createLand} from '../../topview/src/world3d-land.mjs';
import {openRebirth} from '../../topview/src/rebirth/index.mjs';
import {rebirthCast} from '../../topview/src/rebirth/people.mjs';
import {BeastBreath} from '../../topview/src/rebirth/m1/beasts.mjs';
import {loadWorldActors} from '../../topview/src/world3d-actors.mjs';
import {seoloAimWeight,seoloDrawPose,seoloHoldPhase} from '../../topview/src/seolo-launch.mjs';
import {createLensPass} from './lens-pass.mjs';
import {placeWrist} from '../../topview/src/cutscene-poses.mjs';
import {createEffects} from './effects.mjs';
import {createCrowd} from './crowd.mjs';

const {clamp,lerp,smoothstep:smooth}=THREE.MathUtils,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export {THREE,V,clamp,lerp,smooth};

export async function openStage({cast=[],crowd=false}={}){
  const packet=await (await fetch('/packet.json')).json();
  const collision=buildWorldCollision(packet),map=cteRuntimeMap(packet);
  const world=new THREE.Scene(),landscape=new THREE.Group(),props=new THREE.Group(),dynamic=new THREE.Group(),players=new THREE.Group();
  world.add(landscape,props,dynamic,players);
  const art=terrainArt(new URLSearchParams()),finish=objectArt(new URLSearchParams());
  const rebirth=await openRebirth(packet);
  const spatial=Object.assign(worldCoordinates(map,packet,collision),{collision});
  const terrain=buildWorldTerrain(map,packet,landscape,art,spatial,undefined,dynamic,rebirth.terrain);
  const [report,,canopy,library]=await Promise.all([
    buildWorldProps(map,props,terrain,finish,null,{shadows:true,animatedMounts:true,dynamicGroup:dynamic,artSet:rebirth.props}),
    terrain.ready,prepareForestCanopy(),
    loadWorldActors(new URL('/topview/',location.href),finish,[...new Set(cast)],new Set(Object.keys(rebirthCast)))]);
  const cutaway=createCameraCutaway({clean:true,land:createLand(packet,earthen)}),roles=new Map(),materials=new Set();
  const openable=new Set(['water','cteDeck','caveDeckTimber','caveDeckStone','bridgeSupport']);
  landscape.traverse(o=>{
    if(!o.isMesh)return;
    if(o.userData.terrain!=='water'&&o.material.isMeshStandardMaterial)materials.add(o.material);
    if(o.userData.terrain&&!openable.has(o.userData.terrain))roles.set(o.material,o.userData.terrain==='bodyRock'?'rock':'earth');
  });
  if(cutaway.solid)world.add(cutaway.solid);
  report.installCutaway?.(cutaway.install);
  const depth=rebirth.terrain.prepass(landscape,cutaway,roles);
  for(const m of materials)if(!depth?.has(m))cutaway.install(m,roles.get(m));
  const canvas=document.createElement('canvas');document.body.append(canvas);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,alpha:false});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(1);
  const sky=rebirth.sky(world);

  // 이 필름의 시각: inn 계열은 mood(1 숯불 · 2 밤 · 3 산정), 막1-10은 minutes(1380 밤 → 1785 새벽).
  const film={mood:null,minutes:null,exposure:1,saturation:1,contrast:0,bloom:1,vignette:0,fog:1};
  const attach=rebirth.attach;let attached=null;
  rebirth.attach=(...args)=>{
    attached=attach.apply(rebirth,args);
    const apply=attached.apply,render=attached.pipeline.render;
    attached.climb=()=>film.mood!==null?film.mood-1:(film.minutes??0)*1e-7;
    attached.apply=(arrival,parts,minutes,weather)=>apply(film.mood??1,parts,film.minutes??minutes,weather);
    attached.pipeline.render=function(...a){
      const {grade,compose}=attached.pipeline;if(film.fog!==1&&compose.fogShape){compose.fogShape.value.x*=film.fog;compose.fogShape.value.w*=film.fog;}
      const keep=[grade.exposure.value,grade.saturation.value,grade.contrast.value,grade.vignette.value,grade.bloomGain.value];
      grade.exposure.value*=film.exposure;grade.saturation.value*=film.saturation;grade.contrast.value+=film.contrast;
      grade.vignette.value+=film.vignette;grade.bloomGain.value*=film.bloom;
      try{return render.apply(this,a);}finally{[grade.exposure.value,grade.saturation.value,grade.contrast.value,grade.vignette.value,grade.bloomGain.value]=keep;}
    };
    return attached;
  };
  const lighting=worldLight(world,renderer,landscape,props,null,true,null,null,packet.placements,packet.environmentZones??[],packet.environment?.airReach,rebirth);

  const actors=library.create(players,terrain,spatial,rebirth.kit);
  const breath=new BeastBreath(players);
  const stub={reducedMotion:{matches:false},actors3d:actors,cutscene:null};
  // 실용광(등불)은 PointLight, 얼굴을 살리는 조명은 SpotLight: 앞의 것만 밤공기에 빛무리를 남긴다.
  const lamp=new THREE.PointLight(0xffa04a,0,14,1.6);
  const spots=[0,1].map(()=>{const s=new THREE.SpotLight(0xffffff,0,60,.5,.9,1.2);world.add(s,s.target);return s;});
  world.add(lamp);
  const effects=createEffects(world,{actors,collision,spatial});
  const lens=new THREE.PerspectiveCamera(35,2.39,.08,1400);
  const post=createLensPass(renderer);

  const [bx0,by0,bx1,by1]=packet.bounds,ground=rebirth.ground;
  const floor=(x,y,ceiling=Infinity)=>(x>bx0&&x<bx1&&y>by0&&y<by1?collision.support(x,y,ceiling,f=>f.landable)?.z:undefined)??ground.height(x,y);
  const stage={packet,THREE,world,renderer,canvas,collision,rebirth,terrain,report,cutaway,sky,lighting,actors,breath,lamp,spots,effects,lens,post,film,floor,ground,
    flags:{},battle:null,time:0,focus:null,aperture:0,cam:{},
    battleFor(at){
      // 광원 정본이 읽는 최소한의 전투 모양. 규칙은 돌지 않는다.
      stage.battle??={honroStage:packet.campaign?.stage??0,honroState:{},honroMarkers:[],round:1,phase:'story',
        units:[{id:'p-archer',hpx:{position:{x:0,y:0,z:0}}}],honroJourney:{steps:{},flags:stage.flags,holds:{},seen:{}}};
      Object.assign(stage.battle.units[0].hpx.position,{x:at.x,y:at.z,z:at.y});
      return stage.battle;
    },
    // ---- 배우 -------------------------------------------------------------
    actor(id,kind){
      const entry=actors.entries.get(id)??actors.createEntry({id},kind,packet.campaign?.stage??0);
      entry.unit??={id,dead:false,awake:true};
      return entry;
    },
    // 땅 위 [x,y]에 세우고 yaw(라디안, 0=남쪽)로 돌린다.
    place(entry,x,y,yaw,{lift=0,z,scale=1,smoothGround=.3}={}){
      let h=z;
      if(h===undefined){h=0;let n=0;for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){h+=floor(x+a*smoothGround,y+b*smoothGround);n++;}h=h/n*.4+floor(x,y)*.6;}
      entry.root.position.set(x,h+lift,y);entry.root.rotation.set(0,yaw,0);entry.root.scale.setScalar(scale);entry.root.updateMatrixWorld(true);
      return entry;
    },
    pose(entry,clip,phase,extra={},layers={}){
      const {blend,upper,active=true,...more}=extra;
      actors.setPose(entry,{clip,phase,active,blend,upper,...more},stage.time,layers);
      if(entry.beast){
        const u=entry.unit;
        entry.beast.attend(entry,stage.time,{aware:layers.look!==null,on:layers.look??undefined,high:layers.high??.4,dt:stage.dt,clip});
        entry.beast.pose(entry,stage.time,{clip,phase});
        entry.beast.update(entry,u,{time:stage.time,dt:stage.dt,camera:stage.lens,height:canvas.height,clip,phase,acting:layers.acting??'scene',breath:layers.breath===false?null:breath});
        if(layers.eyes!==undefined)entry.beast.light(layers.eyes);
      }
      return entry;
    },
    // 활: draw 0..1 들어올림→만작, loose 놓은 뒤의 초.
    bow(entry,axis,draw,loose=null,face){
      entry.seoloLaunchAxis=axis;
      if(loose===null){
        const holding=draw>=1,phase=holding?seoloHoldPhase:draw;
        const subject={clip:holding?'Hold':'Draw',phase,...seoloDrawPose(draw)};
        const {clip,...rest}=subject;
        return stage.pose(entry,clip,rest.phase,rest,{aim:{axis,weight:seoloAimWeight(draw),fold:0,pull:smooth(draw,.60,1),release:null,
          carry:!holding&&draw>0&&draw<.53,showArrow:draw>=.14},face});
      }
      const R=.3333,C=.4166;
      if(loose<R)return stage.pose(entry,'Release',loose/R,{},{aim:{axis,weight:1-.45*smooth(loose/R,.18,1),pull:1,release:loose/R,showArrow:false},face});
      const p=Math.min(1,(loose-R)/(C*2.4));
      return p<1?stage.pose(entry,'Recover',p,{},{aim:{axis,weight:.55*(1-smooth(p,0,.87)),pull:0,release:1,showArrow:false},face}):
        stage.pose(entry,'Idle',(loose*.5)%1,{},{face});
    },
    // 손을 세계의 한 점으로 가져간다(노인이 등을 켜는 손).
    reach(entry,side,to,weight=1){
      const b=n=>limb(entry,n+'_'+side),arm=b('upperarm'),elbow=b('lowerarm'),hand=b('hand');if(!arm||!hand||weight<=0)return;
      const at=hand.getWorldPosition(V());placeWrist(arm,elbow,hand,at.lerp(to,weight));entry.root.updateMatrixWorld(true);
    },
    bone(entry,name){return limb(entry,name)?.getWorldPosition(V())??entry.root.position.clone().add(V(0,1,0));},
    turnBone(entry,name,axis,angle){
      const n=limb(entry,name);if(!n)return;const q=new THREE.Quaternion().setFromAxisAngle(axis,angle),p=n.parent.getWorldQuaternion(new THREE.Quaternion());
      n.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p));n.updateMatrixWorld(true);
    },
    // 두 눈의 자리와 앞을 보는 방향.
    eyes(entry){
      const part=entry.beast?.eye;if(!part)return [];
      if(!entry.eyeRows){const p=part.geometry.attributes.position;let a=0,b=0;for(let i=1;i<p.count;i++){if(p.getX(i)>p.getX(a))a=i;if(p.getX(i)<p.getX(b))b=i;}entry.eyeRows=[a,b];}
      part.updateWorldMatrix(true,false);part.skeleton?.update();
      return entry.eyeRows.map(i=>{const v=V();part.getVertexPosition(i,v);return v.applyMatrix4(part.matrixWorld);});
    },
    hide(id){const e=actors.entries.get(id);if(e)e.root.visible=false;},
    // ---- 카메라 -----------------------------------------------------------
    camera(eye,target,{fov=32,roll=0,focus,aperture=0}={}){
      lens.fov=fov;lens.near=.05;lens.position.copy(eye);lens.up.set(0,1,0);lens.lookAt(target);if(roll)lens.rotateZ(roll);
      lens.updateProjectionMatrix();lens.updateMatrixWorld();
      stage.focus=focus??eye.distanceTo(target);stage.aperture=aperture;
    },
    // 규칙 없이 세계만 한 걸음 흐른다.
    ripple(x,y,k){globalThis.majungYard?.mere.stir(x,y,k);},
    // 0 온전한 줄 → 1 나무 쪽으로 다 감긴 줄
    cords(gone){for(let g=0;g<8;g++)globalThis.majungYard?.cords?.pull(g,{length:1-gone});},
    advance(dt){
      stage.dt=dt;stage.time+=dt;
      const app={scene:stub,camera:lens},b=stage.battleFor(stage.seen??lens.position);
      rebirth.pass?.update(b,dt,lens,app,false);
      breath.update(stage.time,canvas.height);
      effects.update(stage.time,dt,lens,canvas.height);
    },
    resize(w,h){if(canvas.width!==w||canvas.height!==h){renderer.setSize(w,h,false);lens.aspect=w/h;}},
    paint({cut=false}={}){
      cutaway.update(lens.position,null,1,0,1,true);
      cutaway.look(lens,null,1,true);
      report.updateCamera?.(lens,canvas.height);
      terrain.update(stage.time,false);
      world.updateMatrixWorld(true);
      const at=stage.seen??lens.position,b=stage.battleFor(at);
      const go=()=>lighting.render(lens,new Map(),null,stub,b,sky,stage.time,undefined,0,null);
      go();if(cut){go();post.cut();}
      post.render(lens,attached.pipeline,{focus:stage.focus,aperture:stage.aperture,shutter:stage.shutter??0,fade:stage.fade??1,flash:stage.flash??0,track:stage.track});
      return {triangles:renderer.info.render.triangles,error:renderer.getContext().getError()};
    },
  };
  if(crowd)stage.crowd=await createCrowd(world);
  return stage;
}

// 마을 사람들의 뼈는 이름이 다르다.
const LIMB={upperarm:'arm',lowerarm:'fore',hand:'hand'};
function limb(entry,name){const [part,side]=name.split('_');return entry.rig.getObjectByName(name)??(side&&LIMB[part]?entry.rig.getObjectByName(LIMB[part]+side.toUpperCase()):undefined);}
