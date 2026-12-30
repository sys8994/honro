import {THREE} from '../../../characters/world-api.mjs';
import {placeWrist} from '../../cutscene-poses.mjs';
import {speechOf} from '../../human-face.mjs';
import {expressionOf} from '../../expressions.mjs';
import {applyShadowPolicy} from '../../world3d-shadow.mjs';
import {createPlume} from '../fire.mjs';

// 주모 has a pot on. She stands over it, leans into the stirring, shifts her
// weight, lifts the ladle to look at it, wipes her brow; she talks over her
// work and looks up at whoever she talks to. The body is solved each frame
// from what her hands and eyes are at. Points are in her own frame: x to her
// left, y up, z ahead.
const {clamp,lerp,smoothstep}=THREE.MathUtils,V=THREE.Vector3,Q=THREE.Quaternion;
const stands={x:-.66,y:-.31},rim=.60,reach=.53,brothAt=.555;
const span=(t,a,b,rise,fall=rise)=>smoothstep(t,a,a+rise)*(1-smoothstep(t,b-fall,b));
const turned=a=>Math.atan2(Math.sin(a),Math.cos(a));
// How her closed right hand lies in the Idle pose she was modelled in.
const palm={ahead:new V(.722,-.548,.422).normalize(),back:new V(-.134,.677,.724)};
palm.back.addScaledVector(palm.ahead,-palm.back.dot(palm.ahead)).normalize();
palm.little=palm.ahead.clone().cross(palm.back);

// The iron pot on its three stones, the broth and the steam off it.
export function createPot(world,own,foot,look){
  const pot=new THREE.Group();pot.position.set(foot.x,foot.z,foot.y);pot.name='REBIRTH pot';world.add(pot);
  const iron=own(new THREE.MeshStandardMaterial({color:0x2b2826,roughness:.58,metalness:.35,side:THREE.DoubleSide}));
  // The light of the fire has no pot in its way, so what faces it is dark by itself.
  const inner=own(new THREE.MeshStandardMaterial({color:0x0c0b0a,roughness:.7,side:THREE.DoubleSide}));
  const profile=[[0,0],[.10,.008],[.17,.045],[.215,.10],[.232,.165],[.282,.172],[.284,.186],[.232,.194],[.222,.235],[.212,.262]],lining=[[.213,.262],[.204,.262],[.200,.235],[.205,.17]];
  const [body,mouth]=[[profile,iron],[lining,inner]].map(([line,material])=>new THREE.Mesh(own(new THREE.LatheGeometry(line.map(([x,y])=>new THREE.Vector2(x,y)),40)),material));
  applyShadowPolicy(body);
  body.position.y=mouth.position.y=rim-.262;
  // The fire is under it: its shadow would black out the whole yard.
  body.castShadow=mouth.castShadow=false;
  const broth=new THREE.Mesh(own(new THREE.CircleGeometry(.202,32)),own(new THREE.MeshStandardMaterial({color:0x6e4a28,roughness:.42})));
  broth.rotation.x=-Math.PI/2;broth.position.y=rim-.045;broth.receiveShadow=true;
  const stone=own(new THREE.DodecahedronGeometry(.105,1)),rock=own(new THREE.MeshStandardMaterial({color:0x1f1c19,roughness:.95}));
  for(let i=0;i<3;i++){
    const a=.5+i*Math.PI*2/3,mesh=new THREE.Mesh(stone,rock);
    mesh.position.set(Math.cos(a)*.235,.17,Math.sin(a)*.235);mesh.scale.set(1,1.75,.9);mesh.rotation.y=-a;mesh.receiveShadow=true;pot.add(mesh);
  }
  const steam=createPlume(own,look,{width:.62,height:1.5,strength:.42,speed:.8,lean:.35});
  steam.mesh.position.y=rim-.02;
  pot.add(body,mouth,broth,steam.mesh);
  return {update(t){steam.update(t);broth.rotation.z=t*.5;}};
}

function createLadle(own){
  const ladle=new THREE.Group(),wood=own(new THREE.MeshStandardMaterial({color:0x7a5531,roughness:.8}));
  const handle=new THREE.Mesh(own(new THREE.CylinderGeometry(.0105,.0125,reach+.09,10)),wood);
  handle.position.y=-(reach-.09)/2;
  const bowl=new THREE.Mesh(own(new THREE.SphereGeometry(.05,20,10,0,Math.PI*2,Math.PI*.45,Math.PI*.55)),own(new THREE.MeshStandardMaterial({color:0x2c1d11,roughness:.8,side:THREE.DoubleSide})));
  bowl.position.set(0,-reach,.03);bowl.rotation.x=-.5;
  for(const mesh of [handle,bowl])mesh.receiveShadow=true;
  ladle.add(handle,bowl);
  return ladle;
}

