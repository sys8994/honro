import {addFrost} from '../frost.mjs';
import {THREE,GLTFLoader,MeshoptDecoder} from '../../../characters/world-api.mjs';
import {foliageMaterial,lamplit,wind} from '../foliage.mjs';
import {addRockDetail,loadRockDetail} from '../rock-detail.mjs';
import {textureScale} from '../options.mjs';

// What people left standing in act 2. Each prop is one small file of shapes
// (assets/rebirth/act2/places/<file>.glb, tools/genesis/act2/places); their few
// materials are shared here and take their pictures from the art set the map
// already holds. Rows of doodads.json reach this library as
// act1Model:{library:'act2',model:'<name>'}.
const folder=new URL('../../../assets/rebirth/act2/places/',import.meta.url),V=THREE.Vector3;

// Names that differ from their file: `without` leaves parts out, `dark` puts out
// the lamp behind the paper, `cold` lights it with something that is not a lamp,
// `move` shifts a part (metres).
export const variants={
  tower:{file:'tower',beacon:true},storey:{file:'storey',beacon:true},'storey-foot':{file:'storey-foot',beacon:true},'pg-side':{file:'pg-side',beacon:true},'pg-wall':{file:'pg-wall',beacon:true},'pg-gate':{file:'pg-gate',beacon:true},'house-a-dark':{file:'house-a',dark:true},'house-b-dark':{file:'house-b',dark:true},'house-c-dark':{file:'house-c',dark:true},
  'house-a-cold':{file:'house-a',cold:true},'house-b-cold':{file:'house-b',cold:true},'house-c-cold':{file:'house-c',cold:true},
  'thick-tree':{file:'thick-tree',without:['arrow']},'thick-tree-arrow':{file:'thick-tree'},
  // The same stone, high over a path: its foot 4.6 m up, chain to a tall roof.
  'hung-rock-high':{file:'hung-rock',move:{body:[0,4.6,0],chain:[0,13.2,0]},stretch:{chain:3.1}},
  'sent-lamp-out':{file:'sent-lamp',without:['flame']},
  // The clappers were taken out and laid in a row under the bells they came from.
  'bell-rack-mute':{file:'bell-rack',without:['inside']},'bell-rack-tongued':{file:'bell-rack',without:['tongues']},
  ...Object.fromEntries(['port-house','port-house-b','moon-house'].flatMap(id=>[[id+'-dark',{file:id,dark:true}],[id+'-cold',{file:id,cold:true}]])),
  'sluice-gate-closed':{file:'sluice-gate'},'sluice-gate-open':{file:'sluice-gate',move:{gate:[0,2.55,0]}},
};
// Projected size in CSS pixels below which the next tier takes over.
const steps={'cloud-pine':[520,190],'cherry-tree':[520,190],'maple-tree':[420,160],'maple-red':[420,160],'thick-tree':[640,220],pavilion:[460,150],'house-a':[460,150],'house-b':[460,150],'house-c':[460,150],'outer-gate':[460,150],'plum-tree':[520,190],
  'town-gate':[760,250],'water-gate':[620,210],barbican:[560,170],bastion:[420,130],'hollow-tower':[480,160],'town-wall-plain':[420,130],archive:[560,190],office:[560,190],...Object.fromEntries(['tile-house','tile-house-b','shop','storehouse','shrine-hall','watch-room','airing-hall','workshop','row-shops','row-rooms','cloister','inner-gate','great-hall','straw-house','straw-house-b','bent-house','fallen-house','step-shop','board-shed','slate-shed'].map(id=>[id,[480,160]])),
  tower:[900,240],storey:[1500,420],'storey-foot':[1500,420],'pg-side':[1900,620],'pg-wall':[1900,620],'pg-gate':[1500,420],'pg-open':[1500,420],'pg-cap':[1500,420],'pg-post':[900,300],'names-wall':[420,130],'names-wall-b':[420,130],wreck:[620,200],homeboat:[520,170],'port-house':[430,130],'port-house-b':[430,130],boathouse:[460,140],'port-ruin':[400,130],'moon-house':[430,130],'bamboo-a':[300,95],'bamboo-b':[300,95],'bamboo-c':[300,95],
  'town-wall':[420,130],'long-wall':[420,130],'town-wall-b':[420,130],'wall-stair':[420,130]};

