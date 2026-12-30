// Flint, a flame taking, a rope giving way and timber on a slope. Short buffers
// written once per audio context from fixed noise; played on the effects bus.
const banks=new WeakMap();
const TAU=Math.PI*2;
function noise(seed){let s=seed|0||1;return ()=>{s=Math.imul(s,1664525)+1013904223|0;return (s>>>0)/2147483648-1;};}
function low(hz,rate){let y=0;const k=1-Math.exp(-TAU*hz/rate);return x=>y+=k*(x-y);}
function band(hz,q,rate){
  const w=TAU*hz/rate,a=Math.sin(w)/(2*q),c=Math.cos(w);let x1=0,x2=0,y1=0,y2=0;
  return x=>{const y=(a*x-a*x2+2*c*y1-(1-a)*y2)/(1+a);x2=x1;x1=x;y2=y1;y1=y;return y;};
}
const recipes={
  // Steel along flint, twice; then the oiled wick takes with a breath.
  flint(rate){
    const n=noise(77),hi=band(4300,.9,rate),ring=band(2650,9,rate),puff=low(260,rate),puff2=low(260,rate),crack=band(1900,1.4,rate);
    let next=.62;const tick=noise(9);let pop=0;
    return [2.1,t=>{
      const x=n();let y=0;
      for(const [s,g] of [[.02,.62],[.29,1]]){
        const u=t-s;if(u<0||u>.13)continue;
        const grind=(1-Math.exp(-u*420))*Math.exp(-u*46)*(.55+.45*Math.sin(u*1500));
        y+=g*(hi(x)*1.5+ring(x)*2.2)*grind;
      }
      const u=t-.46;
      if(u>0)y+=puff2(puff(x))*(1-Math.exp(-u*9))*Math.exp(-u*2.7)*4.4;
      if(t>next){next=t+.05+.12*Math.abs(tick());pop=.10+.20*Math.abs(tick());}
      pop*=Math.exp(-190/rate);
      if(t>.6)y+=crack(x)*pop*Math.exp(-(t-.6)*1.3)*2.4;
      return y*Math.min(1,(2.1-t)*4);
    }];
  },
  // Straw parting strand by strand, then all at once; the stakes crack over.
  snap(rate){
    const n=noise(31),fib=band(2300,1.1,rate),wood=band(620,5,rate),body=band(182,4,rate),creak=band(410,14,rate);
    return [1.15,t=>{
      const x=n();let y=0;
      for(const [s,g] of [[0,.35],[.045,.45],[.085,1]]){const u=t-s;if(u>0)y+=g*fib(x)*Math.exp(-u*62)*1.7;}
      const u=t-.09;
      if(u>0){y+=Math.sin(TAU*(96*u+34*(1-Math.exp(-u*24))/24*4))*Math.exp(-u*13)*.72;y+=(wood(x)*4.2+body(x)*5.2)*Math.exp(-u*17);}
      const v=t-.22;
      if(v>0)y+=(wood(x)*4.6+creak(x)*4.4*(.5+.5*Math.sin(v*190)))*Math.exp(-v*11)*.9;
      return y*.8;
    }];
  },
  // One log against ground or wood.
  knock(rate){
    const n=noise(5),a=band(148,7,rate),b=band(327,9,rate),c=band(705,8,rate),thud=low(110,rate);
    return [.62,t=>{const x=n(),hit=t<.007?1:Math.exp(-(t-.007)*300);
      const m=(f,d,g,p)=>g*Math.sin(TAU*f*t+p)*Math.exp(-t*d);
      return .9*(m(121,17,.34,0)+m(227,20,.52,.6)+m(388,26,.50,1.1)+m(731,37,.36,.2)+m(1190,58,.17,.9))*(1-Math.exp(-t*1400))+(a(x)*2+b(x)*3+c(x)*3.4)*hit*1.5+thud(x)*Math.exp(-t*20)*1.1;}];
  },
  // A hundredweight of stone let fall on earth.
  thud(rate){
    const n=noise(23),deep=low(95,rate),body=band(170,2.4,rate),grit=band(1500,.8,rate);
    return [1.0,t=>{const x=n(),k=1-Math.exp(-t*900);
      return k*(1.15*Math.sin(TAU*(46*t+22*(1-Math.exp(-t*20))/20))*Math.exp(-t*7.5)+deep(x)*5*Math.exp(-t*9)+body(x)*2.4*Math.exp(-t*24)+grit(x)*.55*Math.exp(-t*13));}];
  },
  // Oil taking all at once: a cough of air, then the fire breathing out.
  boom(rate){
    const n=noise(57),deep=low(120,rate),air=low(620,rate),hiss=band(2600,.7,rate);
    return [1.7,t=>{const x=n(),k=1-Math.exp(-t*260);
      return k*(1.2*Math.sin(TAU*(38*t+40*(1-Math.exp(-t*13))/13))*Math.exp(-t*5.2)+deep(x)*4.6*Math.exp(-t*4.4)+air(x)*2.3*Math.exp(-t*4)*(.8+.2*Math.sin(t*43))+hiss(x)*.32*Math.exp(-t*3.2))*Math.min(1,(1.7-t)*5);}];
  },
  // The bell as it strikes the ground: cracked, low, and long.
  toll(rate){
    const n=noise(61),hit=band(900,1.5,rate);
    const parts=[[146,.9,1.1],[151.5,.55,1.2],[293,.62,1.9],[352,.5,2.3],[441,.34,3.1],[598,.26,4.4],[811,.17,6.2],[1130,.10,8.5]];
    return [3.4,t=>{let y=hit(n())*2.4*Math.exp(-t*70);for(const [f,g,d] of parts)y+=g*Math.sin(TAU*f*t+f)*Math.exp(-t*d);return y*(1-Math.exp(-t*1200))*Math.min(1,(3.4-t)*3);}];
  },
  // Bed of the roll, looped: weight on turf with uneven bark in it.
  rumble(rate){
    const n=noise(13),l1=low(150,rate),l2=low(150,rate),bark=band(430,1.1,rate),dry=band(1150,1.3,rate),knots=[];
    const tick=noise(41);let at=.03;while(at<2.35){knots.push([at,.35+.65*Math.abs(tick()),170+260*Math.abs(tick())]);at+=.055+.11*Math.abs(tick());}
    return [2.4,t=>{
      const x=n();let y=l2(l1(x))*2.5*(.8+.2*Math.sin(TAU*t/.6))+bark(x)*.62*(.6+.4*Math.sin(TAU*t/.4+1))+dry(x)*.16*(.5+.5*Math.sin(TAU*t/.3));
      for(const [s,g,f] of knots){const u=t-s;if(u>0&&u<.16)y+=g*.40*(Math.sin(TAU*f*u)+.5*Math.sin(TAU*f*2.7*u))*Math.exp(-u*38);}
      return y*Math.min(1,t*30,(2.4-t)*30);
    }];
  },
};
function bank(context){
  if(banks.has(context))return banks.get(context);
  const made={};banks.set(context,made);
  return made;
}
function buffer(context,name){
  const made=bank(context);
  if(made[name])return made[name];
  const rate=Math.min(32000,context.sampleRate),[seconds,wave]=recipes[name](rate);
  const data=context.createBuffer(1,Math.ceil(seconds*rate),rate),out=data.getChannelData(0);
  let peak=0;
  for(let i=0;i<out.length;i++){out[i]=wave(i/rate);peak=Math.max(peak,Math.abs(out[i]));}
  if(peak>0)for(let i=0;i<out.length;i++)out[i]*=.92/peak;
  return made[name]=data;
}
export const synthesis=recipes;

