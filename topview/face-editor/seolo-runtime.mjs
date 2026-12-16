// Shared game/editor source: R6's actual donor face and groom, in shipping bind space.
// No editor-only base model; zero parameters must export the shipping bytes.
import {F03ShapeRangeError,verifyF03Triangles} from './sodan-f03.mjs';
export const SEOLO_RUNTIME_ID='seolo-donor-r6-runtime';
export const SEOLO_RUNTIME_LAYOUT=Object.freeze({mesh:2,face:3,hair:1,faceCount:10518,hairCount:8653});
const S=1.1570430994033813,T=[.00001683831214904785,.6209568623911419,.23867818529878132],EPS=.00002;
const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const g=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const side=x=>Math.tanh(x/.012);
const face=(x,y,z)=>smooth(z,.010,.045)*smooth(y,1.492,1.525)*(1-smooth(y,1.677,1.703))*(1-smooth(Math.abs(x),.066,.082));
const eye=(x,y)=>g(Math.abs(x),.0305,.024)*g(y,1.6125,.015);
const brow=(x,y)=>g(Math.abs(x),.033,.025)*g(y,1.629,.009);
const lip=(x,y)=>g(x,0,.026)*g(y,1.546,.012);
const nose=(x,y)=>g(x,0,.020)*g(y,1.584,.028);
const cheek=(x,y)=>g(Math.abs(x),.051,.024)*g(y,1.571,.032);
const fields=[];
function add(id,label,group,delta,detail=false){fields.push({id,label,group,delta,detail});}
add('faceWidth','얼굴 폭','face',(x,y)=>[x*.085,0,0]);
add('faceLength','얼굴 길이','face',(x,y)=>[0,.055*(y-1.612)*(1-smooth(y,1.611,1.644)),0]);
add('malarWidth','광대 폭','face',(x,y)=>[.0035*side(x)*cheek(x,y),0,0]);
add('malarDepth','광대 돌출','face',(x,y)=>[0,0,.0025*cheek(x,y)]);
add('lowerCheek','볼살','face',(x,y)=>[.0015*side(x)*g(Math.abs(x),.047,.024)*g(y,1.552,.027),0,.003*g(Math.abs(x),.044,.024)*g(y,1.55,.026)]);
add('jawWidth','아래턱 폭','face',(x,y)=>[side(x)*.0038*g(Math.abs(x),.048,.023)*g(y,1.533,.025),0,0]);
add('chinWidth','턱끝 폭','face',(x,y)=>[x*.18*g(x,0,.024)*g(y,1.515,.018),0,0],true);
add('chinHeight','턱끝 길이','face',(x,y)=>[0,-.0038*g(x,0,.028)*g(y,1.519,.020),0]);
add('chinDepth','턱끝 돌출','face',(x,y)=>[0,0,.003*g(x,0,.027)*g(y,1.522,.019)]);
add('foreheadProjection','이마 돌출','face',(x,y)=>[0,0,.003*g(x,0,.055)*g(y,1.664,.020)]);
add('eyeSpacing','눈 사이 간격','eye',(x,y)=>[side(x)*.0028*eye(x,y)*smooth(Math.abs(x),.007,.015),0,0]);
add('eyeOpeningWidth','눈 가로 크기','eye',(x,y)=>[.26*(x-side(x)*.0305)*eye(x,y)*smooth(Math.abs(x),.007,.015),0,0]);
add('eyeOpeningHeight','눈 세로 개안','eye',(x,y)=>[0,.40*(y-1.6125)*eye(x,y),0]);
add('outerLid','눈꼬리 기울기','eye',(x,y)=>[0,.14*(Math.abs(x)-.0305)*eye(x,y),0]);
add('upperLid','윗눈꺼풀 높이','eye',(x,y)=>[0,.0018*eye(x,y)*g(y,1.618,.006),0],true);
add('lowerLid','아랫눈꺼풀 높이','eye',(x,y)=>[0,.0015*eye(x,y)*g(y,1.608,.006),0],true);
add('eyeSocketDepth','눈 주변 깊이','eye',(x,y)=>[0,0,.0025*eye(x,y)],true);
add('browHeight','눈썹 높이','brow',(x,y)=>[0,.0028*brow(x,y),0]);
add('browAngle','눈썹 각도','brow',(x,y)=>[0,.17*(Math.abs(x)-.033)*brow(x,y),0]);
add('browGap','눈썹 간격','brow',(x,y)=>[side(x)*.0025*brow(x,y),0,0]);
add('browArch','눈썹 중앙 곡률','brow',(x,y)=>[0,.0025*brow(x,y)*g(Math.abs(x),.035,.014),0],true);
add('glabellaTension','미간 긴장도','brow',(x,y)=>{const w=brow(x,y)*g(Math.abs(x),.012,.015);return [-side(x)*.001*w,-.0014*w,.0007*w];});
add('noseWidth','코 폭','nose',(x,y)=>[x*.23*nose(x,y),0,0]);
add('noseBridge','콧대 돌출','nose',(x,y)=>[0,0,.0025*g(x,0,.011)*g(y,1.599,.025)]);
add('noseTipDepth','코끝 돌출','nose',(x,y)=>[0,0,.003*g(x,0,.014)*g(y,1.58,.012)]);
add('noseLength','코 길이','nose',(x,y)=>[0,-.0027*nose(x,y)*g(y,1.58,.015),0]);
add('mouthWidth','입 너비','mouth',(x,y)=>[x*.26*lip(x,y),0,0]);
add('mouthDepth','입 돌출','mouth',(x,y)=>[0,0,.0025*lip(x,y)]);
add('mouthHeight','입 위치','mouth',(x,y)=>[0,.0025*lip(x,y),0]);
add('mouthCorner','입꼬리 높이','mouth',(x,y)=>[0,.0027*g(Math.abs(x),.022,.009)*g(y,1.545,.010),0]);
add('lipFullness','입술 두께','mouth',(x,y)=>[0,.32*(y-1.546)*lip(x,y),0],true);
// Hair controls are anchored to the hairline / crown, rather than changing rig or neck.
add('hairVolume','머리카락 볼륨','hair',(x,y,z)=>{const w=smooth(y,1.62,1.70)*(1-smooth(y,1.72,1.735));return [.045*x*w,.0025*w,.05*(z+.002)*w];});
add('fringeLength','앞머리 길이','hair',(x,y,z)=>[0,-.0045*smooth(z,.035,.065)*(1-smooth(y,1.632,1.68))*smooth(y,1.558,1.585),0]);
add('knotHeight','상투 높이','hair',(x,y,z)=>[0,.0045*smooth(y,1.719,1.749)*smooth(-z,.012,.035),0]);
export const SEOLO_RUNTIME_CONTROLS=fields.map(({delta,...c})=>({...c,min:-1,max:1,variationScale:c.detail?.35:.5,...(c.detail?{subgroup:'세부 조정'}:{})}));
export const SEOLO_ANATOMY_HAIR_COUNT=9385;
const napeCounts=[SEOLO_ANATOMY_HAIR_COUNT,4929,2593];
export function seoloLayout(c){const n=c?.hairCount??SEOLO_RUNTIME_LAYOUT.hairCount;if(![SEOLO_RUNTIME_LAYOUT.hairCount,...napeCounts].includes(n))throw Error('지원하지 않는 설오 헤어 토폴로지');return {...SEOLO_RUNTIME_LAYOUT,hairCount:n};}
const NAPE_CONTROL=Object.freeze({id:'napeLength',label:'뒷머리 길이 (±15 mm)',group:'hair',detail:false,min:-1,max:1,variationScale:.5});
const controlsFor=c=>c?.napeControl?[...SEOLO_RUNTIME_CONTROLS,NAPE_CONTROL]:SEOLO_RUNTIME_CONTROLS;
export const seoloRuntimePayload=c=>JSON.stringify({id:c.id,hash:c.glbSha256,layout:seoloLayout(c),version:1,controls:controlsFor(c)});
export function seoloRuntimeBasis(c,basisHash){
 const archived=c.archivedRuntime===true&&c.glbSha256==='88750075f6cb65a33104bd54b6ab85c6e7edda8143fa85ae3bdc3afe490ae964'&&c.asset==='candidates/seolo-runtime-r6-88750075.glb'&&c.source==='topview/face-editor/'+c.asset;
 const current=!c.archivedRuntime&&c.asset==='../assets/characters3d/seolo.glb'&&c.source==='topview/assets/characters3d/seolo.glb';
 if(c.id!==SEOLO_RUNTIME_ID||!(archived||current)||c.sourceSha256!==c.glbSha256)throw Error('설오 게임/편집 모델 정본 등록 오류');
 // The Dec 12 portrait used the same 35 fields and nape morph deltas.
 // Validate both old identities before carrying deltas to the new surface.
 const compatiblePortrait=c.portraitRevision===1&&!archived&&napeCounts.includes(c.hairCount)&&c.napeControl?
  {baseAssetHash:'e5446616db13e5bffc4cf3aa1602fce38983ded255b1e3af077f3c0bcbd40222',
   basisHash:'dc13c9727a2133c40dab795207a12f92f6549df3a6bd8d35f2c0e1cf45ff3c1e'}:null;
 return {characterId:'seolo',compatiblePortrait,candidateId:c.id,baseAssetHash:c.glbSha256,sourceHash:c.glbSha256,basisHash,height:1.72,controls:controlsFor(c),parts:[{role:'face',min:[-.081,-.087,1.478],max:[.081,.085,1.72]},{role:'hair',min:[-.0796,-.09,1.56],max:[.0796,.085,1.7594]}],eye:{min:[0,0,1.60],max:[0,0,1.63]},runtimeSeolo:true,archivedRuntime:archived,userFinished:!!c.userFinished,layout:seoloLayout(c),direct:true};
}
function deltaAt(field,kind,x,y,z){
 const v=field.delta(x,y,z);const w=kind==='face'?face(x,y,z):1;return v.map(a=>a*w/S);
}
const cache=new WeakMap();
function compiled(p,kind,field){
 let m=cache.get(p);if(!m){m=new Map();cache.set(p,m);}
 if(m.has(field.id))return m.get(field.id);
 const out=new Float32Array(p.length*4);
 for(let i=0;i<p.length;i+=3){
  const q=[p[i]*S+T[0],p[i+1]*S+T[1],p[i+2]*S+T[2]],o=i*4,d=deltaAt(field,kind,...q);out.set(d,o);
  for(let a=0;a<3;a++){const plus=q.slice(),minus=q.slice();plus[a]+=EPS*S;minus[a]-=EPS*S;const u=deltaAt(field,kind,...plus),v=deltaAt(field,kind,...minus);for(let k=0;k<3;k++)out[o+3+a*3+k]=(u[k]-v[k])/(2*EPS);}
 }
 m.set(field.id,out);return out;
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function deformSeolo(p,n,indices,parameters,kind,napeMorph){
 const selected=fields.filter(c=>(c.group==='hair')===(kind==='hair')&&(parameters[c.id]??0)!==0);
 for(const [id,v] of Object.entries(parameters))if((id!=='napeLength'&&!fields.some(c=>c.id===id))||!Number.isFinite(v)||Math.abs(v)>1)throw Error('설오 편집값 오류: '+id);
 const nape=kind==='hair'?(parameters.napeLength??0):0;
 if(nape&&(!napeMorph||napeMorph.version!==1))throw Error('뒷머리 길이 기저가 없는 설오 모델입니다.');
 if(!selected.length&&!nape)return {positions:p,normals:n,changed:false,maxMm:0,minAreaRatio:1};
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
  maxMm=Math.max(maxMm,1000*S*Math.hypot(positions[i]-p[i],positions[i+1]-p[i+1],positions[i+2]-p[i+2]));changed=true;
 }
 if(nape){
  const rows=nape<0?napeMorph.short:napeMorph.long,w=Math.abs(nape);
  for(const row of rows){
   const i=row[0]*3;if(!Number.isInteger(row[0])||i<0||i+2>=p.length||row.length!==7||!row.every(Number.isFinite))throw Error('뒷머리 변형 정점 오류');
   for(let k=0;k<3;k++){positions[i+k]+=w*row[k+1]*napeMorph.positionUnit;normals[i+k]+=w*row[k+4]*napeMorph.normalUnit;}
   const len=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(!Number.isFinite(len)||len<1e-9)throw new F03ShapeRangeError('뒷머리 법선 오류');
   for(let k=0;k<3;k++)normals[i+k]/=len;
   maxMm=Math.max(maxMm,1000*S*Math.hypot(positions[i]-p[i],positions[i+1]-p[i+1],positions[i+2]-p[i+2]));
  }
  changed=true;
 }
 return {positions,normals,changed,maxMm,minAreaRatio:verifyF03Triangles(p,positions,indices)};
}
export function readSeoloRuntimeGlb(input){
 const bytes=input instanceof ArrayBuffer?new Uint8Array(input):new Uint8Array(input.buffer,input.byteOffset,input.byteLength),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),l=v.getUint32(12,true),off=28+l;
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length||v.getUint32(16,true)!==0x4e4f534a||v.getUint32(24+l,true)!==0x004e4942||v.getUint32(20+l,true)!==bytes.length-off)throw Error('설오 GLB 구조 오류');
 const document=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+l))),bin=bytes.slice(off),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 function values(id,isIndex=false){const a=document.accessors[id],b=document.bufferViews[a.bufferView];const count=isIndex?1:3,unit={5121:1,5123:2,5125:4,5126:4}[a.componentType],stride=b.byteStride??unit*count,offset=(b.byteOffset??0)+(a.byteOffset??0);
  if(!unit||b.buffer!==0||a.sparse||b.extensions?.EXT_meshopt_compression||(!isIndex&&(a.type!=='VEC3'||a.componentType!==5126))||(isIndex&&a.type!=='SCALAR')||offset+(a.count-1)*stride+unit*count>bin.length)throw Error('설오 편집 접근자 구조 오류');
  const get={5121:'getUint8',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];const values=(isIndex?Uint32Array:Float32Array).from({length:a.count*count},(_,i)=>dv[get](offset+Math.floor(i/count)*stride+(i%count)*unit,true));return {a,offset,stride,values};
 }
 const parts=['face','hair'].map(kind=>{const p=document.meshes?.[SEOLO_RUNTIME_LAYOUT.mesh]?.primitives?.[SEOLO_RUNTIME_LAYOUT[kind]];if(!p||document.accessors[p.attributes.POSITION].count!==SEOLO_RUNTIME_LAYOUT[kind+'Count']&&!(kind==='hair'&&napeCounts.includes(document.accessors[p.attributes.POSITION].count)))throw Error('설오 게임 모델 토폴로지가 변경되었습니다. 편집 기저를 재생성해야 합니다.');return {kind,p,position:values(p.attributes.POSITION),normal:values(p.attributes.NORMAL),indices:values(p.indices,true).values,napeMorph:p.extras?.seoloNapeMorph};});
 return {document,bin,dv,parts};
}
export function bakeSeoloRuntimeGlb(input,parameters){
 const {document,bin,dv,parts}=readSeoloRuntimeGlb(input);
 let changed=false;
 for(const {kind,position,normal,indices,napeMorph} of parts){
  const r=deformSeolo(position.values,normal.values,indices,parameters,kind,napeMorph);if(!r.changed)continue;changed=true;const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<r.positions.length;i++){const k=i%3,j=Math.floor(i/3);dv.setFloat32(position.offset+j*position.stride+k*4,r.positions[i],true);dv.setFloat32(normal.offset+j*normal.stride+k*4,r.normals[i],true);lo[k]=Math.min(lo[k],r.positions[i]);hi[k]=Math.max(hi[k],r.positions[i]);}
  position.a.min=lo;position.a.max=hi;
 }
 if(!changed)return input instanceof ArrayBuffer?new Uint8Array(input):input;
 const json=new TextEncoder().encode(JSON.stringify(document)),length=(json.length+3)&~3,out=new Uint8Array(28+length+bin.length),h=new DataView(out.buffer);
 h.setUint32(0,0x46546c67,true);h.setUint32(4,2,true);h.setUint32(8,out.length,true);h.setUint32(12,length,true);h.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+length);out.set(json,20);h.setUint32(20+length,bin.length,true);h.setUint32(24+length,0x004e4942,true);out.set(bin,28+length);return out;
}
