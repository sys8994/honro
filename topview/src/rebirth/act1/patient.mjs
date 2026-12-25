// Whoever is carried on the litter: a villager's own body laid on its back once and for
// all, both hands on the belly, one shin in splints, and the quilt that settled over it.
import {THREE,cloneSkeleton} from '../../../characters/world-api.mjs';
import {pack,reach} from './folk.mjs';

const {lerp,clamp,smoothstep:smooth}=THREE.MathUtils;
const undyed=[.62,.57,.47],faded=[.140,.158,.182],dun=[.255,.215,.160],linen=[.74,.70,.61],stick=[.20,.125,.065];
// Standing: x left, y up, z forward. On the litter (long axis z, head at the front): x right, y up, z towards the head.
const BED=.285,BACK=.135,FEET=-.80;
const laid=(x,y,z,out)=>out.set(-x,z+BACK+BED,y+FEET);

function lieDown(scene){
  const bone=name=>scene.getObjectByName(name),down=new THREE.Vector3(),out=new THREE.Vector3();
  bone('hips').quaternion.identity();bone('core').quaternion.identity();
  bone('head').rotation.set(.20,.34,.05);
  for(const s of [-1,1]){
    const L=s>0?'L':'R';
    // One hand over the other, elbows out on the poles.
    reach(bone('arm'+L),bone('fore'+L),down.set(s*(s>0?-.02:.035),s>0?.105:.075,s>0?.185:.150),out.set(s,-.35,-.30),.277,.262,1);
    bone('hand'+L)?.rotation.set(-.12,0,s*-.55);
    // The sound knee is drawn up a little; the other leg cannot bend.
    bone('thigh'+L).rotation.set(s>0?-.34:-.02,0,s*.05);bone('shin'+L).rotation.set(s>0?.60:.02,0,0);bone('boot'+L).rotation.set(s>0?-.05:.30,0,s*.30);
  }
  scene.updateMatrixWorld(true);
}

// The skinned body as it lies, in the litter's own space.
function bake(mesh){
  const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),joint=g.getAttribute('skinIndex'),weight=g.getAttribute('skinWeight');
  const bones=mesh.skeleton.bones.map((b,i)=>new THREE.Matrix4().multiplyMatrices(b.matrixWorld,mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix));
  const at=new Float32Array(p.count*3),normal=new Float32Array(p.count*3),v=new THREE.Vector3(),w=new THREE.Vector3(),q=new THREE.Vector3(),sum=new THREE.Vector3(),turned=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);w.fromBufferAttribute(n,i);sum.set(0,0,0);turned.set(0,0,0);
    for(let k=0;k<4;k++){const s=weight.getComponent(i,k);if(!s)continue;const m=bones[joint.getComponent(i,k)];sum.addScaledVector(q.copy(v).applyMatrix4(m),s);turned.addScaledVector(q.copy(w).transformDirection(m),s);}
    laid(sum.x,sum.y,sum.z,q).toArray(at,i*3);normal.set([-turned.x,turned.z,turned.y],i*3);
  }
  const out=new THREE.BufferGeometry();
  out.setAttribute('position',new THREE.BufferAttribute(at,3));out.setAttribute('normal',new THREE.BufferAttribute(normal,3));
  for(const name of ['uv','color'])if(g.getAttribute(name))out.setAttribute(name,g.getAttribute(name));
  out.setIndex(g.index);
  return out;
}

