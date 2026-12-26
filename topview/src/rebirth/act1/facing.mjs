import {THREE} from '../../../characters/world-api.mjs';

// Dry stone set course upon course against a cut in the ground. The cut is the
// map's own; the stones lean on it and carry nothing. `walls` comes from the
// map tool: [east, south, height of the foot, turn, length, rise, run].
const WIDE=2.6,COURSE=.55,names=['drywall_v1','drywall_v2','drywall_v3'];
// `tone`: paler where the stone is old and dry with lichen.
export function createFacing(walls,props,ground,tone=0){
  const group=new THREE.Group();group.name='REBIRTH dry stone';
  const kinds=names.map(n=>props.tiers(n)).filter(Boolean);
  if(!walls?.length||!kinds.length)return {group,dispose(){}};
  const rows=kinds.map(()=>[]),at=new THREE.Vector3(),turn=new THREE.Quaternion(),lean=new THREE.Quaternion(),size=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),side=new THREE.Vector3(1,0,0),shade=new THREE.Color();
  walls.forEach(([x,y,z,yaw,length,rise,run],n)=>{
    const courses=Math.max(1,Math.round(rise/.86)),high=rise/courses,back=Math.min(run/rise,.8);
    for(let c=0;c<courses;c++){
      // Each course sits a little behind the one below and breaks its joints.
      const d=-(c+.5)*high*back+.10,slip=(c%2-.5)*.5,k=(n*7+c*5)%kinds.length;
      at.set(x+Math.sin(yaw)*d+Math.cos(yaw)*slip,z+c*high+ground.lift(x,y),y+Math.cos(yaw)*d-Math.sin(yaw)*slip);
      turn.setFromAxisAngle(up,yaw+((n+c)%2?Math.PI:0));lean.setFromAxisAngle(side,((n+c)%2?1:-1)*Math.atan(back)*.55);
      size.set(length/WIDE,high/COURSE*1.06,1.15);
      rows[k].push(new THREE.Matrix4().compose(at,turn.clone().multiply(lean),size));
    }
  });
  kinds.forEach((levels,k)=>{
    if(!rows[k].length)return;
    for(const {model,material} of levels[1]??levels[0]){
      const mesh=new THREE.InstancedMesh(model.geometry,material,rows[k].length);
      rows[k].forEach((m,i)=>{mesh.setMatrixAt(i,m);if(tone)mesh.setColorAt(i,shade.setScalar(tone*(.82+.36*((i*.618+k*.37)%1))));});
      mesh.name='dry stone';mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.raycast=()=>{};mesh.computeBoundingSphere();group.add(mesh);
    }
  });
  return {group,dispose(){for(const m of group.children)m.dispose();}};
}
