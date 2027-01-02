import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
export function atelier(width,height,pixel=1){
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
renderer.setPixelRatio(pixel)
renderer.setSize(width,height)
renderer.outputColorSpace=T.SRGBColorSpace
document.body.appendChild(renderer.domElement)
const scene=new T.Scene()
const sun=(x,y,z,color,power)=>{let d=new T.DirectionalLight(color,power);d.position.set(x,y,z);scene.add(d);return d}
const key=sun(-4,6,5,0xfff1df,2.02)
const edge=sun(3,3,-4,0xffdeba,2.55)
const bounce=sun(4,-1,2,0xb4c7dd,.48)
scene.add(new T.HemisphereLight(0xf4f3ff,0xffdfd0,1.24))
return {scene,renderer,key,edge,bounce}
}
export async function loadModel(scene,url){
const {scene:root}=await new Promise((res,rej)=>new GLTFLoader().load(url,res,undefined,rej))
scene.add(root)
const b={}
root.traverse(o=>{if(o.isBone)b[o.name]=o;if(o.isMesh){o.frustumCulled=false;o.castShadow=true}})
root.updateMatrixWorld(true)
return {b,root}
}
