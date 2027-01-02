import {THREE} from '../../../characters/world-api.mjs';
import {curve,Model,noise,rng,round,sweep,TAU} from '../m1/hero-mesh.mjs';

// 끄는 장승. The same carved posts that stand in their hundreds round the hole
// (tools/rebirth/map-c/kit/rites.mjs), on the bones of the walking guardian of
// the older chapters. Wood does not bend: one goes as a heavy chest is walked
// across a floor, from one edge of its foot onto the other, and backwards, the
// face never leaving the door. `entry.haul` (the scene sets it): 0..1, how hard
// it leans on the rope just now.
export const posts={'post-1':'jangseung_v1','post-2':'jangseung_v2','post-3':'jangseung_v3','post-4':'jangseung_v4'};
export const SHOULDER=1.22,EDGE=.17;
const STEP=.46,SIZE=.94;
const {clamp,lerp}=THREE.MathUtils,turn=new THREE.Quaternion(),none=new THREE.Quaternion(),euler=new THREE.Euler(),now=new THREE.Vector3(),hip=new THREE.Vector3();

// The rope goes round under the chin and over the shoulder; earth still hangs on
// the foot it has pulled out of the ground.
function gear(){
  const m=new Model(),q=rng(71);
  for(const [low,high,r,s] of [[1.02,1.40,.043,0],[.98,1.33,.036,2],[1.07,1.44,.032,5]]){
    const ring=Array.from({length:19},(_,i)=>{const a=i/18*TAU,k=.205+.012*noise(a*2,s,1);return [Math.cos(a)*k,lerp(low,high,.5+.5*Math.sin(a+.5)),Math.sin(a)*k];});
    sweep(m,'HR_fibre',curve(ring,.05),{ring:round(7),size:()=>r,uv:(p,l)=>[p+l*3,l*4],jitter:(t,j)=>1+.2*Math.sin(t*84+j*.9+s),tint:t=>{const v=1.02*(.82+.3*noise(t*40,s,2));return [v,v*.95,v*.82];}});
  }
  for(let i=0;i<15;i++){
    const a=i*2.4,r=q.in(.10,.20),h=q.in(.03,.15),x=Math.cos(a)*r,z=Math.sin(a)*r,w=q.in(.05,.10);
    sweep(m,'HR_mud',[[x,-.12,z],[x*1.1,h*.3,z*1.1],[x*1.02,h,z*1.02]],{ring:round(6),size:t=>w*(1-.75*t),jitter:(t,j)=>1+.5*(noise(j*2.1+i,t*3,4)-.5),uv:(p,l)=>[p*.4+i,l*2],tint:()=>[.34,.27,.20],caps:'flat'});
  }
  return m;
}

export function dressPost(rig,kind,kit){
  const body=kit?.body?.(posts[kind]),core=rig.getObjectByName('core');
  if(!body||!core)return false;
  kit.adopt('post_gear',gear());
  const own=[];rig.traverse(o=>{if(o.isMesh)own.push(o);});for(const o of own)o.removeFromParent();
  const post=new THREE.Group();post.name='post';body.scale.setScalar(SIZE);post.add(body,kit.body('post_gear'));rig.add(post);
  return true;
}

export function posePost(entry,{clip,dt,seconds,dead=false,reduced=false}){
  const s=entry.post??={node:entry.rig.getObjectByName('post'),core:entry.rig.getObjectByName('core'),seed:(entry.stagger??.5)*7,phase:(entry.stagger??.5)*9,go:0,lean:0,own:0,last:null,rest:null},{node,core}=s;
  // What the lender's trunk does when it strikes, staggers or falls, the post does whole.
  entry.rig.updateWorldMatrix(true,true);
  hip.setFromMatrixPosition(core.matrixWorld);entry.rig.worldToLocal(hip);
  entry.rig.getWorldQuaternion(turn).invert().multiply(core.getWorldQuaternion(new THREE.Quaternion()));
  const calm=(clip==='Idle'||clip==='Walk')&&!dead;
  if(calm&&!s.rest)s.rest={at:hip.clone(),turn:turn.clone()};
  s.own=calm?Math.max(0,s.own-dt*5):Math.min(1,s.own+dt*12);
  now.copy(entry.root.position);
  if(s.last&&dt>0){
    const over=Math.hypot(now.x-s.last.x,now.z-s.last.z);
    if(over<1.2){s.phase+=over/STEP*Math.PI;s.go=lerp(s.go,over>dt*.12?1:0,1-Math.exp(-dt*9));}
  }
  (s.last??=new THREE.Vector3()).copy(now);
  const haul=dead?0:entry.haul??0;s.lean=lerp(s.lean,haul,1-Math.exp(-dt*7));
  const air=reduced?.4:1,roll=air*s.go*.125*Math.sin(s.phase),tug=air*s.lean,wait=air*(1-s.go)*.006*Math.sin(seconds*.8+s.seed);
  euler.set(-.30*tug-.02*s.go,air*s.go*.17*Math.cos(s.phase),roll+wait,'YXZ');
  node.quaternion.setFromEuler(euler);
  // It turns about the edge that is down; the other comes clear of the ground.
  node.position.set(-Math.sin(roll)*EDGE*.2,Math.abs(Math.sin(roll))*EDGE+Math.sin(.30*tug)*EDGE*.9,0);
  if(s.own>0&&s.rest){
    const w=s.own,q=turn.multiply(s.rest.turn.clone().invert());
    node.position.lerp(s.rest.at.clone().negate().applyQuaternion(q).add(hip),w);
    node.quaternion.slerp(q,w);
  }
}
