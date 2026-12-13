// Shared game/editor source: the donor R3 Damheo exactly as the game ships it.
// No editor-only base model; zero parameters must export the shipping bytes.
// Fields are metres in glTF bind space (+Y up, +Z forward), the GLB's own units.
import {F03ShapeRangeError,verifyF03Triangles} from './sodan-f03.mjs';
export const DAMHEO_RUNTIME_ID='damheo-donor-r3-runtime';
export const DAMHEO_RUNTIME_SOURCE='topview/assets/characters3d/damheo.glb';
export const DAMHEO_RUNTIME_ASSET='../assets/characters3d/damheo.glb';
// Editable surfaces, found by mesh name; counts pin the topology the fields were fitted to.
export const DAMHEO_RUNTIME_LAYOUT=Object.freeze([
 Object.freeze({kind:'face',mesh:'Head | donor',primitive:0,count:10594}),
 Object.freeze({kind:'beard',mesh:'Beard | moustache and pointed chin beard',primitive:0,count:540}),
 Object.freeze({kind:'hair',mesh:'Hair | top-knot and loose strands',primitive:0,count:3461}),
 Object.freeze({kind:'cord',mesh:'Hair | top-knot and loose strands',primitive:1,count:464}),
]);
const EPS=.00002,CHIN=1.447;
const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const g=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const side=x=>Math.tanh(x/.012);
// Landmarks of the shipped head: eyes (±32, 1552.5) mm, brows 1566, nose 1521, mouth 1483, chin 1447.
const face=(x,y,z)=>smooth(z,.010,.045)*smooth(y,1.405,1.44)*(1-smooth(y,1.614,1.640))*(1-smooth(Math.abs(x),.066,.082));
const eye=(x,y)=>g(Math.abs(x),.032,.024)*g(y,1.5525,.015);
const brow=(x,y)=>g(Math.abs(x),.033,.025)*g(y,1.566,.009);
const lip=(x,y)=>g(x,0,.026)*g(y,1.483,.012);
const nose=(x,y)=>g(x,0,.020)*g(y,1.521,.028);
const cheek=(x,y)=>g(Math.abs(x),.051,.024)*g(y,1.508,.032);
const fields=[];
function add(id,label,group,delta,detail=false,kinds=null){fields.push({id,label,group,delta,detail,kinds});}
add('faceWidth','얼굴 폭','face',(x)=>[x*.085,0,0]);
add('faceLength','얼굴 길이','face',(x,y)=>[0,.055*(y-1.5525)*(1-smooth(y,1.552,1.585)),0]);
add('malarWidth','광대 폭','face',(x,y)=>[.0035*side(x)*cheek(x,y),0,0]);
add('malarDepth','광대 돌출','face',(x,y)=>[0,0,.0025*cheek(x,y)]);
add('lowerCheek','볼살','face',(x,y)=>[.0015*side(x)*g(Math.abs(x),.047,.024)*g(y,1.489,.027),0,.003*g(Math.abs(x),.044,.024)*g(y,1.487,.026)]);
add('jawWidth','아래턱 폭','face',(x,y)=>[side(x)*.0038*g(Math.abs(x),.048,.023)*g(y,1.470,.025),0,0]);
add('chinWidth','턱끝 폭','face',(x,y)=>[x*.18*g(x,0,.024)*g(y,1.452,.018),0,0],true);
add('chinHeight','턱끝 길이','face',(x,y)=>[0,-.0038*g(x,0,.028)*g(y,1.456,.020),0]);
add('chinDepth','턱끝 돌출','face',(x,y)=>[0,0,.003*g(x,0,.027)*g(y,1.459,.019)]);
add('foreheadProjection','이마 돌출','face',(x,y)=>[0,0,.003*g(x,0,.055)*g(y,1.601,.020)]);
add('eyeSpacing','눈 사이 간격','eye',(x,y)=>[side(x)*.0028*eye(x,y)*smooth(Math.abs(x),.007,.015),0,0]);
add('eyeOpeningWidth','눈 가로 크기','eye',(x,y)=>[.26*(x-side(x)*.032)*eye(x,y)*smooth(Math.abs(x),.007,.015),0,0]);
add('eyeOpeningHeight','눈 세로 개안','eye',(x,y)=>[0,.40*(y-1.5525)*eye(x,y),0]);
add('outerLid','눈꼬리 기울기','eye',(x,y)=>[0,.14*(Math.abs(x)-.032)*eye(x,y),0]);
add('upperLid','윗눈꺼풀 높이','eye',(x,y)=>[0,.0018*eye(x,y)*g(y,1.558,.006),0],true);
add('lowerLid','아랫눈꺼풀 높이','eye',(x,y)=>[0,.0015*eye(x,y)*g(y,1.548,.006),0],true);
add('eyeSocketDepth','눈 주변 깊이','eye',(x,y)=>[0,0,.0025*eye(x,y)],true);
add('browHeight','눈썹 높이','brow',(x,y)=>[0,.0028*brow(x,y),0]);
add('browAngle','눈썹 각도','brow',(x,y)=>[0,.17*(Math.abs(x)-.033)*brow(x,y),0]);
add('browGap','눈썹 간격','brow',(x,y)=>[side(x)*.0025*brow(x,y),0,0]);
add('browArch','눈썹 중앙 곡률','brow',(x,y)=>[0,.0025*brow(x,y)*g(Math.abs(x),.035,.014),0],true);
add('glabellaTension','미간 긴장도','brow',(x,y)=>{const w=brow(x,y)*g(Math.abs(x),.012,.015);return [-side(x)*.001*w,-.0014*w,.0007*w];});
// The pointed chin beard hangs below the chin: only its free end lengthens.
add('beardLength','턱수염 길이','brow',(x,y)=>{const w=smooth(-y,-1.47,-1.425);return [0,-.006*w,.0012*w];},false,['beard']);
add('noseWidth','코 폭','nose',(x,y)=>[x*.23*nose(x,y),0,0]);
add('noseBridge','콧대 돌출','nose',(x,y)=>[0,0,.0025*g(x,0,.011)*g(y,1.536,.025)]);
add('noseTipDepth','코끝 돌출','nose',(x,y)=>[0,0,.003*g(x,0,.014)*g(y,1.513,.012)]);
add('noseLength','코 길이','nose',(x,y)=>[0,-.0027*nose(x,y)*g(y,1.513,.015),0]);
add('mouthWidth','입 너비','mouth',(x,y)=>[x*.26*lip(x,y),0,0]);
add('mouthDepth','입 돌출','mouth',(x,y)=>[0,0,.0025*lip(x,y)]);
add('mouthHeight','입 위치','mouth',(x,y)=>[0,.0025*lip(x,y),0]);
add('mouthCorner','입꼬리 높이','mouth',(x,y)=>[0,.0027*g(Math.abs(x),.022,.009)*g(y,1.482,.010),0]);
add('lipFullness','입술 두께','mouth',(x,y)=>[0,.32*(y-1.483)*lip(x,y),0],true);
// Hair: loose strands and the top-knot only. The scalp hair is painted on the head.
add('hairVolume','잔머리 볼륨','hair',(x,y,z)=>{const w=smooth(y,1.50,1.60)*(1-smooth(y,1.668,1.69));return [.06*x*w,.002*w,.05*(z+.002)*w];},false,['hair']);
add('fringeLength','앞머리 길이','hair',(x,y,z)=>[0,-.0045*smooth(z,.035,.065)*(1-smooth(y,1.575,1.617))*smooth(y,1.49,1.52),0],false,['hair']);
add('knotHeight','상투 높이','hair',(x,y)=>[0,.0045*smooth(y,1.664,1.684)*(1-smooth(Math.abs(x),.035,.05)),0],false,['hair','cord']);
export const DAMHEO_RUNTIME_CONTROLS=fields.map(({delta,kinds,...c})=>({...c,min:-1,max:1,variationScale:c.detail?.35:.5,...(c.detail?{subgroup:'세부 조정'}:{})}));
export const damheoRuntimePayload=c=>JSON.stringify({id:c.id,hash:c.glbSha256,layout:DAMHEO_RUNTIME_LAYOUT,version:1,controls:DAMHEO_RUNTIME_CONTROLS});
export function damheoRuntimeBasis(c,basisHash){
 if(c.id!==DAMHEO_RUNTIME_ID||!c.runtime||c.asset!==DAMHEO_RUNTIME_ASSET||c.source!==DAMHEO_RUNTIME_SOURCE||c.sourceSha256!==c.glbSha256)throw Error('담허 게임/편집 모델 정본 등록 오류');
 return {characterId:'damheo',candidateId:c.id,baseAssetHash:c.glbSha256,sourceHash:c.glbSha256,basisHash,height:1.72,controls:DAMHEO_RUNTIME_CONTROLS,
  parts:[{role:'face',min:[-.081,-.076,1.305],max:[.081,.125,1.675]},{role:'hair',min:[-.096,-.08,1.444],max:[.10,.112,1.742]},{role:'facialHair'}],
  eye:{min:[0,0,1.545],max:[0,0,1.56]},runtimeDamheo:true,direct:true};
}
// Face fields act on every surface of the face (skin, beard, strands that lie on it);
// hair fields only on the strands and the knot cord.
const active=(f,kind)=>f.kinds?f.kinds.includes(kind):f.group!=='hair';
function deltaAt(field,kind,x,y,z){
 // Below the chin the beard rides with the chin instead of being sheared by the jaw fields.
 const q=kind==='beard'&&!field.kinds?[x,Math.max(y,CHIN),z]:[x,y,z];
 const v=field.delta(...q);const w=field.kinds?1:face(...q);return v.map(a=>a*w);
}
const cache=new WeakMap();
function compiled(p,kind,field){
 let m=cache.get(p);if(!m){m=new Map();cache.set(p,m);}
 if(m.has(field.id))return m.get(field.id);
 const out=new Float32Array(p.length*4);
 for(let i=0;i<p.length;i+=3){
  const q=[p[i],p[i+1],p[i+2]],o=i*4,d=deltaAt(field,kind,...q);out.set(d,o);
  for(let a=0;a<3;a++){const plus=q.slice(),minus=q.slice();plus[a]+=EPS;minus[a]-=EPS;const u=deltaAt(field,kind,...plus),v=deltaAt(field,kind,...minus);for(let k=0;k<3;k++)out[o+3+a*3+k]=(u[k]-v[k])/(2*EPS);}
 }
 m.set(field.id,out);return out;
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function deformDamheo(p,n,indices,parameters,kind){
 for(const [id,v] of Object.entries(parameters))if(!fields.some(c=>c.id===id)||!Number.isFinite(v)||Math.abs(v)>1)throw Error('담허 편집값 오류: '+id);
 const selected=fields.filter(c=>active(c,kind)&&(parameters[c.id]??0)!==0);
 if(!selected.length)return {positions:p,normals:n,changed:false,maxMm:0,minAreaRatio:1};
 const total=new Float64Array(p.length*4);
 for(const c of selected){const d=compiled(p,kind,c);for(let i=0;i<d.length;i++)total[i]+=d[i]*parameters[c.id];}
 const positions=p.slice(),normals=n.slice();let maxMm=0,changed=false;
 for(let i=0;i<p.length;i+=3){
  const o=i*4;if(total.subarray(o,o+12).every(v=>Math.abs(v)<1e-10))continue;
  const a=[1+total[o+3],total[o+4],total[o+5]],b=[total[o+6],1+total[o+7],total[o+8]],c=[total[o+9],total[o+10],1+total[o+11]];
  const co=[cross(b,c),cross(c,a),cross(a,b)],det=co[0].reduce((s,v,k)=>s+v*a[k],0);
  if(!Number.isFinite(det)||det<.25)throw new F03ShapeRangeError('표면 접힘 위험이 있어 조정값을 적용할 수 없습니다.');
  const nn=[0,1,2].map(k=>co[0][k]*n[i]+co[1][k]*n[i+1]+co[2][k]*n[i+2]),len=Math.hypot(...nn);
  if(!Number.isFinite(len)||len<1e-10)throw new F03ShapeRangeError('표면 법선이 유효하지 않습니다.');
  for(let k=0;k<3;k++){positions[i+k]=p[i+k]+total[o+k];normals[i+k]=nn[k]/len;}
  maxMm=Math.max(maxMm,1000*Math.hypot(positions[i]-p[i],positions[i+1]-p[i+1],positions[i+2]-p[i+2]));changed=true;
 }
 return {positions,normals,changed,maxMm,minAreaRatio:verifyF03Triangles(p,positions,indices)};
}
export function damheoMeshIndex(json,name){
 const found=json.meshes.flatMap((m,i)=>m.name===name?[i]:[]);
 if(found.length!==1)throw Error('담허 게임 모델의 편집 영역을 찾을 수 없습니다: '+name);
 return found[0];
}
export function readDamheoRuntimeGlb(input){
 const bytes=input instanceof ArrayBuffer?new Uint8Array(input):new Uint8Array(input.buffer,input.byteOffset,input.byteLength),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),l=v.getUint32(12,true),off=28+l;
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length||v.getUint32(16,true)!==0x4e4f534a||v.getUint32(24+l,true)!==0x004e4942||v.getUint32(20+l,true)!==bytes.length-off)throw Error('담허 GLB 구조 오류');
 const document=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+l))),bin=bytes.slice(off),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 function values(id,isIndex=false){const a=document.accessors[id],b=document.bufferViews[a.bufferView];const count=isIndex?1:3,unit={5121:1,5123:2,5125:4,5126:4}[a.componentType],stride=b.byteStride??unit*count,offset=(b.byteOffset??0)+(a.byteOffset??0);
  if(!unit||b.buffer!==0||a.sparse||b.extensions?.EXT_meshopt_compression||(!isIndex&&(a.type!=='VEC3'||a.componentType!==5126))||(isIndex&&a.type!=='SCALAR')||offset+(a.count-1)*stride+unit*count>bin.length)throw Error('담허 편집 접근자 구조 오류');
  const get={5121:'getUint8',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];return {a,offset,stride,values:(isIndex?Uint32Array:Float32Array).from({length:a.count*count},(_,i)=>dv[get](offset+Math.floor(i/count)*stride+(i%count)*unit,true))};
 }
 const parts=DAMHEO_RUNTIME_LAYOUT.map(({kind,mesh,primitive,count})=>{
  const meshIndex=damheoMeshIndex(document,mesh),p=document.meshes[meshIndex].primitives[primitive];
  if(!p||document.accessors[p.attributes.POSITION].count!==count)throw Error('담허 게임 모델 토폴로지가 변경되었습니다. 편집 기저를 재생성해야 합니다.');
  return {kind,meshIndex,primitive,p,position:values(p.attributes.POSITION),normal:values(p.attributes.NORMAL),indices:values(p.indices,true).values};
 });
 return {document,bin,dv,parts};
}
export function bakeDamheoRuntimeGlb(input,parameters){
 const {document,bin,dv,parts}=readDamheoRuntimeGlb(input);
 let changed=false;
 for(const {kind,position,normal,indices} of parts){
  const r=deformDamheo(position.values,normal.values,indices,parameters,kind);if(!r.changed)continue;changed=true;const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<r.positions.length;i++){const k=i%3,j=Math.floor(i/3);dv.setFloat32(position.offset+j*position.stride+k*4,r.positions[i],true);dv.setFloat32(normal.offset+j*normal.stride+k*4,r.normals[i],true);lo[k]=Math.min(lo[k],r.positions[i]);hi[k]=Math.max(hi[k],r.positions[i]);}
  position.a.min=lo;position.a.max=hi;
 }
 if(!changed)return input instanceof ArrayBuffer?new Uint8Array(input):input;
 const json=new TextEncoder().encode(JSON.stringify(document)),length=(json.length+3)&~3,out=new Uint8Array(28+length+bin.length),h=new DataView(out.buffer);
 h.setUint32(0,0x46546c67,true);h.setUint32(4,2,true);h.setUint32(8,out.length,true);h.setUint32(12,length,true);h.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+length);out.set(json,20);h.setUint32(20+length,bin.length,true);h.setUint32(24+length,0x004e4942,true);out.set(bin,28+length);return out;
}
