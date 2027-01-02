import {THREE} from '../../characters/world-api.mjs';
import {foliageMaterial} from './foliage.mjs';
import {pineTrunkOffset} from '../cte/vegetation.mjs';
import {bearsLeaves,needlesBetween} from './needles.mjs';
import {addRockDetail,loadRockDetail} from './rock-detail.mjs';
import {chisel,seatStone} from './m1/stone.mjs';

// Which new sculpt stands in for each authored placement. Collision, ids,
// damage and mounts stay with the placement; only its visible tiers change.
const boulders=['boulder_v1','boulder_v2','boulder_v3','boulder_v4','boulder_v5','boulder_v6','boulder_v7'];
const slabs=['slab_v1','slab_v2','slab_v3'];
const families={
  pine_a:['pine_v1','pine_v2','pine_v3','pine_v4'],pine_b:['pine_v3','pine_v5','pine_v2','pine_v1'],'naru-pine':['pine_v4','pine_v5'],
  rock_small:boulders,rock_large:boulders,washstones:boulders,erratic:boulders,'cave-fallen-rock':boulders,bedrock:slabs,'bedrock-slab':slabs,schist:slabs,terrace_wall:['drywall_v1','drywall_v2','drywall_v3'],
  shrub:['shrub_v1','shrub_v2','shrub_v3'],fern:['fern_v1','fern_v2','fern_v3'],'mountain-grass':['grassclump_v1','eulalia_v1','grassclump_v2','eulalia_v2','grassclump_v3'],
  'jangseung-worn':['jangseung'],'seonang-cairn':['seonang_cairn'],shrine:['shrine'],stone_lantern:['stone_lantern'],ruin_gate:['ruin_gate'],
  grain_cart:['grain_cart'],deadfall:['deadfall'],ritual_rope:['ritual_rope'],'cut-log':['cut_log'],cargo_basket:['cargo_basket'],
  cargo_crate:['cargo_crate'],cargo_sack:['cargo_sack'],'firewood-stack':['firewood'],'tavern-eave-lantern':['eave_lantern'],
  'pass-lamp':['pass_lamp'],'log-pile':['log_pile'],'trap-boulder':['trap_boulder'],'trap-snag':['trap_snag'],'trap-deadwood':['trap_deadwood'],'trap-load':['trap_load'],'trap-bell':['trap_bell'],'trap-oil':['trap_oil'],watch_fire:['campfire'],
  'soul-knot-rust':['soul_knot_rust'],'soul-knot-wine':['soul_knot_wine'],'soul-knot-violet':['soul_knot_violet'],
  // m1: solid pieces of the pass kit (rebirth/m1/hero-layout.mjs).
  ...Object.fromEntries(['seonang_dol','dangjip','pass_cairn_v1','pass_cairn_v2','chop_block','wood_rick_v1','wood_rick_v2','jige','lean_to','cart_wreck'].map(name=>[name,[name]])),
};
// The later chapters' own houses, posts and things of the rites (rebirth/act1/
// kit.mjs). Where that set is not loaded the entries above stand.
const carved=['jangseung_v1','jangseung_v2','jangseung_v3','jangseung_v4'];
const villages={
  hut:['hut_v1','hut_v2','hut_v3','hut_v4'],shed:['shed_v1','shed_v2'],well:['well'],pier:['pier'],broken_pier:['broken_pier'],palisade:['palisade_v1','palisade_v2'],lookout:['lookout'],
  boat:['boat_v1'],boat_keel:['boat_v2'],net_rack:['net_rack'],jar_stand:['jar_stand'],meal_deck:['meal_deck'],wash_line:['wash_line'],stump:['block'],spirit_cairn:['spirit_cairn'],
  funeral_flags:['manjang_v2','manjang_v1','manjang_v3'],altar:['offering_altar'],'stone-offering-altar':['offering_altar'],bell_rack:['bell_rack'],
  'jangseung-quiet':carved,'jangseung-watch':carved,'jangseung-worn':carved,'jangseung-great':['jangseung_v1','jangseung_v2'],'cave-candle':['candle'],'cave-oil-lamp':['oil_lamp'],'pine-torch':['pine_torch'],
  rice_stook:['stook_v1','stook_v2','stook_v3'],rice_rick:['rick'],scarecrow:['scarecrow_v1','scarecrow_v2'],jige_load:['jige_load'],water_mill:['mill'],field_lunch:['lunch'],persimmon_tree:['persimmon_v1','persimmon_v2'],
};
/** Has a thing of the first editor's set (no prefix of its own chapter) been sculpted anew? */
export const sculpted=asset=>asset in families||asset in villages;
// Sizes of the old models that the new ones do not share: banners were sold by
// their base, posts squeezed to two thirds.
const fitted={funeral_flags:([,y])=>y/4,'jangseung-quiet':([,y])=>y/.83,'jangseung-watch':([,y])=>y/.83,'jangseung-worn':([,y])=>y/.83};
// A pine whose trunk is raised (trunkExtension) is a tall tree and takes a tall
// sculpt, drawn at that height; the short ones would stretch into bare poles.
// Inside a stand the living boughs begin high up, at its edge lower down.
const tallPines={inside:['pine_tall_v1','pine_tall_v3','pine_tall_v1','pine_tall_v4'],edge:['pine_tall_v2','pine_tall_v5','pine_tall_v3','pine_tall_v4']};
const isPine=asset=>/^pine|^naru-pine/.test(asset),raisedFrom=.8,crowded=5.6;
// Projected size in CSS pixels below which the next tier takes over.
const detail={pine:[640,250,70],pine_tall:[720,280,72],shrub:[230,90],fern:[230,90],grassclump:[230,90],eulalia:[260,100],boulder:[330,120,36],slab:[330,120,36],drywall:[420,150],
  hut:[430,130],shed:[430,130],refuge_gate:[430,130],lookout:[380,120],bier:[380,120],boat:[380,120],pier:[380,120],broken_pier:[380,120],palisade:[340,110],net_rack:[300,100],jar_stand:[300,100],meal_deck:[300,100],wash_line:[300,100],block:[260,90],well:[300,100],
  jangseung:[330,110],manjang:[420,140],spirit_cairn:[260,90],offering_altar:[240,80],bell_rack:[260,90],binding_wood:[300,100],
  stook:[260,90],rick:[360,120],scarecrow:[280,90],jige_load:[280,90],mill:[430,130],lunch:[240,80],persimmon:[420,140],
  seonang_dol:[420,140],dangjip:[420,140],pass_cairn:[260,90],cart_wreck:[360,120],lean_to:[380,130],wood_rick:[300,100],pass_lamp:[230,70]};
