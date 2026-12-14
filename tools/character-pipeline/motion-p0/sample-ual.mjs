// Regenerate the sparse score input from Quaternius UAL1 Standard CC0.
// node tools/character-pipeline/motion-p0/sample-ual.mjs /path/to/ual1.glb
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {GLTFLoader,THREE} from '../../../topview/characters/world-api.mjs';
import {poser} from './compose.mjs';

const source=await readFile(process.argv[2]);
if(createHash('sha256').update(source).digest('hex')!=='1b7bf67866360665426bb99e4c71bd619f19b408453c24e30f0c3071601eee5c')
  throw Error('Expected AnimationLibrary_Godot_Standard.glb (see character sources)');
const m=await new GLTFLoader().parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.length),'');
const node=name=>m.scene.getObjectByName('DEF-'+name);
const position=name=>node(name).getWorldPosition(new THREE.Vector3());
const curves={};
for(const [target,name] of Object.entries({Walk:'Walk_Loop',Run:'Jog_Fwd_Loop',Idle:'Idle_Loop',
  Talk:'Idle_Talking_Loop',AirLoop:'Jump_Loop',Hurt:'Hit_Chest'})){
  const clip=m.animations.find(c=>c.name===name),pose=poser(m.scene,clip);
  const keys=curves[target]=[];
  for(let i=0;i<=16;i++){
    pose.at(i/16*clip.duration);
    const hips=position('hips'),up=position('neck').sub(hips),across=position('upper_armL').sub(position('upper_armR'));
    const head=node('head').getWorldQuaternion(new THREE.Quaternion());
    const [turn,nod]=[new THREE.Vector3(0,0,1),new THREE.Vector3(0,1,0)].map(v=>v.applyQuaternion(head));
    const angles=[Math.atan2(up.z,up.y),Math.atan2(-across.z,across.x),Math.atan2(turn.x,turn.z),Math.atan2(nod.z,nod.y)];
    const hands=['R','L'].flatMap(s=>position('hand'+s).sub(position('upper_arm'+s)).toArray().slice(1));
    keys.push([...angles.map(v=>v*180/Math.PI),hips.x,hips.y,...hands]);
  }
  pose.done();
  for(let i=keys.length-1;i>=0;i--)keys[i]=keys[i].map((x,j)=>{
    let value=j<4?THREE.MathUtils.euclideanModulo(x-keys[0][j]+180,360)-180:x;
    return Math.round(value*(j<4?10:1000));
  });
}
await writeFile(new URL('scores/ual.json',import.meta.url),JSON.stringify(curves,null,0).replaceAll('],[','],\n[')+'\n');
