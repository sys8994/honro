// Neighbours on the road. The villagers of the older chapters lend their bodies;
// clothes, what they could carry, and how they walk, crouch and sit down are here.
import {THREE} from '../../../characters/world-api.mjs';

const undyed=[.60,.54,.43],hemp=[.40,.325,.215],indigo=[.062,.080,.108],ash=[.215,.21,.20],moss=[.135,.145,.09],plum=[.185,.085,.105],clay=[.29,.15,.08],ochre=[.40,.265,.10],
  leather=[.075,.045,.025],white=[.70,.66,.57],skin=[.62,.38,.24],soot=[.02,.018,.016],wood=[.20,.12,.06];

// from: whose body · coat, hem: the cloth above and below (their own without) · load: what is carried.
export const folk={
  'folk-mother':{from:'village_woman',coat:undyed,hem:indigo,load:'baby',lean:.10},
  'folk-child':{from:'npc_child',load:'hug'},
  'folk-grandmother':{from:'village_healer',coat:hemp,hem:ash,load:'stick',lean:.34},
  'folk-daughter':{from:'yeonsil',coat:plum,hem:undyed,load:'head'},
  'folk-father':{from:'deoksu',coat:undyed,hem:hemp,load:'frame',lean:.16},
  'folk-grandfather':{from:'chilbok',coat:undyed,hem:ash,load:'stick',lean:.24},
  'folk-hurt':{from:'bokman',coat:moss,hem:hemp,back:hemp,load:'sling',lean:.12},
  'folk-carried':{from:'bokman',coat:hemp,hem:ash,load:'none'},
  'folk-aunt':{from:'village_healer',coat:indigo,hem:undyed,load:'hug'},
  // 돌당골: the three who had themselves tied, and two of those who waited behind a door.
  'folk-deoksu':{from:'deoksu',load:'none'},
  'folk-woli':{from:'village_woman',load:'none'},
  'folk-chilbok':{from:'chilbok',load:'none',lean:.10},
  'folk-wife':{from:'village_healer',coat:undyed,hem:plum,load:'none'},
  'folk-boy':{from:'npc_child',coat:hemp,hem:undyed,load:'none'},
};
export const folkSource=kind=>folk[kind]?.from;
export function folkManifest(manifest){
  for(const [kind,{from}] of Object.entries(folk))if(manifest[from])manifest[kind]??={...manifest[from]};
}

const clamp=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
const light=(r,g,b)=>.2126*r+.7152*g+.0722*b;

// The far tiers lie behind the full triangles in the same index (../../actor-lods.mjs).
function sameTriangles(g,source){
  g.setIndex(source.index);g.setDrawRange(source.drawRange.start,source.drawRange.count);
  Object.assign(g.userData,source.userData);g.boundingBox=source.boundingBox;g.boundingSphere=source.boundingSphere;
}
// What a vertex is made of comes with the model (`_PART` of tools/rebirth/folk/trim.py): 1 coat, 2 sleeve, 3 what is worn below, 8 what is worn over the coat.
function dye(mesh,{coat,hem,back}){
  const source=mesh.geometry,g=mesh.geometry=new THREE.BufferGeometry(),from=source.getAttribute('color'),parts=source.getAttribute('_part'),color=new THREE.BufferAttribute(new Float32Array(from.count*3),3);
  for(const [name,row] of Object.entries(source.attributes))g.setAttribute(name,name==='color'?color:row);
  sameTriangles(g,source);
  const cloth={1:coat,2:coat,3:hem,8:back??coat.map(v=>v*.42)},sum={},n={};
  const at=i=>parts.getX(i)*(parts.normalized?255:1)|0;
  for(let i=0;i<from.count;i++){const p=at(i);if(cloth[p]){sum[p]=(sum[p]??0)+light(from.getX(i),from.getY(i),from.getZ(i));n[p]=(n[p]??0)+1;}}
  for(let i=0;i<from.count;i++){
    const p=at(i),rgb=[from.getX(i),from.getY(i),from.getZ(i)];
    if(cloth[p]){const k=clamp(light(...rgb)/Math.max(.004,sum[p]/n[p]),.62,1.34);color.setXYZ(i,...cloth[p].map(v=>clamp(v*k,0,1)));}
    else color.setXYZ(i,...rgb);
  }
}