// A value that is led to its goal like a limb: it starts, passes and settles.
function limb(rate,value=0){
  let speed=0;
  return {get value(){return value;},to(goal,dt){
    const x=value-goal,e=Math.exp(-rate*dt),k=(speed+rate*x)*dt;
    value=goal+(x+k)*e;speed=(speed-rate*k)*e;
    return value;
  }};
}

export function createInnkeeper({actors,host,fire,own}){
  const {root,rig}=host,named=name=>rig.getObjectByName(name);
  const at={hips:named('hips'),core:named('core'),head:named('head')},sides={R:['armR','foreR','handR'],L:['armL','foreL','handL']};
  const arm=Object.fromEntries(Object.entries(sides).map(([k,names])=>[k,names.map(named)]));
  const legs=['L','R'].map(s=>['thigh','shin','boot'].map(name=>named(name+s)));
  root.position.set(fire.x+stands.x,fire.z,fire.y+stands.y);
  root.rotation.y=Math.atan2(-stands.x,-stands.y);
  const all=[at.hips,at.core,at.head,...arm.R,...arm.L,...legs.flat()],idle=()=>({clip:'Idle',phase:0,active:true});
  actors.setPose(host,idle(),0);
  root.updateWorldMatrix(true,true);
  const rest=all.map(bone=>({bone,position:bone.position.clone(),quaternion:bone.quaternion.clone()}));
  const home=new Q(),frame=new Q(),spare=new Q(),euler=new THREE.Euler(0,0,0,'YXZ');
  root.getWorldQuaternion(home);
  // World turn of a bone in the Idle pose, seen from her own frame.
  const still=new Map(all.map(bone=>[bone,home.clone().invert().multiply(bone.getWorldQuaternion(new Q()))]));
  const soles=legs.map(([, ,boot])=>root.worldToLocal(boot.getWorldPosition(new V())));
  const leftRest=root.worldToLocal(arm.L[2].getWorldPosition(new V()));
  const inHand=Object.fromEntries(Object.entries(palm).map(([k,v])=>[k,v.clone().applyQuaternion(still.get(arm.R[2]).clone().invert())]));
  const basis=(x,y,z)=>new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
  const closed=basis(inHand.ahead,inHand.back,inHand.little).invert();
  const grip=inHand.ahead.clone().multiplyScalar(.078).addScaledVector(inHand.back,-.030);
  const ladle=createLadle(own);
  // Down the ladle is out past her little finger; its bowl faces her.
  ladle.position.copy(grip);ladle.quaternion.copy(basis(inHand.back.clone().multiplyScalar(-1),inHand.little.clone().multiplyScalar(-1),inHand.ahead));
  arm.R[2].add(ladle);

  const yaw=limb(6.5),pitch=limb(6.5,.5),sway=limb(2.2),lean=limb(4,.2),twist=limb(4),slack=limb(4),raise=limb(5),wipe=limb(6),point=limb(4.5),tilt=limb(5);
  const bowlAt=new V(),hold=new V(),down=new V(),ahead=new V(),wrist=new V(),pole=new V(),to=new V(),headAt=new V(),left=new V();
  let clock=0,stir=0,weight=1,change=3;
  const world=v=>root.localToWorld(v);
  function turn(bone,x,y,z){
    euler.set(x,y,z);
    bone.parent.getWorldQuaternion(frame).invert();
    bone.quaternion.copy(frame.multiply(spare.copy(home).multiply(new Q().setFromEuler(euler)).multiply(still.get(bone))));
    bone.updateWorldMatrix(false,true);
  }
  // Bearing and drop of a world point from her eyes.
  function bearing(target){
    to.copy(target).sub(headAt).applyQuaternion(spare.copy(home).invert());
    return [turned(Math.atan2(to.x,to.z)),-Math.atan2(to.y-.10,Math.hypot(to.x,to.z))];
  }
  return {
    ladle,
    // `act` is what she is about (evening.mjs), 0..1 each; `guest` a world point;
    // `road` the compass bearing of the pass. `quiet`: hold one natural picture.
    update({dt,time,act,guest,road,line,spokenAt=0,quiet=false}){
      if(quiet)dt=0;
      clock+=dt;
      const {look,pass,rest:pause,bow}=act,step=quiet?9:dt;
      const alone=1-Math.max(look,pass,line?1:0);
      // Her own small business, only while nobody needs her.
      const taste=quiet?0:span(clock%19,8,11.4,.7)*alone,brow=quiet?0:span(clock%27,15,18,.7)*alone;
      if(clock>change){weight=-weight;change=clock+4.5+3*Math.abs(Math.sin(clock*7.3));}
      stir+=dt*2.7*(1-slack.to(Math.max(pause*.92,look*.45,taste),step));
      const s=Math.sin(stir),c=Math.cos(stir),breath=Math.sin(time*1.7);
      actors.setPose(host,idle(),time,{face:{mood:{mix:line?[[expressionOf(line)??'warm',.7]]:[['focus',.35*(1-look)],['warm',.25+.4*look]],raise:.35*pass+(line?.12:0),shut:.16*(1-look)*(1-pass)},speech:speechOf(line),spokenAt}});
      for(const row of rest){row.bone.position.copy(row.position);row.bone.quaternion.copy(row.quaternion);}
      root.getWorldQuaternion(home);root.updateWorldMatrix(true,true);

      at.head.getWorldPosition(headAt);
      const [gx,gy]=guest?bearing(guest):[0,0],over=clamp(turned(road-root.rotation.y),-1.15,1.15);
      const eyes=Math.min(1,look*(1-pass));
      const face=yaw.to((gx*eyes+over*pass)*(1-brow)+.10*Math.sin(time*.43)*(1-eyes),step);
      const nod=pitch.to(lerp(lerp(.60-.14*taste,gy*.8,eyes),-.12,pass)+.34*bow+.05*brow-(line?.035*Math.sin(time*5.1)*Math.sin(time*1.9):0),step);
      const bend=lean.to(.20-.09*look-.13*pass-.06*brow-.05*taste+.30*bow,step),shoulders=twist.to(face*.36,step),hip=sway.to(weight*.022,step);
      at.hips.position.x+=hip;at.hips.position.y-=.006+.35*Math.abs(hip)*.2;at.hips.position.z-=.05*bend;
      turn(at.hips,.12*bend,.25*shoulders,-hip*1.1);
      turn(at.core,bend+.012*breath,shoulders+.025*s,hip*1.5+.014*c);
      // The neck gives no more than a neck can; the shoulders have the rest.
      turn(at.head,clamp(nod,-.35,.95),shoulders+clamp(face-shoulders,-.85,.85),-hip*1.2+.05*Math.sin(time*.61)*(1-eyes)+.07*eyes*Math.sin(time*.9+1));
      legs.forEach((bones,i)=>{
        const [thigh,shin,boot]=bones;
        placeWrist(thigh,shin,boot,world(left.copy(soles[i])),pole.set(i?-.12:.12,0,1).applyQuaternion(home));
        turn(boot,0,0,0);
      });

      // Right hand: the bowl goes round in the broth, or comes up to be looked at.
      const up=raise.to(taste,step);
      bowlAt.set(.07*c+.01,brothAt-.02+.012*s,.735+.062*s).lerp(to.set(-.03,.86,.60),up);
      hold.set(-.115+.022*c,1.0,.385+.03*s).lerp(to.set(-.27,1.02,.30),up);
      down.copy(bowlAt).sub(hold).normalize();
      ahead.set(.42,-.05,.9);ahead.addScaledVector(down,-ahead.dot(down)).normalize();
      const back=down.clone().cross(ahead);
      const handTurn=home.clone().multiply(basis(ahead,back,down)).multiply(closed);
      world(wrist.copy(bowlAt).addScaledVector(down,-reach)).sub(to.copy(grip).applyQuaternion(handTurn));
      placeWrist(...arm.R,wrist,pole.set(-.75,-.6,-.35).applyQuaternion(home));
      arm.R[2].quaternion.copy(arm.R[1].getWorldQuaternion(frame).invert().multiply(handTurn));
      arm.R[2].updateWorldMatrix(false,true);

      // Left hand: the cloth at her apron, her brow, or the road.
      const wiping=wipe.to(brow,step),pointing=point.to(act.point,step);
      left.copy(leftRest).add(to.set(.045+hip,-.005+.004*breath,.035+.42*bend-.02*s*.3));
      world(left);
      to.set(.075+.03*Math.sin(clock*4.2),.075,.235).applyQuaternion(at.head.getWorldQuaternion(frame).multiply(spare.copy(still.get(at.head)).invert())).add(at.head.getWorldPosition(headAt));
      left.lerp(to,wiping);
      left.lerp(world(to.set(.40,1.24,.30)),pointing);
      placeWrist(...arm.L,left,pole.set(lerp(.8,.55,pointing),-.62,-.4).applyQuaternion(home));
      root.updateWorldMatrix(false,true);
    },
  };
}
