// Surface-corrected R6 basis. User parameters remain explicit and editable;
// the immutable original identity still validates and opens earlier JSON.
export const F03_R6_ID='sodan-f03-r6';
export const F03_R6_HASH='b79ba13dd414b13219742bb81d7eb1570e5b8917e8d77512fb9ee8fa6a8adc55';
import {R3_DERIVED_HASH} from './sodan-surface-r3.mjs';
export const F03_R2_ID='sodan-f03-user-r2';
export const F03_ID='sodan-f03-user-r3';
export const F03_DERIVED_HASH=R3_DERIVED_HASH;
export const F03_HASH='ac8d8ce2724e33e2bafbce4144810908ec0e16aa4bfcc42915e733685011050b';
export const F03_FACE=Object.freeze({mesh:4,primitive:2,material:3,count:4388,name:'Sodan_F03_R6_SkinInk'});
const SCALE=.17, TY=-.0434936583, TZ=1.4072604761;
const COS=Math.cos(Math.PI/60), SIN=Math.sin(Math.PI/60), EPS=1e-5;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const gauss=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const mm=x=>x/170;
const side=x=>Math.tanh(x/.035);

// Anatomical coordinates are the actual R6 donor coordinates: X lateral,
// Y negative toward the face, Z up; one unit is 170 mm. The R7 neck field
// operates in metres before glTF's Y-up conversion. Undo only that placement
// when locating features; never fit the default face or rewrite its vertices.
function faceContext(x,y,z){
  const targetY=-z,targetZ=y;
  let by=targetY,bz=targetZ;
  for(let i=0;i<12;i++){
    const w=smooth(bz,1.335,1.405);
    const dy=(COS-1)*(by+.045)-SIN*(bz-1.430)+.005;
    const dz=SIN*(by+.045)+(COS-1)*(bz-1.430)-.003;
    by=targetY-w*dy;bz=targetZ-w*dz;
  }
  const t=clamp((bz-1.335)/.070,0,1),w=t*t*(3-2*t),dw=6*t*(1-t)/.070;
  const dy=(COS-1)*(by+.045)-SIN*(bz-1.430)+.005;
  const dz=SIN*(by+.045)+(COS-1)*(bz-1.430)-.003;
  return [x/SCALE,(by-TY)/SCALE,(bz-TZ)/SCALE,
    1+w*(COS-1),-w*SIN+dy*dw,w*SIN,1+w*(COS-1)+dz*dw];
}

export function f03BindPoint(x,y,z){
  const by=TY+y*SCALE,bz=TZ+z*SCALE,w=smooth(bz,1.335,1.405);
  const dy=(COS-1)*(by+.045)-SIN*(bz-1.430)+.005;
  const dz=SIN*(by+.045)+(COS-1)*(bz-1.430)-.003;
  return [x*SCALE,bz+w*dz,-by-w*dy];
}

const front=y=>smooth(-y,.20,.40);
// Pin the neck, rear seam, ears and the upper hair contact. Every field shares
// this boundary, including derivative transport used by exported normals.
const face=(x,y,z)=>front(y)*(1-smooth(Math.abs(x),.365,.475))*
  smooth(z,-.370,-.285)*(1-smooth(z,.510,.640));
const orbital=(x,y,z)=>gauss(Math.abs(x),.205,.125)*gauss(z,.264,.067)*smooth(-y,.30,.425);
const eyebrow=(x,y,z)=>gauss(Math.abs(x),.203,.135)*gauss(z,.355,.037)*smooth(-y,.29,.42);
const cheek=(x,y,z)=>gauss(Math.abs(x),.280,.120)*gauss(z,.070,.145);
const lip=(x,y,z)=>gauss(x,0,.175)*gauss(z,-.109,.060)*smooth(-y,.34,.47);
const nasal=(x,y,z)=>gauss(x,0,.105)*gauss(z,.105,.125)*smooth(-y,.39,.50);
const fields=[];
function add(id,label,group,delta,detail=false){fields.push({id,label,group,delta,detail});}