const leaves={
  RB_foliage_pine:{sway:.055,thin:[.62,.74,.34],cutoff:.40},RB_foliage_pinecard:{sway:.03,thin:[.5,.6,.3],cutoff:.40},RB_foliage_pinecard_tall:{sway:.03,thin:[.5,.6,.3],cutoff:.40},
  RB_foliage_eulalia:{sway:.20,thin:[.85,.74,.52],cutoff:.35,tint:new THREE.Color(.66,.60,.50)},RB_foliage_grassclump:{sway:.13,thin:[1.2,1.1,.6],cutoff:.40},
  RB_foliage_fern:{sway:.06,thin:[.95,1.05,.45],cutoff:.42},RB_foliage_maple:{sway:.07,thin:[1.7,1.05,.45],cutoff:.42},
  RB_foliage_shrub:{sway:.05,thin:[1.2,1.0,.5],cutoff:.42},
};

export function dressMaterial(material){
  if(material.userData.rbDressed)return material;
  material.userData.rbDressed=true;
  if(/^RB_foliage/.test(material.name))foliageMaterial(material,{...(leaves[material.name]??{sway:.05}),key:material.name});
  else if(/^RB_rock/.test(material.name)){
    loadRockDetail();addRockDetail(material);
    // Granite of these hills is warm; plain grey would drink the blue of the evening sky.
    if(/boulder|slab|outcrop/.test(material.name))material.color.multiply(new THREE.Color(1.42,1.30,1.10));
  }
  for(const map of [material.map,material.normalMap,material.roughnessMap])if(map)map.anisotropy=8;
  return material;
}

