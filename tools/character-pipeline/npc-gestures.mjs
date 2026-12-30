// How townsfolk speak with their hands, take a blow and give one. Every one of them used to hold out the
// same right hand; here each has gestures of their own, laid over the way they
// stand, sit or kneel. A talking clip is three gestures of equal length and is
// at rest between them, so a line may begin with any (world3d-actors.mjs).
//   HONRO_GLTF_TOOLS=<folder with node_modules> node tools/character-pipeline/npc-gestures.mjs <in.glb> <out.glb> <kind>
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {THREE as T} from '../../topview/characters/world-api.mjs';
import {hangCoat} from './coat-weights.mjs';
import {parseModel} from './face-lite-glb.mjs';

const PART=3,RATE=12,rad=Math.PI/180;
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),smooth=T.MathUtils.smoothstep;

// A hand's place from its own shoulder, in arm lengths: out, up, ahead. Then
// where the fingers and the palm look and where the elbow goes, x being outward.
const signs={
  open:   {at:[.26,-.46,.60],fingers:[.34,.12,.93],palm:[-.22,.95,.10],pole:[.8,-.8,-.4],curl:.18},
  offer:  {at:[-.10,-.44,.72],fingers:[-.12,.20,.97],palm:[-.10,.92,-.24],pole:[.7,-.9,-.3],curl:.20},
  point:  {at:[.08,-.27,.76],fingers:[.10,.10,1],palm:[-.85,-.5,0],pole:[.45,-1,-.5],curl:.62},
  aside:  {at:[.46,-.50,.54],fingers:[.66,.06,.74],palm:[-.3,.8,.5],pole:[.4,-1,-.7],curl:.20},
  heart:  {at:[-.24,-.40,.40],fingers:[-.92,.34,.10],palm:[0,-.05,-1],pole:[1,-.7,-.1],curl:.22},
  chop:   {at:[.02,-.38,.66],fingers:[-.10,.30,.94],palm:[-1,.05,.05],pole:[.8,-.9,-.3],curl:.12},
  stay:   {at:[.12,-.12,.66],fingers:[.02,.93,.34],palm:[-.10,-.3,.95],pole:[.8,-.8,-.1],curl:.06},
  chin:   {at:[-.24,.06,.44],fingers:[-.52,.82,-.05],palm:[-.1,.1,-1],pole:[.7,-1,.1],curl:.62},
  knead:  {at:[-.27,-.52,.52],fingers:[-.86,-.10,.42],palm:[0,.35,-.93],pole:[1,-.5,-.4],curl:.55},
  low:    {at:[.20,-.72,.44],fingers:[.30,-.42,.86],palm:[-.35,.88,.2],pole:[.8,-.4,-.7],curl:.25},
  vow:    {at:[-.18,-.22,.46],fingers:[-.06,.98,.10],palm:[-1,0,0],pole:[1,-.7,-.2],curl:.03},
  fist:   {at:[.02,-.34,.58],fingers:[-.15,.55,.80],palm:[-.8,0,-.55],pole:[.8,-.9,-.3],curl:1.05},
};
// [when, hand (M main, O other, B both), sign, until, what the body does with it]
// lean, turn, tilt in degrees; beats: how many times the hand marks the words.
const people={
  // Pleads and wrings her hands.
  anxious:{pace:1.05,size:.94,parts:[
    [[.15,'B','knead',2.55,{lean:4,beats:3,nod:3}]],
    [[.12,'B','offer',1.75,{lean:7,beats:2,nod:-4}],[1.8,'M','heart',2.6,{lean:3,tilt:4}]],
    [[.3,'M','aside',2.2,{turn:9,beats:1,nod:3}]]]},
  // Grief: little, close to the body.
  bereft:{pace:.8,size:.86,parts:[
    [[.3,'M','heart',2.6,{lean:6,tilt:5,nod:6}]],
    [[.4,'O','low',2.2,{lean:3,beats:1,nod:5}]],
    [[.25,'B','knead',2.6,{lean:7,beats:2,tilt:-4,nod:4}]]]},
  // Explains, one hand counting into the other.
  teaching:{pace:.95,size:.95,parts:[
    [[.15,'O','offer',2.6,{lean:3}],[.45,'M','chop',2.35,{beats:3,nod:3}]],
    [[.2,'M','open',2.1,{turn:-5,beats:2,nod:-3}]],
    [[.25,'M','stay',1.5,{lean:-2,beats:1}],[1.55,'M','offer',2.6,{lean:5,nod:4}]]]},
  // Works with those arms and talks with them.
  hearty:{pace:1.1,size:1.08,parts:[
    [[.1,'M','aside',1.5,{turn:-11,nod:-4,beats:1}],[1.5,'M','point',2.5,{lean:5,beats:2,nod:4}]],
    [[.15,'B','open',2.3,{lean:-3,beats:2,nod:-5}]],
    [[.2,'M','fist',2.4,{lean:5,beats:3,nod:5}]]]},
  // Few words, few movements, all from the forearm.
  gruff:{pace:.95,size:.92,parts:[
    [[.25,'M','chop',2.1,{beats:2,nod:4,lean:3}]],
    [[.4,'O','low',2.3,{turn:7,beats:1,tilt:-3}]],
    [[.2,'M','point',1.9,{turn:-6,beats:1,nod:3}]]]},
  // Under orders: upright, the torso does not follow the hand.
  drilled:{pace:1.15,size:.94,parts:[
    [[.15,'M','chop',2.0,{beats:3,nod:3,lean:1}]],
    [[.2,'M','aside',2.1,{turn:-7,beats:1}]],
    [[.25,'M','stay',2.0,{lean:-2,beats:1,nod:2}]]]},
  // Old: thinks before he shows.
  aged:{pace:.74,size:.88,parts:[
    [[.3,'M','chin',2.7,{lean:3,tilt:5,nod:3}]],
    [[.35,'M','offer',2.5,{lean:6,beats:2,nod:5}]],
    [[.4,'O','open',2.5,{turn:6,beats:1,nod:-4}]]]},
  // Monks: one hand upright before the chest.
  cloistered:{pace:.75,size:.92,parts:[
    [[.3,'M','vow',2.7,{lean:5,nod:6}]],
    [[.4,'M','low',2.5,{lean:2,beats:1,nod:2}]],
    [[.35,'M','vow',1.6,{lean:3}],[1.7,'M','offer',2.7,{lean:6,nod:4}]]]},
  // A child shows everything at full stretch.
  childish:{pace:1.3,size:1.12,parts:[
    [[.05,'M','point',1.3,{lean:6,beats:2,nod:-6}],[1.4,'B','open',2.5,{lean:-4,beats:2,nod:-5}]],
    [[.1,'B','fist',2.3,{lean:4,beats:4,nod:4}]],
    [[.15,'O','aside',1.4,{turn:14,nod:-3}],[1.5,'M','heart',2.6,{tilt:7,nod:3}]]]},
  // Carries, rows, sells: easy and open.
  easy:{pace:1,size:1,parts:[
    [[.15,'M','open',2.2,{turn:-5,beats:2,nod:-4}]],
    [[.25,'O','aside',1.7,{turn:9,beats:1}],[1.75,'O','offer',2.6,{lean:4,nod:4}]],
    [[.2,'B','low',2.4,{lean:-2,tilt:5,beats:1,nod:-3}]]]},
};
// manner, the hand that leads, and hands that are never free.
export const speakers={
  village_woman:['anxious','R'],village_healer:['teaching','R'],yeonsil:['teaching','L'],woodcutter:['hearty','R'],
  deoksu:['easy','L'],chilbok:['aged','R'],
  npc_resident11:['gruff','R'],npc_seokgong:['gruff','R'],npc_gilchan:['hearty','L'],npc_okbun:['bereft','L'],npc_mansu:['anxious','L'],
  npc_child:['childish','R'],npc_child_shod:['childish','L'],npc_nosung:['cloistered','R'],npc_jeja:['cloistered','L'],npc_yuheon:['teaching','R',['L']],
  npc_ungaek:['easy','R'],npc_cave_man:['gruff','L'],npc_cave_woman:['anxious','R'],npc_cave_elder:['aged','R'],npc_gwakjin:['drilled','R'],
  npc_soldier:['drilled','R'],npc_porter:['hearty','R'],npc_townswoman:['teaching','R'],npc_townsman:['easy','R'],npc_boatman:['easy','L'],
};
export const talks={Talk:'Idle',SitTalk:'Sit',KneelTalk:'Kneel'};