add('faceWidth','얼굴 폭','face',(x,y,z)=>[x*.115,0,0]);
add('faceLength','얼굴 길이','face',(x,y,z)=>[0,0,.060*(z-.264)*(1-smooth(z,.27,.36))]);
add('malarWidth','광대 폭','face',(x,y,z)=>[side(x)*mm(4)*cheek(x,y,z),0,0]);
add('malarDepth','광대 돌출','face',(x,y,z)=>[0,-mm(3)*cheek(x,y,z),0]);
add('lowerCheek','볼살','face',(x,y,z)=>[0,-mm(4)*gauss(Math.abs(x),.255,.115)*gauss(z,-.065,.110),0]);
add('jawWidth','아래턱 폭','face',(x,y,z)=>[side(x)*mm(4)*gauss(Math.abs(x),.270,.135)*gauss(z,-.180,.100),0,0]);
add('chinWidth','턱끝 폭','face',(x,y,z)=>[x*.25*gauss(x,0,.155)*gauss(z,-.275,.070),0,0],true);
add('chinHeight','턱끝 길이','face',(x,y,z)=>[0,0,-mm(3.5)*gauss(x,0,.180)*gauss(z,-.270,.080)]);
add('chinDepth','턱끝 돌출','face',(x,y,z)=>[0,-mm(3)*gauss(x,0,.170)*gauss(z,-.265,.085),0]);
add('foreheadProjection','이마 돌출','face',(x,y,z)=>[0,-mm(4)*gauss(x,0,.310)*gauss(z,.465,.105)*smooth(z,.360,.405),0]);

add('eyeSpacing','눈 사이 간격','eye',(x,y,z)=>[side(x)*mm(2.7)*orbital(x,y,z)*smooth(Math.abs(x),.025,.080),0,0]);
add('eyeOpeningWidth','눈 가로 크기','eye',(x,y,z)=>[.31*(x-Math.sign(x)*.205)*orbital(x,y,z)*smooth(Math.abs(x),.025,.080),0,0]);
add('eyeOpeningHeight','눈 세로 개안','eye',(x,y,z)=>[0,0,.37*(z-.264)*orbital(x,y,z)]);
add('outerLid','눈꼬리 기울기','eye',(x,y,z)=>[0,0,.17*(Math.abs(x)-.205)*orbital(x,y,z)]);
add('upperLid','윗눈꺼풀 높이','eye',(x,y,z)=>[0,0,mm(1.8)*orbital(x,y,z)*gauss(z,.290,.024)],true);
add('lowerLid','아랫눈꺼풀 높이','eye',(x,y,z)=>[0,0,mm(1.4)*orbital(x,y,z)*gauss(z,.235,.023)],true);
add('eyeSocketDepth','눈 주변 깊이','eye',(x,y,z)=>[0,-mm(2.5)*orbital(x,y,z),0],true);

add('browHeight','눈썹 높이','brow',(x,y,z)=>[0,0,mm(2.8)*eyebrow(x,y,z)]);
add('browAngle','눈썹 각도','brow',(x,y,z)=>[0,0,.19*(Math.abs(x)-.200)*eyebrow(x,y,z)]);
add('browGap','눈썹 간격','brow',(x,y,z)=>[side(x)*mm(2)*eyebrow(x,y,z),0,0]);
add('glabellaTension','미간 긴장도','brow',(x,y,z)=>{
  const w=eyebrow(x,y,z)*gauss(Math.abs(x),.095,.075);
  return [-side(x)*mm(1.8)*w,-mm(.7)*w,-mm(1.6)*w];
});
add('browArch','눈썹 중앙 곡률','brow',(x,y,z)=>[0,0,mm(2)*eyebrow(x,y,z)*gauss(Math.abs(x),.225,.070)],true);

