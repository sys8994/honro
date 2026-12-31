// 연기. 게임 동작을 바탕에 깔고 그 위에서 무게중심·디딘 발·척추·시선·손을 배우의 몸 좌표로 다시 짠다.
// 몸 좌표: x 왼쪽, y 위, z 앞. 발은 땅에 남고 몸이 그 위에서 버틴다.
import {THREE,V,clamp,lerp,smooth} from './stage.mjs';
import {placeWrist} from '../../topview/src/cutscene-poses.mjs';
const {sin,cos,PI,abs}=Math,Q=()=>new THREE.Quaternion(),UP=V(0,1,0);
const NPC={pelvis:'hips',spine_01:'core',spine_03:'chest',head:'head',upperarm:'arm',lowerarm:'fore',hand:'hand',thigh:'thigh',calf:'shin',foot:'boot'};
export function bone(e,name){const memo=e.actBones??=new Map();if(memo.has(name))return memo.get(name);let b=e.rig.getObjectByName(name);if(!b){const m=name.match(/^(.*)_([lr])$/);b=m?NPC[m[1]]&&e.rig.getObjectByName(NPC[m[1]]+m[2].toUpperCase()):NPC[name]&&e.rig.getObjectByName(NPC[name]);}memo.set(name,b??null);return b??null;}
const at=b=>b.getWorldPosition(V()),turnOf=b=>b.getWorldQuaternion(Q());
function spin(b,q){if(!b)return;const p=turnOf(b.parent);b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p));b.updateWorldMatrix(false,true);}
const about=(axis,a)=>Q().setFromAxisAngle(axis,a);
export function frame(e){const y=e.root.rotation.y;return {f:V(sin(y),0,cos(y)),l:V(cos(y),0,-sin(y)),o:e.root.position.clone()};}
export const local=(e,p)=>{if(p.isVector3)return p.clone();if(p.blend)return local(e,p.blend[0]).lerp(local(e,p.blend[1]),p.blend[2]);const {f,l,o}=frame(e);return o.addScaledVector(l,p[0]).addScaledVector(UP,p[1]).addScaledVector(f,p[2]);};
const N=(t,s)=>sin(t*7.3+s)*.5+sin(t*11.9+s*2.3)*.3+sin(t*19.7+s*4.1)*.2;

