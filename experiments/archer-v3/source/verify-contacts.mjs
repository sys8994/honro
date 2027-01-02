/**
 * Three.js node-side smoke test. Usage: node verify-contacts.mjs [path/to/Archer.glb]
 * Measures the final loaded skin, not the requested IK targets. Texture decoding
 * is bypassed in Node. Run the viewer to inspect materials and visible contact.
 */
import {readFile} from 'node:fs/promises';
import {Vector3} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Archer,ACTIONS} from './archer.js';
globalThis.self??=globalThis;
globalThis.createImageBitmap??=async()=>({width:1,height:1,close(){}});
const data=await readFile(process.argv[2]||new URL('./Archer.glb',import.meta.url));
const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
const rig=new Archer(scene);
const v=()=>new Vector3();
const feet={L:[],R:[]};
scene.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const a=mesh.geometry.attributes, p=v();
  for(let i=0;i<a.position.count;i++){
    p.fromBufferAttribute(a.position,i);
    if(p.y>.000001)continue;
    const index=a.skinIndex.getX(i),joint=mesh.skeleton.bones[index].name;
    if(/^(Ankle|Toe)[LR]$/.test(joint))feet[joint.slice(-1)].push([mesh,i]);
  }
});
if(feet.L.length<6||feet.R.length<6)throw Error('Could not identify sole vertices');
const tests={
 flat:()=>0,
 incline:(x,z)=>.14*z+.05*x,
 stairs:(x,z)=>Math.floor((z+.1)/.45)*.08
};
const stats={};
let failed=false;
const actions=['start','walk','run','pace','turnL','turnR','stopL','stopR','aimForward','aimBack','aimLeft','aimRight'];
const fps=60, vec=v();
for(const [caseName,ground] of Object.entries(tests)){
  const summary={frames:0,stanceSamples:0,maxDrift:0,maxGap:0,maxPenetration:0,maxJointError:0};
  for(const action of actions){
    rig.reset();
    const [label,duration,loop]=ACTIONS[action], count=Math.floor(duration*fps*(loop?2:1));
    const prior={};
    for(let i=0;i<=count;i++){
      const progress=i/(duration*fps);
      const state=rig.update({action,progress,preview:true,ground,dt:1/fps});
      ++summary.frames;
      for(const side of ['L','R']){
        const foot=state.feet[side], ankle=rig.b['Ankle'+side].getWorldPosition(v());
        const err=ankle.distanceTo(scene.localToWorld(foot.p.clone()));
        summary.maxJointError=Math.max(summary.maxJointError,err);
        if(!foot.planted){delete prior[side];continue}
        ++summary.stanceSamples;
        const anchor=prior[side]??[];
        let clearance=Infinity, drift=0;
        for(const [j,[mesh,index]] of feet[side].entries()){
          mesh.getVertexPosition(index,vec).applyMatrix4(mesh.matrixWorld);
          if(!anchor[j])anchor[j]=vec.clone();
          drift=Math.max(drift,anchor[j].distanceTo(vec));
          clearance=Math.min(clearance,vec.y-ground(vec.x,vec.z));
        }
        if(process.env.DEBUG_CONTACTS&&(drift>1e-6||Math.abs(clearance)>1e-5||err>1e-5))console.error(caseName,action,progress,side,clearance,drift,err);
        prior[side]=anchor;
        summary.maxGap=Math.max(summary.maxGap,clearance);
        summary.maxPenetration=Math.max(summary.maxPenetration,-clearance);
        summary.maxDrift=Math.max(summary.maxDrift,drift);
      }
    }
  }
  stats[caseName]=summary;
  if(!summary.stanceSamples||!Object.values(summary).every(Number.isFinite)||
    Math.max(summary.maxDrift,summary.maxGap,summary.maxPenetration,summary.maxJointError)>.001)failed=true;
}
// The right-hand prop test measures the grip centre, not finger skin.
const handleTest={samples:0,maxGripError:0,maxBowError:0};
rig.reset();
const position=new Vector3(.62,.12,-.5), up=new Vector3(0,1,0),yaw=-26;
for(let i=0;i<=180;i++){
  const progress=i/180;
  const handle=new Vector3(-.184+.045*Math.cos(progress*6),1.196+.03*Math.cos(progress*6),.418-.04*Math.cos(progress*10))
    .applyAxisAngle(up,yaw*Math.PI/180).add(position);
  rig.update({action:'handle',progress,position,yaw,handle,dt:ACTIONS.handle[1]/180});
  if(progress<.27||progress>.71)continue;
  const grip=rig.b.WristR.localToWorld(new Vector3(.029,-.072,0));
  const bowHand=rig.b.WristL.localToWorld(new Vector3(-.029,-.072,0));
  handleTest.maxGripError=Math.max(handleTest.maxGripError,grip.distanceTo(handle));
  handleTest.maxBowError=Math.max(handleTest.maxBowError,bowHand.distanceTo(rig.b.Bow.getWorldPosition(v())));
  ++handleTest.samples;
}
if(!Object.values(handleTest).every(Number.isFinite)||Math.max(handleTest.maxGripError,handleTest.maxBowError)>.001)failed=true;
console.log(JSON.stringify({fps,handleTest,actions,soleVertices:[feet.L.length,feet.R.length],units:'metres',stats},null,2));
if(failed)process.exitCode=1;