const cotton=[1.22,1.20,1.14],book={
  A2_stone:{own:'stone',rough:.93,detail:true},
  A2_wood:{from:'RB_wood_old'},
  A2_bark:{own:'bark',rough:.95},
  A2_cloth:{from:'RB_cloth_hemp',color:cotton,both:true},
  A2_straw:{from:'RB_thatch_rope',color:cotton,both:true},
  A2_thatch:{own:'thatch',rough:.95,both:true},
  A2_clay:{own:'clay',rough:.97},
  A2_moss:{own:'moss',rough:1,color:[.92,.70,.62]},
  A2_iron:{own:'iron',maps:'r',metal:1,rough:1},
  A2_plate:{own:'plate',maps:'r',metal:1,rough:1},
  A2_brass:{flat:[.56,.40,.17],metal:.9,rough:.40},
  A2_ceramic:{own:'onggi',rough:.46},
  A2_paper:{own:'paper',maps:'e',plain:true,rough:.92,emissive:[1,.60,.27],glow:1.9,both:true},
  // People keep a still flame. This one gutters where there is no draught.
  A2_paper_cold:{own:'paper',maps:'e',plain:true,rough:.92,color:[.62,.74,.84],emissive:[.22,.52,1],glow:1.7,gutter:true,both:true},
  A2_paper_beacon:{own:'paper',maps:'e',plain:true,rough:.92,color:[.66,.66,.68],emissive:[1,.60,.27],glow:0,both:true}, // the chapter lights it
  A2_paper_dark:{own:'paper',plain:true,rough:.92,color:[.52,.52,.55],both:true},
  A3_ink:{flat:[.30,.62,.66],emissive:[.16,.62,.72],glow:1.5,rough:.6},
  A2_flame:{flat:[1,.8,.5],emissive:[1,.52,.18],glow:4,rough:1},
  A2_leaf:{own:'leaf',plain:true,leaf:{sway:.10,thin:[.80,.78,.34],cutoff:.36}},
  // One picture of twigs, in the colours four kinds of tree go in the last week of autumn.
  A2_leaf_gold:{own:'leaf',plain:true,color:[1.52,1.20,.60],leaf:{sway:.10,thin:[1.0,.84,.30],cutoff:.34}},
  A2_leaf_rust:{own:'leaf',plain:true,color:[1.40,.80,.58],leaf:{sway:.09,thin:[.95,.50,.22],cutoff:.34}},
  A2_leaf_oak:{own:'leaf',plain:true,color:[1.30,.94,.66],leaf:{sway:.09,thin:[.90,.66,.28],cutoff:.34}},
  A3_leaf:{own:'garden',plain:true,color:[2.7,.30,.50],leaf:{sway:.07,thin:[1.0,.34,.12],cutoff:.36}},
  A3_blossom:{own:'plum',plain:true,color:[.95,.95,.92],leaf:{sway:.06,thin:[.8,.82,.78],cutoff:.36}},
  A2_leaf_garden:{own:'garden',plain:true,leaf:{sway:.075,thin:[1.0,.92,.70],cutoff:.36}},
  A2_tile:{own:'stone',rough:.72},
  A2_mural:{own:'mural',plain:true,rough:.9,both:true},
  A3_paint:{own:'dancheong',plain:true,rough:.86},
  A3_brick:{own:'brick',rough:.95},
  A4_cane:{flat:[1,1,1],rough:.48},
  A4_bamboo:{own:'bamboo',plain:true,leaf:{sway:.16,thin:[1.0,1.0,.42],cutoff:.34}},
  A2_pad:{flat:[1,1,1],rough:.42,both:true},
  A2_petal:{flat:[1,1,1],rough:.62,both:true},
  A2_needles:{own:'needles',from:'RB_foliage_pine',leaf:{sway:.055,thin:[.62,.74,.34],cutoff:.40}},
};

