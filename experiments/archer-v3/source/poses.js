/**
 * Character-space performance layers. Positive Z is forward, X is anatomical
 * left. Distances are metres. MOTIONS gives [label, seconds, repeats].
 * sampleMotion supplies *optional* reference travel for a preview or NPC.
 * Motion.pose never advances the actor's world transform.
 */
import * as T from 'three';

export const MOTIONS = {
  idle:['대기',5,true], start:['출발',1.2,false], walk:['걷기',1,true],
  pace:['걷기에서 달리기',4.8,false], run:['달리기',.66,true],
  stopL:['왼발로 정지',1.15,false], stopR:['오른발로 정지',1.15,false],
  turnL:['왼쪽 돌기',1.48,false], turnR:['오른쪽 돌기',1.48,false],
  aimForward:['조준 전진',1.22,true], aimBack:['조준 후진',1.22,true],
  aimLeft:['조준 왼쪽 이동',1.3,true], aimRight:['조준 오른쪽 이동',1.3,true],
  jump:['도약',1.38,false], float:['체공',1.4,true], fall:['추락',1.35,true],
  land:['착지',1.04,false], crash:['강한 착지',1.66,false],
  slip:['미끄러짐',1.84,false], guard:['방어',1.85,false], hit:['피격',1.24,false],
  stagger:['밀려나기',2.42,false], death:['쓰러짐',2.95,false],
  sit:['활을 내려놓고 앉기',2.72,false], watch:['두리번거리기',5.65,true],
  shift:['고쳐 앉기',3.84,true], stretch:['기지개',4.4,true], eat:['먹기',4.13,true],
  pebble:['돌 밀기',2.5,false], rise:['활을 집고 일어나 걷기',3.58,false],
  talk:['서서 말하기',4.62,true], listen:['서서 듣기',4.9,true],
  sitTalk:['앉아 말하기',4.52,true], sitListen:['앉아 듣기',4.82,true],
  nod:['고개 숙이기',1.95,false], resolve:['결의',2.85,false],
  beckon:['부르기',2.88,false], point:['가리키기',2.7,false],
  inspect:['몸을 낮춰 살피기',4.24,false], handle:['손잡이를 잡아당기기',3.7,false]
};

const PI=Math.PI, TAU=2*PI, {sin,cos,abs,sqrt,max,min,atan2}=Math;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const quat=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const X=V(1), Y=V(0,1), Z=V(0,0,1);
const clamp=(x,lo=0,hi=1)=>min(hi,max(lo,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const step=(a,b,t)=>smooth(clamp((t-a)/(b-a)));
const pulse=(a,b,c,d,u)=>step(a,b,u)*(1-step(c,d,u));
const mod=x=>x-Math.floor(x);
const angle=x=>atan2(sin(x),cos(x));
const yawOf=q=>{const f=Z.clone().applyQuaternion(q);return atan2(f.x,f.z)};
const rot=(v,yaw)=>v.applyAxisAngle(Y,yaw);
const readVec=v=>v?.isVector3?v.clone():Array.isArray(v)?V(...v):V(v?.x,v?.y,v?.z);
const tooth=(a,b,c,u)=>step(a,b,u)*(1-step(b,c,u));
const splay=s=>s>0?'L':'R';
export const SEATED = new Set(['sit','rise','sitTalk','sitListen','watch','shift','stretch','eat','pebble']);
const travel = new Set(['walk','run','start','pace','stopL','stopR','turnL','turnR','aimForward','aimBack','aimLeft','aimRight','rise']);

// Integral of smoothstep, with zero initial velocity and a constant exit speed.
function ramp(x,a,b) {
  const d=b-a;
  if(x<a)return 0;
  if(x>b)return x-b+.5*d;
  const t=(x-a)/d;
  return d*t*t*t*(1-.5*t);
}
function path(action,u) {
  const duration=MOTIONS[action]?.[1]||1;
  let x=0,z=0,yaw=0;
  switch(action) {
    case 'walk': z=u*1.13; break;
    case 'run': z=u*1.89; break;
    case 'pace': z=duration*(1.13*u+(1.89/.66-1.13)*ramp(u,.23,.73));break;
    case 'start': z=duration*1.13*ramp(u,.07,.48); break;
    case 'stopL': case 'stopR': z=duration*1.13*(.59-ramp(1-u,.16,.66));break;
    case 'turnL': case 'turnR': yaw=(action==='turnL'?1:-1)*PI*.5*step(.04,.96,u);break;
    case 'aimForward': z=.68*u;break;
    case 'aimBack': z=-.60*u;break;
    case 'aimLeft': x=.53*u;break;
    case 'aimRight': x=-.53*u;break;
    case 'rise': z=duration*1.13*ramp(u,.67,.89);break;
  }
  return {p:V(x,0,z),yaw};
}
export function sampleMotion(action,phase) {
  const t=MOTIONS[action]?.[1]||1, sample=path(action,phase);
  const a=path(action,phase-1e-4), b=path(action,phase+1e-4);
  sample.velocity=b.p.sub(a.p).multiplyScalar(.5e4/t);
  sample.spin=(b.yaw-a.yaw)*.5e4/t;
  return sample;
}

function stageMesh(geo,color,mat={},parent) {
  const o=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.88,...mat}));
  o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
