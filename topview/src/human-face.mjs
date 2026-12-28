import {THREE} from '../characters/world-api.mjs';

// A living face over any body pose: blinks, small eye movements, a gaze that
// leads the head, the frown of aiming, and lips that follow the line being
// spoken. It only writes morph weights and the two eye joints.
const rad=Math.PI/180,clamp=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
const parts=['blink','blinkMid','lookUp','lookDown','focus','raise','soft','jaw','round','wide','press'];

// Mouth shapes of the Korean vowels, in the order of the syllable table:
// ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ → jaw, round, wide.
const vowels=[[.72,0,.10],[.50,0,.42],[.66,0,.18],[.46,0,.46],[.52,.10,0],[.38,0,.42],[.48,.10,.10],[.36,0,.45],[.34,.62,0],[.56,.40,0],[.44,.38,.12],[.34,.40,.10],[.32,.60,0],
  [.20,.72,0],[.42,.46,0],[.32,.45,.10],[.18,.50,.18],[.20,.68,0],[.16,0,.34],[.16,0,.44],[.14,0,.56]];
const lips=new Set([6,7,8,17]),lipsEnd=new Set([16,17]);
export function speechShapes(text,rate=.155){
  const keys=[];let t=.05;
  const add=(at,jaw,round,wide,press)=>keys.push([at,jaw,round,wide,press]);
  add(0,0,0,0,0);
  for(const ch of text??''){
    const code=ch.codePointAt(0)-0xac00;
    if(code>=0&&code<11172){
      const lead=Math.floor(code/588),vowel=Math.floor(code%588/28),tail=code%28,[jaw,round,wide]=vowels[vowel],strength=.78+.22*Math.sin(keys.length*2.4);
      if(lips.has(lead))add(t,.02,round*.4,0,.85);
      add(t+rate*.45,jaw*strength,round,wide,0);
      if(lipsEnd.has(tail))add(t+rate*.92,.02,0,0,.8);
      else if(tail)add(t+rate*.92,jaw*.42,round*.6,wide*.8,0);
      t+=rate*(tail?1.12:1);
    }else if(/[,、]/.test(ch)){add(t+.06,.04,0,0,.1);t+=.20;}
    else if(/[.?!…]/.test(ch)){add(t+.08,0,0,0,.12);t+=.34;}
    else if(/\s/.test(ch))t+=rate*.28;
  }
  add(t+.12,0,0,0,0);
  return {keys,duration:t+.12};
}
function mouthAt(speech,t){
  const {keys}=speech;
  if(t<=0||t>=speech.duration)return null;
  let i=1;while(i<keys.length-1&&keys[i][0]<t)i++;
  const a=keys[i-1],b=keys[i],k=smooth(t,a[0],Math.max(a[0]+.01,b[0]));
  return [1,2,3,4].map(c=>a[c]+(b[c]-a[c])*k);
}

// The seated face in the inn: at ease alone, on the partner in talk.
const spoken=new Map();
export function speechOf(line){
  if(!line)return null;
  if(!spoken.has(line)){if(spoken.size>24)spoken.clear();spoken.set(line,speechShapes(line));}
  return spoken.get(line);
}
export function restFace(face,target,attention,line,spokenAt,idle){
  face.target=attention>.35?target:null;face.speech=speechOf(line);face.spokenAt=spokenAt;
  // Keep Seolo's knitted brow through the pauses, with a smaller
  // release of tension while listening. The underlying H04 bind is fixed.
  face.mood.soft=line?.22:.47;face.mood.focus=attention*(line?.49:.31);face.mood.down=idle&&attention<.35?.35:0;
  return face;
}

