// Observe the engine inside the existing silent demonstration. The app never
// receives these sounds. Replay only actual receipts on a controlled audio host.
import {probes} from './probe.mjs';
import assert from 'node:assert/strict';
import {C,api,canvas} from '../../topview/tests/skill-preview-fixture.mjs';

export async function observe(bank){
  const receipts=new Set(),started=new Set(),quiet=new Set(),stances=new Map();
  const unknown=new Set(),conditional=new Map(),confirmed=new Set(),field=new Set(),controlled=new Set(),merged=new Set();
  const passive=new Map(),automatic=new Set(),world=new Set();
  const parameter=()=>({setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}});
  const wire={connect(){},disconnect(){}};
  const context={state:'running',currentTime:0,createGain:()=>({...wire,gain:parameter()}),
    createBuffer:()=>({copyToChannel(){}}),decodeAudioData:async()=>({duration:1,length:1,numberOfChannels:1}),
    createBufferSource:()=>({...wire,playbackRate:parameter(),start(){this.started=true;},stop(){this.stopped=true;}})};
  const oldFetch=globalThis.fetch,random=Math.random;
  let seed=1234;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  globalThis.HONRO_SKILL_AUDIO={assets:Object.fromEntries(Object.entries(bank).map(([id,v])=>[id,v.metadata]))};
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});
  try{
    const a=new C.AudioEngine();
    Object.assign(a,{enabled:true,volume:.5,context,master:context.createGain()});
    const player=a.skills;
    player.prepareParty([{side:0,loadout:Object.keys(C.PLAYER_SKILL_AUDIO)}]);
    await player.prepareWanted();
    function play(events,id,probe){
      const seen=new Set();
      for(const [at,e] of events){
        const key=e.skill+'.'+e.phase+(e.state?'.'+e.state:'');
        const cue=C.skillAudioCue(e);
        if(!cue){
          if(C.PLAYER_SKILL_AUDIO[e.skill]?.quiet?.[e.phase])quiet.add(key);
          else unknown.add(key);
          continue;
        }
        const auto=e.autonomous&&e.phase==='launch';
        if(!auto&&probe){if(!conditional.has(key))conditional.set(key,probe);}
        else if(!auto)receipts.add(key);
        const before=player.stats();
        const ok=player.event({...e,cast:id+':'+e.cast},at*1000/30);
        const next=player.stats();
        const body=e.cast+'|'+(cue.policy==='single'?cue.asset:'impact');
        if(ok&&(next.starts>before.starts&&[...a.voices].some(v=>v.started)||
          e.state==='stop'&&next.stops>before.stops||e.state==='update'&&next.flying)){
          if(auto)automatic.add(e.skill+'→'+cue.asset);
          else (probe?confirmed:started).add(key);
          if(cue.policy==='single'||cue.mergeContact)seen.add(body);
        }else if(!auto&&seen.has(body)&&(cue.policy==='single'||cue.mergeContact))merged.add(key);
        for(const voice of [...a.voices])if(!voice.loop)voice.onended();
      }
      player.stopAll();
      assert.equal(a.voices.size,0);
    }
    for(const id of [...C.CLASS_IDS.map(C.baseSkill),...C.TALENTS.map(t=>t.id)]){
      const profile=C.defaults(),skill=C.SKILLS[id],hero=profile.heroes[skill.cls];
      hero.xp=C.xpAtLevel(16);hero.ranks[id]=3;
      const app={profile,root:{contains:()=>false},modal:{}},p=api.setup(app,id,hero,canvas);
      await new Promise(resolve=>setImmediate(resolve));
      let tick=0;
      const original=p.e.onEvent,emit=p.e.emit,raw=new Set(),delivered=new Set(),events=[];
      if(!stances.has(skill.cls))stances.set(skill.cls,p.e.stance.available(p.hero));
      p.e.emit=function(type,data){
        if(type==='sound'&&!data.skillAudio&&!data.contactAudio)raw.add(data.name);
        return emit.call(this,type,data);
      };
      p.e.onEvent=event=>{
        if(event.skillAudio)events.push([tick,event.skillAudio]);
        else if(event.fieldAudio){
          const e=event.fieldAudio;
          field.add([e.skill,e.phase,e.model].join('.'));
          if(e.skill===id)delivered.add(e.phase);
        }
        else if(event.contactAudio)world.add(event.contactAudio.kind);
        else if(event.type==='sound')delivered.add(event.name);
        original(event);
      };
      p.hold=true;
      for(;tick<720;tick++)api.tick(app,p,1/30);
      api.release(p);
      if(skill.passive)passive.set(id,{raw,delivered});
      play(events,id);
    }
    for(const {id,kind,events} of probes(C))play(events,id+':'+kind,kind);
    // Independent player tests for all palette entries. These verify output
    // routing and preload, never claim natural encounter frequency.
    let now=1e7;
    for(const model of Object.keys(C.VOICES))for(const phase of ['prepare','attack','react','death'])
      check({model,phase,actor:model},model+'.'+phase);
    for(const phase of Object.keys(C.ACCENTS))check({model:'',phase,actor:phase},phase);
    for(const model of ['wood','metal','ghost','bone','hound','crow','human'])
      check({model,phase:'receive',actor:model},C.surfaceOf(model)+'.receive');
    function check(signal,key){
      if(player.field(signal,now+=120))controlled.add(key);
      for(const voice of [...a.voices])voice.onended();
    }
    player.dispose();
    return {receipts,started,quiet,passive,automatic,world,stances,unknown,conditional,confirmed,field,controlled,merged};
  }finally{globalThis.fetch=oldFetch;Math.random=random;delete globalThis.HONRO_SKILL_AUDIO;}
}
