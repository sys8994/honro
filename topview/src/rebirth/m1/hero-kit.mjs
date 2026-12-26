import {THREE} from '../../../characters/world-api.mjs';
import {foliageMaterial} from '../foliage.mjs';
import {addRockDetail,loadRockDetail} from '../rock-detail.mjs';

// The pass kit ships shapes only (assets/rebirth/pass/*.glb). Its HR_* names
// are bound here to pictures the R2 sets already hold in memory.
const {Color}=THREE;
const book={
  HR_bark:['shrubs','RB_bark_maple',m=>twinBark(m)],
  HR_twig:['shrubs','RB_bark_maple'],
  HR_rock:['inn','RB_rock_field',m=>{m.color.setRGB(1.02,.97,.90);loadRockDetail();addRockDetail(m);}],
  HR_heart:['pine','RB_wood_snag'],
  HR_wood:['inn','RB_wood_old',m=>{m.color.setRGB(.95,.86,.76);}],
  HR_log:['props','RB_bark_pine'],
  HR_old:['props','RB_wood_old'],
  HR_relic:['props','RB_metal_brass'],
  HR_char:['props','RB_wood_charred',m=>{m.emissive?.setRGB(0,0,0);m.emissiveMap=null;}],
  HR_fibre:['props','RB_thatch_rope'],
  HR_weave:['inn','RB_thatch_weave'],
  HR_thatch:['inn','RB_thatch_straw'],
  HR_pine:['pine','RB_bark_pine'],
  HR_fringe:['inn','RB_thatch_fringe'],
  HR_needle:['pine','RB_foliage_pine',m=>{m.name='RB_foliage_pine';foliageMaterial(m,{sway:.012,thin:[.5,.55,.3],cutoff:.40,key:'cut-bough'});}],
  // The dark, worn corner of the relic sheet serves as forged iron.
  HR_iron:['props','RB_metal_brass',m=>{m.color.setRGB(1.6,1.5,1.45);m.metalness=.55;m.roughness=.75;m.metalnessMap=null;m.roughnessMap=null;}],
  HR_ash:['props','RB_rock_soot'],
  HR_mud:['inn','RB_plaster_mud'],
  HR_hemp:['inn','RB_cloth_hemp',m=>{m.color.setRGB(.92,.89,.82);m.side=THREE.DoubleSide;}],
  HR_onggi:['inn','RB_ceramic_onggi'],
  HR_flame:['inn','RB_cloth_hemp',m=>{m.map=m.normalMap=m.roughnessMap=null;m.color.setRGB(0,0,0);m.emissive.setRGB(3.4,1.5,.42);}],
};
const named=set=>{const out=new Map();set?.scene?.traverse(o=>{for(const m of o.isMesh?[].concat(o.material):[])if(!out.has(m.name))out.set(m.name,m);});return out;};

export function createBinder(sets){
  const shelves=Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,named(v)])),made=new Map();
  return {
    shelves,
    material(name){
      if(made.has(name))return made.get(name);
      const row=book[name];if(!row)return null;
      const source=shelves[row[0]]?.get(row[1]);if(!source)return null;
      const m=source.clone();
      m.name=name;m.userData={rbDressed:true};m.vertexColors=true;m.color.setRGB(1,1,1);
      row[2]?.(m);
      for(const map of [m.map,m.normalMap,m.roughnessMap])if(map)map.anisotropy=8;
      made.set(name,m);
      return m;
    },
    // A shapes-only set takes the pictures of the sets beside it.
    bind(models){
      for(const levels of models?.values()??[])for(const parts of levels)for(const p of parts??[])p.material=this.material(p.material.name)??p.material;
      return models;
    },
    dispose(){for(const m of made.values())m.dispose();},
  };
}

// Where one limb melts into the next, bark runs both ways: two projections
// meet along the relief of the bark itself, not along a seam.
function twinBark(material){
  material.customProgramCacheKey=()=>'rebirth-twin-bark';
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 uv1;attribute float _blend;varying vec2 vTwin;varying float vMeet;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvTwin=uv1;vMeet=_blend;');
    shader.fragmentShader='varying vec2 vTwin;varying float vMeet;float twin;\n#define BARK_MEAN .195\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec4 barkA=texture2D(map,vMapUv),barkB=texture2D(map,vTwin);
        twin=smoothstep(.32,.68,vMeet+(barkB.g-barkA.g)*1.6);
        vec3 tone=mix(barkA,barkB,twin).rgb,broad=mix(texture2D(map,vMapUv*.31+.31),texture2D(map,vTwin*.31+.31),twin).rgb;
        // Centuries deepen what the picture only hints at: dark seams, pale plates.
        float seam=dot(tone,vec3(.33))/BARK_MEAN,plate=dot(broad,vec3(.33))/BARK_MEAN;
        diffuseColor.rgb*=tone*clamp(mix(1.,seam,.75),.25,1.7)*clamp(mix(1.,plate,1.15),.35,1.7);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*mix(texture2D(roughnessMap,vRoughnessMapUv).g,texture2D(roughnessMap,vTwin).g,twin);')
      .replace('#include <normal_fragment_maps>',`
        vec3 bumpA=texture2D(normalMap,vNormalMapUv).xyz*2.-1.,bumpB=texture2D(normalMap,vTwin).xyz*2.-1.;
        mat3 other=getTangentFrame(-vViewPosition,normal,vTwin);
        vec3 wide=mix(tbn*vec3((texture2D(normalMap,vNormalMapUv*.31+.31).xy*2.-1.)*normalScale,0.),other*vec3((texture2D(normalMap,vTwin*.31+.31).xy*2.-1.)*normalScale,0.),twin);
        normal=normalize(wide*1.5+mix(tbn*vec3(bumpA.xy*normalScale*2.2,bumpA.z),other*vec3(bumpB.xy*normalScale*2.2,bumpB.z),twin));`);
  };
  material.needsUpdate=true;
}
