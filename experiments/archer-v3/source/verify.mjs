import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Archer,ACTIONS,GRIP,HOOK,EXPRESSIONS} from './archer.js'
globalThis.self??=globalThis
globalThis.createImageBitmap??=async()=>({width:1,height:1,close(){}})
const data=await readFile(process.argv[2]||'Archer.glb')
const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
let released=[]
const rig=new Archer(scene,e=>released.push(e))
const {b}=rig,V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
const position=o=>o.getWorldPosition(V())
const contact=(id,p)=>p.clone().applyAxisAngle(V(1,0,0),Math.PI/2).applyQuaternion(b[id].getWorldQuaternion(Q())).add(position(b[id]))
let max={grip_mm:0,hook_mm:0,nock_mm:0,aim_degrees:0,arrow_mm:0},n=0
for(let yaw=0;yaw<360;yaw+=30)for(let elev=-60;elev<=80;elev+=5)for(let d=0;d<=10;d++){
 let u=rig.update({action:'aim',azimuth:yaw,draw:d/10,elevation:elev,progress:.21,clock:1})
 const dir=V(0,0,1).applyEuler(new T.Euler(-elev*Math.PI/180,yaw*Math.PI/180,0,'YXZ'))
 max.grip_mm=Math.max(max.grip_mm,1000*contact('WristL',GRIP).distanceTo(position(b.Bow)))
 max.hook_mm=Math.max(max.hook_mm,1000*contact('WristR',HOOK).distanceTo(u.nock))
 max.nock_mm=Math.max(max.nock_mm,1000*position(b.StringU).distanceTo(u.nock),1000*position(b.StringD).distanceTo(u.nock))
 max.aim_degrees=Math.max(max.aim_degrees,dir.angleTo(u.direction)*180/Math.PI)
 max.arrow_mm=Math.max(max.arrow_mm,Math.abs(u.nock.distanceTo(u.tip)-.82)*1000)
 n++
}
let events={}
for(let action of ['fire','shot','rapid','cancel','reaim','block']){
 released=[];rig.reset()
 for(let n=0;n<=180;n++){const progress=n/180*(action==='rapid'?3:1)
  const args={action,progress,azimuth:33,elevation:28,draw:.7,dt:.016}
  rig.update(args);rig.update({...args,dt:0})
 }
 events[action]=released.length
 for(let e of released){
 const expected=V(0,0,1).applyEuler(new T.Euler(-28*Math.PI/180,33*Math.PI/180,0,'YXZ'))
 if(expected.angleTo(e.direction)>1e-5)throw Error('Launch heading')
 }
}
let frames=0,bad=[],total=0,parts=0,range=[0,0],keys=new Set()
scene.traverse(o=>{
 if(!o.isSkinnedMesh)return
 total+=o.geometry.index.count/3;parts++
 if(o.morphTargetDictionary)Object.keys(o.morphTargetDictionary).forEach(k=>keys.add(k))
 const attr=o.geometry.attributes
 for(let i=0;i<attr.position.count;i++){
  const j=o.skeleton.bones[attr.skinIndex.getX(i)].name
  if(j==='Head'&&o.material.name==='paint')range[1]=Math.max(range[1],attr.position.getY(i))
  if(j.startsWith('Ankle'))range[0]=Math.min(range[0],attr.position.getY(i))
 }
})
for(let action in ACTIONS)for(let i=0;i<=60;i++){
 const u=rig.update({action,progress:i/60,clock:i*ACTIONS[action][1]/60,preview:true,seek:true})
 if(Object.values(b).some(o=>!o.matrixWorld.elements.every(Number.isFinite)))bad.push([action,i])
 frames++
}
const report={revision:T.REVISION,triangles:total,parts,joints:Object.keys(b).length,keys:keys.size,clips:animations.map(a=>a.name),rest_extents_m:range,actions:Object.keys(ACTIONS).length,expressions:Object.keys(EXPRESSIONS).length,frames,bad,aimSamples:n,max,events}
console.log(JSON.stringify(report,null,2))
if(bad.length||max.grip_mm>.05||max.hook_mm>.05||max.nock_mm>.05||max.aim_degrees>.0001||Object.values(events).join(',')!=='1,1,3,0,0,0')process.exitCode=1
