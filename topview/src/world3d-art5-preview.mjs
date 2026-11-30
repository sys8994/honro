import {THREE,GLTFLoader,MeshoptDecoder,cloneSkeleton} from '../characters/world-api.mjs';
import {airGlow,floorGlow,glowLife,lanternFlame,skillGlow,spiritPaper} from './world3d-emission.mjs';
import {createArtQSkillGlow} from './world3d-artq-effects.mjs';

const modes=new Set(['emissive','halo','local']);
const away=(point,x,y,z)=>point.clone().add(new THREE.Vector3(x,y,z));
const asWorld=p=>({x:p.x,y:p.z,z:p.y});

function cliffFixture(terrain,artQ){
  // The continuous face east of the old watchpost stairs, in render metres.
  const face=new THREE.Vector3(12.95,.76,7.286);
  const spirit=away(face,-.25,.06-face.y,-.23);
  // Keep the wider fire sample behind the visual recess as well as the original pick face.
  const impact=away(face,.38,.03-face.y,artQ ? -.62 : -.25);
  return {focus:terrain.legacy(face),spirit,impact,face};
}

// Fixed authored beacon and sampled road-side orientation. Inputs are Three render metres.
export function artQPreviewLanternSocket(query,{propsReport}){
  const scene=query.get('art5Scene');
  if(scene==='occlusion'||scene==='entry')return null;
  const owner=scene==='lower'?'목교 석등':'돌다리 석등';
  const lantern=propsReport.placed.get(owner)?.transform;
  if(!lantern)return null;
  const {at,scale}=lantern;
  return {owner,at,scale,
    flame:away(at,0,.871*scale[1],.106*scale[1]),
    road:away(at,-.20,0,.51)};
}

function positions(query,inputs){
  const {map,terrain}=inputs;
  const scene=query.get('art5Scene');
  if(scene==='occlusion')return cliffFixture(terrain,query.get('artq')!=='0');
  if(scene==='entry'){
    const a=map.anchors['p-archer'];
    const x=a.x*map.cell,y=a.y*map.cell;
    const spirit=terrain.position(x-1.87*terrain.scale,y-.54*terrain.scale,.04);
    const impact=terrain.position(x+2.25*terrain.scale,y-1.12*terrain.scale,.03);
    return {spirit,impact,focus:{x,y}};
  }

  const lantern=artQPreviewLanternSocket(query,inputs);
  if(!lantern)return null;
  const {x,y}=terrain.legacy(lantern.at);
  const spirit=terrain.position(x-1.60*terrain.scale,y+.44*terrain.scale,.035);
  const impact=terrain.position(x+1.27*terrain.scale,y+2.36*terrain.scale,.04);
  return {lantern,spirit,impact,focus:{x,y}};
}

function spiritPreview(asset,ownedMaterials,point,size){
  const root=cloneSkeleton(asset.scene);
  root.position.copy(point);
  root.scale.setScalar(size);
  const paper=[];
  root.traverse(object=>{
    if(!object.isMesh)return;
    const alter=material=>{
      const copy=spiritPaper(material);
      if(copy===material)return material;
      paper.push(copy);
      ownedMaterials.add(copy);
      return copy;
    };
    object.material=Array.isArray(object.material)?object.material.map(alter):alter(object.material);
  });
  const mixer=new THREE.AnimationMixer(root);
  const clip=asset.animations.find(a=>a.name==='Idle');
  if(clip)mixer.clipAction(clip).play();
  return {root,paper,mixer};
}