// What they carry takes their arms further than any clip: the arm inside the sleeve keeps clear of the cloth.
function slim(mesh){
  const source=mesh.geometry,place=source.getAttribute('position'),joint=source.getAttribute('skinIndex'),weight=source.getAttribute('skinWeight'),at=new Float32Array(place.count*3),p=new THREE.Vector3(),m=new THREE.Matrix4(),{bones,boneInverses}=mesh.skeleton;
  const g=mesh.geometry=new THREE.BufferGeometry();
  for(const [name,row] of Object.entries(source.attributes))g.setAttribute(name,row);
  sameTriangles(g,source);
  for(let i=0;i<place.count;i++){
    let best=0;for(let k=1;k<4;k++)if(weight.getComponent(i,k)>weight.getComponent(i,best))best=k;
    const j=joint.getComponent(i,best),name=bones[j].name;p.fromBufferAttribute(place,i);
    if(/^(arm|fore)[LR]$/.test(name)){
      p.applyMatrix4(m.multiplyMatrices(boneInverses[j],mesh.bindMatrix));
      const k=name.startsWith('arm')?.55:.55+.45*smooth(-p.y,.05,.15);p.x*=k;p.z*=k;p.applyMatrix4(m.invert());
    }
    p.toArray(at,i*3);
  }
  g.setAttribute('position',new THREE.BufferAttribute(at,3));
}

