// Bakes each hero's motion pack from the retarget source in its GLB.
//   node tools/character-pipeline/motion-p0/bake.mjs [kind ...] [--check]
//
// source clips (GLB) → recorded clip repairs (legacy-repairs.mjs) → scores
// and anatomical re-solve (produce.mjs) → topview/assets/characters3d/<kind>.motion.bin
// and its entry in the manifest. --check rebuilds in memory and fails if the
// shipped pack differs.
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {THREE,GLTFLoader,MeshoptDecoder} from '../../../topview/characters/world-api.mjs';
import {writeMotionPack} from '../../../topview/src/motion-pack.mjs';
import {repairActorClips} from './legacy-repairs.mjs';
import {phrase} from './phrases.mjs';
import {produce} from './produce.mjs';

export const heroes=['seolo','damheo','hwigyeom','sodan'];
const assets=new URL('../../../topview/assets/characters3d/',import.meta.url);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

// The GLB's clips with the recorded repairs applied: what the scores are written against.
export async function loadSource(kind,manifest,bytes){
  bytes??=await readFile(new URL(kind+'.glb',assets));
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'BakeTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  model.clips=new Map(model.animations.map(clip=>[clip.name,clip]));
  const sockets=manifest[kind].geometry?.sockets;
  repairActorClips(kind,model,sockets?.casts??sockets?.markers);
  phrase(kind,model);
  for(const clip of model.animations)model.clips.set(clip.name,clip);
  return {model,sockets,glbSha256:sha(bytes)};
}

export async function bakeHero(kind,manifest,only=null,bytes){
  const {model,sockets,glbSha256}=await loadSource(kind,manifest,bytes);
  const reports=produce(kind,model,only,sockets?.casts??{},sockets?.markers??{});
  const clips=model.animations.filter(clip=>clip.tracks.length);
  return {pack:writeMotionPack(kind,{glbSha256},clips),clips,reports,model};
}

if(process.argv[1]?.replaceAll('\\','/').endsWith('motion-p0/bake.mjs')){
  const args=process.argv.slice(2),check=args.includes('--check'),kinds=args.filter(a=>!a.startsWith('--'));
  const file=new URL('manifest.json',assets),manifest=JSON.parse(await readFile(file,'utf8'));
  let failed=false;
  for(const kind of kinds.length?kinds:heroes){
    const {pack,clips}=await bakeHero(kind,manifest),name=kind+'.motion.bin',hash=sha(pack);
    if(check){
      const shipped=await readFile(new URL(name,assets)).catch(()=>null);
      const same=shipped&&sha(shipped)===hash&&manifest[kind].motion?.sha256===hash;
      console.log(kind,same?'motion pack is current':'motion pack differs from its sources');
      failed||=!same;
      continue;
    }
    await writeFile(new URL(name,assets),pack);
    manifest[kind].motion={pack:name,sha256:hash,clips:Object.fromEntries(clips.map(clip=>[clip.name,clip.duration]))};
    console.log(kind,name,(pack.length/1e6).toFixed(2)+' MB',clips.length+' clips',hash.slice(0,12));
  }
  if(check)process.exit(failed?1:0);
  await writeFile(file,JSON.stringify(manifest,null,2)+'\n');
}
