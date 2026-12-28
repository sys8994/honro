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
import {createThreads} from '../rebirth/act1/threads.mjs';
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

function homes(scene,kit,placements){
  const batches=[];
  for(const {kind,x,y,z,size,yaw,id} of objects){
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
    kit.hang(kind,root);scene.add(root);
    root.updateMatrix();root.matrixAutoUpdate=false;
    const matrix=root.matrix.clone();
    const row={root,lod,large:/^(hut|shed|refuge|lookout|ruin|seonang|shrine|palisade)/.test(kind)};
    batches.push(row);
    const scorches=new Map();
    placements.set(id,{size:{y:size},tiers:[[]],
      transform(delta,hidden,charred){
        row.hidden=hidden;
        root.matrix.copy(matrix);if(delta)root.matrix.premultiply(delta);
        root.matrixWorldNeedsUpdate=true;
        if(charred&&!scorches.size)root.traverse(m=>{
          if(!m.isMesh||!m.material?.color)return;
          const burnt=m.material.clone();
          burnt.color.multiplyScalar(.26);scorches.set(m,[m.material,burnt]);
        });
        for(const [mesh,pair] of scorches)mesh.material=pair[Number(charred)];
      }});

  }
  return eye=>{
    for(const {root,lod,large,hidden} of batches){
      const d=eye.distanceTo(root.position)/root.scale.x;
      root.visible=!hidden&&d<(large?125:76);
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
  // GENESIS bakes shadow-only proxies on a separate layer. Here the sun
  // follows the party, so cast from the visible tier with the same leaf mask.
  const crown=tree.group.getObjectByName('REBIRTH tree crown shade');
  for(const m of tree.group.children){
    if(m.name==='REBIRTH tree crown'){
      m.castShadow=true;m.receiveShadow=false;m.customDepthMaterial=crown.customDepthMaterial;
    }else if(m.name==='REBIRTH tree wood'||m.name==='REBIRTH tree rods')m.castShadow=true;
  }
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
  for(const [i,d] of decks.entries()){
    const model=new Model();
    const {x,z,y,w,l}=d,dir=i===0?-1:1,at=(a,b,h)=>[x+a,y+h,z+(b-l*.5)*dir],pier=i>=2;
    for(const side of [-1,1]){
      const foot=side*(w*.5-.12);
      log(model,at(foot*.75,-.35,-.28),at(foot*.75,l+(pier?0:.55),-.32),pier?.12:.19,i+side+3,{torn:[false,!pier]});
      for(const b of l>10?[.52,l*.36,l*.69,l-.25]:[.52,l-.25]){
        const p=at(foot,b,0),drop=l>10?-4.1:b<1?-1.3:pier?-1.65:-.44;
        log(model,[p[0],y+drop,p[2]],at(foot,b,pier?.53:.86),.09,i+side+7,{torn:[false,!pier&&b>1]});
      }
      if(!pier)rope(model,[at(foot,.52,.74),at(foot,l*.5,.4),at(foot,l-.25,.7),at(foot,l+.38,-.2),at(foot,l+.5,-3.3)],.028);
    }
    const n=Math.round(l/.25),step=l/n;
    for(let j=0;j<n;j++){
      const t=(j+.5)*step,broken=!pier&&(j===n-1||j===n-3),u=w*.5+.06*random(i,j,6);
      board(model,at(-u,t,-.05),at(broken?u*.62:u,t+.013*random(i,j,8),-.055),[0,1,0],j+i*80,{half:step*.48,torn:broken});
    }
    scene.add(raise(model,kit.binder,pier?'잔교':'끊어진 나무다리').group);
  }
  for(const [x,z,yaw,kind,y] of [[-57,344,.34,'boat_v1',.02],[-49,346,-.76,'boat_v2',.02],[116,244,.2,'boat_v1',0],[122,245,-.2,'boat_v1',.02],[13,115,.23,'boat_v1',0],[29,119,-.54,'boat_v1',.03],[32,106,-.32,'net_rack',height(32,106)]]){
    const actor=kit.body(kind);actor.position.set(x,y,z);actor.rotation.y=yaw;scene.add(actor);
  }
}

// The ferryman's ledger, the houses and the receiving altars are joined
// to places in the world. A return after release finds the threads gone.
function threads(scene,wood){
  const at=(x,z,h)=>[x,z,height(x,z)+h];
  const eave=(x,u)=>{
    const o=objects.find(p=>p.x===x&&/^(shed|hut)/.test(p.kind)),c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    const a=u*1.62,b=1.92-.16*u*u;
    return [o.x+(a*c+b*s)*o.size,o.z+(-a*s+b*c)*o.size,o.y+(2.08-.05*u*u)*o.size];
  };
  const figures=new Map(wood.limbs.map(s=>[s.name,s.at]));
  const limb=(name,n)=>{
    const [x,y,z,r]=figures.get('low-'+name)[n];
    return [-125+x,-171+z,height(-125,-171)+y-.47*r];
  };
  const sets=[];
  function tie(x,z,release,strings){
    const rows=strings.map(([a,b,sag=.4],i)=>({a,b,sag,knots:[.12,.54,.92],bells:i%2?[.26,.58]:[.18,.84]}));
    const cord=createThreads(rows,{radius:.011});
    scene.add(cord.mesh);sets.push({x,z,release,cord});
  }
  tie(13,87,5,[[eave(13,-.91),eave(13,.91),.18],[eave(13,.68),at(17,90,.07),.12]]);
  tie(127,43,5,[
    [eave(107,-.84),at(125.4,30,3.1),.59],[at(132.6,30,3.1),eave(149,.74),.74],
    [eave(149,.72),eave(151,-.58),.34],[eave(107,.24),eave(107,.92),.15],
  ]);
  tie(-54,-92,10,[
    [eave(-68,-.61),eave(-51,.1),.94],[eave(-57,-.5),eave(-68,.9),.69],
    [eave(-51,.94),eave(-37,.7),.8],[eave(-37,-.73),eave(-60,-.83),.66],
    [eave(-60,.91),eave(-68,-.78),.9],
  ]);
  tie(-125,-168,10,[
    [limb('s',4),at(-130,-157,.07)],[limb('sw',3),at(-130,-157,.1)],
    [limb('se',5),at(-110,-157,.07)],[limb('e',4),at(-110,-157,.07)],
    [limb('w',3),at(-140,-160,2.5),1],[limb('s',3),at(-132,-144,1.22),1],
    [limb('se',2),at(-107,-152,1.37),1.31],[limb('ne',2),at(-116,-173,1.64),.8],
    [limb('w',2),at(-137,-158,1.57),1.55],[limb('s',5),limb('se',3),.93],
  ]);
  return (view,progress)=>{
    for(const {x,z,release,cord} of sets){
      cord.mesh.visible=progress<release&&(view.position.x-x)**2+(view.position.z-z)**2<70**2;
      if(cord.mesh.visible&&view.fov)cord.update(view,innerHeight);
    }
  };
}

export async function landscape(scene){
  const [kit,art,tavern,lamps,ginkgo]=await Promise.all([loadVillage(),
    loadGroundArt(),loadModels('tavern/tavern_set.glb'),loadModels('tavern/lantern.glb'),loadTree('ginkgo')]);
  const placements=new Map();
  const town=homes(scene,kit,placements),yards=inn(scene,tavern,lamps,look),tree=sacredTree(scene,kit.binder,ginkgo,look);
  const woods=groves(scene,kit.models,placements),falls=fallingWater(scene,look);
  surface(scene,art);spans(scene,kit);
  const cords=threads(scene,ginkgo);
  const fallback={position:new T.Vector3()};
  // Native sceneryMotion owns the pivot, impact, debris and settled pose.
  // Streaming batches consume each new pose when the visible prefix is filled.
  const props={
    instance:id=>placements.get(id),
    pose(id,delta,open,roofOnly,charred,hidden=false){
      const row=placements.get(id);if(!row)return;
      row.delta=delta;row.hidden=hidden;row.charred=charred;
      row.transform(delta,hidden,!!(charred||row.scorched));
    },
    scorch(id,family){
      const row=placements.get(id);if(!row)return;
      row.scorched=family;row.transform(row.delta,row.hidden,!!(row.charred||family));
    },
    flushMotion(){},
  };
  return {props,update(time,player,progress,openFalls=false,camera){
    fallback.position.copy(player);
    const view=camera??fallback,eye=view.position;
    const reach=Math.min(185,scene.fog?.far??(scene.fog?.density?2.15/scene.fog.density:170));
    woods(eye,camera,reach);town(eye);yards(time,eye);
    cords(view,progress);tree(time,view,progress);falls(time,openFalls,eye,sun);
  }};
}
