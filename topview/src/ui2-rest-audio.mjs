import {localCaveWeight} from './cte/environment-zones.mjs';
// Regional ambience and contact Foley share the game's effects mixer.
const directory=new URL('../assets/sound/yeonmok/',import.meta.url);
const recordings=['evening','canopy','fire','branch','gust','far-animal','sparse-cricket'];
const steps=[1,2,3,4,5].map(n=>'step-'+n);
const safe={evening:.19,canopy:.022,fire:.18};
const ominous={evening:0,canopy:.31,fire:0};
const woodland=['branch','gust','sparse-cricket','gust'];
const waterfall={asset:'river',gain:.21,radius:30};
const departureCues=[['crossing',.13,'gust',.17],['listening',0,'branch',.49],
            ['listening',.21,'step-4',.29],['sighting',.18,'far-animal',.24]];
const grove={9:{canopy:.041,evening:.012,branch:.055},10:{canopy:.071,evening:.032,branch:.073}};
export const ENVIRONMENT_SFX={departureCues,recordings,steps,safe,ominous,woodland,waterfall,grove,rain:{asset:'synth:rain',gain:.24}};
const files=new Map();
const decoded=new WeakMap();
const decoding=new WeakMap();
const sessions=new WeakMap();
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a));return x*x*(3-2*x);};

function bytes(id){
  if(!files.has(id))files.set(id,fetch(new URL(id+'.mp3',directory)).then(response=>{
    if(!response.ok)throw Error(`Sound ${id} (${response.status})`);
    return response.arrayBuffer();
  }).catch(error=>{files.delete(id);throw error;}));
  return files.get(id);
}
function sample(audio,id){
  const context=audio.context;
  if(!decoded.has(context)){decoded.set(context,new Map());decoding.set(context,new Map());}
  const bank=decoded.get(context),pending=decoding.get(context);
  if(bank.has(id))return Promise.resolve(bank.get(id));
  if(!pending.has(id))pending.set(id,bytes(id).then(data=>context.decodeAudioData(data.slice(0)))
    .then(buffer=>{bank.set(id,buffer);return buffer;})
    .catch(error=>{bank.set(id,false);console.warn(error);return false;})
    .finally(()=>pending.delete(id)));
  return pending.get(id);
}
function samples(audio,ids){
  if(!audio?.context)return;
  for(const id of ids)void sample(audio,id);
  return decoded.get(audio.context);
}
function voice(audio,buffer,volume,{loop=false,rate=1,pan=0,spatial=false}={}){
  const {context,master}=audio,source=context.createBufferSource(),gain=context.createGain();
  const stereo=(pan||spatial)&&context.createStereoPanner?context.createStereoPanner():null;
  source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;
  gain.gain.value=volume;source.connect(gain);
  if(stereo){stereo.pan.value=pan;gain.connect(stereo);stereo.connect(master);}
  else gain.connect(master);
  source.start();
  return {source,gain,stereo,stop(){try{source.stop();}catch{}},disconnect(){
    source.disconnect();gain.disconnect();stereo?.disconnect();
  }};
}
function session(app){
  if(!sessions.has(app))sessions.set(app,{beds:new Map(),short:new Set(),lastMix:-Infinity,
    lastStep:-Infinity,step:0,seed:197,cues:new Set(),time:0,next:12,animal:59,previous:null,state:'off'});
  return sessions.get(app);
}
function fade(voice,goal,until){
  if(Math.abs(goal-voice.goal)<.002)return;
  const {gain,source}=voice,param=gain.gain,now=source.context.currentTime;
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);
  else{const at=param.value;param.cancelScheduledValues(now);param.setValueAtTime(at,now);}
  param.linearRampToValueAtTime(goal,now+until);voice.goal=goal;
}
function clearBeds(s){
  for(const v of s.beds.values()){
    fade(v,0,.12);
    v.source.stop(v.source.context.currentTime+.14);
  }
  s.beds.clear();
}
function oneShot(app,id,gain,pan,rate=1){
  const a=app.audio,buffer=decoded.get(a?.context)?.get(id)??a?.skills?.sample?.(id),s=session(app);
  if(!buffer||a.context.state!=='running'||!a.enabled||a.volume<=0||document.hidden||s.short.size>=4)return false;
  const playback=voice(a,buffer,gain,{pan,rate});
  s.short.add(playback);
  playback.source.onended=()=>{s.short.delete(playback);playback.disconnect();};
  return true;
}
function stopShort(s){for(const v of s.short)v.stop();s.short.clear();}
const groveSounds=Object.keys(grove[9]);
function bedMix(app,s,gains,now,ids=recordings){
  const a=app.audio,bank=samples(a,ids);
  if(document.hidden||!a?.enabled||a.volume<=0||a.context?.state!=='running'){
    clearBeds(s);stopShort(s);return;
  }
  if(now-s.lastMix<75)return;
  s.lastMix=now;
  for(const id of Object.keys(safe)){
    const value=gains[id];
    let current=s.beds.get(id);
    const source=bank?.get(id);
    if(!current&&value>0&&source){
      current=voice(a,source,0,{loop:true});current.goal=0;
      current.source.onended=current.disconnect;
      s.beds.set(id,current);
    }
    if(current)fade(current,value,.105);
  }
}

