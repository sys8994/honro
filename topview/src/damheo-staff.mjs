import {THREE} from '../characters/world-api.mjs';

// Damheo's staff, rebuilt at load over the GLB's skinned staff meshes.
//
// The GLB staff ended in a two-prong fork that read as a slingshot in the
// first-person lens. The shaft keeps its old line, grip and foot; the head is
// one natural branch that curls over into a loose coil, the way an old
// goosefoot staff dries, with the release socket (StaffFork) at the coil's
// eye. A few turns of faded cord bind the neck below it.
// Every vertex is bound fully to `Held`, so sockets, contacts and motion are
// the GLB's own. Coordinates are Held-local metres (+Y along the shaft).

export const staffShaftLine=[
  [-.024,-.935,-.034,.0115],[-.045,-.70,-.025,.0135],[-.034,-.41,-.017,.0145],[-.040,-.24,-.008,.015],
  [-.020,-.105,-.002,.0152],[0,0,0,.0155],[-.012,.155,-.011,.0152],[.016,.273,-.008,.015],
  [.034,.375,-.007,.0165],[.040,.415,-.006,.0175],[.043,.455,-.005,.0158],
];
const shaftLine=staffShaftLine;
// The release socket (StaffFork) sits at .096,.49,-.003: the coil turns about it.
const eye=[.101,.492,-.004];
/** The coil's centre line, Held-local [x,y,z,radius] (signature-arms grain). */
export function staffCoilLine(){return coil();}
function coil(){
  const out=[],turn=1.55*Math.PI,steps=30;
  for(let i=1;i<=steps;i++){
    const t=i/steps,angle=Math.PI-t*turn;
    const radius=.056*(1-.60*Math.pow(t,1.2));
    const wobble=.005*Math.sin(t*9.3);
    // Two knots where side shoots were once broken off.
    const knot=1+.32*Math.exp(-(((t-.22)/.07)**2))+.22*Math.exp(-(((t-.62)/.06)**2));
    out.push([eye[0]+Math.cos(angle)*radius,eye[1]+.003+Math.sin(angle)*radius*1.04,eye[2]+wobble-.004*t,
      (.0158-.0074*Math.pow(t,1.1))*knot]);
  }
  return out;
}

const bark=[.105,.050,.022],worn=[.140,.076,.038],cord=[.050,.018,.013];

function sweep(points,ring,colorAt,out){
  const pts=points.map(p=>new THREE.Vector3(p[0],p[1],p[2]));
  const base=out.position.length/3;
  let normal=new THREE.Vector3(0,0,1);
  const tangent=new THREE.Vector3(),side=new THREE.Vector3(),up=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<pts.length;i++){
    tangent.subVectors(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]).normalize();
    side.crossVectors(tangent,normal).normalize();
    if(side.lengthSq()<1e-6)side.set(1,0,0);
    normal.crossVectors(side,tangent).normalize();
    const radius=points[i][3],color=colorAt(i/(pts.length-1));
    for(let k=0;k<ring;k++){
      const a=k/ring*Math.PI*2;
      // A little bark irregularity keeps the silhouette from reading turned.
      const r=radius*(1+.11*Math.sin(a*3+i*1.7)+.05*Math.sin(a*5-i*2.3));
      n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(normal,Math.sin(a));
      up.copy(pts[i]).addScaledVector(n,r);
      out.position.push(up.x,up.y,up.z);out.normal.push(n.x,n.y,n.z);
      const shade=.88+.12*Math.sin(a*2+i);
      out.color.push(color[0]*shade,color[1]*shade,color[2]*shade);
    }
  }
  for(let i=0;i<pts.length-1;i++)for(let k=0;k<ring;k++){
    const a=base+i*ring+k,b=base+i*ring+(k+1)%ring,c=a+ring,d=b+ring;
    out.index.push(a,c,b,b,c,d);
  }
  // Close both ends.
  for(const [at,dir] of [[0,-1],[pts.length-1,1]]){
    tangent.subVectors(pts[Math.min(at+1,pts.length-1)],pts[Math.max(at-1,0)]).normalize().multiplyScalar(dir);
    const cap=out.position.length/3,c=colorAt(at?1:0);
    out.position.push(pts[at].x+tangent.x*.003,pts[at].y+tangent.y*.003,pts[at].z+tangent.z*.003);
    out.normal.push(tangent.x,tangent.y,tangent.z);out.color.push(...c);
    for(let k=0;k<ring;k++){
      const a=base+at*ring+k,b=base+at*ring+(k+1)%ring;
      out.index.push(...(dir<0?[cap,a,b]:[cap,b,a]));
    }
  }
}

