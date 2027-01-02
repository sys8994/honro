import {localCaveWeight} from './cte/environment-zones.mjs';
// Regional ambience and contact Foley share the game's effects mixer.
const directory=new URL('../assets/sound/yeonmok/',import.meta.url);
const tavernFiles=['evening','canopy','fire','branch','gust','far-animal','sparse-cricket'];
const steps=[1,2,3,4,5].map(n=>'step-'+n);
const safe={evening:.19,canopy:.022,fire:.18};
const ominous={evening:0,canopy:.31,fire:0};
const woodland=['branch','gust','sparse-cricket','gust'];
// A great fall carries far past the rocks that hide it, but only its low part does.
const waterfall={asset:'river',gain:.21,radius:30,reach:95,carried:.7};
const departureCues=[['crossing',.13,'gust',.17]];
const recordings=[...tavernFiles,'songbird','cascade'];
// Rest and movement use the same weather. Exposed ridges leave space for wind,
// the village has distant life, the sealed store and sanctuary have none.
const regions={
  2:{canopy:.122,accent:['gust','branch'],gain:.119,rate:.81,wait:14,flow:.084},
  3:{canopy:.061,evening:.052,accent:['sparse-cricket','gust'],gain:.087,rate:.91,wait:21,flow:.135},
  4:{canopy:.093,accent:['branch','far-animal'],gain:.084,rate:1.1,wait:19},
  5:{canopy:.054,accent:['gust'],gain:.088,rate:.94,wait:27,flow:.137},
  6:{canopy:.148,accent:['gust','branch'],gain:.136,rate:1.08,wait:11,flow:.163},
  7:{canopy:.075,accent:['songbird','branch'],gain:.104,rate:1.06,wait:18,flow:.077},
  8:{canopy:.027,evening:.094,accent:['sparse-cricket'],gain:.052,rate:.84,wait:32},
  // Act 2. Below ground the open-air bed is a breath of moving air at most:
  // water, tools and voices belong to the place that makes them.
  11:{canopy:.088,accent:['songbird','branch'],gain:.098,rate:1,wait:16,flow:.151},
  12:{canopy:.034,accent:['gust'],gain:.047,rate:.74,wait:33,flow:.052},
  13:{canopy:.058,accent:['gust','branch'],gain:.072,rate:.79,wait:23,flow:.081},
  14:{canopy:.009,accent:['gust'],gain:.029,rate:.61,wait:41,flow:.066},
  // `open`: the wind above the clouds, by how far the hero has come out into it.
  15:{canopy:.013,accent:['gust'],gain:.041,rate:.69,wait:37,flow:.187},
  16:{canopy:.013,open:.16,accent:['gust','songbird'],gain:.047,rate:.75,wait:39,flow:.068},
  17:{canopy:.012,accent:['gust'],gain:.044,rate:.53,wait:44,flow:.048},
  18:{canopy:.011,accent:['gust'],gain:.037,rate:.48,wait:49,flow:.043},
  19:{canopy:.006,accent:['gust'],gain:.018,rate:.51,wait:61,flow:.092},
  20:{canopy:.071,accent:['songbird'],gain:.093,rate:.97,wait:19,flow:.104},
  // Act 3. Two days in a walled town nobody lives in: at noon only the wind, insects
  // on the quay when the sun goes, one bird in the shut house, nothing under the
  // ground, a fire in the night, and birds again at the river.
  21:{canopy:.041,accent:['gust'],gain:.071,rate:.74,wait:27,flow:.086},
  22:{canopy:.029,accent:['gust','branch'],gain:.054,rate:.8,wait:31},
  23:{canopy:.031,evening:.071,accent:['sparse-cricket','far-animal'],gain:.061,rate:.72,wait:29,flow:.112},
  24:{canopy:.044,accent:['songbird','branch'],gain:.052,rate:.86,wait:33,flow:.041},
  25:{canopy:.007,accent:['gust'],gain:.024,rate:.46,wait:53,flow:.158},
  26:{canopy:.083,accent:['gust'],gain:.092,rate:.63,wait:17},
  27:{canopy:.005,accent:['gust'],gain:.021,rate:.42,wait:58,flow:.036},
  28:{canopy:.058,fire:.148,accent:['gust','branch'],gain:.101,rate:.79,wait:9,flow:.052},
  29:{canopy:.069,accent:['gust'],gain:.084,rate:.86,wait:21,flow:.173},
  30:{canopy:.052,accent:['songbird','gust'],gain:.082,rate:.95,wait:15,flow:.121},
  // Act 4. The sea is under everything outdoors; it thins behind the cape, stops in
  // the empty village, and comes back as an echo in the cave before the storm.
  31:{canopy:.078,accent:['gust','far-animal'],gain:.082,rate:.83,wait:20,flow:.118},
  32:{canopy:.041,accent:['gust'],gain:.071,rate:.71,wait:22,flow:.132},
  33:{canopy:.052,accent:['gust'],gain:.094,rate:.92,wait:14,flow:.164},
  34:{canopy:.071,accent:['gust','songbird'],gain:.112,rate:1.02,wait:12,flow:.176},
  35:{canopy:.127,accent:['branch','gust'],gain:.081,rate:1.12,wait:17,flow:.031},
  36:{canopy:.017,accent:['gust'],gain:.039,rate:.58,wait:46},
  37:{canopy:.094,accent:['gust'],gain:.121,rate:.76,wait:10,flow:.139},
  38:{canopy:.006,accent:['gust'],gain:.022,rate:.44,wait:57,flow:.149},
  39:{canopy:.158,accent:['gust'],gain:.147,rate:.66,wait:7,flow:.196},
  40:{canopy:.054,accent:['songbird','gust'],gain:.084,rate:1.01,wait:14,flow:.127},
  // The practice ridge: birds by day, crickets by night, and neither in the rain.
  'practice-day':{canopy:.082,accent:['songbird','gust'],gain:.09,rate:.96,wait:16,flow:.12},
  'practice-night':{canopy:.058,evening:.064,accent:['sparse-cricket','far-animal'],gain:.06,rate:.9,wait:22,flow:.12},
  'practice-wet':{canopy:.1,accent:['gust'],gain:.085,rate:.8,wait:19,flow:.15}
};
/** Which of the three the chosen sky calls for, and how hard its wind stirs the trees. */
export function practiceRegion(b){
  const sky=b?.practiceSky;if(!sky)return 0;
  const hour=parseInt(sky.start);
  return 'practice-'+(sky.weather==='rain'?'wet':hour<6||hour>=18?'night':'day');
}
export const practiceStir=b=>.55+Math.min(1.5,Math.abs(b?.wind??0)/15);
const grove={9:{canopy:.041,evening:.012,branch:.055},10:{canopy:.071,evening:.032,branch:.073}};
export const ENVIRONMENT_SFX={departureCues,recordings,steps,safe,ominous,woodland,waterfall,grove,regions,rain:{asset:'synth:rain',gain:.24}};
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
export {samples as ambientSamples};
function samples(audio,ids){
  if(!audio?.context)return;
  for(const id of ids)void sample(audio,id);
  return decoded.get(audio.context);
}
// Hertz let through, from behind a mountain (0) to in front of the water (1).
const muffledAt=open=>430*40**open;
function voice(audio,buffer,volume,{loop=false,rate=1,pan=0,spatial=false,muffled=false}={}){
  const {context,master}=audio,source=context.createBufferSource(),gain=context.createGain();
  const stereo=(pan||spatial)&&context.createStereoPanner?context.createStereoPanner():null;
  const filter=muffled?context.createBiquadFilter?.():undefined;
  source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;
  gain.gain.value=volume;
  if(filter){filter.type='lowpass';filter.Q.value=.3;filter.frequency.value=muffledAt(0);source.connect(filter);filter.connect(gain);}
  else source.connect(gain);
  if(stereo){stereo.pan.value=pan;gain.connect(stereo);stereo.connect(master);}
  else gain.connect(master);
  source.start();
  return {source,gain,stereo,filter,stop(){try{source.stop();}catch{}},disconnect(){
    source.disconnect();filter?.disconnect();gain.disconnect();stereo?.disconnect();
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
  if(!buffer||a.context.state!=='running'||!a.enabled||a.volume<=0||document.hidden||(s.short.size>=4&&id!=='synth:stone'))return false;
  const playback=voice(a,buffer,gain,{pan,rate});
  a.skills?.reflect?.(playback.stereo??playback.gain);
  s.short.add(playback);
  playback.source.onended=()=>{s.short.delete(playback);playback.disconnect();};
  return true;
}
function stopShort(s){for(const v of s.short)v.stop();s.short.clear();}
for(const region of Object.values({...regions,...grove}))
  region.files=['canopy',...region.evening?['evening']:[],...region.fire?['fire']:[],...region.accent??['branch']];
function bedMix(app,s,gains,now,ids=tavernFiles){
  const a=app.audio;
  if(document.hidden||!a?.enabled||a.volume<=0||a.context?.state!=='running'){
    clearBeds(s);stopShort(s);return;
  }
  if(now-s.lastMix<75)return;
  s.lastMix=now;
  const bank=samples(a,ids);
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
  for(const id of [...tavernFiles,...steps])bytes(id).catch(()=>{});
  samples(app.audio,[...tavernFiles,...steps]);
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

// Small sounds nothing was recorded for. A stone set down on a board; water
// finding its way out, deep in the rock.
const pieces={
  ratchet:{gain:.25,seconds:.61,low:.25,at:(t,n)=>{
    // Iron pawl, then a lower knock through the axle. The second tooth
    // seats just before the distant sluice starts to drain.
    const body=Math.max(0,t-.052);
    return Math.exp(-t*14)*(Math.sin(t*(1480-670*t))*.42+n)+
      Math.exp(-body*10)*Math.sin(body*565)*.53+Math.sin(t*(3260-1660*t))*Math.exp(-t*8)*.16;
  }},
  knocks:{gain:.42,seconds:3.1,low:.15,at:(t,n)=>{
    const time=t%1.6;if(time>.9)return 0;
    const hit=time%.30;return Math.exp(-hit*18)*(.75*Math.sin(hit*660)+n);
  }},
  stone:{gain:.34,seconds:.5,at:(t,noise)=>(Math.sin(t*2*Math.PI*1840)*Math.exp(-t*95)*.6+Math.sin(t*2*Math.PI*2910)*Math.exp(-t*140)*.35+Math.sin(t*2*Math.PI*412)*Math.exp(-t*38)*.45+noise*Math.exp(-t*420)*.5)},
  drain:{gain:.48,seconds:6.5,low:.018,at:(t,noise)=>{
    const wave=Math.max(0,t-.36);
    return Math.min(1,wave/1.3)*Math.max(0,1-Math.max(0,wave-2.24)/3.9)*
      (noise*(1+.35*Math.sin(wave*5.1)+.2*Math.sin(wave*8.7+1))*5+.15*Math.sin(wave*(394-13*wave)));
  }},
  // Four small bells that somebody has walked past.
  bells:{gain:.15,seconds:4.2,at:t=>[[0,1318],[.23,1760],[.41,1568],[.86,1318],[1.34,2093]].reduce((sum,[from,f])=>t<from?sum:sum+Math.exp(-(t-from)*1.9)*(Math.sin((t-from)*2*Math.PI*f)*.5+Math.sin((t-from)*2*Math.PI*f*2.76)*.22*Math.exp(-(t-from)*3)+Math.sin((t-from)*2*Math.PI*f*.5)*.18),0)},
  // A loading floor let down on stone: the blow, its boards, and the ropes after.
  boom:{gain:.55,seconds:2.4,low:.10,at:(t,noise)=>Math.sin(t*2*Math.PI*(46+34*Math.exp(-t*14)))*Math.exp(-t*5.5)*.9+noise*(Math.exp(-t*26)*3.2+(t>.12?Math.exp(-(t-.12)*17)*1.6:0))+Math.sin(t*2*Math.PI*171)*Math.exp(-t*12)*.22},
  // One arrow going by, and one string let go. Nothing answers it.
  whistle:{gain:.34,seconds:.8,low:.55,at:(t,noise)=>noise*Math.exp(-Math.pow((t-.30)/.10,2))*.8+Math.sin(t*2*Math.PI*(1500-900*t))*Math.exp(-Math.pow((t-.28)/.09,2))*.16},
  string:{gain:.46,seconds:1.6,at:(t,noise)=>(Math.sin(t*2*Math.PI*148)*.6+Math.sin(t*2*Math.PI*297)*.28+Math.sin(t*2*Math.PI*446)*.12)*Math.exp(-t*6.5)+noise*Math.exp(-t*190)*.4},
  hush:{gain:.30,seconds:1.8,low:.05,at:(t,noise)=>noise*Math.exp(-Math.pow((t-.55)/.34,2))*2.6*(t<.62?1:Math.exp(-(t-.62)*22))},
};
export function placeCue(app,name,pan=0){
  const piece=pieces[name],context=app.audio?.context;
  if(!piece||!context||context.state!=='running')return false;
  if(!decoded.has(context)){decoded.set(context,new Map());decoding.set(context,new Map());}
  const bank=decoded.get(context),id='synth:'+name;
  if(!bank.has(id)){
    const rate=context.sampleRate,buffer=context.createBuffer(1,Math.ceil(piece.seconds*rate),rate),pcm=buffer.getChannelData(0);
    let seed=90121,slow=0;
    for(let i=0;i<pcm.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;
      slow+=(white-slow)*(piece.low??1);
      pcm[i]=clamp(piece.at(i/rate,slow),-1,1);
    }
    bank.set(id,buffer);
  }
  return oneShot(app,id,piece.gain,pan);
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
export function updateTavernAudio(app,{stage=0,campfire=false,distance=0,boundary=10.5,boundarySeconds,walking=false,fireDistance=0,climb=0,authoredCues=false,listen=0,battle=false,skipped=false,silent=false,stir=1,hush=0,gust=0,low=1,now=performance.now()}={}){
  const s=session(app);
  if(skipped)stopShort(s);
  const region=regions[stage]??grove[stage];
  if(region&&(battle||campfire)){
    const mode=(battle?'field-':'fire-')+stage,delay=(region.wait??17)*1000;
    const hush=app.dialogue||app.storyHistoryOpen;
    if(s.state!==mode){
      clearBeds(s);stopShort(s);s.state=mode;s.lastMix=-Infinity;s.next=now+delay;
    }
    if(silent||battle&&app.done||document.hidden){
      clearBeds(s);stopShort(s);s.next=now+delay;
    }else{
      const {evening=0,fire=0,branch,accent,rate,gain}=region,level=(hush?.32:battle?1:.58)*stir;
      const canopy=region.canopy+((region.open??region.canopy)-region.canopy)*clamp(battle?globalThis.HonroAct2Open??0:0);
      if(hush&&!s.hush)stopShort(s);
      s.hush=!!hush;
      bedMix(app,s,{canopy:canopy*level,evening:evening*level,fire:campfire?.113:fire*level},now,
        campfire?['fire',...region.files]:region.files);
      if(now>=s.next){
        if(!hush&&!skipped&&stir>.4){
          if(branch)oneShot(app,'branch',branch,-.24,.92);
          else oneShot(app,accent[Math.floor(interval(s)*accent.length)],gain,interval(s)-.5,rate);
        }
        s.next=now+(branch?31000:delay*(1+interval(s)*.82));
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
    // On her feet the yard falls behind with every step, and the wind she
    // climbs into comes up in its place, before and after the light goes.
    const away=walking&&authoredCues?smooth(5,30,fireDistance):0;
    // `hush`: the insects have stopped. `gust`: wind comes down the pass.
    // `low`: a menu lies over an evening that has no score to hide behind.
    bedMix(app,s,{evening:safe.evening*warmth*(1-.72*away)*(1-hush)*low,
      canopy:(safe.canopy*warmth+.085*away*warmth+ominous.canopy*forest*(authoredCues&&!battle?.74+.26*smooth(.3,.9,climb):1)*(1-.62*listen)+.17*gust)*low,
      fire:battle?0:fire*low},now);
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
      if(!app.dialogue&&s.time>=s.next){
        const i=Math.floor(s.next)%woodland.length;
        oneShot(app,woodland[i],i===2?.095:.16,Math.sin(s.next)*.48);
        s.next+=9+interval(s)*15;
      }
      if(!app.dialogue&&s.time>=s.animal){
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
export function fallEmitter(packet,id=packet.campaign?.grotto?.fallId){
  const grotto=packet.campaign?.grotto;
  const fall=grotto&&packet.falls?.find(f=>f.id===id);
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
// Only flowing reaches. Stagnant water and clipped map edges are not falls.
// Collapse triangle centroids once, then blend distance/pan at 8 Hz.
export function waterEmitter(packet,collision,current=packet.surfaceEffects?.waterCurrent){
  const stage=packet.campaign?.manifest?.stage;
  const fall=fallEmitter(packet);
  if(fall){
    // Four vertical drops, one bed. Exclude the ritual window and the outlet
    // beyond the playable edge. No duplicate stream under the cascade.
    const [x0,y0,x1,y1]=packet.cte.playBounds;
    const cells=packet.falls.filter(f=>f.id!=='waterfall-window').map(f=>fallEmitter(packet,f.id))
      .filter(q=>q&&q.x>=x0&&q.x<=x1&&q.y>=y0&&q.y<=y1);
    const surface=packet.cte.volumeSurfaceId;
    const roof=packet.cte.volumeRegion&&collision?
      (x,y)=>collision.support(x,y,Infinity,f=>f.landable&&f.surfaceId===surface)?.z:undefined;
    return {...fall,cells,roof,asset:'cascade',level:regions[stage]?.flow,radius:waterfall.radius,reach:waterfall.reach};
  }
  // Water that falls through the air of a hall, until something stops it.
  const veils=packet.campaign?.manifest?.veils;
  if(veils?.length){
    const cells=veils.flatMap(v=>[.2,.5,.8].map(t=>({x:v.a[0]+(v.b[0]-v.a[0])*t,y:v.a[1]+(v.b[1]-v.a[1])*t,z:v.z[0],until:v.until})));
    return {id:'veils',asset:'cascade',level:regions[stage]?.flow,radius:44,inside:regions[stage]?.open?0:1,zones:packet.environmentZones,cells};
  }
  const water=packet.surfaces?.water;
  if(!packet.hydrology?.reaches?.length||!water?.length)return;
  // Only water that moves is heard: a mere beside a brook keeps its silence, and a leak a finger wide is no brook.
  const cells=new Map();
  for(let i=0;i<water.length;i+=9){
    if(current&&Math.max(current[i/3*2],current[i/3*2+2],current[i/3*2+4])<=.12)continue;
    const x=(water[i]+water[i+3]+water[i+6])/3,z=(water[i+1]+water[i+4]+water[i+7])/3,y=(water[i+2]+water[i+5]+water[i+8])/3;
    const key=Math.floor(x/7)+','+Math.floor(y/7);
    const c=cells.get(key)??{x:0,y:0,z:0,n:0,area:0};
    c.x+=x;c.y+=y;c.z+=z;c.n++;
    c.area+=Math.abs((water[i+3]-water[i])*(water[i+8]-water[i+2])-(water[i+6]-water[i])*(water[i+5]-water[i+2]))/2;
    cells.set(key,c);
  }
  for(const [key,c] of cells)if(c.area<.5)cells.delete(key);
  if(!cells.size)return;
  for(const c of cells.values()){c.x/=c.n;c.y/=c.n;c.z/=c.n;}
  return {asset:waterfall.asset,level:regions[stage]?.flow??.097,rate:regions[stage]?.rate??1,cells:[...cells.values()]};
}
export function waterMix(source,aim,camera){
  let cave=localCaveWeight(source.zones,[aim.x,aim.z,aim.y],source.inside);
  const roof=source.roof?.(aim.x,aim.z);
  if(Number.isFinite(roof))cave=Math.max(cave,smooth(1.6,3.4,roof-aim.y));
  if(source.cells){
    const basis=camera.matrixWorld.elements;
    let peak=0,pan=0,total=0;
    const flags=globalThis.HonroApp?.engine?.b?.honroJourney?.flags;
    for(const c of source.cells){
      if(c.until&&flags?.[c.until])continue;
      const x=c.x-aim.x,y=c.y-aim.z,d=Math.hypot(x,y,c.z-aim.y),w=1-smooth(3,source.radius??19,d);
      peak=Math.max(peak,w);total+=w*w;
      pan+=w*w*(x*basis[0]+y*basis[2])/Math.max(3,d);
    }
    let open=1;
    if(source.reach){
      const x=source.x-aim.x,y=source.y-aim.z,d=Math.hypot(x,y,source.z-aim.y),far=waterfall.carried*(1-smooth(source.radius*.5,source.reach,d));
      if(far>peak){open=peak/far;pan+=far*far*(x*basis[0]+y*basis[2])/Math.max(3,d);total+=far*far;peak=far;}
    }
    return {gain:source.level*peak*(1-.38*cave),pan:clamp(pan/(total||1),-.75,.75)*(1-.3*cave),cave,open};
  }
  // Three.js Y is HPX Z. Listener follows the view focus, not camera height.
  const dx=source.x-aim.x,dy=source.y-aim.z,dz=source.z-aim.y,d=Math.hypot(dx,dy,dz);
  const basis=camera.matrixWorld.elements;
  return {cave,gain:(source.level??waterfall.gain)*(1-smooth(1,waterfall.radius,d))*(1-.38*cave),
    pan:clamp((dx*basis[0]+dy*basis[2])/Math.max(1,d),-.8,.8)*(1-.3*cave)};
}
export function createWaterAmbience(source){
  let current,room,last=-Infinity;
  function stop(){room?.setRoom?.(0);room=undefined;current?.stop();current=undefined;last=-Infinity;}
  return {stop,update(audio,aim,camera,now=performance.now()){
    if(document.hidden||!audio?.enabled||audio.volume<=0||audio.context?.state!=='running'){stop();return;}
    if(now-last<125)return;
    last=now;
    const mix=waterMix(source,aim,camera);
    room=audio.skills;room?.setRoom?.(mix.cave);
    if(mix.gain<.002){if(current){fade(current,0,.11);current.source.stop(audio.context.currentTime+.12);current=undefined;}return;}
    if(!current){
      // Decode can only populate the shared cache. A fresh, audible update owns start.
      const asset=source.asset??waterfall.asset,buffer=samples(audio,[asset]).get(asset);
      if(!buffer)return;
      current=voice(audio,buffer,0,{loop:true,rate:source.rate,pan:mix.pan,spatial:true,muffled:!!source.reach});
      current.source.onended=current.disconnect;current.goal=0;
    }
    fade(current,mix.gain,.15);
    current.filter?.frequency.setTargetAtTime(muffledAt(mix.open),audio.context.currentTime,.2);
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
  // A rig strike can arrive between two simulation ticks. In a talk nobody
  // is the player's own, and only those who walk through it are heard.
  const strolling=!!app.dialogue&&!!entry.strolling,lead=!app.dialogue&&u.id===app.engine.active?.id;
  const cue=(strolling||lead||u.side===0&&!u.summoned)&&!m?.slip&&!m?.flying?
    Number.isInteger(strike)&&{strike}:travelSound(entry,m,model,strike);
  if(!cue||app.dialogue&&!strolling||app.done||app.modal?.classList.contains('open')||document.hidden)return;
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