// 두 자세 사이. 숫자와 배열은 섞고 나머지는 가까운 쪽을 쓴다.
export function mix(a,b,k){
  if(k<=0)return a;if(k>=1)return b;
  if(typeof a==='number'||typeof b==='number')return lerp(a??0,b??0,k);
  if(a?.isVector3&&b?.isVector3)return a.clone().lerp(b,k);if((a?.isVector3||b?.isVector3||a?.blend||b?.blend)&&a&&b)return {blend:[a,b,k]};
  if(Array.isArray(a)&&Array.isArray(b)&&typeof a[0]==='number')return a.map((v,i)=>lerp(v,b[i],k));
  if(a&&b&&typeof a==='object'&&!Array.isArray(a)){const o={};for(const n of new Set([...Object.keys(a),...Object.keys(b)]))o[n]=n==='base'||n==='face'?(k<.5?a[n]??b[n]:b[n]??a[n]):a[n]===undefined&&typeof b[n]!=='number'?b[n]:b[n]===undefined&&typeof a[n]!=='number'?a[n]:mix(a[n],b[n],k);return o;}
  return k<.5?a:b;
}
// 자세 표를 시각으로 읽는다: [[초, 자세, 걸리는 시간], …]. 몸통이 먼저 가고 손끝이 늦게 닿도록 조금 되튄다.
export function play(rows,t){
  let p=rows[0][1];for(let i=1;i<rows.length;i++){const [when,pose,span=.5]=rows[i];if(t<=when)break;const u=clamp((t-when)/span,0,1),k=u*u*u*(u*(u*6-15)+10);p=mix(p,pose,k);}return p;
}
function look(e,target,weight,limit=1.25){
  const head=bone(e,'head'),neck=bone(e,'neck_01'),{f,l}=frame(e);if(!head)return;
  const eye=at(head).add(V(0,.09,0)),d=target.clone().sub(eye).normalize();
  if(!e.headAxis)return;const now=e.headAxis.clone().applyQuaternion(turnOf(head));
  const yaw=clamp(Math.atan2(d.dot(l),d.dot(f)),-limit,limit),pitch=clamp(Math.asin(clamp(d.y,-1,1)),-.75,.8),want=f.clone().multiplyScalar(cos(yaw)*cos(pitch)).addScaledVector(l,sin(yaw)*cos(pitch)).addScaledVector(UP,sin(pitch));
  const q=Q().setFromUnitVectors(now,want),half=Q().slerp(q,.4*weight);if(neck){spin(neck,half);const n2=e.headAxis.clone().applyQuaternion(turnOf(head));spin(head,Q().slerp(Q().setFromUnitVectors(n2,want),weight));}else spin(head,Q().slerp(q,weight));
}
function curl(e,side,amount,spread=0){
  const h=bone(e,'hand_'+side),i1=bone(e,'index_01_'+side),p1=bone(e,'pinky_01_'+side);if(!h||!i1||!p1||!amount)return;
  const across=at(i1).sub(at(p1)).normalize();if(side==="l")across.negate();
  // 엄지 쪽에서 새끼 쪽을 축으로 손바닥으로 굽힌다.
  for(const n of ['index','middle','ring','pinky'])for(const j of ['01','02','03']){const b=bone(e,`${n}_${j}_${side}`);if(b)spin(b,about(across,amount*(j==='01'?.55:.75)));}
  for(const j of ['02','03']){const b=bone(e,`thumb_${j}_${side}`);if(b)spin(b,about(across,amount*.35));}
}
// dir 손가락 끝이 향할 곳, palm 손바닥이 볼 곳(세계 벡터)
function aimHand(e,side,dir,palm){
  const h=bone(e,'hand_'+side),m=bone(e,'middle_01_'+side),i1=bone(e,'index_01_'+side),p1=bone(e,'pinky_01_'+side);if(!h||!m)return;
  spin(h,Q().setFromUnitVectors(at(m).sub(at(h)).normalize(),dir.clone().normalize()));
  if(palm&&i1&&p1){const d=dir.clone().normalize(),a=at(i1).sub(at(p1)).normalize(),n=V().crossVectors(d,a).multiplyScalar(side==='l'?1:-1);const w=palm.clone().addScaledVector(d,-palm.dot(d)).normalize();n.addScaledVector(d,-n.dot(d)).normalize();
    const s=V().crossVectors(n,w).dot(d),c=n.dot(w);spin(h,about(d,Math.atan2(s,c)));}
}
const dirOf=(e,v)=>{const {f,l}=frame(e);return v.isVector3?v.clone():V().addScaledVector(l,v[0]).addScaledVector(UP,v[1]).addScaledVector(f,v[2]);};

