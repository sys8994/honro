import {THREE} from '../../../characters/world-api.mjs';

// Letters cut in a stone: a picture laid over the face it is found on. `at` is a
// point in front of the stone in world axes, `into` the way the chisel looks,
// `width` in metres along the face. The skin follows the stone, so an uneven
// block keeps its shape under the words.
export function engrave(ctx,root,{at,into,width,file,ratio=1/3,reach=3,columns=48}){
  if(!root)return null;
  root.updateWorldMatrix(true,true);
  const rows=Math.round(columns*ratio),look=new THREE.Vector3(...into).normalize(),right=new THREE.Vector3().crossVectors(look,new THREE.Vector3(0,1,0)).normalize(),up=new THREE.Vector3().crossVectors(right,look);
  const ray=new THREE.Raycaster(),from=new THREE.Vector3(),centre=new THREE.Vector3(...at),place=[],normal=[],uv=[],index=[],depth=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const u=i/columns,v=j/rows;
    from.copy(centre).addScaledVector(right,(u-.5)*width).addScaledVector(up,(v-.5)*width*ratio);
    ray.set(from,look);ray.far=reach;
    const hit=ray.intersectObject(root,true)[0],n=hit?.face?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):look.clone().negate();
    const p=hit?.point??from.clone().addScaledVector(look,reach);p.addScaledVector(look,-.007);
    place.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);uv.push(u,v);depth.push(hit?hit.distance:Infinity);
  }
  const wide=columns+1,flat=(...ids)=>{const d=ids.map(i=>depth[i]);return Math.max(...d)-Math.min(...d)<.22;};
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){const a=j*wide+i,b=a+1,c=a+wide,d=c+1;if(flat(a,b,c,d))index.push(a,b,d,a,d,c);}
  const geometry=ctx.own(new THREE.BufferGeometry());
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(place,3)).setAttribute('normal',new THREE.Float32BufferAttribute(normal,3)).setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)).setIndex(index);
  const map=ctx.own(new THREE.TextureLoader().load(new URL(`../../../assets/rebirth/act2/carving/${file}`,import.meta.url).href));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const material=ctx.own(new THREE.MeshStandardMaterial({map,roughness:.95,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  const mesh=new THREE.Mesh(geometry,material);mesh.name='carving';mesh.receiveShadow=true;mesh.renderOrder=95;mesh.raycast=()=>{};ctx.still.add(mesh);
  return mesh;
}
