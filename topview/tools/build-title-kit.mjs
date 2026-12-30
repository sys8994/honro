import {createHash} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {MeshoptDecoder,THREE} from '../characters/world-api.mjs';

// The title is the first thing a visitor downloads. It borrows its shapes
// and pictures from the field's own, at the size they are seen from the ferry.
const assets=new URL('../assets/rebirth/',import.meta.url);
export const shapes=[
  // The one tree near the eye keeps its full needles on a simpler trunk.
  ['pine','flora/pine.glb','pine_v1__lod1',{RB_foliage_pine:'pine_v1__lod0'}],
  ['far','flora/pine.glb','pine_v2__lod2'],
  ['far2','flora/pine.glb','pine_v5__lod2'],
  ['guard','act1/rites.glb','jangseung_v2__lod1'],
  ['guard2','act1/rites.glb','jangseung_v4__lod1'],
  ['cairn','act1/rites.glb','spirit_cairn__lod1'],
  ['house','act1/village.glb','shed_v1__lod2'],
  ['stone','props/props.glb','stone_lantern__lod1.001'],
  ['knot','props/props.glb','soul_knot_rust__lod0.001'],
  ['knot2','props/props.glb','soul_knot_wine__lod0.001'],
  ['boulder','ground/rocks.glb','boulder_v2__lod2'],
  ['boulder2','ground/rocks.glb','boulder_v5__lod2'],
  ['crag','ground/rocks.glb','outcrop_v2__lod2'],
  ['pebbles','ground/rocks.glb','pebbles_v3__lod1'],
  ['step','ground/rocks.glb','stepstone_v1__lod1'],
  ...['grass_dry_v1','grass_dry_v2','grass_mid_v2','grass_mid_v4','grass_short_v2','leaves_v1','leaves_v4','fernlet_v2','twigs_v2','needles_v1'].map(name=>[name,'ground/cover.glb',name+'__lod1']),
  ['lantern','tavern/lantern.glb','eave_lantern__lod0'],
];
export const pictures=[
  ['needles','flora/pine.glb','needles_color',512,80],
  ['bark','flora/pine.glb','pine_bark_color',384,74],
  ['barkNormal','flora/pine.glb','pine_bark_normal',384,72],
  ['lantern','tavern/lantern.glb','lantern_col',256,76],
  ['wood','tavern/lantern.glb','lanternwood_col',192,70],
  ['cover','ground/cover.glb','cover_color',896,66],
  ['timber','act1/skins.glb','wood_col',384,64],
  ['rock','act1/skins.glb','rock_col',384,64],
  ['straw','act1/skins.glb','thatch_col',256,60],
  ['weave','act1/skins.glb','weave_col',256,60],
  ['litter','../world3d/art3/leaf-color.webp',null,512,58],
  ['gravel','../world3d/materials/cc0-wet-color.webp',null,512,54],
];

const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};

async function open(file){
  const bytes=await readFile(new URL(file,assets)),length=bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.subarray(20,20+length)),bin=bytes.subarray(28+length),views=new Map();
  await MeshoptDecoder.ready;
  function view(index){
    if(!views.has(index)){
      const row=json.bufferViews[index],packed=row.extensions?.EXT_meshopt_compression,at=packed??row;
      const source=bin.subarray(at.byteOffset??0,(at.byteOffset??0)+at.byteLength);
      let out=source;
      if(packed){
        out=new Uint8Array(packed.count*packed.byteStride);
        MeshoptDecoder.decodeGltfBuffer(out,packed.count,packed.byteStride,source,packed.mode,packed.filter);
      }
      views.set(index,{out,stride:packed?.byteStride??row.byteStride});
    }
    return views.get(index);
  }
  function read(index){
    const row=json.accessors[index],{out,stride}=view(row.bufferView),Type=types[row.componentType],n=widths[row.type];
    const step=stride||Type.BYTES_PER_ELEMENT*n,data=new DataView(out.buffer,out.byteOffset+(row.byteOffset??0)),values=new Float64Array(row.count*n);
    const get={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[row.componentType];
    const unit=row.normalized?{5120:127,5121:255,5122:32767,5123:65535}[row.componentType]:1;
    for(let i=0;i<row.count;i++)for(let k=0;k<n;k++)values[i*n+k]=data[get](i*step+k*Type.BYTES_PER_ELEMENT,true)/unit;
    return values;
  }
  const placed=new Map();
  (function walk(ids,parent){
    for(const id of ids){
      const node=json.nodes[id],own=new THREE.Matrix4();
      if(node.matrix)own.fromArray(node.matrix);
      else own.compose(new THREE.Vector3(...node.translation??[0,0,0]),new THREE.Quaternion(...node.rotation??[0,0,0,1]),new THREE.Vector3(...node.scale??[1,1,1]));
      own.premultiply(parent);
      if(node.mesh!==undefined)placed.set(json.meshes[node.mesh].name,{mesh:json.meshes[node.mesh],matrix:own});
      walk(node.children??[],own);
    }
  })(json.scenes[json.scene??0].nodes,new THREE.Matrix4());
  return {json,view,read,placed};
}

