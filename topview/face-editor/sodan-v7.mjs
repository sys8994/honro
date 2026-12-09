// Sodan V7: native GLB bind-space metres (X lateral, Y up, Z forward).
// V7 has a different topology from HCE R3. Never reuse the R3 vertex atlas.
export const V7_HASH='ce57221c8bfb7facd0e02a703f8951f4d5c7677e992de6ec0bd1224021ae53f1';
export const V7_R1_ID='sodan-v7-bind-r1';
export const V7_ID='sodan-v7-bind-r2';
export const V7_COUNTS=[7583,374,74,260,150,110,122,122,588,180,352,142,258,1051];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const s=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const g=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const front=z=>s(z,.035,.105);
const neck=y=>s(y,.774,.815);
const eye=(x,y,z)=>g(Math.abs(x),.034,.033)*g(y,.883,.028)*s(z,.035,.087);
const brow=(x,y,z)=>g(Math.abs(x),.041,.037)*g(y,.909,.018)*s(z,.035,.092);
const mouth=(x,y,z)=>g(x,0,.041)*g(y,.818,.018)*s(z,.038,.092);
const cheek=(x,y,z)=>g(Math.abs(x),.064,.030)*g(y,.851,.034)*s(z,.025,.080);
const jaw=(x,y,z)=>g(y,.795,.024)*s(z,.025,.083);
const nose=(x,y,z)=>g(x,0,.023)*g(y,.850,.025)*s(z,.076,.123);
const hairMask=(x,y,z)=>s(y,.77,.85);
const fields=[];
function add(id,label,group,delta,detail=false,scope='face'){
  fields.push({id,label,group,delta,detail,scope,variationScale:detail?.48:.65});
}
// Conservative ranges: the base has an authored stylized face and several
// disconnected but contacting surfaces; all face surfaces share these maps.
add('headWidth','두상 폭','face',(x,y,z)=>[.055*x*neck(y),0,0],false,'head');
add('headHeight','두상 높이','face',(x,y,z)=>[0,.060*(y-.855)*neck(y),0],false,'head');
add('headDepth','두상 깊이','face',(x,y,z)=>[0,0,.045*(z-.018)*neck(y)],false,'head');
add('faceWidth','얼굴 폭','face',(x,y,z)=>[.055*x*front(z)*neck(y),0,0]);
add('malarWidth','광대 폭','face',(x,y,z)=>[Math.sign(x)*.0035*cheek(x,y,z),0,0]);
add('malarDepth','광대 돌출','face',(x,y,z)=>[0,0,.0034*cheek(x,y,z)]);
add('jawWidth','아래턱 폭','face',(x,y,z)=>[.07*x*jaw(x,y,z),0,0]);
add('chinWidth','턱끝 폭','face',(x,y,z)=>[.12*x*jaw(x,y,z)*g(x,0,.035),0,0],true);
add('chinHeight','턱끝 길이','face',(x,y,z)=>[0,-.0036*jaw(x,y,z)*g(x,0,.032),0]);
add('chinDepth','턱끝 돌출','face',(x,y,z)=>[0,0,.0035*jaw(x,y,z)*g(x,0,.038)]);
add('neckVolume','목 굵기','face',(x,y,z)=>{const w=s(y,.734,.777)*(1-s(y,.791,.826));return [.045*x*w,0,.04*(z-.015)*w];},true);
add('eyeOpeningWidth','개안 가로 폭','eye',(x,y,z)=>[.15*(x-Math.sign(x)*.034)*eye(x,y,z),0,0]);
add('eyeOpeningHeight','개안 세로 높이','eye',(x,y,z)=>[0,.20*(y-.883)*eye(x,y,z),0]);
add('eyeSize','눈 크기','eye',(x,y,z)=>{const w=eye(x,y,z);return [.095*(x-Math.sign(x)*.034)*w,.095*(y-.883)*w,.055*(z-.092)*w];});
add('eyeSpacing','눈 사이 간격','eye',(x,y,z)=>[Math.sign(x)*.0026*eye(x,y,z)*s(Math.abs(x),0,.017),0,0]);
add('outerLid','눈꼬리 각도','eye',(x,y,z)=>[0,.12*(Math.abs(x)-.034)*eye(x,y,z),0]);
add('upperLid','윗눈꺼풀 높이','eye',(x,y,z)=>[0,.0028*s(y,.881,.889)*eye(x,y,z),0],true);
add('lowerLid','아랫눈꺼풀 높이','eye',(x,y,z)=>[0,.0026*(1-s(y,.877,.885))*eye(x,y,z),0],true);
add('browHeight','눈썹 높이','brow',(x,y,z)=>[0,.0038*brow(x,y,z),0]);
add('browAngle','눈썹 각도','brow',(x,y,z)=>[0,.115*(Math.abs(x)-.035)*brow(x,y,z),0]);
add('browGap','눈썹 간격','brow',(x,y,z)=>[Math.sign(x)*.0022*brow(x,y,z)*s(Math.abs(x),0,.018),0,0],true);
add('noseWidth','코 폭','nose',(x,y,z)=>[.14*x*nose(x,y,z),0,0]);
add('noseTipDepth','코끝 돌출','nose',(x,y,z)=>[0,0,.0042*nose(x,y,z)]);
add('noseBridge','콧대 돌출','nose',(x,y,z)=>[0,0,.0032*g(x,0,.014)*g(y,.870,.023)*s(z,.073,.115)],true);
add('noseLength','코 길이','nose',(x,y,z)=>[0,-.0034*nose(x,y,z),0]);
add('mouthWidth','입 너비','mouth',(x,y,z)=>[.14*x*mouth(x,y,z),0,0]);
add('mouthDepth','입 돌출','mouth',(x,y,z)=>[0,0,.0036*mouth(x,y,z)]);
add('mouthHeight','입 위치','mouth',(x,y,z)=>[0,.0032*mouth(x,y,z),0]);
add('mouthCorner','입꼬리 높이','mouth',(x,y,z)=>[0,.0026*g(Math.abs(x),.022,.014)*g(y,.818,.014)*s(z,.055,.102),0]);
add('lipFullness','입술 두께','mouth',(x,y,z)=>[0,.18*(y-.818)*mouth(x,y,z),0],true);
add('hairWidth','머리 폭','hair',(x,y,z)=>[.045*x*hairMask(x,y,z),0,0],false,'hair');
add('hairHeight','정수리 볼륨','hair',(x,y,z)=>[0,.006*s(y,.895,1.01),0],false,'hair');
add('hairVolume','머리 앞뒤 볼륨','hair',(x,y,z)=>[0,0,.045*(z-.010)*hairMask(x,y,z)],false,'hair');
add('parting','가르마 위치','hair',(x,y,z)=>[.005*g(y,.950,.043)*s(z,.045,.105)*(1-s(Math.abs(x),.055,.105)),0,0],false,'hair');
add('fringeVolume','앞머리 깊이','hair',(x,y,z)=>[0,0,.0035*g(y,.925,.053)*s(z,.045,.100)],false,'hair');
add('knotLength','묶은 머리 길이','hair',(x,y,z)=>[0,-.005*(1-s(y,.81,.90))*(1-s(z,-.070,-.015)),0],true,'hair');
add('knotWidth','묶은 머리 폭','hair',(x,y,z)=>[.06*x*(1-s(z,-.065,-.010)),0,0],true,'hair');