// `models`: Map name→tiers of the map's art set (rebirth/props.mjs), or null.
export function createPlaces(models=null){
  const made=new Map(),files=new Map(),owned=new Set();let sets=null,gone=false;
  const shelf=()=>sets??=(async()=>{
    const found=new Map();
    const take=m=>{if(m?.name&&m.map&&!found.has(m.name))found.set(m.name,m);};
    for(const levels of models?.values()??[])for(const parts of levels??[])for(const p of parts??[])take(p.material);
    if(!found.has('RB_wood_old')){
      const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('../../props/props.glb',folder).href);
      scene.traverse(o=>{if(!o.isMesh)return;take(o.material);o.geometry.dispose();});
      for(const m of found.values())for(const v of Object.values(m))if(v?.isTexture)keep(v);
    }
    return found;
  })();
  const keep=thing=>{if(gone)thing.dispose();else owned.add(thing);return thing;};
  async function picture(name,colour=false){
    const response=await fetch(new URL('tex/'+name+'.webp',folder));
    if(!response.ok)throw Error('Missing act 2 picture: '+name);
    const blob=await response.blob(),plain={premultiplyAlpha:'none',colorSpaceConversion:'none'};let image=await createImageBitmap(blob,plain);
    const scale=textureScale();
    if(scale<1&&image.width>512){const small=await createImageBitmap(image,{...plain,resizeWidth:Math.round(image.width*scale),resizeHeight:Math.round(image.height*scale),resizeQuality:'medium'});image.close();image=small;}
    const map=new THREE.Texture(image);map.flipY=false;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;map.name='act2 '+name;
    if(colour)map.colorSpace=THREE.SRGBColorSpace;
    map.needsUpdate=true;return keep(map);
  }
  function material(name){
    if(made.has(name))return made.get(name);
    const row=book[name];if(!row)throw Error('Unknown act 2 material: '+name);
    const task=(async()=>{
      const m=keep(new THREE.MeshStandardMaterial({name,vertexColors:true,roughness:row.rough??1,metalness:row.metal??0,side:row.both?THREE.DoubleSide:THREE.FrontSide}));
      const source=row.from&&(!row.own||models)?(await shelf()).get(row.from):null;
      if(source){
        m.map=source.map;m.normalMap=source.normalMap;m.roughnessMap=source.roughnessMap;m.metalnessMap=source.metalnessMap;m.metalness=source.metalness;m.roughness=source.roughness;
        if(source.normalScale)m.normalScale.copy(source.normalScale);
        for(const map of [m.map,m.normalMap,m.roughnessMap])if(map)map.anisotropy=8;
      }else if(row.own){
        const [map,normal,rough,emit]=await Promise.all([picture(row.own+'_c',true),row.plain?null:picture(row.own+'_n'),row.maps==='r'?picture(row.own+'_r'):null,row.maps==='e'?picture(row.own+'_e',true):null]);
        m.map=map;m.normalMap=normal;m.roughnessMap=m.metalnessMap=rough;m.emissiveMap=emit;
      }
      if(row.color)m.color.setRGB(...row.color);
      if(row.flat)m.color.setRGB(...row.flat);
      if(row.emissive){m.emissive.setRGB(...row.emissive);m.emissiveIntensity=row.glow;}
      if(row.detail){loadRockDetail();addRockDetail(m,{near:6,far:13,relief:.85,albedo:.45});}
      if(row.gutter){
        m.customProgramCacheKey=()=>'act2 gutter';
        m.onBeforeCompile=shader=>{shader.uniforms.rbWind=wind.rbWind;shader.fragmentShader='uniform vec4 rbWind;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float t=rbWind.z;totalEmissiveRadiance*=.42+.40*sin(t*2.3)*sin(t*5.1+1.)+.26*step(.72,sin(t*1.7+sin(t*.9)*3.));}');};
      }
      if(name==='A2_paper'){
        m.customProgramCacheKey=()=>'act2 paper';
        m.onBeforeCompile=shader=>{shader.uniforms.rbLamp=lamplit.rbLamp;shader.fragmentShader='uniform float rbLamp;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=rbLamp;');};
      }
      if(!row.leaf&&!row.emissive&&!row.metal)addFrost(m);
      // Every shape on this shelf is cut to one vertex layout: what shares a material can go out together.
      m.userData.gather=!row.leaf;
      if(row.leaf)foliageMaterial(m,{...row.leaf,key:'act2 '+name});
      return m;
    })();
    made.set(name,task);task.catch(()=>made.delete(name));
    return task;
  }
  function file(name){
    if(!files.has(name)){
      const task=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL(name+'.glb',folder).href).then(({scene})=>{
        scene.updateMatrixWorld(true);
        scene.traverse(o=>{if(o.isMesh)keep(o.geometry);});
        return scene.children.filter(o=>/^lod\d$/.test(o.name)).sort((a,b)=>a.name<b.name?-1:1);
      });
      files.set(name,task);task.catch(()=>files.delete(name));
    }
    return files.get(name);
  }
  const partOf=o=>{while(o.parent&&!/^lod\d$/.test(o.parent.name))o=o.parent;return o.name.replace(/(_\d+)+$/,'');};
  const dressed=(name,dark,cold,beacon)=>material(name==='A2_paper'&&(dark||cold||beacon)?'A2_paper_'+(dark?'dark':cold?'cold':'beacon'):name);
  // Tiers of {model,material} for the instanced prop batches.
  async function tiers(name){
    const {file:from=name,without=[],dark,cold,beacon,move,stretch}=variants[name]??{},levels=await file(from);
    const result=await Promise.all(levels.map(async root=>{
      const parts=[];root.traverse(o=>{if(o.isMesh)parts.push([partOf(o),o]);});
      return Promise.all(parts.filter(([part])=>!without.includes(part)).map(async([part,o],i)=>{
        const made=await dressed(o.material.name,dark,cold,beacon),model=new THREE.Mesh(o.geometry,made);
        model.name=`act2 ${name} ${part} ${i}`;model.position.setFromMatrixPosition(o.matrixWorld);
        if(move?.[part])model.position.add(new V(...move[part]));
        if(stretch?.[part])model.scale.y=stretch[part];
        model.updateMatrixWorld(true);
        return {model,material:made};
      }));
    }));
    result.pixels=steps[from]??steps[from.replace(/-(old|chill|worn|fallen|mud)$/,'')]??[230,75];
    result.shadow=result[Math.min(1,result.length-1)];
    return result;
  }
  // A free-standing copy with its named parts ('body', 'wheel', 'rope', 'window',
  // 'arrow' …) for scenes that move or switch them. Pivots are the part origins.
  async function object(name,{lod=0}={}){
    const {file:from=name,without=[],dark,cold,beacon,move}=variants[name]??{},levels=await file(from),group=new THREE.Group(),rows=[];
    group.name='act2 '+name;
    levels[Math.min(lod,levels.length-1)].traverse(o=>{if(o.isMesh)rows.push([partOf(o),o]);});
    for(const [part,o] of rows){
      if(without.includes(part))continue;
      let node=group.getObjectByName(part);
      if(!node){node=new THREE.Group();node.name=part;node.position.setFromMatrixPosition(o.matrixWorld);if(move?.[part])node.position.add(new V(...move[part]));group.add(node);}
      const mesh=new THREE.Mesh(o.geometry,await dressed(o.material.name,dark,cold,beacon));mesh.castShadow=mesh.receiveShadow=true;node.add(mesh);
    }
    return group;
  }
  return {tiers,object,material,dispose(){gone=true;for(const thing of owned)thing.dispose();owned.clear();made.clear();files.clear();}};
}
