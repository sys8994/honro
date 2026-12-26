// Small GLB writer: named nodes with children, embedded WebP pictures, quantised
// normals. No meshopt: the scenery loader of the game opens these files plain.
import {writeFileSync} from 'node:fs';
export function writeGLB(file,{nodes,materials,images={}}){
  const chunks=[],views=[],accessors=[],meshes=[],out=[],used=new Set(['KHR_mesh_quantization']);let offset=0;
  const view=(buffer,target)=>{const pad=(4-buffer.length%4)%4;chunks.push(buffer,Buffer.alloc(pad));views.push({buffer:0,byteOffset:offset,byteLength:buffer.length,...(target?{target}:{})});offset+=buffer.length+pad;return views.length-1;};
  const put=(array,type,componentType,target,extra={},stride=0)=>{
    const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type],v=view(Buffer.from(array.buffer,array.byteOffset,array.byteLength),target);if(stride)views[v].byteStride=stride;
    accessors.push({bufferView:v,componentType,count:stride?array.byteLength/stride:array.length/n,type,...extra});return accessors.length-1;
  };
  const picture=new Map(),names=Object.keys(images),texture=n=>{if(!picture.has(n)){used.add('EXT_texture_webp');picture.set(n,picture.size);}return picture.get(n);};
  const mats=Object.keys(materials),gltfMats=mats.map(name=>{
    const m=materials[name],o={name,pbrMetallicRoughness:{metallicFactor:m.metal??0,roughnessFactor:m.rough??1}};
    if(m.color)o.pbrMetallicRoughness.baseColorFactor=[...m.color,1];
    if(m.map)o.pbrMetallicRoughness.baseColorTexture={index:texture(m.map)};
    if(m.orm){o.pbrMetallicRoughness.metallicRoughnessTexture={index:texture(m.orm)};if(m.occlusion!==0)o.occlusionTexture={index:texture(m.orm),strength:m.occlusion??1};}
    if(m.normal)o.normalTexture={index:texture(m.normal),scale:m.bump??1};
    if(m.double)o.doubleSided=true;return o;
  });
  const meshOf=(name,parts)=>{
    const primitives=[];
    for(const [mat,p] of parts){
      if(!p.index.length)continue;const count=p.position.length/3,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],P=Float32Array.from(p.position),N=new Int8Array(count*4);
      for(let i=0;i<P.length;i++){lo[i%3]=Math.min(lo[i%3],P[i]);hi[i%3]=Math.max(hi[i%3],P[i]);}
      for(let i=0;i<count;i++)for(let k=0;k<3;k++)N[i*4+k]=Math.round(Math.max(-1,Math.min(1,p.normal[i*3+k]))*127);
      const attributes={POSITION:put(P,'VEC3',5126,34962,{min:lo,max:hi}),NORMAL:put(N,'VEC3',5120,34962,{normalized:true},4)};
      if(p.uv){let inside=true;for(const v of p.uv)if(v<0||v>1){inside=false;break;}attributes.TEXCOORD_0=inside?put(Uint16Array.from(p.uv,v=>Math.round(v*65535)),'VEC2',5123,34962,{normalized:true}):put(Float32Array.from(p.uv),'VEC2',5126,34962);}
      if(p.color){const C=new Uint8Array(count*4).fill(255);for(let i=0;i<count;i++)for(let k=0;k<3;k++)C[i*4+k]=Math.round(Math.max(0,Math.min(1,p.color[i*3+k]))*255);attributes.COLOR_0=put(C,'VEC4',5121,34962,{normalized:true});}
      const I=count<65536?Uint16Array.from(p.index):Uint32Array.from(p.index);
      primitives.push({attributes,indices:put(I,'SCALAR',count<65536?5123:5125,34963),material:mats.indexOf(mat)});
    }
    meshes.push({name,primitives});return meshes.length-1;
  };
  const add=n=>{const row={name:n.name},id=out.length;out.push(row);if(n.at)row.translation=n.at;if(n.turn)row.rotation=n.turn;if(n.scale)row.scale=n.scale;if(n.extras)row.extras=n.extras;if(n.parts)row.mesh=meshOf(n.name,n.parts);if(n.children)row.children=n.children.map(add);return id;};
  const roots=nodes.map(add),order=[...picture].sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
  const imageRows=order.map(n=>({name:n,mimeType:'image/webp',bufferView:view(images[n])}));
  const json=Buffer.from(JSON.stringify({asset:{version:'2.0',generator:'tools/genesis/act2/landmarks'},scene:0,scenes:[{nodes:roots}],nodes:out,meshes,materials:gltfMats,accessors,bufferViews:views,
    ...(order.length?{textures:order.map((_,i)=>({sampler:0,extensions:{EXT_texture_webp:{source:i}}})),samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],images:imageRows}:{}),
    extensionsUsed:[...used],extensionsRequired:[...used],buffers:[{byteLength:offset}]}));
  const pj=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),head=Buffer.alloc(20),mid=Buffer.alloc(8);
  head.write('glTF',0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+pj.length+offset,8);head.writeUInt32LE(pj.length,12);head.write('JSON',16);mid.writeUInt32LE(offset,0);mid.write('BIN\0',4);
  const all=Buffer.concat([head,pj,mid,...chunks]);writeFileSync(file,all);
  let tri=0;for(const m of meshes)for(const p of m.primitives)tri+=accessors[p.indices].count/3;
  console.log(file.split('/').pop(),(all.length/1e6).toFixed(2)+' MB',tri+' triangles');return tri;
}