function staffHead(){
  const out={position:[],normal:[],color:[],index:[]};
  const line=[...shaftLine,...coil()];
  const tip=shaftLine.length-1;
  sweep(line,8,t=>{
    const along=t*(line.length-1);
    if(along<tip-2)return bark;
    const k=Math.min(1,(along-(tip-2))/6);
    return bark.map((v,i)=>v+(worn[i]-v)*k);
  },out);
  // Broken side shoots: one off the crown of the coil, one low on the head.
  sweep([[.074,.545,-.004,.0085],[.070,.558,-.008,.0068],[.066,.566,-.011,.0052]],6,()=>worn,out);
  sweep([[.038,.428,-.010,.0085],[.028,.436,-.016,.0068],[.021,.440,-.020,.0050]],6,()=>bark,out);
  return out;
}

function binding(){
  const out={position:[],normal:[],color:[],index:[]};
  // Three turns of cord just under the head.
  for(const [y,x] of [[.330,.030],[.344,.032],[.358,.034]]){
    const pts=[];
    for(let i=0;i<=12;i++){
      const a=i/12*Math.PI*2;
      pts.push([x+Math.cos(a)*.0185,y+Math.sin(a*1)*.0012,-.007+Math.sin(a)*.0185,.0034]);
    }
    sweep(pts,5,()=>cord,out);
  }
  // A short loose tail of the cord.
  sweep([[.040,.340,.010,.0024],[.046,.318,.020,.0022],[.050,.292,.026,.002]],4,()=>cord,out);
  return out;
}

function skinned(part,data){
  const held=part.skeleton.bones.findIndex(bone=>bone.name==='Held');
  if(held<0)return null;
  const toMesh=part.bindMatrixInverse.clone().multiply(part.skeleton.boneInverses[held].clone().invert());
  const geometry=new THREE.BufferGeometry();
  const count=data.position.length/3;
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.position,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(data.normal,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(data.color,3));
  const source=part.geometry.getAttribute('uv');
  if(source)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(count*2),2));
  const index=new Uint16Array(count*4),weight=new Float32Array(count*4);
  for(let i=0;i<count;i++){index[i*4]=held;weight[i*4]=1;}
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(index,4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weight,4));
  geometry.setIndex(data.index);
  geometry.applyMatrix4(toMesh);
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}

/** Replace the GLB fork with the coiled head. Idempotent per loaded scene. */
export function dressDamheoStaff(scene){
  if(scene.userData.damheoStaff)return;
  const parts={};
  scene.traverse(part=>{
    if(!part.isSkinnedMesh)return;
    if(/^Staff.*root.*fork/i.test(part.name))parts.shaft=part;
    else if(/^Staff.*branch/i.test(part.name))parts.branch=part;
  });
  if(!parts.shaft||!parts.branch)return;
  const shaft=skinned(parts.shaft,staffHead()),bound=skinned(parts.branch,binding());
  if(!shaft||!bound)return;
  parts.shaft.geometry.dispose();parts.branch.geometry.dispose();
  parts.shaft.geometry=shaft;parts.branch.geometry=bound;
  scene.userData.damheoStaff=true;
}
