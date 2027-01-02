import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const base=process.env.DIST||'dist'
const {Archer,ACTIONS,ARCHERY}=await import(pathToFileURL(resolve(process.env.SRC||base+'/source','archer.js')))
globalThis.self??=globalThis
globalThis.createImageBitmap??=async()=>({width:1,height:1,close(){}})
const data=await readFile(process.env.GLB||base+'/Archer.glb')
const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const defaultTransforms=new Map();scene.traverse(o=>{if(o.isBone)defaultTransforms.set(o,[o.position.clone(),o.quaternion.clone()])})
const rig=new Archer(scene)
const {b}=rig,V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
const position=o=>o.getWorldPosition(V())
export {defaultTransforms,T,ACTIONS,ARCHERY,scene,animations,rig,b,V,Q,position}
