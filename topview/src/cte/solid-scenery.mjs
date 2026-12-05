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
const guardtree=[
  [[0,0,0,.75],[0,1,0,.53],[-.12,2.7,.13,.37],[.27,4.7,.29,.26],[.90,6.06,.58,.055]],
  [[.23,.94,.05,.34],[1.25,.35,.09,.22],[2.33,.10,.08,.02]],
  [[.20,.88,.25,.29],[.67,.3,.74,.13],[.85,.09,1.13,.02]],
  [[-.14,.92,.27,.29],[-.34,.32,1.07,.18],[-.36,.09,1.50,.02]],
  [[-.21,1.06,.02,.36],[-1.20,.38,.11,.22],[-2.04,.10,.13,.02]],
  [[-.18,.87,-.16,.29],[-.65,.33,-.48,.17],[-1.00,.09,-.8,.02]],
  [[.02,.92,-.27,.29],[.08,.35,-.78,.15],[.05,.09,-1.20,.02]],
  [[.20,.90,-.20,.27],[.68,.32,-.60,.17],[1.16,.09,-1.10,.02]],
  [[-.27,2.17,.15,.34],[-1.65,3.45,-.16,.22],[-2.77,4.52,-.32,.12],[-3.40,4.94,-.27,.03]],
  [[-.02,2.30,.06,.32],[1.12,3.63,-.48,.20],[2.13,5.19,-.95,.12],[2.82,5.64,-1.06,.03]],
  [[-.08,2.57,.14,.31],[1.13,3.45,.99,.19],[1.95,4.22,1.62,.12],[2.52,4.59,2.03,.03]],
  [[-.21,2.97,-.11,.31],[-.80,3.87,-1.31,.21],[-1.20,4.90,-2.35,.12],[-1.41,5.24,-2.88,.03]],
  [[-.13,2.88,.24,.29],[-.80,3.61,.84,.20],[-1.30,4.25,1.43,.12],[-1.79,4.64,1.96,.03]],
];

export function sceneryMaterial(prop){
  if(!prop)return null;
  return prop.physical?.material??(prop.movement||prop.projectile?'wood':null);
}

function treeRings(p,grid,isPine){
  const model=p.visual?.act1Model;
  const size=isPine?pineModelScale(p.visual.height):p.visual.width/187*.56;
  const scale=model?model.axes.map(axis=>axis*model.scale):Array(3).fill(size);
  const yaw=p.rotation??(((p.x-grid.origin[0])*11.388+(p.y-grid.origin[1])*7.347)/grid.cellMeters)%(2*Math.PI);
  const c=Math.cos(yaw),s=Math.sin(yaw),pose=p.vegetationPose;
  const coeff=vegetationCoefficients('pine',{vegetationPose:pose,variation:p.variation,
    trunkExtension:(p.trunkExtension??0)/scale[1]},yaw);
  const embed=pose?.embed??0,n=pose?.normal??{x:0,y:0,z:1};
  const origin=[p.x-n.x*embed,p.y-n.y*embed,p.z-n.z*embed];
  const transform={copy({x,y,z}){return this.set(x,y,z);},set(x,y,z){
    return [origin[0]+c*x*scale[0]+s*z*scale[2],origin[1]+c*z*scale[2]-s*x*scale[0],origin[2]+y*scale[1]];
  }};
  return (isPine?[pineTrunk,...pineBranches]:guardtree).map((line,index)=>line.map(([x,y,z,r],i)=>{
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const length=Math.hypot(dx,dy,dz),lateral=Math.hypot(dx,dz);
    const u=lateral?[dz/lateral,0,-dx/lateral]:[1,0,0];
    const v=[(dy*u[2]-dz*u[1])/length,(dz*u[0]-dx*u[2])/length,(dx*u[1]-dy*u[0])/length];
    const sides=index===0?6:4;
    return Array.from({length:sides},(_,j)=>{
      const angle=j*2*Math.PI/sides,k=r*Math.cos(angle),m=r*Math.sin(angle);
      const q={x:x+u[0]*k+v[0]*m,y:y+v[1]*m,z:z+u[2]*k+v[2]*m};
      return isPine?deformVegetationPoint(q,coeff,transform):transform.copy(q);
    });
  }));
}

export function sceneryHulls(p,prop,grid){
  if(prop.physical?.shape==='pine'||prop.physical?.shape==='guardtree')return treeRings(p,grid,prop.physical.shape==='pine');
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