export function stageProps(root) {
  const group=new T.Group();group.name='InteractionProps';root.add(group);
  const part=name=>{const g=new T.Group();g.name=name;group.add(g);return g};
  const seat=part('WoodenSeat'), handle=part('MovingHandle'), food=part('Rice'), stone=part('RiverStone');
  const board=(sx,sy,sz,x,y,z,col,parent=seat)=>{
    const b=stageMesh(new T.BoxGeometry(sx,sy,sz),col,{},parent);
    b.position.set(x,y,z);return b;
  };
  // Chamfered ends on the bench and a mortised crossbar.
  function plank(w,h,depth,y,z,col) {
    const g=new T.Shape(), k=.009, a=w/2,b=h/2;
    g.moveTo(-a+k,-b);g.lineTo(a-k,-b);g.lineTo(a,-b+k);
    g.lineTo(a,b-k);g.lineTo(a-k,b);g.lineTo(-a+k,b);g.lineTo(-a,b-k);g.lineTo(-a,-b+k);g.closePath();
    const obj=stageMesh(new T.ExtrudeGeometry(g,{depth,bevelEnabled:false}),col,{},seat);
    obj.position.set(0,y,z-depth*.5);
  }
  for(let i=0;i<3;i++)plank(1.12,.065,.122,.396,-.13+.13*i,['#614333','#6c4b35','#604030'][i]);
  for(let s of [-1,1]){
    const leg=board(.098,.391,.285,.415*s,.184,0,'#493228');
    leg.rotation.z=.13*s;
    board(.039,.045,.059,s*.474,.186,0,'#35251f');
    board(.19,.05,.32,.431*s,.025,0,'#3c2b23');
    board(.132,.056,.36,.39*s,.345,0,'#59402f');
    for(const z of [-.13,.13]){
      const pin=stageMesh(new T.CylinderGeometry(.009,.009,.006,8),'#3a2d24',{},seat);
      pin.position.set(s*.39,.428,z);
    }
  }
  board(.86,.067,.052,0,.186,0,'#4c3327');
  seat.position.z=-.388;
  const bun=stageMesh(new T.DodecahedronGeometry(.046,1),'#ede2c7',{},food);
  bun.scale.set(.91,1,.84);
  board(.04,.034,.069,0,-.017,0,'#28372a',food).rotation.z=.07;
  const rock=stageMesh(new T.DodecahedronGeometry(.041,0),'#6c6257',{},stone);
  rock.scale.set(1.23,.73,.87);
  const bar=(y,r,h,color,metalness=0)=>{
    const o=stageMesh(new T.CylinderGeometry(r,r,h,16),color,{metalness,roughness:.53},handle);
    o.position.set(0,y,0);return o;
  };
  bar(0,.016,.20,'#4d352b');
  for(const s of [-1,1]){
    bar(.084*s,.024,.024,'#a98458',.65);
    bar(.113*s,.015,.042,'#564634',.53);
    const end=stageMesh(new T.SphereGeometry(.021,12,10),'#a88963',{metalness:.56},handle);
    end.position.y=.136*s;
    board(.027,.026,.148,0,.132*s,.071,'#6c5037',handle);
  }
  board(.049,.32,.048,0,0,.151,'#644e36',handle);
  group.children.forEach(o=>o.visible=false);
  return {group,seat,handle,food,stone};
}

// The visible sole extends from z=-.068 to z=.191. Support is taken from
// the flat patch. The toe and heel curve up beyond this patch.
const support=[[-.037,-.045],[.037,-.045],[-.047,.045],[.047,.045],[-.037,.128],[.037,.128],[0,0],[0,.165,.009],[0,-.063,.004]];
// The raised leather toe extends beyond the load-bearing sole. Reserve
// space for its outline as well as the heel when clearing vertical risers.
const outline=[...support,[0,.207,.016],[0,-.086,.005]];
for(const s of [-1,1])for(const [x,z,h] of [[.034,.197,.014],[.054,.161,.005],[.067,.117,0],[.067,.028,0],[.054,-.051,0],[.029,-.081,.004]]){
  outline.push([s*x,z,h]);
}
const ankle=.083, upper=Math.hypot(.409,.023), lower=Math.hypot(.413,.023);
const reach=upper+lower-.00085;
const upperRest=quat(Math.atan(.023/.409)), lowerRest=quat(-Math.atan(.023/.413));
function alignSole(x,z,yaw,terrain,replant=true) {
  const f=rot(V(0,0,1),yaw),r=rot(V(1),yaw);
  const at=(a,b)=>terrain(x+r.x*a+f.x*b,z+r.z*a+f.z*b);
  const h=at(0,0), hx=at(.044,0)-h, nx=h-at(-.044,0), hz=at(0,.047)-h,nz=h-at(0,-.047);
  // A discontinuity is not a slope. Remain level when spanning a stair lip.
  const gx=abs(hx-nx)<.013?clamp((hx+nx)/.088,-.66,.66):0;
  const gz=abs(hz-nz)<.013?clamp((hz+nz)/.094,-.66,.66):0;
  const q=quat(-Math.atan(gz),yaw,Math.atan(gx/Math.sqrt(1+gz*gz)));
  let y=h,lowest=h;
  for(const [a,b,pad=0] of outline){
    const d=V(a,pad,b).applyQuaternion(q);
    const level=terrain(x+d.x,z+d.z)-d.y;
    y=max(y,level);
    lowest=min(lowest,level);
  }
  if(replant&&y-lowest>.043){
    // Avoid straddling a stair edge. Move the proposed landing point, never
    // a planted foot. Search parallel to the crossing direction first.
    const span=.178, sx=at(span,.054)-at(-span,.054),sz=at(0,.054+span)-at(0,.054-span);
    const n=r.clone().multiplyScalar(sx).addScaledVector(f,sz).normalize();
    if(n.lengthSq()>.8){
      for(let k=1;k<=8;k++)for(const sign of [1,-1]){
        const a=x+n.x*k*.024*sign,b=z+n.z*k*.024*sign;
        const base=terrain(a,b);
        let safe=true;
        for(const [i,j] of outline){
          if(abs(terrain(a+r.x*i+f.x*j,b+r.z*i+f.z*j)-base)>.034){safe=false;break}
        }
        if(safe)return alignSole(a,b,yaw,terrain,false);
      }
    }
  }
  return {p:V(x,y,z),q,yaw};
}
function heelToe(sole,angle) {
  const pivot=angle>0?.132:-.052;
  const toe=max(0,angle)*(1-step(.445,.89,angle));
  const q=sole.q.clone().multiply(quat(angle));
  const p=sole.p.clone().add(V(0,0,pivot).applyQuaternion(sole.q))
    .add(V(0,ankle,-pivot).applyQuaternion(q));
  let minY=ankle*cos(angle)+pivot*sin(angle);
  if(toe>0){
    p.add(V(0,.032,0).applyQuaternion(sole.q)).sub(V(0,.032,0).applyQuaternion(q));
    minY+=.032*(1-cos(angle));
  }
  const edge=angle>0?[[.128,0],[.141,.002],[.156,.006],[.176,.013],[.188,.016],[.186,.042],[.17,.057],[.151,.062]]:[[-.05,0],[-.064,.004]];
  const height=max(...edge.map(([z,h])=>(ankle-h)*cos(angle)+z*sin(angle)));
  if(height>minY)p.add(V(0,(height-minY)*step(.445,.89,angle),0).applyQuaternion(sole.q));
  if(angle<0&&height>minY)p.add(V(0,height-minY,0).applyQuaternion(sole.q));
  return {p,q,toe:-toe};
}

