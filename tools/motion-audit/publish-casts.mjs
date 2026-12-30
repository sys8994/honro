// Where a cast leaves the hand, read from the clips the game plays. A clip that
// was made again leaves the old place behind in the manifest, and what is thrown
// without a drawn aim starts beside the hand.
//   node tools/motion-audit/publish-casts.mjs [--check]
import {readFile,writeFile} from 'node:fs/promises';
import {THREE} from '../../topview/characters/world-api.mjs';
import {loadActor} from './clips.mjs';

const file=new URL('../../topview/assets/characters3d/manifest.json',import.meta.url),manifest=JSON.parse(await readFile(file)),check=process.argv.includes('--check');
let moved=0;
for(const kind of ['damheo','sodan']){
  const {scene,clips}=await loadActor(kind),mixer=new THREE.AnimationMixer(scene);
  for(const [name,cast] of Object.entries(manifest[kind].geometry.sockets.casts)){
    const clip=clips.get(cast.clip),action=mixer.clipAction(clip).play(),socket=scene.getObjectByName(cast.socket);
    const at=phase=>{mixer.setTime(Math.min(phase,.9999)*clip.duration);scene.updateMatrixWorld(true);return socket.getWorldPosition(new THREE.Vector3()).toArray().map(v=>+v.toFixed(6));};
    const origin=at(cast.phase),gap=Math.hypot(...origin.map((v,i)=>v-cast.origin[i]));
    if(gap>.002){
      moved++;console.log(kind,name,gap.toFixed(3)+' m');
      const last=cast.trace.length-1,span=.2;
      Object.assign(cast,{origin,trace:cast.trace.map((_,i)=>i===last/2?origin:at(cast.phase+(i/last-.5)*span))});
    }
    action.stop();
  }
}
if(check&&moved)process.exitCode=1;
if(!check&&moved)await writeFile(file,JSON.stringify(manifest,null,2)+'\n');
console.log(moved?moved+(check?' out of place':' moved to the hand'):'every cast leaves the hand');
