/**
 * Bake representative in-place takes into an authored GLB.
 * Usage (Node 22+ and three 0.179.1):
 *   node bake.mjs raw.glb Archer.glb
 * The PNG and mesh buffer are copied byte-for-byte. Only nodes, scene
 * metadata, and new animation buffers are written. No GPU is required.
 */
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,LoopOnce,Quaternion,Vector3} from 'three'
import {Archer,ACTIONS,timing} from './archer.js'

const [raw='raw.glb',destination='Archer.glb']=process.argv.slice(2)
if(resolve(raw)===resolve(destination)) throw Error('Use separate source and destination names')
const bytes=await readFile(raw)
const u32=(b,i)=>b.readUInt32LE(i)
if(u32(bytes,0)!==0x46546c67||u32(bytes,4)!==2||u32(bytes,8)!==bytes.length)throw Error('Expected a GLB 2.0 file')
const endJSON=20+u32(bytes,12)
const gltf=JSON.parse(bytes.subarray(20,endJSON).toString())
if(gltf.animations?.length||gltf.skins.length!==1)throw Error('Build a fresh source GLB before baking')
const buffers=[bytes.subarray(endJSON+8)]
let next=buffers[0].length
if(next%4)throw Error('The source binary buffer has no alignment padding')
const {nodes,skins:[skin],scenes:[scene]}=gltf
const ordered=skin.joints, jointSet=new Set(ordered)
const oldRoots=scene.nodes.filter(i=>jointSet.has(i))
if(oldRoots.length>1){
  skin.skeleton=nodes.length
  nodes.push({name:'Rig',children:oldRoots})
  scene.nodes=[skin.skeleton,...scene.nodes.filter(i=>!jointSet.has(i))]
}
const round=n=>Math.round(n*1e9)/1e9
// The image never contributes to a transform. A stub solely satisfies
// ImageBitmapLoader when querying the scene graph without a DOM in Node.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
const {scene:root}=await parse(bytes)
const actor=new Archer(root)
const rest={}
for(const ix of ordered){
  const node=nodes[ix]
  rest[node.name]=node.translation||[0,0,0]
}
scene.extras={...scene.extras,archerRest:rest}
const bindings=[]
for(const ix of ordered) {
  const {name}=nodes[ix],o=actor.b[name]
  if(!o)throw Error('Missing bone '+name)
  bindings.push({ix,path:'translation',get:()=>o.position.toArray()})
  bindings.push({ix,path:'rotation',get:()=>o.quaternion.clone().normalize().toArray()})
}
for(const [o] of actor.morphs){
  const ix=nodes.findIndex(n=>n.name===o.name)
  if(ix<0)throw Error('Missing morph node '+o.name)
  bindings.push({ix,path:'weights',get:()=>o.morphTargetInfluences.slice()})
}
function snapshot(){
  return bindings.map(({get})=>get())
}
function pose(name,p,time){
  actor.update({action:name,progress:p,clock:time,seek:true,preview:true,expression:name==='hold'?'focus':'calm'})
  const s=snapshot()
  if(!s.every(track=>track.every(Number.isFinite)))throw Error('Nonfinite value on '+name+' at '+p)
  return s
}
// The resting node transforms form a readable default pose in a bare
// glTF loader. Inverse bind matrices still refer to the original mesh.
const initial=pose('idle',0,0)
bindings.forEach(({ix,path},k)=>{
  if(path!=='weights') nodes[ix][path]=initial[k].map(round)
})
function accessor(samples,type,isTime=false){
  const arr=new Float32Array(samples), len=arr.byteLength
  const count=arr.length/({SCALAR:1,VEC3:3,VEC4:4}[type])
  const view=gltf.bufferViews.push({buffer:0,byteOffset:next,byteLength:len})-1
  const a={bufferView:view,componentType:5126,count,type}
  if(isTime){a.min=[arr[0]];a.max=[arr[arr.length-1]]}
  buffers.push(Buffer.from(arr.buffer));next+=len
  return gltf.accessors.push(a)-1
}
function range(n){return Array.from({length:n},(_,i)=>i)}
function blend(k,a,b,t){
  if(bindings[k].path==='rotation')return new Quaternion().fromArray(a).slerp(new Quaternion().fromArray(b),t).toArray()
  return a.map((u,i)=>u+(b[i]-u)*t)
}
function same(a,b,tol=1e-7){return a.every((x,k)=>Math.abs(x-b[k])<tol)}
function changed(path,a,b){
  if(path!=='rotation')return !same(a,b)
  return !same(a,b)&&!same(a,b.map(x=>-x))
}
const takeNames=['idle','walk','run','shot','hold','sit','talk']
const live={}
gltf.animations=[]
for(const name of takeNames){
  actor.reset()
  const [,duration,repeats]=ACTIONS[name]
  const fps=name==='shot'||name==='run'?60:30
  const count=Math.ceil(duration*fps)
  const arr=range(count+1).map(i=>duration*i/count)
  const fire=timing(name)
  if(fire!=null){
    // Sub-frame samples preserve the short unloading interval.
    for(let j=-10;j<=16;j++)arr.push(fire*duration+j/240)
    arr.push(fire*duration-.031)
  }
  const times=[...new Set(arr.map(Math.fround))].sort((a,b)=>a-b)
  const frames=[]
  for(const sec of times){
    const p=Math.min(1,sec/times.at(-1))
    let captured=pose(name,p,sec)
    if(repeats&&sec>duration*.78){
      // Preserve the phase of a planted foot while closing the loop of
      // breathing, hair movement, automatic blinks and procedural speech.
      const ending=pose(name,p,sec-times.at(-1))
      const f=Math.min(1,(p-.78)/.22)
      captured=captured.map((a,k)=>blend(k,a,ending[k],f*f*(3-2*f)))
    }
    if(fire!==null&&sec>fire*duration+.10){
      // The game owns the projectile after release. Keep it outside this
      // close character study once it has travelled the first 4.7 metres.
      const ai=ordered.findIndex(ix=>nodes[ix].name==='Arrow')*2
      captured[ai]=frames.at(-1)[ai]
      captured[ai+1]=frames.at(-1)[ai+1]
    }
    frames.push(captured)
  }
  if(repeats)frames[frames.length-1]=frames[0].map(a=>a.slice())
  live[name]={frames,times}
  const take={name,channels:[],samplers:[],extras:{inPlace:true,loop:repeats}}
  if(name==='walk')take.extras.metresPerCycle=1.13
  if(name==='run')take.extras.metresPerCycle=1.89
  if(fire!=null)take.extras.releaseTime=fire*duration
  const input=accessor(times,'SCALAR',true)
  let constantInput
  bindings.forEach(({ix,path},k)=>{
    const track=frames.map(f=>f[k])
    const base=path==='weights'?track[0].map(()=>0):initial[k]
    if(!track.some(a=>changed(path,a,base)))return
    const constant=!track.some(a=>changed(path,a,track[0]))
    if(constant)constantInput??=accessor([0,times.at(-1)],'SCALAR',true)
    // Keep signs in the same quaternion hemisphere across every key.
    if(path==='rotation'){
      for(let i=1;i<track.length;i++){
        if(track[i].reduce((s,e,j)=>s+e*track[i-1][j],0)<0)track[i]=track[i].map(v=>-v)
      }
    }
    const values=constant?[track[0],track[0]]:track
    const output=accessor(values.flat(),path==='rotation'?'VEC4':path==='weights'?'SCALAR':'VEC3')
    const sampler=take.samplers.push({input:constant?constantInput:input,output,interpolation:'LINEAR'})-1
    take.channels.push({sampler,target:{node:ix,path}})
  })
  gltf.animations.push(take)
  console.log(name+': '+frames.length+' keys, '+take.channels.length+' tracks')
}
actor.dispose()
gltf.buffers[0].byteLength=next
const header=Buffer.alloc(20)
const manifest=Buffer.from(JSON.stringify(gltf),'utf8')
const js=Buffer.concat([manifest,Buffer.alloc((4-manifest.byteLength%4)%4,0x20)])
const binHeader=Buffer.alloc(8)
header.write('glTF')
header.writeUInt32LE(2,4)
header.writeUInt32LE(28+js.length+next,8)
header.writeUInt32LE(js.length,12)
header.write('JSON',16)
binHeader.writeUInt32LE(next,0)
binHeader.writeUInt32LE(0x004e4942,4)
const binary=Buffer.concat([header,js,binHeader,...buffers])
const reload=await parse(binary)
const mixer=new AnimationMixer(reload.scene)
let error=0,orientation=0,weight=0
for(const clip of reload.animations){
  const {frames,times}=live[clip.name]
  const playing=mixer.clipAction(clip)
  playing.loop=LoopOnce;playing.clampWhenFinished=true;playing.play()
  const tracks=bindings.map(({ix,path})=>({path,o:reload.scene.getObjectByName(nodes[ix].name)}))
  for(let i=0;i<times.length;i++){
    playing.time=times[i];mixer.update(0)
    const frame=frames[i]
    tracks.forEach(({path,o},j)=>{
      const expect=frame[j]
      if(path==='rotation'){
        const q=new Quaternion().fromArray(expect)
        orientation=Math.max(orientation,q.angleTo(o.quaternion.clone().normalize()))
      }else if(path==='translation'){
        error=Math.max(error,o.position.distanceTo(new Vector3().fromArray(expect)))
      }else {
        for(let k=0;k<expect.length;k++)weight=Math.max(weight,Math.abs(expect[k]-o.morphTargetInfluences[k]))
      }
    })
  }
  playing.stop()
}
console.log('Round-trip error (m, rad, morph weight)',error,orientation,weight)
if(error>.00001||orientation>.0001||weight>.00001||!Number.isFinite(error+orientation+weight))throw Error('Animation round-trip exceeded tolerance')
await writeFile(destination,binary)
console.log(destination,binary.byteLength+' bytes')
