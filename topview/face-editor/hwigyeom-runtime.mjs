// The preview and the GLB writer both consume the actual release streams.
// Coordinates in the sculpt fields are millimetres in upright bind space.
import {F03ShapeRangeError,verifyF03Triangles} from './sodan-f03.mjs';
import {EVALUATOR_VERSION} from './catalog.mjs';
export const HWIGYEOM_ID='hwigyeom-mint-runtime-2';
export const PREVIOUS_HWIGYEOM_ID='hwigyeom-mint-runtime-1';
const layout={gat:1137,brim:400,face:11235,wrap:289,hair:1010,locks:2880,beard:1462};
const archivedLayout={gat:450,face:11235,wrap:1010,hair:4350,bun:1254,locks:2304,beard:2044};
const scale=982.3505282402039,origin=[35.4788,984.44368,-107.34767];
const smooth=(x,a,b)=>{let t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const bell=(x,c,r)=>Math.exp(-(((x-c)/r)**2));
const controls=[];
function group(group,labels){
  for(const [id,label] of Object.entries(labels)){
    const detail=label.startsWith('*');
    controls.push({id,label:label.replace(/^\*/,''),group,detail,min:-1,max:1,variationScale:detail?.32:.46});
  }
}
group('face',{faceWidth:'얼굴 폭',faceLength:'얼굴 길이',malarWidth:'광대 폭',malarDepth:'*광대 돌출',cheeks:'볼살',jawWidth:'아래턱 폭',chinHeight:'턱끝 길이',chinDepth:'*턱끝 돌출',forehead:'이마 볼륨'});
group('eye',{eyeOpeningHeight:'눈 세로 크기',eyeOpeningWidth:'눈 가로 크기',eyeSpacing:'눈 사이 간격',outerLid:'눈꼬리 각도',upperLid:'윗눈꺼풀 높이',lowerLid:'아랫눈꺼풀 높이'});
group('brow',{glabellaTension:'미간 긴장도',browHeight:'눈썹 높이',browAngle:'눈썹 각도',browArch:'눈썹 곡률',browGap:'*눈썹 간격',beardLength:'턱수염 길이',beardWidth:'수염 폭',beardDensity:'수염 농도',mustache:'콧수염 두께'});
group('nose',{noseBridge:'콧대 높이',noseWidth:'콧방울 폭',noseTip:'코끝 돌출',noseLength:'코 길이'});
group('mouth',{mouthWidth:'입 너비',mouthCorner:'입꼬리 높이',lipVolume:'입술 두께',mouthDepth:'*입 돌출',mouthHeight:'*입 위치'});
group('hair',{hairVolume:'머리카락 볼륨',fringeLength:'앞머리 길이',napeLength:'뒷머리 길이 (±10 mm)',sideburnLength:'구레나룻 길이',sideburnWidth:'구레나룻 폭',knotHeight:'*매듭 위치'});
group('equipment',{gatWidth:'갓 챙 너비',gatCrown:'갓 높이'});
// Preserve the existing JSON key and the archived donor's exact payload.
const currentControls=controls.map(c=>c.id==='knotHeight'?{...c,label:'뒷머리 높이'}:c);
export const hwigyeomPayload=c=>JSON.stringify({version:c.id===HWIGYEOM_ID?2:1,id:c.id,hash:c.glbSha256,layout:c.id===HWIGYEOM_ID?layout:archivedLayout,controls:c.id===HWIGYEOM_ID?currentControls:controls});
export function hwigyeomBasis(c,basisHash){
 const archivedHwigyeom=c.id===PREVIOUS_HWIGYEOM_ID;
 const source=archivedHwigyeom?'topview/face-editor/candidates/hwigyeom-mint-1.glb':'topview/assets/characters3d/hwigyeom.glb';
 const asset=archivedHwigyeom?'candidates/hwigyeom-mint-1.glb':'../assets/characters3d/hwigyeom.glb';
 if(archivedHwigyeom&&c.glbSha256!=='8b8992ae51d88339f6c2900f232f34e8770232be3cf35c1cea022aa3430a1f46')throw Error('이전 휘겸 파일 불일치');
 if((!archivedHwigyeom&&c.id!==HWIGYEOM_ID)||c.evaluatorVersion!==EVALUATOR_VERSION||c.asset!==asset||c.source!==source||c.glbSha256!==c.sourceSha256)throw Error('휘겸 게임·편집 정본 불일치');
 return {characterId:'hwigyeom',candidateId:c.id,baseAssetHash:c.glbSha256,sourceHash:c.glbSha256,basisHash,height:1.80,controls:archivedHwigyeom?controls:currentControls,runtimeHwigyeom:true,archivedHwigyeom,direct:true,
  parts:[{role:'face',min:[-.09,-.16,1.54],max:[.09,.08,1.8]},{role:'hair',max:[.09,.12,1.803]},{role:'hat',max:archivedHwigyeom?[.30,.31,1.95]:[.252,.28,1.91]},{role:'facialHair'}],eye:{min:[0,0,1.675],max:[0,0,1.695]}};
}

function sculpt(p,x,y,z){
 const a=Math.abs(x),s=Math.tanh(x/9);
 const front=smooth(z,22,79)*smooth(y,1538,1581)*(1-smooth(y,1712,1745));
 const jaw=bell(y,1599,27)*bell(a,48,25),chin=bell(x,0,32)*bell(y,1583,24);
 const cheek=bell(a,46,24)*bell(y,1633,27),malar=bell(a,52,20)*bell(y,1659,22);
 const eye=bell(a,32,22)*bell(y,1685.4,12),lid=bell(a,32,17);
 const brow=bell(a,33,25)*bell(y,1700,9.5),inner=bell(a,14,15)*bell(y,1698,12);
 const lip=bell(x,0,30)*bell(y,1619,12),nose=bell(x,0,20)*bell(y,1645,18);
 const dx=.084*x*p.faceWidth+4.8*s*jaw*p.jawWidth+4.3*s*malar*p.malarWidth+2*s*cheek*p.cheeks+
    (3.3*s*p.eyeSpacing+.31*(x-32*s)*p.eyeOpeningWidth)*eye*smooth(a,5,14)+3*s*brow*p.browGap-1.75*s*inner*p.glabellaTension+
    .30*x*nose*p.noseWidth+.26*x*lip*p.mouthWidth;
 const dy=.067*Math.min(0,y-1684)*p.faceLength-5*chin*p.chinHeight+
    (.48*(y-1685.4)*p.eyeOpeningHeight+.19*(a-32)*p.outerLid)*eye+
    lid*(1.95*p.upperLid*bell(y,1689.3,5.4)+1.9*p.lowerLid*bell(y,1681.5,5.3))+
    brow*(3.7*p.browHeight+.24*(a-33)*p.browAngle+3.5*p.browArch*bell(a,33,11))-2.65*p.glabellaTension*inner-
    3.6*nose*p.noseLength+lip*(3*p.mouthHeight+.41*(y-1619)*p.lipVolume)+3.7*bell(a,23,11)*bell(y,1617,11)*p.mouthCorner;
 const dz=3.7*chin*p.chinDepth+4.3*cheek*p.cheeks+3.4*malar*p.malarDepth+3.5*bell(y,1716,19)*bell(x,0,51)*p.forehead+
    1.35*inner*p.glabellaTension+4*bell(x,0,12)*bell(y,1665,24)*p.noseBridge+4.1*nose*p.noseTip+3.7*lip*p.mouthDepth;
 return [dx*front,dy*front,dz*front];
}

const weldCache=new WeakMap();
function weld(positions){
 if(weldCache.has(positions))return weldCache.get(positions);
 const map=new Map(),ids=new Uint32Array(positions.length/3);
 for(let i=0;i<positions.length;i+=3){
  const key=positions[i]+','+positions[i+1]+','+positions[i+2];
  if(!map.has(key))map.set(key,i);
  ids[i/3]=map.get(key);
 }
 weldCache.set(positions,ids);return ids;
}
// Recompute area normals across coincident UV seam vertices. Leave untouched
// surfaces on the original normals, including the hard folds of the hat.
function surfaceNormals(base,pos,indices,original){
 const ids=weld(base),sum=new Float32Array(pos.length),out=original.slice();
 for(let k=0;k<indices.length;k+=3){
  const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
  const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2],u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];
  for(let j=k;j<k+3;j++){const l=ids[indices[j]];sum[l]+=y*w-z*v;sum[l+1]+=z*u-x*w;sum[l+2]+=x*v-y*u;}
 }
 for(let i=0;i<out.length;i+=3){
  const j=ids[i/3],len=Math.hypot(sum[j],sum[j+1],sum[j+2]);
  if(len>1e-12)for(let k=0;k<3;k++)out[i+k]=sum[j+k]/len;
 }
 return out;
}
const neutral=Object.fromEntries(controls.map(c=>[c.id,0]));
export function deformHwigyeom(part,params){
 const {kind,positions:base,normals,indices,extras,uv}=part,p={...neutral,...params};
 const hat=kind==='gat'||kind==='brim';
 if(base.length!==(part.archived?archivedLayout:layout)[kind]*3||normals.length!==base.length)throw Error('휘겸 편집 정점 불일치');
 for(const [k,v] of Object.entries(p))if(!(k in neutral)||!Number.isFinite(v)||Math.abs(v)>1)throw new F03ShapeRangeError('휘겸 조절 범위 오류');
 const face=kind==='face'||kind==='beard',positions=base.slice(),tex=uv?.slice();
 let maxMm=0;
 function move(i,dx,dy,dz){
  positions[i]+=dx/scale;positions[i+1]+=dy/scale;positions[i+2]+=dz/scale;
  maxMm=Math.max(maxMm,Math.hypot(dx,dy,dz));
 }
 const active=controls.some(c=>p[c.id]&&(face?!['hair','equipment'].includes(c.group):c.group===(hat?'equipment':'hair')));
 if(active)for(let i=0;i<base.length;i+=3){
  const x=base[i]*scale+origin[0],y=base[i+1]*scale+origin[1],z=base[i+2]*scale+origin[2];
  if(face){
   const delta=sculpt(p,x,y,z);
   if(kind==='beard'){
    const chin=bell(x,0,26)*bell(y,1576,13)*smooth(z,84,114);
    delta[1]-=2.6*p.beardLength*chin;
    delta[2]+=1.3*p.beardLength*chin;
    const j=i/3*2,level=116*uv[j+1]+1545;
    tex[j]+=(.5-uv[j])*.13*p.beardWidth;
    tex[j+1]-=(3.4*p.beardLength*bell(level,1588,15)+.4*(level-1628)*bell(level,1629,6)*p.mustache)/116;
   }
   move(i,...delta);
  }else if(hat){
   const z0=part.archived?31:26;
   const brim=(part.archived||y>1700)?smooth(Math.hypot(x,z-z0),111,240):0;
   move(i,x*.095*brim*p.gatWidth,18*smooth(y,1790,part.archived?1945:1900)*p.gatCrown,(z-z0)*.095*brim*p.gatWidth);
  }else if(kind==='hair'){
   const w=p.hairVolume*smooth(y,1599,1665)*(1-smooth(y,1735,1765))*smooth(i/3/145,0,3)*smooth(122-z,0,52);
   const lift=part.archived?0:5*p.knotHeight*smooth(-z,29,66)*bell(y,1654,44);
   move(i,.052*x*w,lift,.05*(z-18)*w);
  }else if(kind==='bun')move(i,0,8*p.knotHeight,0);
 }
 if(kind==='hair'&&p.napeLength){
  const j=p.napeLength>0?1:4,w=Math.abs(p.napeLength)*.01;
  for(const row of extras.nape)move(3*row[0],w*row[j],w*row[j+1],w*row[j+2]);
 }
 if(kind==='locks'&&active)for(const [role,start,count] of extras.ranges){
  for(let u=start;u<start+count;u++){
   const i=u*3,t=Math.floor((u-start)/9)/15,side=role==='side';
   const amount=role==='front'?17*p.fringeLength:side?12*p.sideburnLength:role==='nape'?9*p.napeLength:0;
   const ring=(u-start)%9,k=i+3*((ring+4)%8-ring);
   const w=side?.17*p.sideburnWidth:0;
   move(i,w*(base[i]-base[k])*scale,-amount*t*t,w*(base[i+2]-base[k+2])*scale-(side||role==='nape'?amount*t*t*.16:0));
  }
 }
 const changed=maxMm>1e-7||kind==='beard'&&!!(p.beardDensity||p.beardWidth||p.mustache);
 const minAreaRatio=maxMm?verifyF03Triangles(base,positions,indices):1;
 const normal=maxMm&&!hat?surfaceNormals(base,positions,indices,normals):normals;
 const opacity=.90+p.beardDensity*(p.beardDensity<0?.62:.10);
 return {positions,normals:normal,uv:tex,opacity,minAreaRatio,maxMm,changed};
}