// One piece of luggage: plain shapes that share the wearer's own material.
export function pack(...parts){
  const position=[],normal=[],uv=[],color=[],index=[];
  for(const {g,at=[0,0,0],turn=[0,0,0],size=[1,1,1],of} of parts){
    const m=new THREE.Matrix4().compose(new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),new THREE.Vector3(...size));
    g.applyMatrix4(m);
    const first=position.length/3,p=g.getAttribute('position'),q=g.getAttribute('normal');
    for(let i=0;i<p.count;i++){
      position.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(q.getX(i),q.getY(i),q.getZ(i));uv.push(.5,.96);
      const k=.80+.24*clamp(q.getY(i)*.5+.5,0,1);color.push(...of.map(v=>v*k));
    }
    if(g.index)for(const i of g.index.array)index.push(first+i);else for(let i=0;i<p.count;i++)index.push(first+i);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(index);
  return g;
}
// 보따리: flat below, its folds gathered up to the knot.
function bundle(r,seed=0){
  const g=new THREE.SphereGeometry(r,20,14),p=g.getAttribute('position'),v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).divideScalar(r);
    const turn=Math.atan2(v.z,v.x),up=smooth(v.y,.05,1);
    const k=1+.075*Math.sin(turn*8+seed)*up*(1-smooth(v.y,.9,1))+.05*Math.sin(turn*3+seed*2)-.10*up+(v.y>.96?.10:0);
    p.setXYZ(i,v.x*k*r*1.06,Math.max(-.62,v.y)*k*r*.92,v.z*k*r);
  }
  g.computeVertexNormals();return g;
}
const ears=(r,y,of)=>[-1,1].map(s=>({g:new THREE.ConeGeometry(r*.17,r*.62,6),at:[s*r*.24,y,s*r*.05],turn:[.2*s,0,-s*1.05],size:[1,1,.55],of}));
const pole=(a,b,r,of)=>{
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),d=to.clone().sub(from),turn=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));
  return {g:new THREE.CylinderGeometry(r*.85,r,d.length(),7),at:from.add(to).multiplyScalar(.5).toArray(),turn:[turn.x,turn.y,turn.z],of};
};
// Cloth gathered lengthwise: `n` folds round a shape that stands upright, drawn in below by `gather`.
function folds(g,n,deep,gather){
  const p=g.getAttribute('position');g.computeBoundingBox();const {min,max}=g.boundingBox;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),turn=Math.atan2(z,x),low=1-(y-min.y)/(max.y-min.y);
    const k=1+deep*(Math.sin(turn*n+1.3*Math.sin(turn*2)+y*6)*.7+Math.sin(turn*3+y*17)*.3)-gather*low*low;
    p.setXYZ(i,x*k,y,z*k);
  }
  g.computeVertexNormals();return g;
}
// A folded cloth laid along the body.
const strap=(...points)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),14,.013,6);
const loads={
  // 포대기: the child lies against her back, one band round her chest.
  baby:()=>({core:pack({g:folds(new THREE.SphereGeometry(.15,40,16),13,.13,.20),at:[0,.27,-.175],size:[1.0,1.28,.78],of:clay},
    {g:new THREE.SphereGeometry(.082,14,10),at:[.045,.49,-.185],turn:[0,0,-.3],of:skin},{g:new THREE.SphereGeometry(.087,14,10,0,Math.PI*2,0,1.75),at:[.045,.50,-.195],turn:[-.5,0,-.3],of:soot},
    {g:new THREE.TorusGeometry(.17,.026,8,26),at:[0,.315,.004],turn:[Math.PI/2-.1,0,0],size:[1.05,1.02,1.7],of:clay})}),
  head:()=>({bundle:pack({g:new THREE.TorusGeometry(.062,.024,8,16),at:[0,-.143,.005],turn:[Math.PI/2,0,0],of:hemp},{g:bundle(.205,1),of:indigo},...ears(.205,.20,indigo))}),
  hug:()=>({core:pack({g:bundle(.135,2),at:[0,.20,.225],turn:[.35,0,.12],of:ochre},...ears(.135,.335,ochre).map(e=>({...e,at:[e.at[0],e.at[1],.262]})))}),
  // 지게: bedding, and the pot nobody leaves behind.
  frame:()=>({core:pack(pole([.17,-.50,-.17],[.085,.60,-.25],.019,wood),pole([-.17,-.50,-.17],[-.085,.60,-.25],.019,wood),pole([.15,-.10,-.19],[.15,.0,-.55],.015,wood),pole([-.15,-.10,-.19],[-.15,.0,-.55],.015,wood),
    pole([-.16,-.30,-.185],[.16,-.30,-.185],.014,wood),pole([-.12,.30,-.225],[.12,.30,-.225],.014,wood),
    {g:folds(new THREE.CapsuleGeometry(.155,.27,6,30,8),7,.10,0),at:[0,.15,-.40],turn:[0,0,Math.PI/2],size:[.98,1,1.02],of:white},{g:folds(new THREE.CapsuleGeometry(.125,.24,6,30,8),6,.10,0),at:[0,.40,-.395],turn:[0,0,Math.PI/2],of:indigo},
    {g:new THREE.SphereGeometry(.125,14,10),at:[.03,.60,-.38],size:[1,.72,1],of:soot},{g:new THREE.TorusGeometry(.118,.014,6,18),at:[.03,.625,-.38],turn:[Math.PI/2,0,0],of:soot},
    ...[-.12,.12].map(x=>({g:new THREE.TorusGeometry(.215,.009,5,22),at:[x,.25,-.40],turn:[0,Math.PI/2,0],size:[.92,1.32,1],of:hemp})))}),
  stick:()=>({stick:pack(pole([0,-.98,0],[.012,.32,.006],.0135,wood),{g:new THREE.SphereGeometry(.024,8,6),at:[.012,.33,.006],of:wood})}),
  none:()=>({}),
  // One arm in a sling.
  sling:()=>({core:pack({g:strap([-.075,.535,-.03],[-.095,.47,.105],[-.085,.36,.178],[-.055,.225,.235]),of:white},{g:strap([.075,.535,-.03],[.115,.47,.095],[.165,.36,.150],[.175,.225,.170]),of:white},
    {g:new THREE.CapsuleGeometry(.056,.17,5,12),at:[.065,.195,.185],turn:[0,.30,Math.PI/2+.06],size:[1.12,1,1],of:white})}),
};

