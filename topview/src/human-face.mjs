import {THREE} from '../characters/world-api.mjs';
import {PaintedFace} from './face-rig.mjs';
import {Gaze} from './gaze.mjs';
import {expressions,natureOf,bodyFace,expressionOf,answerTo} from './expressions.mjs';

// A living face over any body pose: what it feels, blinks, small eye movements,
// a gaze that leads the head, and lips that follow the line being spoken.
// Modelled faces take it as morph weights and two eye joints, painted ones
// through face-rig.mjs. Which expression belongs where is in expressions.mjs.
const rad=Math.PI/180,clamp=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
const spokenParts=['jaw','round','wide','press'];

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
// `idle` is what the house is about when nobody talks (expressions.mjs restMood).
export function restFace(face,target,attention,{line=null,heard=null,spokenAt=0,idle=[]}={}){
  const own=line&&expressionOf(line[1],line[2]?.portraitExpression),other=heard&&expressionOf(heard[1],heard[2]?.portraitExpression);
  face.target=attention>.35?target:null;face.speech=line?speechOf(line[1]):null;face.spokenAt=spokenAt;
  face.mood.mix=line?own?[[own,.85]]:[]:heard?[[answerTo(other),.62]]:idle;
  face.mood.focus=attention*(line?.35:.22);face.hears=!!heard;
  return face;
}

const eyeAt=new THREE.Vector3(),aim=new THREE.Vector3(),frame=new THREE.Quaternion(),turn=new THREE.Quaternion(),euler=new THREE.Euler(0,0,0,'YXZ');
// What the body is doing already says what the face should. Between acts the
// field keeps people watchful, and wounds show.
export function faceMood(subject,aim,field=null){
  const act=bodyFace(subject,aim);
  if(act)return {mood:{mix:act.mix,focus:act.focus??0,quick:act.quick},still:act.still};
  if(field)return {mood:{mix:field.mix,focus:field.focus??0}};
  return {};
}

const muscles=['browIn','browOut','knit','lid','lower','corner','stretch','cheek','sneer','open','press','round','wide','down','stray','search','fixed'];
// Brows and corners settle slowly; lids are quicker.
const paces={lid:9,lower:8,open:9,press:8,down:4,stray:3,search:3,fixed:3};

