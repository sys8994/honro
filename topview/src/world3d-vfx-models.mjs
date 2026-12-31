import {THREE,GLTFLoader} from '../characters/world-api.mjs';
import {displayScale,gourdMouth} from './world3d-vfx-scale.mjs';

// Colour and local flame/frost silhouettes adapted from ART-5, 77f4a8b8e,
// topview/src/world3d-emission.mjs. The source's impact demo is not used here.
const colors={
  fire:[0xe05925,0xffc35e], frost:[0x69a1c1,0xc0e7ef], storm:[0x6295f9,0xc0e7ff]
};
const piece=(geometry,material,tint=false,role='surface')=>({geometry,material,tint,role});
const glow=(color,emissive,strength)=>new THREE.MeshStandardMaterial({
  color,emissive,emissiveIntensity:strength,roughness:.83,metalness:0
});
function flightFlame(refined){
  if(!refined){
    const profile=[[0,0],[.105,.09],[.134,.31],[.067,.61],[0,1]];
    const flame=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),7).scale(.79,.32,.79);
    return piece(flame,glow(0xb85838,colors.fire[0],.82),false,'none');
  }
  // An open pair of tapering flame folds reuses the ART-Q flight palette.
  const tongue=new THREE.BufferGeometry();
  const positions=[],rgba=[];
  const rows=[[.014,0,0],[.079,.052,.012],[.057,.122,-.011],[.029,.221,-.045],[.003,.328,-.067]];
  const colors3=[new THREE.Color(0xe34119),new THREE.Color(0xffcb79),new THREE.Color(0xffefd1)];
  const layers=(a,b)=>{
    for(let i=1;i<rows.length;i++){
      const emit=(row,j)=>{
        const [w,y,z]=rows[row], q=colors3[j===0?row<=2?2:1:row<3?1:0];
        positions.push(a*w*j + y*.17,y,b*w*j+z);
        rgba.push(q.r,q.g,q.b,j===0?[.18,.65,.53,.38,0][row]:[0,.13,.16,.09,0][row]);
      };
      for(const k of [-1,0]){
        emit(i-1,k);emit(i-1,k+1);emit(i,k+1);
        emit(i-1,k);emit(i,k+1);emit(i,k);
      }
    }
  };
  layers(1,0);layers(.31,.80);
  tongue.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  tongue.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
  const flameMaterial=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,forceSinglePass:true,blending:THREE.AdditiveBlending,toneMapped:false});
  return piece(tongue,flameMaterial,false,'none');
}

export function elementalModels(refined){
  // Keep the ART-5 four-sided frost shard and its original shared batch.
  const shard=new THREE.ConeGeometry(.064,.19,4).translate(0,.015,0);
  const ember=new THREE.OctahedronGeometry(.042,0);
  const metal=new THREE.OctahedronGeometry(.058,0).scale(.62,1.55,.51);
  // A lump of coal the size of a fist: charred faces, the fire only in some of them.
  const coal=new THREE.IcosahedronGeometry(.135,0).toNonIndexed().scale(1,.86,.93),heat=new THREE.Color();
  const paint=[],faces=[0xffc06a,0x3a1a12,0xe0692c,0x4b2016,0x2a1512,0xf08a3c,0x35180f];
  for(let i=0;i<coal.attributes.position.count;i++){heat.setHex(faces[Math.floor(i/3)*3%7]).toArray(paint,i*3);}
  coal.setAttribute('color',new THREE.Float32BufferAttribute(paint,3));
  // The weight at the end of the bell keeper's cord.
  const plumb=new THREE.LatheGeometry([[0,.13],[.022,.12],[.026,.075],[.052,.02],[.056,-.045],[.040,-.075],[0,-.08]]
    .map(([r,y])=>new THREE.Vector2(r,y)).reverse(),8);
  return {
    flame:[flightFlame(refined)],
    coal:[piece(coal,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),false,'none')],
    plumb:[piece(plumb,new THREE.MeshStandardMaterial({color:0x2c2621,roughness:.62,metalness:.35}))],
    ember:[piece(ember,glow(0xd38541,colors.fire[1],.62),false,'none')],
    frost:[piece(shard,glow(0xa8c2ca,colors.frost[1],.70))],
    fragment:[piece(metal,new THREE.MeshStandardMaterial({color:0xeee0c9,roughness:.69}),true)]
  };
}
let collection;
export function loadFlightModels(){
  collection??=new GLTFLoader().loadAsync(new URL('../assets/projectiles/vfx1/projectiles.glb',import.meta.url).href).then(gltf=>{
    const models={};
    for(const node of gltf.scene.children){
      const parts=[];
      node.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const material=mesh.material;
        if(material.transparent){material.depthWrite=false;material.forceSinglePass=true;}
        parts.push(piece(mesh.geometry,material,node.name==='charm'||material.name==='Dyed binding',node.userData.shadowRole??'surface'));
      });
      models[node.name]=parts;
    }
    return models;
  }).catch(error=>{collection=undefined;throw error;});
  return collection;
}