// R1 fields are retained exactly for saved presets. New primary controls use
// larger, anatomically located fields with their own bounded amplitudes.
const oldFields=fields.slice();
const oldSet=new Set(oldFields);
const controlOf=({delta,scope,...control})=>control;
export const V7_R1_CONTROLS=oldFields.map(controlOf);
const core=(id,label,group,delta,scope='face')=>add(id,label,group,delta,false,scope);
const facialFront=z=>s(z,.045,.105);
const radialEye=(x,y,z)=>g(Math.abs(x),.036,.038)*g(y,.884,.036)*s(z,.035,.083);
const lipRegion=(x,y,z)=>g(x,0,.038)*g(y,.819,.023)*s(z,.045,.095);
const lowerFace=(x,y,z)=>s(y,.753,.782)*(1-s(y,.823,.857))*s(z,.020,.078);
core('foreheadProjection','이마 돌출 / 후퇴','face',(x,y,z)=>[0,0,.011*g(x,0,.085)*g(y,.944,.049)*s(y,.899,.920)*s(z,.035,.095)],'head');
core('faceOval','볼·하관 윤곽 폭','face',(x,y,z)=>[.14*x*g(y,.823,.045)*facialFront(z)*neck(y),0,0]);
core('lowerFaceLength','하관 길이','face',(x,y,z)=>[0,-.008*lowerFace(x,y,z),0]);
core('chinProjection','턱끝 전후 위치','face',(x,y,z)=>[0,0,.008*g(x,0,.047)*g(y,.785,.023)*facialFront(z)*s(y,.753,.782)]);
core('midfaceLength','중안부 길이 (눈–코)','face',(x,y,z)=>[0,.007*g(y,.886,.039)*facialFront(z),0]);
core('radixProjection','코뿌리 / 미간 깊이','nose',(x,y,z)=>[0,0,.010*g(x,0,.023)*g(y,.893,.021)*s(z,.058,.106)]);
core('dorsumProjection','콧대 중간 돌출','nose',(x,y,z)=>[0,0,.0075*g(x,0,.019)*g(y,.867,.018)*s(z,.074,.114)]);
core('tipProjection','코끝 전후 위치','nose',(x,y,z)=>[0,0,.010*g(x,0,.021)*g(y,.846,.015)*s(z,.090,.123)]);
core('alarWidth','콧방울 폭','nose',(x,y,z)=>[.32*x*g(x,0,.028)*g(y,.840,.017)*s(z,.078,.122),0,0]);
core('eyeSpan','눈 전체 가로 크기','eye',(x,y,z)=>[.27*(x-Math.sign(x)*.0315)*radialEye(x,y,z)*s(Math.abs(x),0,.013),0,0]);
core('eyeAperture','눈 전체 세로 개안','eye',(x,y,z)=>[0,.34*(y-.884)*radialEye(x,y,z),0]);
core('eyeTilt','눈꼬리 기울기','eye',(x,y,z)=>[0,.23*(Math.abs(x)-.0315)*radialEye(x,y,z),0]);
core('eyeSocketDepth','눈·안와 전후 깊이','eye',(x,y,z)=>[0,0,.008*radialEye(x,y,z)]);
core('lipProjection','입술·입 주변 돌출','mouth',(x,y,z)=>[0,0,.010*lipRegion(x,y,z)]);
core('lipSpan','입 전체 너비','mouth',(x,y,z)=>[.30*x*lipRegion(x,y,z),0,0]);
core('upperLipVolume','윗입술 높이','mouth',(x,y,z)=>[0,.0026*g(x,0,.032)*g(y,.825,.013)*s(y,.813,.824)*s(z,.075,.109),0]);
core('lowerLipVolume','아랫입술 높이','mouth',(x,y,z)=>[0,-.0026*g(x,0,.032)*g(y,.811,.013)*(1-s(y,.812,.823))*s(z,.075,.109),0]);
// Change the central lid arc without translating the eye corners; the
// shared spatial warp follows skin, liner, lashes and ocular attachments.
core('eyeUpperArc','윗눈꺼풀 곡률','eye',(x,y,z)=>[0,.0034*g(Math.abs(x),.032,.016)*g(y,.892,.012)*s(z,.055,.099),0]);
core('eyeLowerArc','아랫눈꺼풀 곡률','eye',(x,y,z)=>[0,-.0030*g(Math.abs(x),.032,.017)*g(y,.875,.012)*s(z,.055,.099),0]);
core('mouthGap','입술 사이 개방','mouth',(x,y,z)=>[0,.38*(y-.816)*g(x,0,.031)*g(y,.816,.009)*s(z,.078,.111),0]);
core('browArch','눈썹 중앙 곡률','brow',(x,y,z)=>[0,.0042*g(Math.abs(x),.046,.020)*g(y,.913,.020)*s(z,.045,.105),0]);
const fineIds=new Set(['faceWidth','chinHeight','chinDepth','eyeOpeningWidth','eyeOpeningHeight','eyeSize','outerLid','upperLid','lowerLid','noseWidth','noseTipDepth','noseBridge','mouthWidth','mouthDepth','lipFullness']);
export const V7_CONTROLS=fields.map(c=>({...controlOf(c),...(fineIds.has(c.id)?{detail:true,subgroup:'미세 조정 (V7)'}:{})}));
export const v7R1BasisPayload=()=>JSON.stringify({id:V7_R1_ID,hash:V7_HASH,controls:V7_R1_CONTROLS});

