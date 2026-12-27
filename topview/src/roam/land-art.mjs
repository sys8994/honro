import {THREE as T} from '../../characters/world-api.mjs';
import {loadModels} from '../rebirth/cover.mjs';
import {loadGroundArt} from '../rebirth/ground.mjs';
import {openKit} from '../rebirth/act1/kit.mjs';
import {createTavern} from '../rebirth/tavern.mjs';
import {dressMaterial} from '../rebirth/props.mjs';
import {createTree,loadTree} from '../rebirth/m1/hero-tree.mjs';
import {createLeafFall} from '../rebirth/act1/leaf-fall.mjs';
import {look,sun} from './sky.mjs';
import {board,log,rope,raise,Model} from '../rebirth/act1/spans.mjs';
import {objects,decks,height,random,smooth} from './land.mjs';
import {surface,normalAt,fallingWater} from './land-surface.mjs';
import {groves} from './land-groves.mjs';
import {sculptPass} from '../rebirth/m1/pass-models.mjs';

let catalogue;
async function load(){
  const [pine,shrubs,props,skins,village,rites,harvest,pass,stone]=await Promise.all([
    'flora/pine','flora/shrubs','props/props','act1/skins','act1/village','act1/rites','act1/harvest','pass/pass-kit','ground/rocks'
  ].map(k=>loadModels(k+'.glb')));
  const kit=openKit({skins,sets:[village,rites,harvest,pass]},[pine,shrubs,null,props]);
  for(const source of [props,pine,shrubs,stone])for(const [name,tiers] of source)kit.models.set(name,tiers);
  sculptPass(kit.models,[]);
  return kit;
}
export function loadVillage(){return catalogue??=load();}

function homes(scene,kit){
  const batches=[];
  for(const {kind,x,y,z,size,yaw} of objects){
    if(/^(pine_v|maple_v|boulder|ginkgo|tavern)/.test(kind))continue;
    const levels=kit.models.get(kind);
    if(!levels)throw new Error('풍경 모형을 찾을 수 없습니다 · '+kind);
    const root=new T.Group();
    root.name=kind;root.position.set(x,y,z);root.scale.setScalar(size);root.rotation.y=yaw;
    const lod=levels.map(parts=>{
      const group=new T.Group();
      for(const {geometry,material} of parts){
        const m=new T.Mesh(geometry,dressMaterial(material));m.castShadow=m.receiveShadow=true;
        group.add(m);
      }
      root.add(group);return group;
    });
    kit.hang(kind,root);scene.add(root);batches.push({root,lod,large:/^(hut|shed|refuge|lookout|ruin|seonang|shrine|palisade)/.test(kind)});
  }
  return eye=>{
    for(const {root,lod,large} of batches){
      const d=eye.distanceTo(root.position)/root.scale.x;
      root.visible=d<(large?125:76);
      if(!root.visible)continue;
      const level=Math.min(lod.length-1,d<(large?24:14)?0:d<54?1:2);
      for(let i=0;i<lod.length;i++)lod[i].visible=i===level;
    }
  };
}

function inn(scene,library,lamps,look){
  const art={tiers:key=>lamps.get(key).map(parts=>parts.map(model=>({model,material:model.material})))};
  const tavern=createTavern(library,art,look);
  const root=new T.Group();
  // Old map coordinates: hearth (-22,56), ground -3.12 m.
  root.position.set(-161,13,130);root.rotation.y=1.2;
  tavern.group.position.set(22,3.12,-56);
  root.add(tavern.group);scene.add(root);root.updateMatrixWorld(true);
  const local=new T.Vector3();
  return (time,eye)=>{
    root.visible=eye.distanceTo(root.position)<120;
    if(root.visible)tavern.update(time,tavern.group.worldToLocal(local.copy(eye)));
  };
}

