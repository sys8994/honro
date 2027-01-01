import {HIT,leanAt} from './hit-feel.mjs';
import {layDroppedGear} from './dropped-gear.mjs';
import {dressCloth,hangCloth,layCloth} from './cloth-fall.mjs';
import {carryRebirth,closeBowGrip,outlineActor,rebirthCast,rebirthModel,rebirthPeople} from './rebirth/people.mjs';
import {HumanFace,faceMood,speechOf} from './human-face.mjs';
import {expressionOf,answerTo,gestureFace,fieldMood} from './expressions.mjs';
import {dressFace,dressHead,faceSheet,shapeFace} from './face-rig.mjs';
import {fetchHead,setHead} from './npc-heads.mjs';
import {BeastBreath,BeastPresence,dressBeast} from './rebirth/m1/beasts.mjs';
import {beastFiles,beastManifest,beastModel,beastSpecies} from './rebirth/m1/bestiary.mjs';
import {Regard} from './rebirth/act1/regard.mjs';
import {dressFolk,folk,folkManifest,poseFolk} from './rebirth/act1/folk.mjs';
import {lent,lentManifest} from './rebirth/act1/lent.mjs';
import {applyShadowPolicy,dynamicShadowLayer} from './world3d-shadow.mjs';
import {casterDraw,staffSkill,staffCastOrigin,staffReach} from './caster-motion.mjs';
import {firstPersonHold,firstPersonHoldFrame} from './first-person-hold.mjs';
import {StanceAura,stanceMotion,toolSwap,poseStanceRegrip} from './stance-presence.mjs';
import {SodanToolVfx,sodanToolState} from './sodan-tool-vfx.mjs';
import {sodanSleeveKeep,SodanLensSleeves} from './sodan-first-person.mjs';
import {sampleCutsceneActor} from './cutscene-director.mjs';
import {poseSeoloLowReady,seoloCanCarryLow,followSheath,fitStaffContact,poseStaffCast,poseFirstPersonHold,setCutscenePose,steadyWalk,tavernStandPose,translateWeaponContact} from './cutscene-poses.mjs';
import {actorFoley} from './ui2-rest-audio.mjs';
import {THREE,GLTFLoader,cloneSkeleton,MeshoptDecoder} from '../characters/world-api.mjs';
import {convoyLanterns} from './convoy-lanterns.mjs';
import {CARRIED,poseLitterHaul} from './litter-haul.mjs';
import {ActorMotion,isGaitClip,playable,visualHeading} from './character-motion.mjs';
import {personalDelay,seatedTalk,stanceClip,stances} from './resting-stance.mjs';
import {hwigyeomAimPose,hwigyeomReturnPhase,hwigyeomDraw,hwigyeomWeaponOwner,hwigyeomWalks,isHwigyeomWave} from './hwigyeom-motion.mjs';
import {actorBody} from './body.mjs';
import {actorGeometry,actorIdentity,actorVisualScale,deathGroundOffset,refugeGateGeometry} from './actor-geometry.mjs';
import {center} from './terrain.mjs';
import {actorFinish} from './world3d-object-art.mjs';
import {createBladeGlow,setBladeGlow,shapeHwigyeomBlade} from './hwigyeom-blade.mjs';
import {poseWheel} from './cutscene-poses.mjs';
import {armLimb} from './hand-reach.mjs';
import {poseSeoloAim,seoloAimDirection,seoloLaunchAnchor,seoloLaunchDirection} from './seolo-archery.mjs';
import {seoloAimWeight,seoloDrawPhase,seoloDrawPose,seoloHoldPhase} from './seolo-launch.mjs';
import {applySeoloFootContact} from './seolo-foot-contact.mjs';
import {MotionPose,inActorFrame} from './motion-pose.mjs';
import {poseGaitReach} from './gait-reach.mjs';
import {FigureTiers,deliveryModel,readTiers} from './actor-lods.mjs';
import {applyMotionPack,readMotionPack,checkMotionSource} from './motion-pack.mjs';
import {motionPresentation,sampleMotionInterval} from './motion-presentation.mjs';
import {createSpiritAura,createDeparture} from './world3d-spirit-sight.mjs';
import {ChargeVfx,chargeBranch} from './world3d-charge-vfx.mjs';
import {dressDamheoStaff} from './damheo-staff.mjs';
import {ToolVfx} from './world3d-tool-vfx.mjs';
import {SignatureArms,dressSignatureArms} from './signature-arms.mjs';
const hipParentAxis=new THREE.Vector3(),hipTurn=new THREE.Quaternion();

const pixelsPerMetre=40;
// Seconds and descent speed (m/s) within which a step-off is still a stride.
const supportBridge=.42,supportFallSpeed=3,supportHeight=.42,touchdown=.12; // seconds, m/s, metres, seconds
const renderMotionOptions={showCarried:true};
const rushContactSkills=new Set(['S01','S04','S06','S13','S15']);
const heroes=['seolo','damheo','hwigyeom','sodan'];
const summons=['lantern','warden','eater','echo','earthbound'].map(kind=>'summon_'+kind);

function withSummons(models){
  if(models.has('sodan'))for(const kind of summons)models.add(kind);
  return [...models];
}

export function savedModels(battle){
  const units=[...battle.units,...Object.values(battle.honroStaging?.hidden??{})];
  return withSummons(new Set(units.map(unit=>modelKind(unit,battle))));
}

export function battleModels(packet,party){
  const campaign=packet.campaign;
  if(!campaign?.manifest)return packet.editorActors
    ?withSummons(new Set(packet.editorActors.map(({actor})=>actor.model)))
    :[...heroes,...summons,'possessed','hound','crow','ghost','boar','bat','stag','shade','mourner','lantern','warden'];
  const {manifest,stage}=campaign;
  // The same stage rule supplies the party for a new campaign battle.
  const models=new Set(party?.map(cls=>actorIdentity({id:'p-'+cls},stage).model)??heroes);
  for(const table of [manifest.actorSites,manifest.spawnSites]){
    for(const [id,{kind,role,body}] of Object.entries(table)){
      if(kind==='site')continue;
      if(manifest.refuge?.people[id]){models.add(manifest.refuge.people[id].body);continue;}
      const species=['ally','target','boss','npc'].includes(kind)?undefined:kind;
      models.add(displayModel({id,folk:body,honroType:species,role},stage));
    }
  }
  // Some native actors (including Bokman and Damheo in chapter 2)
  // have a placement but no actorSite. Resolve them through gameplay identity.
  for(const id of Object.keys(manifest.placements)){
    if(!manifest.actorSites[id]&&!id.includes('-marker-'))models.add(displayModel({id},stage));
  }
  if(models.has('field_stretcher'))models.add(CARRIED);
  // Quest migration gives breakable scenery an objective actor of its own.
  if(models.has('binding_post')||models.has('binding_wood'))
    models.add(actorIdentity({honroObjectiveTarget:true},stage).model);
  const recipe=globalThis.HonroMonsterDiversity?.definitions()?.[stage];
  const species=new Set(globalThis.HonroMonsterRoster?.stageSpecies?.(stage));
  for(const [, ,kind] of recipe?.slots??[])species.add(kind);
  for(const wave of Object.values(recipe?.waves??{}))for(const entry of wave){
    if(entry)species.add(Array.isArray(entry)?entry[0]:entry);
  }
  for(const kind of species)models.add(actorIdentity({honroMonsterSpecies:kind},stage).model);
  return withSummons(models);
}
const staticModels=new Set(['refuge_gate','field_stretcher','binding_wood','binding_post','funeral_bier']);
// Only split shared costumes in the chapters which own those roles. The
// legacy HPX model and its hit / corpse proxies remain save-compatible.
const wardrobe={2:{'ally-bokman':'bokman'},6:{'ally-ropeguard':'nowi'},20:{'npc-child':'npc_child_shod'}};
// What a rite was tied to keeps its own look when a quest makes it a target.
const posts={5:{'cliff-cleat':'binding_wood'},8:{'bier-knot-0':'binding_post','bier-knot-1':'binding_post'},10:{'sodan-binding':'binding_wood'}};
function displayModel(unit,stage){
  if(unit.folk)return unit.folk;
  if(unit.honroObjectiveTarget&&posts[stage]?.[unit.id])return posts[stage][unit.id];
  const cast=wardrobe[stage];
  if(cast&&!unit.tvCteActorModel&&!unit.partyKind&&!unit.honroObjectiveTarget&&Object.hasOwn(cast,unit.id))
    return cast[unit.id];
  // The lord of the pass keeps the stag's identity and wears its own model.
  return beastModel(unit,actorIdentity(unit,stage).model,stage);
}
export function modelKind(unit,battle){
  return displayModel(unit,battle.honroStage);
}
const loop=name=>name==='Idle'||name==='Walk'||name==='Run'||name==='AirLoop'||name==='RestIdle'||name==='Talk'||stances.has(name)||seatedTalk.has(name);
const aimDrawStart={seolo:.61,damheo:.80,hwigyeom:.80,sodan:.80};

// Concealed spirits must never reveal target information. A visible spirit's
// forecast is a body tint, independent of the persistent spirit-sight aura.
export function actorFeedbackStyle(u,e,scene,forecast){
  const spirit=u.spiritHidden&&!scene?.cutscene;
  if(spirit&&!e.playerSpiritVisible(u))return 'concealed';
  if(u.dead)return null;
  if(u.tvSoul)return 'soul';
  const sightSpirit=!scene?.cutscene&&scene?.spiritViewing&&u.side===1&&
    (spirit||['ghost','shade','lantern'].includes(u.honroType));
  // 연혈's life cost puts the caster in the forecast. Painted as a predicted
  // hit it hid the stance on his own body and arms; the cost is already
  // written beside the aim ("시전 비용 · 체력").
  const predicted=forecast?.includes(u.id)&&!(u===e.active&&e.stance?.current?.(u)?.id==='blood');
  if(sightSpirit)return predicted?'sightSpiritForecast':'sightSpirit';
  if(spirit)return predicted?'spiritForecast':'spirit';
  return scene?.hitFlashVisible?.(u)?'hurt':predicted?'forecast':null;
}

// The rules keep a struck body marked for half a second. On screen the blow is
// one flash at contact; after it the body itself tells the rest.
const flashSeconds=.12;
export function hitFlash(entry,u,seconds){
  const last=entry.flash,hurt=u.hurt??0;
  if(!last||hurt>last.hurt||seconds<last.at)entry.flash={hurt,at:seconds};
  else last.hurt=hurt;
  return hurt>0&&seconds-entry.flash.at<flashSeconds;
}

function modelSkinOrder(scene){
  const skins=[];
  scene.traverse(part=>{if(part.isSkinnedMesh)skins.push(part.skeleton);});
  return skins;
}

// The WebGL 2 sized formats keep all sampled channels at 8 bits. Never
// change packed channels also used for metalness or other material slots.
function actorTextures(root){
  const roles=new Map();
  root.traverse(node=>{
    if(!node.isMesh)return;
    for(const material of [].concat(node.material)){
      for(const [key,t] of Object.entries(material)){
        if(!t?.isTexture||t.type!==THREE.UnsignedByteType||t.format!==THREE.RGBAFormat||
           t.colorSpace!==THREE.NoColorSpace||!t.image||t.image.width%4)continue;
        const channels=key==='normalMap'?3:key==='roughnessMap'||key==='metalnessMap'&&material.metalness===0?2:4;
        roles.set(t,Math.max(roles.get(t)??0,channels));
      }
    }
  });
  for(const [texture,channels] of roles){
    if(channels===3){texture.format=THREE.RGBFormat;texture.internalFormat='RGB8';}
    if(channels===2)texture.format=THREE.RGFormat;
  }
}

