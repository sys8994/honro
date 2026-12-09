// R5 research-only semantic controls. Do not register as game canonical or R4 save basis.
import {verifyV7Triangles,V7ShapeRangeError,resolveWideEdit} from './sodan-v7.mjs';
export const BASIS_ID='sodan-v9-r5-pilot-r1';
export const ASSET_SHA256='30c2abbda1b8e60e1575c56006271148dbd52482e0259acbfe8b1b091d8f8615';
export const ASSET_PATH='../../art/characters3d/sodan/vita-review/r5/sodan-r5-pilot.glb';
export const CONTROLS=Object.freeze([
  {id:'chinRoundness',label:'턱끝 곡률',ends:'뾰족 ↔ 둥근',unit:'mm',group:'턱'},
  {id:'jawAngleWidth',label:'하악각 폭',ends:'좁게 ↔ 넓게',unit:'mm',group:'턱'},
  {id:'radixHeight',label:'코뿌리 높이',ends:'낮게 ↔ 높게',unit:'mm',group:'코'},
  {id:'radixDepth',label:'코뿌리 전후',ends:'후퇴 ↔ 돌출',unit:'mm',group:'코'},
  {id:'tipRotation',label:'코끝 회전',ends:'하향 ↔ 상향',unit:'°',group:'코'},
  {id:'columellaRecess',label:'코 밑 전이 깊이',ends:'돌출 ↔ 후퇴',unit:'mm',group:'코'}
]);
export const ZERO=Object.freeze(Object.fromEntries(CONTROLS.map(c=>[c.id,0])));
export function parsePilotGlb(input){
  const bytes=new Uint8Array(input.buffer??input,input.byteOffset??0,input.byteLength),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length)throw Error('잘못된 GLB');
  const len=v.getUint32(12,true),off=28+len;
  if(v.getUint32(16,true)!==0x4e4f534a||v.getUint32(24+len,true)!==0x004e4942||v.getUint32(20+len,true)!==bytes.length-off)throw Error('잘못된 GLB chunk');
  let json='';for(let i=20;i<20+len;i+=8192)json+=String.fromCharCode(...bytes.subarray(i,Math.min(i+8192,20+len)));
  const doc=JSON.parse(json),mesh=doc.meshes[0],names=CONTROLS.flatMap(c=>[c.id+'_minus',c.id+'_plus']);
  if(doc.asset.extras?.basisId!==BASIS_ID||doc.asset.extras?.reviewOnly!==true||mesh.primitives.length!==14||JSON.stringify(mesh.extras?.targetNames)!==JSON.stringify(names)||mesh.weights.length!==names.length||doc.nodes.some(n=>n.weights))throw Error('R5 연구 후보 형상 기저 불일치');
  const acc=id=>{const a=doc.accessors[id],b=doc.bufferViews[a.bufferView],o=off+(b.byteOffset??0)+(a.byteOffset??0);
    if(b.buffer!==0||a.sparse||b.byteStride)throw Error('Unexpected accessor');
    if(a.componentType===5126&&a.type==='VEC3')return Float32Array.from({length:a.count*3},(_,j)=>v.getFloat32(o+j*4,true));
    if(a.componentType===5123&&a.type==='SCALAR')return Uint16Array.from({length:a.count},(_,j)=>v.getUint16(o+j*2,true));
    throw Error('Unexpected R5 accessor type');
  };
  const primitives=mesh.primitives.map((p,i)=>{const positions=acc(p.attributes.POSITION),normals=acc(p.attributes.NORMAL),indices=acc(p.indices),targets=p.targets.map(t=>({p:acc(t.POSITION),n:acc(t.NORMAL)}));
    if(targets.length!==names.length||targets.some(t=>t.p.length!==positions.length||t.n.length!==normals.length))throw Error('Target length mismatch');
    if(i!==8&&targets.some(t=>t.p.some(x=>x!==0)||t.n.some(x=>x!==0)))throw Error('Unexpected non-face target');
    return {positions,normals,indices,targets};
  });
  if(primitives[8].positions.length!==588*3)throw Error('R5 face topology mismatch');
  const parameters=Object.fromEntries(CONTROLS.map((c,i)=>{const a=mesh.weights[2*i],b=mesh.weights[2*i+1];if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0||a>1||b>1||(a>0&&b>0))throw Error('Invalid paired weight');return [c.id,b-a];}));
  return {doc,bin:bytes.slice(off),primitives,parameters};
}
export function weightsOf(p){
  if(!p||typeof p!=='object'||Object.keys(p).length!==CONTROLS.length||Object.keys(p).some(k=>!Object.hasOwn(ZERO,k)))throw Error('R5 parameter schema mismatch');
  return CONTROLS.flatMap(({id})=>{const v=p[id];if(!Number.isFinite(v)||Math.abs(v)>1)throw Error('Invalid parameter '+id);return [Math.max(0,-v),Math.max(0,v)];});
}
function metrics(p){
  const mean=(ids,k)=>ids.reduce((s,i)=>s+p[3*i+k],0)/ids.length;
  const center=[399,400,407,398],shoulder=[15,16,17,273,274,275],jaw=[26,12,13,14,260,261,262,263,264,265],root=[113,122,123],tip=[169,170,168,443],base=[165,164,441];
  return [1000*(mean(center,1)-mean(shoulder,1)),2000*jaw.reduce((s,i)=>s+Math.abs(p[3*i]+.00009),0)/jaw.length,1000*mean(root,1),1000*mean(root,2),Math.atan2(mean(tip,1)-.858,mean(tip,2)-.114)*180/Math.PI,1000*(mean(tip,2)-mean(base,2))];
}
export function pilotEvaluator(parsed){
  const {positions,indices,targets}=parsed.primitives[8],base=metrics(positions);
  const check=p=>{
    const weights=weightsOf(p),next=Float32Array.from(positions,(x,i)=>x+targets.reduce((s,t,j)=>s+t.p[i]*weights[j],0));
    const minAreaRatio=verifyV7Triangles(positions,next,indices);
    if(minAreaRatio<.25)throw new V7ShapeRangeError('연구 후보의 면적 안전 범위를 벗어났습니다.');
    const response=Object.fromEntries(CONTROLS.map((c,i)=>[c.id,metrics(next)[i]-base[i]]));
    return {weights,positions:next,minAreaRatio,response};
  };
  const edit=(previous,id,value)=>{
    if(!Object.hasOwn(ZERO,id))throw Error('Unknown control');
    weightsOf(previous);const requested={...previous,[id]:value};weightsOf(requested);
    const result=resolveWideEdit(previous,requested,check);
    return {...result,requested:value,applied:result.parameters[id],...check(result.parameters)};
  };
  return {check,edit};
}
export function profileOf(parameters){weightsOf(parameters);return {schema:'HONRO-HCE-R5-pilot/1',basisId:BASIS_ID,assetSha256:ASSET_SHA256,parameters:{...parameters}};}
export function readProfile(profile){
  if(profile?.schema!=='HONRO-HCE-R5-pilot/1'||profile.basisId!==BASIS_ID||profile.assetSha256!==ASSET_SHA256)throw Error('다른 얼굴 에디터의 저장 파일입니다.');
  weightsOf(profile.parameters);return {...profile.parameters};
}
export function exportPilotGlb(parsed,parameters){
  const {weights}=pilotEvaluator(parsed).check(parameters),doc=JSON.parse(JSON.stringify(parsed.doc));doc.meshes[0].weights=weights;
  const json=JSON.stringify(doc),len=(json.length+3)&~3,bin=parsed.bin,out=new Uint8Array(28+len+bin.length),v=new DataView(out.buffer);
  v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,out.length,true);v.setUint32(12,len,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+len);
  for(let i=0;i<json.length;i++){const c=json.charCodeAt(i);if(c>127)throw Error('Unexpected non-ASCII GLB metadata');out[20+i]=c;}
  v.setUint32(20+len,bin.length,true);v.setUint32(24+len,0x004e4942,true);out.set(bin,28+len);return out;
}