export function prewarmTavern(app){
  for(const id of [...recordings,...steps])bytes(id).catch(()=>{});
  samples(app.audio,[...recordings,...steps]);
}

export function footRecipe(motion){
  if(motion&&(!motion.ground||motion.dead||motion.slip||motion.flying||motion.carried||motion.forced||
    motion.airborne||motion.rush||motion.pull||motion.placement?.teleport&&motion.tick===motion.placement.tick))return;
  const v=motion?.tangent,material=motion?.ground?.material??'';
  const speed=v?Math.hypot(v.x,v.y,v.z):1.5;
  if(speed<.08)return;
  const wet=/wet|mud/i.test(material),hard=/wood|rock|stone|support/i.test(material);
  const asset=wet?'slosh':/wood|support|plank/i.test(material)?'timber':
    /metal/i.test(material)?'enemy_clatter':/ice|stone|rock|crystal/i.test(material)?'shale':undefined;
  return {asset,rate:(wet?.93:hard?1.045:1)+clamp((speed-1.5)*.025,-.04,.05),
    gain:(wet?.81:hard?1:.93)*clamp(.64+speed*.24,.7,1.12)};
}
export function footContact(app,actor,stepIndex,pan=0,gain=1,motion,model='',lead=true){
  if(!app||app.modal?.classList.contains('open')||!Number.isInteger(stepIndex))return;
  const s=session(app),now=performance.now();
  const clock=lead?'lastStep':'lastOther';
  if(now-(s[clock]??-Infinity)<(lead?86:155)||document.hidden)return;
  const cue=footRecipe(motion);
  if(!cue)return;
  const key=motion&&[actor,motion.tick,stepIndex].join(':');
  if(key&&key===s.lastStrike)return;
  s.lastStrike=key;
  samples(app.audio,steps);
  const heavy=/boar|warden|hwigyeom|bier|charger/.test(model),light=/hound|stalker|sodan/.test(model);
  const hoof=/boar|stag|charger/.test(model),claw=/hound|stalker/.test(model);
  const id=cue.asset??(hoof?'timber':claw?'scrape':steps[(s.step+actor.length)%steps.length]);
  const rate=cue.rate*(heavy?.83:light?1.15:1)+.01*((s.step*19%9)-4);
  if(oneShot(app,id,.36*gain*cue.gain*(heavy?1.12:light?.81:1),clamp(pan,-.52,.52),rate)){
    s.step++;s[clock]=now;
  }
}

export function tavernSpatialCue(app,source,emitter,listener,camera,volume){
  const dx=emitter.x-listener.x,dy=emitter.y-listener.y;
  const distance=Math.hypot(dx,dy,emitter.z-listener.z);
  const basis=camera.matrixWorld.elements;
  const pan=clamp((dx*basis[0]+dy*basis[2])/Math.max(1,distance),-.8,.8);
  return oneShot(app,source,volume/(1+distance*.16),pan);
}