const boneFrame=(a,b,hinge,rest)=>{
  const up=a.clone().sub(b).normalize();
  const fw=hinge.clone().cross(up).normalize();
  const mat=new T.Matrix4().makeBasis(up.clone().cross(fw),up,fw);
  return new T.Quaternion().setFromRotationMatrix(mat).multiply(rest);
};
const localQ=(parent,world)=>parent.clone().invert().multiply(world);
// Analytic legs. Build the bend plane first, then preserve the common hinge
// axis along each segment. The inverse bind rotation restores the rest bend.
function solveLeg(b,hip,foot,side,hipQ,kneeYaw) {
  const d=foot.p.clone().sub(hip), l=clamp(d.length(),.04,reach);
  d.normalize();
  const plane=rot(X.clone(),kneeYaw);
  const pole=d.clone().cross(plane).normalize();
  const hinge=pole.clone().cross(d).normalize();
  const x=(upper*upper-lower*lower+l*l)/(2*l);
  const bend=sqrt(max(0,upper*upper-x*x));
  const k=hip.clone().addScaledVector(d,x).addScaledVector(pole,bend);
  const thigh=boneFrame(hip,k,hinge,upperRest), shin=boneFrame(k,foot.p,hinge,lowerRest);
  b['Thigh'+side].quaternion.copy(localQ(hipQ,thigh));
  b['Knee'+side].quaternion.copy(localQ(thigh,shin));
  b['Ankle'+side].quaternion.copy(localQ(shin,foot.q));
  b['Toe'+side]?.quaternion.copy(quat(foot.toe||0));
  return k;
}

const Vleft=V(-.029,0,.072),Vright=V(.029,0,.072);
const atGrip=(where,q,offset=Vleft)=>where.clone().sub(offset.clone().applyQuaternion(q));

// Rotate the bow around its own grip axis just enough for the bracer to
// stay outside the string plane. Use the same bend plane as the arm solver.
function clearBracer(shoulder,arm,weight){
  if(weight<=0)return;
  const d=arm.p.clone().sub(shoulder),l=clamp(d.length(),.06,.54735);
  d.normalize();
  const p=arm.pole.clone().sub(shoulder);
  p.addScaledVector(d,-p.dot(d)).normalize();
  const upper2=.296**2+.005**2,lower2=.252**2+.007**2;
  const along=(l*l+upper2-lower2)/(2*l);
  const fore=d.multiplyScalar(l-along).addScaledVector(p,-sqrt(max(0,upper2-along*along)));
  fore.applyQuaternion(arm.q.clone().invert());
  const correction=clamp(atan2(fore.x,fore.z)+.061,0,1.024);
  arm.q.multiply(quat(0,correction*weight));
}

