import {ACCENTS,type Accent,QUEST_GUIDE_CUES,type QuestGuideCue,fieldAssets,fieldCue,type FieldSignal} from './fieldAudio';
import {chargeTone,CONTACT_SFX,SFX_RECIPES,contactAudioCue,type ContactAudioSignal,PLAYER_SKILL_AUDIO,CHARGE_RECIPES,skillAudioCue,skillAudioAssets,trimGain,CHARGE_AUDIO_TRIM_DB,RECORDED_SFX,type Tone,type SkillAudioSignal} from './skillAudioMap';
import type {Unit} from './types';
type Host={synthBuffer?:(id:string)=>AudioBuffer|undefined;enabled:boolean;volume:number;context:AudioContext|null;master:GainNode|null;voices:Set<AudioBufferSourceNode>};
type Asset={src:string;loopStart?:number;loopEnd?:number};
type Entry={state:'loading'|'ready'|'error';buffer?:AudioBuffer;promise?:Promise<boolean>;attempts:number;retryAt:number;controller?:AbortController};
type Voice={source:AudioBufferSourceNode;gain:GainNode;family:string;asset:string;priority:number;filter:BiquadFilterNode|null};
/** One finite bank per AudioEngine. No rendering, DOM, retrospective event queue or fallback synthesis. */
export class SkillAudioPlayer{
 private entries=new Map<string,Entry>();private wanted=new Set<string>();private voices=new Map<AudioBufferSourceNode,Voice>();private seen=new Map<string,{count:number;at:number}>();private variations=new Map<string,number>();
 private questVoice:Voice|null=null;
 private flight:{id:string;cast:string;voice:Voice}|null=null;
 private charge:{actor:string;skill:string;gain:GainNode;voices:Voice[];target:number;trim:number}|null=null;private paused=false;private disposed=false;
 private counts={requests:0,decodes:0,starts:0,stops:0,chargeStarts:0,loopScheduled:0,dropped:0};
 constructor(private audio:Host){}
 private get bank():Record<string,Asset>{return (globalThis as any).HONRO_SKILL_AUDIO?.assets||{};}
 private ready(){return !this.disposed&&!this.paused&&this.audio.enabled&&this.audio.volume>0&&this.audio.context?.state==='running'&&!!this.audio.master&&(typeof document==='undefined'||!document.hidden);}
 // One short filtered reflection shared by nearby dry sources in the grotto.
 private room?:{delay:DelayNode;filter:BiquadFilterNode;wet:GainNode};
 setRoom(weight:number){
  const ctx=this.audio.context;
  if(!ctx?.createDelay||!this.ready()||weight<=.001){
   if(this.room){
    this.room.delay.disconnect();this.room.filter.disconnect();this.room.wet.disconnect();
    this.room=undefined;
   }
   return;
  }
  if(!this.room){
   const delay=ctx.createDelay(.12),filter=ctx.createBiquadFilter(),wet=ctx.createGain();
   delay.delayTime.value=.083;filter.type='lowpass';filter.frequency.value=2280;wet.gain.value=0;
   delay.connect(filter);filter.connect(wet);wet.connect(this.audio.master!);
   this.room={delay,filter,wet};
  }
  this.room.wet.gain.setTargetAtTime(.21*weight,ctx.currentTime,.085);
 }
 reflect(output:AudioNode){if(this.room)output.connect(this.room.delay);}
 prepareUI(){for(const name of ['equip','reward','warning'] as const)this.wanted.add(ACCENTS[name].asset);void this.prepareWanted();}
 ui(name:Accent){
  const c=ACCENTS[name];
  return !!c&&!!this.voice(c.asset,'ui',c.gain,c.rate,undefined,undefined,false,c);
 }
 quest(name:QuestGuideCue,level=1){
  const cue=QUEST_GUIDE_CUES[name];
  if(!cue||!this.ready())return false;
  return !!this.voice(cue.asset,'quest',cue.gain*level,cue.rate,undefined,undefined,false,{...cue,priority:1});
 }
 cancelQuest(){if(this.questVoice)this.stop(this.questVoice);}
 sample(name:string){return this.entries.get(name)?.buffer;}
 prepareSkill(skill:string){for(const name of skillAudioAssets(skill))this.wanted.add(name);void this.prepareWanted();}
 prepareScenery(){
  // Start only the shared impact recordings while the stage and actors load.
  for(const [asset] of Object.values(sceneryCues))this.wanted.add(asset);
  void this.prepareWanted();
 }
 prepareParty(units:Unit[]){this.prepareScenery();for(const name of fieldAssets())this.wanted.add(name);for(const r of Object.values(CONTACT_SFX))this.wanted.add(SFX_RECIPES[r.recipe].asset);for(const r of Object.values(RECORDED_SFX))this.wanted.add(r.asset);for(const u of units)if(u.side===0&&!u.summoned&&!u.enthrall)for(const id of u.loadout)for(const name of skillAudioAssets(id))this.wanted.add(name);void this.prepareWanted();}
 /** Recorded stand-in for an engine synth cue; false means the caller keeps its synth fallback. */
 playRecorded(asset:string,gain:number){if(!this.ready())return false;const e=this.entries.get(asset);if(e?.state!=='ready'||!e.buffer){this.wanted.add(asset);void this.prepareWanted();return false;}const i=this.variations.get(asset)||0;this.variations.set(asset,i+1);const rates=[1,.97,1.03,.985,1.015];return !!this.voice(asset,'recorded',gain,rates[i%rates.length]);}
 async prepareWanted(){if(this.disposed||this.paused||!this.audio.enabled||this.audio.volume<=0||!this.audio.context)return;await Promise.all([...this.wanted].map(name=>this.load(name)));}
 private load(name:string):Promise<boolean>{const asset=this.bank[name],context=this.audio.context;if(!asset||!context||this.disposed)return Promise.resolve(false);let entry=this.entries.get(name);if(entry?.state==='ready')return Promise.resolve(true);if(entry?.promise)return entry.promise;if(entry&&Date.now()<entry.retryAt)return Promise.resolve(false);if(!entry){entry={state:'loading',attempts:0,retryAt:0};this.entries.set(name,entry);}if(entry.attempts>=3)entry.attempts=0;
  const current=entry;current.state='loading';current.attempts++;const controller=current.controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);this.counts.requests++;
  current.promise=(async()=>{try{const r=await fetch(asset.src,{signal:controller.signal});if(!r.ok)throw Error('Unavailable skill audio');const bytes=await r.arrayBuffer();if(controller.signal.aborted||this.disposed)return false;this.counts.decodes++;const buffer=await context.decodeAudioData(bytes);if(this.disposed||controller.signal.aborted||context!==this.audio.context)return false;current.buffer=buffer;current.state='ready';return true;}catch{current.state='error';current.retryAt=Date.now()+(current.attempts>=3?30000:1000*current.attempts);return false;}finally{clearTimeout(timer);current.promise=undefined;current.controller=undefined;}})();return current.promise;
 }
 private stop(v:Voice){if(!this.voices.has(v.source))return;if(this.flight?.voice===v)this.flight=null;if(this.questVoice===v)this.questVoice=null;const t=this.audio.context?.currentTime||0;try{v.gain.gain.cancelScheduledValues(t);v.gain.gain.setValueAtTime(v.gain.gain.value,t);v.gain.gain.linearRampToValueAtTime(0,t+.02);v.source.stop(t+.02);}catch{}this.voices.delete(v.source);this.audio.voices.delete(v.source);this.counts.stops++;}
 private voice(asset:string,family:string,gain:number,rate=1,destination?:GainNode,at?:number,loop=false,
   tone:Tone & {priority?:number}={}){
  if(!this.ready())return null;
  const buffer=asset.startsWith('synth:')?this.audio.synthBuffer?.(asset.slice(6)):this.entries.get(asset)?.buffer;
  if(!buffer)return null;
  const ctx=this.audio.context!,priority=tone.priority??(family==='charge'?4:2);
  const max=family==='quest'?1:family==='bell'||family==='charge'?2:3;
  let inFamily=0,oldest:Voice|undefined,member:Voice|undefined;
  for(const v of this.voices.values()){
    if(!oldest||v.priority<oldest.priority)oldest=v;
    if(v.family===family){
      inFamily++;
      if(!member||v.priority<member.priority)member=v;
    }
  }
  const victim=inFamily>=max?member:this.voices.size>=16||this.audio.voices.size>=20?oldest:undefined;
  if(victim&&victim.priority<=priority)this.stop(victim);
  else if(victim||this.audio.voices.size>=20){this.counts.dropped++;return null;}
  const source=ctx.createBufferSource(),node=ctx.createGain(),start=at??ctx.currentTime;
  source.buffer=buffer;source.playbackRate.value=rate;source.loop=loop;
  if(loop){source.loopStart=this.bank[asset].loopStart??0;source.loopEnd=this.bank[asset].loopEnd??buffer.duration;}
  node.gain.value=gain;
  const filter=tone.eq&&ctx.createBiquadFilter?ctx.createBiquadFilter():null;
  if(filter){
    filter.type=tone.eq!;filter.frequency.value=tone.hz!;filter.gain.value=tone.db??0;
    source.connect(filter);filter.connect(node);
  }else source.connect(node);
  node.connect(destination??this.audio.master!);
  if(!destination&&!loop&&family!=='ui'&&family!=='quest'&&family!=='bell'&&asset!=='sodan_release')this.reflect(node);
  const v={source,gain:node,family,asset,priority,filter};
  if(family==='quest')this.questVoice=v;
  this.voices.set(source,v);this.audio.voices.add(source);
  const release=()=>{
    if(this.flight?.voice===v)this.flight=null;
    if(this.questVoice===v)this.questVoice=null;
    this.voices.delete(source);this.audio.voices.delete(source);
    source.disconnect();node.disconnect();filter?.disconnect();
  };
  source.onended=release;
  try{
    if(tone.trill&&!loop){
      // 띠리링: the one strike is re-struck by quick dips in its level, then
      // rings out on its own tail. The recording's pitch is left alone.
      const strikes=Math.max(1,Math.round(tone.trill)),gap=.072;
      node.gain.setValueAtTime(gain,start);
      for(let i=1;i<strikes;i++){
        const t=start+i*gap;
        node.gain.setValueAtTime(gain*(1-.12*(i-1)),t-.024);
        node.gain.linearRampToValueAtTime(gain*.22,t-.006);
        node.gain.linearRampToValueAtTime(gain*(1-.12*i),t+.004);
      }
      source.start(start);
    }else if(tone.tail&&!loop){
      const duration=Math.min(buffer.duration/rate,tone.tail);
      node.gain.setValueAtTime(gain,start+duration*.52);
      node.gain.linearRampToValueAtTime(0,start+duration);
      source.start(start,0,duration*rate);
    }else source.start(start);
  }catch{release();this.counts.dropped++;return null;}
  this.counts.starts++;if(loop)this.counts.loopScheduled++;
  return v;
 }
 private remember(key:string,count:number,at:number){
  this.seen.delete(key);this.seen.set(key,{count,at});
  while(this.seen.size>256)this.seen.delete(this.seen.keys().next().value!);
 }
 field(e:FieldSignal,now=performance.now()){
  const cue=fieldCue(e);
  if(!cue||!this.ready())return false;
  const key='field:'+e.phase+':'+e.actor;
  if(now-(this.seen.get(key)?.at??-Infinity)<50)return false;
  this.remember(key,1,now);
  const family=e.phase==='receive'?'contact':e.phase==='death'||e.phase==='react'?'life':e.phase==='attack'||e.phase==='prepare'?'actor':'accent';
  const priority=e.phase==='react'?1:e.phase==='death'||family==='actor'?3:2;
  const batch='batch:'+e.phase;
  if(now-(this.seen.get(batch)?.at??-Infinity)<(family==='actor'?18:42))return false;
  this.remember(batch,1,now);
  return !!this.voice(cue.asset,family,cue.gain,cue.rate,undefined,undefined,false,{...cue,priority});
 }
 scenery(kind:string,volume:number,variation:number){
  if(!this.ready()||volume<.04)return false;
  const cue=sceneryCues[kind];
  if(!cue)return false;
  const [asset,rate,hz,tail]=cue,key='scenery:'+kind,now=performance.now();
  if(now-(this.seen.get(key)?.at??-Infinity)<150)return false;
  let voices=0;
  for(const v of this.voices.values())if(v.family==='scenery')voices++;
  if(voices>=3)return false;
  const voice=this.voice(asset,'scenery',volume,rate*(.94+.12*variation),undefined,
    this.audio.context!.currentTime+.012+variation*.038,false,{priority:1,eq:kind==='quench'?'highpass':'lowpass',hz,tail});
  if(voice)this.remember(key,1,now);
  return !!voice;
 }
 contact(e:ContactAudioSignal){
  const cue=contactAudioCue(e),key='impact:'+e.key,now=performance.now();
  if(!cue||this.seen.has(key))return false;
  this.remember(key,1,now);
  const same='surface:'+e.actor+':'+e.kind;
  if(now-(this.seen.get(same)?.at??-Infinity)<55)return false;
  this.remember(same,1,now);
  if(!this.voice(cue.asset,'contact',cue.gain,cue.rate,undefined,undefined,false,cue)){
    if(!this.entries.has(cue.asset)){this.wanted.add(cue.asset);void this.prepareWanted();}
    return false;
  }
  return true;
 }
 stopFlight(){if(this.flight)this.stop(this.flight.voice);}
 syncFlight(shots?:{id:number}[]){
  if(this.flight&&(!this.ready()||!shots?.some(p=>String(p.id)===this.flight!.id)))this.stopFlight();
 }
 event(e:SkillAudioSignal,now=performance.now()){
  const cue=skillAudioCue(e);if(!cue)return false;
  if(cue.policy==='loop'){
    if(!e.target||e.autonomous)return false;
    const key='air:'+e.cast+':'+e.target;
    if(e.state==='start'){
      if(this.seen.has(key))return false;
      this.remember(key,1,now);this.stopFlight();
      const voice=this.voice(cue.asset,'flight',cue.gain,cue.rate,undefined,undefined,true,cue);
      if(!voice){this.counts.dropped++;return false;}
      this.flight={id:e.target,cast:e.cast,voice};
    }else{
      const f=this.flight;
      if(!f||f.id!==e.target||f.cast!==e.cast)return false;
      if(e.state==='stop'||!this.ready())this.stopFlight();
      else if(e.state==='update')f.voice.source.playbackRate.setTargetAtTime(cue.rate!,this.audio.context!.currentTime,.045);
    }
    return true;
  }
  // One signature may have many damage receipts. Other phases never consume
  // each other's slots, even when they deliberately share a recording.
  const {policy}=cue;
  const part=policy==='single'?'body':cue.mergeContact?'impact':e.phase;
  const ordinal=e.ordinal??(policy==='target'||policy==='stroke'||e.phase==='reflect'?e.target:'');
  const key=[e.cast,policy==='contact'||cue.mergeContact?'touch':cue.asset,part,ordinal].join('|');
  const prior=this.seen.get(key),limit=policy==='contact'?3:1;
  if(prior&&(prior.count>=limit||now-prior.at<35))return false;
  if(policy==='contact'&&e.target){
    const identity=key+'|'+e.target;
    const previous=this.seen.get(identity);
    if(previous&&now-previous.at<35)return false;
    this.seen.delete(identity);this.seen.set(identity,{count:1,at:now});
  }
  this.remember(key,(prior?.count||0)+1,now);
  if(!this.ready()||!cue.asset.startsWith('synth:')&&this.entries.get(cue.asset)?.state!=='ready'){if(!cue.asset.startsWith('synth:'))this.wanted.add(cue.asset);void this.prepareWanted();this.counts.dropped++;return false;}
  const index=this.variations.get(cue.asset)||0;this.variations.set(cue.asset,index+1);const rates=cue.family==='bow'||cue.family==='sword'||cue.family==='blade'?[1,.98,1.02,.99,1.01]:[1,.97,1.03,.985,1.015],rate=cue.asset==='sodan_release'?1:(cue.rate??1)*rates[index%rates.length];return !!this.voice(cue.asset,cue.family,cue.gain,rate,undefined,undefined,false,cue);
 }
 startCharge(actor:Unit,skill:string){this.stopCharge();this.prepareSkill(skill);const profile=PLAYER_SKILL_AUDIO[skill];if(!profile?.charge||!this.ready()||actor.side!==0||actor.summoned||actor.dead)return false;const {attack,loop}=CHARGE_RECIPES[profile.charge],buffer=this.entries.get(attack)?.buffer;if(!buffer||!this.entries.get(loop)?.buffer)return false;
  const ctx=this.audio.context!,group=ctx.createGain(),trim=trimGain(CHARGE_AUDIO_TRIM_DB[profile.charge]);group.gain.value=.22*trim;group.connect(this.audio.master!);const tone=chargeTone(skill),rate=tone.rate??1;
  const at=ctx.currentTime,join=at+Math.max(.02,buffer.duration/rate-.04),
    first=this.voice(attack,'charge',1,rate,group,at,false,tone),held=this.voice(loop,'charge',0,rate,group,join,true,tone);if(!first||!held){if(first)this.stop(first);if(held)this.stop(held);group.disconnect();return false;}
  first.gain.gain.setValueAtTime(1,join);first.gain.gain.linearRampToValueAtTime(0,join+.04);held.gain.gain.setValueAtTime(0,join);held.gain.gain.linearRampToValueAtTime(1,join+.04);let remaining=2;for(const v of[first,held]){const ended=v.source.onended;v.source.onended=ev=>{ended?.call(v.source,ev);if(--remaining===0)group.disconnect();};}this.charge={actor:actor.id,skill,gain:group,voices:[first,held],target:.22*trim,trim};this.counts.chargeStarts++;return true;
 }
 updateCharge(actor:Unit|undefined,skill:string,seconds:number,valid:boolean,strength?:number){
  const c=this.charge;if(!c)return;
  if(!valid||!actor||actor.id!==c.actor||skill!==c.skill||actor.dead||!this.ready()){this.stopCharge();return;}
  const level=Math.max(0,Math.min(1,strength??seconds/2.4)),target=(.22+.05*level)*c.trim;
  if((level===1&&target!==c.target)||Math.abs(target-c.target)>.012*c.trim){
   const hz=chargeTone(skill,level).hz;
   if(hz)for(const v of c.voices)v.filter?.frequency.setTargetAtTime(hz,this.audio.context!.currentTime,.055);
   c.gain.gain.setTargetAtTime(target,this.audio.context!.currentTime,.045);c.target=target;
  }
 }
 stopCharge(){const c=this.charge;if(!c)return;this.charge=null;for(const v of c.voices)this.stop(v);}
 stopAll(){this.setRoom(0);this.stopCharge();for(const v of[...this.voices.values()])this.stop(v);}
 setPaused(value:boolean){this.paused=value;if(value)this.stopAll();}
 configure(){if(!this.audio.enabled||this.audio.volume<=0)this.stopAll();else void this.prepareWanted();}
 dispose(){this.disposed=true;this.stopAll();for(const e of this.entries.values())e.controller?.abort();this.entries.clear();this.wanted.clear();this.seen.clear();}
 stats(){return{...this.counts,active:this.voices.size,flying:!!this.flight,charging:!!this.charge,seen:this.seen.size,ready:[...this.entries].filter(([,e])=>e.state==='ready').map(([id])=>id),errors:[...this.entries].filter(([,e])=>e.state==='error').map(([id])=>id),bufferBytes:[...this.entries.values()].reduce((n,e)=>n+(e.buffer?e.buffer.length*e.buffer.numberOfChannels*4:0),0),voices:[...this.voices.values()].map(v=>({asset:v.asset,family:v.family}))};}
}

// Source, playback rate, filter frequency and dry tail. All are in the party bank.
const sceneryCues:Record<string,[string,number,number,number]>={
 quench:['slosh',1.42,2100,.35],crackle:['timber',1.47,4400,.18],trunk:['timber',.63,3700,.69],ground:['rock_impact',.66,860,.46],leaves:['fold',1.21,6700,.31],
 wood:['enemy_clatter',.91,3100,.42],rock:['rock_impact',1.13,4900,.35],pottery:['pottery',1.06,7600,.51],
 fieldstone:['shale',.71,1950,.62],roll:['shale',1.28,5100,.33],brush:['timber',1.36,5200,.24]
};
