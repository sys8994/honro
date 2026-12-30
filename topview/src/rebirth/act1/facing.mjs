import {THREE} from '../../../characters/world-api.mjs';

// Dry stone set course upon course against a cut in the ground. The cut is the
// map's own; the stones lean on it and carry nothing. `walls` comes from the
// map tool: [east, south, height of the foot, turn, length, rise, run].
const WIDE=2.6,COURSE=.55,PLOT=18,names=['drywall_v1','drywall_v2','drywall_v3'];
// Past this a stone is a few pixels: a plot whose nearest one stands so far takes the third sculpt.
const AFAR=30;
// `floor`: height of the map at a point, or null where nobody could stand.
// `tone`: paler where the stone is old and dry with lichen.
export function createFacing(walls,props,ground,tone=0,floor=()=>null){
  const group=new THREE.Group();group.name='REBIRTH dry stone';
  const kinds=names.map(n=>props.tiers(n)).filter(Boolean);
  if(!walls?.length||!kinds.length)return {group,update(){},dispose(){}};
  const rows=new Map(),at=new THREE.Vector3(),turn=new THREE.Quaternion(),lean=new THREE.Quaternion(),size=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),side=new THREE.Vector3(1,0,0),shade=new THREE.Color();
  walls.forEach(([x,y,z,yaw,length,rise,run],n)=>{
    const plot=Math.floor(x/PLOT)+','+Math.floor(y/PLOT),courses=Math.max(1,Math.round(rise/.86)),high=rise/courses,back=Math.min(run/rise,.8);
    for(let c=0;c<courses;c++){
      // Each course sits a little behind the one below and breaks its joints.
      const d=-(c+.5)*high*back+.10,slip=(c%2-.5)*.5,k=(n*7+c*5)%kinds.length;
      at.set(x+Math.sin(yaw)*d+Math.cos(yaw)*slip,z+c*high+ground.lift(x,y),y+Math.cos(yaw)*d-Math.sin(yaw)*slip);
      // Where the bank ends short, the wall ends too: a course above it would hang in the air.
      const bank=floor(at.x-Math.sin(yaw)*.7,at.z-Math.cos(yaw)*.7);
      if(bank!==null&&bank<z+c*high-(c?.05:.25))break;
      turn.setFromAxisAngle(up,yaw+((n+c)%2?Math.PI:0));lean.setFromAxisAngle(side,((n+c)%2?1:-1)*Math.atan(back)*.55);
      size.set(length/WIDE,high/COURSE*1.06,1.15);
      const key=k+':'+plot;if(!rows.has(key))rows.set(key,[]);
      rows.get(key).push(new THREE.Matrix4().compose(at,turn.clone().multiply(lean),size));
    }
  });
  // Laid out in plots, so that the stones behind the view and beyond the light are not drawn.
  for(const [key,list] of rows){
    const k=parseInt(key),levels=kinds[k];
    for(const [part,{model,material}] of (levels[1]??levels[0]).entries()){
      const mesh=new THREE.InstancedMesh(model.geometry,material,list.length);
      list.forEach((m,i)=>{mesh.setMatrixAt(i,m);if(tone)mesh.setColorAt(i,shade.setScalar(tone*(.82+.36*((i*.618+k*.37)%1))));});
      mesh.name='dry stone';mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.raycast=()=>{};mesh.computeBoundingSphere();group.add(mesh);
      mesh.userData.sculpts=[model.geometry,levels[2]?.[part]?.model.geometry??model.geometry];
    }
  }
  return {group,update({position,projectionMatrix}){
    const zoom=Math.max(1,projectionMatrix.elements[5]/2.36); // a 46° lens
    for(const mesh of group.children){
      const {center,radius}=mesh.boundingSphere,[close,far]=mesh.userData.sculpts,away=(position.distanceTo(center)-radius)/zoom;
      mesh.geometry=away>(mesh.geometry===far?AFAR-3:AFAR)?far:close;
    }
  },dispose(){for(const m of group.children)m.dispose();}};
}
