// Read and rewrite the pictures of a GLB. Every other byte of the binary
// chunk — vertices, indices, animation — is carried over untouched.
export function readGlb(bytes){
  const length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length));
  return {json,bin:bytes.subarray(28+length,28+length+bytes.readUInt32LE(20+length))};
}

const pad=(buffer,fill)=>buffer.length%4?Buffer.concat([buffer,Buffer.alloc(4-buffer.length%4,fill)]):buffer;

export function writeGlb(json,bin){
  const text=pad(Buffer.from(JSON.stringify(json)),0x20),data=pad(bin,0),head=Buffer.alloc(20),mid=Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+data.length,8);
  head.writeUInt32LE(text.length,12);head.writeUInt32LE(0x4e4f534a,16);
  mid.writeUInt32LE(data.length,0);mid.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([head,text,mid,data]);
}

const sourceOf=texture=>texture.extensions?.EXT_texture_webp?.source??texture.source;

/** For each image: the materials that show it and as what ('color','normal','data'). */
export function imageUses(json){
  const uses=(json.images??[]).map(()=>[]);
  const add=(slot,role,m)=>{if(slot?.index!==undefined)uses[sourceOf(json.textures[slot.index])].push({role,material:m.name??'',alpha:m.alphaMode&&m.alphaMode!=='OPAQUE'});};
  for(const m of json.materials??[]){
    const p=m.pbrMetallicRoughness??{};
    add(p.baseColorTexture,'color',m);add(m.emissiveTexture,'color',m);add(p.metallicRoughnessTexture,'data',m);
    add(m.normalTexture,'normal',m);add(m.occlusionTexture,'data',m);
    for(const extension of Object.values(m.extensions??{}))for(const [key,slot] of Object.entries(extension))add(slot,/color/i.test(key)?'color':/normal/i.test(key)?'normal':'data',m);
  }
  return uses;
}

export const imageBytes=({json,bin},i)=>{const v=json.bufferViews[json.images[i].bufferView],at=v.byteOffset??0;return bin.subarray(at,at+v.byteLength);};

/** `pictures`: Map image index → webp bytes. */
export function replaceImages({json,bin},pictures){
  const views=new Map([...pictures].map(([i,bytes])=>[json.images[i].bufferView,bytes]));
  const parts=[];let at=0;
  const put=bytes=>{const start=at,whole=pad(bytes,0);parts.push(whole);at+=whole.length;return start;};
  for(const [i,view] of json.bufferViews.entries()){
    // A meshopt view names its bytes in the extension; the fallback buffer has none.
    const packed=view.extensions?.EXT_meshopt_compression,range=packed??view;
    if(range.buffer!==0&&json.buffers[range.buffer].uri===undefined&&range===view&&json.buffers.length>1)continue;
    const own=views.get(i),start=range.byteOffset??0;
    range.byteOffset=put(own??bin.subarray(start,start+range.byteLength));
    if(own)range.byteLength=own.length;
  }
  json.buffers[0].byteLength=at;
  for(const i of pictures.keys())json.images[i].mimeType='image/webp';
  for(const texture of json.textures??[]){
    const source=sourceOf(texture);
    if(!pictures.has(source))continue;
    delete texture.source;(texture.extensions??={}).EXT_texture_webp={source};
    for(const list of ['extensionsUsed','extensionsRequired'])if(!(json[list]??=[]).includes('EXT_texture_webp'))json[list].push('EXT_texture_webp');
  }
  return {json,bin:Buffer.concat(parts)};
}