const other=s=>s==='L'?'R':'L';
// What hand, body and head do at `t` seconds into a part.
function scoreAt(manner,lead,busy,part,t){
  const {pace,parts}=manner,arms={L:[],R:[]},body={lean:0,turn:0,tilt:0,nod:0};
  for(const [from,who,sign,until,also] of parts[part]){
    const rise=.55/pace,fall=.62/pace,sides=who==='B'?['L','R']:[who==='M'?lead:other(lead)];
    for(const [n,s] of sides.entries()){
      const side=busy.includes(s)?other(s):s;
      // The other hand of two is a moment late, and neither goes like the first.
      const start=from+n*.09,end=Math.min(until+n*.07,PART-.05),w=smooth(t,start,start+rise)*(1-smooth(t,end-fall,end));
      if(w>0&&!arms[side].some(row=>row.sign===sign))arms[side].push({sign,w,since:t-start-rise*.55,span:end-fall-start-rise*.55,beats:also.beats??0,odd:n});
    }
    const w=smooth(t,from-.12,from+rise+.1)*(1-smooth(t,until-fall-.05,Math.min(PART,until+.1))),mirror=lead==='R'?1:-1;
    body.lean+=(also.lean??0)*w;body.turn+=(also.turn??0)*w*mirror;body.tilt+=(also.tilt??0)*w*mirror;
    const at=(t-from-rise*.7)/Math.max(.3,until-from-rise),beat=at>0&&at<1?Math.sin(Math.PI*2*(also.beats||1)*at-.6)*.5+.5:0;
    body.nod+=(also.nod??0)*(.45*w+.55*w*beat);
  }
  return {arms,body};
}