add('noseWidth','코 폭','nose',(x,y,z)=>[x*.28*nasal(x,y,z),0,0]);
add('noseBridge','콧대 돌출','nose',(x,y,z)=>[0,-mm(2.5)*gauss(x,0,.064)*gauss(z,.210,.100)*smooth(-y,.37,.49),0]);
add('noseTipDepth','코끝 돌출','nose',(x,y,z)=>[0,-mm(3)*gauss(x,0,.085)*gauss(z,.065,.060)*smooth(-y,.43,.53),0]);
add('noseLength','코 길이','nose',(x,y,z)=>[0,0,-mm(2.7)*gauss(x,0,.105)*gauss(z,.075,.090)*smooth(-y,.40,.50)]);

add('mouthWidth','입 너비','mouth',(x,y,z)=>[.28*x*lip(x,y,z),0,0]);
add('mouthDepth','입 돌출','mouth',(x,y,z)=>[0,-mm(3)*lip(x,y,z),0]);
add('mouthHeight','입 위치','mouth',(x,y,z)=>[0,0,mm(2.5)*lip(x,y,z)]);
add('mouthCorner','입꼬리 높이','mouth',(x,y,z)=>[0,0,mm(2)*gauss(Math.abs(x),.130,.050)*gauss(z,-.109,.036)*smooth(-y,.34,.47)]);
add('lipFullness','입술 두께','mouth',(x,y,z)=>[0,0,.30*(z+.109)*gauss(x,0,.170)*gauss(z,-.109,.040)*smooth(-y,.36,.48)],true);

export const F03_CONTROLS=fields.map(({delta,...c})=>({...c,min:-1,max:1,variationScale:c.detail?.35:.50,
  ...(c.detail?{subgroup:'세부 조정'}:{})}));
export const f03BasisPayload=()=>JSON.stringify({id:F03_ID,hash:F03_HASH,layout:F03_FACE,fieldVersion:1,derivedHash:F03_DERIVED_HASH,controls:F03_CONTROLS});
export const f03R6BasisPayload=()=>JSON.stringify({id:F03_R6_ID,hash:F03_R6_HASH,layout:F03_FACE,fieldVersion:1,controls:F03_CONTROLS});
export function f03Basis(basisHash){
  return {characterId:'sodan',candidateId:F03_ID,baseAssetHash:F03_HASH,sourceHash:F03_HASH,basisHash,
    height:1.60,controls:F03_CONTROLS,parts:[{role:'face'}],eye:{min:[0,0,1.44],max:[0,0,1.46]},
    f03:true,userDefault:true,v7:false,direct:true,wide:false,derivedHash:F03_DERIVED_HASH};
}
export function f03R2Basis(basisHash){return {...f03Basis(basisHash),candidateId:F03_R2_ID,derivedHash:undefined};}
export function f03R6Basis(basisHash){
  return {...f03Basis(basisHash),candidateId:F03_R6_ID,baseAssetHash:F03_R6_HASH,sourceHash:F03_R6_HASH,
    userDefault:false,legacyF03:true,derivedHash:undefined};
}

export class F03ShapeRangeError extends Error {constructor(message){super(message);this.name='F03ShapeRangeError';}}
export function makeF03Warp(parameters){
  if(!parameters||typeof parameters!=='object'||Array.isArray(parameters))throw Error('올바른 F03 조정값이 필요합니다.');
  const known=new Set(fields.map(c=>c.id));
  if(Object.keys(parameters).some(id=>!known.has(id)))throw Error('F03에서 지원하지 않는 조정값이 있습니다.');
  const weights=[];
  for(const c of fields){
    const value=parameters[c.id]??0;
    if(!Number.isFinite(value)||Math.abs(value)>1)throw Error('올바르지 않은 F03 조정값: '+c.id);
    if(value)weights.push([c,value]);
  }
  return {active:weights.length>0,weights};
}

