import assert from 'node:assert/strict';
const pad=n=>(n+3)&~3;
// Delete superseded streams (including the old Sodan animation copy). Keep
// the embedded HCE neutral and the compressed animation views independently.
export function pack({document:d,bin}){
 const accessors=[],views=[],chunks=[];
 const add=(o,k)=>{const ref=o[k];return map=>{o[k]=map.get(ref);assert(o[k]!==undefined);};};
 const used=new Set(),usedViews=new Set();
 function attr(o,k){used.add(o[k]);accessors.push(add(o,k));}
 function view(o,k){usedViews.add(o[k]);views.push(add(o,k));}
 for(const m of d.meshes)for(const p of m.primitives){
  attr(p,'indices');
  for(const k in p.attributes)attr(p.attributes,k);
  for(const target of p.targets??[])for(const k in target)attr(target,k);
  if(p.extras?.sodanNeutralView!==undefined)view(p.extras,'sodanNeutralView');
 }
 for(const s of d.skins)attr(s,'inverseBindMatrices');
 for(const a of d.animations)for(const s of a.samplers){attr(s,'input');attr(s,'output');}
 for(const im of d.images)view(im,'bufferView');
 function compact(array,keep,setters){
  const map=new Map();
  const out=array.filter((_,i)=>{if(!keep.has(i))return false;map.set(i,map.size);return true;});
  for(const set of setters)set(map);
  return out;
 }
 d.accessors=compact(d.accessors,used,accessors);
 for(const a of d.accessors)view(a,'bufferView');
 d.bufferViews=compact(d.bufferViews,usedViews,views);
 let size=0;
 for(const v of d.bufferViews){
  const b=v.extensions?.EXT_meshopt_compression??v;
  assert.equal(b.buffer,0);
  const start=b.byteOffset??0,data=b.replacement??bin.subarray(start,start+b.byteLength);
  delete b.replacement;
  b.byteOffset=size;b.byteLength=data.length;
  chunks.push(data,Buffer.alloc(pad(data.length)-data.length));size+=pad(data.length);
 }
 d.buffers[0].byteLength=size;
 const json=Buffer.from(JSON.stringify(d)),length=pad(json.length),header=Buffer.alloc(20),body=Buffer.alloc(8);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+length+size,8);
 header.writeUInt32LE(length,12);header.write('JSON',16);
 body.writeUInt32LE(size);body.write('BIN',4);
 return Buffer.concat([header,json,Buffer.alloc(length-json.length,32),body,...chunks]);
}
