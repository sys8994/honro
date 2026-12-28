import {THREE} from '../../characters/world-api.mjs';
import {deformVegetationPoint,vegetationCoefficients} from '../world3d-vegetation-deform.mjs';

// Needles stop no shot, so the collision world knows nothing of them, but a
// crown does hide whoever stands under it from an eye above. Each crown is kept
// as tufts, half a metre of needles to a ball, to tell when that is the case.
// Broad leaves and cane shut out more of the ground than needles of the same area.
const grain=.5,reach=.45,cover=.13,broad=.42,widest=6;
const leafy=/^A\d_(leaf|blossom|bamboo|needles)/;
export const isLeaf=name=>/foliage/.test(name)||leafy.test(name);
export const bearsLeaves=tiers=>!!tiers?.[0]?.some(({material})=>leafy.test(material?.name));
const point=new THREE.Vector3(),corners=[0,1,2].map(()=>new THREE.Vector3()),side=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
const sculpts=new WeakMap();

// Where the needles of a sculpt are, and how much of them; its third level of
// detail tells as much as the first.
function gather(parts){
  const cells=new Map();
  for(const {model:{geometry,matrixWorld},material} of parts){
    if(!isLeaf(material.name))continue;
    const {index}=geometry,position=geometry.getAttribute('position'),count=index?.count??position.count;
    for(let i=0;i<count;i+=3){
      const [a,b,c]=corners.map((v,k)=>v.fromBufferAttribute(position,index?index.getX(i+k):i+k).applyMatrix4(matrixWorld));
      const area=side.subVectors(b,a).cross(point.subVectors(c,a)).length()/2;
      point.addVectors(a,b).add(c).divideScalar(3);
      const key=['x','y','z'].map(k=>Math.floor(point[k]/grain)).join();
      let cell=cells.get(key);
      if(!cell)cells.set(key,cell={at:new THREE.Vector3(),area:0});
      cell.at.addScaledVector(point,area);cell.area+=area;
    }
  }
  return [...cells.values()].map(({at,area})=>({at:at.divideScalar(area),area}));
}

// The same tufts on one standing tree: x east, y south, z up, radius, opacity at the heart.
function hang({found,transform,taller,row,broadleaf}){
  let tufts=sculpts.get(found);
  if(!tufts)sculpts.set(found,tufts=gather(found[Math.min(broadleaf?1:2,found.length-1)]));
  const {at,yaw,scale,slope}=transform,turn=new THREE.Quaternion().setFromAxisAngle(up,yaw);
  if(slope)turn.premultiply(new THREE.Quaternion().setFromUnitVectors(up,slope));
  const stand=new THREE.Matrix4().compose(at,turn,new THREE.Vector3().fromArray(scale));
  const bent=broadleaf?null:vegetationCoefficients('pine',{vegetationPose:row?.vegetationPose,variation:row?.variation,trunkExtension:taller/scale[1]},yaw);
  const radius=reach*scale[1];
  return tufts.map(tuft=>{
    (bent?deformVegetationPoint(tuft.at,bent,point):point.copy(tuft.at)).applyMatrix4(stand);
    return [point.x,point.z,point.y,radius,2*(broadleaf?broad:cover)*tuft.area/(Math.PI*reach*reach)];
  });
}

// The share of a body at `at` that needles hide from `eye`, 0 to 1.
export function needlesBetween(trees,eye,at){
  const dx=at.x-eye.x,dy=at.y-eye.y,dz=at.z-eye.z,flat=dx*dx+dy*dy,all=flat+dz*dz;
  if(!all)return 0;
  let depth=0;
  for(const tree of trees){
    if(!tree.found)continue;
    const root=tree.transform.at,t=flat&&Math.min(1,Math.max(0,((root.x-eye.x)*dx+(root.z-eye.y)*dy)/flat));
    if(Math.hypot(eye.x+dx*t-root.x,eye.y+dy*t-root.z)>widest)continue;
    for(const [x,y,z,r,dense] of tree.tufts??=hang(tree)){
      const s=((x-eye.x)*dx+(y-eye.y)*dy+(z-eye.z)*dz)/all;
      if(s<=0||s>=1)continue;
      const off=((eye.x+dx*s-x)**2+(eye.y+dy*s-y)**2+(eye.z+dz*s-z)**2)/(r*r);
      if(off<1)depth+=dense*(1-off);
    }
  }
  return 1-Math.exp(-depth);
}