const cache=new WeakMap();
function compiled(positions,field){
  let entry=cache.get(positions);
  if(!entry){
    const contexts=new Float64Array(positions.length/3*49);
    for(let i=0;i<positions.length;i+=3){
      const p=[positions[i],positions[i+1],positions[i+2]],v=i/3;
      contexts.set(faceContext(...p),v*49);
      for(let a=0;a<3;a++)for(let k=0;k<2;k++){
        const q=p.slice();q[a]+=(k===0?EPS:-EPS);
        contexts.set(faceContext(...q),v*49+(1+2*a+k)*7);
      }
    }
    entry={contexts,fields:new Map()};cache.set(positions,entry);
  }
  if(entry.fields.has(field.id))return entry.fields.get(field.id);
  const data=new Float64Array(positions.length*4),values=new Float64Array(21),c=entry.contexts;
  for(let i=0;i<positions.length;i+=3){
    const v=i/3,o=v*12;
    for(let k=0;k<7;k++){
      const a=v*49+k*7,x=c[a],y=c[a+1],z=c[a+2],w=face(x,y,z);
      const d=w?field.delta(x,y,z):[0,0,0];
      values[k*3]=SCALE*w*d[0];
      values[k*3+1]=SCALE*w*(c[a+5]*d[1]+c[a+6]*d[2]);
      values[k*3+2]=-SCALE*w*(c[a+3]*d[1]+c[a+4]*d[2]);
    }
    data.set(values.subarray(0,3),o);
    for(let a=0;a<3;a++)for(let k=0;k<3;k++)data[o+3+a*3+k]=(values[(1+a*2)*3+k]-values[(2+a*2)*3+k])/(2*EPS);
  }
  entry.fields.set(field.id,data);return data;
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function deformF03(positions,normals,warp){
  if(positions.length!==F03_FACE.count*3||normals.length!==positions.length)throw Error('F03 얼굴 정점 구조가 다릅니다.');
  if(!warp.active)return {positions,normals,changed:false,maxMm:0};
  const total=new Float64Array(positions.length*4);
  for(const [field,weight] of warp.weights){const d=compiled(positions,field);for(let i=0;i<total.length;i++)total[i]+=weight*d[i];}
  const next=positions.slice(),nextNormals=normals.slice();let changed=false,maxMm=0;
  for(let i=0;i<positions.length;i+=3){
    const o=i*4;
    if(total.subarray(o,o+12).every(v=>Math.abs(v)<1e-12))continue;
    const a=[1+total[o+3],total[o+4],total[o+5]],b=[total[o+6],1+total[o+7],total[o+8]],c=[total[o+9],total[o+10],1+total[o+11]];
    const co=[cross(b,c),cross(c,a),cross(a,b)],det=co[0].reduce((sum,v,k)=>sum+v*a[k],0);
    if(!Number.isFinite(det)||det<.25)throw new F03ShapeRangeError('얼굴 표면이 접힐 수 있어 조정을 적용하지 않았습니다. 조정 폭을 줄여 주세요.');
    const n=[0,1,2].map(k=>co[0][k]*normals[i]+co[1][k]*normals[i+1]+co[2][k]*normals[i+2]),length=Math.hypot(...n);
    if(!Number.isFinite(length)||length<1e-10)throw new F03ShapeRangeError('유효하지 않은 얼굴 표면 방향입니다.');
    for(let k=0;k<3;k++){next[i+k]=positions[i+k]+total[o+k];nextNormals[i+k]=n[k]/length;}
    maxMm=Math.max(maxMm,1000*Math.hypot(next[i]-positions[i],next[i+1]-positions[i+1],next[i+2]-positions[i+2]));
    changed=true;
  }
  return {positions:next,normals:nextNormals,changed,maxMm};
}
export function verifyF03Triangles(base,next,indices){
  const area=(p,a,b,c)=>{a*=3;b*=3;c*=3;return cross([p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]]);};
  let minimum=1;
  for(let i=0;i<indices.length;i+=3){
    const a=area(base,indices[i],indices[i+1],indices[i+2]),length=Math.hypot(...a);
    if(length<1e-12)continue;
    const b=area(next,indices[i],indices[i+1],indices[i+2]),ratio=Math.hypot(...b)/length;
    if(!Number.isFinite(ratio)||ratio<.10||a.reduce((sum,v,k)=>sum+v*b[k],0)<=0)
      throw new F03ShapeRangeError('얼굴 삼각형의 반전 또는 붕괴를 막기 위해 조정을 적용하지 않았습니다.');
    minimum=Math.min(minimum,ratio);
  }
  return minimum;
}