export async function compileTitleKit(){
  const files=new Map();
  const source=file=>files.get(file)??files.set(file,open(file)).get(file);
  const chunks=[];let offset=0;
  const put=array=>{
    const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength),at=offset;
    chunks.push(bytes);offset+=bytes.length;
    const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad;}
    return [at,array.length];
  };
  const meshes={},images={};
  for(const [key,file,name,finer={}] of shapes){
    const kit=await source(file),entry=kit.placed.get(name);
    if(!entry)throw Error('Title kit shape is missing: '+name);
    const v=new THREE.Vector3(),rows=[];
    for(const part of entry.mesh.primitives){
      const material=kit.json.materials[part.material].name;let from=entry,use=part;
      if(finer[material]){from=kit.placed.get(finer[material]);use=from.mesh.primitives.find(row=>row.material===part.material);}
      rows.push({material,matrix:from.matrix,normal:new THREE.Matrix3().getNormalMatrix(from.matrix),index:kit.read(use.indices),
        p:kit.read(use.attributes.POSITION),n:kit.read(use.attributes.NORMAL),c:use.attributes.COLOR_0!==undefined&&!/^(pine|far|boulder|crag|pebbles|step)/.test(key)&&!/cover/.test(file)&&[kit.read(use.attributes.COLOR_0),widths[kit.json.accessors[use.attributes.COLOR_0].type]],uv:use.attributes.TEXCOORD_0!==undefined&&kit.read(use.attributes.TEXCOORD_0)});
    }
    const box=new THREE.Box3();
    for(const row of rows)for(let i=0;i<row.p.length;i+=3){
      v.fromArray(row.p,i).applyMatrix4(row.matrix).toArray(row.p,i);box.expandByPoint(v);
      v.fromArray(row.n,i).applyMatrix3(row.normal).normalize().toArray(row.n,i);
    }
    const size=box.getSize(new THREE.Vector3()),span=Math.max(size.x,size.y,size.z);
    meshes[key]={span,min:box.min.toArray(),size:size.toArray(),parts:rows.map(row=>{
      const count=row.p.length/3,p=new Uint16Array(count*4),n=new Int8Array(count*4),c=row.c&&new Uint8Array(count*4),uv=row.uv&&new Uint16Array(count*2);
      let low=[0,0],wide=[1,1];
      if(row.uv){
        const u=[0,1].map(k=>{let a=Infinity,b=-Infinity;for(let i=k;i<row.uv.length;i+=2){a=Math.min(a,row.uv[i]);b=Math.max(b,row.uv[i]);}return [a,Math.max(1e-6,b-a)];});
        low=u.map(r=>r[0]);wide=u.map(r=>r[1]);
      }
      for(let i=0;i<count;i++){
        for(let k=0;k<3;k++){p[i*4+k]=Math.round((row.p[i*3+k]-box.min.toArray()[k])/span*65535);n[i*4+k]=Math.round(row.n[i*3+k]*127);}
        if(c)for(let k=0;k<3;k++)c[i*4+k]=Math.min(255,Math.round(row.c[0][i*row.c[1]+k]*255));
        if(uv)for(let k=0;k<2;k++)uv[i*2+k]=Math.round((row.uv[i*2+k]-low[k])/wide[k]*65535);
      }
      return {material:row.material,index:put(Uint16Array.from(row.index)),p:put(p),n:put(n),...(c&&{c:put(c)}),...(uv&&{uv:put(uv),low,wide})};
    })};
  }
  for(const [key,file,name,size,quality] of pictures){
    let picture;
    if(name){
      const {json,view}=await source(file),image=json.images.find(row=>row.name===name);
      if(!image)throw Error('Title kit picture is missing: '+name);
      picture=Buffer.from(view(image.bufferView).out);
    }else picture=await readFile(new URL(file,assets));
    const bytes=await sharp(picture).resize(size,size,{fit:'inside'}).webp({quality,alphaQuality:86,effort:6}).toBuffer();
    images[key]=put(new Uint8Array(bytes));
  }
  const head=Buffer.from(JSON.stringify({meshes,images}));
  const start=8+head.length+(4-head.length%4)%4,size=Buffer.alloc(8);
  size.writeUInt32LE(0x4b545248,0);size.writeUInt32LE(start,4);
  return Buffer.concat([size,head,Buffer.alloc(start-8-head.length,32),...chunks]);
}

export async function buildTitleKit(){
  const contents=await compileTitleKit(),hash=createHash('sha256').update(contents).digest('hex').slice(0,16);
  const path=`topview/data/title-kit.${hash}.bin.gz`;
  await mkdir(new URL('../data/',import.meta.url),{recursive:true});
  await writeGenerated(fileURLToPath(new URL('../../'+path,import.meta.url)),gzipSync(contents,{level:9}));
  return path;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])console.log(await buildTitleKit());
