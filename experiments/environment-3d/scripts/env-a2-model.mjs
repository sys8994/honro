import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

export const rock = [.27, .29, .28];
export const dressed = [.39, .40, .35];
export const timber = [.21, .121, .072];
export const iron = [.17, .18, .17];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, f) => a.map(v => v * f);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a, 1/(Math.hypot(...a) || 1));

export function ring(y, rx, rz = rx, x = 0, z = 0, sides = 20) {
  return Array.from({length:sides}, (_, i) => {
    const angle = i * Math.PI*2/sides;
    return [x + rx*Math.cos(angle), y, z + rz*Math.sin(angle)];
  });
}
export function rect(x, y, z, w, d) {
  return [[x-w/2,y,z-d/2], [x+w/2,y,z-d/2], [x+w/2,y,z+d/2], [x-w/2,y,z+d/2]];
}
const materials = {
  stone: {roughnessFactor:.85,metallicFactor:0},
  damp: {roughnessFactor:.64,metallicFactor:0},
  wood: {roughnessFactor:.88,metallicFactor:0},
  bronze: {roughnessFactor:.63,metallicFactor:.57},
  iron: {roughnessFactor:.79,metallicFactor:.42},
};
const grain = ([x,y,z]) => Math.sin(x*7.1+y*3.6+z*1.7)*.055
  + Math.sin(x*1.9-z*4.2+y*.61)*.07 + Math.cos(y*13-x*4)*.025;

export function model(id, label, type, tags) {
  const parts = [], hulls = [];
  let current;
  function part(name, material, pivot = [0,0,0]) {
    current = {name,material,pivot,faces:[]};
    parts.push(current);
  }
  function tri(a,b,c,color,smooth = false) {
    current.faces.push({points:[a,b,c],color,smooth});
  }
  function quad(a,b,c,d,color,smooth = false) {
    tri(a,b,c,color,smooth);
    tri(a,c,d,color,smooth);
  }
  function loft(rows,color,{solid=false,smooth=false,caps=true}={}) {
    const last=rows.length-1;
    for(let j=0;j<last;j++)for(let i=0;i<rows[j].length;i++){
      const k=(i+1)%rows[j].length;
      quad(rows[j][i],rows[j+1][i],rows[j+1][k],rows[j][k],color,smooth);
    }
    if(caps)for(let i=1;i<rows[0].length-1;i++){
      tri(rows[0][0],rows[0][i],rows[0][i+1],color);
      tri(rows[last][0],rows[last][i+1],rows[last][i],color);
    }
    if(solid)hulls.push(rows);
  }
  function box(x,y,z,w,h,d,color,solid=false) {
    // Shape the weathered exposed edges; leave the original functional hull intact.
    const e=Math.min(.055,w*.10,d*.10,h*.13);
    const section=(yy,inset)=>{
      const a=w/2-inset,b=d/2-inset,c=Math.min(e*.85,a*.32,b*.32);
      return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([u,v])=>[x+u,yy,z+v]);
    };
    loft([section(y,e*.48),section(y+e,0),section(y+h-e,0),section(y+h,e*.44)],color);
    if(solid)hulls.push([rect(x,y,z,w,d),rect(x,y+h,z,w,d)]);
  }
  function tube(path,radii,color,sides=8,reference=[0,0,1]) {
    const rows=path.map((at,i)=>{
      const dir=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));
      const ref=Math.abs(dir[0]*reference[0]+dir[1]*reference[1]+dir[2]*reference[2])>.98?(Math.abs(dir[1])<.9?[0,1,0]:[1,0,0]):reference;
      const u=unit(cross(ref,dir)),v=cross(u,dir);
      const radius=Array.isArray(radii)?radii[i]:radii;
      return Array.from({length:sides},(_,j)=>{
        const a=2*Math.PI*j/sides;
        return add(at,add(mul(u,radius*Math.cos(a)),mul(v,radius*Math.sin(a))));
      });
    });
    loft(rows,color,{smooth:true});
  }
  function build() {
    const vertices=parts.flatMap(row=>row.faces.flatMap(face=>face.points));
    const dimensions=[2*Math.max(...vertices.map(p=>Math.abs(p[0]))),
      2*Math.max(...vertices.map(p=>Math.abs(p[2]))),Math.max(...vertices.map(p=>p[1]))].map(v=>+v.toFixed(4));
    return {id,label,type,tags,parts,hulls,dimensions};
  }
  return {part,tri,quad,loft,box,tube,build,collision:rows=>hulls.push(rows)};
}