const up=new THREE.Vector3(0,1,0), forward=new THREE.Vector3();
const axis=new THREE.Vector3(), vector=new THREE.Vector3(), inverse=new THREE.Vector3();
const rotation=new THREE.Quaternion();
const socket=new THREE.Vector3(...gourdMouth);
const place=(q,out)=>out.set(q.x,q.z,q.y);
const tint=new THREE.Color();
const salt=(id,n)=>Math.sin(id*17.873+n*36.79);
export function gourdPose(id,life,quaternion){
  axis.set(.79+salt(id,0)*.19,.36+salt(id,1)*.24,.42+salt(id,2)*.24).normalize();
  quaternion.setFromAxisAngle(axis,life*(8.8+salt(id,3)*2.35)+id*1.761);
}
export function drawFlightElement(draw,kind,row,live,reduced){
  const {head,points,id,profile}=row,pose=draw.emissionPose;
  const emit=(asset,at,d,s)=>{
    pose.position.copy(at);
    pose.quaternion.setFromUnitVectors(up,d.normalize());
    pose.scale.setScalar(s*(profile.size??1));pose.updateMatrix();draw.models[asset].add(pose.matrix,tint);
  };
  const socketAt=q=>{
    if(profile.kind==='coal')return place(q,vector);
    gourdPose(id,q.t,rotation);
    return vector.copy(socket).multiplyScalar(draw.refined?displayScale.gourd:1).applyQuaternion(rotation).add(place(q,forward));
  };
  if(live){
    const start=socketAt(head);
    if(kind==='fire'){
      // The live flame flows opposite the path. Its base stays on the tumbling neck.
      const prev=points.at(-1),d=inverse.set(prev.x-head.x,prev.z-head.z,prev.y-head.y);
      if(d.lengthSq()<1e-6)d.copy(up);
      const pulse=reduced?1:.92+.25*Math.sin(head.t*34+id);
      emit('flame',start,d,pulse);
      if(!reduced)emit('flame',start,d.addScaledVector(up,.48),.64*pulse);
    }else if(kind==='frost'){
      const d=inverse.copy(up).applyQuaternion(rotation);
      emit('frost',start,d,reduced?1:1.04+.19*Math.sin(head.t*24+id));
      if(!reduced)emit('frost',start,d.addScaledVector(forward.set(.63,.02,.31),1),.72);
    }
  }
  if(kind==='wind'){
    // 병 주위를 감는 두 가닥의 바람. 지나온 길을 따라 넓어지며 풀린다.
    for(const turn of [0,Math.PI]){
      let prev=null;
      for(let i=points.length;i>=0;i--){
        const p=i===points.length?head:points[i],age=head.t-p.t+row.fading;
        if(age>profile.tau)break;
        const k=1-age/profile.tau,a=(reduced?0:p.t*17)+turn,r=(.10+.55*age)*(profile.size??1);
        const at={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r,z:p.z+Math.sin(a+.8)*r*.7};
        if(prev){draw.color.setHex(0xd6dfd8).multiplyScalar(.10+.55*k*k);draw.segment(prev,at);}
        prev=at;
      }
    }
    return;
  }
  if(reduced&&kind!=='storm')return;
  let last=Infinity,drawn=0;
  for(let i=points.length-1;i>=0&&drawn<(kind==='storm'?4:9);i--){
    const p=points[i],age=head.t-p.t+row.fading;
    if(age>profile.tau)break;
    if(last-p.t<Math.max(kind==='storm'?.07:.055,profile.rank>1?profile.tau/(kind==='storm'?5:10):0))continue;
    last=p.t;drawn++;
    const k=1-age/profile.tau,birth=socketAt(p),phase=i+id*.69;
    const dx=Math.sin(phase*2.7),dz=Math.sin(phase*3.53);
    if(kind==='storm'){
      // Short, locally branching ART-5 arcs; each starts from a mouth socket sample.
      if(!live||age>.19||Math.sin(phase*4+head.t*37)<-.49)continue;
      const a={x:birth.x,y:birth.z,z:birth.y};
      const strength=profile.size??1;
      const bend={x:a.x+dx*.13*strength,y:a.y+dz*.13*strength,z:a.z+.11*Math.sin(phase+1)*strength};
      const b={x:bend.x+dx*.13*strength,y:bend.y-dz*.06*strength,z:bend.z+.08*strength};
      draw.color.setHex(colors.storm[1]).multiplyScalar(.84);
      draw.segment(a,bend);draw.segment(bend,b);
      draw.color.setHex(colors.storm[0]).multiplyScalar(.62);
      draw.segment(bend,{x:bend.x-dz*.10,y:bend.y+dx*.12,z:bend.z-.10});
    }else if(kind==='fire'){
      birth.x+=dx*age*.42;birth.z+=dz*age*.46;birth.y+=age*.56;
      emit('ember',birth,inverse.set(dx,.75,dz),(.51+.45*Math.abs(dx))*Math.sqrt(k));
    }else{
      birth.x+=dx*age*.35;birth.z+=dz*age*.45;birth.y-=age*.33;
      emit('frost',birth,inverse.set(dx,.8,dz),(.34+.52*Math.abs(dz))*k);
    }
  }
}
