import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';

// Two real hanging practicals travel with the bier, including its turns.
export function convoyLanterns(root,attached){
  const resources=[];
  const own=value=>{resources.push(value);return value;};
  const frame=own(new THREE.MeshStandardMaterial({color:0x4d3425,roughness:.9}));
  const paper=own(new THREE.MeshStandardMaterial({color:0xd6ad72,emissive:0xffa44c,emissiveIntensity:1.3,roughness:.8}));
  const body=own(new THREE.CylinderGeometry(.105,.095,.24,8));
  const rim=own(new THREE.CylinderGeometry(.12,.12,.025,8));
  const cord=own(new THREE.CylinderGeometry(.008,.008,.48,4));
  const hook=own(new THREE.BoxGeometry(.22,.035,.04));
  const group=new THREE.Group();group.name='상여 행렬 한지등';
  for(const side of [-1,1]){
    const lamp=new THREE.Group();lamp.position.set(side*.78,1.15,1.10);lamp.name='상여 한지등 '+side;
    lamp.add(new THREE.Mesh(body,paper));
    for(const y of [-.125,.125]){const cap=new THREE.Mesh(rim,frame);cap.position.y=y;lamp.add(cap);}
    const tie=new THREE.Mesh(cord,frame);tie.position.y=.37;lamp.add(tie);
    const arm=new THREE.Mesh(hook,frame);arm.position.set(-side*.08,.61,0);lamp.add(arm);
    for(const mesh of lamp.children)applyShadowPolicy(mesh);
    const glow=new THREE.PointLight(0xffb265,5,4.8,2);glow.position.y=.02;lamp.add(glow);
    // Keep the transform and halo source. The practical-light texture owns
    // the lighting so culling the carrier never changes Three's shader key.
    if(attached){glow.layers.disableAll();attached.push(glow);}
    group.add(lamp);
  }
  root.add(group);
  return ()=>{group.removeFromParent();for(const resource of resources)resource.dispose();};
}