export function createPassSound(){
  let roll=null,voices=0,lastKnock=-1,warm=null;
  const open=app=>{
    const a=app?.audio;
    return a?.enabled&&a.volume>0&&a.context?.state==='running'&&a.master&&!(typeof document!=='undefined'&&document.hidden)?a:null;
  };
  const ear=(camera,at)=>{
    const dx=at.x-camera.position.x,dy=at.y-camera.position.y,dz=at.z-camera.position.z,d=Math.hypot(dx,dy,dz),e=camera.matrixWorld.elements;
    return {near:Math.min(1,17/Math.max(6,d)),pan:Math.max(-.7,Math.min(.7,(dx*e[0]+dy*e[1]+dz*e[2])/Math.max(1,d)*.9)),d};
  };
  function play(app,camera,at,name,gain,{rate=1,loop=false,hz=0}={}){
    const a=open(app);if(!a||!loop&&voices>=7)return null;
    const {context}=a,{near,pan,d}=ear(camera,at);
    const source=context.createBufferSource(),level=context.createGain(),filter=context.createBiquadFilter(),side=context.createStereoPanner?.();
    source.buffer=buffer(context,name);source.playbackRate.value=rate;source.loop=loop;
    filter.type='lowpass';filter.frequency.value=hz||Math.max(1700,9500-d*170);
    level.gain.value=loop?0:gain*near;
    source.connect(filter);filter.connect(level);
    if(side){side.pan.value=pan;level.connect(side);side.connect(a.master);}else level.connect(a.master);
    if(!loop){voices++;source.onended=()=>{voices--;source.disconnect();filter.disconnect();level.disconnect();side?.disconnect();};}
    source.start();
    return {source,level,filter,side,context};
  }
  return {
    // The first use would otherwise write its samples in the middle of a roll.
    prepare(app){
      const context=app?.audio?.context;
      if(!context||warm===context)return;
      const left=Object.keys(recipes).find(name=>!bank(context)[name]);
      if(left)buffer(context,left);else warm=context;
    },
    flint(app,camera,at){play(app,camera,at,'flint',.42);},
    snap(app,camera,at){play(app,camera,at,'snap',.72);},
    thud(app,camera,at,power=1){play(app,camera,at,'thud',.85*power);},
    boom(app,camera,at){play(app,camera,at,'boom',.95);},
    toll(app,camera,at){play(app,camera,at,'toll',.62);},
    knock(app,camera,at,force,kind){
      const now=app?.audio?.context?.currentTime??0;
      if(now-lastKnock<.045)return;
      lastKnock=now;
      // Wood on wood is brighter than wood on earth; a body takes the edge off.
      play(app,camera,at,'knock',(.10+.42*force)*(kind===3?1.25:1),{rate:(kind===1?1.28:kind===2?1.08:kind===3?.72:.86)*(.93+.14*((at.x*7.3+at.z*3.1)%1+1)%1*.5+.03),hz:kind===0||kind===3?1500:4200});
    },
    rumble(app,camera,at,amount){
      const a=open(app);
      if(!a||!at||amount<=.01){
        if(roll&&roll.goal!==0){
          roll.goal=0;const t=roll.context.currentTime;
          roll.level.gain.setTargetAtTime(0,t,.16);
          try{roll.source.stop(t+1.1);}catch{}
          const old=roll;old.source.onended=()=>{old.source.disconnect();old.filter.disconnect();old.level.disconnect();old.side?.disconnect();};
          roll=null;
        }
        return;
      }
      if(!roll)roll=play(app,camera,at,'rumble',0,{loop:true,hz:1400});
      if(!roll)return;
      const {near,pan}=ear(camera,at),t=roll.context.currentTime;
      roll.goal=.62*Math.pow(amount,.8)*near;
      roll.level.gain.setTargetAtTime(roll.goal,t,.07);
      roll.source.playbackRate.setTargetAtTime(.78+.42*amount,t,.12);
      roll.filter.frequency.setTargetAtTime(700+1700*amount,t,.12);
      roll.side?.pan.setTargetAtTime(pan,t,.1);
    },
    dispose(){try{roll?.source.stop();}catch{}roll=null;},
  };
}
