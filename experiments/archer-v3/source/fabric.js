/**
 * Belt fixtures and fabric relief from current joint angles. Time in seconds.
 * The solve is stateless, so frame seeking and animation playback agree.
 */
import * as THREE from 'three';
const clip=(x,lo,hi)=>Math.max(lo, Math.min(x,hi));
const step=(a,b,v)=>{let f=clip((v-a)/(b-a),0,1); return f*f*(3-2*f)};
const down=new THREE.Vector3(), source=new THREE.Vector3(0,-1,0);
const legs=['R','L'];
const axial=new THREE.Vector3(0,-.252,.007).normalize();
const origin=new THREE.Vector3(),posed=new THREE.Vector3();
const swing=new THREE.Quaternion(),zeroQ=new THREE.Quaternion();
const flexion=new THREE.Quaternion();
// In the bind pose each armhole is an arc of cloth from the sleeve to
// the shoulder. Let its centres open with the arm. Take up a small part
// of the upper arm roll, scarcely any at the yoke, most at the cuff.
function shapeArm(b,id){
  const side=id==='L'?1:-1, arm=b['Arm'+id], sleeve=b['Sleeve'+id];
  down.copy(source).applyQuaternion(arm.quaternion);
  swing.setFromUnitVectors(source,down);
  sleeve.quaternion.copy(swing);
  if(!b['Crown'+id])return;
  const h=arm.quaternion;
  // Smooth torsion response even for a near-overhead reach.
  const fibre=flexion.copy(swing).invert().multiply(h);
  const roll=2*fibre.y*fibre.w;
  sleeve.quaternion.multiply(flexion.setFromAxisAngle(source,-.23*roll));
  for(let i=1;i<=2;i++){
    const t=i/3, a=t*Math.PI*.5, cos=Math.cos(a), sin=Math.sin(a);
    const joint=b[(i===1?'Crown':'Yoke')+id];
    joint.quaternion.slerpQuaternions(zeroQ,swing,1-t)
      .multiply(flexion.setFromAxisAngle(source,-.16*(1-t)*roll));
    const x=side*(.097*cos-.092), y=.097*sin-.103;
    origin.set(x,y,0).applyQuaternion(joint.quaternion);
    posed.set(x,-.006*sin,0).addScaledVector(down,-y-.006*sin);
    posed.sub(origin);
    joint.position.copy(arm.position).add(posed);
  }
  b['ArmFold'+id].quaternion.slerpQuaternions(zeroQ,b['Elbow'+id].quaternion,.48);
  b['KneeFold'+id].quaternion.slerpQuaternions(zeroQ,b['Knee'+id].quaternion,.5);
  // The forearm turns with the palm around its own long axis. A swing
  // about the wrist stays local to the hand, so the bracer keeps its girth.
  const wrist=b['Wrist'+id].quaternion;
  const twist=2*Math.atan2(wrist.y*axial.y+wrist.z*axial.z,wrist.w);
  const phi=Math.atan2(Math.sin(twist),Math.cos(twist));
  b['Forearm'+id].quaternion.setFromAxisAngle(axial,.42*phi);
  b['Radius'+id].quaternion.setFromAxisAngle(axial,.87*phi);
}
export function dress(b,time=0){
  if(!b.Tassel || !b.Token || !b.ThighL) return;
  // Ease front pleats around the lifted thigh and take up fabric at a bent knee.
  for(const s of legs){
    if(b['Sleeve'+s])shapeArm(b,s);
    down.set(0,-1,0).applyQuaternion(b['Thigh'+s].quaternion);
    const roll=Math.atan2(down.z,-down.y);
    const bend=2*Math.acos(Math.min(1,Math.abs(b['Knee'+s].quaternion.w)));
    const rise=step(.08,1.59,roll), tuck=step(.43,1.80,bend);
    if(b['Apron'+s]) b['Apron'+s].position.set((s==="R"?-.012:.012)*rise,-.121*rise,.006*rise);
    if(b['Fold'+s]) b['Fold'+s].position.set(0,.162*tuck,.032*tuck);
  }
  // On a high step the strings are drawn up over the waistband.
  const lift=Math.atan2(down.z,-down.y);
  const flare=Math.atan2(down.x,Math.hypot(down.z,down.y));
  const swing=clip(lift,-.2,1.84), push=step(.14,1.38,lift);
  const sway=.026*Math.sin(3.18*time)+.013*Math.sin(time*4.59+.18);
  const open=clip(flare,-.24,.57);
  b.Tassel.rotation.set(-swing*.98-.039*push-.035-.45*sway,(open-.37)*push,.75*open*(1-push)+sway,'YXZ');
  b.Fringe.rotation.set(.033+.041*Math.sin(3.18*time-.92),sway*.8,.054*Math.sin(2.59*time-.51));
  b.Token.rotation.set(-swing-.045*push-.019-sway*.27,.28*open*push,.49*open*(1-push)+sway*.60,'YXZ');
  b.Tassel.position.set(.116,.058+.064*push,.123+.022*push);
  b.Token.position.set(.076,.049+.072*push,.139+.019*push);
}