export class Motion {
  constructor(root,b){
    this.root=root; this.b=b;
    this.props=stageProps(root);
    this.locks={};
    this.lastYaw=undefined;
    this.gait=.5;
    this.opacity=1;
    this.reset();
  }
  reset(){
    this.locks={};
    this.lastAction=null;
    this.lastOrigin=null;
    this.lastYaw=undefined;
    this.gait=.5;
    this.lastPhase=undefined;
  }
  setOpacity(weight=1){
    if(abs(this.opacity-weight)<.0001)return;
    this.opacity=weight;
    this.props.group.visible=weight>.001;
    this.props.group.traverse(o=>{
      if(!o.material)return;
      o.material.opacity=clamp(weight);
      o.material.transparent=weight<.999;
      o.material.depthWrite=weight>=.999;
    });
  }
  dispose(){
    this.root.remove(this.props.group);
    this.props.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  }
  pose({action='idle',phase=0,time=0,dt=0,ground,velocity,handle,aim=false,clock=time,load={}}={}){
    const {root,b,props}=this;
    const a=action, u=clamp(phase), t=clock;
    const is=k=>a===k;
    const gate=(start,end)=>step(start,end,u);
    const hold=(aa,bb,cc,dd)=>pulse(aa,bb,cc,dd,u);
    const hit=(aa,bb,cc)=>tooth(aa,bb,cc,u);
    const seated=SEATED.has(a), dying=is('death');
    const seat=seated?(is('sit')?gate(.13,.57):is('rise')?1-gate(.33,.68):1):0;
    props.seat.visible=seated;
    props.stone.visible=is('pebble');
    props.handle.visible=is('handle');
    props.food.visible=is('eat');
    aim=aim||a.startsWith('aim');

    const still=dying?1-gate(.1,.38):1;
    const breath=sin(t*1.79)*still, breeze=cos(t*1.03+.73)*still;

    const terrain=typeof ground==='function'?ground:()=>root.position.y;
    const origin=root.getWorldPosition(V()), yaw=yawOf(root.getWorldQuaternion(new T.Quaternion()));
    const toLocal=p=>rot(p.clone().sub(origin),-yaw);
    const toWorld=p=>rot(p.clone(),yaw).add(origin);
    const floorAt=(x,z)=>{const p=toWorld(V(x,0,z));return terrain(p.x,p.z)-origin.y};
    const localSole=(x,z,angle,replant=true)=>{
      const w=toWorld(V(x,0,z));
      return alignSole(w.x,w.z,yaw+angle,terrain,replant);
    };
    const localFoot=(sole,roll=0)=>{
      const f=heelToe(sole,roll);
      f.p=toLocal(f.p); f.q.premultiply(quat(0,-yaw)); return f;
    };
    // In preview mode use the integral of each reference speed curve. For
    // arbitrary external velocity predict the next stance, then cache its
    // ground contact in world space through heel strike, plant and toe-off.
    const sample=sampleMotion(a,u);
    const vel=velocity?readVec(velocity):sample.velocity;vel.y=0;
    const speed=vel.length();
    const localVel=rot(vel.clone(),-yaw);
    const delta=dt>0&&this.lastYaw!==undefined?angle(yaw-this.lastYaw)/dt:0;
    const scripted=travel.has(a)&&(!is('rise')||u>.68);
    const turning=is('turnL')||is('turnR');
    const manual=!scripted&&(is('idle')||a.startsWith('aim'))&&(speed>.025||abs(delta)>.13);
    const active=scripted||manual;
    const expected=rot(sample.velocity.clone(),yaw-(turning?sample.yaw:0));
    const ref=scripted&&vel.distanceTo(expected)<.015;
    const run=step(1.35,2.8,speed);
    const spin=turning?sample.spin:clamp(delta,-3.5,3.5);
    const duration=lerp(1.03,.66,run)+(aim?.21:0);
    let period=MOTIONS[a]?.[1]||duration;
    let gait=u;
    if(is('pace')){
      gait=4.8*(u+.515*ramp(u,.23,.73));
      period=1/(1+.515*step(.23,.73,u));
    } else if(is('start'))gait=.5+1.2*u,period=1;
    else if(is('stopL')||is('stopR'))gait=(is('stopL')?.03:.53)+1.15*u,period=1;
    else if(turning)gait=(is('turnL')?.54:.04)+1.5*u,period=1.48/1.5;
    else if(is('rise'))gait=.5+3.58*(u-.68),period=1;
    else if(manual){gait=this.gait+clamp(dt,0,.12)/duration;period=duration}
    this.gait=mod(gait);
    let drive=turning?step(.04,.8,abs(spin)):step(.02,aim?.42:1.11,speed);
    if(manual)drive=max(drive,step(.04,.96,abs(spin)));
    if(!active)drive=0;
    if(is('rise'))drive*=gate(.68,.765);
    const shift=sin(TAU*(gait-.043)), stride=cos(TAU*(gait-.036));
    const cycle=cos(2*TAU*(gait-.042));
    const backwards=localVel.z<-.05?-1:1;
    const travelFwd=clamp(localVel.z/max(speed,.2),-1,1);
    const press=lerp(.59,.373,run);
    const seek=dt<=0||this.lastAction!==a||abs(angle((u-(this.lastPhase??u))*TAU))>max(.45,dt*16);
    if(seek||!active||origin.distanceTo(this.lastOrigin||origin)>.65||abs(delta)>7) this.locks={};
    this.lastAction=a;this.lastPhase=u;this.lastOrigin=origin.clone();this.lastYaw=yaw;
    function predict(deltaPhase){
      const elapsed=period*deltaPhase;
      if(!ref)return {p:origin.clone().addScaledVector(vel,elapsed),yaw:yaw+spin*elapsed};
      let next=u+elapsed/MOTIONS[a][1];
      if(is('pace')){
        for(let i=0;i<3;i++){
          const v=4.8*(next+.515*ramp(next,.23,.73))-gait-deltaPhase;
          next-=v/(4.8*(1+.515*step(.23,.73,next)));
        }
      }
      if(!MOTIONS[a][2])next=clamp(next);
      const target=path(a,next);
      return {p:rot(target.p.sub(sample.p),yaw-sample.yaw).add(origin),yaw:yaw+target.yaw-sample.yaw};
    }


    const park=is('sit')?gate(.52,.695):is('rise')?1-gate(.225,.407):seat;
    const release=is('sit')?gate(.754,.999):is('rise')?1-gate(0,.184):seat;
    const relinquish=is('sit')?gate(.702,.778):is('rise')?1-gate(.161,.224):seat;
    const seatLean=is('sit')?hold(.35,.68,.8,.98):is('rise')?hold(.025,.18,.34,.5):0;
    const bendSeat=is('sit')?hold(.01,.295,.43,.66):is('rise')?hold(.24,.437,.532,.733):0;
    
    const j=is('jump'), hard=is('crash'), light=is('land');
    const flight=clamp((u-.245)/.472);
    const jumpHeight=j?4*.48*flight*(1-flight):is('float')?.395+.009*cos(TAU*u):is('fall')?.31+.014*sin(TAU*u):
      hard?.285*(1-clamp(u/.16)**2):light?.13*(1-clamp(u/.17)**2):0;
    const jumpWind=j?hit(.02,.145,.25):0;
    const land=j?hit(.702,.788,.983):hard?hold(.157,.285,.432,.88):light?hit(.167,.373,.923):0;
    const air=j?hold(.224,.417,.58,.722):is('fall')||is('float')?1:hard?1-gate(.03,.164):light?1-gate(.02,.18):0;
    const brace=is('guard')?hold(.05,.278,.644,.935):0;
    const slip=is('slip')?hold(.02,.266,.55,.92):0;
    const blow=is('hit')?hit(.038,.181,.492):is('stagger')?hit(.029,.119,.422):dying?hit(.02,.112,.29):0;
    const recoil=is('hit')?hit(.22,.443,.978):is('stagger')?hit(.26,.501,.91):0;
    const stumble=is('stagger')?hold(.075,.42,.64,.958):0;
    const buckle=dying?gate(.156,.416):0, down=dying?gate(.416,.677):0;
    const flat=dying?gate(.57,.796):0, impact=dying?hit(.651,.69,.753):0;
    const drop=dying?gate(.119,.191):0;
    const adjust=is('shift')?hold(.022,.248,.73,.927):0;
    const stretch=is('stretch')?hold(.102,.434,.64,.93):0;
    const eat=is('eat')?hold(.069,.326,.53,.808):0;
    const kick=is('pebble')?hold(.162,.422,.541,.854):0;
    const nod=is('nod')?hold(.07,.401,.57,.92):0;
    const resolve=is('resolve')?hold(.06,.38,.724,.947):0;
    const inspecting=is('inspect')?hold(.048,.306,.731,.952):0;
    const grabbing=is('handle')?hold(.044,.253,.732,.928):0;
    const pull=is('handle')?hold(.30,.546,.604,.707):0;
    const point=is('point')?hold(.042,.287,.714,.922):0;
    const summon=is('beckon')?hold(.018,.22,.79,.954):0;
    const beckon=summon*(.49+.48*sin(TAU*3.8*u));
    const speaking=is('talk')||is('sitTalk'), hearing=is('listen')||is('sitListen');
    const talk=speaking?clamp(.85-.73*hold(.32,.398,.471,.532)-.75*hold(.76,.79,.829,.874)):
      is('eat')?.89*hold(.23,.307,.354,.39)+.35*hold(.394,.455,.77,.864):0;
    const reply=speaking?hold(.029,.238,.40,.578)+.73*hit(.5,.694,.93):0;
    const agree=hearing?hit(.12,.2,.31)+.63*hit(.26,.306,.409)+.7*hit(.658,.723,.804):0;
    const glance=is('watch')?hold(.061,.209,.34,.53)-hold(.48,.661,.803,.962):0;
    const gaze=new T.Vector2((glance*.54-.33*inspecting+.38*point+.19*summon+.22*breeze)*still,
      (-.54*inspecting-.2*nod-.52*eat-.45*grabbing-.6*kick-.27*agree+.1*breath)*still);

    // Pelvic counter-swing, torso against the leading leg and head stabilization.
    const hip=V(.009+.007*breeze,.889+.0024*breath,-.017);
    let hy=aim?-.51:-.062, hp=.017, hr=.007;
    let cy=aim?-.84:-.026+.012*breeze, cp=.043-.014*breath, cr=.008;
    let ny=.039*breeze,np=.027+.012*breath,nr=-.019+.009*breeze;
    const sway=sin(.83*t+.31)*still;
    const alive=(1-drive)*(1-seat)*still;
    hy+=.038*sway*alive;
    hp+=.015*alive*breath;hr-=.019*alive*breeze;
    cy-=.026*alive*sway;cr+=.025*alive*breeze;
    hip.x+=.011*sway*alive;
    hip.z+=.008*alive*sin(1.79*t-.73);
    hip.x+=drive*(.031-.017*run)*shift;
    hip.y-=drive*(.043+.022*run+(.021+.016*run)*cycle);
    hip.z+=drive*.017;
    hy-=drive*.108*stride*travelFwd;hr-=drive*.043*shift;
    // The pelvis leads the ribcage, then the elbows and finally the hands.
    cy+=drive*.156*cos(TAU*(gait-.077))*travelFwd;
    cp+=drive*(.043+.20*run+.026*(.37+run)*sin(2*TAU*gait));
    cr+=drive*.052*sin(TAU*(gait-.088));
    ny-=drive*(.02*stride+.011*shift);
    nr-=drive*(.029-.01*run)*shift;
    ny+=turning?spin*.24:0;np+=drive*.039;
    if(aim){
      // Wind the pelvis into the staggered stance, move weight to the
      // lead foot with the press, then settle against the rear heel.
      const {amp=1,full=0,reachBack=0,release=0,after=0}=load;
      const settle=.5-.5*cos(PI*full);
      hip.x+=-.019*reachBack+.018*amp-.032*settle-.011*release;
      hip.z+=.035*amp-.051*settle-.012*release-.009*after;
      hip.y-=.038+.022*amp+.037*settle-.016*release-.018*after+.008*reachBack;
      hp+=.035*amp-.089*settle-.025*release;
      hy+=.087-.113*amp-.171*full-.036*release-.057*reachBack;
      hr+=.027*amp-.056*settle-.019*reachBack+.021*release;
    }
    hip.z+=jumpHeight*.07-.071*jumpWind-land*(hard?.18:.087);
    hip.y+=jumpHeight-.218*jumpWind-land*(hard?.333:.159)-air*.034;
    cp+=.51*jumpWind+land*(hard?.88:.427)+.095*air; np+=.19*jumpWind+.27*land;
    cr+=.112*air-.104*land;
    hy+=.164*air;
    if(is('fall')){cp=-.093+.06*sin(TAU*u);np=.37;ny=.14*cos(TAU*u)}
    hip.x+=-.052*brace-.119*slip-.051*blow+.053*stumble;
    hip.z+=-.10*brace-.13*slip-.066*blow-.253*stumble-.049*recoil;
    hip.y-=.15*brace+.231*slip+.056*blow+.135*stumble+.153*recoil;
    cr+=.169*brace-.418*slip-.213*blow+.132*recoil;
    cp+=.326*brace-.295*slip-.395*blow+.519*recoil;
    cy+=-.436*brace+.217*slip+.31*blow-.18*recoil;
    ny+=.285*blow-.106*slip;
    np+=.168*brace+.213*slip-.381*blow+.375*recoil;
    nr+=-.21*blow+.14*recoil;
    if(dying){
      const hinge=-.271+1.749*down;
      hip.x*=1-buckle;
      const slope=Math.atan2(floorAt(0,1.47)-floorAt(0,.439),1.031);
      hip.y=lerp(hip.y,.113+.409*cos(hinge)+floorAt(0,.439)+.405*down*sin(slope)+.015*down,buckle);
      hip.z=lerp(hip.z,.439+.409*sin(hinge),buckle);
      hr*=1-buckle;
      hp+=.34*buckle+(1.221-slope)*down;hy*=1-buckle;
      cp+=.427*buckle+(1.055-slope)*down+.135*flat+.027*impact;
      cr+=.104*buckle-.054*down;cy+=.074*down;
      ny+=1.09*down;np+=.284*buckle+(1.29-slope)*down+.067*flat;nr+=.106*down;
    }
    if(seated){
      hip.y=lerp(hip.y,.525,seat)+.025*adjust;
      hip.x+=.082*seatLean+.037*adjust;
      hip.z-=.361*seat+.065*bendSeat-.048*adjust;
      cp+=.125*seat+.505*bendSeat-.247*stretch+.085*eat+.115*adjust+.113*kick;
      hp+=.083*seat+.083*bendSeat;
      cr-=.204*seatLean+.085*adjust;cy+=.254*glance-.16*eat;
      ny+=1.067*glance-.153*eat;
      np+=.073*seat+.161*eat-.439*stretch+.497*kick+.224*seatLean;
      nr-=.087*seatLean;
      props.seat.position.z=-.388-(is('rise')?sample.p.z:0);
    }
    hip.x+=.031*reply-.041*inspecting+.031*pull;
    hip.y-=.012*nod+.012*reply+.312*inspecting+.079*grabbing+.028*pull;
    hip.z+=-.069*nod-.131*inspecting+.022*grabbing-.141*pull;
    hy+=.142*inspecting+.137*grabbing;
    cp+=.343*nod-.102*resolve+.681*inspecting+.206*grabbing-.354*pull+.037*reply+.076*agree;
    cy+=.107*reply+.249*point+.306*inspecting+.251*grabbing-.176*pull;
    cr+=.077*point+.135*inspecting+.041*pull;
    ny+=.024*reply+.17*point-.22*inspecting-.224*grabbing;
    np+=.617*nod-.053*resolve+.789*inspecting+.294*grabbing+.128*pull+.191*agree+.087*reply;
    nr+=.069*inspecting-.109*agree+.05*reply;

    if(is('idle')||is('talk')||is('listen'))nr+=.078*(1-drive);
    const feet={};
    for(const s of [1,-1]) {
      const side=splay(s), left=s>0;
      let x=s*.149,z=s*.053,theta=s*.214-.083;
      let raise=0, tilt=0;
      if(aim){
        x=s*.181; z=s*.214;theta=left?-.255:-.91;
      }
      if(seated){
        x+=s*(.023*seat+.019*adjust);
        z+=seat*(left?-.056:.095);
        theta+=s*.022*seat;
        if(!left&&is('pebble')){
          x-=.024*kick;z+=.153*kick;tilt-=.259*hit(.117,.248,.407);
          raise=.02*hold(.111,.24,.306,.4)+.043*hit(.516,.653,.87);
        }
      }
      if(air||jumpHeight){
        const tuck=air*(is('fall')?.72:1);
        x+=s*tuck*.022;
        z+=tuck*(left?.23:-.267);
        raise+=jumpHeight+tuck*(left?.136:.22);
        tilt+=tuck*(left?.27:.75);
        if(is('fall')){z+=.051*sin(TAU*u)*s;tilt+=.091*cos(TAU*u)*s}
      }
      if(slip){
        x+=s*slip*(left?.199:.087); z+=s*slip*.161;
        theta+=s*slip*.283;
        if(left)tilt-=.37*hit(.07,.29,.492);
      }
      if(is('guard')&&!left){
        x-=.07*hold(.067,.24,.66,.886);
        z-=.205*hold(.067,.24,.66,.886);
        raise+=.075*hit(.067,.156,.24)+.058*hit(.66,.766,.886);
      }
      if(is('stagger')){
        const f=left?hold(.22,.407,.625,.81):hold(.077,.23,.54,.69);
        x+=s*f*.048;z-=f*(left?.183:.406);
        raise+=left?.097*hit(.22,.32,.407)+.073*hit(.625,.71,.81):
          .083*hit(.077,.16,.23)+.095*hit(.54,.624,.69);
      }
      if(dying){
        x=lerp(x,s*(.148+.012*down),buckle);
        z=lerp(z,-.015,buckle)-.243*down;
        tilt+=1.345*buckle+.84*down;raise+=.0033*buckle;
        theta=lerp(theta,.025*s,buckle)+s*.046*down;
      }
      if(inspecting&&!left){
        z-=.272*inspecting;
        x-=.061*inspecting;
        raise+=.077*hit(.048,.17,.306)+.054*hit(.731,.837,.952);
        tilt+=.282*inspecting;
      }
      const moving=slip||stumble||buckle||air||seat||inspecting||raise>0;
      let f=active?{p:V(),q:quat()}:localFoot(localSole(x,z,theta,!moving),tilt);
      f.p.y+=raise;
      if(dying&&buckle>0){
        const lateral=f.p.x-s*.097;
        const depth=sqrt(max(.001,lower*lower-(.113+floorAt(s*.134,.439)-f.p.y)**2-lateral*lateral*.25));
        f.p.z=lerp(f.p.z,.439-depth+.002*down,buckle);
      }
      if(active) {
        const g=mod(gait+(left?0:.5)), previous=this.locks[side];
        const turnFoot=turning||manual&&abs(spin)>.2;
        const plant=k=>{
          if(ref&&is('pace')){
            // Anchor placement is a function of the stride number, even as
            // the contact duty cycle changes from walk to run.
            const stepStart=k-.5*press;
            let t0=(stepStart+gait+.23)/4.8;
            for(let i=0;i<4;i++){
              const v=4.8*(t0+.515*ramp(t0,.23,.73))-gait-stepStart-.23;
              t0-=v/(4.8*(1+.515*step(.23,.73,t0)));
            }
            const forecast=sampleMotion(a,clamp(t0)).velocity.length();
            k=stepStart+.5*lerp(.59,.373,step(1.35,2.8,forecast));
          }
          const initial=(is('start')||is('rise'))&&gait+k<.81;
          const target=predict(initial ? .5-gait : k);
          let ax=x,az=z,ay=theta;
          if(!turnFoot){
            let factor=drive;
            if(ref&&!MOTIONS[a][2]){
              const v=sampleMotion(a,clamp(u+k*period/MOTIONS[a][1])).velocity.length();
              factor=step(.02,1.08,v);
            }
            if(initial)factor=0;
            ax=lerp(x,s*(aim?.175:.11),factor);
            az=lerp(z,aim?s*.137:0,factor);
            ay=lerp(theta,aim?(left?-.11:-.54):.069*s,factor);
          }
          const p=rot(V(ax,0,az),target.yaw).add(target.p);
          return alignSole(p.x,p.z,target.yaw+ay,terrain);
        };
        const roll=k=>{
          const factor=travelFwd*drive;
          const heel=backwards>0?-.129:-.181;
          const toe=backwards>0?.445:.178;
          return (heel*(1-step(0,.191,k))+toe*step(.681,1,k))*factor;
        };
        if(g<=press){
          const anchor=previous?.planted&&g>=previous.g-.01?previous.anchor:plant(.5*press-g);
          const touching=roll(g/press);
          f=localFoot(anchor,touching);
          f.planted=abs(touching)<.00001;
          f.contact=true;
          f.roll=touching;
          this.locks[side]={g,planted:true,anchor};
        }else{
          const start=previous?.anchor||plant(.5*press-g);
          const end=plant(1+.5*press-g);
          const r=(g-press)/(1-press), blend=smooth(r);
          const lift=sin(PI*r);
          const toe=localFoot(start,roll(1)), heel=localFoot(end,roll(0));
          f.p.lerpVectors(toe.p,heel.p,blend);
          f.q.slerpQuaternions(toe.q,heel.q,blend);
          f.toe=lerp(toe.toe||0,heel.toe||0,step(0,.355,r));
          const spring=sin(PI*clamp(r+.081*run*lift));
          f.p.y+=(turnFoot?.074:(aim?.067:.091)+run*.168)*spring*drive;
          f.p.z-=.113*run*spring*travelFwd;
          f.p.x+=.027*s*lift*drive;
          f.q.multiply(quat((.174+.361*run)*sin(TAU*r)*lift*travelFwd*drive));
          // Step over a riser early, descend only when the trailing heel
          // has cleared it. Keep the sole tangent to continuous ramps.
          if(abs(start.p.y-end.p.y)>.014){
            const high=max(start.p.y,end.p.y)-origin.y+ankle;
            const w=end.p.y>start.p.y?step(0,.315,r):1-step(.684,1,r);
            f.p.y=lerp(f.p.y,max(f.p.y,high+.035*lift),w);
          }
          if(ground){
            const mid=toWorld(f.p), wave=step(0,.19,r)*(1-step(.824,1,r));
            let obstacle=0;
            for(const [lx,lz,h=0] of outline){
              const pad=V(lx,-ankle+h,lz).applyQuaternion(f.q);
              rot(pad,yaw);
              obstacle=max(obstacle,terrain(mid.x+pad.x,mid.z+pad.z)-mid.y-pad.y);
            }
            f.p.y+=max(0,obstacle)*wave;
          }
          this.locks[side]={g,planted:false,anchor:start,end};
        }
      }
      feet[side]=f;
    }

    if(active){
      // World-space support, not the potentially discontinuous height of the
      // root, controls vertical travel up and down staircases.
      let floor=0;
      for(let s of [1,-1]){
        const id=splay(s),lock=this.locks[id];
        if(lock){
          const offset=lock.g<press?0:smooth((lock.g-press)/(1-press));
          floor+=.5*(lerp(lock.anchor.p.y,lock.end?.p.y??lock.anchor.p.y,offset)-origin.y);
        }
      }
      hip.y+=floor;
    }
    const hipQ=quat(hp,hy,hr), chestQ=quat(cp,cy,cr);
    let headQ=quat(np,ny,nr);
    // During the last impact turn around the neck's own long axis.
    if(dying)headQ=quat(np,.055,nr).multiply(quat(0,ny));
    for(const s of [1,-1]){
      const side=splay(s), foot=feet[side];
      const offset=V(.097*s,0,0).applyQuaternion(hipQ);
      if(dying&&down>.1){
        const lateral=hip.x+offset.x-foot.p.x, vertical=hip.y+offset.y-foot.p.y;
        const radius=sqrt(max(.0001,(reach-.001)**2-lateral*lateral-vertical*vertical));
        hip.z=min(hip.z,foot.p.z+radius-offset.z);
      }
      const r2=(hip.x+offset.x-foot.p.x)**2+(hip.z+offset.z-foot.p.z)**2;
      const ceiling=foot.p.y+sqrt(max(.0001,reach*reach-r2))-offset.y;
      // Soft-min makes transitions between support legs less abrupt.
      const k=.018;
      hip.y=min(hip.y,ceiling)-k*.25*clamp(1-abs(hip.y-ceiling)/k)**2;
    }
    b.Hips.position.copy(hip);b.Hips.quaternion.copy(hipQ);
    for(const s of [1,-1]){
      const side=splay(s), foot=feet[side], start=V(.097*s,0,0).applyQuaternion(hipQ).add(hip);
      const ky=aim?(s>0?-.262:-.806):s*(.16+.123*seat+.197*brace+.11*slip-.079*drive)-.044;
      const heading=dying?lerp(ky,0,buckle):ky;
      foot.knee=solveLeg(b,start,foot,side,hipQ,heading);
    }
    const spineQ=hipQ.clone().slerp(chestQ,.46), neckQ=chestQ.clone().slerp(headQ,.57);
    spineQ.multiply(quat(.014*alive*sin(1.79*t-.28)+.027*land-.025*blow,
      .039*drive*shift+.031*reply-.022*pull,-.029*stumble+.02*slip));
    neckQ.multiply(quat(-.031*blow+.027*recoil-.022*nod,
      -.051*glance-.014*reply,.019*drive*stride));
    b.Spine.quaternion.copy(localQ(hipQ,spineQ));
    b.Chest.quaternion.copy(localQ(spineQ,chestQ));
    b.Neck.quaternion.copy(localQ(chestQ,neckQ));
    b.Head.quaternion.copy(localQ(neckQ,headQ));
    const chest=V(0,.120,0).applyQuaternion(hipQ).add(hip).add(V(0,.210,0).applyQuaternion(spineQ));
    const head=V(0,.2,0).applyQuaternion(chestQ).add(chest).add(V(0,.105,0).applyQuaternion(neckQ));
    const shoulders=s=>V(.191*s,.152,0).applyQuaternion(chestQ).add(chest);
    const sl=shoulders(1),sr=shoulders(-1);
    const carry=drive*cos(TAU*(gait-.086))*travelFwd;
    const lag=drive*cos(TAU*(gait-.118))*travelFwd;
    const gather=drive*(.5+.5*cos(2*TAU*(gait-.108)));
    const L={
      p:sl.clone().add(V(.115+.031*run-.013*carry,-.493+.07*run+.043*gather,.157-.125*carry+.014*run+.011*alive*breeze)),
      q:quat(1.143+.145*lag+.023*alive*breath,-.895+.389*drive,.142-.146*drive+.039*carry),pole:sl.clone().add(V(.183,-.447,-.54)) ,
      hand:'grip',amount:1
    };
    const R={
      p:sr.clone().add(V(-.071-.031*run+.016*lag,-.521+.059*gather+run*(.166+.10*carry),.051+.212*carry+.134*run-.012*alive*breeze)),
      q:quat(1.415-.509*lag-.64*run,.104+.158*run,.006+.052*lag),pole:sr.clone().add(V(-.163,-.44,-.51)),
      hand:run>.01?'fist':'relax',amount:run*.58
    };
    let looseBow;
    const set=(arm,w,p,q,pole,hand,amount=1)=>{
      if(!w)return;
      if(p)arm.p.lerp(p,w);
      if(q)arm.q.slerp(q,w);
      if(pole)arm.pole.lerp(pole,w);
      if(hand){arm.hand=hand;arm.amount=w*amount}
    };
    // Let the hands float up through toe-off and trail the knees at
    // impact. A slightly forward right arm keeps a single elbow plane.
    const airArm=j?hold(.164,.444,.535,.803):is('fall')||is('float')?1:
                  hard?1-gate(0,.253):light?1-gate(0,.305):0;
    if(airArm||jumpWind||land){
      const lower=max(jumpWind,land);
      set(L,lower,sl.clone().add(V(.22,-.424,.028)),quat(1.17,-.328,-.19));
      set(R,lower,sr.clone().add(V(-.166,-.328,.266)),quat(.481,.48,.095),V(-.63,.51,-.28),'open');
      set(L,airArm,sl.clone().add(V(.355,-.25,.195)),quat(.813,-.202,-.181));
      const flutter=(is('float')||is('fall'))?sin(TAU*u):0;
      set(R,airArm,sr.clone().add(V(-.357,-.171+.043*flutter,.165)),quat(.23,-.522,-.431),
        sr.clone().add(V(-.36,-.42,-.38)),'open');
      L.p.y-=.028*flutter;L.q.multiply(quat(0,.031*flutter));
    }
    if(brace){
      set(L,brace,V(.076,1.195,.359),quat(.107,-.353,-.649),V(.78,.885,.224));
      L.p.z+=.135*sin(PI*brace)**.758;L.p.x+=.033*sin(PI*brace);
      L.q.multiply(quat(-.921*sin(PI*brace)**.702));
      set(R,brace,V(-.069,1.326,.214),quat(-.458,.86,-.325),sr.clone().add(V(-.393,-.331,-.164)),'fist');
      R.p.z+=.107*sin(PI*brace);R.p.x-=.058*sin(PI*brace);
    }
    if(slip){
      set(L,slip,sl.clone().add(V(.372,-.161,.154)),quat(.948,-.337,-.312));
      set(R,slip,sr.clone().add(V(-.358,-.209,.159)),quat(.463,-1.009,-.22),V(-.69,.756,-.383),'open');
    }
    if(blow||stumble||recoil){
      set(L,blow,sl.clone().add(V(.253,-.351,.131)),quat(.887,-.552,-.35));
      set(R,blow,sr.clone().add(V(-.211,-.25,.32)),quat(.288,-.57,.421),null,'release');
      set(L,max(recoil,stumble),sl.clone().add(V(.174,-.428,.205)),quat(1.15,-.255,-.24));
      set(R,max(recoil,stumble),V(.011,1.055,.194).add(V(0,-.104,-.211).multiplyScalar(stumble)),quat(-.81,1.194,.39),null,'hook');
    }
    if(dying){
      const collapse=gate(.179,.506);
      set(L,collapse,sl.clone().add(V(.236,-.348,.253)),quat(.58,.76,.177),V(.64,.31,-.28),'open');
      set(R,collapse,sr.clone().add(V(-.137,-.337,.261)),quat(.601,.361,-.309),V(-.664,.281,.005),'open',1-gate(.498,.564));
      const touch=gate(.539,.667);
      set(L,touch,V(.325,.055+floorAt(.325,1.18),1.205),quat(.281,-2.116,-.675),V(.64,.088+floorAt(.64,1.014),1.019),'relax');
      set(R,touch,V(-.349,.066+floorAt(-.349,1.676),1.676),quat(.083,.303,-1.47),V(-.655,.07+floorAt(-.655,1.315),1.315),'relax');
      const palms=hit(.558,.622,.677);
      L.p.y+=.068*palms;R.p.y+=.055*palms;
      const fall=clamp((u-.146)/.262);
      const from=V(.415,1.001,.153);
      from.y+=.093*sin(PI*fall)-.965*fall*fall;
      from.x+=.441*fall;from.z+=.025*fall;
      from.y+=.037*hit(.408,.443,.497)+floorAt(from.x,from.z)*fall;
      looseBow={p:from,q:quat(.997,-.403,-.19).slerp(quat(1.571,-.47,-.065),smooth(fall)),weight:drop};
      L.hand='grip';L.amount=1-gate(.08,.159);
    }
    if(seated){

      const bowQ=quat(PI/2,-.022,0), bowPos=V(.477,.463,-.368);
      const target=atGrip(bowPos,bowQ);
      const parkQ=quat(1.298,-.213,-.087);
      set(L,seat,sl.clone().add(V(.144,-.467,.067)),parkQ,V(.569,.654,-.696));
      set(L,park,target,bowQ,V(.68,.689,-.589));
      const lapL=V(.194,.682,-.136), lapR=V(-.201,.679,-.158+.031*adjust);
      const liftAway=sin(PI*release);
      // Lift off the grip, bring the elbow in and set the hand on the thigh.
      L.p.lerp(lapL,release);
      L.p.x+=.111*liftAway;L.p.y+=.172*liftAway;L.p.z+=.041*liftAway;
      L.q.slerp(quat(.273,-.146,1.263),release);
      L.pole.lerp(V(.387,.676,-.584),release);
      set(R,seat,lapR,quat(.286,.206,-1.21),V(-.391,.678,-.591),'relax');

      if(relinquish>0)looseBow={p:bowPos.add(V(0,0,is('rise')?-sample.p.z:0)),q:bowQ,weight:relinquish};
      L.hand='grip';L.amount=1-relinquish;
      if(stretch){
        const e=sin(PI*stretch);
        set(L,stretch,sl.clone().add(V(.101,.479,-.042)),quat(-1.283,-.194,-.322),V(.591,1.494,-.583),'open');
        set(R,stretch,sr.clone().add(V(-.125,.462,-.022)),quat(-1.413,.1,.352),V(-.603,1.541,-.55),'open');
        L.p.add(V(.273,0,.146).multiplyScalar(e));
        R.p.add(V(-.273,0,.168).multiplyScalar(e));
      }
      if(is('eat')){
        const mouth=V(0,-.012,.095).applyQuaternion(headQ).add(head);
        const q=quat(-1.899,1.671,.193);
        const pinch=V(.034,.027,.118);
        const close=mouth.add(V(-.012,-.008,.042).applyQuaternion(headQ));
        const rest=V(-.209,.696,-.044);
        const object=rest.lerp(close,eat);
        object.z+=.123*sin(PI*eat);
        object.y+=.011*hit(.351,.389,.427)-.006*hit(.44,.466,.51);
        const handQ=quat(-.223,.498,-.127).slerp(q,eat);
        set(R,1,atGrip(object,handQ,pinch),handQ,V(-.532,.622,-.332),'eat');
        props.food.position.copy(object);props.food.quaternion.copy(handQ);
        props.food.scale.setScalar(1-.153*hold(.379,.453,.861,.991));
      }
      if(is('pebble')){
        const travel=gate(.241,.451), roll=gate(.401,.654);
        props.stone.position.set(-.249-.031*travel-.033*roll,.031+.027*hit(.412,.474,.542),.296+.187*travel+.227*roll);
        props.stone.rotation.x=(travel+roll)*4.34;
      }
    }
    if(reply){
      set(R,reply,sr.clone().add(V(.098,-.184,.334)),quat(-.344,.477,1.21),sr.clone().add(V(-.34,-.46,-.18)),'open',.844);
    }
    if(resolve){
      set(R,resolve,V(-.033,1.239,.183),quat(-.69,.84,.161),V(-.601,.91,-.121),'fist');
    }
    if(point){
      set(R,point,sr.clone().add(V(.157,.042,.504)),quat(-.177,.338,.14),V(-.408,.964,.183),'point');
    }
    if(summon){
      set(R,summon,sr.clone().add(V(.009,-.096+.075*beckon,.421-.094*beckon)),quat(-.48-.57*beckon,.284,.981),V(-.662,1.014,.011),'beckon',beckon);
    }
    if(inspecting){
      set(L,inspecting,sl.clone().add(V(.204,-.443,-.013)),quat(1.27,-.237,-.067));
      set(R,inspecting,sr.clone().add(V(.087,-.389,.316)),quat(.639,.361,1.126),V(-.481,.411,-.113),'open');
    }
    if(is('handle')){
      const target=handle?toLocal(readVec(handle)):V(-.167+.042*sin(u*TAU),1.201+.026*cos(u*TAU)-.082*pull,.527-.172*pull+.028*sin(u*TAU*2));
      props.handle.position.copy(target);
      const q=quat(.022,.211,.052), w=hold(.2,.264,.717,.773);
      set(R,grabbing,atGrip(target,q,Vright),q,V(-.641,.949,-.158),'grip',w);
    }
    // Sweep the bow tip outside the working arm for close interactions.
    const open=max(grabbing,reply*(1-seat),summon,point,blow);
    if(open&&!dying)L.q.slerp(quat(1.242,-.278,.007),open);
    clearBracer(sl,L,(1-drop)*(1-park));
    const bowQ=L.q.clone();
    const follow={
      L:(1-seat)*(1-park)*(1-drop)*(1-brace)*.71,
      R:(1-seat)*(1-grabbing)*(1-brace)*(1-recoil)*(1-down)*(1-resolve)*.71
    };
    return {L,R,bowQ,looseBow,talk,gaze,feet,hip,head,follow};
  }
}