export class HumanFace{
  constructor(rig,stagger=0,kind=null,rest=null){
    this.meshes=[];this.rig=rig;this.seed=Math.floor(stagger*9973)+17;this.stagger=stagger;this.nature=natureOf(kind,rest);
    rig.traverse(node=>{
      if(node.morphTargetDictionary&&'blink' in node.morphTargetDictionary)this.meshes.push(node);
      if(node.userData.human==='hair'||node.userData.human==='fringe')(this.hair??=[]).push(node);
    });
    if(!this.meshes.length)this.paint=new PaintedFace(rig);
    this.eyes=['eye_l','eye_r'].map(name=>rig.getObjectByName(name)).filter(Boolean);
    this.head=rig.getObjectByName('head');
    this.rest=this.eyes.map(eye=>eye.quaternion.clone());
    // Everyone's features sit a little unevenly, each in their own way.
    this.lean=Object.fromEntries([['browOut',.16],['browIn',.10],['corner',.11],['lid',.05]].map(([k,much])=>{const v=(this.random()*2-1)*much;return [k,[v,-v]];}));
    this.w=Object.fromEntries(spokenParts.map(k=>[k,0]));
    this.f=Object.fromEntries(muscles.map(k=>[k,[0,0]]));this.out={};
    this.gaze=new Gaze(()=>this.random());this.headYaw=this.headPitch=0;
    this.yaw=this.pitch=0;this.dart=[0,0];this.nextDart=0;this.nextBlink=1.2;this.blinkAt=-9;this.last=null;
  }
  random(){this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647;}
  static of(entry){
    if(entry.humanFace===undefined){
      entry.humanFace=entry.model?.scene?.userData?.human||entry.model?.scene?.userData?.face||entry.rig?.getObjectByName('jumo_face')?new HumanFace(entry.rig,entry.stagger,entry.kind,entry.model?.scene?.userData?.faceRest):null;
    }
    return entry.humanFace;
  }
  // What the face is making for, muscle by muscle. A mood names expressions
  // with weights; what they leave over is this person's own face at rest,
  // crossed now and then by a passing thought.
  feel(time,mood,still){
    const {f,nature}=this,goal=this.goal??=Object.fromEntries(muscles.map(k=>[k,[0,0]]));
    const mix=typeof mood.mix==='string'?[[mood.mix,1]]:mood.mix??[];
    let told=0;for(const row of mix)told+=Math.max(0,row[1]);
    const share=told>1?1/told:1,ease=Math.max(0,1-told);
    if(time>=(this.nextThought??0)||this.nextThought-time>12){
      const passing=['warm','listen','think','tired','calm','wry','calm'];
      this.thought=passing[Math.floor(this.random()*passing.length)];this.nextThought=time+2.4+this.random()*4.6;
    }
    for(const k of muscles)for(let side=0;side<2;side++){
      const at=name=>{const v=expressions[name]?.[k]??0;return typeof v==='number'?v:v[side];};
      const own=nature.rest[k]??0;
      let v=((typeof own==='number'?own:own[side])+(this.lean[k]?.[side]??0))*(1-.5*Math.min(1,told))+ease*at('calm');
      if(!still&&!mood.shut)v+=ease*.42*at(this.thought);
      for(const [name,weight] of mix)v+=Math.max(0,weight)*share*nature.show*(nature.gain?.[k]??1)*at(name);
      goal[k][side]=v;
    }
    // Held faces are never held quite still.
    if(!still){
      const wander=(rate,phase)=>Math.sin(time*rate+phase+this.stagger*17)*Math.sin(time*rate*.37+phase*2.1);
      for(let side=0;side<2;side++){goal.browIn[side]+=.07*wander(.9,side*.4);goal.browOut[side]+=.09*wander(.7,1+side*1.3);goal.corner[side]+=.06*wander(.8,2+side*.7);goal.lid[side]+=.035*wander(1.1,3);}
    }
    // The settings older callers give directly.
    if(mood.shut)goal.lid[0]=goal.lid[1]=Math.max(goal.lid[0],mood.shut);
    if(mood.raise)for(const side of [0,1]){goal.browIn[side]+=.6*mood.raise;goal.browOut[side]+=.5*mood.raise;}
    return goal;
  }
  // `target` is a world point to look at; without one the eyes rest ahead.
  // `mood`: mix ([expression, weight] pairs), focus (steadies the eyes), down
  // (reading, rest), shut, raise; quick for what comes over the face at once.
  // `hears`: the target is speaking to this one. `turns`: the head may follow the eyes.
  update(time,{target=null,mood={},speech=null,hears=false,spokenAt=0,still=false,turns=true}={}){
    const {w,f,head,paint}=this;
    if(!head||!this.meshes.length&&!paint?.meshes.length&&this.eyes.length<2)return;
    const first=this.last===null,dt=first?1:clamp(time-this.last,0,.25);if(!first&&time<this.last-.5){this.nextDart=this.nextBlink=this.nextThought=time;}
    this.last=time;
    const ease=rate=>1-Math.exp(-dt*rate);
    const goal=this.feel(time,mood,still),haste=mood.quick?2.6:1;
    for(const k of muscles){const step=first?1:ease((paces[k]??5.2)*haste);for(let side=0;side<2;side++)f[k][side]+=(goal[k][side]-f[k][side])*step;}
    // Where the eyes want to go, in the head's own frame, before it follows them.
    this.unturn();
    head.getWorldQuaternion(frame);
    const fixed=Math.max(f.fixed[0],mood.focus??0),low=Math.max(mood.down??0,f.down[0]),asleep=mood.shut>.8||f.lid[0]>.8;
    let yaw=0,pitch=(mood.down??0)*-13*rad,reach=0;
    if(target){
      if(this.eyes.length===2)eyeAt.setFromMatrixPosition(this.eyes[0].matrixWorld).add(aim.setFromMatrixPosition(this.eyes[1].matrixWorld)).multiplyScalar(.5);
      else {eyeAt.setFromMatrixPosition(head.matrixWorld);eyeAt.y+=.07;}
      aim.copy(target).sub(eyeAt);
      aim.applyQuaternion(frame.invert()).applyQuaternion(this.basis());
      // Behind the head there is nothing to turn the eyes to.
      reach=smooth(aim.z/Math.max(.01,aim.length()),-.2,.25);
      yaw=Math.atan2(aim.x,Math.max(.05,aim.z))*reach;pitch=pitch*.4+Math.atan2(aim.y,Math.hypot(aim.x,aim.z))*reach;
    }
    if(!still&&!asleep){
      const off=this.gaze.update(time,{target:reach>.5,hears,line:speech?spokenAt:null,length:speech?.duration??0,
        feel:{low,muse:f.stray[0],search:f.search[0],fixed}});
      if(off){yaw=clamp(yaw*.7+off.yaw,-30*rad,30*rad);pitch=pitch*.6+off.pitch;}
      else if(reach<.5)pitch-=low*7*rad;
    }
    yaw=clamp(yaw,-40*rad,40*rad);pitch=clamp(pitch,-24*rad,20*rad);
    // The eyes go first; the head comes after, part of the way.
    const follow=turns&&!still&&!asleep?ease(3.4):first?1:ease(6),free=turns&&!still&&!asleep?1-.5*(mood.focus??0):0;
    this.headYaw+=(clamp(yaw*.46,-13*rad,13*rad)*free-this.headYaw)*follow;this.headPitch+=(clamp(pitch*.38,-8*rad,6*rad)*free-this.headPitch)*follow;
    this.turnHead();
    yaw=clamp(yaw-this.headYaw,-27*rad,27*rad);pitch=clamp(pitch-this.headPitch,-20*rad,16*rad);
    const jump=Math.hypot(yaw-(this.wantYaw??yaw),pitch-(this.wantPitch??pitch));
    this.wantYaw=yaw;this.wantPitch=pitch;
    if(time>=this.nextDart){
      const reach=(this.random()<.2?2.6:1.1)*(1-.7*fixed);
      this.dart=[(this.random()*2-1)*reach*rad,(this.random()*2-1)*reach*.55*rad];
      this.nextDart=time+.35+this.random()*(1.5+1.4*fixed);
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
    const mouth=speech&&mouthAt(speech,time-spokenAt)||[0,0,0,0],lip=ease(24);
    for(const [i,k] of spokenParts.entries())w[k]+=(mouth[i]-w[k])*lip;
    // Talk moves the brows too: a beat on the open vowels.
    this.beat=(this.beat??0)+((speech?w.jaw:0)-(this.beat??0))*ease(5);
    this.shut=shut;
    if(paint?.meshes.length)this.paintFace();else this.modelFace();
  }
  basis(){return this.toRest??=this.faceBasis();}
  // The head's own turn lies over whatever the body did with it, and is taken
  // off again if the body was not posed anew in between.
  unturn(){
    const {head,turned}=this;
    if(turned&&head.quaternion.equals(turned.to)){head.quaternion.copy(turned.from);head.updateMatrixWorld(true);}
  }
  turnHead(){
    const {head}=this,t=this.turned??={from:new THREE.Quaternion(),to:new THREE.Quaternion()};
    t.from.copy(head.quaternion);
    if(Math.abs(this.headYaw)+Math.abs(this.headPitch)>.002){
      const basis=this.basis();
      turn.setFromEuler(euler.set(-this.headPitch,this.headYaw,0)).multiply(basis);
      head.quaternion.multiply(turn.premultiply(frame.copy(basis).invert()));head.updateMatrixWorld(true);
    }
    t.to.copy(head.quaternion);
  }
  paintFace(){
    const {f,w,out,shut}=this,speak=Math.max(w.jaw,w.round,w.wide);
    for(const k of muscles)out[k]=f[k];
    const lid=this.lids??=[0,0],up=clamp(this.pitch/(16*rad),0,1)*.16;
    for(let i=0;i<2;i++){const own=f.lid[i]+clamp(-this.pitch/(20*rad),0,1)*.26-up;lid[i]=own+(1-own)*shut;}
    out.lid=lid;
    out.browIn=[f.browIn[0]+.18*this.beat,f.browIn[1]+.18*this.beat];out.browOut=[f.browOut[0]+.22*this.beat,f.browOut[1]+.22*this.beat];
    // Words shape the mouth; the feeling behind them keeps its corners.
    out.open=Math.max(f.open[0]*(1-speak*.6),0)+w.jaw*.46*(1-.4*f.press[0]);
    out.round=f.round[0]*(1-speak)+w.round*.9;out.wide=f.wide[0]*(1-speak)+w.wide;
    out.press=Math.max(f.press[0]*(1-speak),w.press*.8);
    out.cheek=(f.cheek[0]+f.cheek[1])/2;out.sneer=f.sneer[0];
    this.paint.apply(out,{yaw:this.yaw,pitch:this.pitch});
  }
  modelFace(){
    const {f,w,shut}=this,mean=k=>(f[k][0]+f[k][1])/2,speak=Math.max(w.jaw,w.round,w.wide);
    const down=clamp(-this.pitch/(18*rad),0,1),up=clamp(this.pitch/(16*rad),0,1),lid=mean('lid');
    const v=this.values??={};
    v.browIn=mean('browIn')+.16*this.beat;v.browOut=mean('browOut')+.2*this.beat;v.knit=mean('knit');
    v.corner=mean('corner');v.cheek=mean('cheek');v.lower=mean('lower');
    v.focus=.5*mean('knit')*(1-smooth(v.browIn,0,.8));v.soft=clamp(.75-mean('knit')*.9,0,.75);v.raise=0;
    v.lookDown=down*.62*(1-shut);v.lookUp=Math.max(up,.8*clamp(-lid,0,1))*(1-shut);
    v.blink=Math.max(shut,clamp(lid,0,1));v.blinkMid=4*v.blink*(1-v.blink);
    v.jaw=mean('open')*.8*(1-speak*.6)+w.jaw;v.round=mean('round')*(1-speak)+w.round;v.wide=Math.max(mean('wide'),mean('stretch')*.5)*(1-speak)+w.wide;v.press=Math.max(mean('press')*.6*(1-speak),w.press);
    this.apply();
  }
  faceBasis(){
    // The head joint's bind frame against the model: rest gaze is +Z.
    const mesh=this.meshes[0]??this.paint?.meshes[0]??this.hair?.[0],i=mesh?.skeleton.bones.indexOf(this.head);
    return i>=0?new THREE.Quaternion().setFromRotationMatrix(mesh.skeleton.boneInverses[i]).invert():new THREE.Quaternion();
  }
  apply(){
    for(const mesh of this.meshes){
      const {morphTargetDictionary:names,morphTargetInfluences:values}=mesh;
      for(const k in this.values)if(k in names)values[names[k]]=this.values[k];
    }
    // Both eyes turn about their own centre; their joints carry the bind axes.
    this.basis();
    euler.set(-this.pitch,this.yaw,0);turn.setFromEuler(euler);
    for(const [i,eye] of this.eyes.entries()){
      const q=this.rest[i];
      this.eyeRest??=[];const bind=this.eyeRest[i]??=this.toRest.clone().multiply(q);   // eye bind orientation in model axes
      // The clear front of the ball stands proud: it draws back as the lid slides over.
      const seat=(this.eyeSeat??=[])[i]??=eye.position.clone();
      eye.position.copy(seat).addScaledVector(this.inward??=new THREE.Vector3(0,0,-1).applyQuaternion(this.toRest.clone().invert()),.0016*Math.min(1,this.values.blink*1.6));
      eye.quaternion.copy(q).multiply(bind.clone().invert().multiply(turn).multiply(bind));
      eye.updateMatrixWorld(true);
    }
  }
  // Small on screen or outside the picture, the face needs neither soft hair
  // edges nor fine strands: a skinned head is drawn whole wherever it stands.
  detail(camera,height){
    if(!this.head||this.paint?.meshes.length)return;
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
