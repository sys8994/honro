import {clamp,dist} from './atlas.mjs';
import {support,waterLevel,inside} from './land.mjs';
import {STEP,walk,column} from './contact.mjs';

export function adjust(b,p){
  b.mastered=true;
  if(b.hero===0){
    b.damage*=.48;b.radius=.93;
  }else if(b.hero===1){
    b.bounces=0;b.gate={x:p.x,y:p.y,z:p.z};
  }else if(b.hero===2){
    const angle=clamp(p.pitch,.14,.87),v=10+10*b.charge;
    // Leap is an actor movement, not a missile snapping the feet to its impact.
    Object.assign(b,{x:p.x,y:p.y,z:p.z,vx:Math.sin(p.yaw)*v*Math.cos(angle),
      vz:-Math.cos(p.yaw)*v*Math.cos(angle),vy:5+v*Math.sin(angle)*.65,grounded:false,radius:5.2});
  }
  return b;
}
export function volley(b){
  if(!b.mastered||b.hero!==0)return [b];
  const group=[b];
  for(const sign of [-1,1]){
    const d=sign*(.28-.19*b.charge);
    group.push({...b,vx:b.vx*Math.cos(d)-b.vz*Math.sin(d),vz:b.vz*Math.cos(d)+b.vx*Math.sin(d)});
  }
  return group;
}
export function fly(b){
  return walk(b,b.vx*STEP,b.vz*STEP,STEP);
}
export function leapArc(b){
  const points=[{x:b.x,y:b.y,z:b.z}];
  for(let i=0;i<300&&!b.grounded;i++){
    fly(b);
    if(i%3===0||b.grounded)points.push({x:b.x,y:b.y+.08,z:b.z});
  }
  return {points,at:b};
}
export function openPair(g,b,contact){
  const foot=p=>({...p,y:support(p.x,p.z,p.y+.14)});
  const start=foot(b.gate),end=foot({x:b.x,y:b.y,z:b.z});
  if(contact.water||contact.hit||dist(start,end)<2||[start,end].some((a,i)=>
      !inside(a.x,a.z)||a.y<waterLevel||Math.abs(a.y-(i?b.y:b.gate.y))>.35||column(a.x,a.y+.15,a.z,.42))){
    g.note('진목을 세울 바닥이 없다');return;
  }
  g.s.gates=[start,end];g.fx('free',start);g.fx('free',end);
}
export function cross(g,i){
  const s=g.s;
  if(s.crossed!=null&&s.time<s.crossed+.9)return;
  const dest=s.gates[1-i];
  if(!dest||!inside(dest.x,dest.z)){
    delete s.gates;g.note('진목이 무너졌다');return;
  }
  g.fx('swap',s.p,1);Object.assign(s.p,dest,{vy:0,grounded:true});s.crossed=s.time;
  g.fx('swap',s.p,1);g.refresh();g.save();
}