// p: {base:[동작,위상], hips:[x,y,z], bow(앞으로 숙임), twist, side, hipYaw, head:세계점|{yaw,pitch,roll}, lookW, handL/handR:[..]|세계점, poleL/R, fingersL/R, palmL/R, gripL/R, footL/R:[x,z,yaw], heelL/R, shake, breath, face}
export function perform(s,e,p,t=s.time){
  const [clip,phase]=p.base??['Idle',(t*.22)%1];
  if(!e.headAxis){s.pose(e,'Idle',0);e.headAxis=frame(e).f.applyQuaternion(turnOf(bone(e,'head')).invert());const g=n=>at(bone(e,n)).y-e.root.position.y;e.ankle=g('foot_l');const fr=frame(e);e.footYaw={};for(const k of ['l','r'])e.footYaw[k]=turnOf(bone(e,'foot_'+k)).premultiply(about(UP,-e.root.rotation.y));}
  s.pose(e,clip,((phase%1)+1)%1,p.extra??{},{...(p.layers??{}),face:p.face});
  const {f,l}=frame(e),pel=bone(e,'pelvis'),shake=p.shake??0,br=(p.breath??1)*sin(t*(1.5+shake*6))*.012;
  const feet={};for(const k of ['l','r']){const b=bone(e,'foot_'+k),spec=p['foot'+k.toUpperCase()];if(!b)continue;
    if(spec){const w=local(e,[spec[0],0,spec[1]]);w.y=(p.flat??s.floor(w.x,w.z))+e.ankle*e.root.scale.y+(p['heel'+k.toUpperCase()]??0);feet[k]={at:w,turn:e.footYaw[k].clone().premultiply(about(UP,e.root.rotation.y+(spec[2]??0))),toe:p['heel'+k.toUpperCase()]??0};}
    else feet[k]={at:at(b),turn:turnOf(b),toe:0};}
  if(pel){
    const h=p.hips??[0,0,0],w=at(pel).addScaledVector(l,h[0]+N(t,1)*shake*.010).addScaledVector(UP,h[1]).addScaledVector(f,h[2]+N(t,5)*shake*.012);
    pel.position.copy(pel.parent.worldToLocal(w));pel.updateWorldMatrix(false,true);
    if(p.hipYaw)spin(pel,about(UP,p.hipYaw));if(p.hipPitch)spin(pel,about(l,p.hipPitch));if(p.hipRoll)spin(pel,about(f,p.hipRoll));
  }
  for(const k of ['l','r'])if(feet[k]&&(p['foot'+k.toUpperCase()]||p.hips)){const a=bone(e,'thigh_'+k),b=bone(e,'calf_'+k),c=bone(e,'foot_'+k);const yaw=p['foot'+k.toUpperCase()]?.[2]??0;placeWrist(a,b,c,feet[k].at,f.clone().applyAxisAngle(UP,yaw).addScaledVector(l,k==='l'?.12:-.12));
    const q=turnOf(c.parent).invert().multiply(feet[k].toe?about(l.clone().applyAxisAngle(UP,yaw),feet[k].toe*3.2).multiply(feet[k].turn):feet[k].turn);c.quaternion.copy(q);c.updateWorldMatrix(false,true);}
  const sp=['spine_01','spine_02','spine_03'].map(n=>bone(e,n)).filter(Boolean),n=sp.length;
  for(const [i,b] of sp.entries()){const q=about(l,((p.bow??0)+br*(i===n-1?2.2:.6)+N(t,i)*shake*.03)/n).multiply(about(UP,(p.twist??0)/n)).multiply(about(f,(p.side??0)/n));spin(b,q);}
  if(p.head){if(p.head.isVector3)look(e,p.head,p.lookW??1);else if(p.head.blend){const {f}=frame(e),o=joint(e,'head').add(V(0,.09,0)),w=p.head.blend.slice(0,2).map(v=>v?.isVector3?v:v?.blend?v.blend[1]:null).map(v=>v?.isVector3?v.clone().sub(o).normalize():f.clone().add(V(0,-Math.tan((p.head.blend.find(q=>q&&q.pitch!==undefined)?.pitch??.1)),0)));look(e,o.addScaledVector(w[0].lerp(w[1],p.head.blend[2]).normalize(),4),1);}else{const {yaw=0,pitch=0,roll=0}=p.head;for(const [name,w] of [['neck_01',.4],['head',.6]]){const b=bone(e,name);if(b)spin(b,about(UP,yaw*w).multiply(about(l,pitch*w)).multiply(about(f,roll*w)));}}
    if(p.tilt)spin(bone(e,'head'),about(f,p.tilt));if(shake)spin(bone(e,'head'),about(l,N(t,9)*shake*.045));}
  for(const [k,sg] of [['l',1],['r',-1]]){const K=k.toUpperCase(),to=p['hand'+K];if(p['shrug'+K]){const c=bone(e,'clavicle_'+k);if(c)spin(c,about(f,sg*p['shrug'+K]));}
    if(to){const w=local(e,to).add(V(N(t,20+sg),N(t,30+sg),N(t,40+sg)).multiplyScalar(shake*.014)),a=bone(e,'upperarm_'+k);if(a)placeWrist(a,bone(e,'lowerarm_'+k),bone(e,'hand_'+k),w,p['pole'+K]?dirOf(e,p['pole'+K]):undefined);}
    if(p['fingers'+K])aimHand(e,k,dirOf(e,p['fingers'+K]),p['palm'+K]&&dirOf(e,p['palm'+K]));
    curl(e,k,p['grip'+K]??0);}
  e.root.updateMatrixWorld(true);return e;
}
export const hand=(e,side)=>{const m=bone(e,'middle_01_'+side)??bone(e,'hand_'+side);return at(m).lerp(at(bone(e,'hand_'+side)),.25);};
export const joint=(e,n)=>at(bone(e,n));
