import {writeFileSync} from 'node:fs';
import {THREE} from '../../../characters/world-api.mjs';

// Local origin is the back of the hand-tied knot, at the trunk surface.
// Positive Z faces the path. All three catalog colors use this same mesh.
const cords=[
  [[0,0,.023],[-.07,.049,.032],[-.152,.060,.014],[-.184,.012,.015],[-.134,-.026,.030],[-.07,-.025,.046],[0,0,.023]],
  [[0,0,.022],[.052,.056,.044],[.142,.079,.027],[.185,.033,.017],[.154,-.012,.028],[.071,-.021,.046],[0,0,.022]],
  [[.023,.069,.015],[-.043,.038,.034],[-.031,-.002,.068],[.033,-.052,.049],[.053,-.016,.022],[-.012,.028,.023]],
  [[-.027,.031,.045],[-.043,-.063,.048],[-.104,-.114,.050],[-.121,-.204,.030],[-.15,-.248,.023]],
  [[.02,.032,.048],[.046,-.060,.057],[.071,-.109,.043],[.069,-.187,.035],[.113,-.229,.049]],
  [[-.014,.026,.017],[-.05,.092,.001],[-.046,.147,-.019],[-.018,.152,-.046]],
];
const buffers=[],views=[],accessors=[];
let size=0;
function accessor(array,components,type,target,min,max){
  const data=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
  const index=views.length;
  buffers.push(data,Buffer.alloc((4-data.length%4)%4));
  views.push({buffer:0,byteOffset:size,byteLength:data.length,target});
  size+=(data.length+3)&~3;
  accessors.push({bufferView:index,componentType:type,count:array.length/components,
    type:components===3?'VEC3':'SCALAR',...(min?{min,max}:{})});
  return index;
}
const primitives=cords.map((points,i)=>{
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const geometry=new THREE.TubeGeometry(curve,i<2?38:24,i===2?.019:i>2?.0095:.012,7,i<2);
  geometry.computeBoundingBox();
  const position=accessor(geometry.attributes.position.array,3,5126,34962,
    geometry.boundingBox.min.toArray(),geometry.boundingBox.max.toArray());
  const normal=accessor(geometry.attributes.normal.array,3,5126,34962);
  const indices=accessor(geometry.index.array,1,5123,34963);
  return {attributes:{POSITION:position,NORMAL:normal},indices,material:i%2};
});
const materials=[[.72,.62,.56],[.56,.46,.44]].map((rgb,i)=>({name:i?'Underside cord':'Outer cord',
  pbrMetallicRoughness:{baseColorFactor:[...rgb,1],metallicFactor:0,roughnessFactor:.95}}));
const bin=Buffer.concat(buffers),json=Buffer.from(JSON.stringify({
  asset:{version:'2.0',generator:'HONRO soul knot source'},scene:0,scenes:[{nodes:[0]}],
  nodes:[{mesh:0,name:'Soul knot • trunk socket'}],meshes:[{primitives}],materials,accessors,
  bufferViews:views,buffers:[{byteLength:size}],
}));
const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]);
const head=Buffer.alloc(12),chunk=Buffer.alloc(8),data=Buffer.alloc(8);
head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+padded.length+bin.length,8);
chunk.writeUInt32LE(padded.length);chunk.write('JSON',4);
data.writeUInt32LE(bin.length);data.write('BIN\0',4);
writeFileSync(new URL('../../world3d/act1/soul-knot.glb',import.meta.url),Buffer.concat([head,chunk,padded,data,bin]));
