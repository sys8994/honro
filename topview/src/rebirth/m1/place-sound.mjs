// What the mountain sounds like on the way up: insects low in the wood, the
// falls growing through the gorge, wind on the open crest. One stream recording
// and two short written loops, mixed eight times a second by where she stands.
import {PASS} from './pass.mjs';
import {ambientSamples,createWaterAmbience} from '../../ui2-rest-audio.mjs';

const TAU=Math.PI*2,smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
function noise(seed){let s=seed|0||1;return ()=>{s=Math.imul(s,1664525)+1013904223|0;return (s>>>0)/2147483648-1;};}
function band(hz,q,rate){
  const w=TAU*hz/rate,a=Math.sin(w)/(2*q),c=Math.cos(w);let x1=0,x2=0,y1=0,y2=0;
  return x=>{const y=(a*x-a*x2+2*c*y1-(1-a)*y2)/(1+a);x2=x1;x1=x;y2=y1;y1=y;return y;};
}
export const loops={
  // Two layers of air over grass and needles, swelling at periods that close
  // on the loop. The last half second is folded back over the first.
  wind(rate){
    const seconds=11,n=noise(271),body=band(230,.55,rate),needles=band(720,.7,rate),edge=band(1500,1.1,rate);
    return {rate,seconds,seam:.5,at(t){
      const x=n(),a=.52+.30*Math.sin(TAU*t/seconds)+.18*Math.sin(TAU*3*t/seconds+1.7),b=.45+.35*Math.sin(TAU*2*t/seconds+.6)+.20*Math.sin(TAU*5*t/seconds+2.9);
      return body(x)*a*1.5+needles(x)*a*b*1.25+edge(x)*b*b*.42;
    }};
  },
  // Three crickets who do not keep time with one another, with rests.
  insects(rate){
    const seconds=13,pick=noise(59),calls=[];
    for(const [hz,every,pulses,gap,loud] of [[4180,.92,3,.034,.9],[4620,1.37,4,.027,.5],[3890,2.11,5,.040,.34]])
      for(let t=.1+every*Math.abs(pick());t<seconds-.4;t+=every*(1+.12*pick())){
        if(pick()>.52)t+=every*2.2;
        for(let i=0;i<pulses&&t<seconds-.4;i++)calls.push([t+i*gap,hz*(1+.004*pick()),loud*(.62+.38*i/pulses),gap*.72]);
      }
    calls.sort((a,b)=>a[0]-b[0]);
    let first=0;
    return {rate,seconds,seam:0,at(t){
      let y=0;
      while(first<calls.length&&calls[first][0]+.06<t)first++;
      for(let i=first;i<calls.length&&calls[i][0]<=t;i++){
        const [s,hz,g,l]=calls[i],u=(t-s)/l;
        if(u<1)y+=g*Math.sin(Math.PI*u)**2*(Math.sin(TAU*hz*(t-s))+.18*Math.sin(TAU*2*hz*(t-s)));
      }
      return y;
    }};
  },
};
export function writeLoop(name,rate){
  const {seconds,seam,at}=loops[name](rate),length=Math.round(seconds*rate),fold=Math.round(seam*rate),out=new Float32Array(length);
  for(let i=0;i<length+fold;i++){
    const y=at(i/rate);
    if(i<length)out[i]=y;
    else{const j=i-length,k=(j+.5)/fold;out[j]=out[j]*Math.sin(k*Math.PI/2)+y*Math.cos(k*Math.PI/2);}
  }
  let peak=0;for(const y of out)peak=Math.max(peak,Math.abs(y));
  if(peak>0)for(let i=0;i<length;i++)out[i]*=.8/peak;
  return out;
}
const banks=new WeakMap(),sheets={};
const rates={wind:12000,insects:22050};
// Written while the map loads, not in the first steps of the climb.
export function writeLoops(){for(const name in rates)sheets[name]??=writeLoop(name,rates[name]);}
function written(context,name){
  if(!banks.has(context))banks.set(context,{});
  const bank=banks.get(context);
  if(!bank[name]){
    const pcm=sheets[name]??=writeLoop(name,rates[name]);
    bank[name]=context.createBuffer(1,pcm.length,rates[name]);bank[name].getChannelData(0).set(pcm);
  }
  return bank[name];
}

