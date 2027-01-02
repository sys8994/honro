// 게임보다 먼저 실행된다. 켜기 전에는 실제 시간, 켠 뒤에는 step()이 부를 때만 시간이 흐른다.
(()=>{
const G=globalThis,now0=performance.now.bind(performance),date0=Date.now.bind(Date),raf0=requestAnimationFrame.bind(G),st0=setTimeout.bind(G),ct0=clearTimeout.bind(G);
const V={on:false,t:0,base:0,raf:new Map(),timers:new Map(),id:1e6,frame:0};
performance.now=()=>V.on?V.t:now0();
const D=Date;Date.now=()=>V.on?V.base+V.t:date0();
G.Date=new Proxy(D,{construct:(T,a)=>a.length?new T(...a):new T(Date.now()),apply:()=>new D(Date.now()).toString()});
G.requestAnimationFrame=fn=>{const id=++V.id;V.raf.set(id,fn);if(!V.on)raf0(t=>{if(V.on)return;const f=V.raf.get(id);if(f){V.raf.delete(id);f(t);}});return id;};
G.cancelAnimationFrame=id=>{V.raf.delete(id);};
const fire=(id)=>{const r=V.timers.get(id);if(!r)return;if(r.every!=null){r.at+=Math.max(1,r.every);if(!V.on)r.real=st0(()=>real(id),r.every);}else V.timers.delete(id);r.fn(...r.args);};
const real=id=>{const r=V.timers.get(id);if(!r||V.on)return;fire(id);};
const add=(fn,ms,args,every)=>{const id=++V.id;ms=Math.max(0,+ms||0);if(typeof fn!=='function')return id;const r={fn,args,at:performance.now()+ms,every:every?ms:null};V.timers.set(id,r);if(!V.on)r.real=st0(()=>real(id),ms);return id;};
G.setTimeout=(fn,ms,...a)=>add(fn,ms,a,false);G.setInterval=(fn,ms,...a)=>add(fn,ms,a,true);
G.clearTimeout=G.clearInterval=id=>{const r=V.timers.get(id);if(r){ct0(r.real);V.timers.delete(id);}};
const gap=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
// 소리: 게임의 AudioContext를 오프라인 렌더로 바꿔 같은 가상 시각에 맞춰 나아가게 한다.
const Off=G.OfflineAudioContext,RATE=48000;let au=null;
const sec=()=>G.__capSeconds??60;
G.AudioContext=G.webkitAudioContext=function(){
  const o=new Off(2,Math.ceil(RATE*sec()),RATE);au=o;
  Object.defineProperty(o,'state',{get:()=>'running'});
  o.resume=()=>Promise.resolve();o.suspend=()=>Promise.resolve();o.close=()=>Promise.resolve();
  o.createMediaElementSource=()=>o.createGain();o.createMediaStreamSource=()=>o.createGain();
  return o;
};
const N=Off.prototype;let audioDone=null,held=null;
V.start=async()=>{
  V.t=now0();V.base=date0()-V.t;V.t0=V.t;V.on=true;
  if(au){held=N.suspend.call(au,128/RATE);audioDone=N.startRendering.call(au);await held;}
  V.anim();
};
V.anim=(dt=0)=>{for(const a of document.getAnimations()){if(a.playState==='running'||a.__cap){if(!a.__cap){a.__cap=1;a.pause();}a.currentTime=(a.currentTime??0)+dt;const e=a.effect?.getComputedTiming?.();if(e&&a.currentTime>=e.endTime)try{a.finish();}catch{}}}};
V.step=async dt=>{
  const end=V.t+dt;
  for(let n=0;n<4000;n++){let best=null;for(const [id,r] of V.timers)if(r.at<=end&&(!best||r.at<best[1].at))best=[id,r];if(!best)break;V.t=Math.max(V.t,best[1].at);try{fire(best[0]);}catch(e){console.error(e);}}
  V.t=end;await gap();
  const q=[...V.raf];V.raf.clear();for(const [,f] of q)try{f(V.t);}catch(e){console.error(e);}
  await gap();V.anim(dt);V.frame++;
  if(au&&audioDone){const at=Math.ceil((V.t-V.t0)/1000*RATE/128)*128/RATE+128/RATE;if(at<au.length/RATE-.05){const h=N.suspend.call(au,at);N.resume.call(au);await h;}}
};
V.sound=async()=>{ // 끝까지 렌더해 16비트 PCM으로 돌려준다
  if(!audioDone)return null;N.resume.call(au);const b=await audioDone,n=Math.min(b.length,Math.round((V.t-V.t0)/1000*RATE)),L=b.getChannelData(0),R=b.getChannelData(1),o=new Float32Array(n*2);
  for(let i=0;i<n;i++){o[i*2]=L[i];o[i*2+1]=R[i];}
  let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);
};
for(const P of [G.WebGL2RenderingContext?.prototype])if(P)for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const f=P[k];P[k]=function(...a){if(!V.blind)return f.apply(this,a);};}
V.real=now0;G.__cap=V;
// 포인터 고정은 헤드리스에서 거절되므로 같은 상태만 알린다.
let locked=null;Object.defineProperty(Document.prototype,'pointerLockElement',{get:()=>locked});
Element.prototype.requestPointerLock=function(){locked=this;queueMicrotask(()=>document.dispatchEvent(new Event('pointerlockchange')));return Promise.resolve();};
Document.prototype.exitPointerLock=function(){locked=null;queueMicrotask(()=>document.dispatchEvent(new Event('pointerlockchange')));};
let seed=20270102;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
})();
