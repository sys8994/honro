import {readGlb} from './face-lite-glb.mjs';

export function bakeCharacterGlb(bytes, editor, result, model) {
  if(!result.retarget&&!result.rig&&!result.edited.some(m=>m.changedPositions||m.changedIndices||m.changedColors))return bytes;
  const {document,bin}=readGlb(bytes);
  const chunks=[bin];
  let offset=bin.length;
  function accessor(array, type, size, target, bounds=false) {
    const componentType=array instanceof Uint32Array?5125:array instanceof Uint16Array?5123:
      array instanceof Uint8Array?5121:5126;
    const count=array.length/size;
    const body=Buffer.alloc(array.byteLength);
    for(let i=0;i<array.length;i++){
      if(componentType===5126)body.writeFloatLE(array[i],i*4);
      else if(componentType===5125)body.writeUInt32LE(array[i],i*4);
      else if(componentType===5123)body.writeUInt16LE(array[i],i*2);
      else body[i]=array[i];
    }
    const view={buffer:0,byteOffset:offset,byteLength:body.length};
    if(target)view.target=target;
    const bufferView=document.bufferViews.push(view)-1;
    const attr={bufferView,count,componentType,type};
    if(bounds){
      attr.min=new Array(size).fill(Infinity);
      attr.max=new Array(size).fill(-Infinity);
      for(let i=0;i<array.length;i++){
        attr.min[i%size]=Math.min(attr.min[i%size],array[i]);
        attr.max[i%size]=Math.max(attr.max[i%size],array[i]);
      }
    }
    chunks.push(body);
    const padding=(4-body.length%4)%4;
    if(padding)chunks.push(Buffer.alloc(padding));
    offset+=body.length+padding;
    return document.accessors.push(attr)-1;
  }
  const skinned=new Set();
  for(const [i,item] of result.edited.entries()){
    const {geometry,changedPositions,changedColors,changedIndices}=item;
    const {info}=editor.meshes[i];
    const node=document.nodes[info.node];
    const prim=document.meshes[node.mesh].primitives[info.primitive];
    if(changedPositions){
      prim.attributes.POSITION=accessor(geometry.attributes.position.array,'VEC3',3,34962,true);
      prim.attributes.NORMAL=accessor(geometry.attributes.normal.array,'VEC3',3,34962);
    }
    if(changedColors){
      const color=geometry.attributes.color;
      prim.attributes.COLOR_0=accessor(color.array,'VEC'+color.itemSize,color.itemSize,34962);
    }
    if(changedIndices){
      if(geometry.index.count)prim.indices=accessor(geometry.index.array,'SCALAR',1,34963);
      else if(document.meshes[node.mesh].primitives.length===1){
        delete node.mesh;
        delete node.skin;
      }else throw Error('Unexpected empty primitive in a multipart mesh.');
    }
    if(result.rig&&node.skin!==undefined&&!skinned.has(node.skin)){
      document.skins[node.skin].inverseBindMatrices=accessor(
        Float32Array.from(result.inverse[i].flatMap(m=>m.elements)),'MAT4',16);
      skinned.add(node.skin);
    }
  }
  if(result.retarget){
    // Keep the source translations where possible. The few held-root and
    // grip channels reuse the same contact samples as the live editor.
    for(const [i,animation] of document.animations.entries()){
      const clip=model.animations[i];
      const {times,rows,absolute}=editor.contacts.curves(clip,result);
      if(!rows.size&&!absolute.size)continue;
      const input=accessor(times,'SCALAR',1,undefined,true);
      for(const [node,deltas] of rows){
        const row=deltas.slice();
        if(!row.some(v=>Math.abs(v)>1e-8))continue;
        const object=editor.objects[node];
        const channel=animation.channels.find(c=>c.target.node===node&&c.target.path==='translation');
        const track=clip.tracks.find(t=>t.name===object.name+'.position');
        const interpolant=track?.createInterpolant();
        const neutral=document.nodes[node].translation??[0,0,0];
        for(const [index,time] of times.entries()){
          const authored=interpolant?.evaluate(time)??neutral;
          const shift=result.offsets.local[node].toArray();
          for(let axis=0;axis<3;axis++)row[index*3+axis]+=authored[axis]+shift[axis];
        }
        const sampler=animation.samplers.push({input,output:accessor(row,'VEC3',3),interpolation:'LINEAR'})-1;
        if(channel){channel.sampler=sampler;channel.hce=true;}
        else animation.channels.push({sampler,target:{node,path:'translation'},hce:true});
      }
      for(const [node,values] of absolute){
        const channel=animation.channels.find(c=>c.target.node===node&&c.target.path==='rotation');
        const sampler=animation.samplers.push({input,output:accessor(values,'VEC4',4),interpolation:'LINEAR'})-1;
        if(channel)channel.sampler=sampler;
        else animation.channels.push({sampler,target:{node,path:'rotation'}});
      }
    }
  }
  if(result.rig){
    for(const [i,position] of result.offsets.local.entries()){
      if(position.lengthSq()<1e-20)continue;
      const node=document.nodes[i];
      if(node.matrix){
        for(const [axis,delta] of position.toArray().entries())node.matrix[12+axis]+=delta;
      }else node.translation=position.toArray().map((delta,axis)=>delta+(node.translation?.[axis]??0));
    }
    const tracks=new Map();
    for(const [i,animation] of document.animations.entries()){
      const clip=model.animations[i];
      if(clip.name!==animation.name)throw Error('The source clip order has changed.');
      for(const channel of animation.channels){
        if(channel.hce){delete channel.hce;continue;}
        if(channel.target.path!=='translation')continue;
        const node=channel.target.node, delta=result.offsets.local[node];
        if(delta.lengthSq()<1e-20)continue;
        const sampler=animation.samplers[channel.sampler];
        const key=[sampler.output,node,sampler.interpolation].join(':');
        if(!tracks.has(key)){
          const object=editor.objects[node];
          const description=`${object?.name}.position`;
          const track=clip.tracks.find(t=>t.name===description);
          if(!track)throw Error(`Missing source translation track ${description}`);
          const values=track.values.slice();
          const shift=delta.toArray();
          const cubic=sampler.interpolation==='CUBICSPLINE';
          for(let k=cubic?3:0;k<values.length;k+=cubic?9:3)
            for(let a=0;a<3;a++)values[k+a]+=shift[a];
          tracks.set(key,accessor(values,'VEC3',3));
        }
        channel.sampler=animation.samplers.push({...sampler,output:tracks.get(key)})-1;
      }
    }
  }
  for(const animation of document.animations)for(const channel of animation.channels)delete channel.hce;
  document.buffers[0].byteLength=offset;
  let json=JSON.stringify(document);
  json+=' '.repeat((4-Buffer.byteLength(json)%4)%4);
  const header=Buffer.alloc(20);
  header.write('glTF');header.writeUInt32LE(2,4);
  header.writeUInt32LE(28+Buffer.byteLength(json)+offset,8);
  header.writeUInt32LE(Buffer.byteLength(json),12);header.write('JSON',16);
  const binHeader=Buffer.alloc(8);
  binHeader.writeUInt32LE(offset);binHeader.write('BIN\0',4);
  return Buffer.concat([header,Buffer.from(json),binHeader,...chunks]);
}