export const v7BasisPayload=()=>JSON.stringify({id:V7_ID,hash:V7_HASH,controls:V7_CONTROLS});
// The header is an identity contract; bump V7_ID if any deformation changes.
export function v7Basis(basisHash){
  return {characterId:'sodan',candidateId:V7_ID,baseAssetHash:V7_HASH,sourceHash:V7_HASH,basisHash,
    height:1.60,controls:V7_CONTROLS,parts:[{role:'face'},{role:'hair',max:[0,0,1.60]}],
    eye:{min:[0,0,1.45],max:[0,0,1.48]},v7:true};
}
export function v7R1Basis(basisHash){return {...v7Basis(basisHash),candidateId:V7_R1_ID,controls:V7_R1_CONTROLS};}
export function makeV7Warp(parameters){
  const active=[];
  for(const c of fields){
    const value=parameters[c.id]??0;
    if(!Number.isFinite(value)||Math.abs(value)>1)throw Error('Invalid Sodan V7 parameter '+c.id);
    if(value)active.push([c,value]);
  }
  // Multiple maximal sliders should not compound into an unrestricted warp.
  const gain=Math.min(1,3/Math.max(1,active.reduce((n,[c,v])=>n+(oldSet.has(c)?Math.abs(v):0),0)));
  // Group-local safety budgets apply only to unusually large same-region stacks.
  // A nose change never attenuates an eye or lip slider. R1-only presets remain exact.
  const limits={face:2.8,nose:2.5,eye:2.5,mouth:1.8,brow:1};
  const totals={};for(const [c,v] of active)if(!oldSet.has(c))totals[c.group]=(totals[c.group]??0)+Math.abs(v);
  const groupGain=Object.fromEntries(Object.entries(totals).map(([g,n])=>[g,Math.min(1,limits[g]/n)]));
  return {active:!!active.length,map(x,y,z,primitive){
    if(primitive===0||primitive===12)return [x,y,z];
    let X=x,Y=y,Z=z;
    for(const [c,v] of active){
      if(primitive===13?c.scope==='face':c.scope==='hair')continue;
      const d=c.delta(x,y,z),w=v*(oldSet.has(c)?gain:groupGain[c.group]);
      X+=d[0]*w;Y+=d[1]*w;Z+=d[2]*w;
    }
    return [X,Y,Z];
  }};
}