const basis=(x,y)=>Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)));

export function speak(scene,rest,kind,act){
  const [name,leading,taken=[]]=speakers[kind]??['gruff','R'],manner=act?{size:1}:people[name],bone=n=>scene.getObjectByName(n);
  scene.updateMatrixWorld(true);
  const trunk=bone('chest')??bone('core'),head=bone('head'),spine=['core','chest'].map(bone).filter(Boolean);
  const bind=n=>bone(n).getWorldPosition(V());
  const rig=Object.fromEntries(['L','R'].map(s=>[s,{side:s==='L'?1:-1,shoulder:bind('arm'+s),upper:bind('arm'+s).distanceTo(bind('fore'+s)),lower:bind('fore'+s).distanceTo(bind('hand'+s))}]));
  // What hangs from an arm keeps hanging as it did.
  const hung=Object.fromEntries(['L','R'].map(s=>{const list=[];bone('arm'+s).traverse(n=>{if(n.isBone&&!/^(arm|fore|hand|curl)[LR]$/.test(n.name))list.push(n);});return [s,list];}));
  const root=trunk.getWorldPosition(V());
  const mixer=new T.AnimationMixer(scene),action=mixer.clipAction(rest).play(),length=act?rest.duration:PART*3,turns=Math.max(1,Math.round(length/rest.duration)),count=act?24:length*RATE;
  const hips=bone('hips'),legs=act?.feet?['L','R']:[],step=legs.map(s=>({s,thigh:bone('thigh'+s),shin:bone('shin'+s),boot:bone('boot'+s)}));
  for(const leg of step)Object.assign(leg,{upper:bind('thigh'+leg.s).distanceTo(bind('shin'+leg.s)),lower:bind('shin'+leg.s).distanceTo(bind('boot'+leg.s))});
  const moved=new Set([...act?.feet?[hips,...step.flatMap(leg=>[leg.thigh,leg.shin,leg.boot])]:[],...spine,head,...['L','R'].flatMap(s=>[bone('arm'+s),bone('fore'+s),bone('hand'+s),bone('curl'+s),...hung[s]])].filter(Boolean)),times=[],rows=new Map([...moved].map(n=>[n,{q:[],p:[]}]));
  // Behind a drawn-up knee a hand has nowhere to go: the other speaks, or
  // over two of them both stay high.
  action.time=0;mixer.update(0);scene.updateMatrixWorld(true);
  const drawn=['L','R'].filter(s=>bone('shin'+s).getWorldPosition(V()).y>bone('hips').getWorldPosition(V()).y+.10),high=drawn.length>1?.24:0;
  const busy=[...taken,...drawn.length===1?drawn:[]],lead=busy.includes(leading)?other(leading):leading;
  // Whoever speaks looks up from his knees.
  const bowed=Math.max(0,Math.asin(T.MathUtils.clamp(-V(0,0,1).applyQuaternion(head.getWorldQuaternion(Q())).y,-1,1))),lift=Math.max(0,bowed-.10)*.75;
  const plain=new Map();
  for(let k=0;k<=count;k++){
    // The mixer leaves alone what its clip does not move.
    for(const [node,[p,q]] of plain){node.position.copy(p);node.quaternion.copy(q);}
    const time=act?k/count*length:k/RATE,t=time%PART,part=Math.floor(time/PART)%3;
    action.time=Math.min(rest.duration*.9999,(time/length*turns%1)*rest.duration);mixer.update(0);scene.updateMatrixWorld(true);
    for(const node of moved)plain.set(node,[node.position.clone(),node.quaternion.clone()]);
    const {arms,body,feet,drive}=act?act.score(k/count):scoreAt(manner,lead,busy,part,t),world=n=>[n.getWorldPosition(V()),n.getWorldQuaternion(Q())];
    const was={trunk:world(trunk),head:world(head)},hands={};
    for(const s of ['L','R'])hands[s]={hand:world(bone('hand'+s)),elbow:bone('fore'+s).getWorldPosition(V()),hung:hung[s].map(world),upper:bone('arm'+s).quaternion.clone(),lower:bone('fore'+s).quaternion.clone(),turned:bone('hand'+s).quaternion.clone(),curl:bone('curl'+s)?.quaternion.clone()};
    // The trunk leads, the head keeps most of its own look.
    const euler=(x,y,z)=>Q().setFromEuler(new T.Euler(x*rad,y*rad,z*rad,'YXZ'));
    // The feet hold the ground, or step on it, whatever the hips do.
    if(feet){
      const held=step.map(leg=>world(leg.boot));
      hips.position.add(V(...drive.at));hips.quaternion.multiply(euler(...drive.turn));scene.updateMatrixWorld(true);
      for(const [i,leg] of step.entries()){
        const foot=feet[leg.s],goal=held[i][0].add(V(...foot.at)),from=leg.thigh.getWorldPosition(V()),line=goal.sub(from),far=Math.min((leg.upper+leg.lower)*.995,line.length()),n=line.normalize();
        const pole=V(leg.s==='L'?.18:-.18,0,1).applyAxisAngle(V(0,1,0),foot.turn*rad*.6);pole.addScaledVector(n,-pole.dot(n)).normalize();
        const along=(leg.upper**2-leg.lower**2+far*far)/(2*far),knee=from.clone().addScaledVector(n,along).addScaledVector(pole,Math.sqrt(Math.max(0,leg.upper**2-along*along))),ankle=from.clone().addScaledVector(n,far);
        const up1=from.clone().sub(knee).normalize(),up2=knee.clone().sub(ankle).normalize(),x=up1.clone().cross(pole).normalize(),put=(joint,q)=>{joint.quaternion.copy(joint.parent.getWorldQuaternion(Q()).invert().multiply(q));joint.updateMatrixWorld(true);};
        put(leg.thigh,basis(x,up1));put(leg.shin,basis(x,up2));put(leg.boot,held[i][1].premultiply(euler(0,foot.turn,0)).multiply(euler(foot.heel??0,0,0)));
      }
      scene.updateMatrixWorld(true);
    }
    for(const joint of spine)joint.quaternion.multiply(euler(body.lean/spine.length,body.turn/spine.length,body.tilt*.35/spine.length));
    head.quaternion.multiply(act?euler(body.nod,-body.turn*.75,body.tilt):euler(-lift/rad+body.nod-body.lean*.6+1.4*Math.sin(time*5.1)*Math.sin(time*1.7),-body.turn*.55+1.6*Math.sin(time*Math.PI*2/length*2),body.tilt));
    scene.updateMatrixWorld(true);
    const [at,facing]=world(trunk),back=was.trunk[1].clone().invert();
    for(const s of ['L','R']){
      const {side,shoulder,upper,lower}=rig[s],reach=upper+lower,arm=bone('arm'+s),fore=bone('fore'+s),hand=bone('hand'+s),curl=bone('curl'+s),h=hands[s];
      if(!arms[s].length)continue;
      const w=Math.min(1,arms[s].reduce((n,row)=>n+row.w,0)),from=arm.getWorldPosition(V());
      // Where the resting hand would be with the trunk where it is now, and the sign's place.
      const carried=h.hand[0].clone().sub(was.trunk[0]).applyQuaternion(back).applyQuaternion(facing).add(at);
      const goal=V(),turn=Q(),pole=V();let curled=0,sum=0;
      for(const row of arms[s]){
        const sign=typeof row.sign==='string'?signs[row.sign]:row.sign,out=v=>V(v[0]*side,v[1],v[2]),size=manner.size*(1-.06*row.odd);
        const place=out(sign.at).multiplyScalar(reach);place.z=place.z*size+.02;place.x*=size;place.y=place.y*(2-size)+high*reach;
        // The hand marks the words: down quickly, up slowly.
        const mark=row.beats&&row.since>0&&row.since<row.span?Math.pow(Math.max(0,Math.sin(Math.PI*row.beats*row.since/row.span)),2):0;
        place.y+=(.055*mark-(act?0:.012*Math.sin(row.since*2.3+row.odd)))*reach/.5;place.z+=.022*mark*reach/.5;if(!act)place.x+=side*.010*Math.sin(row.since*1.9+1);
        place.add(shoulder).sub(root).applyQuaternion(facing).add(at);
        const y=out(sign.fingers).normalize().negate(),x=out(sign.palm).multiplyScalar(-side);x.addScaledVector(y,-x.dot(y)).normalize();
        const q=basis(x,y).multiply(Q().setFromAxisAngle(V(1,0,0),.16*mark)).premultiply(facing);
        sum+=row.w;goal.addScaledVector(place,row.w);sum===row.w?turn.copy(q):turn.slerp(q,row.w/sum);
        pole.addScaledVector(out(sign.pole).normalize().applyQuaternion(facing),row.w);curled+=sign.curl*row.w;
      }
      goal.divideScalar(sum);curled/=sum;
      // Out and round, not through the body.
      goal.lerpVectors(carried,goal,w).add(V(side*.035,0,.045).multiplyScalar(4*w*(1-w)).applyQuaternion(facing));
      const elbow=h.elbow.clone().sub(was.trunk[0]).applyQuaternion(back).applyQuaternion(facing).add(at),line=goal.clone().sub(from),far=Math.min(reach*.985,line.length()),n=line.normalize();
      const own=elbow.sub(from);own.addScaledVector(n,-own.dot(n)).normalize();
      pole.addScaledVector(n,-pole.dot(n)).normalize().lerp(own,1-w).addScaledVector(n,-pole.dot(n)).normalize();
      const along=(upper*upper-lower*lower+far*far)/(2*far),mid=from.clone().addScaledVector(n,along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along))),wrist=from.clone().addScaledVector(n,far);
      const y1=from.clone().sub(mid).normalize(),z1=pole.clone().negate(),x1=y1.clone().cross(z1).normalize(),y2=mid.clone().sub(wrist).normalize();
      const local=(joint,q)=>joint.parent.getWorldQuaternion(Q()).invert().multiply(q),mix=smooth(w,0,act?.8:.35);
      arm.quaternion.copy(h.upper).slerp(local(arm,basis(x1,y1)),mix);arm.updateMatrixWorld(true);
      fore.quaternion.copy(h.lower).slerp(local(fore,basis(x1,y2)),mix);fore.updateMatrixWorld(true);
      // A wrist only bends so far; the rest is the sign's loss.
      const held=h.turned.clone(),want=local(hand,turn),most=68*rad,bent=want.angleTo(Q());
      if(bent>most)want.slerp(Q(),1-most/bent);
      hand.quaternion.copy(held).slerp(want,w);hand.updateMatrixWorld(true);
      if(curl){curl.quaternion.copy(h.curl).slerp(Q().setFromAxisAngle(V(0,0,1),-side*curled),w);curl.updateMatrixWorld(true);}
      const shift=hand.getWorldPosition(V()).sub(h.hand[0]);
      for(const [i,node] of hung[s].entries()){
        const [p,q]=h.hung[i];
        node.quaternion.copy(node.parent.getWorldQuaternion(Q()).invert().multiply(q));
        if(rest.tracks.some(track=>track.name===node.name+'.position'))node.position.copy(node.parent.worldToLocal(p.clone().add(shift)));
        node.updateMatrixWorld(true);
      }
    }
    times.push(time);
    for(const [node,row] of rows){row.q.push(...node.quaternion.toArray());row.p.push(...node.position.toArray());}
  }
  mixer.stopAllAction();
  return {times,rows,length,turns};
}