const {foot,lip}=PASS.falls,summit=PASS.route.at(-1);
// Gains by place alone. `h` is height above the foot of the climb.
export function placeMix(x,y,h){
  const falls=Math.min(Math.hypot(x-foot[0],y-foot[1]),Math.hypot(x-lip[0],y-lip[1]));
  const crest=smooth(h,14,24)*(1-.45*smooth(Math.hypot(x-summit[0],y-summit[1]),14,40));
  const near=1-smooth(falls,3,46);
  return {
    falls:{gain:.34*near*near,hz:520+6200*(1-smooth(falls,5,38))},
    wind:{gain:.03+.16*crest,hz:900+2600*crest},
    insects:{gain:.075*(1-smooth(h,8,17))*(1-.8*(1-smooth(falls,6,22))),hz:9000},
  };
}
export function createPlaceSound(source){
  const water=source&&createWaterAmbience({...source,level:.5}),voices=new Map();
  let last=-Infinity,quiet=0;
  function stop(){
    water?.stop();last=-Infinity;
    for(const v of voices.values()){
      const t=v.context.currentTime;
      v.level.gain.cancelScheduledValues(t);v.level.gain.setTargetAtTime(0,t,.05);
      v.source.onended=()=>{for(const node of [v.source,v.filter,v.level,v.side])node?.disconnect();};
      try{v.source.stop(t+.3);}catch{}
    }
    voices.clear();
  }
  function start(audio,name,buffer){
    const {context,master}=audio,node=context.createBufferSource(),filter=context.createBiquadFilter(),level=context.createGain(),side=context.createStereoPanner?.();
    node.buffer=buffer;node.loop=true;filter.type='lowpass';level.gain.value=0;
    node.connect(filter);filter.connect(level);
    if(side){level.connect(side);side.connect(master);}else level.connect(master);
    node.start(0,buffer.duration*.37);
    const v={source:node,filter,level,side,context};voices.set(name,v);return v;
  }
  return {stop,update(audio,ear,camera,{scene=false,shot=false,now=performance.now()}={}){
    if(document.hidden||!audio?.enabled||!(audio.volume>0)||audio.context?.state!=='running'||!audio.master){stop();return;}
    if(!scene)water?.update(audio,ear,camera,now);else water?.stop();
    if(now-last<125)return;
    // Insects fall silent when something strikes, and take their time to begin again.
    quiet=shot?1:Math.max(0,quiet-Math.min(.5,(now-last)/1000)/5);
    last=now;
    const mix=placeMix(ear.x,ear.z,ear.y),context=audio.context,t=context.currentTime,e=camera.matrixWorld.elements;
    for(const [name,{gain,hz}] of Object.entries(mix)){
      const goal=gain*(scene?.7:1)*(name==='insects'?1-smooth(quiet,.1,.8):1);
      let v=voices.get(name);
      if(!v){
        if(goal<.004)continue;
        const buffer=name==='falls'?ambientSamples(audio,['cascade'])?.get('cascade'):written(context,name);
        if(!buffer)continue;
        v=start(audio,name,buffer);
        // One loop is written per beat, never two in the same frame.
        if(name!=='falls'){aim(v,name,goal,hz,t,ear,e);break;}
      }
      aim(v,name,goal,hz,t,ear,e);
    }
  }};
}
function aim(v,name,goal,hz,t,ear,e){
  if(v.goal===undefined||Math.abs(goal-v.goal)>.002){v.goal=goal;v.level.gain.setTargetAtTime(goal,t,name==='insects'&&goal<.01?.12:.7);}
  v.filter.frequency.setTargetAtTime(hz,t,.5);
  if(!v.side)return;
  let pan;
  if(name==='falls'){
    const dx=foot[0]-ear.x,dz=foot[1]-ear.z;
    pan=.75*(dx*e[0]+dz*e[2])/Math.max(5,Math.hypot(dx,dz));
  }else pan=name==='wind'?.32*Math.sin(t*.23):-.28+.2*Math.sin(t*.11);
  v.side.pan.setTargetAtTime(Math.max(-.75,Math.min(.75,pan)),t,.3);
}
