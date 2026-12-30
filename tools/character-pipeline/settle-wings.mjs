// A shot bird rolled right over on one wing and stayed there with the other
// standing straight up. It now comes down on its breast, a little to one
// side, with both wings fallen open on the ground.
//   HONRO_GLTF_TOOLS=<folder with node_modules> node tools/character-pipeline/settle-wings.mjs <in.glb> <out.glb>
// Give it a file whose Death is still the old roll: it works from the first
// quarter of that clip. Afterwards: topview/tools/sample-actor-geometry.mjs --creatures crow bat
import {createRequire} from 'node:module';
import path from 'node:path';
import {THREE as T} from '../../topview/characters/world-api.mjs';

const need=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??process.cwd(),'x.js'));
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptEncoder,MeshoptDecoder}=need('meshoptimizer');
await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const [input,output]=process.argv.slice(2),doc=await io.read(input);
const clip=doc.getRoot().listAnimations().find(a=>a.getName()==='Death'),turning=.25,droop=/crow/.test(input)?-.16:.16,down=.72,tilt=.25;
const rows=new Map(clip.listChannels().filter(c=>c.getTargetPath()==='rotation').map(c=>[c.getTargetNode().getName(),c.getSampler()]));
const quat=(sampler,k)=>new T.Quaternion(...sampler.getOutput().getElement(k,[]));
const times=[...rows.get('core').getInput().getArray()],end=times.at(-1);
const mark=times.findIndex(t=>t>=turning*end);
// How a bone lies with the wings spread level: the pose the skin was bound in.
const skin=doc.getRoot().listSkins()[0],inverse=skin.getInverseBindMatrices();
const bound=name=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().fromArray(inverse.getElement(skin.listJoints().findIndex(j=>j.getName()===name),[])).invert());
const core=quat(rows.get('core'),0).slerp(quat(rows.get('core'),mark),tilt),settled=new Map([['core',core]]);
// Each part of a wing lies along the ground, the tip trailing further back;
// the legs trail behind, or they would hold the breast off the ground.
for(const [side,letter] of [[1,'L'],[-1,'R']])for(const limb of [
  [['wing',[side,droop,-.28]],['tip',[side,droop+.06,-.75]]],
  [['leg',[side*.2,.12,-1]],['talon',[side*.2,.05,-1]]]]){
  let above=core;
  for(const [part,way] of limb){
    const name=part+letter,world=bound(name),span=new T.Vector3(0,1,0).applyQuaternion(world);
    world.premultiply(new T.Quaternion().setFromUnitVectors(span,new T.Vector3(...way).normalize())).normalize();
    settled.set(name,above.clone().invert().multiply(world).normalize());above=world;
  }
}
// The neck lies out along the ground: the beak no longer props the breast up.
settled.set('head',core.clone().invert().multiply(quat(rows.get('core'),0)).multiply(quat(rows.get('head'),0)).normalize());
for(const [name,want] of settled){
  const sampler=rows.get(name),values=[];
  let last=null;
  times.forEach((time,k)=>{
    const from=quat(sampler,Math.min(k,mark)),q=from.slerp(want,T.MathUtils.smoothstep(time/end,turning*.4,down)).normalize();
    if(last&&last.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);
    last=q;values.push(...q.toArray());
  });
  // Other clips may share the accessor: give this one its own.
  const old=sampler.getOutput();
  sampler.setOutput(doc.createAccessor().setType('VEC4').setArray(new Float32Array(values)).setBuffer(old.getBuffer()));
}
await io.write(output,doc);
