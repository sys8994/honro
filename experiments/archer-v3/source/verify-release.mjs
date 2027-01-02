import * as T from 'three'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Archer,ACTIONS,timing} from './archer.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const file=await readFile(process.argv[2]||'Archer.glb')
const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
const releases=[]
const actor=new Archer(scene,d=>releases.push(d))
let mx=0,mxd=0,n=0
for(let action of ['shot','rapid','fire'])for(let elevation of [-60,-7,0,40,80])for(let azimuth of [0,79,215,359])for(let draw of [.2,.58,1]){
 const p={position:[12.1,.65,-4.5],action,azimuth,elevation,draw,ground:(x,z)=>(x+z)*.06}
 actor.reset()
 const seconds=ACTIONS[action][1],t=timing(action)
 const guess=actor.predictRelease({...p,clock:2+t*seconds})
 actor.update({...p,progress:t-.002,clock:2+(t-.002)*seconds,dt:.016})
 const before=releases.length
 for(const progress of [t+.004,t+.01,t+.05,t+.05,t-.001,t+.001])actor.update({...p,progress,clock:2+progress*seconds,dt:.016})
 if(releases.length!==before+1)throw Error(action+' count '+(releases.length-before))
 const e=releases.at(-1)
 mx=Math.max(mx,e.nock.distanceTo(guess.nock),e.tip.distanceTo(guess.tip))
 mxd=Math.max(mxd,e.direction.angleTo(guess.direction))
 n++
}
console.log(JSON.stringify({releaseTests:n,maxError_m:mx,maxDirectionError_rad:mxd},null,2))
if(mx>1e-6||mxd>1e-6)process.exitCode=1