const reach=(sign,w)=>({sign,w,since:0,span:1,beats:0,odd:0}),rest0={at:[0,0,0],turn:0};
// Struck, each gives in his own way: which side takes it, where the hands go.
const hold={
  belly:{at:[-.30,-.62,.36],fingers:[-.92,-.2,.3],palm:[0,.1,-1],pole:[1,-.3,-.5],curl:.4},
  shoulder:{at:[-.52,-.12,.34],fingers:[-.75,.62,.12],palm:[0,0,-1],pole:[.7,-1,.3],curl:.45},
  brow:{at:[-.38,.32,.46],fingers:[-.6,.78,.05],palm:[-.1,-.2,1],pole:[1,-.4,.2],curl:.25},
  out:{at:[.62,-.42,.30],fingers:[.7,-.2,.6],palm:[.1,-.95,.2],pole:[.2,-.7,-1],curl:.1},
  ribs:{at:[-.08,-.70,.26],fingers:[-.5,-.6,.5],palm:[-.8,0,-.5],pole:[1,.1,-.8],curl:.5},
};
//                 toward   lean turn tilt nod  main hand  other hand
const blows={
  shoulder:{body:[-9,24,7,-10],hands:['shoulder','out']},
  belly:   {body:[10,-9,-4,8], hands:['belly','belly']},
  face:    {body:[-12,-17,-9,-14],hands:['brow','out']},
  flank:   {body:[4,16,-15,5], hands:['ribs','out']},
  brace:   {body:[-4,-20,4,4], hands:['fist','ribs']},
};
export const struck={
  village_woman:['shoulder','R'],village_healer:['belly','R'],baeksan:['brace','L'],yeonsil:['flank','L'],woodcutter:['flank','R'],bokman:['brace','R'],nowi:['shoulder','L'],deoksu:['belly','L'],chilbok:['face','R'],
  npc_resident11:['flank','R'],npc_seokgong:['brace','R'],npc_gilchan:['shoulder','L'],npc_okbun:['belly','L'],npc_mansu:['face','L'],npc_child:['face','R'],npc_child_shod:['belly','L'],npc_nosung:['belly','R'],npc_jeja:['shoulder','R'],npc_yuheon:['shoulder','R'],
  npc_ungaek:['flank','L'],npc_cave_man:['brace','L'],npc_cave_woman:['shoulder','L'],npc_cave_elder:['belly','R'],npc_gwakjin:['brace','L'],npc_soldier:['shoulder','R'],npc_porter:['flank','R'],npc_townswoman:['face','L'],npc_townsman:['belly','R'],npc_boatman:['flank','L'],
};
function hurtScore([name,main]){
  const {body,hands}=blows[name],mirror=main==='R'?1:-1;
  return p=>{
    // The trunk is thrown at once, the hand follows to the place, both let go together.
    const hit=smooth(p,.02,.24)*(1-smooth(p,.42,.96)),hand=smooth(p,.12,.40)*(1-smooth(p,.60,1));
    return {arms:{[main]:[reach(hold[hands[0]]??signs[hands[0]],hand)].filter(r=>r.w>0),[other(main)]:[reach(hold[hands[1]]??signs[hands[1]],hand*.85)].filter(r=>r.w>0)},
      body:{lean:body[0]*hit,turn:body[1]*hit*mirror,tilt:body[2]*hit*mirror,nod:body[3]*hit}};
  };
}
// Bare hands: a step behind the blow, the hips before the shoulder, the
// shoulder before the arm. The other fist stays at the jaw.
const cocked={at:[.10,-.40,.02],fingers:[-.1,.15,1],palm:[-.9,.4,0],pole:[.5,-.5,-1],curl:1.15},guard={at:[-.10,-.02,.42],fingers:[-.25,.9,.3],palm:[-.7,0,-.6],pole:[.7,-1,.1],curl:1.15};
const strikes={
  // baeksan: a straight blow with the whole weight.
  baeksan:{far:{at:[-.05,-.09,.90],fingers:[-.05,.05,1],palm:[-.15,-1,0],pole:[.7,-.9,-.1],curl:1.2},step:.16,low:.04,twist:[-26,34],lean:9,main:'R'},
  // woodcutter: a hook from the side, as an axe goes round.
  woodcutter:{far:{at:[-.20,-.14,.80],fingers:[-.6,.05,.8],palm:[-.3,-.8,-.5],pole:[1,-.35,-.1],curl:1.2},step:.12,low:.03,twist:[-36,40],lean:12,main:'R'},
  // nowi: drives the heel of the hand up and forward, from the other side.
  nowi:{far:{at:[-.10,.10,.92],fingers:[.02,.86,.5],palm:[-.05,-.45,.9],pole:[.6,-1,0],curl:.15},step:.30,low:.09,twist:[-22,32],lean:6,main:'L'},
};
function strikeScore({far,step,low,twist,lean,main}){
  const mirror=main==='R'?1:-1,front=other(main);
  return p=>{
    const set=smooth(p,0,.16),go=smooth(p,.13,.37),back=smooth(p,.56,.98),stay=1-back;
    const wind=set*(1-go),drive=go*stay,up=smooth(p,0,.23)*stay,walk=smooth(p,.12,.31)*(1-smooth(p,.62,.92)),lift=Math.sin(Math.PI*T.MathUtils.clamp((p-.12)/.19,0,1))+.7*Math.sin(Math.PI*T.MathUtils.clamp((p-.62)/.30,0,1));
    const main1=[reach(cocked,up*(1-go)),reach(far,up*go)].filter(r=>r.w>.001),turned=(twist[0]*wind+twist[1]*drive)*mirror;
    return {arms:{[main]:main1,[front]:[reach(guard,up)].filter(r=>r.w>.001)},body:{lean:lean*drive-3*wind,turn:turned*.72,tilt:0,nod:-lean*.7*drive},
      drive:{at:[0,-low*(.45*wind+drive),step*.62*drive-.035*wind],turn:[0,turned*.26,0]},
      feet:{[front]:{at:[0,.055*Math.max(0,lift),step*walk],turn:0},[main]:{at:[0,.034*drive,0],turn:-16*mirror*up,heel:15*drive}}};
  };
}
// Those with nothing slung to one side may as well fall to the other.
export const mirrored=new Set(['village_woman','deoksu','npc_child_shod','npc_jeja','npc_cave_man','npc_cave_woman','npc_townsman','npc_boatman']);

