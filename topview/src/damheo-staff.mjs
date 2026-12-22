import {THREE} from '../characters/world-api.mjs';

// Damheo's staff, rebuilt at load over the GLB's skinned staff meshes.
//
// SIGNATURE ARMS R2 (WORLD_3D_SIGNATURE_ARMS_R2_PLAN §3): a staff cut from
// an old tree a storm once struck. The shaft keeps its old line, grip and
// foot; the head is the trunk's own crown: it thickens into a burl where a
// limb was lost, leans forward in one gentle bend and ends in an old cut,
// with one short snapped shoot standing back from the burl. No coil, no
// ring, no fork (the R1 loose coil read as a question mark). A charred seam
// left by the strike runs down from the head along the grain.
// The release socket (StaffFork, .096,.49,-.003) sits under the cut end, so
// the staff arts gather on the wood itself.
// Every vertex is bound fully to `Held`, so sockets, contacts and motion are
// the GLB's own. Coordinates are Held-local metres (+Y along the shaft).

export const staffShaftLine=[
  [-.024,-.935,-.034,.0115],[-.045,-.70,-.025,.0135],[-.034,-.41,-.017,.0145],[-.040,-.24,-.008,.015],
  [-.020,-.105,-.002,.0152],[0,0,0,.0155],[-.012,.155,-.011,.0152],[.016,.273,-.008,.015],
  [.034,.375,-.007,.0165],[.040,.415,-.006,.0175],[.043,.452,-.005,.0172],
];
const shaftLine=staffShaftLine;
// The crown: the burl, then the one limb leaning forward to its cut end.
const crown=[
  [.047,.470,-.005,.0206],[.057,.483,-.004,.0202],[.069,.492,-.004,.0172],[.083,.498,-.003,.0158],
  [.096,.503,-.003,.0150],[.108,.509,-.003,.0146],[.118,.516,-.004,.0140],[.125,.522,-.005,.0134],
];
/** The head's centre line past the shaft, Held-local [x,y,z,radius] (signature-arms grain). */
export function staffHeadLine(){return crown.map(p=>[...p]);}
// The short snapped shoot standing back from the burl, and the old stub low on the head.
// The trunk's own top snapped off above the burl: shorter and blunter than the limb.
const shoot=[[.046,.476,-.006,.0164],[.044,.492,-.007,.0146],[.043,.503,-.008,.0132]];
// Splinters standing from the snapped top.
const splinters=[
  [[.039,.501,-.012,.0042],[.037,.515,-.013,.0024],[.036,.522,-.013,.0008]],
  [[.048,.501,-.004,.0038],[.050,.510,-.003,.0019],[.051,.514,-.003,.0007]],
  [[.043,.503,-.002,.0032],[.042,.509,.000,.0014]],
];
const stub=[[.036,.398,-.010,.0080],[.027,.405,-.016,.0064],[.022,.408,-.019,.0050]];

const bark=[.105,.050,.022],worn=[.140,.076,.038],cord=[.050,.018,.013],cutWood=[.045,.034,.028];

function sweep(points,ring,colorAt,out,{shadeAt=null,cutEnd=false}={}){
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
      const shade=(.88+.12*Math.sin(a*2+i))*(shadeAt?shadeAt(pts[i],a):1);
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
    const cap=out.position.length/3,c=cutEnd&&at?cutWood:colorAt(at?1:0);
    // A sawn end stays flat and pale; other ends round off.
    const dome=cutEnd&&at?.0005:.003;
    out.position.push(pts[at].x+tangent.x*dome,pts[at].y+tangent.y*dome,pts[at].z+tangent.z*dome);
    out.normal.push(tangent.x,tangent.y,tangent.z);out.color.push(...c);
    for(let k=0;k<ring;k++){
      const a=base+at*ring+k,b=base+at*ring+(k+1)%ring;
      out.index.push(...(dir<0?[cap,a,b]:[cap,b,a]));
    }
  }
}

// The storm's seam: a narrow charred streak that winds a little as it runs
// down the grain from the crown, fading out above the grip.
function scorch(y,angle){
  // 1 at the crown, 0 a hand above the grip.
  const t=Math.max(0,Math.min(1,(y-.12)/.40));
  const centre=1.1+2.2*t+.35*Math.sin(t*17);
  let d=Math.abs(((angle-centre)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI);
  const width=.38+.22*Math.sin(t*23+1);
  return 1-.8*Math.max(0,1-d/width)*Math.min(1,t*2.5);
}

function staffHead(){
  const out={position:[],normal:[],color:[],index:[]};
  const line=[...shaftLine,...crown];
  const top=shaftLine.length-1,n=line.length-1;
  // Bark below, hand-polished grey-brown toward the crown.
  sweep(line,9,t=>{
    const along=t*n;
    if(along<top-2)return bark;
    const k=Math.min(1,(along-(top-2))/5);
    return bark.map((v,i)=>v+(worn[i]-v)*k);
  },out,{cutEnd:true,shadeAt:(p,a)=>scorch(p.y,a)});
  // The snapped top is charred through where the strike came down.
  sweep(shoot,8,()=>worn,out,{cutEnd:true,shadeAt:(p,a)=>scorch(p.y,a)*(1-.55*Math.max(0,(p.y-.485)/.018))});
  for(const s of splinters)sweep(s,4,()=>[.06,.045,.035],out);
  sweep(stub,6,()=>bark,out);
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

/** Replace the GLB fork with the storm-struck crown. Idempotent per loaded scene. */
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
