import {THREE} from '../../../characters/world-api.mjs';

// The straw men of the terraces of 돌당골. A soul without a body has got into an
// empty coat on a pole. The possessed archer of the older chapters lends bones,
// gait and the red bow; what one sees is straw, a jacket and a hat
// (tools/rebirth/map-c/kit/harvest.mjs), each piece rigid on its own bone.
const from='possessed';
export const straw={'straw-1':1,'straw-2':2};
export const strawSource=kind=>straw[kind]&&from;
export function strawManifest(manifest){
  if(manifest[from])for(const kind of Object.keys(straw))manifest[kind]??={...manifest[from]};
}

const pieces=n=>[['core','straw_core_'+n],['head','straw_head_'+n],...['L','R'].flatMap(s=>
  [['arm'+s,'straw_arm_'+n],['fore'+s,'straw_fore_'+n],['thigh'+s,'straw_thigh'],['shin'+s,'straw_shin']])];
const bow=new Set(['grip','draw']),bows=new WeakMap();
// Of the lender only what he holds in his hand is kept.
function heldBow(mesh){
  if(!bows.has(mesh.geometry)){
    const source=mesh.geometry,joint=source.getAttribute('skinIndex'),weight=source.getAttribute('skinWeight'),of=mesh.skeleton.bones.map(b=>bow.has(b.name));
    const held=i=>{let k=0;for(let n=1;n<4;n++)if(weight.getComponent(i,n)>weight.getComponent(i,k))k=n;return of[joint.getComponent(i,k)];};
    const g=new THREE.BufferGeometry(),index=[];
    for(const [name,row] of Object.entries(source.attributes))g.setAttribute(name,row);
    for(let i=0;i<source.index.count;i+=3){const t=[0,1,2].map(k=>source.index.getX(i+k));if(t.every(held))index.push(...t);}
    g.setIndex(index);bows.set(source,g);
  }
  return bows.get(mesh.geometry);
}

/** Dresses a fresh copy of the lender's body. Without the kit's art he stays as he is. */
export function dressStraw(rig,kind,kit){
  const bones=[],parts=pieces(straw[kind]).map(([bone,name])=>{
    const node=rig.getObjectByName(bone);
    if(!bones.includes(node))bones.push(node);
    return [name,bones.indexOf(node)];
  });
  const body=kit?.figure?.(kind,parts);
  if(!body)return false;
  rig.traverse(o=>{if(o.isSkinnedMesh)o.geometry=heldBow(o);});
  const skeleton=new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4()));
  for(const {geometry,material} of body){
    const mesh=new THREE.SkinnedMesh(geometry,material);mesh.name=material.name;mesh.castShadow=mesh.receiveShadow=true;
    mesh.bind(skeleton,new THREE.Matrix4());rig.add(mesh);
  }
  kit.hang('straw_core_'+straw[kind],rig.getObjectByName('core'));
  return true;
}

const {clamp,smoothstep}=THREE.MathUtils,names=['hips','core','head','armL','foreL','handL','armR','foreR','handR','thighL','shinL','bootL','thighR','shinR','bootR','grip'];
const turn=new THREE.Quaternion(),euler=new THREE.Euler(),none=new THREE.Quaternion(),rest=new THREE.Vector3(0,.877,0);
/** Hung on his bar until something wakes him; then the head comes up first, the
 * arms let go of the bar one after the other, and last the bow is in his hand. */
export function poseStraw(entry,{held,clip,dt,seconds,reduced=false}){
  const own=entry.straw??={hung:held?1:0,bones:Object.fromEntries(names.map(n=>[n,entry.rig.getObjectByName(n)]))},b=own.bones,s=entry.stagger??0;
  own.hung=held?Math.min(1,own.hung+dt*1.4):Math.max(0,own.hung-dt/(reduced?.2:1.25));
  const gone=1-own.hung;
  b.grip.scale.setScalar(Math.max(.001,smoothstep(gone,.55,.95)));
  if(own.hung<=0)return;
  const walks=clip!=='Idle',to=(bone,x,y,z,weight)=>bone.quaternion.slerp(turn.setFromEuler(euler.set(x,y,z)),weight);
  const nod=1-smoothstep(gone,.02,.34),arm=[1-smoothstep(gone,.26,.70),1-smoothstep(gone,.44,.92)],leg=walks?1-smoothstep(gone,0,.12):1-smoothstep(gone,.10,.5);
  const air=reduced?0:1,sway=air*(.020*Math.sin(seconds*1.1+s*19)+.012*Math.sin(seconds*2.7+s*7)),tilt=(s-.5)*.13;
  b.hips.position.lerp(rest,leg);b.hips.quaternion.slerp(none,leg);
  to(b.core,.03,sway*.6,tilt+sway*.5,Math.max(leg,nod));
  // A hat that has been rained on all summer hangs forward and to one side.
  to(b.head,.46+.10*Math.sin(s*41),(s-.5)*.7,(s>.5?1:-1)*.15,nod);
  for(const [i,side] of ['L','R'].entries()){
    const d=i?-1:1,w=arm[i];
    to(b['arm'+side],-.04,0,d*(Math.PI/2-.07-.10*((s*7+i*.4)%1))+sway,w);
    to(b['fore'+side],.05,0,-d*(.06+.10*((s*5+i*.3)%1)),w);to(b['hand'+side],0,0,-d*.16,w);
    to(b['thigh'+side],0,0,-d*.10,leg);to(b['shin'+side],0,0,d*.02,leg);to(b['boot'+side],0,0,0,leg);
  }
}
