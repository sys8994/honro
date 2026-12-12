import assert from 'node:assert/strict';
import {readGlb} from './face-lite-glb.mjs';
// The HCE candidate was re-exported, so clip durations and poses drift from the shipping motion set.
 // Preserve the currently shipped 52 animations exactly, by joint index and original compressed animation views.
export function keepShippedMotion(approved,shipped){
 const {document:d,bin}=readGlb(approved),{document:o,bin:ob}=readGlb(shipped);
 assert.equal(d.skins.length,1);assert.equal(o.skins.length,1);
 const nj=d.skins[0].joints,oj=o.skins[0].joints;
 assert.deepEqual(nj.map(i=>d.nodes[i].name),oj.map(i=>o.nodes[i].name));
 const map=new Map(oj.map((i,k)=>[i,nj[k]])),jointNames=new Set(nj.map(i=>d.nodes[i].name));
 for(let i=0;i<d.nodes.length;i++)if(!nj.includes(i)&&jointNames.has(d.nodes[i].name))d.nodes[i].name+='Mesh_'+i;
 const parent=(j,i)=>j.nodes.find(n=>n.children?.includes(i))?.name;
 for(const [i,j] of map)assert.equal(parent(o,i),parent(d,j),'Rig parent '+o.nodes[i].name);
 // The approved face/body candidate has an authoring-only 0.96948 scale on the common armature parent.
 // Restore the existing game's root transform so the identical motion tracks retain their world scale.
 assert.equal(d.scenes[0].nodes.length,1);assert.equal(o.scenes[0].nodes.length,1);
 const arm=d.nodes[d.scenes[0].nodes[0]],oldArm=o.nodes[o.scenes[0].nodes[0]];
 assert.equal(arm.name,oldArm.name);assert.equal(arm.name,'sodan | Armature');
 for(const key of ['translation','rotation','scale','matrix']){
  if(oldArm[key]===undefined)delete arm[key];else arm[key]=structuredClone(oldArm[key]);
 }
 const chunks=[bin],views=new Map(),accessors=new Map();let size=bin.length,fallback=0;
 function append(spec){
  assert.equal(spec.buffer,0);const off=spec.byteOffset??0;
  const padding=(4-size%4)%4;if(padding){chunks.push(Buffer.alloc(padding));size+=padding;}
  spec.byteOffset=size;chunks.push(ob.subarray(off,off+spec.byteLength));size+=spec.byteLength;
 }
 function accessor(i){
  if(accessors.has(i))return accessors.get(i);
  const a=structuredClone(o.accessors[i]);assert(!a.sparse);const source=a.bufferView;
  if(!views.has(source)){
   const v=structuredClone(o.bufferViews[source]),compression=v.extensions?.EXT_meshopt_compression;
   if(compression){assert.equal(v.buffer,1);fallback=(fallback+3)&~3;v.byteOffset=fallback;fallback+=v.byteLength;append(compression);}
   else append(v);
   views.set(source,d.bufferViews.push(v)-1);
  }
  a.bufferView=views.get(source);const id=d.accessors.push(a)-1;accessors.set(i,id);return id;
 }
 d.animations=structuredClone(o.animations);
 for(const clip of d.animations){
  for(const c of clip.channels){assert(map.has(c.target.node));c.target.node=map.get(c.target.node);}
  for(const s of clip.samplers){s.input=accessor(s.input);s.output=accessor(s.output);}
 }
 const pad=(4-size%4)%4;if(pad){chunks.push(Buffer.alloc(pad));size+=pad;}
 d.buffers[0].byteLength=size;
 assert(fallback>0);d.buffers.push({...structuredClone(o.buffers[1]),byteLength:fallback});
 d.extensionsUsed=[...new Set([...(d.extensionsUsed??[]),...(o.extensionsUsed??[])])];
 d.extensionsRequired=[...new Set([...(d.extensionsRequired??[]),...(o.extensionsRequired??[])])];
 const json=Buffer.from(JSON.stringify(d)),padded=(json.length+3)&~3,head=Buffer.alloc(20),jh=Buffer.alloc(padded,32),bh=Buffer.alloc(8);
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+padded+size,8);head.writeUInt32LE(padded,12);head.write('JSON',16);
 json.copy(jh);bh.writeUInt32LE(size);bh.write('BIN\0',4);
 const out=Buffer.concat([head,jh,bh,...chunks]),parsed=readGlb(out);
 assert.deepEqual(parsed.bin.subarray(0,bin.length),bin,'Approved geometry, skin, texture, and material bytes unchanged');
 for(const key of ['meshes','skins','materials','images','textures'])assert.deepEqual(parsed.document[key],d[key]);
 return out;
}
