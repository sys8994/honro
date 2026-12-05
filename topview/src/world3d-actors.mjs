import {sampleCutsceneActor} from './cutscene-director.mjs';
import {anchorSeoloDraw,guideSeoloRecovery,poseSeoloLowReady,seoloCanCarryLow,restoreCutscenePose,setCutscenePose,steadyWalk} from './cutscene-poses.mjs';
import {footContact} from './ui2-rest-audio.mjs';
import {THREE,GLTFLoader,cloneSkeleton,MeshoptDecoder} from '../characters/world-api.mjs';
import {ActorMotion,kindOf,playable,visualHeading} from './character-motion.mjs';
import {actorBody} from './body.mjs';
import {center} from './terrain.mjs';
import {actorFinish} from './world3d-object-art.mjs';
import {poseSeoloAim,restoreSeoloAim,seoloAimDirection,seoloLaunchAnchor,seoloLaunchDirection} from './seolo-archery.mjs';
import {seoloAimWeight,seoloDrawPhase} from './seolo-launch.mjs';
import {applySeoloFootContact,restoreSeoloFootContact} from './seolo-foot-contact.mjs';

const pixelsPerMetre=40;
const chapterModels=['seolo','damheo','hwigyeom','sodan','hound','boar','stag','crow','bat','ghost','woodcutter'];
const campaignModels={
  'npc-woodcutter':'woodcutter','ally-bokman':'woodcutter','ally-baeksan':'baeksan',
  'npc-yeonsil':'yeonsil','npc-damheo':'damheo','npc-hwigyeom':'hwigyeom',
  'npc-chunrye':'village_healer','resident-1':'woodcutter','resident-2':'village_woman','resident-3':'woodcutter',
  'ally-ropeguard':'hwigyeom','npc-sodan':'sodan',
  objective:'empty_bier',ledger:'binding'
};
const staticModels=new Set(['refuge_gate','field_stretcher','binding_wood','binding_post','funeral_bier']);
export function modelKind(unit,battle){
  if(battle.tvCteEditorTest&&unit.tvCteActorModel)return unit.tvCteActorModel;
  if((battle.tvMap3||battle.tvCteCampaign)&&battle.honroStage===5&&unit.id==='cliff-cleat')return 'binding_wood';
  if((battle.tvMap3||battle.tvCteCampaign)&&battle.honroStage===8&&unit.id.startsWith('bier-knot-'))return 'binding_post';
  if((battle.tvMap3||battle.tvCteCampaign)&&battle.honroStage===10&&unit.id==='sodan-binding')return 'binding_wood';
  if((battle.tvMap3||battle.tvCteCampaign)&&battle.honroStage===10&&unit.id==='boss')return 'sodan';
  if(unit.id==='objective'&&(battle.tvMap3||battle.tvCteCampaign)){
    if(battle.honroStage===2)return 'funeral_bier';
    if(battle.honroStage===4)return 'refuge_gate';
    if(battle.honroStage===6)return 'field_stretcher';
  }
  return campaignModels[unit.id]??kindOf(unit);
}
const loop=name=>name==='Idle'||name==='Walk'||name==='Run'||name==='AirLoop';
const aimDrawStart={seolo:.61,damheo:.80,hwigyeom:.80,sodan:.80};
const chargeTicks=12,chargeAxis=new THREE.Vector3(0,0,1),fullChargeColor=new THREE.Color('#fff3c5');

function modelSkinOrder(scene){
  const skins=[];
  scene.traverse(part=>{if(part.isSkinnedMesh)skins.push(part.skeleton);});
  return skins;
}

function chargeIndicator(){
  const vertices=[];
  for(let i=0;i<chargeTicks;i++){
    const start=i*Math.PI*2/chargeTicks;
    for(const angle of [start,start+Math.PI*1.35/chargeTicks])vertices.push(Math.sin(angle)*.30,Math.cos(angle)*.30,0);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  const ring=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));
  ring.name='aim3d-charge';
  return ring;
}

