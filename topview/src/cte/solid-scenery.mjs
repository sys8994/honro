import {pineModelScale} from './vegetation.mjs';
import {deformVegetationPoint,vegetationCoefficients} from '../world3d-vegetation-deform.mjs';

// Sections in the rest frame of the red pine wood mesh. The needle mesh is
// separate. Branch tips narrow before they reach the thin foliage cards.
const pineTrunk=[[-.015,-.04,-.04,.28],[-.20,.98,-.12,.19],[-.24,2.20,-.20,.145],
  [.08,3.40,-.21,.105],[.44,4.59,.16,.035]];
const pineBranches=[
  [[-.24,1.51,-.15,.10],[.49,1.94,-.77,.029]],
  [[-.30,1.87,-.23,.14],[-1.18,1.99,-.85,.086],[-1.85,2.40,-1.14,.034]],
  [[-.09,2.41,-.22,.12],[.83,2.43,.59,.066],[1.54,3.03,1.02,.025]],
  [[-.06,2.70,-.29,.10],[.58,3.00,-1.33,.030]],
  [[.11,3.06,-.21,.09],[-1.10,3.59,.95,.026]],
  [[.32,3.55,-.06,.07],[-.72,4.15,-.71,.024]],
  [[.46,4.05,.12,.06],[.99,4.46,.36,.02]],
];

export function sceneryMaterial(prop){
  if(!prop)return null;
  return prop.physical?.material??(prop.movement||prop.projectile?'wood':null);
}

function pineRings(p,grid){
  const model=p.visual?.act1Model;
  const scale=model?model.axes.map(axis=>axis*model.scale):Array(3).fill(pineModelScale(p.visual.height));
  const yaw=p.rotation??(((p.x-grid.origin[0])*11.388+(p.y-grid.origin[1])*7.347)/grid.cellMeters)%(2*Math.PI);
  const c=Math.cos(yaw),s=Math.sin(yaw),pose=p.vegetationPose;
  const coeff=vegetationCoefficients('pine',{vegetationPose:pose,variation:p.variation,
    trunkExtension:(p.trunkExtension??0)/scale[1]},yaw);
  const embed=pose?.embed??0,n=pose?.normal??{x:0,y:0,z:1};
  const origin=[p.x-n.x*embed,p.y-n.y*embed,p.z-n.z*embed];
  const transform={copy({x,y,z}){return this.set(x,y,z);},set(x,y,z){
    return [origin[0]+c*x*scale[0]+s*z*scale[2],origin[1]+c*z*scale[2]-s*x*scale[0],origin[2]+y*scale[1]];
  }};
  return [pineTrunk,...pineBranches].map((line,index)=>line.map(([x,y,z,r],i)=>{
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const length=Math.hypot(dx,dy,dz),lateral=Math.hypot(dx,dz);
    const u=lateral?[dz/lateral,0,-dx/lateral]:[1,0,0];
    const v=[(dy*u[2]-dz*u[1])/length,(dz*u[0]-dx*u[2])/length,(dx*u[1]-dy*u[0])/length];
    const sides=index===0?6:4;
    return Array.from({length:sides},(_,j)=>{
      const angle=j*2*Math.PI/sides,k=r*Math.cos(angle),m=r*Math.sin(angle);
      return deformVegetationPoint({x:x+u[0]*k+v[0]*m,y:y+v[1]*m,z:z+u[2]*k+v[2]*m},coeff,transform);
    });
  }));
}

export function sceneryHulls(p,prop,grid){
  if(prop.physical?.shape==='pine')return pineRings(p,grid);
  if(p.projectileHull){
    const {base,top}=p.projectileHull;
    return [[base.map(q=>[q.x,q.y,q.z]),top.map(q=>[q.x,q.y,q.z])]];
  }
  const model=p.visual?.act1Model,scale=p.scale??1;
  const height=model?.solid?model.solid[2]*model.scale:(prop.physical?.height??1.5)*scale;
  const {x,y,z,radius:r}=p;
  const outlines=p.foundations?.map(ring=>ring.map(q=>[q.x,q.y,z-.09]))??
    [Array.from({length:8},(_,i)=>[x+r*Math.cos(i*Math.PI/4),y+r*Math.sin(i*Math.PI/4),z-.09])];
  return outlines.map(outline=>{
    const winding=outline.reduce((sum,[a,b],i)=>{
      const [c,d]=outline[(i+1)%outline.length];
      return sum+(a-x)*(d-y)-(b-y)*(c-x);
    },0);
    const base=winding<0?outline.toReversed():outline;
    return [base,base.map(([x,y])=>[x,y,z+height])];
  });
}