export function readHwigyeom(input){
 const b=new Uint8Array(input instanceof ArrayBuffer?input:input.buffer,input.byteOffset??0,input.byteLength);
 const h=new DataView(b.buffer,b.byteOffset,b.length),size=h.getUint32(12,true);
 if(h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||h.getUint32(8,true)!==b.length||h.getUint32(20+size,true)!==b.length-28-size)throw Error('잘못된 휘겸 GLB');
 const doc=JSON.parse(new TextDecoder().decode(b.subarray(20,20+size))),bin=b.slice(28+size);
 function values(i,components=3){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],index=components===1;
  if(v.buffer!==0||v.extensions||v.byteStride||a.sparse||a.componentType!==(index?5123:5126)||a.type!==(index?'SCALAR':'VEC'+components))throw Error('휘겸 편집 데이터 형식 불일치');
  return new (index?Uint16Array:Float32Array)(bin.buffer,(v.byteOffset??0)+(a.byteOffset??0),a.count*components);
 }
 const archived=doc.meshes[0].primitives[3]?.extras?.hwigyeom==='face';
 const parts=Object.entries(archived?archivedLayout:layout).map(([kind,count],i)=>{
  const primitive=i+2,p=doc.meshes[0].primitives[primitive],a=p.attributes;
  if(p.extras?.hwigyeom!==kind||doc.accessors[a.POSITION].count!==count)throw Error('휘겸 편집 기저 재생성이 필요합니다.');
  return {kind,primitive,archived,extras:p.extras,positions:values(a.POSITION),normals:values(a.NORMAL),indices:values(p.indices,1),
    uv:kind==='beard'?values(a.TEXCOORD_0,2):null};
 });
 return {doc,bin,parts};
}