export function readF03Glb(input){
  const bytes=input instanceof ArrayBuffer?new Uint8Array(input):new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(bytes.length<28||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length)throw Error('올바른 F03 GLB가 아닙니다.');
  const jsonLength=view.getUint32(12,true),binStart=28+jsonLength;
  if(binStart>bytes.length||view.getUint32(16,true)!==0x4e4f534a||view.getUint32(24+jsonLength,true)!==0x004e4942||view.getUint32(20+jsonLength,true)!==bytes.length-binStart)throw Error('F03 GLB 청크 구조가 다릅니다.');
  const document=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonLength)));
  const primitive=document.meshes?.[F03_FACE.mesh]?.primitives?.[F03_FACE.primitive];
  // The release batches the groom into four draws. Preserve the original F03 layout for legacy assets.
  const batched=document.meshes?.length===9&&Number.isInteger(primitive?.extras?.sodanNeutralView)&&document.meshes[4].primitives[4]?.extras?.sodanFaceBoundary;
  if((document.meshes?.length!==30&&!batched)||document.animations?.length!==52||document.skins?.[0]?.joints?.length!==67||
    primitive?.material!==F03_FACE.material||document.materials?.[F03_FACE.material]?.name!==F03_FACE.name||
    document.accessors?.[primitive?.attributes?.POSITION]?.count!==F03_FACE.count)throw Error('R6 얼굴과 R7 몸체의 F03 기저가 필요합니다.');
  const bin=bytes.slice(binStart),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
  function floats(id){
    const a=document.accessors[id],v=document.bufferViews[a.bufferView],stride=v.byteStride??12,offset=(v.byteOffset??0)+(a.byteOffset??0);
    if(a.componentType!==5126||a.type!=='VEC3'||a.sparse||v.buffer!==0||stride<12||offset+(a.count-1)*stride+12>bin.length)throw Error('지원하지 않는 F03 정점 배열입니다.');
    const values=Float32Array.from({length:a.count*3},(_,i)=>dv.getFloat32(offset+Math.floor(i/3)*stride+(i%3)*4,true));
    return {a,offset,stride,values};
  }
  function indices(id){
    const a=document.accessors[id],v=document.bufferViews[a.bufferView],unit={5121:1,5123:2,5125:4}[a.componentType];
    if(!unit||a.type!=='SCALAR'||a.sparse||v.buffer!==0)throw Error('지원하지 않는 F03 인덱스입니다.');
    const offset=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??unit;
    const get=unit===1?'getUint8':unit===2?'getUint16':'getUint32';
    return Uint32Array.from({length:a.count},(_,i)=>dv[get](offset+i*stride,true));
  }
  return {bytes,document,bin,dv,primitive,floats,indices};
}

