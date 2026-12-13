// Observe the engine inside the existing silent demonstration. The app never
// receives these sounds. Replay only actual receipts on a controlled audio host.
import assert from 'node:assert/strict';
import {C,api,canvas} from '../../topview/tests/skill-preview-fixture.mjs';

export async function observe(bank){
  const receipts=new Set(),started=new Set(),quiet=new Set(),stances=new Map();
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
        else if(event.contactAudio)world.add(event.contactAudio.kind);
        else if(event.type==='sound')delivered.add(event.name);
        original(event);
      };
      p.hold=true;
      for(;tick<720;tick++)api.tick(app,p,1/30);
      api.release(p);
      if(skill.passive)passive.set(id,{raw,delivered});
      for(const [at,e] of events){
        const key=e.skill+'.'+e.phase+(e.state?'.'+e.state:'');
        const cue=C.skillAudioCue(e);
        if(!cue){
          assert(C.PLAYER_SKILL_AUDIO[e.skill]?.quiet?.[e.phase],'unclassified emitted phase '+key);
          quiet.add(key);continue;
        }
        if(e.autonomous&&e.phase==='launch'){automatic.add(e.skill+'→'+cue.asset);continue;}
        receipts.add(key);
        const before=player.stats();
        // Isolated scenarios may reuse battle IDs. Add only a scenario namespace.
        player.event({...e,cast:id+':'+e.cast},at*1000/30);
        const next=player.stats();
        if(next.starts>before.starts&&[...a.voices].some(v=>v.started)||
          e.state==='stop'&&next.stops>before.stops||e.state==='update'&&next.flying)started.add(key);
        for(const voice of [...a.voices])if(!voice.loop)voice.onended();
      }
      player.stopAll();
      assert.equal(a.voices.size,0);
    }
    player.dispose();
    return {receipts,started,quiet,passive,automatic,world,stances};
  }finally{globalThis.fetch=oldFetch;Math.random=random;delete globalThis.HONRO_SKILL_AUDIO;}
}