export function encode(asset) {
  const chunks=[],bufferViews=[],accessors=[],meshes=[],nodes=[];
  let offset=0;
  function attribute(values,size,positions=false) {
    const bytes=Buffer.from(new Float32Array(values).buffer);
    const view=bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962})-1;
    offset+=bytes.length;
    chunks.push(bytes);
    const row={bufferView:view,componentType:5126,count:values.length/size,type:'VEC3'};
    if(positions){
      row.min=[Infinity,Infinity,Infinity];row.max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<values.length;i++){
        row.min[i%3]=Math.min(row.min[i%3],values[i]);
        row.max[i%3]=Math.max(row.max[i%3],values[i]);
      }
    }
    return accessors.push(row)-1;
  }
  const palette=Object.keys(materials);
  for(const row of asset.parts){
    if(!row.faces.length)continue;
    const p=[],n=[],c=[],indices=[],vertices=new Map(),smooth=new Map();
    for(const face of row.faces){
      const [a,b,d]=face.points;
      face.normal=unit(cross(sub(b,a),sub(d,a)));
      if(face.smooth)for(const v of face.points)smooth.set(v,add(smooth.get(v)??[0,0,0],face.normal));
    }
    for(const face of row.faces)for(const v of face.points){
      const color=typeof face.color==='function'?face.color(v):face.color;
      const normal=face.smooth?unit(smooth.get(v)):face.normal;
      const vertexColor=mul(color,1+grain(v)).map(x=>Math.min(1,x));
      const key=[...v,...normal,...vertexColor].map(n=>Math.round(n*100000)).join(',');
      if(!vertices.has(key)){
        vertices.set(key,vertices.size);
        p.push(...sub(v,row.pivot));n.push(...normal);c.push(...vertexColor);
      }
      indices.push(vertices.get(key));
    }
    const indexBytes=Buffer.from(new Uint32Array(indices).buffer);
    const view=bufferViews.push({buffer:0,byteOffset:offset,byteLength:indexBytes.length,target:34963})-1;
    chunks.push(indexBytes);offset+=indexBytes.length;
    const indexAccessor=accessors.push({bufferView:view,componentType:5125,count:indices.length,type:'SCALAR'})-1;
    const mesh=meshes.push({primitives:[{attributes:{POSITION:attribute(p,3,true),NORMAL:attribute(n,3),COLOR_0:attribute(c,3)},
      indices:indexAccessor,material:palette.indexOf(row.material),mode:4}]})-1;
    nodes.push({name:row.name,mesh,translation:row.pivot});
  }
  const json=Buffer.from(JSON.stringify({asset:{version:'2.0',generator:'HONRO ENV-A2'},
    scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,
    materials:palette.map(name=>({name,pbrMetallicRoughness:materials[name]})),
    buffers:[{byteLength:offset}],bufferViews,accessors,extras:asset.contract}));
  const padded=(json.length+3)&~3, header=Buffer.alloc(20);
  header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);
  header.writeUInt32LE(28+padded+offset,8);header.writeUInt32LE(padded,12);header.writeUInt32LE(0x4e4f534a,16);
  const bin=Buffer.alloc(8);
  bin.writeUInt32LE(offset,0);bin.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([header,json,Buffer.alloc(padded-json.length,32),bin,...chunks]);
}

export async function writeThumbnail(path, asset, angle=.52) {
  const project=([x,y,z])=>[Math.cos(angle)*x-Math.sin(angle)*z,-y*.93+z*.36+x*.16,z*Math.cos(angle)+x*Math.sin(angle)+y*.38];
  const faces=asset.parts.flatMap(part=>part.faces).map(face=>({...face,view:face.points.map(project)}));
  const all=faces.flatMap(face=>face.view), bounds=[0,1].map(k=>[Math.min(...all.map(p=>p[k])),Math.max(...all.map(p=>p[k]))]);
  const scale=109/Math.max(...bounds.map(([a,b])=>b-a));
  const pixel=p=>p.slice(0,2).map((v,i)=>(64+(v-(bounds[i][0]+bounds[i][1])/2)*scale).toFixed(2)).join(',');
  const depth=face=>face.view.reduce((sum,v)=>sum+v[2],0);
  const svg=faces.sort((a,b)=>depth(a)-depth(b)).map(face=>{
    const color=typeof face.color==='function'?face.color(face.points[0]):face.color;
    const [x,y,z]=face.normal??[0,1,0];
    const light=.37+.63*Math.max(0,-x*.35+y*.7+z*.60);
    const rgb=color.map(n=>Math.round(255*Math.pow(n*light,.50)));
    return `<polygon points="${face.view.map(pixel).join(' ')}" fill="rgb(${rgb})" stroke="rgb(${rgb})" stroke-width=".25"/>`;
  }).join('');
  const bytes=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" rx="8" fill="#22292c"/>${svg}</svg>`)).webp({quality:88}).toBuffer();
  writeFileSync(path,bytes);
}