const X0=-.50,X1=.50,Z0=-.52,Z1=.15,NX=40,NZ=28;
function quilt(body){
  const step=[(X1-X0)/NX,(Z1-Z0)/NZ],h=new Float32Array((NX+1)*(NZ+1)),id=(i,j)=>j*(NX+1)+i;
  // What it lies on: the bed between two poles, then the body.
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=Math.abs(X0+i*step[0]);h[id(i,j)]=x<.35?BED:x<.44?.355:.355-(x-.44)*2.2;}
  const p=body.getAttribute('position'),order=body.index.array,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(let k=0;k<order.length;k+=3){
    a.fromBufferAttribute(p,order[k]);b.fromBufferAttribute(p,order[k+1]);c.fromBufferAttribute(p,order[k+2]);
    if(Math.min(a.z,b.z,c.z)>Z1+.02)continue;
    const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(den)<1e-9)continue;
    const box=[Math.min(a.x,b.x,c.x),Math.max(a.x,b.x,c.x),Math.min(a.z,b.z,c.z),Math.max(a.z,b.z,c.z)];
    for(let i=Math.max(0,Math.ceil((box[0]-X0)/step[0]));i<=Math.min(NX,Math.floor((box[1]-X0)/step[0]));i++)
      for(let j=Math.max(0,Math.ceil((box[2]-Z0)/step[1]));j<=Math.min(NZ,Math.floor((box[3]-Z0)/step[1]));j++){
        const x=X0+i*step[0],z=Z0+j*step[1],u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/den,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/den;
        if(u>=0&&v>=0&&u+v<=1)h[id(i,j)]=Math.max(h[id(i,j)],u*a.y+v*b.y+(1-u-v)*c.y);
      }
  }
  // Cotton wadding: it bridges what it lies on, it never follows it closely.
  const rest=h.map(v=>v+.022);let now=rest.slice();
  for(let k=0;k<70;k++){const next=now.slice();for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
    const near=[now[id(Math.max(0,i-1),j)],now[id(Math.min(NX,i+1),j)],now[id(i,Math.max(0,j-1))],now[id(i,Math.min(NZ,j+1))]];
    next[id(i,j)]=Math.max(rest[id(i,j)],(near[0]+near[1]+near[2]+near[3])/4-.0016);}now=next;}
  const at=[],uv=[],color=[],index=[];
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
    const x=X0+i*step[0],z=Z0+j*step[1],edge=Math.min(1,Math.min(i,NX-i,j,NZ-j)/1.6);
    const seam=Math.pow(Math.abs(Math.sin(z*Math.PI/.112)),.6),ruck=.010*Math.sin(x*23+z*9+2*Math.sin(z*7))*smooth(Math.abs(x),.08,.30);
    at.push(x+.012*Math.sin(z*17),now[id(i,j)]+edge*(.014*seam+ruck)-(1-edge)*.020,z+.016*Math.sin(x*9+1));
    // A white collar, then patches of whatever was left over.
    const patch=Math.sin(Math.floor((x+.5)/.25)*4.1+Math.floor((z+.52)/.225)*2.7),top=z>Z1-.115,tone=top?undyed:patch>.55?dun:patch<-.62?[.180,.118,.095]:faded,worn=.86+.20*seam+.08*Math.sin(x*41+z*37);
    uv.push(.5,.96);color.push(...tone.map(v=>v*worn));
  }
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=id(i,j);index.push(k,k+NX+1,k+1,k+1,k+NX+1,k+NX+2);}
  const g=new THREE.BufferGeometry();
  for(const [name,data,size] of [['position',at,3],['uv',uv,2],['color',color,3]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
  g.setIndex(index);g.computeVertexNormals();
  return g;
}

// Linen round the brow and the broken shin, and two sticks to hold it straight.
function dressings(){
  const ring=(r,w,at,turn,size=[1,1,1])=>({g:new THREE.CylinderGeometry(r,r*1.02,w,18,1,true),at,turn,size,of:linen}),rows=[];
  const flat=[Math.PI/2,0,0];
  for(let k=0;k<5;k++)rows.push(ring(.066-.003*k,.052,[.105+.004*k,BED+.105-.004*k,-.47-.046*k],[Math.PI/2+.05*(k%2?1:-1),0,.06*k]));
  for(const [x,y] of [[.175,.105],[.04,.10]])rows.push({g:new THREE.CylinderGeometry(.011,.013,.46,7),at:[x,BED+y,-.545],turn:[Math.PI/2,0,x*.2],of:stick});
  for(const z of [-.40,-.62])rows.push({g:new THREE.TorusGeometry(.082,.0085,6,20),at:[.107,BED+.10,z],turn:[.06,0,0],size:[1,.86,1],of:dun});
  return pack(...rows.map(row=>({...row,turn:row.turn??flat})));
}
function browBand(head){
  // Wrapped where the hat used to sit.
  const g=pack({g:new THREE.CylinderGeometry(.119,.124,.052,22,1,true),at:[0,.158,.004],turn:[.12,0,.05],size:[.93,1,1.05],of:linen},{g:new THREE.CylinderGeometry(.121,.123,.036,22,1,true),at:[0,.183,-.002],turn:[-.10,0,-.08],size:[.93,1,1.03],of:linen});
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),v=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(head.matrixWorld);laid(v.x,v.y,v.z,q);p.setXYZ(i,q.x,q.y,q.z);v.fromBufferAttribute(n,i).transformDirection(head.matrixWorld);n.setXYZ(i,-v.x,v.z,v.y);}
  return g;
}

let shared=null;
/** `model`: a dressed villager from the actor library. One body, kept for the whole session. */
export function createPatient(model){
  if(shared?.model!==model){
    const scene=cloneSkeleton(model.scene);let skin;scene.traverse(o=>{if(o.isSkinnedMesh)skin??=o;});
    lieDown(scene);
    const body=bake(skin);
    shared={model,material:skin.material,parts:[body,quilt(body),dressings(),browBand(scene.getObjectByName('head'))]};
  }
  const group=new THREE.Group();group.name='litter-patient';
  for(const g of shared.parts){const mesh=new THREE.Mesh(g,shared.material);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
  /** Breath, at the pace of somebody asleep and in pain. */
  group.userData.breathe=time=>{const t=time*1.45,swell=.5+.5*Math.sin(t+.35*Math.sin(t));group.scale.y=1+.018*swell;group.position.y=-BED*.018*swell;};
  return group;
}