const hash=text=>{let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);h^=h>>>15;return h>>>0;};

const nothing=(()=>{
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.01,0,0,0,.01,0],3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
  const material=new THREE.MeshBasicMaterial();material.visible=false;
  const model=new THREE.Mesh(geometry,material);model.name='replaced';model.updateMatrixWorld(true);
  return [[{model,material}]];
})();

// `sculpts` names one sculpt for one placement; `drape` hangs its loose cloth.
export function createArtSet(libraries,ground,placements=[],{drape,sculpts}={}){
  const hidden=new Set(),pines=placements.filter(p=>isPine(p.asset));
  const neighbours=({x,y})=>pines.reduce((n,p)=>n+(Math.hypot(p.x-x,p.y-y)<crowded),-1);
  const models=new Map();
  for(const library of libraries)if(library)for(const [k,v] of library)models.set(k,v);
  for(const [name,levels] of models)if(/^(boulder|slab|outcrop)_v\d$/.test(name)){
    if(!/^outcrop/.test(name))models.set(name,chisel(levels.filter(Boolean),name.charCodeAt(0)+(+name.at(-1))));
    for(const parts of levels)for(const {material} of parts??[])seatStone(dressMaterial(material),ground);
  }
  const kin=({asset,modelAsset})=>{
    for(const key of [asset,modelAsset]){const row=villages[key]?.filter(name=>models.has(name));if(row?.length)return row;}
    return families[asset]??families[modelAsset];
  };
  const tiersOf=new Map(),standing=new Map(),crowns=new Map();
  let parted=false;
  function tiers(key){
    if(tiersOf.has(key))return tiersOf.get(key);
    const levels=models.get(key)?.filter(Boolean);
    if(!levels?.length){tiersOf.set(key,null);return null;}
    const result=levels.map(parts=>parts.map(({geometry,material},i)=>{
      const model=new THREE.Mesh(geometry,dressMaterial(material));
      model.name=`${key}${/thatch|roof/i.test(material.name)?' roof':''} ${i}`;
      model.updateMatrixWorld(true);
      return {model,material};
    }));
    const kind=key.replace(/_v\d+$|@.*$/,'');
    result.pixels=detail[kind]??[260,90,30];
    // Crowns keep their open sky in the shadow; far cards would cast slabs. The
    // third sculpt of a tall pine covers what the first does at the shadow's texel.
    result.shadow=result[Math.min(kind==='pine_tall'?2:1,result.length-1)];
    tiersOf.set(key,result);
    return result;
  }
  return {
    tiers,models,hidden,get count(){return standing.size;},
    resolve(object,transform){
      if(hidden.has(object.id))return nothing;
      const asset=object.asset,family=kin(object);
      if(!family)return null;
      const seed=hash(object.id);
      // A roped stack is built from its own log layout, one per placement.
      const own=`${family[0]}@${object.id}`,{x,y,trunkExtension:taller=0}=object.cteAnchor??{};
      const tall=isPine(asset)&&taller/transform.scale[1]>raisedFrom&&tallPines[neighbours({x,y})>2?'inside':'edge'];
      const key=models.has(own)?own:models.has(sculpts?.[object.id])?sculpts[object.id]:family[seed%family.length],found=(tall&&tiers(tall[seed%tall.length]))||(tiers(key)??tiers(family[0]));
      if(!found)return null;
      const rise=Number.isFinite(x)?ground.lift(x,y):0;
      transform.at.y+=rise;
      if(asset==='terrace_wall'){
        // The dry wall is modelled straight and to size; the old rock was squashed and turned to fit.
        const [sx,sy,sz]=transform.scale;
        // Shots pass outside .22 m: its faces stay within reach of that line.
        transform.scale=[sx*2.1/2.6,sy*1.5/.55,sz*1.18/.45].map(v=>THREE.MathUtils.clamp(v,.6,1.7));
      }
      if(fitted[asset]&&villages[asset].includes(key))transform.scale=Array(3).fill(fitted[asset](transform.scale));
      drape?.(key,object.id,transform);
      standing.set(object.id,{found:isPine(asset)?found:null,rise,transform,taller,row:object.cteAnchor});
      return found;
    },
    // Broad-leaved trees and cane of the later acts come from another shelf, but veil a body just the same.
    crown(object,found,transform){if(bearsLeaves(found))crowns.set(object.id,{found,transform,broadleaf:true});},
    // Whether leaves hide a body from an eye (map x, y, height): from a third
    // of it on, and until less than a fifth is left.
    // Through a chance gap one body shows while all round it is leaf: the ground a step off counts as well.
    // Close over the shoulder (`alone`) only the body itself counts.
    veiled(eye,at,alone=false){
      const hides=(dx,dy)=>{const p={x:at.x+dx,y:at.y+dy,z:at.z};return 1-(1-needlesBetween(standing.values(),eye,p))*(1-needlesBetween(crowns.values(),eye,p));};
      const bar=parted?.2:.3;
      return parted=hides(0,0)>bar||!alone&&[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]].filter(([x,y])=>hides(x,y)>bar).length>1;
    },
    // What hangs on a post rises with it; rope and ribbon tied to a trunk
    // follow the bark that now stands there.
    tie(parent,point){
      const tree=standing.get(parent);
      if(!tree)return point;
      point.y+=tree.rise;
      if(!tree.found)return point;
      const {found,transform,taller}=tree,v=new THREE.Vector3(),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),transform.yaw);
      if(transform.slope)q.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),transform.slope));
      const stand=new THREE.Matrix4().compose(transform.at,q,new THREE.Vector3().fromArray(transform.scale)),ring=[],axis=new THREE.Vector2();
      for(const {model,material} of found[0]){
        if(!/bark/.test(material.name))continue;
        const position=model.geometry.getAttribute('position');
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(position,i).applyMatrix4(model.matrixWorld);
          if(taller)v.y+=pineTrunkOffset(v.y,taller/transform.scale[1]);
          v.applyMatrix4(stand);
          if(Math.abs(v.y-point.y)<.2&&Math.hypot(v.x-point.x,v.z-point.z)<1.1){ring.push([v.x,v.z]);axis.x+=v.x;axis.y+=v.z;}
        }
      }
      if(ring.length<6)return point;
      axis.divideScalar(ring.length);
      const out=new THREE.Vector2(point.x-axis.x,point.z-axis.y);
      if(out.lengthSq()<1e-6)out.set(1,0);
      out.normalize();
      let radius=0;
      for(const [x,z] of ring){
        const along=(x-axis.x)*out.x+(z-axis.y)*out.y,aside=Math.abs((x-axis.x)*out.y-(z-axis.y)*out.x);
        if(aside<.07)radius=Math.max(radius,along);
      }
      return new THREE.Vector3(axis.x+out.x*(radius+.045),point.y,axis.y+out.y*(radius+.045));
    },
    // Hanging props want plain meshes with a world matrix.
    parts(object){
      const family=kin(object);
      const found=family&&tiers(family[0]);
      return found?.[0].map(({model})=>model)??null;
    },
    dispose(){
      const materials=new Set(),geometries=new Set();
      for(const levels of models.values())for(const parts of levels)for(const p of parts??[]){materials.add(p.material);geometries.add(p.geometry);}
      for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}
      for(const g of geometries)g.dispose();
    },
  };
}