// The measures below are a grown body's, from the waist. A child's own joints say how much smaller it is.
const GROWN={arm:.277,fore:.262,leg:.382,shoulder:.458};
function measure(bone){
  const arm=bone('armL'),core=bone('core'),shoulder=arm.position.clone();
  for(let up=arm.parent;up!==core;up=up.parent)shoulder.add(up.position);
  const leg=-bone('shinL').position.y,size=leg<.3?leg/GROWN.leg:1;
  return {size,leg:size<1?leg:GROWN.leg,arm:size<1?-bone('foreL').position.y:GROWN.arm,fore:size<1?GROWN.fore*size:GROWN.fore,shoulder:size<1?shoulder.y:GROWN.shoulder};
}

/** `model` is fresh from the loader. */
export function dressFolk(model,kind){
  const look=folk[kind],{size,shoulder}=measure(name=>model.scene.getObjectByName(name));
  // Whoever places them gives the height against a grown body.
  model.scene.scale.setScalar(1/size);
  const bodies=[];model.scene.traverse(part=>{if(part.isSkinnedMesh&&/^RB_cloth/.test(part.material.name))bodies.push(part);});
  const [body]=bodies;
  if(look.coat)for(const mesh of bodies)dye(mesh,look);
  model.scene.traverse(part=>{if(part.isSkinnedMesh&&part.material.name==='RB_skin')slim(part);});
  for(const [bone,geometry] of Object.entries(loads[look.load]())){
    const piece=new THREE.Mesh(geometry,body.material);piece.name='FolkLoad-'+bone;piece.castShadow=true;
    piece.scale.setScalar(size);if(bone==='core')piece.position.y=shoulder-GROWN.shoulder*size;
    (bone==='stick'?model.scene:model.scene.getObjectByName(bone==='bundle'?'core':bone)).add(piece);
  }
  model.scene.userData.folk=look;
  return model;
}

