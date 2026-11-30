import {GLTFLoader} from '../../../topview/characters/world-api.mjs';

const assets=new URL('../../../topview/assets/world3d/act1/',import.meta.url);
const districts={
  forest:{focus:[10.7,15.8], props:[
    ['bedrock-slab',10.1,14.65,-.26],['bedrock-slab',12.75,16.72,.63,[.58,.36,.6],-.08],
    ['fern',11.55,16.05,.65,.88],['mountain-grass',10.95,14.21,-.61,.83],
    ['fern',8.52,15.06,1.80,.67],['mountain-grass',13.22,15.89,.86,.66],
    ['deadfall',8.97,17.47,.65],['cut-log',10.64,17.88,1.13,.79],
  ]},
  guardians:{focus:[8.85,24.8],props:[
    ['jangseung-watch',7.47,24.47,.14],['jangseung-quiet',9.66,24.62,-.15,.94],
    ['jangseung-worn',12.08,24.3,-.37,.94],['seonang-cairn',6.77,25.15,.62,.79],
    ['bedrock-slab',10.85,23.60,.5,[.61,.40,.61],-.07],['fern',11.36,24.54,.31,.76],
  ]},
  yard:{focus:[34.65,23.25], props:[
    ['shed',31.6,21.15,.29],['hut',37.40,21.77,-.28],['cargo',31.7,23.86,-.28],
    ['cargo_crate',34.31,24.44,.38],['cargo_sack',33.90,24.98,-.51],
    ['cargo_basket',36.43,24.72,.55],['firewood-stack',39.7,22.4,-.18,.92],
    ['mountain-grass',32.56,19.46,-.16,.8],
  ]},
  gate:{focus:[34.15,14.8], props:[
    ['refuge_gate',34.47,14.45,-.15],['palisade',29.50,13.93,-.22],
    ['palisade',39.39,14.88,-.02],['lookout',39.58,12.18,-.18],
    ['cargo_crate',36.51,16.07,.18,.94],['bedrock-slab',31.53,15.66,.82,[.64,.39,.63],-.05],
  ]},
  landing:{focus:[27.15,17.4], props:[
    ['pier',26.55,13.64,-.73],['broken_pier',27.02,20.12,-1.12],
    ['cargo',27.53,14.92,.35],['cargo_basket',27.33,15.89,.16],
    ['bedrock-slab',27.16,18.52,.53,[.65,.39,.58],-.1],
    ['mountain-grass',26.95,18.93,.18,.67],['cut-log',27.0,21.0,-.39,.65],
  ]},
  procession:{focus:[12.25,21.6], props:[
    ['funeral-bier',12.06,21.07,1.17],['field_stretcher',13.74,23.07,1.28],
    ['bier_frame',9.38,22.65,1.22],['funeral_flags',14.05,19.97,-.23],
    ['cargo_sack',11.05,23.38,.46,.88],['fern',14.65,21.65,.63,.79],
  ]},
  ritual:{focus:[34.9,32.48],props:[
    ['guardtree',34.18,31.42,-.29,.80],['ritual_rope',33.63,33.29,-.06],
    ['seonang-cairn',32.06,33.38,-.26],['stone-offering-altar',34,34.4,.14],
    ['binding_wood',36.35,33.26,.04],['binding_post',37.64,34.23,-.29],
    ['bell_rack',35.86,35.91,.17],['well',31.68,35.88,-.19],
    ['fern',31.65,32.80,.51,.89],['mountain-grass',38.3,34.34,-.31,.92],
  ]},
};

const connectorViews=new Map([
  ['ramp',['ramp','natural']],['stairs',['stairs','stone-stair']],
  ['bedrock',['ramp','bedrock']],['timber',['ramp','timber']],
]);

export async function prepareAct1Preview({THREE,world,props,packet,map,terrain},mode,enabled){
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  function support(x,z){
    ray.ray.origin.set(x,30,z);
    const hit=ray.intersectObjects(terrain.ground,false)[0]?.point;
    if(!hit)throw Error('Missing Act 1 preview support at '+x+', '+z);
    return hit;
  }
  function anchor(x,z){
    return terrain.legacy(support(x,z));
  }
  const connector=connectorViews.get(mode);
  if(connector){
    const [kind,style]=connector;
    const selected=packet.connectors.find(link=>link.kind===kind);
    const [a,b]=selected.sides.map(side=>side[0].map((p,i)=>(p+side[1][i])/2));
    const focus=anchor((a[0]+b[0])/2*packet.metersPerCell/map.tileWidth,
      (a[1]+b[1])/2*packet.metersPerCell/map.tileHeight);
    const kit=enabled&&(await import('./connectors.mjs')).addAct1Connectors({THREE,scene:world,map,packet,terrain,
      styles:{[selected.id]:style},
      woodMap:props.getObjectByName('Yeonmok · bridge_ne')?.material.map});
    if(kit)await kit.ready;
    return {focus,stats:kit?{parts:kit.parts}:null};
  }

  const district=districts[mode];
  if(!district)throw Error('Unknown Act 1 preview district: '+mode);
  const focus=anchor(...district.focus);
  if(!enabled)return {focus,stats:null};
  const loader=new GLTFLoader();
  const sources=new Map(), shared=new Map();
  const textureKeys=['map','normalMap','roughnessMap'];
  const add=async id=>{
    const model=(await loader.loadAsync(new URL(id+'.glb',assets).href)).scene;
    model.traverse(mesh=>{
      if(!mesh.isMesh)return;
      mesh.castShadow=id!=='mountain-grass'&&id!=='fern';
      mesh.receiveShadow=true;
      mesh.raycast=()=>{};
      for(const slot of textureKeys){
        const tex=mesh.material[slot];
        if(!tex?.name)continue;
        const key=slot+'/'+tex.name;
        const reusable=shared.get(key);
        if(reusable&&tex!==reusable)mesh.material[slot]=reusable;
        else shared.set(key,tex);
      }
    });
    return model;
  };
  const group=new THREE.Group();
  group.name='ART-A1 · '+mode;
  const reports=await Promise.all(district.props.map(async ([id,x,z,yaw,scale=1,offset=0])=>{
    if(!sources.has(id))sources.set(id,add(id));
    const model=(await sources.get(id)).clone();
    const floor=support(x,z);
    model.position.copy(floor);
    model.position.y+=offset;
    model.rotation.y=yaw;
    if(Array.isArray(scale))model.scale.fromArray(scale);
    else model.scale.setScalar(scale);
    group.add(model);
    let triangles=0,draws=0;
    model.traverse(mesh=>{
      if(!mesh.isMesh)return;
      triangles+=(mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3;
      draws++;
    });
    return {id,position:model.position.toArray(),triangles,draws};
  }));
  world.add(group);
  return {focus,stats:{parts:reports}};
}