export async function loadWorldActors(base, art, initialModels=chapterModels, stage){
  const assets=new URL('assets/characters3d/',base);
  const response=await fetch(new URL('manifest.json',assets),{cache:'no-cache'});
  if(!response.ok)throw Error('3D world character manifest '+response.status);
  const manifest=await response.json();
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), models=new Map(), pending=new Map();
  function load(kind){
    if(pending.has(kind))return pending.get(kind);
    const root=staticModels.has(kind)?new URL('assets/world3d/act1/',base):assets;
    const resource=new URL((kind==='funeral_bier'?'funeral-bier':kind)+'.glb',root);
    if(kind==='seolo'&&manifest.seolo?.glbSha256)resource.searchParams.set('v',manifest.seolo.glbSha256.slice(0,12));
    const task=loader.loadAsync(resource.href).then(model=>{
      if(art?.finish)actorFinish(model.scene,kind);
      if(staticModels.has(kind)){
        model.animations=[new THREE.AnimationClip('Idle',1,[])];
        manifest[kind]={clips:{Idle:1}};
      }
      model.clips=new Map(model.animations.map(clip=>[clip.name,clip]));
      if(kind==='woodcutter'){
        manifest[kind]={clips:Object.fromEntries(model.animations.map(clip=>[clip.name,clip.duration])),strideM:.45};
      }
      if(!model.clips.has('Idle'))throw Error('Missing Idle in world actor '+kind);
      for(const [name,duration] of Object.entries(manifest[kind].clips)){
        if(Math.abs((model.clips.get(name)?.duration??0)-duration)>1e-4)throw Error(`${kind}/${name} length drifted`);
      }
      models.set(kind,model);
      return model;
    }).catch(error=>{
      pending.delete(kind);throw error;
    });
    pending.set(kind,task);
    return task;
  }
  const guests=stage===2?['funeral_bier','baeksan','yeonsil']:stage===4?['refuge_gate','village_healer']:stage===7?['village_woman']:[];
  await Promise.all([...initialModels,...guests].map(load));
  return {ensure:load,create:(group,terrain,projection)=>new WorldActors(manifest,models,load,group,terrain,projection)};
}

class WorldActors extends ActorMotion {
  constructor(manifest,models,load,group,terrain,projection){
    super(manifest);
    Object.assign(this,{models,load,group,terrain,projection});
    this.entries=new Map();
    this.visible=new Map();
    this.departures=new Map();
    this.pending=new Set();
    this.feedbackMaterials={hurt:new Map(),forecast:new Map(),hover:new Map(),selected:new Map()};
    this.point=new THREE.Vector3();
    this.chargeDirection=new THREE.Vector3();
    this.frustum=new THREE.Frustum();
    this.viewProjection=new THREE.Matrix4();
    this.cullBounds=new THREE.Box3();
    this.bodyMotion={};
    this.motionWorld={};
  }

