import assert from 'node:assert/strict'
import {Archer,ACTIONS,EXPRESSIONS} from './archer.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3} from 'three'
import {readFile} from 'node:fs/promises'
globalThis.self??=globalThis
globalThis.createImageBitmap??=async()=>({width:1,height:1,close(){}})
const data=await readFile(process.argv[2]||'../Archer.glb')
const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const rig=new Archer(scene), iris=rig.iris, head=rig.b.Head
assert.ok(iris && head)
const w=(o,k)=>o.morphTargetInfluences[o.morphTargetDictionary[k]]
const lids=rig.morphs.map(([o])=>o).filter(o=>o.morphTargetDictionary.lidUp!=null)
assert.ok(lids.some(o=>o.name.endsWith('Portrait')))
assert.ok(lids.some(o=>o.name.endsWith('Lash')))
const test=(x,y)=>{
 const values=['lookL','lookR','lookUp','lookDn'].map(k=>w(iris,k))
 assert.deepEqual(values,[Math.max(0,x),Math.max(0,-x),Math.max(0,y),Math.max(0,-y)])
 for(const o of lids){
  const u=w(o,'lidUp'),d=w(o,'lidDown')
  assert.ok(u>=0&&u<=1&&d>=0&&d<=1)
  if(w(o,'shut')===1||y===0)assert.equal(u+d,0)
  else if(y<0)assert.ok(d>0&&u===0)
  else assert.ok(u>0&&d===0)
 }
}
const expressions=Object.keys(EXPRESSIONS)
let frames=0,grid=0,transitions=0
for(const clip of animations)assert.ok(!clip.tracks.some(t=>t.name.startsWith(iris.name+'.')))
for(const [action,[,duration]] of Object.entries(ACTIONS)){
 rig.reset()
 for(let i=0;i<=60;i++){
  const p={action,progress:i/60,clock:i*duration/60,dt:duration/60,preview:true,seek:true,expression:expressions[frames%expressions.length]}
  const {gaze}=rig.update(p)
  assert.deepEqual(gaze,[0,0])
  test(0,0);frames++
 }
}
for(const expression of expressions)for(const blink of [0,.5,1]){
 rig.update({expression,blink,action:'talk',progress:.27,speech:.57,clock:1,seek:true})
 const pose=rig.rest.map(([o])=>o.matrixWorld.clone())
 for(const x of [-1,-.5,0,.5,1])for(const y of [-1,-.5,0,.5,1]){
  rig.setGaze([x,y]);test(x,y);grid++
 }
 assert.ok(rig.rest.every(([o],i)=>o.matrixWorld.equals(pose[i])))
}
rig.reset()
for(const action of Object.keys(ACTIONS)){
 for(let j=0;j<12;j++){
  rig.update({action,dt:1/60,transition:.25,gaze:j===0?[1,-.6]:undefined,preview:true})
  if(j===0)test(1,-.6);else test(0,0)
  transitions++
 }
}
const pose={action:'idle',progress:.23,clock:2,yaw:53,position:[4,0,-2],seek:true,blink:0}
rig.update({...pose,gaze:'auto'})
assert.ok(Math.abs(w(iris,'lookL')-w(iris,'lookR'))>.01)
rig.update({...pose,gaze:[0,0]});test(0,0)
rig.update({...pose,gaze:{x:1.6,y:-3}});test(1,-1)
rig.update(pose)
const p=(x,y,z)=>head.localToWorld(new Vector3(x,.05031+y,.081+z))
const sample=(x,y,z)=>rig.update({...pose,gazeTarget:p(x,y,z)}).gaze
const [x,y]=sample(.3,.1,1)
assert.ok(x>.4&&x<.65&&y>.2&&y<.45)
assert.ok(sample(-.3,-.1,1).every(i=>i<0))
assert.deepEqual(sample(0,0,-1),[0,0])
const center=sample(0,0,1)
assert.ok(center.every(n=>Math.abs(n)<1e-6))
console.log(JSON.stringify({neutralFrames:frames,actions:Object.keys(ACTIONS).length,expressions:expressions.length,clipsWithoutIrisTracks:animations.length,expressionBlinkGrid:grid,transitionFrames:transitions,worldTarget:true,sideSample:[x,y],center},null,2))