const eyeAt=new THREE.Vector3(),aim=new THREE.Vector3(),frame=new THREE.Quaternion(),euler=new THREE.Euler(0,0,0,'YXZ');
// What the body is doing already says what the face should: aiming narrows
// the eyes, a hit shuts them, the fallen do not look about.
export function faceMood(subject,aim){
  const {clip,phase=0}=subject;
  if(clip==='Death')return {mood:{shut:smooth(phase,.35,.8),soft:.5},still:phase>.5};
  if(clip==='Hurt'||clip==='Stagger')return {mood:{shut:.75*(1-smooth(phase,.25,.7)),focus:1}};
  if(aim||clip==='Draw'||clip==='Hold')return {mood:{focus:1}};
  if(clip==='Release')return {mood:{focus:1}};
  if(clip==='Run'||clip==='Recover'||clip==='Brace')return {mood:{focus:.55}};
  return {};
}

export class HumanFace{
  constructor(rig,stagger=0){
    this.meshes=[];this.rig=rig;this.seed=Math.floor(stagger*9973)+17;
    rig.traverse(node=>{
      if(node.morphTargetDictionary&&'blink' in node.morphTargetDictionary)this.meshes.push(node);
      if(node.userData.human==='hair'||node.userData.human==='fringe')(this.hair??=[]).push(node);
    });
    this.eyes=['eye_l','eye_r'].map(name=>rig.getObjectByName(name)).filter(Boolean);
    this.head=rig.getObjectByName('head');
    this.rest=this.eyes.map(eye=>eye.quaternion.clone());
    this.w=Object.fromEntries(parts.map(k=>[k,0]));
    this.yaw=this.pitch=0;this.dart=[0,0];this.nextDart=0;this.nextBlink=1.2;this.blinkAt=-9;this.last=null;
  }
  random(){this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647;}
  static of(entry){
    if(entry.humanFace===undefined){
      entry.humanFace=entry.model?.scene?.userData?.human||entry.rig?.getObjectByName('jumo_face')?new HumanFace(entry.rig,entry.stagger):null;
    }
    return entry.humanFace;
  }
  // `target` is a world point to look at; without one the eyes rest ahead.
  // `mood`: focus (aim), soft (at ease), raise (attention), down (reading, rest).
  update(time,{target=null,mood={},speech=null,spokenAt=0,still=false}={}){
    const {w,head}=this;
    if(!head||!this.meshes.length&&this.eyes.length<2)return;
    const dt=this.last===null?1:clamp(time-this.last,0,.25);if(this.last!==null&&time<this.last-.5){this.nextDart=this.nextBlink=time;}
    this.last=time;
    const ease=rate=>1-Math.exp(-dt*rate);
    // Where the eyes want to go, in the head's own frame.
    head.getWorldQuaternion(frame);
    let yaw=0,pitch=(mood.down??0)*-13*rad;
    if(target&&this.eyes.length===2){
      eyeAt.setFromMatrixPosition(this.eyes[0].matrixWorld).add(aim.setFromMatrixPosition(this.eyes[1].matrixWorld)).multiplyScalar(.5);
      aim.copy(target).sub(eyeAt);
      this.toRest??=this.faceBasis();
      aim.applyQuaternion(frame.invert()).applyQuaternion(this.toRest);
      yaw=Math.atan2(aim.x,Math.max(.05,aim.z));pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z));
    }
    yaw=clamp(yaw,-27*rad,27*rad);pitch=clamp(pitch,-20*rad,16*rad);
    const jump=Math.hypot(yaw-(this.wantYaw??yaw),pitch-(this.wantPitch??pitch));
    this.wantYaw=yaw;this.wantPitch=pitch;
    if(time>=this.nextDart){
      const calm=1-.75*(mood.focus??0),reach=(this.random()<.22?3.4:1.3)*calm;
      this.dart=[(this.random()*2-1)*reach*rad,(this.random()*2-1)*reach*.55*rad];
      this.nextDart=time+(.35+this.random()*(1.6+1.4*(mood.focus??0)));
    }
    if(still)this.dart=[0,0];
    const quick=ease(26);
    this.yaw+=(yaw+this.dart[0]-this.yaw)*quick;this.pitch+=(pitch+this.dart[1]-this.pitch)*quick;
    if(jump>9*rad&&time-this.blinkAt>.8){this.blinkAt=time;this.nextBlink=time+2+this.random()*2.5;}
    if(time>=this.nextBlink){
      this.blinkAt=time;
      this.nextBlink=time+(this.random()<.14?.30:1.9+this.random()*(3.4+3.5*(mood.focus??0)));
    }
    const b=time-this.blinkAt,shut=still?0:b<.065?smooth(b,0,.065):1-smooth(b,.085,.225);
    const goal={focus:.76*(mood.focus??0),soft:mood.soft??(mood.focus?0:.75),raise:mood.raise??0};
    for(const k in goal)w[k]+=(goal[k]-w[k])*ease(k==='focus'?7:4.5);
    const down=clamp(-this.pitch/(18*rad),0,1),up=clamp(this.pitch/(16*rad),0,1);
    w.lookDown=down*.82*(1-shut);w.lookUp=up*(1-shut);
    w.blink=Math.max(shut,mood.shut??0);w.blinkMid=4*w.blink*(1-w.blink);
    const mouth=speech&&mouthAt(speech,time-spokenAt)||[0,0,0,0],lip=ease(24);
    for(const [i,k] of ['jaw','round','wide','press'].entries())w[k]+=(mouth[i]-w[k])*lip;
    this.apply();
  }
  faceBasis(){
    // The head joint's bind frame against the model: rest gaze is +Z.
    const mesh=this.meshes[0]??this.hair?.[0],i=mesh?.skeleton.bones.indexOf(this.head);
    return i>=0?new THREE.Quaternion().setFromRotationMatrix(mesh.skeleton.boneInverses[i]).invert():new THREE.Quaternion();
  }
  apply(){
    for(const mesh of this.meshes){
      const {morphTargetDictionary:names,morphTargetInfluences:values}=mesh;
      for(const k of parts)if(k in names)values[names[k]]=this.w[k];
    }
    // Both eyes turn about their own centre; their joints carry the bind axes.
    this.toRest??=this.faceBasis();
    euler.set(-this.pitch,this.yaw,0);const turn=frame.setFromEuler(euler);
    for(const [i,eye] of this.eyes.entries()){
      const q=this.rest[i];
      this.eyeRest??=[];const bind=this.eyeRest[i]??=this.toRest.clone().multiply(q);   // eye bind orientation in model axes
      // The clear front of the ball stands proud: it draws back as the lid slides over.
      const seat=(this.eyeSeat??=[])[i]??=eye.position.clone();
      eye.position.copy(seat).addScaledVector(this.inward??=new THREE.Vector3(0,0,-1).applyQuaternion(this.toRest.clone().invert()),.0016*Math.min(1,this.w.blink*1.6));
      eye.quaternion.copy(q).multiply(bind.clone().invert().multiply(turn).multiply(bind));
      eye.updateMatrixWorld(true);
    }
  }
  // Small on screen or outside the picture, the face needs neither soft hair
  // edges nor fine strands: a skinned head is drawn whole wherever it stands.
  detail(camera,height){
    const {matrixWorld}=this.head,e=matrixWorld.elements,c=camera.matrixWorld.elements;
    const distance=Math.hypot(e[12]-c[12],e[13]-c[13],e[14]-c[14]);
    const pixels=camera.isPerspectiveCamera?.24*camera.zoom*height/(2*Math.tan(camera.fov*rad*.5)*Math.max(.05,distance)):height;
    const aside=camera.isPerspectiveCamera&&(eyeAt.setFromMatrixPosition(matrixWorld).applyMatrix4(camera.matrixWorldInverse).z>.4
      ||(aim.copy(eyeAt).applyMatrix4(camera.projectionMatrix),eyeAt.z<-.6&&Math.max(Math.abs(aim.x),Math.abs(aim.y))>1.7));
    const near=!aside&&pixels>(this.near?26:31);
    if(near===this.near)return;this.near=near;
    for(const mesh of this.rig.userData.humanSoft??=this.softParts())mesh.visible=near;
  }
  softParts(){const list=[];this.rig.traverse(n=>{if(n.userData.human==='fringe'||n.userData.human==='strand'||n.userData.human==='moist')list.push(n);});return list;}
}
