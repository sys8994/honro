import {THREE} from '../../../characters/world-api.mjs';

// One skin of living rock over a face the map closes with sheer planes. It is
// drawn a hand's breadth clear of them and stops nothing. `at`: a point on the
// face [east, south], `along`: its bearing across, `cover`: [left, right, foot,
// top] in metres, `out(u,z)`: how far it stands from the plane through `at`.
export function createFace({at,along,cover:[u0,u1,z0,z1],step=.16,out},ground,name='REBIRTH face'){
  const l=Math.hypot(...along),[ax,ay]=along.map(v=>v/l),cols=Math.ceil((u1-u0)/step),rows=Math.ceil((z1-z0)/step),points=[],faces=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=u0+(u1-u0)*i/cols,z=z0+(z1-z0)*j/rows,o=out(u,z);
    points.push([at[0]+ax*u+ay*o,z,at[1]+ay*u-ax*o]);
  }
  const far=(p,q)=>Math.hypot(...points[p].map((v,i)=>v-points[q][i]));
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
    // The shorter diagonal keeps an edge an edge.
    if(far(a,d)<far(b,c))faces.push(a,b,d,a,d,c);else faces.push(a,b,c,b,d,c);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));geometry.setIndex(faces);geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,ground.material('rock'));
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.raycast=()=>{};
  return {mesh,dispose(){mesh.removeFromParent();geometry.dispose();}};
}
