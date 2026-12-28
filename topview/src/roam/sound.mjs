// A single listener follows the active traveller. All recordings are the
// original game's field and skill effects, including the measured charge trims.
import {C} from './field.mjs';
import bank from '../../../web/data/HONRO_SKILL_AUDIO.8038318ebe87f2df.json' with {type:'json'};
import {ambientSamples,ENVIRONMENT_SFX,footRecipe} from '../ui2-rest-audio.mjs';
import {bellSounds,throughAir} from '../rebirth/m1/pack-bell.mjs';
import {clamp,dist,sites} from './atlas.mjs';
import {deck,height,waterLevel} from './land.mjs';
import {fires,escort,emptyBier} from './events.mjs';

globalThis.HONRO_SKILL_AUDIO={...bank,assets:Object.fromEntries(Object.entries(bank.assets).map(([name,item])=>
  [name,{...item,src:new URL('../../../'+item.src.$honroAsset,import.meta.url).href}]))};

const field=[...new Set([...ENVIRONMENT_SFX.recordings,...ENVIRONMENT_SFX.steps,...Object.values(bellSounds).flat(),'river'])];
const effects={
  'enemy-v1':['enemy_hit','enemy_impact','enemy_wing','step_jump'],
  'foley-v1':['fold','timber','slosh','shale','snarl','talisman','gasp','draft'],
  'skills-v2':['heal','spirit_depart','fire_hit','summon_appear','stake_trigger'],
};
const simple={
  menu:['fold',.24],swap:['talisman',.42],jump:['step_jump',.87],
  level:['summon_appear',.5],find:['talisman',.53,.77],rest:['heal',.54,.83],heal:['heal',.65],
  depart:['spirit_depart',.63],hit:['enemy_hit',.39],wound:['enemy_impact',.53],
  claw:['enemy_impact',.36,.82],splash:['slosh',.93,.72],water:['draft',.5,.68],
  torch:['fire_hit',.39,.88],free:['stake_trigger',.52,1.06],
};
const falls={x:138,z:-77},pack={x:-137,z:125};
const nearest=(p,points)=>points.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b);
const falloff=(a,b,d)=>1-clamp((d-a)/(b-a));
const pan=(p,at)=>at?clamp(((at.x-p.x)*Math.cos(p.yaw)+(at.z-p.z)*Math.sin(p.yaw))/Math.max(3,dist(p,at)),-.84,.84):0;

// Sample the rendered valley's waterline instead of associating an entire
// chapter with a river. The quiet shore behind a hill stays behind that hill.
function shore(p){
  let best=null,range=29;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    for(let d=1;d<range;d+=3){
      const x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=height(x,z);
      if(y>p.y+2)break;
      if(y<waterLevel){range=d;best={x,z};break;}
    }
  }
  return best;
}

