import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';

/** Back infill and exposed timber follow the existing wall and remain inside its frame. */
export function dressShrine(group,placed){
  const item=placed.get('여행자 사당');
  if(!item)return;
  const {at,scale,yaw}=item.transform;
  const vertices=[],normals=[],colors=[];
  const color=new THREE.Color();
  function beam(x,y,z,w,h,d,tint){
    // Small real planes catch the same environment light as the roof and original frame.
    const geometry=new THREE.BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed();
    const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal');
    color.setHex(tint);
    for(let i=0;i<p.count;i++){
      vertices.push(p.getX(i),p.getY(i),p.getZ(i));
      normals.push(n.getX(i),n.getY(i),n.getZ(i));
      colors.push(color.r,color.g,color.b);
    }
    geometry.dispose();
  }
  // Back court faces the tactical camera. The registered door and steps remain north.
  beam(-.377,1.476,.749,.730,.776,.026,0x878276);
  beam(.381,1.476,.749,.726,.776,.026,0x928b7c);
  beam(-.377,.757,.757,.730,.556,.034,0x745e50);
  beam(.381,.757,.757,.726,.556,.034,0x6f5b50);
  beam(.002,1.223,.770,.078,1.54,.064,0x4c3830);
  beam(0,1.077,.772,1.565,.072,.064,0x584235);
  beam(0,1.912,.769,1.575,.100,.069,0x5f4538);
  beam(0,.438,.771,1.562,.086,.070,0x554034);

  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const finish=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.91});
  const mesh=new THREE.Mesh(geometry,finish);
  mesh.name='Shrine · rear infill and timber rails';
  mesh.position.copy(at);
  mesh.scale.fromArray(scale);
  mesh.rotation.y=yaw;
  applyShadowPolicy(mesh);
  mesh.raycast=()=>{};
  group.add(mesh);
  return finish;
}
