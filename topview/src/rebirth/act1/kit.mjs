import {THREE} from '../../../characters/world-api.mjs';
import {loadModels} from '../cover.mjs';
import {createBinder} from '../m1/hero-kit.mjs';
import {clothMaterial} from '../m1/hero-tree.mjs';
import {outlineActor} from '../people.mjs';

// Houses, stores, boats, posts and what the rites need (assets/rebirth/act1).
// The sets bring shapes only; one binder gives them pictures: those the common
// sets hold already, and a lean set of the tavern's straw, mud and hemp.
const homes=/^(hut|shed|well|pier|broken_pier|palisade|lookout|boat|net_rack|jar_stand|refuge_gate)/;
const fields=/^(rice_|scarecrow|jige_load|water_mill|field_lunch|persimmon_)/;
const quiet=(what,job)=>job.catch(error=>{console.warn('REBIRTH set missing',what,error?.message);return null;});

export async function loadKit(packet){
  const built=(packet.placements??[]).some(p=>homes.test(p.asset))||packet.cte?.mapId==='act1-04-cte3';
  const [skins,rites,village,harvest]=await Promise.all([quiet('skins',loadModels('act1/skins.glb')),quiet('rites',loadModels('act1/rites.glb')),
    built?quiet('village',loadModels('act1/village.glb')):null,
    (packet.placements??[]).some(p=>fields.test(p.asset))?quiet('harvest',loadModels('act1/harvest.glb')):null]);
  return skins&&(rites||village)?{skins,sets:[rites,village,harvest].filter(Boolean)}:null;
}

// `sets` in the order of rebirth/index.mjs. The bound models then stand among
// them; cloth moves in the wind and is drawn apart from what it is tied to.
export function openKit(kit,[pine,shrubs,,props]){
  if(!kit)return null;
  const binder=createBinder({inn:kit.skins,pine,shrubs,props}),models=new Map(),cloth=new Map(),owned=[];
  for(const set of kit.sets)for(const [name,levels] of binder.bind(set))(name.endsWith('_cloth')?cloth:models).set(name.replace(/_cloth$/,''),levels);
  let strip=null;
  const hemp=()=>{if(!strip){strip=clothMaterial(binder);strip.userData.rebirth='cloth';owned.push(strip);}return strip;};
  const hang=(name,into)=>{for(const {geometry} of cloth.get(name)?.[0]??[]){
    const mesh=new THREE.Mesh(geometry,hemp());mesh.name=name+' cloth';mesh.castShadow=true;mesh.receiveShadow=true;mesh.raycast=()=>{};into.add(mesh);}
    return into;};

  // Cloth of the things that stand on the map: it leaves with them.
  const group=new THREE.Group(),strips=new Map();group.name='REBIRTH hung cloth';
  function drape(name,id,{at,yaw,scale,slope}){
    if(!cloth.has(name)||strips.has(id))return;
    const one=hang(name,new THREE.Group());
    one.position.copy(at);one.scale.fromArray(scale);one.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);
    if(slope)one.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),slope));
    one.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix();});one.updateMatrixWorld(true);
    strips.set(id,one);group.add(one);
  }

  // What stands or moves as a unit wears its own skins: the rim of light round
  // figures and the tints of a hit must not reach the houses.
  const skins=new Map();
  function skin(material){
    if(!skins.has(material)){
      const own=material.clone();own.onBeforeCompile=material.onBeforeCompile;own.customProgramCacheKey=material.customProgramCacheKey;
      own.userData={rbDressed:true};skins.set(material,own);owned.push(own);
    }
    return skins.get(material);
  }
  function body(name,tier=0){
    const levels=models.get(name);
    if(!levels)return null;
    const root=new THREE.Group();root.name=name;
    for(const {geometry,material} of levels[Math.min(tier,levels.length-1)]){
      const mesh=new THREE.Mesh(geometry,skin(material));mesh.name=material.name;root.add(mesh);
    }
    outlineActor(root);
    return hang(name,root);
  }
  // A piece a chapter shapes for itself, kept among the others so that whoever wears it shares it.
  function adopt(name,model){
    if(models.has(name))return;
    models.set(name,[[...model.parts].map(([key,part])=>{
      const geometry=new THREE.BufferGeometry();owned.push(geometry);
      for(const [slot,size] of [['position',3],['normal',3],['uv',2],['color',3]])geometry.setAttribute(slot,new THREE.Float32BufferAttribute(part[slot],size));
      geometry.setIndex(part.index);return {geometry,material:binder.material(key)};
    })]);
  }
  // One figure out of rigid pieces that each follow a bone, [[piece, bone index]…]:
  // one skinned mesh a material, shared by all who look like it.
  const figures=new Map();
  function figure(kind,parts){
    if(figures.has(kind))return figures.get(kind);
    if(parts.some(([name])=>!models.has(name)))return null;
    const rows=new Map();
    for(const [name,bone] of parts)for(const {geometry:g,material} of models.get(name)[0]){
      const row=rows.get(material)??rows.set(material,{position:[],normal:[],uv:[],color:[],bones:[],weights:[],index:[]}).get(material),base=row.bones.length/4;
      for(let i=0;i<g.attributes.position.count;i++){
        for(const [key,size] of [['position',3],['normal',3],['uv',2],['color',3]]){const a=g.attributes[key];for(let k=0;k<size;k++)row[key].push(a?a.getComponent(i,k):key==='color'?1:0);}
        row.bones.push(bone,0,0,0);row.weights.push(1,0,0,0);
      }
      for(let i=0;i<g.index.count;i++)row.index.push(base+g.index.getX(i));
    }
    const made=[...rows].map(([material,row])=>{
      const g=new THREE.BufferGeometry();
      for(const [key,size] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(key,new THREE.Float32BufferAttribute(row[key],size));
      g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(row.bones,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(row.weights,4));g.setIndex(row.index);
      return {geometry:g,material:skin(material)};
    });
    const root=new THREE.Group();for(const {geometry,material} of made)root.add(new THREE.Mesh(geometry,material));outlineActor(root);
    figures.set(kind,made);owned.push(...made.map(m=>m.geometry));
    return made;
  }
  // Too few are left to carry the banners: they are lashed to the bier itself
  // and mark from afar where it goes. Its front is +z.
  // Posts of a rite are as tall as what an arrow can strike of them.
  const tall={binding_wood:.80,binding_post:1.28},fallen=new Set();
  const names={funeral_bier:'bier',field_stretcher:'stretcher',refuge_gate:'refuge_gate',binding_wood:'binding_wood',binding_post:'binding_post'};
  const banners={funeral_bier:[['manjang_v2',-.60,1.22,.8,.05,.03],['manjang_v1',.60,-1.26,-.75,-.06,-.04]]};
  function unit(kind){
    const root=names[kind]&&body(names[kind]);
    if(root)for(const [name,x,z,turn,lean,pitch] of banners[kind]??[]){
      const one=body(name);if(!one)continue;
      one.position.set(x,.12,z);one.rotation.set(pitch,turn,lean);one.scale.setScalar(.84);root.add(one);
    }
    if(root&&tall[kind])root.scale.setScalar(tall[kind]);
    return root;
  }
  return {
    models,binder,group,drape,unit,body,adopt,figure,hang,fallen,wild:shrubs,
    update(camera,broken){
      for(const [id,one] of strips)one.visible=!broken?.has(id)&&one.position.distanceToSquared(camera.position)<95**2;
    },
    dispose(){for(const m of owned)m.dispose();binder.dispose();for(const levels of cloth.values())for(const parts of levels)for(const p of parts??[])p.geometry.dispose();},
  };
}