export function soundscape(){
  let ctx,master,fieldBank,state,muted=false,lastMix=-1,nextBird=6,nextBell=1,step=0,foot=0;
  const gameplay=new C.AudioEngine();
  let previous,heardPacking=false,bellIndex=0,reply;
  const buffers=new Map(),voices=new Set(),beds=new Map(),lastCue=new Map();
  function load(){
    fieldBank=ambientSamples({context:ctx},field);
    for(const [folder,names] of Object.entries(effects))for(const name of names){
      const ext=name.endsWith('_loop')?'wav':'mp3';
      const url=new URL(`../../../shared/assets/sfx/${folder}/${name}.${ext}`,import.meta.url);
      fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
        .then(data=>ctx.decodeAudioData(data)).then(b=>buffers.set(name,b))
        .catch(error=>console.warn('효과음을 불러올 수 없습니다',name,error.message));
    }
  }
  function unlock(){
    if(muted||document.hidden)return;
    try{
      if(!ctx){
        gameplay.wake(true);
        ctx=gameplay.context;
        if(!ctx)return;
        master=ctx.createGain();master.gain.value=0;
        const limit=ctx.createDynamicsCompressor();
        limit.threshold.value=-6;limit.knee.value=6;limit.ratio.value=10;
        master.connect(limit).connect(ctx.destination);load();
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch(error){console.warn('소리를 켤 수 없습니다',error.message);}
  }
  const awake=()=>state&&!muted&&ctx?.state==='running'&&!document.hidden;
  function voice(name,amount,rate=1,side=0,loop=false,cutoff=0){
    const buffer=buffers.get(name)||fieldBank?.get(name);
    if(!buffer||!awake()||voices.size>=20)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain(),stereo=ctx.createStereoPanner?.();
    source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;
    gain.gain.value=amount;
    const filter=cutoff?ctx.createBiquadFilter():null;
    if(filter){filter.frequency.value=cutoff;filter.Q.value=.4;source.connect(filter).connect(gain);}
    else source.connect(gain);
    if(stereo){stereo.pan.value=side;gain.connect(stereo).connect(master);}
    else gain.connect(master);
    const v={source,gain:gain.gain,pan:stereo?.pan};
    voices.add(v);
    source.onended=()=>{
      voices.delete(v);source.disconnect();filter?.disconnect();gain.disconnect();stereo?.disconnect();
    };
    source.start();
    return v;
  }
  function stop(v){
    if(!v||!voices.delete(v))return;
    const now=ctx.currentTime;
    v.gain.cancelScheduledValues(now);v.gain.setTargetAtTime(0,now,.008);
    v.source.stop(now+.04);
  }
  function quiet(){
    for(const v of voices)stop(v);
    beds.clear();lastCue.clear();gameplay.pause();
    if(master)master.gain.setTargetAtTime(0,ctx.currentTime,.01);
    lastMix=-1;step=0;
  }
  function visibility(){if(document.hidden)quiet();}
  document.addEventListener('visibilitychange',visibility);
  function setMuted(value){muted=value;gameplay.enabled=!value;if(muted)quiet();else unlock();}
  function bed(name,volume,at){
    let v=beds.get(name);
    if(!v&&volume>.001){
      v=voice(name,0,1,pan(state.p,at),true);if(v)beds.set(name,v);
    }
    if(!v)return;
    v.gain.setTargetAtTime(volume,ctx.currentTime,.26);
    v.pan?.setTargetAtTime(pan(state.p,at),ctx.currentTime,.16);
    if(volume===0&&v.gain.value<.0005){stop(v);beds.delete(name);}
  }
  function ring(kind,pos){
    const d=dist(state.p,pos);if(d>58)return;
    const {gain,hz}=throughAir(kind,d),options=bellSounds[kind];
    voice(options[bellIndex++%options.length],gain,kind==='bier'?.6:1,pan(state.p,pos),false,hz);
  }
  function combat(event){
    if(!awake())return;
    if(event.skillAudio)gameplay.skills.event(event.skillAudio);
    else if(event.contactAudio)gameplay.skills.contact(event.contactAudio);
    else if(event.fieldAudio)gameplay.skills.field(event.fieldAudio);
    else gameplay.play(event.name);
  }
  function play(kind,pos,value=0,fight){
    if(!awake())return;
    const p=state.p,d=pos?dist(p,pos):0,side=pan(p,pos),power=14/(14+d);
    if(kind==='charge')return gameplay.skills.startCharge(fight.u,fight.skill.id);
    if(kind==='release'||kind==='swap')gameplay.skills.stopCharge();
    if(kind==='bell'){
      if(state.progress===3||pos?.watch!=null)ring('toll',pos);
      else ring(state.progress===1?'bier':'shake',pos);
      return;
    }
    let cue=simple[kind];
    if(kind==='warn')cue=[pos.kind==='crow'?'enemy_wing':/hound|boar|stag/.test(pos.kind)?'snarl':'gasp',.69,.83];
    if(!cue)return;
    // A group caught in one blast shares its impact, including the dry tail.
    if(ctx.currentTime-(lastCue.get(kind)??-1)<.065)return;
    lastCue.set(kind,ctx.currentTime);
    voice(cue[0],cue[1]*power,cue[2]??1,side);
  }
  function footsteps(p,dt){
    if(!p.grounded||state.roll>0||p.speed<.1||state.dialogue){step=0;return;}
    step+=p.speed*dt;
    const stride=clamp(.63+p.speed*.15,.7,1.75);
    if(step<stride)return;
    step%=stride;
    const wood=deck(p.x,p.z),material=wood&&Math.abs(wood.y-p.y)<.12?'wood':
      p.y<=waterLevel?'wet':p.y>19?'rock':'soil';
    const cue=footRecipe({ground:{material},tangent:{x:p.speed,y:0,z:0}});
    const rate=[1,.95,.84,1.11][state.active],name=cue.asset??ENVIRONMENT_SFX.steps[foot%5];
    voice(name,.33*cue.gain,rate*cue.rate+(foot%3-1)*.03,foot%2?.08:-.08);foot++;
  }
  function mix(){
    const {p,progress:i,quest:q,dialogue}=state,fire=nearest(p,fires),river=shore(p);
    const night=i===0||i===7||i===8||i===9;
    const still=(i===8||i===9)?falloff(20,62,dist(p,sites[8])):0;
    const air=(1-still)*(dialogue?.78:1);
    bed('canopy',air*(.068+.08*clamp(p.y/30)));
    bed('evening',air*(night?.14:.018));
    bed('fire',.145*falloff(1,12,dist(p,fire)),fire);
    bed('cascade',.24*falloff(8,54,dist(p,falls))**2,falls);
    bed('river',river?.29*air*falloff(1,29,dist(p,river)):0,river);
    const now=ctx.currentTime;
    if(now>nextBird){
      if(air>.7)voice(night?'sparse-cricket':p.y>17?'gust':p.y<4?'songbird':'branch',.12,.94,Math.sin(now)*.67);
      nextBird=now+8+Math.abs(Math.cos(now))*10;
    }
    if(i===0&&dialogue?.part==='arrival'&&dialogue.line>=4&&!heardPacking){
      ring('tug',pack);heardPacking=true;nextBell=now+3;
    }
    if(now<nextBell)return;
    if(i===0&&q.started&&!q.flags[1])ring('tug',pack);
    else if(i===1)ring('bier',escort(state));
    else if(i===7&&q.started)ring('bier',emptyBier(state));
    else if(i===8||i===9)ring('walk',sites[8]);
    nextBell=now+((i===8||i===9)?7.6:i===0?4.4:2.35);
  }
  function update(s,dt,fight){
    if(!s&&state)quiet();
    state=s;
    if(!awake())return;
    if(fight){
      if(s.aim)gameplay.skills.updateCharge(fight.u,fight.skill.id,s.chargeTime,true,s.charge);
      else gameplay.skills.stopCharge();
    }
    const now=ctx.currentTime;
    if(s.dialogue?.part==='homecoming'&&s.dialogue.line===4&&reply!==s.dialogue){
      reply=s.dialogue;
      voice('timber',.34,1.42);
      voice('bell-walk-2',.18,.56);
    }
    if(lastMix<0)master.gain.setTargetAtTime(.87,now,.05);
    if(now-lastMix>.1){lastMix=now;mix();}
    if(previous!==s.progress){
      if(previous===9&&s.progress===10)voice('gust',.43);
      if(s.progress===0)heardPacking=false;
      previous=s.progress;
    }
    footsteps(s.p,dt);
  }
  return {unlock,setMuted,update,play,combat,effects:gameplay.skills,prepare:party=>gameplay.skills.prepareParty(party),dispose(){
    quiet();state=null;document.removeEventListener('visibilitychange',visibility);gameplay.dispose();
  }};
}