/* R3: independently calibrated signed fields. R1/R2 remain immutable for
   exact legacy profile migration and the historical V8 fitting script.
   No normalization by the number/sum of sliders; unsafe combinations fail
   explicitly, rather than silently changing already-adjusted controls. */
export const V7_DIRECT_ID='sodan-v7-bind-r3';
export const V7_DIRECT_GAINS=Object.freeze({"headWidth":1.2,"headHeight":1,"headDepth":1.1,"faceWidth":1.1,"malarWidth":2.4,"malarDepth":2.5,"jawWidth":2.7,"chinWidth":2.6,"chinHeight":1.2,"chinDepth":1.2,"neckVolume":1.1,"eyeOpeningWidth":2.1,"eyeOpeningHeight":1.8,"eyeSize":2.7,"eyeSpacing":3,"outerLid":2.6,"upperLid":1.2,"lowerLid":1.3,"browHeight":2.2,"browAngle":3,"browGap":2.1,"noseWidth":3,"noseTipDepth":1,"noseBridge":1.5,"noseLength":2.3,"mouthWidth":1.8,"mouthDepth":1.2,"mouthHeight":2.5,"mouthCorner":3,"lipFullness":3,"hairWidth":1.5,"hairHeight":1.3,"hairVolume":1.3,"parting":1.6,"fringeVolume":2.2,"knotLength":1,"knotWidth":1,"foreheadProjection":1,"faceOval":1.2,"lowerFaceLength":1,"chinProjection":1,"midfaceLength":1.1,"radixProjection":1,"dorsumProjection":1.1,"tipProjection":1,"alarWidth":2.1,"eyeSpan":1.5,"eyeAperture":1.5,"eyeTilt":1.8,"eyeSocketDepth":1,"lipProjection":1,"lipSpan":1.6,"upperLipVolume":1.7,"lowerLipVolume":1.7,"eyeUpperArc":2.3,"eyeLowerArc":2.6,"mouthGap":1.7,"browArch":2});
const directMaxMm={"headWidth":7.6,"headHeight":10.53,"headDepth":7.65,"faceWidth":4.19,"malarWidth":7.82,"malarDepth":7.92,"jawWidth":7.98,"chinWidth":4.5,"chinHeight":4.31,"chinDepth":4.19,"neckVolume":4.38,"eyeOpeningWidth":4.42,"eyeOpeningHeight":4.32,"eyeSize":4.35,"eyeSpacing":7.8,"outerLid":4.38,"upperLid":3.21,"lowerLid":3.21,"browHeight":7.92,"browAngle":6.48,"browGap":4.38,"noseWidth":3.71,"noseTipDepth":4.16,"noseBridge":4.36,"noseLength":7.75,"mouthWidth":4.38,"mouthDepth":4.32,"mouthHeight":8,"mouthCorner":7.7,"lipFullness":4.07,"hairWidth":7.77,"hairHeight":7.8,"hairVolume":7.72,"parting":8,"fringeVolume":7.7,"knotLength":5,"knotWidth":5.16,"foreheadProjection":10.99,"faceOval":7.71,"lowerFaceLength":8,"chinProjection":7.94,"midfaceLength":7.7,"radixProjection":9.73,"dorsumProjection":7.91,"tipProjection":9.95,"alarWidth":7.17,"eyeSpan":7.75,"eyeAperture":7.62,"eyeTilt":7.92,"eyeSocketDepth":7.99,"lipProjection":9.99,"lipSpan":7.82,"upperLipVolume":4.4,"lowerLipVolume":4.42,"eyeUpperArc":7.82,"eyeLowerArc":7.78,"mouthGap":2.49,"browArch":7.78};
export const V7_DIRECT_CONTROLS=V7_CONTROLS.map(c=>({...c,mm:'단독 최대 정점 변위 약 '+directMaxMm[c.id].toFixed(1)+' mm (V7 기저 좌표)'}));
export const directBasisPayload=()=>JSON.stringify({id:V7_DIRECT_ID,hash:V7_HASH,controls:V7_DIRECT_CONTROLS,gains:V7_DIRECT_GAINS});
export const directBasis=hash=>({...v7Basis(hash),candidateId:V7_DIRECT_ID,controls:V7_DIRECT_CONTROLS,direct:true});
export function migrateV7Parameters(parameters){
  let oldTotal=0;const totals={};
  for(const c of fields){const v=Math.abs(parameters[c.id]??0);if(oldSet.has(c))oldTotal+=v;else totals[c.group]=(totals[c.group]??0)+v;}
  const limits={face:2.8,nose:2.5,eye:2.5,mouth:1.8,brow:1};
  return Object.fromEntries(fields.map(c=>{
    const v=parameters[c.id]??0;
    const gain=oldSet.has(c)?Math.min(1,3/Math.max(1,oldTotal)):Math.min(1,limits[c.group]/(totals[c.group]||1));
    return [c.id,v*gain/V7_DIRECT_GAINS[c.id]];
  }));
}
const applies=(c,i)=>i!==0&&i!==12&&(i===13?c.scope!=='face':c.scope!=='hair');
export function makeV7DirectWarp(parameters,limits=null){
  const weights=[];
  for(const c of fields){
    const value=parameters[c.id]??0;
    const [lo,hi]=limits?.[c.id]??[-1,1];
    if(!Number.isFinite(value)||value<lo||value>hi)throw Error('Invalid direct Sodan parameter '+c.id);
    if(value)weights.push([c,value*V7_DIRECT_GAINS[c.id]]);
  }
  return {direct:true,active:!!weights.length,weights,map(x,y,z,i){
    let X=x,Y=y,Z=z;
    for(const [c,v] of weights){if(!applies(c,i))continue;const d=c.delta(x,y,z);X+=v*d[0];Y+=v*d[1];Z+=v*d[2];}
    return [X,Y,Z];
  }};
}
// A linear field and its derivatives depend only on the immutable source
// vertex, not the slider values. Cache them lazily per source array; this
// removes Gaussian/finite-difference evaluation from subsequent drag frames.
const compiledFields=new WeakMap();
function compiledField(positions,primitive,c){
  let map=compiledFields.get(positions);
  if(!map){map=new Map();compiledFields.set(positions,map);}
  const key=primitive+':'+c.id;
  if(map.has(key))return map.get(key);
  const data=new Float64Array(positions.length*4),h=1e-5;
  for(let i=0;i<positions.length;i+=3){
    const p=[positions[i],positions[i+1],positions[i+2]],off=i*4;
    data.set(c.delta(...p),off);
    for(let a=0;a<3;a++){
      const plus=p.slice(),minus=p.slice();plus[a]+=h;minus[a]-=h;
      const u=c.delta(...plus),v=c.delta(...minus);
      for(let j=0;j<3;j++)data[off+3+a*3+j]=(u[j]-v[j])/(2*h);
    }
  }
  map.set(key,data);return data;
}
export class V7ShapeRangeError extends Error {constructor(message){super(message);this.name='V7ShapeRangeError';}}
function deformDirect(positions,normals,primitive,warp,outputP,outputN){
  outputP.set(positions);outputN.set(normals);
  const active=warp.weights.filter(([c])=>applies(c,primitive));
  if(!active.length)return {positions:outputP,normals:outputN,changed:false};
  const total=new Float64Array(positions.length*4);
  for(const [c,w] of active){const data=compiledField(positions,primitive,c);for(let i=0;i<total.length;i++)total[i]+=w*data[i];}
  let changed=false;
  for(let i=0;i<positions.length;i+=3){
    const o=i*4,dx=total[o],dy=total[o+1],dz=total[o+2];
    if(Math.hypot(dx,dy,dz)<1e-9)continue;
    const a=[1+total[o+3],total[o+4],total[o+5]],b=[total[o+6],1+total[o+7],total[o+8]],c=[total[o+9],total[o+10],1+total[o+11]];
    const co=[cross(b,c),cross(c,a),cross(a,b)],det=co[0].reduce((n,x,j)=>n+x*a[j],0);
    if(!Number.isFinite(det)||det<.35)throw new V7ShapeRangeError('국소 메시 변형 안전 범위를 벗어났습니다.');
    const n=[0,1,2].map(j=>co[0][j]*normals[i]+co[1][j]*normals[i+1]+co[2][j]*normals[i+2]),len=Math.hypot(...n);
    if(!Number.isFinite(len)||len<1e-10)throw new V7ShapeRangeError('유효하지 않은 법선입니다.');
    outputP[i]=positions[i]+dx;outputP[i+1]=positions[i+1]+dy;outputP[i+2]=positions[i+2]+dz;
    outputN.set(n.map(x=>x/len),i);changed=true;
  }
  return {positions:outputP,normals:outputN,changed};
}
const areaVector=(p,a,b,c)=>{
  a*=3;b*=3;c*=3;
  return cross([p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]]);
};
export function verifyV7Triangles(base,next,indices){
  let minimum=1;
  for(let j=0;j<indices.length;j+=3){
    const a=areaVector(base,indices[j],indices[j+1],indices[j+2]),m=Math.hypot(...a);
    if(m<1e-10)continue;
    const b=areaVector(next,indices[j],indices[j+1],indices[j+2]),ratio=Math.hypot(...b)/m;
    if(!Number.isFinite(ratio)||ratio<.1||a.reduce((s,v,k)=>s+v*b[k],0)<0)
      throw new V7ShapeRangeError('삼각형 반전 또는 붕괴 위험이 있어 조정을 적용하지 않았습니다.');
    minimum=Math.min(minimum,ratio);
  }
  return minimum;
}

