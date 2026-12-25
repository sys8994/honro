#!/usr/bin/env node
// node tools/rebirth/map-c/kit/skins.mjs <folder with node_modules>
// Straw, mud, hemp, field stone and jars for the houses of the later chapters:
// the tavern's own pictures at half size, without the tavern. A house is seen
// from the road; the whole set would cost every later map four times the memory.
import {createRequire} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {statSync} from 'node:fs';
import {join,resolve} from 'node:path';

const deps=resolve(process.argv[2]),need=createRequire(join(deps,'x.js')),load=name=>import(pathToFileURL(need.resolve(name)).href);
const {NodeIO,Document}=await load('@gltf-transform/core'),{ALL_EXTENSIONS,EXTTextureWebP}=await load('@gltf-transform/extensions');
const {MeshoptDecoder}=await load('meshoptimizer'),sharp=(await load('sharp')).default;
await MeshoptDecoder.ready;
const root=fileURLToPath(new URL('../../../../topview/assets/rebirth/',import.meta.url)),out=root+'act1/skins.glb';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const source=await io.read(root+'tavern/tavern_set.glb'),doc=new Document(),scene=doc.createScene('skins'),buffer=doc.createBuffer();
doc.createExtension(EXTTextureWebP).setRequired(true);
const corner=doc.createAccessor().setType('VEC3').setArray(new Float32Array([0,0,0,.01,0,0,0,.01,0])).setBuffer(buffer);
const names=['RB_wood_old','RB_rock_field','RB_ceramic_onggi','RB_thatch_weave','RB_thatch_fringe','RB_thatch_straw','RB_cloth_hemp','RB_plaster_mud'];
const pictures=new Map();
async function picture(texture,quality,most=1024){
  if(!texture)return null;
  if(!pictures.has(texture)){
    const [w,h]=texture.getSize(),size=Math.min(1,most/Math.max(w,h));
    const image=await sharp(texture.getImage()).resize(Math.round(w*size),Math.round(h*size),{kernel:'lanczos3'}).webp({quality,effort:6,smartSubsample:true}).toBuffer();
    pictures.set(texture,doc.createTexture(texture.getName()).setMimeType('image/webp').setImage(new Uint8Array(image)));
  }
  return pictures.get(texture);
}
for(const name of names){
  const from=source.getRoot().listMaterials().find(m=>m.getName()===name),to=doc.createMaterial(name);
  to.setBaseColorFactor(from.getBaseColorFactor()).setRoughnessFactor(from.getRoughnessFactor()).setMetallicFactor(from.getMetallicFactor())
    .setNormalScale(from.getNormalScale()).setAlphaMode(from.getAlphaMode()).setAlphaCutoff(from.getAlphaCutoff()).setDoubleSided(from.getDoubleSided());
  to.setBaseColorTexture(await picture(from.getBaseColorTexture(),82)).setNormalTexture(await picture(from.getNormalTexture(),78)).setMetallicRoughnessTexture(await picture(from.getMetallicRoughnessTexture(),74,512));
  for(const slot of ['BaseColor','Normal','MetallicRoughness']){
    const a=from[`get${slot}TextureInfo`](),b=to[`get${slot}TextureInfo`]();
    if(a&&b)b.setWrapS(a.getWrapS()).setWrapT(a.getWrapT()).setTexCoord(a.getTexCoord());
  }
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(doc.createPrimitive().setAttribute('POSITION',corner).setMaterial(to))));
}
await io.write(out,doc);
console.log(out,(statSync(out).size/1e6).toFixed(2)+' MB',[...pictures.values()].map(t=>t.getSize().join('x')).join(' '));
