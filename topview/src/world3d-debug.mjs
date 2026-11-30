import {THREE} from '../characters/world-api.mjs';

// The developer overlay inspects the actual authored collision packet.
export function showCollisionShapes(world,packet){
  const colors={water:0x66c6ea,rock:0xeea35f,cliff:0xe57373,rail:0xecd88c,pier:0xd7a5f1,trunk:0xe8bc91};
  const layers=new Map();
  for(const face of packet.collision.surfaces){
    const color=colors[face.kind]??(face.landable?0x8dda89:0xe8ada1);
    if(!layers.has(color))layers.set(color,[]);
    const out=layers.get(color),data=face.points;
    for(let i=0;i<data.length;i+=9)for(const j of [0,3,3,6,6,0]){
      out.push(data[i+j],data[i+j+2]+.008,data[i+j+1]);
    }
  }
  for(const [color,positions] of layers){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    const material=new THREE.LineBasicMaterial({color,transparent:true,opacity:.45,depthTest:false,depthWrite:false});
    const lines=new THREE.LineSegments(geometry,material);
    lines.name='World collision debug';
    lines.renderOrder=80;
    world.add(lines);
  }
}