const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function deformV7(positions,normals,primitive,warp,outputP=positions.slice(),outputN=normals.slice()){
  if(positions.length!==V7_COUNTS[primitive]*3||normals.length!==positions.length)throw Error('Sodan V7 primitive layout mismatch');
  if(warp.direct)return deformDirect(positions,normals,primitive,warp,outputP,outputN);
  outputP.set(positions);outputN.set(normals);
  let changed=false;
  if(!warp.active||primitive===0||primitive===12)return {positions:outputP,normals:outputN,changed};
  for(let i=0;i<positions.length;i+=3){
    const p=[positions[i],positions[i+1],positions[i+2]],q=warp.map(...p,primitive);
    if(Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])<1e-9)continue;
    const h=1e-5,J=[];
    for(let a=0;a<3;a++){
      const plus=p.slice(),minus=p.slice();plus[a]+=h;minus[a]-=h;
      const u=warp.map(...plus,primitive),v=warp.map(...minus,primitive);
      J.push(u.map((x,j)=>(x-v[j])/(2*h)));
    }
    const co=[cross(J[1],J[2]),cross(J[2],J[0]),cross(J[0],J[1])];
    const det=co[0].reduce((n,x,j)=>n+x*J[0][j],0);
    if(!Number.isFinite(det)||det<.35)throw Error('Sodan V7 deformation exceeds local safety range');
    const n=[0,1,2].map(j=>co[0][j]*normals[i]+co[1][j]*normals[i+1]+co[2][j]*normals[i+2]);
    const len=Math.hypot(...n);
    if(!Number.isFinite(len)||len<1e-10)throw Error('Invalid Sodan V7 normal');
    outputP.set(q,i);outputN.set(n.map(x=>x/len),i);changed=true;
  }
  return {positions:outputP,normals:outputN,changed};
}
export function readV7Glb(input){
  const bytes=new Uint8Array(input.buffer??input,input.byteOffset??0,input.byteLength);
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length)throw Error('Invalid V7 GLB');
  const jsonLength=view.getUint32(12,true),binOffset=28+jsonLength;
  if(view.getUint32(16,true)!==0x4e4f534a||view.getUint32(24+jsonLength,true)!==0x004e4942||view.getUint32(20+jsonLength,true)!==bytes.length-binOffset)throw Error('Invalid V7 chunks');
  // V7 JSON is ASCII. TextDecoder is available in browser/Node, but this also
  // permits simple reproducibility using a standalone JS interpreter.
  let json='';for(let i=20;i<20+jsonLength;i+=8192)json+=String.fromCharCode(...bytes.subarray(i,Math.min(i+8192,20+jsonLength)));
  const document=JSON.parse(json),bin=bytes.slice(binOffset),dv=new DataView(bin.buffer);
  const primitives=document.meshes[0].primitives;
  if(document.asset.generator!=='HONRO Sodan V7 face and groom refinement'||primitives.length!==14||
     document.animations.length!==52||document.skins[0].joints.length!==67||document.images.length!==9)throw Error('Expected exact V7 structure');
  const floats=id=>{
    const a=document.accessors[id],v=document.bufferViews[a.bufferView];
    if(a.componentType!==5126||a.type!=='VEC3'||a.sparse||(v.byteStride??12)!==12||v.buffer!==0)throw Error('Unexpected V7 accessor');
    const offset=(v.byteOffset??0)+(a.byteOffset??0);
    return {a,offset,values:Float32Array.from({length:a.count*3},(_,i)=>dv.getFloat32(offset+4*i,true))};
  };
  return {bytes,document,bin,dv,primitives,floats};
}
export function bakeV7Glb(input,parameters,evaluator=makeV7Warp){
  const warp=evaluator(parameters);
  if(!warp.active)return input;
  const {document,bin,dv,primitives,floats}=readV7Glb(input);
  for(let i=1;i<14;i++){
    if(i===12)continue;
    const p=floats(primitives[i].attributes.POSITION),n=floats(primitives[i].attributes.NORMAL);
    const result=deformV7(p.values,n.values,i,warp);
    if(!result.changed)continue;
    if(warp.direct){
      const acc=document.accessors[primitives[i].indices],bv=document.bufferViews[acc.bufferView];
      if(acc.componentType!==5123)throw Error('Unexpected V7 index type');
      const offset=(bv.byteOffset??0)+(acc.byteOffset??0);
      const indices=Uint16Array.from({length:acc.count},(_,j)=>dv.getUint16(offset+2*j,true));
      verifyV7Triangles(p.values,result.positions,indices);
    }
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let k=0;k<result.positions.length;k++){
      const x=result.positions[k];
      dv.setFloat32(p.offset+k*4,x,true);dv.setFloat32(n.offset+k*4,result.normals[k],true);
      lo[k%3]=Math.min(lo[k%3],x);hi[k%3]=Math.max(hi[k%3],x);
    }
    p.a.min=lo;p.a.max=hi;
  }
  const json=JSON.stringify(document),len=(json.length+3)&~3;
  const out=new Uint8Array(28+len+bin.length),dv2=new DataView(out.buffer);
  dv2.setUint32(0,0x46546c67,true);dv2.setUint32(4,2,true);dv2.setUint32(8,out.length,true);
  dv2.setUint32(12,len,true);dv2.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+len);
  for(let i=0;i<json.length;i++){const c=json.charCodeAt(i);if(c>127)throw Error('Unexpected V7 metadata encoding');out[20+i]=c;}
  dv2.setUint32(20+len,bin.length,true);dv2.setUint32(24+len,0x004e4942,true);out.set(bin,28+len);
  return out;
}

