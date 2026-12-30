import {vfxProfile} from './world3d-vfx-profile.mjs';

const landings={S01:[4.15,.23],S06:[3.30,.20],S13:[4.10,.23],S15:[3.1,.19]};
const blasts={M06:[6.3,.25],M02:[2.65,.19],M04:[2.90,.20],M13:[7.25,.29]};

// SHAKE-HPX (2026-12-17): the screen kick follows the real HPX hit impulse.
// Peaks are CSS px on a 1000 px short side before the waveform; the
// impulse term grows with sqrt(J) and saturates (tanh), the total offset is
// soft-clipped so many simultaneous hits never throw the view.
export const SHAKE=Object.freeze({
  floorJ:40,        // N·s below this (light arrows, chips) never moves the view
  scaleJ:42,        // sqrt(J - floor) at which the impulse term reaches tanh(1)
  impulsePeak:34,   // asymptotic impulse peak (R2 2026-12-17: 24→34)
  authoredGain:2.5, // authored blast/landing profiles (explosions without a target)
  capRatio:.034,    // soft cap: share of the short screen side
  capMax:38,        // soft cap ceiling in CSS px
  screenExp:.6,     // small screens keep a visible, smaller kick
  lifeScale:1.2,    // R2: a little longer so the faster shake shows more swings
  kickCycles:3.25,  // R2: shorter period, more swings (was 2 / 1.35 cycles)
  reboundCycles:2.2,
  // An arrow that lands knocks the view once, along its own way.
  blow:7,blowHeavy:7,blowKill:5,blowLife:.17
});

export function impulsePeak(j){
  if(!(j>SHAKE.floorJ))return 0;
  return SHAKE.impulsePeak*Math.tanh(Math.sqrt(j-SHAKE.floorJ)/SHAKE.scaleJ);
}

export function shakeScale(short){
  return Math.min(1.15,Math.max(.4,(short/1000)**SHAKE.screenExp));
}

export function softClip(x,y,cap){
  const amount=Math.hypot(x,y);
  if(!(amount>0)||!(cap>0))return {x:0,y:0};
  const k=cap*Math.tanh(amount/cap)/amount;
  return {x:x*k,y:y*k};
}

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
    peak:profile[0]*SHAKE.authoredGain*vfxProfile(skill,{rank:impact.rank,enabled}).kick,life:profile[1],minor:skill==='M13'&&impact.mode==='microWait'};
}

export class CameraImpacts {
  constructor(growth=true){this.growth=growth;}
  pending=[];
  impulses=[];
  pulses=[];
  seen=new Set();
  keyOrder=[];
  starts=0;
  cancel(){this.pulses.length=0;this.pending.length=0;this.impulses.length=0;}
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
  // One HPX attack impulse actually delivered to a body (engine 'hpxImpulse').
  recordImpulse(event,battle){
    this.bind(battle);
    const j=event?.impulse;
    if(!(j>SHAKE.floorJ)||!event.xyz||this.impulses.length>=96)return;
    this.impulses.push({j,point:event.xyz,group:event.shot??'?'});
  }
  // A single blow that landed, whatever its impulse.
  recordBlow({point,direction,weight=0,kill=false},battle){
    this.bind(battle);
    if(this.pending.length<64)this.pending.push({key:'blow:'+(this.blows=(this.blows??0)+1),point,direction,
      peak:SHAKE.blow+SHAKE.blowHeavy*weight+(kill?SHAKE.blowKill:0),life:SHAKE.blowLife+(kill?.05:0),minor:false});
  }
  remember(key){
    this.seen.add(key);
    this.keyOrder.push(key);
    if(this.keyOrder.length>96)this.seen.delete(this.keyOrder.shift());
  }
  sample(dt,lens,project,blocked){
    // A blocked frame consumes queued receipts too. Unpausing or letting go
    // of the pointer never replays an older impact.
    if(blocked){this.cancel();return {x:0,y:0};}
    const {w,h}=lens,short=Math.min(w,h);
    const visible=point=>{
      const v=project(point);
      return v.depth>.08&&v.x>=0&&v.x<=w&&v.y>=0&&v.y<=h;
    };
    for(const p of this.pulses)p.age+=dt;
    this.pulses=this.pulses.filter(p=>p.age<p.life);
    const started=[];
    for(const p of this.pending){
      if(this.seen.has(p.key)||!visible(p.point))continue;
      this.remember(p.key);
      if(p.direction){
        const {x,y,z}=p.point,d=p.direction,n=Math.hypot(d.x,d.y,d.z)||1;
        const a=project(p.point),b=project({x:x+d.x/n*.4,y:y+d.y/n*.4,z:z+d.z/n*.4}),dx=b.x-a.x,dy=b.y-a.y,m=Math.hypot(dx,dy);
        // Straight into the picture there is no way across it: the view drops.
        p.along=m>4?{x:dx/m,y:dy/m}:{x:.25,y:.97};
      }
      // Retain the rhythm of successive small blasts. Same-frame blasts
      // merge and overlapping samples are limited below.
      if(p.minor&&(started.some(q=>q.minor)||this.pulses.some(q=>q.minor&&q.age<.033)))continue;
      started.push(p);
    }
    this.pending.length=0;
    // Bodies hit in the same frame by one shot add their impulse: a blast
    // through a crowd kicks harder than one target, but only by sqrt.
    const groups=new Map();
    for(const q of this.impulses){
      if(!visible(q.point))continue;
      groups.set(q.group,(groups.get(q.group)??0)+q.j);
    }
    this.impulses.length=0;
    for(const total of groups.values()){
      const peak=impulsePeak(total);
      if(!(peak>0))continue;
      // The authored explosion of the same frame and its hits are one event.
      const main=started.reduce((a,b)=>!a||b.peak>a.peak?b:a,null);
      if(main&&!main.minor){main.peak=Math.hypot(main.peak,peak);main.life=Math.max(main.life,.18+.14*Math.min(1,peak/SHAKE.impulsePeak));continue;}
      started.push({key:null,peak,life:.16+.16*Math.min(1,peak/SHAKE.impulsePeak),vertical:false,minor:false});
    }
    for(const p of started){
      if(this.pulses.length>=8)break;
      // Sample the first visible kick even on the frame that received it.
      const life=p.life*SHAKE.lifeScale;
      this.pulses.push({...p,life,age:life*.05});
      this.starts++;
    }
    let x=0,y=0;
    const scale=shakeScale(short);
    for(const p of this.pulses){
      const t=p.age/p.life,falloff=(1-t)**1.7;
      const kick=Math.sin(t*Math.PI*2*SHAKE.kickCycles)*falloff;
      const rebound=Math.sin(t*Math.PI*2*SHAKE.reboundCycles)*falloff;
      const strength=1.18*p.peak*scale;
      if(p.along){
        const push=strength*(t<.12?t/.12:Math.cos((t-.12)*Math.PI*4.2)*falloff);
        x+=p.along.x*push;y+=p.along.y*push;
        continue;
      }
      x+=strength*(p.vertical?.21:.86)*kick;
      y+=strength*(p.vertical?1.16:.52)*rebound;
    }
    return softClip(x,y,Math.min(SHAKE.capMax,short*SHAKE.capRatio));
  }
}