// Sparse accents never advance the combat RNG.
function interval(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
export function updateTavernAudio(app,{stage=0,distance=0,boundary=10.5,boundarySeconds,walking=false,fireDistance=0,authoredCues=false,listen=0,battle=false,skipped=false,silent=false,now=performance.now()}={}){
  const s=session(app);
  if(skipped)stopShort(s);
  if(battle&&grove[stage]){
    // No gusts or chance bells. Keep the two receivers' authored cue alone.
    const mode='grove-'+stage;
    if(s.state!==mode){
      clearBeds(s);stopShort(s);s.state=mode;s.lastMix=-Infinity;s.next=now+17000;
    }
    if(silent||app.done||document.hidden){
      clearBeds(s);stopShort(s);s.next=now+17000;
    }else{
      const {canopy,evening,branch}=grove[stage],level=app.dialogue ? .32 : 1;
      bedMix(app,s,{canopy:canopy*level,evening:evening*level,fire:0},now,groveSounds);
      if(now>=s.next){
        if(!app.dialogue&&!skipped)oneShot(app,'branch',branch,-.24,.92);
        s.next=now+31000;
      }
    }
    return;
  }
  if(stage!==1){
    if(s.state!=='off'){clearBeds(s);stopShort(s);s.state='off';s.cues.clear();s.time=0;s.lastMix=-Infinity;}
    return;
  }
  const mode=battle?'battle':walking?'walking':'rest';
  if(mode==='rest'&&s.state!=='rest'){s.cues.clear();s.time=0;s.next=12;s.animal=59;}
  const seconds=boundarySeconds??(distance-boundary)/1.5;
  const warmth=battle?0:1-clamp(seconds/3);
  const forest=battle?1:authoredCues?smooth(.65,4.35,seconds):smooth(4.65,8.9,seconds);
  const fire=safe.fire*(1-smooth(1.8,10.2,fireDistance));
  if(silent||document.hidden){
    if(s.state!==mode||s.previous!==null){clearBeds(s);stopShort(s);s.previous=null;}
  }else{
    bedMix(app,s,{evening:safe.evening*warmth,canopy:safe.canopy*warmth+ominous.canopy*forest*(1-.42*listen),
      fire:battle?0:fire},now);
    if(walking&&!authoredCues)for(const [at,id,gain,pan] of [[8.1,'branch',.26,-.38],[10.8,'gust',.20,.21],
      [12.2,'far-animal',.26,.34],[15.1,'sparse-cricket',.14,-.29]]){
      // Only play newly reached cues. A backgrounded tab or a hold-skip
      // never catches up on a stack of expired sounds.
      if(seconds<at||s.cues.has(id))continue;
      s.cues.add(id);
      if(seconds-at<.55)oneShot(app,id,gain,pan);
    }
    if(battle){
      if(s.state!=='battle'){s.time=0;s.next=11;s.animal=53;}
      if(s.previous!==null)s.time+=Math.min(.20,Math.max(0,(now-s.previous)/1000));
      if(s.time>=s.next){
        const i=Math.floor(s.next)%woodland.length;
        oneShot(app,woodland[i],i===2?.095:.16,Math.sin(s.next)*.48);
        s.next+=9+interval(s)*15;
      }
      if(s.time>=s.animal){
        oneShot(app,'far-animal',.16,-.39);
        s.animal+=36+interval(s)*34;
      }
    }
    s.previous=now;
  }
  s.state=mode;
}

// Title ambience shares the decoded samples and effects bus with the rest view.
export function createAmbientBed(audio,gains){
  const beds=new Map();
  const session={beds};
  let active=false,generation=0;
  function stop(){active=false;generation++;clearBeds(session);}
  function update(show){
    if(!show||!audio?.enabled||audio.volume<=0||audio.context?.state!=='running'){stop();return;}
    if(active)return;
    active=true;
    const token=generation;
    for(const [id,gain] of Object.entries(gains))sample(audio,id).then(buffer=>{
      if(!active||!buffer||beds.has(id)||token!==generation||document.hidden||
        !audio.enabled||audio.volume<=0||audio.context.state!=='running')return;
      const playback=voice(audio,buffer,0,{loop:true});
      playback.goal=0;
      playback.source.onended=playback.disconnect;
      beds.set(id,playback);fade(playback,gain,.24);
    });
  }
  return {update,stop};
}

// Filtered procedural rain. One short mono buffer per audio context uses the
// same effects bus as the tavern, with no recording or separate audio engine.
const rainBuffers=new WeakMap();
function rainBuffer(context){
  if(rainBuffers.has(context))return rainBuffers.get(context);
  const rate=12000,seam=600,length=rate*6;
  const buffer=context.createBuffer(1,length,rate),pcm=buffer.getChannelData(0);
  let seed=33719,slow=0,fast=0;
  for(let i=0;i<length+seam;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    slow+=(white-slow)*.03;
    fast+=(white-fast)*.36;
    const drop=(fast-slow)*(.75+.1*Math.cos(i*2*Math.PI/length));
    if(i<length)pcm[i]=drop;
    else{
      const j=i-length,t=j/(seam-1);
      pcm[j]=drop*(1-t)+pcm[j]*t;
    }
  }
  rainBuffers.set(context,buffer);
  return buffer;
}

export function createRainAmbience(){
  let playback, stopped;
  function stop(){
    if(!playback)return;
    fade(playback,0,.16);
    stopped=playback;
    playback.source.stop(playback.source.context.currentTime+.17);
    playback=undefined;
  }
  function visibility(){if(document.hidden)stop();}
  document.addEventListener('visibilitychange',visibility);
  return {
    update(audio,strength){
      if(!audio?.enabled||audio.volume<=0||audio.context?.state!=='running'||document.hidden){stop();return;}
      if(!playback){
        // Let the retiring voice finish its fade before starting another.
        if(stopped)return;
        playback=voice(audio,rainBuffer(audio.context),0,{loop:true});
        playback.goal=0;
        const current=playback;
        current.source.onended=()=>{current.disconnect();if(stopped===current)stopped=undefined;};
      }
      fade(playback,ENVIRONMENT_SFX.rain.gain*strength,.22);
    },
    stop,
    dispose(){document.removeEventListener('visibilitychange',visibility);stop();},
  };
}

// The authored grotto selects one real fall. Combine adjacent impact strips
// once, independent of camera movement. The ritual window is never a source.
export function fallEmitter(packet){
  const grotto=packet.campaign?.grotto;
  const fall=grotto&&packet.falls?.find(f=>f.id===grotto.fallId);
  if(!fall?.impacts?.length)return;
  let x=0,y=0,z=0,total=0;
  for(const p of fall.impacts){
    const w=p.width*p.drop;
    x+=w*p.x;y+=w*p.y;z+=w*p.z;total+=w;
  }
  if(!(total>0))return;
  const bounds=grotto.bounds;
  const zones=bounds?[...(packet.environmentZones??[]),{preset:'cave',min:bounds.slice(0,3),max:bounds.slice(3)}]:packet.environmentZones;
  return {id:fall.id,x:x/total,y:y/total,z:z/total,zones,inside:packet.environment?.look==='cave'?1:0};
}
export function waterMix(source,aim,camera){
  // Three.js Y is HPX Z. Listener follows the view focus, not camera height.
  const dx=source.x-aim.x,dy=source.y-aim.z,dz=source.z-aim.y,d=Math.hypot(dx,dy,dz);
  const basis=camera.matrixWorld.elements;
  const cave=localCaveWeight(source.zones,[aim.x,aim.z,aim.y],source.inside);
  return {gain:waterfall.gain*(1-smooth(1,waterfall.radius,d))*(1-.38*cave),
    pan:clamp((dx*basis[0]+dy*basis[2])/Math.max(1,d),-.8,.8)*(1-.3*cave)};
}
export function createWaterAmbience(source){
  let current,last=-Infinity;
  function stop(){current?.stop();current=undefined;last=-Infinity;}
  return {stop,update(audio,aim,camera,now=performance.now()){
    if(document.hidden||!audio?.enabled||audio.volume<=0||audio.context?.state!=='running'){stop();return;}
    if(now-last<125)return;
    last=now;
    const mix=waterMix(source,aim,camera);
    if(mix.gain<.002){if(current){fade(current,0,.11);current.source.stop(audio.context.currentTime+.12);current=undefined;}return;}
    if(!current){
      // Decode can only populate the shared cache. A fresh, audible update owns start.
      const buffer=samples(audio,[waterfall.asset]).get(waterfall.asset);
      if(!buffer)return;
      current=voice(audio,buffer,0,{loop:true,pan:mix.pan,spatial:true});
      current.source.onended=current.disconnect;current.goal=0;
    }
    fade(current,mix.gain,.15);
    current.stereo?.pan.setTargetAtTime(mix.pan,audio.context.currentTime,.07);
  }};
}

// Actors with a foot marker use that marker. Ungulates and ghosts have no
// player foot rig. Read HPX gait travel or airborne motion, never render frames.
export function travelSound(entry,m,model,strike){
  if(!m||entry.soundTick===m.tick)return;
  entry.soundTick=m.tick;
  const prev=entry.soundGait;
  entry.soundGait=m.gait;
  if(m.dead||m.carried||m.rush||m.pull||m.placement?.teleport&&m.tick===m.placement.tick)return;
  if(m.flying||m.slip){
    const speed=Math.hypot(m.velocity.x,m.velocity.y,m.velocity.z);
    if(speed<.42||m.time<(entry.nextTravel??0)||m.slip&&(!m.ground||m.travel<.005))return;
    const wing=/crow|bat/.test(model);
    entry.nextTravel=m.time+(m.slip?.43:wing?.68:1.6);
    const asset=m.slip?/mud|wet/i.test(m.ground.material)?'slosh':'scrape':wing?'enemy_wing':'spirit_depart';
    return {asset,rate:model==='bat'?1.35:m.slip?.9:.96,gain:wing?.26:.16};
  }
  if(m.forced||!m.ground||m.airborne)return;
  if(Number.isInteger(strike))return {strike};
  if(!m.locomoting||!(m.gaitTravel>0)||prev===undefined||m.gait<=prev)return;
  const stride=/boar|stag|warden/.test(model)?.85:.61;
  if(Math.floor(prev/stride)!==Math.floor(m.gait/stride))return {strike:Math.floor(m.gait/stride)};
}
export function actorFoley(app,entry,m,u,model,strike,camera){
  // A rig strike can arrive between two simulation ticks.
  const lead=u.id===app.engine.active?.id;
  const cue=(lead||u.side===0&&!u.summoned)&&!m?.slip&&!m?.flying?
    Number.isInteger(strike)&&{strike}:travelSound(entry,m,model,strike);
  if(!cue||app.dialogue||app.done||app.modal?.classList.contains('open')||document.hidden)return;
  const at=entry.root.position,ear=app.scene?.soundFocus??camera?.position;
  const dx=ear?at.x-ear.x:0,dz=ear?at.z-ear.z:0,d=Math.hypot(dx,dz);
  if(!lead&&d>24)return;
  const basis=camera?.matrixWorld.elements;
  const pan=basis?clamp((dx*basis[0]+dz*basis[2])/Math.max(3,d),-.72,.72):0;
  const gain=lead?1:.66/(1+d*.13);
  if(cue.asset){
    const s=session(app),now=performance.now();
    if(now-(s.lastTravel??-Infinity)>150&&oneShot(app,cue.asset,gain*cue.gain,pan,cue.rate))s.lastTravel=now;
  }else footContact(app,u.id,cue.strike,pan,gain,m,model,lead);
}