// One manifest snapshot per document/finish. Only its finite list of
// GLB + motion pairs can enter the cache. Changing root or finish starts
// a new library; old consumers keep their own references.
let currentLibrary;
// `cast` lists actors drawn with their REBIRTH model; it is part of the library key.
export async function loadWorldActors(base,art,initialModels=heroes,cast=null){
  const key=new URL('assets/characters3d/',base).href+'|'+!!art?.finish+(cast?'|'+[...cast].join():'');
  if(currentLibrary?.key!==key){
    const request=readLibrary(base,art,cast);
    currentLibrary={key,request};
    request.catch(()=>{if(currentLibrary?.request===request)currentLibrary=null;});
  }
  const library=await currentLibrary.request;
  await Promise.all(initialModels.map(library.ensure));
  return library;
}
async function readLibrary(base,art,cast){
  const assets=new URL('assets/characters3d/',base);
  const response=await fetch(new URL('manifest.json',assets),{cache:'no-cache'});
  if(!response.ok)throw Error('3D world character manifest '+response.status);
  const manifest=await response.json();
  beastManifest(manifest);
  folkManifest(manifest);
  lentManifest(manifest);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), models=new Map(), pending=new Map();
  const stats={hits:0,misses:0,decoded:0};
  function load(kind){
    if(!Object.hasOwn(manifest,kind))return Promise.reject(Error('Unknown world actor '+kind));
    if(pending.has(kind)){stats.hits++;return pending.get(kind);}
    stats.misses++;
    if(folk[kind]){
      // Dressed from the bodies that are there already.
      const task=load(folk[kind].from).then(body=>{
        const model=dressFolk({scene:cloneSkeleton(body.scene),animations:[...body.animations]},kind);
        model.clips=new Map(model.animations.map(clip=>[clip.name,clip]));
        models.set(kind,model);return model;
      }).catch(error=>{pending.delete(kind);throw error;});
      pending.set(kind,task);return task;
    }
    if(lent[kind]){
      const task=load(lent[kind].from).then(body=>{models.set(kind,body);return body;}).catch(error=>{pending.delete(kind);throw error;});
      pending.set(kind,task);return task;
    }
    const root=staticModels.has(kind)?new URL('assets/world3d/act1/',base):assets;
    let reborn=cast?.has(kind);
    // The villagers rebuilt by tools/rebirth/folk bring their own face, cloth and far tiers.
    const tailored=!!manifest[kind]?.tailored;
    const resource=new URL((kind==='funeral_bier'?'funeral-bier':beastSpecies(kind))+'.glb',root);
    if(manifest[kind]?.glbSha256)
      resource.searchParams.set('v',manifest[kind].glbSha256.slice(0,12));
    // A hero's clips ship beside the model as a motion pack (motion-pack.mjs).
    const motion=manifest[kind]?.motion;
    const pack=motion?fetch(new URL(`${motion.pack}?v=${motion.sha256.slice(0,12)}`,assets)).then(response=>{
      if(!response.ok)throw Error(`Motion pack ${motion.pack} ${response.status}`);
      return response.arrayBuffer();
    }).then(readMotionPack):null;
    // The seolo and jumo of runtime/ are the reborn ones; the others stand for the canonical GLB.
    const remade=kind in rebirthCast,light=remade===!!reborn?deliveryModel(kind,assets,reborn?undefined:manifest[kind]?.glbSha256??''):null;
    const own=()=>reborn?loader.loadAsync(rebirthModel(kind).href).catch(error=>{
      console.warn('REBIRTH model unavailable',kind,error);reborn=false;
      return loader.loadAsync(resource.href);
    }):loader.loadAsync(resource.href);
    const source=light?loader.loadAsync(light.href).then(async model=>({model,tiers:await readTiers(model)})).catch(async error=>{
      console.warn('Delivery model unavailable',kind,error);
      return {model:await own()};
    }):own().then(async model=>tailored?{model,tiers:await readTiers(model)}:{model});
    const task=Promise.all([source,pack,reborn||tailored?null:faceSheet(kind),reborn||tailored?null:fetchHead(kind)]).then(([{model,tiers},pack,sheet,head])=>{
      actorTextures(model.scene);
      if(reborn&&beastFiles[kind])dressBeast(model.scene,kind);
      else if(reborn||tailored){rebirthPeople(model.scene);shapeFace(model.scene);if(tailored)model.scene.userData.face=true;}
      else if(art?.finish)actorFinish(model.scene,beastSpecies(kind));
      if(!reborn&&!tailored){dressFace(model.scene,kind,sheet);if(head)dressHead(model.scene,setHead(model.scene,kind,head).mesh,head.face);}
      if(cast)outlineActor(model.scene);
      if(manifest[kind]?.sword)shapeHwigyeomBlade(model.scene);
      if(kind==='damheo')dressDamheoStaff(model.scene);
      layCloth(model.scene);dressCloth(model.scene);
      dressSignatureArms(model.scene,kind);
      if(staticModels.has(kind)){
        model.animations=[new THREE.AnimationClip('Idle',1,[])];
        manifest[kind]={...manifest[kind],clips:{Idle:1}};
      }
      model.clips=new Map(model.animations.map(clip=>[clip.name,clip]));
      if(pack){
        applyMotionPack(model,checkMotionSource(pack,kind,manifest[kind]));
        // The manifest's clip table lists the GLB's clips; the pack's is what plays.
        manifest[kind]={...manifest[kind],clips:motion.clips};
      }
      tiers?.();
      if(!model.clips.has('Idle'))throw Error('Missing Idle in world actor '+kind);
      for(const [name,duration] of Object.entries(manifest[kind].clips)){
        if(Math.abs((model.clips.get(name)?.duration??0)-duration)>1e-4)throw Error(`${kind}/${name} length drifted`);
      }
      // The GLTF parser and its binary input/cache are no longer needed.
      model={scene:model.scene,animations:model.animations,clips:model.clips};
      stats.decoded++;
      models.set(kind,model);
      return model;
    }).catch(error=>{
      pending.delete(kind);throw error;
    });
    pending.set(kind,task);
    return task;
  }
  return {models,ensure:load,stats:()=>({...stats,models:[...models.keys()]}),create:(group,terrain,projection,kit)=>new WorldActors(manifest,models,load,group,terrain,projection,!!cast,kit)};
}

// Render-only triangles. The original geometry remains the source for shadows and picking.
// The first-person lens keeps the arms and whatever the hands carry. Seolo's
// drawing arm stays out of the sight line; the others show both arms.
const focusLimb=/^(upperarm|lowerarm|hand|index|middle|pinky|ring|thumb)_.*[lr]$|^(upperarm|lowerarm|hand)_[lr]$/;
const focusBones={
  seolo:/^(upperarm|lowerarm|hand|index|middle|pinky|ring|thumb).*_l$|^(hand|index|middle|pinky|ring|thumb).*_r$/,
  damheo:/^(Staff|Gourd|Totem|Held|PalmCast)/,
  hwigyeom:/^Sword(?!Stow)/,
  sodan:/^(Bell|Paper(?!Stow)|Held|WardPalm|SpiritPalm)/,
};
const focusBone=(kind,name)=>focusBones[kind]?.test(name)||kind!=='seolo'&&focusLimb.test(name);
function focusArms(part,kind){
  const source=part.geometry,skin=source.getAttribute('skinIndex'),weight=source.getAttribute('skinWeight');
  // Seolo's body is a multi-primitive mesh: its primitives carry the mesh's
  // name ('Boots'), the group above them the node's ('…skinned_body').
  if(!part.isSkinnedMesh||!source.index||!skin||!weight||kind==='seolo'&&!/skinned_body/.test(`${part.name} ${part.parent?.name??''}`))return null;
  const arm=part.skeleton.bones.map(({name})=>focusBone(kind,name));
  const kept=new Uint8Array(skin.count);
  for(let i=0;i<skin.count;i++){
    let influence=0;
    for(let j=0;j<4;j++)if(arm[skin.getComponent(i,j)])influence+=weight.getComponent(i,j);
    kept[i]=influence>=.55;
  }
  if(kind==='sodan')sodanSleeveKeep(part,kept);
  // Triangles of the farther tiers follow the sculpted ones in the same index.
  const subset=[],original=source.index.array,whole=source.userData.tiers?.[0][1]??original.length;
  for(let i=0;i<whole;i+=3){
    const a=original[i],b=original[i+1],c=original[i+2];
    if(kept[a]&&kept[b]&&kept[c])subset.push(a,b,c);
  }
  if(!subset.length)return null;
  const geometry=source.clone();
  geometry.setIndex(new THREE.BufferAttribute(new original.constructor([...original,...subset]),1));
  geometry.setDrawRange(0,whole);
  return {geometry,count:whole,start:original.length,arms:subset.length};
}
// A rigid prop stays when a carried-item bone is among its parents.
function focusCarried(part,kind){
  if(part.isSkinnedMesh)return false;
  for(let node=part.parent;node;node=node.parent)if(node.isBone&&focusBones[kind]?.test(node.name)&&kind!=='seolo')return true;
  return false;
}

// The bier can pass to Baeksan or Yeonsil. Reuse their own gestures.
const allyClips={heal:['Aid'],escort:['Escort','Guard','Aid'],'clear-road':['Clear','Attack'],
  guard:['Guard'],sword:['Attack'],'sword-wave':['Attack']};

// Seconds the arms take from a stroke to the draw when he walks off with the sword out.
const walkOffBlend=.2;
// Use the existing two-foot and wrist constraints on the rock itself.
// A ledge with no support for the boots is a standing lookout.
function rockSeat(entry,support){
  const root=entry.root,cached=entry.rockSeat;
  if(cached&&cached.position.equals(root.position)&&cached.rotation.equals(root.quaternion))return cached.pose;
  const pose=seatOnGround(entry,support);
  entry.rockSeat={position:root.position.clone(),rotation:root.quaternion.clone(),pose};
  return pose;
}
function seatOnGround(entry,support){
  const root=entry.root,forward=new THREE.Vector3(0,0,1).applyQuaternion(root.quaternion);
  const lateral=new THREE.Vector3(forward.z,0,-forward.x);
  const hip=root.position.clone().addScaledVector(forward,-.12);
  const ground=support(hip.x,hip.z,hip.y+.16);
  if(!ground||Math.abs(ground.z-hip.y)>.16)return;
  hip.y=ground.z+.19;
  const feet=[1,-1].map((sign,i)=>hip.clone().addScaledVector(lateral,sign*.175).addScaledVector(forward,i?.60:.51));
  for(const boot of feet){
    const floor=support(boot.x,boot.z,root.position.y+.12);
    if(!floor||Math.abs(floor.z-ground.z)>.13)return;
    boot.y=floor.z+.069;
  }
  return {hip,feet,lateral,forward,bothHands:entry.kind==='seolo'};
}

class WorldActors extends ActorMotion {
  constructor(manifest,models,load,group,terrain,projection,rebirth,kit){
    super(manifest);
    this.rebirth=rebirth;
    // The map's own art for what has no skeleton: kind -> a new object or null.
    this.kit=kit;
    Object.assign(this,{models,load,group,terrain,projection});
    this.entries=new Map();
    this.departures=new Set();
    this.visible=new Map();
    this.pending=new Map();
    this.feedbackMaterials={hurt:new Map(),forecast:new Map(),hover:new Map(),selected:new Map(),concealed:new Map(),spirit:new Map(),sightSpirit:new Map(),spiritForecast:new Map(),sightSpiritForecast:new Map()};
    this.point=new THREE.Vector3();
    this.chargeDirection=new THREE.Vector3();
    this.chargeOrigin=new THREE.Vector3();
    this.frustum=new THREE.Frustum();
    this.viewProjection=new THREE.Matrix4();
    this.cullBounds=new THREE.Box3();
    this.bodyMotion={};
    this.motionWorld={};
    this.presentation={interpolated:{x:0,y:0,z:0},interpolatedVelocity:{x:0,y:0,z:0}};
  }

  // Fallback for late, unplanned actors only. Normal entry awaits the cast.
  // A failed request must never interrupt the other actors' render loop.
  requestMissing(kind){
    const prior=this.pending.get(kind);
    if(prior&&performance.now()<prior.retryAt)return;
    const request={retryAt:Infinity};
    this.pending.set(kind,request);
    this.load(kind).then(()=>{
      if(this.pending.get(kind)===request)this.pending.delete(kind);
    },error=>{
      if(this.pending.get(kind)!==request)return;
      if(!prior)console.warn('Retrying late world actor',kind,error);
      request.retryAt=performance.now()+3000;
    });
  }

