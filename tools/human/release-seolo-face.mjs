// The close-up Seolo: the approved portrait's skin on his modelled head, and the
// narrower jaw it is drawn with. Lids, eyes, hair and every weight stay.
//   HONRO_GLTF_TOOLS=<folder with node_modules> node tools/human/release-seolo-face.mjs in.glb face.png out.glb
// Then pack with tools/human/pack.mjs.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const need=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??process.cwd(),'x.js'));
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptDecoder,MeshoptEncoder}=need('meshoptimizer');
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const [input,painted,output]=process.argv.slice(2);
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder}).read(input);
const step=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives()){
  const name=p.getMaterial()?.getName();
  if(!/^HM_(skin|moist)$/.test(name))continue;
  const at=p.getAttribute('POSITION'),v=[0,0,0];
  // Metres in the upright bind pose: chin 1.50, mouth 1.54, cheekbones 1.60.
  for(let i=0;i<at.getCount();i++){
    at.getElement(i,v);
    v[0]*=1-.115*step(v[1],1.478,1.512)*(1-step(v[1],1.545,1.612))*step(v[2],-.015,.035);
    // The teeth keep clear of cheeks that a smile draws back.
    if(name==='HM_moist'&&v[1]<1.58){v[0]*=1-.11*step(Math.abs(v[0]),.006,.026);v[2]-=.0016;}
    at.setElement(i,v);
  }
  if(name==='HM_skin')p.getMaterial().getBaseColorTexture().setImage(await sharp(painted).webp({quality:90}).toBuffer()).setMimeType('image/webp');
}
await writeFile(output,await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder}).writeBinary(doc));
