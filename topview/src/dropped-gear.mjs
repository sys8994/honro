import {THREE} from '../characters/world-api.mjs';

// What a hero lets go in the fall is authored on level ground. On a slope each
// end of it comes down to the ground under that end.
// Its two ends, then the joints the fall moves it by.
const gear={seolo:['SeoloBowUp','SeoloBowDown',['Bow','Nock']],damheo:['StaffFoot','StaffFork',['StaffFoot','StaffFork','StaffGrip']]};
const V=()=>new THREE.Vector3(),a=V(),b=V(),from=V(),to=V(),at=V(),turn=new THREE.Quaternion(),own=new THREE.Quaternion(),up=new THREE.Quaternion();

export function layDroppedGear(rig,kind,{phase,origin,support}){
  const names=gear[kind],told=THREE.MathUtils.smoothstep(phase,.4,.58);
  if(!names||!told)return;
  const [one,other]=names.map(name=>typeof name==='string'?rig.getObjectByName(name):null),base=support(origin.x,origin.z)?.z;
  if(!one||!other||base===undefined)return;
  one.getWorldPosition(a);other.getWorldPosition(b);
  const rise=p=>THREE.MathUtils.clamp((support(p.x,p.z)?.z??base)-base,-1,1)*told;
  let [first,last]=[rise(a),rise(b)];
  // Over a hump it lies on the hump.
  const hump=Math.max(0,rise(at.copy(a).lerp(b,.5))-(first+last)/2);first+=hump;last+=hump;
  if(Math.abs(first)+Math.abs(last)<.003)return;
  from.copy(b).sub(a);to.copy(from);to.y+=last-first;
  turn.setFromUnitVectors(from.normalize(),to.normalize());
  for(const name of names[2]){
    const node=rig.getObjectByName(name);
    if(!node)continue;
    node.getWorldPosition(at).sub(a).applyQuaternion(turn).add(a);at.y+=first;
    node.getWorldQuaternion(own).premultiply(turn);
    node.parent.getWorldQuaternion(up).invert();
    node.quaternion.copy(up.multiply(own));
    node.position.copy(node.parent.worldToLocal(at));
    node.updateWorldMatrix(false,true);
  }
}