// Keys that a straight line between their neighbours already says are left out.
function thin(times,values,size,most){
  const keep=[0],n=times.length,a=new Float32Array(size),qa=Q(),qb=Q(),qc=Q();
  const at=i=>values.slice(i*size,i*size+size);
  const off=(i,j,k)=>{
    const f=(times[k]-times[i])/(times[j]-times[i]),A=at(i),B=at(j),C=at(k);
    if(size===4)return qa.fromArray(A).slerp(qb.fromArray(B),f).angleTo(qc.fromArray(C));
    return Math.hypot(...A.map((v,c)=>v+(B[c]-v)*f-C[c]));
  };
  for(let i=0;i<n-1;){
    let j=i+1;
    while(j+1<n&&Array.from({length:j-i},(_,k)=>i+1+k).every(k=>off(i,j+1,k)<most))j++;
    keep.push(j);i=j;
  }
  return keep;
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const need=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??process.cwd(),'x.js'));
  const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptEncoder,MeshoptDecoder}=need('meshoptimizer');
  await MeshoptEncoder.ready;await MeshoptDecoder.ready;
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
  const [source,output,kind]=process.argv.slice(2),doc=await io.read(source),buffer=doc.getRoot().listBuffers()[0];
  const gltf=await parseModel(Buffer.from(await io.writeBinary(doc)));
  const acts=[...speakers[kind]?Object.entries(talks):[],['Hurt','Hurt',{score:hurtScore(struck[kind])}],...strikes[kind]?[['Attack','Attack',{score:strikeScore(strikes[kind]),feet:true}]]:[]];
  if(strikes[kind])hangCoat(doc);
  if(mirrored.has(kind)){
    const nodes=doc.getRoot().listNodes(),swap=n=>n.replace(/([LR])$/,s=>other(s)),place=new Map(nodes.map(n=>[n.getName(),n.getTranslation()]));
    const partner=n=>{
      if(!/^hem/.test(n))return swap(n);
      const [x,y,z]=place.get(n);return [...place].filter(([m])=>/^hem/.test(m)).map(([m,q])=>[m,Math.hypot(q[0]+x,q[1]-y,q[2]-z)]).sort((a,b)=>a[1]-b[1])[0][0];
    };
    const fall=doc.getRoot().listAnimations().find(a=>a.getName()==='Death'),sides=fall.listChannels().map(c=>[c,c.getTargetNode().getName()]).filter(([,n])=>!/^(cord|bag|tool)/.test(n)),done=new Set();
    for(const [channel,name] of sides){
      const output=channel.getSampler().getOutput(),target=channel.getTargetPath(),size=target==='rotation'?4:3;
      if(!done.has(output)){done.add(output);const a=output.getArray().slice();for(let i=0;i<a.length;i+=size)if(size===4){a[i+1]*=-1;a[i+2]*=-1;}else if(target==='translation')a[i]*=-1;output.setArray(a);}
      channel.setTargetNode(nodes.find(n=>n.getName()===partner(name))??channel.getTargetNode());
    }
  }
  for(const [name,from,act] of acts){
    const own=doc.getRoot().listAnimations().find(a=>a.getName()===name),rest=gltf.animations.find(a=>a.name===from);
    if(!own||!rest)continue;
    gltf.scene.traverse(n=>{if(n.isBone)n.quaternion.identity();});
    const {times,rows,length,turns}=speak(gltf.scene,rest,kind,act);
    for(const channel of own.listChannels())channel.dispose();
    for(const sampler of own.listSamplers())sampler.dispose();
    const inputs=new Map(),input=list=>{const key=list.join();if(!inputs.has(key))inputs.set(key,doc.createAccessor().setType('SCALAR').setArray(new Float32Array(list)).setBuffer(buffer));return inputs.get(key);};
    const add=(node,target,list,type,array)=>{
      const sampler=doc.createAnimationSampler().setInput(input(list)).setInterpolation('LINEAR').setOutput(doc.createAccessor().setType(type).setNormalized(type==='VEC4').setArray(array).setBuffer(buffer));
      own.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(target).setSampler(sampler));
    };
    const packed=values=>Int16Array.from(values,v=>Math.round(v*32767)),named=n=>doc.getRoot().listNodes().find(x=>x.getName()===n),done=new Set();
    for(const [node,{q,p}] of rows){
      // One hemisphere throughout.
      for(let i=4;i<q.length;i+=4)if(q[i]*q[i-4]+q[i+1]*q[i-3]+q[i+2]*q[i-2]+q[i+3]*q[i-1]<0)for(let c=0;c<4;c++)q[i+c]*=-1;
      const pick=(values,size,most)=>{const keep=thin(times,values,size,most);return [keep.map(i=>times[i]),keep.flatMap(i=>values.slice(i*size,i*size+size))];};
      const [when,turned]=pick(q,4,.010);add(named(node.name),'rotation',when,'VEC4',packed(turned));done.add(node.name+'.quaternion');
      if(rest.tracks.some(track=>track.name===node.name+'.position')){const [when,at]=pick(p,3,.0025);add(named(node.name),'translation',when,'VEC3',new Float32Array(at));done.add(node.name+'.position');}
    }
    // Legs, hem and whatever else rests as before.
    for(const track of rest.tracks)if(!done.has(track.name)){
      const [node,target]=track.name.split('.'),size=track.getValueSize(),sampled=[],list=[];
      const at=track.createInterpolant(new Float32Array(size)),steps=turns*(track.times.length-1);
      for(let k=0;k<=steps;k++){list.push(k/steps*length);const f=k/steps*turns%1;sampled.push(...at.evaluate(f*rest.duration));}
      const keep=thin(list,sampled,size,size===4?.004:.001),values=keep.flatMap(i=>sampled.slice(i*size,i*size+size));
      add(named(node),target==='quaternion'?'rotation':target==='position'?'translation':'scale',keep.map(i=>list[i]),size===4?'VEC4':'VEC3',size===4?packed(values):new Float32Array(values));
    }
    console.log(kind,name,length.toFixed(2)+' s');
  }
  for(const accessor of doc.getRoot().listAccessors())if(accessor.listParents().every(parent=>parent===doc.getRoot()))accessor.dispose();
  await io.write(output,doc);
}
