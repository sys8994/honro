import {vfxProfile} from './world3d-vfx-profile.mjs';

const landings={S04:[3.60,.22],S06:[3.30,.20],S13:[6.20,.27],S15:[3.1,.19]};
const blasts={M06:[6.3,.25],M02:[2.65,.19],M04:[2.90,.20]};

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
  // A blow that lands knocks the view once, along its own way: out in a frame
  // or two, one small return, still before the next cut.
  blow:9.5,blowLife:.09,blowLifeHeavy:.07,
  again:.30,        // one cast knocks once in this long (s)...
  heavier:1.3       // ...unless what follows is plainly heavier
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
  }else if(name==='fireBloom'&&skill==='M06'){
    profile=blasts[skill];
  }else if(name==='frostBloom'&&skill==='M02'||name==='burst'&&skill==='M04'){
    profile=blasts[skill];
  }else if(name==='worldLanding'){
    profile=landings[skill];
  }
  if(!profile||!point)return null;
  return {key:skill+':'+impact.id,point,vertical:name==='worldLanding'&&skill==='S13',
    peak:profile[0]*SHAKE.authoredGain*vfxProfile(skill,{rank:impact.rank,enabled}).kick,life:profile[1]};
}

export class CameraImpacts {
  constructor(growth=true){this.growth=growth;}
  pending=[];
  impulses=[];
  pulses=[];
  seen=new Set();
  keyOrder=[];
  starts=0;
  clock=0;
  casts=new Map(); // cast → the last knock it gave: {at,peak,beat}
  cancel(){this.pulses.length=0;this.pending.length=0;this.impulses.length=0;this.casts.clear();}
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
  // A single blow that landed. `cast` is the shot it belongs to; `beat` tells
  // the cuts of one cast apart, and a cut has its own place in the rhythm
  // whatever the impulse did to the body.
  recordBlow({point,direction,accent=1,cast,beat,wave},battle){
    this.bind(battle);
    if(this.pending.length<64)this.pending.push({point,direction,cast,beat,wave,
      peak:SHAKE.blow*accent,life:SHAKE.blowLife+SHAKE.blowLifeHeavy*Math.min(1,Math.max(0,(accent-1)/.8))});
  }
  // Whether this cast may knock the view now. Another cut always may.
  admit(cast,peak,beat){
    if(cast===undefined)return true;
    const last=this.casts.get(cast);
    if(last&&last.beat===beat&&this.clock-last.at<SHAKE.again&&peak<last.peak*SHAKE.heavier)return false;
    this.casts.delete(cast);this.casts.set(cast,{at:this.clock,peak,beat});
    if(this.casts.size>16)this.casts.delete(this.casts.keys().next().value);
    return true;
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
    this.clock+=dt;
    const {w,h}=lens,short=Math.min(w,h);
    const visible=point=>{
      const v=project(point);
      return v.depth>.08&&v.x>=0&&v.x<=w&&v.y>=0&&v.y<=h;
    };
    for(const p of this.pulses)p.age+=dt;
    this.pulses=this.pulses.filter(p=>p.age<p.life);
    const started=[],blows=new Map();
    for(const p of this.pending){
      if(p.key&&this.seen.has(p.key)||!visible(p.point))continue;
      if(p.key)this.remember(p.key);
      if(p.direction){
        const {x,y,z}=p.point,d=p.direction,n=Math.hypot(d.x,d.y,d.z)||1;
        const a=project(p.point),b=project({x:x+d.x/n*.4,y:y+d.y/n*.4,z:z+d.z/n*.4}),dx=b.x-a.x,dy=b.y-a.y,m=Math.hypot(dx,dy);
        // Straight into the picture there is no way across it: the view drops.
        p.along=m>4?{x:dx/m,y:dy/m}:{x:.25,y:.97};
        // One cut through three bodies, or two cuts one slow frame swallowed,
        // is one knock: the strongest.
        const best=blows.get(p.cast);
        if(!best||p.peak>best.peak)blows.set(p.cast,p);
        continue;
      }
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
    for(const [cast,p] of blows){
      // An explosion already has its own knock, and the shove of its hits.
      if(p.wave&&(started.length||groups.get(cast)>0))continue;
      const peak=p.beat===undefined?impulsePeak(groups.get(cast)):0;
      groups.delete(cast);
      // A heavy shot shoves as hard as it shoved the body, the same way.
      if(peak>p.peak){p.peak=peak;p.life=SHAKE.blowLife+SHAKE.blowLifeHeavy;}
      if(!this.admit(cast,p.peak,p.beat))continue;
      this.pulses=this.pulses.filter(q=>!q.along||q.cast!==cast);
      started.push(p);
    }
    for(const [cast,total] of groups){
      const peak=impulsePeak(total);
      if(!(peak>0)||this.casts.get(cast)?.beat!==undefined||!this.admit(cast==='?'?undefined:cast,peak))continue;
      // The authored explosion of the same frame and its hits are one event.
      const main=started.reduce((a,b)=>b.along||a&&b.peak<=a.peak?a:b,null);
      if(main){main.peak=Math.hypot(main.peak,peak);main.life=Math.max(main.life,.18+.14*Math.min(1,peak/SHAKE.impulsePeak));continue;}
      started.push({key:null,peak,life:.16+.16*Math.min(1,peak/SHAKE.impulsePeak),vertical:false});
    }
    for(const p of started){
      if(this.pulses.length>=8)break;
      // Sample the first visible kick even on the frame that received it.
      const life=p.along?p.life:p.life*SHAKE.lifeScale;
      this.pulses.push({...p,life,age:life*(p.along?.12:.05)});
      this.starts++;
    }
    let x=0,y=0,alongX=0,alongY=0;
    const scale=shakeScale(short);
    for(const p of this.pulses){
      const t=p.age/p.life,falloff=(1-t)**1.7;
      const kick=Math.sin(t*Math.PI*2*SHAKE.kickCycles)*falloff;
      const rebound=Math.sin(t*Math.PI*2*SHAKE.reboundCycles)*falloff;
      const strength=1.18*p.peak*scale;
      if(p.along){
        const u=(t-.16)/.84,push=strength*(u<0?Math.sin(t/.16*Math.PI/2):(1-u)**2*Math.cos(u*Math.PI*1.5));
        alongX+=p.along.x*push;alongY+=p.along.y*push;
        continue;
      }
      x+=strength*(p.vertical?.21:.86)*kick;
      y+=strength*(p.vertical?1.16:.52)*rebound;
    }
    // Blows are bounded by design and keep their own proportions: only what
    // crowds on top of them is squeezed.
    const cap=Math.min(SHAKE.capMax,short*SHAKE.capRatio),crowd=softClip(x,y,cap);
    x=crowd.x+alongX;y=crowd.y+alongY;
    const k=Math.min(1,cap/(Math.hypot(x,y)||1));
    return {x:x*k,y:y*k};
  }
}
