import {THREE} from '../characters/world-api.mjs';

// Muted brass: one fine inner circle, broken outer arcs and four small tips.
// Shared by dialogue and turn ownership; no emissive bloom in night scenes.
export function actorHighlightGeometry(kind='turn'){
  const vertices=[];
  const point=(r,a)=>[r*Math.cos(a),0,r*Math.sin(a)];
  function arc(inner,outer,start,end,steps){
    for(let i=0;i<steps;i++){
      const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps;
      const p=point(inner,a),q=point(outer,a),r=point(outer,b),s=point(inner,b);
      vertices.push(...p,...q,...r,...p,...r,...s);
    }
  }
  if(kind==='speaker'){
    for(let i=0;i<2;i++){
      arc(.425,.442,(i*180+15)*Math.PI/180,(i*180+153)*Math.PI/180,40);
      arc(.47,.481,(i*180+31)*Math.PI/180,(i*180+137)*Math.PI/180,32);
    }
  }else{
    arc(.493,.516,0,2*Math.PI,96);
    for(let i=0;i<8;i++)arc(.574,.586,(i*45+6)*Math.PI/180,(i*45+39)*Math.PI/180,10);
  }
  for(let i=0;i<(kind==='speaker'?0:4);i++){
    const a=i*Math.PI/2,p=point(.622,a),q=point(.583,a-.045),r=point(.583,a+.045);
    vertices.push(...p,...q,...r);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  return geometry;
}

export function actorHighlight(kind='turn'){
  const mesh=new THREE.Mesh(actorHighlightGeometry(kind),new THREE.MeshBasicMaterial({
    color:kind==='speaker'?0x9bada4:0xc5ad7d,transparent:true,opacity:kind==='speaker'?.43:.52,depthWrite:false,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  }));
  mesh.userData.ringOffsets=Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>[
    mesh.geometry.attributes.position.getX(i),mesh.geometry.attributes.position.getZ(i)]);
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=21;
  return mesh;
}