export async function prepareArt5Preview(query, inputs){
  const mode=query.get('art5');
  if(!modes.has(mode))return null;
  const sample=query.get('art5Sample');
  const fixed=query.get('art5Scene')==='occlusion'?'fire':Object.hasOwn(glowLife,sample)?sample:null;
  const keys=Object.keys(glowLife);
  const set=positions(query,inputs);
  if(!set)return null;
  const artQ=query.get('artq')!=='0';
  const upgradedEffects=artQ&&query.get('artqFx')!=='legacy';
  const lamp=query.get('artqLamp');
  const addFloor=mode==='local'&&(lamp==='decal'||!artQ&&!lamp);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const asset=await loader.loadAsync(new URL('../assets/characters3d/lantern.glb',import.meta.url).href);
  return world=>{
    const root=new THREE.Group();
    root.name='ART-5 preview only';
    world.add(root);
    const ownedMaterials=new Set(),ownedGeometries=new Set();
    const own=object=>{
      object.traverse(mesh=>{
        if(!mesh.isMesh)return;
        ownedMaterials.add(mesh.material);
        ownedGeometries.add(mesh.geometry);
      });
      root.add(object);
    };
    const size=set.face ? .94 : 1.62;
    const {root:spirit,paper,mixer}=spiritPreview(asset,ownedMaterials,set.spirit,size);
    root.add(spirit);
    let flame, ambient;
    if(set.lantern){
      const {scale}=set.lantern;
      flame=lanternFlame();
      // The native 44° camera sees the wick through the lower half of the opening.
      flame.position.copy(set.lantern.flame);
      flame.scale.setScalar(scale[1]);
      own(flame);
      if(mode==='halo'){
        ambient=airGlow(.34);
        ambient.position.copy(away(flame.position,0,.105*scale[1],.21*scale[1]));
      }else if(addFloor){
        const {terrain,packet}=inputs;
        const {road,owner}=set.lantern;
        ambient=floorGlow(road,1.13,terrain.ground,packet.collision.surfaces,owner);
      }
      if(ambient)own(ambient);
    }
    const visibleKeys=fixed?[fixed]:keys;
    const effects=Object.fromEntries(visibleKeys.map(kind=>{
      const xyz=asWorld(set.impact);
      const top=kind==='thunder'?{...xyz,z:xyz.z+3.3}:undefined;
      const effect=upgradedEffects?createArtQSkillGlow(kind,xyz,top):skillGlow(kind,xyz,top);
      own(effect.group);
      return [kind,effect];
    }));

    let now=0, seekTime=null, camera, current, age, jump;
    const delta=new THREE.Vector3();
    const ray=new THREE.Raycaster();
    function readOcclusion(at){
      if(!camera)return null;
      delta.copy(at).sub(camera.position);
      const distance=delta.length();
      ray.set(camera.position,delta.multiplyScalar(1/distance));
      ray.far=distance-.025;
      const hit=ray.intersectObjects(inputs.terrain.occlusion,false)[0];
      return hit?{surface:hit.object.name,depth:hit.distance,distance}:null;
    }

    return {
      focus:{...set.focus},
      attach(host, focus){
        if(query.get('art5Ui')==='0')return;
        jump=document.createElement('button');
        jump.type='button';
        jump.textContent='발광 위치 보기';
        jump.style.cssText='position:absolute;top:52px;left:50%;translate:-50% 0;z-index:6;padding:5px 11px;background:#192229;color:#ece2cc;border:1px solid #9e8974;border-radius:4px;font:inherit;font-size:12px';
        jump.addEventListener('click',focus);
        host.append(jump);
      },
      seek(seconds){seekTime=Number.isFinite(seconds)?Math.max(0,seconds):null;},
      report(){
        return {mode,artQ,upgradedEffects,kind:current,age,localRadius:addFloor?ambient?.material.uniforms.radius.value??0:0,
          flame:flame?asWorld(flame.position):null,spirit:asWorld(set.spirit),impact:asWorld(set.impact),
          paperParts:paper.length,cliff:set.face?asWorld(set.face):null,
          coreOcclusion:readOcclusion(away(set.spirit,0,.49*size,0)),
          impactOcclusion:readOcclusion(away(set.impact,0,.28,0))};
      },
      update(view,dt,reduced){
        camera=view;
        now+=Math.max(0,dt);
        const sampleTime=seekTime??(reduced?1.36:now);
        const interval=3.8, repetition=Math.floor(sampleTime/interval);
        current=visibleKeys[repetition%visibleKeys.length];
        age=reduced&&seekTime===null?.16:sampleTime%interval-1.2;
        // Static captures and a reduced-motion preference use the same authored pose.
        const tremble=reduced?0:Math.sin(sampleTime*7.9)*.054+Math.sin(sampleTime*13.3)*.024;
        if(flame){
          flame.material.emissiveIntensity=1.42+tremble*1.8;
          flame.scale.y=set.lantern.scale[1]*(1+tremble);
        }
        for(const material of paper)material.emissiveIntensity=.62+tremble*.66;
        mixer.setTime(reduced?0:sampleTime*.76);
        if(mode==='halo'&&ambient)ambient.quaternion.copy(view.quaternion);
        if(addFloor&&ambient)ambient.material.uniforms.strength.value=.31+tremble*.16;
        for(const kind of visibleKeys)effects[kind].update(kind===current?age:-1,reduced);
      },
      dispose(){
        mixer.stopAllAction();
        mixer.uncacheRoot(spirit);
        spirit.traverse(part=>{if(part.isSkinnedMesh)part.skeleton.dispose();});
        jump?.remove();
        root.removeFromParent();
        for(const geometry of ownedGeometries)geometry.dispose();
        for(const material of ownedMaterials)material.dispose();
      },
    };
  };
}