  createEntry(unit,kind){
    const model=this.models.get(kind);
    const root=new THREE.Group();
    const rig=cloneSkeleton(model.scene);
    const meshes=[];
    const sourceSkins=kind==='seolo'?(model.seoloSkinOrder??=modelSkinOrder(model.scene)):null;
    const actorSkins=sourceSkins&&new Map();
    let skinIndex=0;
    rig.traverse(part=>{
      if(!part.isMesh)return;
      if(part.isSkinnedMesh){
        part.frustumCulled=false;
        const source=sourceSkins?.[skinIndex++];
        if(source){
          const pose=actorSkins.get(source),skin=part.skeleton;
          if(!pose)actorSkins.set(source,skin);
          else if(pose!==skin&&pose.bones.length===skin.bones.length&&pose.bones.every((bone,i)=>bone===skin.bones[i])){
            // SkeletonUtils clones every primitive. Same source skin and
            // mapped bones can share one pose texture within this actor.
            skin.dispose();
            part.skeleton=pose;
          }
        }
      }
      meshes.push({part,material:part.material});
    });
    root.add(rig);
    root.name='actor:'+unit.id;
    root.userData.unitId=unit.id;
    this.group.add(root);
    const entry={root,kind,meshes,mixer:new THREE.AnimationMixer(rig),rig,model,
      foot:new THREE.Vector3(),pickBounds:new THREE.Box3(),stagger:[...unit.id].reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0)/997};
    if(this.manifest[kind].archery?.version===1){
      entry.poseNodes=[];
      entry.heldArrowMesh=rig.getObjectByName('SeoloArrow');
      rig.traverse(node=>{if(node.isBone)entry.poseNodes.push(node);});
    }
    this.entries.set(unit.id,entry);
    return entry;
  }

  remove(id,entry){
    entry.root.removeFromParent();
    this.restorePose(entry);
    entry.mixer.stopAllAction();
    entry.mixer.uncacheRoot(entry.rig);
    const skins=new Set(entry.meshes.map(({part})=>part.skeleton).filter(Boolean));
    for(const skin of skins)skin.dispose();
    this.entries.delete(id);
    this.playerState.delete(id);
  }

  dispose(){
    for(const [id,entry] of this.entries)this.remove(id,entry);
    for(const variants of Object.values(this.feedbackMaterials)){
      for(const material of variants.values())material.dispose();
      variants.clear();
    }
    this.visible.clear();
    this.departures.clear();
    if(this.chargeIndicator){
      this.chargeIndicator.removeFromParent();
      this.chargeIndicator.geometry.dispose();this.chargeIndicator.material.dispose();
      this.chargeIndicator=null;
    }
  }

  restorePose(entry){
    // A displayed frame adds foot contact before the acting/aim layer.
    // Restore its sampled animation before the mixer can skip unchanged tracks.
    restoreSeoloAim(entry);
    restoreCutscenePose(entry);
    restoreSeoloFootContact(entry);
    if(entry.poseRestore){
      for(const [node,p,q,s] of entry.poseRestore){node.position.copy(p);node.quaternion.copy(q);node.scale.copy(s);}
      entry.poseRestore=null;
    }
  }

  setPose(entry,subject,seconds,receivesAim=false){
    const clip=entry.model.clips.get(subject.poseClip??subject.clip)??entry.model.clips.get('Idle');
    const swapped=entry.clip!==clip;
    if(entry.poseNodes&&swapped&&entry.sample?.sampledAt>=seconds-.25){
      // When both clips use the same overlay, blend its base and solve once.
      // Otherwise carry the displayed pose through the transition.
      if(receivesAim)restoreSeoloAim(entry);
      if(subject.lowReady&&entry.lowReadyApplied)restoreCutscenePose(entry);
      const from=entry.poseNodes.map(node=>[node,node.position.clone(),node.quaternion.clone(),node.scale.clone()]);
      const impact=subject.physical&&(clip.name==='JumpStart'||clip.name==='LandSoft'||clip.name==='LandHard');
      const duration=impact?.045:clip.name==='Release'?.06:clip.name==='Hurt'||clip.name==='Death'?.08:.13;
      entry.poseTransition={from,at:seconds,duration};
    }
    this.restorePose(entry);
    if(entry.heldArrowMesh)entry.heldArrowMesh.visible=false;
    if(swapped){
      entry.action?.stop();
      entry.action=entry.mixer.clipAction(clip).reset().setLoop(loop(clip.name)?THREE.LoopRepeat:THREE.LoopOnce,Infinity).play();
      entry.clip=clip;
    }
    // Exact phases keep stride and launch poses in lockstep with battle events.
    // An idle model outside the active turn does not need a full device tick rate.
    const tick=clip.name==='Idle'&&!subject.active?Math.floor(seconds*18+entry.stagger):null;
    if(!swapped&&tick!==null&&tick===entry.tick&&entry.sample&&!entry.poseTransition)return;
    entry.action.time=clip.duration*Math.max(0,Math.min(.999999,subject.posePhase??subject.phase));
    entry.mixer.update(0);
    if(entry.poseTransition){
      const {from,at,duration}=entry.poseTransition;
      const blend=THREE.MathUtils.smoothstep(seconds-at,0,duration);
      if(blend>=1)entry.poseTransition=null;
      else{
        entry.poseRestore=from.map(([node])=>[node,node.position.clone(),node.quaternion.clone(),node.scale.clone()]);
        for(const [node,p,q,s] of from){
          node.position.lerp(p,1-blend);node.quaternion.slerp(q,1-blend);node.scale.lerp(s,1-blend);
        }
      }
    }
    entry.tick=tick;
    entry.sample={clip:subject.poseClip?subject.clip:clip.name,phase:subject.phase,sampledAt:seconds};
  }

  setFeedback(entry,style){
    if(entry.feedback===style)return;
    entry.feedback=style;
    const cache=this.feedbackMaterials[style];
    const tint=material=>{
      if(!cache.has(material)){
        const variant=material.clone();
        if(style==='selected'){
          const ivory=new THREE.Color('#f1dcb0');
          variant.color?.lerp(ivory,.065);
          variant.emissive?.set('#514023');
          variant.emissiveIntensity=.72;
        }else{
          if(style!=='hover')variant.color?.multiply(new THREE.Color(style==='hurt'?'#ed998e':'#fff4b3'));
          variant.emissive?.set(style==='hover'?'#30270f':style==='hurt'?'#4d0c08':'#443810');
        }
        cache.set(material,variant);
      }
      return cache.get(material);
    };
    for(const {part,material} of entry.meshes){
      part.material=cache?(Array.isArray(material)?material.map(tint):tint(material)):material;
    }
  }

  chargeFeedback(e,scene,actor,skill,power){
    if(power===null){
      if(this.chargeIndicator)this.chargeIndicator.visible=false;
      return;
    }
    const origin=scene.pred?.points?.[0]?.xyz??e.projectileOrigin(actor,skill,actor.angle).xyz??e.aimWorld(actor);
    const heading=-actor.angle*Math.PI/180,pitch=(e.aimElevation(actor,skill)?.angle??0)*Math.PI/180;
    this.chargeDirection.set(Math.cos(pitch)*Math.cos(heading),Math.sin(pitch),Math.cos(pitch)*Math.sin(heading));
    if(!this.chargeIndicator){this.chargeIndicator=chargeIndicator();this.group.add(this.chargeIndicator);}
    const ring=this.chargeIndicator,full=power>=1,reduced=scene.reducedMotion?.matches;
    ring.visible=true;
    ring.position.set(origin.x,origin.z,origin.y).addScaledVector(this.chargeDirection,.19);
    ring.quaternion.setFromUnitVectors(chargeAxis,this.chargeDirection);
    ring.geometry.setDrawRange(0,2*Math.max(1,Math.ceil(power*chargeTicks)));
    ring.material.color.set(skill.color??globalThis.HONRO_CORE.CLASSES[actor.cls]?.color??'#ddc798');
    if(full)ring.material.color.lerp(fullChargeColor,.72);
    ring.material.opacity=.27+(reduced ? .31 : .49)*power;
  }

  update(e,dt,charging,seconds,scene,camera,forecast,charge){
    const b=e.b,now=performance.now()/1000;
    if(this.battle!==b){
      this.dispose();
      this.battle=b;
      this.origin=now;
    }
    if(this.error)throw this.error;
    this.visible.clear();
    this.launches.clear();
    const chargeActor=e.active;
    // Skill previews pass a loadout ID, while the battle view supplies the definition.
    const selectedSkill=charge?.skill;
    const chargeSkill=typeof selectedSkill==='string'?globalThis.HONRO_CORE.SKILLS[selectedSkill]:selectedSkill;
    const chargePower=charging&&e.usesHybridAim&&chargeActor&&chargeSkill&&Number.isFinite(charge.power)&&
      scene.aimMode?.()&&!scene.uiBlocked?.()?Math.max(0,Math.min(1,charge.power)):null;
    this.chargeFeedback(e,scene,chargeActor,chargeSkill,chargePower);
    const preparing=(e.usesHybridAim&&e.canAct()&&scene.aimMode?.()&&!scene.uiBlocked?.()||
      scene.skillPreview&&charging)&&chargeSkill?chargeActor:null;
    const active=new Set();
    const signals=this.motions.get(scene);
    if(camera){
      this.viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      this.frustum.setFromProjectionMatrix(this.viewProjection);
    }
    for(const shot of b.projectiles){
      const last=this.launches.get(shot.owner);
      if(!last||shot.age<last.age)this.launches.set(shot.owner,shot);
    }
    for(const u of b.units){
      if(u.eaterCapturedBy||u.honroMonsterState?.mergedInto||u.summonDismissed)continue;
      if(u.dead&&!this.departures.has(u.id))this.departures.set(u.id,seconds);
      if(!u.dead)this.departures.delete(u.id);
      const remains=scene?.cutscene?.card.id==='08-2'&&u.id==='boss';
      const departed=u.dead&&seconds-this.departures.get(u.id)>1.45;
      if(u.hpx?.removed||departed&&!remains&&!e.usesWorldPhysics)continue;
      const kind=modelKind(u,b);
      if(!kind||!this.manifest[kind]&&!staticModels.has(kind))throw Error(`Missing campaign 3D actor for ${u.id} (${kind})`);
      if(!this.models.has(kind)){
        if(!this.pending.has(kind)){
          this.pending.add(kind);
          this.load(kind).catch(error=>{this.error=error;}).finally(()=>this.pending.delete(kind));
        }
        continue;
      }
      let entry=this.entries.get(u.id);
      if(entry&&entry.kind!==kind){this.remove(u.id,entry);entry=null;}
      entry??=this.createEntry(u,kind);
      active.add(u.id);
      const p=center(u),body=actorBody(u),atWorld=e.actorWorld?.(u);
      if(atWorld){
        entry.root.position.set(atWorld.x,atWorld.z,atWorld.y);
        const floor=e.combat3d.support(atWorld.x,atWorld.y,atWorld.z+.035);
        entry.foot.set(atWorld.x,floor?.z??atWorld.z,atWorld.y);
        if(e.usesWorldPhysics){
          entry.fall=undefined;
          entry.lastAirborne=null;
        }else if(u.dead){
          if(entry.fall===undefined){
            const start=entry.lastAirborne??atWorld;
            const ground=e.combat3d.support(start.x,start.y,start.z+.035,surface=>surface.landable);
            const height=start.z-(ground?.z??start.z);
            entry.fall=height>.35?{start,ground,duration:THREE.MathUtils.clamp(Math.sqrt(2*height/9.81),.32,.82)}:null;
          }
          if(entry.fall){
            const {start,ground,duration}=entry.fall;
            const phase=THREE.MathUtils.clamp((seconds-this.departures.get(u.id))/duration,0,1);
            entry.root.position.set(start.x,THREE.MathUtils.lerp(start.z,ground.z,phase*phase),start.y);
            entry.foot.set(start.x,ground.z,start.y);
          }
        }else{
          entry.fall=undefined;
          entry.lastAirborne=(u.airborne||u.summonFloating||globalThis.HONRO_CORE.flyingEnemy(u))&&floor&&atWorld.z-floor.z>.35?{...atWorld}:null;
        }
      }else{
        this.terrain.position(p.x,p.y,0,entry.foot);
        entry.root.position.copy(entry.foot);
        entry.root.position.y+=body.lift/pixelsPerMetre;
      }
      const normalScale=u.summonKind==='eater'?1+.14*Math.min(5,u.summonGrowthHits??0):u.honroMonsterState?.merge?.length>1?1.4:1;
      const scale=normalScale*(b.tvCteEditorTest?(u.tvCteActorScale??1):1);
      entry.root.scale.setScalar(scale);
      const rx=Math.max(.18,body.rx/pixelsPerMetre*scale),depth=Math.max(.2,body.ry/pixelsPerMetre*scale);
      const at=entry.root.position,bottom=at.y+.02,height=body.size/pixelsPerMetre*scale;
      if(kind==='refuge_gate'){
        const yaw=b.tvCteEditorTest?(u.tvCteActorRotation??0):0;
        const extentX=scale*(Math.abs(Math.cos(yaw))*3.19+Math.abs(Math.sin(yaw))*1.25);
        const extentY=scale*(Math.abs(Math.sin(yaw))*3.19+Math.abs(Math.cos(yaw))*1.25);
        entry.pickBounds.min.set(at.x-extentX,bottom,at.z-extentY);
        entry.pickBounds.max.set(at.x+extentX,bottom+3.15*scale,at.z+extentY);
      }else{
        entry.pickBounds.min.set(at.x-rx,bottom,at.z-depth);
        entry.pickBounds.max.set(at.x+rx,bottom+height,at.z+depth);
      }
      const motion=this.signalledMotion(signals,u,this.manifest[kind].clips,now,entry.sample);
      const warning=u.honroMonsterWindup||u.enemyEffectCast;
      const player=playable.has(kind);
      const heading=visualHeading(u,warning,motion,player?1:-1);
      const spin=u.meleeAction?.worldSpin?Math.min(1,u.meleeAction.elapsed/.34)*Math.PI*2:0;
      entry.root.rotation.y=kind==='refuge_gate'?(b.tvCteEditorTest?(u.tvCteActorRotation??0):0):Math.atan2(heading.x,heading.y)+spin;
      const hpx=e.worldBodies?.motionState?.(u,this.bodyMotion);
      const grounded=hpx?!!hpx.ground&&!hpx.flying:!u.airborne;
      const verticalVelocity=(u.airborne?b.projectiles.find(shot=>shot.owner===u.id&&shot.body)?.xyz?.vz:undefined)??u.hpx?.velocity.z;
      const worldMotion=this.motionWorld;
      worldMotion.yaw=entry.root.rotation.y;
      worldMotion.atWorld=atWorld;
      worldMotion.verticalVelocity=verticalVelocity;
      worldMotion.hpx=hpx;
      let subject=player?this.player(u,kind,this.projection,now-this.origin,charging,b.active,motion,e.combat3d?.cte?this.terrain.scale:0,
        worldMotion):this.creature(u,kind,this.projection,now-this.origin,b.active,motion,worldMotion);
      const archery=kind==='seolo'&&this.manifest[kind].archery?.version===1;
      const projectile=archery&&motion?.projectile;
      let aim;
      if(u===preparing&&player&&!motion&&!warning&&(grounded||hpx?.flying)&&!u.dead&&
        (!subject.physical||charging)&&subject.clip!=='Hurt'&&entry.model.clips.has('Draw')){
        const clock=scene.skillPreview?seconds:now;
        entry.aimPreparationStarted??=clock;
        entry.aimPreparation=Math.min(.40,clock-entry.aimPreparationStarted);
        const ready=scene.reducedMotion?.matches||archery&&charging?1:entry.aimPreparation/.40;
        const start=aimDrawStart[kind]??.80;
        const power=charging?Math.max(0,Math.min(1,chargePower??charge?.power??0)):0;
        const state=archery&&charging?(charge?.launchState??e.seoloLaunchState?.(u,chargeSkill,u.angle,power)):null;
        const draw=state?.draw??power;
        entry.chargeDraw=ready<1?start*ready:archery?seoloDrawPhase(draw):start+(1-start)*power;
        const blocked=!!state?.obstruction;
        const holding=archery&&!blocked&&entry.chargeDraw>=.999&&entry.model.clips.has('Hold');
        let phase=blocked?Math.min(entry.chargeDraw,.43):entry.chargeDraw;
        if(holding){
          entry.holdStarted??=clock;
          phase=scene.reducedMotion?.matches?0:((clock-entry.holdStarted)/entry.model.clips.get('Hold').duration)%1;
        }else entry.holdStarted=undefined;
        subject={clip:holding?'Hold':'Draw',phase,active:subject.active};
        if(archery){
          entry.seoloAnchor=seoloLaunchAnchor(state);
          entry.seoloDirection=entry.seoloAnchor?.axis??seoloAimDirection(e,u,chargeSkill);
          entry.seoloPull=THREE.MathUtils.smoothstep(entry.chargeDraw,.60,1);
          entry.seoloArrowHeld=!blocked&&(charging||phase>=.14);
          const lock=!!entry.seoloAnchor&&!entry.seoloAnchor.obstructed;
          const carrying=!charging&&phase>0&&phase<.53;
          aim={axis:entry.seoloDirection,weight:seoloAimWeight(phase)*(blocked?.35:1),
            pull:entry.seoloPull,release:null,carry:carrying,
            showArrow:entry.seoloArrowHeld,launch:entry.seoloAnchor,lock};
        }
      }else{
        entry.aimPreparation=0;
        entry.aimPreparationStarted=undefined;
        entry.holdStarted=undefined;
        const stationary=grounded&&!subject.physical&&(subject.clip==='Idle'||archery&&subject.clip.startsWith('Turn'));
        if(entry.chargeDraw>0&&stationary&&!scene.reducedMotion?.matches&&e.canAct()){
          const cancel=archery&&entry.seoloArrowHeld&&entry.model.clips.get('Cancel');
          // Let a nocked arrow down with both hands. This is interruptible
          // presentation; the engine has already cancelled the charge.
          const duration=cancel?Math.max(cancel.duration,.55):.24;
          entry.chargeDraw=Math.max(0,entry.chargeDraw-dt/duration);
          if(entry.chargeDraw>0){
            subject={clip:cancel?'Cancel':'Draw',phase:cancel?1-entry.chargeDraw:entry.chargeDraw,active:subject.active};
            if(cancel)aim={axis:entry.seoloDirection,weight:1-THREE.MathUtils.smoothstep(subject.phase,.04,.53),
              pull:THREE.MathUtils.smoothstep(entry.chargeDraw,.60,1),release:null,cancel:subject.phase,
              showArrow:subject.phase<.945,launch:entry.seoloAnchor};
          }
        }else entry.chargeDraw=0;
        if(archery&&subject.clip==='Release'){
          const launch=seoloLaunchAnchor(projectile?.launchState)??entry.seoloAnchor;
          const axis=launch?.axis??seoloLaunchDirection(projectile)??entry.seoloDirection;
          const lock=!!launch&&!launch.obstructed&&subject.phase<.065;
          if(lock){
            const full=launch.draw>=.999;
            subject={...subject,poseClip:full?'Hold':'Draw',posePhase:full?.35:seoloDrawPhase(launch.draw)};
          }
          const pull=launch?THREE.MathUtils.smoothstep(seoloDrawPhase(launch.draw),.60,1):entry.seoloPull??1;
          aim={axis,weight:1-.45*THREE.MathUtils.smoothstep(subject.phase,.18,1),
            pull,release:subject.phase,showArrow:false,launch,lock};
        }else if(archery&&subject.clip==='Recover'&&(projectile||entry.seoloDirection)){
          const axis=seoloLaunchDirection(projectile)??entry.seoloDirection;
          aim={axis,weight:.55*(1-THREE.MathUtils.smoothstep(subject.phase,0,.87)),
            pull:0,release:1,showArrow:false,launch:entry.seoloAnchor};
        }else if(!aim){
          entry.seoloAnchor=null;
          entry.seoloArrowHeld=false;
        }
      }
      if(Number.isFinite(subject.visualYaw))entry.root.rotation.y=subject.visualYaw;
      if(aim?.axis)entry.root.rotation.y=Math.atan2(aim.axis.x,aim.axis.z);
      const blocking=scene?.cutscene?.actor(u.id);
      let acting;
      if(blocking){
        acting=sampleCutsceneActor(blocking.state,blocking.time,entry.root.rotation.y);
        entry.root.rotation.y=acting.yaw;
        if(acting.offset){
          const {x,y}=acting.offset;
          entry.root.position.x+=x;entry.root.position.z+=y;
          entry.foot.x+=x;entry.foot.z+=y;
          entry.pickBounds.translate(this.point.set(x,0,y));
        }
        if(scene.cutscene.card.id==='05-2'&&acting.pose==='staffSet'&&entry.model.clips.has('Plant')){
          const t=blocking.time,phase=t<.68?t/.68*.55:.55+Math.min(.449,Math.max(0,t-1.64)*.8);
          subject={clip:'Plant',active:true,phase:Math.max(0,phase)};
          acting.weight=0;
        }else if(acting.stride!==null&&entry.model.clips.has('Walk')){
          const stride=this.strideMeters(kind);
          subject={clip:'Walk',active:true,phase:(acting.stride/stride)%1};
        }else if(!u.dead)subject={clip:'Idle',active:true,phase:(now/this.manifest[kind].clips.Idle)%1};
      }
      const inView=!camera||this.frustum.intersectsBox(this.cullBounds.copy(entry.pickBounds).expandByScalar(.75));
      entry.root.visible=inView;
      if(!inView){
        if(entry.idleContact)entry.idleContact.surface=null;
        this.restorePose(entry);
        entry.poseTransition=null;
        continue;
      }
      if(departed&&!subject.physical&&entry.model.clips.has('Death'))subject={clip:'Death',active:false,phase:.999};
      if(entry.fall&&subject.clip==='Death'){
        const elapsed=seconds-this.departures.get(u.id),duration=entry.fall.duration;
        const landed=elapsed>=duration;
        subject.phase=landed?THREE.MathUtils.clamp(.27+(elapsed-duration)/(1.42-duration)*.73,.27,1):.27*(elapsed/duration);
      }
      const lowReady=archery&&grounded&&!u.dead&&!subject.physical&&!acting&&!aim&&seoloCanCarryLow(subject.clip);
      if(lowReady)subject.lowReady=true;
      const locomotion=this.locomotion(kind);
      const support=e.combat3d?.support;
      const idleWindows=locomotion?.contacts?.Idle;
      const fixedSurface=e.combat3d?.cte&&e.combat3d.collision;
      // CTE support is fixed for the lifetime of its collision mesh. Both
      // boots must stay planted for the full idle cycle to reuse a sample.
      const surface=subject.clip==='Idle'&&!subject.active&&subject.footContact&&!acting&&!aim&&
        idleWindows?.l?.length===1&&idleWindows.l[0][0]===0&&idleWindows.l[0][1]===1&&
        idleWindows?.r?.length===1&&idleWindows.r[0][0]===0&&idleWindows.r[0][1]===1&&
        fixedSurface?.support===support?fixedSurface:null;
      const idle=entry.idleContact;
      const reuseIdle=surface&&idle?.surface===surface&&entry.sample?.clip==='Idle'&&!entry.poseTransition&&
        entry.tick===Math.floor(now*18+entry.stagger)&&idle.position.equals(at)&&
        idle.rotation.equals(entry.root.quaternion)&&idle.scale===scale;
      const frozenDeath=departed&&subject.clip==='Death'&&subject.phase>=.999&&entry.sample?.clip==='Death'&&entry.sample.phase>=.999&&!entry.poseTransition;
      if(!reuseIdle&&!frozenDeath)this.setPose(entry,subject,now,!acting&&!!aim?.axis&&aim.weight>0);
      let strike;
      if(locomotion){
        if(!reuseIdle){
          const planted=archery&&(subject.clip==='Hold'||subject.clip==='Release'||subject.clip==='Draw'&&subject.phase>=.61);
          const walking=subject.clip==='Walk'&&grounded;
          const contact=(acting&&!walking)||!grounded?{}:{...subject,footContact:planted||walking||subject.footContact};
          strike=applySeoloFootContact(entry,contact,locomotion,now,support);
          if(surface&&!entry.poseTransition){
            const cached=entry.idleContact??={position:new THREE.Vector3(),rotation:new THREE.Quaternion()};
            cached.position.copy(at);cached.rotation.copy(entry.root.quaternion);
            cached.surface=surface;cached.scale=scale;
          }else if(idle)idle.surface=null;
        }
      }else if(player&&subject.clip==='Walk'&&grounded){
        const meters=acting?.stride??u.tvStride/(e.combat3d?.scale??1);
        const floor=(x,y)=>e.combat3d?.support(x,y,entry.root.position.y+.45,p=>p.landable&&p.kind!=='water');
        strike=steadyWalk(entry,{phase:subject.phase,meters,floor});
      }else entry.walkLock=null;
      const app=globalThis.HonroApp;
      if(app?.engine===e&&u.side===0&&!u.summoned)footContact(app,u.id,strike,0,u.id===e.active?.id?1:.55);

      if(acting)setCutscenePose(entry,acting.pose,acting.weight,blocking.rest);
      else if(subject.balance)setCutscenePose(entry,null,0,subject.compression,false,subject.balance);
      else if(archery){
        if(aim)poseSeoloAim(entry,aim);
        else if(lowReady&&!reuseIdle)poseSeoloLowReady(entry);
      }else if(kind==='seolo'&&subject.clip!=='Walk'){
        const release=subject.clip==='Release'?subject.phase:undefined;
        const weight=subject.clip==='Draw'?THREE.MathUtils.smoothstep(subject.phase,.45,.9)
          :subject.clip==='Hold'?1:release===undefined?0:1-THREE.MathUtils.smoothstep(release,0,.63);
        if(subject.clip==='Recover')guideSeoloRecovery(entry,subject.phase);
        else anchorSeoloDraw(entry,weight,release);
      }
      const feedback=!u.dead&&(scene?.hitFlashVisible?.(u)?'hurt':forecast?.includes(u.id)?'forecast':null);
      this.setFeedback(entry,feedback);
      if(!u.dead)this.visible.set(u.id,{u,body,root:entry.root,foot:entry.foot,renderFoot:entry.root.position});
    }
    for(const [id,entry] of this.entries)if(!active.has(id))this.remove(id,entry);
    return this.visible;
  }

  pick(ray,maxDistance=Infinity){
    let selected=null, nearest=maxDistance*maxDistance;
    for(const row of this.visible.values()){
      if(row.u.eaterCapturedBy)continue;
      const hit=ray.intersectBox(this.entries.get(row.u.id).pickBounds,this.point);
      if(!hit)continue;
      const distance=ray.origin.distanceToSquared(hit);
      if(distance<nearest){selected=row.u;nearest=distance;}
    }
    return selected;
  }
}
