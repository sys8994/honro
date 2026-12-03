import {vfxProfile} from './world3d-vfx-profile.mjs';

const landings={S01:[4.15,.23],S06:[3.30,.20],S13:[4.10,.23],S15:[3.1,.19]};
const blasts={M06:[6.3,.25],M02:[2.65,.19],M04:[2.90,.20],M13:[7.25,.29]};

export function cameraImpulse(event,enabled=true){
  const {name,impact,xyz,xyz2}=event, skill=impact?.skill;
  if(!Number.isFinite(impact?.id))return null;
  let profile,point=xyz;
  if(name==='lightningBolt'&&skill==='M05'){
    profile=[7.9,.30];
    point=xyz2;
  }else if(name==='fireBloom'&&(skill==='M06'||skill==='M13')){
    profile=impact.mode==='microWait'?[1.35,.16]:blasts[skill];
  }else if(name==='frostBloom'&&skill==='M02'||name==='burst'&&skill==='M04'){
    profile=blasts[skill];
  }else if(name==='worldLanding'){
    profile=skill==='S04'?[2.80+4.10*Math.min(1,Math.max(0,impact.drop??0)/2.5),.27]:landings[skill];
  }
  if(!profile||!point)return null;
  return {key:skill+':'+impact.id,point,vertical:name==='worldLanding'&&skill==='S04',
    peak:profile[0]*vfxProfile(skill,{rank:impact.rank,enabled}).kick,life:profile[1],minor:skill==='M13'&&impact.mode==='microWait'};
}

export class CameraImpacts {
  constructor(growth=true){this.growth=growth;}
  pending=[];
  pulses=[];
  seen=new Set();
  keyOrder=[];
  starts=0;
  cancel(){this.pulses.length=0;this.pending.length=0;}
  bind(battle){
    if(this.battle===battle)return;
    this.battle=battle;
    this.cancel();this.seen.clear();this.keyOrder.length=0;this.starts=0;
  }
  record(event,battle){
    this.bind(battle);
    const pulse=cameraImpulse(event,this.growth);
    if(pulse&&this.pending.length<64)this.pending.push(pulse);
  }
  sample(dt,lens,project,blocked){
    // A blocked frame consumes queued receipts too. Unpausing or letting go
    // of the pointer never replays an older impact.
    if(blocked){this.cancel();return {x:0,y:0};}
    const {w,h}=lens,short=Math.min(w,h);
    for(const p of this.pulses)p.age+=dt;
    this.pulses=this.pulses.filter(p=>p.age<p.life);
    for(const p of this.pending){
      if(this.seen.has(p.key))continue;
      const v=project(p.point);
      if(v.depth<=.08||v.x<0||v.x>w||v.y<0||v.y>h)continue;
      this.seen.add(p.key);
      this.keyOrder.push(p.key);
      if(this.keyOrder.length>96)this.seen.delete(this.keyOrder.shift());
      // Retain the rhythm of successive small blasts. Same-frame blasts
      // merge and overlapping samples are limited below.
      if(p.minor&&this.pulses.some(q=>q.minor&&q.age<.033))continue;
      if(this.pulses.length<8){
        // Sample the first visible kick even on the frame that received it.
        this.pulses.push({...p,age:p.life*.075});
        this.starts++;
      }
    }
    this.pending.length=0;
    let x=0,y=0;
    for(const p of this.pulses){
      const t=p.age/p.life,falloff=(1-t)**2;
      const kick=Math.sin(t*Math.PI*4)*falloff;
      const rebound=Math.sin(t*Math.PI*2.7)*falloff;
      const strength=1.18*p.peak*Math.min(1,short/600);
      x+=strength*(p.vertical?.21:.86)*kick;
      y+=strength*(p.vertical?1.16:.52)*rebound;
    }
    const cap=Math.min(7,short*.013),amount=Math.hypot(x,y);
    if(amount>cap){x*=cap/amount;y*=cap/amount;}
    return {x,y};
  }
}