const down=new THREE.Vector3(0,-1,0),v=Array.from({length:5},()=>new THREE.Vector3()),q=Array.from({length:4},()=>new THREE.Quaternion()),into=new THREE.Matrix4();
// Two bones that hang straight down in their bind pose reach for a point of their parent's space.
export function reach(upper,lower,target,out,a,b,weight){
  const line=v[0].copy(target).sub(upper.position),d=clamp(line.length(),.03,a+b-.001);line.normalize();
  const along=(a*a-b*b+d*d)/(2*d),bend=Math.sqrt(Math.max(0,a*a-along*along));
  const side=v[1].copy(out).addScaledVector(line,-out.dot(line)).normalize();
  const joint=v[2].copy(line).multiplyScalar(along).addScaledVector(side,bend);
  q[0].setFromUnitVectors(down,v[3].copy(joint).normalize());
  const rest=v[4].copy(line).multiplyScalar(d).sub(joint).normalize().applyQuaternion(q[1].copy(q[0]).invert());
  q[1].setFromUnitVectors(down,rest);
  upper.quaternion.slerp(q[0],weight);lower.quaternion.slerp(q[1],weight);
  return q[2].copy(q[0]).multiply(q[1]);
}
/** The same for places in the world (Vector3), once the body stands where it will be drawn. */
export function handsAt(entry,left,right,weight=1){
  entry.root.updateWorldMatrix(true,true);
  const bones=bonesOf(entry);
  for(const [side,to] of [['L',left],['R',right]])if(to&&weight>0)grasp(entry,side,bones.core.worldToLocal(at.copy(to)),weight);
  return bones;
}
/** Both hands to points of the trunk's own space, [x,y,z] in metres of a grown body (null leaves an arm be). */
export function handsTo(entry,left,right,weight=1){
  const bones=bonesOf(entry);
  for(const [side,to] of [['L',left],['R',right]])if(to&&weight>0)grasp(entry,side,own(entry,at.set(...to)),weight);
  return bones;
}
function bonesOf(entry){
  if(!entry.folkBones){entry.folkBones=Object.fromEntries(names.map(name=>[name,entry.rig.getObjectByName(name)]));entry.folkSize=measure(name=>entry.folkBones[name]);}
  return entry.folkBones;
}
// A point given in a grown body's measures, in this one's.
const own=(entry,p)=>{const {size,shoulder}=entry.folkSize;return size===1?p:p.set(p.x*size,(p.y-GROWN.shoulder)*size+shoulder,p.z*size);};
// `p` is in the trunk's space; the newer bodies have a chest between it and the arms.
function grasp(entry,side,p,weight){
  const bones=entry.folkBones,upper=bones['arm'+side],{arm,fore}=entry.folkSize;
  if(upper.parent!==bones.core){upper.parent.updateMatrix();p.applyMatrix4(up.copy(upper.parent.matrix).invert());}
  out.set(side==='L'?.75:-.75,-.55,-.35);reach(upper,bones['fore'+side],p,out,arm,fore,weight);
}
const up=new THREE.Matrix4();
const names=['hips','core','head','armL','foreL','armR','foreR','thighL','shinL','bootL','thighR','shinR','bootR'];
const at=new THREE.Vector3(),out=new THREE.Vector3(),lap=new THREE.Vector3(),flat=new THREE.Quaternion(),level=new THREE.Quaternion(),bowed=new THREE.Quaternion(),across=new THREE.Vector3(1,0,0);
const piece=(entry,name)=>(entry.folkPieces??={})[name]??=entry.rig.getObjectByName('FolkLoad-'+name)??{none:true};
const ease=(from,to,step)=>from<to?Math.min(to,from+step):Math.max(to,from-step);

/** After the clip: what the load asks of the arms, and the crouch or the seat of `state`.
 * state: 'halt' crouches where it stands, 'down' and 'safe' sit; `rise` is the height of the seat. */