export const bakeV7DirectGlb=(input,parameters)=>bakeV7Glb(input,parameters,makeV7DirectWarp);

// R4 preserves the R3 physical coefficients and their original hash.
export const V7_WIDE_ID='sodan-v7-bind-r4';
export const V7_WIDE_LIMITS=Object.freeze(Object.fromEntries(Object.entries({"headWidth":[-2.5,2.5],"headHeight":[-2.5,2.5],"headDepth":[-2.5,2.5],"faceWidth":[-2.5,2.5],"malarWidth":[-2.5,2.5],"malarDepth":[-2.5,2.5],"jawWidth":[-2.5,2.5],"chinWidth":[-2,2.5],"chinHeight":[-2.5,2.5],"chinDepth":[-2.5,2.5],"neckVolume":[-2.5,2.5],"eyeOpeningWidth":[-2,1.5],"eyeOpeningHeight":[-1.75,2.5],"eyeSize":[-1.25,1.75],"eyeSpacing":[-1.25,2.5],"outerLid":[-2.5,2.5],"upperLid":[-1,2.5],"lowerLid":[-2.5,1],"browHeight":[-1.5,1.5],"browAngle":[-2,2],"browGap":[-2.5,2.5],"noseWidth":[-1.5,2.5],"noseTipDepth":[-2.5,2.5],"noseBridge":[-2.5,2.5],"noseLength":[-2.25,2.5],"mouthWidth":[-2.5,2.5],"mouthDepth":[-2.5,2.5],"mouthHeight":[-1.75,1.5],"mouthCorner":[-1.5,1.25],"lipFullness":[-1,2.5],"hairWidth":[-2.5,1.5],"hairHeight":[-2.5,2.5],"hairVolume":[-2.5,1.25],"parting":[-2.5,2.5],"fringeVolume":[-2.5,2.5],"knotLength":[-2.5,2.5],"knotWidth":[-2.5,2.5],"foreheadProjection":[-2.5,2.5],"faceOval":[-2.5,2.5],"lowerFaceLength":[-1.75,2.25],"chinProjection":[-2.5,2.5],"midfaceLength":[-2.5,2.5],"radixProjection":[-2.5,2.5],"dorsumProjection":[-2.5,2.5],"tipProjection":[-2.5,2.5],"alarWidth":[-1,2.5],"eyeSpan":[-1.5,1],"eyeAperture":[-1.25,2.5],"eyeTilt":[-2.5,2.5],"eyeSocketDepth":[-2.5,2.5],"lipProjection":[-2.5,2.5],"lipSpan":[-1.25,2.5],"upperLipVolume":[-1,2.25],"lowerLipVolume":[-1,2],"eyeUpperArc":[-1,1],"eyeLowerArc":[-1,1.25],"mouthGap":[-1,2.25],"browArch":[-1.75,1.75]}).map(([id,r])=>[id,Object.freeze(r)])));
export const V7_WIDE_CONTROLS=V7_DIRECT_CONTROLS.map(c=>{
  const [min,max]=V7_WIDE_LIMITS[c.id],mmPerUnit=directMaxMm[c.id];
  return {...c,min,max,mmPerUnit,mm:'단독 변형 범위 '+(min*mmPerUnit).toFixed(1)+' ~ +'+(max*mmPerUnit).toFixed(1)+' mm (최대 정점 이동량 기준)'};
});
export const wideBasisPayload=()=>JSON.stringify({id:V7_WIDE_ID,hash:V7_HASH,controls:V7_WIDE_CONTROLS,gains:V7_DIRECT_GAINS});
export const wideBasis=hash=>({...directBasis(hash),candidateId:V7_WIDE_ID,controls:V7_WIDE_CONTROLS,wide:true});
export const makeV7WideWarp=parameters=>makeV7DirectWarp(parameters,V7_WIDE_LIMITS);
export const bakeV7WideGlb=(input,parameters)=>bakeV7Glb(input,parameters,makeV7WideWarp);
export function resolveWideEdit(previous,requested,check){
  try{check(requested);return {parameters:requested,limited:false};}
  catch(e){if(!(e instanceof V7ShapeRangeError))throw e;}
  const ids=Object.keys(requested).filter(id=>previous[id]!==requested[id]);
  if(ids.length!==1)return {parameters:previous,limited:true};
  const id=ids[0],start=previous[id],end=requested[id];
  let safe=previous,lo=0,hi=1;
  check(previous);
  for(let i=0;i<8;i++){
    const t=(lo+hi)/2,value=Math.round((start+(end-start)*t)*10000)/10000;
    const probe={...previous,[id]:value};
    try{check(probe);safe=probe;lo=t;}
    catch(e){if(!(e instanceof V7ShapeRangeError))throw e;hi=t;}
  }
  return {parameters:safe,limited:true,id};
}