  createEntry(unit,kind,stage){
    const model=this.models.get(kind);
    const root=new THREE.Group();
    const rig=staticModels.has(kind)&&this.kit?.unit(kind)||cloneSkeleton(model.scene);
    const dressed=lent[kind]?.dress(rig,kind,this.kit)&&lent[kind];
    const meshes=[];
    const sourceSkins=kind==='seolo'||model.scene.userData.beast?(model.seoloSkinOrder??=modelSkinOrder(model.scene)):null;
    const actorSkins=sourceSkins&&new Map();
    let skinIndex=0;
    const tiers=new FigureTiers(root);
    rig.traverse(part=>{
      if(!part.isMesh)return;
      tiers.dress(part);
      applyShadowPolicy(part,part.userData.shadowRole);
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
    // The sword arm's bind pose, for first-person holds (hand-reach.mjs).
    const swordArm=this.manifest[kind].sword?armLimb(rig,'r'):null;
    // Caster arms at rest (Sodan, Damheo), for first-person tool holds (carried, re-solved).
    const casterArms=kind==='sodan'||kind==='damheo'?{l:armLimb(rig,'l'),r:armLimb(rig,'r')}:null;
    const gestureArms=casterArms??(kind==='seolo'||kind==='hwigyeom'?{l:armLimb(rig,'l'),r:swordArm??armLimb(rig,'r')}:null);
    const animated=!!this.manifest[kind].locomotion||[...model.clips.values()].some(clip=>clip.tracks.length);
    const pose=animated?new MotionPose(rig,true):null;
    const entry={root,kind,meshes,rig,model,dressed,motionPose:pose,
      bindVersion:this.manifest[kind].lightHumanoid?'light1':undefined,
      foot:new THREE.Vector3(),pickBounds:new THREE.Box3(),stagger:[...unit.id].reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0)/997};
    entry.poseNodes=pose?.nodes.filter(node=>node.isBone)??[];
    // Every companion can aim from the eyes. Only Seolo keeps arms and bow in view.
    if(['seolo','damheo','hwigyeom','sodan'].includes(kind))entry.eyeBone=rig.getObjectByName('head')??rig.getObjectByName('Head');
    entry.heldArrowMesh=kind==='seolo'?rig.getObjectByName('SeoloArrow'):null;
    if(this.manifest[kind].sword){
      entry.sword=rig.getObjectByName('Sword');
      entry.bladeGlow=createBladeGlow(entry.sword);
      // What sheathes the sword while the legs walk: all above the hips, and the scabbard.
      entry.sheathingNodes=new Set();
      for(const name of ['spine_01','Sheath'])rig.getObjectByName(name).traverse(node=>entry.sheathingNodes.add(node));
      entry.swordArm=swordArm;
    }
    if(casterArms)entry.casterArms=casterArms;
    if(gestureArms)entry.gestureArms=gestureArms;
    if(kind==='seolo'&&stage===16)entry.wheelArm=armLimb(rig,'r');
    // Worn pieces' light and swing (signature-arms.mjs); not tinted or lens-trimmed.
    if(['seolo','damheo','hwigyeom','sodan'].includes(kind))entry.signature=new SignatureArms(entry);
    // Eyes, breath and bearing of the pass's beasts (rebirth/m1/beasts.mjs).
    if(model.scene.userData.beast)entry.beast=new BeastPresence(entry);
    this.entries.set(unit.id,entry);
    if(kind==='funeral_bier'){
      if(this.rebirth)entry.attachedLights=[];
      entry.disposeLanterns=convoyLanterns(root,entry.attachedLights);
    }
    return entry;
  }

  focusEye(id,yaw){
    const entry=this.entries.get(id);
    if(!entry?.eyeBone)return null;
    const eye=entry.eyeBone.getWorldPosition(new THREE.Vector3()),scale=entry.root.scale.y;
    // Eyes sit above the head joint and in front of the face plane.
    return eye.add(new THREE.Vector3(-Math.sin(yaw)*.085,.103,-Math.cos(yaw)*.085).multiplyScalar(scale));
  }

  // The lens of a hand-held first-person hold, once the hold has a frame.
  focusLens(id){
    const entry=this.entries.get(id);
    return entry?.firstPersonLens?entry.root.localToWorld(new THREE.Vector3(...entry.firstPersonLens)):null;
  }

  // Where the presented tool sits, in engine metres (z up): the visible
  // start of the aim guide while the hand holds it before the lens.
  focusTool(id){
    const entry=this.entries.get(id);
    if(!entry?.focusSocket)return null;
    const at=entry.focusSocket.getWorldPosition(new THREE.Vector3());
    // 꺼내거나 허리로 돌리는 손은 아직 겨눈 자리가 아니다.
    return {x:at.x,y:at.z,z:at.y,settled:entry.focusSettled};
  }

  focusView(id,camera){
    const entry=this.entries.get(id);
    if(!entry?.eyeBone)return ()=>{};
    const reset=[];
    for(const row of entry.meshes){
      const {part}=row;
      if(/Seolo(Bow|Arrow)/i.test(part.name)||part.parent?.name==='SeoloArrow'||part.userData.signatureArms==='lens'||focusCarried(part,entry.kind))continue;
      if(row.focus===undefined){
        row.focus=focusArms(part,entry.kind);
        if(row.focus)part.geometry=row.focus.geometry;
      }
      if(!row.focus){
        // A fully hidden part keeps its original buffers and skin bounds.
        // The same shadow-only layer serves off-camera actors. Restore this
        // instance's mask before another view or a pick can see the change.
        const mask=part.layers.mask;
        part.layers.set(dynamicShadowLayer);
        reset.push(()=>{part.layers.mask=mask;});
        continue;
      }
      // onBeforeRender runs after the shadow pass. Restore the normal range
      // immediately, including when another scene/camera shares this actor.
      const before=part.onBeforeRender,after=part.onAfterRender,{geometry,count,start,arms}=row.focus;
      part.onBeforeRender=function(...args){
        before.apply(this,args);
        if(args[2]===camera)geometry.setDrawRange(start,arms);
      };
      part.onAfterRender=function(...args){geometry.setDrawRange(0,count);after.apply(this,args);};
      reset.push(()=>{geometry.setDrawRange(0,count);part.onBeforeRender=before;part.onAfterRender=after;});
    }
    return ()=>reset.forEach(restore=>restore());
  }

  remove(id,entry){
    entry.disposeLanterns?.();
    if(entry.bladeGlow){
      entry.bladeGlow.geometry.dispose();
      entry.bladeGlow.material.dispose();
    }
    entry.spiritAura?.dispose();
    entry.departure?.dispose();
    for(const variants of Object.values(entry.pulses??{}))for(const m of variants.values())m.dispose();
    entry.signature?.dispose();
    entry.beast?.dispose();
    this.toolVfx?.releaseActor(entry);
    entry.root.removeFromParent();
    for(const row of entry.meshes)row.focus?.geometry.dispose();
    const skins=new Set(entry.meshes.map(({part})=>part.skeleton).filter(Boolean));
    for(const skin of skins)skin.dispose();
    this.entries.delete(id);
    this.playerState.delete(id);
  }

  dispose(){
    for(const [id,entry] of this.entries)this.remove(id,entry);
    for(const fx of this.departures)fx.dispose();
    this.departures.clear();
    for(const variants of Object.values(this.feedbackMaterials)){
      for(const material of variants.values())material.dispose();
      variants.clear();
    }
    this.visible.clear();
    this.pending.clear();
    this.chargeVfx?.dispose();
    this.chargeVfx=null;
    this.sodanTool?.dispose();
    this.sodanSleeves?.dispose();
    this.sodanTool=this.sodanSleeves=null;
    this.toolVfx?.dispose();
    this.toolVfx=null;
    this.stanceAura?.dispose();
    this.stanceAura=null;
    this.beastBreath?.dispose();
    this.beastBreath=null;
  }

  restorePose(entry){entry.motionPose?.restore();}

  // Wheels turn by the ground that passes under them, whoever moves the body.
  rollWheels(entry,kind){
    const spec=this.manifest[kind].rolling;
    if(!spec)return;
    const {position,rotation,scale}=entry.root,last=entry.rolled??={x:position.x,z:position.z,angle:0};
    const dx=position.x-last.x,dz=position.z-last.z;
    if(Math.hypot(dx,dz)<1.5)last.angle=(last.angle+(dx*Math.sin(rotation.y)+dz*Math.cos(rotation.y))/(spec.radius*scale.x))%(Math.PI*2);
    last.x=position.x;last.z=position.z;
    entry.wheels??=spec.bones.map(name=>entry.rig.getObjectByName(name));
    for(const wheel of entry.wheels)wheel?.rotateX(last.angle);
  }

  // The position this renderer shows for the current display fraction. A
  // camera that follows the authoritative 30 Hz position instead moves in
  // steps against the interpolated body it is looking at.
  presentedWorld(e,u,fraction=1){
    const worldAt=e.actorWorld?.(u);
    const hpx=worldAt&&e.worldBodies?.motionState?.(u,this.viewMotion??={},renderMotionOptions);
    if(!hpx)return worldAt;
    const alpha=this.battle===e.b&&this.displayTick===e.b.hpxClock?.tick?Math.max(fraction,this.displayAlpha):fraction;
    const view=this.viewPresentation??={interpolated:{x:0,y:0,z:0},interpolatedVelocity:{x:0,y:0,z:0}};
    const {x,y,z}=sampleMotionInterval(motionPresentation(e).get(u),worldAt,hpx,alpha,view).position;
    return {x,y,z};
  }

  // HPX can leave a walking body unsupported for a tick across a seam or a
  // few centimetres of step, and at every other stride on a steep way down.
  // `height` is how far below the ground still is.
  // The body, its position and its landing remain HPX's; only the pose
  // selection keeps the stride until the body either regains support or is
  // actually falling. `hpx` is this renderer's copy.
  bridgeSupport(entry,u,hpx,height=0){
    const last=entry.support;
    if(hpx.ground&&!hpx.flying){
      // The tick that touches down again pays no gait yet; the walk goes on.
      if(!hpx.locomoting&&last?.bridged&&last.locomoting&&!hpx.forced&&!u.dead&&hpx.time-last.at<=supportBridge+touchdown&&
        (last.landed===undefined||last.landed===hpx.time)){
        last.landed=hpx.time;last.ground=hpx.ground;hpx.locomoting=true;
        return;
      }
      entry.support={ground:hpx.ground,locomoting:hpx.locomoting,at:hpx.time};
      return;
    }
    if(!last||!hpx.airborne||u.dead||hpx.forced||hpx.jump||hpx.legacyVoluntary||hpx.carried||hpx.rush)return;
    const since=hpx.time-Math.max(last.at,hpx.airAt??last.at),n=last.ground.normal;
    // Down a slope the way itself falls; only what is faster is a fall.
    const way=n?.z>.3?Math.min(0,-(hpx.velocity.x*n.x+hpx.velocity.y*n.y)/n.z):0;
    // A foot about to touch down does not take up the falling pose for a frame.
    const lands=last.bridged&&hpx.time-last.at<=supportBridge+touchdown&&height<=-hpx.velocity.z*touchdown;
    if(since<0||!lands&&(hpx.time-last.at>supportBridge||height>supportHeight||hpx.velocity.z<way-supportFallSpeed))return;
    last.bridged=true;last.landed=undefined;
    last.pace=Math.hypot(hpx.velocity.x,hpx.velocity.y,way);
    hpx.airborne=false;
    hpx.ground=last.ground;
    hpx.locomoting=last.locomoting;
  }

  // A decision changes where a beast faces in one tick. Its body turns there;
  // only one that was not in the picture is simply found so.
  turnBody(entry,yaw,now,placement,rate){
    const last=entry.turned,dt=now-(last?.at??Infinity);
    if(!(dt>=0&&dt<=.25)||placement?.teleport&&last.placement!==placement)return yaw;
    const arc=Math.atan2(Math.sin(yaw-last.yaw),Math.cos(yaw-last.yaw));
    return last.yaw+THREE.MathUtils.clamp(arc*(1-Math.exp(-16*dt)),-rate*dt,rate*dt);
  }

  // HPX pays no gait for the instant a stride spends off the ground. The legs
  // would hold still in it, so the picture adds the way the body really went.
  bridgedGait(entry,time){
    const support=entry.support,passed=time-(entry.gaitAt??time);
    entry.gaitAt=time;
    if(support?.bridged&&support.locomoting&&passed>0&&passed<.1)entry.gaitCarry=(entry.gaitCarry??0)+support.pace*passed;
    return entry.gaitCarry??0;
  }

  // allies.js commits instant group actions without projectile or beast
  // wind-up events. Read the new tail only, including simultaneous actors.
  // A loaded battle starts at its existing tail. Never replay saved history.
  allySignals(scene,b,now){
    let signals=this.motions.get(scene);
    const log=b.honroState?.combatLog,tail=log?.at(-1);
    if(!tail||tail===this.lastAllyAction)return signals;
    const from=log.lastIndexOf(this.lastAllyAction)+1;
    this.lastAllyAction=tail;
    for(let i=from;i<log.length;i++){
      const {actor,action}=log[i];
      if(!Object.hasOwn(allyClips,action))continue;
      const unit=b.units.find(u=>u.id===actor);
      if(!unit?.honroAlly||unit.dead)continue;
      const entry=this.manifest[modelKind(unit,b)];
      const name=entry?.npc&&allyClips[action].find(clip=>entry.clips[clip]);
      if(!name)continue;
      if(!signals)this.motions.set(scene,signals=new Map());
      signals.set(actor,{name,at:now,physicsAt:b.hpxClock?.time});
    }
    return signals;
  }

  // Who matters to this one now: the nearest wakeful enemy, or whoever is close by.
  // Kept for a third of a second at a time, as attention is.
  regard(b,entry,u,now){
    const kept=entry.noticed;
    if(kept&&now>=kept.at&&now-kept.at<.33)return kept;
    let foe=null,threat=Infinity,friend=null,close=450;
    for(const other of b.units)if(other!==u&&!other.dead){
      const d=Math.hypot(other.x-u.x,other.y-u.y);
      if(other.side!==u.side&&(other.side!==1||other.awake)){if(d<threat){threat=d;foe=other;}}
      else if(d<close){close=d;friend=other;}
    }
    return entry.noticed={at:now,threat,who:(threat<1600?foe:friend)?.id??null};
  }
  // A point between the eyes of another, or null.
  eyesOf(entry,id){
    const other=id==null?null:this.entries.get(id),head=other?.humanFace?.head??null;
    if(!other)return null;
    const at=entry.regarded??=new THREE.Vector3();
    return head?at.setFromMatrixPosition(head.matrixWorld).setY(at.y+.07):at.copy(other.root.position).setY(at.y+.9);
  }

  // Whom a foe that has found its prey keeps its eyes on, at the face.
  quarry(e,u){
    const prey=e.preyOf?.(u),at=prey&&e.actorWorld(prey);
    return at&&(this.facePoint??=new THREE.Vector3()).set(at.x,at.z+Math.min(1.42,(prey.h??99)/e.combat3d.scale*.86),at.y);
  }

  setPose(entry,subject,seconds,layers={}){
    if(entry.sword){
      const windup=subject.swordWindup;
      if(windup===undefined)entry.quickDraw=null;
      else if(entry.quickDraw==null&&entry.sample){
        const {clip,phase}=entry.sample;
        entry.quickDraw=hwigyeomWeaponOwner(clip,phase)==='hand_r'?false:{phase:clip==='Draw'?phase:0};
      }
      // A tap can release from partially sheathed before charge animation
      // finishes. Use the authored pull during the existing melee windup.
      if(entry.quickDraw&&windup<.64){
        subject={...subject,clip:'Draw',phase:THREE.MathUtils.lerp(entry.quickDraw.phase,1,windup/.64)};
      }
    }
    const clip=entry.model.clips.get(subject.poseClip??subject.clip)??entry.model.clips.get('Idle');
    const prev=entry.sample;
    const other=subject.blend&&entry.model.clips.get(subject.blend.name);
    const blend=other&&{...subject.blend,clip:other,only:subject.upper?this.upperNodes(entry):subject.sheathes?entry.sheathingNodes:undefined};
    const restart=subject.receipt!==undefined&&subject.receipt!==prev?.receipt;
    const physicsClock=subject.motionTime!==undefined&&prev?.motionTime!==undefined;
    const pose=entry.motionPose;
    const elapsed=prev?(physicsClock?subject.motionTime-prev.motionTime:seconds-prev.sampledAt):0;
    const clock=(pose?.clock??0)+Math.max(0,elapsed);
    const impact=subject.physical&&['JumpStart','LandSoft','LandHard'].includes(clip.name);
    const raisingBow=entry.kind==='seolo'&&clip.name==='Draw'&&layers.aim&&prev?.clip==='Idle';
    // Cancel ends with her hand at the quiver; it comes down to her side in
    // this transition, a half turn of the arm (.13 s whipped it down, .34 still
    // fell a hand's length a frame).
    const loweringArm=entry.kind==='seolo'&&clip.name==='Idle'&&prev?.clip==='Cancel';
    const duration=raisingBow?.24:loweringArm?.46:impact?(clip.name==='JumpStart'?.11:.075):!!subject.upper!==!!prev?.upper&&clip.name!=='Release'&&clip.name!=='Hurt'?.24:clip.name==='Release'?.06:
      clip.name==='Hurt'||clip.name==='Death'?.08:subject.castContact?.24:subject.sheathes?walkOffBlend:entry.sword?.075:.13;
    const tick=clip.name==='Idle'&&!subject.active&&!subject.sheathes?Math.floor(seconds*18+entry.stagger):null;
    const phase=subject.posePhase??subject.phase;
    const weaponOwner=entry.sword&&(subject.sheathes||subject.upper&&blend?hwigyeomWeaponOwner(blend.name,blend.phase):hwigyeomWeaponOwner(clip.name,subject.phase));
    if(subject.castContact)entry.castContactClip=clip;
    else if(entry.castContactClip!==clip)entry.castContactClip=null;
    // Handing the blade between hand and scabbard, either way, or halfway along.
    const protectsGrip=entry.sword&&((prev&&weaponOwner!==prev.weaponOwner)||weaponOwner&&subject.swordDeadline!==undefined)||
      entry.castContactClip===clip;
    let exact;
    if(protectsGrip){
      // The hands and held props arrive exactly; the body still blends.
      entry.contactNodes??=new Set((pose?.nodes??[]).filter(node=>
        /^(?:hand_[lr]|Held|Sword|Sheath|Gourd|Paper|Totem|PalmCast|BellLip)$/.test(node.name)));
      exact=entry.contactNodes;
    }
    if(entry.heldArrowMesh)entry.heldArrowMesh.visible=false;
    if(pose&&tick!==null&&tick===entry.tick&&pose.clip===clip&&!pose.transition)pose.restore();
    else pose?.composeBase(clip,phase,clock,{transition:duration,reset:!prev||elapsed<0||elapsed>.25,exact,loop:loop(clip.name),blend,restart,
      lag:prev&&entry.castContactClip===clip&&pose.clip===clip?Math.max(0,elapsed-Math.max(0,seconds-prev.sampledAt)):0});
    if(subject.reach||entry.gaitReach)poseGaitReach(entry,this.manifest[entry.kind],subject.reach??1,subject.phase,Math.max(0,Math.min(.25,elapsed)));
    // Warden rigs have two articulated roots and a crown. Layer the
    // contact tell over the freshly sampled Prepare pose, never HPX.
    if(subject.tell&&pose&&(entry.kind==='pier_warden'||entry.kind==='ferry_warden')){
      const bones=entry.wardBones??=Object.fromEntries(pose.nodes.map(n=>[n.name,n]));
      const weight=THREE.MathUtils.smoothstep(phase,0,.8);
      if(subject.tell==='tremor'&&bones.rootR){
        bones.rootR.position.y+=.18*weight;
        bones.rootR.rotateX(.32*weight);
      }else if(subject.tell==='sweep')bones.crown?.rotateY(.58*weight);
      else if(subject.tell==='fall')bones.crown?.rotateX(-.28*weight);
      else if(subject.tell==='push')bones.crown?.rotateX(.28*weight);
    }
    entry.tick=tick;
    entry.sample={clip:subject.poseClip?subject.clip:clip.name,phase:subject.phase,sampledAt:seconds,
      upper:!!subject.upper,motionTime:subject.motionTime,weaponOwner,receipt:subject.receipt};

    const {contact,stride,seat,gestures,lowReady,aim,staff,staffCast,bow,weaponContact,firstPerson}=layers;
    bow?.rig.sample();
    let strike;
    if(contact)strike=applySeoloFootContact(entry,contact.subject,contact.locomotion,contact.time,contact.support);
    else if(stride)strike=steadyWalk(entry,stride);
    if(seat)tavernStandPose(entry,seat.pose,seat.elapsed);
    // The scene's body settle owns pelvis/legs. Gesture and grip layers
    // then consume that pose in the same order across all consumers.
    if(lowReady>0)poseSeoloLowReady(entry,lowReady);
    for(const gesture of gestures??[]){
      setCutscenePose(entry,gesture.name,gesture.weight,gesture.rest,gesture.seated,gesture.additive,gesture.seat);
    }
    if(layers.wheel)poseWheel(entry,layers.wheel);
    else if(entry.wheelElbow)entry.wheelElbow=null;
    if(staff)fitStaffContact(entry,subject,staff.sockets,staff.support,prev&&elapsed>=0&&elapsed<=.25?elapsed:Infinity);
    else if(entry.staffSole)entry.staffSole.weight=0;
    if(staffCast)poseStaffCast(entry,staffCast);
    if(aim)poseSeoloAim(entry,{...aim,launch:this.carryAim(entry,aim.launch,!!subject.upper,elapsed)});
    if(bow)bow.rig.place(bow.time,bow.preparation,bow.restTime);
    if(weaponOwner==='SwordStow')followSheath(entry);
    if(weaponContact)translateWeaponContact(entry,weaponContact.name,weaponContact.offset);
    // inActorFrame restores the world matrices of the entire hierarchy.
    // Publish here only if a later layer can have changed that result.
    const presented=firstPerson&&this.presentTool(entry,firstPerson,!entry.sword||weaponOwner==='hand_r');
    if(!presented&&(!aim||bow||weaponOwner==='SwordStow'||weaponContact))entry.root.updateWorldMatrix(true,true);
    if(!aim&&!firstPerson)closeBowGrip(entry,bow?bow.rig.hold:1);
    // STANCE-SHOW regrip, last: it updates the matrices it changes.
    if(entry.stanceMotion?.regrip)poseStanceRegrip(entry,entry.stanceMotion);
    if(layers.ground&&subject.clip==='Death')layDroppedGear(entry.rig,entry.kind,{phase:subject.phase,origin:entry.root.position,support:layers.ground});
    if(layers.mark>.004)this.faceMark(entry,layers.mark);
    hangCloth(entry,prev?elapsed:undefined);
    this.poseFace(entry,subject,seconds,layers);
    return strike;
  }

  // The hands go with the words: up as a line begins, down when it is said.
  // A talking clip is three gestures, each at rest where it starts, and the
  // next line of the same person begins with the next.
  handsOf(entry,line,now,dt,clips,stance){
    const hands=entry.hands??={line:null,from:0,part:Math.floor(personalDelay(entry.kind)*7)%3,amount:0};
    if(hands.line!==line){hands.line=line??null;hands.due=!!line;}
    // Cut off in the middle of a gesture they come down before the next.
    if(hands.due&&hands.amount<.08){hands.due=false;hands.from=now;hands.part=(hands.part+1)%3;hands.stop=now+Math.max(1.5,speechOf(line[1]).duration-.25);}
    hands.amount+=((line&&!hands.due&&now<hands.stop?1:0)-hands.amount)*(1-Math.exp(-dt*(hands.due?9:5)));
    const name=(stance??'')+'Talk';
    return hands.amount>.01&&clips[name]?{name,phase:((now-hands.from)/clips[name]+hands.part/3)%1,amount:hands.amount}:null;
  }

  // A told scene: the speaker means the words, the others answer them, and a
  // staged gesture has the last say.
  sceneFace(b,entry,u,cutscene,acting,seconds){
    const row=cutscene.dialogue?.lines?.[cutscene.dialogue.index],speaking=cutscene.speakerId===u.id;
    if(this.spokenRow!==row){
      if(this.speakerNow!==cutscene.speakerId){this.spokeBefore=this.speakerNow;this.speakerNow=cutscene.speakerId;}
      this.spokenRow=row;this.spokenAt=seconds;
    }
    const told=row&&row[0]!=='서술'?expressionOf(row[1],row[2]?.portraitExpression):null,staged=acting.weight>.05?gestureFace(acting.pose):null;
    const mix=[];
    if(staged)mix.push([staged,.8*acting.weight]);
    const left=1-(staged?.8*acting.weight:0);
    if(speaking&&told)mix.push([told,.9*left]);
    else if(told)mix.push([answerTo(told),.55*left]);
    else if(entry.feeling)for(const [name,weight] of entry.feeling.mix)mix.push([name,weight*.6*left]);
    const partner=speaking?this.spokeBefore??this.regard(b,entry,u,seconds).who:cutscene.speakerId;
    return {mood:{mix,focus:speaking?.2:.1},speech:speaking&&row?speechOf(row[1]):null,spokenAt:this.spokenAt,hears:!speaking&&!!row,
      target:partner===u.id?null:this.eyesOf(entry,partner)};
  }

  // Blink, gaze and lips go over the finished body pose.
  poseFace(entry,subject,seconds,{aim,face}={}){
    HumanFace.of(entry)?.update(seconds,{...faceMood(subject,aim,entry.feeling),...face});
  }

  // Who aims looks where he aims. The stance turns the ribs side-on and took the
  // face with them, some twenty degrees off the mark; the neck brings it back.
  faceMark(entry,weight){
    const {rig,root}=entry,own=entry.markNeck??=(()=>{
      const head=rig.getObjectByName('head'),neck=rig.getObjectByName('neck_01');let ahead=null;
      rig.traverse(o=>{const i=o.isSkinnedMesh&&!ahead?o.skeleton.bones.indexOf(head):-1;if(i>=0)ahead=new THREE.Vector3(0,0,1).transformDirection(o.skeleton.boneInverses[i]);});
      return {head,neck,ahead};
    })();
    if(!own.head||!own.ahead)return;
    own.head.updateWorldMatrix(true,false);
    const face=own.ahead.clone().transformDirection(own.head.matrixWorld),front=new THREE.Vector3(0,0,1).transformDirection(root.matrixWorld);
    const off=Math.atan2(front.x,front.z)-Math.atan2(face.x,face.z),turn=THREE.MathUtils.clamp(Math.atan2(Math.sin(off),Math.cos(off)),-.7,.7)*weight;
    for(const [bone,share] of own.neck?[[own.neck,.35],[own.head,.65]]:[[own.head,1]]){
      bone.parent.updateWorldMatrix(true,false);
      const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
      hipTurn.setFromAxisAngle(hipParentAxis.set(0,1,0),turn*share);
      bone.quaternion.premultiply(parent.clone().invert().multiply(hipTurn).multiply(parent));
      bone.updateMatrixWorld(true);
    }
  }

  // Walking, the shoulders rise and fall with the step. Hands held to a point in
  // the air folded and opened both elbows at every one of them: bow, arrow and
  // hands go with the chest, and stand still again when the feet do.
  carryAim(entry,launch,walking,elapsed){
    const own=entry.aimCarry??={level:null,weight:0},dt=elapsed>=0&&elapsed<=.25?elapsed:null;
    const joint=side=>{const bone=entry.rig.getObjectByName('upperarm_'+side);bone.updateWorldMatrix(true,false);return bone.matrixWorld.elements[13];};
    const height=(joint('l')+joint('r'))/2-entry.root.position.y;
    if(own.level===null||dt===null){own.level=height;own.weight=0;return launch;}
    own.level+=(height-own.level)*(1-Math.exp(-dt*2.2));
    own.weight+=((walking?1:0)-own.weight)*(1-Math.exp(-dt*9));
    if(!launch||own.weight<.004)return launch;
    const rise=THREE.MathUtils.clamp(height-own.level,-.06,.06)*own.weight;
    const nock=launch.nock.clone(),tip=launch.tip.clone();nock.y+=rise;tip.y+=rise;
    return {...launch,nock,tip};
  }

  // Everything above the hips, and the scabbard: what aims while the legs walk.
  upperNodes(entry){
    if(entry.sheathingNodes)return entry.sheathingNodes;
    if(!entry.upper){entry.upper=new Set();entry.rig.getObjectByName('spine_01')?.traverse(node=>entry.upper.add(node));}
    return entry.upper;
  }
  // The way a blow was going, for the body to give to.
  struck(id,{x,y},weight){
    const entry=this.entries.get(id),n=Math.hypot(x,y);
    if(entry&&n>1e-4)entry.struck={x:x/n,y:y/n,power:HIT.lean+HIT.leanHeavy*weight,age:0};
  }
  returnDraw(entry,dt){
    const {drawClip,chargeDraw,model}=entry;
    return entry.sword?hwigyeomReturnPhase(drawClip,chargeDraw,entry.swordChargeSkill,model.clips,dt):
      Math.max(0,chargeDraw-dt/model.clips.get(drawClip).duration);
  }

  presentTool(entry,{hold,angle,elevation,portrait,step,holdCharge},inHand){
    // Start the lens with aim. Ownership only gates the sword arm and
    // its socket, never the camera following the draw.
    const presenting=hold&&(inHand||entry.firstPersonHold);
    const blend=entry.firstPersonHold=THREE.MathUtils.lerp(entry.firstPersonHold??0,presenting?1:0,step);
    // The upright hold starts only at hand ownership. Ease into its large
    // rotation from the draw without moving the lens or changing grip time.
    const upright=(hold??entry.firstPersonLayer)?.point?.along;
    // A stance switch carries the tool back to its place: the held pose lets go.
    const weight=(upright?THREE.MathUtils.smoothstep(blend,0,1):blend)*(1-(entry.stanceStowing??0));
    entry.firstPersonLens=entry.focusSocket=null;entry.focusSettled=false;
    if(!hold&&blend<.01){
      entry.firstPersonHold=0;
      entry.firstPersonLayer=entry.holdReach=entry.holdArm=entry.casterReach=entry.casterHeld=null;
      return;
    }
    inActorFrame(entry.root,()=>{
      if(!hold){
        // Preserve the authored stroke and ease out from the last held arm.
        if(entry.firstPersonLayer)poseFirstPersonHold(entry,{...entry.firstPersonLayer,release:true,weight},inHand);
        return;
      }
      // Read the eyes and shoulder after this frame's base and support layers.
      let frame;
      if(hold.hand){
        const eye=entry.eyeBone.getWorldPosition(new THREE.Vector3());
        const arm=entry.rig.getObjectByName(hold.hand[0]<0?'upperarm_r':'upperarm_l');
        const shoulder=arm.getWorldPosition(new THREE.Vector3());
        const yaw=Math.PI/2+angle*Math.PI/180-entry.root.rotation.y;
        frame=firstPersonHoldFrame(hold,[eye.x,shoulder.y,shoulder.z],elevation,portrait,holdCharge,yaw);
        entry.firstPersonLens=frame.lens;
      }
      if(!presenting)return;
      const layer=entry.firstPersonLayer={...hold,at:frame?.at??hold.origin,along:frame?.along,edge:frame?.edge,weight};
      poseFirstPersonHold(entry,layer,inHand);
      // Reach limits and partial entry move the real socket away from its goal.
      if(hold.hand&&inHand){entry.focusSocket=entry.rig.getObjectByName(hold.socket);entry.focusSettled=weight>=.985;}
    });
    return true;
  }

  setFeedback(entry,style){
    if(entry.feedback===style)return;
    entry.feedback=style;
    // Spirit intensity varies with each actor's position.
    const cache=style==='spirit'||style==='sightSpirit'||style==='remnant'||style==='soul'
      ?((entry.pulses??={})[style]??=new Map()):this.feedbackMaterials[style];
    const styledMaterial=material=>{
      if(!cache.has(material)){
        const variant=carryRebirth(material,material.clone());
        if(style==='remnant'){
          variant.transparent=true;
        }else if(style==='soul'){
          // Someone who has already died and is still standing here. Paler than
          // the living, and a little of what is behind shows through.
          variant.color?.lerp(new THREE.Color('#aebfc6'),.5);
          variant.emissive?.set('#5d7480');variant.emissiveIntensity=.42;
          variant.transparent=true;variant.opacity=(variant.opacity??1)*.7;
        }else if(['concealed','spirit','sightSpirit','spiritForecast','sightSpiritForecast'].includes(style)){
          const sight=style==='sightSpirit'||style==='sightSpiritForecast';
          const predicted=style==='spiritForecast'||style==='sightSpiritForecast';
          variant.color?.lerp(new THREE.Color(predicted?'#fff0a0':sight?'#c5efe1':style==='concealed'?'#9c9694':'#c09ba9'),predicted?.82:sight?.76:.63);
          variant.emissive?.set(predicted?'#a47720':sight?'#6ccebf':style==='concealed'?'#191617':'#725062');
          variant.emissiveIntensity=predicted?1.15:sight?1.55:style==='concealed'?.27:.86;
          variant.transparent=true;
          variant.opacity=(variant.opacity??1)*(sight?.97:style==='concealed'?.21:.86);
          variant.depthWrite=false;
        }else if(style==='selected'){
          const ivory=new THREE.Color('#f1dcb0');
          variant.color?.lerp(ivory,.065);
          variant.emissive?.set('#514023');
          variant.emissiveIntensity=.72;
        }else{
          if(style!=='hover')variant.color?.multiply(new THREE.Color(style==='hurt'?'#f4c4b8':'#fff4b3'));
          variant.emissive?.set(style==='hover'?'#30270f':style==='hurt'?'#1c0503':'#443810');
        }
        cache.set(material,variant);
      }
      return cache.get(material);
    };
    for(const {part,material} of entry.meshes){
      part.material=cache?(Array.isArray(material)?material.map(styledMaterial):styledMaterial(material)):material;
    }
  }

  // The idle guide recalls the last shot. The hand waits at the start
  // of the draw, where a tap actually fires. Letting go without firing
  // unwinds the displayed draw, even when interrupted by another press.
  aimFrame(e,input,seconds,dt){
    const {skill,aiming,charging,power,angle,elevation}=input,u=e.active;
    if(!aiming||!u||modelKind(u,e.b)!=='seolo')return Object.freeze(input);
    const prev=this.battle===e.b?this.entries.get(u.id)?.drawFrame:null;
    const elapsed=prev?Math.min(dt,Math.max(0,seconds-prev.seconds)):0;
    const target=charging?THREE.MathUtils.clamp(power,0,1):0;
    // Release the remaining tension at a diminishing rate. Re-pressing
    // takes over when the new pull reaches the returning hands. The
    // ballistic preview and submission always use the actual input.
    const returning=prev&&prev.draw>target;
    const draw=returning?Math.max(target,Math.max(0,Math.sqrt(prev.draw)-elapsed/.22)**2):target;
    const state=e.seoloLaunchState?.(u,skill,angle,draw,0,{elevation,nockDraw:draw});
    const launchState=state??(input.focus?e.seoloLaunchState?.(u,input.fallbackSkill,angle,draw,0,{nockDraw:draw}):null);
    const blocked=!!launchState?.obstruction;
    const fold=THREE.MathUtils.clamp((prev?.fold??0)+(blocked?1:-1)*elapsed/.18,0,1);
    return Object.freeze({...input,seconds,draw,launchState,blocked,fold});
  }

  prepareCharge(){
    if(!this.chargeVfx){
      this.chargeVfx=new ChargeVfx();
      this.group.add(this.chargeVfx.object);
    }
    return this.chargeVfx;
  }

  // The sigil sits on the real launch point and axis; the stance is the one
  // locked when the hold began, so a cast and its charge never disagree.
  chargeFeedback(e,scene,actor,skill,power,dt,seconds,camera,frame){
    if(power===null){
      this.chargeVfx?.update(null,dt,seconds,camera,0,scene.reducedMotion?.matches);
      return;
    }
    // In first person the hand presents the tool before the lens; elsewhere
    // the sigil starts where the shot does.
    const origin=(frame?.focus?this.focusTool(actor.id):null)??scene.pred?.points?.[0]?.xyz??e.projectileOrigin(actor,skill,actor.angle).xyz??e.aimWorld(actor);
    const heading=-(frame?.angle??actor.angle)*Math.PI/180,pitch=(frame?.elevation??e.aimElevation(actor,skill)?.angle??0)*Math.PI/180;
    this.chargeDirection.set(Math.cos(pitch)*Math.cos(heading),Math.sin(pitch),Math.cos(pitch)*Math.sin(heading));
    this.chargeOrigin.set(origin.x,origin.z,origin.y);
    // A leap launches the whole body from the feet; gather at the chest
    // there, where the charge can be seen.
    const foot=this.entries.get(actor.id)?.root.position.y;
    if(foot!==undefined&&this.chargeOrigin.y<foot+.9)this.chargeOrigin.y=foot+1.15;
    const locked=frame?.stanceCast;
    const stance=locked===undefined?e.stance?.current?.(actor)?.id:locked?.id;
    this.prepareCharge().update({origin:this.chargeOrigin,direction:this.chargeDirection,power,cls:actor.cls,
      branch:chargeBranch(skill),stance,color:skill.color},dt,seconds,camera,scene.canvas?.height,scene.reducedMotion?.matches);
  }

  // Sodan's tool charge motion: ghost fire, talisman script, bell (SODAN-TOOL-1).
  sodanToolFrame(entry,u,subject,aiming,power,skill,dt,seconds,scene){
    if(aiming&&skill?.id)entry.sodanToolSkill=skill.id;
    const firstPerson=!!scene.firstPersonView?.();
    const heading=-u.angle*Math.PI/180;
    this.sodanAim??=new THREE.Vector3();
    this.sodanAim.set(Math.cos(heading),0,Math.sin(heading));
    const state=sodanToolState({skill:entry.sodanToolSkill,aiming,charging:power!==null&&power!==undefined,power,
      clip:subject.clip,phase:subject.phase,firstPerson,aim:this.sodanAim});
    const lens=firstPerson&&entry.firstPersonHold>.02;
    if(lens||this.sodanSleeves){
      this.sodanSleeves??=new SodanLensSleeves(THREE,this.group);
      this.sodanSleeves.update(entry,lens);
    }
    if(!this.sodanTool&&!state)return;
    if(!this.sodanTool){this.sodanTool=new SodanToolVfx();this.group.add(this.sodanTool.object);}
    this.sodanTool.update(entry,state,dt,seconds,scene.reducedMotion?.matches);
  }

  update(e,dt,charging,seconds,scene,camera,forecast,charge,resolveLens){
    const b=e.b,now=seconds,tick=b.hpxClock?.tick;
    const restingWalk=e.flow&&!e.flow.motion;
    const fraction=restingWalk?1:scene.motionAlpha??1;
    const alpha=this.battle===b&&this.displayTick===tick?Math.max(fraction,this.displayAlpha):fraction;
    this.displayTick=tick;
    this.displayAlpha=alpha;
    const previous=motionPresentation(e);
    // The declared display clock, rather than the number of draw calls,
    // owns charge/cancel advances. Inputs may still be read at dt=0.
    const shown=this.battle===b&&this.lastDisplay!==undefined?Math.max(0,seconds-this.lastDisplay):undefined;
    dt=shown===undefined?dt:Math.min(dt,shown);
    this.lastDisplay=seconds;
    const fresh=this.battle!==b,reduced=scene.reducedMotion?.matches;
    const clock=b.hpxClock?.time??seconds;
    // Dialogue and resting walkers can both let HPX sleep. The display
    // clock still finishes a stop or turn before settling into a seat.
    if(fresh)this.talked=0;
    else if((scene.cutscene?.dialogue||restingWalk)&&clock===this.battleClock)this.talked+=shown??0;
    this.battleClock=clock;
    if(fresh){
      this.dispose();
      this.summons=new Set(b.units.filter(u=>u.summoned).map(u=>u.id));
      this.battle=b;
      this.lastAllyAction=b.honroState?.combatLog?.at(-1);
      this.origin=now;
    }
    for(const fx of this.departures){
      const age=(clock-fx.at)/.68;
      if(reduced||age>=1||age<0){fx.dispose();this.departures.delete(fx);}
      else fx.update(age);
    }
    this.visible.clear();
    this.launches.clear();
    const chargeActor=e.active;
    // Standalone motion inspection also enters through this boundary.
    if(charge&&charge.aiming===undefined)charge=this.aimFrame(e,{...charge,charging,angle:chargeActor?.angle,
      elevation:scene.artilleryElevation,aiming:!!scene.aimMode?.()&&!scene.uiBlocked?.(),focus:!!scene.firstPersonView?.()},seconds,dt);
    const chargeSkill=charge?.skill;
    const chargePower=charging&&e.usesHybridAim&&chargeActor&&chargeSkill&&Number.isFinite(charge.power)&&
      charge.aiming?THREE.MathUtils.clamp(charge.power,0,1):null;
    const preparing=e.usesHybridAim&&e.canAct()&&charge?.aiming&&chargeSkill?chargeActor:null;
    const active=new Set();
    const signals=this.allySignals(scene,b,now);
    const prepareView=()=>{
      if(camera){
        this.viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        this.frustum.setFromProjectionMatrix(this.viewProjection);
        scene.prepareShadowView?.(camera,b);
      }
      this.chargeFeedback(e,scene,chargeActor,chargeSkill,chargePower,dt,seconds,camera,charge);
    };
    if(!resolveLens)prepareView();
    for(const shot of b.projectiles){
      if(shot.echoSource&&!shot.echoDelay){
        const echo=this.launches.get(shot.echoSource);
        if(!echo||shot.age<echo.age)this.launches.set(shot.echoSource,shot);
      }
      const last=this.launches.get(shot.owner);
      if(!last||shot.age<last.age)this.launches.set(shot.owner,shot);
    }
    const units=resolveLens&&chargeActor&&b.units[0]!==chargeActor?[chargeActor,...b.units.filter(u=>u!==chargeActor)]:b.units;
    // Beasts that outlived the fight have slipped off before people talk it over.
    if(b.phase==='won'&&scene?.cutscene?.dialogue?.after==='outcome')this.settled=b;
    // Nor do they stand among the bodies: only a warden stays where it came down.
    const talkers=this.settled===b&&b.phase==='won'?b.units.filter(u=>u.side===0&&!u.dead):[];
    const lens=talkers.length?camera?.position:null,underLens=u=>{
      const at=lens&&e.actorWorld?.(u);
      return !!at&&Math.hypot(at.x-lens.x,at.y-lens.z,at.z-lens.y)<7;
    };
    for(const u of units){
      if(u.eaterCapturedBy||u.honroMonsterState?.mergedInto||u.summonDismissed)continue;
      // A post that has been brought down lies there in two halves (rebirth/act1/snapped.mjs).
      if(u.dead&&this.kit?.fallen.has(u.id))continue;
      if(u.hpx?.removed||this.settled===b&&b.phase==='won'&&u.side===1&&!u.dead)continue;
      if(talkers.length&&u.side===1&&u.dead&&!u.honroMidboss&&u.id!=='boss'&&(talkers.some(a=>Math.hypot(a.x-u.x,a.y-u.y)<1600)||underLens(u)))continue;
      const kind=modelKind(u,b);
      if(!kind||!this.manifest[kind]&&!staticModels.has(kind))throw Error(`Missing campaign 3D actor for ${u.id} (${kind})`);
      if(!this.models.has(kind)){
        this.requestMissing(kind);
        continue;
      }
      let entry=this.entries.get(u.id);
      if(entry&&entry.kind!==kind){this.remove(u.id,entry);entry=null;}
      if(!entry){
        entry=this.createEntry(u,kind,b.honroStage);
        // The bearer can be outside the opening camera. Install his actual
        // weapon material before compileField walks the deployed cast.
        if(this.rebirth&&kind==='damheo'){
          this.toolVfx??=new ToolVfx(this.group);
          this.toolVfx.stakeGlyphs(entry,null,0,true);
        }
        // Offscreen spirits first enter the aim camera with transparent
        // feedback. Compile their real material with the deployed cast.
        if(u.spiritHidden)this.setFeedback(entry,actorFeedbackStyle(u,e,scene,forecast));
      }
      active.add(u.id);
      if(u.summoned){
        if(!this.summons.has(u.id)){
          this.summons.add(u.id);
          entry.appearedAt=clock;
        }
        entry.summonAlive=!u.dead;
      }
      const p=center(u),body=actorBody(u),worldAt=e.actorWorld?.(u);
      const hpx=e.worldBodies?.motionState?.(u,this.bodyMotion,renderMotionOptions);
      if(hpx?.placement?.teleport&&entry.footPlacement!==hpx.placement){
        entry.seoloFoot=null;
        if(entry.idleContact)entry.idleContact.surface=null;
      }
      entry.footPlacement=hpx?.placement;
      if(hpx){
        const below=hpx.airborne&&entry.support&&worldAt?e.combat3d.support(worldAt.x,worldAt.y,worldAt.z+.035):null;
        this.bridgeSupport(entry,u,hpx,hpx.airborne?worldAt&&below?worldAt.z-below.z:Infinity:0);
      }
      // Aiming and weapon contact constrain the rig at the weapon, without
      // switching the whole actor to a different clock or root position.
      const renderAt=sampleMotionInterval(previous.get(u),worldAt,hpx,alpha,this.presentation);
      const atWorld=renderAt.position;
      if(atWorld){
        entry.root.position.set(atWorld.x,atWorld.z,atWorld.y);
        const floor=e.combat3d.support(atWorld.x,atWorld.y,atWorld.z+.035);
        entry.foot.set(atWorld.x,floor?.z??atWorld.z,atWorld.y);
      }else{
        this.terrain.position(p.x,p.y,0,entry.foot);
        entry.root.position.copy(entry.foot);
        entry.root.position.y+=body.lift/pixelsPerMetre;
      }
      const scale=actorVisualScale(u,b.honroStage);
      entry.root.scale.setScalar(scale);
      const [base,top,radius,half=0]=actorGeometry(u,b.honroStage).envelope;
      const rx=Math.max(.18,(radius+half)*scale),depth=Math.max(.2,radius*scale);
      const at=entry.root.position,bottom=at.y+base*scale,height=(top-base)*scale;
      if(kind==='refuge_gate'){
        const yaw=b.tvCteEditorTest?(u.tvCteActorRotation??0):0;
        const {pickHalfWidth,pickHalfDepth,pickHeight}=refugeGateGeometry;
        const extentX=scale*(Math.abs(Math.cos(yaw))*pickHalfWidth+Math.abs(Math.sin(yaw))*pickHalfDepth);
        const extentY=scale*(Math.abs(Math.sin(yaw))*pickHalfWidth+Math.abs(Math.cos(yaw))*pickHalfDepth);
        entry.pickBounds.min.set(at.x-extentX,bottom,at.z-extentY);
        entry.pickBounds.max.set(at.x+extentX,bottom+pickHeight*scale,at.z+extentY);
      }else{
        entry.pickBounds.min.set(at.x-rx,bottom,at.z-depth);
        entry.pickBounds.max.set(at.x+rx,bottom+height,at.z+depth);
      }
      const sword=this.manifest[kind].sword;
      const motion=sword?null:this.signalledMotion(signals,u,this.manifest[kind].clips,now,entry.sample,renderAt.time);
      const warning=u.honroMonsterWindup||u.enemyEffectCast;
      const player=playable.has(kind);
      const heading=visualHeading(u,warning,motion,player?1:-1,renderAt.time??b.hpxClock?.time);
      let yaw=kind==='refuge_gate'?(b.tvCteEditorTest?(u.tvCteActorRotation??0):0):((!u.dead&&!warning&&!motion&&u!==preparing?renderAt.facing:undefined)??Math.atan2(heading.x,heading.y));
      const grounded=hpx?!!hpx.ground&&!hpx.flying:!u.airborne;
      const verticalVelocity=renderAt.velocity?.z;
      const worldMotion=this.motionWorld;
      const direct=player&&u===e.active&&(charge?.direct??!!scene?.directView?.());
      const walkHeading=hpx?.command?.heading;
      // Only voluntary ground locomotion consumes the command bearing.
      // Actual heading, camera, and the attack sockets remain unchanged.
      const directLocomotion=direct&&!warning&&!motion&&!u.meleeAction&&!u.dead&&!charging&&
        (charge?.directPhase??scene.directPhase?.())==='move'&&grounded&&hpx?.locomoting&&!hpx.forced&&walkHeading;
      worldMotion.directLocomotion=!!directLocomotion;
      worldMotion.drawnYaw=entry.turned?.yaw;
      worldMotion.yaw=directLocomotion?Math.atan2(walkHeading.x,walkHeading.y):yaw;
      worldMotion.atWorld=atWorld;
      worldMotion.verticalVelocity=verticalVelocity;
      worldMotion.hpx=hpx;
      worldMotion.gait=hpx?renderAt.gait+hpx.stroll+this.bridgedGait(entry,renderAt.time):renderAt.gait;
      worldMotion.time=renderAt.time;
      worldMotion.clock=renderAt.time===undefined?undefined:renderAt.time+this.talked;
      if(hpx?.stroll>(entry.stroll??Infinity))entry.strolledAt=worldMotion.clock;
      entry.stroll=hpx?.stroll;
      worldMotion.strolling=entry.strolling=!!hpx&&Math.abs(worldMotion.clock-entry.strolledAt)<.1;
      worldMotion.velocity=renderAt.velocity;
      worldMotion.flight=sword?this.launches.get(u.id):undefined;
      const onFoot=player&&grounded&&hpx?.locomoting&&!hpx.forced;
      let subject=player?this.player(u,kind,this.projection,now-this.origin,charging&&!onFoot,b.active,motion,e.combat3d?.cte?this.terrain.scale:0,
        worldMotion):this.creature(u,kind,this.projection,now-this.origin,b.active,motion,worldMotion);
      const archery=kind==='seolo'&&this.manifest[kind].archery?.version===1;
      const projectile=archery&&motion?.projectile;
      let aim,inputPose=false,holdCharge=0,sheathesOnFoot=false;
      let staffPose=null;
      const staffInput=kind==='damheo'&&staffSkill(chargeSkill?.id);
      const continuingAim=u===preparing&&player&&!motion&&!warning&&(grounded||hpx?.flying)&&!u.dead&&
        (!subject.physical||charging&&!subject.receipt)&&subject.clip!=='Hurt'&&entry.model.clips.has('Draw');
      if(continuingAim){
        const gait=onFoot&&isGaitClip(subject.clip)?subject:null;
        inputPose=true;
        const clock=seconds;
        entry.aimPreparationStarted??=clock;
        // STANCE-SHOW: a stance switch moves the weapon (stance-presence.mjs):
        // 담허 puts the tool away and takes it out, the others shift the grip.
        const sw=this.stanceSwitch?.unit===u.id?this.stanceSwitch:null;
        // 충전을 누르면 남은 전환을 세 배로 줄인다. 겨눔은 처음부터 바로 받는다.
        const hurry=charging&&(entry.toolSwap?.at>-Infinity||entry.stanceMotion||kind==='damheo'&&clock-entry.aimPreparationStarted<.57)?dt*2.2:0;
        if(hurry){entry.aimPreparationStarted-=hurry;if(entry.toolSwap)entry.toolSwap.at-=hurry;}
        entry.stanceRush=sw&&(entry.stanceRushed??=sw.state)===sw.state?(entry.stanceRush??0)+hurry:0;
        if(entry.stanceRushed!==sw?.state)entry.stanceRushed=sw?.state;
        const stow=sw?stanceMotion(kind,sw.state,sw.now+entry.stanceRush):null;
        entry.stanceMotion=stow;
        const stance=e.stance.current(u)?.id;
        const wanted=sword?hwigyeomDraw(chargeSkill.id):casterDraw(kind,actorGeometry(u,b.honroStage),chargeSkill.id);
        const swap=entry.toolSwap=toolSwap(entry.aimPreparationStarted===clock?null:entry.toolSwap,kind,wanted,clock);
        const drawClip=swap.clip,stowed=Math.max(stow?.stow??0,scene.reducedMotion?.matches?0:swap.stow);
        const preparation=archery?.56:stance==='weight'?.57:.40;
        const ready=scene.reducedMotion?.matches?1:Math.min(1,(clock-entry.aimPreparationStarted)/preparation,1-stowed);
        entry.stanceStowing=stowed;
        const stanceStart=id=>(aimDrawStart[kind]??.80)+(id==='weight'?.07:id==='blood'?-.12:id==='sight'?.08:0);
        // A switch carries the ready pose from the stance it left to the new
        // one over its motion instead of jumping at the first frame.
        const start=stow?THREE.MathUtils.lerp(stanceStart(stow.from),stanceStart(stow.to),stow.toward):stanceStart(stance);
        const state=archery?charge.launchState:null;
        const drawReady=THREE.MathUtils.smoothstep(ready,.54,1);
        const block=archery?THREE.MathUtils.smoothstep(charge.fold??0,0,1):0;
        if(archery){
          entry.drawFrame=charge;
          holdCharge=charge.draw;
          entry.chargeDraw=start*ready+(seoloDrawPhase(holdCharge)-start)*drawReady;
        }else{
          // Aiming again over a recovery or a lowered guard keeps the drawn sword out.
          if(sword&&entry.sample?.weaponOwner==='hand_r'){entry.chargeDraw||=1;entry.drawClip=drawClip;}
          // The clip and the presenting arm share one progress value. Unwind
          // an interrupted charge along that art's own draw, even in focus.
          const target=start*ready+(1-start)*(chargePower??0)*drawReady;
          const returning=entry.drawClip===drawClip&&entry.chargeDraw>target&&!scene.reducedMotion?.matches;
          entry.chargeDraw=returning?Math.max(target,this.returnDraw(entry,dt)):target;
          holdCharge=Math.max(0,(entry.chargeDraw-start)/(1-start));
        }
        entry.drawClip=drawClip;
        const holding=archery&&entry.chargeDraw>=1&&entry.model.clips.has('Hold');
        const phase=holding?seoloHoldPhase:entry.chargeDraw;
        subject={...(sword?hwigyeomAimPose(drawClip,phase,chargeSkill?.id):{clip:holding?'Hold':drawClip,phase}),active:subject.active};
        if(sword){entry.swordChargeSkill=chargeSkill?.id;entry.swordCharged=subject;}
        if(staffInput){
          // Keep his authored weight shift while the left arm follows the
          // fork target used by the launch predictor: the staff comes a
          // little forward on the ready and reaches the launch point as
          // the charge fills (2026-12-17: the art goes out through the
          // staff; the free hand stays down).
          entry.staffDrawStart=start;
          staffPose=staffCastOrigin(actorGeometry(u,b.honroStage),staffReach(entry.chargeDraw,start));
        }
        if(archery){
          Object.assign(subject,seoloDrawPose(entry.chargeDraw));
          entry.seoloAnchor=seoloLaunchAnchor(state);
          // The launch is read where physics has him, the body is drawn between
          // two of its steps. Walking, that gap opens and shuts every frame, and
          // the string hand with its elbow shook by the width of a palm.
          if(entry.seoloAnchor&&atWorld&&worldAt){
            const drawn=new THREE.Vector3(atWorld.x-worldAt.x,atWorld.z-worldAt.z,atWorld.y-worldAt.y);
            if(drawn.lengthSq()<.25){entry.seoloAnchor.nock.add(drawn);entry.seoloAnchor.tip.add(drawn);}
          }
          entry.seoloDirection=entry.seoloAnchor?.axis??seoloAimDirection(e,u,chargeSkill);
          entry.seoloPull=THREE.MathUtils.smoothstep(entry.chargeDraw,.60,1);
          entry.seoloArrowHeld=!charge.blocked&&(holding||phase>=.14);
          const lockWeight=state?THREE.MathUtils.smoothstep(ready,.58,1):0;
          aim={axis:entry.seoloDirection,weight:seoloAimWeight(entry.chargeDraw),fold:block,
            pull:entry.seoloPull,release:null,carry:!holding&&phase>0&&phase<.53,
            showArrow:entry.seoloArrowHeld,launch:entry.seoloAnchor,lock:lockWeight===1,lockWeight};
        }
        // On the move the legs walk under the same aim.
        let twist=0,backward=false;
        if(gait){
          const ahead=walkHeading?Math.atan2(walkHeading.x,walkHeading.y)-yaw:0;
          twist=Math.atan2(Math.sin(ahead),Math.cos(ahead));
          backward=Math.abs(twist)>1.75;
          if(backward)twist-=Math.sign(twist)*Math.PI;
        }
        entry.hipTurn=gait?(entry.hipTurn??0)+(THREE.MathUtils.clamp(twist,-1.15,1.15)-(entry.hipTurn??0))*(1-Math.exp(-dt*14)):0;
        if(gait){
          const {clip:name,poseClip,phase,posePhase}=subject;
          subject={...gait,phase:backward?(1-gait.phase)%1:gait.phase,upper:true,active:subject.active,visualYaw:undefined,
            blend:{name:poseClip??name,phase:posePhase??phase,amount:1,steady:{twist:entry.hipTurn}}};
        }
      }else{
        entry.aimPreparationStarted=undefined;
        entry.toolSwap=null;
        entry.stanceStowing=0;
        entry.stanceMotion=null;
        entry.drawFrame=null;
        const stationary=grounded&&!subject.physical&&(subject.clip==='Idle'||(archery||sword)&&subject.clip.startsWith('Turn'));
        if(entry.chargeDraw>0&&stationary&&!scene.reducedMotion?.matches&&e.canAct()){
          // Before the arrow is on the string there is no contact to begin
          // from: the raise goes back the way it came.
          const unwinding=archery&&entry.chargeDraw<seoloDrawPhase(0)-1e-6&&entry.sample?.clip!=='Cancel';
          const cancel=archery&&!unwinding&&entry.seoloArrowHeld&&entry.model.clips.get('Cancel');
          // Cancel has its own contact sequence. A partial draw still
          // begins at its held contact, never halfway back to the quiver.
          const cancelPhase=cancel&&entry.sample?.clip==='Cancel'?entry.sample.phase+dt/cancel.duration:0;
          if(cancel){
            if(cancelPhase>=1)entry.chargeDraw=0;
          }else entry.chargeDraw=this.returnDraw(entry,dt);
          if(entry.chargeDraw>0){
            inputPose=true;
            const pose=sword?hwigyeomAimPose(entry.drawClip,entry.chargeDraw,entry.swordChargeSkill):
              {clip:cancel?'Cancel':entry.drawClip,phase:cancel?cancelPhase:entry.chargeDraw};
            subject={...pose,active:subject.active};
            // An unwound staff charge brings the staff back along the same reach.
            if(kind==='damheo'&&entry.drawClip==='WaveDraw'&&entry.staffDrawStart)
              staffPose=staffCastOrigin(actorGeometry(u,b.honroStage),staffReach(entry.chargeDraw,entry.staffDrawStart));
            if(cancel)aim={axis:entry.seoloDirection,weight:1-THREE.MathUtils.smoothstep(subject.phase,.04,.53),
              pull:entry.seoloPull,release:null,cancel:subject.phase,
              showArrow:subject.phase<.945,launch:entry.seoloAnchor,
              lockWeight:entry.seoloAnchor&&!entry.seoloAnchor.obstructed?1-THREE.MathUtils.smoothstep(subject.phase,0,.34):0};
            else if(unwinding)aim={axis:entry.seoloDirection,weight:seoloAimWeight(entry.chargeDraw),pull:0,release:null,
              carry:entry.chargeDraw<.53,showArrow:entry.chargeDraw>=.14,launch:entry.seoloAnchor,
              lockWeight:entry.seoloAnchor?THREE.MathUtils.smoothstep(entry.chargeDraw/seoloDrawPhase(0),.58,1):0};
          }
        }else if(sword&&entry.chargeDraw>0&&grounded&&!subject.physical&&hwigyeomWalks(subject.clip)&&!scene.reducedMotion?.matches){
          // Walking off with the sword out: the arms put it away on the move,
          // once they have come to the draw's own pose. Sheathing during that
          // crossfade took the blade the short way, through the neck and arm.
          entry.walkedOff??=now;
          if(now-entry.walkedOff>=walkOffBlend)entry.chargeDraw=this.returnDraw(entry,dt);
          sheathesOnFoot=true;
          if(entry.chargeDraw>0){
            const {clip:name,phase}=hwigyeomAimPose(entry.drawClip,entry.chargeDraw,entry.swordChargeSkill);
            subject={...subject,sheathes:true,blend:{name,phase,amount:THREE.MathUtils.smoothstep(phase,0,.23)}};
          }
        }else entry.chargeDraw=subject.sheathing??0;
        if(!sheathesOnFoot)entry.walkedOff=undefined;
        if(subject.sheathing)entry.drawClip='Draw';
        // A stroke's windup starts where the charge left the body: Spin's
        // charge already coils part of the way to the contact marker.
        const charged=entry.swordCharged;
        if(sword&&!inputPose&&subject.swordWindup!==undefined&&charged?.clip===subject.clip&&charged.phase>0){
          const from=Math.min(charged.phase,subject.swordMarker);
          subject={...subject,phase:from+(subject.swordMarker-from)*subject.phase/subject.swordMarker};
        }else if(sword&&!inputPose&&subject.swordWindup===undefined)entry.swordCharged=null;
        if(archery&&subject.clip==='Release'){
          // Follow through from the last displayed hand contact, including a
          // release during let-down. The projectile keeps its own launch state.
          const launch=entry.seoloAnchor??seoloLaunchAnchor(projectile?.launchState);
          // Re-pressing during let-down can fire at a different draw than
          // the last visible nock. Hand off that contact to this shot only.
          if(launch&&!launch.obstructed&&entry.seoloArrowHeld&&projectile?.launchState&&
            launch.tip.distanceToSquared(seoloLaunchAnchor(projectile.launchState).tip)>1e-6&&launch.shot!==projectile.shot){
            launch.shot=projectile.shot;
            launch.offset=launch.tip.clone().sub(seoloLaunchAnchor(projectile.launchState).tip);
            launch.speed=Math.hypot(projectile.vx,projectile.vy,projectile.vz);
          }
          const axis=launch?.axis??seoloLaunchDirection(projectile)??entry.seoloDirection;
          const lock=!!launch&&!launch.obstructed&&subject.phase<.065;
          if(lock)subject={...subject,...seoloDrawPose(seoloDrawPhase(launch.draw))};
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
      if(aim?.axis)yaw=Math.atan2(aim.axis.x,aim.axis.z);
      else if(subject.swordRelease)yaw=Math.atan2(subject.swordRelease.axis.x,subject.swordRelease.axis.y);
      else if(Number.isFinite(subject.visualYaw)&&!(direct&&preparing===u))yaw=subject.visualYaw;
      else if(directLocomotion&&!subject.physical&&isGaitClip(subject.clip))yaw=worldMotion.yaw;
      else if(!u.dead&&kind!=='refuge_gate')yaw=this.turnBody(entry,yaw,now,hpx?.placement,player?16:9);
      entry.turned={yaw,at:now,placement:hpx?.placement};
      entry.root.rotation.set(0,yaw,0);
      const struck=entry.struck;
      if(struck&&!(kind==='refuge_gate')){
        struck.age+=dt;
        const lean=scene.reducedMotion?.matches?0:struck.power*leanAt(struck.age);
        if(struck.age>=HIT.leanLife)entry.struck=null;
        else if(lean)entry.root.quaternion.premultiply(hipTurn.setFromAxisAngle(hipParentAxis.set(struck.y,0,-struck.x),lean));
      }
      // 질주하는 몸은 앞으로 쏠린다. 발을 축으로 기울여 디딘 자리는 그대로다.
      if(subject.lean&&!scene.reducedMotion?.matches)entry.root.quaternion.premultiply(
        hipTurn.setFromAxisAngle(hipParentAxis.set(Math.cos(yaw),0,-Math.sin(yaw)),subject.lean));
      const blocking=!u.dead&&scene?.cutscene?.actor(u.id);
      let acting;
      if(blocking){
        const seat=entry.root.rotation.y;
        acting=sampleCutsceneActor(blocking.state,blocking.time,seat);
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
        }else if(!u.dead){
          const clips=this.manifest[kind].clips,kept=blocking.carried?.[0];
          // A whole-body act of the card, played once or gone on with.
          const own=blocking.state.clip?{clip:blocking.state.clip,loop:blocking.state.loop,time:blocking.time}:
            kept?.clip&&kept.until===undefined?kept:null;
          if(own&&entry.model.clips.has(own.clip)){
            const phase=own.time/clips[own.clip];
            subject={clip:own.clip,active:true,phase:own.loop?phase%1:Math.min(.999,phase)};
          }else{
            const talking=scene.cutscene.speakerId===u.id,stance=stanceClip(u,clips,talking)?.replace(/Talk$/,'');
            const clip=stance??'Idle';
            // Someone who sits or kneels neither turns on the spot nor makes a standing gesture.
            if(stance){acting.weight=0;entry.root.rotation.y=seat;}
            subject={clip,active:true,phase:((now+(stance?personalDelay(u.id):0))/clips[clip])%1};
            const said=talking?scene.cutscene.dialogue?.lines?.[scene.cutscene.dialogue.index]:null;
            subject.blend=this.handsOf(entry,said,now,dt,clips,stance);
          }
        }
      }
      if(!inputPose&&!acting)subject.motionTime=worldMotion.clock;
      const family=this.manifest[kind].creatureFamily;
      const downed=actorGeometry(u,b.honroStage).downed;
      if(u.dead&&downed&&subject.clip==='Death'){
        const offsetSource=this.manifest[kind].npc?{tvCteActorModel:kind}:u;
        let lift=deathGroundOffset(offsetSource,subject.phase,b.honroStage)*scale;
        // Don't snap suspended cloth or a wing straight to the floor on
        // receipt of a death event. Positive lifts always prevent burial.
        if(family&&lift<0)lift*=THREE.MathUtils.smoothstep(subject.phase,0,.35);
        entry.root.position.y+=lift;
        entry.pickBounds.translate(this.point.set(0,lift,0));
      }
      const inView=(!!resolveLens&&u===chargeActor)||!camera||this.frustum.intersectsBox(this.cullBounds.copy(entry.pickBounds).expandByScalar(.75));
      // Color culling must not discard a body whose shadow can enter the view.
      // Retain its normal pose only within the light's footprint, and submit it
      // exclusively to the depth pass when outside the color camera.
      const shadowOnly=!inView&&!!scene.shadowAffects?.(this.cullBounds,camera);
      // 반향령은 혼불(world3d-vfx-arts.echoSoul), 갈무리령은 명주 주머니(gleaner-spirit)가 몸이다.
      entry.wisp=u.summonKind==='echo'||u.summonKind==='gleaner';
      entry.root.visible=(inView||shadowOnly)&&!entry.wisp&&!scene.cutscene?.gone?.has(u.id);
      if(!entry.root.visible){
        if(entry.idleContact)entry.idleContact.surface=null;
        this.restorePose(entry);
        entry.motionPose?.invalidate();
        entry.sample=null;
        continue;
      }
      const locomotion=this.locomotion(kind);
      const lowReady=archery&&!locomotion?.bakedCarry&&grounded&&!u.dead&&!subject.physical&&!acting&&!aim&&seoloCanCarryLow(subject.clip);
      if(lowReady)subject.lowReady=true;
      const support=e.combat3d?.support;
      const idleWindows=locomotion?.contacts?.Idle;
      const fixedSurface=e.combat3d?.cte&&e.combat3d.collision;
      // CTE support is fixed for the lifetime of its collision mesh. Both
      // boots must stay planted for the full idle cycle to reuse a sample.
      let rest=0;
      if(e.flow&&!acting&&grounded&&e.flow.walkers.has(u)){
        const resting=subject.clip==='Idle'?e.flow.seated(u):0;
        rest=Math.max(resting,(entry.rockWeight??0)-dt/.28);
      }
      const seated=rest&&rockSeat(entry,support);
      if(rest||entry.rockWeight)entry.rockWeight=seated?rest:0;
      const surface=!seated&&subject.clip==='Idle'&&!subject.active&&subject.footContact&&!acting&&!aim&&
        idleWindows?.l?.length===1&&idleWindows.l[0][0]===0&&idleWindows.l[0][1]===1&&
        idleWindows?.r?.length===1&&idleWindows.r[0][0]===0&&idleWindows.r[0][1]===1&&
        fixedSurface?.support===support?fixedSurface:null;
      const idle=entry.idleContact;
      const wheel=u===e.active&&e.flow?.contact();
      const reuseIdle=surface&&!wheel&&!entry.wheelElbow&&idle?.surface===surface&&entry.sample?.clip==='Idle'&&!entry.motionPose?.transition&&
        entry.tick===Math.floor(now*18+entry.stagger)&&idle.position.equals(at)&&
        idle.rotation.equals(entry.root.quaternion)&&idle.scale===scale;
      const frozenDeath=hpx?.sleep&&subject.clip==='Death'&&subject.phase>=.999&&entry.sample?.clip==='Death'&&entry.sample.phase>=.999&&!entry.motionPose?.transition;
      let strike;
      if(!reuseIdle&&!frozenDeath){
        const layers={};
        // HPX can already have landed while the displayed root is still
        // descending. Acquire support on the same clock as the displayed feet.
        const supported=grounded&&!(subject.soleFit&&renderAt.time<hpx?.land?.at);
        if(locomotion){
          const planted=archery&&(subject.clip==='Hold'||subject.clip==='Release'||subject.clip==='Draw'&&subject.phase>=.61);
          const walking=isGaitClip(subject.clip)&&grounded;
          const contact=(acting&&!walking)||seated||!supported?{}:{...subject,footContact:planted||walking||subject.footContact};
          layers.contact={subject:contact,locomotion,time:worldMotion.clock??seconds,support};
        }else if(player&&subject.clip==='Walk'&&grounded){
          const meters=acting?.stride??worldMotion.gait??u.tvStride/(e.combat3d?.scale??1);
          const floor=(x,y)=>e.combat3d?.support(x,y,entry.root.position.y+.45,p=>p.landable&&p.kind!=='water');
          layers.stride={phase:subject.phase,meters,floor};
        }else entry.walkLock=null;
        if(acting)layers.gestures=[{name:acting.pose,weight:acting.weight,rest:blocking.rest},
          ...(blocking.carried??[]).map(k=>({name:k.pose,weight:k.weight,rest:(k.rest??0)*k.weight,seated:k.seated}))];
        else if(seated)layers.gestures=[{weight:0,rest,seated:true,seat:seated}];
        else if(subject.balance)layers.gestures=[{weight:0,rest:subject.compression,additive:kind==='damheo'&&grounded?{...subject.balance,planted:true}:subject.balance}];
        else if((kind==='damheo'||archery)&&inputPose&&!charge.focus&&!scene.reducedMotion?.matches){
          // A held charge breathes; the fork and the launch point stay put. An archer holds his breath as he draws.
          const breath=entry.breath??=[{weight:0,additive:{torso:[0,0,0],head:[0,0,0]}}],swell=Math.sin(now*2.1)*(archery?Math.max(0,1-holdCharge):1);
          breath[0].additive.torso[0]=.028*swell;breath[0].additive.head[0]=-.018*swell;
          layers.gestures=breath;
        }
        const sockets=actorGeometry(u,b.honroStage).sockets;
        const action=hpx?.action;
        const swordContact=sword&&subject.swordDeadline===0&&action&&action.tick===hpx.tick&&
          (action.phase==='contact'||action.phase==='release');
        if(worldAt&&renderAt.time!==undefined&&(swordContact||motion?.castContact&&motion.socket)){
          const key=swordContact?action.sequence:motion.contactAt??now;
          if(entry.weaponContact?.key!==key){
            entry.weaponContact={key,clip:subject.clip,name:swordContact?'SwordGrip':motion.socket,
              time:(swordContact?action.at:motion.contactAt)??renderAt.time,
              anchor:new THREE.Vector3(worldAt.x,worldAt.z,worldAt.y),offset:new THREE.Vector3()};
            // A rush strikes with the body itself: presentation trails HPX by up to one step, and
            // pulling the grip across that lag snapped the arm on a moving landing slash. Pin the
            // grip from where the body is drawn instead. Releases keep their exact socket.
            entry.weaponContact.lag=swordContact&&action.phase==='contact'&&rushContactSkills.has(action.skill)
              ?entry.weaponContact.anchor.clone().sub(entry.root.position):new THREE.Vector3();
          }
        }
        const weaponContact=entry.weaponContact;
        if(weaponContact&&renderAt.time!==undefined&&weaponContact.clip===subject.clip&&!acting){
          const weight=1-THREE.MathUtils.smoothstep(renderAt.time-weaponContact.time,0,.09);
          if(weight>0){
            weaponContact.offset.copy(weaponContact.anchor).sub(entry.root.position).sub(weaponContact.lag).multiplyScalar(weight);
            layers.weaponContact=weaponContact;
          }else entry.weaponContact=null;
        }else entry.weaponContact=null;
        if(wheel)layers.wheel=wheel;
        if(staffPose&&!acting)layers.staffCast=staffPose;
        const hold=inputPose&&u===preparing&&!acting&&charge.focus?
          firstPersonHold(kind,actorGeometry(u,b.honroStage),chargeSkill.id):null;
        if(hold||entry.firstPersonHold||entry.firstPersonLens)layers.firstPerson={hold,holdCharge,angle:charge?.angle,elevation:charge?.elevation,
          portrait:scene.viewport&&scene.viewport.w<scene.viewport.h,step:scene.reducedMotion?.matches?1:Math.min(1,dt/.14)};
        if(u.dead)layers.ground=(x,y)=>support?.(x,y,entry.root.position.y+1,p=>p.landable&&p.kind!=='water');
        if(supported&&sockets?.staffContacts&&!staffPose)layers.staff={sockets,support};
        else if(archery){
          layers.aim=aim;
          if(lowReady)layers.lowReady=1;
        }
        entry.feeling=entry.humanFace===null?null:fieldMood(u,{threat:this.regard(b,entry,u,now).threat,folk:!!this.manifest[kind].npc&&!player,turn:u===e.active});
        if(acting&&entry.humanFace!==null&&!u.dead)layers.face=this.sceneFace(b,entry,u,scene.cutscene,acting,now);
        else if(entry.humanFace&&!u.dead&&!aim)layers.face={target:this.eyesOf(entry,e.flow?.partner(u)?.id??(u.side===1&&u.awake&&u.tvPrey||entry.noticed.who))};
        const marking=player&&!archery&&inputPose&&u===preparing&&!acting&&!charge?.focus;
        entry.marking=(entry.marking??0)+((marking?1:0)-(entry.marking??0))*(1-Math.exp(-dt*8));
        layers.mark=u.dead||acting?0:entry.marking;
        strike=this.setPose(entry,subject,now,layers);
        this.rollWheels(entry,kind);
        // Until something wakes it, a thing that is held looks at what holds it.
        const hunting=u.side===1&&!acting,held=hunting&&!u.awake&&u.tvGaze?(this.heldPoint??=new THREE.Vector3()).set(u.tvGaze.x,u.tvGaze.z,u.tvGaze.y):null;
        const on=held??(hunting&&u.awake?this.quarry(e,u):null);
        if(entry.beast){
          entry.beast.attend(entry,seconds,{aware:!hunting||!!u.awake||!!held,on,high:held?.62:undefined,dt,clip:subject.clip,at:entry.stagger*.7,reduced});
          entry.beast.pose(entry,seconds,entry.sample,reduced);
        }else if(hunting&&b.tvCteCampaign&&(u.awake||!entry.dressed))
          Regard.of(entry,lent[kind]?.from??kind)?.pose(entry,seconds,{on,high:held?.75:undefined,clip:subject.clip,dt,reduced});
        entry.dressed?.pose(entry,{dead:!!u.dead,held:!u.awake&&!u.dead&&(u.tvDuty??u.tvBehavior)?.mission==='wait'&&Math.hypot(u.x-u.spawnX,u.y-u.spawnY)<45,clip:subject.clip,dt,seconds,reduced});
        if(folk[kind])poseFolk(entry,{state:subject.physical||acting?.stride!=null?null:u.tvRefuge?.at??entry.seat,seconds,
          stride:subject.clip==='Walk'?subject.phase:null});
        if(kind==='sodan'&&u.side===0)this.sodanToolFrame(entry,u,subject,inputPose&&u===preparing&&!acting,
          charging?chargePower:null,chargeSkill,dt,seconds,scene);
        if(resolveLens&&u===chargeActor){
          forecast=resolveLens({x:at.x,y:at.z,z:at.y});
          prepareView();
        }
        if(kind==='sodan'&&u.side===0)this.sodanTool?.faceCamera(camera);
        if(entry.bladeGlow){
          // Sword qi whitens the steel with its charge; it lets go on release.
          const target=inputPose&&isHwigyeomWave(chargeSkill?.id)?holdCharge:0;
          const rate=scene.reducedMotion?.matches?1:Math.min(1,dt/(target>(entry.bladeGlowShown??0)?.10:.22));
          entry.bladeGlowShown=(entry.bladeGlowShown??0)+(target-(entry.bladeGlowShown??0))*rate;
          if(inView)setBladeGlow(entry.bladeGlow,entry.bladeGlowShown,seconds);
        }
        if(kind!=='sodan'&&player&&u===e.active){
          // STANCE-SHOW: the stance's breath on the held weapon while it aims.
          const held=inputPose&&u===preparing&&!acting?e.stance?.current?.(u)?.id:null;
          (this.stanceAura??=new StanceAura(this.group)).update(entry,kind,held,dt,scene.canvas?.height,scene.reducedMotion?.matches);
        }
        if(entry.signature){
          const readying=inputPose&&u===preparing&&!acting;
          const skill=readying?chargeSkill:null;
          entry.signature.update({skill:skill?.id??null,branch:skill?chargeBranch(skill):entry.signature.branch,
            stance:e.stance?.current?.(u)?.id,aiming:readying,
            power:readying&&charging&&u===chargeActor&&chargePower!==null?Math.max(chargePower*.35,holdCharge):null,
            cast:!!motion||!!(sword&&u.meleeAction)||subject.clip==='Release',
            wave:isHwigyeomWave(skill?.id??entry.swordChargeSkill),arrow:!!entry.seoloArrowHeld},
          dt,seconds,scene.reducedMotion?.matches,shadowOnly);
          if(skill)entry.signature.branch=chargeBranch(skill);
        }
        if(staffPose&&inputPose&&charging&&!acting&&chargePower!==null&&this.chargeVfx){
          // A staff cast gathers at the fork the pose just placed.
          const fork=entry.rig.getObjectByName('StaffFork');
          if(fork&&!entry.focusSocket)this.chargeVfx.place(fork.getWorldPosition(this.chargeOrigin),camera);
        }
        entry.sample.presentationTime=renderAt.time;
        if(surface&&!entry.motionPose?.transition&&!entry.seoloFoot?.settling){
          const cached=entry.idleContact??={position:new THREE.Vector3(),rotation:new THREE.Quaternion()};
          cached.position.copy(at);cached.rotation.copy(entry.root.quaternion);
          cached.surface=surface;cached.scale=scale;
        }else if(idle)idle.surface=null;
      }else if(reuseIdle&&inView)this.poseFace(entry,subject,now,{face:{target:entry.humanFace&&entry.noticed?this.eyesOf(entry,e.flow?.partner(u)?.id??(u.side===1&&u.awake&&u.tvPrey||entry.noticed.who)):null}});
      if(camera&&entry.humanFace&&entry.root.visible)entry.humanFace.detail(camera,scene.canvas?.height??innerHeight);
      if(kind==='damheo'&&player){
        // The held tool's own charge motion, apart from the power sigil.
        const readying=continuingAim&&!acting?chargeSkill?.id??null:null;
        this.toolVfx??=new ToolVfx(this.group);
        this.toolVfx.update(entry,readying,readying&&u===chargeActor?chargePower:null,dt,seconds,camera,
          scene.canvas?.height,scene.reducedMotion?.matches);
      }
      const app=globalThis.HonroApp;
      if(inView&&app?.engine===e&&!e.previewing)
        actorFoley(app,entry,hpx,u,beastSpecies(kind),strike,camera);
      if(entry.beast){
        this.beastBreath??=new BeastBreath(this.group);
        entry.beast.update(entry,u,{time:seconds,dt,camera,height:scene.canvas?.height,clip:entry.sample?.clip,phase:entry.sample?.phase,
          shadowOnly,acting:acting?acting.pose??'scene':null,reduced,breath:this.beastBreath,feedback:actorFeedbackStyle(u,e,scene,forecast)});
      }
      if(inView){
        const flash=hitFlash(entry,u,now),marked=actorFeedbackStyle(u,e,scene,forecast);
        const feedback=marked==='hurt'&&!flash?null:marked;
        const fallen=family&&u.dead&&subject.clip==='Death';
        const soul=u.summoned||family==='spirit'||family==='lamp';
        const visible=feedback!=='concealed';
        const fade=fallen&&soul&&visible?THREE.MathUtils.smoothstep(subject.phase,.28,.99):0;
        const pattern=u.honroMonsterSpecies??u.honroMonsterPattern;
        this.setFeedback(entry,fade?'remnant':feedback);
        // A spent husk stays legible as long as HPX still owns its body.
        if(fade)for(const [source,material] of entry.pulses.remnant){
          material.opacity=1-.42*fade;
          material.color?.copy(source.color).multiplyScalar(1-.58*fade);
          material.emissiveIntensity=(source.emissiveIntensity??1)*(1-fade);
        }
        const birth=!u.dead&&entry.appearedAt!==undefined?(clock-entry.appearedAt)/.56:1;
        const mode=birth<1?'birth':fallen&&soul?'release':fallen&&family==='frame'?'debris':null;
        const age=mode==='birth'?birth:mode==='debris'?(subject.phase-.58)/.42:(subject.phase-.27)/.73;
        if(entry.departure&&(mode!==entry.mode||reduced||!visible||age>=1||age<0)){
          entry.departure.dispose();entry.departure=null;
        }
        if(mode&&!reduced&&visible&&age>=0&&age<1){
          const colour=mode==='debris'?(kind==='ferry_warden'?'#ada690':'#dba469'):
            u.summoned?'#c4adef':pattern==='dokkaebibul'?'#68def9':family==='lamp'?'#ffb966':'#81f1dd';
          entry.mode=mode;
          entry.departure??=createDeparture(entry.root,mode,colour);
          entry.departure.update(age);
        }
        // The aura is world-space and depth-tested, never a target/pick shape.
        // Keep it through a predicted hit; only the body tint becomes yellow.
        if(feedback==='sightSpirit'||feedback==='sightSpiritForecast'){
          entry.spiritAura??=createSpiritAura(entry.root,base,top,radius+half,entry.stagger);
          entry.spiritAura.update(scene?.reducedMotion?.matches?0:seconds);
        }else if(entry.spiritAura)entry.spiritAura.hide();
        if(feedback==='spirit'||feedback==='sightSpirit')for(const {part} of entry.meshes){
          const time=scene?.reducedMotion?.matches?0:seconds;
          for(const material of Array.isArray(part.material)?part.material:[part.material])
            material.emissiveIntensity=feedback==='sightSpirit'?1.45+.22*Math.sin(time*2.1+entry.root.position.x):.76+.09*Math.sin(time*3+entry.root.position.x);
        }
      }else if(!entry.shadowOnly){
        entry.departure?.dispose();entry.departure=null;
        entry.spiritAura?.hide();
      }
      if(shadowOnly!==!!entry.shadowOnly||entry.shadowPartsChanged){
        entry.root.traverse(part=>{
          if(part.isMesh||part.isLine||part.isPoints||part.isSprite){
            if(shadowOnly){
              part.userData.shadowColorMask??=part.layers.mask;
              part.layers.set(dynamicShadowLayer);
            }else if(part.userData.shadowColorMask!==undefined){
              part.layers.mask=part.userData.shadowColorMask;
              delete part.userData.shadowColorMask;
            }
          }
        });
        entry.shadowOnly=shadowOnly;entry.shadowPartsChanged=false;
      }
      if(inView&&!u.dead)this.visible.set(u.id,{u,body,root:entry.root,foot:entry.foot,renderFoot:entry.root.position});
    }
    this.beastBreath?.update(seconds,scene.canvas?.height);
    poseLitterHaul(this.entries,b,this.models,seconds);
    // Company (rebirth/act1/company.mjs) has a body and no unit.
    for(const [id,entry] of this.entries)if(!active.has(id)&&!entry.ambient&&!entry.company){
      // A soul that has been let go thins out where it stood.
      if(entry.feedback==='soul'&&!reduced&&entry.root.visible){
        if(entry.parted===undefined){
          entry.parted=seconds;
          const fx=createDeparture(this.group,'release','#d8d2b4');
          fx.object.position.copy(entry.root.position);fx.object.scale.copy(entry.root.scale);fx.at=clock;this.departures.add(fx);
        }
        const left=1-(seconds-entry.parted)/2.6;
        if(left>0){for(const material of entry.pulses.soul.values()){material.userData.whole??=material.opacity;material.opacity=material.userData.whole*left*left;}continue;}
      }
      // Expiry may remove the unit and its body within one simulation tick.
      // Leave just the light in world space, never a cloned actor or a pick.
      if(entry.summonAlive&&!reduced&&(entry.root.visible||entry.wisp)){
        const unit=e.unit(id);
        if(!unit||unit.summonDismissed||unit.eaterReleased){
          const fx=createDeparture(this.group,'release','#c4adef');
          fx.object.position.copy(entry.root.position);
          fx.object.scale.copy(entry.root.scale);
          fx.at=clock;this.departures.add(fx);
        }
      }
      this.remove(id,entry);
    }
    return this.visible;
  }

  pick(ray,maxDistance=Infinity,selectable=()=>true){
    let selected=null, nearest=maxDistance*maxDistance;
    for(const row of this.visible.values()){
      if(row.u.eaterCapturedBy||!selectable(row.u))continue;
      const hit=ray.intersectBox(this.entries.get(row.u.id).pickBounds,this.point);
      if(!hit)continue;
      const distance=ray.origin.distanceToSquared(hit);
      if(distance<nearest){selected=row.u;nearest=distance;}
    }
    return selected;
  }
}