export function poseFolk(entry,{state,rise=0,seconds,step=0,stride=null}){
  const bones=bonesOf(entry),{size,leg:bone}=entry.folkSize;
  const look=entry.folkLook??=entry.model.scene.userData.folk,now=entry.folk??={crouch:state==='halt'?1:0,sit:state==='safe'||state==='down'?1:0,at:seconds};
  const dt=clamp(seconds-now.at,0,.1);now.at=seconds;
  now.crouch=ease(now.crouch,state==='halt'?1:0,dt*4.2);now.sit=ease(now.sit,state==='safe'||state==='down'?1:0,dt*1.5);
  const {hips,core,head}=bones,crouch=smooth(now.crouch,0,1)*(1-now.sit),sit=smooth(now.sit,0,1),low=Math.max(crouch,sit);
  const skirt=look.from.startsWith('village')||look.from==='yeonsil',phase=(entry.stagger??0)*6.283,breath=Math.sin(seconds*1.7+phase);
  if(low>0){
    // The hips go down, the soles stay on the ground.
    const seat=.155+rise,to=crouch>=sit?.40+.012*breath:seat;
    // A skirt is tied high, so its wearer bows from the hips.
    hips.quaternion.slerp(skirt?flat.setFromAxisAngle(across,.40*crouch):flat.identity(),low);bowed.copy(hips.quaternion).invert();
    hips.position.set(hips.position.x*(1-low),THREE.MathUtils.lerp(hips.position.y,to*size,low),THREE.MathUtils.lerp(hips.position.z,(crouch>=sit?-.10:-.05)*size,low));
    for(const s of [-1,1]){
      const L=s>0?'L':'R',upper=bones['thigh'+L],lower=bones['shin'+L],boot=bones['boot'+L];
      const x=s*(crouch>=sit?.11:.13+.04*Math.sin(phase*3)),z=crouch>=sit?(s>0?.16:-.06):.36+rise*.30+s*.03;
      at.set(x,.076,z).multiplyScalar(size).sub(hips.position).applyQuaternion(bowed);out.set(s*.22,.35,1).applyQuaternion(bowed);
      const leg=reach(upper,lower,at,out,bone,bone,low);
      boot.quaternion.slerp(level.copy(hips.quaternion).multiply(leg).invert(),low);
    }
  }
  const lean=(look.lean??0)*(1-low);
  if(lean){core.rotateX(lean);head.rotateX(-lean*.62);}
  if(crouch>0){core.rotateX((skirt?.16:.62)*crouch);head.rotateX(.30*crouch+.03*breath*crouch);}
  if(sit>0){core.rotateX((.20+.035*breath+(look.load==='baby'?.05*Math.sin(seconds*1.1+phase):0))*sit);head.rotateX((.16+.05*Math.sin(seconds*.31+phase))*sit);head.rotateY(.22*Math.sin(seconds*.23+phase*2)*sit);}

  hips.updateMatrix();core.updateMatrix();into.multiplyMatrices(hips.matrix,core.matrix).invert();
  const hand=(side,x,y,z,weight,inRoot=false)=>{
    at.set(x,y,z);grasp(entry,side,inRoot?at.applyMatrix4(into):own(entry,at),weight);
  };
  const free=1-Math.max(crouch,sit*.9),swing=stride===null?0:Math.sin(stride*6.283);
  switch(look.load){
    case 'baby':hand('L',.075,.13,-.215,1-crouch*.8);hand('R',-.075,.10,-.215,1-crouch*.8);break;
    case 'head':{
      // Off the head and into the lap when she goes dnow.
      const load=piece(entry,'bundle');
      load.position.set(0,.375,-.01).applyQuaternion(head.quaternion).add(head.position).lerp(lap.set(0,.13,.30),low);load.quaternion.copy(head.quaternion).slerp(flat.identity(),low);
      if(free>0)hand('R',-.165,.905,.015,free);
      hand('L',.17,.16,.27,low);hand('R',-.17,.15,.27,low);break;
    }
    case 'hug':hand('L',.10,.135,.285,1);hand('R',-.10,.155,.29,1);break;
    case 'frame':if(free>0){hand('L',.115,.30,.155,free*.94);hand('R',-.115,.28,.155,free*.94);}break;
    case 'sling':hand('L',-.045,.21,.185,1);break;
  }
  const stick=piece(entry,'stick');
  if(!stick.none){
    // Set down with every other step, held beside the knee when seated.
    const z=.27+.10*swing,y=.92+(stride===null?0:.035*Math.max(0,Math.cos(stride*6.283)));
    if(free>0)hand('R',-.225,y+.055,z-.06,free,true);
    stick.position.set(-.27-.05*low,y-(y-.40)*low*.62,z);stick.rotation.set(.05-.12*swing+.55*low,0,-.03-.2*low);
  }
  if(crouch>0&&!['hug','baby','head'].includes(look.load)){
    // Arms come up over the head.
    if(look.load!=='sling')hand('L',.075,.70,.095,crouch);hand('R',-.075,.71,.09,crouch);
  }
  if(sit>0&&!['hug','baby','head'].includes(look.load)){
    // Hands held out to the fire, or round the knees.
    const warm=(entry.stagger??0)>.45,far=.36+.02*breath;
    if(look.load!=='sling')hand('L',warm?.10:.12,warm?.20:.10,warm?far:.34,sit*.92);
    hand('R',warm?-.10:-.10,warm?.185:.085,warm?far:.35,sit*.92);
  }
}