// The closure patch is a separate primitive, not an extra face control.
// Its outer vertices follow the identical edited face coordinates and normals.
export function syncSodanCap(mapping,face,positions,normals){
  for(const [cap,source] of mapping){
    positions.set(face.positions.subarray(source*3,source*3+3),cap*3);
    normals.set(face.normals.subarray(source*3,source*3+3),cap*3);
  }
}
export function bakeF03Glb(input,parameters){
  const warp=makeF03Warp(parameters);
  // In particular, exporting a fresh/reset editor must retain the exact file,
  // including its authored normals, JSON encoding and all embedded images.
  if(!warp.active)return input;
  const {document,bin,dv,primitive,floats,indices}=readF03Glb(input);
  const p=floats(primitive.attributes.POSITION),n=floats(primitive.attributes.NORMAL);
  const result=deformF03(p.values,n.values,warp);
  if(!result.changed)return input;
  verifyF03Triangles(p.values,result.positions,indices(primitive.indices));
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<result.positions.length;i++){
    const axis=i%3,vertex=Math.floor(i/3),value=result.positions[i];
    dv.setFloat32(p.offset+vertex*p.stride+axis*4,value,true);
    dv.setFloat32(n.offset+vertex*n.stride+axis*4,result.normals[i],true);
    lo[axis]=Math.min(lo[axis],value);hi[axis]=Math.max(hi[axis],value);
  }
  p.a.min=lo;p.a.max=hi;
  const cap=document.meshes[F03_FACE.mesh].primitives[4];
  if(cap?.extras?.sodanFaceBoundary){
    const cp=floats(cap.attributes.POSITION),cn=floats(cap.attributes.NORMAL);
    syncSodanCap(cap.extras.sodanFaceBoundary,result,cp.values,cn.values);
    for(let i=0;i<cp.values.length;i++){
      const k=i%3,v=Math.floor(i/3);
      dv.setFloat32(cp.offset+v*cp.stride+k*4,cp.values[i],true);
      dv.setFloat32(cn.offset+v*cn.stride+k*4,cn.values[i],true);
    }
    cp.a.min=[0,1,2].map(k=>Math.min(...cp.values.filter((_,i)=>i%3===k)));
    cp.a.max=[0,1,2].map(k=>Math.max(...cp.values.filter((_,i)=>i%3===k)));
  }
  return encodeF03(document,bin);
}

// The game GLB already includes the owner's non-zero coefficients. Restore
// only the neutral face and its scalp border before evaluating the controls.
// Keep the exact motion set, skin binding, garment and texture bytes.
export function neutralSodanGlb(input){
  const {document,bin,primitive,floats,dv}=readF03Glb(input);
  const view=document.bufferViews[primitive.extras?.sodanNeutralView];
  if(!view||view.buffer!==0||view.extensions||view.byteOffset+view.byteLength>bin.length)
    throw Error('소단의 편집 원형을 찾지 못했습니다.');
  const cap=document.meshes[F03_FACE.mesh].primitives[4];
  const attributes=[primitive,cap].flatMap(p=>['POSITION','NORMAL'].map(k=>floats(p.attributes[k])));
  if(attributes.reduce((n,a)=>n+a.values.byteLength,0)!==view.byteLength)throw Error('소단 원형 크기 오류');
  let offset=view.byteOffset;
  for(const {a,offset:dest,stride} of attributes){
    if(dest+stride*(a.count-1)+12>view.byteOffset)throw Error('소단 편집 영역이 원형과 겹칩니다.');
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<a.count;i++)for(let c=0;c<3;c++){
      const value=dv.getFloat32(offset,true);offset+=4;
      if(!Number.isFinite(value))throw Error('잘못된 소단 원형 좌표');
      dv.setFloat32(dest+i*stride+4*c,value,true);
      lo[c]=Math.min(lo[c],value);hi[c]=Math.max(hi[c],value);
    }
    if(a.min)a.min=lo;
    if(a.max)a.max=hi;
  }
  return encodeF03(document,bin);
}

function encodeF03(document,bin){
  const json=new TextEncoder().encode(JSON.stringify(document)),length=(json.length+3)&~3;
  const out=new Uint8Array(28+length+bin.length),header=new DataView(out.buffer);
  header.setUint32(0,0x46546c67,true);header.setUint32(4,2,true);header.setUint32(8,out.length,true);
  header.setUint32(12,length,true);header.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+length);out.set(json,20);
  header.setUint32(20+length,bin.length,true);header.setUint32(24+length,0x004e4942,true);out.set(bin,28+length);
  return out;
}