export function bakeHwigyeom(input,params){
 const {doc,bin,parts}=readHwigyeom(input);let changed=false;
 for(const part of parts){
  const result=deformHwigyeom(part,params);
  if(!result.changed)continue;
  changed=true;
  const prim=doc.meshes[0].primitives[part.primitive],a=doc.accessors[prim.attributes.POSITION];
  part.positions.set(result.positions);part.normals.set(result.normals);
  if(part.uv){
   part.uv.set(result.uv);
   doc.materials[prim.material].pbrMetallicRoughness.baseColorFactor[3]=result.opacity;
  }
  a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];
  part.positions.forEach((v,i)=>{const k=i%3;a.min[k]=Math.min(a.min[k],v);a.max[k]=Math.max(a.max[k],v);});
 }
 if(!changed)return new Uint8Array(input);
 const json=new TextEncoder().encode(JSON.stringify(doc)),n=(json.length+3)&~3;
 const out=new Uint8Array(n+28+bin.length),h=new DataView(out.buffer);
 [0x46546c67,2,out.length,n,0x4e4f534a].forEach((v,i)=>h.setUint32(i*4,v,true));
 out.fill(32,20,20+n);out.set(json,20);h.setUint32(20+n,bin.length,true);h.setUint32(24+n,0x004e4942,true);out.set(bin,28+n);
 return out;
}
