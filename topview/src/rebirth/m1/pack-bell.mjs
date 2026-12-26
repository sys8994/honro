// The bell on the woodcutter's pack horse. It is never rung for the player: it
// sounds where the harness is, when something moves it, and it reaches the ear
// through that much evening air. One great stroke beyond the ridge shares the
// same air.
import {ambientSamples} from '../../ui2-rest-audio.mjs';

export const bellSounds={
  walk:['bell-walk-1','bell-walk-2','bell-walk-3'],
  tug:['bell-tug-1','bell-tug-3','bell-tug-2'],
  shake:['bell-shake-2','bell-shake-1'],
  toll:['far-toll'],
  // The hand bell rung before a bier: the same bronze, larger and slower.
  bier:['bell-tug-1','bell-walk-2','bell-tug-3'],
  // No bell at all: the pestle of a mill nobody is minding.
  pestle:['step-2','step-4','step-1'],
};
const rate={bier:[.60,.585],pestle:[.40,.43,.41]};
const files=[...new Set(Object.values(bellSounds).flat())];
// Loudness beside it, and the metres over which it halves.
const carry={walk:[.58,11],tug:[.58,13],shake:[.36,11],toll:[.62,38],bier:[.46,19],pestle:[.95,12]};
// Recorded alike, they do not carry alike: the brighter a pull, the less of it
// is left across the valley.
const lift={'bell-tug-2':1.25,'bell-tug-3':1.9};

// Air takes the edge first: what is left at fifty metres is the ring itself.
export function throughAir(kind,distance){
  const [level,half]=carry[kind];
  return {gain:level*half/(half+distance),hz:kind==='toll'?900:kind==='pestle'?260+900*Math.exp(-distance/18):2100+8800*Math.exp(-distance/26),
    echo:kind==='toll'?0:.30*Math.min(1,distance/45),late:.17+Math.min(.16,distance*.0021)};
}

export function createPackBell(){
  const voices=new Set(),turn={};
  const awake=audio=>audio?.enabled&&audio.volume>0&&audio.context?.state==='running'&&audio.master&&!document.hidden;
  return {
    prepare(app){if(app?.audio?.context)ambientSamples(app.audio,files);},
    // `at` and `ear` are world points: x east, y up, z south.
    ring(app,kind,at,ear,camera,extra=1){
      const audio=app?.audio,names=bellSounds[kind];
      if(!names||!awake(audio)||voices.size>=5)return null;
      const n=turn[kind]=(turn[kind]??-1)+1,name=names[n%names.length],buffer=ambientSamples(audio,[name])?.get(name);
      if(!buffer)return null;
      const dx=at.x-ear.x,dy=at.y-ear.y,dz=at.z-ear.z,distance=Math.hypot(dx,dy,dz),e=camera.matrixWorld.elements;
      const {gain,hz,echo,late}=throughAir(kind,distance),pan=Math.max(-.72,Math.min(.72,(dx*e[0]+dy*e[1]+dz*e[2])/Math.max(3,distance)));
      const {context,master}=audio,source=context.createBufferSource(),air=context.createBiquadFilter(),level=context.createGain(),side=context.createStereoPanner?.();
      const nodes=[source,air,level,side];
      source.buffer=buffer;if(rate[kind])source.playbackRate.value=rate[kind][n%rate[kind].length];air.type='lowpass';air.frequency.value=Math.min(hz,context.sampleRate*.45);air.Q.value=.4;
      level.gain.value=gain*extra*(lift[name]??1);
      source.connect(air);air.connect(level);
      const out=side??level;
      if(side){side.pan.value=pan;level.connect(side);}
      out.connect(master);
      if(echo>.02&&context.createDelay){
        const slope=context.createDelay(1),soft=context.createGain(),dull=context.createBiquadFilter();
        slope.delayTime.value=late;soft.gain.value=echo;dull.type='lowpass';dull.frequency.value=Math.min(1900,hz*.7);
        air.connect(slope);slope.connect(dull);dull.connect(soft);soft.connect(level);nodes.push(slope,soft,dull);
      }
      const voice={source,level,context,stop(){
        const t=context.currentTime;level.gain.cancelScheduledValues(t);level.gain.setTargetAtTime(0,t,.05);
        try{source.stop(t+.3);}catch{}
      }};
      voices.add(voice);
      source.onended=()=>{
        voices.delete(voice);
        setTimeout(()=>{for(const node of nodes)node?.disconnect();},600);
      };
      source.start();
      return {name,distance,gain:gain*extra,pan,seconds:buffer.duration};
    },
    // Whoever made it ring has stopped.
    still(){for(const voice of voices)voice.stop();voices.clear();},
    dispose(){this.still();},
  };
}