function sacredTree(scene,binder,wood,look){
  const x=-125,z=-171,tree=createTree(wood,{
    binder,look,ground:{height,normalAt},at:[x,z],tone:[.83,.72,.56],litter:false
  });
  const leaves=createLeafFall({...tree.leaf,from:{x,z,foot:height(x,z)},floor:height,look,
    tone:[1.1,.87,.53],radius:14,low:7,high:21,drift:[5.3,1.7]});
  scene.add(tree.group,leaves.mesh);
  let since=null;
  return (time,camera,progress)=>{
    tree.group.visible=tree.heart.distanceTo(camera.position)<240;
    if(tree.group.visible)tree.update(time,camera);
    if(progress<10)since=null;
    else if(since===null)since=time<1?time-40:time;
    const age=since===null?-1:time-since;
    tree.hang(1-.96*smooth(.6,13,age));
    leaves.at(tree.group.visible?age:-1);
  };
}

// The support and visual deck read the same dimensions. The posts break free
// on opposite sides, with one handrail trailing down under the crossing.
function spans(scene,kit){
  const model=new Model();
  for(const [i,d] of decks.entries()){
    const {x,z,y,w,l}=d,dir=i===0?-1:1,at=(a,b,h)=>[x+a,y+h,z+(b-l*.5)*dir],pier=i===2;
    for(const side of [-1,1]){
      const foot=side*(w*.5-.12);
      log(model,at(foot*.75,-.35,-.28),at(foot*.75,l+(pier?0:.55),-.32),pier?.12:.19,i+side+3,{torn:[false,!pier]});
      for(const b of [.52,l-.25]){
        const p=at(foot,b,0),drop=b<1?-1.3:pier?-1.65:-.44;
        log(model,[p[0],y+drop,p[2]],at(foot,b,pier?.53:.86),.09,i+side+7,{torn:[false,!pier&&b>1]});
      }
      if(!pier)rope(model,[at(foot,.52,.74),at(foot,l*.5,.4),at(foot,l-.25,.7),at(foot,l+.38,-.2),at(foot,l+.5,-3.3)],.028);
    }
    const n=Math.round(l/.25),step=l/n;
    for(let j=0;j<n;j++){
      const t=(j+.5)*step,broken=!pier&&(j===n-1||j===n-3),u=w*.5+.06*random(i,j,6);
      board(model,at(-u,t,-.05),at(broken?u*.62:u,t+.013*random(i,j,8),-.055),[0,1,0],j+i*80,{half:step*.48,torn:broken});
    }
  }
  const group=raise(model,kit.binder,'끊어진 나무다리와 잔교').group;
  scene.add(group);
  for(const [x,z,yaw,kind,y] of [[13,115,.23,'boat_v1',0],[29,119,-.54,'boat_v1',.03],[32,106,-.32,'net_rack',height(32,106)]]){
    const actor=kit.body(kind);actor.position.set(x,y,z);actor.rotation.y=yaw;scene.add(actor);
  }
}

export async function landscape(scene){
  const [kit,art,tavern,lamps,ginkgo]=await Promise.all([loadVillage(),
    loadGroundArt(),loadModels('tavern/tavern_set.glb'),loadModels('tavern/lantern.glb'),loadTree('ginkgo')]);
  const town=homes(scene,kit),yards=inn(scene,tavern,lamps,look),tree=sacredTree(scene,kit.binder,ginkgo,look);
  const woods=groves(scene,kit.models),falls=fallingWater(scene,look);
  surface(scene,art);spans(scene,kit);
  const fallback={position:new T.Vector3()};
  return {update(time,player,progress,openFalls=false,camera){
    fallback.position.copy(player);
    const view=camera??fallback,eye=view.position;
    const reach=Math.min(185,scene.fog?.far??(scene.fog?.density?2.15/scene.fog.density:170));
    woods(eye,camera,reach);town(eye);yards(time,eye);
    tree(time,view,progress);falls(time,openFalls,eye,sun);
  }};
}
