const buffers=new WeakMap();

function ambientBuffers(context){
  if(buffers.has(context))return buffers.get(context);
  const rate=context.sampleRate,length=rate*5;
  const fire=context.createBuffer(1,length,rate),wind=context.createBuffer(1,length,rate);
  const close=fire.getChannelData(0),far=wind.getChannelData(0);
  let seed=24012,low=0,mid=0,crackle=0;
  for(let i=0;i<length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const n=seed/2147483648-1;
    low+=(n-low)*.011;
    mid+=(n-mid)*.07;
    crackle=crackle*.964+(n>.998?.13:0);
    const blend=Math.min(1,i/(rate*.012),(length-1-i)/(rate*.012));
    close[i]=(mid*.12+(n-mid)*crackle)*blend;
    far[i]=(low*.72+mid*.11)*(.56+.40*Math.sin(i/length*Math.PI*2)**2)*blend;
  }
  const result=[fire,wind];buffers.set(context,result);return result;
}

export function tavernAmbience(audio){
  let voices;
  return {
    update(meters,silent){
      const context=audio?.context;
      if(context?.state!=='running'||!audio.master)return;
      if(!voices){
        voices=ambientBuffers(context).map(buffer=>{
          const source=context.createBufferSource(),gain=context.createGain();
          source.buffer=buffer;source.loop=true;gain.gain.value=0;
          source.connect(gain);gain.connect(audio.master);source.start();
          return {source,gain,target:0};
        });
      }
      const outside=Math.min(1,Math.max(0,(meters-2.2)/6.8));
      const targets=silent?[0,0]:[.20*(1-outside),.020+.22*outside];
      for(const [index,voice] of voices.entries()){
        const target=targets[index];
        if(target!==0&&Math.abs(target-voice.target)<.005||target===voice.target)continue;
        voice.target=target;
        voice.gain.gain.setTargetAtTime(target,context.currentTime,.25);
      }
    },
    stop(){
      if(!voices)return;
      for(const {source,gain} of voices){
        const now=source.context.currentTime;
        gain.gain.setTargetAtTime(0,now,.075);
        source.onended=()=>{source.disconnect();gain.disconnect();};
        source.stop(now+.29);
      }
      voices=undefined;
    },
  };
}
